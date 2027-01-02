import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import JSZip from 'jszip';

const script = readFileSync(resolve(process.cwd(), 'e-hentai-exhentai-ultimate.user.js'), 'utf8');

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

const galleryPageResponse = `<!DOCTYPE html><html><body>
<div id="gdt"><a href="https://e-hentai.org/s/aaa111/12345-1">https://e-hentai.org/s/aaa111/12345-1</a></div><div class="gtb"></div>
<table class="ptt"><tr><td><a href="?p=0">1</a></td></tr></table>
</body></html>`;

const imagePageHtml = `<!DOCTYPE html><html><body>
<div id="i1"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div>
<div id="i3"><a href="https://e-hentai.org/fullimg.php?gid=12345&amp;page=1&amp;key=abc123"><img id="img" src="https://abc.hath.network/h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/000.webp" /></a></div>
<div id="i6"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div><div>001.jpg :: 1017 x 1430 :: 105.0 KiB</div>
<script type="text/javascript">return nl('12345-67890');</script>
</body></html>`;

function concatChunks(chunks) {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function createMockWriter(options = {}) {
  const chunks = [];
  let inFlight = 0;
  let maxInFlight = 0;
  let writeCount = 0;
  const writer = {
    chunks,
    closed: false,
    aborted: false,
    write: vi.fn(async (chunk) => {
      writeCount++;
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 0));
      inFlight--;
      if (options.failOnWrite === writeCount) {
        throw new Error('write failed');
      }
      chunks.push(chunk);
    }),
    close: vi.fn(async () => {
      if (options.failOnClose) throw new Error('close failed');
      writer.closed = true;
    }),
    abort: vi.fn(async () => {
      writer.aborted = true;
    }),
    get maxInFlight() {
      return maxInFlight;
    },
  };
  return writer;
}

async function waitFor(predicate, timeout = 3000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error('waitFor timed out');
}

