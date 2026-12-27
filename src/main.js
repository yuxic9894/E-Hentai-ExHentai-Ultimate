'use strict';

import './core/set-immediate-shim.js';
import JSZip from 'jszip';
import { compareVersions, patchTMSerializedGMXhr, revertTMSerializedGMXhrPatch } from './vendor/tm-patch.js';
import { ehDownloadRegex } from './core/regex.js';
import { replaceHTMLEntites, escapeHTML } from './core/html-entities.js';
import { getSafeName as getSafeNamePure, getReplacedName as getReplacedNamePure, renameImages, formatImageNumber, sanitizeZipPath, sanitizeZipFileName } from './core/filename.js';
import { parsePagesRange } from './core/parse/pages-range.js';
import { parseFileSizeAndLength } from './core/parse/file-size.js';
import { parseImagePage } from './core/parse/image-page.js';
import { classifyImageResponse } from './core/parse/response.js';
import { parseMpvResponse } from './core/parse/mpv.js';
import { parseImageLimits, parseResolutionSetting } from './core/parse/limits.js';
import { preCalculateCost as preCalculateCostPure } from './core/parse/cost.js';
import { normalizeSetting, migrateSetting, applySetting as applySettingCore, loadSetting, saveSetting } from './core/settings.js';
import { readGalleryMeta, isRecentGallery, isAncientGallery, isDonator, isGPRequired, isGPRequiredFrom, invalidateDonatorCache } from './core/gallery-meta.js';
import { isInPeakHours } from './core/time.js';
import { getSha1Checksum } from './core/checksum.js';
import { createGenerateConfig, buildZipStream, clearZip as clearZipEntries, normalizeZipData } from './core/zip/zip-builder.js';
import { downloadBlob, saveWithFileSystemAccess } from './core/zip/save.js';
import { isFileSystemAccessSupported, pickSaveFileHandle } from './core/fs/file-system-access.js';
import { t, setLanguage } from './i18n/index.js';
import { shouldPassCookies } from './core/security.js';
import { gmRequest, gmXmlHttpRequest } from './core/net/gm-request.js';
import { fetchPage, fetchPageWithRetry, fetchPagesPool, PAGE_FETCH_CONCURRENCY, isAbortError } from './core/net/fetch-page.js';
import { createDownloadHelpers } from './core/download/helpers.js';
import { createImageResponseHandlers } from './core/download/image-fetcher.js';
import { state, resetDownloadState } from './core/state.js';
import { createScheduler, createPendingQueue, requeuePage } from './core/download/scheduler.js';
import { LIMITS_CACHE_TTL, LIMITS_MAX_RETRIES, RESOLUTION_CACHE_TTL, RESOLUTION_MAX_RETRIES } from './core/constants.js';
import { createProgressTable, createStatusUpdater, updateProgress } from './ui/progress-table.js';
import { createDialogController } from './ui/dialog.js';
import { createTitleStatusUpdater, createVisibilityHandler } from './ui/visibility.js';
import { openSettingsPanel } from './ui/settings-panel.js';
import ehDownloadStyle from './ui/styles.css';

window.JSZip = JSZip;

console.log('[EHD] E-Hentai Ultimate Downloader is running.');
console.log('[EHD] Bugs Report >', 'https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader/issues');
console.log('[EHD] To report a bug, it\'s recommended to provide the logs started with "[EHD]", thanks. =w=');

// GM API compatibility shim (loadSetting/saveSetting) lives in core/settings.js.
var gmInfo = (typeof GM_info !== 'undefined' && GM_info) || (typeof GM !== 'undefined' && GM.info) || {};
var gmScript = gmInfo.script && typeof gmInfo.script === 'object' ? gmInfo.script : {};

// Opera 12- (Presto) doesn't support generating blob url, and if generate as data url, it may cause crashes.
if (navigator.userAgent.indexOf('Presto') >= 0) {
	alert(t('alert.opera'));
	console.error('[EHD] Opera 12- (Presto) doesn\'t support E-Hentai Ultimate Downloader. UserAgent > ' + navigator.userAgent);
}

// Remove IE support
else if (navigator.userAgent.indexOf('Trident') >= 0) {
	alert(t('alert.ie'));
	console.error('[EHD] IE doesn\'t support E-Hentai Ultimate Downloader. UserAgent > ' + navigator.userAgent);
}

// GreaseMonkey 3.2 beta 1 and older version can't load content of GM_xhr.response, and this can't be fix.
else if (
	(!gmInfo.scriptHandler || String(gmInfo.scriptHandler).indexOf('GreaseMonkey') >= 0) &&
	typeof gmInfo.version === 'string' && (
		gmInfo.version.split('.')[0] - 0 < 3 || (
			gmInfo.version.split('.')[0] - 0 == 3 && (
				(gmInfo.version.split('.')[1] || '').split('beta')[0] - 0 <= 2 &&
				gmInfo.version.indexOf('beta') >= 0 &&
				gmInfo.version.split('beta')[1] - 0 < 2
			)
		)
	)
) {
	alert(t('alert.greasemonkey'));
	console.error('[EHD] GreaseMonkey doesn\'t support E-Hentai Ultimate Downloader. GreaseMonkey Version > ' + gmInfo.version);
}

var origin = window.location.origin;

function parseJson(text, fallback) {
	try {
		if (!text) return fallback;
		var value = JSON.parse(text);
		return value == null ? fallback : value;
	}
	catch (e) {
		console.warn('[EHD] Failed to parse JSON:', e);
		return fallback;
	}
}
function readJson(key, fallback) {
	try {
		return parseJson(localStorage.getItem(key), fallback);
	}
	catch (e) {
		console.warn('[EHD] Failed to read localStorage key:', key, e);
		return fallback;
	}
}
var setting = normalizeSetting({});
var ehDownloadBoxTitleText = null;
var peakHint = null;
var ancientHint = null;
state.pretitle = document.title;
state.windowFocused = typeof document.hasFocus === 'function' ? document.hasFocus() : true;
state.isTor = location.hostname === 'exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion';
state.sharedTextDecoder = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
var emptyAudioFile = 'data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU3LjcxLjEwMAAAAAAAAAAAAAAA/+M4wAAAAAAAAAAAAEluZm8AAAAPAAAAEAAABVgANTU1NTU1Q0NDQ0NDUFBQUFBQXl5eXl5ea2tra2tra3l5eXl5eYaGhoaGhpSUlJSUlKGhoaGhoaGvr6+vr6+8vLy8vLzKysrKysrX19fX19fX5eXl5eXl8vLy8vLy////////AAAAAExhdmM1Ny44OQAAAAAAAAAAAAAAACQCgAAAAAAAAAVY82AhbwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+MYxAALACwAAP/AADwQKVE9YWDGPkQWpT66yk4+zIiYPoTUaT3tnU487uNhOvEmQDaCm1Yz1c6DPjbs6zdZVBk0pdGpMzxF/+MYxA8L0DU0AP+0ANkwmYaAMkOKDDjmYoMtwNMyDxMzDHE/MEsLow9AtDnBlQgDhTx+Eye0GgMHoCyDC8gUswJcMVMABBGj/+MYxBoK4DVpQP8iAtVmDk7LPgi8wvDzI4/MWAwK1T7rxOQwtsItMMQBazAowc4wZMC5MF4AeQAGDpruNuMEzyfjLBJhACU+/+MYxCkJ4DVcAP8MAO9J9THVg6oxRMGNMIqCCTAEwzwwBkINOPAs/iwjgBnMepYyId0PhWo+80PXMVsBFzD/AiwwfcKGMEJB/+MYxDwKKDVkAP8eAF8wMwIxMlpU/OaDPLpNKkEw4dRoBh6qP2FC8jCJQFcweQIPMHOBtTBoAVcwOoCNMYDI0u0Dd8ANTIsy/+MYxE4KUDVsAP8eAFBVpgVVPjdGeTEWQr0wdcDtMCeBgDBkgRgwFYB7Pv/zqx0yQQMCCgKNgonHKj6RRVkxM0GwML0AhDAN/+MYxF8KCDVwAP8MAIHZMDDA3DArAQo3K+TF5WOBDQw0lgcKQUJxhT5sxRcwQQI+EIPWMA7AVBoTABgTgzfBN+ajn3c0lZMe/+MYxHEJyDV0AP7MAA4eEwsqP/PDmzC/gNcwXUGaMBVBIwMEsmB6gaxhVuGkpoqMZMQjooTBwM0+S8FTMC0BcjBTgPwwOQDm/+MYxIQKKDV4AP8WADAzAKQwI4CGPhWOEwCFAiBAYQnQMT+uwXUeGzjBWQVkwTcENMBzA2zAGgFEJfSPkPSZzPXgqFy2h0xB/+MYxJYJCDV8AP7WAE0+7kK7MQrATDAvQRIwOADKMBuA9TAYQNM3AiOSPjGxowgHMKFGcBNMQU1FMy45OS41VVU/31eYM4sK/+MYxKwJaDV8AP7SAI4y1Yq0MmOIADGwBZwwlgIJMztCM0qU5TQPG/MSkn8yEROzCdAxECVMQU1FMy45OS41VTe7Ohk+Pqcx/+MYxMEJMDWAAP6MADVLDFUx+4J6Mq7NsjN2zXo8V5fjVJCXNOhwM0vTCDAxFpMYYQU+RlVMQU1FMy45OS41VVVVVVVVVVVV/+MYxNcJADWAAP7EAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxOsJwDWEAP7SAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxPMLoDV8AP+eAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxPQL0DVcAP+0AFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV';


var dateOffset = new Date().getTimezoneOffset() * 60000;
Object.defineProperty(JSZip.defaults, 'date', {
	get: function() {
		return new Date(Date.now() - dateOffset);
	}
});

var bodyBackground = getComputedStyle(document.body).backgroundColor;
if (!bodyBackground || bodyBackground === 'transparent' || /^rgba\(0,\s*0,\s*0,\s*0\)$/.test(bodyBackground)) {
	bodyBackground = '#34353b';
}

function initSetting() {
	loadSetting().then(function (res) {
		var parsed;
		try {
			parsed = res ? JSON.parse(res) : {};
		}
		catch (e) {
			console.error('[EHD] Failed to parse setting, fallback to default.', e);
			parsed = {};
		}
		var migrated = migrateSetting(parsed);
		setting = migrated.setting;
		setLanguage(setting['language']);

		if (localStorage.getItem('ehd-image-limits-g.e-hentai.org')) {
			localStorage.removeItem('ehd-image-limits-g.e-hentai.org');
		}
		if (localStorage.getItem('ehd-image-limits-r.e-hentai.org')) {
			localStorage.removeItem('ehd-image-limits-r.e-hentai.org');
		}

		console.log('[EHD] E-Hentai Ultimate Downloader Setting >', res, '-->', JSON.stringify(setting));

		// disable single-thread download
		if (migrated.legacy.singleThread) {
			alert(t('alert.singleThread'));
		}
		if (migrated.changed || migrated.versionChanged) {
			saveSetting(JSON.stringify(setting));
		}

		if (setting['patch-tm-serialized-gm-xhr']) {
			state.serializedRequestPatched = patchTMSerializedGMXhr();
		}

		if (setting['recheck-file-name']) toggleFilenameConfirmInput();
		initVisibilityListener();
		applySetting(false);

		// if (setting['actions-sticky'] !== false) {
		// 	ehDownloadBox.classList.add('ehD-box-sticky');
		// }
	}).catch(function (e) {
		console.error('[EHD] Failed to load setting, fallback to default.', e);
		setting = normalizeSetting({});
		setLanguage(setting['language']);
		applySetting(false);
	});
}

