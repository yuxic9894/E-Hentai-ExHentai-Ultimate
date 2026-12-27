import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseMpvResponse } from '../src/core/parse/mpv.js';

const fixture = (name) => readFileSync(resolve(process.cwd(), 'tests/fixtures', name), 'utf8');

describe('parseMpvResponse', () => {
  it('parses JSON responses', () => {
    const result = parseMpvResponse(fixture('mpv.html'));
    expect(result.error).toBeNull();
    expect(result.jsonError).toBeNull();
    expect(result.list).toEqual([
      { k: 'aaa111', page: 1 },
      { k: 'bbb222', page: 2 },
      { k: 'ccc333', page: 3 },
    ]);
  });

  it('falls back to regex for single-quoted responses', () => {
    const result = parseMpvResponse(fixture('mpv-single-quotes.html'));
    expect(result.error).toBeNull();
    expect(result.jsonError).toBeInstanceOf(Error);
    expect(result.list).toEqual([{ k: 'ccc111' }, { k: 'ddd222' }]);
  });

  it('reports empty lists', () => {
    const result = parseMpvResponse('var imagelist = [ ];');
    expect(result.list).toBeNull();
    expect(result.error).toBe('empty');
    expect(result.jsonError).toBeNull();
  });

  it('does not match an empty array literal', () => {
    const result = parseMpvResponse('var imagelist = [];');
    expect(result.list).toBeNull();
    expect(result.error).toBe('no-match');
    expect(result.jsonError).toBeNull();
  });

  it('reports missing imagelist', () => {
    const result = parseMpvResponse('<html><body>no list</body></html>');
    expect(result.list).toBeNull();
    expect(result.error).toBe('no-match');
    expect(result.jsonError).toBeNull();
  });

  it('reports malformed JSON with no recoverable keys', () => {
    const result = parseMpvResponse('var imagelist = [{bad}];');
    expect(result.list).toBeNull();
    expect(result.error).toBe('empty');
    expect(result.jsonError).toBeInstanceOf(Error);
  });

  it('does not match non-array JSON', () => {
    const result = parseMpvResponse('var imagelist = {"k":"a"};');
    expect(result.list).toBeNull();
    expect(result.error).toBe('no-match');
    expect(result.jsonError).toBeNull();
  });

  it('handles null and undefined input', () => {
    expect(parseMpvResponse(null).error).toBe('no-match');
    expect(parseMpvResponse(undefined).error).toBe('no-match');
  });
});
