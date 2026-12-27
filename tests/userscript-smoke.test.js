import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const script = readFileSync(resolve(process.cwd(), 'e-hentai-ultimate-downloader.user.js'), 'utf8');

const galleryHtml = `<!DOCTYPE html><html><head><title>Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="asm"></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">25 pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div class="gpc">Showing 1 - 40 of 120 images</div>
<h1 id="gn">Sample Gallery Title</h1>
<h2 id="gj">Sample Subtitle</h2>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="rating_label">Average: 4.74</div>
<div id="taglist"><table><tr><td>artist:</td><td><a href="#">someone</a></td></tr></table></div>
<div id="comment_0">A comment<br>with a break</div>
<div id="gd5"><a onclick="gallerytorrents.php">Torrents: 0</a></div>
</body></html>`;

const listingHtml = `<!DOCTYPE html><html><head><title>Front Page</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<table class="itg gltc">
<tr>
<td class="gl1c glcat"><div class="cn ct2">Doujinshi</div></td>
<td class="gl2c"><div class="glthumb"><img src="https://ehgt.org/t/thumb1.jpg" /></div></td>
<td class="gl3c glname"><a href="https://e-hentai.org/g/4435713/394ebf9d8b/"><div class="glink">First Gallery Title</div></a></td>
<td class="gl4c glhide"><div><a href="https://e-hentai.org/uploader/Temporaling">Temporaling</a></div><div>15 pages</div></td>
</tr>
<tr>
<td class="gl1c glcat"><div class="cn ct2">Misc</div></td>
<td class="gl2c"><div class="glthumb"><img data-src="https://ehgt.org/t/thumb2.jpg" src="data:image/gif;base64,R0lGOD" /></div></td>
<td class="gl3c glname"><a href="https://e-hentai.org/g/4435725/a529d7c71d/"><div class="glink">Second Gallery Title</div></a></td>
<td class="gl4c glhide"><div><a href="https://e-hentai.org/uploader/Wolf">Wolf</a></div><div>135 pages</div></td>
</tr>
</table>
</body></html>`;