function applySetting(forceResolution) {
	var derived = applySettingCore(setting, {
		isPausing: state.isPausing,
		pauseButton: ehDownloadPauseBtn,
		numberInput: ehDownloadNumberInput.querySelector('input'),
		forceResolution: forceResolution,
		stopLimitsPolling: stopLimitsPolling,
		startLimitsPolling: startLimitsPolling,
		getResolutionSetting: getResolutionSetting,
		hideCost: hideCost,
		showPreCalcCost: showPreCalcCost,
		refreshUiText: refreshUiText
	});
	state.needNumberImages = derived.needNumberImages;
}

function startLimitsPolling() {
	if (state.limitsTimer !== null) return;
	loadImageLimits(true);
	state.limitsTimer = setInterval(loadImageLimits, 60000);
}

function stopLimitsPolling() {
	if (state.limitsTimer !== null) {
		clearInterval(state.limitsTimer);
		state.limitsTimer = null;
	}
	if (state.limitsRequestHandle && typeof state.limitsRequestHandle.abort === 'function') {
		state.limitsRequestHandle.abort();
		state.limitsRequestHandle = null;
	}
	state.limitsLoading = false;
}

function hideCost() {
	var costNode = ehDownloadBox.getElementsByClassName('ehD-box-cost')[0];
	if (costNode) costNode.innerHTML = '';
}

// log information
console.log('[EHD] UserAgent >', navigator.userAgent);
console.log('[EHD] Script Handler >', gmInfo.scriptHandler || (navigator.userAgent.indexOf('Firefox') >= 0 ? 'GreaseMonkey' : (navigator.userAgent.indexOf('Opera') >= 0 || navigator.userAgent.indexOf('Maxthon') >= 0) ? 'Violentmonkey' : 'Unknown')); // (Only Tampermonkey supports GM_info.scriptHandler)
console.log('[EHD] Script Handler Version >', gmInfo.version || 'Unknown');
console.log('[EHD] E-Hentai Ultimate Downloader Version >', gmScript.version || 'Unknown');
console.log('[EHD] Current URL >', window.location.href);
console.log('[EHD] Is Logged In >', readGalleryMeta().loggedIn);



function isMPVAvailable() {
	var curData = readResolutionSetting();
	return !!curData.mpvAvailable;
}

function createBlob(abdata, config) {
	try { // to detect if blob generates successfully
		return new Blob(abdata, config);
	}
	catch (error) {
		pushDialogText(t('dialog.blobError'));
		console.error('[EHD] An error occurred when generating Blob object. Error Name >', error.name, '| Error Message >', error.message);
		if (confirm(t('dialog.blobErrorConfirm', { name: error.name, message: error.message }))) return createBlob(abdata, config);

		abdata = undefined;
		throw new Error('[EHD] An error occurred when generating Blob object, and user refused to retry.');
	}
}


// show info in dialog box
function pushDialogText(str) {
	dialogController.pushText(str);
}

function pushDialogHTML(html) {
	dialogController.pushHTML(html);
}


function textOf(selector) {
	var node = document.querySelector(selector);
	return (node && node.textContent) || '';
}

function getSafeName(str, ignoreSlash) {
	return getSafeNamePure(str, ignoreSlash, setting && setting['replace-with-full-width']);
}

// replace dir name and zip filename
function getReplacedName(str) {
	var meta = readGalleryMeta();
	return getReplacedNamePure(str, {
		gid: meta.gid,
		token: meta.token,
		title: textOf('#gn'),
		subtitle: textOf('#gj'),
		category: textOf('#gdc .cs'),
		uploader: textOf('#gdn'),
		useFullWidth: setting && setting['replace-with-full-width']
	});
}



function PageData(pageURL, imageURL, imageName, nextNL, realIndex, imageNumber) {
	this.pageURL = pageURL.split('?')[0];
	this.imageURL = imageURL;
	this.imageName = getSafeName(imageName);
	this._imageName = this.imageName;
	this.nextNL = nextNL;
	this.realIndex = realIndex;
	this.imageNumber = imageNumber;
}

// rename images that have the same name

// store responsed content from GM_xhr
// Updated on 1.19: Now the index argument is the page's number - 1 (original is page's number)
function storeRes(res, index) {
	if (!state.isDownloading) return;
	if (state.results.has(index)) return;
	state.results.set(index, res);
	state.failed.delete(index);
	state.inFlight.delete(index);
	state.downloadedCount++;
	console.log('[EHD] Index >', index + 1, ' | RealIndex >', state.imageList[index]['realIndex'], ' | Name >', state.imageList[index]['imageName'], ' | RetryCount >', state.retryCount[index], ' | DownloadedCount >', state.downloadedCount, ' | FetchCount >', state.inFlight.size, ' | FailedCount >', state.failedCount);

	updateTotalStatus();
	if (!state.isPausing) checkFailed();
}

function clearZip() {
	clearZipEntries(state.zip);
}

function releaseResponse(res) {
	if (!res) return;
	for (var key in res) {
		try { delete res[key]; } catch (e) {}
	}
}

function generateZip(isRetry, forced){
	state.isSaving = true;
	var myId = state.downloadId;

	// remove pause/cancel actions
	if (!forced && ehDownloadDialog.contains(ehDownloadDialogActions)) {
		ehDownloadDialog.removeChild(ehDownloadDialogActions);
		state.fetchThread.length = 0;
	}

	if (!isRetry) {
		if ((setting['save-info-list'] || []).indexOf('page-links') >= 0) {
			state.imageList.forEach(function(elem){
				// Image URL may useless, see https://github.com/ccloli/E-Hentai-Downloader/issues/6
				state.infoStr += t('info.page', { index: elem['realIndex'], url: elem['pageURL'], name: elem['imageName'] }) /*+ '\nImage URL: ' + elem['imageURL']*/;
			});
		}
		pushDialogText(t('dialog.downloadFinishedAt', { time: new Date() }));
		state.infoStr += t('info.downloadedAt', { time: new Date() });

		if (setting['save-info'] === 'file' || !setting['save-info']) {
			var safeDirName = sanitizeZipPath(state.dirName);
			var infoTarget = safeDirName ? state.zip.folder(safeDirName) : state.zip;
			infoTarget.file('info.txt', state.infoStr.replace(/\n/gi, '\r\n'));
		}
	}

	pushDialogText(t('dialog.generatingZip'));

	var progress = document.createElement('progress');
	var curFile = document.createElement('div');
	progress.className = 'ehD-pt-gen-progress';
	curFile.className = 'ehD-pt-gen-filename';
	curFile.textContent = ' ';
	dialogController.appendNode(progress);
	dialogController.appendNode(curFile);
	dialogController.scrollToBottom();

	var saveToBlob = function(abData){
		curFile.textContent = t('dialog.generatingBlob');
		var save = function() {
			if (myId !== state.downloadId) return;
			// rebuild blob object if "File is not exist" occured
			var blob = createBlob([abData], {type: setting['save-as-cbz'] ? 'application/vnd.comicbook+zip' : 'application/zip'});
			downloadBlob(blob, state.fileName + (setting['save-as-cbz'] ? '.cbz' : '.zip'));

			setTimeout(function(){
				if (myId !== state.downloadId) return;
				blob = null;
			}, 10e3); // 10s to fixed Chrome delay downloads
		};
		save();

		var redownloadBtn = document.createElement('button');
		redownloadBtn.type = 'button';
		redownloadBtn.className = 'ehD-redownload';
		redownloadBtn.textContent = t('dialog.redownload');
		redownloadBtn.addEventListener('click', save);
		dialogController.appendNode(redownloadBtn);

		if (!forced) {
			insertCloseButton(function() {
				redownloadBtn.removeEventListener('click', save);
				ehDownloadDialog.removeChild(redownloadBtn);
				abData = null;
				save = null;
			});
		}
		state.isSaving = false;
	};

	var errorHandler = function (error) {
		if (myId !== state.downloadId) return;
		pushDialogText(t('dialog.zipArrayBufferError'));
		console.error('[EHD] An error occurred when generating Zip file as ArrayBuffer.');
		console.error(error);
		if (confirm(t('dialog.zipArrayBufferErrorConfirm'))) return generateZip(1, forced);
		state.isSaving = false;
		insertCloseButton();
	};

	var defaultHandle = function() {
		// build arraybuffer object to detect if it generates successfully
		state.zip.generateAsync(generateConfig, onProgress).then(function (abData) {
			if (myId !== state.downloadId) return;
			progress.value = 1;
			saveToBlob(abData);
			if (!forced) {
				if (state.emptyAudio) {
					state.emptyAudio.pause();
				}
				clearZip();
			}
			abData = undefined;
		}).catch(errorHandler);
	};

	var saveWithStream = function (fileHandle) {
		curFile.textContent = t('dialog.writingFile');
		var stream = buildZipStream(state.zip, generateConfig, onProgress);
		saveWithFileSystemAccess(stream, fileHandle).then(function () {
			if (myId !== state.downloadId) return;
			progress.value = 1;
			curFile.textContent = ' ';
			pushDialogText(t('dialog.zipSavedToFile'));
			if (!forced) {
				if (state.emptyAudio) {
					state.emptyAudio.pause();
				}
				clearZip();
			}
			state.isSaving = false;
			if (!forced) {
				insertCloseButton();
			}
		}).catch(function (error) {
			if (myId !== state.downloadId) return;
			console.error('[EHD] An error occurred when writing Zip file with File System Access API.', error);
			pushDialogText(t('dialog.writeFileError', {
				name: (error && error.name) || t('dialog.unknownError'),
				message: (error && error.message) || error
			}));
			defaultHandle();
		});
	};

	try {
		var lastMetaTime = 0;
		var generateConfig = createGenerateConfig(setting, state.infoStr);
		var onProgress = function (meta) {
			// meta update function will be called nearly every 1ms, for performance, update every 300ms
			// anyway it's still too fast so that you may still cannot see the update
			var thisMetaTime = Date.now();
			if (thisMetaTime - lastMetaTime < 300) {
				return;
			}
			lastMetaTime = thisMetaTime;
			progress.value = meta.percent / 100;
			curFile.textContent = meta.currentFile || t('dialog.calculatingExtra');
		};

		var handlePromise = null;
		if (!forced && state.pendingSaveHandlePromise) {
			handlePromise = state.pendingSaveHandlePromise;
			state.pendingSaveHandlePromise = null;
		}

		if (handlePromise) {
			curFile.textContent = t('dialog.preparingSaveLocation');
			handlePromise.then(function (fileHandle) {
				if (myId !== state.downloadId) return;
				if (fileHandle) {
					saveWithStream(fileHandle);
				}
				else {
					defaultHandle();
				}
			}).catch(errorHandler);
		}
		else {
			defaultHandle();
		}
	}
	catch (error) {
		errorHandler(error);
	}
}