async function setupGallery(options = {}) {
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
  const errors = [];
  w.console.error = (...args) => errors.push(args.map(String).join(' '));
  w.console.warn = () => {};
  w.console.log = () => {};
  w.console.info = () => {};

  const settings = {
    'store-in-fs': true,
    'fs-size': 0,
    'hide-image-limits': true,
    'hide-estimated-cost': true,
    'never-warn-peak-hours': true,
    'never-warn-limits': true,
    'save-info': 'none',
    'checksum': false,
    'thread-count': 1,
    'dir-name': '',
    'file-name': '',
    ...(options.settings || {}),
  };
  const settingsJson = JSON.stringify(settings);

  w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '1.36.2.14' } };
  w.GM_getValue = () => settingsJson;
  w.GM_setValue = () => {};

  const imageBytes = new w.Uint8Array(100 * 1024);
  for (let i = 0; i < imageBytes.length; i++) imageBytes[i] = i % 251;

  const gmRequests = [];
  const xmlHttpRequest = vi.fn((details) => {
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
  w.GM_xmlhttpRequest = xmlHttpRequest;

  w.alert = () => {};
  const confirms = [];
  w.confirm = (message) => {
    confirms.push(String(message));
    return !String(message).includes('是否重试');
  };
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
    send() {
      setTimeout(() => {
        this.status = 200;
        this.responseText = this.url && this.url.includes('/s/') ? imagePageHtml : galleryPageResponse;
        if (typeof this.onload === 'function') this.onload();
      }, 0);
    }
    abort() {}
  }
  w.XMLHttpRequest = FakeXHR;

  const writer = createMockWriter(options.writerOptions || {});
  const fileHandle = { createWritable: vi.fn(async () => writer) };
  let showSaveFilePicker;
  if (options.picker === null) {
    w.showSaveFilePicker = undefined;
    showSaveFilePicker = undefined;
  } else if (options.picker !== undefined) {
    showSaveFilePicker = options.picker;
    w.showSaveFilePicker = showSaveFilePicker;
  } else {
    showSaveFilePicker = vi.fn(async () => fileHandle);
    w.showSaveFilePicker = showSaveFilePicker;
  }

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
  await new Promise((resolve) => setTimeout(resolve, 60));

  return { dom, w, errors, confirms, writer, fileHandle, showSaveFilePicker, clickedDownloads, createdBlobs, gmRequests, imageBytes };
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

function assertNotSaving(w) {
  const event = new w.Event('beforeunload', { cancelable: true });
  w.dispatchEvent(event);
  expect(w.document.querySelector('.ehD-close-tips')).toBeNull();
  expect(event.returnValue).toBe(true);
}

function waitForDone(w) {
  return waitFor(() => {
    const shadow = getShadow(w);
    return !!(shadow && shadow.querySelector('.ehD-task-well .ehD-state-pill--success'));
  });
}

const largeGalleryHtml = galleryHtml.replace('12.34 MiB', '350 MiB');

describe('streaming save smoke test', () => {
  it('streams the zip to the picked file handle and marks the item done', async () => {
    const ctx = await setupGallery({ galleryHtml: largeGalleryHtml, settings: { 'download-image': 'original' } });
    try {
      clickDownload(ctx.w);
      await waitFor(() => ctx.showSaveFilePicker.mock.calls.length > 0);

      expect(ctx.showSaveFilePicker).toHaveBeenCalledTimes(1);
      expect(ctx.showSaveFilePicker).toHaveBeenCalledWith({ suggestedName: 'Sample Gallery Title.zip' });

      await waitFor(() => ctx.writer.close.mock.calls.length > 0);
      await waitForDone(ctx.w);

      expect(ctx.writer.write.mock.calls.length).toBeGreaterThan(1);
      expect(ctx.writer.maxInFlight).toBe(1);
      expect(ctx.writer.closed).toBe(true);
      expect(ctx.writer.abort).not.toHaveBeenCalled();

      const loaded = await JSZip.loadAsync(concatChunks(ctx.writer.chunks));
      const entry = loaded.file('12345_abcdef0123/001.jpg');
      expect(entry).not.toBeNull();
      expect(Array.from(new Uint8Array(await entry.async('arraybuffer')))).toEqual(Array.from(ctx.imageBytes));

      const shadow = getShadow(ctx.w);
      expect(shadow.querySelector('.ehD-state-pill--success').textContent).toContain('已完成');
      expect(shadow.querySelector('.ehD-task-note--success').textContent).toContain('用时');
      expect(ctx.clickedDownloads).toEqual([]);
      expect(ctx.errors).toEqual([]);
      assertNotSaving(ctx.w);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('falls back to Blob download when the picker is cancelled', async () => {
    const abortError = Object.assign(new Error('The user aborted a request.'), { name: 'AbortError' });
    const picker = vi.fn(() => Promise.reject(abortError));
    const ctx = await setupGallery({ galleryHtml: largeGalleryHtml, picker });
    try {
      clickDownload(ctx.w);
      await waitFor(() => picker.mock.calls.length > 0);

      expect(picker).toHaveBeenCalledTimes(1);
      await waitFor(() => ctx.clickedDownloads.length > 0);

      expect(ctx.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
      expect(ctx.w.URL.createObjectURL).toHaveBeenCalledTimes(1);
      await waitForDone(ctx.w);
      expect(ctx.errors).toEqual([]);
      assertNotSaving(ctx.w);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('falls back to Blob download when showSaveFilePicker is unavailable', async () => {
    const ctx = await setupGallery({ picker: null });
    try {
      clickDownload(ctx.w);
      await waitFor(() => ctx.clickedDownloads.length > 0);

      expect(ctx.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
      expect(ctx.w.URL.createObjectURL).toHaveBeenCalledTimes(1);
      expect(ctx.w.URL.createObjectURL.mock.calls[0][0]).toBeInstanceOf(ctx.w.Blob);
      expect(ctx.w.URL.createObjectURL.mock.calls[0][0].type).toBe('application/zip');
      expect(ctx.errors).toEqual([]);
      assertNotSaving(ctx.w);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('shows the File System Access API streaming save setting', async () => {
    const ctx = await setupGallery({ picker: null });
    try {
      const shadow = getShadow(ctx.w);
      shadow.querySelector('[data-action="tab"][data-tab="settings"]').dispatchEvent(new ctx.w.MouseEvent('click', { bubbles: true, cancelable: true }));
      shadow.querySelector('[data-action="settings-tab"][data-subtab="advanced"]').dispatchEvent(new ctx.w.MouseEvent('click', { bubbles: true, cancelable: true }));

      const input = shadow.querySelector('[data-setting="store-in-fs"]');
      expect(input).not.toBeNull();
      expect(input.closest('.ehD-setting-row').textContent).toContain('File System Access API 流式保存大型 Zip');
      expect(input.closest('.ehD-setting-row').getAttribute('title')).toBe('仅 Chrome / Edge 支持此功能');
      expect(shadow.querySelector('.ehD-settings-body').textContent).toContain('需要 Chrome / Edge');
    } finally {
      ctx.dom.window.close();
    }
  });

  it('shows an inline large-gallery warning mentioning File System Access API streaming save', async () => {
    const ctx = await setupGallery({
      galleryHtml: largeGalleryHtml,
      settings: { 'store-in-fs': false },
    });
    try {
      const shadow = getShadow(ctx.w);
      const note = shadow.querySelector('.ehD-inline-note--warn');
      expect(note).not.toBeNull();
      expect(note.textContent).toContain('这个压缩包体积较大');
      expect(note.textContent).toContain('File System Access API');
      expect(ctx.confirms.some((message) => message.includes('使用 File System Access API 流式保存大型 Zip'))).toBe(false);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('shows a batch-range warning for large galleries when File System Access streaming is unavailable', async () => {
    const ctx = await setupGallery({
      galleryHtml: largeGalleryHtml,
      picker: null,
    });
    try {
      const shadow = getShadow(ctx.w);
      const note = shadow.querySelector('.ehD-inline-note--warn');
      expect(note).not.toBeNull();
      expect(note.textContent).toContain('这个画廊较大');
      expect(note.textContent).toContain('768.0 MB');
      expect(note.textContent).toContain('自动拆分为多个 Zip');
      expect(note.textContent).not.toContain('可在设置中启用 File System Access API 流式保存');
    } finally {
      ctx.dom.window.close();
    }
  });

  it('warns for galleries over 500 pages on browsers without File System Access streaming', async () => {
    const manyPagesHtml = galleryHtml
      .replace('1 pages', '501 pages')
      .replace('Showing 1 - 1 of 1 images', 'Showing 1 - 501 of 501 images');
    const ctx = await setupGallery({
      galleryHtml: manyPagesHtml,
      picker: null,
    });
    try {
      const shadow = getShadow(ctx.w);
      const note = shadow.querySelector('.ehD-inline-note--warn');
      expect(note).not.toBeNull();
      expect(note.textContent).toContain('501 页');
      expect(note.textContent).toContain('自动拆分为多个 Zip');
    } finally {
      ctx.dom.window.close();
    }
  });

  it('does not show the batch-range warning when File System Access streaming is available', async () => {
    const manyPagesHtml = galleryHtml
      .replace('1 pages', '501 pages')
      .replace('Showing 1 - 1 of 1 images', 'Showing 1 - 501 of 501 images');
    const ctx = await setupGallery({ galleryHtml: manyPagesHtml });
    try {
      const shadow = getShadow(ctx.w);
      expect(shadow.querySelector('.ehD-inline-note--warn')).toBeNull();
    } finally {
      ctx.dom.window.close();
    }
  });

  it('sanitizes malicious dir-name and file-name settings (zip-slip)', async () => {
    const ctx = await setupGallery({
      galleryHtml: largeGalleryHtml,
      settings: {
        'download-image': 'original',
        'dir-name': '../../evil',
        'file-name': '../evil',
      },
    });
    try {
      clickDownload(ctx.w);
      await waitFor(() => ctx.showSaveFilePicker.mock.calls.length > 0);

      expect(ctx.showSaveFilePicker).toHaveBeenCalledWith({ suggestedName: 'evil.zip' });
      await waitFor(() => ctx.writer.close.mock.calls.length > 0);

      const loaded = await JSZip.loadAsync(concatChunks(ctx.writer.chunks));
      const names = Object.keys(loaded.files).filter((name) => !loaded.files[name].dir);
      expect(names).toContain('evil/001.jpg');
      expect(names).not.toContain('evil/info.txt');
      expect(names.every((name) => !name.includes('..') && !name.startsWith('/'))).toBe(true);
      expect(ctx.errors).toEqual([]);
      assertNotSaving(ctx.w);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('shows an error, falls back to Blob, and marks the item done when writing fails', async () => {
    const ctx = await setupGallery({ galleryHtml: largeGalleryHtml, writerOptions: { failOnWrite: 1 } });
    try {
      clickDownload(ctx.w);
      await waitFor(() => ctx.clickedDownloads.length > 0);
      await waitForDone(ctx.w);

      expect(ctx.writer.abort).toHaveBeenCalled();
      expect(ctx.writer.closed).toBe(false);
      expect(ctx.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
      expect(ctx.errors.length).toBeGreaterThan(0);
      assertNotSaving(ctx.w);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('converts image bytes before streaming the zip to the picked file handle', async () => {
    let mock;
    const ctx = await setupGallery({
      galleryHtml: largeGalleryHtml,
      settings: { 'download-image': 'original', 'convert-image': 'jpeg' },
      beforeEval: (w) => {
        mock = installMockCanvas(w);
      },
    });
    try {
      clickDownload(ctx.w);
      await waitFor(() => ctx.writer.close.mock.calls.length > 0);
      await waitForDone(ctx.w);

      expect(mock.decode).toEqual([{ type: 'image/webp', size: ctx.imageBytes.byteLength }]);
      expect(mock.toBlob).toEqual([{ mime: 'image/jpeg', quality: 0.92 }]);
      expect(mock.fillRect.length).toBe(1);
      expect(mock.fillRect[0].fillStyle).toBe('#ffffff');
      expect(mock.close).toBe(1);
      const loaded = await JSZip.loadAsync(concatChunks(ctx.writer.chunks));
      const entry = loaded.file('12345_abcdef0123/001.jpg');
      expect(entry).not.toBeNull();
      expect(Array.from(new Uint8Array(await entry.async('arraybuffer')))).toEqual(Array.from(mock.jpegBytes));
      expect(ctx.errors).toEqual([]);
      assertNotSaving(ctx.w);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('converts image bytes on the JSZip fallback when the picker is cancelled', async () => {
    const abortError = Object.assign(new Error('The user aborted a request.'), { name: 'AbortError' });
    const picker = vi.fn(() => Promise.reject(abortError));
    let mock;
    const ctx = await setupGallery({
      galleryHtml: largeGalleryHtml,
      picker,
      settings: { 'download-image': 'original', 'convert-image': 'png' },
      beforeEval: (w) => {
        mock = installMockCanvas(w);
      },
    });
    try {
      clickDownload(ctx.w);
      await waitFor(() => picker.mock.calls.length > 0);
      await waitFor(() => ctx.clickedDownloads.length > 0);
      await waitForDone(ctx.w);

      expect(mock.toBlob).toEqual([{ mime: 'image/png', quality: undefined }]);
      expect(mock.fillRect).toEqual([]);
      expect(mock.close).toBe(1);
      expect(ctx.createdBlobs.length).toBe(1);
      const loaded = await JSZip.loadAsync(await ctx.createdBlobs[0].arrayBuffer());
      expect(loaded.file('12345_abcdef0123/001.jpg')).toBeNull();
      const entry = loaded.file('12345_abcdef0123/001.png');
      expect(entry).not.toBeNull();
      expect(Array.from(new Uint8Array(await entry.async('arraybuffer')))).toEqual(Array.from(mock.pngBytes));
      expect(ctx.errors).toEqual([]);
      assertNotSaving(ctx.w);
    } finally {
      ctx.dom.window.close();
    }
  });
  it('writes metadata files and zip comment in the File System Access streaming save', async () => {
    const ctx = await setupGallery({
      galleryHtml: largeGalleryHtml,
      settings: {
        'download-image': 'original',
        'meta-txt': true,
        'meta-json': true,
        'meta-comment': true,
      },
    });
    try {
      clickDownload(ctx.w);
      await waitFor(() => ctx.showSaveFilePicker.mock.calls.length > 0);
      await waitFor(() => ctx.writer.close.mock.calls.length > 0);
      await waitForDone(ctx.w);

      const loaded = await JSZip.loadAsync(concatChunks(ctx.writer.chunks));
      const names = Object.keys(loaded.files).filter((name) => !loaded.files[name].dir);
      expect(names).toEqual([
        '12345_abcdef0123/001.jpg',
        '12345_abcdef0123/info.txt',
        '12345_abcdef0123/info.json',
      ]);
      const infoJson = JSON.parse(await loaded.file('12345_abcdef0123/info.json').async('string'));
      expect(infoJson).toMatchObject({
        schemaVersion: 1,
        gid: '12345',
        token: 'abcdef0123',
        url: 'https://e-hentai.org/g/12345/abcdef0123/',
        title: 'Sample Gallery Title',
        subtitle: 'Sample Subtitle',
        category: 'Doujinshi',
        uploader: 'uploader',
        posted: '2026-12-01 12:34',
        pages: 1,
        tags: ['someone'],
        selectedPages: 1,
        scriptVersion: '2.0.97',
      });
      const infoTxt = await loaded.file('12345_abcdef0123/info.txt').async('string');
      expect(infoTxt).toContain('标题：Sample Gallery Title');
      expect(infoTxt).toContain('URL：https://e-hentai.org/g/12345/abcdef0123/');
      expect(loaded.comment).toContain('Sample Gallery Title');
      expect(loaded.comment).toContain('https://e-hentai.org/g/12345/abcdef0123/');
      expect(loaded.comment).toContain('标签：someone');
      expect(ctx.errors).toEqual([]);
      assertNotSaving(ctx.w);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('writes metadata files and zip comment on the Blob fallback when the picker is cancelled', async () => {
    const abortError = Object.assign(new Error('The user aborted a request.'), { name: 'AbortError' });
    const picker = vi.fn(() => Promise.reject(abortError));
    const ctx = await setupGallery({
      galleryHtml: largeGalleryHtml,
      picker,
      settings: {
        'download-image': 'original',
        'compression-level': 2,
        'meta-txt': true,
        'meta-json': true,
        'meta-comment': true,
      },
    });
    try {
      clickDownload(ctx.w);
      await waitFor(() => picker.mock.calls.length > 0);
      await waitFor(() => ctx.clickedDownloads.length > 0);
      await waitForDone(ctx.w);

      expect(ctx.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
      const loaded = await JSZip.loadAsync(await ctx.createdBlobs[0].arrayBuffer());
      const names = Object.keys(loaded.files).filter((name) => !loaded.files[name].dir);
      expect(names).toEqual([
        '12345_abcdef0123/001.jpg',
        '12345_abcdef0123/info.txt',
        '12345_abcdef0123/info.json',
      ]);
      expect(await loaded.file('12345_abcdef0123/info.txt').async('string')).toContain('标签：someone');
      expect(JSON.parse(await loaded.file('12345_abcdef0123/info.json').async('string')).selectedPages).toBe(1);
      expect(loaded.comment).toContain('Sample Gallery Title');
      expect(ctx.errors).toEqual([]);
      assertNotSaving(ctx.w);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('omits metadata files and zip comment in the File System Access streaming save by default', async () => {
    const ctx = await setupGallery({ galleryHtml: largeGalleryHtml, settings: { 'download-image': 'original' } });
    try {
      clickDownload(ctx.w);
      await waitFor(() => ctx.showSaveFilePicker.mock.calls.length > 0);
      await waitFor(() => ctx.writer.close.mock.calls.length > 0);
      await waitForDone(ctx.w);
      const loaded = await JSZip.loadAsync(concatChunks(ctx.writer.chunks));
      const names = Object.keys(loaded.files).filter((name) => !loaded.files[name].dir);
      expect(names).toEqual(['12345_abcdef0123/001.jpg']);
      expect(loaded.comment).toBeNull();
    } finally {
      ctx.dom.window.close();
    }
  });
});

function installMockCanvas(w) {
  const calls = { decode: [], toBlob: [], fillRect: [], close: 0 };
  calls.jpegBytes = new w.Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x21, 0x22, 0x23]);
  calls.pngBytes = new w.Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x31, 0x32]);
  w.createImageBitmap = vi.fn(async (blob) => {
    calls.decode.push({ type: blob.type, size: blob.size });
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
