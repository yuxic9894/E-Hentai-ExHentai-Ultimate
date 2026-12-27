import { describe, it, expect } from 'vitest';
import { isInPeakHours, isRecentGallery, isAncientGallery } from '../src/core/time.js';

const DAY = 24 * 60 * 60 * 1000;

describe('isInPeakHours', () => {
  it('is false before 14:00 UTC on weekdays', () => {
    expect(isInPeakHours(new Date(Date.UTC(2026, 11, 28, 13, 59)))).toBe(false);
  });

  it('is true from 14:00 UTC on weekdays', () => {
    expect(isInPeakHours(new Date(Date.UTC(2026, 11, 28, 14, 0)))).toBe(true);
    expect(isInPeakHours(new Date(Date.UTC(2026, 11, 28, 19, 59)))).toBe(true);
  });

  it('is false at 20:00 UTC', () => {
    expect(isInPeakHours(new Date(Date.UTC(2026, 11, 28, 20, 0)))).toBe(false);
  });

  it('starts at 05:00 UTC on Sundays', () => {
    expect(isInPeakHours(new Date(Date.UTC(2026, 11, 27, 4, 59)))).toBe(false);
    expect(isInPeakHours(new Date(Date.UTC(2026, 11, 27, 5, 0)))).toBe(true);
    expect(isInPeakHours(new Date(Date.UTC(2026, 11, 27, 19, 59)))).toBe(true);
    expect(isInPeakHours(new Date(Date.UTC(2026, 11, 27, 20, 0)))).toBe(false);
  });

  it('uses the current time when no date is given', () => {
    expect(typeof isInPeakHours()).toBe('boolean');
  });
});

describe('isRecentGallery', () => {
  const posted = '2026-12-01 00:00';
  const postedMs = Date.parse(posted + '+0000');

  it('is true within 90 days', () => {
    expect(isRecentGallery(posted, postedMs + 89 * DAY)).toBe(true);
  });

  it('is false at exactly 90 days', () => {
    expect(isRecentGallery(posted, postedMs + 90 * DAY)).toBe(false);
  });

  it('accepts numeric timestamps', () => {
    expect(isRecentGallery(postedMs, postedMs + 89 * DAY)).toBe(true);
    expect(isRecentGallery(postedMs, postedMs + 90 * DAY)).toBe(false);
  });

  it('is false for missing or invalid posted time', () => {
    expect(isRecentGallery(undefined, Date.now())).toBe(false);
    expect(isRecentGallery('not-a-date', Date.now())).toBe(false);
  });

  it('uses Date.now() when now is omitted', () => {
    expect(isRecentGallery(Date.now() - DAY)).toBe(true);
    expect(isRecentGallery(Date.now() - 100 * DAY)).toBe(false);
  });
});

describe('isAncientGallery', () => {
  const posted = '2025-12-27 00:00';
  const postedMs = Date.parse(posted + '+0000');

  it('is false before 365 days', () => {
    expect(isAncientGallery(posted, postedMs + 364 * DAY)).toBe(false);
  });

  it('is true at exactly 365 days', () => {
    expect(isAncientGallery(posted, postedMs + 365 * DAY)).toBe(true);
  });

  it('accepts numeric timestamps', () => {
    expect(isAncientGallery(postedMs, postedMs + 364 * DAY)).toBe(false);
    expect(isAncientGallery(postedMs, postedMs + 365 * DAY)).toBe(true);
  });

  it('matches legacy Date.parse behavior for missing or invalid posted time', () => {
    expect(isAncientGallery(undefined, Date.now())).toBe(true);
    expect(isAncientGallery('not-a-date', Date.now())).toBe(true);
  });

  it('uses Date.now() when now is omitted', () => {
    expect(isAncientGallery(Date.now() - 100 * DAY)).toBe(false);
    expect(isAncientGallery(Date.now() - 400 * DAY)).toBe(true);
  });
});
