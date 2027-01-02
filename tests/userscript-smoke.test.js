import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { estimateCost } from '../src/core/cost-estimate.js';

const script = readFileSync(resolve(process.cwd(), 'e-hentai-exhentai-ultimate.user.js'), 'utf8');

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

function listingGalleryHtml(title, pageCount) {
  let gdt = '';
  for (let i = 1; i <= pageCount; i++) {
    gdt += `<a href="https://e-hentai.org/s/x/${i}"><div title="Page ${i}: ${String(i).padStart(3, '0')}.jpg" style="width:100px;height:140px;background:transparent url(https://ehgt.org/w/sprite.webp) -${(i - 1) * 200}px 0 no-repeat"></div></a>`;
  }
  return `<!DOCTYPE html><html><head><title>${title}</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gdd"><table><tr><td class="gdt1">Length:</td><td class="gdt2">${pageCount} pages</td></tr></table></div>
<h1 id="gn">${title}</h1>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="gdt">${gdt}</div>
</body></html>`;
}

function createWindow(html, url) {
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

async function waitFor(predicate, timeout = 3000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (predicate()) return;
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 5));
  }
  throw new Error('waitFor timed out');
}

describe('built userscript smoke test', () => {
  it('loads in jsdom, mounts the shadow widget, exposes JSZip/getzip, and applies the TM patch', async () => {
    const { w, errors } = createWindow(galleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = () => JSON.stringify({ 'thread-count': 3 });
    w.GM_setValue = () => {};
    w.GM_xmlhttpRequest = function () {
      return { abort() {} };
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
      expect(shadow.querySelector('.ehD-panel-version').textContent).toBe('v2.0.95');
      expect(shadow.querySelector('.ehD-gallery-title').textContent).toBe('Sample Gallery Title');
      expect(shadow.getElementById('ehd-toasts')).not.toBeNull();
      expect(shadow.querySelector('.ehD-tab[data-tab="list"]')).not.toBeNull();
      expect(shadow.querySelector('.ehD-tab[data-tab="settings"]')).not.toBeNull();
      expect(w.document.documentElement.getAttribute('data-ehd-theme')).toBe('auto');
      expect(w.document.querySelector('.ehD-box')).toBeNull();
      expect(w.document.querySelector('.ehD-dialog')).toBeNull();
      expect(w.document.querySelector('.ehD-setting')).toBeNull();
      expect(typeof w.GM_xmlhttpRequestOrig).toBe('function');
      expect(w.GM_xmlhttpRequest).not.toBe(w.GM_xmlhttpRequestOrig);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('opens the range help popover on info button click and closes it on outside click', async () => {
    const { w, errors } = createWindow(galleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = () => undefined;
    w.GM_setValue = () => {};
    w.GM_xmlhttpRequest = () => ({ abort() {} });
    try {
      w.eval(script);
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 40));
      const shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-panel-scroll').classList.contains('ehD-panel-scroll--gallery')).toBe(true);
      const btn = shadow.querySelector('.ehD-info-btn');
      const popover = shadow.getElementById('ehd-range-help');
      expect(btn.hasAttribute('title')).toBe(false);
      expect(btn.getAttribute('aria-expanded')).toBe('false');
      expect(popover.hasAttribute('hidden')).toBe(true);
      btn.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(shadow.querySelector('.ehD-info-btn').getAttribute('aria-expanded')).toBe('true');
      expect(shadow.getElementById('ehd-range-help').hasAttribute('hidden')).toBe(false);
      expect(shadow.getElementById('ehd-range-help').textContent).toContain('30-40/2');
      expect(shadow.getElementById('ehd-range-help').textContent).toContain('\n');
      w.document.body.dispatchEvent(new w.MouseEvent('click', { bubbles: true, composed: true, cancelable: true }));
      expect(shadow.querySelector('.ehD-info-btn').getAttribute('aria-expanded')).toBe('false');
      expect(shadow.getElementById('ehd-range-help').hasAttribute('hidden')).toBe(true);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('does not mount on skipped pages such as /mpv/', async () => {
    const { w, errors } = createWindow(galleryHtml, 'https://e-hentai.org/mpv/12345/abcdef0123/');
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = () => undefined;
    w.GM_setValue = () => {};
    w.GM_xmlhttpRequest = () => ({ abort() {} });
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
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => {
      stored[key] = value;
    };
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/g/')) {
        setTimeout(() => {
          if (typeof details.onerror === 'function') details.onerror({ error: 'network' });
        }, 0);
      }
      return { abort() {} };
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
      const viewButtons = w.document.querySelectorAll('.ehD-view-btn');
      expect(viewButtons.length).toBe(2);
      expect(viewButtons[0].getAttribute('data-ehd-view')).toBe('4435713');
      expect(viewButtons[0].getAttribute('aria-label')).toBe('图片浏览');
      expect(viewButtons[0].previousElementSibling).toBe(buttons[0]);
      expect(viewButtons[0].closest('a')).toBeNull();
      expect(viewButtons[0].innerHTML).toContain('<circle cx="12" cy="12" r="3"');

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
      expect(buttons[0].getAttribute('data-add-state')).toBe('added');
      expect(buttons[0].getAttribute('aria-label')).toBe('已加入清单');
      expect(buttons[0].innerHTML).toContain('M12 3v12');
      expect(bar.querySelector('.ehD-page-addall').textContent).toContain('添加本页全部 (1)');
      const saved = JSON.parse(stored['ehD-download-list']);
      expect(saved.items.length).toBe(1);
      expect(saved.items[0].gid).toBe('4435713');
      expect(saved.items[0].title).toBe('First Gallery Title');
      expect(saved.items[0].pages).toBe(15);

      buttons[0].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items[0] && saved.items[0].status === 'failed');
      });
      expect(buttons[0].getAttribute('data-add-state')).toBe('added');
      expect(buttons[0].getAttribute('aria-label')).toBe('已加入清单');
      expect(buttons[0].innerHTML).toContain('M12 3v12');

      buttons[0].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => buttons[0].getAttribute('data-add-state') === 'confirm');
      expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
      expect(buttons[0].getAttribute('aria-label')).toBe('确认移除？');
      expect(buttons[0].getAttribute('title')).toBe('确认移除？');
      expect(buttons[0].innerHTML).toContain('M3.2 6.3h10.6');
      expect(buttons[0].innerHTML).toContain('M15.9 5.4');
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(1);

      buttons[0].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-download-list']).items.length === 0);
      expect(buttons[0].getAttribute('aria-pressed')).toBe('false');
      expect(buttons[0].getAttribute('data-add-state')).toBe('none');
      expect(buttons[0].getAttribute('aria-label')).toBe('加入清单');
      expect(buttons[0].innerHTML).toContain('M12 5v14M5 12h14');
      expect(bar.querySelector('.ehD-page-addall').textContent).toContain('添加本页全部 (2)');
      buttons[0].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-download-list']).items.length === 1);
      expect(buttons[0].getAttribute('data-add-state')).toBe('added');

      bar.querySelector('.ehD-page-addall').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      const savedAll = JSON.parse(stored['ehD-download-list']);
      expect(savedAll.items.length).toBe(2);
      expect(bar.querySelector('.ehD-page-addall').disabled).toBe(true);
      expect(errors.filter((entry) => !entry.includes('Failed to start download'))).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('injects + buttons and the add-all bar on div.itg.gld thumbnail-view listing pages', async () => {
    const thumbnailListingHtml = `<!DOCTYPE html><html><head><title>Front Page</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div class="itg gld">
<div class="gl1t">
<a href="https://e-hentai.org/g/4436004/3e11107b4c/"><div class="gl4t glname glink">Thumbnail View Gallery</div></a>
<div class="gl3t" style="height:340px;width:250px"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><img alt="Thumbnail View Gallery" title="Thumbnail View Gallery" src="https://ehgt.org/w/02/909/82989-qc1vwvk1.webp" /></a></div>
<div class="gl5t"><div><div class="cs ct9">Non-H</div><div id="posted_4436004">2026-12-27 14:28</div></div><div><div class="ir"></div><div>2 pages</div><div class="gldown"></div></div></div>
</div>
<div class="gl1t">
<a href="https://e-hentai.org/g/4436003/222b534d34/"><div class="gl4t glname glink">Second Thumbnail Gallery</div></a>
<div class="gl3t" style="height:188px;width:250px"><a href="https://e-hentai.org/g/4436003/222b534d34/"><img alt="Second Thumbnail Gallery" title="Second Thumbnail Gallery" src="https://ehgt.org/w/02/909/83100-vecs82f6.webp" /></a></div>
<div class="gl5t"><div><div class="cs ct2">Doujinshi</div><div id="posted_4436003">2026-12-27 14:28</div></div><div><div class="ir"></div><div>3 pages</div><div class="gldown"></div></div></div>
</div>
</div>
</body></html>`;
    const { w, errors } = createWindow(thumbnailListingHtml, 'https://exhentai.org/');
    const stored = {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => {
      stored[key] = value;
    };
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      let html = '';
      if (url.includes('/g/4436004/')) html = listingGalleryHtml('Thumbnail View Gallery', 2);
      else if (url.includes('/g/4436003/')) html = listingGalleryHtml('Second Thumbnail Gallery', 3);
      if (html) {
        setTimeout(() => {
          if (typeof details.onload === 'function') details.onload({ status: 200, responseText: html, finalUrl: url });
        }, 0);
      }
      return { abort() {} };
    };

    try {
      w.eval(script);
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 60));

      const buttons = w.document.querySelectorAll('.ehD-add-btn');
      expect(buttons.length).toBe(2);
      expect(buttons[0].getAttribute('data-ehd-add')).toBe('4436004');
      expect(buttons[0].closest('a')).toBeNull();
      expect(buttons[0].parentElement.className).toContain('gl3t');
      expect(buttons[0].parentElement.className).toContain('ehD-thumb-host');
      expect(buttons[1].getAttribute('data-ehd-add')).toBe('4436003');
      const viewButtons = w.document.querySelectorAll('.ehD-view-btn');
      expect(viewButtons.length).toBe(2);
      expect(viewButtons[0].getAttribute('data-ehd-view')).toBe('4436004');
      expect(viewButtons[0].previousElementSibling).toBe(buttons[0]);
      expect(viewButtons[0].parentElement.className).toContain('ehD-thumb-host');
      expect(viewButtons[0].innerHTML).toContain('<circle cx="12" cy="12" r="3"');

      const bar = w.document.querySelector('.ehD-listing-bar');
      expect(bar).not.toBeNull();
      expect(bar.nextElementSibling.className).toContain('itg');
      expect(bar.querySelector('.ehD-page-addall').textContent).toContain('添加本页全部 (2)');

      const shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-tab[data-tab="current"]').textContent).toContain('本页画廊');
      expect(shadow.querySelectorAll('.ehD-pick-row').length).toBe(2);
      expect(shadow.querySelector('.ehD-pick-list').textContent).toContain('Thumbnail View Gallery');
      expect(shadow.querySelector('.ehD-pick-list').textContent).toContain('Non-H · 2 页');
      expect(shadow.querySelector('.ehD-pick-list').textContent).toContain('预计成本:');

      buttons[0].dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
      expect(bar.querySelector('.ehD-page-addall').textContent).toContain('添加本页全部 (1)');
      const saved = JSON.parse(stored['ehD-download-list']);
      expect(saved.items.length).toBe(1);
      expect(saved.items[0].gid).toBe('4436004');
      expect(saved.items[0].title).toBe('Thumbnail View Gallery');
      expect(saved.items[0].pages).toBe(2);
      expect(saved.items[0].posted).toBe('2026-12-27 14:28');
      expect(saved.items[0].sizeKB).toBe(0);
      expect(saved.items[0].thumb).toBe('https://ehgt.org/w/02/909/82989-qc1vwvk1.webp');

      const expandListing = shadow.querySelector('[data-action="toggle-listing-detail"][data-gid="4436004"]');
      expect(expandListing.getAttribute('aria-expanded')).toBe('false');
      expandListing.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 60));
      const listingItem = shadow.querySelector('.ehD-pick-item[data-gid="4436004"]');
      expect(listingItem.classList.contains('is-expanded')).toBe(true);
      const listingDetail = listingItem.querySelector('.ehD-queue-detail-panel .ehD-split-detail');
      expect(listingDetail).not.toBeNull();
      expect(listingDetail.querySelectorAll('.ehD-split-page').length).toBe(2);
      expect(listingDetail.querySelector('[data-action="open-page-viewer"][data-page="1"]')).not.toBeNull();
      expect(listingDetail.querySelector('.ehD-queue-cost')).toBeNull();
      expect(listingDetail.querySelector('.ehD-queue-output').textContent).toContain('Thumbnail View Gallery');

      listingDetail.querySelector('[data-action="open-page-viewer"][data-page="1"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
      expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Thumbnail View Gallery');
      expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
      expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');
      shadow.querySelector('.ehD-viewer-step[data-action="viewer-next"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 2 / 2 页');
      shadow.querySelector('.ehD-viewer-step[data-action="viewer-next"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 60));
      expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Second Thumbnail Gallery');
      expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 3 页');
      expect(shadow.querySelector('.ehD-pick-item[data-gid="4436003"]').classList.contains('is-expanded')).toBe(true);
      shadow.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      expect(shadow.querySelector('.ehD-viewer')).toBeNull();
      expect(shadow.querySelector('.ehD-panel')).not.toBeNull();

      shadow.querySelector('[data-action="toggle-listing-split"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 60));
      expect(shadow.querySelector('.ehD-panel-scroll').className).toContain('ehD-panel-scroll--split');
      expect(shadow.querySelectorAll('.ehD-split-list .ehD-split-item').length).toBe(2);
      expect(shadow.querySelector('.ehD-split-list .ehD-split-item-cover img')).not.toBeNull();
      expect(shadow.querySelector('.ehD-split-detail')).not.toBeNull();
      shadow.querySelector('[data-action="listing-split-select"][data-gid="4436003"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 40));
      expect(shadow.querySelector('.ehD-split-item.is-selected').getAttribute('data-gid')).toBe('4436003');
      expect(shadow.querySelectorAll('.ehD-split-detail .ehD-split-page').length).toBe(3);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('opens the viewer from the listing eye button and toggles the gallery from the viewer header', async () => {
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    let firstGalleryFetches = 0;
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      let html = '';
      if (url.includes('/g/4435713/')) {
        firstGalleryFetches++;
        if (firstGalleryFetches === 1) html = listingGalleryHtml('First Gallery Title', 2);
        else {
          setTimeout(() => {
            if (typeof details.onerror === 'function') details.onerror({ error: 'network' });
          }, 0);
          return { abort() {} };
        }
      }
      else if (url.includes('/g/4435725/')) html = listingGalleryHtml('Second Gallery Title', 3);
      if (html) {
        setTimeout(() => {
          if (typeof details.onload === 'function') details.onload({ status: 200, responseText: html, finalUrl: url });
        }, 0);
      }
      return { abort() {} };
    };

    try {
      w.eval(script);
      await waitFor(() => w.document.querySelectorAll('.ehD-view-btn').length === 2);
      const shadow = getShadow(w);
      shadow.querySelector('[data-action="minimize"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !getShadow(w).querySelector('.ehD-panel') && !!getShadow(w).querySelector('.ehD-launcher'));
      expect(w.localStorage.getItem('ehd-panel-open')).toBe('0');

      const addBtn = w.document.querySelector('.ehD-add-btn[data-ehd-add="4435713"]');
      const viewBtn = w.document.querySelector('.ehD-view-btn[data-ehd-view="4435713"]');
      expect(viewBtn.previousElementSibling).toBe(addBtn);
      expect(viewBtn.innerHTML).toContain('<circle cx="12" cy="12" r="3"');
      expect(viewBtn.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }))).toBe(false);
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr && sr.querySelector('.ehD-viewer') && sr.querySelector('.ehD-viewer-page') && sr.querySelector('.ehD-viewer-page').textContent === '第 1 / 2 页');
      });
      expect(w.localStorage.getItem('ehd-panel-open')).toBe('0');
      expect(shadow.querySelector('.ehD-panel')).toBeNull();
      expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
      expect(shadow.activeElement).toBe(shadow.querySelector('.ehD-viewer-close'));
      expect(shadow.getElementById('ehd-toasts').classList.contains('ehD-toasts--viewer')).toBe(true);
      expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('First Gallery Title');
      expect(shadow.querySelector('.ehD-viewer-nav--prev').disabled).toBe(true);
      expect(shadow.querySelector('.ehD-viewer-nav--next').disabled).toBe(false);
      const firstStrip = shadow.querySelector('.ehD-viewer-strip');
      expect(firstStrip).not.toBeNull();
      expect(Array.from(firstStrip.querySelectorAll('.ehD-viewer-strip-page')).map((b) => b.dataset.page)).toEqual(['1', '2']);
      expect(Array.from(firstStrip.querySelectorAll('.ehD-viewer-strip-num')).map((n) => n.textContent)).toEqual(['1', '2']);
      expect(firstStrip.querySelector('.ehD-viewer-strip-page.is-current').dataset.page).toBe('1');
      expect(firstStrip.querySelectorAll('.ehD-viewer-strip-cover').length).toBe(1);
      expect(firstStrip.querySelector('.ehD-viewer-strip-cover').dataset.action).toBe('viewer-gallery-next');
      expect(firstStrip.querySelector('.ehD-viewer-strip-cover img').getAttribute('src')).toBe('https://ehgt.org/t/thumb2.jpg');

      const viewerAdd = shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
      expect(viewerAdd).not.toBeNull();
      expect(viewerAdd.getAttribute('aria-pressed')).toBe('false');
      expect(viewerAdd.getAttribute('data-add-state')).toBe('none');
      expect(viewerAdd.getAttribute('aria-label')).toBe('加入清单');
      expect(viewerAdd.getAttribute('title')).toBe('加入清单');
      expect(viewerAdd.innerHTML).toContain('M12 5v14M5 12h14');
      viewerAdd.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const btn = getShadow(w).querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
        return !!(btn && btn.getAttribute('aria-pressed') === 'true');
      });
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(1);
      expect(JSON.parse(stored['ehD-download-list']).items[0].gid).toBe('4435713');
      const viewerAdded = shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
      expect(viewerAdded.getAttribute('aria-label')).toBe('已加入清单');
      expect(viewerAdded.getAttribute('data-add-state')).toBe('added');
      expect(viewerAdded.innerHTML).toContain('M12 3v12');
      expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
      expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');

      shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 1 && saved.items[0].status === 'failed');
      });
      const viewerStarted = shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
      expect(viewerStarted.getAttribute('data-add-state')).toBe('added');
      expect(viewerStarted.getAttribute('aria-label')).toBe('已加入清单');
      expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
      expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');

      viewerStarted.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const btn = getShadow(w).querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
        return !!(btn && btn.getAttribute('data-add-state') === 'confirm');
      });
      const viewerConfirm = shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
      expect(viewerConfirm.getAttribute('aria-pressed')).toBe('true');
      expect(viewerConfirm.getAttribute('aria-label')).toBe('确认移除？');
      expect(viewerConfirm.getAttribute('title')).toBe('确认移除？');
      expect(viewerConfirm.innerHTML).toContain('M3.2 6.3h10.6');
      expect(viewerConfirm.innerHTML).toContain('M15.9 5.4');
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(1);

      viewerConfirm.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const btn = getShadow(w).querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
        return !!(btn && btn.getAttribute('aria-pressed') === 'false');
      });
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(0);
      const viewerRemoved = shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
      expect(viewerRemoved.getAttribute('data-add-state')).toBe('none');
      expect(viewerRemoved.getAttribute('aria-label')).toBe('加入清单');
      expect(viewerRemoved.innerHTML).toContain('M12 5v14M5 12h14');
      expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
      expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');

      shadow.querySelector('.ehD-viewer-step[data-action="viewer-next"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => getShadow(w).querySelector('.ehD-viewer-page').textContent === '第 2 / 2 页');
      expect(shadow.querySelector('.ehD-viewer-nav--next').getAttribute('aria-label')).toBe('下一个画廊');
      expect(shadow.querySelector('.ehD-viewer-step[data-action="viewer-next"]').textContent).toContain('下一个画廊');
      shadow.querySelector('.ehD-viewer-step[data-action="viewer-next"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr.querySelector('.ehD-viewer-gallery') && sr.querySelector('.ehD-viewer-gallery').textContent === 'Second Gallery Title' && sr.querySelector('.ehD-viewer-page').textContent === '第 1 / 3 页');
      });
      expect(shadow.querySelector('.ehD-viewer-nav--prev').getAttribute('aria-label')).toBe('上一个画廊');
      expect(shadow.querySelector('.ehD-viewer-step[data-action="viewer-prev"]').textContent).toContain('上一个画廊');
      const secondStrip = shadow.querySelector('.ehD-viewer-strip');
      expect(Array.from(secondStrip.querySelectorAll('.ehD-viewer-strip-page')).map((b) => b.dataset.page)).toEqual(['1', '2', '3']);
      expect(secondStrip.querySelector('.ehD-viewer-strip-page.is-current').dataset.page).toBe('1');
      expect(secondStrip.querySelectorAll('.ehD-viewer-strip-cover').length).toBe(1);
      expect(secondStrip.querySelector('.ehD-viewer-strip-cover').dataset.action).toBe('viewer-gallery-prev');
      expect(secondStrip.querySelector('.ehD-viewer-strip-cover .ehD-cover--sprite')).not.toBeNull();
      expect(secondStrip.querySelector('.ehD-viewer-strip-cover .ehD-sprite-inner').getAttribute('style')).toContain('sprite.webp');
      const switchToasts = shadow.querySelectorAll('.ehD-toast');
      expect(switchToasts[switchToasts.length - 1].textContent).toBe('下一个画廊：Second Gallery Title');
      expect(shadow.querySelector('.ehD-viewer-hint').textContent).toBe('←/→ 翻页 · ↑/↓ 上一个/下一个漫画 · Esc 关闭 · 滚轮缩放 · 双击切换');
      shadow.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr.querySelector('.ehD-viewer-gallery') && sr.querySelector('.ehD-viewer-gallery').textContent === 'First Gallery Title' && sr.querySelector('.ehD-viewer-page').textContent === '第 1 / 2 页');
      });
      const prevToasts = shadow.querySelectorAll('.ehD-toast');
      expect(prevToasts[prevToasts.length - 1].textContent).toBe('上一个画廊：First Gallery Title');
      shadow.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr.querySelector('.ehD-viewer-gallery') && sr.querySelector('.ehD-viewer-gallery').textContent === 'Second Gallery Title' && sr.querySelector('.ehD-viewer-page').textContent === '第 1 / 3 页');
      });
      expect(shadow.querySelector('.ehD-panel')).toBeNull();
      shadow.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));
      expect(shadow.querySelector('.ehD-panel')).toBeNull();
      expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
      expect(shadow.activeElement).toBe(shadow.querySelector('.ehD-launcher'));
      expect(w.localStorage.getItem('ehd-panel-open')).toBe('0');
      shadow.querySelector('[data-action="open-panel"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!getShadow(w).querySelector('.ehD-panel'));
      expect(w.localStorage.getItem('ehd-panel-open')).toBe('1');
      expect(shadow.querySelector('.ehD-tab[data-tab="current"]').getAttribute('aria-selected')).toBe('true');
      expect(shadow.querySelector('.ehD-tab[data-tab="current"]').textContent).toContain('本页画廊');
      expect(shadow.querySelector('.ehD-pick-item[data-gid="4435725"]').classList.contains('is-expanded')).toBe(true);
      expect(errors.filter((entry) => !entry.includes('Failed to start download'))).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('shows loading state, gates gallery switching until pages load, and caches completed galleries', async () => {
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      let html = '';
      let delay = 0;
      if (url.includes('/g/4435713/')) {
        html = listingGalleryHtml('First Gallery Title', 80);
        delay = 120;
      }
      else if (url.includes('/g/4435725/')) {
        html = listingGalleryHtml('Second Gallery Title', 6);
        delay = 60;
      }
      if (!html) return { abort() {} };
      const timer = setTimeout(() => {
        if (typeof details.onload === 'function') details.onload({ status: 200, responseText: html, finalUrl: url });
      }, delay);
      return { abort() { clearTimeout(timer); } };
    };

    try {
      w.eval(script);
      await waitFor(() => w.document.querySelectorAll('.ehD-view-btn').length === 2);
      w.document.querySelector('.ehD-view-btn[data-ehd-view="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        return !!(sr && sr.querySelector('.ehD-viewer') && gallery && gallery.textContent === 'First Gallery Title');
      });
      let shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-viewer-strip-empty--loading')).not.toBeNull();
      expect(shadow.querySelector('.ehD-viewer-strip-empty--loading').textContent).toContain('正在读取画廊页面…');
      expect(shadow.querySelectorAll('.ehD-viewer-strip-page').length).toBe(0);

      shadow.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
      shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('First Gallery Title');
      const toasts = shadow.querySelectorAll('.ehD-toast');
      expect(toasts[toasts.length - 1].textContent).toBe('加载中…');
      expect(shadow.querySelector('.ehD-viewer-strip-empty--loading')).not.toBeNull();

      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr && sr.querySelectorAll('.ehD-viewer-strip-page').length === 80);
      });
      shadow = getShadow(w);
      shadow.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        return !!(gallery && gallery.textContent === 'Second Gallery Title');
      });
      shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-viewer-strip-empty--loading')).not.toBeNull();
      expect(shadow.querySelectorAll('.ehD-viewer-strip-page').length).toBe(0);
      await waitFor(() => {
        const sr = getShadow(w);
        const page = sr && sr.querySelector('.ehD-viewer-page');
        return !!(page && page.textContent === '第 1 / 6 页' && sr.querySelectorAll('.ehD-viewer-strip-page').length === 6);
      });
      expect(Array.from(shadow.querySelectorAll('.ehD-viewer-strip-page')).map((b) => b.dataset.page)).toEqual(['1', '2', '3', '4', '5', '6']);

      await new Promise((resolvePromise) => setTimeout(resolvePromise, 80));
      shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Second Gallery Title');
      expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 6 页');
      expect(Array.from(shadow.querySelectorAll('.ehD-viewer-strip-page')).map((b) => b.dataset.page)).toEqual(['1', '2', '3', '4', '5', '6']);

      shadow.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        const page = sr && sr.querySelector('.ehD-viewer-page');
        return !!(gallery && gallery.textContent === 'First Gallery Title' && page && page.textContent === '第 1 / 80 页' && sr.querySelectorAll('.ehD-viewer-strip-page').length === 80);
      });
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('loads all gallery pagination pages for the current gallery list and detail view', async () => {
    const makePageHtml = (start, count) => {
      let gdt = '';
      for (let i = 0; i < count; i++) {
        const n = start + i;
        gdt += `<a href="https://e-hentai.org/s/x/${n}"><div title="Page ${n}: ${String(n).padStart(3, '0')}.jpg" style="width:100px;height:140px;background:transparent url(https://ehgt.org/w/sprite.webp) -${i * 200}px 0 no-repeat"></div></a>`;
      }
      return `<!DOCTYPE html><html><head><title>Paginated Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gdd"><table><tr><td class="gdt1">Length:</td><td class="gdt2">25 pages</td></tr></table></div>
<div class="gpc">Showing 1 - 20 of 25 images</div>
<h1 id="gn">Paginated Gallery</h1>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="gdt" class="gt200">${gdt}</div>
<table class="ptt"><tr><td><a href="?p=0">1</a></td><td><a href="?p=1">2</a></td></tr></table>
</body></html>`;
    };
    const page0Html = makePageHtml(1, 20);
    const page1Html = makePageHtml(21, 5);
    const { w, errors } = createWindow(page0Html, 'https://e-hentai.org/g/12345/abcdef0123/');
    const requested = [];
    class PaginationXHR {
      constructor() {
        this.status = 0;
        this.responseText = '';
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
      send() {
        requested.push(this.url);
        if (this.url.includes('?p=')) {
          const body = this.url.includes('?p=1') ? page1Html : page0Html;
          setTimeout(() => {
            this.status = 200;
            this.responseText = body;
            if (typeof this.onload === 'function') this.onload();
          }, 0);
        }
      }
      abort() {}
    }
    w.XMLHttpRequest = PaginationXHR;
    const stored = {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = () => ({ abort() {} });

    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        return !!(shadow && shadow.querySelectorAll('.ehD-current-page').length === 25 && shadow.querySelector('[data-current-page="21"] [data-action="open-page-viewer"]'));
      }, 6000);
      const shadow = getShadow(w);
      expect(shadow.querySelectorAll('.ehD-current-page').length).toBe(25);
      const page21 = shadow.querySelector('[data-current-page="21"]');
      expect(page21.querySelector('[data-action="open-page-viewer"]').getAttribute('data-page')).toBe('21');
      expect(page21.querySelector('.ehD-split-page-name').textContent).toBe('021.jpg');
      page21.querySelector('[data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const current = getShadow(w);
        return !!(current && current.querySelector('.ehD-viewer-page') && current.querySelector('.ehD-viewer-page').textContent === '第 21 / 25 页');
      });
      expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 21 / 25 页');
      expect(shadow.querySelector('.ehD-viewer-name').textContent).toBe('021.jpg');
      shadow.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));
      expect(shadow.querySelector('.ehD-viewer')).toBeNull();

      shadow.querySelector('[data-action="collect-current"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!getShadow(w).querySelector('[data-action="tab"][data-tab="list"]'));
      shadow.querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!getShadow(w).querySelector('[data-action="toggle-item-detail"]'));
      shadow.querySelector('[data-action="toggle-item-detail"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const current = getShadow(w);
        return !!(current && current.querySelectorAll('.ehD-queue-detail-panel .ehD-split-page').length === 25 && current.querySelector('[data-split-page="21"] [data-action="open-page-viewer"]'));
      }, 6000);
      const detail = shadow.querySelector('.ehD-queue-detail-panel .ehD-split-detail');
      expect(detail).not.toBeNull();
      expect(detail.querySelectorAll('.ehD-split-page').length).toBe(25);
      expect(detail.querySelector('[data-split-page="21"] [data-action="open-page-viewer"]')).not.toBeNull();
      expect(requested.some((url) => url.includes('?p=1'))).toBe(true);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('loads detail list thumbnails for scrolled-visible pages without opening the viewer, keeping the 2s delay', async () => {
    const makePageHtml = (start, count) => {
      let gdt = '';
      for (let i = 0; i < count; i++) {
        const n = start + i;
        gdt += `<a href="https://e-hentai.org/s/x/${n}"><div title="Page ${n}: ${String(n).padStart(3, '0')}.jpg" style="width:100px;height:140px;background:transparent url(https://ehgt.org/w/sprite.webp) -${i * 200}px 0 no-repeat"></div></a>`;
      }
      return `<!DOCTYPE html><html><head><title>Scrolling Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gdd"><table><tr><td class="gdt1">Length:</td><td class="gdt2">60 pages</td></tr></table></div>
<div class="gpc">Showing ${start} - ${start + count - 1} of 60 images</div>
<h1 id="gn">Scrolling Gallery</h1>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="gdt" class="gt200">${gdt}</div>
<table class="ptt"><tr><td><a href="?p=0">1</a></td><td><a href="?p=1">2</a></td><td><a href="?p=2">3</a></td></tr></table>
</body></html>`;
    };
    const page0Html = makePageHtml(1, 20);
    const page1Html = makePageHtml(21, 20);
    const page2Html = makePageHtml(41, 20);
    const { w, errors } = createWindow(page0Html, 'https://e-hentai.org/g/12345/abcdef0123/');
    const requested = [];
    class ScrollXHR {
      constructor() {
        this.status = 0;
        this.responseText = '';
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
      send() {
        if (!this.url.includes('?p=')) return;
        requested.push({ url: this.url, at: Date.now() });
        const body = this.url.includes('?p=2') ? page2Html : (this.url.includes('?p=1') ? page1Html : page0Html);
        setTimeout(() => {
          this.status = 200;
          this.responseText = body;
          if (typeof this.onload === 'function') this.onload();
        }, 0);
      }
      abort() {}
    }
    w.XMLHttpRequest = ScrollXHR;
    const makeRect = (top, bottom) => ({ top, bottom, left: 0, right: 300, width: 300, height: bottom - top });
    w.Element.prototype.getBoundingClientRect = function () {
      if (this.classList && this.classList.contains('ehD-panel')) return makeRect(0, 600);
      if (this.classList && this.classList.contains('ehD-panel-scroll')) return makeRect(60, 600);
      if (this.classList && this.classList.contains('ehD-split-pages')) return makeRect(100, 300);
      if (this.hasAttribute && (this.hasAttribute('data-current-page') || this.hasAttribute('data-split-page'))) {
        const list = this.closest('.ehD-split-pages');
        const page = Number(this.getAttribute('data-current-page') || this.getAttribute('data-split-page')) || 0;
        const top = 100 - (list ? Number(list.scrollTop) || 0 : 0) + (page - 1) * 40;
        return makeRect(top, top + 40);
      }
      return makeRect(0, 0);
    };
    const stored = {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = () => ({ abort() {} });
    const startedAt = Date.now();
    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        return !!(shadow && shadow.querySelectorAll('.ehD-current-page').length === 60 && shadow.querySelector('[data-current-page="1"] .ehD-sprite-inner'));
      }, 2000);
      let shadow = getShadow(w);
      expect(requested.length).toBe(0);
      const list = shadow.querySelector('.ehD-current-pages .ehD-split-pages');
      list.scrollTop = 1600;
      list.dispatchEvent(new w.Event('scroll'));
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr && sr.querySelector('[data-current-page="41"] .ehD-sprite-inner') && sr.querySelector('[data-current-page="45"] .ehD-sprite-inner'));
      }, 4500);
      shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-viewer')).toBeNull();
      const page2 = requested.find((entry) => entry.url.includes('?p=2'));
      expect(page2).toBeDefined();
      expect(page2.at - startedAt).toBeGreaterThanOrEqual(1900);
      expect(requested.some((entry) => entry.url.includes('?p=1'))).toBe(false);
      expect(shadow.querySelector('[data-current-page="41"] .ehD-sprite-inner').getAttribute('style')).toContain('background-image:url("https://ehgt.org/w/sprite.webp")');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('renders sprite cover and split-view page thumbnails from a live-style gallery page', async () => {
    const spriteGalleryHtml = `<!DOCTYPE html><html><head><title>Sprite Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gd1"><div style="width:236px; height:375px; background:transparent url(https://ehgt.org/w/02/909/83100-vecs82f6.webp) 0 0 no-repeat"></div></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">25 pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div class="gpc">Showing 1 - 3 of 25 images</div>
<h1 id="gn">Sprite Gallery Title</h1>
<h2 id="gj">Sprite Subtitle</h2>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="rating_label">Average: 4.74</div>
<div id="taglist"><table><tr><td>artist:</td><td><a href="#">someone</a></td></tr></table></div>
<div id="gd5"><a onclick="gallerytorrents.php">Torrents: 0</a></div>
<div id="gdt" class="gt200">
<a href="https://e-hentai.org/s/f8e82aaecc/4436003-1"><div title="Page 1: pageTitle_sketch.png" style="width:189px;height:300px;background:transparent url(https://praogxqcch.hath.network/c2/qcvgfzu7h3zkw91at3/4436003-0.webp) -0px 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/a32ee974f8/4436003-2"><div title="Page 2: page0_sketch.png" style="width:189px;height:300px;background:transparent url(https://praogxqcch.hath.network/c2/qcvgfzu7h3zkw91at3/4436003-0.webp) -200px 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/de8256f01b/4436003-3"><div title="Page 3: page1_sketch.png" style="width:189px;height:300px;background:transparent url(https://praogxqcch.hath.network/c2/qcvgfzu7h3zkw91at3/4436003-0.webp) -400px 0 no-repeat"></div></a>
</div>
</body></html>`;
    const { w, errors } = createWindow(spriteGalleryHtml, 'https://e-hentai.org/g/4436003/222b534d34/');
    const stored = {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => {
      stored[key] = value;
    };
    w.GM_xmlhttpRequest = () => ({ abort() {} });

    try {
      w.eval(script);
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 60));

      const shadow = getShadow(w);
      const cover = shadow.querySelector('.ehD-gallery .ehD-cover--sprite');
      expect(cover).not.toBeNull();
      expect(cover.querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('background-image:url("https://ehgt.org/w/02/909/83100-vecs82f6.webp")');
      expect(shadow.querySelector('.ehD-gallery .ehD-cover img')).toBeNull();

      shadow.querySelector('[data-action="collect-current"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      const saved = JSON.parse(stored['ehD-download-list']);
      expect(saved.items.length).toBe(1);
      expect(saved.items[0].thumb).toBe('https://ehgt.org/w/02/909/83100-vecs82f6.webp');
      expect(saved.items[0].thumbSprite).toEqual({ x: 0, y: 0, w: 236, h: 375 });
      expect(saved.items[0].sizeKB).toBeCloseTo(12646.4, 1);
      expect(saved.items[0].posted).toBe('2026-12-01 12:34');

      shadow.querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      const queueItem = shadow.querySelector('.ehD-queue-item');
      expect(queueItem.querySelector('.ehD-queue-meta').textContent).toBe('Doujinshi · 25 页');
      expect(queueItem.querySelector('.ehD-queue-cost').textContent).toContain('预计成本:');
      expect(queueItem.textContent.match(/预计成本/g).length).toBe(1);
      const expandBtn = queueItem.querySelector('[data-action="toggle-item-detail"]');
      expect(expandBtn.getAttribute('aria-expanded')).toBe('false');
      expandBtn.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 40));
      const expandedItem = shadow.querySelector('.ehD-queue-item.is-expanded');
      expect(expandedItem).not.toBeNull();
      expect(expandedItem.querySelector('.ehD-queue-detail-panel .ehD-split-detail')).not.toBeNull();
      expect(expandedItem.querySelectorAll('.ehD-queue-detail-panel .ehD-split-page').length).toBe(25);
      expect(expandedItem.querySelector('.ehD-queue-detail-panel [data-split-range]')).not.toBeNull();
      expect(expandedItem.querySelector('.ehD-queue-detail-panel [data-action="split-apply-range"]')).not.toBeNull();
      expandedItem.querySelector('[data-action="toggle-item-detail"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      expect(shadow.querySelector('.ehD-queue-detail-panel')).toBeNull();
      shadow.querySelector('[data-action="toggle-split"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 40));
      expect(shadow.querySelector('.ehD-panel-scroll').className).toContain('ehD-panel-scroll--split');
      expect(shadow.querySelector('.ehD-split-list')).not.toBeNull();
      expect(shadow.querySelector('.ehD-split-detail')).not.toBeNull();

      const rows = shadow.querySelectorAll('.ehD-split-page');
      expect(rows.length).toBe(25);
      const firstThumb = rows[0].querySelector('.ehD-split-thumb');
      expect(firstThumb.className).toContain('ehD-cover--sprite');
      expect(firstThumb.querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('background-position:-0px -0px');
      expect(rows[1].querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('background-position:-200px -0px');
      expect(rows[2].querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('background-position:-400px -0px');
      expect(rows[0].querySelector('.ehD-split-page-name').textContent).toBe('pageTitle_sketch.png');
      expect(rows[3].querySelector('.ehD-split-thumb').children.length).toBe(0);
      expect(rows[3].querySelector('.ehD-split-page-name').textContent).toBe('#04');

      const navCover = shadow.querySelector('.ehD-split-item .ehD-split-item-cover');
      expect(navCover).not.toBeNull();
      expect(navCover.className).toContain('ehD-cover--sprite');
      expect(navCover.querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('background-image:url("https://ehgt.org/w/02/909/83100-vecs82f6.webp")');
      const expandBtnHeader = shadow.querySelector('[data-action="toggle-expand"]');
      expect(expandBtnHeader.getAttribute('aria-pressed')).toBe('false');
      expandBtnHeader.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
      expect(shadow.querySelector('.ehD-panel').classList.contains('ehD-panel--expanded')).toBe(true);
      expect(parseFloat(shadow.querySelector('.ehD-panel').style.getPropertyValue('--ehd-panel-zoom'))).toBeCloseTo(1.25, 5);
      shadow.querySelector('[data-action="toggle-expand"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
      expect(shadow.querySelector('.ehD-panel').classList.contains('ehD-panel--expanded')).toBe(false);
      expect(shadow.querySelector('.ehD-panel').style.getPropertyValue('--ehd-panel-zoom')).toBe('');

      const pageThumbBtn = shadow.querySelector('[data-action="open-page-viewer"][data-page="1"]');
      expect(pageThumbBtn).not.toBeNull();
      pageThumbBtn.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
      expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Sprite Gallery Title');
      expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 25 页');
      expect(shadow.querySelector('.ehD-viewer-name').textContent).toBe('pageTitle_sketch.png');
      expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');
      expect(shadow.querySelector('.ehD-viewer-stage [src*="4436003-0.webp"]')).toBeNull();
      shadow.querySelector('.ehD-viewer-step[data-action="viewer-next"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
      expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 2 / 25 页');
      shadow.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
      expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 3 / 25 页');
      shadow.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
      expect(shadow.querySelector('.ehD-viewer')).toBeNull();
      expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});

describe('built userscript account status strip smoke test', () => {
  it('renders the account status strip, refreshes limits and shows IP ban remaining time', async () => {
    const { w, errors } = createWindow(galleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    const homeRequests = [];
    let homeResponse = '<div>You are currently at <strong>1,234</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></div>';
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = () => JSON.stringify({ 'thread-count': 3 });
    w.GM_setValue = () => {};
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (/\/home\.php$/.test(url)) {
        homeRequests.push(url);
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: homeResponse }), 0);
        return { abort() {} };
      }
      return { abort() {} };
    };

    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        const strip = shadow && shadow.getElementById('ehd-account-strip');
        return !!(strip && strip.textContent.includes('1,234/5,000') && strip.textContent.includes('正常'));
      });
      let shadow = getShadow(w);
      let strip = shadow.getElementById('ehd-account-strip');
      expect(strip.textContent).toContain('图片配额');
      expect(strip.textContent).toContain('可用 3,766');
      expect(strip.textContent).toContain('IP 状态');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('ok');
      expect(strip.querySelector('.ehD-account-updated').textContent).toMatch(/\d{2}:\d{2}/);
      expect(homeRequests.length).toBe(1);

      homeResponse = '<p>Your IP address has been temporarily banned. The ban expires in 59 minutes and 59 seconds.</p>';
      shadow.querySelector('[data-action="refresh-limits"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const ip = sr && sr.querySelector('.ehD-account-ip');
        return !!(ip && ip.textContent.includes('受限 · 剩余 59 分钟'));
      });
      expect(homeRequests.length).toBe(2);
      shadow = getShadow(w);
      strip = shadow.getElementById('ehd-account-strip');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
      expect(shadow.querySelector('.ehD-account-dot').dataset.tone).toBe('warn');
      expect(strip.textContent).toContain('图片配额');
      expect(strip.textContent).toContain('—');

      const toggle = shadow.querySelector('[data-action="toggle-account-strip"]');
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      toggle.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(shadow.getElementById('ehd-account-strip').classList.contains('is-collapsed')).toBe(true);
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      homeResponse = '<div>You are currently at <strong>1,300</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></div>';
      shadow.querySelector('[data-action="toggle-account-strip"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(shadow.getElementById('ehd-account-strip').classList.contains('is-collapsed')).toBe(false);
      expect(shadow.querySelector('[data-action="toggle-account-strip"]').getAttribute('aria-expanded')).toBe('true');
      await waitFor(() => {
        const sr = getShadow(w);
        const stripNow = sr && sr.getElementById('ehd-account-strip');
        return !!(stripNow && stripNow.textContent.includes('1,300/5,000') && stripNow.textContent.includes('正常'));
      });
      expect(homeRequests.length).toBe(3);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
  it('shows IP-based quota and restricted status from new home.php formats', async () => {
    const { w, errors } = createWindow(galleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    const homeRequests = [];
    let homeResponse = '<div class="homebox"><p>Due to widespread usage of bulk downloaders, high-resolution images can be limited. You are currently using IP-based limits. No restrictions are currently in effect.</p></div>';
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = () => JSON.stringify({ 'thread-count': 3 });
    w.GM_setValue = () => {};
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (/\/home\.php$/.test(url)) {
        homeRequests.push(url);
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: homeResponse }), 0);
        return { abort() {} };
      }
      return { abort() {} };
    };

    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        const strip = shadow && shadow.getElementById('ehd-account-strip');
        return !!(strip && strip.textContent.includes('按 IP 计算 (不显示具体数值)') && strip.textContent.includes('正常'));
      });
      let shadow = getShadow(w);
      let strip = shadow.getElementById('ehd-account-strip');
      expect(strip.textContent).toContain('图片配额');
      expect(strip.textContent).toContain('IP 状态');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('ok');
      expect(shadow.querySelector('.ehD-account-dot').dataset.tone).toBe('ok');
      expect(strip.querySelector('.ehD-account-updated').textContent).not.toContain('未更新');
      expect(strip.querySelector('.ehD-account-updated').textContent).toMatch(/\d{2}:\d{2}/);
      expect(homeRequests.length).toBe(1);

      homeResponse = '<div class="homebox"><p>Due to widespread usage of bulk downloaders, high-resolution images can be limited. You are currently using IP-based limits. Due to a high request rate, your IP is currently restricted to lower-resolution images.</p></div>';
      shadow.querySelector('[data-action="refresh-limits"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const ip = sr && sr.querySelector('.ehD-account-ip');
        return !!(ip && ip.textContent.includes('受限 (1280x)'));
      });
      shadow = getShadow(w);
      strip = shadow.getElementById('ehd-account-strip');
      expect(strip.textContent).toContain('按 IP 计算 (不显示具体数值)');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
      expect(shadow.querySelector('.ehD-account-dot').dataset.tone).toBe('warn');
      expect(homeRequests.length).toBe(2);

      homeResponse = '<div class="homebox"><p>You are currently at <strong>0</strong> towards your account limit of <strong>50,000</strong>.</p></div>';
      shadow.querySelector('[data-action="refresh-limits"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const stripNow = sr && sr.getElementById('ehd-account-strip');
        return !!(stripNow && stripNow.textContent.includes('0/50,000') && stripNow.textContent.includes('可用 50,000') && stripNow.textContent.includes('正常'));
      });
      shadow = getShadow(w);
      strip = shadow.getElementById('ehd-account-strip');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('ok');
      expect(strip.querySelector('.ehD-account-updated').textContent).not.toContain('未更新');
      expect(homeRequests.length).toBe(3);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
  it('requests exhentai.org for IP status while keeping the e-hentai.org quota separate', async () => {
    const { w, errors } = createWindow(galleryHtml, 'https://exhentai.org/g/12345/abcdef0123/');
    const requests = [];
    let homeResponse = 'This IP address has been temporarily banned due to an excessive request rate. The ban expires in 23 hours and 45 minutes.';
    let exResponse = '<!DOCTYPE html><html><body><div id="frontpage"><h1>ExHentai</h1><a href="/g/1/x/">1280x restricted gallery</a></div></body></html>';
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = () => JSON.stringify({ 'thread-count': 3 });
    w.GM_setValue = () => {};
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url === 'https://e-hentai.org/home.php' || url === 'https://exhentai.org/') {
        requests.push(url);
        const responseText = url === 'https://e-hentai.org/home.php' ? homeResponse : exResponse;
        setTimeout(() => details.onload && details.onload({ status: 200, responseText }), 0);
        return { abort() {} };
      }
      return { abort() {} };
    };

    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        const strip = shadow && shadow.getElementById('ehd-account-strip');
        return !!(strip && strip.textContent.includes('—') && strip.querySelector('.ehD-account-ip').textContent.includes('正常'));
      });
      let shadow = getShadow(w);
      let strip = shadow.getElementById('ehd-account-strip');
      expect(requests.filter((url) => url === 'https://e-hentai.org/home.php').length).toBe(1);
      expect(requests.filter((url) => url === 'https://exhentai.org/').length).toBe(1);
      expect(requests).not.toContain('https://exhentai.org/home.php');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('ok');
      expect(strip.textContent).not.toContain('受限');
      expect(shadow.querySelector('.ehD-account-fetch-error')).toBeNull();
      const quota = JSON.parse(w.localStorage.getItem('ehd-image-limits-e-hentai.org'));
      expect(quota).toMatchObject({ ipBanned: true, ipBanExpiresIn: 85500 });
      const status = JSON.parse(w.localStorage.getItem('ehd-image-limits-exhentai.org'));
      expect(status).toMatchObject({ ipBanned: false, restricted: false, lastFetchOk: true });

      exResponse = 'This IP address has been temporarily banned due to an excessive request rate. The ban expires in 59 minutes and 59 seconds.';
      shadow.querySelector('[data-action="refresh-limits"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const ip = sr && sr.querySelector('.ehD-account-ip');
        return !!(ip && ip.textContent.includes('受限 · 剩余 59 分钟'));
      });
      shadow = getShadow(w);
      strip = shadow.getElementById('ehd-account-strip');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
      expect(strip.textContent).toContain('—');
      expect(requests.filter((url) => url === 'https://e-hentai.org/home.php').length).toBe(2);
      expect(requests.filter((url) => url === 'https://exhentai.org/').length).toBe(2);

      exResponse = '<div class="homebox"><h2>Image Limits</h2><p>Due to widespread usage of bulk downloaders, high-resolution images can be limited. You are currently using IP-based limits. Due to a high request rate, your IP is currently restricted to lower-resolution images.</p></div>';
      shadow.querySelector('[data-action="refresh-limits"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const stripNow = sr && sr.getElementById('ehd-account-strip');
        return !!(stripNow && stripNow.querySelector('.ehD-account-ip').textContent.includes('受限 (1280x)') && stripNow.textContent.includes('按 IP 计算 (不显示具体数值)'));
      });
      shadow = getShadow(w);
      strip = shadow.getElementById('ehd-account-strip');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
      expect(requests.filter((url) => url === 'https://e-hentai.org/home.php').length).toBe(3);
      expect(requests.filter((url) => url === 'https://exhentai.org/').length).toBe(3);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
  it('treats exhentai.org login pages and empty responses as fetch failures', async () => {
    const { w, errors } = createWindow(galleryHtml, 'https://exhentai.org/g/12345/abcdef0123/');
    const requests = [];
    let exResponse = '<html><body><form id="ipb_login_form"><input name="username"></form></body></html>';
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = () => JSON.stringify({ 'thread-count': 3 });
    w.GM_setValue = () => {};
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url === 'https://e-hentai.org/home.php' || url === 'https://exhentai.org/') {
        requests.push(url);
        const responseText = url === 'https://e-hentai.org/home.php'
          ? '<div>You are currently at <strong>1,234</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></div>'
          : exResponse;
        setTimeout(() => details.onload && details.onload({ status: 200, responseText }), 0);
        return { abort() {} };
      }
      return { abort() {} };
    };

    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        const strip = shadow && shadow.getElementById('ehd-account-strip');
        return !!(strip && strip.textContent.includes('1,234/5,000') && strip.querySelector('.ehD-account-ip').textContent.includes('获取失败'));
      });
      let shadow = getShadow(w);
      let strip = shadow.getElementById('ehd-account-strip');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
      expect(strip.textContent).not.toContain('受限');
      expect(strip.querySelector('.ehD-account-fetch-error').textContent).toContain('获取失败');
      expect(JSON.parse(w.localStorage.getItem('ehd-image-limits-exhentai.org')).lastError).toBe('login');

      exResponse = '';
      shadow.querySelector('[data-action="refresh-limits"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const status = JSON.parse(w.localStorage.getItem('ehd-image-limits-exhentai.org'));
        return status.lastError === 'empty';
      });
      shadow = getShadow(w);
      strip = shadow.getElementById('ehd-account-strip');
      expect(strip.querySelector('.ehD-account-ip').textContent).toContain('获取失败');
      expect(strip.textContent).not.toContain('受限');
      expect(requests.filter((url) => url === 'https://exhentai.org/').length).toBe(2);

      exResponse = '<!DOCTYPE html><html><body><div id="frontpage"><h1>ExHentai</h1></div></body></html>';
      shadow.querySelector('[data-action="refresh-limits"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const ip = sr && sr.querySelector('.ehD-account-ip');
        return !!(ip && ip.textContent.includes('正常'));
      });
      shadow = getShadow(w);
      strip = shadow.getElementById('ehd-account-strip');
      expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('ok');
      expect(strip.textContent).toContain('1,234/5,000');
      expect(shadow.querySelector('.ehD-account-fetch-error')).toBeNull();
      expect(requests.filter((url) => url === 'https://e-hentai.org/home.php').length).toBe(3);
      expect(requests.filter((url) => url === 'https://exhentai.org/').length).toBe(3);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});