var titleStatus = createTitleStatusUpdater({
	getState: function () { return state; },
	getSetting: function () { return setting; },
	getTitle: function () { return document.title; },
	setTitle: function (title) { document.title = title; }
});

function updateTitleStatus() {
	titleStatus.update();
}

var statusUpdater = createStatusUpdater({
	getStatusElement: function () { return ehDownloadStatus; },
	getState: function () { return state; },
	updateTitle: updateTitleStatus
});

// update ehDownloadStatus
function updateTotalStatus(){
	statusUpdater.schedule();
}

var fetchCleanups = new Map();

var progressTableController = createProgressTable({
	getTable: function () { return state.progressTable; },
	getRealIndex: function (index) {
		return state.pagesRange.length ? state.pagesRange[index] : index + 1;
	},
	onAbort: handleRowAbort,
	onNameClick: handleRowNameClick
});

function handleRowAbort(index, row) {
	var cleanup = fetchCleanups.get(index);
	if (cleanup) {
		fetchCleanups.delete(index);
		cleanup();
	}
	if (!row || row.abort.dataset.initedAbort !== '1') return;
	if (!state.isDownloading || state.results.has(index)) return;
	var handle = state.fetchThread[index];
	if (handle && typeof handle.abort === 'function') handle.abort();
	console.log('[EHD] #' + (index + 1) + ': Force Aborted By User');
	markFailed(row, t('progress.failed.aborted'), 'ehD-pt-warning');
	failedFetching(index, row);
}

function handleRowNameClick(index, row) {
	if (!row || row.fileName.dataset.initedClick !== '2') return;
	if (row.downloadId !== undefined && row.downloadId !== state.downloadId) return;
	var item = state.imageList[index];
	if (!item) return;
	var targetWindow = window.open(item['imageFinalURL'] || item['imageURL']);
	try {
		targetWindow.focus();
	}
	catch (e) {}
}

function saveDownloaded(forced){
	renameImages(state.imageList, { needNumberImages: state.needNumberImages, numberSeparator: setting['number-separator'] });
	var safeDirName = sanitizeZipPath(state.dirName);
	var target = safeDirName ? state.zip.folder(safeDirName) : state.zip;

	for (var j = 0; j < state.totalCount; j++) {
		if (state.results.has(j)) {
			var data = normalizeZipData(state.results.get(j));
			if (data === null) {
				state.results.delete(j);
				continue;
			}
			target.file(sanitizeZipFileName(state.imageList[j]['imageName']), data);
			if (!forced) state.results.delete(j);
		}
	}
	generateZip(false, forced);
	if (forced) {
		// if force download zip file, image data should be recoverd to original content
		state.imageList.forEach(function(elem) {
			elem.imageName = elem._imageName;
		});
	}
}

function cancelDownload() {
	if (!state.isDownloading && !state.isPausing) return;
	state.isPausing = false;
	state.isDownloading = false;
	abortAllRequests();
	fetchCleanups.forEach(function (cleanup) {
		try { cleanup(); } catch (e) {}
	});
	fetchCleanups.clear();
	state.pendingQueue = [];
	if (ehDownloadDialog.contains(ehDownloadDialogActions)) {
		ehDownloadDialog.removeChild(ehDownloadDialogActions);
	}
	ehDownloadPauseBtn.textContent = setting['force-pause'] ? t('pause.force') : t('pause.normal');
	if (state.emptyAudio) {
		state.emptyAudio.pause();
	}
	updateTotalStatus();
	if (setting['auto-download-cancel'] || confirm(t('dialog.saveDownloadedConfirm'))) {
		saveDownloaded();
	}
	else {
		insertCloseButton();
	}
	loadImageLimits(true);
}

var scheduler = createScheduler({
	getSetting: function () { return setting; },
	getPageData: getPageData,
	fetchOriginalImage: fetchOriginalImage,
	generateZip: generateZip,
	saveDownloaded: saveDownloaded,
	insertCloseButton: insertCloseButton,
	loadImageLimits: loadImageLimits,
	updateTotalStatus: updateTotalStatus,
	pushDialog: pushDialogText,
	confirm: function (message) { return confirm(message); },
	initProgressTable: initProgressTable,
	getProgressRow: function (index) { return progressTableController.getCachedRow(index); }
});
var requestDownload = scheduler.requestDownload;
var checkFailed = scheduler.checkFailed;
var failedFetching = scheduler.failedFetching;

var downloadHelpers = createDownloadHelpers({
	getImageList: function () { return state.imageList; },
	getSetting: function () { return setting; },
	getRetryCount: function () { return state.retryCount; },
	getDialog: function () { return ehDownloadDialog; },
	getPauseButton: function () { return ehDownloadPauseBtn; }
});
var logImage = downloadHelpers.logImage;
var markFailed = downloadHelpers.markFailed;
var markSucceeded = downloadHelpers.markSucceeded;
var updateFinalURL = downloadHelpers.updateFinalURL;
var retryPageFetch = downloadHelpers.retryPageFetch;
var showPauseActions = downloadHelpers.showPauseActions;

var imageResponseHandlers = createImageResponseHandlers({
	getImageList: function () { return state.imageList; },
	getSetting: function () { return setting; },
	getIsPausing: function () { return state.isPausing; },
	setIsDownloading: function (value) { state.isDownloading = value; },
	setIsPausing: function (value) { state.isPausing = value; },
	incrementFailedCount: function (index) {
		state.failedCount++;
		if (index !== undefined) state.failed.add(index);
	},
	decrementFetchCount: function (index) {
		if (index !== undefined) state.inFlight.delete(index);
	},
	getEmptyAudio: function () { return state.emptyAudio; },
	getDownloadId: function () { return state.downloadId; },
	logImage: logImage,
	markFailed: markFailed,
	markSucceeded: markSucceeded,
	updateProgress: updateProgress,
	releaseResponse: releaseResponse,
	failedFetching: failedFetching,
	storeRes: storeRes,
	getPageData: getPageData,
	saveDownloaded: saveDownloaded,
	insertCloseButton: insertCloseButton,
	abortAllRequests: abortAllRequests,
	loadImageLimits: loadImageLimits,
	updateTotalStatus: updateTotalStatus,
	pushDialog: pushDialogText,
	initProgressTable: initProgressTable,
	checkFailed: checkFailed,
	showPauseActions: showPauseActions,
	confirm: function (message) { return confirm(message); },
	alert: function (message) { alert(message); },
	openWindow: function (url) { return window.open(url); },
	getSafeName: getSafeName,
	getSha1Checksum: getSha1Checksum,
	hasCrypto: function () { return typeof crypto !== 'undefined'; }
});

