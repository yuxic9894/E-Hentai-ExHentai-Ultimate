import { describe, it, expect, vi, beforeEach } from 'vitest';
import vm from 'node:vm';
import { state, resetDownloadState } from '../src/core/state.js';
import { createPendingQueue, createScheduler } from '../src/core/download/scheduler.js';

function createNodeList() {
  return {
    current: { className: 'ehD-page-row' },
    fileName: { textContent: '' },
    status: { textContent: '' },
    statusText: { textContent: '' },
    progress: { value: 0 },
    progressText: { textContent: '' },
    abort: { textContent: '强制中止' },
  };
}

function createHarness(overrides = {}) {
  const setting = {
    'thread-count': 2,
    'retry-count': 2,
    'number-separator': '：',
    ...(overrides.setting || {}),
  };
  const log = overrides.log || vi.fn();
  const deps = {
    getSetting: () => setting,
    log,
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
  return { scheduler, deps, setting, log };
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

  it('starts direct image retries without page fetches', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 2 } });
    state.isDownloading = true;
    state.totalCount = 2;
    state.pendingQueue = [
      { index: 0, mode: 'image' },
      { index: 1, mode: 'page' },
    ];
    scheduler.requestDownload();
    expect(deps.fetchOriginalImage.mock.calls.map((call) => call[0])).toEqual([0]);
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([1]);
    expect(Array.from(state.inFlight).sort()).toEqual([0, 1]);
  });

  it('retries failed images by re-fetching the page for a fresh image URL', () => {
    const { scheduler, deps, log } = createHarness({ setting: { 'thread-count': 1, 'retry-count': 2 } });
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
    expect(log).toHaveBeenCalledWith('log.page.retry', { page: 1, current: 1, max: 2 }, 'warn');
  });

  it('stops page re-fetch retries once retry-count is exhausted', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1, 'retry-count': 2 } });
    startDownload(1, []);
    state.autoRetryRounds = 1;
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
    expect(deps.insertCloseButton).not.toHaveBeenCalled();
  });

  it('releases the slot and requeues a page fetch when retrying while paused', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1, 'retry-count': 2 } });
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

  it('auto-retries failed pages once, then saves downloaded images and stops', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1, 'retry-count': 1 } });
    state.isDownloading = true;
    state.totalCount = 2;
    state.downloadedCount = 1;
    state.failedCount = 1;
    state.results.set(0, new ArrayBuffer(4));
    state.failed.add(1);
    state.retryCount = [0, 1];
    state.imageList = [
      { realIndex: 1, imageName: '001.jpg' },
      { realIndex: 2, imageName: '002.jpg' },
    ];

    scheduler.checkFailed();
    expect(state.autoRetryRounds).toBe(1);
    expect(deps.initProgressTable).toHaveBeenCalledTimes(1);
    expect(state.failedCount).toBe(0);
    expect(state.failed.size).toBe(0);
    expect(state.retryCount[1]).toBe(0);
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([1]);

    state.inFlight.clear();
    state.failedCount = 1;
    state.failed.add(1);
    state.downloadedCount = 1;
    scheduler.checkFailed();
    expect(deps.pushDialog).toHaveBeenCalledWith(expect.stringContaining('失败页：2'));
    expect(deps.saveDownloaded).toHaveBeenCalledTimes(1);
    expect(state.isDownloading).toBe(false);
    expect(deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('counts final failures and ignores forced failures when retries are exhausted', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1, 'retry-count': 1 } });
    startDownload(1, []);
    state.autoRetryRounds = 1;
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
    expect(nodeList.current.className).toBe('ehD-page-row ehD-pt-failed');
    expect(deps.pushDialog).toHaveBeenCalledWith(expect.stringContaining('失败页：1'));
    expect(deps.saveDownloaded).toHaveBeenCalledTimes(1);
    expect(state.isDownloading).toBe(false);
    expect(deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('treats forced failures as final even when retries remain', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1, 'retry-count': 3 } });
    startDownload(1, []);
    state.autoRetryRounds = 1;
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
    expect(deps.saveDownloaded).toHaveBeenCalledTimes(1);
    expect(state.isDownloading).toBe(false);
  });

  it('ignores failedFetching for inactive, completed, or non-inflight slots', () => {
    const { scheduler, deps } = createHarness();
    const nodeList = createNodeList();
    scheduler.failedFetching(0, nodeList, false);
    expect(deps.updateTotalStatus).not.toHaveBeenCalled();

    startDownload(1, []);
    state.isPausing = true;
    state.inFlight.add(0);
    scheduler.failedFetching(0, nodeList, false);
    expect(state.retryCount[0]).toBe(1);
    expect(state.pendingQueue).toEqual([{ index: 0, mode: 'page' }]);

    state.isPausing = false;
    state.inFlight.add(0);
    state.results.set(0, new ArrayBuffer(4));
    scheduler.failedFetching(0, nodeList, false);
    expect(state.retryCount[0]).toBe(1);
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
  });

  it('renames images, validates results, and triggers generateZip when all pages succeed', () => {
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
    expect(state.results.size).toBe(2);
    expect(state.savedPages.size).toBe(0);
    expect(deps.generateZip).toHaveBeenCalledTimes(1);
    expect(state.isDownloading).toBe(false);
    expect(deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('accepts pages already released into saved zip parts when all pages succeed', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1 } });
    state.isDownloading = true;
    state.totalCount = 2;
    state.downloadedCount = 2;
    state.failedCount = 0;
    state.dirName = 'dir';
    state.imageList = [
      { realIndex: 1, imageName: '001.jpg', _imageName: '001.jpg' },
      { realIndex: 2, imageName: '002.jpg', _imageName: '002.jpg' },
    ];
    state.savedPages.add(0);
    state.savedPages.add(1);
    scheduler.checkFailed();
    expect(state.failed.size).toBe(0);
    expect(deps.saveDownloaded).not.toHaveBeenCalled();
    expect(deps.generateZip).toHaveBeenCalledTimes(1);
    expect(state.isDownloading).toBe(false);
  });

  it('does not list pages saved in closed zip parts as failed pages', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1, 'retry-count': 1 } });
    state.isDownloading = true;
    state.autoRetryRounds = 1;
    state.totalCount = 2;
    state.downloadedCount = 2;
    state.failedCount = 1;
    state.savedPages.add(0);
    state.failed.add(1);
    scheduler.checkFailed();
    expect(deps.pushDialog).toHaveBeenCalledWith(expect.stringContaining('失败页：2'));
    expect(deps.pushDialog).toHaveBeenCalledWith(expect.not.stringContaining('失败页：1,'));
    expect(deps.saveDownloaded).toHaveBeenCalledTimes(1);
  });

  it('assembles the legacy JSZip archive when File System Access streaming is active', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 2, 'number-separator': '：' } });
    state.isDownloading = true;
    state.zipLegacy = true;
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
    expect(state.zip.file('dir/001.jpg')).not.toBeNull();
    expect(state.zip.file('dir/001 (2).jpg')).not.toBeNull();
    expect(state.results.size).toBe(0);
    expect(deps.generateZip).toHaveBeenCalledTimes(1);
    expect(state.isDownloading).toBe(false);
    expect(deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('normalizes cross-realm ArrayBuffers before adding them to the legacy zip', async () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1 } });
    const crossBuffer = vm.runInNewContext('new ArrayBuffer(4)');
    new Uint8Array(crossBuffer).set([1, 2, 3, 4]);
    state.isDownloading = true;
    state.zipLegacy = true;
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
      setting: { 'thread-count': 2 },
      deps: { getProgressRow: (index) => (index === 1 ? row : null) },
    });
    state.isDownloading = true;
    state.autoRetryRounds = 1;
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
    expect(row.current.className).toBe('ehD-page-row ehD-pt-failed');
    expect(row.statusText.textContent).toBe('失败！(数据缺失)');
    expect(deps.pushDialog).toHaveBeenCalledWith(expect.stringContaining('失败页：2'));
    expect(deps.saveDownloaded).toHaveBeenCalledTimes(1);
    expect(deps.generateZip).not.toHaveBeenCalled();
    expect(state.zip.file('dir/001.jpg')).toBeNull();
    expect(state.zip.file('dir/002.jpg')).toBeNull();
    expect(state.isDownloading).toBe(false);
    expect(deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('retries missing-data indices once automatically', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 2 } });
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

  it('keeps user-aborted pages failed and waits for manual retry instead of auto-retrying or ending the session', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1, 'retry-count': 3 } });
    state.isDownloading = true;
    state.totalCount = 1;
    state.downloadedCount = 0;
    state.failedCount = 1;
    state.failed.add(0);
    state.userAborted.add(0);
    state.retryCount = [0];
    state.pageStates = [{ state: 'failed', progress: 0, name: '001.jpg', realIndex: 1, retry: 0, error: '失败！(用户中止)' }];

    scheduler.checkFailed();

    expect(state.autoRetryRounds).toBe(0);
    expect(state.failedCount).toBe(1);
    expect(state.failed.has(0)).toBe(true);
    expect(state.userAborted.has(0)).toBe(true);
    expect(state.isDownloading).toBe(true);
    expect(deps.getPageData).not.toHaveBeenCalled();
    expect(deps.pushDialog).not.toHaveBeenCalled();
    expect(deps.saveDownloaded).not.toHaveBeenCalled();
    expect(deps.loadImageLimits).not.toHaveBeenCalled();
    expect(deps.updateTotalStatus).toHaveBeenCalled();
  });

  it('auto-retries only network-failed pages while preserving user-aborted failures', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 2, 'retry-count': 1 } });
    state.isDownloading = true;
    state.totalCount = 3;
    state.downloadedCount = 1;
    state.failedCount = 2;
    state.results.set(0, new ArrayBuffer(4));
    state.failed.add(1);
    state.failed.add(2);
    state.userAborted.add(1);
    state.retryCount = [0, 2, 3];
    state.pageStates = [
      { state: 'done', progress: 1, name: '001.jpg', realIndex: 1 },
      { state: 'failed', progress: 0, name: '002.jpg', realIndex: 2, retry: 0, error: '失败！(用户中止)' },
      { state: 'failed', progress: 0, name: '003.jpg', realIndex: 3, retry: 0, error: '失败！(网络错误)' },
    ];

    scheduler.checkFailed();

    expect(state.autoRetryRounds).toBe(1);
    expect(state.failedCount).toBe(1);
    expect(Array.from(state.failed)).toEqual([1]);
    expect(state.userAborted.has(1)).toBe(true);
    expect(state.userAborted.has(2)).toBe(false);
    expect(state.retryCount[1]).toBe(2);
    expect(state.retryCount[2]).toBe(0);
    expect(deps.initProgressTable).not.toHaveBeenCalled();
    expect(state.pageStates[0].state).toBe('done');
    expect(state.pageStates[1].state).toBe('failed');
    expect(state.pageStates[1].error).toBe('失败！(用户中止)');
    expect(state.pageStates[2].state).toBe('waiting');
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([2]);
    expect(Array.from(state.inFlight)).toEqual([2]);
    expect(deps.saveDownloaded).not.toHaveBeenCalled();
  });

  it('finishes with partial failure once only non-aborted retry rounds are exhausted', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 2, 'retry-count': 1 } });
    state.isDownloading = true;
    state.autoRetryRounds = 1;
    state.totalCount = 2;
    state.downloadedCount = 0;
    state.failedCount = 2;
    state.failed.add(0);
    state.failed.add(1);
    state.userAborted.add(0);
    state.retryCount = [1, 2];

    scheduler.checkFailed();

    expect(deps.pushDialog).toHaveBeenCalledWith(expect.stringContaining('失败页：1,2'));
    expect(deps.saveDownloaded).toHaveBeenCalledTimes(1);
    expect(state.isDownloading).toBe(false);
    expect(deps.loadImageLimits).toHaveBeenCalledWith(true);
  });

  it('ignores non-forced failures for user-aborted pages', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 1, 'retry-count': 3 } });
    startDownload(1, []);
    state.inFlight.add(0);
    state.userAborted.add(0);
    state.retryCount[0] = 0;
    state.imageList[0] = { realIndex: 1, imageName: 'a.jpg' };
    state.fetchThread[0] = { abort: vi.fn() };

    scheduler.failedFetching(0, createNodeList(), false);

    expect(state.retryCount[0]).toBe(0);
    expect(state.failedCount).toBe(0);
    expect(deps.getPageData).not.toHaveBeenCalled();
    expect(deps.saveDownloaded).not.toHaveBeenCalled();
  });

  it('retryFailedPages resets the auto-retry round and requeues failed indices', () => {
    const { scheduler, deps } = createHarness({ setting: { 'thread-count': 2 } });
    state.isDownloading = true;
    state.totalCount = 3;
    state.downloadedCount = 1;
    state.failedCount = 2;
    state.autoRetryRounds = 1;
    state.autoRetried.add(1);
    state.results.set(0, new ArrayBuffer(4));
    state.failed.add(1);
    state.failed.add(2);
    state.userAborted.add(1);
    state.retryCount = [0, 2, 3];
    scheduler.retryFailedPages();
    expect(state.autoRetryRounds).toBe(0);
    expect(state.autoRetried.size).toBe(0);
    expect(state.failedCount).toBe(0);
    expect(state.failed.size).toBe(0);
    expect(state.userAborted.size).toBe(0);
    expect(state.retryCount[1]).toBe(0);
    expect(state.retryCount[2]).toBe(0);
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([1, 2]);
    expect(Array.from(state.inFlight).sort()).toEqual([1, 2]);
  });

  it('auto-retries a blocking failed page early and skips it once the auto-retry is exhausted', () => {
    let blocking = 0;
    const skipPage = vi.fn(() => {
      blocking = 1;
      return true;
    });
    const { scheduler, deps } = createHarness({
      setting: { 'thread-count': 1, 'retry-count': 1 },
      deps: {
        getBlockingIndex: () => (blocking === 0 && state.failed.has(0) ? 0 : -1),
        skipPage,
      },
    });
    startDownload(1, []);
    state.inFlight.add(0);
    state.retryCount[0] = 0;
    state.imageList[0] = { realIndex: 1, imageName: '001.jpg' };
    state.fetchThread[0] = { abort: vi.fn() };
    const nodeList = createNodeList();

    scheduler.failedFetching(0, nodeList, false);
    expect(state.retryCount[0]).toBe(1);
    expect(state.autoRetried.size).toBe(0);
    expect(state.failed.has(0)).toBe(false);

    scheduler.failedFetching(0, nodeList, false);
    expect(state.autoRetried.has(0)).toBe(true);
    expect(state.failed.has(0)).toBe(false);
    expect(state.failedCount).toBe(0);
    expect(state.autoRetryRounds).toBe(0);
    expect(state.retryCount[0]).toBe(0);
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([0, 0]);
    expect(skipPage).not.toHaveBeenCalled();

    scheduler.failedFetching(0, nodeList, false);
    scheduler.failedFetching(0, nodeList, false);
    expect(skipPage).toHaveBeenCalledWith(0);
    expect(state.failed.has(0)).toBe(true);
    expect(state.failedCount).toBe(1);
    expect(deps.saveDownloaded).toHaveBeenCalledTimes(1);
    expect(state.isDownloading).toBe(false);
  });

  it('skips a user-aborted blocking page without auto-retrying it', () => {
    let blocking = 0;
    const skipPage = vi.fn(() => {
      blocking = 1;
      return true;
    });
    const { scheduler, deps } = createHarness({
      setting: { 'thread-count': 1, 'retry-count': 3 },
      deps: {
        getBlockingIndex: () => (blocking === 0 && state.failed.has(0) ? 0 : -1),
        skipPage,
      },
    });
    startDownload(1, []);
    state.inFlight.add(0);
    state.userAborted.add(0);
    state.retryCount[0] = 0;
    state.imageList[0] = { realIndex: 1, imageName: '001.jpg' };
    state.fetchThread[0] = { abort: vi.fn() };
    const nodeList = createNodeList();

    scheduler.failedFetching(0, nodeList, true);

    expect(skipPage).toHaveBeenCalledWith(0);
    expect(state.autoRetried.size).toBe(0);
    expect(state.failed.has(0)).toBe(true);
    expect(state.failedCount).toBe(1);
    expect(deps.getPageData).not.toHaveBeenCalled();
    expect(deps.saveDownloaded).not.toHaveBeenCalled();
    expect(state.isDownloading).toBe(true);
  });

  it('holds queued pages under backpressure while still allowing the blocking index', () => {
    const seen = [];
    const { scheduler, deps } = createHarness({
      setting: { 'thread-count': 2 },
      deps: {
        isBackpressured: (index) => {
          seen.push(index);
          return index > 0;
        },
      },
    });
    startDownload(3);
    scheduler.requestDownload();
    expect(seen).toEqual([0, 1]);
    expect(deps.getPageData.mock.calls.map((call) => call[0])).toEqual([0]);
    expect(Array.from(state.inFlight)).toEqual([0]);
    expect(state.pendingQueue).toEqual([
      { index: 1, mode: 'page' },
      { index: 2, mode: 'page' },
    ]);
  });

  it('validates streaming pages through the collector check instead of marker results', () => {
    const row = createNodeList();
    const { scheduler, deps } = createHarness({
      setting: { 'thread-count': 2 },
      deps: {
        hasZipPage: (index) => index === 0,
        getProgressRow: (index) => (index === 1 ? row : null),
      },
    });
    state.isDownloading = true;
    state.autoRetryRounds = 1;
    state.totalCount = 2;
    state.downloadedCount = 2;
    state.failedCount = 0;
    state.dirName = 'dir';
    state.imageList = [
      { realIndex: 1, imageName: '001.jpg', _imageName: '001.jpg' },
      { realIndex: 2, imageName: '002.jpg', _imageName: '002.jpg' },
    ];
    state.results.set(0, true);
    state.results.set(1, true);
    scheduler.checkFailed();
    expect(state.failed.has(1)).toBe(true);
    expect(state.results.has(1)).toBe(false);
    expect(state.results.has(0)).toBe(true);
    expect(row.statusText.textContent).toBe('失败！(数据缺失)');
    expect(deps.saveDownloaded).toHaveBeenCalledTimes(1);
    expect(deps.generateZip).not.toHaveBeenCalled();
  });
});