describe('built userscript full-resolution viewer smoke test', () => {
  it('loads full-resolution images, caches pages, retries failures and keeps cached images on close', async () => {
    const fullGalleryHtml = `<!DOCTYPE html><html><head><title>Full Viewer Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gd1"><div style="width:236px; height:375px; background:transparent url(https://ehgt.org/w/02/909/83100-vecs82f6.webp) 0 0 no-repeat"></div></div>
<div id="gdd"><table><tr><td class="gdt1">Length:</td><td class="gdt2">2 pages</td></tr></table></div>
<div class="gpc">Showing 1 - 2 of 2 images</div>
<h1 id="gn">Full Viewer Gallery</h1>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="gdt" class="gt200">
<a href="https://e-hentai.org/s/a/4436003-1"><div title="Page 1: 001.jpg" style="width:200px;height:283px;background:transparent url(https://praogxqcch.hath.network/c2/qcvgfzu7h3zkw91at3/4436003-0.webp) -0px 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/b/4436003-2"><div title="Page 2: 002.jpg" style="width:200px;height:283px;background:transparent url(https://praogxqcch.hath.network/c2/qcvgfzu7h3zkw91at3/4436003-0.webp) -200px 0 no-repeat"></div></a>
</div>
</body></html>`;
    const { w, errors } = createWindow(fullGalleryHtml, 'https://e-hentai.org/g/4436003/222b534d34/');
    const stored = {};
    const pageRequests = [];
    const imageRequests = [];
    let page2ShouldFail = true;
    let blobSeq = 0;
    const revoked = [];
    w.URL.createObjectURL = () => 'blob:full-' + (++blobSeq);
    w.URL.revokeObjectURL = (url) => revoked.push(url);
    class FullImageXHR {
      constructor() {
        this.status = 0;
        this.responseText = '';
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
      send() {
        if (this.url.includes('/s/')) {
          pageRequests.push(this.url);
          const n = (this.url.match(/-(\d+)$/) || [])[1] || '1';
          setTimeout(() => {
            this.status = 200;
            this.responseText = `<html><body><div id="i3"><img id="img" src="https://ehgt.org/full/${n}.jpg"></div><div>page_${n}.jpg :: 1000 x 1500 :: 1.2 MiB</div></body></html>`;
            if (typeof this.onload === 'function') this.onload();
          }, 0);
        }
      }
      abort() {
        if (typeof this.onabort === 'function') this.onabort();
      }
    }
    w.XMLHttpRequest = FullImageXHR;
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({ 'viewer-image': 'full' }) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('ehgt.org/full/')) {
        imageRequests.push(url);
        if (url.includes('/full/2.jpg') && page2ShouldFail) {
          setTimeout(() => details.onerror && details.onerror({ error: 'network', status: 0 }), 0);
          return { abort() {} };
        }
        setTimeout(() => details.onload && details.onload({
          status: 200,
          response: new Uint8Array([1, 2, 3]).buffer,
          responseHeaders: 'content-type: image/jpeg',
          finalUrl: url,
        }), 0);
        return { abort() {} };
      }
      return { abort() {} };
    };

    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        return !!(shadow && shadow.querySelectorAll('.ehD-current-page').length === 2);
      });
      const shadow = getShadow(w);
      shadow.querySelector('[data-current-page="1"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src') === 'blob:full-1');
      });
      let sr = getShadow(w);
      expect(sr.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
      expect(sr.querySelector('.ehD-viewer-sprite')).toBeNull();
      expect(sr.querySelectorAll('.ehD-viewer-strip-thumb[data-sprite-url]').length).toBe(2);
      expect(pageRequests.filter((url) => url.includes('-1')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('/full/1.jpg')).length).toBe(1);

      sr.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await waitFor(() => {
        const current = getShadow(w);
        const status = current && current.querySelector('.ehD-viewer-full-status--error');
        return !!(status && status.textContent.includes('原图加载失败：网络错误'));
      });
      sr = getShadow(w);
      expect(sr.querySelector('.ehD-viewer-page').textContent).toBe('第 2 / 2 页');
      expect(sr.querySelector('.ehD-viewer-sprite')).toBeNull();
      expect(sr.querySelector('.ehD-viewer-img')).toBeNull();
      expect(sr.querySelector('.ehD-viewer-empty').textContent).toBe('#2');
      expect(sr.querySelector('.ehD-viewer-full-img')).toBeNull();
      expect(imageRequests.filter((url) => url.includes('/full/2.jpg')).length).toBe(3);

      page2ShouldFail = false;
      sr.querySelector('.ehD-viewer-full-status--error [data-action="viewer-full-retry"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const current = getShadow(w);
        const img = current && current.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src') === 'blob:full-2');
      });
      sr = getShadow(w);
      expect(sr.querySelector('.ehD-viewer-full-status')).toBeNull();
      expect(imageRequests.filter((url) => url.includes('/full/2.jpg')).length).toBe(4);

      sr.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      await waitFor(() => {
        const current = getShadow(w);
        const img = current && current.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src') === 'blob:full-1');
      });
      sr = getShadow(w);
      expect(sr.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
      expect(pageRequests.filter((url) => url.includes('-1')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('/full/1.jpg')).length).toBe(1);

      sr.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));
      expect(revoked).not.toContain('blob:full-1');
      expect(revoked).not.toContain('blob:full-2');

      getShadow(w).querySelector('[data-current-page="1"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const current = getShadow(w);
        const img = current && current.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src') === 'blob:full-1');
      });
      expect(pageRequests.filter((url) => url.includes('-1')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('/full/1.jpg')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('/full/2.jpg')).length).toBe(4);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  }, 15000);

});