// Updated on 1.19: Now the index argument is the page's number - 1 (original is page's number)
function fetchOriginalImage(index, nodeList) {
	// GM_xhr started supporting responseType for ArrayBuffer responses in GreaseMonkey 2.3 / 2.4
	// GM_xhr support responseType to fetch ArrayBuffer request on 2.3 / 2.4
	// https://github.com/greasemonkey/greasemonkey/issues/1834
	//console.log(imageList[index]);
	if (!state.isDownloading || state.isPausing) return;
	var myId = state.downloadId;
	if (state.retryCount[index] === undefined) state.retryCount[index] = 0;

	var requestURL = state.imageList[index]['imageFinalURL'] || state.imageList[index]['imageURL'];

	if (setting['original-download-domain']) {
		requestURL = requestURL.replace(location.hostname, setting['original-download-domain']);
	}

	if (nodeList === undefined) {
		nodeList = progressTableController.getRow(index, '#' + state.imageList[index]['realIndex'] + ': ' + state.imageList[index]['imageName']);
	}
	dialogController.scheduleScrollToBottom();

	var speedInfo = {
		lastProgress: 0,
		lastTimestamp: new Date().getTime(),
		zeroDetect: null,
		expiredDetect: null
	};

	var zeroSpeedHandler = function(res){
		if (myId !== state.downloadId) return;
		if (state.results.has(index)) { // Has already downloaded
			markSucceeded(nodeList, index);
			return;
		}
		if (!state.isDownloading) return; // Temporarily fixes #31
		if (state.isPausing && setting['force-pause']) return;

		updateProgress(nodeList, { progressText: '0 KB/s' });

		if (setting['speed-detect'] && res.lengthComputable && speedInfo.expiredDetect === null) {
			speedInfo.expiredDetect = setTimeout(expiredSpeedHandler, setting['speed-expired'] * 1000, res);
		}
	};

	var expiredSpeedHandler = function(res){
		if (myId !== state.downloadId) return;
		if (state.results.has(index)) { // Has already downloaded
			markSucceeded(nodeList, index);
			return;
		}
		if (!state.isDownloading) return; // Temporarily fixes #31
		if (state.isPausing && setting['force-pause']) return;

		if (typeof state.fetchThread[index] !== 'undefined' && 'abort' in state.fetchThread[index]) state.fetchThread[index].abort();

		logImage(index, 'Speed Too Low', res, requestURL);

		markFailed(nodeList, t('progress.failed.lowSpeed'), 'ehD-pt-warning');
		updateFinalURL(index, res);
		releaseResponse(res);

		failedFetching(index, nodeList);
	};

	var removeTimerHandler = function(){
		if (speedInfo.expiredDetect !== null) {
			clearTimeout(speedInfo.expiredDetect);
			speedInfo.expiredDetect = null;
		}

		if (speedInfo.zeroDetect !== null) {
			clearTimeout(speedInfo.zeroDetect);
			speedInfo.zeroDetect = null;
		}
	};
	fetchCleanups.set(index, removeTimerHandler);

	var requestHeaders = {
		Referer: state.imageList[index]['pageURL'],
		'X-Alt-Referer': state.imageList[index]['pageURL']
	};

	if (setting['pass-cookies'] && shouldPassCookies(requestURL)) {
		requestHeaders.Cookie = document.cookie;
	}

	if (ehDownloadRegex.originalImagePattern.test(requestURL)) {
		requestHeaders['Cache-Control'] = 'no-cache';
	}

	state.fetchThread[index] = gmXmlHttpRequest({
		method: 'GET',
		url: requestURL,
		responseType: 'arraybuffer',
		timeout: Number(setting['timeout']) * 1000 || undefined,
		headers: requestHeaders,
		onprogress: function(res) {
			if (myId !== state.downloadId) return;
			if (!state.isDownloading) return;
			var now = new Date().getTime();
			var elapsed = now - speedInfo.lastTimestamp;
			var speedText;
			var speedKBs = res.lengthComputable && elapsed > 0
				? (res.loaded - speedInfo.lastProgress) / elapsed / 1.024
				: null;

			if (elapsed >= 1000 || speedInfo.lastProgress === 0) {
				speedText = speedKBs !== null ? speedKBs.toFixed(2) + ' KB/s' : '';
				speedInfo.lastProgress = res.loaded;
				speedInfo.lastTimestamp = now;
			}

			updateProgress(nodeList, {
				name: '#' + state.imageList[index]['realIndex'] + ': ' + state.imageList[index]['imageName'],
				progress: res.lengthComputable ? res.loaded / (res.total || 1) : '',
				progressText: speedText,
				class: '',
				status: state.retryCount[index] === 0 ? t('progress.downloading') : t('progress.retrying', { current: state.retryCount[index], max: setting['retry-count'] })
			});

			// set showing speed to 0
			if (speedInfo.zeroDetect !== null) {
				clearTimeout(speedInfo.zeroDetect);
				speedInfo.zeroDetect = null;
			}
			speedInfo.zeroDetect = setTimeout(zeroSpeedHandler, 3000, res);

			if (setting['speed-detect'] && speedKBs !== null) {
				if (speedKBs >= Number(setting['speed-min'])) {
					if (speedInfo.expiredDetect !== null) {
						clearTimeout(speedInfo.expiredDetect);
						speedInfo.expiredDetect = null;
					}
				}
				else if (speedInfo.expiredDetect === null) {
					speedInfo.expiredDetect = setTimeout(expiredSpeedHandler, setting['speed-expired'] * 1000, res);
					console.log('[EHD] Speed detect handler is inited for', index + 1, '!');
				}
			}

			updateFinalURL(index, res);
		},
		onload: function(res) {
			if (myId !== state.downloadId) {
				removeTimerHandler();
				return;
			}
			try {
				removeTimerHandler();
				if (!state.isDownloading || (state.isPausing && setting['force-pause']) || state.results.has(index)) return; // Temporarily fixes #31

				// cache them to reduce waiting time and CPU usage on Chrome with Tampermonkey
				// (Tampermonkey uses a dirty way to give res.response, transfer string to arraybuffer every time)
				// now store progress just spent ~1s instead of ~8s
				var response = res.response;
				var responseHeaders = res.responseHeaders;

				// use regex to fixed compatibility with http/2, as its headers are lower case (at least fixed with Yandex Turbo)
				var mimeMatch = (responseHeaders || '').match(/content-type:\s*([^\r\n;]+)/i);
				var mime = mimeMatch ? mimeMatch[1].trim().split('/') : ['', ''];

				var responseText;
				if (response && mime[0] === 'text') {
					if (!state.sharedTextDecoder) state.sharedTextDecoder = new TextDecoder();
					responseText = state.sharedTextDecoder.decode(new DataView(response));
				}

				var classification = classifyImageResponse(res, responseText, mime);
				return imageResponseHandlers.handle(classification, {
					index: index,
					nodeList: nodeList,
					res: res,
					requestURL: requestURL,
					response: response,
					responseText: responseText,
					mime: mime,
					downloadId: myId
				});
			}
			catch (error) {
				return imageResponseHandlers.handleUnknownError({
					index: index,
					nodeList: nodeList,
					res: res,
					requestURL: requestURL
				}, error);
			}
		},
		onerror: function(res){
			if (myId !== state.downloadId) {
				removeTimerHandler();
				return;
			}
			removeTimerHandler();
			if (!state.isDownloading || (state.isPausing && setting['force-pause']) || state.results.has(index)) return; // Temporarily fixes #31

			logImage(index, 'Network Error', res, requestURL);
			markFailed(nodeList, t('progress.failed.network'), 'ehD-pt-warning');
			updateFinalURL(index, res);
			releaseResponse(res);

			failedFetching(index, nodeList);
		},
		ontimeout: function(res){
			if (myId !== state.downloadId) {
				removeTimerHandler();
				return;
			}
			removeTimerHandler();
			if (!state.isDownloading || (state.isPausing && setting['force-pause']) || state.results.has(index)) return; // Temporarily fixes #31

			logImage(index, 'Timed Out', res, requestURL);
			markFailed(nodeList, t('progress.failed.timeout'), 'ehD-pt-warning');
			updateFinalURL(index, res);
			releaseResponse(res);

			failedFetching(index, nodeList);
		}
	});

	if (nodeList.status.dataset.initedAbort !== '2') {
		nodeList.status.setAttribute('data-inited-abort', '2');
	}

	if (nodeList.fileName.dataset.initedClick !== '2') {
		nodeList.fileName.setAttribute('data-inited-click', '2');
	}
	nodeList.downloadId = myId;

	updateTotalStatus();
}

function insertCloseButton(handle) {
	var myId = state.downloadId;
	var exitButton = document.createElement('button');
	exitButton.type = 'button';
	exitButton.className = 'ehD-dialog-close';
	exitButton.textContent = t('dialog.close');
	exitButton.onclick = function(){
		if (myId !== state.downloadId) return;
		ehDownloadDialog.removeChild(exitButton);
		ehDownloadDialog.style.display = 'none';
		clearZip();
		exitButton.onclick = null;
		if (handle) {
			handle();
		}
	};
	dialogController.appendNode(exitButton);
	dialogController.scrollToBottom();

	if (ehDownloadDialog.contains(forceDownloadTips)) ehDownloadDialog.removeChild(forceDownloadTips);
	if (ehDownloadDialog.contains(ehDownloadDialogActions)) ehDownloadDialog.removeChild(ehDownloadDialogActions);
}

function finalizePages() {
	var wrongPages = state.pagesRange.filter(function (elem) { return elem > state.pageURLs.length; });
	if (wrongPages.length !== 0) {
		state.pagesRange = state.pagesRange.filter(function (elem) { return elem <= state.pageURLs.length; });
		pushDialogText(t('dialog.wrongPages', { pages: wrongPages.join(', ') }));
		if (state.pagesRange.length === 0) {
			pushDialogText(t('dialog.noMatchingPages'));
			alert(t('dialog.noMatchingPages'));
			state.isDownloading = false;
			if (state.emptyAudio) {
				state.emptyAudio.pause();
			}
			insertCloseButton();
			return;
		}
	}
	state.totalCount = state.pagesRange.length || state.pageURLs.length;
	pushDialogText('\n\n');
	initProgressTable();
	state.pendingQueue = createPendingQueue(state.totalCount);
	requestDownload();
}

function handlePagesFetchFailure(error) {
	if (!state.isDownloading) return;
	if (isAbortError(error)) return;
	var isParse = !!(error && error.kind === 'parse');
	var failMessage = isParse ? t('dialog.parsePagesFailed') : t('dialog.fetchPagesFailed');
	pushDialogText(t('dialog.failedPrefix', { failMessage: failMessage }));
	state.isDownloading = false;
	if (!isParse) alert(failMessage);
}

function getPagesURLFromMPV() {
	var myId = state.downloadId;
	var meta = readGalleryMeta();
	var mpvURL = location.origin + '/mpv/' + meta.gid + '/' + meta.token + '/';
	pushDialogText(t('dialog.fetchingFromMpv'));

	var handle = fetchPageWithRetry(mpvURL, {
		timeout: 30000,
		maxRetries: setting['retry-count'],
		isActive: function () { return myId === state.downloadId && state.isDownloading; },
		onRetry: function () {
			if (myId !== state.downloadId) return;
			pushDialogText(t('dialog.retrying'));
		},
		validate: function (res) {
			var parsedMpv = parseMpvResponse(res.responseText);
			if (parsedMpv.jsonError) {
				console.warn('[EHD] Failed to parse MPV response as JSON, fallback to regex.', parsedMpv.jsonError);
			}
			if (parsedMpv.error) {
				console.error('[EHD] Response content is incorrect!');
				var error = new Error('Response content is incorrect');
				error.kind = 'parse';
				throw error;
			}
			return parsedMpv.list;
		}
	});
	state.fetchPagesHandle = handle;
	handle.promise.then(function (list) {
		if (state.fetchPagesHandle === handle) state.fetchPagesHandle = null;
		if (myId !== state.downloadId) return;
		if (!state.isDownloading) return;
		list.forEach(function (elem, index) {
			var curURL = location.origin + '/s/' + elem.k + '/' + meta.gid + '-' + (index + 1);
			state.pageURLs.push(curURL);
		});
		pushDialogText(t('dialog.succeed'));
		state.getAllPagesURLFin = true;
		finalizePages();
	}, function (error) {
		if (state.fetchPagesHandle === handle) state.fetchPagesHandle = null;
		if (myId !== state.downloadId) return;
		handlePagesFetchFailure(error);
	});
}


function parsePagesRangeInput() {
	var input = ehDownloadRange.querySelector('input');
	var text = input ? input.value : '';
	var result = parsePagesRange(text, getFileSizeAndLength().page);
	if (String(text || '').trim()) {
		console.log('[EHD] Pages Range >', text.trim());
	}
	return result;
}

function fetchGalleryPage(pageIndex) {
	var myId = state.downloadId;
	var url = location.origin + location.pathname + '?p=' + pageIndex;
	var handle = fetchPageWithRetry(url, {
		timeout: 30000,
		maxRetries: setting['retry-count'],
		isActive: function () { return myId === state.downloadId && state.isDownloading; },
		onRetry: function () {
			if (myId !== state.downloadId) return;
			pushDialogText(t('dialog.retrying'));
		},
		validate: function (res) {
			var responseText = res.responseText;
			var gdtStart = responseText.indexOf('<div id="gdt"');
			if (gdtStart < 0) {
				console.error('[EHD] Response content is incorrect!');
				var gdtError = new Error('Response content is incorrect');
				gdtError.kind = 'parse';
				throw gdtError;
			}
			var gdtEnd = responseText.indexOf('<div class="gtb"', gdtStart);
			var gdtHtml = responseText.slice(gdtStart, gdtEnd >= 0 ? gdtEnd : undefined);
			var pagesURL = gdtHtml.match(ehDownloadRegex.pagesURL);
			if (!pagesURL) {
				console.error('[EHD] Response content is incorrect!');
				var parseError = new Error('Response content is incorrect');
				parseError.kind = 'parse';
				throw parseError;
			}
			if (pagesURL[0].indexOf('/mpv/') >= 0) {
				return { mpv: true, mpvURL: pagesURL[0] };
			}
			var urls = [];
			for (var i = 0; i < pagesURL.length; i++) {
				urls.push(replaceHTMLEntites(pagesURL[i].split('"')[1]));
			}
			var pagesLengthMatch = responseText.match(ehDownloadRegex.pagesLength);
			return {
				mpv: false,
				urls: urls,
				pagesLength: pagesLengthMatch ? Number(pagesLengthMatch[1]) : null
			};
		}
	});
	return {
		promise: handle.promise.then(function (result) {
			if (myId === state.downloadId && !result.mpv) pushDialogText(t('dialog.succeed'));
			return result;
		}),
		abort: handle.abort
	};
}

