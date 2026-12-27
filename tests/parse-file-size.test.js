import { describe, it, expect } from 'vitest';
import { parseFileSizeAndLength } from '../src/core/parse/file-size.js';

describe('parseFileSizeAndLength', () => {
  it('parses MiB sizes and page counts', () => {
    const result = parseFileSizeAndLength('File Size: 12.34 MiB\nLength: 25 pages', '');
    expect(Math.round(result.sizeMB * 100) / 100).toBe(12.35);
    expect(result.page).toBe(25);
    expect(Math.round(result.sizeKB * 100) / 100).toBe(Math.round(12.35 * 1024 * 100) / 100);
    expect(result.size).toBe(result.sizeKB * 1024);
  });

  it('parses GiB sizes', () => {
    const result = parseFileSizeAndLength('File Size: 1.5 GiB Length: 100 pages', '');
    expect(Math.round(result.sizeMB * 100) / 100).toBe(Math.round((1.5 + 0.01) * 1024 * 100) / 100);
    expect(result.page).toBe(100);
  });

  it('parses KiB sizes', () => {
    const result = parseFileSizeAndLength('File Size: 500 KiB Length: 10 pages', '');
    expect(result.sizeKB).toBe(500);
    expect(result.sizeMB).toBe(500 / 1024);
    expect(result.size).toBe(500 * 1024);
    expect(result.page).toBe(10);
  });

  it('parses KB sizes', () => {
    const result = parseFileSizeAndLength('File Size: 5000 KB Length: 10 pages', '');
    expect(result.sizeMB).toBe(5000 / 1024);
  });

  it('parses MB and GB sizes', () => {
    expect(parseFileSizeAndLength('File Size: 2.5 MB Length: 5 pages', '').sizeKB).toBeCloseTo(2.51 * 1024);
    expect(parseFileSizeAndLength('File Size: 1 GB Length: 5 pages', '').sizeKB).toBeCloseTo(1.01 * 1024 * 1024);
  });

  it('falls back to the gpc page count', () => {
    const result = parseFileSizeAndLength('File Size: 2.5 MiB', 'Showing 1 - 40 of 120 images');
    expect(result.page).toBe(120);
  });

  it('handles empty input', () => {
    const result = parseFileSizeAndLength('', '');
    expect(result.sizeKB).toBe(0);
    expect(result.sizeMB).toBe(0);
    expect(result.size).toBe(0);
    expect(result.page).toBe(0);
  });

  it('handles invalid values', () => {
    const result = parseFileSizeAndLength('File Size: unknown Length: unknown pages', '');
    expect(result.sizeKB).toBe(0);
    expect(result.page).toBe(0);
  });

  it('handles undefined input', () => {
    const result = parseFileSizeAndLength(undefined, undefined);
    expect(result.sizeKB).toBe(0);
    expect(result.page).toBe(0);
  });
});
