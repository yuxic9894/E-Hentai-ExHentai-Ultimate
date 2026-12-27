import { describe, it, expect } from 'vitest';
import { isCookieAllowedHost, shouldPassCookies } from '../src/core/security.js';

describe('isCookieAllowedHost', () => {
  it('allows e-hentai.org and exhentai.org with subdomains', () => {
    expect(isCookieAllowedHost('e-hentai.org')).toBe(true);
    expect(isCookieAllowedHost('g.e-hentai.org')).toBe(true);
    expect(isCookieAllowedHost('r.e-hentai.org')).toBe(true);
    expect(isCookieAllowedHost('exhentai.org')).toBe(true);
    expect(isCookieAllowedHost('sub.exhentai.org')).toBe(true);
    expect(isCookieAllowedHost('E-HENTAI.ORG')).toBe(true);
    expect(isCookieAllowedHost('e-hentai.org.')).toBe(true);
  });

  it('rejects H@H nodes and lookalike domains', () => {
    expect(isCookieAllowedHost('hath.network')).toBe(false);
    expect(isCookieAllowedHost('abc.hath.network')).toBe(false);
    expect(isCookieAllowedHost('evil-e-hentai.org')).toBe(false);
    expect(isCookieAllowedHost('e-hentai.org.evil.com')).toBe(false);
    expect(isCookieAllowedHost('notexhentai.org')).toBe(false);
    expect(isCookieAllowedHost('')).toBe(false);
    expect(isCookieAllowedHost(null)).toBe(false);
    expect(isCookieAllowedHost(undefined)).toBe(false);
  });
});

describe('shouldPassCookies', () => {
  it('allows E-Hentai image URLs', () => {
    expect(shouldPassCookies('https://e-hentai.org/fullimg.php?gid=1&page=1&key=x')).toBe(true);
    expect(shouldPassCookies('https://g.e-hentai.org/h/abc/def/000.webp')).toBe(true);
    expect(shouldPassCookies('https://exhentai.org/om/1/abc/def/1/x/000.jpg')).toBe(true);
    expect(shouldPassCookies('https://r.exhentai.org/h/abc/def/000.webp')).toBe(true);
  });

  it('rejects H@H nodes and non-E-Hentai hosts', () => {
    expect(shouldPassCookies('https://abc.hath.network/h/abc/def/000.webp')).toBe(false);
    expect(shouldPassCookies('https://hath.network/h/abc/def/000.webp')).toBe(false);
    expect(shouldPassCookies('https://evil-e-hentai.org/h/abc/def/000.webp')).toBe(false);
    expect(shouldPassCookies('https://e-hentai.org.evil.com/h/abc/def/000.webp')).toBe(false);
    expect(shouldPassCookies('https://example.com/000.webp')).toBe(false);
  });

  it('rejects invalid and non-http(s) URLs', () => {
    expect(shouldPassCookies('')).toBe(false);
    expect(shouldPassCookies(null)).toBe(false);
    expect(shouldPassCookies('not a url')).toBe(false);
    expect(shouldPassCookies('javascript:alert(1)')).toBe(false);
    expect(shouldPassCookies('file:///etc/passwd')).toBe(false);
  });
});
