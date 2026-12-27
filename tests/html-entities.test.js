import { describe, it, expect } from 'vitest';
import { replaceHTMLEntites, escapeHTML } from '../src/core/html-entities.js';

describe('replaceHTMLEntites', () => {
  it('decodes named entities', () => {
    expect(replaceHTMLEntites('&amp;&lt;&gt;&quot;&nbsp;')).toBe('&<>" ');
  });

  it('decodes decimal entities', () => {
    expect(replaceHTMLEntites('&#65;&#97;')).toBe('Aa');
  });

  it('decodes hexadecimal entities', () => {
    expect(replaceHTMLEntites('&#x41;&#x61;')).toBe('Aa');
    expect(replaceHTMLEntites('&#X41;')).toBe('A');
  });

  it('decodes code points above BMP', () => {
    expect(replaceHTMLEntites('&#128512;')).toBe('\u{1F600}');
    expect(replaceHTMLEntites('&#x1F600;')).toBe('\u{1F600}');
  });

  it('keeps out-of-range code points unchanged', () => {
    expect(replaceHTMLEntites('&#1114112;')).toBe('&#1114112;');
    expect(replaceHTMLEntites('&#x110000;')).toBe('&#x110000;');
  });

  it('keeps unknown entities unchanged', () => {
    expect(replaceHTMLEntites('&unknown;')).toBe('&unknown;');
  });

  it('does not resolve prototype keys', () => {
    expect(replaceHTMLEntites('&constructor;')).toBe('&constructor;');
    expect(replaceHTMLEntites('&toString;')).toBe('&tostring;');
    expect(replaceHTMLEntites('&__proto__;')).toBe('&__proto__;');
  });

  it('is case-insensitive for named entities', () => {
    expect(replaceHTMLEntites('&AMP;&COPY;')).toBe('&©');
  });

  it('leaves plain text unchanged', () => {
    expect(replaceHTMLEntites('hello world')).toBe('hello world');
  });

  it('handles null and empty input', () => {
    expect(replaceHTMLEntites(null)).toBe('');
    expect(replaceHTMLEntites(undefined)).toBe('');
    expect(replaceHTMLEntites('')).toBe('');
  });

  it('decodes entities inside URLs', () => {
    expect(replaceHTMLEntites('https://e-hentai.org/fullimg.php?gid=1&amp;page=2')).toBe(
      'https://e-hentai.org/fullimg.php?gid=1&page=2'
    );
  });
});

describe('escapeHTML', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHTML('<img src=x onerror="alert(1)">')).toBe(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'
    );
  });

  it('escapes ampersands and single quotes', () => {
    expect(escapeHTML("a & b 'c'")).toBe('a &amp; b &#39;c&#39;');
  });

  it('handles null and undefined', () => {
    expect(escapeHTML(null)).toBe('');
    expect(escapeHTML(undefined)).toBe('');
  });

  it('stringifies numbers', () => {
    expect(escapeHTML(123)).toBe('123');
  });

  it('leaves plain Chinese text unchanged', () => {
    expect(escapeHTML('画廊标题')).toBe('画廊标题');
  });
});
