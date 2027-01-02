import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import JSZip from 'jszip';
import { QR_FIXTURE } from './fixtures/qr-image.js';
import { decodePngDataUrl, blankRgba, qrPixelsInBox } from './fixtures/png-decode.js';

const script = readFileSync(resolve(process.cwd(), 'e-hentai-exhentai-ultimate.user.js'), 'utf8');
const qrImage = decodePngDataUrl(QR_FIXTURE.pngDataUrl);

function galleryHtml(options = {}) {
  const pageCount = options.pageCount || 4;
  const sprite = !!options.sprite;
  let cells = '';
  for (let i = 1; i <= pageCount; i++) {
    const title = `Page ${i}: ${String(i).padStart(3, '0')}.jpg`;
    if (sprite) {
      cells += `<a href="https://e-hentai.org/s/a${i}/12345-${i}"><div title="${title}" style="width:100px;height:140px;background:transparent url(https://hath.network/c2/sheet.webp) -${(i - 1) * 200}px 0 no-repeat"></div></a>`;
    } else {
      cells += `<a href="https://e-hentai.org/s/a${i}/12345-${i}"><img src="https://ehgt.org/t/p${i}.png" alt="${title}"></a>`;
    }
  }
  return `<!DOCTYPE html><html><head><title>QR Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="asm"></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">1.23 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">${pageCount} pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div class="gpc">Showing 1 - ${pageCount} of ${pageCount} images</div>
<h1 id="gn">QR Gallery Title</h1>
<h2 id="gj">QR Subtitle</h2>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="gdt">${cells}</div>
</body></html>`;
}

function wait(ms = 0) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

async function waitFor(predicate, timeout = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (predicate()) return;
    await wait(5);
  }
  throw new Error('waitFor timed out');
}

function readBlobBytes(w, blob) {
  return new Promise((resolvePromise, rejectPromise) => {
    const reader = new w.FileReader();
    reader.onload = () => resolvePromise(new Uint8Array(reader.result));
    reader.onerror = () => rejectPromise(reader.error || new Error('read failed'));
    reader.readAsArrayBuffer(blob);
  });
}

function installQrCanvas(w) {
  const drawCalls = [];
  w.createImageBitmap = async function (blob) {
    const bytes = await readBlobBytes(w, blob);
    let marker = '';
    for (let i = 0; i < Math.min(bytes.length, 8); i++) marker += String.fromCharCode(bytes[i]);
    if (marker.indexOf('QRIMG') === 0) return { width: 400, height: 300, __kind: 'QR', close() {} };
    if (marker.indexOf('SPRITE') === 0) return { width: 800, height: 140, __kind: 'SPRITE', close() {} };
    return { width: 400, height: 300, __kind: 'CLEAN', close() {} };
  };
  w.HTMLCanvasElement.prototype.getContext = function (type) {
    if (type !== '2d') return null;
    let last = null;
    return {
      clearRect() {},
      drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh) {
        last = { source, sx, sy, sw, sh, dx, dy, dw, dh };
        drawCalls.push(last);
      },
      getImageData(x, y, width, height) {
        const kind = last && last.source ? last.source.__kind : 'CLEAN';
        if (kind === 'QR') return { data: qrPixelsInBox(width, height, qrImage, 0.6).data, width, height };
        if (kind === 'SPRITE' && last && Number(last.sx) >= 400) {
          return { data: qrPixelsInBox(width, height, qrImage, 0.6).data, width, height };
        }
        return { data: blankRgba(width, height, 255).data, width, height };
      },
    };
  };
  return { drawCalls };
}

