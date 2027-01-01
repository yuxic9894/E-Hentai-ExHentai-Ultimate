import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import JSZip from 'jszip';

const script = readFileSync(resolve(process.cwd(), 'e-hentai-exhentai-ultimate.user.js'), 'utf8');
const ipBanText = readFileSync(resolve(process.cwd(), 'tests/fixtures/response-ip-ban.txt'), 'utf8');
const suspendedText = readFileSync(resolve(process.cwd(), 'tests/fixtures/response-suspended.txt'), 'utf8');

const galleryHtml = `<!DOCTYPE html><html><head><title>Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="asm"></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">1 pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div class="gpc">Showing 1 - 1 of 1 images</div>
<h1 id="gn">Sample Gallery Title</h1>
<h2 id="gj">Sample Subtitle</h2>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="rating_label">Average: 4.74</div>
<div id="taglist"><table><tr><td>artist:</td><td><a href="#">someone</a></td></tr></table></div>
<div id="comment_0">A comment<br>with a break</div>
<div id="gd5"><a onclick="gallerytorrents.php">Torrents: 0</a></div>
</body></html>`;

const imagePageHtml = `<!DOCTYPE html><html><body>
<div id="i1"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div>
<div id="i3"><a href="https://e-hentai.org/fullimg.php?gid=12345&amp;page=1&amp;key=abc123"><img id="img" src="https://abc.hath.network/h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/000.webp" /></a></div>
<div id="i6"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div><div>001.jpg :: 1017 x 1430 :: 105.0 KiB</div>
<script type="text/javascript">return nl('12345-67890');</script>
</body></html>`;

function galleryPageResponse(pageUrl = 'https://e-hentai.org/s/aaa111/12345-1') {
  return `<!DOCTYPE html><html><body>
<div id="gdt"><a href="${pageUrl}">${pageUrl}</a></div><div class="gtb"></div>
<table class="ptt"><tr><td><a href="?p=0">1</a></td></tr></table>
</body></html>`;
}

function wait(ms = 20) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

async function waitFor(predicate, timeout = 3000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (predicate()) return;
    await wait(5);
  }
  throw new Error('waitFor timed out');
}

function makeResponse(w, imageBytes, overrides = {}) {
  return {
    status: 200,
    statusText: 'OK',
    readyState: 4,
    finalUrl: 'https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123',
    responseHeaders: 'content-type: image/webp',
    response: imageBytes ? imageBytes.buffer.slice(0) : null,
    ...overrides,
  };
}

function textResponse(w, text, overrides = {}) {
  const encoded = new TextEncoder().encode(text);
  const bytes = new w.Uint8Array(encoded.length);
  bytes.set(encoded);
  return {
    status: 200,
    statusText: 'OK',
    readyState: 4,
    finalUrl: 'https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123',
    responseHeaders: 'content-type: text/html; charset=utf-8',
    response: bytes.buffer,
    ...overrides,
  };
}