// /*if pages range is set, then*/ get all pages URL to select needed pages
function getAllPagesURL() {
	ehDownloadDialog.style.display = 'block';
	if (state.getAllPagesURLFin) {
		finalizePages();
		return;
	}

	state.pageURLs = [];
	var myId = state.downloadId;

	if (isMPVAvailable()) {
		console.log('[EHD] MPV is available, use MPV to fetch all pages');
		pushDialogText(t('dialog.mpvAvailable'));
		return getPagesURLFromMPV();
	}

	var pagesLength = 0;
	try { // in case pages has been modified like #56
		pagesLength = [].reduce.call(document.querySelectorAll('.ptt td'), function (x, y) {
			var i = Number(y.textContent);
			if (!isNaN(i)) return x > i ? x : i;
			else return x;
		}, 0);
	}
	catch (error) {}

	pushDialogText(t('dialog.fetchingPages', { current: 1, total: pagesLength || '?' }));

	var page0Handle = fetchGalleryPage(0);
	state.fetchPagesHandle = page0Handle;
	page0Handle.promise.then(function (firstPage) {
		if (state.fetchPagesHandle === page0Handle) state.fetchPagesHandle = null;
		if (myId !== state.downloadId) return;
		if (!state.isDownloading) return;
		if (firstPage.mpv) {
			console.log('[EHD] Page 1 URL > ' + firstPage.mpvURL + ' , use MPV fetch');
			pushDialogText(t('dialog.mpvLink'));
			getPagesURLFromMPV();
			return;
		}
		for (var i = 0; i < firstPage.urls.length; i++) {
			state.pageURLs.push(firstPage.urls[i]);
		}
		if (!pagesLength) {
			pagesLength = firstPage.pagesLength || 1;
		}
		if (pagesLength <= 1) {
			state.getAllPagesURLFin = true;
			finalizePages();
			return;
		}
		var remaining = pagesLength - 1;
		var poolHandle = fetchPagesPool(remaining, function (offset) {
			var pageIndex = offset + 1;
			if (myId === state.downloadId) pushDialogText(t('dialog.fetchingPages', { current: pageIndex + 1, total: pagesLength }));
			return fetchGalleryPage(pageIndex);
		}, { concurrency: PAGE_FETCH_CONCURRENCY });
		state.fetchPagesHandle = poolHandle;
		poolHandle.promise.then(function (pages) {
			if (state.fetchPagesHandle === poolHandle) state.fetchPagesHandle = null;
			if (myId !== state.downloadId) return;
			if (!state.isDownloading) return;
			for (var i = 0; i < pages.length; i++) {
				if (pages[i].mpv) {
					console.log('[EHD] Page ' + (i + 2) + ' URL > ' + pages[i].mpvURL + ' , use MPV fetch');
					pushDialogText(t('dialog.mpvLink'));
					getPagesURLFromMPV();
					return;
				}
				for (var j = 0; j < pages[i].urls.length; j++) {
					state.pageURLs.push(pages[i].urls[j]);
				}
			}
			state.getAllPagesURLFin = true;
			finalizePages();
		}, function (error) {
			if (state.fetchPagesHandle === poolHandle) state.fetchPagesHandle = null;
			if (myId !== state.downloadId) return;
			handlePagesFetchFailure(error);
		});
	}, function (error) {
		if (state.fetchPagesHandle === page0Handle) state.fetchPagesHandle = null;
		if (myId !== state.downloadId) return;
		handlePagesFetchFailure(error);
	});
}

function abortAllRequests() {
	for (var i = 0; i < state.fetchThread.length; i++) {
		if (state.fetchThread[i] && typeof state.fetchThread[i].abort === 'function') state.fetchThread[i].abort();
	}
	state.fetchThread = [];
	if (state.fetchPagesHandle && typeof state.fetchPagesHandle.abort === 'function') state.fetchPagesHandle.abort();
	state.fetchPagesHandle = null;
}

function resolveFileNames() {
	var nextDirName;
	var nextFileName;
	if (setting['recheck-file-name']) {
		var dirNameNode = document.querySelector('.ehD-box-extend-dirname');
		var fileNameNode = document.querySelector('.ehD-box-extend-filename');

		if (dirNameNode && dirNameNode.value) {
			nextDirName = getSafeName(dirNameNode.value, true);
		}
		else {
			nextDirName = getReplacedName(!setting['dir-name'] ? '{gid}_{token}' : setting['dir-name']);
		}

		if (fileNameNode && fileNameNode.value) {
			nextFileName = getSafeName(fileNameNode.value);
		}
		else {
			nextFileName = getReplacedName(!setting['file-name'] ? '{title}' : setting['file-name']);
		}
	}
	else {
		nextDirName = getReplacedName(!setting['dir-name'] ? '{gid}_{token}' : setting['dir-name']);
		nextFileName = getReplacedName(!setting['file-name'] ? '{title}' : setting['file-name']);
	}

	if (nextDirName.trim() === '/') nextDirName = '';
	nextDirName = sanitizeZipPath(nextDirName);
	nextFileName = sanitizeZipFileName(nextFileName);
	return { dirName: nextDirName, fileName: nextFileName };
}

function initEHDownload(pages, preResolvedNames) {
	if (pages === undefined) {
		var range = parsePagesRangeInput();
		if (range.error) {
			alert(t('alert.pagesRangeInvalid'));
			return;
		}
		pages = range.pages;
	}
	state.isDownloading = false;
	state.isPausing = false;
	abortAllRequests();
	resetDownloadState();
	fetchCleanups.clear();
	state.pagesRange = pages;

	var resolvedNames = preResolvedNames || resolveFileNames();
	state.dirName = resolvedNames.dirName;
	state.fileName = resolvedNames.fileName;
	state.needNumberImages = ehDownloadNumberInput.querySelector('input').checked;

	var fileSizeInfo = getFileSizeAndLength();
	var requiredMBs = fileSizeInfo.sizeMB + 0.1;

	if ((!state.isTor && !setting['store-in-fs'] && !setting['never-warn-large-gallery'] && requiredMBs >= 300) && !confirm(t('dialog.largeGalleryConfirm'))) return;

	var infoNeeds = new Set(setting['save-info-list'] || []);
	var infoLines = [];
	if (infoNeeds.has('title')) {
		infoLines.push(escapeHTML(replaceHTMLEntites(
			textOf('#gn') + '\n' +
			textOf('#gj') + '\n' +
			window.location.href + '\n\n'
		)));
	}

	if (infoNeeds.has('metas')) {
		infoLines.push(t('info.category') + escapeHTML(textOf('#gdc .cs').trim()) + '\n' +
				   t('info.uploader') + escapeHTML(replaceHTMLEntites(textOf('#gdn'))) + '\n');
		var metaNodes = document.querySelectorAll('#gdd tr');
		for (var i = 0; i < metaNodes.length; i++) {
			var c1Node = metaNodes[i].querySelector('.gdt1');
			var c2Node = metaNodes[i].querySelector('.gdt2');
			if (!c1Node || !c2Node) continue;
			infoLines.push(escapeHTML(replaceHTMLEntites(c1Node.textContent)) + ' ' +
						   escapeHTML(replaceHTMLEntites(c2Node.textContent)) + '\n');
		}
		infoLines.push(t('info.rating') + escapeHTML(readGalleryMeta().averageRating) + '\n\n');
	}

	if (infoNeeds.has('tags')) {
		var tagsList = document.querySelectorAll('#taglist tr');
		if (tagsList.length && ((tagsList[0] || {}).textContent || '').trim() !== '') {
			infoLines.push(t('info.tags'));

			Array.prototype.forEach.call(tagsList, function(elem){
				var tds = elem.getElementsByTagName('td');
				if (tds.length < 2) return;
				infoLines.push('> ' + escapeHTML(tds[0].textContent) + ' ');

				var tags = tds[1].querySelectorAll('a');
				infoLines.push(escapeHTML(Array.prototype.map.call(tags, function(e){
					return e.textContent;
				}).join(', ')) + '\n');
			});

			infoLines.push('\n');
		}
	}

	if (infoNeeds.has('uploader-comment') && document.getElementById('comment_0')) {
		var commentClone = document.getElementById('comment_0').cloneNode(true);
		Array.prototype.forEach.call(commentClone.querySelectorAll('br'), function (br) {
			br.parentNode.replaceChild(document.createTextNode('\n'), br);
		});
		infoLines.push(t('info.uploaderComment') + escapeHTML(commentClone.textContent) + '\n\n');
	}
	state.infoStr = infoLines.join('');
	state.isDownloading = true;
	ensureDialogHeader();
	pushDialogHTML(state.infoStr.replace(/\n/gi, '<br>'));

	pushDialogText(t('dialog.startDownloadingAt', { time: new Date() }));
	dialogController.appendNode(ehDownloadStatus);
	if (!ehDownloadDialog.contains(ehDownloadDialogActions)) {
		ehDownloadDialog.appendChild(ehDownloadDialogActions);
	}

	// get all pages url to fix 403 forbidden (download request was timed out)
	getAllPagesURL();

	// init playing music
	if (setting['play-silent-music'] && !state.emptyAudio) {
		state.emptyAudio = new Audio(emptyAudioFile);
		state.emptyAudio.loop = true;
	}
}

function initVisibilityListener() {
	var handler = createVisibilityHandler({
		getState: function () { return state; },
		onVisible: function () { loadImageLimits(); },
		onTitleChange: updateTitleStatus
	});
	document.addEventListener('visibilitychange', handler.handleVisibilityChange);
	handler.handleVisibilityChange();
}

function initProgressTable(){
	if (state.progressTable && state.progressTable.parentNode) {
		state.progressTable.parentNode.removeChild(state.progressTable);
	}
	state.progressTable = document.createElement('table');
	state.progressTable.className = 'ehD-pt';
	progressTableController.init(state.progressTable);
	fetchCleanups.clear();
	ehDownloadDialog.style.display = 'block';
	ehDownloadDialog.appendChild(state.progressTable);
	ehDownloadDialog.appendChild(forceDownloadTips);
	ehDownloadDialog.appendChild(ehDownloadDialogActions);
	dialogController.scrollToBottom();
}

