import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  normalizeList,
  normalizeItem,
  normalizeOptions,
  normalizeSprite,
  resolveSelectedPages,
  countSelectedPages,
  togglePageSelection,
  selectAllPages,
  clearAllPages,
  invertSelection,
  applyRangeSelection,
  effectivePagesForDownload,
  createDefaultStorage,
  salvageList,
  createDownloadList,
} from '../src/core/download-list.js';
import { DOWNLOAD_LIST_KEY, DOWNLOAD_LIST_MAX_ITEMS } from '../src/core/constants.js';

function createMemoryStorage(initial) {
  const data = { ...(initial || {}) };
  return {
    data,
    get: vi.fn((key) => data[key]),
    set: vi.fn((key, value) => {
      data[key] = value;
    }),
  };
}

function makeRef(overrides = {}) {
  return {
    gid: '4435713',
    token: '394ebf9d8b',
    url: 'https://exhentai.org/g/4435713/394ebf9d8b/',
    host: 'exhentai.org',
    title: 'Sample Gallery',
    category: 'Doujinshi',
    uploader: 'Temporaling',
    pages: 15,
    thumb: 'https://ehgt.org/t/thumb.jpg',
    ...overrides,
  };
}

afterEach(() => {
  vi.useRealTimers();
  delete globalThis.GM_getValue;
  delete globalThis.GM_setValue;
});

describe('normalizeList / normalizeItem', () => {
  it('returns an empty list for corrupt or missing data', () => {
    for (const raw of [null, undefined, '', '{bad json', [], 42, 'null']) {
      expect(normalizeList(raw)).toEqual({ version: 1, activeId: null, queuePaused: false, updatedAt: 0, items: [] });
    }
  });

  it('normalizes items: downloading -> paused, clamps progress, drops invalid entries', () => {
    const list = normalizeList(JSON.stringify({
      version: 1,
      activeId: '4435713_394ebf9d8b',
      queuePaused: true,
      updatedAt: 123,
      items: [
        {
          id: 'ignored',
          gid: '4435713',
          token: '394EBF9D8B',
          url: 'https://exhentai.org/g/4435713/394ebf9d8b/',
          title: 'A',
          status: 'downloading',
          progress: 150,
          pages: '15',
          unknownField: 'x',
          options: { range: '1-5', excludedPages: [3, 3, 'bad', 0, 2], extra: true },
        },
        { gid: '1', token: 'aaaaaaaaaa', url: 'https://e-hentai.org/g/1/aaaaaaaaaa/', status: 'bogus', progress: -5, pages: 'abc' },
        { gid: '2', token: 'bbbbbbbbbb' },
        { token: 'cccccccccc', url: 'https://e-hentai.org/g/3/cccccccccc/' },
        null,
      ],
    }));
    expect(list.items.length).toBe(2);
    expect(list.activeId).toBe('4435713_394ebf9d8b');
    expect(list.queuePaused).toBe(true);
    const first = list.items[0];
    expect(first.id).toBe('4435713_394ebf9d8b');
    expect(first.token).toBe('394ebf9d8b');
    expect(first.status).toBe('paused');
    expect(first.progress).toBe(100);
    expect(first.pages).toBe(15);
    expect(first.unknownField).toBeUndefined();
    expect(first.options).toEqual({ range: '1-5', numberImages: null, fileName: '', dirName: '', excludedPages: [2, 3] });
    const second = list.items[1];
    expect(second.status).toBe('queued');
    expect(second.progress).toBe(0);
    expect(second.pages).toBeNull();
  });

  it('clears activeId when it does not exist and ignores unknown version', () => {
    const list = normalizeList({ activeId: 'missing', items: [] });
    expect(list.activeId).toBeNull();
    expect(list.version).toBe(1);
  });

  it('repairs totalPages below pages and keeps selectedPages', () => {
    const base = { gid: '1', token: 'aaaaaaaaaa', url: 'https://e-hentai.org/g/1/aaaaaaaaaa/' };
    const item = normalizeItem({ ...base, pages: 27, totalPages: 14, selectedPages: 14 });
    expect(item.totalPages).toBe(27);
    expect(item.selectedPages).toBe(14);
    const legacy = normalizeItem({ ...base, pages: 27, totalPages: 14 });
    expect(legacy.totalPages).toBe(27);
    expect(legacy.selectedPages).toBe(0);
  });

  it('normalizeItem rejects entries missing gid/token/url', () => {
    expect(normalizeItem(null)).toBeNull();
    expect(normalizeItem({ gid: '1', token: 'aaaaaaaaaa' })).toBeNull();
    expect(normalizeItem({ gid: '1', url: 'https://e-hentai.org/g/1/aaaaaaaaaa/' })).toBeNull();
  });

  it('normalizeOptions keeps only known fields', () => {
    expect(normalizeOptions({ range: '2-3', numberImages: true, fileName: 'f', dirName: 'd', excludedPages: [5], extra: 1 })).toEqual({
      range: '2-3',
      numberImages: true,
      fileName: 'f',
      dirName: 'd',
      excludedPages: [5],
    });
    expect(normalizeOptions(null)).toEqual({ range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [] });
  });

  it('normalizes sizeKB and posted fields', () => {
    const base = { gid: '1', token: 'aaaaaaaaaa', url: 'https://e-hentai.org/g/1/aaaaaaaaaa/' };
    const item = normalizeItem({ ...base, sizeKB: '43530.24', posted: '2026-12-27 14:28' });
    expect(item.sizeKB).toBe(43530.24);
    expect(item.posted).toBe('2026-12-27 14:28');
    expect(normalizeItem({ ...base, sizeKB: 'bad', posted: 123 })).toMatchObject({ sizeKB: 0, posted: '' });
    expect(normalizeItem({ ...base, sizeKB: -5 }).sizeKB).toBe(0);
    expect(normalizeItem(base)).toMatchObject({ sizeKB: 0, posted: '' });
  });

  it('persists sizeKB and posted on add, update and reload', () => {
    const storage = createMemoryStorage();
    const list = createDownloadList({ storage, now: () => 1000 });
    const added = list.add(makeRef({ sizeKB: 43530.24, posted: '2026-12-27 14:28' }));
    expect(added.ok).toBe(true);
    expect(added.item).toMatchObject({ sizeKB: 43530.24, posted: '2026-12-27 14:28' });
    expect(JSON.parse(storage.data[DOWNLOAD_LIST_KEY]).items[0]).toMatchObject({ sizeKB: 43530.24, posted: '2026-12-27 14:28' });
    list.update(added.item.id, { sizeKB: 50000, posted: '2026-12-28 01:00' });
    expect(list.getItem(added.item.id)).toMatchObject({ sizeKB: 50000, posted: '2026-12-28 01:00' });
    const reloaded = normalizeList(storage.data[DOWNLOAD_LIST_KEY]);
    expect(reloaded.items[0]).toMatchObject({ sizeKB: 50000, posted: '2026-12-28 01:00' });
    list.update(added.item.id, { sizeKB: 'bad', posted: 42 });
    expect(list.getItem(added.item.id)).toMatchObject({ sizeKB: 0, posted: '' });
  });

  it('normalizes sprite thumbnail geometry and persists it on items', () => {
    expect(normalizeSprite({ x: 0, y: 0, w: 236, h: 375 })).toEqual({ x: 0, y: 0, w: 236, h: 375 });
    expect(normalizeSprite({ x: -10, y: '5', w: '200', h: '150' })).toEqual({ x: 0, y: 5, w: 200, h: 150 });
    expect(normalizeSprite({ x: 0, y: 0, w: 0, h: 150 })).toBeNull();
    expect(normalizeSprite({ x: 'bad', y: 0, w: 10, h: 10 })).toBeNull();
    expect(normalizeSprite(null)).toBeNull();

    const storage = createMemoryStorage();
    const list = createDownloadList({ storage, now: () => 1000 });
    const added = list.add(makeRef({ thumbSprite: { x: 0, y: 0, w: 236, h: 375 } }));
    expect(added.ok).toBe(true);
    expect(added.item.thumbSprite).toEqual({ x: 0, y: 0, w: 236, h: 375 });
    expect(JSON.parse(storage.data['ehD-download-list']).items[0].thumbSprite).toEqual({ x: 0, y: 0, w: 236, h: 375 });
    list.update(added.item.id, { thumbSprite: { x: 200, y: 0, w: 189, h: 300 } });
    expect(list.getItem(added.item.id).thumbSprite).toEqual({ x: 200, y: 0, w: 189, h: 300 });
    list.update(added.item.id, { thumbSprite: null });
    expect(list.getItem(added.item.id).thumbSprite).toBeNull();
  });
});

