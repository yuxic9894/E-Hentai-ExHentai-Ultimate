import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const script = readFileSync(resolve(process.cwd(), 'e-hentai-exhentai-ultimate.user.js'), 'utf8');

const galleryHtml = `<!DOCTYPE html><html><head><title>Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="asm"></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">1.20 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">3 pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div class="gpc">Showing 1 - 3 of 3 images</div>
<h1 id="gn">Sample Gallery Title</h1>
<h2 id="gj">Sample Subtitle</h2>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="rating_label">Average: 4.74</div>
<div id="gdt" class="gt200">
<a href="https://e-hentai.org/s/a1/12345-1"><div title="Page 1: 001.jpg" style="width:100px;height:140px;background:transparent url(https://ehgt.org/s.webp) 0 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/a2/12345-2"><div title="Page 2: 002.jpg" style="width:100px;height:140px;background:transparent url(https://ehgt.org/s.webp) -200px 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/a3/12345-3"><div title="Page 3: 003.jpg" style="width:100px;height:140px;background:transparent url(https://ehgt.org/s.webp) -400px 0 no-repeat"></div></a>
</div>
</body></html>`;

const LOGIN_HTML = '<!DOCTYPE html><html><head><title>E-Hentai.org Login</title></head><body><div class="ds"><p>This page requires you to log on.</p></div></body></html>';

function getShadow(w) {
  const host = w.document.getElementById('ehd-root');
  return host ? host.shadowRoot : null;
}

async function waitFor(predicate, timeout = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (predicate()) return;
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 5));
  }
  throw new Error('waitFor timed out');
}

