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

  it('parses translated file size and page labels', () => {
    const zh = parseFileSizeAndLength('文件大小: 12.34 MiB\n页数: 25 页', '');
    expect(Math.round(zh.sizeMB * 100) / 100).toBe(12.35);
    expect(zh.page).toBe(25);

    const zhGiB = parseFileSizeAndLength('文件大小: 1.5 GiB 页数: 100 页', '');
    expect(Math.round(zhGiB.sizeMB * 100) / 100).toBe(Math.round((1.5 + 0.01) * 1024 * 100) / 100);
    expect(zhGiB.page).toBe(100);

    const zhKiB = parseFileSizeAndLength('文件大小: 500 KiB 页数: 10 页', '');
    expect(zhKiB.sizeKB).toBe(500);
    expect(zhKiB.page).toBe(10);

    const ja = parseFileSizeAndLength('ファイルサイズ: 1.5 GiB ページ数: 100 ページ', '');
    expect(ja.sizeKB).toBeCloseTo((1.5 + 0.01) * 1024 * 1024);
    expect(ja.page).toBe(100);

    expect(parseFileSizeAndLength('页数: 1,237 页', '').page).toBe(1237);
    expect(parseFileSizeAndLength('页数: 52', '').page).toBe(52);
  });

  it('falls back to translated gpc image counts', () => {
    expect(parseFileSizeAndLength('文件大小: 2.5 MiB', '显示 1 - 40，共 120 张图片').page).toBe(120);
    expect(parseFileSizeAndLength('文件大小: 2.5 MiB', '1 - 40 / 120 画像').page).toBe(120);
    expect(parseFileSizeAndLength('文件大小: 2.5 MiB', '1 - 40 / 120 张').page).toBe(120);
  });

  it('parses EhSyringe-translated gallery detail labels', () => {
    const result = parseFileSizeAndLength('文件大小：12.34 MiB\n页数：25 页', '1 - 40，共 120 张图像');
    expect(Math.round(result.sizeMB * 100) / 100).toBe(12.35);
    expect(result.page).toBe(25);
    expect(parseFileSizeAndLength('文件大小：2.5 MiB', '1 - 40，共 120 张图像').page).toBe(120);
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