describe('download list store', () => {
  it('adds items, dedupes by id, and persists immediately', () => {
    const storage = createMemoryStorage();
    const list = createDownloadList({ storage, now: () => 1000 });
    const events = [];
    list.subscribe((event) => events.push(event.type));

    const first = list.add(makeRef());
    expect(first.ok).toBe(true);
    expect(first.item.id).toBe('4435713_394ebf9d8b');
    expect(first.item.status).toBe('queued');
    expect(first.item.addedAt).toBe(1000);

    const duplicate = list.add(makeRef());
    expect(duplicate.ok).toBe(false);
    expect(duplicate.reason).toBe('duplicate');
    expect(list.count()).toBe(1);

    const saved = JSON.parse(storage.data[DOWNLOAD_LIST_KEY]);
    expect(saved.items.length).toBe(1);
    expect(saved.version).toBe(1);
    expect(events).toEqual(['item:added']);
  });

  it('rejects invalid refs and enforces the 200 item cap', () => {
    const storage = createMemoryStorage();
    const list = createDownloadList({ storage });
    expect(list.add(null).reason).toBe('invalid');
    expect(list.add({ gid: '1' }).reason).toBe('invalid');
    for (let i = 0; i < DOWNLOAD_LIST_MAX_ITEMS; i++) {
      const gid = String(1000000 + i);
      const token = String(i).padStart(10, 'a').slice(-10);
      const result = list.add({ gid, token, url: `https://e-hentai.org/g/${gid}/${token}/`, title: `G${i}` });
      expect(result.ok).toBe(true);
    }
    const overflow = list.add({ gid: '9999999', token: 'zzzzzzzzzz', url: 'https://e-hentai.org/g/9999999/zzzzzzzzzz/', title: 'Overflow' });
    expect(overflow.ok).toBe(false);
    expect(overflow.reason).toBe('limit');
    expect(list.count()).toBe(DOWNLOAD_LIST_MAX_ITEMS);
  });

  it('removes items and clears activeId', () => {
    const storage = createMemoryStorage();
    const list = createDownloadList({ storage });
    const added = list.add(makeRef()).item;
    list.setActive(added.id);
    expect(list.getState().activeId).toBe(added.id);
    const removed = list.remove(added.id);
    expect(removed.id).toBe(added.id);
    expect(list.count()).toBe(0);
    expect(list.getState().activeId).toBeNull();
    expect(list.remove('missing')).toBeNull();
  });

  it('updates fields, merges options, clamps progress and ignores protected fields', () => {
    const storage = createMemoryStorage();
    const list = createDownloadList({ storage });
    const item = list.add(makeRef()).item;
    list.update(item.id, { id: 'hack', gid: 'hack', token: 'hack', progress: 180, status: 'paused', options: { range: '1-3' } });
    expect(item.id).toBe('4435713_394ebf9d8b');
    expect(item.gid).toBe('4435713');
    expect(item.progress).toBe(100);
    expect(item.status).toBe('paused');
    expect(item.options.range).toBe('1-3');
    list.update(item.id, { options: { excludedPages: [2] } });
    expect(item.options.range).toBe('1-3');
    expect(item.options.excludedPages).toEqual([2]);
    list.update(item.id, { status: 'bogus' });
    expect(item.status).toBe('paused');
    expect(list.update('missing', { progress: 1 })).toBeNull();
  });

  it('throttles progress writes and flushes them', () => {
    vi.useFakeTimers();
    const storage = createMemoryStorage();
    const list = createDownloadList({ storage, throttleMs: 250 });
    const item = list.add(makeRef()).item;
    storage.set.mockClear();

    list.update(item.id, { progress: 10, downloaded: 1 }, { immediate: false });
    list.update(item.id, { progress: 20, downloaded: 2 }, { immediate: false });
    expect(storage.set).not.toHaveBeenCalled();
    expect(item.progress).toBe(20);

    vi.advanceTimersByTime(249);
    expect(storage.set).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(storage.set).toHaveBeenCalledTimes(1);
    const saved = JSON.parse(storage.data[DOWNLOAD_LIST_KEY]);
    expect(saved.items[0].progress).toBe(20);

    list.update(item.id, { progress: 30 }, { immediate: false });
    list.flush();
    expect(storage.set).toHaveBeenCalledTimes(2);
    expect(JSON.parse(storage.data[DOWNLOAD_LIST_KEY]).items[0].progress).toBe(30);
  });

  it('clears done items and clears the whole list', () => {
    const storage = createMemoryStorage();
    const list = createDownloadList({ storage });
    const a = list.add(makeRef({ gid: '1', token: 'aaaaaaaaaa', url: 'https://e-hentai.org/g/1/aaaaaaaaaa/' })).item;
    const b = list.add(makeRef({ gid: '2', token: 'bbbbbbbbbb', url: 'https://e-hentai.org/g/2/bbbbbbbbbb/' })).item;
    const c = list.add(makeRef({ gid: '3', token: 'cccccccccc', url: 'https://e-hentai.org/g/3/cccccccccc/' })).item;
    list.update(a.id, { status: 'done' });
    list.update(b.id, { status: 'done' });
    list.setActive(c.id);
    list.setQueuePaused(true);
    expect(list.clearDone()).toBe(2);
    expect(list.count()).toBe(1);
    expect(list.getState().items[0].id).toBe(c.id);
    expect(list.clearAll()).toBe(1);
    expect(list.count()).toBe(0);
    expect(list.getState().activeId).toBeNull();
    expect(list.getState().queuePaused).toBe(false);
    expect(JSON.parse(storage.data[DOWNLOAD_LIST_KEY]).items).toEqual([]);
  });

  it('does not let a stale tab overwrite a newer cleared list when there is no local active download', async () => {
    const oldList = JSON.stringify({
      version: 1,
      activeId: null,
      queuePaused: false,
      updatedAt: 1000,
      items: [{ gid: '1', token: 'aaaaaaaaaa', url: 'https://e-hentai.org/g/1/aaaaaaaaaa/', title: 'Old', status: 'queued' }],
    });
    const storage = createMemoryStorage({ [DOWNLOAD_LIST_KEY]: oldList });
    const list = createDownloadList({ storage, now: () => 2000 });
    await list.load();
    expect(list.count()).toBe(1);
    storage.data[DOWNLOAD_LIST_KEY] = JSON.stringify({ version: 1, activeId: null, queuePaused: false, updatedAt: 5000, items: [] });
    list.update(list.getState().items[0].id, { progress: 10 }, { immediate: false });
    list.flush();
    expect(list.count()).toBe(0);
    expect(JSON.parse(storage.data[DOWNLOAD_LIST_KEY]).items).toEqual([]);
    expect(JSON.parse(storage.data[DOWNLOAD_LIST_KEY]).updatedAt).toBe(5000);
  });

  it('keeps local state when a local item is actively downloading even if storage is newer', async () => {
    const storage = createMemoryStorage();
    const list = createDownloadList({ storage, now: () => 2000 });
    const item = list.add(makeRef()).item;
    list.update(item.id, { status: 'downloading' });
    storage.data[DOWNLOAD_LIST_KEY] = JSON.stringify({ version: 1, activeId: null, queuePaused: false, updatedAt: 999999, items: [] });
    list.update(item.id, { progress: 30 }, { immediate: false });
    list.flush();
    expect(list.count()).toBe(1);
    expect(list.getItem(item.id).status).toBe('downloading');
    expect(JSON.parse(storage.data[DOWNLOAD_LIST_KEY]).items.length).toBe(1);
  });

  it('loads from storage and merges by updatedAt unless a local item is downloading', async () => {
    const stored = JSON.stringify({
      version: 1,
      activeId: null,
      queuePaused: false,
      updatedAt: 500,
      items: [{ gid: '1', token: 'aaaaaaaaaa', url: 'https://e-hentai.org/g/1/aaaaaaaaaa/', title: 'Remote', status: 'queued' }],
    });
    const storage = createMemoryStorage({ [DOWNLOAD_LIST_KEY]: stored });
    const list = createDownloadList({ storage, now: () => 1000 });
    await list.load();
    expect(list.count()).toBe(1);
    expect(list.getState().items[0].title).toBe('Remote');

    // newer remote data wins
    storage.data[DOWNLOAD_LIST_KEY] = JSON.stringify({
      version: 1,
      activeId: null,
      queuePaused: false,
      updatedAt: 2000,
      items: [{ gid: '2', token: 'bbbbbbbbbb', url: 'https://e-hentai.org/g/2/bbbbbbbbbb/', title: 'Newer Remote', status: 'queued' }],
    });
    await list.load();
    expect(list.getState().items[0].title).toBe('Newer Remote');

    // local downloading item keeps local state and writes it back
    list.update(list.getState().items[0].id, { status: 'downloading' });
    storage.data[DOWNLOAD_LIST_KEY] = JSON.stringify({
      version: 1,
      activeId: null,
      queuePaused: false,
      updatedAt: 999999,
      items: [{ gid: '3', token: 'cccccccccc', url: 'https://e-hentai.org/g/3/cccccccccc/', title: 'Stale Remote', status: 'queued' }],
    });
    await list.load();
    expect(list.getState().items[0].title).toBe('Newer Remote');
    expect(JSON.parse(storage.data[DOWNLOAD_LIST_KEY]).items[0].title).toBe('Newer Remote');
  });

  it('notifies subscribers and supports unsubscribe', () => {
    const storage = createMemoryStorage();
    const list = createDownloadList({ storage });
    const events = [];
    const unsubscribe = list.subscribe((event) => events.push(event.type));
    const item = list.add(makeRef()).item;
    list.setActive(item.id);
    list.setQueuePaused(true);
    list.remove(item.id);
    unsubscribe();
    list.add(makeRef());
    expect(events).toEqual(['item:added', 'active:changed', 'queue:paused', 'item:removed']);
  });
});