describe('built userscript viewer image modes and persistence smoke test', () => {
  const viewerGalleryHtml = `<!DOCTYPE html><html><head><title>Viewer Mode Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gd1"><div style="width:236px; height:375px; background:transparent url(https://ehgt.org/w/02/909/83100-vecs82f6.webp) 0 0 no-repeat"></div></div>
<div id="gdd"><table><tr><td class="gdt1">Length:</td><td class="gdt2">1 pages</td></tr></table></div>
<div class="gpc">Showing 1 - 1 of 1 images</div>
<h1 id="gn">Viewer Mode Gallery</h1>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="gdt" class="gt200">
<a href="https://e-hentai.org/s/a/4436003-1"><div title="Page 1: 001.jpg" style="width:200px;height:283px;background:transparent url(https://praogxqcch.hath.network/c2/qcvgfzu7h3zkw91at3/4436003-0.webp) -0px 0 no-repeat"></div></a>
</div>
</body></html>`;

  function setupViewerEnv(settings, options = {}) {
    const { w, errors } = createWindow(viewerGalleryHtml, 'https://e-hentai.org/g/4436003/222b534d34/');
    const stored = {};
    const pageRequests = [];
    const imageRequests = [];
    let blobSeq = 0;
    w.URL.createObjectURL = () => 'blob:viewer-' + (++blobSeq);
    w.URL.revokeObjectURL = () => {};
    class ViewerXHR {
      constructor() {
        this.status = 0;
        this.responseText = '';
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
      send() {
        if (this.url.includes('/s/')) {
          pageRequests.push(this.url);
          setTimeout(() => {
            this.status = 200;
            this.responseText = '<html><body><div id="i3"><a href="https://e-hentai.org/fullimg.php?gid=4436003&amp;page=1&amp;key=abc"><img id="img" src="https://ehgt.org/h/resample-1.jpg"></a></div><div>001.jpg :: 1000 x 1500 :: 1.2 MiB</div></body></html>';
            if (typeof this.onload === 'function') this.onload();
          }, 0);
        }
      }
      abort() {
        if (typeof this.onabort === 'function') this.onabort();
      }
    }
    w.XMLHttpRequest = ViewerXHR;
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? (stored['ehD-setting'] !== undefined ? stored['ehD-setting'] : JSON.stringify(settings)) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
        return { abort() {} };
      }
      if (url.includes('fullimg.php')) {
        imageRequests.push(url);
        if (options.quotaOriginal) {
          setTimeout(() => details.onload && details.onload({ status: 200, response: new ArrayBuffer(144), responseHeaders: 'content-type: text/html' }), 0);
          return { abort() {} };
        }
      }
      if (url.includes('ehgt.org/h/') || url.includes('ehgt.org/full/')) {
        imageRequests.push(url);
        if (options.hangImages) return { abort() {} };
        setTimeout(() => details.onload && details.onload({
          status: 200,
          response: new Uint8Array([1, 2, 3]).buffer,
          responseHeaders: 'content-type: image/jpeg',
          finalUrl: url,
        }), 0);
        return { abort() {} };
      }
      return { abort() {} };
    };
    return { w, errors, stored, pageRequests, imageRequests };
  }

  async function openViewerFromCurrent(w) {
    w.eval(script);
    await waitFor(() => {
      const shadow = getShadow(w);
      return !!(shadow && shadow.querySelector('[data-current-page="1"] [data-action="open-page-viewer"]'));
    });
    const shadow = getShadow(w);
    shadow.querySelector('[data-current-page="1"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  }

  it('defaults to 1280x resample mode and loads resized images', async () => {
    const { w, errors, imageRequests, pageRequests } = setupViewerEnv({});
    try {
      await openViewerFromCurrent(w);
      await waitFor(() => {
        const shadow = getShadow(w);
        const img = shadow && shadow.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src').startsWith('blob:'));
      });
      const shadow = getShadow(w);
      const button = shadow.querySelector('.ehD-viewer-mode');
      expect(button.getAttribute('data-mode')).toBe('resample');
      expect(button.querySelector('.ehD-viewer-mode-label').textContent).toBe('1280x');
      expect(button.getAttribute('aria-label')).toBe('图片浏览：1280x 缩放图 (点击切换为原图)');
      expect(shadow.querySelector('.ehD-viewer-fallback-badge')).toBeNull();
      const resolution = shadow.querySelector('.ehD-viewer-resolution');
      expect(resolution).not.toBeNull();
      expect(resolution.textContent).toBe('1000 x 1500');
      expect(resolution.previousElementSibling).toBe(shadow.querySelector('.ehD-viewer-name'));
      expect(imageRequests).toEqual(['https://ehgt.org/h/resample-1.jpg']);
      expect(pageRequests.length).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('normalizes a stored legacy sprite setting to resample and loads the resized image instead of the thumbnail', async () => {
    const { w, errors, imageRequests, pageRequests } = setupViewerEnv({ 'viewer-image': 'sprite' });
    try {
      await openViewerFromCurrent(w);
      await waitFor(() => {
        const shadow = getShadow(w);
        const img = shadow && shadow.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src').startsWith('blob:'));
      });
      const shadow = getShadow(w);
      const button = shadow.querySelector('.ehD-viewer-mode');
      expect(button.getAttribute('data-mode')).toBe('resample');
      expect(button.querySelector('.ehD-viewer-mode-label').textContent).toBe('1280x');
      expect(button.getAttribute('aria-label')).toBe('图片浏览：1280x 缩放图 (点击切换为原图)');
      expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-stage [src*="4436003-0.webp"]')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-resolution').textContent).toBe('1000 x 1500');
      expect(imageRequests).toEqual(['https://ehgt.org/h/resample-1.jpg']);
      expect(pageRequests.length).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('does not request the thumbnail as the main image while the resized image is loading', async () => {
    const { w, errors, imageRequests } = setupViewerEnv({ 'viewer-image': 'resample' }, { hangImages: true });
    try {
      await openViewerFromCurrent(w);
      await waitFor(() => {
        const shadow = getShadow(w);
        return !!(shadow && shadow.querySelector('.ehD-viewer-full-status--loading')) && imageRequests.length === 1;
      });
      const shadow = getShadow(w);
      const loading = shadow.querySelector('.ehD-viewer-full-status--loading');
      expect(loading.textContent).toContain('正在加载 1280x 缩放图…');
      expect(shadow.querySelector('.ehD-viewer-full-img')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');
      expect(shadow.querySelector('.ehD-viewer-stage [src*="4436003-0.webp"]')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-strip-thumb img')).toBeNull();
      expect(shadow.querySelectorAll('.ehD-viewer-strip-thumb[data-sprite-url]').length).toBe(1);
      expect(imageRequests).toEqual(['https://ehgt.org/h/resample-1.jpg']);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('minimizes the panel while the viewer is open without closing the viewer', async () => {
    const { w, errors } = setupViewerEnv({ 'viewer-image': 'resample' });
    try {
      await openViewerFromCurrent(w);
      await waitFor(() => {
        const shadow = getShadow(w);
        return !!(shadow && shadow.querySelector('.ehD-viewer') && shadow.querySelector('.ehD-viewer-page').textContent === '第 1 / 1 页');
      });
      const shadow = getShadow(w);
      shadow.querySelector('[data-action="minimize"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, composed: true, cancelable: true }));
      expect(shadow.querySelector('.ehD-panel--closing')).not.toBeNull();
      expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
      await waitFor(() => !getShadow(w).querySelector('.ehD-panel') && !!getShadow(w).querySelector('.ehD-launcher'));
      expect(w.localStorage.getItem('ehd-panel-open')).toBe('0');
      expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
      expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 1 页');
      expect(shadow.getElementById('ehd-widget').classList.contains('ehD-viewer-open')).toBe(true);
      shadow.querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));
      expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
      expect(shadow.querySelector('.ehD-panel')).toBeNull();
      expect(shadow.getElementById('ehd-widget').classList.contains('ehD-viewer-open')).toBe(false);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('loads the #img resample URL when viewer-image is resample', async () => {
    const { w, errors, imageRequests } = setupViewerEnv({ 'viewer-image': 'resample' });
    try {
      await openViewerFromCurrent(w);
      await waitFor(() => {
        const shadow = getShadow(w);
        const img = shadow && shadow.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src').startsWith('blob:'));
      });
      const shadow = getShadow(w);
      const button = shadow.querySelector('.ehD-viewer-mode');
      expect(button.getAttribute('data-mode')).toBe('resample');
      expect(button.querySelector('.ehD-viewer-mode-label').textContent).toBe('1280x');
      expect(button.getAttribute('aria-label')).toBe('图片浏览：1280x 缩放图 (点击切换为原图)');
      expect(shadow.querySelector('.ehD-viewer-fallback-badge')).toBeNull();
      expect(shadow.querySelector('.ehD-viewer-resolution').textContent).toBe('1000 x 1500');
      expect(imageRequests).toEqual(['https://ehgt.org/h/resample-1.jpg']);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('falls back to the resampled image with a badge when the original hits the quota limit', async () => {
    const { w, errors, imageRequests } = setupViewerEnv({ 'viewer-image': 'full' }, { quotaOriginal: true });
    try {
      await openViewerFromCurrent(w);
      await waitFor(() => {
        const shadow = getShadow(w);
        const img = shadow && shadow.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src').startsWith('blob:'));
      });
      const shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-viewer-fallback-badge').textContent).toBe('已回退为缩放图');
      expect(shadow.querySelector('.ehD-viewer-mode').getAttribute('data-mode')).toBe('full');
      const sub = shadow.querySelector('.ehD-viewer-sub');
      expect(sub.children.length).toBe(4);
      expect(sub.children[2].classList.contains('ehD-viewer-resolution')).toBe(true);
      expect(sub.children[2].textContent).toBe('1000 x 1500');
      expect(sub.children[3].classList.contains('ehD-viewer-fallback-badge')).toBe(true);
      expect(imageRequests).toEqual([
        'https://e-hentai.org/fullimg.php?gid=4436003&page=1&key=abc',
        'https://ehgt.org/h/resample-1.jpg',
      ]);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('saves settings with sync GM_setValue, merges only changed keys and re-syncs on panel open', async () => {
    const { w, errors, stored } = setupViewerEnv({ 'thread-count': 5, 'viewer-image': 'resample' });
    stored['ehD-setting'] = JSON.stringify({ 'thread-count': 5, 'viewer-image': 'resample' });
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-panel'));
      let shadow = getShadow(w);
      shadow.querySelector('[data-action="tab"][data-tab="settings"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      shadow.querySelector('[data-action="settings-tab"][data-subtab="viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      shadow.querySelector('[data-action="set-viewer-image"][data-value="full"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-setting'])['viewer-image'] === 'full');
      expect(JSON.parse(stored['ehD-setting'])['thread-count']).toBe(5);

      stored['ehD-setting'] = JSON.stringify({ 'thread-count': 8, 'viewer-image': 'full', 'file-name': 'Other' });
      shadow = getShadow(w);
      shadow.querySelector('[data-action="set-viewer-image"][data-value="resample"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-setting'])['viewer-image'] === 'resample');
      const merged = JSON.parse(stored['ehD-setting']);
      expect(merged['thread-count']).toBe(8);
      expect(merged['file-name']).toBe('Other');
      expect(merged['viewer-image']).toBe('resample');

      stored['ehD-setting'] = JSON.stringify({ 'thread-count': 9, 'viewer-image': 'resample', 'file-name': 'Other' });
      shadow.querySelector('[data-action="minimize"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !getShadow(w).querySelector('.ehD-panel'));
      shadow.querySelector('.ehD-launcher').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!getShadow(w).querySelector('.ehD-panel'));
      getShadow(w).querySelector('[data-action="settings-tab"][data-subtab="basic"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const input = sr && sr.querySelector('[data-setting="thread-count"]');
        return !!(sr && sr.querySelector('.ehD-panel') && input && input.value === '9');
      });
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('merges only the changed key when auto-saving from a stale tab', async () => {
    const { w, errors, stored } = setupViewerEnv({ 'thread-count': 5, 'viewer-image': 'resample' });
    stored['ehD-setting'] = JSON.stringify({ 'thread-count': 5, 'viewer-image': 'resample' });
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-panel'));
      const shadow = getShadow(w);
      shadow.querySelector('[data-action="tab"][data-tab="settings"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      stored['ehD-setting'] = JSON.stringify({ 'thread-count': 8, 'viewer-image': 'full', 'file-name': 'Other' });
      shadow.querySelector('[data-action="set-download-image"][data-value="original"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-setting'])['download-image'] === 'original');
      const saved = JSON.parse(stored['ehD-setting']);
      expect(saved['thread-count']).toBe(8);
      expect(saved['viewer-image']).toBe('full');
      expect(saved['file-name']).toBe('Other');
      expect(saved['download-image']).toBe('original');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('auto-saves number inputs on change and segments on click', async () => {
    const { w, errors, stored } = setupViewerEnv({ 'thread-count': 5 });
    stored['ehD-setting'] = JSON.stringify({ 'thread-count': 5 });
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-panel'));
      const shadow = getShadow(w);
      shadow.querySelector('[data-action="tab"][data-tab="settings"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      const input = shadow.querySelector('[data-setting="thread-count"]');
      input.value = '7';
      input.dispatchEvent(new w.Event('input', { bubbles: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      expect(JSON.parse(stored['ehD-setting'])['thread-count']).toBe(5);
      input.dispatchEvent(new w.Event('change', { bubbles: true }));
      await waitFor(() => JSON.parse(stored['ehD-setting'])['thread-count'] === 7);
      shadow.querySelector('[data-action="set-download-image"][data-value="original"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-setting'])['download-image'] === 'original');
      expect(shadow.querySelector('[data-action="settings-save"]')).toBeNull();
      expect(shadow.querySelector('.ehD-dirty-dot')).toBeNull();
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('renders and immediately saves the image format conversion segment next to download-image', async () => {
    const { w, errors, stored } = setupViewerEnv({ 'thread-count': 5 });
    stored['ehD-setting'] = JSON.stringify({ 'thread-count': 5 });
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-panel'));
      let shadow = getShadow(w);
      shadow.querySelector('[data-action="tab"][data-tab="settings"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      shadow = getShadow(w);
      const downloadRow = shadow.querySelector('[data-action="set-download-image"]').closest('.ehD-setting-row');
      const convertRow = shadow.querySelector('[data-action="set-convert-image"]').closest('.ehD-setting-row');
      expect(convertRow).toBe(downloadRow);
      expect(downloadRow.classList.contains('ehD-setting-row--pair')).toBe(true);
      expect(Array.from(convertRow.querySelectorAll('[data-action="set-convert-image"]')).map((el) => [el.dataset.value, el.textContent])).toEqual([
        ['none', '不转换'],
        ['jpeg', 'JPEG'],
        ['png', 'PNG'],
      ]);
      expect(shadow.querySelector('[data-action="set-convert-image"][data-value="none"]').getAttribute('aria-checked')).toBe('true');
      expect(shadow.querySelector('[data-action="set-theme"]').closest('.ehD-setting-row')).toBe(shadow.querySelector('[data-action="set-lang"]').closest('.ehD-setting-row'));
      expect(shadow.querySelector('[data-action="set-gallery-title"]')).toBeNull();
      shadow.querySelector('[data-action="set-convert-image"][data-value="jpeg"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-setting'])['convert-image'] === 'jpeg');
      shadow = getShadow(w);
      expect(shadow.querySelector('[data-action="set-convert-image"][data-value="jpeg"]').getAttribute('aria-checked')).toBe('true');
      expect(shadow.querySelector('[data-action="set-convert-image"][data-value="none"]').getAttribute('aria-checked')).toBe('false');
      shadow.querySelector('[data-action="set-convert-image"][data-value="png"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-setting'])['convert-image'] === 'png');
      shadow = getShadow(w);
      expect(shadow.querySelector('[data-action="set-convert-image"][data-value="png"]').getAttribute('aria-checked')).toBe('true');
      expect(shadow.querySelector('[data-action="set-convert-image"][data-value="jpeg"]').getAttribute('aria-checked')).toBe('false');
      expect(shadow.querySelector('.ehD-dirty-dot')).toBeNull();
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('persists clearing the download list immediately and survives reload', async () => {
    const list = {
      version: 1,
      activeId: null,
      queuePaused: false,
      updatedAt: 1,
      items: [
        { gid: '4435713', token: '394ebf9d8b', url: 'https://e-hentai.org/g/4435713/394ebf9d8b/', title: 'First', status: 'queued', pages: 15, totalPages: 15, options: { range: '', excludedPages: [] } },
        { gid: '4435725', token: 'a529d7c71d', url: 'https://e-hentai.org/g/4435725/a529d7c71d/', title: 'Second', status: 'done', pages: 10, totalPages: 10, options: { range: '', excludedPages: [] } },
      ],
    };
    const { w, errors } = createWindow(galleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    const stored = { 'ehD-download-list': JSON.stringify(list) };
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      if (details.url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
      }
      return { abort() {} };
    };
    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        return !!(shadow && shadow.querySelector('.ehD-tab[data-tab="list"] .ehD-tab-count') && shadow.querySelector('.ehD-tab[data-tab="list"] .ehD-tab-count').textContent === '2');
      });
      let shadow = getShadow(w);
      shadow.querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      shadow.querySelector('[data-action="clear-all"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      shadow.querySelector('[data-action="clear-all"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-download-list']).items.length === 0);
      expect(JSON.parse(stored['ehD-download-list']).items).toEqual([]);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }

    const second = createWindow(galleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    second.w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    second.w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    second.w.GM_setValue = (key, value) => { stored[key] = value; };
    second.w.GM_xmlhttpRequest = () => ({ abort() {} });
    try {
      second.w.eval(script);
      await waitFor(() => !!getShadow(second.w) && !!getShadow(second.w).querySelector('.ehD-panel'));
      const shadow = getShadow(second.w);
      shadow.querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new second.w.MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(shadow.querySelectorAll('.ehD-queue-item').length).toBe(0);
      expect(shadow.querySelector('.ehD-empty')).not.toBeNull();
      expect(second.errors).toEqual([]);
    } finally {
      second.w.close();
    }
  });
});

describe('built userscript viewer prefetch smoke test', () => {
  function prefetchGalleryHtml(pageCount, gid = '4436003', title = 'Prefetch Gallery') {
    let anchors = '';
    for (let i = 1; i <= pageCount; i++) {
      anchors += `<a href="https://e-hentai.org/s/p${i}/${gid}-${i}"><div title="Page ${i}: ${String(i).padStart(3, '0')}.jpg" style="width:200px;height:283px;background:transparent url(https://ehgt.org/w/sprite.webp) -${(i - 1) * 200}px 0 no-repeat"></div></a>`;
    }
    return `<!DOCTYPE html><html><head><title>${title}</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gd1"><div style="width:236px; height:375px; background:transparent url(https://ehgt.org/w/02/909/83100-vecs82f6.webp) 0 0 no-repeat"></div></div>
<div id="gdd"><table><tr><td class="gdt1">Length:</td><td class="gdt2">${pageCount} pages</td></tr></table></div>
<div class="gpc">Showing 1 - ${pageCount} of ${pageCount} images</div>
<h1 id="gn">${title}</h1>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="gdt" class="gt200">${anchors}</div>
</body></html>`;
  }

  function setupPrefetchEnv(settings, options = {}) {
    const pageCount = options.pageCount || 8;
    const gid = options.gid || '4436003';
    const { w, errors } = createWindow(prefetchGalleryHtml(pageCount, gid), `https://e-hentai.org/g/${gid}/222b534d34/`);
    const stored = {};
    const pageRequests = [];
    const imageRequests = [];
    const aborted = [];
    const revoked = [];
    let blobSeq = 0;
    w.URL.createObjectURL = () => 'blob:prefetch-' + (++blobSeq);
    w.URL.revokeObjectURL = (url) => revoked.push(url);
    class PrefetchXHR {
      constructor() {
        this.status = 0;
        this.responseText = '';
        this.timeout = 0;
        this.onload = null;
        this.onerror = null;
        this.ontimeout = null;
        this.onabort = null;
        this.aborted = false;
      }
      open(method, url) {
        this.method = method;
        this.url = url;
      }
      send() {
        if (!this.url.includes('/s/')) return;
        pageRequests.push(this.url);
        const n = (this.url.match(/-(\d+)$/) || [])[1] || '1';
        const delay = options.pageDelay || 0;
        setTimeout(() => {
          if (this.aborted) return;
          this.status = 200;
          this.responseText = options.fullImages
            ? `<html><body><div id="i3"><img id="img" src="https://ehgt.org/full/${n}.jpg"></div><div>00${n}.jpg :: 1000 x 1500 :: 1.2 MiB</div></body></html>`
            : `<html><body><div id="i3"><a href="https://e-hentai.org/fullimg.php?gid=${gid}&amp;page=${n}&key=abc"><img id="img" src="https://ehgt.org/h/resample-${n}.jpg"></a></div><div>00${n}.jpg :: 1000 x 1500 :: 1.2 MiB</div></body></html>`;
          if (typeof this.onload === 'function') this.onload();
        }, delay);
      }
      abort() {
        this.aborted = true;
        aborted.push(this.url);
        if (typeof this.onabort === 'function') this.onabort();
      }
    }
    w.XMLHttpRequest = PrefetchXHR;
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? (stored['ehD-setting'] !== undefined ? stored['ehD-setting'] : JSON.stringify(settings)) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
        return { abort() {} };
      }
      if (url.includes('ehgt.org/h/') || url.includes('ehgt.org/full/')) {
        imageRequests.push(url);
        const delay = typeof options.imageDelay === 'function' ? options.imageDelay(url) : (options.imageDelay || 0);
        const timer = setTimeout(() => details.onload && details.onload({
          status: 200,
          response: new Uint8Array([1, 2, 3]).buffer,
          responseHeaders: 'content-type: image/jpeg',
          finalUrl: url,
        }), delay);
        return { abort() { clearTimeout(timer); aborted.push(url); } };
      }
      return { abort() {} };
    };
    return { w, errors, stored, pageRequests, imageRequests, aborted, revoked };
  }

  async function openPrefetchViewer(w) {
    w.eval(script);
    await waitFor(() => {
      const shadow = getShadow(w);
      return !!(shadow && shadow.querySelector('[data-current-page="1"] [data-action="open-page-viewer"]'));
    });
    getShadow(w).querySelector('[data-current-page="1"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  }

  function pressViewerKey(w, key) {
    getShadow(w).querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles: true }));
  }

  it('prefetches viewer images in batches and reuses cached pages without reloading', async () => {
    const { w, errors, pageRequests, imageRequests } = setupPrefetchEnv({ 'viewer-image': 'resample', 'viewer-batch': 3 }, { pageCount: 8 });
    try {
      await openPrefetchViewer(w);
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src').startsWith('blob:'));
      });
      await waitFor(() => imageRequests.some((url) => url.includes('resample-4.jpg')));
      expect(imageRequests.filter((url) => url.includes('resample-1.jpg')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('resample-2.jpg')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('resample-3.jpg')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('resample-4.jpg')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('resample-5.jpg')).length).toBe(0);
      const prefetchOrder = pageRequests
        .map((url) => Number((url.match(/-(\d+)$/) || [])[1]))
        .filter((n) => n >= 2 && n <= 4);
      expect(prefetchOrder).toEqual([2, 3, 4]);

      pressViewerKey(w, 'ArrowRight');
      await waitFor(() => {
        const sr = getShadow(w);
        const page = sr && sr.querySelector('.ehD-viewer-page');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(page && page.textContent === '第 2 / 8 页' && img && img.getAttribute('src').startsWith('blob:'));
      });
      expect(imageRequests.filter((url) => url.includes('resample-2.jpg')).length).toBe(1);
      expect(pageRequests.filter((url) => /-2$/.test(url)).length).toBe(1);
      await waitFor(() => imageRequests.some((url) => url.includes('resample-5.jpg')));
      expect(imageRequests.filter((url) => url.includes('resample-5.jpg')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('resample-6.jpg')).length).toBe(0);

      pressViewerKey(w, 'ArrowLeft');
      await waitFor(() => {
        const sr = getShadow(w);
        const page = sr && sr.querySelector('.ehD-viewer-page');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(page && page.textContent === '第 1 / 8 页' && img && img.getAttribute('src').startsWith('blob:'));
      });
      expect(imageRequests.filter((url) => url.includes('resample-1.jpg')).length).toBe(1);
      expect(pageRequests.filter((url) => /-1$/.test(url)).length).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('prefetches original images in full mode and caches them', async () => {
    const { w, errors, pageRequests, imageRequests } = setupPrefetchEnv({ 'viewer-image': 'full', 'viewer-batch': 2 }, { pageCount: 6, fullImages: true });
    try {
      await openPrefetchViewer(w);
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src').startsWith('blob:'));
      });
      await waitFor(() => imageRequests.some((url) => url.includes('/full/3.jpg')));
      expect(imageRequests.filter((url) => url.includes('/full/1.jpg')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('/full/2.jpg')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('/full/3.jpg')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('/full/4.jpg')).length).toBe(0);
      const prefetchOrder = pageRequests
        .map((url) => Number((url.match(/-(\d+)$/) || [])[1]))
        .filter((n) => n >= 2 && n <= 3);
      expect(prefetchOrder).toEqual([2, 3]);

      pressViewerKey(w, 'ArrowRight');
      await waitFor(() => {
        const sr = getShadow(w);
        const page = sr && sr.querySelector('.ehD-viewer-page');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(page && page.textContent === '第 2 / 6 页' && img && img.getAttribute('src').startsWith('blob:'));
      });
      expect(imageRequests.filter((url) => url.includes('/full/2.jpg')).length).toBe(1);
      expect(pageRequests.filter((url) => /-2$/.test(url)).length).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('treats a stored legacy sprite setting as resample and prefetches resized images', async () => {
    const { w, errors, imageRequests } = setupPrefetchEnv({ 'viewer-image': 'sprite', 'viewer-batch': 5 }, { pageCount: 8 });
    try {
      await openPrefetchViewer(w);
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src').startsWith('blob:'));
      });
      const sr = getShadow(w);
      expect(sr.querySelector('.ehD-viewer-mode').getAttribute('data-mode')).toBe('resample');
      expect(sr.querySelector('.ehD-viewer-sprite')).toBeNull();
      expect(imageRequests.filter((url) => url.includes('resample-1.jpg')).length).toBe(1);
      await waitFor(() => imageRequests.some((url) => url.includes('resample-2.jpg')));
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('aborts pending prefetches when switching viewer image mode', async () => {
    const { w, errors, imageRequests, aborted } = setupPrefetchEnv({ 'viewer-image': 'resample', 'viewer-batch': 3 }, { pageCount: 8, imageDelay: (url) => (url.includes('-1.jpg') ? 0 : 400) });
    try {
      await openPrefetchViewer(w);
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src').startsWith('blob:'));
      });
      await waitFor(() => imageRequests.some((url) => url.includes('resample-2.jpg')));
      let modeButton = getShadow(w).querySelector('.ehD-viewer-mode');
      modeButton.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const button = sr && sr.querySelector('.ehD-viewer-mode');
        return !!(button && button.getAttribute('data-mode') === 'full');
      });
      modeButton = getShadow(w).querySelector('.ehD-viewer-mode');
      modeButton.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const button = sr && sr.querySelector('.ehD-viewer-mode');
        return !!(button && button.getAttribute('data-mode') === 'resample' && !sr.querySelector('.ehD-viewer-sprite'));
      });
      expect(aborted.some((url) => url.includes('resample-2.jpg'))).toBe(true);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('aborts pending prefetches when switching galleries from the viewer', async () => {
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = {};
    const pageRequests = [];
    const imageRequests = [];
    const aborted = [];
    let blobSeq = 0;
    w.URL.createObjectURL = () => 'blob:prefetch-switch-' + (++blobSeq);
    w.URL.revokeObjectURL = () => {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({ 'viewer-image': 'resample', 'viewer-batch': 2 }) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/g/4435713/')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: prefetchGalleryHtml(6, '4435713', 'First Gallery Title'), finalUrl: url }), 0);
        return { abort() {} };
      }
      if (url.includes('/g/4435725/')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: prefetchGalleryHtml(6, '4435725', 'Second Gallery Title'), finalUrl: url }), 0);
        return { abort() {} };
      }
      if (url.includes('/s/')) {
        pageRequests.push(url);
        const n = (url.match(/-(\d+)$/) || [])[1] || '1';
        const gid = url.includes('4435713') ? '4435713' : '4435725';
        const timer = setTimeout(() => details.onload && details.onload({
          status: 200,
          responseText: `<html><body><div id="i3"><a href="https://e-hentai.org/fullimg.php?gid=${gid}&amp;page=${n}&key=abc"><img id="img" src="https://ehgt.org/h/resample-${gid}-${n}.jpg"></a></div><div>00${n}.jpg :: 1000 x 1500 :: 1.2 MiB</div></body></html>`,
          finalUrl: url,
        }), 10);
        return { abort() { clearTimeout(timer); aborted.push(url); } };
      }
      if (url.includes('ehgt.org/h/')) {
        imageRequests.push(url);
        const delay = url.includes('-1.jpg') ? 0 : 300;
        const timer = setTimeout(() => details.onload && details.onload({
          status: 200,
          response: new Uint8Array([1, 2, 3]).buffer,
          responseHeaders: 'content-type: image/jpeg',
          finalUrl: url,
        }), delay);
        return { abort() { clearTimeout(timer); aborted.push(url); } };
      }
      return { abort() {} };
    };
    try {
      w.eval(script);
      await waitFor(() => w.document.querySelectorAll('.ehD-view-btn').length === 2);
      w.document.querySelector('.ehD-view-btn[data-ehd-view="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src').startsWith('blob:'));
      });
      await waitFor(() => imageRequests.some((url) => url.includes('resample-4435713-2.jpg')));
      pressViewerKey(w, 'ArrowDown');
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(gallery && gallery.textContent === 'Second Gallery Title' && img && img.getAttribute('src').startsWith('blob:'));
      });
      expect(aborted.some((url) => url.includes('4435713-2'))).toBe(true);
      pressViewerKey(w, 'ArrowUp');
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(gallery && gallery.textContent === 'First Gallery Title' && img && img.getAttribute('src') === 'blob:prefetch-switch-1');
      });
      await waitFor(() => pageRequests.filter((url) => url.includes('4435713-2')).length === 2);
      expect(pageRequests.filter((url) => url.includes('4435713-1')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('resample-4435713-1.jpg')).length).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('keeps cached images after closing the viewer and stops scheduling new prefetches', async () => {
    const { w, errors, pageRequests, imageRequests, aborted, revoked } = setupPrefetchEnv(
      { 'viewer-image': 'resample', 'viewer-batch': 2 },
      { pageCount: 5, imageDelay: (url) => (url.includes('-1.jpg') ? 0 : 120) }
    );
    try {
      await openPrefetchViewer(w);
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src') === 'blob:prefetch-1');
      });
      await waitFor(() => imageRequests.some((url) => url.includes('resample-2.jpg')));
      pressViewerKey(w, 'Escape');
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));
      expect(revoked).toEqual([]);
      expect(aborted).toEqual([]);
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 260));
      expect(pageRequests.some((url) => /-3$/.test(url))).toBe(false);
      expect(imageRequests.filter((url) => url.includes('resample-2.jpg')).length).toBe(1);

      getShadow(w).querySelector('[data-current-page="1"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src') === 'blob:prefetch-1');
      });
      expect(pageRequests.filter((url) => /-1$/.test(url)).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('resample-1.jpg')).length).toBe(1);
      await waitFor(() => pageRequests.some((url) => /-3$/.test(url)));
      pressViewerKey(w, 'ArrowRight');
      await waitFor(() => {
        const sr = getShadow(w);
        const page = sr && sr.querySelector('.ehD-viewer-page');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(page && page.textContent === '第 2 / 5 页' && img && img.getAttribute('src') === 'blob:prefetch-2');
      });
      expect(pageRequests.filter((url) => /-2$/.test(url)).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('resample-2.jpg')).length).toBe(1);
      expect(revoked).toEqual([]);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('keeps the previous gallery cache when switching galleries and reuses it when returning', async () => {
    function persistGalleryHtml(title, gid, pageCount) {
      let anchors = '';
      for (let i = 1; i <= pageCount; i++) {
        anchors += `<a href="https://e-hentai.org/s/${gid}-${i}"><div title="Page ${i}: ${String(i).padStart(3, '0')}.jpg" style="width:200px;height:283px;background:transparent url(https://ehgt.org/w/sprite.webp) -${(i - 1) * 200}px 0 no-repeat"></div></a>`;
      }
      return `<!DOCTYPE html><html><head><title>${title}</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gd1"><div style="width:236px; height:375px; background:transparent url(https://ehgt.org/w/02/909/83100-vecs82f6.webp) 0 0 no-repeat"></div></div>
<div id="gdd"><table><tr><td class="gdt1">Length:</td><td class="gdt2">${pageCount} pages</td></tr></table></div>
<div class="gpc">Showing 1 - ${pageCount} of ${pageCount} images</div>
<h1 id="gn">${title}</h1>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="gdt" class="gt200">${anchors}</div>
</body></html>`;
    }
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = {};
    const pageRequests = [];
    const imageRequests = [];
    const revoked = [];
    let blobSeq = 0;
    w.URL.createObjectURL = () => 'blob:persist-' + (++blobSeq);
    w.URL.revokeObjectURL = (url) => revoked.push(url);
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({ 'viewer-image': 'resample', 'viewer-batch': 1 }) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
        return { abort() {} };
      }
      if (url.includes('/g/4435713/')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: persistGalleryHtml('First Gallery Title', '4435713', 2), finalUrl: url }), 0);
        return { abort() {} };
      }
      if (url.includes('/g/4435725/')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: persistGalleryHtml('Second Gallery Title', '4435725', 3), finalUrl: url }), 0);
        return { abort() {} };
      }
      if (url.includes('/s/')) {
        pageRequests.push(url);
        const n = (url.match(/-(\d+)$/) || [])[1] || '1';
        const gid = url.includes('4435713') ? '4435713' : '4435725';
        setTimeout(() => details.onload && details.onload({
          status: 200,
          responseText: `<html><body><div id="i3"><a href="https://e-hentai.org/fullimg.php?gid=${gid}&amp;page=${n}&key=abc"><img id="img" src="https://ehgt.org/h/resample-${gid}-${n}.jpg"></a></div><div>00${n}.jpg :: 1000 x 1500 :: 1.2 MiB</div></body></html>`,
          finalUrl: url,
        }), 0);
        return { abort() {} };
      }
      if (url.includes('ehgt.org/h/')) {
        imageRequests.push(url);
        setTimeout(() => details.onload && details.onload({
          status: 200,
          response: new Uint8Array([1, 2, 3]).buffer,
          responseHeaders: 'content-type: image/jpeg',
          finalUrl: url,
        }), 0);
        return { abort() {} };
      }
      return { abort() {} };
    };
    try {
      w.eval(script);
      await waitFor(() => w.document.querySelectorAll('.ehD-view-btn').length === 2);
      w.document.querySelector('.ehD-view-btn[data-ehd-view="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src') === 'blob:persist-1');
      });
      await waitFor(() => imageRequests.some((url) => url.includes('resample-4435713-2.jpg')));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 40));
      expect(pageRequests.filter((url) => url.includes('4435713-1')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('resample-4435713-1.jpg')).length).toBe(1);

      pressViewerKey(w, 'Escape');
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));
      expect(revoked).toEqual([]);

      w.document.querySelector('.ehD-view-btn[data-ehd-view="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src') === 'blob:persist-1');
      });
      expect(pageRequests.filter((url) => url.includes('4435713-1')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('resample-4435713-1.jpg')).length).toBe(1);

      pressViewerKey(w, 'ArrowDown');
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(gallery && gallery.textContent === 'Second Gallery Title' && img && img.getAttribute('src').startsWith('blob:persist-') && img.getAttribute('src') !== 'blob:persist-1');
      });
      expect(revoked).not.toContain('blob:persist-1');
      expect(imageRequests.filter((url) => url.includes('resample-4435725-1.jpg')).length).toBe(1);

      pressViewerKey(w, 'ArrowUp');
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(gallery && gallery.textContent === 'First Gallery Title' && img && img.getAttribute('src') === 'blob:persist-1');
      });
      expect(revoked).not.toContain('blob:persist-1');
      expect(pageRequests.filter((url) => url.includes('4435713-1')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('resample-4435713-1.jpg')).length).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('keeps cached images per mode when the viewer image mode changes while the viewer is closed', async () => {
    const { w, errors, stored, pageRequests, imageRequests, revoked } = setupPrefetchEnv(
      { 'viewer-image': 'resample', 'viewer-batch': 1 },
      { pageCount: 3, fullImages: true }
    );
    try {
      await openPrefetchViewer(w);
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src') === 'blob:prefetch-1');
      });
      pressViewerKey(w, 'Escape');
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));
      expect(revoked).toEqual([]);

      getShadow(w).querySelector('[data-action="tab"][data-tab="settings"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      getShadow(w).querySelector('[data-action="settings-tab"][data-subtab="viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(getShadow(w).querySelector('[data-action="set-viewer-image"][data-value="sprite"]')).toBeNull();
      getShadow(w).querySelector('[data-action="set-viewer-image"][data-value="full"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-setting'])['viewer-image'] === 'full');
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 40));
      expect(revoked).not.toContain('blob:prefetch-1');
      expect(pageRequests.filter((url) => /-1$/.test(url)).length).toBe(1);

      getShadow(w).querySelector('[data-action="tab"][data-tab="current"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      getShadow(w).querySelector('[data-current-page="1"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        const button = sr && sr.querySelector('.ehD-viewer-mode');
        return !!(button && button.getAttribute('data-mode') === 'full' && img && img.getAttribute('src').startsWith('blob:') && img.getAttribute('src') !== 'blob:prefetch-1');
      });
      const fullSrc = getShadow(w).querySelector('.ehD-viewer-full-img').getAttribute('src');
      expect(getShadow(w).querySelector('.ehD-viewer-mode').getAttribute('data-mode')).toBe('full');
      expect(getShadow(w).querySelector('.ehD-viewer-sprite')).toBeNull();
      expect(imageRequests.filter((url) => url.includes('/full/1.jpg')).length).toBe(2);

      getShadow(w).querySelector('.ehD-viewer-mode').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const button = sr && sr.querySelector('.ehD-viewer-mode');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(button && button.getAttribute('data-mode') === 'resample' && img && img.getAttribute('src') === 'blob:prefetch-1');
      });
      expect(imageRequests.filter((url) => url.includes('/full/1.jpg')).length).toBe(2);

      getShadow(w).querySelector('.ehD-viewer-mode').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const button = sr && sr.querySelector('.ehD-viewer-mode');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(button && button.getAttribute('data-mode') === 'full' && img && img.getAttribute('src') === fullSrc);
      });
      expect(imageRequests.filter((url) => url.includes('/full/1.jpg')).length).toBe(2);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});

