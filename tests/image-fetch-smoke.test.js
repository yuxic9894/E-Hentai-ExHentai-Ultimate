import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import JSZip from 'jszip';

const script = readFileSync(resolve(process.cwd(), 'e-hentai-ultimate-downloader.user.js'), 'utf8');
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
    const requestIndex = imageRequests.length;
    imageRequests.push(details.url);
    setTimeout(() => {
      if (typeof options.respond === 'function') {
        options.respond({ details, requestIndex, w, imageBytes });
      }
    }, 0);
    return { abort() {} };
  });
  w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '1.36.2.14' } };
  w.GM_getValue = vi.fn(() => settingsJson);
  w.GM_setValue = vi.fn();
  w.GM_xmlhttpRequest = xmlHttpRequest;
  w.GM = {
    info: w.GM_info,
    getValue: vi.fn(async () => settingsJson),
    setValue: vi.fn(async () => {}),
    xmlHttpRequest,
  };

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

function clickDownload(w) {
  const links = Array.from(w.document.querySelectorAll('.ehD-box .g2 a'));
  const target = links.find((link) => link.textContent.includes('下载压缩包'));
  if (!target) throw new Error('download link not found');
  target.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function statusText(w) {
  const el = w.document.querySelector('.ehD-pt tr[data-index="0"] .ehD-pt-status-text');
  return el ? el.textContent : null;
}

function rowClass(w) {
  const el = w.document.querySelector('.ehD-pt tr[data-index="0"]');
  return el ? el.className : null;
}

function rowName(w) {
  const el = w.document.querySelector('.ehD-pt tr[data-index="0"] .ehD-pt-name');
  return el ? el.textContent : null;
}

function dialogText(w) {
  return w.document.querySelector('.ehD-dialog').textContent;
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imageRequests.length).toBe(1);
      expect(statusText(env.w)).toBe('成功！');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-succeed');
      expect(rowName(env.w)).toBe('#1: 001.jpg');
      expect(env.w.document.querySelector('.ehD-pt tr[data-index="0"] progress').value).toBe(1);
      expect(env.w.document.querySelector('.ehD-pt tr[data-index="0"] .ehD-pt-progress-text').textContent).toBe('100%');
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(statusText(env.w)).toBe('成功！');
      expect(rowName(env.w)).toBe('#1: 004.png');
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imageRequests.length).toBe(2);
      expect(statusText(env.w)).toBe('失败！(空响应)');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-failed');
      expect(dialogText(env.w)).toContain('获取图片失败');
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imageRequests.length).toBe(1);
      expect(statusText(env.w)).toBe('失败！(错误 403)');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-failed');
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imageRequests.length).toBe(1);
      expect(statusText(env.w)).toBe('失败！(错误 403)');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-failed');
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => Array.from(env.w.document.querySelectorAll('.ehD-dialog button')).some((button) => button.textContent === '继续下载'));

      expect(env.imageRequests.length).toBe(1);
      expect(statusText(env.w)).toBe('失败！(额度/GP 不足)');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-failed');
      expect(dialogText(env.w)).toContain('已超出图片浏览额度，或需要 GP 才能下载。');
      const dialog = env.w.document.querySelector('.ehD-dialog');
      const resetLink = dialog.querySelector('a[href="https://e-hentai.org/home.php"]');
      expect(resetLink).not.toBeNull();
      expect(resetLink.textContent).toBe('重置额度');
      const buttons = Array.from(dialog.querySelectorAll('button')).map((button) => button.textContent);
      expect(buttons).toContain('继续下载');
      expect(buttons).toContain('取消下载');
      expect(dialog.querySelector('.ehD-pause')).toBeNull();
      expect(env.confirms.some((message) => message.includes('暂时达到了可浏览图片数量上限'))).toBe(true);
      expect(env.w.open).not.toHaveBeenCalled();

      const cancelButton = Array.from(dialog.querySelectorAll('button')).find(
        (button) => button.textContent === '取消下载'
      );
      cancelButton.dispatchEvent(new env.w.MouseEvent('click', { bubbles: true }));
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => Array.from(env.w.document.querySelectorAll('.ehD-dialog button')).some((button) => button.textContent === '继续下载'));

      expect(env.imageRequests.length).toBe(1);
      expect(statusText(env.w)).toBe('失败！(IP 被封)');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-failed');
      expect(env.w.alert).toHaveBeenCalledTimes(1);
      expect(env.w.alert.mock.calls[0][0]).toContain('The ban expires in 3 hours and 15 minutes');
      const dialog = env.w.document.querySelector('.ehD-dialog');
      expect(dialog.querySelector('a[href="https://e-hentai.org/home.php"]')).toBeNull();
      const buttons = Array.from(dialog.querySelectorAll('button')).map((button) => button.textContent);
      expect(buttons).toEqual(['继续下载', '取消下载']);
      expect(dialog.querySelector('.ehD-pause')).toBeNull();

      const cancelButton = Array.from(dialog.querySelectorAll('button')).find(
        (button) => button.textContent === '取消下载'
      );
      cancelButton.dispatchEvent(new env.w.MouseEvent('click', { bubbles: true }));
      await waitFor(() => env.clickedDownloads.length > 0);
      expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });

  it('stops and saves on suspended account responses when resized download is declined', async () => {
    const env = createEnv({
      respond: ({ details, w }) => {
        details.onload(textResponse(w, suspendedText));
      },
    });
    try {
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imageRequests.length).toBe(1);
      expect(env.imagePageRequests.length).toBe(1);
      expect(statusText(env.w)).toBe('失败！(账号已停用)');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-failed');
      expect(env.confirms.some((message) => message.includes('你的账号已被停用'))).toBe(true);
      expect(env.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });

  it('switches to resized images on suspended account responses when confirmed', async () => {
    const env = createEnv({
      confirm: (message) => message.includes('你的账号已被停用'),
      respond: ({ details, requestIndex, w, imageBytes }) => {
        if (requestIndex === 0) {
          details.onload(textResponse(w, suspendedText));
        } else {
          details.onload(
            makeResponse(w, imageBytes, {
              finalUrl:
                'https://abc.hath.network/h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/000.webp',
            })
          );
        }
      },
    });
    try {
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imagePageRequests.length).toBe(2);
      expect(env.imageRequests.length).toBe(2);
      expect(env.imageRequests[1]).toContain('abc.hath.network/h/');
      expect(statusText(env.w)).toBe('成功！');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-succeed');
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imageRequests.length).toBe(1);
      expect(statusText(env.w)).toBe('失败！(状态 404)');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-failed');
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imageRequests.length).toBe(2);
      expect(statusText(env.w)).toBe('失败！(状态 500)');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-failed');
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imageRequests.length).toBe(2);
      expect(statusText(env.w)).toBe('失败！(MIME 错误)');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-failed');
      expectOnlyFailureLogs(env);
    } finally {
      env.dom.window.close();
    }
  });

  it('re-fetches the page and uses the fresh image URL on network errors', async () => {
    let pageCalls = 0;
    const env = createEnv({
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imageRequests.length).toBe(2);
      expect(env.imagePageRequests.length).toBe(2);
      expect(env.imageRequests[0]).toContain('key=node1');
      expect(env.imageRequests[1]).toContain('key=node2');
      expect(statusText(env.w)).toBe('失败！(网络错误)');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-failed');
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(statusText(env.w)).toBe('成功！');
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
      settings: { checksum: true },
      galleryPageResponse: () => galleryPageResponse(`https://e-hentai.org/s/${sha1.slice(0, 10)}/12345-1`),
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes));
        details.onload(makeResponse(w, imageBytes));
      },
    });
    try {
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);
      await wait(30);

      expect(statusText(env.w)).toBe('成功！');
      expect(env.w.document.querySelector('.ehD-status').textContent).toContain('成功：1');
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
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imageRequests.length).toBe(2);
      expect(statusText(env.w)).toBe('失败！(超时)');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-failed');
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
      settings: { checksum: true },
      galleryPageResponse: () => galleryPageResponse(`https://e-hentai.org/s/${sha1.slice(0, 10)}/12345-1`),
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes));
      },
    });
    try {
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imageRequests.length).toBe(1);
      expect(statusText(env.w)).toBe('成功！');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-succeed');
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
      settings: { checksum: true },
      galleryPageResponse: () => galleryPageResponse('https://e-hentai.org/s/0000000000/12345-1'),
      respond: ({ details, w, imageBytes }) => {
        details.onload(makeResponse(w, imageBytes));
      },
    });
    try {
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.imageRequests.length).toBe(2);
      expect(statusText(env.w)).toBe('失败！(校验不匹配)');
      expect(rowClass(env.w)).toBe('ehD-pt-item ehD-pt-failed');
      expect(env.logs.log.some((line) => line.includes('Checksum mismatch'))).toBe(true);
      expectOnlyFailureLogs(env);
    } finally {
      env.dom.window.close();
    }
  });

  it('renders escaped gallery info as text in the dialog', async () => {
    const specialGalleryHtml = galleryHtml.replace(
      '<h1 id="gn">Sample Gallery Title</h1>',
      '<h1 id="gn">A &amp; B &lt;tag&gt;</h1>'
    );
    const env = createEnv({
      galleryHtml: specialGalleryHtml,
      settings: { 'save-info': 'none', 'save-info-list': ['title'] },
    });
    try {
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.imageRequests.length === 1);

      const dialog = env.w.document.querySelector('.ehD-dialog');
      expect(dialog.textContent).toContain('A & B <tag>');
      expect(dialog.textContent).not.toContain('&amp;');
      expect(dialog.textContent).not.toContain('&lt;');
      expect(dialog.querySelector('tag')).toBeNull();
    } finally {
      env.dom.window.close();
    }
  });

  it('updates the title on blur/focus and keeps the dialog actions last while downloading', async () => {
    const env = createEnv({ settings: { 'status-in-title': 'blur' } });
    try {
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.imageRequests.length === 1);

      const dialog = env.w.document.querySelector('.ehD-dialog');
      const actions = dialog.querySelector('.ehD-dialog-actions');
      expect(actions).not.toBeNull();
      expect(actions.querySelector('.ehD-pause')).not.toBeNull();
      expect(actions.querySelector('.ehD-cancel')).not.toBeNull();
      expect(dialog.lastElementChild).toBe(actions);
      expect(env.w.document.title).toBe('Gallery');

      env.w.dispatchEvent(new env.w.Event('blur'));
      expect(env.w.document.title).toBe('[↓ 0/1] Gallery');

      env.w.dispatchEvent(new env.w.Event('focus'));
      expect(env.w.document.title).toBe('Gallery');
    } finally {
      env.dom.window.close();
    }
  });
});