describe('download list multi-tab and navigation persistence', () => {
  function refFor(n, overrides = {}) {
    const token = String(n).padStart(10, 'a').slice(-10);
    return makeRef({
      gid: String(n),
      token,
      url: `https://e-hentai.org/g/${n}/${token}/`,
      title: `Gallery ${n}`,
      ...overrides,
    });
  }

  function storedList(storage) {
    return JSON.parse(storage.data[DOWNLOAD_LIST_KEY]);
  }

  const tick = () => new Promise((resolvePromise) => setTimeout(resolvePromise, 0));

  it('keeps items added and downloaded in another tab when a stale empty tab adds an item', async () => {
    const storage = createMemoryStorage();
    let clock = 1000;
    const now = () => ++clock;
    const stale = createDownloadList({ storage, now, throttleMs: 0 });
    await stale.load();
    const active = createDownloadList({ storage, now, throttleMs: 0 });
    await active.load();
    const item = active.add(refFor(1)).item;
    active.setActive(item.id);
    active.update(item.id, { status: 'downloading' });
    active.update(item.id, { status: 'done', progress: 100 });
    active.setActive(null);
    expect(storedList(storage).items.map((entry) => entry.gid)).toEqual(['1']);

    stale.add(refFor(2));
    const items = storedList(storage).items;
    expect(items.map((entry) => entry.gid).sort()).toEqual(['1', '2']);
    expect(items.find((entry) => entry.gid === '1').status).toBe('done');
  });

  it('keeps items added in another tab when a stale tab updates its own item', async () => {
    const storage = createMemoryStorage();
    let clock = 1000;
    const now = () => ++clock;
    const first = createDownloadList({ storage, now, throttleMs: 0 });
    await first.load();
    const firstItem = first.add(refFor(1)).item;
    const second = createDownloadList({ storage, now, throttleMs: 0 });
    await second.load();
    const secondItem = second.add(refFor(2)).item;
    second.update(secondItem.id, { status: 'downloading' });
    second.update(secondItem.id, { status: 'done', progress: 100 });
    second.setActive(null);

    first.update(firstItem.id, { title: 'Renamed' });
    const items = storedList(storage).items;
    expect(items.map((entry) => entry.gid).sort()).toEqual(['1', '2']);
    expect(items.find((entry) => entry.gid === '1').title).toBe('Renamed');
    expect(items.find((entry) => entry.gid === '2').status).toBe('done');
  });

  it('merges different fields edited concurrently on the same item', async () => {
    const storage = createMemoryStorage();
    let clock = 1000;
    const now = () => ++clock;
    const first = createDownloadList({ storage, now, throttleMs: 0 });
    await first.load();
    const item = first.add(refFor(1)).item;
    const second = createDownloadList({ storage, now, throttleMs: 0 });
    await second.load();
    first.update(item.id, { progress: 40 }, { immediate: false });
    second.update(item.id, { options: { range: '2-5' } });
    first.flush();
    const saved = storedList(storage).items[0];
    expect(saved.progress).toBe(40);
    expect(saved.options.range).toBe('2-5');
  });

  it('keeps the active download and other tabs items on visibility load and flush', async () => {
    const storage = createMemoryStorage();
    let clock = 1000;
    const now = () => ++clock;
    const downloading = createDownloadList({ storage, now, throttleMs: 0 });
    await downloading.load();
    const activeItem = downloading.add(refFor(1)).item;
    downloading.setActive(activeItem.id);
    downloading.update(activeItem.id, { status: 'downloading', progress: 10 });

    const other = createDownloadList({ storage, now, throttleMs: 0 });
    await other.load();
    const otherItem = other.add(refFor(2)).item;
    other.update(otherItem.id, { status: 'downloading', progress: 20 });
    other.update(otherItem.id, { status: 'done', progress: 100 });
    other.setActive(null);

    downloading.update(activeItem.id, { progress: 50 }, { immediate: false });
    await downloading.load();
    downloading.flush();
    const items = storedList(storage).items;
    expect(items.map((entry) => entry.gid).sort()).toEqual(['1', '2']);
    const active = items.find((entry) => entry.gid === '1');
    expect(active.status).toBe('downloading');
    expect(active.progress).toBe(50);
    expect(items.find((entry) => entry.gid === '2').status).toBe('done');
    expect(downloading.getState().activeId).toBe(activeItem.id);
  });

  it('does not let equal updatedAt timestamps overwrite a newer item', async () => {
    const storage = createMemoryStorage();
    const fixedNow = () => 5000;
    const first = createDownloadList({ storage, now: fixedNow, throttleMs: 0 });
    await first.load();
    first.add(refFor(1));
    const stale = createDownloadList({ storage, now: fixedNow, throttleMs: 0 });
    await stale.load();
    const reloaded = createDownloadList({ storage, now: fixedNow, throttleMs: 0 });
    await reloaded.load();

    first.add(refFor(2));
    expect(storedList(storage).items.map((entry) => entry.gid).sort()).toEqual(['1', '2']);
    stale.update(stale.getState().items[0].id, { progress: 40 });
    expect(storedList(storage).items.map((entry) => entry.gid).sort()).toEqual(['1', '2']);
    await reloaded.load();
    expect(reloaded.getState().items.map((entry) => entry.gid).sort()).toEqual(['1', '2']);
  });

  it('keeps a new item added while load() is still pending', async () => {
    const stored = JSON.stringify({
      version: 1,
      activeId: null,
      queuePaused: false,
      updatedAt: 1000,
      items: [{ gid: '1', token: 'aaaaaaaaa1', url: 'https://e-hentai.org/g/1/aaaaaaaaa1/', title: 'G1', status: 'queued' }],
    });
    const storage = createMemoryStorage({ [DOWNLOAD_LIST_KEY]: stored });
    let clock = 2000;
    const list = createDownloadList({ storage, now: () => ++clock, throttleMs: 0 });
    const pending = list.load();
    list.add(refFor(2));
    await pending;
    expect(list.getState().items.map((entry) => entry.gid).sort()).toEqual(['1', '2']);
    expect(storedList(storage).items.map((entry) => entry.gid).sort()).toEqual(['1', '2']);
  });

  it('keeps the finished item after immediate pagehide flush and navigation', async () => {
    const storage = createMemoryStorage();
    let clock = 1000;
    const now = () => ++clock;
    const page = createDownloadList({ storage, now, throttleMs: 250 });
    await page.load();
    const item = page.add(refFor(1)).item;
    page.setActive(item.id);
    page.update(item.id, { status: 'downloading' });
    page.update(item.id, { progress: 99 }, { immediate: false });
    page.update(item.id, { status: 'done', progress: 100 });
    page.setActive(null);
    page.flush();

    const nextPage = createDownloadList({ storage, now, throttleMs: 250 });
    await nextPage.load();
    expect(nextPage.getState().items.map((entry) => entry.gid)).toEqual(['1']);
    expect(nextPage.getState().items[0].status).toBe('done');
  });

  it('salvages complete items from truncated JSON, backs up the raw value and repairs storage', async () => {
    const full = {
      version: 1,
      activeId: '2_aaaaaaaaa2',
      queuePaused: true,
      updatedAt: 1000,
      items: [
        { gid: '1', token: 'aaaaaaaaa1', url: 'https://e-hentai.org/g/1/aaaaaaaaa1/', title: 'G1 "quoted" {braces}', status: 'done', pages: 5, options: { range: '', excludedPages: [] } },
        { gid: '2', token: 'aaaaaaaaa2', url: 'https://e-hentai.org/g/2/aaaaaaaaa2/', title: 'G2', status: 'queued', pages: 7, options: { range: '1-3', excludedPages: [2] } },
        { gid: '3', token: 'aaaaaaaaa3', url: 'https://e-hentai.org/g/3/aaaaaaaaa3/', title: 'G3', status: 'queued', pages: 9, options: { range: '', excludedPages: [] } },
      ],
    };
    const raw = JSON.stringify(full);
    const truncated = raw.slice(0, raw.length - 40);
    const storage = createMemoryStorage({ [DOWNLOAD_LIST_KEY]: truncated });
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const list = createDownloadList({ storage, now: () => 2000, throttleMs: 0 });
      await list.load();
      expect(list.getState().items.map((entry) => entry.gid)).toEqual(['1', '2']);
      expect(list.getState().items[0].title).toBe('G1 "quoted" {braces}');
      expect(list.getState().items[1].options).toMatchObject({ range: '1-3', excludedPages: [2] });
      expect(list.getState().activeId).toBe('2_aaaaaaaaa2');
      expect(list.getState().queuePaused).toBe(true);
      expect(storage.data[DOWNLOAD_LIST_KEY + '-backup']).toBe(truncated);
      expect(storedList(storage).items.map((entry) => entry.gid)).toEqual(['1', '2']);
      expect(storedList(storage).items[0].status).toBe('done');
    } finally {
      errors.mockRestore();
    }
  });

  it('backs up unparseable JSON without overwriting it with an empty list', async () => {
    const raw = '{not valid json';
    const storage = createMemoryStorage({ [DOWNLOAD_LIST_KEY]: raw });
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const list = createDownloadList({ storage, now: () => 2000, throttleMs: 0 });
      await list.load();
      expect(list.count()).toBe(0);
      expect(storage.data[DOWNLOAD_LIST_KEY]).toBe(raw);
      expect(storage.data[DOWNLOAD_LIST_KEY + '-backup']).toBe(raw);
      expect(storage.set).toHaveBeenCalledWith(DOWNLOAD_LIST_KEY + '-backup', raw);
      list.add(refFor(5));
      expect(storedList(storage).items.map((entry) => entry.gid)).toEqual(['5']);
      expect(storage.data[DOWNLOAD_LIST_KEY + '-backup']).toBe(raw);
    } finally {
      errors.mockRestore();
    }
  });

  it('retries a failed synchronous write on flush', async () => {
    const storage = createMemoryStorage();
    let clock = 1000;
    const list = createDownloadList({ storage, now: () => ++clock, throttleMs: 0 });
    await list.load();
    const originalSet = storage.set.getMockImplementation();
    let failures = 1;
    storage.set.mockImplementation((key, value) => {
      if (key === DOWNLOAD_LIST_KEY && failures > 0) {
        failures--;
        throw new Error('GM_setValue failed');
      }
      return originalSet(key, value);
    });
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      list.add(refFor(1));
      expect(storage.data[DOWNLOAD_LIST_KEY]).toBeUndefined();
      list.flush();
      expect(storedList(storage).items.map((entry) => entry.gid)).toEqual(['1']);
      expect(errors).toHaveBeenCalled();
    } finally {
      errors.mockRestore();
    }
  });

  it('retries when GM_setValue throws through the default GM storage', async () => {
    let stored;
    let failures = 1;
    globalThis.GM_getValue = vi.fn(() => stored);
    globalThis.GM_setValue = vi.fn((key, value) => {
      if (failures > 0) {
        failures--;
        throw new Error('GM_setValue blocked');
      }
      stored = value;
    });
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const list = createDownloadList({ now: () => 1000, throttleMs: 0 });
      await list.load();
      list.add(refFor(1));
      expect(stored).toBeUndefined();
      list.flush();
      expect(JSON.parse(stored).items.map((entry) => entry.gid)).toEqual(['1']);
      expect(errors).toHaveBeenCalled();
    } finally {
      errors.mockRestore();
    }
  });

  it('keeps dirty state and retries when an async write rejects', async () => {
    const storage = createMemoryStorage();
    const originalSet = storage.set.getMockImplementation();
    let fail = true;
    storage.set.mockImplementation((key, value) => {
      if (key === DOWNLOAD_LIST_KEY && fail) return Promise.reject(new Error('async failure'));
      return originalSet(key, value);
    });
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const list = createDownloadList({ storage, now: () => 1000, throttleMs: 0 });
      await list.load();
      list.add(refFor(1));
      await tick();
      await tick();
      expect(storage.data[DOWNLOAD_LIST_KEY]).toBeUndefined();
      fail = false;
      list.flush();
      await tick();
      await tick();
      expect(storedList(storage).items.map((entry) => entry.gid)).toEqual(['1']);
    } finally {
      errors.mockRestore();
    }
  });

  it('writes directly on flush when async storage get never resolves', async () => {
    let stored = null;
    const pendingGets = [];
    const asyncStorage = {
      get: vi.fn(() => new Promise((resolve) => { pendingGets.push(resolve); })),
      set: vi.fn((key, value) => {
        stored = value;
        return Promise.resolve();
      }),
    };
    const list = createDownloadList({ storage: asyncStorage, now: () => 1000, throttleMs: 0 });
    const loading = list.load();
    pendingGets.shift()(null);
    await loading;
    list.add(refFor(1));
    list.flush();
    expect(stored).toBeTruthy();
    expect(JSON.parse(stored).items.map((entry) => entry.gid)).toEqual(['1']);
  });

  it('does not write an empty list from a fresh page', async () => {
    const storage = createMemoryStorage();
    const list = createDownloadList({ storage, now: () => 999999, throttleMs: 0 });
    await list.load();
    list.flush();
    list.setQueuePaused(false);
    list.setActive(null);
    expect(storage.set).not.toHaveBeenCalled();
    expect(storage.data[DOWNLOAD_LIST_KEY]).toBeUndefined();
  });

  it('clearDone and clearAll still remove items known to other tabs', async () => {
    const storage = createMemoryStorage();
    let clock = 1000;
    const now = () => ++clock;
    const first = createDownloadList({ storage, now, throttleMs: 0 });
    await first.load();
    const firstItem = first.add(refFor(1)).item;
    first.update(firstItem.id, { status: 'done' });
    const second = createDownloadList({ storage, now, throttleMs: 0 });
    await second.load();
    const secondItem = second.add(refFor(2)).item;
    second.update(secondItem.id, { status: 'done' });

    first.clearDone();
    expect(storedList(storage).items).toEqual([]);
    second.add(refFor(3));
    first.clearAll();
    expect(storedList(storage).items).toEqual([]);
  });

  it('salvageList ignores truncated trailing entries and keeps metadata', () => {
    const raw = JSON.stringify({
      version: 1,
      activeId: '1_aaaaaaaaa1',
      queuePaused: false,
      updatedAt: 777,
      items: [
        { gid: '1', token: 'aaaaaaaaa1', url: 'https://e-hentai.org/g/1/aaaaaaaaa1/', title: 'G1', status: 'queued' },
      ],
    });
    const salvaged = salvageList(raw.slice(0, raw.length - 2));
    expect(salvaged.updatedAt).toBe(777);
    expect(salvaged.items.map((entry) => entry.gid)).toEqual(['1']);
    expect(salvageList('{broken')).toBeNull();
  });
});

