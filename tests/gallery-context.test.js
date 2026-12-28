import { describe, it, expect, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  createGalleryContext,
  loadGalleryContext,
  parseGalleryPages,
  parseGalleryPageCount,
  parseBackgroundThumb,
  parsePageTitleName,
} from '../src/core/gallery-context.js';

const galleryHtml = `<!DOCTYPE html><html><head><title>Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gd1"><img src="https://ehgt.org/g/cover.jpg" /></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">3 pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div class="gpc">Showing 1 - 3 of 3 images</div>
<h1 id="gn">Sample Gallery Title</h1>
<h2 id="gj">Sample Subtitle</h2>
<div id="gdc"><div class="cs">Doujinshi</div></div>
<div id="gdn">uploader</div>
<div id="rating_label">Average: 4.74</div>
<div id="taglist"><table><tr><td>artist:</td><td><a href="#">someone</a> <a href="#">other</a></td></tr></table></div>
<div id="gdt">
<a href="https://e-hentai.org/s/aaa0/12345-1"><img src="https://ehgt.org/t/1.jpg" alt="001.jpg" /></a>
<a href="https://e-hentai.org/s/aaa1/12345-2"><img data-src="https://ehgt.org/t/2.jpg" src="data:image/gif;base64,R0lGOD" title="002.jpg" /></a>
<a href="https://e-hentai.org/s/aaa2/12345-3" title="003.jpg"><div style="background-image:url('https://ehgt.org/t/3.jpg')"></div></a>
</div>
</body></html>`;

const spriteGalleryHtml = `<!DOCTYPE html><html><head><title>Gallery</title></head><body>
<div id="gd1"><div style="width:236px; height:375px; background:transparent url(https://ehgt.org/w/02/909/83100-vecs82f6.webp) 0 0 no-repeat"></div></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">3 pages</td></tr>
</table></div>
<div class="gpc">Showing 1 - 3 of 3 images</div>
<h1 id="gn">Sprite Gallery</h1>
<div id="gdt" class="gt200">
<a href="https://e-hentai.org/s/f8e82aaecc/4436003-1"><div title="Page 1: pageTitle_sketch.png" style="width:189px;height:300px;background:transparent url(https://praogxqcch.hath.network/c2/qcvgfzu7h3zkw91at3/4436003-0.webp) -0px 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/a32ee974f8/4436003-2"><div title="Page 2: page0_sketch.png" style="width:189px;height:300px;background:transparent url(https://praogxqcch.hath.network/c2/qcvgfzu7h3zkw91at3/4436003-0.webp) -200px 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/de8256f01b/4436003-3"><div title="Page 3: page1_sketch.png" style="width:189px;height:300px;background:transparent url(https://praogxqcch.hath.network/c2/qcvgfzu7h3zkw91at3/4436003-0.webp) -400px 0 no-repeat"></div></a>
</div>
</body></html>`;

const paginatedGalleryHtml = `<!DOCTYPE html><html><head><title>Paginated</title></head><body>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">25 pages</td></tr>
</table></div>
<div class="gpc">Showing 1 - 20 of 25 images</div>
<h1 id="gn">Paginated Gallery</h1>
<div id="gdt" class="gt200">
<a href="https://e-hentai.org/s/a1/12345-1"><div title="Page 1: 001.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/p1.webp) -0px 0 no-repeat"></div></a>
<a href="https://e-hentai.org/s/a2/12345-2"><div title="Page 2: 002.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/p1.webp) -200px 0 no-repeat"></div></a>
</div>
<table class="ptt"><tr><td><a href="?p=0">1</a></td><td><a href="?p=1">2</a></td></tr></table>
</body></html>`;

const paginatedPage2Html = `<!DOCTYPE html><html><head><title>Paginated</title></head><body>
<h1 id="gn">Paginated Gallery</h1>
<div id="gdt" class="gt200">
<a href="https://e-hentai.org/s/a3/12345-3"><div title="Page 3: 003.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/p2.webp) -0px 0 no-repeat"></div></a>
</div>
<table class="ptt"><tr><td><a href="?p=0">1</a></td><td><a href="?p=1">2</a></td></tr></table>
</body></html>`;

function makeDoc(html) {
  return new JSDOM(html, { url: 'https://e-hentai.org/g/12345/abcdef0123/' }).window.document;
}

const ref = {
  gid: '12345',
  token: 'abcdef0123',
  url: 'https://e-hentai.org/g/12345/abcdef0123/',
  host: 'e-hentai.org',
};