function createEnv(options = {}) {
  const dom = new JSDOM(options.galleryHtml || galleryHtml, {
    url: 'https://e-hentai.org/g/12345/abcdef0123/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      Object.defineProperty(window.navigator, 'language', { value: 'zh-CN', configurable: true });
      Object.defineProperty(window.navigator, 'languages', { value: ['zh-CN'], configurable: true });
    },
  });
  const w = dom.window;
  const logs = { log: [], warn: [], error: [], info: [] };
  w.console.log = (...args) => logs.log.push(args.map(String).join(' '));
  w.console.warn = (...args) => logs.warn.push(args.map(String).join(' '));
  w.console.error = (...args) => logs.error.push(args.map(String).join(' '));
  w.console.info = (...args) => logs.info.push(args.map(String).join(' '));
  w.alert = vi.fn();
  const confirms = [];
  w.confirm = vi.fn((message) => {
    confirms.push(String(message));
    if (typeof options.confirm === 'function') return options.confirm(String(message));
    return false;
  });
  w.open = vi.fn(() => ({ focus() {} }));
  w.TextDecoder = globalThis.TextDecoder;
  w.TextEncoder = globalThis.TextEncoder;
  if (options.withCrypto) {
    Object.defineProperty(w, 'crypto', { value: globalThis.crypto, configurable: true });
  }

  const settings = {
    'thread-count': 1,
    'retry-count': 1,
    'store-in-fs': false,
    'dir-name': '',
    'file-name': '',
    ...(options.settings || {}),
  };
  const settingsJson = JSON.stringify(settings);

  const imageBytes = new w.Uint8Array(100);
  for (let i = 0; i < imageBytes.length; i++) imageBytes[i] = i % 251;

  const imageRequests = [];
  const gmRequests = [];
  const xmlHttpRequest = vi.fn((details) => {
    gmRequests.push(details);
    if (details.url.includes('/home.php')) return { abort() {} };
    if (details.url.includes('/favorites.php')) {
      setTimeout(() => {
        if (typeof details.onload === 'function') {
          details.onload({ status: 200, responseText: '<html><body>This page requires you to log on.</body></html>', responseHeaders: 'content-type: text/html', finalUrl: details.url });
        }
      }, 0);
      return { abort() {} };
    }
    const requestIndex = imageRequests.length;
    imageRequests.push(details.url);
    setTimeout(() => {
      if (typeof options.respond === 'function') {
        options.respond({ details, requestIndex, w, imageBytes });
      }
    }, 0);
    return { abort() {} };
  });
  w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
  w.GM_getValue = vi.fn(() => settingsJson);
  w.GM_setValue = vi.fn();
  w.GM_xmlhttpRequest = xmlHttpRequest;

  const imagePageRequests = [];
  const galleryRequests = [];
  class FakeXHR {
    constructor() {
      this.status = 0;
      this.responseText = '';
      this.responseURL = '';
      this.timeout = 0;
      this.onload = null;
      this.onerror = null;
      this.ontimeout = null;
      this.onabort = null;
      this.aborted = false;
      this.url = null;
    }
    open(method, url) {
      this.method = method;
      this.url = url;
    }
    setRequestHeader() {}
    send() {
      setTimeout(() => {
        if (this.aborted) return;
        this.status = 200;
        if (this.url && this.url.includes('/s/')) {
          imagePageRequests.push(this.url);
          this.responseText =
            typeof options.imagePageHtml === 'function'
              ? options.imagePageHtml(this.url)
              : options.imagePageHtml || imagePageHtml;
        } else {
          galleryRequests.push(this.url);
          this.responseText =
            typeof options.galleryPageResponse === 'function'
              ? options.galleryPageResponse(this.url)
              : options.galleryPageResponse || galleryPageResponse();
        }
        if (typeof this.onload === 'function') this.onload();
      }, 0);
    }
    abort() {
      this.aborted = true;
      if (typeof this.onabort === 'function') this.onabort();
    }
  }
  w.XMLHttpRequest = FakeXHR;

  const clickedDownloads = [];
  const createdBlobs = [];
  w.URL.createObjectURL = vi.fn((blob) => {
    createdBlobs.push(blob);
    return 'blob:mock-url';
  });
  w.URL.revokeObjectURL = vi.fn();
  w.HTMLAnchorElement.prototype.click = function () {
    clickedDownloads.push({ href: this.getAttribute('href'), download: this.download });
  };

  if (typeof options.beforeEval === 'function') options.beforeEval(w);

  w.eval(script);
  return {
    dom,
    w,
    logs,
    confirms,
    imageRequests,
    gmRequests,
    imagePageRequests,
    galleryRequests,
    clickedDownloads,
    createdBlobs,
    imageBytes,
  };
}

function getShadow(w) {
  const host = w.document.getElementById('ehd-root');
  return host ? host.shadowRoot : null;
}