describe('default GM storage', () => {
  it('uses synchronous GM_getValue/GM_setValue', () => {
    globalThis.GM_getValue = vi.fn(() => 'stored');
    globalThis.GM_setValue = vi.fn();
    const storage = createDefaultStorage();
    expect(storage.get('k')).toBe('stored');
    expect(globalThis.GM_getValue).toHaveBeenCalledWith('k');
    storage.set('k', 'v');
    expect(globalThis.GM_setValue).toHaveBeenCalledWith('k', 'v');
  });

  it('swallows GM storage errors', () => {
    globalThis.GM_getValue = vi.fn(() => {
      throw new Error('blocked');
    });
    globalThis.GM_setValue = vi.fn(() => {
      throw new Error('blocked');
    });
    const storage = createDefaultStorage();
    expect(storage.get('k')).toBeNull();
    expect(storage.set('k', 'v')).toBeNull();
  });
});

describe('page selection helpers', () => {
  it('resolves all pages by default and applies exclusions', () => {
    expect(resolveSelectedPages({ range: '', excludedPages: [] }, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(resolveSelectedPages({ range: '', excludedPages: [2, 4] }, 5)).toEqual([1, 3, 5]);
    expect(resolveSelectedPages({ range: '2-4', excludedPages: [3] }, 5)).toEqual([2, 4]);
    expect(resolveSelectedPages({ range: '!2', excludedPages: [] }, 4)).toEqual([1, 3, 4]);
    expect(resolveSelectedPages({ range: 'bad range', excludedPages: [] }, 3)).toEqual([1, 2, 3]);
    expect(resolveSelectedPages({ range: '', excludedPages: [] }, 0)).toEqual([]);
  });

  it('counts selected pages without materializing the list (matches resolveSelectedPages.length)', () => {
    expect(countSelectedPages({ range: '', excludedPages: [] }, 5)).toBe(5);
    expect(countSelectedPages({ range: '', excludedPages: [2, 4] }, 5)).toBe(3);
    expect(countSelectedPages({ range: '2-4', excludedPages: [3] }, 5)).toBe(2);
    expect(countSelectedPages({ range: '!2', excludedPages: [] }, 4)).toBe(3);
    expect(countSelectedPages({ range: 'bad range', excludedPages: [] }, 3)).toBe(3);
    expect(countSelectedPages({ range: 'bad range', excludedPages: [2] }, 4)).toBe(3);
    expect(countSelectedPages({ range: '', excludedPages: [] }, 0)).toBe(0);
    expect(countSelectedPages({ range: '', excludedPages: [] }, -3)).toBe(0);
    expect(countSelectedPages({ range: '', excludedPages: [] }, 3000)).toBe(3000);
    expect(countSelectedPages({ range: '1-3000', excludedPages: [] }, 3000)).toBe(3000);
    expect(countSelectedPages({ range: '2-', excludedPages: [] }, 20)).toBe(19);
    expect(countSelectedPages({ range: '9-', excludedPages: [] }, 20)).toBe(12);
    expect(countSelectedPages({ range: '9-', excludedPages: [] }, 5)).toBe(0);
    expect(countSelectedPages({ range: '!1', excludedPages: [] }, 10)).toBe(9);
    expect(countSelectedPages({ range: '30-40/2', excludedPages: [] }, 45)).toBe(6);
    expect(countSelectedPages({ range: '30-40/2', excludedPages: [32, 40] }, 45)).toBe(4);
    expect(countSelectedPages({ range: '100-200', excludedPages: [] }, 50)).toBe(0);
    expect(countSelectedPages({ range: '!1-5', excludedPages: [7] }, 12)).toBe(6);
    expect(countSelectedPages({ range: '1,3,5,7-9', excludedPages: [3, 7] }, 20)).toBe(4);
    expect(countSelectedPages({ range: '', excludedPages: [0, -1, 1.5, 9999] }, 10)).toBe(10);
    expect(countSelectedPages({ range: '', excludedPages: [1, 2, 3, 4] }, 4)).toBe(0);
    expect(countSelectedPages(null, 5)).toBe(5);
    expect(countSelectedPages(undefined, 5)).toBe(5);
    expect(countSelectedPages({ range: undefined, excludedPages: null }, 5)).toBe(5);
    const ranges = ['', '1-5', '7-20', '2-', '9-', '!1', '30-40/2', '!3', '!5-8', '1,3,5,7-9', 'bad range', '100-200', '20-10', '!1-5'];
    const excludeds = [[], [1], [1, 2, 3], [2, 4, 6], [10, 20, 30], [0, -1, 1.5, 9999], Array.from({ length: 50 }, (_, i) => i + 1)];
    for (let total = 0; total <= 12; total++) {
      for (const range of ranges) {
        for (const excludedPages of excludeds) {
          const options = { range, excludedPages };
          expect(countSelectedPages(options, total)).toBe(resolveSelectedPages(options, total).length);
        }
      }
    }
  });

  it('toggles a page by materializing the selection and clearing the range', () => {
    expect(togglePageSelection({ range: '', excludedPages: [] }, 2, 4)).toEqual({ range: '', excludedPages: [2] });
    expect(togglePageSelection({ range: '', excludedPages: [2] }, 2, 4)).toEqual({ range: '', excludedPages: [] });
    expect(togglePageSelection({ range: '1-2', excludedPages: [] }, 3, 4)).toEqual({ range: '', excludedPages: [4] });
    expect(togglePageSelection({ range: '1-2', excludedPages: [] }, 1, 4)).toEqual({ range: '', excludedPages: [1, 3, 4] });
  });

  it('supports select all, clear all, invert and range apply', () => {
    expect(selectAllPages()).toEqual({ range: '', excludedPages: [] });
    expect(clearAllPages(3)).toEqual({ range: '', excludedPages: [1, 2, 3] });
    expect(invertSelection({ range: '', excludedPages: [] }, 3)).toEqual({ range: '', excludedPages: [1, 2, 3] });
    expect(invertSelection({ range: '', excludedPages: [2] }, 3)).toEqual({ range: '', excludedPages: [1, 3] });
    expect(invertSelection({ range: '2-3', excludedPages: [] }, 4)).toEqual({ range: '', excludedPages: [2, 3] });
    expect(applyRangeSelection({}, '2-3', 5)).toEqual({ range: '2-3', excludedPages: [] });
    expect(applyRangeSelection({}, '2-', 5)).toEqual({ range: '2-', excludedPages: [] });
    expect(applyRangeSelection({}, '9-', 5).error).toBe('empty');
    expect(applyRangeSelection({}, '!1', 5)).toEqual({ range: '!1', excludedPages: [] });
    expect(applyRangeSelection({}, '!1', 1).error).toBe('empty');
    expect(applyRangeSelection({}, '2-', 0).error).toBe('empty');
    expect(applyRangeSelection({}, '', 5)).toEqual({ range: '', excludedPages: [] });
    expect(applyRangeSelection({}, 'bad', 5).error).toBeTruthy();
  });

  it('computes effective pages for download (empty array means all pages)', () => {
    expect(effectivePagesForDownload({ range: '', excludedPages: [] }, 4)).toEqual([]);
    expect(effectivePagesForDownload({ range: '', excludedPages: [2] }, 4)).toEqual([1, 3, 4]);
    expect(effectivePagesForDownload({ range: '2-3', excludedPages: [] }, 4)).toEqual([2, 3]);
    expect(effectivePagesForDownload({ range: '', excludedPages: [1, 2, 3, 4] }, 4)).toEqual([]);
    expect(effectivePagesForDownload({ range: '', excludedPages: [] }, 0)).toEqual([]);
  });
});