describe('built userscript viewer cache stability and retry smoke test', () => {
  function cacheGalleryHtml(title, gid, pageCount) {
    let anchors = '';
    for (let i = 1; i <= pageCount; i++) {
      anchors += `<a href="https://e-hentai.org/s/${gid}-${i}"><div title="Page ${i}: ${String(i).padStart(3, '0')}.jpg" style="width:200px;height:283px;background:transparent url(https://ehgt.org/w/sprite.webp) -${(i - 1) * 200}px 0 no-repeat"></div></a>`;
    }
    return `<!DOCTYPE html><html><head><title>${title}</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gd1"><div style="width:236px; height:375px; background:transparent url(https://ehgt.org/w/02/909/83100-vecs82f6.webp) 0 0 no-repeat"></div></div>
<div id="gdd"><table><tr><td class="gdt1">Length:</td><td class="gdt2">${pageCount} pages</td></tr></table></div>
<div class="gpc">Showing 1 - ${pageCount} of ${pageCount} images</div>
<h1 id="gn">${title}</h1>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="gdt" class="gt200">${anchors}</div>
</body></html>`;
  }

  function cachePageHtml(gid, n, resolution) {
    return `<html><body><div id="i3"><a href="https://e-hentai.org/fullimg.php?gid=${gid}&amp;page=${n}&amp;key=abc"><img id="img" src="https://ehgt.org/h/resample-${gid}-${n}.jpg"></a></div><div>00${n}.jpg :: ${resolution || '1000 x 1500'} :: 1.2 MiB</div></body></html>`;
  }

  function setupListingCacheEnv(settings, options = {}) {
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = {};
    if (options.list) stored['ehD-download-list'] = JSON.stringify(options.list);
    const pageRequests = [];
    const imageRequests = [];
    const revoked = [];
    const aborted = [];
    let blobSeq = 0;
    w.URL.createObjectURL = () => 'blob:cache-' + (++blobSeq);
    w.URL.revokeObjectURL = (url) => revoked.push(url);
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? (stored['ehD-setting'] !== undefined ? stored['ehD-setting'] : JSON.stringify(settings)) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    const galleries = options.galleries || {
      '4435713': { title: 'First Gallery Title', pages: 1 },
      '4435725': { title: 'Second Gallery Title', pages: 2 },
    };
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
        return { abort() {} };
      }
      const galleryMatch = url.match(/\/g\/(\d+)\//);
      if (galleryMatch && galleries[galleryMatch[1]]) {
        const gallery = galleries[galleryMatch[1]];
        const html = cacheGalleryHtml(gallery.title, galleryMatch[1], gallery.pages);
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: html, finalUrl: url }), 0);
        return { abort() {} };
      }
      if (url.includes('/s/')) {
        pageRequests.push(url);
        const match = url.match(/\/(\d+)-(\d+)$/) || [];
        const gid = match[1] || '4435713';
        const n = match[2] || '1';
        const resolution = typeof options.resolutionFor === 'function' ? options.resolutionFor(gid, n) : null;
        const timer = setTimeout(() => details.onload && details.onload({ status: 200, responseText: cachePageHtml(gid, n, resolution), finalUrl: url }), 0);
        return { abort() { clearTimeout(timer); aborted.push(url); } };
      }
      if (url.includes('ehgt.org/h/') || url.includes('ehgt.org/full/')) {
        imageRequests.push(url);
        if (typeof options.onImage === 'function') {
          const handled = options.onImage(url, details, { imageRequests, aborted });
          if (handled) return handled;
        }
        const timer = setTimeout(() => details.onload && details.onload({
          status: 200,
          response: new Uint8Array([1, 2, 3]).buffer,
          responseHeaders: 'content-type: image/jpeg',
          finalUrl: url,
        }), 0);
        return { abort() { clearTimeout(timer); aborted.push(url); } };
      }
      return { abort() {} };
    };
    return { w, errors, stored, pageRequests, imageRequests, revoked, aborted };
  }

  function setupCurrentCacheEnv(settings, options = {}) {
    const gid = options.gid || '4436003';
    const pageCount = options.pageCount || 2;
    const { w, errors } = createWindow(cacheGalleryHtml(options.title || 'Current Gallery', gid, pageCount), `https://e-hentai.org/g/${gid}/222b534d34/`);
    const stored = {};
    if (options.list) stored['ehD-download-list'] = JSON.stringify(options.list);
    const pageRequests = [];
    const imageRequests = [];
    const revoked = [];
    const aborted = [];
    let blobSeq = 0;
    w.URL.createObjectURL = () => 'blob:cache-' + (++blobSeq);
    w.URL.revokeObjectURL = (url) => revoked.push(url);
    class CacheXHR {
      constructor() {
        this.status = 0;
        this.responseText = '';
        this.timeout = 0;
        this.onload = null;
        this.onerror = null;
        this.ontimeout = null;
        this.onabort = null;
        this.aborted = false;
      }
      open(method, url) {
        this.method = method;
        this.url = url;
      }
      send() {
        if (this.url.includes('/g/')) {
          const match = this.url.match(/\/g\/(\d+)\//);
          const targetGid = match ? match[1] : gid;
          const html = cacheGalleryHtml(targetGid === gid ? (options.title || 'Current Gallery') : 'Queued Gallery', targetGid, pageCount);
          const timer = setTimeout(() => {
            if (this.aborted) return;
            this.status = 200;
            this.responseText = html;
            if (typeof this.onload === 'function') this.onload();
          }, 0);
          this._timer = timer;
          return;
        }
        if (!this.url.includes('/s/')) return;
        pageRequests.push(this.url);
        const match = this.url.match(/\/(\d+)-(\d+)$/) || [];
        const targetGid = match[1] || gid;
        const n = match[2] || '1';
        const timer = setTimeout(() => {
          if (this.aborted) return;
          this.status = 200;
          const resolution = typeof options.resolutionFor === 'function' ? options.resolutionFor(targetGid, n) : null;
          this.responseText = cachePageHtml(targetGid, n, resolution);
          if (typeof this.onload === 'function') this.onload();
        }, 0);
        this._timer = timer;
      }
      abort() {
        this.aborted = true;
        if (this._timer) clearTimeout(this._timer);
        aborted.push(this.url);
        if (typeof this.onabort === 'function') this.onabort();
      }
    }
    w.XMLHttpRequest = CacheXHR;
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? (stored['ehD-setting'] !== undefined ? stored['ehD-setting'] : JSON.stringify(settings)) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
        return { abort() {} };
      }
      if (url.includes('ehgt.org/h/') || url.includes('ehgt.org/full/') || url.includes('fullimg.php')) {
        imageRequests.push(url);
        if (typeof options.onImage === 'function') {
          const handled = options.onImage(url, details, { imageRequests, aborted });
          if (handled) return handled;
        }
        const timer = setTimeout(() => details.onload && details.onload({
          status: 200,
          response: new Uint8Array([1, 2, 3]).buffer,
          responseHeaders: 'content-type: image/jpeg',
          finalUrl: url,
        }), 0);
        return { abort() { clearTimeout(timer); aborted.push(url); } };
      }
      return { abort() {} };
    };
    return { w, errors, stored, pageRequests, imageRequests, revoked, aborted };
  }

  function pressKey(w, key) {
    getShadow(w).querySelector('.ehD-viewer').dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles: true }));
  }

  it('keeps the viewer image cache when adding or removing the gallery from the download list', async () => {
    const env = setupListingCacheEnv({ 'viewer-image': 'resample', 'viewer-batch': 1 }, {
      galleries: { '4435713': { title: 'First Gallery Title', pages: 1 } },
    });
    const { w, errors, stored, pageRequests, imageRequests, revoked } = env;
    let galleryFetches = 0;
    const baseRequest = w.GM_xmlhttpRequest;
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/g/4435713/')) {
        galleryFetches++;
        if (galleryFetches > 1) {
          setTimeout(() => {
            if (typeof details.onerror === 'function') details.onerror({ error: 'network' });
          }, 0);
          return { abort() {} };
        }
      }
      return baseRequest(details);
    };
    try {
      w.eval(script);
      await waitFor(() => w.document.querySelectorAll('.ehD-view-btn').length === 2);
      w.document.querySelector('.ehD-view-btn[data-ehd-view="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src') === 'blob:cache-1');
      });
      expect(imageRequests.filter((url) => url.includes('resample-4435713-1.jpg')).length).toBe(1);
      expect(pageRequests.filter((url) => url.includes('4435713-1')).length).toBe(1);

      let shadow = getShadow(w);
      shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const btn = sr && sr.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(btn && btn.getAttribute('aria-pressed') === 'true' && saved.items && saved.items.length === 1);
      });
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 80));
      shadow = getShadow(w);
      let img = shadow.querySelector('.ehD-viewer-full-img');
      expect(img).not.toBeNull();
      expect(img.getAttribute('src')).toBe('blob:cache-1');
      expect(imageRequests.filter((url) => url.includes('resample-4435713-1.jpg')).length).toBe(1);
      expect(pageRequests.filter((url) => url.includes('4435713-1')).length).toBe(1);
      expect(revoked).not.toContain('blob:cache-1');

      shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const btn = sr && sr.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(btn && btn.getAttribute('data-add-state') === 'added' && saved.items && saved.items.length === 1 && saved.items[0].status === 'failed');
      });
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 80));
      shadow = getShadow(w);
      img = shadow.querySelector('.ehD-viewer-full-img');
      expect(img).not.toBeNull();
      expect(img.getAttribute('src')).toBe('blob:cache-1');

      shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const btn = getShadow(w).querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
        return !!(btn && btn.getAttribute('data-add-state') === 'confirm');
      });
      const confirmBtn = shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
      expect(confirmBtn.getAttribute('aria-label')).toBe('确认移除？');
      expect(confirmBtn.innerHTML).toContain('M3.2 6.3h10.6');
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(1);

      confirmBtn.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const btn = sr && sr.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(btn && btn.getAttribute('aria-pressed') === 'false' && saved.items && saved.items.length === 0);
      });
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 80));
      shadow = getShadow(w);
      img = shadow.querySelector('.ehD-viewer-full-img');
      expect(img).not.toBeNull();
      expect(img.getAttribute('src')).toBe('blob:cache-1');
      expect(imageRequests.filter((url) => url.includes('resample-4435713-1.jpg')).length).toBe(1);
      expect(pageRequests.filter((url) => url.includes('4435713-1')).length).toBe(1);
      expect(revoked).not.toContain('blob:cache-1');
      expect(errors.filter((entry) => !entry.includes('Failed to start download'))).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('shows the page resolution in the viewer top bar across page flips and cached reopen', async () => {
    const env = setupCurrentCacheEnv({ 'viewer-image': 'resample', 'viewer-batch': 1 }, {
      pageCount: 2,
      resolutionFor(gid, n) { return n === '1' ? '1017 x 1430' : '800 x 1200'; },
    });
    const { w, errors, pageRequests } = env;
    try {
      w.eval(script);
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr && sr.querySelector('[data-current-page="1"] [data-action="open-page-viewer"]'));
      });
      getShadow(w).querySelector('[data-current-page="1"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const res = sr && sr.querySelector('.ehD-viewer-resolution');
        return !!(res && res.textContent === '1017 x 1430');
      });
      const shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-viewer-name').textContent).toBe('001.jpg');
      expect(shadow.querySelector('.ehD-viewer-resolution').previousElementSibling).toBe(shadow.querySelector('.ehD-viewer-name'));
      expect(pageRequests.filter((url) => url.includes('4436003-1')).length).toBe(1);

      shadow.querySelector('.ehD-viewer-step[data-action="viewer-next"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const res = sr && sr.querySelector('.ehD-viewer-resolution');
        return !!(res && res.textContent === '800 x 1200' && sr.querySelector('.ehD-viewer-page').textContent === '第 2 / 2 页');
      });
      expect(getShadow(w).querySelector('.ehD-viewer-name').textContent).toBe('002.jpg');

      getShadow(w).querySelector('.ehD-viewer-step[data-action="viewer-prev"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const res = sr && sr.querySelector('.ehD-viewer-resolution');
        return !!(res && res.textContent === '1017 x 1430');
      });
      expect(pageRequests.filter((url) => url.includes('4436003-1')).length).toBe(1);

      pressKey(w, 'Escape');
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));
      getShadow(w).querySelector('[data-current-page="1"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        const res = sr && sr.querySelector('.ehD-viewer-resolution');
        return !!(img && img.getAttribute('src').startsWith('blob:') && res && res.textContent === '1017 x 1430');
      });
      expect(pageRequests.filter((url) => url.includes('4436003-1')).length).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('updates the viewer resolution when switching galleries', async () => {
    const env = setupListingCacheEnv({ 'viewer-image': 'resample', 'viewer-batch': 1 }, {
      galleries: {
        '4435713': { title: 'First Gallery Title', pages: 1 },
        '4435725': { title: 'Second Gallery Title', pages: 1 },
      },
      resolutionFor(gid) { return gid === '4435713' ? '1017 x 1430' : '1600 x 2400'; },
    });
    const { w, errors } = env;
    try {
      w.eval(script);
      await waitFor(() => w.document.querySelectorAll('.ehD-view-btn').length === 2);
      w.document.querySelector('.ehD-view-btn[data-ehd-view="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const res = sr && sr.querySelector('.ehD-viewer-resolution');
        return !!(res && res.textContent === '1017 x 1430');
      });
      pressKey(w, 'ArrowDown');
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        const res = sr && sr.querySelector('.ehD-viewer-resolution');
        return !!(gallery && gallery.textContent === 'Second Gallery Title' && res && res.textContent === '1600 x 2400');
      });
      pressKey(w, 'ArrowUp');
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        const res = sr && sr.querySelector('.ehD-viewer-resolution');
        return !!(gallery && gallery.textContent === 'First Gallery Title' && res && res.textContent === '1017 x 1430');
      });
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('reuses the cached viewer image across listing and queue sources and galleries', async () => {
    const list = {
      version: 1,
      activeId: null,
      queuePaused: false,
      updatedAt: 1,
      items: [
        { gid: '4435713', token: '394ebf9d8b', url: 'https://e-hentai.org/g/4435713/394ebf9d8b/', title: 'First Gallery Title', status: 'queued', pages: 2, totalPages: 2, options: { range: '', excludedPages: [] } },
        { gid: '4435725', token: 'a529d7c71d', url: 'https://e-hentai.org/g/4435725/a529d7c71d/', title: 'Second Gallery Title', status: 'queued', pages: 2, totalPages: 2, options: { range: '', excludedPages: [] } },
      ],
    };
    const env = setupListingCacheEnv({ 'viewer-image': 'resample', 'viewer-batch': 1 }, {
      list,
      galleries: {
        '4435713': { title: 'First Gallery Title', pages: 2 },
        '4435725': { title: 'Second Gallery Title', pages: 2 },
      },
    });
    const { w, errors, pageRequests, imageRequests, revoked } = env;
    try {
      w.eval(script);
      await waitFor(() => w.document.querySelectorAll('.ehD-view-btn').length === 2);
      w.document.querySelector('.ehD-view-btn[data-ehd-view="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src') === 'blob:cache-1');
      });
      expect(imageRequests.filter((url) => url.includes('resample-4435713-1.jpg')).length).toBe(1);
      expect(pageRequests.filter((url) => url.includes('4435713-1')).length).toBe(1);
      pressKey(w, 'Escape');
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));

      if (!getShadow(w).querySelector('.ehD-panel')) {
        getShadow(w).querySelector('.ehD-launcher').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
        await waitFor(() => !!getShadow(w).querySelector('.ehD-panel'));
      }
      getShadow(w).querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => getShadow(w).querySelectorAll('.ehD-queue-item').length === 2);
      getShadow(w).querySelector('[data-action="toggle-item-detail"][data-id="4435713_394ebf9d8b"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr && sr.querySelector('.ehD-queue-detail-panel [data-action="open-page-viewer"][data-page="1"]'));
      });
      getShadow(w).querySelector('.ehD-queue-detail-panel [data-action="open-page-viewer"][data-page="1"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(gallery && gallery.textContent === 'First Gallery Title' && img && img.getAttribute('src') === 'blob:cache-1');
      });
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 80));
      expect(imageRequests.filter((url) => url.includes('resample-4435713-1.jpg')).length).toBe(1);
      expect(pageRequests.filter((url) => url.includes('4435713-1')).length).toBe(1);
      expect(revoked).not.toContain('blob:cache-1');

      pressKey(w, 'ArrowDown');
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(gallery && gallery.textContent === 'Second Gallery Title' && img && img.getAttribute('src').startsWith('blob:cache-') && img.getAttribute('src') !== 'blob:cache-1');
      });
      expect(revoked).not.toContain('blob:cache-1');
      expect(imageRequests.filter((url) => url.includes('resample-4435725-1.jpg')).length).toBe(1);

      pressKey(w, 'ArrowUp');
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(gallery && gallery.textContent === 'First Gallery Title' && img && img.getAttribute('src') === 'blob:cache-1');
      });
      expect(revoked).not.toContain('blob:cache-1');
      expect(pageRequests.filter((url) => url.includes('4435713-1')).length).toBe(1);
      expect(imageRequests.filter((url) => url.includes('resample-4435713-1.jpg')).length).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('reuses the cached viewer image across current and queue sources for the same gallery', async () => {
    const gid = '4436003';
    const list = {
      version: 1,
      activeId: null,
      queuePaused: false,
      updatedAt: 1,
      items: [
        { gid, token: '222b534d34', url: `https://e-hentai.org/g/${gid}/222b534d34/`, title: 'Current Gallery', status: 'queued', pages: 2, totalPages: 2, options: { range: '', excludedPages: [] } },
      ],
    };
    const env = setupCurrentCacheEnv({ 'viewer-image': 'resample', 'viewer-batch': 1 }, { list, title: 'Current Gallery', pageCount: 2 });
    const { w, errors, pageRequests, imageRequests, revoked } = env;
    try {
      w.eval(script);
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr && sr.querySelector('[data-current-page="1"] [data-action="open-page-viewer"]'));
      });
      getShadow(w).querySelector('[data-current-page="1"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src') === 'blob:cache-1');
      });
      expect(imageRequests.filter((url) => url.includes('resample-4436003-1.jpg')).length).toBe(1);
      expect(pageRequests.filter((url) => url.includes('4436003-1')).length).toBe(1);
      pressKey(w, 'Escape');
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));

      if (!getShadow(w).querySelector('.ehD-panel')) {
        getShadow(w).querySelector('.ehD-launcher').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
        await waitFor(() => !!getShadow(w).querySelector('.ehD-panel'));
      }
      getShadow(w).querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => getShadow(w).querySelectorAll('.ehD-queue-item').length === 1);
      getShadow(w).querySelector('[data-action="toggle-item-detail"][data-id="4436003_222b534d34"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr && sr.querySelector('.ehD-queue-detail-panel [data-action="open-page-viewer"][data-page="1"]'));
      });
      getShadow(w).querySelector('.ehD-queue-detail-panel [data-action="open-page-viewer"][data-page="1"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const gallery = sr && sr.querySelector('.ehD-viewer-gallery');
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(gallery && gallery.textContent === 'Current Gallery' && img && img.getAttribute('src') === 'blob:cache-1');
      });
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 80));
      expect(imageRequests.filter((url) => url.includes('resample-4436003-1.jpg')).length).toBe(1);
      expect(pageRequests.filter((url) => url.includes('4436003-1')).length).toBe(1);
      expect(revoked).not.toContain('blob:cache-1');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('re-attempts failed viewer images on navigation and reopen, bounds auto retries and keeps manual retry', async () => {
    let failPage2 = true;
    const env = setupCurrentCacheEnv({ 'viewer-image': 'resample', 'viewer-batch': 1 }, {
      pageCount: 2,
      onImage(url, details) {
        if (url.includes('resample-4436003-2.jpg') && failPage2) {
          setTimeout(() => details.onerror && details.onerror({ error: 'network', status: 0 }), 0);
          return { abort() {} };
        }
        return null;
      },
    });
    const { w, errors, imageRequests } = env;
    const page2Requests = () => imageRequests.filter((url) => url.includes('resample-4436003-2.jpg')).length;
    try {
      w.eval(script);
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr && sr.querySelector('[data-current-page="1"] [data-action="open-page-viewer"]'));
      });
      getShadow(w).querySelector('[data-current-page="1"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src').startsWith('blob:'));
      });
      await waitFor(() => page2Requests() === 3);
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));

      pressKey(w, 'Escape');
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));
      getShadow(w).querySelector('[data-current-page="2"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const status = sr && sr.querySelector('.ehD-viewer-full-status--error');
        return !!(status && status.textContent.includes('缩放图加载失败：网络错误'));
      });
      expect(page2Requests()).toBe(6);

      pressKey(w, 'Escape');
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));
      getShadow(w).querySelector('[data-current-page="2"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const status = sr && sr.querySelector('.ehD-viewer-full-status--error');
        return !!(status && status.textContent.includes('缩放图加载失败：网络错误'));
      });
      expect(page2Requests()).toBe(9);

      pressKey(w, 'Escape');
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));
      getShadow(w).querySelector('[data-current-page="2"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const status = sr && sr.querySelector('.ehD-viewer-full-status--error');
        return !!(status && status.textContent.includes('缩放图加载失败：网络错误'));
      });
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 120));
      expect(page2Requests()).toBe(9);

      failPage2 = false;
      getShadow(w).querySelector('.ehD-viewer-full-status--error [data-action="viewer-full-retry"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src').startsWith('blob:'));
      });
      expect(page2Requests()).toBe(10);
      expect(getShadow(w).querySelector('.ehD-viewer-full-status')).toBeNull();
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  }, 15000);

  it('falls back to the resampled image with a badge when the original fails with a network error', async () => {
    const env = setupCurrentCacheEnv({ 'viewer-image': 'full', 'viewer-batch': 1 }, {
      pageCount: 1,
      onImage(url, details) {
        if (url.includes('fullimg.php')) {
          setTimeout(() => details.onerror && details.onerror({ error: 'network', status: 0 }), 0);
          return { abort() {} };
        }
        return null;
      },
    });
    const { w, errors, imageRequests } = env;
    try {
      w.eval(script);
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr && sr.querySelector('[data-current-page="1"] [data-action="open-page-viewer"]'));
      });
      getShadow(w).querySelector('[data-current-page="1"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const sr = getShadow(w);
        const img = sr && sr.querySelector('.ehD-viewer-full-img');
        return !!(img && img.getAttribute('src').startsWith('blob:'));
      });
      const shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-viewer-fallback-badge').textContent).toBe('已回退为缩放图');
      expect(imageRequests.filter((url) => url.includes('fullimg.php')).length).toBe(3);
      expect(imageRequests.filter((url) => url.includes('resample-4436003-1.jpg')).length).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  }, 10000);

  it('bounds concurrent viewer image loads in continuous mode and loads every visible page', async () => {
    let activeImages = 0;
    let peakImages = 0;
    const env = setupCurrentCacheEnv({ 'viewer-image': 'resample', 'viewer-batch': 1, 'viewer-reading': 'continuous' }, {
      pageCount: 6,
      onImage(url, details) {
        activeImages++;
        if (activeImages > peakImages) peakImages = activeImages;
        const timer = setTimeout(() => {
          activeImages = Math.max(0, activeImages - 1);
          if (typeof details.onload === 'function') details.onload({
            status: 200,
            response: new Uint8Array([1, 2, 3]).buffer,
            responseHeaders: 'content-type: image/jpeg',
            finalUrl: url,
          });
        }, 25);
        return { abort() { clearTimeout(timer); activeImages = Math.max(0, activeImages - 1); } };
      },
    });
    const { w, errors, imageRequests } = env;
    Object.defineProperty(w.HTMLElement.prototype, 'clientHeight', {
      configurable: true,
      get() { return this.classList && this.classList.contains('ehD-viewer-flow') ? 600 : 0; },
    });
    Object.defineProperty(w.HTMLElement.prototype, 'offsetTop', {
      configurable: true,
      get() {
        const page = Number(this.getAttribute && this.getAttribute('data-flow-page'));
        return page ? (page - 1) * 300 : 0;
      },
    });
    Object.defineProperty(w.HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get() { return this.classList && this.classList.contains('ehD-viewer-flow-page') ? 300 : 0; },
    });
    try {
      w.eval(script);
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr && sr.querySelector('[data-current-page="1"] [data-action="open-page-viewer"]'));
      });
      getShadow(w).querySelector('[data-current-page="1"] [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => ['1', '2', '3', '4'].every((n) => imageRequests.some((url) => url.includes(`resample-4436003-${n}.jpg`))));
      expect(peakImages).toBeLessThanOrEqual(3);
      expect(peakImages).toBeGreaterThanOrEqual(2);
      await waitFor(() => {
        const sr = getShadow(w);
        return !!(sr && sr.querySelectorAll('.ehD-viewer-flow-page.is-mounted img.ehD-viewer-flow-img').length >= 4);
      });
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 80));
      for (const n of ['1', '2', '3', '4']) {
        expect(imageRequests.filter((url) => url.includes(`resample-4436003-${n}.jpg`)).length).toBe(1);
      }
      expect(imageRequests.filter((url) => url.includes('resample-4436003-5.jpg')).length).toBe(0);
      await waitFor(() => {
        const sr = getShadow(w);
        const res = sr && sr.querySelector('.ehD-viewer-resolution');
        return !!(res && res.textContent === '1000 x 1500');
      });
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  }, 10000);
});

