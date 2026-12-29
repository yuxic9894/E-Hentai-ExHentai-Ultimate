import { describe, it, expect, beforeEach } from 'vitest';
import { state, resetDownloadState, isActive, isPageDone } from '../src/core/state.js';

describe('download state', () => {
  beforeEach(() => {
    state.limitsTimer = null;
    state.limitsLoading = false;
    state.limitsRequestHandle = null;
    state.resolutionSettingCache = null;
    state.resolutionLoading = false;
    state.sharedTextDecoder = null;
    state.cachedFileSize = null;
    state.pendingSaveHandlePromise = null;
    state.emptyAudio = null;
    state.serializedRequestPatched = false;
    state.visibleState = true;
    state.needNumberImages = false;
    state.needTitleStatus = false;
    state.pretitle = 'Gallery';
    state.isTor = false;
    resetDownloadState();
  });

  it('derives status from the download flags', () => {
    expect(state.status).toBe('idle');
    expect(isActive()).toBe(false);

    state.isDownloading = true;
    expect(state.status).toBe('downloading');
    expect(isActive()).toBe(true);

    state.isPausing = true;
    expect(state.status).toBe('pausing');
    expect(isActive()).toBe(true);

    state.isSaving = true;
    expect(state.status).toBe('saving');

    state.isDownloading = false;
    state.isPausing = false;
    state.isSaving = false;
    expect(state.status).toBe('idle');
  });

  it('resets all download fields and increments the generation token', () => {
    const previousId = state.downloadId;
    state.isDownloading = true;
    state.isPausing = true;
    state.isSaving = true;
    state.results.set(0, new ArrayBuffer(4));
    state.savedPages.add(1);
    state.zipLegacy = true;
    state.inFlight.add(0);
    state.retryCount = [2];
    state.failed.add(1);
    state.imageList = [{ imageName: 'a.jpg' }];
    state.pageURLs = ['https://e-hentai.org/s/a/1-1'];
    state.pagesRange = [1];
    state.totalCount = 2;
    state.downloadedCount = 1;
    state.failedCount = 1;
    state.dirName = 'dir';
    state.fileName = 'file';
    state.infoStr = 'info';
    state.progressTable = document.createElement('table');
    state.fetchThread = [{ abort() {} }];
    state.fetchPagesHandle = { abort() {} };
    state.getAllPagesURLFin = true;
    state.pendingQueue = [{ index: 0, mode: 'page' }];
    state.nextSlotTime = 12345;

    resetDownloadState();

    expect(state.downloadId).toBe(previousId + 1);
    expect(state.status).toBe('idle');
    expect(state.isDownloading).toBe(false);
    expect(state.isPausing).toBe(false);
    expect(state.isSaving).toBe(false);
    expect(state.results.size).toBe(0);
    expect(state.savedPages.size).toBe(0);
    expect(state.zipLegacy).toBe(false);
    expect(state.inFlight.size).toBe(0);
    expect(state.retryCount).toEqual([]);
    expect(state.failed.size).toBe(0);
    expect(state.imageList).toEqual([]);
    expect(state.pageURLs).toEqual([]);
    expect(state.pagesRange).toEqual([]);
    expect(state.totalCount).toBe(0);
    expect(state.downloadedCount).toBe(0);
    expect(state.failedCount).toBe(0);
    expect(state.dirName).toBe('');
    expect(state.fileName).toBe('');
    expect(state.infoStr).toBe('');
    expect(state.zip).not.toBeNull();
    expect(typeof state.zip.file).toBe('function');
    expect(state.progressTable).toBeNull();
    expect(state.fetchThread).toEqual([]);
    expect(state.fetchPagesHandle).toBeNull();
    expect(state.getAllPagesURLFin).toBe(false);
    expect(state.pendingQueue).toEqual([]);
    expect(state.nextSlotTime).toBe(0);
  });

  it('tracks downloaded pages across results and saved zip parts', () => {
    expect(isPageDone(0)).toBe(false);
    state.results.set(0, new ArrayBuffer(1));
    expect(isPageDone(0)).toBe(true);
    state.results.delete(0);
    expect(isPageDone(0)).toBe(false);
    state.savedPages.add(0);
    expect(isPageDone(0)).toBe(true);
    state.savedPages.delete(0);
    expect(isPageDone(0)).toBe(false);
  });

  it('preserves app-level state across download resets', () => {
    const timer = setInterval(() => {}, 1000);
    const audio = { pause() {} };
    const handlePromise = Promise.resolve(null);
    try {
      state.limitsTimer = timer;
      state.limitsLoading = true;
      state.limitsRequestHandle = { abort() {} };
      state.resolutionSettingCache = { timestamp: 1 };
      state.resolutionLoading = true;
      state.sharedTextDecoder = { decode() {} };
      state.cachedFileSize = { size: 1 };
      state.pendingSaveHandlePromise = handlePromise;
      state.emptyAudio = audio;
      state.serializedRequestPatched = true;
      state.visibleState = false;
      state.needNumberImages = true;
      state.needTitleStatus = true;
      state.pretitle = 'Title';
      state.isTor = true;

      resetDownloadState();

      expect(state.limitsTimer).toBe(timer);
      expect(state.limitsLoading).toBe(true);
      expect(state.limitsRequestHandle).not.toBeNull();
      expect(state.resolutionSettingCache).toEqual({ timestamp: 1 });
      expect(state.resolutionLoading).toBe(true);
      expect(state.sharedTextDecoder).not.toBeNull();
      expect(state.cachedFileSize).toEqual({ size: 1 });
      expect(state.pendingSaveHandlePromise).toBe(handlePromise);
      expect(state.emptyAudio).toBe(audio);
      expect(state.serializedRequestPatched).toBe(true);
      expect(state.visibleState).toBe(false);
      expect(state.needNumberImages).toBe(true);
      expect(state.needTitleStatus).toBe(true);
      expect(state.pretitle).toBe('Title');
      expect(state.isTor).toBe(true);
    } finally {
      clearInterval(timer);
    }
  });
});