describe('createGalleryContext', () => {
  it('reads gallery metadata, tags, file size, cover and page list from a document', () => {
    const doc = makeDoc(galleryHtml);
    const ctx = createGalleryContext(doc, ref);
    expect(ctx.gid).toBe('12345');
    expect(ctx.token).toBe('abcdef0123');
    expect(ctx.title).toBe('Sample Gallery Title');
    expect(ctx.subtitle).toBe('Sample Subtitle');
    expect(ctx.category).toBe('Doujinshi');
    expect(ctx.uploader).toBe('uploader');
    expect(ctx.pages).toBe(3);
    expect(ctx.tags).toEqual(['someone', 'other']);
    expect(ctx.posted).toBe('2026-12-01 12:34');
    expect(ctx.fileSizeMB).toBeCloseTo(12.35, 2);
    expect(ctx.thumb).toBe('https://ehgt.org/g/cover.jpg');
    expect(ctx.mpvUrl).toBe('https://e-hentai.org/mpv/12345/abcdef0123/');
    expect(ctx.pageList).toEqual([
      { index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg', url: 'https://e-hentai.org/s/aaa0/12345-1' },
      { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/t/2.jpg', url: 'https://e-hentai.org/s/aaa1/12345-2' },
      { index: 3, name: '003.jpg', thumb: 'https://ehgt.org/t/3.jpg', url: 'https://e-hentai.org/s/aaa2/12345-3' },
    ]);
    expect(ctx.isLive).toBe(false);
  });

  it('falls back to the first page thumbnail when no cover exists', () => {
    const doc = makeDoc(`<!DOCTYPE html><html><body><h1 id="gn">T</h1><div id="gdt"><a href="/s/a/1-1"><img src="https://ehgt.org/t/1.jpg" /></a></div></body></html>`);
    const ctx = createGalleryContext(doc, ref);
    expect(ctx.thumb).toBe('https://ehgt.org/t/1.jpg');
    expect(ctx.pages).toBe(1);
  });

  it('parseGalleryPages ignores non-page links and resolves relative URLs', () => {
    const doc = makeDoc(`<!DOCTYPE html><html><body><div id="gdt">
<a href="javascript:void(0)">x</a>
<a href="/s/aaa0/12345-1"><img src="/t/1.jpg" /></a>
</div></body></html>`);
    const pages = parseGalleryPages(doc, 'https://e-hentai.org/g/12345/abcdef0123/');
    expect(pages).toEqual([
      { index: 1, name: '', thumb: 'https://e-hentai.org/t/1.jpg', url: 'https://e-hentai.org/s/aaa0/12345-1' },
    ]);
  });

  it('parses CSS sprite page thumbnails and the sprite cover from a live-style gallery page', () => {
    const doc = makeDoc(spriteGalleryHtml);
    const ctx = createGalleryContext(doc, ref);
    expect(ctx.thumb).toBe('https://ehgt.org/w/02/909/83100-vecs82f6.webp');
    expect(ctx.thumbSprite).toEqual({ x: 0, y: 0, w: 236, h: 375 });
    const spriteUrl = 'https://praogxqcch.hath.network/c2/qcvgfzu7h3zkw91at3/4436003-0.webp';
    expect(ctx.pageList).toEqual([
      { index: 1, name: 'pageTitle_sketch.png', thumb: spriteUrl, url: 'https://e-hentai.org/s/f8e82aaecc/4436003-1', sprite: { x: 0, y: 0, w: 189, h: 300 } },
      { index: 2, name: 'page0_sketch.png', thumb: spriteUrl, url: 'https://e-hentai.org/s/a32ee974f8/4436003-2', sprite: { x: 200, y: 0, w: 189, h: 300 } },
      { index: 3, name: 'page1_sketch.png', thumb: spriteUrl, url: 'https://e-hentai.org/s/de8256f01b/4436003-3', sprite: { x: 400, y: 0, w: 189, h: 300 } },
    ]);
  });

  it('falls back to the first sprite page thumbnail when no cover exists', () => {
    const doc = makeDoc(`<!DOCTYPE html><html><body><h1 id="gn">T</h1><div id="gdt">
<a href="/s/a/1-1"><div title="Page 1: 001.png" style="width:200px;height:150px;background:url(https://ehgt.org/sprite.webp) -200px 0 no-repeat"></div></a>
</div></body></html>`);
    const ctx = createGalleryContext(doc, ref);
    expect(ctx.thumb).toBe('https://ehgt.org/sprite.webp');
    expect(ctx.thumbSprite).toEqual({ x: 200, y: 0, w: 200, h: 150 });
    expect(ctx.pages).toBe(1);
  });
});

describe('parseBackgroundThumb / parsePageTitleName', () => {
  it('parses background shorthand and background-position variants', () => {
    expect(parseBackgroundThumb('width:200px;height:150px;background:transparent url(https://ehgt.org/s.webp) -200px 0 no-repeat', 'https://e-hentai.org/')).toEqual({
      url: 'https://ehgt.org/s.webp',
      x: 200,
      y: 0,
      w: 200,
      h: 150,
    });
    expect(parseBackgroundThumb('width: 250px; height: 188px; background: url("https://ehgt.org/c.webp") no-repeat 0 -40px', 'https://e-hentai.org/')).toEqual({
      url: 'https://ehgt.org/c.webp',
      x: 0,
      y: 40,
      w: 250,
      h: 188,
    });
    expect(parseBackgroundThumb("background-image:url('https://ehgt.org/t.jpg'); background-position: -400px -10px; width:189px; height:300px", 'https://e-hentai.org/')).toEqual({
      url: 'https://ehgt.org/t.jpg',
      x: 400,
      y: 10,
      w: 189,
      h: 300,
    });
    expect(parseBackgroundThumb('background-image:url(https://ehgt.org/plain.jpg)', 'https://e-hentai.org/')).toEqual({
      url: 'https://ehgt.org/plain.jpg',
      x: 0,
      y: 0,
      w: 0,
      h: 0,
    });
    expect(parseBackgroundThumb('background:url(data:image/gif;base64,R0lGOD)', 'https://e-hentai.org/')).toBeNull();
    expect(parseBackgroundThumb('color:red', 'https://e-hentai.org/')).toBeNull();
  });

  it('extracts page names from title attributes', () => {
    expect(parsePageTitleName('Page 1: so_0001.png')).toBe('so_0001.png');
    expect(parsePageTitleName('Page 12: 001.jpg')).toBe('001.jpg');
    expect(parsePageTitleName('Page 3')).toBe('');
    expect(parsePageTitleName('plain-name.png')).toBe('plain-name.png');
    expect(parsePageTitleName('')).toBe('');
  });
});

describe('parseGalleryPageCount', () => {
  it('reads the highest pagination number from .ptt cells and links', () => {
    expect(parseGalleryPageCount(makeDoc(paginatedGalleryHtml))).toBe(2);
    expect(parseGalleryPageCount(makeDoc('<html><body><table class="ptt"><tr><td><a href="?p=0">1</a></td><td><a href="?p=1">2</a></td><td><a href="?p=2">3</a></td></tr></table></body></html>'))).toBe(3);
    expect(parseGalleryPageCount(makeDoc('<html><body><div id="gdt"></div></body></html>'))).toBe(1);
  });
});

describe('loadGalleryContext all pages', () => {
  it('fetches remaining gallery pages and merges thumbnails in page order', async () => {
    const fetchPage = vi.fn((url) => ({
      promise: Promise.resolve({ status: 200, responseText: url.includes('?p=1') ? paginatedPage2Html : paginatedGalleryHtml, url }),
      abort: vi.fn(),
    }));
    const ctx = await loadGalleryContext(ref, {
      doc: makeDoc('<!DOCTYPE html><html><body></body></html>'),
      location: { href: 'https://e-hentai.org/', origin: 'https://e-hentai.org' },
      fetchPage,
      allPages: true,
    });
    expect(fetchPage).toHaveBeenCalledTimes(2);
    expect(fetchPage.mock.calls.map((call) => call[0])).toEqual([ref.url, ref.url + '?p=1']);
    expect(ctx.pageList).toEqual([
      { index: 1, name: '001.jpg', thumb: 'https://ehgt.org/p1.webp', url: 'https://e-hentai.org/s/a1/12345-1', sprite: { x: 0, y: 0, w: 100, h: 140 } },
      { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/p1.webp', url: 'https://e-hentai.org/s/a2/12345-2', sprite: { x: 200, y: 0, w: 100, h: 140 } },
      { index: 3, name: '003.jpg', thumb: 'https://ehgt.org/p2.webp', url: 'https://e-hentai.org/s/a3/12345-3', sprite: { x: 0, y: 0, w: 100, h: 140 } },
    ]);
  });

  it('loads the other pages for a live gallery opened on a later pagination page', async () => {
    const doc = makeDoc(paginatedPage2Html);
    const fetchPage = vi.fn((url) => ({
      promise: Promise.resolve({ status: 200, responseText: paginatedGalleryHtml, url }),
      abort: vi.fn(),
    }));
    const ctx = await loadGalleryContext(ref, {
      doc,
      location: { href: 'https://e-hentai.org/g/12345/abcdef0123/?p=1', origin: 'https://e-hentai.org' },
      fetchPage,
      allPages: true,
    });
    expect(fetchPage).toHaveBeenCalledTimes(1);
    expect(fetchPage.mock.calls[0][0]).toBe(ref.url + '?p=0');
    expect(ctx.pageList.map((page) => page.index)).toEqual([1, 2, 3]);
    expect(ctx.pageList.map((page) => page.name)).toEqual(['001.jpg', '002.jpg', '003.jpg']);
  });

  it('rejects when a pagination page fails to load', async () => {
    const fetchPage = vi.fn((url) => ({
      promise: url.includes('?p=1') ? Promise.reject(new Error('network')) : Promise.resolve({ status: 200, responseText: paginatedGalleryHtml, url }),
      abort: vi.fn(),
    }));
    await expect(loadGalleryContext(ref, {
      doc: makeDoc('<!DOCTYPE html><html><body></body></html>'),
      location: { href: 'https://e-hentai.org/', origin: 'https://e-hentai.org' },
      fetchPage,
      allPages: true,
    })).rejects.toThrow('network');
  });
});

describe('loadGalleryContext', () => {
  it('uses the live document without fetching when the current page is the gallery', async () => {
    const doc = makeDoc(galleryHtml);
    const fetchPage = vi.fn();
    const ctx = await loadGalleryContext(ref, {
      doc,
      location: { href: 'https://e-hentai.org/g/12345/abcdef0123/', origin: 'https://e-hentai.org' },
      fetchPage,
    });
    expect(fetchPage).not.toHaveBeenCalled();
    expect(ctx.title).toBe('Sample Gallery Title');
    expect(ctx.isLive).toBe(true);
  });

  it('fetches offscreen galleries via the gm transport when cross-origin', async () => {
    const fetchPage = vi.fn(() => ({
      promise: Promise.resolve({ status: 200, responseText: galleryHtml, url: ref.url }),
      abort: vi.fn(),
    }));
    const ctx = await loadGalleryContext(ref, {
      doc: makeDoc('<!DOCTYPE html><html><body></body></html>'),
      location: { href: 'https://g.e-hentai.org/', origin: 'https://g.e-hentai.org' },
      fetchPage,
    });
    expect(fetchPage).toHaveBeenCalledTimes(1);
    expect(fetchPage.mock.calls[0][0]).toBe(ref.url);
    expect(fetchPage.mock.calls[0][1]).toMatchObject({ transport: 'gm', timeout: 30000 });
    expect(ctx.title).toBe('Sample Gallery Title');
    expect(ctx.pages).toBe(3);
    expect(ctx.pageList.length).toBe(3);
    expect(ctx.isLive).toBe(false);
  });

  it('uses the xhr transport for same-origin offscreen galleries', async () => {
    const fetchPage = vi.fn(() => ({
      promise: Promise.resolve({ status: 200, responseText: galleryHtml, url: ref.url }),
      abort: vi.fn(),
    }));
    await loadGalleryContext(ref, {
      doc: makeDoc('<!DOCTYPE html><html><body></body></html>'),
      location: { href: 'https://e-hentai.org/g/99999/ffffffffff/', origin: 'https://e-hentai.org' },
      fetchPage,
    });
    expect(fetchPage.mock.calls[0][1].transport).toBe('xhr');
  });

  it('rejects with a login error when the fetched page has no gallery title', async () => {
    const fetchPage = vi.fn(() => ({
      promise: Promise.resolve({ status: 200, responseText: '<html><body>Sad Panda</body></html>', url: ref.url }),
      abort: vi.fn(),
    }));
    await expect(loadGalleryContext(ref, {
      doc: makeDoc('<!DOCTYPE html><html><body></body></html>'),
      location: { href: 'https://e-hentai.org/', origin: 'https://e-hentai.org' },
      fetchPage,
    })).rejects.toMatchObject({ kind: 'login' });
  });

  it('rejects on empty responses and missing URLs', async () => {
    const fetchPage = vi.fn(() => ({
      promise: Promise.resolve({ status: 200, responseText: '', url: ref.url }),
      abort: vi.fn(),
    }));
    await expect(loadGalleryContext(ref, {
      doc: makeDoc('<!DOCTYPE html><html><body></body></html>'),
      location: { href: 'https://e-hentai.org/', origin: 'https://e-hentai.org' },
      fetchPage,
    })).rejects.toMatchObject({ kind: 'empty' });
    await expect(loadGalleryContext({ gid: '1', token: 'aaaaaaaaaa' })).rejects.toMatchObject({ kind: 'missing-url' });
  });
});
