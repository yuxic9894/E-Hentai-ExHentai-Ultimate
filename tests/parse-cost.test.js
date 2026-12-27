import { describe, it, expect } from 'vitest';
import { preCalculateCost } from '../src/core/parse/cost.js';

const baseInput = {
  resolutionSetting: { resolution: 0, withoutHentaiAtHome: 0 },
  size: 1e6,
  page: 10,
  forceResized: false,
  isTor: false,
  isGPRequired: false,
};

describe('preCalculateCost', () => {
  it('calculates normal cost for resolution 0', () => {
    expect(preCalculateCost(baseInput)).toEqual({
      cost: 30,
      normalCost: 30,
      leastCost: 10,
      perCost: 1,
      gp: 30,
      isUsingOriginal: true,
      isUsingGP: false,
    });
  });

  it('uses resolution cost table', () => {
    expect(preCalculateCost({ ...baseInput, resolutionSetting: { resolution: 4 } }).perCost).toBe(3);
    expect(preCalculateCost({ ...baseInput, resolutionSetting: { resolution: 4 } }).cost).toBe(50);
    expect(preCalculateCost({ ...baseInput, resolutionSetting: { resolution: 5 } }).perCost).toBe(5);
    expect(preCalculateCost({ ...baseInput, resolutionSetting: { resolution: 5 } }).cost).toBe(70);
    expect(preCalculateCost({ ...baseInput, resolutionSetting: { resolution: 3 } }).perCost).toBe(1);
  });

  it('adds 10 to perCost when withoutHentaiAtHome > 1', () => {
    const result = preCalculateCost({
      ...baseInput,
      resolutionSetting: { resolution: 0, withoutHentaiAtHome: 2 },
    });
    expect(result.perCost).toBe(11);
    expect(result.leastCost).toBe(110);
    expect(result.normalCost).toBe(130);
  });

  it('does not add 10 when withoutHentaiAtHome is 1', () => {
    const result = preCalculateCost({
      ...baseInput,
      resolutionSetting: { resolution: 0, withoutHentaiAtHome: 1 },
    });
    expect(result.perCost).toBe(1);
  });

  it('uses GP cost when GP is required', () => {
    const result = preCalculateCost({ ...baseInput, isGPRequired: true });
    expect(result.isUsingGP).toBe(true);
    expect(result.cost).toBe('10 + 30 GP');
  });

  it('uses least cost when forceResized is true', () => {
    const result = preCalculateCost({ ...baseInput, forceResized: true, isGPRequired: true });
    expect(result.isUsingOriginal).toBe(false);
    expect(result.isUsingGP).toBe(false);
    expect(result.cost).toBe(10);
  });

  it('uses least cost on Tor', () => {
    const result = preCalculateCost({ ...baseInput, isTor: true, isGPRequired: true });
    expect(result.isUsingOriginal).toBe(false);
    expect(result.isUsingGP).toBe(false);
    expect(result.cost).toBe(10);
  });

  it('defaults resolution to 0 when missing', () => {
    const result = preCalculateCost({ ...baseInput, resolutionSetting: {} });
    expect(result.perCost).toBe(1);
  });

  it('handles zero size and page', () => {
    const result = preCalculateCost({ ...baseInput, size: 0, page: 0 });
    expect(result).toEqual({
      cost: 0,
      normalCost: 0,
      leastCost: 0,
      perCost: 1,
      gp: 0,
      isUsingOriginal: true,
      isUsingGP: false,
    });
  });

  it('rounds fractional sizes up', () => {
    const result = preCalculateCost({ ...baseInput, size: 123456, page: 5 });
    expect(result.gp).toBe(9);
    expect(result.normalCost).toBe(12);
  });
});
