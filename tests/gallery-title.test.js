import { describe, it, expect } from 'vitest';
import { normalizeGalleryTitleMode, getGalleryDisplayTitle } from '../src/core/gallery-title.js';

describe('normalizeGalleryTitleMode', () => {
  it('accepts default and japanese and falls back to default', () => {
    expect(normalizeGalleryTitleMode('default')).toBe('default');
    expect(normalizeGalleryTitleMode('japanese')).toBe('japanese');
    expect(normalizeGalleryTitleMode('en')).toBe('default');
    expect(normalizeGalleryTitleMode('')).toBe('default');
    expect(normalizeGalleryTitleMode(null)).toBe('default');
    expect(normalizeGalleryTitleMode(undefined)).toBe('default');
  });

  it('reads the gallery-title field from a setting object', () => {
    expect(normalizeGalleryTitleMode({ 'gallery-title': 'japanese' })).toBe('japanese');
    expect(normalizeGalleryTitleMode({ 'gallery-title': 'default' })).toBe('default');
    expect(normalizeGalleryTitleMode({ 'gallery-title': 'bad' })).toBe('default');
    expect(normalizeGalleryTitleMode({ language: 'ja' })).toBe('default');
    expect(normalizeGalleryTitleMode({})).toBe('default');
  });
});

describe('getGalleryDisplayTitle', () => {
  const gallery = { title: 'Default Title', subtitle: '日本語タイトル' };

  it('shows the default title in default mode', () => {
    expect(getGalleryDisplayTitle(gallery, 'default')).toBe('Default Title');
    expect(getGalleryDisplayTitle(gallery, { 'gallery-title': 'default' })).toBe('Default Title');
    expect(getGalleryDisplayTitle(gallery)).toBe('Default Title');
  });

  it('shows the japanese subtitle in japanese mode', () => {
    expect(getGalleryDisplayTitle(gallery, 'japanese')).toBe('日本語タイトル');
    expect(getGalleryDisplayTitle(gallery, { 'gallery-title': 'japanese' })).toBe('日本語タイトル');
  });

  it('falls back to the default title when the subtitle is missing or blank', () => {
    for (const subtitle of ['', '   ', null, undefined]) {
      expect(getGalleryDisplayTitle({ title: 'Default Title', subtitle }, 'japanese')).toBe('Default Title');
    }
    expect(getGalleryDisplayTitle({ title: 'Default Title' }, 'japanese')).toBe('Default Title');
    expect(getGalleryDisplayTitle({ title: 'Default Title' }, { 'gallery-title': 'japanese' })).toBe('Default Title');
  });

  it('trims a usable subtitle and tolerates empty input', () => {
    expect(getGalleryDisplayTitle({ title: 'Default Title', subtitle: '  日本語  ' }, 'japanese')).toBe('日本語');
    expect(getGalleryDisplayTitle(null, 'japanese')).toBe('');
    expect(getGalleryDisplayTitle(undefined, 'japanese')).toBe('');
    expect(getGalleryDisplayTitle({}, 'japanese')).toBe('');
    expect(getGalleryDisplayTitle({ title: null, subtitle: null }, 'japanese')).toBe('');
  });

  it('keeps title and subtitle independent of the interface language setting', () => {
    expect(getGalleryDisplayTitle(gallery, { language: 'ja', 'gallery-title': 'default' })).toBe('Default Title');
    expect(getGalleryDisplayTitle(gallery, { language: 'en', 'gallery-title': 'japanese' })).toBe('日本語タイトル');
  });
});