function clickShadow(w, selector) {
  const shadow = getShadow(w);
  const el = shadow && shadow.querySelector(selector);
  if (!el) throw new Error('missing shadow element: ' + selector);
  el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function logTexts(w) {
  return Array.from(getShadow(w).querySelectorAll('.ehD-log-body .ehD-log-text')).map((el) => el.textContent);
}

function openLogTab(w) {
  clickShadow(w, '[data-action="tab"][data-tab="settings"]');
  clickShadow(w, '[data-action="settings-tab"][data-subtab="log"]');
}

async function setupGallery(options = {}) {
  const dom = new JSDOM(galleryHtml, {
    url: 'https://e-hentai.org/g/12345/abcdef0123/',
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

  const stored = {};
  const settings = Object.assign({
    'store-in-fs': false,
    'thread-count': 1,
    'retry-count': 1,
    'checksum': false,
    'language': 'zh-CN',
    'theme': 'light',
  }, options.settings || {});
  stored['ehD-setting'] = JSON.stringify(settings);
  if (options.list) stored['ehD-download-list'] = JSON.stringify(options.list);
  w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
  w.GM_getValue = (key) => stored[key];
  w.GM_setValue = (key, value) => { stored[key] = value; };

  const imageBytes = new w.Uint8Array(1024);
  for (let i = 0; i < imageBytes.length; i++) imageBytes[i] = i % 251;
  w.GM_xmlhttpRequest = vi.fn((details) => {
    const url = String(details && details.url ? details.url : '');
    const finish = (res) => setTimeout(() => { if (typeof details.onload === 'function') details.onload(res); }, 0);
    if (url.includes('/home.php')) {
      finish({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' });
      return { abort() {} };
    }
    if (url.includes('/favorites.php')) {
      finish({ status: 200, responseText: LOGIN_HTML, responseHeaders: 'content-type: text/html', finalUrl: url });
      return { abort() {} };
    }
    finish({
      response: imageBytes.buffer.slice(0),
      responseHeaders: 'content-type: image/webp',
      status: 200,
      statusText: 'OK',
      readyState: 4,
      finalUrl: url,
      lengthComputable: true,
      loaded: imageBytes.byteLength,
      total: imageBytes.byteLength,
    });
    return { abort() {} };
  });

  class FakeXHR {
    constructor() {
      this.status = 0;
      this.responseText = '';
      this.timeout = 0;
      this.onload = null;
      this.onerror = null;
      this.ontimeout = null;
    }
    open(method, url) {
      this.method = method;
      this.url = url;
    }
    send() {}
    abort() {}
  }
  w.XMLHttpRequest = FakeXHR;
  w.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
  w.URL.revokeObjectURL = vi.fn();

  w.eval(script);
  await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-panel'));
  await waitFor(() => !!getShadow(w).querySelector('[data-current-page="1"] [data-action="open-page-viewer"]'));
  return { dom, w, errors, stored };
}

describe('built userscript gallery operation log smoke test', () => {
  it('logs opening the image viewer once per gallery and again after reopening', async () => {
    const ctx = await setupGallery();
    try {
      clickShadow(ctx.w, '[data-current-page="1"] [data-action="open-page-viewer"]');
      await waitFor(() => !!getShadow(ctx.w).querySelector('.ehD-viewer'));
      clickShadow(ctx.w, '.ehD-viewer-step[data-action="viewer-next"]');
      await waitFor(() => getShadow(ctx.w).querySelector('.ehD-viewer-page').textContent === '第 2 / 3 页');
      clickShadow(ctx.w, '.ehD-viewer-close');
      await waitFor(() => !getShadow(ctx.w).querySelector('.ehD-viewer'));

      openLogTab(ctx.w);
      expect(getShadow(ctx.w).querySelector('.ehD-log-body')).not.toBeNull();
      expect(getShadow(ctx.w).querySelector('[data-action="toggle-log"]')).toBeNull();
      let texts = logTexts(ctx.w);
      expect(texts.filter((text) => text === '打开图片浏览：Sample Gallery Title').length).toBe(1);

      clickShadow(ctx.w, '[data-action="settings-tab"][data-subtab="advanced"]');
      expect(getShadow(ctx.w).querySelector('.ehD-log')).toBeNull();
      expect(getShadow(ctx.w).querySelector('[data-action="feedback"]')).not.toBeNull();

      clickShadow(ctx.w, '[data-action="tab"][data-tab="current"]');
      clickShadow(ctx.w, '[data-current-page="1"] [data-action="open-page-viewer"]');
      await waitFor(() => !!getShadow(ctx.w).querySelector('.ehD-viewer'));
      clickShadow(ctx.w, '.ehD-viewer-close');
      await waitFor(() => !getShadow(ctx.w).querySelector('.ehD-viewer'));
      openLogTab(ctx.w);
      texts = logTexts(ctx.w);
      expect(texts.filter((text) => text === '打开图片浏览：Sample Gallery Title').length).toBe(2);
      expect(ctx.errors).toEqual([]);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('logs adding, removing and clearing the download list', async () => {
    const ctx = await setupGallery();
    try {
      clickShadow(ctx.w, '[data-action="collect-current"]');
      await waitFor(() => {
        const list = JSON.parse(ctx.stored['ehD-download-list'] || '{}');
        return !!(list.items && list.items.length === 1);
      });
      clickShadow(ctx.w, '[data-action="tab"][data-tab="list"]');
      await waitFor(() => !!getShadow(ctx.w).querySelector('.ehD-queue-item'));
      clickShadow(ctx.w, '[data-action="remove-item"]');
      await waitFor(() => JSON.parse(ctx.stored['ehD-download-list'] || '{}').items.length === 0);
      openLogTab(ctx.w);
      let texts = logTexts(ctx.w);
      expect(texts).toContain('加入下载清单：Sample Gallery Title');
      expect(texts).toContain('从下载清单移除：Sample Gallery Title');

      clickShadow(ctx.w, '[data-action="tab"][data-tab="current"]');
      clickShadow(ctx.w, '[data-action="collect-current"]');
      await waitFor(() => {
        const list = JSON.parse(ctx.stored['ehD-download-list'] || '{}');
        return !!(list.items && list.items.length === 1);
      });
      clickShadow(ctx.w, '[data-action="tab"][data-tab="list"]');
      await waitFor(() => !!getShadow(ctx.w).querySelector('.ehD-queue-item'));
      clickShadow(ctx.w, '[data-action="clear-all"]');
      clickShadow(ctx.w, '[data-action="clear-all"]');
      await waitFor(() => JSON.parse(ctx.stored['ehD-download-list'] || '{}').items.length === 0);
      openLogTab(ctx.w);
      texts = logTexts(ctx.w);
      expect(texts.filter((text) => text === '加入下载清单：Sample Gallery Title').length).toBe(2);
      expect(texts).toContain('清空下载清单（1 项）');
      expect(ctx.errors).toEqual([]);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('logs clearing completed downloads separately from clearing the whole list', async () => {
    const list = {
      version: 1,
      activeId: null,
      queuePaused: false,
      updatedAt: 1,
      items: [
        { gid: '4435713', token: '394ebf9d8b', url: 'https://e-hentai.org/g/4435713/394ebf9d8b/', title: 'Done Gallery', status: 'done', pages: 10, totalPages: 10, options: { range: '', excludedPages: [] } },
        { gid: '4435725', token: 'a529d7c71d', url: 'https://e-hentai.org/g/4435725/a529d7c71d/', title: 'Queued Gallery', status: 'queued', pages: 12, totalPages: 12, options: { range: '', excludedPages: [] } },
      ],
    };
    const ctx = await setupGallery({ list });
    try {
      clickShadow(ctx.w, '[data-action="tab"][data-tab="list"]');
      await waitFor(() => !!getShadow(ctx.w).querySelector('[data-action="clear-done"]'));
      clickShadow(ctx.w, '[data-action="clear-done"]');
      await waitFor(() => JSON.parse(ctx.stored['ehD-download-list'] || '{}').items.length === 1);
      openLogTab(ctx.w);
      const texts = logTexts(ctx.w);
      expect(texts).toContain('清除已完成的下载（1 项）');
      expect(texts.some((text) => text.startsWith('清空下载清单'))).toBe(false);
      expect(ctx.errors).toEqual([]);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('resolves new log entries with the gallery display title mode', async () => {
    const ctx = await setupGallery({ settings: { 'gallery-title': 'japanese' } });
    try {
      clickShadow(ctx.w, '[data-action="collect-current"]');
      await waitFor(() => {
        const list = JSON.parse(ctx.stored['ehD-download-list'] || '{}');
        return !!(list.items && list.items.length === 1);
      });
      openLogTab(ctx.w);
      expect(logTexts(ctx.w)).toContain('加入下载清单：Sample Subtitle');
      expect(ctx.errors).toEqual([]);
    } finally {
      ctx.dom.window.close();
    }
  });
});
