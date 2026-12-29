import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  DONATOR_CACHE_TTL,
  readGalleryMeta,
  getAverageRating,
  getPostedTime,
  isRecentGallery,
  isAncientGallery,
  isDonator,
  isGPRequired,
  isGPRequiredFrom,
  resetGalleryMetaCache,
  invalidateDonatorCache,
} from '../src/core/gallery-meta.js';

const DAY = 24 * 60 * 60 * 1000;

const galleryHtml = `<!DOCTYPE html><html><head><title>Gallery</title></head><body>
<div id="nb"><a href="https://e-hentai.org/uconfig.php">Settings</a></div>
<div id="gdd"><table>
<tr><td class="gdt1">File Size:</td><td class="gdt2">12.34 MiB</td></tr>
<tr><td class="gdt1">Length:</td><td class="gdt2">25 pages</td></tr>
<tr><td class="gdt1">Posted:</td><td class="gdt2">2026-12-01 12:34</td></tr>
</table></div>
<div id="rating_label">Average: 4.74</div>
</body></html>`;

function setPostedTime(text) {
  const valueNode = document.querySelector('#gdd tr:last-child .gdt2');
  valueNode.textContent = text;
  resetGalleryMetaCache();
}

beforeEach(() => {
  window.history.replaceState({}, '', '/g/12345/abcdef0123/');
  document.body.innerHTML = galleryHtml;
  document.cookie = 'ipb_member_id=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  localStorage.clear();
  resetGalleryMetaCache();
});

afterEach(() => {
  document.cookie = 'ipb_member_id=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  localStorage.clear();
  resetGalleryMetaCache();
});

describe('readGalleryMeta', () => {
  it('reads gid, token, apiuid, loggedIn and averageRating from URL, cookie and DOM', () => {
    document.cookie = 'ipb_member_id=999; path=/';
    const meta = readGalleryMeta();
    expect(meta).toEqual({
      gid: '12345',
      token: 'abcdef0123',
      apiuid: 999,
      loggedIn: true,
      averageRating: '4.74',
    });
    expect(getAverageRating()).toBe('4.74');
  });

  it('caches the result until reset', () => {
    const first = readGalleryMeta();
    expect(readGalleryMeta()).toBe(first);
    resetGalleryMetaCache();
    const second = readGalleryMeta();
    expect(second).not.toBe(first);
    expect(second).toEqual(first);
  });

  it('falls back to #nb for login state when cookie is missing', () => {
    const meta = readGalleryMeta();
    expect(meta.apiuid).toBe(-1);
    expect(meta.loggedIn).toBe(true);
  });

  it('reports logged out when cookie and #nb are absent', () => {
    document.getElementById('nb').remove();
    resetGalleryMetaCache();
    const meta = readGalleryMeta();
    expect(meta.apiuid).toBe(-1);
    expect(meta.loggedIn).toBe(false);
  });
});

describe('getPostedTime', () => {
  it('reads Posted from #gdd row text without serializing documentElement.innerHTML', () => {
    Object.defineProperty(document.documentElement, 'innerHTML', {
      configurable: true,
      get() {
        throw new Error('documentElement.innerHTML must not be read');
      },
    });
    try {
      expect(getPostedTime()).toBe('2026-12-01 12:34');
      expect(getPostedTime()).toBe('2026-12-01 12:34');
    } finally {
      delete document.documentElement.innerHTML;
    }
  });

  it('reads translated Posted labels from #gdd', () => {
    document.getElementById('gdd').innerHTML = '<table><tr><td class="gdt1">发布于：</td><td class="gdt2">2026-12-01 12:34</td></tr></table>';
    resetGalleryMetaCache();
    expect(getPostedTime()).toBe('2026-12-01 12:34');
  });

  it('reads translated Posted labels via innerHTML fallback', () => {
    document.getElementById('gdd').innerHTML = '<table><tr><td>发布于：</td><td>2026-12-01 12:34</td></tr></table>';
    resetGalleryMetaCache();
    expect(getPostedTime()).toBe('2026-12-01 12:34');
  });

  it('returns an empty string when no Posted row exists', () => {
    document.getElementById('gdd').innerHTML = '<table><tr><td class="gdt1">Length:</td><td class="gdt2">1 pages</td></tr></table>';
    resetGalleryMetaCache();
    expect(getPostedTime()).toBe('');
  });
});

