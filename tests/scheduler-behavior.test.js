import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import JSZip from 'jszip';
import { createHash } from 'node:crypto';

const mocks = vi.hoisted(() => ({
  fetchPage: vi.fn(),
  fetchPageWithRetry: vi.fn(),
  fetchPagesPool: vi.fn(),
  gmRequest: vi.fn(),
  gmXmlHttpRequest: vi.fn(),
  parseImagePage: vi.fn(),
}));

vi.mock('../src/core/net/fetch-page.js', () => ({
  PAGE_FETCH_TIMEOUT: 30000,
  PAGE_FETCH_CONCURRENCY: 3,
  createAbortError: () => Object.assign(new Error('aborted'), { name: 'AbortError', kind: 'abort' }),
  createTimeoutError: () => Object.assign(new Error('timeout'), { name: 'TimeoutError', kind: 'timeout' }),
  isAbortError: (error) => !!error && (error.kind === 'abort' || error.name === 'AbortError'),
  fetchPage: mocks.fetchPage,
  fetchPageWithRetry: mocks.fetchPageWithRetry,
  fetchPagesPool: mocks.fetchPagesPool,
}));

vi.mock('../src/core/net/gm-request.js', () => ({
  gmRequest: mocks.gmRequest,
  gmXmlHttpRequest: mocks.gmXmlHttpRequest,
}));

vi.mock('../src/core/parse/image-page.js', () => ({
  parseImagePage: mocks.parseImagePage,
}));

function galleryHtml(pageCount) {
  const cells = [];
  for (let i = 0; i < pageCount; i++) {
    cells.push(`<td><a href="?p=${i}">${i + 1}</a></td>`);
  }
  return `<!DOCTYPE html><html><head><title>Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="asm"></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">${pageCount} pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div class="gpc">Showing 1 - ${pageCount} of ${pageCount} images</div>
<h1 id="gn">Sample Gallery Title</h1>
<h2 id="gj">Sample Subtitle</h2>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="rating_label">Average: 4.74</div>
<div id="taglist"><table><tr><td>artist:</td><td><a href="#">someone</a></td></tr></table></div>
<div id="comment_0">A comment<br>with a break</div>
<div id="gd5"><a onclick="gallerytorrents.php">Torrents: 0</a></div>
<table class="ptt"><tr>${cells.join('')}</tr></table>
</body></html>`;
}

const PAGE_TOKEN = createHash('sha1').update(Buffer.alloc(100)).digest('hex').slice(0, 10);

function galleryPageResponse(pageIndex, pageCount) {
  const link = `https://e-hentai.org/s/${PAGE_TOKEN}/12345-${pageIndex + 1}`;
  const cells = [];
  for (let i = 0; i < pageCount; i++) {
    cells.push(`<td><a href="?p=${i}">${i + 1}</a></td>`);
  }
  return `<!DOCTYPE html><html><body>
<div id="gdt"><a href="${link}">${link}</a></div><div class="gtb"></div>
<table class="ptt"><tr>${cells.join('')}</tr></table>
</body></html>`;
}

function abortError() {
  const error = new Error('aborted');
  error.name = 'AbortError';
  error.kind = 'abort';
  return error;
}

function createEnv(options = {}) {
  const pageCount = options.pageCount || 1;
  const env = {
    pageCount,
    pageRequests: [],
    imageRequests: [],
    clickedDownloads: [],
    createdBlobs: [],
    confirms: [],
    alerts: [],
    activeImages: 0,
    maxActiveImages: 0,
    onPageFetch: options.onPageFetch || null,
    onImageRequest: options.onImageRequest || null,
  };

  mocks.parseImagePage.mockImplementation((html) => {
    if (typeof options.parseImagePage === 'function') return options.parseImagePage(html);
    const match = String(html).match(/\/s\/([^/]+)\/(\d+)-(\d+)/);
    const pageNumber = match ? Number(match[3]) : 1;
    return {
      imageURL: `https://img.example/fullimg.php?page=${pageNumber}`,
      fileName: `page-${pageNumber}.jpg`,
      nextNL: null,
    };
  });

  mocks.fetchPage.mockImplementation(() => ({
    promise: Promise.resolve({ responseText: '', status: 200, responseURL: '/uconfig.php', url: '/uconfig.php' }),
    abort: vi.fn(),
  }));

  mocks.gmRequest.mockImplementation(() => ({
    promise: Promise.resolve({ responseText: '' }),
    abort: vi.fn(),
  }));

  mocks.fetchPageWithRetry.mockImplementation((url, fetchOptions = {}) => {
    let settled = false;
    let resolvePromise;
    let rejectPromise;
    const promise = new Promise((resolve, reject) => {
      resolvePromise = resolve;
      rejectPromise = reject;
    });
    const settleResolve = (value) => {
      if (settled) return;
      settled = true;
      resolvePromise(value);
    };
    const settleReject = (error) => {
      if (settled) return;
      settled = true;
      rejectPromise(error);
    };
    const handle = {
      url,
      options: fetchOptions,
      promise,
      aborted: false,
      abort: vi.fn(() => {
        handle.aborted = true;
        settleReject(abortError());
      }),
    };
    env.pageRequests.push(handle);
    Promise.resolve().then(() => {
      if (settled) return;
      if (env.onPageFetch) {
        env.onPageFetch({ handle, url, options: fetchOptions, resolve: settleResolve, reject: settleReject });
        return;
      }
      try {
        let responseText = url;
        if (!url.includes('/s/')) {
          const pageMatch = url.match(/[?&]p=(\d+)/);
          const pageIndex = pageMatch ? Number(pageMatch[1]) : 0;
          responseText = galleryPageResponse(pageIndex, pageCount);
        }
        const value = typeof fetchOptions.validate === 'function'
          ? fetchOptions.validate({ responseText, status: 200, responseURL: url, url })
          : { responseText };
        settleResolve(value);
      } catch (error) {
        settleReject(error);
      }
    });
    return handle;
  });

  mocks.fetchPagesPool.mockImplementation((count, fetchOne) => {
    let aborted = false;
    const promise = (async () => {
      const results = new Array(count);
      for (let i = 0; i < count; i++) {
        if (aborted) throw abortError();
        const handle = fetchOne(i);
        results[i] = await handle.promise;
      }
      return results;
    })();
    return {
      promise,
      abort: vi.fn(() => {
        aborted = true;
      }),
    };
  });

  mocks.gmXmlHttpRequest.mockImplementation((details) => {
    const record = {
      details,
      url: details.url,
      aborted: false,
      completed: false,
      abort: vi.fn(() => {
        record.aborted = true;
        if (typeof details.onabort === 'function') details.onabort({});
      }),
    };
    env.imageRequests.push(record);
    env.activeImages++;
    env.maxActiveImages = Math.max(env.maxActiveImages, env.activeImages);
    if (env.onImageRequest) env.onImageRequest(record, env);
    return record;
  });

  env.complete = (record, response) => {
    if (record.completed) throw new Error('request already completed');
    record.completed = true;
    env.activeImages--;
    record.details.onload(response);
  };
  env.fail = (record, kind = 'onerror') => {
    if (record.completed) throw new Error('request already completed');
    record.completed = true;
    env.activeImages--;
    record.details[kind]({
      status: 0,
      statusText: '',
      readyState: 0,
      finalUrl: record.url,
      responseHeaders: '',
    });
  };
  env.respondSuccess = (record, bytes = 100) => {
    const buffer = new ArrayBuffer(bytes);
    env.complete(record, {
      status: 200,
      statusText: 'OK',
      readyState: 4,
      finalUrl: record.url,
      responseHeaders: 'content-type: image/jpeg',
      response: buffer,
    });
  };
  env.respondStatus = (record, status) => {
    env.complete(record, {
      status,
      statusText: 'Error',
      readyState: 4,
      finalUrl: record.url,
      responseHeaders: 'content-type: image/jpeg',
      response: new ArrayBuffer(100),
    });
  };
  env.respondQuota = (record) => {
    env.complete(record, {
      status: 200,
      statusText: 'OK',
      readyState: 4,
      finalUrl: record.url,
      responseHeaders: 'content-type: image/jpeg',
      response: new ArrayBuffer(142),
    });
  };
  env.imageRequestForPage = (pageNumber) => env.imageRequests.filter((record) => {
    const match = record.url.match(/[?&]page=(\d+)/);
    return match && Number(match[1]) === pageNumber;
  }).pop();
  env.pageRequestFor = (pageIndex) => env.pageRequests.find((handle) => {
    if (handle.url.includes('/s/')) return false;
    return handle.url.endsWith(`?p=${pageIndex}`);
  });
  env.imagePageRequests = () => env.pageRequests.filter((handle) => handle.url.includes('/s/'));
  return env;
}