function createWindow(html, url) {
  const dom = new JSDOM(html, {
    url,
    runScripts: 'dangerously',
    pretendToBeVisual: true,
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
  return { dom, w, errors };
}

function getShadow(w) {
  const host = w.document.getElementById('ehd-root');
  return host ? host.shadowRoot : null;
}

describe('built userscript smoke test', () => {
  it('loads in jsdom, mounts the shadow widget, exposes JSZip/getzip, and applies the TM patch', async () => {
    const { w, errors } = createWindow(galleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.0' } };
    w.GM_getValue = () => JSON.stringify({ 'thread-count': 3 });
    w.GM_setValue = () => {};
    w.GM_xmlhttpRequest = function () {
      return { abort() {} };
    };
    w.GM = {
      info: w.GM_info,
      getValue: async () => JSON.stringify({ 'thread-count': 3 }),
      setValue: async () => {},
      xmlHttpRequest: w.GM_xmlhttpRequest,
    };

    try {
      w.eval(script);
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 40));

      expect(typeof w.JSZip).toBe('function');
      const zip = new w.JSZip();
      zip.file('a.txt', 'hello');
      expect(zip.files['a.txt']).toBeDefined();
      expect(typeof w.getzip).toBe('function');

      const host = w.document.getElementById('ehd-root');
      expect(host).not.toBeNull();
      const shadow = host.shadowRoot;
      expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
      expect(shadow.querySelector('.ehD-panel-version').textContent).toBe('v2.0.0');
      expect(shadow.querySelector('.ehD-gallery-title').textContent).toBe('Sample Gallery Title');
      expect(shadow.getElementById('ehd-toasts')).not.toBeNull();
      expect(shadow.querySelector('.ehD-tab[data-tab="list"]')).not.toBeNull();
      expect(shadow.querySelector('.ehD-tab[data-tab="settings"]')).not.toBeNull();
      expect(w.document.documentElement.getAttribute('data-ehd-theme')).toBe('auto');
      expect(w.document.querySelector('.ehD-box')).toBeNull();
      expect(w.document.querySelector('.ehD-dialog')).toBeNull();
      expect(w.document.querySelector('.ehD-setting')).toBeNull();
      expect(typeof w.GM_xmlhttpRequestOrig).toBe('function');
      expect(typeof w.GM.xmlHttpRequestOrig).toBe('function');
      expect(w.GM_xmlhttpRequest).not.toBe(w.GM_xmlhttpRequestOrig);
      expect(w.GM.xmlHttpRequest).not.toBe(w.GM.xmlHttpRequestOrig);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('initializes with only async GM.* API (Safari Userscripts)', async () => {
    const { w, errors } = createWindow(galleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    const getValue = vi.fn(async (key) => (key === 'ehD-setting' ? JSON.stringify({ 'number-images': true, theme: 'dark' }) : undefined));
    const setValue = vi.fn(async () => {});
    const xmlHttpRequest = vi.fn(() => ({ abort() {} }));
    w.GM = {
      info: { scriptHandler: 'Userscripts', version: '1.5.0', script: { version: '2.0.0' } },
      getValue,
      setValue,
      xmlHttpRequest,
    };

    try {
      w.eval(script);
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 60));

      expect(getValue).toHaveBeenCalledWith('ehD-setting');
      const host = w.document.getElementById('ehd-root');
      expect(host).not.toBeNull();
      expect(host.getAttribute('data-theme')).toBe('dark');
      const shadow = host.shadowRoot;
      expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
      expect(shadow.getElementById('ehd-number').checked).toBe(true);
      expect(w.document.documentElement.getAttribute('data-ehd-theme')).toBe('dark');
      expect(xmlHttpRequest).toHaveBeenCalled();
      expect(xmlHttpRequest.mock.calls.some(([details]) => /\/home\.php$/.test(details.url))).toBe(true);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('does not mount on skipped pages such as /mpv/', async () => {
    const { w, errors } = createWindow(galleryHtml, 'https://e-hentai.org/mpv/12345/abcdef0123/');
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.0' } };
    w.GM_getValue = () => undefined;
    w.GM_setValue = () => {};
    w.GM_xmlhttpRequest = () => ({ abort() {} });
    w.GM = {
      info: w.GM_info,
      getValue: async () => undefined,
      setValue: async () => {},
      xmlHttpRequest: w.GM_xmlhttpRequest,
    };
    try {
      w.eval(script);
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 40));
      expect(w.document.getElementById('ehd-root')).toBeNull();
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('injects + buttons and the add-all bar on thumbnail-view listing pages', async () => {
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.0' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => {
      stored[key] = value;
    };
    w.GM_xmlhttpRequest = () => ({ abort() {} });
    w.GM = {
      info: w.GM_info,
      getValue: async (key) => w.GM_getValue(key),
      setValue: async (key, value) => w.GM_setValue(key, value),
      xmlHttpRequest: w.GM_xmlhttpRequest,
    };

    try {
      w.eval(script);
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 60));

      const buttons = w.document.querySelectorAll('.ehD-add-btn');
      expect(buttons.length).toBe(2);
      expect(buttons[0].getAttribute('data-ehd-add')).toBe('4435713');
      expect(buttons[0].getAttribute('aria-pressed')).toBe('false');
      expect(buttons[0].closest('a')).toBeNull();
      expect(buttons[0].parentElement.className).toContain('gl3c');
      expect(buttons[1].getAttribute('data-ehd-add')).toBe('4435725');

      const bar = w.document.querySelector('.ehD-listing-bar');
      expect(bar).not.toBeNull();
      expect(bar.querySelector('.ehD-page-addall').textContent).toContain('添加本页全部 (2)');
      expect(w.document.getElementById('ehd-listing-style')).not.toBeNull();

      const shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-tab[data-tab="current"]').textContent).toContain('本页画廊');
      expect(shadow.querySelector('.ehD-pick-list').textContent).toContain('First Gallery Title');
      expect(shadow.querySelector('.ehD-pick-list').textContent).toContain('Doujinshi · 15 页');

      buttons[0].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
      expect(bar.querySelector('.ehD-page-addall').textContent).toContain('添加本页全部 (1)');
      const saved = JSON.parse(stored['ehD-download-list']);
      expect(saved.items.length).toBe(1);
      expect(saved.items[0].gid).toBe('4435713');
      expect(saved.items[0].title).toBe('First Gallery Title');
      expect(saved.items[0].pages).toBe(15);

      bar.querySelector('.ehD-page-addall').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      const savedAll = JSON.parse(stored['ehD-download-list']);
      expect(savedAll.items.length).toBe(2);
      expect(bar.querySelector('.ehD-page-addall').disabled).toBe(true);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});