function getPageData(index) {
	if (!state.isDownloading || state.isPausing) return;
	var myId = state.downloadId;

	var realIndex;
	if (state.pagesRange.length) realIndex = state.pagesRange[index];
	else realIndex = index + 1;

	var nodeList = progressTableController.getRow(index, '#' + realIndex);
	dialogController.scheduleScrollToBottom();

	if (state.retryCount[index] === undefined) state.retryCount[index] = 0;
	var fetchURL = replaceHTMLEntites(state.imageList[index] ? (
		state.imageList[index]['pageURL'] + (
			(!setting['never-send-nl'] && state.imageList[index]['nextNL']) ? (
				state.imageList[index]['pageURL'].indexOf('?') >= 0 ? '&' : '?'
			) + 'nl=' + state.imageList[index]['nextNL'] : ''
		)
	) : state.pageURLs[realIndex - 1])/*.replace(/^https?:/, '')*/;

	var isActive = function () {
		return myId === state.downloadId && state.isDownloading && !(state.isPausing && setting['force-pause']);
	};
	var remainingRetries = Math.max(0, setting['retry-count'] - state.retryCount[index]);
	var handle = fetchPageWithRetry(fetchURL, {
		timeout: 30000,
		maxRetries: remainingRetries,
		isActive: isActive,
		onRetry: function () {
			if (myId !== state.downloadId) return;
			retryPageFetch(nodeList, index);
		},
		validate: function (res) {
			try {
				return parseImagePage(res.responseText, {
					isLoggedIn: readGalleryMeta().loggedIn,
					forceAsLogin: setting['force-as-login'],
					forceResized: setting['force-resized'],
					neverSendNL: setting['never-send-nl'],
					prevNextNL: state.imageList[index] && state.imageList[index]['nextNL']
				});
			}
			catch (error) {
				console.error('[EHD] Response content is not correct!', error);
				if (error && typeof error === 'object') error.kind = 'parse';
				throw error;
			}
		}
	});
	// assign to fetchThread, so that we can abort them and all GM_xhr by one command fetchThread[i].abort()
	state.fetchThread[index] = handle;

	handle.promise.then(function (parsedPage) {
		if (myId !== state.downloadId) return;
		if (!isActive()) return;
		var imageURL = parsedPage.imageURL;
		var fileName = parsedPage.fileName;
		var nextNL = parsedPage.nextNL;

		var imageNumber = formatImageNumber({
			enabled: state.needNumberImages,
			index: index,
			realIndex: realIndex,
			pagesRangeLength: state.pagesRange.length,
			pageURLsLength: state.pageURLs.length,
			numberRealIndex: setting['number-real-index']
		});

		//imageList.push(new PageData(fetchURL, imageURL, fileName, nextNL, realIndex));
		state.imageList[index] = new PageData(fetchURL, imageURL, fileName, nextNL, realIndex, imageNumber);

		if (state.isPausing) {
			updateProgress(nodeList, {
				name: '#' + realIndex + ': ' + fileName,
				status: t('progress.autoPaused'),
				progress: '',
				progressText: '',
				class: 'ehD-pt-failed'
			});
			state.inFlight.delete(index);
			requeuePage({ index: index, mode: 'page' });

			updateTotalStatus();
		}
		else {
			fetchOriginalImage(index, nodeList);
		}
	}, function (error) {
		if (myId !== state.downloadId) return;
		if (!isActive()) return;
		if (isAbortError(error)) return;
		state.failedCount++;
		state.failed.add(index);
		state.inFlight.delete(index);
		if (error && error.kind === 'parse') {
			console.error('[EHD] #' + realIndex + ': Can\'t get request content from response content');
			markFailed(nodeList, t('progress.failed.response'), 'ehD-pt-failed');
		}
		else {
			console.error('[EHD] #' + realIndex + ': Failed getting image URL');
			markFailed(nodeList, t('progress.failed.fetchUrl'), 'ehD-pt-failed');
		}
		updateTotalStatus();
		checkFailed();
	});

	nodeList.abort.setAttribute('data-inited-abort', '1');
	nodeList.status.setAttribute('data-inited-abort', '1');
}

function showSettings() {
	openSettingsPanel({
		getSetting: function () { return setting; },
		meta: readGalleryMeta(),
		arrow: ehDownloadArrow,
		isFileSystemAccessSupported: isFileSystemAccessSupported,
		hasCrypto: function () { return typeof crypto !== 'undefined'; },
		isTampermonkey532Plus: function () {
			return gmInfo.scriptHandler === 'Tampermonkey' && compareVersions(gmInfo.version || '', '5.3.2') >= 0;
		},
		onSave: function (nextSetting) {
			setting = nextSetting;
			if (setting['patch-tm-serialized-gm-xhr'] && !state.serializedRequestPatched) {
				state.serializedRequestPatched = patchTMSerializedGMXhr();
				if (!state.serializedRequestPatched) {
					alert(t('dialog.patchFailed'));
				}
			} else if (!setting['patch-tm-serialized-gm-xhr'] && state.serializedRequestPatched) {
				state.serializedRequestPatched = !revertTMSerializedGMXhrPatch();
				if (state.serializedRequestPatched) {
					alert(t('dialog.revertPatchFailed'));
				}
			}
			saveSetting(JSON.stringify(setting));
		},
		onClose: function () {
			if (document.querySelector('.ehD-box-extend')) {
				toggleFilenameConfirmInput('reset');
			} else {
				toggleFilenameConfirmInput(!setting['recheck-file-name']);
			}
			applySetting(true);
		}
	});
}

function getImageLimits() {
	var host = location.hostname;
	if (host === 'exhentai.org') {
		host = 'e-hentai.org';
	}

	var preData = readJson('ehd-image-limits-' + host, { timestamp: 0 });
	return preData;
}

function loadImageLimits(forced, host){
	if (!state.visibleState) {
		return;
	}
	if (state.limitsLoading) {
		return;
	}
	host = host || location.hostname;
	if (host === 'exhentai.org') {
		host = 'e-hentai.org';
	}
	var url = 'https://' + host + '/home.php';

	var preData = getImageLimits();
	if (!forced && new Date() - preData.timestamp < LIMITS_CACHE_TTL) {
		return showImageLimits();
	}

	console.log('[EHD] Request Image Limits From ' + host);

	state.limitsLoading = true;
	var attempt = 0;
	var request = function () {
		var handle = gmRequest({
			method: 'GET',
			url: url,
			timeout: 300000
		});
		state.limitsRequestHandle = handle;
		handle.promise.then(function (res) {
			state.limitsRequestHandle = null;
			state.limitsLoading = false;
			var responseText = res.responseText;
			if (!responseText) return;
			preData.timestamp = new Date().getTime();
			var parsedLimits = parseImageLimits(responseText);
			if (!parsedLimits) return;
			if (parsedLimits.suspended) {
				preData.suspended = true;
			}
			else if (parsedLimits.ipBanned) {
				preData.ipBanned = true;
			}
			else {
				preData.cur = parsedLimits.cur;
				preData.total = parsedLimits.total;
				if (!parsedLimits.complete) return;
				preData.donatorPower = parsedLimits.donatorPower;
				delete preData.suspended;
				delete preData.ipBanned;
			}
			console.log('[EHD] Image Limits >', JSON.stringify(preData));
			try {
				localStorage.setItem('ehd-image-limits-' + host, JSON.stringify(preData));
			}
			catch (e) {
				console.warn('[EHD] Failed to save image limits.', e);
			}
			invalidateDonatorCache();
			showImageLimits();
		}, function (error) {
			state.limitsRequestHandle = null;
			if (isAbortError(error)) {
				state.limitsLoading = false;
				return;
			}
			var res = error && error.response;
			if (error && error.kind === 'request') {
				console.warn('[EHD] Failed to request image limits.', res || error);
			}
			else if (error && error.kind === 'timeout') {
				console.warn('[EHD] Timeout loading image limits.', res || error);
			}
			else {
				console.warn('[EHD] Failed to load image limits.', res || error);
			}
			if (error && error.retryable === false) {
				state.limitsLoading = false;
				return;
			}
			if (attempt < LIMITS_MAX_RETRIES) {
				attempt++;
				request();
				return;
			}
			state.limitsLoading = false;
		});
	};
	request();
}

function showImageLimits(){
	// tor doesn't count to normal account since the ip is dynamic, but not sure if it counts for donator/hath perk account
	// if (isTor) {
	// 	return;
	// }

	var list = Object.keys(localStorage).filter(function(elem){
		return elem.indexOf('ehd-image-limits-') === 0;
	}).sort().map(function(elem){
		var curData = readJson(elem, null);
		if (!curData) return null;
		if (curData.suspended) {
			var suspendedLink = document.createElement('a');
			suspendedLink.href = 'https://forums.e-hentai.org/';
			suspendedLink.target = '_blank';
			suspendedLink.className = 'ehD-limit-danger';
			suspendedLink.textContent = t('box.limit.suspended');
			return suspendedLink;
		}
		if (curData.ipBanned) {
			var bannedSpan = document.createElement('span');
			bannedSpan.className = 'ehD-limit-danger';
			bannedSpan.textContent = t('box.limit.ipBanned');
			return bannedSpan;
		}
		if (curData.cur == null || curData.total == null) return null;
		if (+curData.cur >= +curData.total) {
			var limitSpan = document.createElement('span');
			limitSpan.className = 'ehD-limit-danger';
			limitSpan.textContent = curData.cur + '/' + curData.total;
			return limitSpan;
		}
		return document.createTextNode(curData.cur + '/' + curData.total);
	}).filter(function(elem){
		return elem !== null;
	});

	var limitNode = ehDownloadBox.getElementsByClassName('ehD-box-limit')[0];
	if (!limitNode) return;
	limitNode.textContent = '';
	var limitLink = document.createElement('a');
	limitLink.href = 'https://e-hentai.org/home.php';
	limitLink.target = '_blank';
	limitLink.appendChild(document.createTextNode(t('box.limit')));
	list.forEach(function(elem, index) {
		if (index > 0) limitLink.appendChild(document.createTextNode('; '));
		limitLink.appendChild(elem);
	});
	limitNode.appendChild(limitLink);
}


function getFileSizeAndLength() {
	// TODO: use api.php if fails
	if (!state.cachedFileSize) {
		state.cachedFileSize = parseFileSizeAndLength(
			(document.getElementById('gdd') || {}).textContent || '',
			(document.querySelector('.gpc') || {}).textContent || ''
		);
	}
	return state.cachedFileSize;
}