describe('built userscript download-image cost smoke test', () => {
  function expectedCost(pages, sizeKB, posted, forceResized) {
    return estimateCost({ pages, sizeKB, posted, resolutionSetting: { resolution: 0 }, forceResized }).cost;
  }

  it('updates gallery and queue cost estimates when download-image changes', async () => {
    const originalCost = expectedCost(25, 12.34 * 1024, '2026-12-01 12:34', false);
    const resampleCost = expectedCost(25, 12.34 * 1024, '2026-12-01 12:34', true);
    expect(resampleCost).toBe(25);
    expect(originalCost).not.toBe(resampleCost);
    const { w, errors } = createWindow(galleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    const stored = {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({ 'download-image': 'original' }) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      if (details.url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
      }
      return { abort() {} };
    };
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-panel'));
      let shadow = getShadow(w);
      const chipCost = () => {
        const cost = shadow.querySelector('.ehD-gallery-meta .ehD-meta-cost');
        return cost ? cost.textContent : '';
      };
      expect(chipCost()).toContain(`预计成本: ${originalCost}`);
      shadow.querySelector('[data-action="collect-current"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-download-list']).items.length === 1);
      shadow.querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!shadow.querySelector('.ehD-queue-cost'));
      expect(shadow.querySelector('.ehD-queue-cost').textContent).toContain(`预计成本: ${originalCost}`);
      shadow.querySelector('[data-action="tab"][data-tab="settings"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      shadow.querySelector('[data-action="set-download-image"][data-value="resample"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-setting'])['download-image'] === 'resample');
      shadow.querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const cost = getShadow(w).querySelector('.ehD-queue-cost');
        return !!(cost && cost.textContent.includes(`预计成本: ${resampleCost}`));
      });
      shadow.querySelector('[data-action="tab"][data-tab="current"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const cost = getShadow(w).querySelector('.ehD-gallery-meta .ehD-meta-cost');
        return !!(cost && cost.textContent.includes(`预计成本: ${resampleCost}`));
      });
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('updates listing cost estimates when download-image changes', async () => {
    const resampleCost15 = expectedCost(15, 0, undefined, true);
    const originalCost15 = expectedCost(15, 0, undefined, false);
    expect(resampleCost15).toBe(15);
    expect(originalCost15).not.toBe(resampleCost15);
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({ 'download-image': 'resample' }) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = () => ({ abort() {} });
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-pick-list'));
      let shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-pick-list').textContent).toContain(`预计成本: ${resampleCost15}`);
      shadow.querySelector('[data-action="tab"][data-tab="settings"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      shadow.querySelector('[data-action="set-download-image"][data-value="original"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-setting'])['download-image'] === 'original');
      shadow.querySelector('[data-action="tab"][data-tab="current"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const list = getShadow(w).querySelector('.ehD-pick-list');
        return !!(list && list.textContent.includes(`预计成本: ${originalCost15}`));
      });
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});

describe('built userscript selected page range cost smoke test', () => {
  function fmt(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  it('scales gallery, queue, split-detail and list costs to the selected page range', async () => {
    const pageCount = 52;
    const { w, errors } = createWindow(listingGalleryHtml('Range Cost Gallery', pageCount), 'https://e-hentai.org/g/12345/abcdef0123/');
    const stored = {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.24' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      if (details.url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
      }
      return { abort() {} };
    };
    const fullCost = estimateCost({ pages: pageCount, resolutionSetting: { resolution: 0 }, forceResized: true }).cost;
    const rangeCost = estimateCost({ pages: pageCount, selectedPages: pageCount - 8, totalPages: pageCount, resolutionSetting: { resolution: 0 }, forceResized: true }).cost;
    expect(fullCost).toBe(52);
    expect(rangeCost).toBe(44);
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-panel'));
      let shadow = getShadow(w);
      const chipCost = () => {
        const cost = shadow.querySelector('.ehD-gallery-meta .ehD-meta-cost');
        return cost ? cost.textContent : '';
      };
      expect(chipCost()).toContain('预计成本: ' + fullCost);

      const rangeInput = shadow.querySelector('[data-option="range"]');
      rangeInput.value = '9-';
      rangeInput.dispatchEvent(new w.Event('input', { bubbles: true }));
      await waitFor(() => chipCost().includes('预计成本: ' + rangeCost));

      shadow.querySelector('[data-action="collect-current"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 1);
      });
      expect(JSON.parse(stored['ehD-download-list']).items[0].options.range).toBe('9-');

      shadow.querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!shadow.querySelector('.ehD-queue-cost'));
      expect(shadow.querySelector('.ehD-queue-cost').textContent).toContain('预计成本: ' + rangeCost);
      expect(shadow.querySelector('.ehD-list-head .ehD-helper .ehD-chip--accent').textContent).toContain('预计成本: ' + fmt(rangeCost));

      shadow.querySelector('[data-action="toggle-item-detail"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!shadow.querySelector('.ehD-queue-detail-panel .ehD-split-detail'));
      expect(shadow.querySelector('.ehD-queue-detail-panel .ehD-queue-cost')).toBeNull();
      expect(shadow.querySelector('.ehD-queue-cost').textContent).toContain('预计成本: ' + rangeCost);

      const splitRange = shadow.querySelector('[data-split-range]');
      splitRange.value = '';
      splitRange.dispatchEvent(new w.Event('input', { bubbles: true }));
      shadow.querySelector('[data-action="split-apply-range"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => JSON.parse(stored['ehD-download-list']).items[0].options.range === '');
      await waitFor(() => {
        const cost = getShadow(w).querySelector('.ehD-queue-cost');
        return !!(cost && cost.textContent.includes('预计成本: ' + fullCost));
      });
      shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-queue-detail-panel .ehD-queue-cost')).toBeNull();
      expect(shadow.querySelector('.ehD-queue-cost').textContent).toContain('预计成本: ' + fullCost);
      expect(shadow.querySelector('.ehD-list-head .ehD-helper .ehD-chip--accent').textContent).toContain('预计成本: ' + fmt(fullCost));

      shadow.querySelector('[data-action="tab"][data-tab="current"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const cost = getShadow(w).querySelector('.ehD-gallery-meta .ehD-meta-cost');
        return !!(cost && cost.textContent.includes('预计成本: ' + fullCost));
      });
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});

describe('built userscript queue selected page count smoke test', () => {
  it('shows the selected page count and inline cost for a ranged queue item', async () => {
    const pageCount = 27;
    const { w, errors } = createWindow(listingGalleryHtml('Queue Range Pages', pageCount), 'https://e-hentai.org/g/12345/abcdef0123/');
    const stored = {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.24' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      if (details.url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
      }
      return { abort() {} };
    };
    const rangeCost = estimateCost({ pages: pageCount, selectedPages: 14, totalPages: pageCount, resolutionSetting: { resolution: 0 }, forceResized: true }).cost;
    const fullCost = estimateCost({ pages: pageCount, resolutionSetting: { resolution: 0 }, forceResized: true }).cost;
    expect(rangeCost).not.toBe(fullCost);
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-panel'));
      let shadow = getShadow(w);
      const chipCost = () => {
        const cost = shadow.querySelector('.ehD-gallery-meta .ehD-meta-cost');
        return cost ? cost.textContent : '';
      };
      const rangeInput = shadow.querySelector('[data-option="range"]');
      rangeInput.value = '7-20';
      rangeInput.dispatchEvent(new w.Event('input', { bubbles: true }));
      await waitFor(() => chipCost().includes('预计成本: ' + rangeCost));
      shadow.querySelector('[data-action="collect-current"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 1);
      });
      expect(JSON.parse(stored['ehD-download-list']).items[0].options.range).toBe('7-20');
      expect(shadow.querySelector('.ehD-gallery-meta').textContent).toBe('Doujinshi · 27 页 · 筛选14页 · 预计成本: ' + rangeCost);
      shadow.querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!shadow.querySelector('.ehD-queue-cost'));
      const item = shadow.querySelector('.ehD-queue-item');
      expect(item.querySelector('.ehD-queue-meta').textContent).toBe('Doujinshi · 27 页');
      expect(item.querySelector('.ehD-queue-detail').textContent).toBe('筛选14 页');
      const status = item.querySelector('.ehD-queue-status');
      const cost = item.querySelector('.ehD-queue-cost');
      expect(cost.parentElement).toBe(status);
      expect(cost.textContent).toBe('预计成本: ' + rangeCost);
      expect(Array.from(status.children).map((el) => el.className.split(' ')[0])).toEqual(['ehD-state-pill', 'ehD-queue-meta', 'ehD-queue-sep', 'ehD-queue-detail', 'ehD-queue-sep', 'ehD-queue-cost']);
      expect(status.querySelector('.ehD-state-pill').textContent).toBe('等待中');
      expect(status.textContent).toBe('等待中 Doujinshi · 27 页 · 筛选14 页 · 预计成本: ' + rangeCost);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});

describe('built userscript listing page count smoke test', () => {
  it('shows page count and cost from the listing row without opening the gallery detail', async () => {
    const exhentaiListingHtml = `<!DOCTYPE html><html><head><title>Front Page</title></head><body>
<div id="nb"><a href="https://exhentai.org/uconfig.php">Settings</a></div>
<div class="ido"><div></div><div class="itg gld">
<div class="gl1t">
<a href="https://exhentai.org/g/4436004/3e11107b4c/"><div class="gl4t glname glink">ExHentai Thumbnail Title</div></a>
<div class="gl3t" style="height:340px;width:250px"><a href="https://exhentai.org/g/4436004/3e11107b4c/"><img alt="ExHentai Thumbnail Title" title="ExHentai Thumbnail Title" src="https://ehgt.org/w/02/909/82989-qc1vwvk1.webp" /></a></div>
<div class="gl5t"><div><div class="cs ct9">Non-H</div><div id="posted_4436004">2026-12-27 14:28</div></div><div><div class="ir"></div><div>52 pages · 1.2 GiB</div><div class="gldown"></div></div></div>
</div>
</div></div>
</body></html>`;
    const { w, errors } = createWindow(exhentaiListingHtml, 'https://exhentai.org/');
    const stored = {};
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = () => ({ abort() {} });
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-pick-list'));
      const meta = getShadow(w).querySelector('.ehD-pick-item[data-gid="4436004"] .ehD-pick-meta');
      expect(meta).not.toBeNull();
      expect(meta.textContent).toContain('52 页');
      expect(meta.textContent).toContain('预计成本:');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});

describe('built userscript split range sync smoke test', () => {
  function mockGalleryRequests(w, stored, pagesByGid) {
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
      }
      else if (url.includes('/g/')) {
        const match = url.match(/\/g\/(\d+)\//);
        const gid = match ? match[1] : '';
        const html = pagesByGid[gid] || '';
        if (html) setTimeout(() => details.onload && details.onload({ status: 200, responseText: html, finalUrl: url }), 0);
      }
      return { abort() {} };
    };
  }

  function applyRange(w, text) {
    const shadow = getShadow(w);
    const input = shadow.querySelector('[data-split-range]');
    input.value = text;
    input.dispatchEvent(new w.Event('input', { bubbles: true }));
    shadow.querySelector('[data-action="split-apply-range"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  }

  function checkedCount(w) {
    return getShadow(w).querySelectorAll('.ehD-split-page:not(.is-excluded)').length;
  }

  function rangeError(w) {
    const el = getShadow(w).querySelector('.ehD-split-error');
    return el ? el.textContent : '';
  }

  it('applies open-ended and exclusion ranges in queue inline detail and flags empty ranges', async () => {
    const list = {
      version: 1,
      activeId: null,
      queuePaused: false,
      updatedAt: 1,
      items: [
        { gid: '4435713', token: '394ebf9d8b', url: 'https://e-hentai.org/g/4435713/394ebf9d8b/', title: 'First Gallery Title', status: 'queued', pages: null, totalPages: 0, options: { range: '', excludedPages: [] } },
      ],
    };
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = { 'ehD-download-list': JSON.stringify(list) };
    mockGalleryRequests(w, stored, { '4435713': listingGalleryHtml('First Gallery Title', 15) });
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-pick-list'));
      let shadow = getShadow(w);
      shadow.querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!getShadow(w).querySelector('.ehD-queue-item'));
      shadow = getShadow(w);
      shadow.querySelector('[data-action="toggle-item-detail"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => getShadow(w).querySelectorAll('.ehD-split-page').length === 15);
      expect(checkedCount(w)).toBe(15);

      applyRange(w, '2-');
      await waitFor(() => JSON.parse(stored['ehD-download-list']).items[0].options.range === '2-');
      expect(checkedCount(w)).toBe(14);
      expect(getShadow(w).querySelector('[data-split-range]').value).toBe('2-');

      applyRange(w, '9-');
      await waitFor(() => JSON.parse(stored['ehD-download-list']).items[0].options.range === '9-');
      expect(checkedCount(w)).toBe(7);

      applyRange(w, '!1');
      await waitFor(() => JSON.parse(stored['ehD-download-list']).items[0].options.range === '!1');
      expect(checkedCount(w)).toBe(14);

      applyRange(w, '99-');
      await waitFor(() => rangeError(w).includes('未选择任何图片'));
      expect(JSON.parse(stored['ehD-download-list']).items[0].options.range).toBe('!1');
      expect(checkedCount(w)).toBe(14);
      expect(getShadow(w).querySelector('[data-split-range]').value).toBe('99-');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('adds a listing gallery to the download list when applying a range and updates it on later applies', async () => {
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = {};
    mockGalleryRequests(w, stored, { '4435713': listingGalleryHtml('First Gallery Title', 15) });
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-pick-list'));
      let shadow = getShadow(w);
      shadow.querySelector('[data-action="toggle-listing-detail"][data-gid="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => getShadow(w).querySelectorAll('.ehD-split-page').length === 15);
      expect(checkedCount(w)).toBe(15);

      applyRange(w, '2-');
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 1 && saved.items[0].options.range === '2-');
      });
      expect(JSON.parse(stored['ehD-download-list']).items[0].gid).toBe('4435713');
      expect(checkedCount(w)).toBe(14);
      expect(getShadow(w).querySelector('[data-split-range]').value).toBe('2-');

      applyRange(w, '9-');
      await waitFor(() => JSON.parse(stored['ehD-download-list']).items[0].options.range === '9-');
      expect(checkedCount(w)).toBe(7);

      applyRange(w, '!1');
      await waitFor(() => JSON.parse(stored['ehD-download-list']).items[0].options.range === '!1');
      expect(checkedCount(w)).toBe(14);

      applyRange(w, '99-');
      await waitFor(() => rangeError(w).includes('未选择任何图片'));
      expect(JSON.parse(stored['ehD-download-list']).items[0].options.range).toBe('!1');
      expect(checkedCount(w)).toBe(14);
      expect(getShadow(w).querySelector('[data-split-range]').value).toBe('99-');

      const clickEl = (selector) => {
        const el = getShadow(w).querySelector(selector);
        if (!el) throw new Error('missing ' + selector);
        el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      };
      clickEl('[data-action="tab"][data-tab="settings"]');
      clickEl('[data-action="settings-tab"][data-subtab="log"]');
      const logTexts = Array.from(getShadow(w).querySelectorAll('.ehD-log-body .ehD-log-text')).map((el) => el.textContent);
      expect(logTexts).toContain('加入下载清单：First Gallery Title（页码范围：2-）');
      expect(logTexts.filter((text) => text.startsWith('加入下载清单：First Gallery Title'))).toHaveLength(1);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});

describe('built userscript translation-proof smoke test', () => {
  function setupGM(w, stored) {
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = () => ({ abort() {} });
  }

  it('reads translated listing page counts and mounts when the listing DOM arrives late', async () => {
    const { w, errors } = createWindow('<!DOCTYPE html><html><head><title>Front Page</title></head><body><div id="nb"><a href="https://exhentai.org/uconfig.php">Settings</a></div></body></html>', 'https://exhentai.org/');
    const stored = {};
    setupGM(w, stored);
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && !!getShadow(w).querySelector('.ehD-panel'));
      expect(w.document.querySelectorAll('.ehD-add-btn').length).toBe(0);

      const container = w.document.createElement('div');
      container.className = 'ido';
      container.innerHTML = `<div class="itg gld">
<div class="gl1t">
<a href="https://exhentai.org/g/4436004/3e11107b4c/"><div class="gl4t glname glink">Translated Listing Title</div></a>
<div class="gl3t" style="height:340px;width:250px"><a href="https://exhentai.org/g/4436004/3e11107b4c/"><img alt="Translated Listing Title" title="Translated Listing Title" src="https://ehgt.org/w/02/909/82989-qc1vwvk1.webp" /></a></div>
<div class="gl5t"><div><div class="cs ct9">Non-H</div><div id="posted_4436004">2026-12-27 14:28</div></div><div><div class="ir"></div><div>52 页 · 1.2 GiB</div><div class="gldown"></div></div></div>
</div>
</div>`;
      w.document.body.appendChild(container);

      await waitFor(() => w.document.querySelectorAll('.ehD-add-btn').length === 1 && !!getShadow(w).querySelector('.ehD-pick-list'));
      const shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-pick-list').textContent).toContain('Translated Listing Title');
      expect(shadow.querySelector('.ehD-pick-list').textContent).toContain('Non-H · 52 页');
      expect(shadow.querySelector('.ehD-pick-list').textContent).toContain('预计成本:');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('parses translated gallery detail labels and page titles', async () => {
    const translatedGalleryHtml = `<!DOCTYPE html><html><head><title>Translated Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gdd"><table>
<tr><td class="gdt1">文件大小：</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">页数：</td><td class="gdt2">3 页</td></tr>
</table></div>
<div class="gpc">1 - 3，共 3 张图像</div>
<h1 id="gn">Translated Gallery</h1>
<div id="gdt">
<a href="https://e-hentai.org/s/a1/12345-1"><div title="第 1 页: 001.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/s.webp) 0 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/a2/12345-2"><div title="第 2 页: 002.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/s.webp) -200px 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/a3/12345-3"><div title="第 3 页: 003.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/s.webp) -400px 0 no-repeat"></div></a>
</div>
</body></html>`;
    const { w, errors } = createWindow(translatedGalleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    const stored = {};
    setupGM(w, stored);
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && getShadow(w).querySelectorAll('.ehD-current-page').length === 3);
      const shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-gallery-title').textContent).toBe('Translated Gallery');
      expect(shadow.querySelector('.ehD-split-page-name').textContent).toBe('001.jpg');

      shadow.querySelector('[data-action="collect-current"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 1);
      });
      const item = JSON.parse(stored['ehD-download-list']).items[0];
      expect(item.pages).toBe(3);
      expect(item.sizeKB).toBeCloseTo((12.34 + 0.01) * 1024);
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});


describe('built userscript add-state and detail dedupe smoke test', () => {
  function doneItem(overrides = {}) {
    return {
      id: '4435713_394ebf9d8b',
      gid: '4435713',
      token: '394ebf9d8b',
      url: 'https://e-hentai.org/g/4435713/394ebf9d8b/',
      host: 'e-hentai.org',
      title: 'First Gallery Title',
      subtitle: '',
      category: 'Doujinshi',
      uploader: 'Temporaling',
      pages: 15,
      totalPages: 15,
      thumb: 'https://ehgt.org/t/thumb1.jpg',
      sizeKB: 1024,
      posted: '2026-12-27 14:28',
      addedAt: 1767000000000,
      status: 'done',
      progress: 100,
      downloaded: 15,
      failed: 0,
      selectedPages: 15,
      sizeMB: 86.2,
      speed: '',
      error: '',
      startedAt: 1767000000000,
      finishedAt: 1767000060000,
      options: { range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [] },
      ...overrides,
    };
  }

  function setupEnv(w, stored, onRequest) {
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      if (onRequest) return onRequest(details);
      return { abort() {} };
    };
  }

  it('shows downloaded state on listing buttons, listing rows, viewer header and queue rows for done items', async () => {
    const list = { version: 1, activeId: null, queuePaused: false, updatedAt: 1, items: [doneItem()] };
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = { 'ehD-download-list': JSON.stringify(list) };
    setupEnv(w, stored, (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/g/4435713/')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: listingGalleryHtml('First Gallery Title', 2), finalUrl: url }), 0);
      }
      return { abort() {} };
    });
    try {
      w.eval(script);
      await waitFor(() => w.document.querySelectorAll('.ehD-add-btn').length === 2 && !!getShadow(w) && !!getShadow(w).querySelector('.ehD-pick-list'));
      const doneAdd = w.document.querySelector('.ehD-add-btn[data-ehd-add="4435713"]');
      expect(doneAdd.getAttribute('data-add-state')).toBe('done');
      expect(doneAdd.getAttribute('aria-pressed')).toBe('true');
      expect(doneAdd.getAttribute('aria-label')).toBe('已下载');
      expect(doneAdd.getAttribute('title')).toBe('已下载');
      expect(doneAdd.innerHTML).toContain('m5 12 5 5L20 7');
      expect(doneAdd.innerHTML).not.toContain('M12 3v12');
      const noneAdd = w.document.querySelector('.ehD-add-btn[data-ehd-add="4435725"]');
      expect(noneAdd.getAttribute('data-add-state')).toBe('none');
      expect(noneAdd.getAttribute('aria-pressed')).toBe('false');
      expect(noneAdd.getAttribute('aria-label')).toBe('加入清单');
      expect(noneAdd.innerHTML).toContain('M12 5v14M5 12h14');

      const shadow = getShadow(w);
      const doneToggle = shadow.querySelector('.ehD-add-toggle[data-gid="4435713"]');
      expect(doneToggle.getAttribute('data-add-state')).toBe('done');
      expect(doneToggle.getAttribute('aria-label')).toBe('已下载');
      expect(doneToggle.innerHTML).toContain('m5 12 5 5L20 7');
      const noneToggle = shadow.querySelector('.ehD-add-toggle[data-gid="4435725"]');
      expect(noneToggle.getAttribute('data-add-state')).toBe('none');
      expect(noneToggle.getAttribute('aria-label')).toBe('加入清单');

      shadow.querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!getShadow(w).querySelector('.ehD-queue-item[data-item-id="4435713_394ebf9d8b"]'));
      let row = getShadow(w).querySelector('.ehD-queue-item[data-item-id="4435713_394ebf9d8b"]');
      const pill = row.querySelector('.ehD-state-pill');
      expect(pill.textContent).toBe('已下载');
      expect(pill.className).toContain('ehD-state-pill--success');
      expect(pill.className).toContain('ehD-state-pill--done');
      expect(pill.innerHTML).toContain('m5 12 5 5L20 7');
      expect(row.querySelector('.ehD-queue-output')).toBeNull();
      expect(row.querySelector('.ehD-split-title')).toBeNull();

      row.querySelector('[data-action="toggle-item-detail"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const detail = getShadow(w).querySelector('.ehD-queue-item[data-item-id="4435713_394ebf9d8b"] .ehD-queue-detail-panel .ehD-split-detail');
        return !!(detail && detail.querySelector('.ehD-queue-output'));
      });
      row = getShadow(w).querySelector('.ehD-queue-item[data-item-id="4435713_394ebf9d8b"]');
      const detail = row.querySelector('.ehD-queue-detail-panel .ehD-split-detail');
      expect(detail.querySelector('.ehD-queue-output').textContent).toContain('First Gallery Title');
      expect(detail.querySelector('.ehD-split-title')).toBeNull();
      expect(detail.querySelector('.ehD-split-head')).toBeNull();
      expect(detail.querySelector('.ehD-split-count')).toBeNull();
      expect(row.querySelector('.ehD-queue-body > .ehD-queue-output')).toBeNull();

      w.document.querySelector('.ehD-view-btn[data-ehd-view="4435713"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!getShadow(w).querySelector('.ehD-viewer-add'));
      const viewerAdd = getShadow(w).querySelector('.ehD-viewer-add');
      expect(viewerAdd.getAttribute('data-add-state')).toBe('done');
      expect(viewerAdd.getAttribute('aria-pressed')).toBe('true');
      expect(viewerAdd.getAttribute('aria-label')).toBe('已下载');
      expect(viewerAdd.getAttribute('title')).toBe('已下载');
      expect(viewerAdd.innerHTML).toContain('m5 12 5 5L20 7');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('shows the downloaded collect button on /g/ pages and keeps the queue detail output', async () => {
    const list = { version: 1, activeId: null, queuePaused: false, updatedAt: 1, items: [doneItem({ gid: '12345', token: 'abcdef0123', id: '12345_abcdef0123', url: 'https://e-hentai.org/g/12345/abcdef0123/', title: 'Sample Gallery Title', pages: 15, totalPages: 15 })] };
    const { w, errors } = createWindow(galleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    const stored = { 'ehD-download-list': JSON.stringify(list) };
    setupEnv(w, stored, (details) => {
      if (details.url && details.url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
      }
      return { abort() {} };
    });
    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        const btn = shadow && shadow.querySelector('.ehD-collect-btn');
        return !!(btn && btn.getAttribute('data-add-state') === 'done');
      });
      const shadow = getShadow(w);
      const collect = shadow.querySelector('.ehD-collect-btn');
      expect(collect.getAttribute('aria-pressed')).toBe('true');
      expect(collect.textContent).toBe('已下载');
      expect(collect.innerHTML).toContain('m5 12 5 5L20 7');
      expect(shadow.querySelector('.ehD-task-well .ehD-state-pill--success').textContent).toBe('已完成');

      collect.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const btn = getShadow(w).querySelector('.ehD-collect-btn');
        return !!(btn && btn.getAttribute('data-add-state') === 'confirm');
      });
      const confirmBtn = shadow.querySelector('.ehD-collect-btn');
      expect(confirmBtn.getAttribute('aria-pressed')).toBe('true');
      expect(confirmBtn.textContent).toBe('确认移除？');
      expect(confirmBtn.getAttribute('aria-label')).toBe('确认移除？');
      expect(confirmBtn.getAttribute('title')).toBe('确认移除？');
      expect(confirmBtn.innerHTML).toContain('M3.2 6.3h10.6');
      expect(confirmBtn.innerHTML).toContain('M15.9 5.4');
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(1);

      shadow.querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!getShadow(w).querySelector('.ehD-queue-item[data-item-id="12345_abcdef0123"]'));
      const row = getShadow(w).querySelector('.ehD-queue-item[data-item-id="12345_abcdef0123"]');
      expect(row.querySelector('.ehD-state-pill').textContent).toBe('已下载');
      expect(row.querySelector('.ehD-state-pill').className).toContain('ehD-state-pill--done');
      expect(row.querySelector('.ehD-queue-output')).toBeNull();
      row.querySelector('[data-action="toggle-item-detail"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const detail = getShadow(w).querySelector('.ehD-queue-item[data-item-id="12345_abcdef0123"] .ehD-queue-detail-panel .ehD-split-detail');
        return !!(detail && detail.querySelector('.ehD-queue-output'));
      });
      const detail = getShadow(w).querySelector('.ehD-queue-item[data-item-id="12345_abcdef0123"] .ehD-queue-detail-panel .ehD-split-detail');
      expect(detail.querySelector('.ehD-queue-output').textContent).toContain('Sample Gallery Title');
      expect(detail.querySelector('.ehD-split-title')).toBeNull();

      shadow.querySelector('[data-action="tab"][data-tab="current"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const btn = getShadow(w).querySelector('.ehD-collect-btn');
        return !!(btn && btn.getAttribute('data-add-state') === 'done');
      });
      getShadow(w).querySelector('.ehD-collect-btn').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const btn = getShadow(w).querySelector('.ehD-collect-btn');
        return !!(btn && btn.getAttribute('data-add-state') === 'confirm');
      });
      getShadow(w).querySelector('.ehD-collect-btn').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const btn = getShadow(w).querySelector('.ehD-collect-btn');
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(btn && btn.getAttribute('data-add-state') === 'none' && saved.items && saved.items.length === 0);
      });
      const removedBtn = getShadow(w).querySelector('.ehD-collect-btn');
      expect(removedBtn.textContent).toBe('加入清单');
      expect(removedBtn.getAttribute('aria-pressed')).toBeNull();
      expect(removedBtn.innerHTML).toContain('M12 5v14M5 12h14');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});

describe('built userscript three-step add-control smoke test', () => {
  const viewerGalleryHtml = `<!DOCTYPE html><html><head><title>Sample Gallery Title</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">2 pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div class="gpc">Showing 1 - 2 of 2 images</div>
<h1 id="gn">Sample Gallery Title</h1>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="gdt">
<a href="https://e-hentai.org/s/a1/12345-1"><div title="Page 1: 001.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/s.webp) 0 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/a2/12345-2"><div title="Page 2: 002.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/s.webp) -200px 0 no-repeat"></div></a>
</div>
</body></html>`;

  function seedItem(overrides = {}) {
    return {
      id: '4435713_394ebf9d8b',
      gid: '4435713',
      token: '394ebf9d8b',
      url: 'https://e-hentai.org/g/4435713/394ebf9d8b/',
      host: 'e-hentai.org',
      title: 'First Gallery Title',
      subtitle: '',
      category: 'Doujinshi',
      uploader: 'Temporaling',
      pages: 15,
      totalPages: 15,
      thumb: '',
      addedAt: 1,
      status: 'queued',
      progress: 0,
      downloaded: 0,
      failed: 0,
      sizeMB: 0,
      speed: '',
      error: '',
      startedAt: 0,
      finishedAt: 0,
      options: { range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [] },
      ...overrides,
    };
  }

  function setupGM(w, stored) {
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
  }

  it('cycles listing rows through add, jump-to-list, confirm and remove with the built script', async () => {
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = {};
    setupGM(w, stored);
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.</body></html>' }), 0);
      }
      return { abort() {} };
    };
    try {
      w.eval(script);
      await waitFor(() => !!getShadow(w) && getShadow(w).querySelectorAll('.ehD-add-toggle').length === 2);
      const toggle = () => getShadow(w).querySelector('.ehD-add-toggle[data-gid="4435713"]');
      expect(toggle().getAttribute('data-add-state')).toBe('none');

      toggle().dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        const btn = toggle();
        return !!(saved.items && saved.items.length === 1 && btn && btn.getAttribute('data-add-state') === 'added');
      });
      expect(JSON.parse(stored['ehD-download-list']).items[0].gid).toBe('4435713');
      expect(toggle().innerHTML).toContain('M12 3v12');

      toggle().dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => getShadow(w).querySelector('.ehD-tab[data-tab="list"]').getAttribute('aria-selected') === 'true');
      const toasts = Array.from(getShadow(w).querySelectorAll('.ehD-toast')).map((el) => el.textContent);
      expect(toasts).toContain('已在清单中：First Gallery Title');
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(1);

      getShadow(w).querySelector('[data-action="tab"][data-tab="current"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!toggle());
      expect(toggle().getAttribute('data-add-state')).toBe('added');
      toggle().dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => toggle().getAttribute('data-add-state') === 'confirm');
      expect(toggle().getAttribute('aria-pressed')).toBe('true');
      expect(toggle().getAttribute('aria-label')).toBe('确认移除？');
      expect(toggle().getAttribute('title')).toBe('确认移除？');
      expect(toggle().innerHTML).toContain('M3.2 6.3h10.6');
      expect(toggle().innerHTML).toContain('M15.9 5.4');
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(1);

      toggle().dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 0 && toggle().getAttribute('data-add-state') === 'none');
      });
      expect(toggle().innerHTML).toContain('M12 5v14M5 12h14');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('starts the download on the second viewer click and removes after the confirm click', async () => {
    const queued = seedItem({ gid: '12345', token: 'abcdef0123', id: '12345_abcdef0123', url: 'https://e-hentai.org/g/12345/abcdef0123/', title: 'Sample Gallery Title', pages: 2, totalPages: 2 });
    const { w, errors } = createWindow(viewerGalleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    const stored = { 'ehD-download-list': JSON.stringify({ version: 1, activeId: null, queuePaused: false, updatedAt: 1, items: [queued] }) };
    setupGM(w, stored);
    class FailingXHR {
      constructor() {
        this.status = 0;
        this.responseText = '';
        this.timeout = 0;
        this.onload = null;
        this.onerror = null;
        this.ontimeout = null;
        this.onabort = null;
      }
      open(method, url) { this.url = url; }
      setRequestHeader() {}
      send() {
        setTimeout(() => {
          if (typeof this.onerror === 'function') this.onerror();
        }, 0);
      }
      abort() {
        if (typeof this.onabort === 'function') this.onabort();
      }
    }
    w.XMLHttpRequest = FailingXHR;
    let galleryFetches = 0;
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.</body></html>' }), 0);
      }
      else if (url.includes('/g/12345/')) {
        galleryFetches++;
        setTimeout(() => {
          if (typeof details.onerror === 'function') details.onerror({ error: 'network' });
        }, 0);
      }
      return { abort() {} };
    };
    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        const btn = shadow && shadow.querySelector('.ehD-collect-btn');
        return !!(btn && btn.getAttribute('data-add-state') === 'added' && shadow.querySelector('.ehD-current-page [data-action="open-page-viewer"]'));
      });
      getShadow(w).querySelector('.ehD-current-page [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!getShadow(w).querySelector('.ehD-viewer-add'));
      const viewerAdd = () => getShadow(w).querySelector('.ehD-viewer-add');
      expect(viewerAdd().getAttribute('data-add-state')).toBe('added');
      const fetchesBeforeStart = galleryFetches;

      viewerAdd().dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 1 && saved.items[0].status === 'failed');
      }, 6000);
      expect(galleryFetches).toBe(fetchesBeforeStart);
      expect(viewerAdd().getAttribute('data-add-state')).toBe('added');

      viewerAdd().dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => viewerAdd().getAttribute('data-add-state') === 'confirm');
      expect(viewerAdd().getAttribute('aria-label')).toBe('确认移除？');
      expect(viewerAdd().getAttribute('title')).toBe('确认移除？');
      expect(viewerAdd().innerHTML).toContain('M3.2 6.3h10.6');
      expect(viewerAdd().innerHTML).toContain('M15.9 5.4');
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(1);

      viewerAdd().dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 0 && viewerAdd().getAttribute('data-add-state') === 'none');
      });
      expect(viewerAdd().innerHTML).toContain('M12 5v14M5 12h14');
      expect(errors.filter((entry) => !entry.includes('Failed to start download'))).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('keeps an actively downloading item when confirming removal from the viewer', async () => {
    const downloading = seedItem({ gid: '12345', token: 'abcdef0123', id: '12345_abcdef0123', url: 'https://e-hentai.org/g/12345/abcdef0123/', title: 'Sample Gallery Title', pages: 2, totalPages: 2, status: 'downloading', progress: 30, downloaded: 5 });
    const { w, errors } = createWindow(viewerGalleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    const stored = { 'ehD-download-list': JSON.stringify({ version: 1, activeId: downloading.id, queuePaused: false, updatedAt: 1, items: [downloading] }) };
    setupGM(w, stored);
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.</body></html>' }), 0);
      }
      return { abort() {} };
    };
    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        const btn = shadow && shadow.querySelector('.ehD-collect-btn');
        return !!(btn && btn.getAttribute('data-add-state') === 'added' && shadow.querySelector('.ehD-current-page [data-action="open-page-viewer"]'));
      });
      getShadow(w).querySelector('.ehD-current-page [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!getShadow(w).querySelector('.ehD-viewer-add'));
      const viewerAdd = () => getShadow(w).querySelector('.ehD-viewer-add');
      viewerAdd().dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 30));
      expect(viewerAdd().getAttribute('data-add-state')).toBe('added');
      viewerAdd().dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => viewerAdd().getAttribute('data-add-state') === 'confirm');
      viewerAdd().dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const toasts = Array.from(getShadow(w).querySelectorAll('.ehD-toast')).map((el) => el.textContent);
        return toasts.some((text) => text === '正在下载中，请先暂停或取消');
      });
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(1);
      expect(JSON.parse(stored['ehD-download-list']).items[0].status).toBe('downloading');
      await waitFor(() => viewerAdd().getAttribute('data-add-state') === 'added');
      expect(viewerAdd().getAttribute('aria-label')).toBe('已加入清单');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('cycles the listing-page add button through add, direct start, confirm and remove', async () => {
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = {};
    setupGM(w, stored);
    class FailingXHR {
      constructor() {
        this.status = 0;
        this.responseText = '';
        this.timeout = 0;
        this.onload = null;
        this.onerror = null;
        this.ontimeout = null;
        this.onabort = null;
      }
      open(method, url) { this.url = url; }
      setRequestHeader() {}
      send() {
        setTimeout(() => {
          if (typeof this.onerror === 'function') this.onerror();
        }, 0);
      }
      abort() {
        if (typeof this.onabort === 'function') this.onabort();
      }
    }
    w.XMLHttpRequest = FailingXHR;
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.</body></html>' }), 0);
      }
      else if (url.includes('/g/') || url.includes('/s/')) {
        setTimeout(() => {
          if (typeof details.onerror === 'function') details.onerror({ error: 'network' });
        }, 0);
      }
      return { abort() {} };
    };
    try {
      w.eval(script);
      await waitFor(() => w.document.querySelectorAll('.ehD-add-btn').length === 2 && !!getShadow(w) && !!getShadow(w).querySelector('.ehD-pick-list'));
      const add = w.document.querySelector('.ehD-add-btn[data-ehd-add="4435713"]');
      const currentTab = () => getShadow(w).querySelector('.ehD-tab[data-tab="current"]');
      const listTab = () => getShadow(w).querySelector('.ehD-tab[data-tab="list"]');
      expect(add.getAttribute('data-add-state')).toBe('none');
      expect(currentTab().getAttribute('aria-selected')).toBe('true');

      add.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 1 && add.getAttribute('data-add-state') === 'added');
      });
      expect(add.getAttribute('aria-pressed')).toBe('true');
      expect(add.getAttribute('aria-label')).toBe('已加入清单');
      expect(add.getAttribute('title')).toBe('已加入清单');
      expect(add.innerHTML).toContain('M12 3v12');
      expect(JSON.parse(stored['ehD-download-list']).items[0].status).toBe('queued');

      add.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items[0] && saved.items[0].status === 'failed');
      }, 6000);
      expect(add.getAttribute('data-add-state')).toBe('added');
      expect(add.getAttribute('aria-label')).toBe('已加入清单');
      expect(add.innerHTML).toContain('M12 3v12');
      expect(currentTab().getAttribute('aria-selected')).toBe('true');
      expect(listTab().getAttribute('aria-selected')).toBe('false');

      add.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => add.getAttribute('data-add-state') === 'confirm');
      expect(add.getAttribute('aria-pressed')).toBe('true');
      expect(add.getAttribute('aria-label')).toBe('确认移除？');
      expect(add.getAttribute('title')).toBe('确认移除？');
      expect(add.innerHTML).toContain('M3.2 6.3h10.6');
      expect(add.innerHTML).toContain('M15.9 5.4');
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(1);

      add.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 0 && add.getAttribute('data-add-state') === 'none');
      });
      expect(add.getAttribute('aria-pressed')).toBe('false');
      expect(add.getAttribute('aria-label')).toBe('加入清单');
      expect(add.innerHTML).toContain('M12 5v14M5 12h14');
      expect(errors.filter((entry) => !entry.includes('Failed to start download'))).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('starts paused listing items, reports busy when another download is active, and blocks removing the active download', async () => {
    const paused = seedItem({ status: 'paused', progress: 30, downloaded: 5 });
    const queued = seedItem({ gid: '4435725', token: 'a529d7c71d', id: '4435725_a529d7c71d', url: 'https://e-hentai.org/g/4435725/a529d7c71d/', title: 'Second Gallery Title', status: 'queued' });
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = { 'ehD-download-list': JSON.stringify({ version: 1, activeId: paused.id, queuePaused: true, updatedAt: 1, items: [paused, queued] }) };
    setupGM(w, stored);
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.</body></html>' }), 0);
      }
      return { abort() {} };
    };
    try {
      w.eval(script);
      await waitFor(() => w.document.querySelectorAll('.ehD-add-btn').length === 2 && !!getShadow(w));
      const addA = w.document.querySelector('.ehD-add-btn[data-ehd-add="4435713"]');
      const addB = w.document.querySelector('.ehD-add-btn[data-ehd-add="4435725"]');
      expect(addA.getAttribute('data-add-state')).toBe('added');
      expect(addB.getAttribute('data-add-state')).toBe('added');

      addA.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items[0] && saved.items[0].status === 'downloading');
      });
      await waitFor(() => {
        const toasts = Array.from(getShadow(w).querySelectorAll('.ehD-toast')).map((el) => el.textContent);
        return toasts.some((text) => text.includes('已重新开始下载'));
      });
      expect(addA.getAttribute('data-add-state')).toBe('added');

      addB.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const toasts = Array.from(getShadow(w).querySelectorAll('.ehD-toast')).map((el) => el.textContent);
        return toasts.includes('当前有下载任务进行中');
      });
      const afterBusy = JSON.parse(stored['ehD-download-list']);
      expect(afterBusy.items.find((it) => it.gid === '4435725').status).toBe('queued');
      expect(afterBusy.items.find((it) => it.gid === '4435713').status).toBe('downloading');
      expect(addB.getAttribute('data-add-state')).toBe('added');

      addA.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => addA.getAttribute('data-add-state') === 'confirm');
      addA.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const toasts = Array.from(getShadow(w).querySelectorAll('.ehD-toast')).map((el) => el.textContent);
        return toasts.includes('正在下载中，请先暂停或取消');
      });
      const afterBlocked = JSON.parse(stored['ehD-download-list']);
      expect(afterBlocked.items.length).toBe(2);
      expect(afterBlocked.items.find((it) => it.gid === '4435713').status).toBe('downloading');
      await waitFor(() => addA.getAttribute('data-add-state') === 'added');
      expect(addA.getAttribute('aria-label')).toBe('已加入清单');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});

