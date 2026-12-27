import { describe, it, expect } from 'vitest';
import { isInPeakHours, parsePostedTime, isRecentGallery, isAncientGallery } from '../src/core/time.js';

const DAY = 24 * 60 * 60 * 1000;

describe('parsePostedTime', () => {
  it('parses site-format timestamps as UTC', () => {
    expect(parsePostedTime('2026-12-01 12:34')).toBe(Date.UTC(2026, 11, 1, 12, 34));
    expect(parsePostedTime('2026-12-01 12:34:56')).toBe(Date.UTC(2026, 11, 1, 12, 34, 56));
  });

  it('parses ISO strings with Z or offsets', () => {
    expect(parsePostedTime('2026-12-27T16:00:00.000Z')).toBe(Date.UTC(2026, 11, 27, 16, 0));
    expect(parsePostedTime('2026-12-27T16:00:00+00:00')).toBe(Date.UTC(2026, 11, 27, 16, 0));
  });

  it('accepts numeric timestamps and numeric strings', () => {
    expect(parsePostedTime(1796083200000)).toBe(1796083200000);
    expect(parsePostedTime('1796083200000')).toBe(1796083200000);
  });

  it('returns NaN for missing or invalid values', () => {
    expect(Number.isNaN(parsePostedTime(undefined))).toBe(true);
    expect(Number.isNaN(parsePostedTime(null))).toBe(true);
    expect(Number.isNaN(parsePostedTime(''))).toBe(true);
    expect(Number.isNaN(parsePostedTime('not-a-date'))).toBe(true);
  });
});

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

  it('accepts ISO strings', () => {
    const iso = '2026-12-27T16:00:00.000Z';
    const isoMs = Date.UTC(2026, 11, 27, 16, 0);
    expect(isRecentGallery(iso, isoMs + 89 * DAY)).toBe(true);
    expect(isRecentGallery(iso, isoMs + 90 * DAY)).toBe(false);
  });

  it('treats missing or invalid posted time as recent', () => {
    expect(isRecentGallery(undefined, Date.now())).toBe(true);
    expect(isRecentGallery('', Date.now())).toBe(true);
    expect(isRecentGallery('not-a-date', Date.now())).toBe(true);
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

  it('accepts ISO strings', () => {
    const iso = '2025-12-27T00:00:00.000Z';
    const isoMs = Date.UTC(2025, 11, 27, 0, 0);
    expect(isAncientGallery(iso, isoMs + 364 * DAY)).toBe(false);
    expect(isAncientGallery(iso, isoMs + 365 * DAY)).toBe(true);
  });

  it('treats missing or invalid posted time as not ancient', () => {
    expect(isAncientGallery(undefined, Date.now())).toBe(false);
    expect(isAncientGallery('', Date.now())).toBe(false);
    expect(isAncientGallery('not-a-date', Date.now())).toBe(false);
  });

  it('uses Date.now() when now is omitted', () => {
    expect(isAncientGallery(Date.now() - 100 * DAY)).toBe(false);
    expect(isAncientGallery(Date.now() - 400 * DAY)).toBe(true);
  });
});
