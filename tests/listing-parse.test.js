import { describe, it, expect } from 'vitest';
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