describe('built userscript gallery display name smoke test', () => {
  const titleGalleryHtml = `<!DOCTYPE html><html><head><title>Gallery Display Title</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">3 pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div class="gpc">Showing 1 - 3 of 3 images</div>
<h1 id="gn">English Gallery Title</h1>
<h2 id="gj">日本語タイトル</h2>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="gdt">
<a href="https://e-hentai.org/s/a1/12345-1"><div title="Page 1: 001.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/s.webp) 0 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/a2/12345-2"><div title="Page 2: 002.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/s.webp) -200px 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/a3/12345-3"><div title="Page 3: 003.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/s.webp) -400px 0 no-repeat"></div></a>
</div>
</body></html>`;

  const titleGalleryNoSubtitleHtml = titleGalleryHtml.replace('<h2 id="gj">日本語タイトル</h2>', '<h2 id="gj"></h2>');

  function setupTitleEnv(w, stored, galleryResponse) {
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => stored[key];
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
        return { abort() {} };
      }
      if (url.includes('/g/') && galleryResponse) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: galleryResponse, finalUrl: url }), 0);
        return { abort() {} };
      }
      return { abort() {} };
    };
  }

  function clickAction(w, selector) {
    const shadow = getShadow(w);
    const el = shadow && shadow.querySelector(selector);
    if (!el) throw new Error('missing ' + selector);
    el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, composed: true, cancelable: true }));
  }

  it('switches between default and japanese titles immediately across summary, toast, queue and viewer', async () => {
    const { w, errors } = createWindow(titleGalleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    const stored = {};
    setupTitleEnv(w, stored, titleGalleryHtml);
    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        const title = shadow && shadow.querySelector('.ehD-gallery-title');
        return !!(title && title.textContent === 'English Gallery Title');
      });
      let shadow = getShadow(w);
      clickAction(w, '[data-action="tab"][data-tab="settings"]');
      shadow = getShadow(w);
      expect(shadow.querySelector('[data-action="set-gallery-title"]')).toBeNull();
      clickAction(w, '[data-action="settings-tab"][data-subtab="viewer"]');
      shadow = getShadow(w);
      expect(shadow.querySelector('[data-action="set-gallery-title"]')).not.toBeNull();
      expect(shadow.querySelector('[data-action="set-lang"]')).toBeNull();
      expect(shadow.querySelector('[data-action="set-gallery-title"][data-value="default"]').getAttribute('aria-checked')).toBe('true');
      expect(shadow.querySelector('[data-action="set-gallery-title"][data-value="japanese"]').getAttribute('aria-checked')).toBe('false');

      clickAction(w, '[data-action="set-gallery-title"][data-value="japanese"]');
      await waitFor(() => {
        const saved = stored['ehD-setting'] ? JSON.parse(stored['ehD-setting']) : null;
        return !!(saved && saved['gallery-title'] === 'japanese');
      });
      await waitFor(() => getShadow(w).querySelector('[data-action="set-gallery-title"][data-value="japanese"]').getAttribute('aria-checked') === 'true');
      const saved = JSON.parse(stored['ehD-setting']);
      expect(saved.language).toBe('auto');
      clickAction(w, '[data-action="settings-tab"][data-subtab="basic"]');
      expect(getShadow(w).querySelectorAll('[data-action="set-lang"]').length).toBe(5);
      expect(getShadow(w).querySelector('[data-action="set-lang"][data-value="auto"]').getAttribute('aria-checked')).toBe('true');

      clickAction(w, '[data-action="tab"][data-tab="current"]');
      await waitFor(() => {
        const title = getShadow(w).querySelector('.ehD-gallery-title');
        return !!(title && title.textContent === '日本語タイトル');
      });

      clickAction(w, '[data-action="collect-current"]');
      await waitFor(() => {
        const toasts = Array.from(getShadow(w).querySelectorAll('.ehD-toast')).map((el) => el.textContent);
        return toasts.some((text) => text === '已加入清单：日本語タイトル');
      });
      await waitFor(() => {
        const list = stored['ehD-download-list'] ? JSON.parse(stored['ehD-download-list']) : null;
        return !!(list && list.items && list.items.length === 1);
      });
      const item = JSON.parse(stored['ehD-download-list']).items[0];
      expect(item.title).toBe('English Gallery Title');
      expect(item.subtitle).toBe('日本語タイトル');

      clickAction(w, '[data-action="tab"][data-tab="list"]');
      await waitFor(() => {
        const title = getShadow(w).querySelector('.ehD-queue-title');
        return !!(title && title.textContent === '日本語タイトル');
      });

      clickAction(w, '[data-action="tab"][data-tab="current"]');
      await waitFor(() => !!getShadow(w).querySelector('[data-current-page="1"] [data-action="open-page-viewer"]'));
      clickAction(w, '[data-current-page="1"] [data-action="open-page-viewer"]');
      await waitFor(() => {
        const title = getShadow(w).querySelector('.ehD-viewer-gallery');
        return !!(title && title.textContent === '日本語タイトル');
      });
      clickAction(w, '.ehD-viewer-close');
      await waitFor(() => !getShadow(w).querySelector('.ehD-viewer'));

      clickAction(w, '[data-action="tab"][data-tab="settings"]');
      clickAction(w, '[data-action="settings-tab"][data-subtab="viewer"]');
      clickAction(w, '[data-action="set-gallery-title"][data-value="default"]');
      await waitFor(() => {
        const savedNow = stored['ehD-setting'] ? JSON.parse(stored['ehD-setting']) : null;
        return !!(savedNow && savedNow['gallery-title'] === 'default');
      });
      clickAction(w, '[data-action="tab"][data-tab="current"]');
      await waitFor(() => {
        const title = getShadow(w).querySelector('.ehD-gallery-title');
        return !!(title && title.textContent === 'English Gallery Title');
      });
      clickAction(w, '[data-action="tab"][data-tab="list"]');
      await waitFor(() => {
        const title = getShadow(w).querySelector('.ehD-queue-title');
        return !!(title && title.textContent === 'English Gallery Title');
      });
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('falls back to the default title on galleries without a japanese subtitle', async () => {
    const { w, errors } = createWindow(titleGalleryNoSubtitleHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    const stored = { 'ehD-setting': JSON.stringify({ 'gallery-title': 'japanese' }) };
    setupTitleEnv(w, stored, titleGalleryNoSubtitleHtml);
    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        const title = shadow && shadow.querySelector('.ehD-gallery-title');
        return !!(title && title.textContent === 'English Gallery Title');
      });
      const shadow = getShadow(w);
      expect(shadow.querySelector('.ehD-gallery-title').getAttribute('title')).toBe('English Gallery Title');
      clickAction(w, '[data-action="tab"][data-tab="settings"]');
      clickAction(w, '[data-action="settings-tab"][data-subtab="viewer"]');
      expect(getShadow(w).querySelector('[data-action="set-gallery-title"][data-value="japanese"]').getAttribute('aria-checked')).toBe('true');
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });

  it('keeps listing rows on the default title when listing HTML has no japanese title while queue rows use their subtitle', async () => {
    const list = {
      version: 1,
      activeId: null,
      queuePaused: false,
      updatedAt: 1,
      items: [{
        id: '4435713_394ebf9d8b',
        gid: '4435713',
        token: '394ebf9d8b',
        url: 'https://e-hentai.org/g/4435713/394ebf9d8b/',
        host: 'e-hentai.org',
        title: 'First Gallery Title',
        subtitle: '最初の日本語タイトル',
        category: 'Doujinshi',
        uploader: 'Temporaling',
        pages: 15,
        totalPages: 15,
        thumb: 'https://ehgt.org/t/thumb1.jpg',
        sizeKB: 1024,
        posted: '2026-12-27 14:28',
        addedAt: 1767000000000,
        status: 'queued',
        progress: 0,
        downloaded: 0,
        failed: 0,
        selectedPages: 15,
        sizeMB: 0,
        speed: '',
        error: '',
        startedAt: 0,
        finishedAt: 0,
        options: { range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [] },
      }],
    };
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = {
      'ehD-setting': JSON.stringify({ 'gallery-title': 'japanese' }),
      'ehD-download-list': JSON.stringify(list),
    };
    setupTitleEnv(w, stored, null);
    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        return !!(shadow && shadow.querySelectorAll('.ehD-pick-title').length === 2);
      });
      const titles = Array.from(getShadow(w).querySelectorAll('.ehD-pick-title')).map((el) => el.textContent);
      expect(titles).toEqual(['First Gallery Title', 'Second Gallery Title']);
      clickAction(w, '[data-action="tab"][data-tab="list"]');
      await waitFor(() => {
        const title = getShadow(w).querySelector('.ehD-queue-title');
        return !!(title && title.textContent === '最初の日本語タイトル');
      });
      expect(errors).toEqual([]);
    } finally {
      w.close();
    }
  });
});

