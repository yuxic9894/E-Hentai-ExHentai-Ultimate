import { describe, it, expect, vi, afterEach } from 'vitest';
import { createDerivedCache } from '../src/core/derived-cache.js';
import { countSelectedPages, createDownloadList, resolveSelectedPages } from '../src/core/download-list.js';
import { estimateCost } from '../src/core/cost-estimate.js';
import { computeOutputName } from '../src/core/filename.js';

function makeEnv(overrides = {}) {
  return {
    setting: { 'file-name': '', 'dir-name': '', 'download-image': 'original', ...(overrides.setting || {}) },
    resolutionSetting: { resolution: 0, withoutHentaiAtHome: 0, originalImages: 1, mpvAvailable: 0 },
    forceResized: false,
    isTor: false,
    now: Date.parse('2026-12-29T12:00:00Z'),
    ...overrides,
  };
}

function makeItem(overrides = {}) {
  return {
    id: '6000000_bbbbbbbbbb',
    gid: '6000000',
    token: 'bbbbbbbbbb',
    url: 'https://e-hentai.org/g/6000000/bbbbbbbbbb/',
    title: 'Sample Gallery',
    subtitle: 'Sample Subtitle',
    category: 'Doujinshi',
    uploader: 'uploader',
    pages: 3000,
    totalPages: 3000,
    sizeKB: 123456,
    posted: '2026-12-26 12:02',
    options: { range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [] },
    ...overrides,
  };
}

function makeRef(overrides = {}) {
  return {
    gid: '5000000',
    token: 'aaaaaaaaaa',
    title: 'Listing Gallery 00',
    subtitle: '',
    category: 'Doujinshi',
    uploader: 'uploader',
    pages: 3000,
    sizeKB: 43530.24,
    posted: '2026-12-27 14:28',
    ...overrides,
  };
}

function makeCurrentCtx(overrides = {}) {
  return {
    gid: '4000001',
    token: 'abcdef0123',
    title: 'Current Gallery',
    subtitle: 'Current Subtitle',
    category: 'Doujinshi',
    uploader: 'uploader',
    pages: 40,
    fileSizeKB: 102400,
    posted: '2026-12-26 12:02',
    ...overrides,
  };
}

function spyDeps() {
  const deps = {
    countSelectedPages: vi.fn((options, total) => countSelectedPages(options, total)),
    estimateCost: vi.fn((input) => estimateCost(input)),
    computeOutputName: vi.fn((meta, options, setting) => computeOutputName(meta, options, setting)),
    isGPRequired: vi.fn(() => false),
  };
  return deps;
}

function oldItemDerived(item, env) {
  const total = Number(item.totalPages || item.pages) || 0;
  return {
    selectedPages: resolveSelectedPages(item.options, total).length,
    cost: estimateCost({
      pages: total,
      selectedPages: resolveSelectedPages(item.options, total).length,
      totalPages: total,
      sizeKB: item.sizeKB,
      posted: item.posted,
      resolutionSetting: env.resolutionSetting,
      forceResized: env.forceResized,
      isTor: env.isTor,
      now: env.now,
    }),
    outputName: computeOutputName(item, item.options, env.setting),
  };
}

afterEach(() => {
  localStorage.clear();
});

