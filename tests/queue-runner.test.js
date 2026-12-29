import { describe, it, expect, vi } from 'vitest';
import { createDownloadList } from '../src/core/download-list.js';
import { createQueueRunner, isProgressPatch } from '../src/core/queue-runner.js';

function createMemoryStorage() {
  const data = {};
  return {
    data,
    get: (key) => data[key],
    set: (key, value) => {
      data[key] = value;
    },
  };
}

function makeRef(index) {
  const gid = String(1000 + index);
  const token = String(index).padStart(10, 'a').slice(-10);
  return {
    gid,
    token,
    url: `https://e-hentai.org/g/${gid}/${token}/`,
    title: `Gallery ${index}`,
    pages: 10,
  };
}

function createHarness() {
  let clock = 1000;
  let paused = false;
  let currentItemId = null;
  const list = createDownloadList({ storage: createMemoryStorage(), now: () => clock });
  const engine = {
    start: vi.fn((item) => {
      paused = false;
      currentItemId = item && item.id ? item.id : null;
      return Promise.resolve(true);
    }),
    pause: vi.fn(() => {
      paused = true;
    }),
    resume: vi.fn(() => {
      paused = false;
    }),
    cancel: vi.fn(() => {
      paused = false;
    }),
    forceSave: vi.fn(),
    canResumeItem: vi.fn((item) => paused && !!item && currentItemId === item.id),
  };
  const runner = createQueueRunner({ list, engine, now: () => clock });
  const events = [];
  runner.subscribe((event) => events.push(event));
  return {
    list,
    engine,
    runner,
    events,
    tick(ms = 10) {
      clock += ms;
    },
  };
}

async function createReloadedHarness({ queued = false } = {}) {
  let clock = 1000;
  const storage = createMemoryStorage();
  const firstList = createDownloadList({ storage, now: () => clock });
  const firstRunner = createQueueRunner({
    list: firstList,
    engine: { start: vi.fn(() => Promise.resolve(true)) },
    now: () => clock,
  });
  const a = firstList.add(makeRef(1)).item;
  firstRunner.startItem(a.id);
  firstRunner.reportProgress({ done: 4, failed: 1, total: 10, speed: '1.2 MB/s', sizeMB: 3.5 });
  firstList.flush();
  const b = queued ? firstList.add(makeRef(2)).item : null;
  clock += 500;
  const list = createDownloadList({ storage, now: () => clock });
  await list.load();
  const engine = {
    start: vi.fn(() => Promise.resolve(true)),
    pause: vi.fn(),
    resume: vi.fn(),
    cancel: vi.fn(),
    forceSave: vi.fn(),
    canResumeItem: vi.fn(() => false),
  };
  const runner = createQueueRunner({ list, engine, now: () => clock });
  const events = [];
  runner.subscribe((event) => events.push(event));
  return { list, engine, runner, events, a, b, now: () => clock };
}

