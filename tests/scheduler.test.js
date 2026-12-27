import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import vm from 'node:vm';
import { state, resetDownloadState } from '../src/core/state.js';
import { createPendingQueue, createScheduler } from '../src/core/download/scheduler.js';

function createNodeList() {
  const tr = document.createElement('tr');
  tr.className = 'ehD-pt-item';
  tr.innerHTML =
    '<td class="ehD-pt-name"></td>' +
    '<td class="ehD-pt-progress-outer"><progress class="ehD-pt-progress"></progress><span class="ehD-pt-progress-text"></span></td>' +
    '<td class="ehD-pt-status"><span class="ehD-pt-status-text"></span><span class="ehD-pt-abort"></span></td>';
  return {
    current: tr,
    fileName: tr.getElementsByTagName('td')[0],
    status: tr.getElementsByTagName('td')[2],
    statusText: tr.getElementsByClassName('ehD-pt-status-text')[0],
    progress: tr.getElementsByTagName('progress')[0],
    progressText: tr.getElementsByTagName('span')[0],
    abort: tr.getElementsByClassName('ehD-pt-abort')[0],
  };
}

function createHarness(overrides = {}) {
  const setting = {
    'thread-count': 2,
    'retry-count': 2,
    'delay-request': 0,
    'force-pause': false,
    'number-auto-retry': false,
    'auto-download-cancel': true,
    'number-separator': '：',
    'never-new-url': false,
    ...(overrides.setting || {}),
  };
  const deps = {
    getSetting: () => setting,
    getPageData: vi.fn(),
    fetchOriginalImage: vi.fn(),
    generateZip: vi.fn(),
    saveDownloaded: vi.fn(),
    insertCloseButton: vi.fn(),
    loadImageLimits: vi.fn(),
    updateTotalStatus: vi.fn(),
    pushDialog: vi.fn(),
    confirm: vi.fn(() => false),
    initProgressTable: vi.fn(),
    ...(overrides.deps || {}),
  };
  const scheduler = createScheduler(deps);
  return { scheduler, deps, setting };
}

function startDownload(totalCount, queue) {
  state.isDownloading = true;
  state.totalCount = totalCount;
  state.pendingQueue = queue || createPendingQueue(totalCount);
}

