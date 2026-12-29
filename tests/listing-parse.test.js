import { describe, it, expect, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  parseListingRows,
  parseGalleryRefFromUrl,
  isGalleryUrl,
  isListingDoc,
} from '../src/core/parse/listing.js';

function docFrom(html) {
  return new JSDOM(html, { url: 'https://exhentai.org/' }).window.document;
}

const thumbnailViewHtml = `<!DOCTYPE html><html><body>
<table class="itg gltc">
<tr>
<td class="gl1c glcat"><div class="cn ct2">Doujinshi</div></td>
<td class="gl2c"><div class="glthumb"><img src="https://ehgt.org/t/thumb1.jpg" /></div></td>
<td class="gl3c glname"><a href="https://exhentai.org/g/4435713/394ebf9d8b/"><div class="glink">First Gallery Title</div></a></td>
<td class="gl4c glhide"><div><a href="https://exhentai.org/uploader/Temporaling">Temporaling</a></div><div>15 pages</div></td>
</tr>
<tr>
<td class="gl1c glcat"><div class="cn ct2">Misc</div></td>
<td class="gl2c"><div class="glthumb"><img data-src="https://ehgt.org/t/thumb2.jpg" src="data:image/gif;base64,R0lGOD" /></div></td>
<td class="gl3c glname"><a href="https://exhentai.org/g/4435725/a529d7c71d/"><div class="glink">Second Gallery Title</div></a></td>
<td class="gl4c glhide"><div><a href="https://exhentai.org/uploader/Wolf">Wolf</a></div><div>1,237 pages</div></td>
</tr>
</table>
</body></html>`;

const minimalViewHtml = `<!DOCTYPE html><html><body>
<table class="itg gltm">
<tr>
<td class="gl1c glcat"><div class="cn ct2">Manga</div></td>
<td class="gl2c"><div class="glthumb"><img src="https://ehgt.org/t/thumb3.jpg" /></div></td>
<td class="gl3c glname"><a href="/g/4435708/ba28673f98/"><span class="glink">Minimal View Title</span></a></td>
<td class="gl4c"><div><a href="/uploader/pikachiu24">pikachiu24</a></div><div>42 pages</div></td>
</tr>
</table>
</body></html>`;

const liveThumbnailViewHtml = `<!DOCTYPE html><html><body>
<div class="itg gld">
<div class="gl1t">
<a href="https://e-hentai.org/g/4436004/3e11107b4c/"><div class="gl4t glname glink">Thumbnail View Title</div></a>
<div class="gl3t" style="height:340px;width:250px"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><img style="height:359px;width:250px;top:-9px" alt="Thumbnail View Title" title="Thumbnail View Title" src="https://ehgt.org/w/02/909/82989-qc1vwvk1.webp" /></a></div>
<div class="gl5t"><div><div class="cs ct9" onclick="document.location='https://e-hentai.org/non-h'">Non-H</div><div id="posted_4436004">2026-12-27 14:28</div></div><div><div class="ir" style="background-position:-48px -21px"></div><div>43 pages</div><div class="gldown"><img src="https://ehgt.org/g/td.png" alt="T" title="No torrents available" /></div></div></div>
</div>
<div class="gl1t">
<a href="https://e-hentai.org/g/4436003/222b534d34/"><div class="gl4t glname glink">Second Thumbnail Title</div></a>
<div class="gl3t" style="height:188px;width:250px"><a href="https://e-hentai.org/g/4436003/222b534d34/"><img alt="Second Thumbnail Title" title="Second Thumbnail Title" src="data:image/gif;base64,R0lGOD" data-src="https://ehgt.org/w/02/909/83100-vecs82f6.webp" /></a></div>
<div class="gl5t"><div><div class="cs ct2" onclick="document.location='https://e-hentai.org/doujinshi'">Doujinshi</div><div id="posted_4436003">2026-12-27 14:28</div></div><div><div class="ir"></div><div>1,237 pages</div><div class="gldown"></div></div></div>
</div>
</div>
</body></html>`;