function settingsFor(overrides = {}) {
  return {
    language: 'zh-CN',
    'thread-count': 1,
    'retry-count': 1,
    'store-in-fs': false,
    'dir-name': '',
    'file-name': '',
    ...overrides,
  };
}

const realSetTimeout = globalThis.setTimeout;
const frames = [];
let renderCount = 0;
const elementProto = window.Element.prototype;
const originalInnerHTML = Object.getOwnPropertyDescriptor(elementProto, 'innerHTML');

function installRenderCounter() {
  Object.defineProperty(elementProto, 'innerHTML', {
    configurable: true,
    enumerable: originalInnerHTML.enumerable,
    get() {
      return originalInnerHTML.get.call(this);
    },
    set(value) {
      if (this.tagName === 'TEMPLATE' && typeof value === 'string' && (value.indexOf('ehD-panel') >= 0 || value.indexOf('ehD-launcher') >= 0)) renderCount++;
      originalInnerHTML.set.call(this, value);
    },
  });
}

function flushFrames() {
  let guard = 0;
  while (frames.length && guard++ < 100) {
    const callback = frames.shift();
    callback(Date.now());
  }
}

async function flush() {
  for (let i = 0; i < 8; i++) {
    await vi.advanceTimersByTimeAsync(0);
    await Promise.resolve();
    await new Promise((resolve) => realSetTimeout(resolve, 0));
  }
  flushFrames();
  await Promise.resolve();
}

async function flushAll() {
  for (let i = 0; i < 4; i++) {
    await vi.advanceTimersByTimeAsync(500);
    await new Promise((resolve) => realSetTimeout(resolve, 0));
    await Promise.resolve();
    flushFrames();
  }
  await Promise.resolve();
}

async function waitForReal(predicate, rounds = 40) {
  for (let i = 0; i < rounds; i++) {
    if (predicate()) return true;
    await vi.advanceTimersByTimeAsync(1);
    await new Promise((resolve) => realSetTimeout(resolve, 0));
    await Promise.resolve();
    flushFrames();
  }
  return predicate();
}

function getShadow() {
  const host = document.getElementById('ehd-root');
  return host ? host.shadowRoot : null;
}

function panelText() {
  const shadow = getShadow();
  const panel = shadow ? shadow.querySelector('.ehD-panel') : null;
  return panel ? panel.textContent : '';
}

function rowEl(index = 0) {
  const shadow = getShadow();
  return shadow ? shadow.querySelector(`.ehD-page-row[data-page-row="${index}"]`) : null;
}

function rowStatus(index = 0) {
  const row = rowEl(index);
  const el = row ? row.querySelector('.ehD-page-status') : null;
  return el ? el.textContent : null;
}

function rowClass(index = 0) {
  const row = rowEl(index);
  return row ? row.className : null;
}

function resultPill() {
  const shadow = getShadow();
  const el = shadow ? shadow.querySelector('.ehD-task-well .ehD-state-pill') : null;
  return el ? el.textContent : null;
}

function clickAction(action, selector = '') {
  const shadow = getShadow();
  const target = shadow && shadow.querySelector(`[data-action="${action}"]${selector}`);
  if (!target) throw new Error(`action not found: ${action}${selector}`);
  target.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  return target;
}

function clickDownload() {
  return clickAction('start-current');
}

async function loadApp(env, options = {}) {
  const settings = settingsFor(options.settings || {});
  const settingsJson = JSON.stringify(settings);
  const oldHost = document.getElementById('ehd-root');
  if (oldHost) oldHost.remove();
  document.body.innerHTML = options.galleryHtml || galleryHtml(env.pageCount);
  window.history.replaceState({}, '', '/g/12345/abcdef0123/');
  document.title = 'Gallery';
  localStorage.clear();
  env.storedList = null;
  globalThis.GM_getValue.mockImplementation((key) => {
    if (key === 'ehD-download-list') return env.storedList;
    return settingsJson;
  });
  globalThis.GM_setValue.mockImplementation((key, value) => {
    if (key === 'ehD-download-list') env.storedList = value;
  });
  window.alert = vi.fn((message) => env.alerts.push(String(message)));
  window.confirm = vi.fn((message) => {
    env.confirms.push(String(message));
    if (typeof options.confirm === 'function') return options.confirm(String(message));
    return false;
  });
  window.open = vi.fn(() => ({ focus() {} }));
  window.URL.createObjectURL = vi.fn((blob) => {
    env.createdBlobs.push(blob);
    return 'blob:mock-url';
  });
  window.URL.revokeObjectURL = vi.fn();
  window.HTMLAnchorElement.prototype.click = function () {
    env.clickedDownloads.push({ href: this.getAttribute('href'), download: this.download });
  };
  vi.resetModules();
  await import('../src/main.js');
  await flush();
  if (!getShadow()) {
    await flush();
  }
  if (options.range) {
    const rangeInput = getShadow().getElementById('ehd-range');
    if (rangeInput) {
      rangeInput.value = options.range;
      rangeInput.dispatchEvent(new window.Event('input', { bubbles: true }));
    }
  }
  return env;
}

