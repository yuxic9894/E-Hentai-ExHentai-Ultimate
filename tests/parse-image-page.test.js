import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  parseImagePage,
  parseImagePageWithDom,
  parseImagePageWithRegex,
} from '../src/core/parse/image-page.js';

const fixture = (name) => readFileSync(resolve(process.cwd(), 'tests/fixtures', name), 'utf8');

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('parseImagePage', () => {
  it('prefers the original image link when logged in', () => {
    const html = fixture('image-page.html');
    const result = parseImagePage(html, { isLoggedIn: true });
    expect(result.imageURL).toBe(
      'https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123'
    );
    expect(result.fileName).toBe('Sample Gallery Title');
    expect(result.nextNL).toBe('12345-67890');
    expect(result.resolution).toEqual({ width: 1017, height: 1430 });
  });

  it('uses the preview image when not logged in', () => {
    const html = fixture('image-page.html');
    const result = parseImagePage(html, { isLoggedIn: false });
    expect(result.imageURL).toBe(
      'https://abc.hath.network/h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/000.webp'
    );
    expect(result.fileName).toBe('Sample Gallery Title');
    expect(result.nextNL).toBe('12345-67890');
    expect(result.resolution).toEqual({ width: 1017, height: 1430 });
  });

  it('uses the preview image when forceResized is true', () => {
    const html = fixture('image-page.html');
    const result = parseImagePage(html, { isLoggedIn: true, forceResized: true });
    expect(result.imageURL).toContain('/h/');
    expect(result.imageURL).not.toContain('/fullimg.php');
  });

  it('uses the original image link when forceAsLogin is true', () => {
    const html = fixture('image-page.html');
    const result = parseImagePage(html, { isLoggedIn: false, forceAsLogin: true });
    expect(result.imageURL).toContain('/fullimg.php');
  });

  it('parses preview pages without an original link', () => {
    const html = fixture('image-page-preview.html');
    const result = parseImagePage(html, { isLoggedIn: true });
    expect(result.imageURL).toBe(
      'https://abc.hath.network/h/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-100-200-300-jpg/keystamp=1-2;fileindex=42;xres=1280/001.jpg'
    );
    expect(result.fileName).toBe('Preview Only Title');
    expect(result.nextNL).toBeNull();
    expect(result.resolution).toEqual({ width: 200, height: 300 });
  });

  it('falls back to the third image regex when id="img" is missing', () => {
    const html = fixture('image-page-no-id.html');
    const result = parseImagePage(html, { isLoggedIn: false });
    expect(result.imageURL).toBe('https://cdn.example.com/preview/001.jpg');
    expect(result.fileName).toBe('No Id Title');
    expect(result.nextNL).toBeNull();
    expect(result.resolution).toEqual({ width: 100, height: 200 });
  });

  it('appends nl to original image links', () => {
    const html = fixture('image-page.html');
    const result = parseImagePage(html, {
      isLoggedIn: true,
      prevNextNL: 'prev-nl',
      neverSendNL: false,
    });
    expect(result.imageURL).toBe(
      'https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123&nl=prev-nl'
    );
  });

  it('does not append nl when neverSendNL is true', () => {
    const html = fixture('image-page.html');
    const result = parseImagePage(html, {
      isLoggedIn: true,
      prevNextNL: 'prev-nl',
      neverSendNL: true,
    });
    expect(result.imageURL).toBe('https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123');
  });

  it('does not append nl to non-original image links', () => {
    const html = fixture('image-page.html');
    const result = parseImagePage(html, {
      isLoggedIn: false,
      prevNextNL: 'prev-nl',
      neverSendNL: false,
    });
    expect(result.imageURL).not.toContain('nl=');
    const resized = parseImagePage(html, {
      isLoggedIn: true,
      forceResized: true,
      prevNextNL: 'prev-nl',
      neverSendNL: false,
    });
    expect(resized.imageURL).toContain('/h/');
    expect(resized.imageURL).not.toContain('nl=');
  });

  it('throws on malformed HTML without image data', () => {
    expect(() => parseImagePage('<html><body>no image</body></html>', {})).toThrow();
  });

  it('parses the filename-first site info line on both DOM and regex paths', () => {
    const html =
      '<div id="i3"><img id="img" src="https://cdn.example.com/preview/0003.jpg" /></div>' +
      '<div id="i6"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div>' +
      '<div>0003.jpg :: 1017 x 1430 :: 105.0 KiB</div>';
    const expected = {
      imageURL: 'https://cdn.example.com/preview/0003.jpg',
      fileName: '0003.jpg',
      nextNL: null,
      resolution: { width: 1017, height: 1430 },
    };
    expect(parseImagePageWithDom(html, { isLoggedIn: false })).toEqual(expected);
    expect(parseImagePageWithRegex(html, { isLoggedIn: false })).toEqual(expected);
    expect(parseImagePage(html, { isLoggedIn: false })).toEqual(expected);
  });

  it('returns a null resolution without crashing when the info line has no dimensions', () => {
    const html =
      '<div id="i3"><img id="img" src="https://cdn.example.com/preview/0003.jpg" /></div>' +
      '<div id="i6"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div>' +
      '<div>0003.jpg :: 105.0 KiB</div>';
    const expected = {
      imageURL: 'https://cdn.example.com/preview/0003.jpg',
      fileName: '0003.jpg',
      nextNL: null,
      resolution: null,
    };
    expect(parseImagePageWithDom(html, { isLoggedIn: false })).toEqual(expected);
    expect(parseImagePageWithRegex(html, { isLoggedIn: false })).toEqual(expected);
    expect(parseImagePage(html, { isLoggedIn: false })).toEqual(expected);

    const zero = html.replace('105.0 KiB', '0 x 0 :: 1.0 KiB');
    expect(parseImagePageWithDom(zero, { isLoggedIn: false }).resolution).toBeNull();
    expect(parseImagePageWithRegex(zero, { isLoggedIn: false }).resolution).toBeNull();
  });

  it('works without options', () => {
    const html = fixture('image-page-preview.html');
    const result = parseImagePage(html);
    expect(result.imageURL).toContain('/h/');
    expect(result.fileName).toBe('Preview Only Title');
  });
});

