import { describe, it, expect } from 'vitest';
import { createLimitsView } from '../src/core/limits-view.js';

const now = 1800000000000;

function view(options) {
  return createLimitsView(Object.assign({ now }, options));
}

describe('createLimitsView on e-hentai.org', () => {
  it('returns quota and normal IP state from the e-hentai record', () => {
    const result = view({
      host: 'e-hentai.org',
      eData: { timestamp: now - 1000, cur: 1234, total: 5000, mode: 'account', restricted: false, donatorPower: 12.5, lastFetchOk: true },
    });
    expect(result).toMatchObject({
      suspended: false,
      ipBanned: false,
      cur: 1234,
      total: 5000,
      available: 3766,
      mode: 'account',
      restricted: false,
      loading: false,
      lastFetchOk: true,
      lastError: '',
    });
    expect(result.ipState).toBeUndefined();
  });

  it('returns IP ban, restricted IP mode and suspended states from the e-hentai record', () => {
    const banned = view({
      host: 'e-hentai.org',
      eData: { timestamp: now - 1000, ipBanned: true, ipBanExpiresAt: now + 3599000, lastFetchOk: true },
    });
    expect(banned).toMatchObject({ ipBanned: true, cur: null, total: null, ipBanRemainingMs: 3599000, mode: null });

    const restricted = view({
      host: 'e-hentai.org',
      eData: { timestamp: now - 1000, mode: 'ip', restricted: true, lastFetchOk: true },
    });
    expect(restricted).toMatchObject({ mode: 'ip', restricted: true, cur: null, total: null });

    const suspended = view({
      host: 'e-hentai.org',
      eData: { timestamp: now - 1000, suspended: true, lastFetchOk: true },
    });
    expect(suspended).toMatchObject({ suspended: true, ipBanned: false, cur: null, total: null, mode: null });
  });
});

