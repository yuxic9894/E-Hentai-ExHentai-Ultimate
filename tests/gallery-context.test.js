import { describe, it, expect, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { createGalleryContext, loadGalleryContext, parseGalleryPages } from '../src/core/gallery-context.js';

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
