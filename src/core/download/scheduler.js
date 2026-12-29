import { state, isActive, isPageDone } from '../state.js';
import { renameImages, sanitizeZipPath, sanitizeZipFileName } from '../filename.js';
import { t } from '../../i18n/index.js';
import { updateProgress } from './helpers.js';
import { normalizeZipData } from '../zip/zip-builder.js';
import { isPageEntry } from '../zip/zip-parts.js';

var AUTO_RETRY_ROUNDS = 1;

function createPendingQueue(totalCount) {
	var queue = [];
	for (var i = 0; i < totalCount; i++) {
		queue.push({ index: i, mode: 'page' });
	}
	return queue;
}

function requeuePage(entry) {
	var pos = 0;
	while (pos < state.pendingQueue.length && state.pendingQueue[pos].mode === 'image') pos++;
	while (pos < state.pendingQueue.length && state.pendingQueue[pos].index < entry.index) pos++;
	state.pendingQueue.splice(pos, 0, entry);
}

function createScheduler(deps) {
	deps = deps || {};
	var getSetting = deps.getSetting || function () { return {}; };
	var getPageData = deps.getPageData || function () {};
	var fetchOriginalImage = deps.fetchOriginalImage || function () {};
	var generateZip = deps.generateZip || function () {};
	var saveDownloaded = deps.saveDownloaded || function () {};
	var loadImageLimits = deps.loadImageLimits || function () {};
	var updateTotalStatus = deps.updateTotalStatus || function () {};
	var pushDialog = deps.pushDialog || function () {};
	var initProgressTable = deps.initProgressTable || function () {};
	var getProgressRow = deps.getProgressRow || function () { return null; };
	var log = deps.log || function () {};
	var getBlockingIndex = deps.getBlockingIndex || function () { return -1; };
	var skipPage = deps.skipPage || function () { return false; };
	var isBackpressured = deps.isBackpressured || function () { return false; };
	var hasZipPage = deps.hasZipPage || null;

	function requeueFront(entry) {
		if (entry.mode === 'image') {
			state.pendingQueue.unshift(entry);
			return;
		}
		requeuePage(entry);
	}

	function requestDownload() {
		if (!isActive() || state.isPausing) return;
		var setting = getSetting();
		var threadCount = Number(setting['thread-count']) || 5;
		var slots = threadCount - state.inFlight.size;
		while (slots > 0 && state.pendingQueue.length > 0) {
			if (isBackpressured(state.pendingQueue[0].index)) break;
			var entry = state.pendingQueue.shift();
			var index = entry.index;
			if (isPageDone(index) || state.inFlight.has(index) || state.failed.has(index)) continue;
			slots--;
			if (entry.mode === 'image') {
				state.inFlight.add(index);
				fetchOriginalImage(index);
			}
			else {
				getPageData(index);
				state.inFlight.add(index);
			}
		}
	}

	function failedFetching(index, nodeList, forced) {
		var setting = getSetting();
		if (!isActive() || !state.inFlight.has(index) || isPageDone(index)) return;
		if (!forced && state.userAborted.has(index)) return;
		var handle = state.fetchThread[index];
		if (handle && typeof handle.abort === 'function') handle.abort();
		console.log('[EHD] Index >', index + 1, ' | RealIndex >', (state.imageList[index] || {})['realIndex'], ' | Name >', (state.imageList[index] || {})['imageName'], ' | RetryCount >', state.retryCount[index], ' | DownloadedCount >', state.downloadedCount, ' | FetchCount >', state.inFlight.size, ' | FailedCount >', state.failedCount);

		var retryCount = state.retryCount[index] || 0;
		if (!forced && retryCount < setting['retry-count']) {
			state.retryCount[index] = retryCount + 1;
			if (state.isPausing) {
				state.inFlight.delete(index);
				requeueFront({ index: index, mode: 'page' });
				updateTotalStatus();
				return;
			}
			state.inFlight.delete(index);
			requeueFront({ index: index, mode: 'page' });
			log('log.page.retry', { page: (state.imageList[index] || {}).realIndex || (index + 1), current: retryCount + 1, max: setting['retry-count'] }, 'warn');
			requestDownload();
			return;
		}

		updateProgress(nodeList, {
			class: 'ehD-pt-failed',
			state: 'failed'
		});
		if (state.imageList[index]) {
			state.imageList[index]['imageFinalURL'] = null;
		}
		state.failedCount++;
		state.failed.add(index);
		state.inFlight.delete(index);
		updateTotalStatus();
		checkFailed();
	}

	function earlyRetryFailedPage(index) {
		state.autoRetried.add(index);
		state.retryCount[index] = 0;
		state.failed.delete(index);
		state.userAborted.delete(index);
		if (state.pageStates[index]) {
			state.pageStates[index].state = 'waiting';
			state.pageStates[index].progress = 0;
			state.pageStates[index].error = '';
			state.pageStates[index].retry = 0;
		}
		state.failedCount = state.failed.size;
		requeuePage({ index: index, mode: 'page' });
		requestDownload();
	}

	function resolveBlockingPages() {
		for (var guard = 0; guard < 1000; guard++) {
			var index = getBlockingIndex();
			if (index < 0 || !state.failed.has(index)) return false;
			if (!state.userAborted.has(index) && !state.autoRetried.has(index) && state.autoRetryRounds < AUTO_RETRY_ROUNDS) {
				earlyRetryFailedPage(index);
				return true;
			}
			if (!skipPage(index)) return false;
		}
		return false;
	}

	function checkFailed() {
		if (!isActive()) return;
		if (resolveBlockingPages()) return;
		var setting = getSetting();
		if (state.downloadedCount + state.failedCount < state.totalCount) {
			requestDownload();
		}
		else if (state.failedCount > 0) {
			if (state.inFlight.size === 0) {
				for (var i = 0; i < state.fetchThread.length; i++) {
					if (state.fetchThread[i] && typeof state.fetchThread[i].abort === 'function') state.fetchThread[i].abort();
				}
				var retryable = [];
				var nonAbortedFailed = [];
				state.failed.forEach(function (index) {
					if (!state.userAborted.has(index)) {
						nonAbortedFailed.push(index);
						if (!state.autoRetried.has(index)) retryable.push(index);
					}
				});
				if (retryable.length > 0 && state.autoRetryRounds < AUTO_RETRY_ROUNDS) {
					state.autoRetryRounds++;
					if (retryable.length === state.failed.size) retryAllFailed();
					else retryAllFailed(retryable);
				}
				else if (nonAbortedFailed.length === 0) {
					updateTotalStatus();
				}
				else {
					var failedPages = [];
					for (var j = 0; j < state.totalCount; j++) {
						if (!isPageDone(j)) {
							failedPages.push(j + 1);
						}
					}
					pushDialog(t('dialog.fetchImagesFailed', { pages: failedPages.join(',') }));
					saveDownloaded();
					state.isDownloading = false;
					loadImageLimits(true);
				}
			}
		}
		else {
			var missing = [];
			for (var n = 0; n < state.totalCount; n++) {
				if (state.savedPages.has(n)) continue;
				if (!state.zipLegacy && hasZipPage) {
					if (!hasZipPage(n)) missing.push(n);
					continue;
				}
				if (!state.results.has(n) || !isPageEntry(state.results.get(n))) {
					missing.push(n);
				}
			}
			if (missing.length > 0) {
				for (var m = 0; m < missing.length; m++) {
					markMissingDataFailed(missing[m]);
				}
				updateTotalStatus();
				checkFailed();
				return;
			}
			renameImages(state.imageList, { needNumberImages: state.needNumberImages, numberSeparator: setting['number-separator'] });
			if (state.zipLegacy) {
				var safeDirName = sanitizeZipPath(state.dirName);
				var target = safeDirName ? state.zip.folder(safeDirName) : state.zip;
				for (var k = 0; k < state.totalCount; k++) {
					var data = normalizeZipData(state.results.get(k));
					target.file(sanitizeZipFileName(state.imageList[k]['imageName']), data);
					state.results.delete(k);
				}
				data = null;
			}
			generateZip();
			state.isDownloading = false;
			loadImageLimits(true);
		}
	}

	function markMissingDataFailed(index) {
		state.results.delete(index);
		state.savedPages.delete(index);
		state.failed.add(index);
		state.failedCount++;
		state.downloadedCount--;
		updateProgress(getProgressRow(index), {
			status: t('progress.failed.missingData'),
			progress: '0',
			progressText: '',
			class: 'ehD-pt-failed',
			state: 'failed'
		});
	}

	function retryAllFailed(indices) {
		var failedIndices = (indices ? indices.slice() : Array.from(state.failed)).sort(function (a, b) { return a - b; });
		for (var i = 0; i < failedIndices.length; i++) {
			var failedIndex = failedIndices[i];
			state.retryCount[failedIndex] = 0;
			state.failed.delete(failedIndex);
			state.userAborted.delete(failedIndex);
			if (indices && state.pageStates[failedIndex]) {
				state.pageStates[failedIndex].state = 'waiting';
				state.pageStates[failedIndex].progress = 0;
				state.pageStates[failedIndex].error = '';
				state.pageStates[failedIndex].retry = 0;
			}
		}
		if (!indices) initProgressTable();
		state.failedCount = state.failed.size;
		state.inFlight.clear();
		state.pendingQueue = failedIndices.map(function (index) {
			return { index: index, mode: 'page' };
		});
		requestDownload();
	}

	function retryFailedPages() {
		state.autoRetryRounds = 0;
		state.autoRetried.clear();
		retryAllFailed();
	}

	return {
		requestDownload: requestDownload,
		checkFailed: checkFailed,
		failedFetching: failedFetching,
		retryAllFailed: retryAllFailed,
		retryFailedPages: retryFailedPages
	};
}

export { createPendingQueue, requeuePage, createScheduler };
