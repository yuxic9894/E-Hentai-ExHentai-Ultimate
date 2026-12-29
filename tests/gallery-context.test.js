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

  it('extracts page names from translated title attributes', () => {
    expect(parsePageTitleName('第 1 页: 001.jpg')).toBe('001.jpg');
    expect(parsePageTitleName('第 1 页：001.jpg')).toBe('001.jpg');
    expect(parsePageTitleName('第 1 頁：001.jpg')).toBe('001.jpg');
    expect(parsePageTitleName('1 ページ: 001.jpg')).toBe('001.jpg');
    expect(parsePageTitleName('페이지 1: 001.jpg')).toBe('001.jpg');
    expect(parsePageTitleName('第 1 页')).toBe('');
    expect(parsePageTitleName('1 ページ')).toBe('');
  });

  it('parses translated page titles in gallery thumbnails', () => {
    const doc = makeDoc(`<!DOCTYPE html><html><body><div id="gdt">
<a href="/s/a/1-1"><div title="第 1 页: 001.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/s.webp) 0 0 no-repeat"></div></a>
<a href="/s/a/2-2"><div title="1 ページ: 002.jpg" style="width:100px;height:140px;background:url(https://ehgt.org/s.webp) -200px 0 no-repeat"></div></a>
</div></body></html>`);
    const pages = parseGalleryPages(doc, 'https://e-hentai.org/g/12345/abcdef0123/');
    expect(pages.map((page) => page.name)).toEqual(['001.jpg', '002.jpg']);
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
      pageDelayMs: 0,
    });
    expect(fetchPage).toHaveBeenCalledTimes(2);
    expect(fetchPage.mock.calls.map((call) => call[0])).toEqual([ref.url, ref.url + '?p=1']);
    expect(ctx.pageList).toEqual([
      { index: 1, name: '001.jpg', thumb: 'https://ehgt.org/p1.webp', url: 'https://e-hentai.org/s/a1/12345-1', sprite: { x: 0, y: 0, w: 100, h: 140 } },
      { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/p1.webp', url: 'https://e-hentai.org/s/a2/12345-2', sprite: { x: 200, y: 0, w: 100, h: 140 } },
      { index: 3, name: '003.jpg', thumb: 'https://ehgt.org/p2.webp', url: 'https://e-hentai.org/s/a3/12345-3', sprite: { x: 0, y: 0, w: 100, h: 140 } },
    ]);
  });

  it('waits 2 seconds between pagination pages before loading the next thumbnails', async () => {
    vi.useFakeTimers();
    try {
      const fetchPage = vi.fn((url) => ({
        promise: Promise.resolve({ status: 200, responseText: url.includes('?p=1') ? paginatedPage2Html : paginatedGalleryHtml, url }),
        abort: vi.fn(),
      }));
      const promise = loadGalleryContext(ref, {
        doc: makeDoc('<!DOCTYPE html><html><body></body></html>'),
        location: { href: 'https://e-hentai.org/', origin: 'https://e-hentai.org' },
        fetchPage,
        allPages: true,
      });
      await vi.advanceTimersByTimeAsync(0);
      expect(fetchPage).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchPage).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      const ctx = await promise;
      expect(ctx.pageList.map((page) => page.index)).toEqual([1, 2, 3]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('cancels the pagination delay when isActive becomes false', async () => {
    vi.useFakeTimers();
    try {
      let active = true;
      const fetchPage = vi.fn((url) => ({
        promise: Promise.resolve({ status: 200, responseText: url.includes('?p=1') ? paginatedPage2Html : paginatedGalleryHtml, url }),
        abort: vi.fn(),
      }));
      const promise = loadGalleryContext(ref, {
        doc: makeDoc('<!DOCTYPE html><html><body></body></html>'),
        location: { href: 'https://e-hentai.org/', origin: 'https://e-hentai.org' },
        fetchPage,
        allPages: true,
        isActive: () => active,
      });
      const rejection = expect(promise).rejects.toMatchObject({ kind: 'abort' });
      await vi.advanceTimersByTimeAsync(0);
      expect(fetchPage).toHaveBeenCalledTimes(1);
      active = false;
      await vi.advanceTimersByTimeAsync(100);
      await rejection;
      expect(fetchPage).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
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
      pageDelayMs: 0,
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
      pageDelayMs: 0,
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

function realSpritePageHtml(pageIndex, pageCount = 6) {
  const sheet = `https://zurswtyclg.hath.network/c2/key${pageIndex}/4433088-${pageIndex}.webp`;
  let gdt = '';
  const count = pageIndex === 5 ? 8 : 20;
  for (let i = 1; i <= count; i++) {
    const pageNo = pageIndex * 20 + i;
    const offset = (i - 1) * 200;
    const height = (pageIndex === 5 && i >= 6) || i % 10 === 0 ? 284 : 283;
    gdt += `<a href="https://e-hentai.org/s/x${pageNo}/4433088-${pageNo}"><div title="Page ${pageNo}: img_${pageNo}.jpg" style="width:200px;height:${height}px;background:transparent url(${sheet}) -${offset}px 0 no-repeat"></div></a>`;
  }
  let ptt = '';
  for (let p = 0; p < pageCount; p++) ptt += `<td><a href="?p=${p}">${p + 1}</a></td>`;
  return `<!DOCTYPE html><html><head><title>Real Sprite Gallery</title></head><body>
<h1 id="gn">Real Sprite Gallery</h1>
<div id="gdd"><table><tr><td class="gdt1">Length:</td><td class="gdt2">${pageCount * 20} pages</td></tr></table></div>
<div id="gdt" class="gt200">${gdt}</div>
<table class="ptt"><tr>${ptt}</tr></table>
</body></html>`;
}

describe('real gt200 sprite markup', () => {
  it('parses 20 cropped page thumbnails with exact offsets and dimensions', () => {
    const doc = makeDoc(realSpritePageHtml(0));
    const pages = parseGalleryPages(doc, ref.url);
    expect(pages.length).toBe(20);
    expect(pages[0]).toEqual({
      index: 1,
      name: 'img_1.jpg',
      thumb: 'https://zurswtyclg.hath.network/c2/key0/4433088-0.webp',
      url: 'https://e-hentai.org/s/x1/4433088-1',
      sprite: { x: 0, y: 0, w: 200, h: 283 },
    });
    expect(pages[19]).toEqual({
      index: 20,
      name: 'img_20.jpg',
      thumb: 'https://zurswtyclg.hath.network/c2/key0/4433088-0.webp',
      url: 'https://e-hentai.org/s/x20/4433088-20',
      sprite: { x: 3800, y: 0, w: 200, h: 284 },
    });
    expect(pages.map((page) => page.sprite.x)).toEqual(Array.from({ length: 20 }, (_, i) => i * 200));
    expect(pages.every((page) => page.sprite.w === 200 && page.sprite.h > 0)).toBe(true);
  });

  it('loads all 108 pages across six paginated sheets without losing sprite metadata', async () => {
    const fetchPage = vi.fn((url) => {
      const match = url.match(/\?p=(\d+)/);
      const pageIndex = match ? Number(match[1]) : 0;
      return {
        promise: Promise.resolve({ status: 200, responseText: realSpritePageHtml(pageIndex), url }),
        abort: vi.fn(),
      };
    });
    const ctx = await loadGalleryContext(ref, {
      doc: makeDoc('<!DOCTYPE html><html><body></body></html>'),
      location: { href: 'https://e-hentai.org/', origin: 'https://e-hentai.org' },
      fetchPage,
      allPages: true,
      pageDelayMs: 0,
    });
    expect(ctx.pageList.length).toBe(108);
    expect(ctx.pageList.every((page) => page.sprite && page.sprite.w === 200 && page.sprite.h > 0)).toBe(true);
    expect(ctx.pageList[0].thumb).toContain('4433088-0.webp');
    expect(ctx.pageList[20].thumb).toContain('4433088-1.webp');
    expect(ctx.pageList[20].sprite).toEqual({ x: 0, y: 0, w: 200, h: 283 });
    expect(ctx.pageList[107].thumb).toContain('4433088-5.webp');
    expect(ctx.pageList[107].sprite).toEqual({ x: 1400, y: 0, w: 200, h: 284 });
    expect(ctx.pageList.map((page) => page.index)).toEqual(Array.from({ length: 108 }, (_, i) => i + 1));
  });

  it('combines split style declarations and prefers styled sprite metadata over an img fallback', () => {
    const doc = makeDoc(`<!DOCTYPE html><html><body><div id="gdt">
<a href="https://e-hentai.org/s/a/4433088-1"><img src="https://ehgt.org/fallback.jpg" alt="fallback.jpg"><div title="Page 1: real.png" style="width:200px;height:284px"><span style="background-image:url('https://zurswtyclg.hath.network/c2/key0/4433088-0.webp');background-position:-400px 0"></span></div></a>
<a href="https://e-hentai.org/s/b/4433088-2"><div style="width:200px;height:283px;background:transparent url(https://zurswtyclg.hath.network/c2/key0/4433088-0.webp) -600px 0 no-repeat"></div></a>
</div></body></html>`);
    const pages = parseGalleryPages(doc, ref.url);
    expect(pages[0]).toEqual({
      index: 1,
      name: 'real.png',
      thumb: 'https://zurswtyclg.hath.network/c2/key0/4433088-0.webp',
      url: 'https://e-hentai.org/s/a/4433088-1',
      sprite: { x: 400, y: 0, w: 200, h: 284 },
    });
    expect(pages[1].sprite).toEqual({ x: 600, y: 0, w: 200, h: 283 });
  });

  it('retries a failed pagination page once and merges all pages', async () => {
    let p1Attempts = 0;
    const fetchPage = vi.fn((url) => {
      if (url.includes('?p=1')) {
        p1Attempts++;
        if (p1Attempts === 1) {
          return { promise: Promise.reject(Object.assign(new Error('network'), { kind: 'network' })), abort: vi.fn() };
        }
        return { promise: Promise.resolve({ status: 200, responseText: paginatedPage2Html, url }), abort: vi.fn() };
      }
      return { promise: Promise.resolve({ status: 200, responseText: paginatedGalleryHtml, url }), abort: vi.fn() };
    });
    const ctx = await loadGalleryContext(ref, {
      doc: makeDoc('<!DOCTYPE html><html><body></body></html>'),
      location: { href: 'https://e-hentai.org/', origin: 'https://e-hentai.org' },
      fetchPage,
      allPages: true,
      pageDelayMs: 0,
    });
    expect(p1Attempts).toBe(2);
    expect(ctx.pageList.map((page) => page.index)).toEqual([1, 2, 3]);
    expect(ctx.pageList.map((page) => page.name)).toEqual(['001.jpg', '002.jpg', '003.jpg']);
  });
});

describe('scaled sprite sheet styles', () => {
  function pageMarkup(pages, gdtClass) {
    const cls = gdtClass === null ? '' : ` class="${gdtClass}"`;
    return `<!DOCTYPE html><html><body><div id="gdt"${cls}>${pages.map((page) => `<a href="https://e-hentai.org/s/x${page.n}/4439364-${page.n}"><div title="Page ${page.n}: ${page.n}.jpg" style="width:${page.w}px;height:${page.h}px;background:transparent url(https://zoycbewnml.hath.network/c2/key/4439364-1.webp) -${page.x}px 0 no-repeat"></div></a>`).join('')}</div></body></html>`;
  }

  it('normalizes scaled sprite geometry back onto the 200px sheet grid', () => {
    const doc = makeDoc(pageMarkup([
      { n: 21, w: 512, h: 683, x: 0 },
      { n: 22, w: 512, h: 683, x: 512 },
      { n: 23, w: 512, h: 683, x: 1024 },
      { n: 24, w: 512, h: 384, x: 1536 },
    ], 'gt200'));
    const pages = parseGalleryPages(doc, 'https://e-hentai.org/g/4439364/653e9d6472/');
    expect(pages.map((page) => page.sprite)).toEqual([
      { x: 0, y: 0, w: 200, h: 267 },
      { x: 200, y: 0, w: 200, h: 267 },
      { x: 400, y: 0, w: 200, h: 267 },
      { x: 600, y: 0, w: 200, h: 150 },
    ]);
  });

  it('keeps the display aspect of narrow pages inside scaled cells', () => {
    const doc = makeDoc(pageMarkup([
      { n: 1, w: 484, h: 768, x: 0 },
      { n: 2, w: 484, h: 768, x: 512 },
    ], 'gt200'));
    const pages = parseGalleryPages(doc, ref.url);
    expect(pages.map((page) => page.sprite)).toEqual([
      { x: 0, y: 0, w: 189, h: 300 },
      { x: 200, y: 0, w: 189, h: 300 },
    ]);
  });

  it('leaves unscaled gt200 and gt100 sprites untouched', () => {
    const unscaled = parseGalleryPages(makeDoc(pageMarkup([
      { n: 1, w: 189, h: 300, x: 0 },
      { n: 2, w: 200, h: 267, x: 200 },
      { n: 3, w: 200, h: 150, x: 400 },
    ], 'gt200')), ref.url);
    expect(unscaled.map((page) => page.sprite)).toEqual([
      { x: 0, y: 0, w: 189, h: 300 },
      { x: 200, y: 0, w: 200, h: 267 },
      { x: 400, y: 0, w: 200, h: 150 },
    ]);
    const small = parseGalleryPages(makeDoc(pageMarkup([
      { n: 1, w: 100, h: 141, x: 0 },
      { n: 2, w: 100, h: 141, x: 100 },
      { n: 3, w: 100, h: 141, x: 200 },
    ], 'gt100')), ref.url);
    expect(small.map((page) => page.sprite.x)).toEqual([0, 100, 200]);
    expect(small[0].sprite).toEqual({ x: 0, y: 0, w: 100, h: 141 });
  });

  it('normalizes scaled gt100 sprites to 100px cells', () => {
    const doc = makeDoc(pageMarkup([
      { n: 1, w: 150, h: 212, x: 0 },
      { n: 2, w: 150, h: 212, x: 150 },
      { n: 3, w: 150, h: 212, x: 300 },
    ], 'gt100'));
    const pages = parseGalleryPages(doc, ref.url);
    expect(pages.map((page) => page.sprite)).toEqual([
      { x: 0, y: 0, w: 100, h: 141 },
      { x: 100, y: 0, w: 100, h: 141 },
      { x: 200, y: 0, w: 100, h: 141 },
    ]);
  });

  it('normalizes a single scaled page on a sheet and pages without a gdt class', () => {
    const single = parseGalleryPages(makeDoc(pageMarkup([
      { n: 41, w: 512, h: 683, x: 0 },
    ], 'gt200')), ref.url);
    expect(single[0].sprite).toEqual({ x: 0, y: 0, w: 200, h: 267 });
    const unclassed = parseGalleryPages(makeDoc(pageMarkup([
      { n: 1, w: 512, h: 683, x: 0 },
      { n: 2, w: 512, h: 683, x: 512 },
    ], null)), ref.url);
    expect(unclassed.map((page) => page.sprite)).toEqual([
      { x: 0, y: 0, w: 200, h: 267 },
      { x: 200, y: 0, w: 200, h: 267 },
    ]);
  });

  function sheetMarkup(cells, gdtClass = 'gt200') {
    const cls = gdtClass === null ? '' : ` class="${gdtClass}"`;
    return `<!DOCTYPE html><html><body><div id="gdt"${cls}>${cells.map((cell, i) => `<a href="https://e-hentai.org/s/x${i + 1}/4440143-${i + 1}"><div title="Page ${i + 1}: bosei1_${String(i + 1).padStart(3, '0')}.jpg" style="width:${cell.w}px;height:${cell.h}px;background:transparent url(https://praogxqcch.hath.network/c2/ea3en9uon176av1au7/4440143-2.webp) -${cell.x}px ${cell.y || 0} no-repeat"></div></a>`).join('')}</div></body></html>`;
  }

  function pageTwoCells(scale = 1, opts = {}) {
    return Array.from({ length: 20 }, (_, i) => ({
      w: Math.round(200 * (opts.w === undefined ? scale : opts.w)),
      h: Math.round(280 * (opts.h === undefined ? scale : opts.h)),
      x: Math.round(i * 200 * (opts.x === undefined ? scale : opts.x)),
    }));
  }

  function grid(cells) {
    return cells.map((cell, i) => ({ x: i * 200, y: 0, w: cell.w, h: cell.h }));
  }

  it('normalizes width/height-only scaled cells whose background positions are unscaled', () => {
    const cells = pageTwoCells(2.56, { x: 1 });
    const pages = parseGalleryPages(makeDoc(sheetMarkup(cells)), 'https://e-hentai.org/g/4440143/dfbacc040c/');
    expect(pages.map((page) => page.sprite)).toEqual(grid(pageTwoCells()));
  });

  it('normalizes position-only scaled cells while keeping cell dimensions', () => {
    const cells = pageTwoCells(2.56, { w: 1, h: 1 });
    const pages = parseGalleryPages(makeDoc(sheetMarkup(cells)), 'https://e-hentai.org/g/4440143/dfbacc040c/');
    expect(pages.map((page) => page.sprite)).toEqual(grid(pageTwoCells()));
  });

  it('normalizes mixed scaled and unscaled cells on one sheet', () => {
    const scaled = pageTwoCells(2.56).slice(0, 10);
    const unscaled = pageTwoCells(1).slice(10);
    const pages = parseGalleryPages(makeDoc(sheetMarkup([...scaled, ...unscaled])), 'https://e-hentai.org/g/4440143/dfbacc040c/');
    expect(pages.map((page) => page.sprite)).toEqual(grid(pageTwoCells()));
  });

  it('normalizes mixed width/height-only scaled cells on one sheet', () => {
    const scaled = pageTwoCells(2.56, { x: 1 }).slice(0, 10);
    const unscaled = pageTwoCells(1).slice(10);
    const pages = parseGalleryPages(makeDoc(sheetMarkup([...scaled, ...unscaled])), 'https://e-hentai.org/g/4440143/dfbacc040c/');
    expect(pages.map((page) => page.sprite)).toEqual(grid(pageTwoCells()));
  });

  it('recovers placeholder zero positions from the neighbouring cells', () => {
    const cells = pageTwoCells(2.56);
    cells[5] = { ...cells[5], x: 0 };
    cells[19] = { ...cells[19], x: 0 };
    const pages = parseGalleryPages(makeDoc(sheetMarkup(cells)), 'https://e-hentai.org/g/4440143/dfbacc040c/');
    expect(pages.map((page) => page.sprite)).toEqual(grid(pageTwoCells()));
  });

  it('assigns sequential cells when every position on a scaled sheet is zero', () => {
    const cells = pageTwoCells(2.56).map((cell) => ({ ...cell, x: 0 }));
    const pages = parseGalleryPages(makeDoc(sheetMarkup(cells)), 'https://e-hentai.org/g/4440143/dfbacc040c/');
    expect(pages.map((page) => page.sprite)).toEqual(grid(pageTwoCells()));
  });

  it('leaves unscaled pages with zero positions untouched', () => {
    const cells = pageTwoCells(1).map((cell) => ({ ...cell, x: 0 }));
    const pages = parseGalleryPages(makeDoc(sheetMarkup(cells)), 'https://e-hentai.org/g/4440143/dfbacc040c/');
    expect(pages.map((page) => page.sprite)).toEqual(cells.map(() => ({ x: 0, y: 0, w: 200, h: 280 })));
  });

  it('normalizes width/height-only scaled cells without a gdt class', () => {
    const cells = pageTwoCells(2.56, { x: 1 });
    const pages = parseGalleryPages(makeDoc(sheetMarkup(cells, null)), 'https://e-hentai.org/g/4440143/dfbacc040c/');
    expect(pages.map((page) => page.sprite)).toEqual(grid(pageTwoCells()));
  });

  it('keeps the real unscaled 4440143 page-2 sheet and narrow cells untouched', () => {
    const pages = parseGalleryPages(makeDoc(sheetMarkup(pageTwoCells())), 'https://e-hentai.org/g/4440143/dfbacc040c/');
    expect(pages.map((page) => page.sprite)).toEqual(grid(pageTwoCells()));
    const narrow = pageTwoCells();
    narrow[0] = { w: 189, h: 300, x: 0 };
    narrow[1] = { w: 189, h: 300, x: 200 };
    const narrowPages = parseGalleryPages(makeDoc(sheetMarkup(narrow)), 'https://e-hentai.org/g/4440143/dfbacc040c/');
    expect(narrowPages.map((page) => page.sprite)).toEqual(grid(narrow));
  });
});