const exhentaiThumbnailViewHtml = `<!DOCTYPE html><html><body>
<div class="ido"><div></div><div class="itg gld">
<div class="gl1t">
<a href="https://exhentai.org/g/4436004/3e11107b4c/"><div class="gl4t glname glink">ExHentai Thumbnail Title</div></a>
<div class="gl3t" style="height:340px;width:250px"><a href="https://exhentai.org/g/4436004/3e11107b4c/"><img alt="ExHentai Thumbnail Title" title="ExHentai Thumbnail Title" src="https://ehgt.org/w/02/909/82989-qc1vwvk1.webp" /></a></div>
<div class="gl5t"><div><div class="cs ct9">Non-H</div><div id="posted_4436004">2026-12-27 14:28</div></div><div><div class="ir"></div><div>52 pages · 1.2 GiB</div><div class="gldown"></div></div></div>
</div>
</div></div>
</body></html>`;

const exhentaiDirectPagesHtml = `<!DOCTYPE html><html><body>
<div class="ido"><div></div><div class="itg gld">
<div class="gl1t">
<a href="https://exhentai.org/g/4436004/3e11107b4c/"><div class="gl4t glname glink">ExHentai Direct Pages Title</div></a>
<div class="gl3t" style="height:340px;width:250px"><a href="https://exhentai.org/g/4436004/3e11107b4c/"><img alt="ExHentai Direct Pages Title" title="ExHentai Direct Pages Title" src="https://ehgt.org/w/02/909/82989-qc1vwvk1.webp" /></a></div>
<div class="gl5t"><div><div class="cs ct9">Non-H</div><div id="posted_4436004">2026-12-27 14:28</div></div><div><div class="ir"></div><div>52</div><div class="gldown"></div></div></div>
</div>
</div></div>
</body></html>`;

function exhentaiPagesHtml(pagesText) {
  return `<!DOCTYPE html><html><body><div class="itg gld"><div class="gl1t">
<a href="https://exhentai.org/g/4436004/3e11107b4c/"><div class="gl4t glname glink">Localized Pages Title</div></a>
<div class="gl3t"><a href="https://exhentai.org/g/4436004/3e11107b4c/"><img alt="Localized Pages Title" title="Localized Pages Title" src="https://ehgt.org/t.jpg" /></a></div>
<div class="gl5t"><div><div class="cs ct9">Non-H</div><div id="posted_4436004">2026-12-27 14:28</div></div><div><div class="ir"></div><div>${pagesText}</div><div class="gldown"></div></div></div>
</div></div></body></html>`;
}

const liveExtendedViewHtml = `<!DOCTYPE html><html><body>
<table class="itg glte"><tr>
<td class="gl1e" style="width:250px"><div style="height:340px;width:250px"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><img style="height:359px;width:250px;top:-9px" alt="Extended View Title" title="Extended View Title" src="https://ehgt.org/w/02/909/82989-qc1vwvk1.webp" /></a></div></td>
<td class="gl2e"><div><div class="gl3e"><div class="cn ct9" onclick="document.location='https://e-hentai.org/non-h'">Non-H</div><div id="posted_4436004">2026-12-27 14:28</div><div class="ir"></div><div><a href="https://e-hentai.org/uploader/%E7%BA%AF%E5%B8%85%E5%93%A5">纯帅哥</a></div><div>43 pages</div><div class="gldown"></div></div><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><div class="gl4e glname" style="min-height:348px"><div class="glink">Extended View Title</div><div><table><tr><td class="tc">language:</td><td><div class="gt" title="language:chinese">chinese</div></td></tr></table></div></div></a></div></td>
</tr></table>
</body></html>`;

const liveMinimalViewHtml = `<!DOCTYPE html><html><body>
<table class="itg gltm"><tr>
<td class="gl1m glcat"><div class="cs ct9" onclick="document.location='https://e-hentai.org/non-h'">Non-H</div></td>
<td class="gl2m"><div class="glcut" id="ic4436004"></div><div class="glthumb" id="it4436004" style="top:-21px;height:405px"><div><img style="height:359px;width:250px;top:-9px" alt="Minimal Live Title" title="Minimal Live Title" src="data:image/gif;base64,R0lGOD" data-src="https://ehgt.org/w/02/909/82989-qc1vwvk1.webp" /></div><div><div><div class="cs ct9">Non-H</div><div id="postedpop_4436004">2026-12-27 14:28</div></div><div><div class="ir"></div><div>43 pages</div></div></div></div><div id="posted_4436004">2026-12-27 14:28</div></td>
<td class="gl6m"><div class="gldown"></div></td>
<td class="gl3m glname"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><div class="glink">Minimal Live Title</div></a></td>
<td class="gl4m"><div class="ir"></div></td>
<td class="gl5m glhide"><div><a href="https://e-hentai.org/uploader/%E7%BA%AF%E5%B8%85%E5%93%A5">纯帅哥</a></div></td>
</tr></table>
</body></html>`;