describe('download scheduler behavior (v2)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    renderCount = 0;
    installRenderCounter();
    frames.length = 0;
    globalThis.requestAnimationFrame = (callback) => {
      frames.push(callback);
      return frames.length;
    };
    globalThis.cancelAnimationFrame = () => {};
    window.requestAnimationFrame = globalThis.requestAnimationFrame;
    window.cancelAnimationFrame = globalThis.cancelAnimationFrame;
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
    mocks.fetchPage.mockReset();
    mocks.fetchPageWithRetry.mockReset();
    mocks.fetchPagesPool.mockReset();
    mocks.gmRequest.mockReset();
    mocks.gmXmlHttpRequest.mockReset();
    mocks.parseImagePage.mockReset();
  });

  afterEach(() => {
    Object.defineProperty(elementProto, 'innerHTML', originalInnerHTML);
    vi.useRealTimers();
    document.body.innerHTML = '';
    const host = document.getElementById('ehd-root');
    if (host) host.remove();
  });

  it('enforces thread-count concurrency and backfills freed slots', async () => {
    const env = createEnv({ pageCount: 4 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1 } });
    clickDownload();
    await flush();

    expect(env.imageRequests.length).toBe(2);
    expect(env.maxActiveImages).toBe(2);
    expect(env.imageRequestForPage(1)).toBeTruthy();
    expect(env.imageRequestForPage(2)).toBeTruthy();
    expect(env.imageRequestForPage(3)).toBeUndefined();

    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    expect(env.imageRequests.length).toBe(3);
    expect(env.maxActiveImages).toBe(2);
    expect(env.imageRequestForPage(3)).toBeTruthy();
    expect(env.imageRequestForPage(4)).toBeUndefined();

    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    expect(env.imageRequests.length).toBe(4);
    expect(env.imageRequestForPage(4)).toBeTruthy();

    env.respondSuccess(env.imageRequestForPage(3));
    env.respondSuccess(env.imageRequestForPage(4));
    await flush();
    await flushAll();

    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    expect(resultPill()).toBe('已完成');
    expect(panelText()).toContain('4 页');
  });

  it('retries failed image requests up to retry-count, auto-retries once, then marks the item failed', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 2 } });
    clickDownload();
    await flush();

    expect(env.imageRequests.length).toBe(1);
    env.fail(env.imageRequests[0]);
    await flush();
    expect(env.imageRequests.length).toBe(2);

    env.fail(env.imageRequests[1]);
    await flush();
    expect(env.imageRequests.length).toBe(3);

    env.fail(env.imageRequests[2]);
    await flush();
    // auto-retry round (built-in number-auto-retry) re-fetches the failed page
    expect(env.imageRequests.length).toBe(4);
    env.fail(env.imageRequests[3]);
    await flush();
    expect(env.imageRequests.length).toBe(5);
    env.fail(env.imageRequests[4]);
    await flush();
    expect(env.imageRequests.length).toBe(6);
    env.fail(env.imageRequests[5]);
    await flush();
    await flushAll();

    expect(env.imageRequests.length).toBe(6);
    expect(env.imagePageRequests().length).toBe(6);
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    expect(resultPill()).toBe('失败');
    expect(panelText()).toContain('失败');
  });

  it('succeeds when a retried image request eventually returns an image', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 2 } });
    clickDownload();
    await flush();

    env.fail(env.imageRequests[0]);
    await flush();
    expect(env.imageRequests.length).toBe(2);
    expect(env.imagePageRequests().length).toBe(2);

    env.respondSuccess(env.imageRequests[1]);
    await flush();
    await flushAll();

    expect(env.imageRequests.length).toBe(2);
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    expect(resultPill()).toBe('已完成');
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
  });

  it('re-fetches the /s/ page on image network error and uses the fresh image URL', async () => {
    let pageCalls = 0;
    const env = createEnv({
      pageCount: 1,
      parseImagePage: () => {
        pageCalls++;
        return {
          imageURL: `https://node${pageCalls}.hath.network/h/fullimg.php?page=${pageCalls}`,
          fileName: 'page-1.jpg',
          nextNL: null,
        };
      },
    });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imagePageRequests().length).toBe(1);
    expect(env.imageRequests.length).toBe(1);
    expect(env.imageRequests[0].url).toBe('https://node1.hath.network/h/fullimg.php?page=1');

    env.fail(env.imageRequests[0]);
    await flush();
    expect(env.imagePageRequests().length).toBe(2);
    expect(env.imageRequests.length).toBe(2);
    expect(env.imageRequests[1].url).toBe('https://node2.hath.network/h/fullimg.php?page=2');

    env.respondSuccess(env.imageRequests[1]);
    await flush();
    await flushAll();
    expect(resultPill()).toBe('已完成');
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
  });

  it('pauses without scheduling new requests and resumes from checkFailed', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);

    clickAction('pause-current');
    expect(getShadow().querySelector('[data-action="pause-current"]').textContent).toContain('继续');
    expect(panelText()).toContain('已暂停');

    env.respondSuccess(env.imageRequests[0]);
    await flush();
    expect(env.imageRequests.length).toBe(1);

    clickAction('pause-current');
    await flush();
    expect(env.imageRequests.length).toBe(2);
    expect(env.imageRequestForPage(2)).toBeTruthy();

    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-2.jpg')).not.toBeNull();
  });

  it('releases a failed retry slot while paused and re-fetches it on resume', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);

    clickAction('pause-current');
    env.fail(env.imageRequests[0]);
    await flush();
    expect(env.imageRequests.length).toBe(1);

    clickAction('pause-current');
    await flush();
    expect(env.imageRequests.length).toBe(2);
    expect(env.imagePageRequests().length).toBe(2);

    env.respondSuccess(env.imageRequests[1]);
    await flush();
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
  });

  it('cancels a quota-paused download by aborting in-flight requests and saving downloaded images', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(2);
    const secondRequest = env.imageRequestForPage(2);

    env.respondQuota(env.imageRequestForPage(1));
    await flush();
    expect(rowStatus(0)).toBe('失败！(额度/GP 不足)');
    expect(rowClass(0)).toBe('ehD-page-row ehD-page-row--failed');
    expect(getShadow().querySelector('[data-action="pause-cancel"]')).not.toBeNull();

    clickAction('pause-cancel');
    expect(secondRequest.aborted).toBe(true);
    await flush();
    await flushAll();
    expect(env.imageRequests.length).toBe(2);
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);

    secondRequest.details.onload({
      status: 200,
      statusText: 'OK',
      readyState: 4,
      finalUrl: secondRequest.url,
      responseHeaders: 'content-type: image/jpeg',
      response: new ArrayBuffer(100),
    });
    await flush();
    expect(env.clickedDownloads.length).toBe(1);
  });

  it('maps pagesRange to imageData indices and fetches only the selected pages', async () => {
    const env = createEnv({ pageCount: 4 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1 }, range: '2-3' });
    clickDownload();
    await flush();

    const imagePageUrls = env.imagePageRequests().map((handle) => handle.url).sort();
    expect(imagePageUrls).toEqual([
      `https://e-hentai.org/s/${PAGE_TOKEN}/12345-2`,
      `https://e-hentai.org/s/${PAGE_TOKEN}/12345-3`,
    ]);
    expect(env.imageRequests.length).toBe(2);
    expect(env.imageRequestForPage(2)).toBeTruthy();
    expect(env.imageRequestForPage(3)).toBeTruthy();
    expect(env.imageRequestForPage(1)).toBeUndefined();
    expect(env.imageRequestForPage(4)).toBeUndefined();
    expect(getShadow().querySelectorAll('.ehD-page-row').length).toBe(2);
    expect(rowEl(0).querySelector('.ehD-page-idx').textContent).toBe('#02');
    expect(rowEl(1).querySelector('.ehD-page-idx').textContent).toBe('#03');

    env.respondSuccess(env.imageRequestForPage(2));
    env.respondSuccess(env.imageRequestForPage(3));
    await flush();
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-2.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-3.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-1.jpg')).toBeNull();
    expect(zip.file('12345_abcdef0123/page-4.jpg')).toBeNull();
  });

  it('renames duplicate image names and triggers zip generation after all pages complete', async () => {
    const env = createEnv({
      pageCount: 2,
      parseImagePage: () => ({
        imageURL: 'https://img.example/fullimg.php?page=1',
        fileName: '001.jpg',
        nextNL: null,
      }),
    });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(2);

    env.respondSuccess(env.imageRequests[0]);
    env.respondSuccess(env.imageRequests[1]);
    await flush();
    await flushAll();

    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    expect(resultPill()).toBe('已完成');
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/001.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/001 (2).jpg')).not.toBeNull();
  });

  it('handles partial failures through checkFailed and saves the downloaded images', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(2);

    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    env.fail(env.imageRequestForPage(2));
    await flush();
    expect(env.imageRequests.length).toBe(3);
    env.fail(env.imageRequestForPage(2));
    await flush();
    // auto-retry round
    expect(env.imageRequests.length).toBe(4);
    env.fail(env.imageRequestForPage(2));
    await flush();
    expect(env.imageRequests.length).toBe(5);
    env.fail(env.imageRequestForPage(2));
    await flush();

    expect(env.imageRequests.length).toBe(5);
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    expect(resultPill()).toBe('失败');
    expect(panelText()).toContain('1 页失败');
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-2.jpg')).toBeNull();
  });

  it('auto-retries failed pages once and succeeds when the retry returns an image', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(2);

    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    env.fail(env.imageRequestForPage(2));
    await flush();
    expect(env.imageRequests.length).toBe(3);
    env.fail(env.imageRequestForPage(2));
    await flush();

    expect(env.imageRequests.length).toBe(4);
    expect(env.imagePageRequests().length).toBe(4);
    expect(env.imageRequestForPage(2)).toBeTruthy();

    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    expect(resultPill()).toBe('已完成');
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-2.jpg')).not.toBeNull();
  });

  it('ignores stale callbacks from a previous download after retrying', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);
    const staleRequest = env.imageRequests[0];

    clickAction('cancel-current');
    await flush();
    expect(staleRequest.aborted).toBe(true);
    expect(resultPill()).toBe('失败');

    clickAction('retry-current');
    await flush();
    await flush();
    await flush();
    expect(env.imageRequests.length).toBe(2);
    const currentRequest = env.imageRequests[1];

    staleRequest.details.onload({
      status: 200,
      statusText: 'OK',
      readyState: 4,
      finalUrl: staleRequest.url,
      responseHeaders: 'content-type: image/jpeg',
      response: new ArrayBuffer(100),
    });
    await flush();
    expect(env.clickedDownloads.length).toBe(0);

    env.respondSuccess(currentRequest);
    await flush();
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    expect(resultPill()).toBe('已完成');
  });

  it('counts page fetch failures as failed pages', async () => {
    const env = createEnv({
      pageCount: 1,
      onPageFetch: ({ handle, url, resolve, reject }) => {
        if (url.includes('/s/')) {
          const error = new Error('network');
          error.kind = 'network';
          reject(error);
        } else {
          const pageMatch = url.match(/[?&]p=(\d+)/);
          const pageIndex = pageMatch ? Number(pageMatch[1]) : 0;
          const responseText = galleryPageResponse(pageIndex, 1);
          resolve(handle.options.validate({ responseText, status: 200, responseURL: url, url }));
        }
      },
    });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();

    expect(env.imageRequests.length).toBe(0);
    await flushAll();
    expect(env.imagePageRequests().length).toBe(2);
    expect(resultPill()).toBe('失败');
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
  });

  it('aborts an in-flight image request through the delegated abort button and recovers via 继续下载', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);
    const firstRequest = env.imageRequests[0];

    const abortButton = getShadow().querySelector('.ehD-page-row[data-page-row="0"] .ehD-page-abort');
    expect(abortButton).not.toBeNull();
    abortButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();

    expect(firstRequest.aborted).toBe(true);
    expect(env.imageRequests.length).toBe(1);
    expect(rowClass(0)).toBe('ehD-page-row ehD-page-row--failed');
    expect(rowStatus(0)).toBe('失败！(用户中止)');
    const retryButton = rowEl(0).querySelector('[data-action="retry-page"]');
    expect(retryButton).not.toBeNull();
    expect(retryButton.textContent).toBe('继续下载');
    expect(rowEl(0).querySelector('[data-action="abort-page"]')).toBeNull();
    expect(resultPill()).toContain('下载中');
    expect(getShadow().querySelector('[data-action="retry-current"]')).toBeNull();

    retryButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();
    expect(env.imageRequests.length).toBe(2);
    expect(rowClass(0)).not.toContain('--failed');
    expect(rowEl(0).querySelector('[data-action="abort-page"]')).not.toBeNull();

    env.respondSuccess(env.imageRequests[1]);
    await flush();
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    expect(resultPill()).toBe('已完成');
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
  });

  it('retries a network-failed page row through 继续下载 while other pages continue and completes the zip', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(2);

    env.fail(env.imageRequestForPage(2));
    await flush();
    expect(env.imageRequests.length).toBe(3);
    env.fail(env.imageRequestForPage(2));
    await vi.advanceTimersByTimeAsync(120);
    await flush();

    expect(rowClass(1)).toBe('ehD-page-row ehD-page-row--failed');
    expect(rowStatus(1)).toBe('失败！(网络错误)');
    const retryButton = rowEl(1).querySelector('[data-action="retry-page"]');
    expect(retryButton).not.toBeNull();
    expect(retryButton.textContent).toBe('继续下载');
    expect(rowEl(1).querySelector('[data-action="abort-page"]')).toBeNull();
    expect(rowEl(0).querySelector('[data-action="abort-page"]')).not.toBeNull();

    retryButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();
    expect(rowEl(1).querySelector('[data-action="abort-page"]')).not.toBeNull();
    expect(rowEl(1).querySelector('[data-action="retry-page"]')).toBeNull();
    const retried = env.imageRequests.filter((record) => !record.completed && /[?&]page=2/.test(record.url));
    expect(retried.length).toBe(1);

    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    env.respondSuccess(retried[0]);
    await flush();
    await flushAll();
    expect(resultPill()).toBe('已完成');
    const zip = await loadZip(env.createdBlobs[0]);
    const names = Object.keys(zip.files).filter((name) => !name.endsWith('/')).sort();
    expect(names).toEqual(['12345_abcdef0123/page-1.jpg', '12345_abcdef0123/page-2.jpg']);
  });

  it('queues a retried page while paused and downloads it after resume', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);

    clickAction('pause-current');
    await flush();
    const abortButton = rowEl(0).querySelector('[data-action="abort-page"]');
    expect(abortButton).not.toBeNull();
    abortButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();
    expect(env.imageRequests[0].aborted).toBe(true);
    expect(rowClass(0)).toBe('ehD-page-row ehD-page-row--failed');
    expect(rowStatus(0)).toBe('失败！(用户中止)');

    const retryButton = rowEl(0).querySelector('[data-action="retry-page"]');
    expect(retryButton.textContent).toBe('继续下载');
    retryButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();
    expect(env.imageRequests.length).toBe(1);
    expect(rowClass(0)).toBe('ehD-page-row ehD-page-row--waiting');
    expect(rowStatus(0)).toBe('等待中…');

    clickAction('pause-current');
    await flush();
    expect(env.imageRequests.length).toBe(2);
    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    expect(env.imageRequests.length).toBe(3);
    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    await flushAll();
    expect(resultPill()).toBe('已完成');
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-2.jpg')).not.toBeNull();
  });

  it('keeps whole-download 重试失败页 working when user-aborted and network-failed pages are mixed', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(2);

    const abortButton = rowEl(0).querySelector('[data-action="abort-page"]');
    abortButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();
    expect(rowClass(0)).toBe('ehD-page-row ehD-page-row--failed');
    expect(rowStatus(0)).toBe('失败！(用户中止)');
    expect(rowClass(1)).toBe('ehD-page-row ehD-page-row--downloading');

    for (let i = 0; i < 10; i++) {
      const pending = env.imageRequests.filter((record) => !record.completed && /[?&]page=2/.test(record.url));
      if (!pending.length) break;
      env.fail(pending[pending.length - 1]);
      await flush();
    }
    await flushAll();
    expect(resultPill()).toBe('失败');
    expect(env.clickedDownloads.length).toBe(1);
    const partialZip = await loadZip(env.createdBlobs[0]);
    expect(partialZip.file('12345_abcdef0123/page-1.jpg')).toBeNull();
    expect(partialZip.file('12345_abcdef0123/page-2.jpg')).toBeNull();

    clickAction('retry-current');
    await flush();
    for (let round = 0; round < 10; round++) {
      const pending = env.imageRequests.filter((record) => !record.completed);
      for (const record of pending) env.respondSuccess(record);
      await flush();
      if (!pending.length && resultPill() === '已完成') break;
    }
    await flushAll();
    expect(resultPill()).toBe('已完成');
    const finalZip = await loadZip(env.createdBlobs[env.createdBlobs.length - 1]);
    const names = Object.keys(finalZip.files).filter((name) => !name.endsWith('/')).sort();
    expect(names).toEqual(['12345_abcdef0123/page-1.jpg', '12345_abcdef0123/page-2.jpg']);
  });

  it('cancels an in-flight download from the panel cancel button and saves downloaded images', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(2);
    const firstRequest = env.imageRequestForPage(1);
    const secondRequest = env.imageRequestForPage(2);

    env.respondSuccess(firstRequest);
    await flush();
    expect(secondRequest.aborted).toBe(false);

    const cancelButton = clickAction('cancel-current');
    expect(cancelButton.textContent).toContain('取消下载');
    await flush();
    await flushAll();

    expect(secondRequest.aborted).toBe(true);
    expect(env.imageRequests.length).toBe(2);
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-2.jpg')).toBeNull();
    expect(resultPill()).toBe('失败');
  });

  it('coalesces progress-driven renders into the 120 ms refresh while keeping completion immediate', async () => {
    const env = createEnv({ pageCount: 4 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(rowEl(0)).not.toBeNull();
    expect(rowEl(3)).not.toBeNull();
    const before = renderCount;

    env.respondSuccess(env.imageRequests[0]);
    await flush();
    expect(renderCount).toBe(before);
    expect(rowClass(0)).toBe('ehD-page-row ehD-page-row--downloading');

    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    expect(renderCount).toBe(before);

    await vi.advanceTimersByTimeAsync(120);
    await Promise.resolve();
    flushFrames();
    expect(renderCount).toBe(before + 1);
    expect(rowClass(0)).toBe('ehD-page-row ehD-page-row--done');
    expect(rowStatus(0)).toBe('成功！');
    expect(rowClass(1)).toBe('ehD-page-row ehD-page-row--done');
    expect(rowClass(2)).toBe('ehD-page-row ehD-page-row--downloading');

    const beforeDone = renderCount;
    const doneFakeTime = Date.now();
    env.respondSuccess(env.imageRequestForPage(3));
    await flush();
    env.respondSuccess(env.imageRequestForPage(4));
    await flush();
    expect(await waitForReal(() => resultPill() === '已完成')).toBe(true);
    expect(Date.now() - doneFakeTime).toBeLessThan(120);
    expect(renderCount).toBeGreaterThan(beforeDone);
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-4.jpg')).not.toBeNull();
  });

  it('renders a failed item immediately after its final failure', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    const failFakeTime = Date.now();
    const beforeFail = renderCount;
    for (let i = 0; i < 6; i++) {
      const pending = env.imageRequests.filter((record) => !record.completed);
      if (!pending.length) break;
      env.fail(pending[pending.length - 1]);
      await flush();
    }
    expect(await waitForReal(() => resultPill() === '失败')).toBe(true);
    expect(Date.now() - failFakeTime).toBeLessThan(120);
    expect(renderCount).toBeGreaterThan(beforeFail);
    expect(panelText()).toContain('失败');
  });

  it('retrying a partially failed item re-fetches only failed pages and appends a continuation part', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(2);

    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    for (let i = 0; i < 4; i++) {
      const pending = env.imageRequests.filter((record) => !record.completed && /[?&]page=2/.test(record.url));
      if (!pending.length) break;
      env.fail(pending[0]);
      await flush();
    }
    await flushAll();
    expect(resultPill()).toBe('失败');
    expect(env.clickedDownloads.length).toBe(1);
    const partialZip = await loadZip(env.createdBlobs[0]);
    expect(partialZip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(partialZip.file('12345_abcdef0123/page-2.jpg')).toBeNull();
    const page1RequestsBeforeRetry = countRequestsByPage(env)[1];
    expect(page1RequestsBeforeRetry).toBe(1);

    clickAction('retry-current');
    await flush();
    expect(env.imageRequests.filter((record) => !record.completed).length).toBeGreaterThan(0);
    expect(countRequestsByPage(env)[1]).toBe(page1RequestsBeforeRetry);
    for (let round = 0; round < 10; round++) {
      const pending = env.imageRequests.filter((record) => !record.completed);
      for (const record of pending) env.respondSuccess(record);
      await flush();
      if (!pending.length && resultPill() === '已完成') break;
    }
    await flushAll();
    expect(resultPill()).toBe('已完成');
    expect(countRequestsByPage(env)[1]).toBe(page1RequestsBeforeRetry);
    expect(env.clickedDownloads.map((download) => download.download)).toEqual([
      'Sample Gallery Title.zip',
      'Sample Gallery Title.part2.zip',
    ]);
    const finalPart = await loadZip(env.createdBlobs[env.createdBlobs.length - 1]);
    expect(finalPart.file('12345_abcdef0123/page-1.jpg')).toBeNull();
    expect(finalPart.file('12345_abcdef0123/page-2.jpg')).not.toBeNull();
    expect(await collectZipEntryNames(env.createdBlobs)).toEqual([
      '12345_abcdef0123/page-1.jpg',
      '12345_abcdef0123/page-2.jpg',
    ]);
  });

  it('retrying a 4-page partial failure only requests pages 3-4 and completes all pages in order', async () => {
    const env = createEnv({ pageCount: 4 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    for (let i = 0; i < 20 && resultPill() !== '失败'; i++) {
      const pending = env.imageRequests.filter((record) => !record.completed);
      if (!pending.length) break;
      for (const record of pending) env.fail(record);
      await flush();
    }
    await flushAll();
    expect(resultPill()).toBe('失败');
    expect(env.clickedDownloads.map((download) => download.download)).toEqual(['Sample Gallery Title.zip']);
    expect(await collectZipEntryNames([env.createdBlobs[0]])).toEqual([
      '12345_abcdef0123/page-1.jpg',
      '12345_abcdef0123/page-2.jpg',
    ]);
    const before = countRequestsByPage(env);

    clickAction('retry-current');
    await flush();
    for (let round = 0; round < 20 && resultPill() !== '已完成'; round++) {
      const pending = env.imageRequests.filter((record) => !record.completed);
      if (!pending.length) {
        await flush();
        continue;
      }
      for (const record of pending) env.respondSuccess(record);
      await flush();
    }
    await flushAll();
    expect(resultPill()).toBe('已完成');
    const after = countRequestsByPage(env);
    expect(after[1]).toBe(before[1]);
    expect(after[2]).toBe(before[2]);
    expect(after[3]).toBe(before[3] + 1);
    expect(after[4]).toBe(before[4] + 1);
    expect(env.clickedDownloads.map((download) => download.download)).toEqual([
      'Sample Gallery Title.zip',
      'Sample Gallery Title.part2.zip',
    ]);
    expect(await collectZipEntryNames(env.createdBlobs)).toEqual([
      '12345_abcdef0123/page-1.jpg',
      '12345_abcdef0123/page-2.jpg',
      '12345_abcdef0123/page-3.jpg',
      '12345_abcdef0123/page-4.jpg',
    ]);
  });

  it('retrying a middle failed page delivers it once in a continuation part', async () => {
    const env = createEnv({ pageCount: 3 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    for (let i = 0; i < 8; i++) {
      const pending = env.imageRequests.filter((record) => !record.completed && /[?&]page=2/.test(record.url));
      if (!pending.length) break;
      env.fail(pending[0]);
      await flush();
    }
    env.respondSuccess(env.imageRequestForPage(3));
    await flush();
    await flushAll();
    expect(resultPill()).toBe('失败');
    expect(await collectZipEntryNames([env.createdBlobs[0]])).toEqual([
      '12345_abcdef0123/page-1.jpg',
      '12345_abcdef0123/page-3.jpg',
    ]);
    const before = countRequestsByPage(env);

    clickAction('retry-current');
    await flush();
    for (let round = 0; round < 10 && resultPill() !== '已完成'; round++) {
      const pending = env.imageRequests.filter((record) => !record.completed);
      if (!pending.length) {
        await flush();
        continue;
      }
      for (const record of pending) env.respondSuccess(record);
      await flush();
    }
    await flushAll();
    expect(resultPill()).toBe('已完成');
    const after = countRequestsByPage(env);
    expect(after[1]).toBe(before[1]);
    expect(after[3]).toBe(before[3]);
    expect(after[2]).toBe(before[2] + 1);
    expect(await collectZipEntryNames(env.createdBlobs)).toEqual([
      '12345_abcdef0123/page-1.jpg',
      '12345_abcdef0123/page-3.jpg',
      '12345_abcdef0123/page-2.jpg',
    ]);
    expect(await collectZipEntryNames([env.createdBlobs[env.createdBlobs.length - 1]])).toEqual([
      '12345_abcdef0123/page-2.jpg',
    ]);
  });

  it('re-downloading a completed item starts a fresh full download', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    await flushAll();
    expect(resultPill()).toBe('已完成');
    expect(countRequestsByPage(env)).toMatchObject({ 1: 1, 2: 1 });
    expect(env.clickedDownloads.length).toBe(1);

    clickAction('redownload-current');
    await flush();
    await flush();
    for (let round = 0; round < 20 && resultPill() !== '已完成'; round++) {
      const pending = env.imageRequests.filter((record) => !record.completed);
      if (!pending.length) {
        await flush();
        continue;
      }
      for (const record of pending) env.respondSuccess(record);
      await flush();
    }
    await flushAll();
    expect(resultPill()).toBe('已完成');
    expect(countRequestsByPage(env)).toMatchObject({ 1: 2, 2: 2 });
    expect(env.clickedDownloads.map((download) => download.download)).toEqual([
      'Sample Gallery Title.zip',
      'Sample Gallery Title.zip',
    ]);
    expect(await collectZipEntryNames([env.createdBlobs[env.createdBlobs.length - 1]])).toEqual([
      '12345_abcdef0123/page-1.jpg',
      '12345_abcdef0123/page-2.jpg',
    ]);
  });

  it('retrying a partially failed legacy File System Access item only re-fetches failed pages', async () => {
    const chunks = [];
    const writer = {
      write: vi.fn(async (chunk) => {
        chunks.push(chunk);
      }),
      close: vi.fn(async () => {}),
      abort: vi.fn(async () => {}),
    };
    const fileHandle = { createWritable: vi.fn(async () => writer) };
    window.showSaveFilePicker = vi.fn(async () => fileHandle);
    try {
      const env = createEnv({ pageCount: 2 });
      await loadApp(env, {
        settings: { 'thread-count': 2, 'retry-count': 1, 'store-in-fs': true },
        galleryHtml: galleryHtml(2).replace('12.34 MiB', '350 MiB'),
      });
      clickDownload();
      await flush();
      expect(env.imageRequests.length).toBe(2);
      env.respondSuccess(env.imageRequestForPage(1));
      await flush();
      for (let i = 0; i < 4; i++) {
        const pending = env.imageRequests.filter((record) => !record.completed && /[?&]page=2/.test(record.url));
        if (!pending.length) break;
        env.fail(pending[0]);
        await flush();
      }
      await flushAll();
      expect(resultPill()).toBe('失败');
      expect(writer.close).toHaveBeenCalled();
      expect(await collectZipEntryNamesFromChunks(chunks)).toEqual(['12345_abcdef0123/page-1.jpg']);
      const before = countRequestsByPage(env);
      expect(before[1]).toBe(1);

      clickAction('retry-current');
      await flush();
      for (let round = 0; round < 10 && resultPill() !== '已完成'; round++) {
        const pending = env.imageRequests.filter((record) => !record.completed);
        if (!pending.length) {
          await flush();
          continue;
        }
        for (const record of pending) env.respondSuccess(record);
        await flush();
      }
      await flushAll();
      expect(resultPill()).toBe('已完成');
      const after = countRequestsByPage(env);
      expect(after[1]).toBe(before[1]);
      expect(after[2]).toBe(before[2] + 1);
      expect(env.clickedDownloads.map((download) => download.download)).toEqual(['Sample Gallery Title.zip']);
      expect(await collectZipEntryNames([env.createdBlobs[env.createdBlobs.length - 1]])).toEqual([
        '12345_abcdef0123/page-1.jpg',
        '12345_abcdef0123/page-2.jpg',
      ]);
    } finally {
      delete window.showSaveFilePicker;
    }
  });

  it('recovers a manually retried aborted page in index order before finalizing', async () => {
    const env = createEnv({ pageCount: 3 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    const abortButton = rowEl(0).querySelector('[data-action="abort-page"]');
    abortButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();
    expect(rowClass(0)).toBe('ehD-page-row ehD-page-row--failed');
    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    env.respondSuccess(env.imageRequestForPage(3));
    await flush();
    expect(resultPill()).toContain('下载中');
    const retryButton = rowEl(0).querySelector('[data-action="retry-page"]');
    expect(retryButton).not.toBeNull();
    retryButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();
    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    await flushAll();
    expect(resultPill()).toBe('已完成');
    expect(await collectZipEntryNames(env.createdBlobs)).toEqual([
      '12345_abcdef0123/page-1.jpg',
      '12345_abcdef0123/page-2.jpg',
      '12345_abcdef0123/page-3.jpg',
    ]);
  });

  it('recovers an early failed page through the automatic retry in index order', async () => {
    const env = createEnv({ pageCount: 3 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(2);
    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    expect(env.imageRequestForPage(3)).toBeTruthy();
    env.respondSuccess(env.imageRequestForPage(3));
    await flush();
    const page2 = env.imageRequestForPage(2);
    env.fail(page2);
    await flush();
    const retry = env.imageRequests.filter((record) => !record.completed && /[?&]page=2/.test(record.url))[0];
    expect(retry).toBeTruthy();
    env.fail(retry);
    await flush();
    const autoRetry = env.imageRequests.filter((record) => !record.completed && /[?&]page=2/.test(record.url))[0];
    expect(autoRetry).toBeTruthy();
    env.respondSuccess(autoRetry);
    await flush();
    await flushAll();
    expect(resultPill()).toBe('已完成');
    expect(countRequestsByPage(env)[1]).toBe(1);
    expect(countRequestsByPage(env)[3]).toBe(1);
    expect(await collectZipEntryNames(env.createdBlobs)).toEqual([
      '12345_abcdef0123/page-1.jpg',
      '12345_abcdef0123/page-2.jpg',
      '12345_abcdef0123/page-3.jpg',
    ]);
  });

  it('skips a permanently failed first page so later pages still archive in order', async () => {
    const env = createEnv({ pageCount: 4 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    for (let i = 0; i < 8; i++) {
      const pending = env.imageRequests.filter((record) => !record.completed && /[?&]page=1/.test(record.url));
      if (!pending.length) break;
      env.fail(pending[0]);
      await flush();
    }
    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    env.respondSuccess(env.imageRequestForPage(3));
    await flush();
    env.respondSuccess(env.imageRequestForPage(4));
    await flush();
    await flushAll();
    expect(resultPill()).toBe('失败');
    expect(env.clickedDownloads.map((download) => download.download)).toEqual(['Sample Gallery Title.zip']);
    expect(await collectZipEntryNames(env.createdBlobs)).toEqual([
      '12345_abcdef0123/page-2.jpg',
      '12345_abcdef0123/page-3.jpg',
      '12345_abcdef0123/page-4.jpg',
    ]);
  });

  it('retrying an all-failed item reuses the streaming session for the retried pages', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    for (let i = 0; i < 6; i++) {
      const pending = env.imageRequests.filter((record) => !record.completed);
      if (!pending.length) break;
      env.fail(pending[pending.length - 1]);
      await flush();
    }
    await flushAll();
    expect(resultPill()).toBe('失败');
    expect(env.clickedDownloads.length).toBe(1);
    const emptyZip = await loadZip(env.createdBlobs[0]);
    expect(emptyZip.file('12345_abcdef0123/page-1.jpg')).toBeNull();

    clickAction('retry-current');
    await flush();
    const retryRequest = env.imageRequests[env.imageRequests.length - 1];
    env.respondSuccess(retryRequest);
    await flush();
    await flushAll();
    expect(resultPill()).toBe('已完成');
    expect(env.clickedDownloads.length).toBe(2);
    const finalZip = await loadZip(env.createdBlobs[1]);
    expect(finalZip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
  });

  it('force save downloads a snapshot zip of downloaded pages without interrupting the download', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);

    env.respondSuccess(env.imageRequests[0]);
    await flush();
    expect(env.imageRequests.length).toBe(2);

    clickAction('force-save');
    await flush();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const snapshotZip = await loadZip(env.createdBlobs[0]);
    expect(snapshotZip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(snapshotZip.file('12345_abcdef0123/page-2.jpg')).toBeNull();

    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    await flushAll();
    expect(env.clickedDownloads.length).toBe(2);
    expect(env.clickedDownloads[1]).toEqual({ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' });
    const finalZip = await loadZip(env.createdBlobs[1]);
    expect(finalZip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(finalZip.file('12345_abcdef0123/page-2.jpg')).not.toBeNull();
    expect(resultPill()).toBe('已完成');
  });

  it('previews a single zip for small galleries and split part names for large ones', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    env.respondSuccess(env.imageRequests[0]);
    await flush();
    await flushAll();
    clickAction('tab', '[data-tab="list"]');
    await flush();
    expect(panelText()).not.toContain('12345_abcdef0123/Sample Gallery Title.zip');
    clickAction('toggle-item-detail');
    await flush();
    const smallDetail = getShadow().querySelector('.ehD-queue-detail-panel');
    expect(smallDetail).not.toBeNull();
    expect(smallDetail.textContent).toContain('12345_abcdef0123/Sample Gallery Title.zip');
    expect(smallDetail.textContent).not.toContain('.part1.zip');
    expect(smallDetail.querySelector('.ehD-split-title')).toBeNull();
  });

  it('previews part names for large galleries from the estimated gallery size', async () => {
    const env = createEnv({ pageCount: 1 });
    const bigGallery = galleryHtml(1).replace('12.34 MiB', '2.0 GiB');
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 }, galleryHtml: bigGallery });
    clickDownload();
    await flush();
    env.respondSuccess(env.imageRequests[0]);
    await flush();
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    clickAction('tab', '[data-tab="list"]');
    await flush();
    expect(panelText()).not.toContain('Sample Gallery Title.part1.zip');
    clickAction('toggle-item-detail');
    await flush();
    const largeDetail = getShadow().querySelector('.ehD-queue-detail-panel');
    expect(largeDetail).not.toBeNull();
    expect(largeDetail.textContent).toContain('12345_abcdef0123/Sample Gallery Title.part1.zip … Sample Gallery Title.part3.zip');
  });

  it('cancels without saving when no page has been downloaded yet', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);
    const request = env.imageRequests[0];

    clickAction('cancel-current');
    await flush();
    await flushAll();

    expect(request.aborted).toBe(true);
    expect(env.clickedDownloads).toEqual([]);
    expect(resultPill()).toBe('失败');
    const saved = JSON.parse(env.storedList);
    expect(saved.items[0].status).toBe('failed');
    expect(saved.items[0].error).toBe('cancelled');
  });
});

describe('gallery metadata files in zip downloads (v2.0.91)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    renderCount = 0;
    installRenderCounter();
    frames.length = 0;
    globalThis.requestAnimationFrame = (callback) => {
      frames.push(callback);
      return frames.length;
    };
    globalThis.cancelAnimationFrame = () => {};
    window.requestAnimationFrame = globalThis.requestAnimationFrame;
    window.cancelAnimationFrame = globalThis.cancelAnimationFrame;
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
    mocks.fetchPage.mockReset();
    mocks.fetchPageWithRetry.mockReset();
    mocks.fetchPagesPool.mockReset();
    mocks.gmRequest.mockReset();
    mocks.gmXmlHttpRequest.mockReset();
    mocks.parseImagePage.mockReset();
  });

  afterEach(() => {
    Object.defineProperty(elementProto, 'innerHTML', originalInnerHTML);
    vi.useRealTimers();
    document.body.innerHTML = '';
    const host = document.getElementById('ehd-root');
    if (host) host.remove();
  });

  it('writes info.txt, info.json and the zip comment when the three metadata settings are enabled', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, {
      settings: {
        'thread-count': 2,
        'retry-count': 1,
        'meta-txt': true,
        'meta-json': true,
        'meta-comment': true,
      },
    });
    clickDownload();
    await flush();
    env.respondSuccess(env.imageRequestForPage(1));
    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    await flushAll();

    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    const names = Object.keys(zip.files).filter((name) => !zip.files[name].dir);
    expect(names).toEqual([
      '12345_abcdef0123/page-1.jpg',
      '12345_abcdef0123/page-2.jpg',
      '12345_abcdef0123/info.txt',
      '12345_abcdef0123/info.json',
    ]);

    const infoJson = JSON.parse(readZipTextSync(zip, '12345_abcdef0123/info.json'));
    expect(infoJson).toMatchObject({
      schemaVersion: 1,
      gid: '12345',
      token: 'abcdef0123',
      url: 'http://localhost:3000/g/12345/abcdef0123/',
      host: 'localhost',
      title: 'Sample Gallery Title',
      subtitle: 'Sample Subtitle',
      category: 'Doujinshi',
      uploader: 'uploader',
      posted: '2026-12-01 12:34',
      pages: 2,
      tags: ['someone'],
      selectedPages: 2,
      scriptVersion: '2.0.91',
    });
    expect(infoJson.fileSizeKB).toBeCloseTo(12646.4, 3);
    expect(Number.isNaN(Date.parse(infoJson.downloadedAt))).toBe(false);

    const infoTxt = readZipTextSync(zip, '12345_abcdef0123/info.txt');
    expect(infoTxt).toContain('标题：Sample Gallery Title');
    expect(infoTxt).toContain('URL：http://localhost:3000/g/12345/abcdef0123/');
    expect(infoTxt).toContain('标签：someone');
    expect(infoTxt).toContain('已选页数：2');
    expect(infoTxt).toContain('脚本版本：2.0.91');

    expect(zip.comment).toContain('Sample Gallery Title');
    expect(zip.comment).toContain('http://localhost:3000/g/12345/abcdef0123/');
    expect(zip.comment).toContain('标签：someone');
  });

  it('omits metadata files and comment by default', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    env.respondSuccess(env.imageRequests[0]);
    await flush();
    await flushAll();
    const zip = await loadZip(env.createdBlobs[0]);
    const names = Object.keys(zip.files).filter((name) => !zip.files[name].dir);
    expect(names).toEqual(['12345_abcdef0123/page-1.jpg']);
    expect(zip.comment).toBeNull();
  });

  it('writes only info.txt when only meta-txt is enabled', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, {
      settings: {
        'thread-count': 1,
        'retry-count': 1,
        'meta-txt': true,
        'meta-json': false,
        'meta-comment': false,
      },
    });
    clickDownload();
    await flush();
    env.respondSuccess(env.imageRequests[0]);
    await flush();
    await flushAll();
    const zip = await loadZip(env.createdBlobs[0]);
    const names = Object.keys(zip.files).filter((name) => !zip.files[name].dir);
    expect(names).toEqual(['12345_abcdef0123/page-1.jpg', '12345_abcdef0123/info.txt']);
    expect(readZipTextSync(zip, '12345_abcdef0123/info.txt')).toContain('标题：Sample Gallery Title');
    expect(zip.comment).toBeNull();
  });

  it('records the selected page count from the page range in info.json', async () => {
    const env = createEnv({ pageCount: 4 });
    await loadApp(env, {
      settings: { 'thread-count': 2, 'retry-count': 1, 'meta-json': true },
      range: '2-3',
    });
    clickDownload();
    await flush();
    env.respondSuccess(env.imageRequestForPage(2));
    env.respondSuccess(env.imageRequestForPage(3));
    await flush();
    await flushAll();
    const zip = await loadZip(env.createdBlobs[0]);
    const names = Object.keys(zip.files).filter((name) => !zip.files[name].dir);
    expect(names).toEqual([
      '12345_abcdef0123/page-2.jpg',
      '12345_abcdef0123/page-3.jpg',
      '12345_abcdef0123/info.json',
    ]);
    const infoJson = JSON.parse(readZipTextSync(zip, '12345_abcdef0123/info.json'));
    expect(infoJson.pages).toBe(4);
    expect(infoJson.selectedPages).toBe(2);
    expect(zip.comment).toBeNull();
  });

  it('includes metadata files and comment in force-saved snapshots', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, {
      settings: {
        'thread-count': 1,
        'retry-count': 1,
        'meta-txt': true,
        'meta-json': true,
        'meta-comment': true,
      },
    });
    clickDownload();
    await flush();
    env.respondSuccess(env.imageRequests[0]);
    await flush();
    clickAction('force-save');
    await flush();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const snapshotZip = await loadZip(env.createdBlobs[0]);
    expect(snapshotZip.file('12345_abcdef0123/info.txt')).not.toBeNull();
    expect(snapshotZip.file('12345_abcdef0123/info.json')).not.toBeNull();
    expect(snapshotZip.comment).toContain('Sample Gallery Title');

    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    await flushAll();
    expect(env.clickedDownloads.length).toBe(2);
    const finalZip = await loadZip(env.createdBlobs[1]);
    expect(finalZip.file('12345_abcdef0123/info.txt')).not.toBeNull();
    expect(finalZip.file('12345_abcdef0123/info.json')).not.toBeNull();
    expect(finalZip.comment).toContain('Sample Gallery Title');
    expect(readZipTextSync(finalZip, '12345_abcdef0123/info.json')).toContain('"selectedPages": 2');
  });
});

async function loadZip(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  return JSZip.loadAsync(Buffer.from(new Uint8Array(arrayBuffer)));
}

function readZipTextSync(zip, name) {
  const file = zip.file(name);
  if (!file) return null;
  return new TextDecoder().decode(file._data.compressedContent);
}

function countRequestsByPage(env) {
  const counts = {};
  for (const record of env.imageRequests) {
    const match = record.url.match(/[?&]page=(\d+)/);
    if (!match) continue;
    const page = Number(match[1]);
    counts[page] = (counts[page] || 0) + 1;
  }
  return counts;
}

async function collectZipEntryNames(blobs) {
  const names = [];
  for (const blob of blobs) {
    const zip = await loadZip(blob);
    for (const name of Object.keys(zip.files)) {
      if (!zip.files[name].dir) names.push(name);
    }
  }
  return names;
}

async function collectZipEntryNamesFromChunks(chunks) {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  const zip = await JSZip.loadAsync(Buffer.from(bytes));
  return Object.keys(zip.files).filter((name) => !zip.files[name].dir);
}
