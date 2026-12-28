import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseImageLimits, parseResolutionSetting } from '../src/core/parse/limits.js';

const fixture = (name) => readFileSync(resolve(process.cwd(), 'tests/fixtures', name), 'utf8');

describe('parseImageLimits', () => {
  it('parses limits and donator power', () => {
    expect(parseImageLimits(fixture('home-limits.html'))).toEqual({
      suspended: false,
      ipBanned: false,
      cur: 1234,
      total: 5000,
      donatorPower: 12.5,
      complete: true,
      ipBanExpiresIn: null,
    });
  });

  it('parses suspended accounts', () => {
    expect(parseImageLimits(fixture('home-suspended.html'))).toEqual({
      suspended: true,
      ipBanned: false,
      cur: null,
      total: null,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: null,
    });
  });

  it('parses IP bans and their remaining expiry time', () => {
    expect(parseImageLimits(fixture('home-ip-banned.html'))).toEqual({
      suspended: false,
      ipBanned: true,
      cur: null,
      total: null,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: 9000,
    });
  });

  it('parses IP ban expiry in minutes and seconds', () => {
    const html = '<p>Your IP address has been temporarily banned. The ban expires in 59 minutes and 59 seconds.</p>';
    expect(parseImageLimits(html)).toEqual({
      suspended: false,
      ipBanned: true,
      cur: null,
      total: null,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: 3599,
    });
    expect(parseImageLimits('Your IP address has been temporarily banned. The ban expires in 45 seconds.').ipBanExpiresIn).toBe(45);
    expect(parseImageLimits('Your IP address has been temporarily banned. The ban expires in 1 hour.').ipBanExpiresIn).toBe(3600);
    expect(parseImageLimits('Your IP address has been temporarily banned. The ban expires in 1 hour, 2 minutes and 3 seconds.').ipBanExpiresIn).toBe(3723);
  });

  it('returns null expiry when an IP ban has no expiry text', () => {
    const html = '<p>Your IP address has been temporarily banned.</p>';
    expect(parseImageLimits(html)).toEqual({
      suspended: false,
      ipBanned: true,
      cur: null,
      total: null,
      donatorPower: null,
      complete: true,
      ipBanExpiresIn: null,
    });
  });

  it('marks limits without donator power as incomplete', () => {
    const html = 'You are currently at <strong>10</strong> towards your limit of <strong>100</strong>';
    expect(parseImageLimits(html)).toEqual({
      suspended: false,
      ipBanned: false,
      cur: 10,
      total: 100,
      donatorPower: null,
      complete: false,
      ipBanExpiresIn: null,
    });
  });

  it('returns null when no limits are present', () => {
    expect(parseImageLimits('<html><body>nothing</body></html>')).toBeNull();
    expect(parseImageLimits('')).toBeNull();
    expect(parseImageLimits(undefined)).toBeNull();
  });

  it('prefers suspended over IP ban', () => {
    const html = 'as your account has been suspended. Your IP address has been temporarily banned.';
    expect(parseImageLimits(html).suspended).toBe(true);
    expect(parseImageLimits(html).ipBanned).toBe(false);
  });

  it('parses negative donator power', () => {
    const html =
      'You are currently at <strong>0</strong> towards your limit of <strong>100</strong>' +
      '<td>Donations</td><td>-2.5</td>';
    expect(parseImageLimits(html).donatorPower).toBe(-2.5);
  });
});

describe('parseResolutionSetting', () => {
  it('parses checked options and MPV availability', () => {
    expect(parseResolutionSetting(fixture('uconfig.html'))).toEqual({
      withoutHentaiAtHome: 1,
      resolution: 2,
      originalImages: 1,
      mpvAvailable: true,
    });
  });

  it('defaults to zeros and false when nothing is checked', () => {
    expect(parseResolutionSetting('<html><body></body></html>')).toEqual({
      withoutHentaiAtHome: 0,
      resolution: 0,
      originalImages: 0,
      mpvAvailable: false,
    });
  });

  it('handles empty and undefined input', () => {
    expect(parseResolutionSetting('')).toEqual({
      withoutHentaiAtHome: 0,
      resolution: 0,
      originalImages: 0,
      mpvAvailable: false,
    });
    expect(parseResolutionSetting(undefined).mpvAvailable).toBe(false);
  });

  it('detects MPV availability via name="qb"', () => {
    expect(parseResolutionSetting('<button name="qb">Queue</button>').mpvAvailable).toBe(true);
    expect(parseResolutionSetting('<button name="qbx">Queue</button>').mpvAvailable).toBe(false);
  });
});
