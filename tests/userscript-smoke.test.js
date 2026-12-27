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

describe('built userscript smoke test', () => {
  it('loads in jsdom, exposes JSZip/getzip, and applies the TM patch when enabled', async () => {
    const dom = new JSDOM(galleryHtml, {
      url: 'https://e-hentai.org/g/12345/abcdef0123/',
      runScripts: 'dangerously',
      pretendToBeVisual: true,
    });
    const w = dom.window;
    const errors = [];
    w.console.error = (...args) => errors.push(args.map(String).join(' '));
    w.console.warn = () => {};
    w.console.log = () => {};
    w.console.info = () => {};

    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '1.36.2.14' } };
    w.GM_getValue = () => JSON.stringify({ 'patch-tm-serialized-gm-xhr': true });
    w.GM_setValue = () => {};
    w.GM_xmlhttpRequest = function () {
      return { abort() {} };
    };
    w.GM = {
      info: w.GM_info,
      getValue: async () => JSON.stringify({ 'patch-tm-serialized-gm-xhr': true }),
      setValue: async () => {},
      xmlHttpRequest: w.GM_xmlhttpRequest,
    };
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

    try {
      w.eval(script);
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));

      expect(typeof w.JSZip).toBe('function');
      const zip = new w.JSZip();
      zip.file('a.txt', 'hello');
      expect(zip.files['a.txt']).toBeDefined();
      expect(typeof w.getzip).toBe('function');
      expect(w.document.querySelector('.ehD-box')).not.toBeNull();
      expect(w.document.querySelector('.ehD-dialog')).not.toBeNull();
      expect(w.document.querySelector('.ehD-box style').textContent).toContain('.ehD-pause { position: sticky; bottom: 0; display: block; }');
      expect(w.document.querySelector('.ehD-box style').textContent).toContain('--ehd-dialog-height: 300px');
      expect(w.document.querySelector('.ehD-box style').textContent).not.toMatch(/-(moz|ms|o)-/i);
      expect(w.document.querySelector('.ehD-box').style.getPropertyValue('--ehd-body-background')).toBe('#34353b');
      expect(w.document.documentElement.getAttribute('data-ehd-theme')).toBe('auto');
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
    const dom = new JSDOM(galleryHtml, {
      url: 'https://e-hentai.org/g/12345/abcdef0123/',
      runScripts: 'dangerously',
      pretendToBeVisual: true,
    });
    const w = dom.window;
    const errors = [];
    w.console.error = (...args) => errors.push(args.map(String).join(' '));
    w.console.warn = () => {};
    w.console.log = () => {};
    w.console.info = () => {};

    const getValue = vi.fn(async (key) => (key === 'ehD-setting' ? JSON.stringify({ 'number-images': true, theme: 'dark' }) : undefined));
    const setValue = vi.fn(async () => {});
    const xmlHttpRequest = vi.fn(() => ({ abort() {} }));
    w.GM = {
      info: { scriptHandler: 'Userscripts', version: '1.5.0', script: { version: '1.36.2.14' } },
      getValue,
      setValue,
      xmlHttpRequest,
    };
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

    try {
      w.eval(script);
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));

      expect(getValue).toHaveBeenCalledWith('ehD-setting');
      expect(w.document.querySelector('.ehD-box')).not.toBeNull();
      expect(w.document.querySelector('.ehD-dialog')).not.toBeNull();
      expect(w.document.querySelector('.ehD-box input[type="checkbox"]').checked).toBe(true);
      expect(w.document.documentElement.getAttribute('data-ehd-theme')).toBe('dark');
      expect(xmlHttpRequest).toHaveBeenCalled();
      expect(xmlHttpRequest.mock.calls.some(([details]) => /\/home\.php$/.test(details.url))).toBe(true);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});
