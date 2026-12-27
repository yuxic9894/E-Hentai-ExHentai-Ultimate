import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import JSZip from 'jszip';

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

function galleryPageResponse(pageIndex, pageCount) {
  const link = `https://e-hentai.org/s/aaa${pageIndex}/12345-${pageIndex + 1}`;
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
    'hide-image-limits': true,
    'hide-estimated-cost': true,
    'never-warn-peak-hours': true,
    'never-warn-limits': true,
    'never-warn-large-gallery': true,
    'save-info': 'none',
    'checksum': false,
    'thread-count': 1,
    'retry-count': 1,
    'store-in-fs': false,
    'save-as-cbz': false,
    'auto-download-cancel': true,
    'number-auto-retry': false,
    ...overrides,
  };
}

const realSetTimeout = globalThis.setTimeout;
const frames = [];

function flushFrames() {
  let guard = 0;
  while (frames.length && guard++ < 100) {
    const callback = frames.shift();
    callback(Date.now());
  }
}

async function flush() {
  await vi.advanceTimersByTimeAsync(0);
  await Promise.resolve();
  await Promise.resolve();
  await new Promise((resolve) => realSetTimeout(resolve, 0));
  await Promise.resolve();
  flushFrames();
  await Promise.resolve();
}

async function flushAll() {
  await vi.runAllTimersAsync();
  await new Promise((resolve) => realSetTimeout(resolve, 0));
  await Promise.resolve();
  flushFrames();
  await Promise.resolve();
}

async function loadApp(env, options = {}) {
  const settings = settingsFor(options.settings || {});
  const settingsJson = JSON.stringify(settings);
  document.body.innerHTML = galleryHtml(env.pageCount);
  window.history.replaceState({}, '', '/g/12345/abcdef0123/');
  document.title = 'Gallery';
  localStorage.clear();
  globalThis.GM.getValue.mockImplementation(async () => settingsJson);
  globalThis.GM_getValue.mockImplementation(() => settingsJson);
  globalThis.GM_setValue.mockImplementation(() => {});
  globalThis.GM.setValue.mockImplementation(async () => {});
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
  if (options.range) {
    // range input is created during import; set after import
  }
  vi.resetModules();
  await import('../src/main.js');
  await flush();
  if (options.range) {
    const rangeInput = document.querySelector('.ehD-range-label')?.parentElement?.querySelector('input')
      || Array.from(document.querySelectorAll('.ehD-box input[type="text"]')).find((el) => el.placeholder && el.placeholder.includes('例如'));
    if (rangeInput) rangeInput.value = options.range;
  }
  return env;
}