const liveCompactViewHtml = `<!DOCTYPE html><html><body>
<table class="itg gltc"><tr>
<td class="gl1c glcat"><div class="cn ct9" onclick="document.location='https://e-hentai.org/non-h'">Non-H</div></td>
<td class="gl2c"><div class="glcut" id="ic4436004"></div><div class="glthumb" id="it4436004" style="top:-22px;height:405px"><div><img style="height:359px;width:250px;top:-9px" alt="Compact Live Title" title="Compact Live Title" src="https://ehgt.org/w/02/909/82989-qc1vwvk1.webp" /></div><div><div><div class="cn ct9">Non-H</div><div id="postedpop_4436004">2026-12-27 14:28</div></div><div><div class="ir"></div><div>43 pages</div></div></div></div><div><div id="posted_4436004">2026-12-27 14:28</div><div class="ir"></div><div class="gldown"></div></div></td>
<td class="gl3c glname"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><div class="glink">Compact Live Title</div></a></td>
<td class="gl4c glhide"><div><a href="https://e-hentai.org/uploader/%E7%BA%AF%E5%B8%85%E5%93%A5">纯帅哥</a></div><div>43 pages</div></td>
</tr></table>
</body></html>`;

describe('parseListingRows', () => {
  it('parses thumbnail-view rows (table.itg gltc)', () => {
    const rows = parseListingRows(docFrom(thumbnailViewHtml), 'https://exhentai.org/');
    expect(rows.length).toBe(2);
    expect(rows[0]).toEqual({
      gid: '4435713',
      token: '394ebf9d8b',
      url: 'https://exhentai.org/g/4435713/394ebf9d8b/',
      host: 'exhentai.org',
      title: 'First Gallery Title',
      pages: 15,
      category: 'Doujinshi',
      uploader: 'Temporaling',
      posted: '',
      thumb: 'https://ehgt.org/t/thumb1.jpg',
    });
    expect(rows[1].gid).toBe('4435725');
    expect(rows[1].pages).toBe(1237);
    expect(rows[1].category).toBe('Misc');
    expect(rows[1].uploader).toBe('Wolf');
    expect(rows[1].thumb).toBe('https://ehgt.org/t/thumb2.jpg');
  });

  it('parses minimal-view rows with relative links', () => {
    const rows = parseListingRows(docFrom(minimalViewHtml), 'https://e-hentai.org/');
    expect(rows.length).toBe(1);
    expect(rows[0].gid).toBe('4435708');
    expect(rows[0].token).toBe('ba28673f98');
    expect(rows[0].url).toBe('https://e-hentai.org/g/4435708/ba28673f98/');
    expect(rows[0].title).toBe('Minimal View Title');
    expect(rows[0].pages).toBe(42);
    expect(rows[0].category).toBe('Manga');
    expect(rows[0].uploader).toBe('pikachiu24');
    expect(rows[0].posted).toBe('');
  });

  it('skips rows missing gid/token or title and dedupes by gid', () => {
    const doc = docFrom(`<!DOCTYPE html><html><body><table class="itg">
<tr><td class="gl3c glname"><a href="/g/1111111111/aaaaaaaaaa/"><div class="glink">Valid</div></a></td><td class="gl4c"><div>3 pages</div></td></tr>
<tr><td class="gl3c glname"><a href="/g/1111111111/aaaaaaaaaa/"><div class="glink">Duplicate</div></a></td><td class="gl4c"><div>3 pages</div></td></tr>
<tr><td class="gl3c glname"><a href="/g/2222222222/bbbbbbbbbb/"><div class="glink"></div></a></td><td class="gl4c"><div>3 pages</div></td></tr>
<tr><td class="gl3c glname"><a href="/gallery/not-a-gallery/"><div class="glink">Not a gallery</div></a></td><td class="gl4c"><div>3 pages</div></td></tr>
<tr><td class="gl3c glname"><a href="/g/3333333333/cccccccccc/"><div class="glink">No pages</div></a></td><td class="gl4c"><div>unknown</div></td></tr>
</table></body></html>`);
    const rows = parseListingRows(doc, 'https://e-hentai.org/');
    expect(rows.map((row) => row.gid)).toEqual(['1111111111', '3333333333']);
    expect(rows[1].pages).toBeNull();
    expect(rows[1].category).toBe('');
    expect(rows[1].uploader).toBe('');
    expect(rows[1].posted).toBe('');
    expect(rows[1].thumb).toBe('');
  });

  it('falls back to link title or image alt when .glink is missing', () => {
    const doc = docFrom(`<!DOCTYPE html><html><body><table class="itg">
<tr><td class="gl3c glname"><a href="/g/4444444444/dddddddddd/" title="Title From Link"><img alt="Alt Title" /></a></td></tr>
<tr><td class="gl3c glname"><a href="/g/5555555555/eeeeeeeeee/"><img alt="Alt Only" /></a></td></tr>
</table></body></html>`);
    const rows = parseListingRows(doc, 'https://e-hentai.org/');
    expect(rows.map((row) => row.title)).toEqual(['Title From Link', 'Alt Only']);
  });

  it('parses live-style thumbnail view items (div.itg.gld > div.gl1t)', () => {
    const doc = docFrom(liveThumbnailViewHtml);
    expect(isListingDoc(doc)).toBe(true);
    const rows = parseListingRows(doc, 'https://e-hentai.org/');
    expect(rows).toEqual([
      {
        gid: '4436004',
        token: '3e11107b4c',
        url: 'https://e-hentai.org/g/4436004/3e11107b4c/',
        host: 'e-hentai.org',
        title: 'Thumbnail View Title',
        pages: 43,
        category: 'Non-H',
        uploader: '',
        posted: '2026-12-27 14:28',
        thumb: 'https://ehgt.org/w/02/909/82989-qc1vwvk1.webp',
      },
      {
        gid: '4436003',
        token: '222b534d34',
        url: 'https://e-hentai.org/g/4436003/222b534d34/',
        host: 'e-hentai.org',
        title: 'Second Thumbnail Title',
        pages: 1237,
        category: 'Doujinshi',
        uploader: '',
        posted: '2026-12-27 14:28',
        thumb: 'https://ehgt.org/w/02/909/83100-vecs82f6.webp',
      },
    ]);
  });

  it('parses exhentai thumbnail rows with extra text around the page count', () => {
    const doc = docFrom(exhentaiThumbnailViewHtml);
    expect(isListingDoc(doc)).toBe(true);
    const rows = parseListingRows(doc, 'https://exhentai.org/');
    expect(rows.length).toBe(1);
    expect(rows[0]).toMatchObject({
      gid: '4436004',
      token: '3e11107b4c',
      title: 'ExHentai Thumbnail Title',
      pages: 52,
      category: 'Non-H',
      posted: '2026-12-27 14:28',
      thumb: 'https://ehgt.org/w/02/909/82989-qc1vwvk1.webp',
    });
  });

  it('falls back to the gl5t direct page-count cell when the text is bare', () => {
    const doc = docFrom(exhentaiDirectPagesHtml);
    const rows = parseListingRows(doc, 'https://exhentai.org/');
    expect(rows.length).toBe(1);
    expect(rows[0].pages).toBe(52);
  });

  it('parses localized page counts from the gl5t cell', () => {
    const variants = [
      ['52 页', 52],
      ['1,237 页', 1237],
      ['52 ページ', 52],
      ['52페이지', 52],
      ['52 Seiten', 52],
      ['52 páginas', 52],
      ['52 pagine', 52],
      ['52 страниц', 52],
      ['52p', 52],
      ['Pages: 52', 52],
      ['52 pages · 1.2 GiB', 52],
      ['52', 52],
    ];
    for (const [text, expected] of variants) {
      const rows = parseListingRows(docFrom(exhentaiPagesHtml(text)), 'https://exhentai.org/');
      expect(rows.length).toBe(1);
      expect(rows[0].pages).toBe(expected);
    }
  });

  it('logs a diagnostic when a gl5t row has no parseable page count', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      const rows = parseListingRows(docFrom(exhentaiPagesHtml('unknown')), 'https://exhentai.org/');
      expect(rows.length).toBe(1);
      expect(rows[0].pages).toBeNull();
      const logged = spy.mock.calls.map((call) => call.join(' ')).join('\n');
      expect(logged).toContain('4436004');
      expect(logged).toContain('unknown');
    } finally {
      spy.mockRestore();
    }
  });

  it('parses live-style extended view rows (table.itg.glte)', () => {
    const doc = docFrom(liveExtendedViewHtml);
    expect(isListingDoc(doc)).toBe(true);
    const rows = parseListingRows(doc, 'https://e-hentai.org/');
    expect(rows.length).toBe(1);
    expect(rows[0]).toMatchObject({
      gid: '4436004',
      token: '3e11107b4c',
      title: 'Extended View Title',
      pages: 43,
      category: 'Non-H',
      uploader: '纯帅哥',
      posted: '2026-12-27 14:28',
      thumb: 'https://ehgt.org/w/02/909/82989-qc1vwvk1.webp',
    });
  });

  it('parses live-style minimal view rows (table.itg.gltm with gl1m/gl2m/gl3m/gl5m)', () => {
    const doc = docFrom(liveMinimalViewHtml);
    expect(isListingDoc(doc)).toBe(true);
    const rows = parseListingRows(doc, 'https://e-hentai.org/');
    expect(rows.length).toBe(1);
    expect(rows[0]).toMatchObject({
      gid: '4436004',
      token: '3e11107b4c',
      title: 'Minimal Live Title',
      pages: 43,
      category: 'Non-H',
      uploader: '纯帅哥',
      posted: '2026-12-27 14:28',
      thumb: 'https://ehgt.org/w/02/909/82989-qc1vwvk1.webp',
    });
  });

  it('parses live-style compact view rows (table.itg.gltc with gl2c/gl4c)', () => {
    const doc = docFrom(liveCompactViewHtml);
    expect(isListingDoc(doc)).toBe(true);
    const rows = parseListingRows(doc, 'https://e-hentai.org/');
    expect(rows.length).toBe(1);
    expect(rows[0]).toMatchObject({
      gid: '4436004',
      token: '3e11107b4c',
      title: 'Compact Live Title',
      pages: 43,
      category: 'Non-H',
      uploader: '纯帅哥',
      posted: '2026-12-27 14:28',
      thumb: 'https://ehgt.org/w/02/909/82989-qc1vwvk1.webp',
    });
  });

  it('returns an empty list for toplist tables (table.ttl)', () => {
    const doc = docFrom(`<!DOCTYPE html><html><body><table class="ttl"><tr><td><a href="/g/1234567890/abcdef0123/">Toplist</a></td></tr></table></body></html>`);
    expect(parseListingRows(doc, 'https://e-hentai.org/')).toEqual([]);
    expect(isListingDoc(doc)).toBe(false);
  });

  it('handles missing or invalid documents', () => {
    expect(parseListingRows(null)).toEqual([]);
    expect(parseListingRows({})).toEqual([]);
  });
});

describe('parseGalleryRefFromUrl / isGalleryUrl', () => {
  it('parses gallery URLs and normalizes them', () => {
    expect(parseGalleryRefFromUrl('https://exhentai.org/g/4435713/394EBF9D8B/?p=2')).toEqual({
      gid: '4435713',
      token: '394ebf9d8b',
      url: 'https://exhentai.org/g/4435713/394ebf9d8b/',
      host: 'exhentai.org',
    });
    expect(parseGalleryRefFromUrl('https://e-hentai.org/g/12345/abcdef0123')).not.toBeNull();
    expect(parseGalleryRefFromUrl('https://e-hentai.org/')).toBeNull();
    expect(parseGalleryRefFromUrl('https://e-hentai.org/g/12345/short/')).toBeNull();
    expect(parseGalleryRefFromUrl('')).toBeNull();
  });

  it('detects gallery URLs', () => {
    expect(isGalleryUrl('https://e-hentai.org/g/12345/abcdef0123/')).toBe(true);
    expect(isGalleryUrl('https://e-hentai.org/')).toBe(false);
    expect(isGalleryUrl('https://e-hentai.org/g/12345/abcdef0123/extra')).toBe(false);
  });
});
