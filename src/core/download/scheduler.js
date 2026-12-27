import { state, isActive } from '../state.js';
import { renameImages, sanitizeZipPath, sanitizeZipFileName } from '../filename.js';
import { t } from '../../i18n/index.js';
import { updateProgress } from './helpers.js';
import { normalizeZipData } from '../zip/zip-builder.js';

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
	var insertCloseButton = deps.insertCloseButton || function () {};
	var loadImageLimits = deps.loadImageLimits || function () {};
	var updateTotalStatus = deps.updateTotalStatus || function () {};
	var pushDialog = deps.pushDialog || function () {};
	var confirmDialog = deps.confirm || function () { return false; };
	var initProgressTable = deps.initProgressTable || function () {};
	var getProgressRow = deps.getProgressRow || function () { return null; };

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
		var delayRequest = Number(setting['delay-request']) || 0;
		var now = Date.now();
		if (delayRequest && state.nextSlotTime < now) {
			state.nextSlotTime = now;
		}
		var myId = state.downloadId;
		var slots = threadCount - state.inFlight.size;
		while (slots > 0 && state.pendingQueue.length > 0) {
			var entry = state.pendingQueue.shift();
			var index = entry.index;
			if (state.results.has(index) || state.inFlight.has(index) || state.failed.has(index)) continue;
			slots--;
			var directImage = entry.mode === 'image' || (state.imageList[index] && setting['never-new-url']);
			if (directImage) {
				state.inFlight.add(index);
				fetchOriginalImage(index);
			}
			else if (delayRequest) {
				var delay = state.nextSlotTime - now + delayRequest * 1000;
				state.nextSlotTime += delayRequest * 1000;
				scheduleDelayed(entry, delay, myId);
			}
			else {
				getPageData(index);
				state.inFlight.add(index);
			}
		}
	}

	function scheduleDelayed(entry, delay, myId) {
		var index = entry.index;
		setTimeout(function () {
			if (myId !== state.downloadId) return;
			var setting = getSetting();
			var threadCount = Number(setting['thread-count']) || 5;
			if (!isActive() || state.isPausing || state.inFlight.size >= threadCount) {
				requeueFront(entry);
				return;
			}
			getPageData(index);
			state.inFlight.add(index);
		}, delay);
	}

	function failedFetching(index, nodeList, forced) {
		var setting = getSetting();
		if (!isActive() || (state.isPausing && setting['force-pause']) || !state.inFlight.has(index) || state.results.has(index)) return;
		var handle = state.fetchThread[index];
		if (handle && typeof handle.abort === 'function') handle.abort();
		console.error('[EHD] Index >', index + 1, ' | RealIndex >', (state.imageList[index] || {})['realIndex'], ' | Name >', (state.imageList[index] || {})['imageName'], ' | RetryCount >', state.retryCount[index], ' | DownloadedCount >', state.downloadedCount, ' | FetchCount >', state.inFlight.size, ' | FailedCount >', state.failedCount);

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
			requestDownload();
			return;
		}

		updateProgress(nodeList, {
			class: 'ehD-pt-failed'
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

	function checkFailed() {
		if (!isActive()) return;
		var setting = getSetting();
		if (state.downloadedCount + state.failedCount < state.totalCount) {
			requestDownload();
		}
		else if (state.failedCount > 0) {
			if (state.inFlight.size === 0) {
				for (var i = 0; i < state.fetchThread.length; i++) {
					if (state.fetchThread[i] && typeof state.fetchThread[i].abort === 'function') state.fetchThread[i].abort();
				}
				if (setting['number-auto-retry'] || confirmDialog(t('dialog.partialFailedConfirm'))) {
					retryAllFailed();
				}
				else {
					var failedPages = [];
					for (var j = 0; j < state.totalCount; j++) {
						if (!state.results.has(j)) {
							failedPages.push(j + 1);
						}
					}
					pushDialog(t('dialog.fetchImagesFailed', { pages: failedPages.join(',') }));
					if (setting['auto-download-cancel'] || confirmDialog(t('dialog.fetchImagesFailedConfirm'))) {
						saveDownloaded();
					}
					else {
						insertCloseButton();
					}
					state.isDownloading = false;
					loadImageLimits(true);
				}
			}
		}
		else {
			var normalized = [];
			var missing = [];
			for (var n = 0; n < state.totalCount; n++) {
				var data = normalizeZipData(state.results.get(n));
				if (data === null) {
					missing.push(n);
				}
				else {
					normalized[n] = data;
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
			var safeDirName = sanitizeZipPath(state.dirName);
			var target = safeDirName ? state.zip.folder(safeDirName) : state.zip;
			for (var k = 0; k < state.totalCount; k++) {
				target.file(sanitizeZipFileName(state.imageList[k]['imageName']), normalized[k]);
				state.results.delete(k);
			}
			generateZip();
			state.isDownloading = false;
			loadImageLimits(true);
		}
	}

	function markMissingDataFailed(index) {
		state.results.delete(index);
		state.failed.add(index);
		state.failedCount++;
		state.downloadedCount--;
		updateProgress(getProgressRow(index), {
			status: t('progress.failed.missingData'),
			progress: '0',
			progressText: '',
			class: 'ehD-pt-failed'
		});
	}

	function retryAllFailed() {
		initProgressTable();
		var failedIndices = Array.from(state.failed).sort(function (a, b) { return a - b; });
		for (var i = 0; i < failedIndices.length; i++) {
			state.retryCount[failedIndices[i]] = 0;
		}
		state.failed.clear();
		state.failedCount = 0;
		state.inFlight.clear();
		state.pendingQueue = failedIndices.map(function (index) {
			return { index: index, mode: 'page' };
		});
		requestDownload();
	}

	return {
		requestDownload: requestDownload,
		checkFailed: checkFailed,
		failedFetching: failedFetching,
		retryAllFailed: retryAllFailed
	};
}

export { createPendingQueue, requeuePage, createScheduler };