describe('createLimitsView on exhentai.org', () => {
  const eAccount = { timestamp: now - 2000, cur: 1234, total: 5000, mode: 'account', restricted: false, donatorPower: 12.5, lastFetchOk: true };
  const eIpBan = { timestamp: now - 2000, ipBanned: true, ipBanExpiresIn: 85500, ipBanExpiresAt: now - 2000 + 85500000, lastFetchOk: true };
  const exNormal = { timestamp: now - 1000, ipBanned: false, restricted: false, lastFetchOk: true };

  it('does not show the e-hentai IP ban or restricted status on exhentai.org', () => {
    const fromBan = view({ host: 'exhentai.org', eData: eIpBan, exData: exNormal });
    expect(fromBan).toMatchObject({
      suspended: false,
      ipBanned: false,
      cur: null,
      total: null,
      available: null,
      mode: null,
      restricted: false,
      ipState: 'normal',
      ipBanExpiresAt: 0,
      ipBanRemainingMs: 0,
      lastFetchOk: true,
    });

    const fromRestricted = view({
      host: 'exhentai.org',
      eData: { timestamp: now - 2000, mode: 'ip', restricted: true, lastFetchOk: true },
      exData: exNormal,
    });
    expect(fromRestricted).toMatchObject({
      ipBanned: false,
      mode: 'ip',
      cur: null,
      total: null,
      restricted: false,
      ipState: 'normal',
    });
  });

  it('keeps the shared e-hentai quota while taking IP status from exhentai.org', () => {
    const result = view({ host: 'exhentai.org', eData: eAccount, exData: exNormal });
    expect(result).toMatchObject({
      suspended: false,
      ipBanned: false,
      cur: 1234,
      total: 5000,
      available: 3766,
      mode: 'account',
      restricted: false,
      ipState: 'normal',
      lastFetchOk: true,
    });
  });

  it('shows an exhentai.org IP ban with remaining time while keeping the shared quota', () => {
    const exBanned = { timestamp: now - 1000, ipBanned: true, ipBanExpiresIn: 3600, ipBanExpiresAt: now - 1000 + 3600000, lastFetchOk: true };
    const result = view({ host: 'exhentai.org', eData: eAccount, exData: exBanned });
    expect(result).toMatchObject({
      suspended: false,
      ipBanned: true,
      cur: 1234,
      total: 5000,
      available: 3766,
      ipBanExpiresAt: now - 1000 + 3600000,
      ipBanRemainingMs: 3599000,
      ipState: 'banned',
      lastFetchOk: true,
    });
  });

  it('reports exhentai.org fetch failures without treating them as banned', () => {
    const failed = view({
      host: 'exhentai.org',
      eData: eAccount,
      exData: { timestamp: 0, lastFetchOk: false, lastError: 'login' },
    });
    expect(failed).toMatchObject({
      suspended: false,
      ipBanned: false,
      cur: 1234,
      total: 5000,
      ipState: 'failed',
      lastFetchOk: false,
      lastError: 'login',
    });

    const stale = view({
      host: 'exhentai.org',
      eData: eAccount,
      exData: { timestamp: now - 5000, ipBanned: false, restricted: false, lastFetchOk: false, lastError: 'empty' },
    });
    expect(stale).toMatchObject({
      ipBanned: false,
      ipState: 'stale',
      lastFetchOk: false,
      lastError: 'empty',
      cur: 1234,
      total: 5000,
    });
  });

  it('keeps the account-level suspended state from the e-hentai record', () => {
    const result = view({
      host: 'exhentai.org',
      eData: { timestamp: now - 2000, suspended: true, lastFetchOk: true },
      exData: exNormal,
    });
    expect(result).toMatchObject({
      suspended: true,
      ipBanned: false,
      cur: null,
      total: null,
      mode: null,
      ipState: 'suspended',
      lastFetchOk: true,
    });
  });

  it('prefers limits parsed from the exhentai.org page over the e-hentai record', () => {
    const restricted = view({
      host: 'exhentai.org',
      eData: eAccount,
      exData: { timestamp: now - 1000, ipBanned: false, mode: 'ip', restricted: true, lastFetchOk: true },
    });
    expect(restricted).toMatchObject({
      ipBanned: false,
      ipState: 'restricted',
      restricted: true,
      mode: 'ip',
      cur: null,
      total: null,
    });

    const quota = view({
      host: 'exhentai.org',
      eData: eAccount,
      exData: { timestamp: now - 1000, ipBanned: false, mode: 'account', restricted: false, cur: 10, total: 20, lastFetchOk: true },
    });
    expect(quota).toMatchObject({
      ipState: 'normal',
      mode: 'account',
      cur: 10,
      total: 20,
      available: 10,
    });
  });

  it('keeps the exhentai.org IP state when only the quota fetch fails, and reports loading with no data', () => {
    const quotaFailed = view({
      host: 'exhentai.org',
      eData: { timestamp: now - 2000, lastFetchOk: false, lastError: 'network' },
      exData: exNormal,
    });
    expect(quotaFailed).toMatchObject({
      ipState: 'normal',
      cur: null,
      total: null,
      lastFetchOk: false,
      lastError: 'network',
    });

    const loading = view({ host: 'exhentai.org', eData: { timestamp: 0 }, exData: { timestamp: 0 }, loading: true });
    expect(loading).toMatchObject({ ipState: 'loading', loading: true, ipBanned: false, lastFetchOk: false });
  });

  it('keeps a cached exhentai.org IP ban visible when the latest probe fails', () => {
    const result = view({
      host: 'exhentai.org',
      eData: eAccount,
      exData: { timestamp: now - 1000, ipBanned: true, ipBanExpiresAt: now + 60000, lastFetchOk: false, lastError: 'timeout' },
    });
    expect(result).toMatchObject({
      ipBanned: true,
      ipBanRemainingMs: 60000,
      ipState: 'banned',
      lastFetchOk: false,
      lastError: 'timeout',
      cur: 1234,
      total: 5000,
    });
  });
});