function clickDownload(w) {
  const shadow = getShadow(w);
  const target = shadow && shadow.querySelector('[data-action="start-current"]');
  if (!target) throw new Error('download button not found');
  target.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function clickAction(w, action) {
  const shadow = getShadow(w);
  const target = shadow && shadow.querySelector(`[data-action="${action}"]`);
  if (!target) throw new Error(`action not found: ${action}`);
  target.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function rowEl(w, index = 0) {
  const shadow = getShadow(w);
  return shadow ? shadow.querySelector(`.ehD-page-row[data-page-row="${index}"]`) : null;
}

function statusText(w) {
  const row = rowEl(w);
  const el = row ? row.querySelector('.ehD-page-status') : null;
  return el ? el.textContent : null;
}

function rowClass(w) {
  const row = rowEl(w);
  return row ? row.className : null;
}

function panelText(w) {
  const shadow = getShadow(w);
  const panel = shadow ? shadow.querySelector('.ehD-panel') : null;
  return panel ? panel.textContent : '';
}

function waitDone(w) {
  return waitFor(() => {
    const shadow = getShadow(w);
    return !!(shadow && shadow.querySelector('.ehD-state-pill--success'));
  });
}

function waitFailed(w) {
  return waitFor(() => {
    const shadow = getShadow(w);
    return !!(shadow && shadow.querySelector('.ehD-state-pill--danger'));
  });
}

async function loadZip(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  return JSZip.loadAsync(Buffer.from(new Uint8Array(arrayBuffer)));
}

function expectOnlyFailureLogs(env) {
  expect(env.logs.error.every((line) => line.startsWith('[EHD] Index >'))).toBe(true);
}

describe('fetchOriginalImage response branch smoke test', () => {
  it('stores a successful image response and builds the zip', async () => {
    const env = createEnv({
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitDone(env.w);

      expect(env.imageRequests.length).toBe(1);
      expect(panelText(env.w)).toContain('已完成');
      expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
      expect(env.logs.error).toEqual([]);

      const zip = await loadZip(env.createdBlobs[0]);
      const entry = zip.file('12345_abcdef0123/001.jpg');
      expect(entry).not.toBeNull();
      expect(Array.from(new Uint8Array(await entry.async('arraybuffer')))).toEqual(Array.from(env.imageBytes));
    } finally {
      env.dom.window.close();
    }
  });

  it('uses the filename from response headers', async () => {
    const env = createEnv({
      respond: ({ details, w, imageBytes }) => {
        details.onload(
          makeResponse(w, imageBytes, {
            responseHeaders: 'content-type: image/png\r\ncontent-disposition: filename="004.png"',
          })
        );
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitDone(env.w);

      expect(panelText(env.w)).toContain('已完成');
      const zip = await loadZip(env.createdBlobs[0]);
      expect(zip.file('12345_abcdef0123/004.png')).not.toBeNull();
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });

  it('retries and fails on empty responses', async () => {
    const env = createEnv({
      respond: ({ details, w }) => {
        details.onload(makeResponse(w, null, { response: null }));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitFailed(env.w);

      expect(env.imageRequests.length).toBe(4);
      expect(panelText(env.w)).toContain('失败');
      expect(env.logs.log.some((line) => line.includes('Empty Response'))).toBe(true);
      expectOnlyFailureLogs(env);
    } finally {
      env.dom.window.close();
    }
  });

  it('fails immediately on 403 access denied responses (925 bytes)', async () => {
    const env = createEnv({
      respond: ({ details, w }) => {
        details.onload(
          makeResponse(w, null, {
            response: new w.ArrayBuffer(925),
            responseHeaders: 'content-type: text/html',
          })
        );
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitFailed(env.w);

      expect(env.imageRequests.length).toBe(2);
      expect(panelText(env.w)).toContain('失败');
      expect(env.logs.log.some((line) => line.includes('403 Access Denied'))).toBe(true);
      expectOnlyFailureLogs(env);
    } finally {
      env.dom.window.close();
    }
  });

  it('fails immediately on 403 error responses (28 bytes)', async () => {
    const env = createEnv({
      respond: ({ details, w }) => {
        details.onload(
          makeResponse(w, null, {
            response: new w.ArrayBuffer(28),
            responseHeaders: 'content-type: text/html',
          })
        );
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitFailed(env.w);

      expect(env.imageRequests.length).toBe(2);
      expect(panelText(env.w)).toContain('失败');
      expect(env.logs.log.some((line) => line.includes('An error has occurred. (403)'))).toBe(true);
      expectOnlyFailureLogs(env);
    } finally {
      env.dom.window.close();
    }
  });

  it('pauses on quota responses and shows reset/continue/cancel actions', async () => {
    const env = createEnv({
      respond: ({ details, w }) => {
        details.onload(textResponse(w, 'You have exceeded your image viewing limits.'));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => {
        const shadow = getShadow(env.w);
        return !!(shadow && shadow.querySelector('[data-action="pause-continue"]'));
      });

      expect(env.imageRequests.length).toBe(1);
      expect(statusText(env.w)).toBe('失败！(额度/GP 不足)');
      expect(rowClass(env.w)).toBe('ehD-page-row ehD-page-row--failed');
      const shadow = getShadow(env.w);
      expect(panelText(env.w)).toContain('已超出图片浏览额度，或需要 GP 才能下载。');
      const resetLink = shadow.querySelector('.ehD-inline-note a[href="https://e-hentai.org/home.php"]');
      expect(resetLink).not.toBeNull();
      expect(resetLink.textContent).toBe('重置额度');
      const buttons = Array.from(shadow.querySelectorAll('.ehD-inline-note button')).map((button) => button.textContent);
      expect(buttons).toContain('继续下载');
      expect(buttons).toContain('取消下载');
      expect(env.confirms.some((message) => message.includes('暂时达到了可浏览图片数量上限'))).toBe(false);
      expect(env.w.open).not.toHaveBeenCalled();

      clickAction(env.w, 'pause-cancel');
      await waitFor(() => env.clickedDownloads.length > 0);
      expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });

  it('pauses on IP ban responses with expiry alert and actions', async () => {
    const env = createEnv({
      respond: ({ details, w }) => {
        details.onload(textResponse(w, ipBanText));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => {
        const shadow = getShadow(env.w);
        return !!(shadow && shadow.querySelector('[data-action="pause-continue"]'));
      });

      expect(env.imageRequests.length).toBe(1);
      expect(statusText(env.w)).toBe('失败！(IP 被封)');
      expect(rowClass(env.w)).toBe('ehD-page-row ehD-page-row--failed');
      expect(env.w.alert).toHaveBeenCalledTimes(1);
      expect(env.w.alert.mock.calls[0][0]).toContain('The ban expires in 3 hours and 15 minutes');
      const shadow = getShadow(env.w);
      expect(shadow.querySelector('.ehD-inline-note a[href="https://e-hentai.org/home.php"]')).toBeNull();
      const buttons = Array.from(shadow.querySelectorAll('.ehD-inline-note button')).map((button) => button.textContent);
      expect(buttons).toEqual(['继续下载', '取消下载']);

      clickAction(env.w, 'pause-cancel');
      await waitFor(() => env.clickedDownloads.length > 0);
      expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });

  it('stops and saves on suspended account responses without prompting', async () => {
    const env = createEnv({
      respond: ({ details, w }) => {
        details.onload(textResponse(w, suspendedText));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitFailed(env.w);

      expect(env.imageRequests.length).toBe(1);
      expect(env.imagePageRequests.length).toBe(1);
      expect(panelText(env.w)).toContain('失败');
      expect(env.logs.log.some((line) => line.includes('Account Suspended'))).toBe(true);
      expect(env.confirms.some((message) => message.includes('你的账号已被停用'))).toBe(false);
      expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });

  it('fails immediately on 404 responses', async () => {
    const env = createEnv({
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes, { status: 404 }));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitFailed(env.w);

      expect(env.imageRequests.length).toBe(2);
      expect(env.logs.log.some((line) => line.includes('Wrong Response Status (404)'))).toBe(true);
      expectOnlyFailureLogs(env);
    } finally {
      env.dom.window.close();
    }
  });

  it('retries and fails on 500 responses', async () => {
    const env = createEnv({
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes, { status: 500 }));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitFailed(env.w);

      expect(env.imageRequests.length).toBe(4);
      expect(env.logs.log.some((line) => line.includes('Wrong Response Status (500)'))).toBe(true);
      expectOnlyFailureLogs(env);
    } finally {
      env.dom.window.close();
    }
  });

  it('retries and fails on bad MIME responses', async () => {
    const env = createEnv({
      respond: ({ details, w, imageBytes }) => {
        details.onload(
          makeResponse(w, imageBytes, { responseHeaders: 'content-type: application/octet-stream' })
        );
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitFailed(env.w);

      expect(env.imageRequests.length).toBe(4);
      expect(env.logs.log.some((line) => line.includes('Wrong Content-Type'))).toBe(true);
      expectOnlyFailureLogs(env);
    } finally {
      env.dom.window.close();
    }
  });

  it('re-fetches the page and uses the fresh image URL on network errors', async () => {
    let pageCalls = 0;
    const env = createEnv({
      settings: { 'download-image': 'original' },
      imagePageHtml: () => {
        pageCalls++;
        return imagePageHtml.replace(
          'https://e-hentai.org/fullimg.php?gid=12345&amp;page=1&amp;key=abc123',
          `https://e-hentai.org/fullimg.php?gid=12345&amp;page=1&amp;key=node${pageCalls}`
        );
      },
      respond: ({ details }) => {
        details.onerror({
          status: 0,
          statusText: '',
          readyState: 0,
          finalUrl: 'https://cdn.example/001.jpg',
          responseHeaders: '',
        });
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitFailed(env.w);

      expect(env.imageRequests.length).toBe(4);
      expect(env.imagePageRequests.length).toBe(4);
      expect(env.imageRequests[0]).toContain('key=node1');
      expect(env.imageRequests[1]).toContain('key=node2');
      expect(env.logs.log.some((line) => line.includes('Network Error'))).toBe(true);
      expectOnlyFailureLogs(env);
    } finally {
      env.dom.window.close();
    }
  });

  it('builds the zip from cross-realm ArrayBuffer responses', async () => {
    const crossRealmBytes = vm.runInNewContext('new Uint8Array(100)');
    for (let i = 0; i < crossRealmBytes.length; i++) crossRealmBytes[i] = i % 251;
    const env = createEnv({
      respond: ({ details }) => {
        details.onload({
          status: 200,
          statusText: 'OK',
          readyState: 4,
          finalUrl: 'https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123',
          responseHeaders: 'content-type: image/webp',
          response: crossRealmBytes.buffer,
        });
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitDone(env.w);

      expect(panelText(env.w)).toContain('已完成');
      expect(env.logs.error).toEqual([]);
      const zip = await loadZip(env.createdBlobs[0]);
      const entry = zip.file('12345_abcdef0123/001.jpg');
      expect(entry).not.toBeNull();
      expect(Array.from(new Uint8Array(await entry.async('arraybuffer')))).toEqual(Array.from(crossRealmBytes));
    } finally {
      env.dom.window.close();
    }
  });

  it('does not double count when the same image response is stored twice', async () => {
    const expectedBytes = new Uint8Array(100);
    for (let i = 0; i < expectedBytes.length; i++) expectedBytes[i] = i % 251;
    const sha1 = createHash('sha1').update(Buffer.from(expectedBytes)).digest('hex');
    const env = createEnv({
      withCrypto: true,
      galleryPageResponse: () => galleryPageResponse(`https://e-hentai.org/s/${sha1.slice(0, 10)}/12345-1`),
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes));
        details.onload(makeResponse(w, imageBytes));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await wait(30);
      await waitDone(env.w);

      expect(panelText(env.w)).toContain('已完成');
      expect(env.clickedDownloads.length).toBe(1);
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });

  it('retries and fails on timed out responses', async () => {
    const env = createEnv({
      respond: ({ details }) => {
        details.ontimeout({
          status: 0,
          statusText: '',
          readyState: 0,
          finalUrl: 'https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123',
          responseHeaders: '',
        });
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitFailed(env.w);

      expect(env.imageRequests.length).toBe(4);
      expect(env.logs.log.some((line) => line.includes('Timed Out'))).toBe(true);
      expectOnlyFailureLogs(env);
    } finally {
      env.dom.window.close();
    }
  });

  it('verifies matching checksums and stores the image', async () => {
    const expectedBytes = new Uint8Array(100);
    for (let i = 0; i < expectedBytes.length; i++) expectedBytes[i] = i % 251;
    const sha1 = createHash('sha1').update(Buffer.from(expectedBytes)).digest('hex');
    const env = createEnv({
      withCrypto: true,
      galleryPageResponse: () => galleryPageResponse(`https://e-hentai.org/s/${sha1.slice(0, 10)}/12345-1`),
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitDone(env.w);

      expect(env.imageRequests.length).toBe(1);
      expect(panelText(env.w)).toContain('已完成');
      expect(env.logs.log.some((line) => line.includes('Checksum mismatch'))).toBe(false);
      expect(env.logs.error).toEqual([]);

      const zip = await loadZip(env.createdBlobs[0]);
      expect(zip.file('12345_abcdef0123/001.jpg')).not.toBeNull();
    } finally {
      env.dom.window.close();
    }
  });

  it('retries and fails on checksum mismatch', async () => {
    const env = createEnv({
      withCrypto: true,
      galleryPageResponse: () => galleryPageResponse('https://e-hentai.org/s/0000000000/12345-1'),
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitFailed(env.w);

      expect(env.imageRequests.length).toBe(4);
      expect(env.logs.log.some((line) => line.includes('Checksum mismatch'))).toBe(true);
      expectOnlyFailureLogs(env);
    } finally {
      env.dom.window.close();
    }
  });

  it('renders escaped gallery info as text in the panel', async () => {
    const specialGalleryHtml = galleryHtml.replace(
      '<h1 id="gn">Sample Gallery Title</h1>',
      '<h1 id="gn">A &amp; B &lt;tag&gt;</h1>'
    );
    const env = createEnv({ galleryHtml: specialGalleryHtml });
    try {
      await wait(30);
      const shadow = getShadow(env.w);
      const title = shadow.querySelector('.ehD-gallery-title');
      expect(title.textContent).toBe('A & B <tag>');
      expect(shadow.querySelector('tag')).toBeNull();
    } finally {
      env.dom.window.close();
    }
  });

  it('keeps downloading original images regardless of the viewer-image setting', async () => {
    for (const viewerImage of ['resample', 'full', 'sprite']) {
      const env = createEnv({
        settings: { 'download-image': 'original', 'viewer-image': viewerImage },
        respond: ({ details, w, imageBytes }) => {
          details.onload(makeResponse(w, imageBytes));
        },
      });
      try {
        await wait(30);
        clickDownload(env.w);
        await waitFor(() => env.imageRequests.length === 1);
        expect(env.imageRequests[0], viewerImage).toContain('fullimg.php');
        expect(env.imageRequests[0], viewerImage).not.toContain('abc.hath.network/h/');
      } finally {
        env.dom.window.close();
      }
    }
  });

  it('downloads the 1280x resized image when download-image is resample', async () => {
    const env = createEnv({
      settings: { 'download-image': 'resample' },
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.imageRequests.length === 1);
      expect(env.imageRequests[0]).toContain('abc.hath.network/h/');
      expect(env.imageRequests[0]).not.toContain('fullimg.php');
    } finally {
      env.dom.window.close();
    }
  });

  it('keeps the page title unchanged and shows pause/cancel actions while downloading', async () => {
    const env = createEnv({});
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.imageRequests.length === 1);

      const shadow = getShadow(env.w);
      const taskWell = shadow.querySelector('.ehD-task-well');
      expect(taskWell).not.toBeNull();
      expect(taskWell.querySelector('[data-action="pause-current"]')).not.toBeNull();
      expect(taskWell.querySelector('[data-action="cancel-current"]')).not.toBeNull();
      expect(env.w.document.title).toBe('Gallery');

      env.w.dispatchEvent(new env.w.Event('blur'));
      expect(env.w.document.title).toBe('Gallery');

      env.w.dispatchEvent(new env.w.Event('focus'));
      expect(env.w.document.title).toBe('Gallery');
    } finally {
      env.dom.window.close();
    }
  });
});

function conversionPageHtml(fileName = '0003.webp') {
  return `<!DOCTYPE html><html><body>
<div id="i3"><a href="https://e-hentai.org/fullimg.php?gid=12345&amp;page=1&amp;key=abc123"><img id="img" src="https://abc.hath.network/h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/${fileName}" /></a></div>
<div id="i6"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div><div>${fileName} :: 1017 x 1430 :: 105.0 KiB</div>
<script type="text/javascript">return nl('12345-67890');</script>
</body></html>`;
}

function installMockCanvas(w, options = {}) {
  const calls = { decode: [], toBlob: [], fillRect: [], close: 0 };
  calls.jpegBytes = new w.Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x11, 0x22, 0x33]);
  calls.pngBytes = new w.Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x44, 0x55]);
  w.createImageBitmap = vi.fn(async (blob) => {
    calls.decode.push({ type: blob.type, size: blob.size });
    if (options.failDecode) throw new Error('mock decode failed');
    return {
      width: 4,
      height: 3,
      close: vi.fn(() => {
        calls.close++;
      }),
    };
  });
  w.HTMLCanvasElement.prototype.getContext = function () {
    const ctx = {
      fillStyle: '',
      fillRect: (...args) => calls.fillRect.push({ fillStyle: ctx.fillStyle, args }),
      clearRect: () => {},
      drawImage: () => {},
    };
    return ctx;
  };
  w.HTMLCanvasElement.prototype.toBlob = function (cb, mime, quality) {
    calls.toBlob.push({ mime, quality });
    const bytes = mime === 'image/png' ? calls.pngBytes : calls.jpegBytes;
    cb(new w.Blob([bytes], { type: mime }));
  };
  return calls;
}

describe('image format conversion smoke test', () => {
  it('converts webp downloads to jpeg and renames the zip entry', async () => {
    let mock;
    const env = createEnv({
      settings: { 'convert-image': 'jpeg' },
      imagePageHtml: conversionPageHtml('0003.webp'),
      beforeEval: (w) => {
        mock = installMockCanvas(w);
      },
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes, { responseHeaders: 'content-type: image/webp' }));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitDone(env.w);

      expect(env.imageRequests.length).toBe(1);
      expect(mock.decode).toEqual([{ type: 'image/webp', size: 100 }]);
      expect(mock.toBlob).toEqual([{ mime: 'image/jpeg', quality: 0.92 }]);
      expect(mock.fillRect.length).toBe(1);
      expect(mock.fillRect[0].fillStyle).toBe('#ffffff');
      expect(mock.fillRect[0].args).toEqual([0, 0, 4, 3]);
      expect(mock.close).toBe(1);
      expect(env.logs.warn.filter((line) => line.includes('Image conversion'))).toEqual([]);
      expect(env.logs.error).toEqual([]);

      const zip = await loadZip(env.createdBlobs[0]);
      expect(zip.file('12345_abcdef0123/0003.webp')).toBeNull();
      const entry = zip.file('12345_abcdef0123/0003.jpg');
      expect(entry).not.toBeNull();
      expect(Array.from(new Uint8Array(await entry.async('arraybuffer')))).toEqual(Array.from(mock.jpegBytes));
    } finally {
      env.dom.window.close();
    }
  });

  it('converts webp downloads to png and renames the zip entry', async () => {
    let mock;
    const env = createEnv({
      settings: { 'convert-image': 'png' },
      imagePageHtml: conversionPageHtml('0003.webp'),
      beforeEval: (w) => {
        mock = installMockCanvas(w);
      },
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes, { responseHeaders: 'content-type: image/webp' }));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitDone(env.w);

      expect(mock.toBlob).toEqual([{ mime: 'image/png', quality: undefined }]);
      expect(mock.fillRect).toEqual([]);
      expect(mock.close).toBe(1);
      const zip = await loadZip(env.createdBlobs[0]);
      expect(zip.file('12345_abcdef0123/0003.webp')).toBeNull();
      const entry = zip.file('12345_abcdef0123/0003.png');
      expect(entry).not.toBeNull();
      expect(Array.from(new Uint8Array(await entry.async('arraybuffer')))).toEqual(Array.from(mock.pngBytes));
      expect(env.logs.warn.filter((line) => line.includes('Image conversion'))).toEqual([]);
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });

  it('skips conversion when the source already matches the target format', async () => {
    for (const [mode, fileName, contentType] of [
      ['jpeg', '0003.jpg', 'image/jpeg'],
      ['jpeg', '0003.jpeg', 'image/jpeg'],
      ['png', '0003.png', 'image/png'],
    ]) {
      let mock;
      const env = createEnv({
        settings: { 'convert-image': mode },
        imagePageHtml: conversionPageHtml(fileName),
        beforeEval: (w) => {
          mock = installMockCanvas(w);
        },
        respond: ({ details, w, imageBytes }) => {
          details.onload(makeResponse(w, imageBytes, { responseHeaders: `content-type: ${contentType}` }));
        },
      });
      try {
        await wait(30);
        clickDownload(env.w);
        await waitFor(() => env.clickedDownloads.length > 0);
        await waitDone(env.w);

        expect(mock.decode, `${mode} ${fileName}`).toEqual([]);
        expect(mock.toBlob, `${mode} ${fileName}`).toEqual([]);
        expect(mock.close, `${mode} ${fileName}`).toBe(0);
        const zip = await loadZip(env.createdBlobs[0]);
        const entry = zip.file(`12345_abcdef0123/${fileName}`);
        expect(entry, `${mode} ${fileName}`).not.toBeNull();
        expect(Array.from(new Uint8Array(await entry.async('arraybuffer'))), `${mode} ${fileName}`).toEqual(Array.from(env.imageBytes));
        expect(env.logs.warn.filter((line) => line.includes('Image conversion')), `${mode} ${fileName}`).toEqual([]);
        expect(env.logs.error, `${mode} ${fileName}`).toEqual([]);
      } finally {
        env.dom.window.close();
      }
    }
  });

  it('keeps original bytes and logs a warning when conversion fails', async () => {
    let mock;
    const env = createEnv({
      settings: { 'convert-image': 'jpeg' },
      imagePageHtml: conversionPageHtml('0003.webp'),
      beforeEval: (w) => {
        mock = installMockCanvas(w, { failDecode: true });
      },
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes, { responseHeaders: 'content-type: image/webp' }));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitDone(env.w);

      expect(mock.decode.length).toBe(1);
      expect(mock.toBlob).toEqual([]);
      expect(env.logs.warn.some((line) => line.includes('Image conversion failed; keeping original bytes.'))).toBe(true);
      expect(env.logs.error).toEqual([]);
      const zip = await loadZip(env.createdBlobs[0]);
      expect(zip.file('12345_abcdef0123/0003.jpg')).toBeNull();
      const entry = zip.file('12345_abcdef0123/0003.webp');
      expect(entry).not.toBeNull();
      expect(Array.from(new Uint8Array(await entry.async('arraybuffer')))).toEqual(Array.from(env.imageBytes));
      expect(panelText(env.w)).toContain('已完成');
    } finally {
      env.dom.window.close();
    }
  });

  it('applies conversion to 1280x resized downloads', async () => {
    let mock;
    const env = createEnv({
      settings: { 'download-image': 'resample', 'convert-image': 'png' },
      imagePageHtml: conversionPageHtml('0003.webp'),
      beforeEval: (w) => {
        mock = installMockCanvas(w);
      },
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes, { responseHeaders: 'content-type: image/webp' }));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitDone(env.w);

      expect(env.imageRequests[0]).toContain('abc.hath.network/h/');
      expect(env.imageRequests[0]).not.toContain('fullimg.php');
      expect(mock.toBlob).toEqual([{ mime: 'image/png', quality: undefined }]);
      const zip = await loadZip(env.createdBlobs[0]);
      const entry = zip.file('12345_abcdef0123/0003.png');
      expect(entry).not.toBeNull();
      expect(Array.from(new Uint8Array(await entry.async('arraybuffer')))).toEqual(Array.from(mock.pngBytes));
      expect(env.logs.warn.filter((line) => line.includes('Image conversion'))).toEqual([]);
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });

  it('converts the page after a failed fetch is retried', async () => {
    let mock;
    const env = createEnv({
      settings: { 'convert-image': 'jpeg', 'retry-count': 1, 'thread-count': 1 },
      imagePageHtml: conversionPageHtml('0003.webp'),
      beforeEval: (w) => {
        mock = installMockCanvas(w);
      },
      respond: ({ details, w, imageBytes, requestIndex }) => {
        if (requestIndex === 0) {
          details.onerror({
            status: 0,
            statusText: '',
            readyState: 0,
            finalUrl: 'https://cdn.example/0003.webp',
            responseHeaders: '',
          });
          return;
        }
        details.onload(makeResponse(w, imageBytes, { responseHeaders: 'content-type: image/webp' }));
      },
    });
    try {
      await wait(30);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await waitDone(env.w);

      expect(env.imageRequests.length).toBe(2);
      expect(env.logs.log.some((line) => line.includes('Network Error'))).toBe(true);
      expect(mock.decode.length).toBe(1);
      expect(mock.toBlob).toEqual([{ mime: 'image/jpeg', quality: 0.92 }]);
      const zip = await loadZip(env.createdBlobs[0]);
      expect(zip.file('12345_abcdef0123/0003.webp')).toBeNull();
      const entry = zip.file('12345_abcdef0123/0003.jpg');
      expect(entry).not.toBeNull();
      expect(Array.from(new Uint8Array(await entry.async('arraybuffer')))).toEqual(Array.from(mock.jpegBytes));
      expect(env.logs.warn.filter((line) => line.includes('Image conversion'))).toEqual([]);
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });
});