function toggleFilenameConfirmInput(hide){
	var extendNodes = document.querySelector('.ehD-box-extend');
	if (extendNodes) {
		if (hide === 'reset') {
			ehDownloadBox.removeChild(extendNodes);
			if (setting['recheck-file-name']) toggleFilenameConfirmInput();
		}
		else if (hide) {
			extendNodes.style.display = 'none';
		}
		else {
			extendNodes.style.display = 'block';
		}
	}
	else if (!hide) {
		extendNodes = document.createElement('div');
		extendNodes.className = 'ehD-box-extend';
		extendNodes.innerHTML = '<div class="g2 ehD-box-extend-row">' + ehDownloadArrow + ' <a><label><span class="ehD-extend-filename-label">' + escapeHTML(t('box.fileName')) + '</span> <input type="text" class="ehD-text-input ehD-box-extend-filename"></label></a></div>' +
		                        '<div class="g2 ehD-box-extend-row">' + ehDownloadArrow + ' <a><label><span class="ehD-extend-dirname-label">' + escapeHTML(t('box.dirName')) + '</span> <input type="text" class="ehD-text-input ehD-box-extend-dirname"></label></a></div>';
		ehDownloadBox.appendChild(extendNodes);

		state.dirName = sanitizeZipPath(getReplacedName(!setting['dir-name'] ? '{gid}_{token}' : setting['dir-name']));
		state.fileName = sanitizeZipFileName(getReplacedName(!setting['file-name'] ? '{title}' : setting['file-name']));
		extendNodes.getElementsByClassName('ehD-box-extend-filename')[0].value = state.fileName;
		extendNodes.getElementsByClassName('ehD-box-extend-dirname')[0].value = state.dirName;
	}
}

function readResolutionSetting() {
	if (!state.resolutionSettingCache) {
		state.resolutionSettingCache = readJson('ehd-resolution', { timestamp: 0 });
	}
	return state.resolutionSettingCache;
}

function writeResolutionSetting(data) {
	state.resolutionSettingCache = data;
	try {
		localStorage.setItem('ehd-resolution', JSON.stringify(data));
	}
	catch (e) {
		console.warn('[EHD] Failed to save resolution setting.', e);
	}
}

function getResolutionSetting(forced){
	var url = '/uconfig.php';

	var preData = readResolutionSetting();
	if (!forced && new Date() - preData.timestamp < RESOLUTION_CACHE_TTL) {
		return;
	}
	if (state.resolutionLoading) {
		return;
	}

	// tor site don't have original image feature
	if (state.isTor) {
		writeResolutionSetting({
			withoutHentaiAtHome: 0,
			resolution: 0,
			timestamp: Date.now()
		});
		return;
	}

	console.log('[EHD] Request Resolution Setting');

	state.resolutionLoading = true;
	var attempt = 0;
	var request = function () {
		var handle = fetchPage(url, { timeout: 30000 });
		handle.promise.then(function (res) {
			state.resolutionLoading = false;
			var responseText = res.responseText;
			if (!responseText) return;
			var parsedResolution = parseResolutionSetting(responseText);
			var nextData = {
				withoutHentaiAtHome: parsedResolution.withoutHentaiAtHome,
				resolution: parsedResolution.resolution,
				originalImages: parsedResolution.originalImages,
				mpvAvailable: parsedResolution.mpvAvailable,
				timestamp: Date.now()
			};
			console.log('[EHD] Resolution Setting >', JSON.stringify(nextData));
			writeResolutionSetting(nextData);
			if (!setting['hide-estimated-cost']) {
				try {
					showPreCalcCost();
				}
				catch (e) { }
			}
		}, function (error) {
			if (isAbortError(error)) {
				state.resolutionLoading = false;
				return;
			}
			console.warn('[EHD] Failed to load resolution setting.', error);
			if (attempt < RESOLUTION_MAX_RETRIES) {
				attempt++;
				request();
				return;
			}
			state.resolutionLoading = false;
		});
	};
	request();
}

function preCalculateCost(gpRequiredOverride){
	var resolutionSetting = readResolutionSetting();
	var info = getFileSizeAndLength();
	var isUsingOriginal = !setting['force-resized'] && !state.isTor;
	var result = preCalculateCostPure({
		resolutionSetting: resolutionSetting,
		size: info.size,
		page: info.page,
		forceResized: setting['force-resized'],
		isTor: state.isTor,
		isGPRequired: isUsingOriginal ? (gpRequiredOverride === undefined ? isGPRequired() : gpRequiredOverride) : false
	});
	console.log('[EHD] Pre-calculate estimated cost >', JSON.stringify(result));
	return result;
}

function showPreCalcCost(){
	var data = preCalculateCost();
	var isUsingOriginal = data.isUsingOriginal;
	var isUsingGP = data.isUsingGP;
	var leastCost = data.leastCost;
	var gp = data.gp;
	var cost = data.cost;

	var costNode = ehDownloadBox.getElementsByClassName('ehD-box-cost')[0];
	if (!costNode) return;
	var tooltip = '';
	if (isUsingOriginal && !isUsingGP) {
		tooltip += t('box.cost.tooltip.extra', { leastCost: leastCost, gp: gp });
	}
	tooltip += t('box.cost.tooltip');
	costNode.innerHTML = '<a href="https://github.com/ccloli/E-Hentai-Downloader/wiki/E%E2%88%92Hentai-Image-Viewing-Limits" target="_blank" title="' + tooltip + '">' + escapeHTML(t('box.cost')) + escapeHTML(cost || '???') + '</a>';
}

// EHD Box, thanks to JingJang@GitHub, source: https://github.com/JingJang/E-Hentai-Downloader
var ehDownloadIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';
var ehDownloadBox = document.createElement('fieldset');
ehDownloadBox.className = 'ehD-box';
ehDownloadBox.style.setProperty('--ehd-body-background', bodyBackground);
var ehDownloadBoxTitle = document.createElement('legend');
ehDownloadBoxTitle.className = 'ehD-box-head';
ehDownloadBoxTitle.innerHTML = '<span class="ehD-brand-mark" aria-hidden="true">' + ehDownloadIcon + '</span><span class="ehD-box-title-text"></span><span class="ehD-box-limit"></span><span class="ehD-box-cost"></span>';
ehDownloadBoxTitleText = ehDownloadBoxTitle.querySelector('.ehD-box-title-text');
ehDownloadBoxTitleText.textContent = t('box.title');
if (origin.indexOf('exhentai.org') >= 0) ehDownloadBoxTitle.classList.add('ehD-box-title--ex');
ehDownloadBox.appendChild(ehDownloadBoxTitle);
var ehDownloadStylesheet = document.createElement('style');
ehDownloadStylesheet.textContent = ehDownloadStyle;
ehDownloadBox.appendChild(ehDownloadStylesheet);

var extraHint;
if (isInPeakHours() && !isRecentGallery()) {
	extraHint = document.createElement('a');
	extraHint.className = 'ehD-box-hint';
	extraHint.setAttribute('title', t('box.peakHint'));
	extraHint.textContent = '[P]';
	ehDownloadBoxTitle.appendChild(extraHint);
	peakHint = extraHint;
}
if (isAncientGallery()) {
	extraHint = document.createElement('a');
	extraHint.className = 'ehD-box-hint';
	extraHint.setAttribute('title', t('box.ancientHint'));
	extraHint.textContent = '[A]';
	ehDownloadBoxTitle.appendChild(extraHint);
	ancientHint = extraHint;
}

var ehDownloadArrow = '<img src="data:image/gif;base64,R0lGODlhBQAHALMAAK6vr7OztK+urra2tkJCQsDAwEZGRrKyskdHR0FBQUhISP///wAAAAAAAAAAAAAAACH5BAEAAAsALAAAAAAFAAcAAAQUUI1FlREVpbOUSkTgbZ0CUEhBLREAOw==">';

function bindButtonKeys(link) {
	link.addEventListener('keydown', function (event) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			link.click();
		}
	});
}

var ehDownloadAction = document.createElement('div');
ehDownloadAction.className = 'g2 ehD-box-action';
ehDownloadAction.innerHTML = ehDownloadArrow + ' <a class="ehD-btn ehD-btn--primary" role="button" tabindex="0"></a>';
ehDownloadAction.querySelector('a').textContent = t('box.download');
bindButtonKeys(ehDownloadAction.querySelector('a'));
ehDownloadAction.addEventListener('click', function(event){
	event.preventDefault();

	var range = parsePagesRangeInput();
	if (range.error) {
		alert(t('alert.pagesRangeInvalid'));
		return;
	}

	var meta = readGalleryMeta();
	var torrentsNode = document.querySelector('#gd5 a[onclick*="gallerytorrents.php"]');
	var torrentsMatch = torrentsNode ? torrentsNode.textContent.match(/\d+/) : null;
	var torrentsCount = torrentsMatch ? torrentsMatch[0] - 0 : 0;
	if (state.isDownloading && !confirm(t('dialog.runningConfirm'))) return;

	if (!setting['ignore-torrent'] && torrentsCount > 0 && !confirm(t('dialog.torrentConfirm', { count: torrentsCount }))) {
		return torrentsNode.dispatchEvent(new MouseEvent('click'));
	}

	if (!state.isTor && !meta.loggedIn && !setting['force-as-login'] && !confirm(t('dialog.notLoggedInConfirm'))) return;

	var isPeak = isInPeakHours();
	var isRecent = isRecentGallery();
	var isAncient = isAncientGallery();
	var donator = isDonator();
	var gpRequired = isGPRequiredFrom({ peak: isPeak, recent: isRecent, ancient: isAncient, donator: donator });
	console.log('[EHD] Is Peak Hours >', isPeak, ' | Is Recent Gallery >', isRecent, ' | Is Ancient Gallery >', isAncient, ' | Is Donator >', donator);

	if (
		!setting['force-resized'] &&
		!state.isTor &&
		!setting['never-warn-peak-hours'] &&
		gpRequired
	) {
		if (isAncient && donator < 1) {
			if (!confirm(t('dialog.ancientConfirm'))) {
				return;
			}
		} else {
			if (!confirm(t('dialog.peakConfirm'))) {
				return;
			}
		}
	}

	if (!state.isTor && !setting['never-warn-limits']) {
		var costData = preCalculateCost(gpRequired);
		var limitsData = getImageLimits();
		var totalLimitsCost = +(setting['force-resized'] ? costData.leastCost : costData.normalCost) || 0;
		if (Number.isNaN(totalLimitsCost)) {
			totalLimitsCost = 0;
		}
		var finalLimits = +(limitsData.cur || 0) + totalLimitsCost;
		if (finalLimits > limitsData.total) {
			if (!confirm(t('dialog.limitsConfirm', { cur: limitsData.cur || 0, cost: totalLimitsCost, final: finalLimits, total: limitsData.total }))) {
				return;
			}
		}
	}

	var resolvedNames = resolveFileNames();
	state.fileName = resolvedNames.fileName;
	state.dirName = resolvedNames.dirName;
	state.pendingSaveHandlePromise = null;
	if (setting['store-in-fs'] && isFileSystemAccessSupported()) {
		var fileSizeInfo = getFileSizeAndLength();
		var requiredMBs = fileSizeInfo.sizeMB + 0.1;
		if (requiredMBs >= setting['fs-size']) {
			var suggestedName = state.fileName + (setting['save-as-cbz'] ? '.cbz' : '.zip');
			state.pendingSaveHandlePromise = pickSaveFileHandle(suggestedName);
		}
	}

	ehDownloadDialog.innerHTML = '';
	dialogController.resetScrollState();
	progressTableController.clear();
	fetchCleanups.clear();

	initEHDownload(range.pages, resolvedNames);
});
ehDownloadBox.appendChild(ehDownloadAction);