function createWindow(html, url, options = {}) {
  const dom = new JSDOM(html, {
    url,
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      Object.defineProperty(window.navigator, 'language', { value: 'zh-CN', configurable: true });
      Object.defineProperty(window.navigator, 'languages', { value: ['zh-CN'], configurable: true });
    },
  });
  const w = dom.window;
  const errors = [];
  w.console.error = (...args) => errors.push(args.map(String).join(' '));
  w.console.warn = () => {};
  w.console.log = () => {};
  w.console.info = () => {};
  w.alert = () => {};
  w.confirm = () => true;
  w.open = () => ({ focus() {} });
  w.TextDecoder = globalThis.TextDecoder;
  w.TextEncoder = globalThis.TextEncoder;
  const drawState = installQrCanvas(w);

  const stored = options.stored || {};
  const settingsJson = JSON.stringify(options.settings || {});
  const thumbRequests = [];
  const gmRequests = [];
  w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.90' } };
  w.GM_getValue = (key) => (key === 'ehD-setting' ? settingsJson : stored[key]);
  w.GM_setValue = (key, value) => { stored[key] = value; };
  w.GM_xmlhttpRequest = (details) => {
    const url = details && details.url ? String(details.url) : '';
    gmRequests.push(url);
    let handled = false;
    if (url.includes('/home.php')) {
      handled = true;
      setTimeout(() => {
        if (typeof details.onload === 'function') {
          details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.</body></html>' });
        }
      }, 0);
    } else if (options.thumbHandler && options.thumbHandler(url)) {
      handled = true;
      thumbRequests.push(url);
      const marker = options.thumbMarker ? options.thumbMarker(url) : 'CLEAN';
      setTimeout(() => {
        if (typeof details.onload === 'function') {
          if (marker === null) {
            details.onload({ status: 404, responseHeaders: '', response: null, finalUrl: url });
            return;
          }
          const bytes = new w.TextEncoder().encode(marker);
          details.onload({
            status: 200,
            responseHeaders: 'content-type: image/png',
            response: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
            finalUrl: url,
          });
        }
      }, 0);
    } else if (options.gmHandler) {
      handled = options.gmHandler(details, url);
    }
    if (!handled && typeof details.onerror === 'function') {
      setTimeout(() => details.onerror({ error: 'unexpected request: ' + url }), 0);
    }
    return { abort() {} };
  };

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
    }
    open(method, url) {
      this.method = method;
      this.url = url;
    }
    setRequestHeader() {}
    send() {
      setTimeout(() => {
        const html = options.xhrResponder ? options.xhrResponder(this.url) : null;
        if (html) {
          this.status = 200;
          this.responseText = html;
          this.responseURL = this.url;
          if (typeof this.onload === 'function') this.onload();
        } else if (typeof this.onerror === 'function') {
          this.onerror();
        }
      }, 0);
    }
    abort() {
      if (typeof this.onabort === 'function') this.onabort();
    }
  }
  w.XMLHttpRequest = FakeXHR;

  const clickedDownloads = [];
  const createdBlobs = [];
  w.URL.createObjectURL = (blob) => {
    createdBlobs.push(blob);
    return 'blob:mock-url';
  };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () {
    clickedDownloads.push({ href: this.getAttribute('href'), download: this.download });
  };

  return { dom, w, errors, stored, thumbRequests, gmRequests, drawState, clickedDownloads, createdBlobs };
}

function getShadow(w) {
  const host = w.document.getElementById('ehd-root');
  return host ? host.shadowRoot : null;
}