describe('queue runner', () => {
  it('starts an item, marks it downloading, and sets it active', () => {
    const { list, engine, runner, events } = createHarness();
    const item = list.add(makeRef(1)).item;
    const result = runner.startItem(item.id);
    expect(result.ok).toBe(true);
    expect(list.getItem(item.id).status).toBe('downloading');
    expect(list.getState().activeId).toBe(item.id);
    expect(engine.start).toHaveBeenCalledTimes(1);
    expect(engine.start.mock.calls[0][0].id).toBe(item.id);
    expect(events.map((event) => event.type)).toEqual(['item:started']);
  });

  it('runs items sequentially: done starts the next queued item', () => {
    const { list, engine, runner, events, tick } = createHarness();
    const a = list.add(makeRef(1)).item;
    const b = list.add(makeRef(2)).item;
    runner.startItem(a.id);
    expect(engine.start).toHaveBeenCalledTimes(1);
    tick(500);
    runner.reportDone({ sizeMB: 12.5 });
    expect(list.getItem(a.id).status).toBe('done');
    expect(list.getItem(a.id).progress).toBe(100);
    expect(list.getItem(a.id).sizeMB).toBe(12.5);
    expect(list.getItem(a.id).finishedAt).toBe(1500);
    expect(list.getItem(b.id).status).toBe('downloading');
    expect(list.getState().activeId).toBe(b.id);
    expect(engine.start).toHaveBeenCalledTimes(2);
    expect(events.map((event) => event.type)).toEqual(['item:started', 'item:done', 'item:started']);
  });

  it('starts the next queued item after a failure or cancellation', () => {
    const { list, runner, engine } = createHarness();
    const a = list.add(makeRef(1)).item;
    const b = list.add(makeRef(2)).item;
    const c = list.add(makeRef(3)).item;
    runner.startItem(a.id);
    runner.reportFailed('network');
    expect(list.getItem(a.id).status).toBe('failed');
    expect(list.getItem(a.id).error).toBe('network');
    expect(list.getItem(b.id).status).toBe('downloading');
    runner.reportFailed('cancelled');
    expect(list.getItem(b.id).error).toBe('cancelled');
    expect(list.getItem(c.id).status).toBe('downloading');
    expect(engine.start).toHaveBeenCalledTimes(3);
  });

  it('rejects starting another item while one is downloading', () => {
    const { list, runner, engine, events } = createHarness();
    const a = list.add(makeRef(1)).item;
    const b = list.add(makeRef(2)).item;
    runner.startItem(a.id);
    const result = runner.startItem(b.id);
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('busy');
    expect(engine.start).toHaveBeenCalledTimes(1);
    expect(events.some((event) => event.type === 'busy')).toBe(true);
  });

  it('puts a paused active item back to queued when starting another item', () => {
    const { list, runner, engine } = createHarness();
    const a = list.add(makeRef(1)).item;
    const b = list.add(makeRef(2)).item;
    runner.startItem(a.id);
    runner.pauseItem(a.id);
    expect(list.getItem(a.id).status).toBe('paused');
    expect(engine.pause).toHaveBeenCalledTimes(1);
    const result = runner.startItem(b.id);
    expect(result.ok).toBe(true);
    expect(list.getItem(a.id).status).toBe('queued');
    expect(list.getItem(b.id).status).toBe('downloading');
    expect(engine.start).toHaveBeenCalledTimes(2);
  });

  it('pauses and resumes the active item', () => {
    const { list, runner, engine, events } = createHarness();
    const a = list.add(makeRef(1)).item;
    runner.startItem(a.id);
    runner.pauseItem(a.id);
    expect(list.getItem(a.id).status).toBe('paused');
    expect(engine.pause).toHaveBeenCalledTimes(1);
    const resumed = runner.resumeItem(a.id);
    expect(resumed.ok).toBe(true);
    expect(list.getItem(a.id).status).toBe('downloading');
    expect(engine.resume).toHaveBeenCalledTimes(1);
    expect(events.map((event) => event.type)).toEqual(['item:started', 'item:paused', 'item:resumed']);
  });

  it('resumes a paused item that is not active by starting it', () => {
    const { list, runner, engine } = createHarness();
    const a = list.add(makeRef(1)).item;
    list.update(a.id, { status: 'paused' });
    const result = runner.resumeItem(a.id);
    expect(result.ok).toBe(true);
    expect(list.getItem(a.id).status).toBe('downloading');
    expect(engine.start).toHaveBeenCalledTimes(1);
  });

  it('retries a failed item with retryFailed and rejects when busy', () => {
    const { list, runner, engine } = createHarness();
    const a = list.add(makeRef(1)).item;
    const b = list.add(makeRef(2)).item;
    list.update(a.id, { status: 'failed', error: 'partial', failed: 2, downloaded: 8, progress: 80 });
    runner.startItem(b.id);
    const busy = runner.retryItem(a.id);
    expect(busy.ok).toBe(false);
    expect(busy.reason).toBe('busy');
    runner.reportDone({ sizeMB: 1 });
    const retried = runner.retryItem(a.id);
    expect(retried.ok).toBe(true);
    expect(list.getItem(a.id).status).toBe('downloading');
    expect(list.getItem(a.id).error).toBe('');
    expect(list.getItem(a.id).failed).toBe(0);
    expect(list.getItem(a.id).progress).toBe(0);
    expect(engine.start.mock.calls[engine.start.mock.calls.length - 1][1]).toEqual({ retryFailed: true });
  });

  it('removes queued/done items but rejects removing the downloading item', () => {
    const { list, runner, events } = createHarness();
    const a = list.add(makeRef(1)).item;
    const b = list.add(makeRef(2)).item;
    runner.startItem(a.id);
    const rejected = runner.removeItem(a.id);
    expect(rejected.ok).toBe(false);
    expect(rejected.reason).toBe('active');
    expect(list.count()).toBe(2);
    const removed = runner.removeItem(b.id);
    expect(removed.ok).toBe(true);
    expect(list.count()).toBe(1);
    expect(events.some((event) => event.type === 'item:removed')).toBe(true);
  });

  it('removing a paused active item cancels the engine and starts the next queued item', () => {
    const { list, runner, engine } = createHarness();
    const a = list.add(makeRef(1)).item;
    const b = list.add(makeRef(2)).item;
    runner.startItem(a.id);
    runner.pauseItem(a.id);
    const removed = runner.removeItem(a.id);
    expect(removed.ok).toBe(true);
    expect(engine.cancel).toHaveBeenCalledTimes(1);
    expect(list.getItem(b.id).status).toBe('downloading');
  });

  it('pauseAll pauses the active item and resumeAll resumes it', () => {
    const { list, runner, engine, events } = createHarness();
    const a = list.add(makeRef(1)).item;
    const b = list.add(makeRef(2)).item;
    runner.startItem(a.id);
    runner.pauseAll();
    expect(list.getState().queuePaused).toBe(true);
    expect(list.getItem(a.id).status).toBe('paused');
    expect(engine.pause).toHaveBeenCalledTimes(1);
    runner.resumeAll();
    expect(list.getState().queuePaused).toBe(false);
    expect(list.getItem(a.id).status).toBe('downloading');
    expect(list.getItem(b.id).status).toBe('queued');
    expect(engine.resume).toHaveBeenCalledTimes(1);
    expect(events.some((event) => event.type === 'queue:paused')).toBe(true);
    expect(events.some((event) => event.type === 'queue:resumed')).toBe(true);
  });

  it('pauseAll blocks auto-start after a failure until resumeAll starts the next item', () => {
    const { list, runner, engine } = createHarness();
    const a = list.add(makeRef(1)).item;
    const b = list.add(makeRef(2)).item;
    runner.startItem(a.id);
    runner.pauseAll();
    runner.reportFailed('cancelled');
    expect(list.getItem(a.id).status).toBe('failed');
    expect(list.getItem(b.id).status).toBe('queued');
    expect(engine.start).toHaveBeenCalledTimes(1);
    runner.resumeAll();
    expect(list.getItem(b.id).status).toBe('downloading');
    expect(engine.start).toHaveBeenCalledTimes(2);
  });

  it('resumeAll starts the next queued item when nothing is active', () => {
    const { list, runner, engine } = createHarness();
    const a = list.add(makeRef(1)).item;
    list.setQueuePaused(true);
    runner.resumeAll();
    expect(list.getState().queuePaused).toBe(false);
    expect(list.getItem(a.id).status).toBe('downloading');
    expect(engine.start).toHaveBeenCalledTimes(1);
  });

  it('startAll resumes a paused active item or starts the next queued item', () => {
    const { list, runner, engine } = createHarness();
    const a = list.add(makeRef(1)).item;
    const b = list.add(makeRef(2)).item;
    runner.startItem(a.id);
    runner.pauseItem(a.id);
    runner.startAll();
    expect(list.getItem(a.id).status).toBe('downloading');
    expect(engine.resume).toHaveBeenCalledTimes(1);
    runner.reportDone({ sizeMB: 1 });
    expect(list.getItem(b.id).status).toBe('downloading');
    expect(engine.start).toHaveBeenCalledTimes(2);
  });

  it('reports progress with throttled writes and emits item:progress', () => {
    const { list, runner, events } = createHarness();
    const a = list.add(makeRef(1)).item;
    runner.startItem(a.id);
    const updateSpy = vi.spyOn(list, 'update');
    runner.reportProgress({ done: 4, failed: 1, total: 10, speed: '1.2 MB/s', sizeMB: 3.5 });
    expect(updateSpy).toHaveBeenCalledWith(a.id, expect.objectContaining({
      progress: 50,
      downloaded: 4,
      failed: 1,
      totalPages: 10,
      speed: '1.2 MB/s',
      sizeMB: 3.5,
    }), { immediate: false });
    expect(list.getItem(a.id).progress).toBe(50);
    expect(events.some((event) => event.type === 'item:progress')).toBe(true);
  });

  it('classifies progress-only patches so progress refreshes can be coalesced', () => {
    expect(isProgressPatch({
      progress: 50,
      downloaded: 4,
      failed: 1,
      totalPages: 10,
      selectedPages: 10,
      speed: '1.2 MB/s',
      sizeMB: 3.5,
    })).toBe(true);
    expect(isProgressPatch({
      progress: 0,
      downloaded: 0,
      failed: 0,
      totalPages: 27,
      selectedPages: 14,
      speed: '',
      sizeMB: 0,
      pages: 27,
    })).toBe(true);
    expect(isProgressPatch({ status: 'done', progress: 100, downloaded: 10, failed: 0, totalPages: 10 })).toBe(false);
    expect(isProgressPatch({ status: 'failed', error: 'network', speed: '' })).toBe(false);
    expect(isProgressPatch({ status: 'paused', speed: '' })).toBe(false);
    expect(isProgressPatch({ selectedPages: 14 })).toBe(false);
    expect(isProgressPatch({ pages: 27, totalPages: 27 })).toBe(false);
    expect(isProgressPatch({ options: { range: '1-2' } })).toBe(false);
    expect(isProgressPatch(null)).toBe(false);
    expect(isProgressPatch(undefined)).toBe(false);
  });

  it('emits a progress-only item:updated patch and item:progress for reportProgress', () => {
    const { list, runner } = createHarness();
    const a = list.add(makeRef(1)).item;
    runner.startItem(a.id);
    const listEvents = [];
    list.subscribe((event) => listEvents.push(event));
    runner.reportProgress({ done: 4, failed: 1, total: 10, speed: '1.2 MB/s', sizeMB: 3.5 });
    expect(listEvents).toHaveLength(1);
    expect(listEvents[0].type).toBe('item:updated');
    expect(isProgressPatch(listEvents[0].patch)).toBe(true);
    listEvents.length = 0;
    runner.reportDone({ sizeMB: 1 });
    expect(listEvents.some((event) => event.type === 'item:updated' && !isProgressPatch(event.patch))).toBe(true);
  });

  it('keeps the gallery totalPages when reporting progress for a ranged selection', () => {
    const { list, runner } = createHarness();
    const ref = Object.assign(makeRef(1), { pages: 27, options: { range: '7-20', excludedPages: [] } });
    const a = list.add(ref).item;
    list.update(a.id, { selectedPages: 14 });
    runner.startItem(a.id);
    runner.reportProgress({ done: 3, failed: 0, total: 14, speed: '1.2 MB/s', sizeMB: 2.5 });
    let item = list.getItem(a.id);
    expect(item.totalPages).toBe(27);
    expect(item.selectedPages).toBe(14);
    expect(item.downloaded).toBe(3);
    expect(item.progress).toBe(21);
    runner.reportDone({ sizeMB: 12.5 });
    item = list.getItem(a.id);
    expect(item.status).toBe('done');
    expect(item.totalPages).toBe(27);
    expect(item.selectedPages).toBe(14);
    expect(item.downloaded).toBe(14);

    const b = list.add(Object.assign(makeRef(2), { pages: 27, options: { range: '7-20', excludedPages: [] } })).item;
    list.update(b.id, { selectedPages: 14 });
    runner.startItem(b.id);
    runner.reportFailed('partial', { failed: 1, done: 13, total: 14 });
    const failed = list.getItem(b.id);
    expect(failed.totalPages).toBe(27);
    expect(failed.selectedPages).toBe(14);
    expect(failed.downloaded).toBe(13);
  });

  it('reportFailed normalizes unknown reasons and keeps partial counts', () => {
    const { list, runner } = createHarness();
    const a = list.add(makeRef(1)).item;
    runner.startItem(a.id);
    runner.reportFailed('partial', { failed: 3, done: 7, total: 10 });
    const item = list.getItem(a.id);
    expect(item.status).toBe('failed');
    expect(item.error).toBe('partial');
    expect(item.failed).toBe(3);
    expect(item.downloaded).toBe(7);
    expect(item.totalPages).toBe(10);

    const b = list.add(makeRef(2)).item;
    runner.startItem(b.id);
    runner.reportFailed('weird');
    expect(list.getItem(b.id).error).toBe('network');
  });

  it('clearDone removes done items and emits queue:cleared-done', () => {
    const { list, runner, events } = createHarness();
    const a = list.add(makeRef(1)).item;
    const b = list.add(makeRef(2)).item;
    list.update(a.id, { status: 'done' });
    list.update(b.id, { status: 'queued' });
    expect(list.getItem(b.id).status).toBe('queued');
    const removed = runner.clearDone();
    expect(removed).toBe(1);
    expect(list.count()).toBe(1);
    expect(events.some((event) => event.type === 'queue:cleared-done' && event.removed === 1)).toBe(true);
  });

  it('clearAll cancels the active download, clears the list, and ignores late reports', () => {
    const { list, runner, engine, events } = createHarness();
    const a = list.add(makeRef(1)).item;
    list.add(makeRef(2));
    runner.startItem(a.id);
    const removed = runner.clearAll();
    expect(removed).toBe(2);
    expect(engine.cancel).toHaveBeenCalledTimes(1);
    expect(list.count()).toBe(0);
    expect(list.getState().activeId).toBeNull();
    expect(events.some((event) => event.type === 'queue:cleared')).toBe(true);
    runner.reportFailed('cancelled');
    runner.reportDone({ sizeMB: 1 });
    expect(list.count()).toBe(0);
  });

  it('reports a failed start as a network failure and moves on', () => {
    const { list, engine, runner } = createHarness();
    engine.start.mockImplementationOnce(() => Promise.reject(new Error('context failed')));
    const a = list.add(makeRef(1)).item;
    const b = list.add(makeRef(2)).item;
    runner.startItem(a.id);
    return Promise.resolve().then(() => Promise.resolve()).then(() => {
      expect(list.getItem(a.id).status).toBe('failed');
      expect(list.getItem(a.id).error).toBe('network');
      expect(list.getItem(b.id).status).toBe('downloading');
    });
  });

  it('restarts a stale paused active item after reload when no live session exists', async () => {
    const { list, engine, runner, events, a, now } = await createReloadedHarness();
    const stale = list.getItem(a.id);
    expect(stale.status).toBe('paused');
    expect(list.getState().activeId).toBe(a.id);
    expect(stale.progress).toBe(50);
    expect(stale.downloaded).toBe(4);
    expect(stale.failed).toBe(1);
    expect(stale.speed).toBe('1.2 MB/s');

    const result = runner.resumeItem(a.id);
    expect(result.ok).toBe(true);
    expect(engine.resume).not.toHaveBeenCalled();
    expect(engine.start).toHaveBeenCalledTimes(1);
    expect(engine.start.mock.calls[0][0].id).toBe(a.id);
    expect(engine.start.mock.calls[0][1]).toEqual({ retryFailed: false });

    const restarted = list.getItem(a.id);
    expect(restarted.status).toBe('downloading');
    expect(restarted.progress).toBe(0);
    expect(restarted.downloaded).toBe(0);
    expect(restarted.failed).toBe(0);
    expect(restarted.error).toBe('');
    expect(restarted.speed).toBe('');
    expect(restarted.startedAt).toBe(now());
    expect(restarted.finishedAt).toBe(0);
    expect(restarted.options).toEqual(stale.options);
    expect(list.getState().activeId).toBe(a.id);
    expect(events.map((event) => event.type)).toEqual(['item:resumed']);
    expect(events[0].restarted).toBe(true);

    runner.reportProgress({ done: 10, failed: 0, total: 10, speed: '', sizeMB: 2 });
    runner.reportDone({ sizeMB: 2 });
    expect(list.getItem(a.id).status).toBe('done');
    expect(list.getItem(a.id).progress).toBe(100);
    expect(engine.start).toHaveBeenCalledTimes(1);
  });

  it('keeps the original page selection when restarting a stale paused active item', async () => {
    const { list, engine, runner, a } = await createReloadedHarness();
    list.update(a.id, { options: { range: '2-6', excludedPages: [3] }, selectedPages: 4, totalPages: 10 });
    const result = runner.resumeItem(a.id);
    expect(result.ok).toBe(true);
    expect(engine.start).toHaveBeenCalledTimes(1);
    const launched = engine.start.mock.calls[0][0];
    expect(launched.options).toEqual({ range: '2-6', numberImages: null, fileName: '', dirName: '', excludedPages: [3] });
    expect(launched.selectedPages).toBe(4);
    expect(list.getItem(a.id).selectedPages).toBe(4);
  });

  it('resumes a live paused session with engine.resume without restarting', () => {
    const { list, engine, runner, events } = createHarness();
    const a = list.add(makeRef(1)).item;
    runner.startItem(a.id);
    runner.reportProgress({ done: 4, failed: 1, total: 10, speed: '1.2 MB/s', sizeMB: 3.5 });
    runner.pauseItem(a.id);
    expect(list.getItem(a.id).status).toBe('paused');
    const resumed = runner.resumeItem(a.id);
    expect(resumed.ok).toBe(true);
    expect(engine.resume).toHaveBeenCalledTimes(1);
    expect(engine.start).toHaveBeenCalledTimes(1);
    const item = list.getItem(a.id);
    expect(item.status).toBe('downloading');
    expect(item.progress).toBe(50);
    expect(item.downloaded).toBe(4);
    expect(item.failed).toBe(1);
    expect(events.some((event) => event.type === 'item:resumed' && event.restarted !== true)).toBe(true);
  });

  it('resumeAll restarts a stale paused active item after reload', async () => {
    const { list, engine, runner, events, a } = await createReloadedHarness();
    list.setQueuePaused(true);
    runner.resumeAll();
    expect(list.getState().queuePaused).toBe(false);
    expect(engine.resume).not.toHaveBeenCalled();
    expect(engine.start).toHaveBeenCalledTimes(1);
    expect(engine.start.mock.calls[0][0].id).toBe(a.id);
    expect(engine.start.mock.calls[0][1]).toEqual({ retryFailed: false });
    const item = list.getItem(a.id);
    expect(item.status).toBe('downloading');
    expect(item.progress).toBe(0);
    expect(item.downloaded).toBe(0);
    expect(item.failed).toBe(0);
    expect(list.getState().activeId).toBe(a.id);
    expect(events.some((event) => event.type === 'item:resumed' && event.restarted === true)).toBe(true);
    expect(events.some((event) => event.type === 'queue:resumed')).toBe(true);
    runner.reportDone({ sizeMB: 2 });
    expect(list.getItem(a.id).status).toBe('done');
  });

  it('startAll restarts a stale paused active item after reload', async () => {
    const { list, engine, runner, a } = await createReloadedHarness();
    runner.startAll();
    expect(engine.resume).not.toHaveBeenCalled();
    expect(engine.start).toHaveBeenCalledTimes(1);
    expect(engine.start.mock.calls[0][0].id).toBe(a.id);
    expect(engine.start.mock.calls[0][1]).toEqual({ retryFailed: false });
    expect(list.getItem(a.id).status).toBe('downloading');
    expect(list.getItem(a.id).progress).toBe(0);
    expect(list.getState().activeId).toBe(a.id);
  });

  it('startItem restarts a stale paused active item after reload', async () => {
    const { list, engine, runner, a } = await createReloadedHarness();
    const result = runner.startItem(a.id);
    expect(result.ok).toBe(true);
    expect(engine.resume).not.toHaveBeenCalled();
    expect(engine.start).toHaveBeenCalledTimes(1);
    expect(list.getItem(a.id).status).toBe('downloading');
    expect(list.getItem(a.id).progress).toBe(0);
  });

  it('starting another item clears a stale paused active item after reload', async () => {
    const { list, engine, runner, a, b } = await createReloadedHarness({ queued: true });
    expect(list.getItem(a.id).status).toBe('paused');
    expect(list.getState().activeId).toBe(a.id);
    const result = runner.startItem(b.id);
    expect(result.ok).toBe(true);
    expect(engine.resume).not.toHaveBeenCalled();
    expect(engine.start).toHaveBeenCalledTimes(1);
    expect(engine.start.mock.calls[0][0].id).toBe(b.id);
    const cleared = list.getItem(a.id);
    expect(cleared.status).toBe('queued');
    expect(cleared.speed).toBe('');
    expect(list.getItem(b.id).status).toBe('downloading');
    expect(list.getState().activeId).toBe(b.id);
  });
});
