import { describe, it, expect } from 'vitest';
import { parsePagesRange } from '../src/core/parse/pages-range.js';

describe('parsePagesRange', () => {
  it('returns empty for empty or whitespace input', () => {
    expect(parsePagesRange('', 100)).toEqual({ pages: [], error: null });
    expect(parsePagesRange('   ', 100)).toEqual({ pages: [], error: null });
    expect(parsePagesRange(null, 100)).toEqual({ pages: [], error: null });
    expect(parsePagesRange(undefined, 100)).toEqual({ pages: [], error: null });
  });

  it('rejects invalid formats', () => {
    expect(parsePagesRange('abc', 100)).toEqual({ pages: [], error: '页码范围格式不正确。' });
    expect(parsePagesRange('1-2-3', 100)).toEqual({ pages: [], error: '页码范围格式不正确。' });
  });

  it('parses a single page', () => {
    expect(parsePagesRange('12', 100)).toEqual({ pages: [12], error: null });
  });

  it('parses a range', () => {
    expect(parsePagesRange('14-20', 100)).toEqual({
      pages: [14, 15, 16, 17, 18, 19, 20],
      error: null,
    });
  });

  it('parses an open-start range', () => {
    expect(parsePagesRange('-10', 100)).toEqual({
      pages: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      error: null,
    });
  });

  it('parses an open-end range', () => {
    expect(parsePagesRange('70-', 75)).toEqual({
      pages: [70, 71, 72, 73, 74, 75],
      error: null,
    });
  });

  it('parses ranges with step', () => {
    expect(parsePagesRange('30-40/2', 100)).toEqual({
      pages: [30, 32, 34, 36, 38, 40],
      error: null,
    });
    expect(parsePagesRange('50-60/3', 100)).toEqual({
      pages: [50, 53, 56, 59],
      error: null,
    });
  });

  it('excludes a single page', () => {
    expect(parsePagesRange('!8', 10)).toEqual({
      pages: [1, 2, 3, 4, 5, 6, 7, 9, 10],
      error: null,
    });
  });

  it('excludes a range', () => {
    expect(parsePagesRange('!10-20', 25)).toEqual({
      pages: [1, 2, 3, 4, 5, 6, 7, 8, 9, 21, 22, 23, 24, 25],
      error: null,
    });
  });

  it('applies ranges in written order', () => {
    expect(parsePagesRange('1-10,!1-8/2,!4,5', 100)).toEqual({
      pages: [2, 5, 6, 8, 9, 10],
      error: null,
    });
  });

  it('deduplicates pages', () => {
    expect(parsePagesRange('1-5,3-7', 100)).toEqual({
      pages: [1, 2, 3, 4, 5, 6, 7],
      error: null,
    });
  });

  it('normalizes reversed ranges', () => {
    expect(parsePagesRange('10-5', 100)).toEqual({
      pages: [5, 6, 7, 8, 9, 10],
      error: null,
    });
  });

  it('accepts full-width commas', () => {
    expect(parsePagesRange('1，3，5', 100)).toEqual({ pages: [1, 3, 5], error: null });
  });

  it('falls back to begin when lastPage is missing or invalid', () => {
    expect(parsePagesRange('-', 0)).toEqual({ pages: [1], error: null });
    expect(parsePagesRange('70-', 0)).toEqual({ pages: [70], error: null });
    expect(parsePagesRange('5-', NaN)).toEqual({ pages: [5], error: null });
    expect(parsePagesRange('70-', undefined)).toEqual({ pages: [70], error: null });
  });

  it('returns no pages for an open-ended range starting past the last page', () => {
    expect(parsePagesRange('2-', 1)).toEqual({ pages: [], error: null });
    expect(parsePagesRange('9-', 5)).toEqual({ pages: [], error: null });
  });

  it('allows re-adding excluded pages', () => {
    expect(parsePagesRange('1-5,!2-4,3', 100)).toEqual({ pages: [1, 3, 5], error: null });
  });

  it('handles leading exclusion', () => {
    expect(parsePagesRange('!1-8/2', 10)).toEqual({ pages: [2, 4, 6, 8, 9, 10], error: null });
  });
});
