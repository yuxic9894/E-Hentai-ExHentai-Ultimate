import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const script = readFileSync(resolve(process.cwd(), 'e-hentai-ultimate-downloader.user.js'), 'utf8');

const imagePageHtml = `<!DOCTYPE html><html><body>
<div id="i1"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div>
<div id="i3"><a href="https://e-hentai.org/fullimg.php?gid=12345&amp;page=1&amp;key=abc123"><img id="img" src="https://abc.hath.network/h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/000.webp" /></a></div>
<div id="i6"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div><div>001.jpg :: 1017 x 1430 :: 105.0 KiB</div>
<script type="text/javascript">return nl('12345-67890');</script>
</body></html>`;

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

function galleryPageResponse(pageIndex) {
  const url = `https://e-hentai.org/s/aaa${pageIndex}/12345-${pageIndex + 1}`;
  return `<!DOCTYPE html><html><body>
<div id="gdt"><a href="${url}">${url}</a></div><div class="gtb"></div>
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

function createPoolEnv(options = {}) {
  const pageCount = options.pageCount || 6;
  const dom = new JSDOM(galleryHtml(pageCount), {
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
  w.confirm = vi.fn(() => true);
  w.open = vi.fn(() => ({ focus() {} }));
  w.TextDecoder = globalThis.TextDecoder;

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
    ...(options.settings || {}),
  };
  const settingsJson = JSON.stringify(settings);

  const imageBytes = new w.Uint8Array(100);
  for (let i = 0; i < imageBytes.length; i++) imageBytes[i] = i % 251;
  const gmRequests = [];
  const gmXmlHttpRequest = vi.fn((details) => {
    gmRequests.push(details);
    if (details.url.includes('/home.php')) return { abort() {} };
    setTimeout(() => {
      if (typeof details.onload === 'function') {
        details.onload({
          response: imageBytes.buffer.slice(0),
          responseHeaders: 'content-type: image/webp',
          status: 200,
          statusText: 'OK',
          readyState: 4,
          finalUrl: details.url,
          lengthComputable: true,
          loaded: imageBytes.byteLength,
          total: imageBytes.byteLength,
        });
      }
    }, 0);
    return { abort() {} };
  });

  w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '1.36.2.14' } };
  w.GM_getValue = vi.fn(() => settingsJson);
  w.GM_setValue = vi.fn();
  w.GM_xmlhttpRequest = gmXmlHttpRequest;
  w.GM = {
    info: w.GM_info,
    getValue: vi.fn(async () => settingsJson),
    setValue: vi.fn(async () => {}),
    xmlHttpRequest: gmXmlHttpRequest,
  };

  const galleryRequests = [];
  const imagePageRequests = [];
  const xhrInstances = [];
  let activeGallery = 0;
  let maxGalleryActive = 0;
  const delays = options.delays || [0, 30, 10, 20, 5, 15, 8, 12];
  const failingPages = new Set(options.failingPages || []);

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
      xhrInstances.push(this);
    }
    open(method, url) {
      this.method = method;
      this.url = url;
    }
    setRequestHeader() {}
    send() {
      const pageMatch = this.url && this.url.match(/\?p=(\d+)$/);
      if (pageMatch) {
        const pageIndex = Number(pageMatch[1]);
        galleryRequests.push(this.url);
        activeGallery++;
        maxGalleryActive = Math.max(maxGalleryActive, activeGallery);
        const delay = delays[pageIndex] === undefined ? 10 : delays[pageIndex];
        setTimeout(() => {
          activeGallery--;
          if (this.aborted) return;
          if (failingPages.has(pageIndex)) {
            this.status = 500;
            this.responseText = 'error';
            if (typeof this.onload === 'function') this.onload();
            return;
          }
          this.status = 200;
          this.responseText = galleryPageResponse(pageIndex);
          if (typeof this.onload === 'function') this.onload();
        }, delay);
        return;
      }
      if (this.url && this.url.includes('/s/')) {
        imagePageRequests.push(this.url);
        setTimeout(() => {
          if (this.aborted) return;
          this.status = 200;
          this.responseText = imagePageHtml;
          if (typeof this.onload === 'function') this.onload();
        }, 0);
      }
    }
    abort() {
      this.aborted = true;
      if (typeof this.onabort === 'function') this.onabort();
    }
  }
  w.XMLHttpRequest = FakeXHR;

  const clickedDownloads = [];
  w.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
  w.URL.revokeObjectURL = vi.fn();
  w.HTMLAnchorElement.prototype.click = function () {
    clickedDownloads.push({ href: this.getAttribute('href'), download: this.download });
  };

  w.eval(script);
  return {
    dom,
    w,
    logs,
    gmRequests,
    galleryRequests,
    imagePageRequests,
    xhrInstances,
    clickedDownloads,
    get maxGalleryActive() {
      return maxGalleryActive;
    },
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

describe('parallel gallery page fetching smoke test', () => {
  it('fetches gallery pages concurrently, preserves page order, and completes the download', async () => {
    const env = createPoolEnv({ pageCount: 6 });
    try {
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.clickedDownloads.length > 0);

      expect(env.galleryRequests.length).toBe(6);
      for (let i = 0; i < 6; i++) {
        expect(env.galleryRequests.filter((url) => url.endsWith(`?p=${i}`)).length).toBe(1);
      }
      expect(env.maxGalleryActive).toBe(3);

      expect(env.imagePageRequests).toEqual([
        'https://e-hentai.org/s/aaa0/12345-1',
        'https://e-hentai.org/s/aaa1/12345-2',
        'https://e-hentai.org/s/aaa2/12345-3',
        'https://e-hentai.org/s/aaa3/12345-4',
        'https://e-hentai.org/s/aaa4/12345-5',
        'https://e-hentai.org/s/aaa5/12345-6',
      ]);
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });

  it('retries a failing gallery page and marks the item failed after exhausting retries', async () => {
    const env = createPoolEnv({ pageCount: 4, failingPages: [2], delays: [0, 5, 5, 5] });
    try {
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => {
        const shadow = getShadow(env.w);
        return !!(shadow && shadow.querySelector('.ehD-task-well .ehD-state-pill--danger'));
      });

      const page2Requests = env.galleryRequests.filter((url) => url.endsWith('?p=2'));
      expect(page2Requests.length).toBe(2);
      expect(env.imagePageRequests).toEqual([]);
      const shadow = getShadow(env.w);
      expect(shadow.querySelector('.ehD-task-note--danger').textContent).toContain('失败');
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });

  it('aborts in-flight page requests when the download is cancelled', async () => {
    const env = createPoolEnv({ pageCount: 6, delays: [0, 200, 200, 200, 200, 200] });
    try {
      await wait(20);
      clickDownload(env.w);
      await waitFor(() => env.galleryRequests.length >= 4);

      const inFlight = env.xhrInstances.filter(
        (xhr) => xhr.url && xhr.url.includes('?p=') && !xhr.aborted && xhr.status === 0
      );
      expect(inFlight.length).toBeGreaterThan(0);

      clickAction(env.w, 'cancel-current');
      await wait(20);
      expect(inFlight.some((xhr) => xhr.aborted)).toBe(true);
      expect(env.logs.error).toEqual([]);
    } finally {
      env.dom.window.close();
    }
  });
});
