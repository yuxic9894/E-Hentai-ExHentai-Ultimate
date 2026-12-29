import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { estimateCost } from '../src/core/cost-estimate.js';
import { invalidateDonatorCache } from '../src/core/gallery-meta.js';

const peakMonday = Date.UTC(2026, 11, 28, 15, 0);
const offPeakMonday = Date.UTC(2026, 11, 28, 10, 0);
const resolution = { resolution: 0 };

beforeEach(() => {
  localStorage.clear();
  invalidateDonatorCache();
});

afterEach(() => {
  localStorage.clear();
  invalidateDonatorCache();
});

describe('estimateCost', () => {
  it('returns null when pages are unknown', () => {
    expect(estimateCost({ pages: 0, now: peakMonday })).toBeNull();
    expect(estimateCost({ pages: null, now: peakMonday })).toBeNull();
    expect(estimateCost({ pages: undefined, now: peakMonday })).toBeNull();
    expect(estimateCost({ now: peakMonday })).toBeNull();
    expect(estimateCost(null)).toBeNull();
  });

  it('estimates size from pages when sizeKB is missing', () => {
    const cost = estimateCost({ pages: 43, resolutionSetting: resolution, posted: '2026-12-27 14:28', now: peakMonday });
    expect(cost).toEqual({
      cost: 1214,
      normalCost: 1214,
      leastCost: 43,
      perCost: 1,
      gp: 2299,
      isUsingOriginal: true,
      isUsingGP: false,
      estimated: true,
    });
  });

  it('uses actual size when sizeKB is known', () => {
    const cost = estimateCost({ pages: 43, sizeKB: 43530.24, resolutionSetting: resolution, posted: '2026-12-27 14:28', now: peakMonday });
    expect(cost).toEqual({
      cost: 532,
      normalCost: 532,
      leastCost: 43,
      perCost: 1,
      gp: 935,
      isUsingOriginal: true,
      isUsingGP: false,
      estimated: false,
    });
  });

  it('does not require GP for recent ISO posted strings during peak hours', () => {
    const cost = estimateCost({ pages: 43, resolutionSetting: resolution, posted: '2026-12-27T16:00:00.000Z', now: peakMonday });
    expect(cost.isUsingGP).toBe(false);
    expect(cost.cost).toBe(1214);
  });

  it('does not require GP when posted time is missing or invalid', () => {
    const missing = estimateCost({ pages: 43, resolutionSetting: resolution, now: peakMonday });
    expect(missing.isUsingGP).toBe(false);
    expect(missing.cost).toBe(1214);
    const invalid = estimateCost({ pages: 43, resolutionSetting: resolution, posted: 'not-a-date', now: peakMonday });
    expect(invalid.isUsingGP).toBe(false);
    expect(invalid.cost).toBe(1214);
  });

  it('requires GP for old galleries during peak hours', () => {
    const cost = estimateCost({ pages: 43, resolutionSetting: resolution, posted: '2026-09-01 00:00', now: peakMonday });
    expect(cost.isUsingGP).toBe(true);
    expect(cost.cost).toBe('43 + 2299 GP');
  });

  it('requires GP for ancient galleries regardless of peak hours', () => {
    const cost = estimateCost({ pages: 43, resolutionSetting: resolution, posted: '2020-01-01 00:00', now: offPeakMonday });
    expect(cost.isUsingGP).toBe(true);
    expect(cost.cost).toBe('43 + 2299 GP');
  });

  it('does not require GP for old galleries outside peak hours', () => {
    const cost = estimateCost({ pages: 43, resolutionSetting: resolution, posted: '2026-09-01 00:00', now: offPeakMonday });
    expect(cost.isUsingGP).toBe(false);
    expect(cost.cost).toBe(1214);
  });

  it('uses least cost on Tor', () => {
    const cost = estimateCost({ pages: 43, resolutionSetting: resolution, posted: '2020-01-01 00:00', isTor: true, now: peakMonday });
    expect(cost).toEqual({
      cost: 43,
      normalCost: 1214,
      leastCost: 43,
      perCost: 1,
      gp: 2299,
      isUsingOriginal: false,
      isUsingGP: false,
      estimated: true,
    });
  });

  it('uses least cost when forceResized is true and normal cost when false', () => {
    const resized = estimateCost({ pages: 43, sizeKB: 43530.24, resolutionSetting: resolution, posted: '2026-12-27 14:28', forceResized: true, now: peakMonday });
    expect(resized).toEqual({
      cost: 43,
      normalCost: 532,
      leastCost: 43,
      perCost: 1,
      gp: 935,
      isUsingOriginal: false,
      isUsingGP: false,
      estimated: false,
    });
    const original = estimateCost({ pages: 43, sizeKB: 43530.24, resolutionSetting: resolution, posted: '2026-12-27 14:28', forceResized: false, now: peakMonday });
    expect(original.cost).toBe(532);
    expect(original.isUsingOriginal).toBe(true);
  });

  it('applies the resolution per-page cost', () => {
    const cost = estimateCost({ pages: 10, sizeKB: 1000, resolutionSetting: { resolution: 4 }, posted: '2026-12-27 14:28', now: peakMonday });
    expect(cost.perCost).toBe(3);
    expect(cost.leastCost).toBe(30);
    expect(cost.normalCost).toBe(51);
    expect(cost.cost).toBe(51);
  });

  it('scales the original-image cost to the selected pages', () => {
    const cost = estimateCost({ pages: 43, sizeKB: 43530.24, selectedPages: 21, totalPages: 43, resolutionSetting: resolution, posted: '2026-12-27 14:28', now: peakMonday });
    expect(cost).toEqual({
      cost: 260,
      normalCost: 260,
      leastCost: 21,
      perCost: 1,
      gp: 457,
      isUsingOriginal: true,
      isUsingGP: false,
      estimated: false,
    });
  });

  it('uses the selected page count for resized least cost', () => {
    const cost = estimateCost({ pages: 43, sizeKB: 43530.24, selectedPages: 21, totalPages: 43, resolutionSetting: resolution, posted: '2026-12-27 14:28', forceResized: true, now: peakMonday });
    expect(cost).toEqual({
      cost: 21,
      normalCost: 260,
      leastCost: 21,
      perCost: 1,
      gp: 457,
      isUsingOriginal: false,
      isUsingGP: false,
      estimated: false,
    });
  });

  it('estimates the size from the selected pages when sizeKB is missing', () => {
    const cost = estimateCost({ pages: 43, selectedPages: 21, totalPages: 43, resolutionSetting: resolution, posted: '2026-12-27 14:28', now: peakMonday });
    expect(cost).toEqual({
      cost: 593,
      normalCost: 593,
      leastCost: 21,
      perCost: 1,
      gp: 1123,
      isUsingOriginal: true,
      isUsingGP: false,
      estimated: true,
    });
  });

  it('scales the GP cost to the selected pages', () => {
    const cost = estimateCost({ pages: 43, selectedPages: 21, totalPages: 43, resolutionSetting: resolution, posted: '2026-09-01 00:00', now: peakMonday });
    expect(cost.isUsingGP).toBe(true);
    expect(cost.cost).toBe('21 + 1123 GP');
  });

  it('matches the full-gallery cost when every page is selected', () => {
    const full = estimateCost({ pages: 43, sizeKB: 43530.24, resolutionSetting: resolution, posted: '2026-12-27 14:28', now: peakMonday });
    const selected = estimateCost({ pages: 43, sizeKB: 43530.24, selectedPages: 43, totalPages: 43, resolutionSetting: resolution, posted: '2026-12-27 14:28', now: peakMonday });
    expect(selected).toEqual(full);
  });

  it('returns null when no pages are selected', () => {
    expect(estimateCost({ pages: 43, sizeKB: 43530.24, selectedPages: 0, totalPages: 43, resolutionSetting: resolution, now: peakMonday })).toBeNull();
  });

  it('keeps the full page count when selectedPages or totalPages is omitted', () => {
    const base = estimateCost({ pages: 43, sizeKB: 43530.24, resolutionSetting: resolution, posted: '2026-12-27 14:28', now: peakMonday });
    expect(estimateCost({ pages: 43, sizeKB: 43530.24, totalPages: 43, resolutionSetting: resolution, posted: '2026-12-27 14:28', now: peakMonday })).toEqual(base);
    expect(estimateCost({ pages: 43, sizeKB: 43530.24, selectedPages: 21, resolutionSetting: resolution, posted: '2026-12-27 14:28', now: peakMonday })).toEqual(base);
  });
});