function clickAction(w, selector) {
  const shadow = getShadow(w);
  const target = shadow && shadow.querySelector(selector);
  if (!target) throw new Error('action not found: ' + selector);
  target.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function toastTexts(w) {
  const shadow = getShadow(w);
  return Array.from(shadow.querySelectorAll('.ehD-toast')).map((el) => el.textContent);
}

function savedList(stored) {
  try {
    return JSON.parse(stored['ehD-download-list'] || '{"items":[]}');
  } catch (e) {
    return { items: [] };
  }
}

function makeQueuedItem(overrides = {}) {
  return {
    id: '12345_abcdef0123',
    gid: '12345',
    token: 'abcdef0123',
    url: 'https://e-hentai.org/g/12345/abcdef0123/',
    host: 'e-hentai.org',
    title: 'QR Gallery Title',
    subtitle: 'QR Subtitle',
    category: 'Doujinshi',
    uploader: 'uploader',
    pages: 4,
    totalPages: 4,
    thumb: 'https://ehgt.org/t/cover.png',
    sizeKB: 1024,
    posted: '2026-12-01 12:34',
    addedAt: 1,
    status: 'queued',
    progress: 0,
    downloaded: 0,
    failed: 0,
    selectedPages: 4,
    sizeMB: 0,
    speed: '',
    error: '',
    startedAt: 0,
    finishedAt: 0,
    options: { range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [] },
    ...overrides,
  };
}

function setupGalleryEnv(options = {}) {
  const html = options.html || galleryHtml({ pageCount: options.pageCount || 4, sprite: !!options.sprite });
  const url = 'https://e-hentai.org/g/12345/abcdef0123/';
  const env = createWindow(html, url, {
    stored: options.stored,
    settings: options.settings,
    thumbHandler: options.thumbHandler || ((u) => u.indexOf('https://ehgt.org/t/p') === 0 || u.indexOf('https://hath.network/c2/') === 0),
    thumbMarker: options.thumbMarker || ((u) => (u.indexOf('p4.png') >= 0 || u.indexOf('p3.png') >= 0 ? 'QRIMG' : 'CLEAN')),
    gmHandler: options.gmHandler,
    xhrResponder: options.xhrResponder || ((u) => (u.indexOf('/g/12345/') === 0 ? html : null)),
  });
  return env;
}

describe('built userscript QR code image filter smoke test', () => {
  it('excludes QR pages when adding the current gallery and reuses cached results on re-add', async () => {
    const env = setupGalleryEnv({ settings: { 'qr-filter': true } });
    const { w, errors, stored, thumbRequests, drawState } = env;
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('[data-action="collect-current"]'));
      clickAction(w, '[data-action="collect-current"]');
      await waitFor(() => {
        const items = savedList(stored).items;
        return items.length === 1 && items[0].options.excludedPages.includes(3) && items[0].options.excludedPages.includes(4);
      });
      const added = savedList(stored).items[0];
      expect(added.options.excludedPages).toEqual([3, 4]);
      await waitFor(() => toastTexts(w).some((text) => text.includes('已自动排除含二维码的图片：第 3、4 页')));
      expect(thumbRequests).toEqual([
        'https://ehgt.org/t/p4.png',
        'https://ehgt.org/t/p3.png',
        'https://ehgt.org/t/p2.png',
      ]);
      expect(drawState.drawCalls.length).toBe(3);
      expect(drawState.drawCalls[0].args ? drawState.drawCalls[0].args.slice(1, 5) : [drawState.drawCalls[0].sx, drawState.drawCalls[0].sy, drawState.drawCalls[0].sw, drawState.drawCalls[0].sh]).toEqual([0, 0, 400, 300]);

      clickAction(w, '[data-action="tab"][data-tab="list"]');
      await waitFor(() => !!getShadow(w).querySelector('[data-action="remove-item"]'));
      clickAction(w, '[data-action="remove-item"]');
      await waitFor(() => savedList(stored).items.length === 0);
      clickAction(w, '[data-action="tab"][data-tab="current"]');
      await waitFor(() => !!getShadow(w).querySelector('[data-action="collect-current"]'));
      clickAction(w, '[data-action="collect-current"]');
      await waitFor(() => {
        const items = savedList(stored).items;
        return items.length === 1 && items[0].options.excludedPages.includes(3) && items[0].options.excludedPages.includes(4);
      });
      expect(savedList(stored).items[0].options.excludedPages).toEqual([3, 4]);
      expect(thumbRequests.length).toBe(3);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  }, 15000);

  it('does not scan thumbnails or exclude pages when qr-filter is disabled', async () => {
    const env = setupGalleryEnv({ settings: {} });
    const { w, errors, stored, thumbRequests } = env;
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('[data-action="collect-current"]'));
      clickAction(w, '[data-action="collect-current"]');
      await waitFor(() => savedList(stored).items.length === 1);
      await wait(150);
      expect(savedList(stored).items[0].options.excludedPages).toEqual([]);
      expect(thumbRequests).toEqual([]);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  }, 10000);

  it('crops sprite sheet cells before detecting QR codes and fetches a shared sheet once', async () => {
    const env = setupGalleryEnv({
      sprite: true,
      settings: { 'qr-filter': true },
      thumbHandler: (u) => u.indexOf('https://hath.network/c2/sheet.webp') === 0,
      thumbMarker: () => 'SPRITE',
    });
    const { w, errors, stored, thumbRequests, drawState } = env;
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('[data-action="collect-current"]'));
      clickAction(w, '[data-action="collect-current"]');
      await waitFor(() => {
        const items = savedList(stored).items;
        return items.length === 1 && items[0].options.excludedPages.includes(4);
      });
      await wait(60);
      expect(savedList(stored).items[0].options.excludedPages).toEqual([3, 4]);
      expect(thumbRequests).toEqual(['https://hath.network/c2/sheet.webp']);
      expect(drawState.drawCalls.length).toBe(3);
      expect(drawState.drawCalls.map((call) => call.sx)).toEqual([600, 400, 200]);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  }, 15000);

  it('hints and auto-excludes QR pages when applying a page range in the current tab', async () => {
    const env = setupGalleryEnv({
      settings: { 'qr-filter': true },
      stored: { 'ehD-download-list': JSON.stringify({ version: 1, activeId: null, queuePaused: false, updatedAt: 1, items: [makeQueuedItem()] }) },
    });
    const { w, errors, stored, thumbRequests } = env;
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('[data-option="range"]'));
      const input = getShadow(w).querySelector('[data-option="range"]');
      input.value = '1-3';
      input.dispatchEvent(new w.Event('input', { bubbles: true }));
      await waitFor(() => {
        const items = savedList(stored).items;
        return items.length === 1 && items[0].options.range === '1-3' && items[0].options.excludedPages.includes(3);
      }, 5000);
      expect(savedList(stored).items[0].options.excludedPages).toEqual([3]);
      await waitFor(() => toastTexts(w).some((text) => text.includes('选中的范围包含二维码图片，已自动排除：第 3 页')));
      expect(thumbRequests).toEqual([
        'https://ehgt.org/t/p3.png',
        'https://ehgt.org/t/p2.png',
      ]);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  }, 15000);

  it('hints and auto-excludes QR pages when applying a range from the split detail view', async () => {
    const env = setupGalleryEnv({
      settings: { 'qr-filter': true },
      stored: { 'ehD-download-list': JSON.stringify({ version: 1, activeId: null, queuePaused: false, updatedAt: 1, items: [makeQueuedItem()] }) },
    });
    const { w, errors, stored } = env;
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-panel'));
      clickAction(w, '[data-action="tab"][data-tab="list"]');
      await waitFor(() => !!getShadow(w).querySelector('[data-action="toggle-item-detail"]'));
      clickAction(w, '[data-action="toggle-item-detail"]');
      await waitFor(() => getShadow(w).querySelectorAll('.ehD-split-page').length === 4);
      const rangeInput = getShadow(w).querySelector('[data-split-range]');
      rangeInput.value = '1-4';
      rangeInput.dispatchEvent(new w.Event('input', { bubbles: true }));
      clickAction(w, '[data-action="split-apply-range"]');
      await waitFor(() => {
        const items = savedList(stored).items;
        return items.length === 1 && items[0].options.range === '1-4' && items[0].options.excludedPages.includes(3) && items[0].options.excludedPages.includes(4);
      }, 5000);
      expect(savedList(stored).items[0].options.excludedPages).toEqual([3, 4]);
      await waitFor(() => toastTexts(w).some((text) => text.includes('选中的范围包含二维码图片，已自动排除：第 3、4 页')));
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  }, 15000);

  it('skips QR images at download time and keeps only clean pages in the zip', async () => {
    const pageCount = 2;
    const html = galleryHtml({ pageCount });
    const page1Url = 'https://e-hentai.org/s/a1/12345-1';
    const page2Url = 'https://e-hentai.org/s/a2/12345-2';
    const chunkHtml = (href) => `<!DOCTYPE html><html><body>
<div id="gdt"><a href="${href}">${href}</a></div><div class="gtb"></div>
<table class="ptt"><tr><td><a href="?p=0">1</a></td><td><a href="?p=1">2</a></td></tr></table>
</body></html>`;
    const imagePageHtml = (name, imageUrl) => `<!DOCTYPE html><html><body>
<div id="i1"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div>
<div id="i3"><a href="https://e-hentai.org/fullimg.php?gid=12345&amp;page=1&amp;key=abc123"><img id="img" src="${imageUrl}" /></a></div>
<div id="i6"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div><div>${name} :: 400 x 300 :: 10.0 KiB</div>
</body></html>`;
    const imageBytes = (marker) => {
      const bytes = new TextEncoder().encode(marker);
      const out = new Uint8Array(Math.max(64, bytes.length));
      out.set(bytes);
      return out;
    };
    const env = createWindow(html, 'https://e-hentai.org/g/12345/abcdef0123/', {
      settings: { 'qr-filter': true, 'thread-count': 1, 'retry-count': 1, 'download-image': 'resample', 'dir-name': '', 'file-name': '' },
      thumbHandler: (u) => u.indexOf('https://ehgt.org/t/p') === 0,
      thumbMarker: () => null,
      xhrResponder: (url) => {
        if (url.indexOf('/s/') >= 0) {
          if (url.indexOf('12345-1') >= 0) return imagePageHtml('001.png', 'https://abc.hath.network/h/p1.png');
          return imagePageHtml('002.png', 'https://abc.hath.network/h/p2.png');
        }
        if (url.indexOf('?p=1') >= 0) return chunkHtml(page2Url);
        return chunkHtml(page1Url);
      },
      gmHandler: (details, url) => {
        if (url.indexOf('https://abc.hath.network/h/p1.png') === 0) {
          const bytes = imageBytes('QRIMG-page-one');
          setTimeout(() => details.onload && details.onload({
            status: 200,
            statusText: 'OK',
            readyState: 4,
            finalUrl: url,
            responseHeaders: 'content-type: image/png',
            response: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
          }), 0);
          return true;
        }
        if (url.indexOf('https://abc.hath.network/h/p2.png') === 0) {
          const bytes = imageBytes('CLEAN-page-two');
          setTimeout(() => details.onload && details.onload({
            status: 200,
            statusText: 'OK',
            readyState: 4,
            finalUrl: url,
            responseHeaders: 'content-type: image/png',
            response: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
          }), 120);
          return true;
        }
        return false;
      },
    });
    const { w, errors, stored, clickedDownloads, createdBlobs } = env;
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('[data-action="start-current"]'));
      clickAction(w, '[data-action="start-current"]');
      await waitFor(() => {
        const row = getShadow(w).querySelector('.ehD-page-row[data-page-row="0"].ehD-page-row--skipped .ehD-page-status');
        return !!row && row.textContent === '已跳过（二维码）';
      }, 5000);
      const skippedRow = getShadow(w).querySelector('.ehD-page-row[data-page-row="0"]');
      expect(skippedRow.classList.contains('ehD-page-row--skipped')).toBe(true);
      expect(skippedRow.querySelector('.ehD-page-abort')).toBe(null);
      await waitFor(() => clickedDownloads.length > 0, 6000);
      await waitFor(() => {
        const shadow = getShadow(w);
        return !!(shadow && shadow.querySelector('.ehD-state-pill--success'));
      }, 6000);

      const zip = await JSZip.loadAsync(Buffer.from(new Uint8Array(await createdBlobs[0].arrayBuffer())));
      const names = Object.keys(zip.files).filter((name) => !zip.files[name].dir);
      expect(names.length).toBe(1);
      expect(names[0]).toContain('p2.png');
      expect(names.some((name) => name.includes('p1.png'))).toBe(false);

      const items = savedList(stored).items;
      expect(items.length).toBe(1);
      expect(items[0].options.excludedPages).toEqual([1]);
      expect(items[0].status).toBe('done');

      clickAction(w, '[data-action="tab"][data-tab="settings"]');
      clickAction(w, '[data-action="settings-tab"][data-subtab="log"]');
      await waitFor(() => !!getShadow(w).querySelector('.ehD-log'));
      expect(getShadow(w).querySelector('.ehD-log').textContent).toContain('第 1 页含二维码，已跳过');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  }, 20000);
});