describe('built userscript long-press range dialog smoke test', () => {
  const viewerGalleryHtml = `<!DOCTYPE html><html><head><title>Sample Gallery Title</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">2 pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div class="gpc">Showing 1 - 2 of 2 images</div>
<h1 id="gn">Sample Gallery Title</h1>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="gdt">
<a href="https://e-hentai.org/s/a1/12345-1"><div title="Page 1: 001.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/s.webp) 0 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/a2/12345-2"><div title="Page 2: 002.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/s.webp) -200px 0 no-repeat"></div></a>
</div>
</body></html>`;

  function setupGM(w, stored) {
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.23' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? JSON.stringify({}) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
  }

  function mockNetwork(w) {
    class FailingXHR {
      constructor() {
        this.status = 0;
        this.responseText = '';
        this.timeout = 0;
        this.onload = null;
        this.onerror = null;
        this.ontimeout = null;
        this.onabort = null;
      }
      open(method, url) { this.url = url; }
      setRequestHeader() {}
      send() {
        setTimeout(() => {
          if (typeof this.onerror === 'function') this.onerror();
        }, 0);
      }
      abort() {
        if (typeof this.onabort === 'function') this.onabort();
      }
    }
    w.XMLHttpRequest = FailingXHR;
    w.GM_xmlhttpRequest = (details) => {
      const url = details && details.url ? String(details.url) : '';
      if (url.includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.</body></html>' }), 0);
      }
      else if (url.includes('/g/') || url.includes('/s/')) {
        setTimeout(() => {
          if (typeof details.onerror === 'function') details.onerror({ error: 'network' });
        }, 0);
      }
      return { abort() {} };
    };
  }

  function longPress(w, btn, holdMs = 600) {
    return new Promise((resolve) => {
      btn.dispatchEvent(new w.MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 100, clientY: 100, button: 0 }));
      setTimeout(() => {
        btn.dispatchEvent(new w.MouseEvent('pointerup', { bubbles: true, cancelable: true, clientX: 100, clientY: 100, button: 0 }));
        const release = new w.MouseEvent('click', { bubbles: true, cancelable: true });
        btn.dispatchEvent(release);
        resolve(release);
      }, holdMs);
    });
  }

  it('long-presses the viewer add button to position the dialog below it, adds the gallery with the range and updates it afterwards', async () => {
    const { w, errors } = createWindow(viewerGalleryHtml, 'https://e-hentai.org/g/12345/abcdef0123/');
    const stored = {};
    setupGM(w, stored);
    mockNetwork(w);
    try {
      w.eval(script);
      await waitFor(() => {
        const shadow = getShadow(w);
        return !!(shadow && shadow.querySelector('.ehD-current-page [data-action="open-page-viewer"]'));
      });
      getShadow(w).querySelector('.ehD-current-page [data-action="open-page-viewer"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => !!getShadow(w).querySelector('.ehD-viewer-add'));
      const viewerAdd = () => getShadow(w).querySelector('.ehD-viewer-add');
      const dialog = () => getShadow(w).querySelector('.ehD-range-dialog');
      const vw = w.innerWidth;

      viewerAdd().getBoundingClientRect = () => ({ left: 600, top: 80, width: 32, height: 32, right: 632, bottom: 112 });
      const release = await longPress(w, viewerAdd());
      expect(dialog()).not.toBeNull();
      expect(dialog().getAttribute('data-range-origin')).toBe('viewer');
      expect(dialog().getAttribute('data-placement')).toBe('bottom');
      expect(dialog().style.top).toBe('118px');
      expect(dialog().style.left).toBe(`${Math.min(Math.max(616 - 220, 8), vw - 8 - 440)}px`);
      expect(dialog().querySelector('.ehD-range-dialog-gallery').textContent).toBe('Sample Gallery Title');
      expect(dialog().querySelector('[data-range-input]').getAttribute('placeholder')).toBe('例如 -10,!8,12,14-20,70-');
      expect(dialog().querySelector('[data-range-input]').getAttribute('title')).toBeNull();
      expect(dialog().querySelector('.ehD-range-dialog-hint')).toBeNull();
      expect(dialog().textContent).not.toContain('30-40/2');
      expect(release.defaultPrevented).toBe(true);
      expect(getShadow(w).querySelector('.ehD-viewer')).not.toBeNull();
      expect(JSON.parse(stored['ehD-download-list'] || '{"items":[]}').items.length).toBe(0);
      expect(viewerAdd().getAttribute('data-add-state')).toBe('none');

      const input = dialog().querySelector('[data-range-input]');
      input.value = 'bad';
      input.dispatchEvent(new w.Event('input', { bubbles: true }));
      dialog().querySelector('[data-action="range-apply"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(dialog()).not.toBeNull();
      expect(dialog().querySelector('.ehD-range-dialog-error').textContent).toBe('页码范围格式不正确');
      expect(getShadow(w).querySelector('.ehD-viewer')).not.toBeNull();
      expect(JSON.parse(stored['ehD-download-list'] || '{"items":[]}').items.length).toBe(0);

      const rangeInput = dialog().querySelector('[data-range-input]');
      rangeInput.value = '1';
      rangeInput.dispatchEvent(new w.Event('input', { bubbles: true }));
      dialog().querySelector('[data-action="range-apply"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(dialog()).toBeNull();
      expect(getShadow(w).querySelector('.ehD-viewer')).not.toBeNull();
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 1 && viewerAdd().getAttribute('data-add-state') === 'added');
      });
      const added = JSON.parse(stored['ehD-download-list']).items[0];
      expect(added.gid).toBe('12345');
      expect(added.options.range).toBe('1');
      expect(added.options.excludedPages).toEqual([]);
      const toasts = Array.from(getShadow(w).querySelectorAll('.ehD-toast')).map((el) => el.textContent);
      expect(toasts.some((text) => text.includes('已加入清单') && text.includes('Sample Gallery Title'))).toBe(true);

      const queuedRelease = await longPress(w, viewerAdd());
      expect(queuedRelease.defaultPrevented).toBe(true);
      expect(dialog()).not.toBeNull();
      expect(dialog().querySelector('[data-range-input]').value).toBe('1');
      const queuedInput = dialog().querySelector('[data-range-input]');
      queuedInput.value = '2';
      queuedInput.dispatchEvent(new w.Event('input', { bubbles: true }));
      queuedInput.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items[0] && saved.items[0].options.range === '2');
      });
      expect(dialog()).toBeNull();
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(1);
      expect(JSON.parse(stored['ehD-download-list']).items[0].options.excludedPages).toEqual([]);
      expect(getShadow(w).querySelector('.ehD-viewer')).not.toBeNull();
      expect(errors.filter((entry) => !entry.includes('Failed to start download'))).toEqual([]);
    } finally {
      w.close();
    }
  }, 20000);

  it('long-presses a listing add button to position the dialog below it, adds the gallery with the range and updates it afterwards', async () => {
    const { w, errors } = createWindow(listingHtml, 'https://exhentai.org/');
    const stored = {};
    setupGM(w, stored);
    mockNetwork(w);
    try {
      w.eval(script);
      await waitFor(() => w.document.querySelectorAll('.ehD-add-btn').length === 2 && !!getShadow(w) && !!getShadow(w).querySelector('.ehD-pick-list'));
      const add = w.document.querySelector('.ehD-add-btn[data-ehd-add="4435713"]');
      const dialog = () => getShadow(w).querySelector('.ehD-range-dialog');
      const vw = w.innerWidth;

      add.getBoundingClientRect = () => ({ left: 900, top: 200, width: 24, height: 24, right: 924, bottom: 224 });
      const release = await longPress(w, add);
      expect(dialog()).not.toBeNull();
      expect(dialog().getAttribute('data-range-origin')).toBe('listing');
      expect(dialog().getAttribute('data-placement')).toBe('bottom');
      expect(dialog().style.top).toBe('230px');
      expect(dialog().style.left).toBe(`${vw - 8 - 440}px`);
      expect(dialog().querySelector('.ehD-range-dialog-gallery').textContent).toBe('First Gallery Title');
      expect(dialog().querySelector('.ehD-range-dialog-hint')).toBeNull();
      expect(dialog().querySelector('[data-range-input]').getAttribute('title')).toBeNull();
      expect(release.defaultPrevented).toBe(true);
      expect(add.getAttribute('data-add-state')).toBe('none');
      expect(JSON.parse(stored['ehD-download-list'] || '{"items":[]}').items.length).toBe(0);

      const input = dialog().querySelector('[data-range-input]');
      input.value = '2-3';
      input.dispatchEvent(new w.Event('input', { bubbles: true }));
      dialog().querySelector('[data-action="range-apply"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(dialog()).toBeNull();
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 1 && add.getAttribute('data-add-state') === 'added');
      });
      const added = JSON.parse(stored['ehD-download-list']).items[0];
      expect(added.gid).toBe('4435713');
      expect(added.options.range).toBe('2-3');
      expect(added.options.excludedPages).toEqual([]);
      const toasts = Array.from(getShadow(w).querySelectorAll('.ehD-toast')).map((el) => el.textContent);
      expect(toasts.some((text) => text.includes('已加入清单') && text.includes('First Gallery Title'))).toBe(true);

      const againRelease = await longPress(w, add);
      expect(againRelease.defaultPrevented).toBe(true);
      expect(dialog().querySelector('[data-range-input]').value).toBe('2-3');
      const againInput = dialog().querySelector('[data-range-input]');
      againInput.value = '4';
      againInput.dispatchEvent(new w.Event('input', { bubbles: true }));
      dialog().querySelector('[data-action="range-apply"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => {
        const saved = JSON.parse(stored['ehD-download-list'] || '{}');
        return !!(saved.items && saved.items.length === 1 && saved.items[0].options.range === '4');
      });
      expect(JSON.parse(stored['ehD-download-list']).items.length).toBe(1);
      expect(add.getAttribute('data-add-state')).toBe('added');
      expect(errors.filter((entry) => !entry.includes('Failed to start download'))).toEqual([]);
    } finally {
      w.close();
    }
  });
});

