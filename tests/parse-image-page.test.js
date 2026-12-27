import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseImagePage } from '../src/core/parse/image-page.js';

const fixture = (name) => readFileSync(resolve(process.cwd(), 'tests/fixtures', name), 'utf8');

describe('parseImagePage', () => {
  it('prefers the original image link when logged in', () => {
    const html = fixture('image-page.html');
    const result = parseImagePage(html, { isLoggedIn: true });
    expect(result.imageURL).toBe(
      'https://e-hentai.org/fullimg.php?gid=12345&page=1&key=abc123'
    );
    expect(result.fileName).toBe('Sample Gallery Title');
    expect(result.nextNL).toBe('12345-67890');
  });

  it('uses the preview image when not logged in', () => {
    const html = fixture('image-page.html');
    const result = parseImagePage(html, { isLoggedIn: false });
    expect(result.imageURL).toBe(
      'https://abc.hath.network/h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/000.webp'
    );
    expect(result.fileName).toBe('Sample Gallery Title');
    expect(result.nextNL).toBe('12345-67890');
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
  });

  it('falls back to the third image regex when id="img" is missing', () => {
    const html = fixture('image-page-no-id.html');
    const result = parseImagePage(html, { isLoggedIn: false });
    expect(result.imageURL).toBe('https://cdn.example.com/preview/001.jpg');
    expect(result.fileName).toBe('No Id Title');
    expect(result.nextNL).toBeNull();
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
  });

  it('throws on malformed HTML without image data', () => {
    expect(() => parseImagePage('<html><body>no image</body></html>', {})).toThrow();
  });

  it('works without options', () => {
    const html = fixture('image-page-preview.html');
    const result = parseImagePage(html);
    expect(result.imageURL).toContain('/h/');
    expect(result.fileName).toBe('Preview Only Title');
  });
});
