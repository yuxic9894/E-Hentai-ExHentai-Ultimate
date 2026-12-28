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

function createWindow() {
  const dom = new JSDOM(galleryHtml, {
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
  w.confirm = vi.fn(() => true);
  w.open = vi.fn(() => ({ focus() {} }));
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
  return { dom, w, logs };
}

function wait(ms = 40) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

describe('GM API compatibility shim', () => {
  it('uses async GM.* API when available (GreaseMonkey 4 / Safari Userscripts)', async () => {
    const { dom, w, logs } = createWindow();
    const stored = JSON.stringify({ 'number-images': true, 'image-limits-both': true });
    const getValue = vi.fn(async (key) => (key === 'ehD-setting' ? stored : undefined));
    const setValue = vi.fn(async () => {});
    const xmlHttpRequest = vi.fn(() => ({ abort() {} }));
    w.GM = {
      info: { scriptHandler: 'GreaseMonkey', version: '4.13', script: { version: '1.36.2.4' } },
      getValue,
      setValue,
      xmlHttpRequest,
    };

    try {
      w.eval(script);
      await wait();

      expect(getValue).toHaveBeenCalledWith('ehD-setting');
      const host = w.document.getElementById('ehd-root');
      expect(host).not.toBeNull();
      const shadow = host.shadowRoot;
      expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
      shadow.querySelector('[data-action="tab"][data-tab="settings"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(shadow.querySelector('[data-setting="number-images"]').checked).toBe(true);

      expect(xmlHttpRequest).toHaveBeenCalled();
      const limitsCall = xmlHttpRequest.mock.calls.find(([details]) => /\/home\.php$/.test(details.url));
      expect(limitsCall).toBeTruthy();
      expect(limitsCall[0].method).toBe('GET');

      expect(setValue).toHaveBeenCalledWith('ehD-setting', expect.any(String));
      const saved = JSON.parse(setValue.mock.calls[0][1]);
      expect(saved['image-limits-both']).toBeUndefined();
      expect(saved['number-images']).toBe(true);

      expect(logs.log.some((line) => line.includes('Script Handler > GreaseMonkey'))).toBe(true);
      expect(logs.log.some((line) => line.includes('Script Handler Version > 4.13'))).toBe(true);
      expect(logs.log.some((line) => line.includes('E-Hentai Ultimate Downloader Version > 1.36.2.4'))).toBe(true);
      expect(logs.error).toEqual([]);
    } finally {
      dom.window.close();
    }
  });

  it('catches rejected GM.setValue promises without unhandled rejections', async () => {
    const unhandled = [];
    const onUnhandled = (reason) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    const { dom, w, logs } = createWindow();
    try {
      const setValue = vi.fn(() => w.Promise.reject(new w.Error('storage full')));
      w.GM = {
        info: { scriptHandler: 'Userscripts', version: '1.5.0', script: { version: '1.36.2.4' } },
        getValue: vi.fn(async () => JSON.stringify({ 'image-limits-both': true })),
        setValue,
        xmlHttpRequest: vi.fn(() => ({ abort() {} })),
      };

      w.eval(script);
      await wait(60);

      expect(setValue).toHaveBeenCalledWith('ehD-setting', expect.any(String));
      expect(logs.error.some((line) => line.includes('Failed to save setting'))).toBe(true);
      await wait(20);
      expect(unhandled).toEqual([]);
    } finally {
      process.off('unhandledRejection', onUnhandled);
      dom.window.close();
    }
  });

  it('falls back to legacy GM_getValue/GM_setValue/GM_xmlhttpRequest when GM.* is absent', async () => {
    const { dom, w, logs } = createWindow();
    const stored = JSON.stringify({ 'number-images': true, 'image-limits-both': true });
    const getValue = vi.fn(() => stored);
    const setValue = vi.fn();
    const xmlHttpRequest = vi.fn(() => ({ abort() {} }));
    w.GM_getValue = getValue;
    w.GM_setValue = setValue;
    w.GM_xmlhttpRequest = xmlHttpRequest;
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2' };

    try {
      w.eval(script);
      await wait();

      expect(getValue).toHaveBeenCalledWith('ehD-setting');
      const host = w.document.getElementById('ehd-root');
      expect(host).not.toBeNull();
      const shadow = host.shadowRoot;
      expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
      shadow.querySelector('[data-action="tab"][data-tab="settings"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(shadow.querySelector('[data-setting="number-images"]').checked).toBe(true);

      expect(xmlHttpRequest).toHaveBeenCalled();
      expect(xmlHttpRequest.mock.calls.some(([details]) => /\/home\.php$/.test(details.url))).toBe(true);

      expect(setValue).toHaveBeenCalledWith('ehD-setting', expect.any(String));
      const saved = JSON.parse(setValue.mock.calls[0][1]);
      expect(saved['image-limits-both']).toBeUndefined();
      expect(saved['number-images']).toBe(true);

      expect(logs.log.some((line) => line.includes('Script Handler > Tampermonkey'))).toBe(true);
      expect(logs.log.some((line) => line.includes('E-Hentai Ultimate Downloader Version > Unknown'))).toBe(true);
      expect(logs.error).toEqual([]);
    } finally {
      dom.window.close();
    }
  });

  it('falls back to localStorage and fails gracefully without GM_xmlhttpRequest', async () => {
    const { dom, w, logs } = createWindow();
    w.localStorage.setItem('ehD-setting', JSON.stringify({ 'number-images': true, 'image-limits-both': true }));

    try {
      w.eval(script);
      await wait();

      const host = w.document.getElementById('ehd-root');
      expect(host).not.toBeNull();
      const shadow = host.shadowRoot;
      expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
      shadow.querySelector('[data-action="tab"][data-tab="settings"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(shadow.querySelector('[data-setting="number-images"]').checked).toBe(true);

      const saved = JSON.parse(w.localStorage.getItem('ehD-setting'));
      expect(saved['image-limits-both']).toBeUndefined();
      expect(saved['number-images']).toBe(true);

      expect(logs.log.some((line) => line.includes('Script Handler > Unknown'))).toBe(true);
      expect(logs.log.some((line) => line.includes('Script Handler Version > Unknown'))).toBe(true);
      expect(logs.log.some((line) => line.includes('E-Hentai Ultimate Downloader Version > Unknown'))).toBe(true);
      expect(logs.error.length).toBe(1);
      expect(logs.error[0]).toContain('GM_xmlhttpRequest is not available');
      expect(logs.warn.some((line) => line.includes('Failed to load image limits'))).toBe(true);
    } finally {
      dom.window.close();
    }
  });
});