describe('built userscript download list persistence smoke test', () => {
  function setupPersistenceGM(w, stored) {
    w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '2.0.69' } };
    w.GM_getValue = (key) => (key === 'ehD-setting' ? (stored['ehD-setting'] !== undefined ? stored['ehD-setting'] : JSON.stringify({})) : stored[key]);
    w.GM_setValue = (key, value) => { stored[key] = value; };
    w.GM_xmlhttpRequest = (details) => {
      if (details && String(details.url || '').includes('/home.php')) {
        setTimeout(() => details.onload && details.onload({ status: 200, responseText: '<html><body>You are currently at <strong>1,200</strong> towards your limit of <strong>5,000</strong>.<table><tr><td>Donations</td><td>12.5</td></tr></table></body></html>' }), 0);
      }
      return { abort() {} };
    };
  }

  it('recovers a truncated download list, backs up the raw value and keeps the list after navigation', async () => {
    const full = {
      version: 1,
      activeId: null,
      queuePaused: false,
      updatedAt: 1767000000000,
      items: [
        { gid: '4435713', token: '394ebf9d8b', url: 'https://e-hentai.org/g/4435713/394ebf9d8b/', title: 'First Gallery Title', status: 'done', pages: 15, totalPages: 15, options: { range: '', excludedPages: [] } },
        { gid: '4435725', token: 'a529d7c71d', url: 'https://e-hentai.org/g/4435725/a529d7c71d/', title: 'Second Gallery Title', status: 'queued', pages: 10, totalPages: 10, options: { range: '', excludedPages: [] } },
      ],
    };
    const raw = JSON.stringify(full);
    const truncated = raw.slice(0, raw.length - 30);
    const stored = { 'ehD-download-list': truncated };
    const first = createWindow(listingHtml, 'https://exhentai.org/');
    setupPersistenceGM(first.w, stored);
    try {
      first.w.eval(script);
      await waitFor(() => !!getShadow(first.w) && !!getShadow(first.w).querySelector('.ehD-panel'));
      await waitFor(() => {
        const count = getShadow(first.w).querySelector('.ehD-tab[data-tab="list"] .ehD-tab-count');
        return !!(count && count.textContent === '1');
      });
      expect(stored['ehD-download-list-backup']).toBe(truncated);
      const repaired = JSON.parse(stored['ehD-download-list']);
      expect(repaired.items.length).toBe(1);
      expect(repaired.items[0].gid).toBe('4435713');
      expect(repaired.items[0].status).toBe('done');
      first.w.dispatchEvent(new first.w.Event('beforeunload', { cancelable: true }));
      first.w.dispatchEvent(new first.w.Event('pagehide'));
    } finally {
      first.w.close();
    }

    const second = createWindow(listingHtml, 'https://exhentai.org/?next=4435725');
    setupPersistenceGM(second.w, stored);
    try {
      second.w.eval(script);
      await waitFor(() => !!getShadow(second.w) && !!getShadow(second.w).querySelector('.ehD-panel'));
      await waitFor(() => {
        const count = getShadow(second.w).querySelector('.ehD-tab[data-tab="list"] .ehD-tab-count');
        return !!(count && count.textContent === '1');
      });
      const shadow = getShadow(second.w);
      shadow.querySelector('[data-action="tab"][data-tab="list"]').dispatchEvent(new second.w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await waitFor(() => getShadow(second.w).querySelectorAll('.ehD-queue-item').length === 1);
      expect(getShadow(second.w).querySelector('.ehD-queue-title').textContent).toBe('First Gallery Title');
      expect(second.errors.filter((entry) => !entry.includes('Download list storage is corrupted') && !entry.includes('Recovered '))).toEqual([]);
    } finally {
      second.w.close();
    }
  });
});