function clickDownload() {
  const links = Array.from(document.querySelectorAll('.ehD-box .g2 a'));
  const target = links.find((link) => link.textContent.includes('下载压缩包'));
  if (!target) throw new Error('download link not found');
  target.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function statusText() {
  const el = document.querySelector('.ehD-status');
  return el ? el.textContent : null;
}

function rowStatus(index) {
  const el = document.querySelector(`.ehD-pt tr[data-index="${index}"] .ehD-pt-status-text`);
  return el ? el.textContent : null;
}

function rowClass(index) {
  const el = document.querySelector(`.ehD-pt tr[data-index="${index}"]`);
  return el ? el.className : null;
}

function dialogText() {
  const el = document.querySelector('.ehD-dialog');
  return el ? el.textContent : '';
}

describe('download scheduler behavior (baseline)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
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
    vi.useRealTimers();
    document.body.innerHTML = '';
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
    expect(statusText()).toContain('总计：4');
    expect(statusText()).toContain('成功：4');
    expect(statusText()).toContain('失败：0');
  });

  it('retries failed image requests up to retry-count and counts final failures', async () => {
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
    expect(env.imageRequests.length).toBe(3);
    expect(env.imagePageRequests().length).toBe(3);
    expect(rowClass(0)).toBe('ehD-pt-item ehD-pt-failed');
    expect(dialogText()).toContain('获取图片失败');
    expect(dialogText()).toContain('失败页：1');
    expect(statusText()).toContain('总计：1');
    expect(statusText()).toContain('成功：0');
    expect(statusText()).toContain('失败：1');

    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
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
    expect(rowStatus(0)).toBe('成功！');
    expect(rowClass(0)).toBe('ehD-pt-item ehD-pt-succeed');
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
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
    expect(rowStatus(0)).toBe('成功！');
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
  });

  it('pauses without scheduling new requests and resumes from checkFailed', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1, 'force-pause': false } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);

    const pauseButton = document.querySelector('.ehD-pause');
    pauseButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    expect(pauseButton.textContent).toBe('继续');

    env.respondSuccess(env.imageRequests[0]);
    await flush();
    expect(env.imageRequests.length).toBe(1);
    expect(statusText()).toContain('成功：1');

    pauseButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    expect(pauseButton.textContent).toBe('暂停（正在下载的图片会继续完成）');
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
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1, 'force-pause': false } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);

    const pauseButton = document.querySelector('.ehD-pause');
    pauseButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    env.fail(env.imageRequests[0]);
    await flush();
    expect(env.imageRequests.length).toBe(1);
    expect(statusText()).toContain('下载中：0');

    pauseButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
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

  it('force-pause aborts in-flight requests and resumes them after unpausing', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1, 'force-pause': true } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);
    const firstRequest = env.imageRequests[0];

    const pauseButton = document.querySelector('.ehD-pause');
    pauseButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();
    expect(firstRequest.aborted).toBe(true);
    expect(rowStatus(0)).toBe('已强制暂停');
    expect(env.imageRequests.length).toBe(1);
    expect(statusText()).toContain('下载中：0');

    pauseButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();
    expect(env.imageRequests.length).toBe(2);
    expect(env.imageRequestForPage(1)).toBeTruthy();
    expect(env.imageRequestForPage(2)).toBeUndefined();

    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    expect(env.imageRequests.length).toBe(3);
    expect(env.imageRequestForPage(2)).toBeTruthy();
    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-2.jpg')).not.toBeNull();
  });

  it('cancels a quota-paused download by aborting in-flight requests and saving downloaded images', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1, 'auto-download-cancel': true } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(2);
    const secondRequest = env.imageRequestForPage(2);

    env.respondQuota(env.imageRequestForPage(1));
    await flush();
    expect(rowStatus(0)).toBe('失败！(额度/GP 不足)');
    expect(rowClass(0)).toBe('ehD-pt-item ehD-pt-failed');
    expect(statusText()).toContain('失败：1');
    const cancelButton = Array.from(document.querySelectorAll('.ehD-dialog button'))
      .find((button) => button.textContent === '取消下载');
    expect(cancelButton).toBeTruthy();

    cancelButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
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

  it('throttles page requests with delay-request using next slot timing', async () => {
    const env = createEnv({ pageCount: 3 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1, 'delay-request': 1 } });
    clickDownload();
    await flush();

    expect(env.imagePageRequests().length).toBe(0);
    expect(env.imageRequests.length).toBe(0);

    await vi.advanceTimersByTimeAsync(999);
    await flush();
    expect(env.imagePageRequests().length).toBe(0);
    expect(env.imageRequests.length).toBe(0);

    await vi.advanceTimersByTimeAsync(1);
    await flush();
    expect(env.imagePageRequests().length).toBe(1);
    expect(env.imageRequests.length).toBe(1);
    expect(env.imageRequestForPage(1)).toBeTruthy();

    await vi.advanceTimersByTimeAsync(1000);
    await flush();
    expect(env.imagePageRequests().length).toBe(2);
    expect(env.imageRequests.length).toBe(2);
    expect(env.imageRequestForPage(2)).toBeTruthy();

    env.respondSuccess(env.imageRequestForPage(1));
    await flush();
    expect(env.imageRequests.length).toBe(2);

    await vi.advanceTimersByTimeAsync(999);
    await flush();
    expect(env.imageRequests.length).toBe(2);

    await vi.advanceTimersByTimeAsync(1);
    await flush();
    expect(env.imageRequests.length).toBe(3);
    expect(env.imageRequestForPage(3)).toBeTruthy();

    env.respondSuccess(env.imageRequestForPage(2));
    env.respondSuccess(env.imageRequestForPage(3));
    await flush();
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-2.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-3.jpg')).not.toBeNull();
  });

  it('maps pagesRange to imageData indices and fetches only the selected pages', async () => {
    const env = createEnv({ pageCount: 4 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1 }, range: '2-3' });
    clickDownload();
    await flush();

    const imagePageUrls = env.imagePageRequests().map((handle) => handle.url).sort();
    expect(imagePageUrls).toEqual([
      'https://e-hentai.org/s/aaa1/12345-2',
      'https://e-hentai.org/s/aaa2/12345-3',
    ]);
    expect(env.imageRequests.length).toBe(2);
    expect(env.imageRequestForPage(2)).toBeTruthy();
    expect(env.imageRequestForPage(3)).toBeTruthy();
    expect(env.imageRequestForPage(1)).toBeUndefined();
    expect(env.imageRequestForPage(4)).toBeUndefined();
    expect(document.querySelectorAll('.ehD-pt tr').length).toBe(2);
    expect(document.querySelector('.ehD-pt tr[data-index="0"] .ehD-pt-name').textContent).toContain('#2');
    expect(document.querySelector('.ehD-pt tr[data-index="1"] .ehD-pt-name').textContent).toContain('#3');
    expect(statusText()).toContain('总计：2');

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
    expect(dialogText()).toContain('正在生成 Zip 文件');
    expect(dialogText()).toContain('下载完成时间');
    expect(statusText()).toContain('成功：2');
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/001.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/001 (2).jpg')).not.toBeNull();
  });

  it('handles partial failures through checkFailed and saves the downloaded images', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1, 'auto-download-cancel': true } });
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

    expect(env.imageRequests.length).toBe(3);
    expect(dialogText()).toContain('获取图片失败');
    expect(dialogText()).toContain('失败页：2');
    expect(statusText()).toContain('总计：2');
    expect(statusText()).toContain('成功：1');
    expect(statusText()).toContain('失败：1');

    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-2.jpg')).toBeNull();
  });

  it('retries all failed pages when number-auto-retry is enabled', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1, 'number-auto-retry': true } });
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
    expect(statusText()).toContain('失败：0');

    env.respondSuccess(env.imageRequestForPage(2));
    await flush();
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-2.jpg')).not.toBeNull();
  });

  it('ignores stale callbacks from a previous download after restarting', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 }, confirm: () => true });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);
    const staleRequest = env.imageRequests[0];

    clickDownload();
    await flush();
    expect(staleRequest.aborted).toBe(true);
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
    expect(statusText()).toContain('成功：0');
    expect(env.clickedDownloads.length).toBe(0);

    env.respondSuccess(currentRequest);
    await flush();
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    expect(statusText()).toContain('成功：1');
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
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1, 'auto-download-cancel': true } });
    clickDownload();
    await flush();

    expect(env.imageRequests.length).toBe(0);
    expect(rowStatus(0)).toBe('获取链接失败');
    expect(rowClass(0)).toBe('ehD-pt-item ehD-pt-failed');
    expect(dialogText()).toContain('获取图片失败');
    expect(dialogText()).toContain('失败页：1');
    expect(statusText()).toContain('失败：1');

    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
  });

  it('shows progress in the title when blurred or hidden and restores it on focus', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1, 'status-in-title': 'blur' } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);
    expect(document.title).toBe('Gallery');

    window.dispatchEvent(new window.Event('blur'));
    expect(document.title).toBe('[↓ 0/1] Gallery');

    window.dispatchEvent(new window.Event('focus'));
    expect(document.title).toBe('Gallery');

    let hidden = true;
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => hidden,
    });
    try {
      document.dispatchEvent(new window.Event('visibilitychange'));
      expect(document.title).toBe('[↓ 0/1] Gallery');

      hidden = false;
      document.dispatchEvent(new window.Event('visibilitychange'));
      expect(document.title).toBe('Gallery');
    } finally {
      delete document.hidden;
    }

    env.respondSuccess(env.imageRequests[0]);
    await flush();
    await flushAll();
    expect(env.clickedDownloads.length).toBe(1);
  });

  it('keeps the title status visible in always mode', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1, 'status-in-title': 'always' } });
    expect(document.title).toBe('[↓] Gallery');

    clickDownload();
    await flush();
    expect(document.title).toBe('[↓ 0/1] Gallery');

    env.respondSuccess(env.imageRequests[0]);
    await flush();
    await flushAll();
    expect(document.title).toBe('[√] Gallery');
  });

  it('aborts an in-flight image request through the delegated abort button', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);
    const firstRequest = env.imageRequests[0];

    const abortButton = document.querySelector('.ehD-pt tr[data-index="0"] .ehD-pt-abort');
    expect(abortButton).not.toBeNull();
    abortButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();

    expect(firstRequest.aborted).toBe(true);
    expect(rowStatus(0)).toBe('失败！(用户中止)');
    expect(env.imageRequests.length).toBe(2);

    env.respondSuccess(env.imageRequests[1]);
    await flush();
    await flushAll();
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
  });

  it('opens the image URL on ctrl/alt click of the row name', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);

    const nameCell = document.querySelector('.ehD-pt tr[data-index="0"] .ehD-pt-name');
    expect(nameCell).not.toBeNull();

    nameCell.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    expect(window.open).not.toHaveBeenCalled();

    nameCell.dispatchEvent(new window.MouseEvent('click', { bubbles: true, ctrlKey: true }));
    expect(window.open).toHaveBeenCalledTimes(1);
    expect(window.open).toHaveBeenCalledWith('https://img.example/fullimg.php?page=1');

    nameCell.dispatchEvent(new window.MouseEvent('click', { bubbles: true, altKey: true }));
    expect(window.open).toHaveBeenCalledTimes(2);

    env.respondSuccess(env.imageRequests[0]);
    await flush();
    await flushAll();
  });

  it('keeps the dialog actions as the last dialog child during a download', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);

    const dialog = document.querySelector('.ehD-dialog');
    const actions = dialog.querySelector('.ehD-dialog-actions');
    expect(actions).not.toBeNull();
    expect(actions.querySelector('.ehD-pause')).not.toBeNull();
    expect(actions.querySelector('.ehD-cancel')).not.toBeNull();
    expect(dialog.lastElementChild).toBe(actions);

    env.respondSuccess(env.imageRequests[0]);
    await flush();
    await flushAll();
  });

  it('exposes the status bar as a keyboard-accessible button', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, { settings: { 'thread-count': 1, 'retry-count': 1 } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);

    const status = document.querySelector('.ehD-status');
    expect(status).not.toBeNull();
    expect(status.getAttribute('role')).toBe('button');
    expect(status.getAttribute('tabindex')).toBe('0');
    const dialog = document.querySelector('.ehD-dialog');
    expect(dialog.classList.contains('hidden')).toBe(false);
    status.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(dialog.classList.contains('hidden')).toBe(true);
    status.dispatchEvent(new window.KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(dialog.classList.contains('hidden')).toBe(false);

    env.respondSuccess(env.imageRequests[0]);
    await flush();
    await flushAll();
  });

  it('cancels an in-flight download from the dialog cancel button and saves downloaded images', async () => {
    const env = createEnv({ pageCount: 2 });
    await loadApp(env, { settings: { 'thread-count': 2, 'retry-count': 1, 'auto-download-cancel': true } });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(2);
    const firstRequest = env.imageRequestForPage(1);
    const secondRequest = env.imageRequestForPage(2);

    env.respondSuccess(firstRequest);
    await flush();
    expect(secondRequest.aborted).toBe(false);

    const cancelButton = document.querySelector('.ehD-cancel');
    expect(cancelButton).not.toBeNull();
    expect(cancelButton.textContent).toBe('取消下载');
    cancelButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();
    await flushAll();

    expect(secondRequest.aborted).toBe(true);
    expect(env.imageRequests.length).toBe(2);
    expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
    const zip = await loadZip(env.createdBlobs[0]);
    expect(zip.file('12345_abcdef0123/page-1.jpg')).not.toBeNull();
    expect(zip.file('12345_abcdef0123/page-2.jpg')).toBeNull();
    expect(document.querySelector('.ehD-dialog-actions')).toBeNull();
  });

  it('cancels without saving when auto-download-cancel is disabled and the user declines', async () => {
    const env = createEnv({ pageCount: 1 });
    await loadApp(env, {
      settings: { 'thread-count': 1, 'retry-count': 1, 'auto-download-cancel': false },
      confirm: () => false,
    });
    clickDownload();
    await flush();
    expect(env.imageRequests.length).toBe(1);
    const request = env.imageRequests[0];

    const cancelButton = document.querySelector('.ehD-cancel');
    cancelButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await flush();

    expect(request.aborted).toBe(true);
    expect(env.confirms.some((message) => message.includes('是否保存已下载的图片'))).toBe(true);
    expect(env.clickedDownloads).toEqual([]);
    expect(Array.from(document.querySelectorAll('.ehD-dialog button')).some((button) => button.textContent === '关闭')).toBe(true);
    expect(document.querySelector('.ehD-dialog-actions')).toBeNull();
  });
});

async function loadZip(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  return JSZip.loadAsync(Buffer.from(new Uint8Array(arrayBuffer)));
}