describe('isRecentGallery / isAncientGallery', () => {
  const postedMs = Date.parse('2026-12-01 12:34+0000');

  it('uses the cached posted time from #gdd', () => {
    expect(isRecentGallery(postedMs + 89 * DAY)).toBe(true);
    expect(isRecentGallery(postedMs + 90 * DAY)).toBe(false);
    expect(isAncientGallery(postedMs + 364 * DAY)).toBe(false);
    expect(isAncientGallery(postedMs + 365 * DAY)).toBe(true);
  });

  it('reflects updated posted time after cache reset', () => {
    setPostedTime('2020-01-01 00:00');
    expect(isRecentGallery(postedMs)).toBe(false);
    expect(isAncientGallery(postedMs)).toBe(true);
  });

  it('accepts ISO posted strings', () => {
    const iso = '2026-12-27T16:00:00.000Z';
    const isoMs = Date.UTC(2026, 11, 27, 16, 0);
    expect(isRecentGallery(isoMs + 89 * DAY, iso)).toBe(true);
    expect(isRecentGallery(isoMs + 90 * DAY, iso)).toBe(false);
    expect(isAncientGallery(isoMs + 364 * DAY, iso)).toBe(false);
    expect(isAncientGallery(isoMs + 365 * DAY, iso)).toBe(true);
  });
});

describe('isDonator', () => {
  it('returns true when any cached limits entry has donatorPower', () => {
    localStorage.setItem('ehd-image-limits-e-hentai.org', JSON.stringify({ donatorPower: 5 }));
    expect(isDonator(1000)).toBe(true);
  });

  it('returns false without donatorPower or with malformed JSON', () => {
    localStorage.setItem('ehd-image-limits-e-hentai.org', JSON.stringify({ donatorPower: 0 }));
    expect(isDonator(1000)).toBe(false);
    resetGalleryMetaCache();
    localStorage.setItem('ehd-image-limits-e-hentai.org', '{bad json');
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(isDonator(1000)).toBe(false);
    expect(errorSpy).toHaveBeenCalled();
  });

  it('caches the result for the TTL and can be invalidated', () => {
    localStorage.setItem('ehd-image-limits-e-hentai.org', JSON.stringify({ donatorPower: 5 }));
    expect(isDonator(1000)).toBe(true);
    localStorage.setItem('ehd-image-limits-e-hentai.org', JSON.stringify({ donatorPower: 0 }));
    expect(isDonator(1000 + 1000)).toBe(true);
    expect(isDonator(1000 + DONATOR_CACHE_TTL + 1)).toBe(false);
    localStorage.setItem('ehd-image-limits-e-hentai.org', JSON.stringify({ donatorPower: 5 }));
    invalidateDonatorCache();
    expect(isDonator(2000)).toBe(true);
  });
});

describe('isGPRequired', () => {
  const peakMonday = Date.UTC(2026, 11, 28, 15, 0);
  const offPeakMonday = Date.UTC(2026, 11, 28, 10, 0);

  it('requires GP for old galleries during peak hours when not a donator', () => {
    setPostedTime('2026-09-01 00:00');
    expect(isGPRequired(peakMonday)).toBe(true);
    expect(isGPRequired(offPeakMonday)).toBe(false);
  });

  it('does not require GP for recent galleries during peak hours', () => {
    setPostedTime('2026-12-01 00:00');
    expect(isGPRequired(peakMonday)).toBe(false);
  });

  it('handles ISO posted strings during peak hours', () => {
    expect(isGPRequired(peakMonday, '2026-12-27T16:00:00.000Z')).toBe(false);
    expect(isGPRequired(peakMonday, '2026-09-01T00:00:00.000Z')).toBe(true);
  });

  it('does not require GP when posted time is missing or invalid', () => {
    expect(isGPRequired(peakMonday, '')).toBe(false);
    expect(isGPRequired(peakMonday, 'not-a-date')).toBe(false);
    document.getElementById('gdd').innerHTML = '<table><tr><td class="gdt1">Length:</td><td class="gdt2">1 pages</td></tr></table>';
    resetGalleryMetaCache();
    expect(isGPRequired(peakMonday)).toBe(false);
  });

  it('requires GP for ancient galleries regardless of peak hours unless donator', () => {
    setPostedTime('2020-01-01 00:00');
    expect(isGPRequired(offPeakMonday)).toBe(true);
    localStorage.setItem('ehd-image-limits-e-hentai.org', JSON.stringify({ donatorPower: 5 }));
    invalidateDonatorCache();
    expect(isGPRequired(offPeakMonday)).toBe(false);
  });

  it('computes GP requirement from precomputed flags', () => {
    expect(isGPRequiredFrom({ peak: true, recent: false, ancient: false, donator: false })).toBe(true);
    expect(isGPRequiredFrom({ peak: true, recent: true, ancient: false, donator: false })).toBe(false);
    expect(isGPRequiredFrom({ peak: true, recent: false, ancient: false, donator: true })).toBe(false);
    expect(isGPRequiredFrom({ peak: false, recent: false, ancient: true, donator: false })).toBe(true);
    expect(isGPRequiredFrom({ peak: false, recent: false, ancient: true, donator: true })).toBe(false);
    expect(isGPRequiredFrom({})).toBe(false);
  });
});