describe('queue scheduler', () => {
  beforeEach(() => {
    resetDownloadState();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('builds the initial pending queue in index order', () => {
    expect(createPendingQueue(3)).toEqual([
      { index: 0, mode: 'page' },
      { index: 1, mode: 'page' },
      { index: 2, mode: 'page' },
    ]);
    expect(createPendingQueue(0)).toEqual([]);
  });

  it('fills slots up to thread-count and backfills after completion', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 2 } });
    startDownload(3);
    scheduler.requestDownload();
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([0, 1]);
    expect(Array.from(state.inFlight).sort()).toEqual([0, 1]);
    expect(state.pendingQueue).toEqual([{ index: 2, mode: 'page' }]);

    scheduler.requestDownload();
    expect(deps.getPageData).toHaveBeenCalledTimes(2);

    state.inFlight.delete(0);
    state.results.set(0, new ArrayBuffer(4));
    state.downloadedCount = 1;
    scheduler.checkFailed();
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([0, 1, 2]);
    expect(Array.from(state.inFlight).sort()).toEqual([1, 2]);
    expect(state.pendingQueue).toEqual([]);
  });

  it('skips entries already downloaded, failed, or in flight', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 4 } });
    state.isDownloading = true;
    state.totalCount = 4;
    state.results.set(0, new ArrayBuffer(4));
    state.failed.add(1);
    state.inFlight.add(2);
    state.pendingQueue = createPendingQueue(4);
    scheduler.requestDownload();
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([3]);
    expect(Array.from(state.inFlight).sort()).toEqual([2, 3]);
  });

  it('starts direct image retries and never-new-url entries without page fetches', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 2, 'never-new-url': true } });
    state.isDownloading = true;
    state.totalCount = 2;
    state.pendingQueue = [
      { index: 0, mode: 'image' },
      { index: 1, mode: 'page' },
    ];
    state.imageList[1] = { imageURL: 'https://img.example/1.jpg' };
    scheduler.requestDownload();
    expect(deps.fetchOriginalImage.mock.calls.map((call) => call[0])).toEqual([0, 1]);
    expect(deps.getPageData).not.toHaveBeenCalled();
    expect(Array.from(state.inFlight).sort()).toEqual([0, 1]);
  });

  it('throttles delayed page requests with nextSlotTime and ignores stale timers', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-27T00:00:00Z'));
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 2, 'delay-request': 1 } });
    startDownload(2);
    const now = Date.now();
    scheduler.requestDownload();
    expect(deps.getPageData).not.toHaveBeenCalled();
    expect(state.nextSlotTime).toBe(now + 2000);

    await vi.advanceTimersByTimeAsync(999);
    expect(deps.getPageData).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([0]);
    expect(Array.from(state.inFlight)).toEqual([0]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([0, 1]);
    expect(Array.from(state.inFlight).sort()).toEqual([0, 1]);

    resetDownloadState();
    state.isDownloading = true;
    state.totalCount = 1;
    state.pendingQueue = createPendingQueue(1);
    scheduler.requestDownload();
    resetDownloadState();
    await vi.advanceTimersByTimeAsync(5000);
    expect(deps.getPageData).toHaveBeenCalledTimes(2);
  });

  it('requeues delayed entries when the timer fires while paused or over the limit', async () => {
    vi.useFakeTimers();
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1, 'delay-request': 1 } });
    startDownload(2);
    scheduler.requestDownload();
    state.isPausing = true;
    await vi.advanceTimersByTimeAsync(1000);
    expect(deps.getPageData).not.toHaveBeenCalled();
    expect(state.pendingQueue).toEqual([
      { index: 0, mode: 'page' },
      { index: 1, mode: 'page' },
    ]);
    expect(state.inFlight.size).toBe(0);
  });

  it('retries failed images by re-fetching the page for a fresh image URL', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1, 'retry-count': 2 } });
    startDownload(1, []);
    state.inFlight.add(0);
    state.retryCount[0] = 0;
    state.imageList[0] = { realIndex: 1, imageName: 'a.jpg' };
    const abort = vi.fn();
    state.fetchThread[0] = { abort };
    const nodeList = createNodeList();

    scheduler.failedFetching(0, nodeList, false);

    expect(abort).toHaveBeenCalledTimes(1);
    expect(state.retryCount[0]).toBe(1);
    expect(state.failedCount).toBe(0);
    expect(state.failed.size).toBe(0);
    expect(deps.getPageData).toHaveBeenCalledWith(0);
    expect(deps.fetchOriginalImage).not.toHaveBeenCalled();
    expect(state.pendingQueue).toEqual([]);
    expect(state.inFlight.has(0)).toBe(true);
  });

  it('retries failed images directly when never-new-url is enabled', () => {
    const { scheduler, deps } = createHarness({
      setting: { 'thread-count': 1, 'retry-count': 2, 'never-new-url': true },
    });
    startDownload(1, []);
    state.inFlight.add(0);
    state.retryCount[0] = 0;
    state.imageList[0] = { realIndex: 1, imageName: 'a.jpg', imageURL: 'https://img.example/a.jpg' };
    state.fetchThread[0] = { abort: vi.fn() };
    const nodeList = createNodeList();

    scheduler.failedFetching(0, nodeList, false);

    expect(state.retryCount[0]).toBe(1);
    expect(deps.fetchOriginalImage).toHaveBeenCalledWith(0);
    expect(deps.getPageData).not.toHaveBeenCalled();
    expect(state.inFlight.has(0)).toBe(true);
  });

  it('stops page re-fetch retries once retry-count is exhausted', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1, 'retry-count': 2, 'auto-download-cancel': false } });
    startDownload(1, []);
    state.inFlight.add(0);
    state.retryCount[0] = 0;
    state.imageList[0] = { realIndex: 1, imageName: 'a.jpg' };
    state.fetchThread[0] = { abort: vi.fn() };
    const nodeList = createNodeList();

    scheduler.failedFetching(0, nodeList, false);
    expect(state.retryCount[0]).toBe(1);
    expect(deps.getPageData).toHaveBeenCalledTimes(1);

    scheduler.failedFetching(0, nodeList, false);
    expect(state.retryCount[0]).toBe(2);
    expect(deps.getPageData).toHaveBeenCalledTimes(2);

    scheduler.failedFetching(0, nodeList, false);
    expect(state.retryCount[0]).toBe(2);
    expect(deps.getPageData).toHaveBeenCalledTimes(2);
    expect(state.failedCount).toBe(1);
    expect(state.failed.has(0)).toBe(true);
    expect(deps.insertCloseButton).toHaveBeenCalledTimes(1);
  });

  it('releases the slot and requeues a page fetch when retrying while paused', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1, 'retry-count': 2, 'force-pause': false } });
    startDownload(1, []);
    state.isPausing = true;
    state.inFlight.add(0);
    state.retryCount[0] = 0;
    state.imageList[0] = { realIndex: 1, imageName: 'a.jpg' };
    state.fetchThread[0] = { abort: vi.fn() };
    const nodeList = createNodeList();

    scheduler.failedFetching(0, nodeList, false);

    expect(state.retryCount[0]).toBe(1);
    expect(state.inFlight.size).toBe(0);
    expect(state.pendingQueue).toEqual([{ index: 0, mode: 'page' }]);
    expect(deps.fetchOriginalImage).not.toHaveBeenCalled();
    expect(deps.updateTotalStatus).toHaveBeenCalled();
  });

  it('counts final failures and ignores forced failures when retries are exhausted', () => {
    const { scheduler, deps } = createHarness({
      setting: { 'thread-count': 1, 'retry-count': 1, 'auto-download-cancel': false },
    });
    startDownload(1, []);
    state.inFlight.add(0);
    state.retryCount[0] = 1;
    state.imageList[0] = { realIndex: 1, imageName: 'a.jpg', imageFinalURL: 'https://old.example/a.jpg' };
    state.fetchThread[0] = { abort: vi.fn() };
    const nodeList = createNodeList();

    scheduler.failedFetching(0, nodeList, false);

    expect(state.failedCount).toBe(1);
    expect(state.failed.has(0)).toBe(true);
    expect(state.inFlight.size).toBe(0);
    expect(state.imageList[0].imageFinalURL).toBeNull();
    expect(nodeList.current.className).toBe('ehD-pt-item ehD-pt-failed');
    expect(deps.pushDialog).toHaveBeenCalledWith(expect.stringContaining('失败页：1'));
    expect(deps.insertCloseButton).toHaveBeenCalledTimes(1);
    expect(deps.saveDownloaded).not.toHaveBeenCalled();
    expect(state.isDownloading).toBe(false);
    expect(deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('treats forced failures as final even when retries remain', () => {
    const { scheduler, deps } = createHarness({
      setting: { 'thread-count': 1, 'retry-count': 3, 'auto-download-cancel': false },
    });
    startDownload(1, []);
    state.inFlight.add(0);
    state.retryCount[0] = 0;
    state.imageList[0] = { realIndex: 1, imageName: 'a.jpg' };
    state.fetchThread[0] = { abort: vi.fn() };
    const nodeList = createNodeList();

    scheduler.failedFetching(0, nodeList, true);

    expect(state.failedCount).toBe(1);
    expect(state.failed.has(0)).toBe(true);
    expect(state.retryCount[0]).toBe(0);
    expect(deps.fetchOriginalImage).not.toHaveBeenCalled();
    expect(deps.insertCloseButton).toHaveBeenCalledTimes(1);
    expect(state.isDownloading).toBe(false);
  });

  it('ignores failedFetching for inactive, paused-force, completed, or non-inflight slots', () => {
    const { scheduler, deps } = createHarness({ setting: { 'force-pause': true } });
    const nodeList = createNodeList();
    scheduler.failedFetching(0, nodeList, false);
    expect(deps.updateTotalStatus).not.toHaveBeenCalled();

    startDownload(1, []);
    state.isPausing = true;
    state.inFlight.add(0);
    scheduler.failedFetching(0, nodeList, false);
    expect(state.retryCount[0]).toBeUndefined();

    state.isPausing = false;
    state.results.set(0, new ArrayBuffer(4));
    scheduler.failedFetching(0, nodeList, false);
    expect(state.retryCount[0]).toBeUndefined();
  });

  it('waits for in-flight work before handling partial failures', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1 } });
    state.isDownloading = true;
    state.totalCount = 2;
    state.downloadedCount = 1;
    state.failedCount = 1;
    state.results.set(0, new ArrayBuffer(4));
    state.failed.add(1);
    state.inFlight.add(1);
    scheduler.checkFailed();
    expect(deps.pushDialog).not.toHaveBeenCalled();
    expect(deps.saveDownloaded).not.toHaveBeenCalled();
    expect(deps.insertCloseButton).not.toHaveBeenCalled();
  });

  it('saves downloaded images on partial failure when auto-download-cancel is enabled', () => {
    const { scheduler, deps } = createHarness({
      setting: { 'thread-count': 1, 'auto-download-cancel': true },
    });
    state.isDownloading = true;
    state.totalCount = 2;
    state.downloadedCount = 1;
    state.failedCount = 1;
    state.results.set(0, new ArrayBuffer(4));
    state.failed.add(1);
    scheduler.checkFailed();
    expect(deps.pushDialog).toHaveBeenCalledWith(expect.stringContaining('失败页：2'));
    expect(deps.saveDownloaded).toHaveBeenCalledTimes(1);
    expect(deps.insertCloseButton).not.toHaveBeenCalled();
    expect(state.isDownloading).toBe(false);
    expect(deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('retries all failed pages when number-auto-retry is enabled', () => {
    const { scheduler, deps } = createHarness({
      setting: { 'thread-count': 2, 'number-auto-retry': true },
    });
    state.isDownloading = true;
    state.totalCount = 3;
    state.downloadedCount = 1;
    state.failedCount = 2;
    state.results.set(0, new ArrayBuffer(4));
    state.failed.add(2);
    state.failed.add(1);
    state.retryCount = [1, 2, 3];
    scheduler.checkFailed();
    expect(deps.initProgressTable).toHaveBeenCalledTimes(1);
    expect(state.failedCount).toBe(0);
    expect(state.failed.size).toBe(0);
    expect(state.retryCount[1]).toBe(0);
    expect(state.retryCount[2]).toBe(0);
    expect(state.retryCount[0]).toBe(1);
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([1, 2]);
    expect(Array.from(state.inFlight).sort()).toEqual([1, 2]);
  });

  it('renames images, adds them to the zip, and triggers generateZip when all pages succeed', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 2, 'number-separator': '：' } });
    state.isDownloading = true;
    state.totalCount = 2;
    state.downloadedCount = 2;
    state.failedCount = 0;
    state.dirName = 'dir';
    state.imageList = [
      { realIndex: 1, imageName: '001.jpg', _imageName: '001.jpg' },
      { realIndex: 2, imageName: '001.jpg', _imageName: '001.jpg' },
    ];
    state.results.set(0, new ArrayBuffer(4));
    state.results.set(1, new ArrayBuffer(4));
    scheduler.checkFailed();
    expect(state.imageList[0].imageName).toBe('001.jpg');
    expect(state.imageList[1].imageName).toBe('001 (2).jpg');
    expect(state.zip.file('dir/001.jpg')).not.toBeNull();
    expect(state.zip.file('dir/001 (2).jpg')).not.toBeNull();
    expect(state.results.size).toBe(0);
    expect(deps.generateZip).toHaveBeenCalledTimes(1);
    expect(state.isDownloading).toBe(false);
    expect(deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('normalizes cross-realm ArrayBuffers before adding them to the zip', async () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1 } });
    const crossBuffer = vm.runInNewContext('new ArrayBuffer(4)');
    new Uint8Array(crossBuffer).set([1, 2, 3, 4]);
    state.isDownloading = true;
    state.totalCount = 1;
    state.downloadedCount = 1;
    state.failedCount = 0;
    state.dirName = 'dir';
    state.imageList = [{ realIndex: 1, imageName: '001.jpg', _imageName: '001.jpg' }];
    state.results.set(0, crossBuffer);
    scheduler.checkFailed();
    expect(deps.generateZip).toHaveBeenCalledTimes(1);
    const entry = state.zip.file('dir/001.jpg');
    expect(entry).not.toBeNull();
    expect(Array.from(await entry.async('uint8array'))).toEqual([1, 2, 3, 4]);
  });

  it('treats missing or unsupported results as failed instead of adding empty zip entries', () => {
    const row = createNodeList();
    const { scheduler, deps } = createHarness({
      setting: { 'thread-count': 2, 'auto-download-cancel': true },
      deps: { getProgressRow: (index) => (index === 1 ? row : null) },
    });
    state.isDownloading = true;
    state.totalCount = 2;
    state.downloadedCount = 2;
    state.failedCount = 0;
    state.dirName = 'dir';
    state.imageList = [
      { realIndex: 1, imageName: '001.jpg', _imageName: '001.jpg' },
      { realIndex: 2, imageName: '002.jpg', _imageName: '002.jpg' },
    ];
    state.results.set(0, new ArrayBuffer(4));
    state.results.set(1, { not: 'supported' });
    scheduler.checkFailed();
    expect(state.failed.has(1)).toBe(true);
    expect(state.failedCount).toBe(1);
    expect(state.downloadedCount).toBe(1);
    expect(state.results.has(1)).toBe(false);
    expect(state.results.has(0)).toBe(true);
    expect(row.current.className).toBe('ehD-pt-item ehD-pt-failed');
    expect(row.statusText.textContent).toBe('失败！(数据缺失)');
    expect(deps.pushDialog).toHaveBeenCalledWith(expect.stringContaining('失败页：2'));
    expect(deps.saveDownloaded).toHaveBeenCalledTimes(1);
    expect(deps.generateZip).not.toHaveBeenCalled();
    expect(state.zip.file('dir/001.jpg')).toBeNull();
    expect(state.zip.file('dir/002.jpg')).toBeNull();
    expect(state.isDownloading).toBe(false);
    expect(deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('retries missing-data indices when number-auto-retry is enabled', () => {
    const { scheduler, deps } = createHarness({
      setting: { 'thread-count': 2, 'number-auto-retry': true },
    });
    state.isDownloading = true;
    state.totalCount = 2;
    state.downloadedCount = 2;
    state.failedCount = 0;
    state.dirName = 'dir';
    state.imageList = [
      { realIndex: 1, imageName: '001.jpg', _imageName: '001.jpg' },
      { realIndex: 2, imageName: '002.jpg', _imageName: '002.jpg' },
    ];
    state.results.set(0, new ArrayBuffer(4));
    state.results.set(1, undefined);
    state.retryCount = [1, 2];
    scheduler.checkFailed();
    expect(deps.initProgressTable).toHaveBeenCalledTimes(1);
    expect(state.failed.size).toBe(0);
    expect(state.failedCount).toBe(0);
    expect(state.downloadedCount).toBe(1);
    expect(state.retryCount[1]).toBe(0);
    expect(state.retryCount[0]).toBe(1);
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([1]);
    expect(Array.from(state.inFlight)).toEqual([1]);
    expect(deps.generateZip).not.toHaveBeenCalled();
    expect(state.zip.file('dir/001.jpg')).toBeNull();
    expect(state.zip.file('dir/002.jpg')).toBeNull();
  });
});