var ehDownloadNumberInput = document.createElement('div');
ehDownloadNumberInput.className = 'g2 ehD-box-number';
ehDownloadNumberInput.innerHTML = ehDownloadArrow + ' <a><label><input type="checkbox" class="ehD-input-check"> <span class="ehD-number-label"></span></label></a>';
ehDownloadNumberInput.querySelector('.ehD-number-label').textContent = t('box.numberImages');
ehDownloadBox.appendChild(ehDownloadNumberInput);

var ehDownloadRange = document.createElement('div');
ehDownloadRange.className = 'g2 ehD-box-range';
ehDownloadRange.innerHTML = ehDownloadArrow + ' <a><label title="' + t('box.range.title') + '"><span class="ehD-range-label">' + escapeHTML(t('box.range')) + '</span> <input type="text" class="ehD-text-input" placeholder="' + escapeHTML(t('box.range.placeholder')) + '"></label></a>';
ehDownloadBox.appendChild(ehDownloadRange);

var ehDownloadSetting = document.createElement('div');
ehDownloadSetting.className = 'g2 ehD-box-settings';
ehDownloadSetting.innerHTML = ehDownloadArrow + ' <a class="ehD-btn ehD-btn--secondary" role="button" tabindex="0"></a>';
ehDownloadSetting.querySelector('a').textContent = t('box.settings');
bindButtonKeys(ehDownloadSetting.querySelector('a'));
ehDownloadSetting.addEventListener('click', function(event){
	event.preventDefault();
	showSettings();
});
ehDownloadBox.appendChild(ehDownloadSetting);

var ehDownloadBoxAnchor = document.getElementById('asm') || (document.querySelector('.gm') || {}).nextElementSibling || document.body.firstChild;
document.body.insertBefore(ehDownloadBox, ehDownloadBoxAnchor);

var ehDownloadDialog = document.createElement('div');
ehDownloadDialog.className = 'ehD-dialog';
document.body.appendChild(ehDownloadDialog);

var ehDownloadDialogHead = document.createElement('div');
ehDownloadDialogHead.className = 'ehD-dialog-head';
ehDownloadDialogHead.innerHTML = '<span class="ehD-brand-mark" aria-hidden="true">' + ehDownloadIcon + '</span><span class="ehD-dialog-title"></span>';

function ensureDialogHeader() {
	var titleNode = ehDownloadDialogHead.querySelector('.ehD-dialog-title');
	if (titleNode) titleNode.textContent = t('box.title');
	if (ehDownloadDialog.firstChild !== ehDownloadDialogHead) {
		ehDownloadDialog.insertBefore(ehDownloadDialogHead, ehDownloadDialog.firstChild);
	}
}

var ehDownloadStatus = document.createElement('div');
ehDownloadStatus.className = 'ehD-status';
ehDownloadStatus.setAttribute('role', 'button');
ehDownloadStatus.setAttribute('tabindex', '0');
ehDownloadStatus.addEventListener('click', function(event){
	event.preventDefault();
	ehDownloadDialog.classList.toggle('hidden');
});
ehDownloadStatus.addEventListener('keydown', function(event){
	if (event.key === 'Enter' || event.key === ' ') {
		event.preventDefault();
		ehDownloadDialog.classList.toggle('hidden');
	}
});

var ehDownloadPauseBtn = document.createElement('button');
ehDownloadPauseBtn.type = 'button';
ehDownloadPauseBtn.className = 'ehD-pause';
ehDownloadPauseBtn.textContent = t('pause.pause');
ehDownloadPauseBtn.addEventListener('click', function(){
	if (!state.isPausing) {
		state.isPausing = true;
		ehDownloadPauseBtn.textContent = t('pause.resume');
		var myId = state.downloadId;
		
		if (setting['force-pause']) {
			// waiting Tampermonkey for transfering string to ArrayBuffer, it may stuck for a second 
			setTimeout(function(){
				if (myId !== state.downloadId) return;
				var indices = Array.from(state.inFlight);
				for (var i = 0; i < indices.length; i++) {
					var index = indices[i];
					var handle = state.fetchThread[index];
					if (handle && typeof handle.abort === 'function') handle.abort();

					var row = progressTableController.getCachedRow(index);
					if (row) {
						updateProgress(row, {
							status: t('progress.forcePaused'),
							progressText: ''
						});
					}

					state.inFlight.delete(index);
					requeuePage({ index: index, mode: 'page' });
				}
				updateTotalStatus();
			}, 0);
		}

		if (state.emptyAudio) {
			state.emptyAudio.pause();
		}
	}
	else {
		state.isPausing = false;
		ehDownloadPauseBtn.textContent = setting['force-pause'] ? t('pause.force') : t('pause.normal');

		checkFailed();
	}
});

var ehDownloadCancelBtn = document.createElement('button');
ehDownloadCancelBtn.type = 'button';
ehDownloadCancelBtn.className = 'ehD-cancel';
ehDownloadCancelBtn.textContent = t('dialog.cancelDownload');
ehDownloadCancelBtn.addEventListener('click', function () {
	cancelDownload();
});

var ehDownloadDialogActions = document.createElement('div');
ehDownloadDialogActions.className = 'ehD-dialog-actions';
ehDownloadDialogActions.appendChild(ehDownloadPauseBtn);
ehDownloadDialogActions.appendChild(ehDownloadCancelBtn);

var dialogController = createDialogController({
	getDialog: function () { return ehDownloadDialog; },
	getPauseButton: function () { return ehDownloadPauseBtn; }
});

window.addEventListener('focus', function(){
	state.windowFocused = true;
	updateTitleStatus();
});

window.addEventListener('blur', function(){
	state.windowFocused = false;
	updateTitleStatus();
});

var forceDownloadTips = document.createElement('div');
forceDownloadTips.className = 'ehD-force-download-tips';
forceDownloadTips.innerHTML = '<span class="ehD-force-download-tips-before"></span><a href="#" style="font-weight: bold; pointer-events: auto;" title=""><span class="ehD-force-download-tips-link"></span></a><span class="ehD-force-download-tips-after"></span>';
forceDownloadTips.getElementsByTagName('a')[0].addEventListener('click', function(event){
	// fixed permission denied on GreaseMonkey
	event.preventDefault();
	saveDownloaded(true);
});

var closeTips = document.createElement('div');
closeTips.className = 'ehD-close-tips';
closeTips.innerHTML = '<span class="ehD-close-tips-title"></span><br><br><span class="ehD-close-tips-detail"></span>';

function refreshUiText(derived) {
	if (derived) {
		state.needNumberImages = derived.needNumberImages;
	}
	if (ehDownloadBoxTitleText) ehDownloadBoxTitleText.textContent = t('box.title');
	var dialogTitle = ehDownloadDialog.querySelector('.ehD-dialog-title');
	if (dialogTitle) dialogTitle.textContent = t('box.title');
	if (peakHint) peakHint.setAttribute('title', t('box.peakHint'));
	if (ancientHint) ancientHint.setAttribute('title', t('box.ancientHint'));
	var actionLink = ehDownloadAction.querySelector('a');
	if (actionLink) actionLink.textContent = t('box.download');
	var numberLabel = ehDownloadNumberInput.querySelector('.ehD-number-label');
	if (numberLabel) numberLabel.textContent = t('box.numberImages');
	var rangeLabel = ehDownloadRange.querySelector('label');
	if (rangeLabel) {
		rangeLabel.setAttribute('title', t('box.range.title').replace(/&#13;/g, '\r'));
		var rangeText = rangeLabel.querySelector('.ehD-range-label');
		if (rangeText) rangeText.textContent = t('box.range');
		var rangeInput = rangeLabel.querySelector('input');
		if (rangeInput) rangeInput.setAttribute('placeholder', t('box.range.placeholder'));
	}
	var settingLink = ehDownloadSetting.querySelector('a');
	if (settingLink) settingLink.textContent = t('box.settings');
	var extendFilenameLabel = document.querySelector('.ehD-extend-filename-label');
	if (extendFilenameLabel) extendFilenameLabel.textContent = t('box.fileName');
	var extendDirnameLabel = document.querySelector('.ehD-extend-dirname-label');
	if (extendDirnameLabel) extendDirnameLabel.textContent = t('box.dirName');
	var forceBefore = forceDownloadTips.querySelector('.ehD-force-download-tips-before');
	if (forceBefore) forceBefore.textContent = t('dialog.forceDownloadTips.before');
	var forceLink = forceDownloadTips.querySelector('a');
	if (forceLink) {
		forceLink.setAttribute('title', t('dialog.forceDownloadTips.linkTitle'));
		var forceLinkText = forceLink.querySelector('.ehD-force-download-tips-link');
		if (forceLinkText) forceLinkText.textContent = t('dialog.forceDownloadTips.link');
	}
	var forceAfter = forceDownloadTips.querySelector('.ehD-force-download-tips-after');
	if (forceAfter) forceAfter.textContent = t('dialog.forceDownloadTips.after');
	var closeTitle = closeTips.querySelector('.ehD-close-tips-title');
	if (closeTitle) closeTitle.textContent = t('dialog.closeTips.title');
	var closeDetail = closeTips.querySelector('.ehD-close-tips-detail');
	if (closeDetail) closeDetail.textContent = t('dialog.closeTips.detail');
	var limitLink = ehDownloadBox.querySelector('.ehD-box-limit a');
	if (limitLink && limitLink.firstChild && limitLink.firstChild.nodeType === 3) {
		limitLink.firstChild.nodeValue = t('box.limit');
	}
	updateTotalStatus();
}

refreshUiText();

window.getzip = function(){
	saveDownloaded(true);
};

initSetting();

window.addEventListener('storage', function (event) {
	if (event && event.key === 'ehd-resolution') {
		state.resolutionSettingCache = null;
	}
	showImageLimits();
});

window.addEventListener('beforeunload', function(event){
	function clearRubbish(){
		for (var i = 0; i < state.fetchThread.length; i++) {
			if (typeof state.fetchThread[i] !== 'undefined' && 'abort' in state.fetchThread[i]) state.fetchThread[i].abort();
		}
	}
	if (state.isDownloading || state.isPausing || state.isSaving) {
		document.body.appendChild(closeTips);

		setTimeout(function(){
			document.body.removeChild(closeTips);
		}, 100);

		event.returnValue = t('dialog.beforeUnload');
		return event.returnValue;
	}
	clearRubbish();
});
