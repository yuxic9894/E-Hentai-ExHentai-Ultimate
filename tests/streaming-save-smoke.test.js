import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import JSZip from 'jszip';

const script = readFileSync(resolve(process.cwd(), 'e-hentai-ultimate-downloader.user.js'), 'utf8');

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
    ...(options.settings || {}),
  };
  const settingsJson = JSON.stringify(settings);

  w.GM_info = { scriptHandler: 'Tampermonkey', version: '5.3.2', script: { version: '1.36.2.10' } };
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
  w.GM = {
    info: w.GM_info,
    getValue: async () => settingsJson,
    setValue: async () => {},
    xmlHttpRequest,
  };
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
  w.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
  w.URL.revokeObjectURL = vi.fn();
  w.HTMLAnchorElement.prototype.click = function () {
    clickedDownloads.push({ href: this.getAttribute('href'), download: this.download });
  };

  w.eval(script);
  await new Promise((resolve) => setTimeout(resolve, 20));

  return { dom, w, errors, confirms, writer, fileHandle, showSaveFilePicker, clickedDownloads, gmRequests, imageBytes };
}

function clickDownload(w) {
  const links = Array.from(w.document.querySelectorAll('.ehD-box .g2 a'));
  const target = links.find((link) => link.textContent.includes('下载压缩包'));
  if (!target) throw new Error('download link not found');
  target.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function assertNotSaving(w) {
  const event = new w.Event('beforeunload', { cancelable: true });
  w.dispatchEvent(event);
  expect(w.document.querySelector('.ehD-close-tips')).toBeNull();
}

describe('streaming save smoke test', () => {
  it('streams the zip to the picked file handle and resets saving state', async () => {
    const ctx = await setupGallery();
    try {
      clickDownload(ctx.w);

      expect(ctx.showSaveFilePicker).toHaveBeenCalledTimes(1);
      expect(ctx.showSaveFilePicker).toHaveBeenCalledWith({ suggestedName: 'Sample Gallery Title.zip' });

      await waitFor(() => ctx.writer.close.mock.calls.length > 0);

      expect(ctx.writer.write.mock.calls.length).toBeGreaterThan(1);
      expect(ctx.writer.maxInFlight).toBe(1);
      expect(ctx.writer.closed).toBe(true);
      expect(ctx.writer.abort).not.toHaveBeenCalled();

      const loaded = await JSZip.loadAsync(concatChunks(ctx.writer.chunks));
      const entry = loaded.file('12345_abcdef0123/001.jpg');
      expect(entry).not.toBeNull();
      expect(Array.from(new Uint8Array(await entry.async('arraybuffer')))).toEqual(Array.from(ctx.imageBytes));

      const dialogText = ctx.w.document.querySelector('.ehD-dialog').textContent;
      expect(dialogText).toContain('Zip 已保存到所选文件。');
      expect(Array.from(ctx.w.document.querySelectorAll('.ehD-dialog button')).some((button) => button.textContent === '关闭')).toBe(true);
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
    const ctx = await setupGallery({ picker });
    try {
      clickDownload(ctx.w);

      expect(picker).toHaveBeenCalledTimes(1);
      await waitFor(() => ctx.clickedDownloads.length > 0);

      expect(ctx.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
      expect(ctx.w.URL.createObjectURL).toHaveBeenCalledTimes(1);
      const dialogText = ctx.w.document.querySelector('.ehD-dialog').textContent;
      expect(dialogText).toContain('没有开始下载？点此重新下载');
      expect(dialogText).not.toContain('Zip 已保存到所选文件。');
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
      expect(ctx.errors).toEqual([]);
      assertNotSaving(ctx.w);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('shows the File System Access API streaming save setting', async () => {
    const ctx = await setupGallery({ picker: null });
    try {
      const links = Array.from(ctx.w.document.querySelectorAll('.ehD-box .g2 a'));
      const settingsLink = links.find((link) => link.textContent.trim() === '设置');
      settingsLink.dispatchEvent(new ctx.w.MouseEvent('click', { bubbles: true, cancelable: true }));

      const panel = ctx.w.document.querySelector('.ehD-setting');
      expect(panel).not.toBeNull();
      const input = panel.querySelector('input[data-ehd-setting="store-in-fs"]');
      expect(input.closest('label').textContent).toContain('File System Access API 流式保存大型 Zip');
      expect(input.closest('.g2').getAttribute('title')).toBe('仅 Chrome / Edge 支持此功能');
      expect(panel.textContent).toContain('需要 Chrome / Edge');
      expect(panel.textContent).not.toContain('使用 File System 处理大型 Zip');
    } finally {
      ctx.dom.window.close();
    }
  });

  it('mentions File System Access API streaming save in the 300MB warning', async () => {
    const largeGalleryHtml = galleryHtml.replace('12.34 MiB', '350 MiB');
    const ctx = await setupGallery({
      galleryHtml: largeGalleryHtml,
      settings: { 'store-in-fs': false, 'never-warn-large-gallery': false },
    });
    try {
      clickDownload(ctx.w);
      expect(ctx.confirms.some((message) => message.includes('使用 File System Access API 流式保存大型 Zip'))).toBe(true);
      expect(ctx.confirms.some((message) => message.includes('使用 File System 处理大型 Zip'))).toBe(false);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('sanitizes malicious dir-name and file-name settings (zip-slip)', async () => {
    const ctx = await setupGallery({
      settings: {
        'dir-name': '../../evil',
        'file-name': '../evil',
        'save-info': 'file',
        'save-info-list': ['title'],
      },
    });
    try {
      clickDownload(ctx.w);

      expect(ctx.showSaveFilePicker).toHaveBeenCalledWith({ suggestedName: 'evil.zip' });
      await waitFor(() => ctx.writer.close.mock.calls.length > 0);

      const loaded = await JSZip.loadAsync(concatChunks(ctx.writer.chunks));
      const names = Object.keys(loaded.files).filter((name) => !loaded.files[name].dir);
      expect(names).toContain('evil/001.jpg');
      expect(names).toContain('evil/info.txt');
      expect(names.every((name) => !name.includes('..') && !name.startsWith('/'))).toBe(true);
      expect(ctx.errors).toEqual([]);
      assertNotSaving(ctx.w);
    } finally {
      ctx.dom.window.close();
    }
  });

  it('shows an error, falls back to Blob, and resets saving state when writing fails', async () => {
    const ctx = await setupGallery({ writerOptions: { failOnWrite: 1 } });
    try {
      clickDownload(ctx.w);
      await waitFor(() => ctx.clickedDownloads.length > 0);

      expect(ctx.writer.abort).toHaveBeenCalled();
      expect(ctx.writer.closed).toBe(false);
      const dialogText = ctx.w.document.querySelector('.ehD-dialog').textContent;
      expect(dialogText).toContain('写入文件时出错');
      expect(dialogText).toContain('已改用浏览器下载');
      expect(dialogText).toContain('没有开始下载？点此重新下载');
      expect(ctx.clickedDownloads).toEqual([{ href: 'blob:mock-url', download: 'Sample Gallery Title.zip' }]);
      expect(ctx.errors.length).toBeGreaterThan(0);
      assertNotSaving(ctx.w);
    } finally {
      ctx.dom.window.close();
    }
  });
});