describe('derived cache', () => {
  it('computes item derived values once and reuses them for identical field values', () => {
    const deps = spyDeps();
    const cache = createDerivedCache(deps);
    const item = makeItem();
    const env = makeEnv();
    const first = cache.getItem(item, env);
    expect(first.selectedPages).toBe(3000);
    expect(first.cost).toEqual(oldItemDerived(item, env).cost);
    expect(first.outputName).toEqual(computeOutputName(item, item.options, env.setting));
    const second = cache.getItem(item, env);
    expect(second).toBe(first);
    expect(deps.countSelectedPages).toHaveBeenCalledTimes(1);
    expect(deps.estimateCost).toHaveBeenCalledTimes(1);
    expect(deps.computeOutputName).toHaveBeenCalledTimes(1);
    expect(deps.isGPRequired).toHaveBeenCalledTimes(2);
    item.options = { range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [] };
    const third = cache.getItem(item, env);
    expect(third).toBe(first);
    expect(deps.estimateCost).toHaveBeenCalledTimes(1);
  });

  it('invalidates on options range, exclusions, fileName and dirName changes', () => {
    const deps = spyDeps();
    const cache = createDerivedCache(deps);
    const item = makeItem();
    const env = makeEnv();
    const base = cache.getItem(item, env);
    item.options.range = '1-10';
    const ranged = cache.getItem(item, env);
    expect(ranged).not.toBe(base);
    expect(ranged.selectedPages).toBe(10);
    expect(ranged.cost).not.toEqual(base.cost);
    expect(deps.countSelectedPages).toHaveBeenCalledTimes(2);
    item.options.excludedPages.push(2);
    const excluded = cache.getItem(item, env);
    expect(excluded).not.toBe(ranged);
    expect(excluded.selectedPages).toBe(9);
    item.options.excludedPages[0] = 3;
    const mutated = cache.getItem(item, env);
    expect(mutated).not.toBe(excluded);
    expect(mutated.selectedPages).toBe(9);
    expect(deps.countSelectedPages).toHaveBeenCalledTimes(4);
    item.options.fileName = '{gid}_{title}';
    const renamedFile = cache.getItem(item, env);
    expect(renamedFile).not.toBe(mutated);
    expect(renamedFile.outputName.outputName).toBe('6000000_bbbbbbbbbb/6000000_Sample Gallery.zip');
    item.options.dirName = 'custom/{gid}';
    const renamedDir = cache.getItem(item, env);
    expect(renamedDir.outputName.outputName).toBe('custom/6000000/6000000_Sample Gallery.zip');
    expect(deps.computeOutputName).toHaveBeenCalledTimes(6);
  });

  it('invalidates on item title, sizeKB and posted changes', () => {
    const deps = spyDeps();
    const cache = createDerivedCache(deps);
    const item = makeItem();
    const env = makeEnv();
    const base = cache.getItem(item, env);
    item.title = 'Renamed Gallery';
    const renamed = cache.getItem(item, env);
    expect(renamed).not.toBe(base);
    expect(renamed.outputName.outputName).toContain('Renamed Gallery');
    expect(renamed.cost).toEqual(base.cost);
    item.sizeKB = 654321;
    const resized = cache.getItem(item, env);
    expect(resized).not.toBe(renamed);
    expect(resized.cost.normalCost).toBeGreaterThan(base.cost.normalCost);
    item.posted = '2024-01-01 00:00';
    const reposted = cache.getItem(item, env);
    expect(reposted).not.toBe(resized);
    expect(reposted.cost.isUsingGP).toBe(true);
    expect(String(reposted.cost.cost)).toContain('GP');
    expect(deps.estimateCost).toHaveBeenCalledTimes(4);
  });

  it('invalidates on download-image, resolution setting, isTor and name template changes', () => {
    const deps = spyDeps();
    const cache = createDerivedCache(deps);
    const item = makeItem();
    const env = makeEnv();
    const base = cache.getItem(item, env);
    const resampleEnv = makeEnv({
      setting: { 'file-name': '', 'dir-name': '', 'download-image': 'resample' },
      forceResized: true,
    });
    const resampled = cache.getItem(item, resampleEnv);
    expect(resampled).not.toBe(base);
    expect(resampled.cost.isUsingOriginal).toBe(false);
    expect(resampled.cost.cost).not.toBe(base.cost.cost);
    const res2 = cache.getItem(item, makeEnv({ resolutionSetting: { resolution: 4, withoutHentaiAtHome: 0, originalImages: 1, mpvAvailable: 0 } }));
    expect(res2).not.toBe(resampled);
    expect(res2.cost.normalCost).not.toBe(base.cost.normalCost);
    const hentaiAtHome = cache.getItem(item, makeEnv({ resolutionSetting: { resolution: 0, withoutHentaiAtHome: 2, originalImages: 1, mpvAvailable: 0 } }));
    expect(hentaiAtHome).not.toBe(res2);
    expect(hentaiAtHome.cost.normalCost).not.toBe(base.cost.normalCost);
    const tor = cache.getItem(item, makeEnv({ isTor: true }));
    expect(tor).not.toBe(hentaiAtHome);
    expect(tor.cost.isUsingOriginal).toBe(false);
    const templated = cache.getItem(item, makeEnv({ setting: { 'file-name': '{gid}', 'dir-name': '', 'download-image': 'original' } }));
    expect(templated).not.toBe(tor);
    expect(templated.outputName.outputName).toBe('6000000_bbbbbbbbbb/6000000.zip');
    expect(deps.estimateCost).toHaveBeenCalledTimes(6);
  });

  it('invalidates when GP requirement flips over time, but hits within the same GP state', () => {
    const cache = createDerivedCache();
    const item = makeItem({ posted: '2026-09-01 12:00' });
    const offPeak = makeEnv({ now: Date.parse('2026-12-29T12:00:00Z') });
    const offPeakLater = makeEnv({ now: Date.parse('2026-12-29T12:30:00Z') });
    const peak = makeEnv({ now: Date.parse('2026-12-29T15:00:00Z') });
    const first = cache.getItem(item, offPeak);
    expect(first.cost.isUsingGP).toBe(false);
    expect(typeof first.cost.cost).toBe('number');
    const second = cache.getItem(item, offPeakLater);
    expect(second).toBe(first);
    const third = cache.getItem(item, peak);
    expect(third).not.toBe(first);
    expect(third.cost.isUsingGP).toBe(true);
    expect(String(third.cost.cost)).toContain('GP');
  });

  it('caches listing refs by field values and invalidates on in-place mutation', () => {
    const deps = spyDeps();
    const cache = createDerivedCache(deps);
    const ref = makeRef();
    const env = makeEnv();
    const options = { range: '', excludedPages: [] };
    const first = cache.getListing(ref, options, env);
    expect(first.selectedPages).toBe(3000);
    const second = cache.getListing(ref, { ...options }, env);
    expect(second).toBe(first);
    expect(deps.countSelectedPages).toHaveBeenCalledTimes(1);
    expect(deps.estimateCost).toHaveBeenCalledTimes(1);
    expect(deps.computeOutputName).toHaveBeenCalledTimes(1);
    ref.pages = 100;
    const fewerPages = cache.getListing(ref, options, env);
    expect(fewerPages).not.toBe(first);
    expect(fewerPages.selectedPages).toBe(100);
    ref.sizeKB = 1000;
    const resized = cache.getListing(ref, options, env);
    expect(resized).not.toBe(fewerPages);
    expect(resized.cost.normalCost).not.toBe(fewerPages.cost.normalCost);
    ref.posted = '2024-01-01 00:00';
    const ancient = cache.getListing(ref, options, env);
    expect(ancient.cost.isUsingGP).toBe(true);
    ref.title = 'Renamed Listing';
    const renamed = cache.getListing(ref, options, env);
    expect(renamed.outputName.outputName).toContain('Renamed Listing');
    const ranged = cache.getListing(ref, { range: '1-10', excludedPages: [2] }, env);
    expect(ranged).not.toBe(renamed);
    expect(ranged.selectedPages).toBe(9);
    expect(deps.estimateCost).toHaveBeenCalledTimes(6);
  });

  it('caches current gallery cost by ctx fields and options', () => {
    const deps = spyDeps();
    const cache = createDerivedCache(deps);
    const ctx = makeCurrentCtx();
    const env = makeEnv();
    const options = { range: '', excludedPages: [] };
    const first = cache.getCurrent(ctx, options, env);
    expect(first.selectedPages).toBe(40);
    expect(first.cost).toEqual(estimateCost({
      pages: 40,
      selectedPages: 40,
      totalPages: 40,
      sizeKB: 102400,
      posted: ctx.posted,
      resolutionSetting: env.resolutionSetting,
      forceResized: false,
      isTor: false,
      now: env.now,
    }));
    const second = cache.getCurrent(ctx, { ...options }, env);
    expect(second).toBe(first);
    expect(deps.countSelectedPages).toHaveBeenCalledTimes(1);
    expect(deps.estimateCost).toHaveBeenCalledTimes(1);
    expect(deps.computeOutputName).not.toHaveBeenCalled();
    ctx.fileSizeKB = 204800;
    const bigger = cache.getCurrent(ctx, options, env);
    expect(bigger).not.toBe(first);
    expect(bigger.cost.normalCost).toBeGreaterThan(first.cost.normalCost);
    const ranged = cache.getCurrent(ctx, { range: '2-', excludedPages: [3] }, env);
    expect(ranged).not.toBe(bigger);
    expect(ranged.selectedPages).toBe(38);
    ctx.pages = 50;
    const longer = cache.getCurrent(ctx, options, env);
    expect(longer).not.toBe(ranged);
    expect(longer.selectedPages).toBe(50);
    expect(deps.estimateCost).toHaveBeenCalledTimes(4);
  });

  it('invalidates after downloadList.update mutates queue items in place', () => {
    const storage = { get: () => null, set: () => {} };
    const list = createDownloadList({ storage, now: () => 1000 });
    const added = list.add({
      gid: '4435713',
      token: '394ebf9d8b',
      url: 'https://exhentai.org/g/4435713/394ebf9d8b/',
      title: 'Sample Gallery',
      pages: 27,
      options: { range: '7-20', excludedPages: [] },
    });
    expect(added.ok).toBe(true);
    const cache = createDerivedCache();
    const env = makeEnv();
    const item = added.item;
    const first = cache.getItem(item, env);
    expect(first.selectedPages).toBe(14);
    list.update(item.id, { options: { range: '1-5' } });
    const second = cache.getItem(item, env);
    expect(second).not.toBe(first);
    expect(second.selectedPages).toBe(5);
    list.update(item.id, { title: 'Updated Title', sizeKB: 50000 });
    const third = cache.getItem(item, env);
    expect(third).not.toBe(second);
    expect(third.outputName.outputName).toContain('Updated Title');
    expect(third.cost.normalCost).not.toBe(second.cost.normalCost);
  });

  it('matches resolveSelectedPages, estimateCost and computeOutputName across options', () => {
    const cache = createDerivedCache();
    const env = makeEnv();
    const item = makeItem({ pages: 45, totalPages: 45 });
    const ranges = ['', '1-5', '7-20', '2-', '9-', '!1', '30-40/2', '!3', '!5-8', 'bad range', '100-200', '1,3,5,7-9'];
    const excludeds = [[], [1], [2, 4, 6], [32, 40], [0, -1, 1.5, 9999]];
    for (const range of ranges) {
      for (const excludedPages of excludeds) {
        item.options = { range, numberImages: null, fileName: '', dirName: '', excludedPages };
        const derived = cache.getItem(item, env);
        const old = oldItemDerived(item, env);
        expect(derived.selectedPages).toBe(old.selectedPages);
        expect(derived.cost).toEqual(old.cost);
        expect(derived.outputName).toEqual(old.outputName);
      }
    }
  });
});