describe('parseImagePage DOMParser path', () => {
  it('parses the image page with DOMParser', () => {
    const html = fixture('image-page.html');
    const spy = vi.spyOn(DOMParser.prototype, 'parseFromString');
    const result = parseImagePage(html, { isLoggedIn: true });
    expect(spy).toHaveBeenCalledWith(html, 'text/html');
    expect(result).toEqual({
      imageURL: 'https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123',
      fileName: 'Sample Gallery Title',
      nextNL: '12345-67890',
      resolution: { width: 1017, height: 1430 },
    });
  });

  it('extracts original, preview, filename and nl through the DOM path', () => {
    const html = fixture('image-page.html');
    expect(parseImagePageWithDom(html, { isLoggedIn: true })).toEqual({
      imageURL: 'https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123',
      fileName: 'Sample Gallery Title',
      nextNL: '12345-67890',
      resolution: { width: 1017, height: 1430 },
    });
    expect(parseImagePageWithDom(html, { isLoggedIn: false })).toEqual({
      imageURL:
        'https://abc.hath.network/h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/000.webp',
      fileName: 'Sample Gallery Title',
      nextNL: '12345-67890',
      resolution: { width: 1017, height: 1430 },
    });
    expect(parseImagePageWithDom(html, { isLoggedIn: false, forceAsLogin: true })).toEqual({
      imageURL: 'https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123',
      fileName: 'Sample Gallery Title',
      nextNL: '12345-67890',
      resolution: { width: 1017, height: 1430 },
    });
    expect(parseImagePageWithDom(html, { isLoggedIn: true, forceResized: true })).toEqual({
      imageURL:
        'https://abc.hath.network/h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/000.webp',
      fileName: 'Sample Gallery Title',
      nextNL: '12345-67890',
      resolution: { width: 1017, height: 1430 },
    });
  });

  it('appends nl to original image links on the DOM path', () => {
    const html = fixture('image-page.html');
    expect(
      parseImagePageWithDom(html, {
        isLoggedIn: true,
        prevNextNL: 'prev-nl',
        neverSendNL: false,
      }).imageURL
    ).toBe('https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123&nl=prev-nl');
    expect(
      parseImagePageWithDom(html, {
        isLoggedIn: true,
        prevNextNL: 'prev-nl',
        neverSendNL: true,
      }).imageURL
    ).toBe('https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123');
    expect(
      parseImagePageWithDom(html, {
        isLoggedIn: false,
        prevNextNL: 'prev-nl',
        neverSendNL: false,
      }).imageURL
    ).not.toContain('nl=');
  });

  it('appends nl with ? when the original link has no query string', () => {
    const html =
      '<div id="i3"><a href="https://e-hentai.org/fullimg/abc123"><img id="img" src="https://cdn.example.com/preview/001.jpg" /></a></div>' +
      '<div id="i6"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div>' +
      '<div>Path Style Title :: 001.jpg :: 100 x 200 :: 1.0 KiB</div>';
    const opts = { isLoggedIn: true, prevNextNL: 'prev-nl' };
    expect(parseImagePage(html, opts)).toEqual({
      imageURL: 'https://e-hentai.org/fullimg/abc123?nl=prev-nl',
      fileName: 'Path Style Title',
      nextNL: null,
      resolution: { width: 100, height: 200 },
    });
    expect(parseImagePage(html, opts)).toEqual(parseImagePageWithRegex(html, opts));
  });

  it('decodes HTML entities in the filename on the DOM path', () => {
    const html =
      '<div id="i3"><img id="img" src="https://cdn.example.com/preview/001.jpg" /></div>' +
      '<div id="i6"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div>' +
      '<div>A &amp; B &lt;3&gt; :: 001.jpg :: 100 x 200 :: 1.0 KiB</div>';
    const opts = { isLoggedIn: false };
    expect(parseImagePageWithDom(html, opts).fileName).toBe('A & B <3>');
    expect(parseImagePage(html, opts)).toEqual(parseImagePageWithRegex(html, opts));
  });

  it('reads the filename from the info div after #i3 when #i6 is missing', () => {
    const html =
      '<div id="i3"><img id="img" src="https://cdn.example.com/preview/001.jpg" /></div>' +
      '<div>I3 Title :: 001.jpg :: 100 x 200 :: 1.0 KiB</div>';
    expect(parseImagePageWithDom(html, { isLoggedIn: false })).toEqual({
      imageURL: 'https://cdn.example.com/preview/001.jpg',
      fileName: 'I3 Title',
      nextNL: null,
      resolution: { width: 100, height: 200 },
    });
  });

  it('returns null from the DOM path when required elements are missing', () => {
    const noId = fixture('image-page-no-id.html');
    expect(parseImagePageWithDom(noId, { isLoggedIn: false })).toBeNull();
    expect(parseImagePage(noId, { isLoggedIn: false })).toEqual(
      parseImagePageWithRegex(noId, { isLoggedIn: false })
    );

    const noI6 =
      '<div id="i3"><img id="img" src="https://cdn.example.com/preview/001.jpg" /></div>' +
      '<div><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div>' +
      '<div>No I6 Title :: 001.jpg :: 100 x 200 :: 1.0 KiB</div>';
    expect(parseImagePageWithDom(noI6, { isLoggedIn: false })).toBeNull();
    expect(parseImagePage(noI6, { isLoggedIn: false })).toEqual(
      parseImagePageWithRegex(noI6, { isLoggedIn: false })
    );
  });

  it('falls back to regex when DOMParser is unavailable', () => {
    const html = fixture('image-page.html');
    const opts = { isLoggedIn: true, prevNextNL: 'prev-nl' };
    const expected = parseImagePageWithRegex(html, opts);
    vi.stubGlobal('DOMParser', undefined);
    expect(parseImagePageWithDom(html, opts)).toBeNull();
    expect(parseImagePage(html, opts)).toEqual(expected);
  });

  it('falls back to regex when DOMParser throws', () => {
    const html = fixture('image-page.html');
    const opts = { isLoggedIn: true };
    const expected = parseImagePageWithRegex(html, opts);
    vi.stubGlobal(
      'DOMParser',
      class {
        constructor() {
          throw new Error('parse failed');
        }
      }
    );
    expect(parseImagePageWithDom(html, opts)).toBeNull();
    expect(parseImagePage(html, opts)).toEqual(expected);
  });

  it('uses DOMParser even when attribute order differs from the regex', () => {
    const html =
      '<div id="i3"><img src="https://cdn.example.com/preview/001.jpg" id="img" /></div>' +
      '<div id="i6"><a href="https://e-hentai.org/g/12345/abcdef0123/"><img src="https://e-hentai.org/g/l.png" /></a></div>' +
      '<div>Attribute Order Title :: 001.jpg :: 100 x 200 :: 1.0 KiB</div>';
    expect(parseImagePage(html, { isLoggedIn: false })).toEqual({
      imageURL: 'https://cdn.example.com/preview/001.jpg',
      fileName: 'Attribute Order Title',
      nextNL: null,
      resolution: { width: 100, height: 200 },
    });
    expect(() => parseImagePageWithRegex(html, { isLoggedIn: false })).toThrow();
  });

  it('matches the regex result across fixtures and option combinations', () => {
    const fixtures = ['image-page.html', 'image-page-preview.html', 'image-page-no-id.html'];
    const optionSets = [
      {},
      { isLoggedIn: true },
      { isLoggedIn: false },
      { isLoggedIn: false, forceAsLogin: true },
      { isLoggedIn: true, forceResized: true },
      { isLoggedIn: false, forceAsLogin: true, forceResized: true },
      { isLoggedIn: true, prevNextNL: 'prev-nl' },
      { isLoggedIn: true, prevNextNL: 'prev-nl', neverSendNL: true },
      { isLoggedIn: false, prevNextNL: 'prev-nl' },
      { isLoggedIn: false, forceAsLogin: true, prevNextNL: 'prev-nl' },
      { isLoggedIn: true, forceResized: true, prevNextNL: 'prev-nl' },
    ];
    for (const name of fixtures) {
      const html = fixture(name);
      for (const opts of optionSets) {
        const label = `${name} ${JSON.stringify(opts)}`;
        const expected = parseImagePageWithRegex(html, opts);
        expect(parseImagePage(html, opts), label).toEqual(expected);
        const domResult = parseImagePageWithDom(html, opts);
        if (domResult !== null) {
          expect(domResult, label).toEqual(expected);
        }
      }
    }
  });
});
