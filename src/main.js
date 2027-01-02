'use strict';

import './core/set-immediate-shim.js';
import JSZip from 'jszip';
import { compareVersions, patchTMSerializedGMXhr } from './vendor/tm-patch.js';
import { ehDownloadRegex } from './core/regex.js';
import { replaceHTMLEntites } from './core/html-entities.js';
import { getSafeName as getSafeNamePure, getReplacedName as getReplacedNamePure, renameImages, formatImageNumber, sanitizeZipPath, sanitizeZipFileName } from './core/filename.js';
import { parsePagesRange } from './core/parse/pages-range.js';
import { parseImagePage } from './core/parse/image-page.js';
import { classifyImageResponse } from './core/parse/response.js';
import { parseMpvResponse } from './core/parse/mpv.js';
import { parseImageLimits, parseResolutionSetting } from './core/parse/limits.js';
import { SETTING_KEY, normalizeSetting, migrateSetting, applyTheme, loadSetting, saveSetting, flushSetting } from './core/settings.js';
import { getGalleryDisplayTitle, normalizeGalleryTitleMode } from './core/gallery-title.js';
import { readGalleryMeta, isRecentGallery, isAncientGallery, invalidateDonatorCache } from './core/gallery-meta.js';
import { isInPeakHours } from './core/time.js';
import { getSha1Checksum } from './core/checksum.js';
import { createGenerateConfig, buildZipStream, clearZip as clearZipEntries, normalizeZipData } from './core/zip/zip-builder.js';
import { createPageEntry, createZipPartCollector } from './core/zip/zip-parts.js';
import { formatZipPartName, resolveZipPartBudgetBytes } from './core/zip/part-policy.js';
import { downloadBlob, saveWithFileSystemAccess } from './core/zip/save.js';
import { isFileSystemAccessSupported, pickSaveFileHandle } from './core/fs/file-system-access.js';
import { t, setLanguage } from './i18n/index.js';
import { gmRequest, gmXmlHttpRequest } from './core/net/gm-request.js';
import { fetchPage, fetchPageWithRetry, fetchPagesPool, PAGE_FETCH_CONCURRENCY, isAbortError } from './core/net/fetch-page.js';
import { createDownloadHelpers } from './core/download/helpers.js';
import { createImageResponseHandlers } from './core/download/image-fetcher.js';
import { normalizeConvertMode, needsImageConversion, convertImageBytes } from './core/download/image-convert.js';
import { normalizePageList, mergeExcludedPages, qrPagesInRange } from './core/qr-filter.js';
import { detectQrInBytes, guessImageMime, parseContentTypeHeader } from './core/qr-image.js';
import { createQrScanner } from './core/qr-scanner.js';
import { state, resetDownloadState, isPageDone } from './core/state.js';
import { createScheduler, createPendingQueue, requeuePage } from './core/download/scheduler.js';
import { LIMITS_CACHE_TTL, LIMITS_MAX_RETRIES, RESOLUTION_CACHE_TTL, RESOLUTION_MAX_RETRIES, FS_STREAM_THRESHOLD_MB, LARGE_GALLERY_WARN_MB, LARGE_GALLERY_WARN_PAGES, ESTIMATED_PAGE_SIZE_MB, PAGE_LIST_CACHE_MAX_ENTRIES, DOWNLOAD_LIST_MAX_ITEMS, VIEWER_IMAGE_CACHE_MAX_ENTRIES, VIEWER_IMAGE_CACHE_MAX_BYTES, VIEWER_IMAGE_MODES, VIEWER_IMAGE_CONCURRENCY, VIEWER_IMAGE_MAX_AUTO_RETRIES, VIEWER_IMAGE_RETRY_DELAY_MS, QR_FILTER_MAX_DIMENSION, QR_FILTER_THUMB_CONCURRENCY, QR_FILTER_CHUNK_DELAY_MS } from './core/constants.js';
import { createPageListCache } from './core/page-list-cache.js';
import { createPageListLoader } from './core/page-list-loader.js';
import { createViewerImageCache, loadViewerFullImage, revokeViewerImageEntry } from './core/viewer-image.js';
import { createProgressTable, updateProgress } from './ui/progress-table.js';
import { createVisibilityHandler } from './ui/visibility.js';
import { createDownloadList, resolveSelectedPages } from './core/download-list.js';
import { createDerivedCache } from './core/derived-cache.js';
import { createDownloadLog } from './core/download-log.js';
import { createQueueRunner, isProgressPatch } from './core/queue-runner.js';
import { normalizeFavoriteHost, normalizeFavoriteCategory, favoriteCategoryLabel, fetchFavoriteCategories, addGalleryToFavorites } from './core/favorites.js';
import { parseListingRows, parseGalleryRefFromUrl, isGalleryUrl, isListingDoc } from './core/parse/listing.js';
import { createGalleryContext, loadGalleryContext, getPageIndexFromLocation, parseGalleryPageDoc, parseGalleryPages, parseGalleryPageCount } from './core/gallery-context.js';
import { mountWidget } from './ui/widget.js';
import { mountListingButtons } from './ui/listing-buttons.js';
import { fmtNum, formatSize, tp, launcherInfo, statusLabel } from './ui/format.js';

window.JSZip = JSZip;

console.log('[EHD] E-Hentai / ExHentai Ultimate is running.');
console.log('[EHD] Bugs Report >', 'https://github.com/yuxic9894/e-hentai-exhentai-ultimate/issues');
console.log('[EHD] To report a bug, it\'s recommended to provide the logs started with "[EHD]", thanks. =w=');

var gmInfo = (typeof GM_info !== 'undefined' && GM_info) || {};
var gmScript = gmInfo.script && typeof gmInfo.script === 'object' ? gmInfo.script : {};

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
state.isTor = location.hostname === 'exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion';
state.sharedTextDecoder = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
var emptyAudioFile = 'data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU3LjcxLjEwMAAAAAAAAAAAAAAA/+M4wAAAAAAAAAAAAEluZm8AAAAPAAAAEAAABVgANTU1NTU1Q0NDQ0NDUFBQUFBQXl5eXl5ea2tra2tra3l5eXl5eYaGhoaGhpSUlJSUlKGhoaGhoaGvr6+vr6+8vLy8vLzKysrKysrX19fX19fX5eXl5eXl8vLy8vLy////////AAAAAExhdmM1Ny44OQAAAAAAAAAAAAAAACQCgAAAAAAAAAVY82AhbwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+MYxAALACwAAP/AADwQKVE9YWDGPkQWpT66yk4+zIiYPoTUaT3tnU487uNhOvEmQDaCm1Yz1c6DPjbs6zdZVBk0pdGpMzxF/+MYxA8L0DU0AP+0ANkwmYaAMkOKDDjmYoMtwNMyDxMzDHE/MEsLow9AtDnBlQgDhTx+Eye0GgMHoCyDC8gUswJcMVMABBGj/+MYxBoK4DVpQP8iAtVmDk7LPgi8wvDzI4/MWAwK1T7rxOQwtsItMMQBazAowc4wZMC5MF4AeQAGDpruNuMEzyfjLBJhACU+/+MYxCkJ4DVcAP8MAO9J9THVg6oxRMGNMIqCCTAEwzwwBkINOPAs/iwjgBnMepYyId0PhWo+80PXMVsBFzD/AiwwfcKGMEJB/+MYxDwKKDVkAP8eAF8wMwIxMlpU/OaDPLpNKkEw4dRoBh6qP2FC8jCJQFcweQIPMHOBtTBoAVcwOoCNMYDI0u0Dd8ANTIsy/+MYxE4KUDVsAP8eAFBVpgVVPjdGeTEWQr0wdcDtMCeBgDBkgRgwFYB7Pv/zqx0yQQMCCgKNgonHKj6RRVkxM0GwML0AhDAN/+MYxF8KCDVwAP8MAIHZMDDA3DArAQo3K+TF5WOBDQw0lgcKQUJxhT5sxRcwQQI+EIPWMA7AVBoTABgTgzfBN+ajn3c0lZMe/+MYxHEJyDV0AP7MAA4eEwsqP/PDmzC/gNcwXUGaMBVBIwMEsmB6gaxhVuGkpoqMZMQjooTBwM0+S8FTMC0BcjBTgPwwOQDm/+MYxIQKKDV4AP8WADAzAKQwI4CGPhWOEwCFAiBAYQnQMT+uwXUeGzjBWQVkwTcENMBzA2zAGgFEJfSPkPSZzPXgqFy2h0xB/+MYxJYJCDV8AP7WAE0+7kK7MQrATDAvQRIwOADKMBuA9TAYQNM3AiOSPjGxowgHMKFGcBNMQU1FMy45OS41VVU/31eYM4sK/+MYxKwJaDV8AP7SAI4y1Yq0MmOIADGwBZwwlgIJMztCM0qU5TQPG/MSkn8yEROzCdAxECVMQU1FMy45OS41VTe7Ohk+Pqcx/+MYxMEJMDWAAP6MADVLDFUx+4J6Mq7NsjN2zXo8V5fjVJCXNOhwM0vTCDAxFpMYYQU+RlVMQU1FMy45OS41VVVVVVVVVVVV/+MYxNcJADWAAP7EAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxOsJwDWEAP7SAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxPMLoDV8AP+eAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxPQL0DVcAP+0AFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV';

var dateOffset = new Date().getTimezoneOffset() * 60000;
Object.defineProperty(JSZip.defaults, 'date', {
	get: function() {
		return new Date(Date.now() - dateOffset);
	}
});

var downloadList = null;
var derivedCache = createDerivedCache();
var runner = null;
var widget = null;
var listingButtons = null;
var listingRefs = [];
var listingDetails = {};
var listingDraftOptions = {};
var currentContext = null;
var currentDraftOptions = { range: '', numberImages: null, fileName: '', dirName: '' };
var pageListCache = createPageListCache(PAGE_LIST_CACHE_MAX_ENTRIES);
var pageListLoaders = new Map();
var pageListRequestSeq = 0;
var downloadLog = createDownloadLog({ limit: 200 });
var zipSession = null;
var lastZipProgressTime = 0;
var favoriteCategories = null;
var favoriteCategoriesHost = '';
var favoriteCategoriesAt = 0;
var favoriteCategoriesRequest = null;
var FAVORITE_CATEGORIES_TTL = 5 * 60 * 1000;

function logEvent(key, params, level) {
	downloadLog.add(key, params, level);
	scheduleWidgetRefresh();
}
var viewerImageCache = createViewerImageCache(VIEWER_IMAGE_CACHE_MAX_ENTRIES, VIEWER_IMAGE_CACHE_MAX_BYTES);
var viewerImagePending = new Map();
var viewerImageErrors = new Map();
var viewerImageAutoRetries = new Map();
var viewerImageVisibleKeys = new Set();
var viewerImageVisibleNow = null;
var viewerImageQueue = [];
var viewerImageActiveCount = 0;
var viewerImagePumpTimer = null;
var viewerImageGeneration = 0;
var viewerImageGalleryKey = '';
var viewerImageModeState = 'resample';
var viewerPrefetchTimer = null;
var viewerPrefetchKey = null;
var lastViewerContext = null;
var lastLoggedViewerKey = '';
var refreshTimer = null;
var limitsTimer = null;
var mq = null;

function shouldMount() {
	if (window.top !== window.self) return false;
	var path = location.pathname || '';
	var skip = [/^\/gallerypopups\.php/i, /^\/mpv\//i, /^\/uconfig\.php/i, /^\/gallerytorrents\.php/i, /^\/act\.php/i, /^\/api\.php/i, /^\/news\.php/i];
	for (var i = 0; i < skip.length; i++) {
		if (skip[i].test(path)) return false;
	}
	return true;
}

function detectScenario() {
	if (isGalleryUrl(location.href)) return 'gallery';
	if (isListingDoc(document) && listingRefs.length > 0) return 'listing';
	return 'none';
}

function getCurrentGalleryRef() {
	return parseGalleryRefFromUrl(location.href);
}

function getCurrentGalleryContext() {
	var ref = getCurrentGalleryRef();
	if (!ref) return null;
	if (currentContext && currentContext.gid === ref.gid && currentContext.token === ref.token && currentContext.isLive) return currentContext;
	currentContext = createGalleryContext(document, ref);
	currentContext.pageIndex = getPageIndexFromLocation(location);
	return currentContext;
}

function galleryRefFromContext(ctx) {
	return {
		title: ctx.title,
		subtitle: ctx.subtitle,
		category: ctx.category,
		uploader: ctx.uploader,
		pages: ctx.pages,
		thumb: ctx.thumb,
		thumbSprite: ctx.thumbSprite || null,
		sizeKB: ctx.fileSizeKB,
		posted: ctx.posted
	};
}

function getListingRefs() {
	return listingRefs;
}

var listingRefsContainer = null;
var listingRefsText = null;
var listingRefsRowCount = -1;

function refreshListingRefs() {
	var container = document.querySelector('table.itg, div.itg.gld, div.itg');
	var text = container ? (container.textContent || '') : null;
	var rowCount = container ? container.querySelectorAll('tr, .gl1t').length : 0;
	if (container && container === listingRefsContainer && text === listingRefsText && rowCount === listingRefsRowCount) return false;
	listingRefsContainer = container;
	listingRefsText = text;
	listingRefsRowCount = rowCount;
	listingRefs = parseListingRows(document, location.href);
	listingRefs.forEach(function (ref) {
		var extra = listingDetails[ref.gid];
		if (extra) Object.assign(ref, extra);
	});
	return true;
}

function refreshWidget() {
	if (refreshTimer !== null) {
		clearTimeout(refreshTimer);
		refreshTimer = null;
	}
	if (widget) widget.refresh();
}

function scheduleWidgetRefresh() {
	if (refreshTimer !== null) return;
	refreshTimer = setTimeout(function () {
		refreshTimer = null;
		if (widget) widget.refresh();
	}, 120);
}

function refreshAll() {
	refreshWidget();
	if (listingButtons) listingButtons.refresh();
}

function toast(text, duration) {
	if (widget) widget.toast(text, duration);
}

function getImageLimits() {
	var host = location.hostname;
	if (host === 'exhentai.org') host = 'e-hentai.org';
	return readJson('ehd-image-limits-' + host, { timestamp: 0 });
}

function getLimitsView() {
	var data = getImageLimits();
	var loading = !!state.limitsLoading;
	var timestamp = Number(data.timestamp) || 0;
	var ipBanExpiresAt = Number(data.ipBanExpiresAt) || 0;
	var ipBanRemainingMs = ipBanExpiresAt > 0 ? Math.max(0, ipBanExpiresAt - Date.now()) : 0;
	var mode = data.mode === 'account' || data.mode === 'ip' ? data.mode : null;
	var restricted = !!data.restricted;
	var lastFetchOk = data.lastFetchOk === undefined ? timestamp > 0 : !!data.lastFetchOk;
	var lastError = typeof data.lastError === 'string' ? data.lastError : '';
	var base = { loading: loading, timestamp: timestamp, lastFetchOk: lastFetchOk, lastError: lastError };
	if (data.suspended) return Object.assign({ suspended: true, ipBanned: false, cur: null, total: null, available: null, ipBanExpiresAt: 0, ipBanRemainingMs: 0, mode: null, restricted: false }, base);
	if (data.ipBanned) return Object.assign({ suspended: false, ipBanned: true, cur: null, total: null, available: null, ipBanExpiresAt: ipBanExpiresAt, ipBanRemainingMs: ipBanRemainingMs, mode: null, restricted: false }, base);
	if (mode === 'ip') return Object.assign({ suspended: false, ipBanned: false, cur: null, total: null, available: null, ipBanExpiresAt: 0, ipBanRemainingMs: 0, mode: 'ip', restricted: restricted }, base);
	if (data.cur == null || data.total == null) return Object.assign({ suspended: false, ipBanned: false, cur: null, total: null, available: null, ipBanExpiresAt: 0, ipBanRemainingMs: 0, mode: mode, restricted: false }, base);
	var cur = Number(data.cur) || 0;
	var total = Number(data.total) || 0;
	return Object.assign({ suspended: false, ipBanned: false, cur: cur, total: total, available: Math.max(0, total - cur), ipBanExpiresAt: 0, ipBanRemainingMs: 0, mode: mode || 'account', restricted: false }, base);
}

function saveImageLimits(host, data) {
	try {
		localStorage.setItem('ehd-image-limits-' + host, JSON.stringify(data));
	}
	catch (e) {
		console.warn('[EHD] Failed to save image limits.', e);
	}
}

function limitsErrorReason(error) {
	var kind = error && error.kind;
	if (kind === 'timeout') return 'timeout';
	if (kind === 'error' || kind === 'request') return 'network';
	return kind || 'network';
}

function markLimitsFailure(host, reason) {
	var latest = getImageLimits();
	latest.lastFetchOk = false;
	latest.lastError = reason || 'network';
	saveImageLimits(host, latest);
	refreshAll();
}

function startLimitsPolling() {
	if (limitsTimer !== null) return;
	loadImageLimits(true);
	limitsTimer = setInterval(loadImageLimits, 60000);
}

function loadImageLimits(forced, host) {
	if (!state.visibleState) return;
	if (state.limitsLoading) return;
	host = host || location.hostname;
	if (host === 'exhentai.org') host = 'e-hentai.org';
	var url = 'https://' + host + '/home.php';
	var preData = getImageLimits();
	if (!forced && new Date() - preData.timestamp < LIMITS_CACHE_TTL) return;
	console.log('[EHD] Request Image Limits From ' + host);
	state.limitsLoading = true;
	var attempt = 0;
	var request = function () {
		var handle = gmRequest({ method: 'GET', url: url, timeout: 300000 });
		state.limitsRequestHandle = handle;
		handle.promise.then(function (res) {
			state.limitsRequestHandle = null;
			state.limitsLoading = false;
			var responseText = res && res.responseText;
			if (!responseText) {
				markLimitsFailure(host, 'empty');
				return;
			}
			preData.timestamp = new Date().getTime();
			var parsedLimits = parseImageLimits(responseText);
			if (!parsedLimits) {
				markLimitsFailure(host, 'parse');
				return;
			}
			if (parsedLimits.suspended) {
				preData.suspended = true;
				delete preData.ipBanned;
				delete preData.ipBanExpiresIn;
				delete preData.ipBanExpiresAt;
				delete preData.mode;
				delete preData.restricted;
			}
			else if (parsedLimits.ipBanned) {
				preData.ipBanned = true;
				delete preData.suspended;
				delete preData.mode;
				delete preData.restricted;
				if (parsedLimits.ipBanExpiresIn != null) {
					preData.ipBanExpiresIn = parsedLimits.ipBanExpiresIn;
					preData.ipBanExpiresAt = preData.timestamp + parsedLimits.ipBanExpiresIn * 1000;
				}
				else {
					delete preData.ipBanExpiresIn;
					delete preData.ipBanExpiresAt;
				}
			}
			else if (parsedLimits.mode === 'ip') {
				preData.mode = 'ip';
				preData.restricted = !!parsedLimits.restricted;
				delete preData.cur;
				delete preData.total;
				preData.donatorPower = parsedLimits.donatorPower;
				delete preData.suspended;
				delete preData.ipBanned;
				delete preData.ipBanExpiresIn;
				delete preData.ipBanExpiresAt;
			}
			else {
				preData.cur = parsedLimits.cur;
				preData.total = parsedLimits.total;
				if (!parsedLimits.complete) {
					markLimitsFailure(host, 'parse');
					return;
				}
				preData.mode = 'account';
				preData.restricted = false;
				preData.donatorPower = parsedLimits.donatorPower;
				delete preData.suspended;
				delete preData.ipBanned;
				delete preData.ipBanExpiresIn;
				delete preData.ipBanExpiresAt;
			}
			preData.lastFetchOk = true;
			delete preData.lastError;
			console.log('[EHD] Image Limits >', JSON.stringify(preData));
			saveImageLimits(host, preData);
			invalidateDonatorCache();
			refreshAll();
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
				markLimitsFailure(host, limitsErrorReason(error));
				return;
			}
			if (attempt < LIMITS_MAX_RETRIES) {
				attempt++;
				request();
				return;
			}
			state.limitsLoading = false;
			markLimitsFailure(host, limitsErrorReason(error));
		});
	};
	request();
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

function getResolutionSetting(forced) {
	var url = '/uconfig.php';
	var preData = readResolutionSetting();
	if (!forced && new Date() - preData.timestamp < RESOLUTION_CACHE_TTL) return;
	if (state.resolutionLoading) return;
	if (state.isTor) {
		writeResolutionSetting({ withoutHentaiAtHome: 0, resolution: 0, timestamp: Date.now() });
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
			refreshAll();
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

function isMPVAvailable() {
	var curData = readResolutionSetting();
	return !!curData.mpvAvailable;
}

function getDerivedEnv() {
	return {
		setting: setting,
		resolutionSetting: readResolutionSetting(),
		forceResized: setting['download-image'] === 'resample',
		isTor: state.isTor,
		now: Date.now()
	};
}

function getSafeName(str, ignoreSlash) {
	return getSafeNamePure(str, ignoreSlash);
}

function resolveFileNames(ctx, options) {
	var meta = {
		gid: ctx.gid,
		token: ctx.token,
		title: ctx.title,
		subtitle: ctx.subtitle,
		category: ctx.category,
		uploader: ctx.uploader
	};
	var dirTemplate = options.dirName || setting['dir-name'] || '{gid}_{token}';
	var fileTemplate = options.fileName || setting['file-name'] || '{title}';
	var dirName = getReplacedNamePure(dirTemplate, meta);
	var fileName = getReplacedNamePure(fileTemplate, meta);
	if (dirName.trim() === '/') dirName = '';
	dirName = sanitizeZipPath(dirName);
	fileName = sanitizeZipFileName(fileName);
	if (!fileName) fileName = sanitizeZipFileName(ctx.gid + '_' + ctx.token);
	return { dirName: dirName, fileName: fileName };
}

function resolveEffectiveOptions(item) {
	var opts = (item && item.options) || {};
	return {
		range: opts.range || '',
		numberImages: typeof opts.numberImages === 'boolean' ? opts.numberImages : !!setting['number-images'],
		fileName: opts.fileName || '',
		dirName: opts.dirName || '',
		excludedPages: Array.isArray(opts.excludedPages) ? opts.excludedPages : []
	};
}

function getCurrentOptions() {
	var item = downloadList ? downloadList.findByGid(currentContext ? currentContext.gid : '') : null;
	if (item) return resolveEffectiveOptions(item);
	return {
		range: currentDraftOptions.range || '',
		numberImages: typeof currentDraftOptions.numberImages === 'boolean' ? currentDraftOptions.numberImages : !!setting['number-images'],
		fileName: currentDraftOptions.fileName || '',
		dirName: currentDraftOptions.dirName || '',
		excludedPages: Array.isArray(currentDraftOptions.excludedPages) ? currentDraftOptions.excludedPages.slice() : []
	};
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

function pushDialogText(str) {
	console.log('[EHD] ' + String(str == null ? '' : str).trim());
}

var qrRangeCheckTimer = null;
var qrDownloadChain = Promise.resolve();

function formatQrPageList(pages) {
	var list = normalizePageList(pages);
	if (!list.length) return '';
	var sep = t('qr.sep');
	var max = 20;
	if (list.length <= max) return t('qr.pages', { pages: list.join(sep) });
	return t('qr.pagesMore', { pages: list.slice(0, max).join(sep), n: list.length });
}

function getQrCachedPages(ref) {
	var gid = String(ref && ref.gid || '');
	if (!gid) return null;
	var pages = [];
	var seen = {};
	var totalPages = Number(ref && ref.pages) || 0;
	var perPage = 0;
	var pageCount = 0;
	var complete = false;
	var keys = ['current:' + gid, 'listing:' + gid];
	var queued = downloadList ? downloadList.findByGid(gid) : null;
	if (queued) keys.unshift(queued.id);
	for (var i = 0; i < keys.length; i++) {
		var cached = pageListCache.get(keys[i]);
		if (!cached) continue;
		if (!totalPages) totalPages = Number(cached.totalPages) || 0;
		if (!perPage) perPage = Number(cached.perPage) || 0;
		if (!pageCount) pageCount = Number(cached.pageCount) || 0;
		if (cached.complete) complete = true;
		(cached.pages || []).forEach(function (page) {
			if (!page || !(page.index >= 1) || seen[page.index]) return;
			seen[page.index] = true;
			pages.push(page);
		});
	}
	var live = getCurrentGalleryContext();
	if (live && String(live.gid) === gid && Number(live.pageIndex || 0) === 0 && Array.isArray(live.pageList) && live.pageList.length) {
		if (!totalPages) totalPages = Number(live.pages) || 0;
		if (!perPage) perPage = live.pageList.length;
		if (!pageCount) pageCount = Number(live.pageCount) || 0;
		live.pageList.forEach(function (page) {
			if (!page || !(page.index >= 1) || seen[page.index]) return;
			seen[page.index] = true;
			pages.push(page);
		});
	}
	if (!pages.length && !totalPages) return null;
	pages.sort(function (a, b) { return a.index - b.index; });
	if (!perPage && pages.length) {
		var contiguous = 0;
		for (var n = 1; n <= pages.length; n++) {
			if (seen[n]) contiguous++;
			else break;
		}
		if (contiguous > 0 && contiguous <= 40 && pages.length === contiguous) perPage = contiguous;
	}
	return {
		pages: pages,
		totalPages: totalPages,
		perPage: perPage || 40,
		pageCount: pageCount,
		complete: complete
	};
}

function fetchQrGalleryPage(url, opts) {
	opts = opts || {};
	return fetchPageWithRetry(url, {
		transport: transportFor(url),
		timeout: 30000,
		maxRetries: setting['retry-count'],
		isActive: opts.isActive
	});
}

function fetchQrImageBytes(url, opts) {
	opts = opts || {};
	var headers = {};
	if (opts.referer) headers.Referer = opts.referer;
	var handle = gmRequest({
		method: 'GET',
		url: url,
		responseType: 'arraybuffer',
		timeout: 20000,
		headers: headers
	});
	var promise = handle.promise.then(function (res) {
		if (!res || res.status !== 200 || !res.response) throw new Error('Failed to fetch QR thumbnail');
		var contentType = parseContentTypeHeader(res.responseHeaders) || guessImageMime(url);
		return { bytes: res.response, contentType: contentType };
	});
	return { promise: promise, abort: handle.abort };
}

function detectQrThumbBytes(bytes, page, contentType) {
	return detectQrInBytes(bytes, {
		contentType: contentType,
		sprite: page && page.sprite ? page.sprite : null,
		maxDimension: 0
	});
}

function detectQrFullImageBytes(bytes, meta) {
	return detectQrInBytes(bytes, {
		contentType: meta && meta.contentType ? meta.contentType : '',
		fileName: meta && meta.fileName ? meta.fileName : '',
		maxDimension: QR_FILTER_MAX_DIMENSION
	});
}

var qrScanner = createQrScanner({
	isEnabled: function () { return !!setting['qr-filter']; },
	getCachedPages: getQrCachedPages,
	fetchPage: fetchQrGalleryPage,
	fetchImage: fetchQrImageBytes,
	parsePageDoc: parseGalleryPageDoc,
	parsePages: parseGalleryPages,
	parsePageCount: parseGalleryPageCount,
	createContext: createGalleryContext,
	detectThumb: detectQrThumbBytes,
	detectImage: detectQrFullImageBytes,
	thumbConcurrency: QR_FILTER_THUMB_CONCURRENCY,
	chunkDelayMs: QR_FILTER_CHUNK_DELAY_MS
});

function qrRefFromItem(item) {
	return {
		gid: item.gid,
		token: item.token,
		url: item.url,
		host: item.host,
		pages: Number(item.totalPages) || Number(item.pages) || 0
	};
}

function mergeQrExcludedIntoItem(itemId, qrPages) {
	if (!downloadList || !itemId) return null;
	var current = downloadList.getItem(itemId);
	if (!current) return null;
	var existing = Array.isArray(current.options.excludedPages) ? current.options.excludedPages : [];
	var merged = mergeExcludedPages(existing, qrPages);
	if (merged.join(',') === existing.join(',')) return current;
	return downloadList.update(itemId, { options: { excludedPages: merged } });
}

function startQrExclusionScan(item, ref) {
	if (!item || !setting['qr-filter']) return;
	var scanRef = qrRefFromItem(item);
	if (ref && ref.host && !scanRef.host) scanRef.host = ref.host;
	var options = resolveEffectiveOptions(item);
	var totalPages = Math.max(Number(item.totalPages) || 0, Number(item.pages) || 0, Number(ref && ref.pages) || 0);
	qrScanner.scanGallery(scanRef, {
		range: options.range,
		excludedPages: options.excludedPages,
		totalPages: totalPages
	}, {
		isActive: function () {
			if (!setting['qr-filter']) return false;
			return !!(downloadList && downloadList.getItem(item.id));
		},
		onQrPages: function (qrPages) {
			if (!setting['qr-filter']) return;
			mergeQrExcludedIntoItem(item.id, qrPages);
		}
	}).then(function (result) {
		if (!setting['qr-filter'] || !result || result.cancelled || !result.qr || !result.qr.length) return;
		var current = downloadList ? downloadList.getItem(item.id) : null;
		if (!current) return;
		mergeQrExcludedIntoItem(item.id, result.qr);
		toast(t('qr.addExcluded', { pages: formatQrPageList(result.qr) }), 4000);
	});
}

function runQrRangeScan(ref, options, totalPages, callbacks) {
	if (!setting['qr-filter'] || !ref) return;
	callbacks = callbacks || {};
	qrScanner.scanGallery(ref, {
		range: options.range,
		excludedPages: options.excludedPages,
		totalPages: totalPages
	}, {
		isActive: callbacks.isActive,
		onQrPages: callbacks.onQrPages
	}).then(function (result) {
		if (!setting['qr-filter'] || !result || result.cancelled) return;
		var total = result.totalPages || totalPages;
		var qrPages = qrPagesInRange(result.qr, options.range, total);
		if (!qrPages.length) return;
		if (typeof callbacks.onQrPages === 'function') callbacks.onQrPages(qrPages);
		toast(t('qr.rangeExcluded', { pages: formatQrPageList(qrPages) }), 4000);
	});
}

function scheduleQrRangeCheckForItem(itemId) {
	if (!setting['qr-filter'] || !itemId) return;
	setTimeout(function () {
		if (!setting['qr-filter'] || !downloadList) return;
		var item = downloadList.getItem(itemId);
		if (!item) return;
		var options = resolveEffectiveOptions(item);
		var totalPages = Math.max(Number(item.totalPages) || 0, Number(item.pages) || 0);
		runQrRangeScan(qrRefFromItem(item), options, totalPages, {
			isActive: function () {
				return !!setting['qr-filter'] && !!(downloadList && downloadList.getItem(itemId));
			},
			onQrPages: function (qrPages) {
				if (!setting['qr-filter']) return;
				mergeQrExcludedIntoItem(itemId, qrPages);
			}
		});
	}, 0);
}

function scheduleQrRangeCheckForCurrentDraft() {
	if (!setting['qr-filter']) return;
	if (qrRangeCheckTimer !== null) clearTimeout(qrRangeCheckTimer);
	qrRangeCheckTimer = setTimeout(function () {
		qrRangeCheckTimer = null;
		if (!setting['qr-filter']) return;
		var item = currentContext && downloadList ? downloadList.findByGid(currentContext.gid) : null;
		if (item) {
			scheduleQrRangeCheckForItem(item.id);
			return;
		}
		var ref = getCurrentGalleryRef();
		if (!ref) return;
		var ctx = getCurrentGalleryContext();
		var fullRef = Object.assign({}, ref, ctx ? galleryRefFromContext(ctx) : {});
		var options = getCurrentOptions();
		var totalPages = Math.max(Number(ctx && ctx.pages) || 0, Number(ref.pages) || 0);
		runQrRangeScan(fullRef, options, totalPages, {
			isActive: function () {
				return !!setting['qr-filter'] && !(currentContext && downloadList && downloadList.findByGid(currentContext.gid));
			},
			onQrPages: function (qrPages) {
				if (!setting['qr-filter']) return;
				var currentItem = currentContext && downloadList ? downloadList.findByGid(currentContext.gid) : null;
				if (currentItem) {
					mergeQrExcludedIntoItem(currentItem.id, qrPages);
					return;
				}
				currentDraftOptions.excludedPages = mergeExcludedPages(currentDraftOptions.excludedPages, qrPages);
				refreshAll();
			}
		});
	}, 450);
}

function scheduleQrRangeCheckForListingDraft(gid) {
	if (!setting['qr-filter'] || !gid) return;
	setTimeout(function () {
		if (!setting['qr-filter'] || !downloadList) return;
		var queued = downloadList.findByGid(gid);
		if (queued) {
			scheduleQrRangeCheckForItem(queued.id);
			return;
		}
		var ref = findListingRef(gid);
		if (!ref) return;
		var options = Object.assign({ range: '', excludedPages: [] }, listingDraftOptions[gid] || {});
		var totalPages = Number(ref.pages) || 0;
		runQrRangeScan(ref, options, totalPages, {
			isActive: function () { return !!setting['qr-filter']; },
			onQrPages: function (qrPages) {
				if (!setting['qr-filter']) return;
				var current = Object.assign({ range: '', excludedPages: [] }, listingDraftOptions[gid] || {});
				current.excludedPages = mergeExcludedPages(current.excludedPages, qrPages);
				listingDraftOptions[gid] = current;
				refreshAll();
			}
		});
	}, 0);
}

function cancelQrScans() {
	if (qrRangeCheckTimer !== null) {
		clearTimeout(qrRangeCheckTimer);
		qrRangeCheckTimer = null;
	}
	if (qrScanner) qrScanner.cancelAll();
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

function finishDownload() {
	var itemId = state.currentItemId;
	var cancelled = state.cancelRequested;
	var failedCount = state.failedCount;
	var done = state.downloadedCount;
	var total = state.totalCount;
	var sizeMB = state.downloadedBytes / 1048576;
	state.cancelRequested = false;
	state.isDownloading = false;
	state.isPausing = false;
	state.pauseActions = null;
	state.activity = cancelled
		? { kind: 'failed', reason: t('list.error.cancelled') }
		: (failedCount > 0 ? { kind: 'failed', reason: t('list.error.network') } : { kind: 'done' });
	var item = itemId && downloadList ? downloadList.getItem(itemId) : null;
	var logParams = item ? { title: item.title || item.gid || '', subtitle: item.subtitle || '' } : { title: '', subtitle: '' };
	if (cancelled) logEvent('log.gallery.cancelled', logParams, 'warn');
	else if (failedCount > 0) logEvent('log.gallery.failed', { title: logParams.title, subtitle: logParams.subtitle, reason: failedCount === 1 ? t('list.error.partial.one') : t('list.error.partial', { n: failedCount }) }, 'error');
	else logEvent('log.gallery.done', logParams, 'success');
	if (item && runner) {
		if (cancelled) runner.reportFailed('cancelled', { failed: failedCount, done: done, total: total });
		else if (failedCount > 0) runner.reportFailed('partial', { failed: failedCount, done: done, total: total });
		else runner.reportDone({ sizeMB: sizeMB });
	}
	refreshAll();
}

function getZipPartBudgetBytes() {
	var deviceMemory = typeof navigator !== 'undefined' && navigator ? navigator.deviceMemory : undefined;
	return resolveZipPartBudgetBytes(deviceMemory);
}

function getZipPartFileName(part) {
	if (part.multi) return formatZipPartName(state.fileName, part.partNumber);
	return state.fileName + '.zip';
}

function logZipFailure(error) {
	logEvent('log.zip.failed', { reason: (error && error.message) || t('dialog.unknownError') }, 'error');
}

function deliverZipPart(part) {
	var name = getZipPartFileName(part);
	if (part.partNumber === 1) logEvent('log.zip.start', {}, 'info');
	if (part.isFinal) {
		state.activity = { kind: 'saving' };
		scheduleWidgetRefresh();
	}
	downloadBlob(part.blob, name);
	part.blob = null;
	logEvent('log.zip.done', { name: name }, 'success');
}

function createZipSession() {
	var myId = state.downloadId;
	var compressionLevel = Number(setting['compression-level']) || 0;
	return createZipPartCollector({
		budgetBytes: getZipPartBudgetBytes(),
		compressionLevel: compressionLevel,
		dirName: sanitizeZipPath(state.dirName),
		getImageMeta: function (index) {
			var item = state.imageList[index];
			if (!item) return { base: '', prefix: '' };
			var base = item._imageName != null ? item._imageName : item.imageName;
			var prefix = state.needNumberImages ? ((item.imageNumber || '') + (setting['number-separator'] || '')) : '';
			return { base: base || '', prefix: prefix };
		},
		onNameAllocated: function (index, name) {
			if (state.imageList[index]) state.imageList[index].imageName = name;
		},
		onPart: function (part) {
			if (myId !== state.downloadId) return;
			deliverZipPart(part);
		},
		onRelease: function (indices) {
			if (myId !== state.downloadId) return;
			for (var i = 0; i < indices.length; i++) {
				state.results.delete(indices[i]);
				state.savedPages.add(indices[i]);
			}
		},
		onProgress: function (meta) {
			var thisMetaTime = Date.now();
			if (thisMetaTime - lastZipProgressTime < 300) return;
			lastZipProgressTime = thisMetaTime;
			state.activity = { kind: 'generating', percent: meta.percent };
			scheduleWidgetRefresh();
		},
		onError: function (error) {
			console.error('[EHD] An error occurred when generating Zip part.', error);
			logZipFailure(error);
		}
	});
}

function finalizeStreamingZip() {
	state.isSaving = true;
	var myId = state.downloadId;
	state.activity = { kind: 'generating' };
	lastZipProgressTime = 0;
	scheduleWidgetRefresh();
	var session = zipSession;
	Promise.resolve().then(function () {
		return session ? session.finalize() : { saved: false, parts: 0 };
	}).then(function () {
		if (myId !== state.downloadId) return;
		if (session && state.failed.size === 0) session.dispose();
		if (state.emptyAudio) state.emptyAudio.pause();
		state.isSaving = false;
		finishDownload();
	}).catch(function (error) {
		if (myId !== state.downloadId) return;
		console.error('[EHD] An error occurred when generating Zip file as Blob.', error);
		logZipFailure(error);
		state.isSaving = false;
		state.isDownloading = false;
		state.cancelRequested = false;
		if (runner) runner.reportFailed('network');
		refreshAll();
	});
}

function saveZipSnapshot() {
	var session = zipSession;
	if (!session) return;
	var myId = state.downloadId;
	state.isSaving = true;
	logEvent('log.zip.start', {}, 'info');
	Promise.resolve().then(function () {
		return session.snapshot();
	}).then(function (result) {
		if (myId !== state.downloadId) return;
		if (result && result.blob) {
			var name = getZipPartFileName(result);
			state.activity = { kind: 'saving' };
			scheduleWidgetRefresh();
			downloadBlob(result.blob, name);
			result.blob = null;
			logEvent('log.zip.done', { name: name }, 'success');
		}
		state.isSaving = false;
		refreshWidget();
	}).catch(function (error) {
		if (myId !== state.downloadId) return;
		console.error('[EHD] An error occurred when generating Zip file as Blob.', error);
		logZipFailure(error);
		state.isSaving = false;
		refreshWidget();
	});
}

function generateZip(isRetry, forced) {
	if (!state.zipLegacy) {
		if (forced) saveZipSnapshot();
		else finalizeStreamingZip();
		return;
	}
	state.isSaving = true;
	var myId = state.downloadId;
	state.activity = { kind: 'generating' };
	logEvent('log.zip.start', {}, 'info');
	scheduleWidgetRefresh();

	var saveToBlob = function (blob) {
		state.activity = { kind: 'saving' };
		scheduleWidgetRefresh();
		clearZip();
		downloadBlob(blob, state.fileName + '.zip');
		logEvent('log.zip.done', { name: state.fileName + '.zip' }, 'success');
		setTimeout(function () {
			blob = null;
		}, 10e3);
		if (!forced) {
			if (state.emptyAudio) state.emptyAudio.pause();
			state.isSaving = false;
			finishDownload();
		}
		else {
			state.isSaving = false;
			refreshWidget();
		}
	};

	var errorHandler = function (error) {
		if (myId !== state.downloadId) return;
		console.error('[EHD] An error occurred when generating Zip file as Blob.', error);
		logZipFailure(error);
		state.isSaving = false;
		if (!forced) {
			state.isDownloading = false;
			state.cancelRequested = false;
			if (runner) runner.reportFailed('network');
		}
		refreshAll();
	};

	var defaultHandle = function () {
		state.zip.generateAsync(blobConfig, onProgress).then(function (blob) {
			if (myId !== state.downloadId) return;
			saveToBlob(blob);
			blob = undefined;
		}).catch(errorHandler);
	};

	var saveWithStream = function (fileHandle) {
		state.activity = { kind: 'saving' };
		scheduleWidgetRefresh();
		var stream = buildZipStream(state.zip, streamConfig, onProgress);
		saveWithFileSystemAccess(stream, fileHandle).then(function () {
			if (myId !== state.downloadId) return;
			clearZip();
			logEvent('log.zip.done', { name: state.fileName + '.zip' }, 'success');
			if (!forced) {
				if (state.emptyAudio) state.emptyAudio.pause();
				state.isSaving = false;
				finishDownload();
			}
			else {
				state.isSaving = false;
				refreshWidget();
			}
		}).catch(function (error) {
			if (myId !== state.downloadId) return;
			console.error('[EHD] An error occurred when writing Zip file with File System Access API.', error);
			defaultHandle();
		});
	};

	try {
		var lastMetaTime = 0;
		var blobConfig = createGenerateConfig(setting, 'blob');
		var streamConfig = createGenerateConfig(setting, 'arraybuffer');
		var onProgress = function (meta) {
			var thisMetaTime = Date.now();
			if (thisMetaTime - lastMetaTime < 300) return;
			lastMetaTime = thisMetaTime;
			state.activity = { kind: 'generating', percent: meta.percent };
			scheduleWidgetRefresh();
		};
		var handlePromise = null;
		if (!forced && state.pendingSaveHandlePromise) {
			handlePromise = state.pendingSaveHandlePromise;
			state.pendingSaveHandlePromise = null;
		}
		if (handlePromise) {
			handlePromise.then(function (fileHandle) {
				if (myId !== state.downloadId) return;
				if (fileHandle) saveWithStream(fileHandle);
				else defaultHandle();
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

function commitStoredImage(data, index, convertedName) {
	if (!state.isDownloading) return;
	if (isPageDone(index)) return;
	if (state.userAborted.has(index) || state.failed.has(index)) return;
	var item = state.imageList[index];
	if (convertedName && item) {
		item._imageName = convertedName;
		item.imageName = convertedName;
	}
	var entry = null;
	if (!state.zipLegacy && zipSession) entry = createPageEntry(data, zipSession.compressionLevel);
	if (!state.zipLegacy && zipSession && entry) {
		state.results.set(index, true);
		zipSession.add(index, entry);
	}
	else {
		state.results.set(index, data);
	}
	state.failed.delete(index);
	state.userAborted.delete(index);
	state.inFlight.delete(index);
	state.downloadedCount++;
	delete state.speeds[index];
	if (data && typeof data.byteLength === 'number') state.downloadedBytes += data.byteLength;
	console.log('[EHD] Index >', index + 1, ' | RealIndex >', state.imageList[index]['realIndex'], ' | Name >', state.imageList[index]['imageName'], ' | RetryCount >', state.retryCount[index], ' | DownloadedCount >', state.downloadedCount, ' | FetchCount >', state.inFlight.size, ' | FailedCount >', state.failedCount);
	updateTotalStatus();
	if (!state.isPausing) checkFailed();
}

function storeResReady(res, index, meta) {
	if (!state.isDownloading) return;
	if (isPageDone(index)) return;
	if (state.userAborted.has(index) || state.failed.has(index)) return;
	var mode = normalizeConvertMode(setting['convert-image']);
	if (mode === 'none') {
		commitStoredImage(res, index, '');
		return;
	}
	var item = state.imageList[index] || {};
	var sourceName = item._imageName != null ? item._imageName : item.imageName;
	var contentType = meta && meta.contentType ? meta.contentType : '';
	if (!needsImageConversion(mode, contentType, sourceName)) {
		commitStoredImage(res, index, '');
		return;
	}
	var myId = state.downloadId;
	return convertImageBytes(res, {
		mode: mode,
		fileName: sourceName,
		contentType: contentType,
		log: function (message, error) {
			var text = String(message == null ? '' : message).replace(/^\[EHD\]\s*/, '');
			console.warn('[EHD] #' + (item.realIndex || (index + 1)) + ': ' + text, error || '');
		}
	}).then(function (result) {
		if (myId !== state.downloadId) return;
		if (result && result.converted) commitStoredImage(result.data, index, result.fileName);
		else commitStoredImage(res, index, '');
	});
}

function enqueueQrDownloadDetect(res, meta, fileName) {
	var task = function () {
		return qrScanner.detectImageBytes(res, {
			contentType: meta && meta.contentType ? meta.contentType : '',
			fileName: fileName || ''
		});
	};
	var run = qrDownloadChain.then(task, task);
	qrDownloadChain = run.then(function () {}, function () {});
	return run;
}

function skipQrDownloadPage(index) {
	if (isPageDone(index)) return;
	var item = state.imageList[index] || {};
	var realIndex = Number(item.realIndex) || (index + 1);
	state.results.delete(index);
	state.failed.delete(index);
	state.userAborted.delete(index);
	state.inFlight.delete(index);
	state.skippedPages.add(index);
	state.savedPages.add(index);
	if (!state.zipLegacy && zipSession) {
		try { zipSession.skip(index); } catch (e) {}
	}
	state.downloadedCount++;
	delete state.speeds[index];
	var row = progressTableController.getRow(index, '#' + realIndex + ': ' + (item.imageName || ''));
	updateProgress(row, {
		name: '#' + realIndex + ': ' + (item.imageName || ''),
		status: t('progress.skipped.qr'),
		progress: '1',
		progressText: '',
		class: 'ehD-pt-warning',
		state: 'skipped',
		error: t('progress.skipped.qr')
	});
	var gid = state.currentContext && state.currentContext.gid ? String(state.currentContext.gid) : '';
	if (gid) qrScanner.setResult(gid, realIndex, true);
	if (state.currentItemId && downloadList) {
		var current = downloadList.getItem(state.currentItemId);
		if (current) {
			var existing = Array.isArray(current.options.excludedPages) ? current.options.excludedPages : [];
			var merged = mergeExcludedPages(existing, [realIndex]);
			if (merged.join(',') !== existing.join(',')) {
				downloadList.update(current.id, { options: { excludedPages: merged } });
			}
		}
	}
	logEvent('log.page.qrSkipped', { page: realIndex }, 'info');
	console.log('[EHD] Index >', index + 1, ' | RealIndex >', realIndex, ' | Skipped QR code image >', item.imageName || '');
	updateTotalStatus();
	if (!state.isPausing) checkFailed();
}

function storeRes(res, index, meta) {
	if (!state.isDownloading) return;
	if (isPageDone(index)) return;
	if (state.userAborted.has(index) || state.failed.has(index)) return;
	if (!setting['qr-filter']) {
		storeResReady(res, index, meta);
		return;
	}
	var myId = state.downloadId;
	var item = state.imageList[index] || {};
	var sourceName = item._imageName != null ? item._imageName : item.imageName;
	return enqueueQrDownloadDetect(res, meta, sourceName).then(function (isQr) {
		if (myId !== state.downloadId) return;
		if (!state.isDownloading) return;
		if (isPageDone(index)) return;
		if (state.userAborted.has(index) || state.failed.has(index)) return;
		if (isQr === true && setting['qr-filter']) {
			skipQrDownloadPage(index);
			return;
		}
		storeResReady(res, index, meta);
	});
}

function getCurrentProgress() {
	var total = state.totalCount || 0;
	var done = state.downloadedCount || 0;
	var failed = state.failedCount || 0;
	var waiting = Math.max(0, total - done - failed);
	var percent = total > 0 ? Math.max(0, Math.min(100, Math.round((done / total) * 100))) : 0;
	var speedSum = 0;
	Object.keys(state.speeds).forEach(function (key) {
		speedSum += Number(state.speeds[key]) || 0;
	});
	var speed = '';
	if (speedSum > 0) speed = speedSum >= 1024 ? (speedSum / 1024).toFixed(2) + ' MB/s' : speedSum.toFixed(0) + ' KB/s';
	return {
		done: done,
		failed: failed,
		waiting: waiting,
		total: total,
		percent: percent,
		speed: speed,
		sizeMB: state.downloadedBytes / 1048576,
		pageStates: state.pageStates,
		activity: state.activity,
		paused: state.isPausing
	};
}

function buildInitialPageStates(total) {
	var out = [];
	var pageList = (state.currentContext && state.currentContext.pageList) || [];
	for (var i = 0; i < total; i++) {
		var realIndex = state.pagesRange.length ? state.pagesRange[i] : i + 1;
		var page = pageList[realIndex - 1];
		out.push({
			state: 'waiting',
			progress: 0,
			name: page && page.name ? page.name : '',
			realIndex: realIndex,
			retry: 0,
			error: ''
		});
	}
	return out;
}

function updateTotalStatus(immediate) {
	if (!state.isDownloading && !state.isPausing) {
		scheduleWidgetRefresh();
		return;
	}
	if (runner) runner.reportProgress(getCurrentProgress());
	if (immediate) refreshWidget();
	else scheduleWidgetRefresh();
}

var fetchCleanups = new Map();

var progressTableController = createProgressTable({
	getRealIndex: function (index) {
		return state.pagesRange.length ? state.pagesRange[index] : index + 1;
	},
	onAbort: handleRowAbort,
	onNameClick: handleRowNameClick,
	onUpdate: function (index, data) {
		var ps = state.pageStates[index];
		if (!ps) {
			ps = state.pageStates[index] = { state: 'waiting', progress: 0, name: '', retry: 0, error: '' };
		}
		if (data.state) ps.state = data.state;
		if (data.progress !== undefined && data.progress !== '') {
			var p = Number(data.progress);
			if (isFinite(p)) ps.progress = Math.max(0, Math.min(1, p));
		}
		if (data.state === 'done') ps.progress = 1;
		if (data.retry !== undefined) ps.retry = data.retry;
		if (data.error) ps.error = data.error;
		if (data.name) {
			var idx = String(data.name).indexOf(': ');
			if (idx >= 0) ps.name = String(data.name).slice(idx + 2);
		}
		scheduleWidgetRefresh();
	}
});

function handleRowAbort(index, row) {
	var cleanup = fetchCleanups.get(index);
	if (cleanup) {
		fetchCleanups.delete(index);
		cleanup();
	}
	if (!row || row.abort.getAttribute('data-inited-abort') !== '1') return;
	if (!state.isDownloading || isPageDone(index)) return;
	if (!state.inFlight.has(index) || state.failed.has(index)) return;
	state.userAborted.add(index);
	var handle = state.fetchThread[index];
	if (handle && typeof handle.abort === 'function') handle.abort();
	console.log('[EHD] #' + (index + 1) + ': Force Aborted By User');
	markFailed(row, t('progress.failed.aborted'), 'ehD-pt-warning');
	failedFetching(index, row, true);
	var realIndex = state.pagesRange.length ? state.pagesRange[index] : index + 1;
	toast(t('progress.page.abortedToast', { n: realIndex }));
}

function handleRowRetry(index) {
	if (!state.isDownloading || !state.failed.has(index) || isPageDone(index)) return;
	var ps = state.pageStates[index];
	if (!ps) {
		ps = state.pageStates[index] = {
			state: 'waiting',
			progress: 0,
			name: (state.imageList[index] && state.imageList[index].imageName) || '',
			realIndex: state.pagesRange.length ? state.pagesRange[index] : index + 1,
			retry: 0,
			error: ''
		};
	}
	state.retryCount[index] = 0;
	state.failed.delete(index);
	state.failedCount = Math.max(0, state.failedCount - 1);
	state.userAborted.delete(index);
	state.inFlight.delete(index);
	state.autoRetryRounds = 0;
	state.autoRetried.delete(index);
	ps.state = 'waiting';
	ps.progress = 0;
	ps.retry = 0;
	ps.error = '';
	var row = progressTableController.getCachedRow(index);
	if (row) {
		updateProgress(row, {
			status: t('progress.waiting'),
			progress: '0',
			progressText: '',
			class: '',
			state: 'waiting',
			retry: 0
		});
	}
	requeuePage({ index: index, mode: 'page' });
	requestDownload();
	updateTotalStatus();
	refreshWidget();
}

function handleRowNameClick(index, row) {
	if (!row || row.fileName.getAttribute('data-inited-click') !== '2') return;
	if (row.downloadId !== undefined && row.downloadId !== state.downloadId) return;
	var item = state.imageList[index];
	if (!item) return;
	var targetWindow = window.open(item['imageFinalURL'] || item['imageURL']);
	try {
		targetWindow.focus();
	}
	catch (e) {}
}

function saveDownloaded(forced) {
	if (!state.zipLegacy) {
		if (forced) saveZipSnapshot();
		else generateZip();
		return;
	}
	renameImages(state.imageList, { needNumberImages: state.needNumberImages, numberSeparator: setting['number-separator'] });
	var safeDirName = sanitizeZipPath(state.dirName);
	var target = safeDirName ? state.zip.folder(safeDirName) : state.zip;
	var keepResults = !forced && state.failedCount > 0 && state.failed.size > 0 && !state.cancelRequested;
	var data = null;
	for (var j = 0; j < state.totalCount; j++) {
		if (state.results.has(j)) {
			data = normalizeZipData(state.results.get(j));
			if (data === null) {
				state.results.delete(j);
				continue;
			}
			target.file(sanitizeZipFileName(state.imageList[j]['imageName']), data);
			data = null;
			if (!forced && !keepResults) state.results.delete(j);
		}
	}
	data = null;
	generateZip(false, forced);
	if (forced) {
		state.imageList.forEach(function (elem) {
			elem.imageName = elem._imageName;
		});
	}
}

function cancelDownload() {
	if (!state.isDownloading && !state.isPausing) return;
	state.cancelRequested = true;
	state.isPausing = false;
	state.isDownloading = false;
	abortAllRequests();
	fetchCleanups.forEach(function (cleanup) {
		try { cleanup(); } catch (e) {}
	});
	fetchCleanups.clear();
	state.pendingQueue = [];
	state.pauseActions = null;
	if (state.emptyAudio) state.emptyAudio.pause();
	updateTotalStatus();
	if (state.results.size > 0) {
		saveDownloaded();
	}
	else {
		finishDownload();
	}
	loadImageLimits(true);
}

function pauseCurrentDownload() {
	if (!state.isDownloading || state.isPausing) return;
	var pauseItem = state.currentItemId && downloadList ? downloadList.getItem(state.currentItemId) : null;
	logEvent('log.gallery.pause', pauseItem ? { title: pauseItem.title || pauseItem.gid || '', subtitle: pauseItem.subtitle || '' } : { title: '', subtitle: '' }, 'warn');
	state.isPausing = true;
	state.activity = { kind: 'paused' };
	if (state.emptyAudio) state.emptyAudio.pause();
	updateTotalStatus();
	refreshWidget();
}

function resumeCurrentDownload() {
	if (!state.isPausing) return;
	var resumeItem = state.currentItemId && downloadList ? downloadList.getItem(state.currentItemId) : null;
	logEvent('log.gallery.resume', resumeItem ? { title: resumeItem.title || resumeItem.gid || '', subtitle: resumeItem.subtitle || '' } : { title: '', subtitle: '' }, 'info');
	state.isPausing = false;
	state.activity = { kind: 'downloading' };
	checkFailed();
	updateTotalStatus();
	refreshWidget();
}

function forceSaveCurrent() {
	if (!state.currentContext) return;
	saveDownloaded(true);
	toast(t('progress.forceSaveToast'));
}

function getZipBlockingIndex() {
	if (state.zipLegacy || !zipSession) return -1;
	var index = zipSession.getNextIndex();
	return state.failed.has(index) ? index : -1;
}

function skipZipPage(index) {
	if (state.zipLegacy || !zipSession) return false;
	return zipSession.skip(index);
}

function isZipBackpressured(index) {
	if (state.zipLegacy || !zipSession) return false;
	if (zipSession.getPendingBytes() < getZipPartBudgetBytes()) return false;
	return index > zipSession.getNextIndex();
}

function hasZipPage(index) {
	return !!(zipSession && zipSession.has(index));
}

var scheduler = createScheduler({
	getSetting: function () { return setting; },
	getPageData: getPageData,
	fetchOriginalImage: fetchOriginalImage,
	generateZip: generateZip,
	saveDownloaded: saveDownloaded,
	loadImageLimits: loadImageLimits,
	updateTotalStatus: updateTotalStatus,
	pushDialog: pushDialogText,
	initProgressTable: initProgressTable,
	getProgressRow: function (index) { return progressTableController.getCachedRow(index); },
	getBlockingIndex: getZipBlockingIndex,
	skipPage: skipZipPage,
	isBackpressured: isZipBackpressured,
	hasZipPage: hasZipPage,
	log: logEvent
});
var requestDownload = scheduler.requestDownload;
var checkFailed = scheduler.checkFailed;
var failedFetching = scheduler.failedFetching;

var downloadHelpers = createDownloadHelpers({
	getImageList: function () { return state.imageList; },
	getSetting: function () { return setting; },
	getRetryCount: function () { return state.retryCount; },
	setPauseActions: function (actions) {
		state.pauseActions = actions;
		refreshWidget();
	},
	log: logEvent
});
var logImage = downloadHelpers.logImage;
var markFailed = downloadHelpers.markFailed;
var markSucceeded = downloadHelpers.markSucceeded;
var updateFinalURL = downloadHelpers.updateFinalURL;
var retryPageFetch = downloadHelpers.retryPageFetch;
var showPauseActions = downloadHelpers.showPauseActions;

var imageResponseHandlers = createImageResponseHandlers({
	getImageList: function () { return state.imageList; },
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
	markSucceeded: function (nodeList, index) {
		if (state.userAborted.has(index) || state.failed.has(index)) return;
		markSucceeded(nodeList, index);
	},
	updateProgress: updateProgress,
	releaseResponse: releaseResponse,
	failedFetching: failedFetching,
	storeRes: storeRes,
	saveDownloaded: saveDownloaded,
	abortAllRequests: abortAllRequests,
	loadImageLimits: loadImageLimits,
	updateTotalStatus: updateTotalStatus,
	pushDialog: pushDialogText,
	initProgressTable: initProgressTable,
	checkFailed: checkFailed,
	showPauseActions: showPauseActions,
	alert: function (message) { alert(message); },
	getSafeName: getSafeName,
	getSha1Checksum: getSha1Checksum,
	hasCrypto: function () { return typeof crypto !== 'undefined'; },
	log: logEvent
});

function fetchOriginalImage(index, nodeList) {
	if (!state.isDownloading || state.isPausing) return;
	var myId = state.downloadId;
	if (state.retryCount[index] === undefined) state.retryCount[index] = 0;
	var requestURL = state.imageList[index]['imageFinalURL'] || state.imageList[index]['imageURL'];
	if (nodeList === undefined) {
		nodeList = progressTableController.getRow(index, '#' + state.imageList[index]['realIndex'] + ': ' + state.imageList[index]['imageName']);
	}
	updateProgress(nodeList, { state: 'downloading', status: t('progress.downloading'), progress: 0, progressText: '', class: '' });
	var speedInfo = {
		lastProgress: 0,
		lastTimestamp: new Date().getTime(),
		zeroDetect: null,
		expiredDetect: null
	};
	var requestHandle = null;
	var isCurrentRequest = function () {
		return requestHandle !== null && state.fetchThread[index] === requestHandle;
	};
	var isSettledPage = function () {
		return state.userAborted.has(index) || state.failed.has(index);
	};
	var zeroSpeedHandler = function (res) {
		if (myId !== state.downloadId) return;
		if (isPageDone(index)) {
			markSucceeded(nodeList, index);
			return;
		}
		if (!state.isDownloading || !isCurrentRequest() || isSettledPage()) return;
		var stuckItem = state.imageList[index] || {};
		logEvent('log.page.stuck', { page: stuckItem.realIndex || (index + 1), name: stuckItem.imageName || '' }, 'warn');
		updateProgress(nodeList, { progressText: '0 KB/s' });
		if (setting['speed-detect'] && res.lengthComputable && speedInfo.expiredDetect === null) {
			speedInfo.expiredDetect = setTimeout(expiredSpeedHandler, setting['speed-expired'] * 1000, res);
		}
	};
	var expiredSpeedHandler = function (res) {
		if (myId !== state.downloadId) return;
		if (isPageDone(index)) {
			markSucceeded(nodeList, index);
			return;
		}
		if (!state.isDownloading || !isCurrentRequest() || isSettledPage()) return;
		if (typeof state.fetchThread[index] !== 'undefined' && 'abort' in state.fetchThread[index]) state.fetchThread[index].abort();
		logImage(index, 'Speed Too Low', res, requestURL);
		markFailed(nodeList, t('progress.failed.lowSpeed'), 'ehD-pt-warning');
		updateFinalURL(index, res);
		releaseResponse(res);
		failedFetching(index, nodeList);
	};
	var removeTimerHandler = function () {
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
	if (ehDownloadRegex.originalImagePattern.test(requestURL)) {
		requestHeaders['Cache-Control'] = 'no-cache';
	}
	requestHandle = gmXmlHttpRequest({
		method: 'GET',
		url: requestURL,
		responseType: 'arraybuffer',
		timeout: Number(setting['timeout']) * 1000 || undefined,
		headers: requestHeaders,
		onprogress: function (res) {
			if (myId !== state.downloadId) return;
			if (!state.isDownloading || !isCurrentRequest() || isSettledPage()) return;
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
			if (speedKBs !== null) state.speeds[index] = speedKBs;
			updateProgress(nodeList, {
				name: '#' + state.imageList[index]['realIndex'] + ': ' + state.imageList[index]['imageName'],
				progress: res.lengthComputable ? res.loaded / (res.total || 1) : '',
				progressText: speedText,
				class: '',
				status: state.retryCount[index] === 0 ? t('progress.downloading') : t('progress.retrying', { current: state.retryCount[index], max: setting['retry-count'] }),
				state: state.retryCount[index] === 0 ? 'downloading' : 'retrying',
				retry: state.retryCount[index]
			});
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
		onload: function (res) {
			if (myId !== state.downloadId) {
				removeTimerHandler();
				return;
			}
			try {
				removeTimerHandler();
				if (!state.isDownloading || isPageDone(index) || !isCurrentRequest() || isSettledPage()) return;
				var response = res.response;
				var responseHeaders = res.responseHeaders;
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
		onerror: function (res) {
			if (myId !== state.downloadId) {
				removeTimerHandler();
				return;
			}
			removeTimerHandler();
			if (!state.isDownloading || isPageDone(index) || !isCurrentRequest() || isSettledPage()) return;
			logImage(index, 'Network Error', res, requestURL);
			logEvent('log.network', { reason: t('progress.failed.network') }, 'error');
			markFailed(nodeList, t('progress.failed.network'), 'ehD-pt-warning');
			updateFinalURL(index, res);
			releaseResponse(res);
			failedFetching(index, nodeList);
		},
		ontimeout: function (res) {
			if (myId !== state.downloadId) {
				removeTimerHandler();
				return;
			}
			removeTimerHandler();
			if (!state.isDownloading || isPageDone(index) || !isCurrentRequest() || isSettledPage()) return;
			logImage(index, 'Timed Out', res, requestURL);
			var timeoutItem = state.imageList[index] || {};
			logEvent('log.page.timeout', { page: timeoutItem.realIndex || (index + 1), name: timeoutItem.imageName || '' }, 'warn');
			markFailed(nodeList, t('progress.failed.timeout'), 'ehD-pt-warning');
			updateFinalURL(index, res);
			releaseResponse(res);
			failedFetching(index, nodeList);
		}
	});
	state.fetchThread[index] = requestHandle;
	if (nodeList.status.getAttribute('data-inited-abort') !== '2') {
		nodeList.status.setAttribute('data-inited-abort', '2');
	}
	if (nodeList.fileName.getAttribute('data-inited-click') !== '2') {
		nodeList.fileName.setAttribute('data-inited-click', '2');
	}
	nodeList.downloadId = myId;
	updateTotalStatus();
}

function transportFor(url) {
	try {
		return new URL(url, location.href).origin === location.origin ? 'xhr' : 'gm';
	}
	catch (e) {
		return 'xhr';
	}
}

function finalizePages() {
	var wrongPages = state.pagesRange.filter(function (elem) { return elem > state.pageURLs.length; });
	if (wrongPages.length !== 0) {
		state.pagesRange = state.pagesRange.filter(function (elem) { return elem <= state.pageURLs.length; });
		console.warn('[EHD] Page(s) out of range ignored:', wrongPages.join(', '));
		if (state.pagesRange.length === 0) {
			state.isDownloading = false;
			state.cancelRequested = false;
			if (state.emptyAudio) state.emptyAudio.pause();
			if (runner) runner.reportFailed('network');
			refreshAll();
			return;
		}
	}
	state.totalCount = state.pagesRange.length || state.pageURLs.length;
	initProgressTable();
	state.pendingQueue = createPendingQueue(state.totalCount);
	state.activity = { kind: 'downloading' };
	requestDownload();
	updateTotalStatus(true);
}

function handlePagesFetchFailure(error) {
	if (!state.isDownloading) return;
	if (isAbortError(error)) return;
	var isParse = !!(error && error.kind === 'parse');
	var failMessage = isParse ? t('dialog.parsePagesFailed') : t('dialog.fetchPagesFailed');
	pushDialogText(t('dialog.failedPrefix', { failMessage: failMessage }));
	logEvent('log.network', { reason: failMessage }, 'error');
	state.isDownloading = false;
	state.cancelRequested = false;
	state.activity = { kind: 'failed', reason: failMessage };
	if (runner) runner.reportFailed('network');
	refreshAll();
}

function getPagesURLFromMPV() {
	var myId = state.downloadId;
	var ctx = state.currentContext;
	var mpvURL = ctx.mpvUrl || new URL('/mpv/' + ctx.gid + '/' + ctx.token + '/', ctx.url).href;
	state.activity = { kind: 'fetching', current: 0, total: ctx.pages || 0 };
	scheduleWidgetRefresh();
	var handle = fetchPageWithRetry(mpvURL, {
		transport: transportFor(mpvURL),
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
			var curURL = new URL('/s/' + elem.k + '/' + ctx.gid + '-' + (index + 1), ctx.url).href;
			state.pageURLs.push(curURL);
		});
		state.getAllPagesURLFin = true;
		finalizePages();
	}, function (error) {
		if (state.fetchPagesHandle === handle) state.fetchPagesHandle = null;
		if (myId !== state.downloadId) return;
		handlePagesFetchFailure(error);
	});
}

function fetchGalleryPage(pageIndex) {
	var myId = state.downloadId;
	var ctx = state.currentContext;
	var url = ctx.url + '?p=' + pageIndex;
	var handle = fetchPageWithRetry(url, {
		transport: transportFor(url),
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

function getAllPagesURL() {
	if (state.getAllPagesURLFin) {
		finalizePages();
		return;
	}
	state.pageURLs = [];
	var myId = state.downloadId;
	var ctx = state.currentContext;
	if (isMPVAvailable()) {
		console.log('[EHD] MPV is available, use MPV to fetch all pages');
		pushDialogText(t('dialog.mpvAvailable'));
		return getPagesURLFromMPV();
	}
	var pagesLength = 0;
	try {
		var doc = ctx.doc || document;
		pagesLength = [].reduce.call(doc.querySelectorAll('.ptt td'), function (x, y) {
			var i = Number(y.textContent);
			if (!isNaN(i)) return x > i ? x : i;
			return x;
		}, 0);
	}
	catch (error) {}
	if (!pagesLength) pagesLength = ctx.pages || 0;
	state.activity = { kind: 'fetching', current: 1, total: pagesLength || 0 };
	scheduleWidgetRefresh();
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
		if (!pagesLength) pagesLength = firstPage.pagesLength || 1;
		if (pagesLength <= 1) {
			state.getAllPagesURLFin = true;
			finalizePages();
			return;
		}
		var remaining = pagesLength - 1;
		var poolHandle = fetchPagesPool(remaining, function (offset) {
			var pageIndex = offset + 1;
			if (myId === state.downloadId) {
				state.activity = { kind: 'fetching', current: pageIndex + 1, total: pagesLength };
				scheduleWidgetRefresh();
				pushDialogText(t('dialog.fetchingPages', { current: pageIndex + 1, total: pagesLength }));
			}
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

function initProgressTable() {
	progressTableController.clear();
	var total = state.totalCount || state.pagesRange.length || state.pageURLs.length || 0;
	var previous = state.pageStates || [];
	var next = buildInitialPageStates(total);
	for (var i = 0; i < next.length; i++) {
		var prev = previous[i];
		if (!prev) continue;
		if (prev.state === 'done') next[i] = prev;
		else if (prev.state === 'failed' && state.userAborted.has(i)) next[i] = prev;
	}
	state.pageStates = next;
	state.progressTable = null;
	scheduleWidgetRefresh();
}

function initEHDownload(pages, resolvedNames, ctx, itemId, options) {
	state.isDownloading = false;
	state.isPausing = false;
	abortAllRequests();
	resetDownloadState();
	fetchCleanups.clear();
	progressTableController.clear();
	state.currentItemId = itemId || null;
	state.currentContext = ctx;
	state.currentOptions = options;
	state.pagesRange = pages || [];
	state.dirName = resolvedNames.dirName;
	state.fileName = resolvedNames.fileName;
	state.needNumberImages = !!options.numberImages;
	state.zipLegacy = !!(state.pendingSaveHandlePromise && setting['store-in-fs'] && isFileSystemAccessSupported());
	if (zipSession) {
		zipSession.dispose();
		zipSession = null;
	}
	if (!state.zipLegacy) zipSession = createZipSession();
	state.cachedFileSize = { sizeKB: ctx.fileSizeKB, sizeMB: ctx.fileSizeMB, size: ctx.size, page: ctx.pages };
	state.pageStates = buildInitialPageStates(ctx.pages || ctx.pageList.length || 0);
	state.activity = { kind: 'fetching', current: 0, total: ctx.pages || 0 };
	state.isDownloading = true;
	if (!state.emptyAudio) {
		state.emptyAudio = new Audio(emptyAudioFile);
		state.emptyAudio.loop = true;
	}
	getAllPagesURL();
	updateTotalStatus();
}

function getPageData(index) {
	if (!state.isDownloading || state.isPausing) return;
	var myId = state.downloadId;
	var realIndex = state.pagesRange.length ? state.pagesRange[index] : index + 1;
	var nodeList = progressTableController.getRow(index, '#' + realIndex);
	var pageStateBefore = state.pageStates[index];
	var pageName = (state.imageList[index] && state.imageList[index].imageName) || (pageStateBefore && pageStateBefore.name) || ('#' + realIndex);
	if (!pageStateBefore || pageStateBefore.state === 'waiting') logEvent('log.page.start', { page: realIndex, name: pageName }, 'info');
	updateProgress(nodeList, { state: 'downloading', status: t('progress.downloading'), progress: 0, progressText: '', class: '' });
	if (state.retryCount[index] === undefined) state.retryCount[index] = 0;
	var pageData = state.imageList[index];
	var fetchURL = replaceHTMLEntites(pageData ? (
		pageData['pageURL'] + (pageData['nextNL'] ? (pageData['pageURL'].indexOf('?') >= 0 ? '&' : '?') + 'nl=' + pageData['nextNL'] : '')
	) : state.pageURLs[realIndex - 1]);
	var isActive = function () {
		return myId === state.downloadId && state.isDownloading;
	};
	var remainingRetries = Math.max(0, setting['retry-count'] - state.retryCount[index]);
	var handle = fetchPageWithRetry(fetchURL, {
		transport: transportFor(fetchURL),
		timeout: 30000,
		maxRetries: remainingRetries,
		isActive: isActive,
		onRetry: function () {
			if (myId !== state.downloadId || state.userAborted.has(index)) return;
			retryPageFetch(nodeList, index);
		},
		validate: function (res) {
			try {
				return parseImagePage(res.responseText, {
					isLoggedIn: readGalleryMeta().loggedIn,
					forceAsLogin: false,
					forceResized: setting['download-image'] === 'resample',
					neverSendNL: false,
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
	state.fetchThread[index] = handle;
	handle.promise.then(function (parsedPage) {
		if (myId !== state.downloadId) return;
		if (!isActive()) return;
		if (state.fetchThread[index] !== handle || state.userAborted.has(index)) return;
		var imageURL = parsedPage.imageURL;
		var fileName = parsedPage.fileName;
		var nextNL = parsedPage.nextNL;
		var imageNumber = formatImageNumber({
			enabled: state.needNumberImages,
			index: index,
			realIndex: realIndex,
			pagesRangeLength: state.pagesRange.length,
			pageURLsLength: state.pageURLs.length,
			numberRealIndex: false
		});
		state.imageList[index] = new PageData(fetchURL, imageURL, fileName, nextNL, realIndex, imageNumber);
		if (state.pageStates[index]) state.pageStates[index].name = fileName;
		if (state.isPausing) {
			updateProgress(nodeList, {
				name: '#' + realIndex + ': ' + fileName,
				status: t('progress.autoPaused'),
				progress: '',
				progressText: '',
				class: 'ehD-pt-failed',
				state: 'waiting'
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
		if (state.fetchThread[index] !== handle || state.userAborted.has(index) || state.failed.has(index)) return;
		logEvent('log.network', { reason: (error && error.message) || t('list.error.network') }, 'error');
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

function buildGalleryContextPatch(ctx) {
	var patch = {};
	if (ctx.title) patch.title = ctx.title;
	if (ctx.subtitle) patch.subtitle = ctx.subtitle;
	if (ctx.category) patch.category = ctx.category;
	if (ctx.uploader) patch.uploader = ctx.uploader;
	var pageTotal = Number(ctx.pages) || (ctx.pageList ? ctx.pageList.length : 0);
	if (pageTotal) {
		patch.pages = pageTotal;
		patch.totalPages = pageTotal;
	}
	if (ctx.thumb) {
		patch.thumb = ctx.thumb;
		patch.thumbSprite = ctx.thumbSprite || null;
	}
	if (ctx.fileSizeKB) patch.sizeKB = ctx.fileSizeKB;
	if (ctx.posted) patch.posted = ctx.posted;
	return patch;
}

function startGalleryDownload(item, opts) {
	opts = opts || {};
	var logParams = item ? { title: item.title || item.gid || '', subtitle: item.subtitle || '' } : { title: '', subtitle: '' };
	if (opts.retryFailed) logEvent('log.gallery.retry', logParams, 'info');
	else logEvent('log.gallery.start', logParams, 'info');
	if (opts.retryFailed && state.currentItemId === item.id && state.currentContext && state.imageList && state.imageList.length && state.failed.size > 0 && state.downloadedCount + state.failedCount === state.totalCount) {
		state.isDownloading = true;
		state.isPausing = false;
		state.cancelRequested = false;
		state.activity = { kind: 'downloading' };
		if (!state.zipLegacy && zipSession && typeof zipSession.resume === 'function') zipSession.resume();
		scheduler.retryFailedPages();
		updateTotalStatus(true);
		return Promise.resolve(true);
	}
	var ref = { gid: item.gid, token: item.token, url: item.url, host: item.host };
	return loadGalleryContext(ref).then(function (ctx) {
		var patch = buildGalleryContextPatch(ctx);
		if (Object.keys(patch).length) downloadList.update(item.id, patch);
		var existingPages = pageListCache.get(item.id);
		var loadedPages = ctx.pageList || [];
		if (!existingPages || (!existingPages.loading && !existingPages.requestId && !(existingPages.pages && existingPages.pages.length >= loadedPages.length))) {
			pageListCache.set(item.id, { loading: false, error: '', pages: loadedPages, complete: existingPages && existingPages.complete === true ? true : false });
		}
		var freshItem = downloadList.getItem(item.id) || item;
		var effective = resolveEffectiveOptions(freshItem);
		var totalPages = ctx.pages || (ctx.pageList && ctx.pageList.length) || freshItem.pages || 0;
		if (effective.range) {
			var parsed = parsePagesRange(effective.range, totalPages);
			if (parsed.error) {
				toast(t('alert.pagesRangeInvalid'));
				var rangeError = new Error('Invalid pages range');
				rangeError.kind = 'range';
				throw rangeError;
			}
		}
		var selectedPages = resolveSelectedPages(effective, totalPages);
		if (totalPages > 0 && selectedPages.length === 0) {
			toast(t('list.split.noSelection'));
			var emptyError = new Error('No pages selected');
			emptyError.kind = 'empty-selection';
			throw emptyError;
		}
		if (item && item.id) downloadList.update(item.id, { selectedPages: selectedPages.length });
		var selected = selectedPages.length === totalPages ? [] : selectedPages;
		var resolvedNames = resolveFileNames(ctx, effective);
		state.pendingSaveHandlePromise = null;
		if (setting['store-in-fs'] && isFileSystemAccessSupported()) {
			var requiredMBs = (ctx.fileSizeMB || 0) + 0.1;
			if (requiredMBs >= FS_STREAM_THRESHOLD_MB) {
				state.pendingSaveHandlePromise = pickSaveFileHandle(resolvedNames.fileName + '.zip');
			}
		}
		initEHDownload(selected, resolvedNames, ctx, item.id, effective);
		return true;
	});
}

var engine = {
	start: startGalleryDownload,
	pause: pauseCurrentDownload,
	resume: resumeCurrentDownload,
	cancel: cancelDownload,
	forceSave: forceSaveCurrent,
	isRunning: function () { return state.isDownloading && !state.isPausing; },
	isPaused: function () { return state.isPausing; },
	canResumeItem: function (item) {
		return !!state.isPausing && !!state.currentItemId && (!item || state.currentItemId === item.id);
	},
	getProgress: getCurrentProgress
};

function favoriteRequest(details) {
	return gmRequest(details).promise;
}

function refreshFavoriteCategories(options) {
	options = options || {};
	var host = normalizeFavoriteHost(location.hostname);
	if (typeof GM_xmlhttpRequest !== 'function') {
		favoriteCategories = null;
		favoriteCategoriesHost = host;
		favoriteCategoriesAt = 0;
		return Promise.resolve(null);
	}
	var maxAgeMs = options.maxAgeMs === undefined ? FAVORITE_CATEGORIES_TTL : Math.max(0, Number(options.maxAgeMs) || 0);
	var now = Date.now();
	if (!options.force && favoriteCategories && favoriteCategoriesHost === host && now - favoriteCategoriesAt < maxAgeMs) {
		return Promise.resolve(favoriteCategories);
	}
	if (favoriteCategoriesRequest) return favoriteCategoriesRequest;
	favoriteCategoriesRequest = fetchFavoriteCategories(host, { request: favoriteRequest }).then(function (result) {
		favoriteCategoriesRequest = null;
		if (result && result.ok) {
			favoriteCategories = result.categories;
			favoriteCategoriesHost = host;
			favoriteCategoriesAt = Date.now();
		}
		else {
			favoriteCategories = null;
			favoriteCategoriesHost = host;
			favoriteCategoriesAt = 0;
		}
		if (widget) widget.refresh();
		return favoriteCategories;
	}, function () {
		favoriteCategoriesRequest = null;
		favoriteCategories = null;
		favoriteCategoriesHost = host;
		favoriteCategoriesAt = 0;
		if (widget) widget.refresh();
		return null;
	});
	return favoriteCategoriesRequest;
}

function autoFavoriteAfterDone(item) {
	if (!item || !setting || !setting['auto-favorite']) return;
	var title = getGalleryDisplayTitle(item, setting);
	if (!favoriteCategories) {
		logEvent('log.favorite.skipped', { title: title }, 'warn');
		return;
	}
	var category = normalizeFavoriteCategory(setting['favorite-category']);
	var categoryName = favoriteCategoryLabel(category, favoriteCategories);
	addGalleryToFavorites(item, category, { request: favoriteRequest }).then(function (result) {
		if (!result) return;
		if (result.kind === 'ok') {
			logEvent('log.favorite.added', { title: title, category: categoryName }, 'success');
		}
		else if (result.kind === 'already') {
			logEvent('log.favorite.already', { title: title, category: categoryName }, 'success');
		}
		else if (result.kind === 'not-logged-in') {
			favoriteCategories = null;
			favoriteCategoriesHost = normalizeFavoriteHost(location.hostname);
			favoriteCategoriesAt = 0;
			logEvent('log.favorite.notLoggedIn', { title: title }, 'warn');
			if (widget) widget.refresh();
		}
		else {
			var reason = result.reason === 'network'
				? t('favorite.reason.network')
				: (result.reason === 'http' ? ('HTTP ' + (result.status || 0)) : t('favorite.reason.site'));
			logEvent('log.favorite.failed', { title: title, reason: reason }, 'error');
		}
	}, function (error) {
		logEvent('log.favorite.failed', { title: title, reason: (error && error.message) || t('favorite.reason.network') }, 'error');
	});
}

function handleRunnerEvent(event) {
	var item = event.item;
	var displayTitle = item ? getGalleryDisplayTitle(item, setting) : '';
	if (event.type === 'item:progress') {
		scheduleWidgetRefresh();
		return;
	}
	if (event.type === 'busy') {
		toast(t('list.busyToast'));
	}
	else if (event.type === 'item:started') {
		toast(t(event.retry ? 'list.retryToast' : 'list.startedToast', { title: displayTitle }));
	}
	else if (event.type === 'item:paused') {
		toast(t('list.pausedToast', { title: displayTitle }));
	}
	else if (event.type === 'item:resumed') {
		toast(t(event.restarted ? 'list.restartedToast' : 'list.resumedToast', { title: displayTitle }));
	}
	else if (event.type === 'item:failed' && event.reason === 'cancelled') {
		toast(t('progress.cancelToast', { title: displayTitle }));
	}
	else if (event.type === 'item:removed') {
		toast(t('list.removedToast', { title: displayTitle }));
		if (item) logEvent('log.list.remove', { title: item.title || item.gid || '', subtitle: item.subtitle || '' }, 'info');
	}
	else if (event.type === 'queue:cleared-done') {
		toast(tp('list.clearedDoneToast', event.removed, { n: fmtNum(event.removed) }));
		if (event.removed > 0) logEvent('log.list.clearDone', { count: fmtNum(event.removed) }, 'info');
	}
	else if (event.type === 'queue:cleared') {
		toast(t('list.clearedAllToast'));
		if (event.removed > 0) logEvent('log.list.clear', { count: fmtNum(event.removed) }, 'info');
	}
	else if (event.type === 'item:done') {
		autoFavoriteAfterDone(item);
	}
	refreshAll();
}

function addGalleryFromRef(ref, options) {
	if (!ref) return null;
	var draft = listingDraftOptions[ref.gid];
	var result = downloadList.add({
		gid: ref.gid,
		token: ref.token,
		url: ref.url,
		host: ref.host,
		title: ref.title,
		subtitle: ref.subtitle,
		category: ref.category,
		uploader: ref.uploader,
		pages: ref.pages,
		thumb: ref.thumb,
		thumbSprite: ref.thumbSprite || null,
		sizeKB: ref.sizeKB,
		posted: ref.posted,
		options: options || draft || undefined
	});
	if (!result.ok) {
		if (result.reason === 'limit') toast(t('list.limitToast', { max: DOWNLOAD_LIST_MAX_ITEMS }));
		return null;
	}
	var listingKey = 'listing:' + ref.gid;
	if (pageListCache.has(listingKey) && !pageListCache.has(result.item.id)) {
		pageListCache.set(result.item.id, pageListCache.get(listingKey));
	}
	if (draft) delete listingDraftOptions[ref.gid];
	var addedItem = result.item;
	var range = addedItem && addedItem.options && typeof addedItem.options.range === 'string' ? addedItem.options.range.trim() : '';
	var addLogParams = { title: addedItem.title || addedItem.gid || '', subtitle: addedItem.subtitle || '' };
	if (range) logEvent('log.list.addRange', { title: addLogParams.title, subtitle: addLogParams.subtitle, range: range }, 'info');
	else logEvent('log.list.add', addLogParams, 'info');
	if (setting['qr-filter']) startQrExclusionScan(addedItem, ref);
	return result.item;
}

function toggleGallery(gid) {
	var item = downloadList.findByGid(gid);
	if (item) {
		if (item.status === 'downloading') {
			toast(t('list.activeCannotRemove'));
			return;
		}
		var listingKey = 'listing:' + item.gid;
		if (pageListCache.has(item.id) && !pageListCache.has(listingKey)) pageListCache.set(listingKey, pageListCache.get(item.id));
		runner.removeItem(item.id);
		return;
	}
	var ref = null;
	for (var i = 0; i < listingRefs.length; i++) {
		if (listingRefs[i].gid === String(gid)) {
			ref = listingRefs[i];
			break;
		}
	}
	if (!ref) {
		var currentRef = getCurrentGalleryRef();
		if (currentRef && currentRef.gid === String(gid)) {
			var ctx = getCurrentGalleryContext();
			ref = Object.assign({}, currentRef, ctx ? galleryRefFromContext(ctx) : {});
		}
	}
	if (!ref) return;
	var added = addGalleryFromRef(ref, ref.gid === (getCurrentGalleryRef() || {}).gid ? currentDraftOptions : undefined);
	if (added) toast(t('gallery.addedToast', { title: getGalleryDisplayTitle(added, setting) }));
}

function addAllOnPage() {
	var added = 0;
	listingRefs.forEach(function (ref) {
		if (downloadList.findByGid(ref.gid)) return;
		if (addGalleryFromRef(ref)) added++;
	});
	if (added > 0) toast(tp('listing.addAllToast', added, { n: fmtNum(added) }));
	else toast(t('listing.addAllInlineDone'));
}

function findPageListLoader(key) {
	var cached = pageListCache.get(key);
	if (!cached || !cached.requestId) return null;
	var loader = pageListLoaders.get(cached.requestId);
	if (!loader || loader.isStopped()) return null;
	return loader;
}

function handlePageListVisiblePages(key, pages) {
	if (!key) return;
	var loader = findPageListLoader(key);
	if (loader) loader.setVisiblePages(pages);
}

function stopPageListLoader(key) {
	var cached = pageListCache.get(key);
	var requestId = cached && cached.requestId;
	if (!requestId) return;
	var loader = pageListLoaders.get(requestId);
	pageListLoaders.delete(requestId);
	if (loader) {
		try { loader.stop(); } catch (e) {}
	}
}

function applyPageListLoaderState(requestId, loaderState) {
	var keys = [];
	pageListCache.keys().forEach(function (key) { keys.push(key); });
	var updated = false;
	for (var i = 0; i < keys.length; i++) {
		var current = pageListCache.get(keys[i]);
		if (!current || current.requestId !== requestId) continue;
		pageListCache.set(keys[i], {
			loading: !!loaderState.loading,
			error: loaderState.error || '',
			pages: loaderState.pages && loaderState.pages.length ? loaderState.pages : (current.pages || []),
			complete: !!loaderState.complete,
			totalPages: Number(loaderState.totalPages) || 0,
			pageCount: Number(loaderState.pageCount) || 0,
			perPage: Number(loaderState.perPage) || 0,
			loadedThumbs: loaderState.loadedThumbs || {},
			requestId: requestId
		});
		updated = true;
	}
	return updated;
}

function startPageListLoader(key, ref, opts) {
	opts = opts || {};
	var requestId = ++pageListRequestSeq;
	opts.initialState = Object.assign({ requestId: requestId }, opts.initialState || {});
	pageListCache.set(key, opts.initialState);
	var loader = createPageListLoader(ref, {
		doc: opts.doc,
		location: opts.location,
		isActive: function () {
			var current = pageListCache.get(key);
			return !!(current && current.requestId === requestId);
		},
		onUpdate: function (loaderState) {
			if (!applyPageListLoaderState(requestId, loaderState)) return;
			scheduleWidgetRefresh();
		}
	});
	pageListLoaders.set(requestId, loader);
	loader.ensure(opts.page || 1);
	loader.start();
	return loader;
}

function requestCurrentPages(force) {
	var ref = getCurrentGalleryRef();
	if (!ref) return;
	var key = 'current:' + ref.gid;
	var cached = pageListCache.get(key);
	if (cached && cached.loading && !force) return;
	if (cached && cached.complete && !force) return;
	if (cached && cached.pages && cached.pages.length && cached.complete !== false && !force) return;
	var liveCtx = getCurrentGalleryContext();
	var basePages = liveCtx && liveCtx.pageList ? liveCtx.pageList : [];
	if (!basePages.length && !(cached && cached.pages && cached.pages.length)) {
		pageListCache.set(key, { loading: false, error: '', pages: [], complete: true });
		return;
	}
	if (!force && findPageListLoader(key)) return;
	stopPageListLoader(key);
	var livePageIndex = liveCtx ? (Number(liveCtx.pageIndex) || 0) : 0;
	startPageListLoader(key, ref, {
		doc: document,
		location: location,
		initialState: {
			loading: true,
			error: '',
			pages: cached && cached.pages && cached.pages.length ? cached.pages : (livePageIndex === 0 ? basePages : []),
			complete: false,
			totalPages: cached && cached.totalPages ? cached.totalPages : 0,
			pageCount: cached && cached.pageCount ? cached.pageCount : 0,
			perPage: cached && cached.perPage ? cached.perPage : 0,
			loadedThumbs: cached && cached.loadedThumbs ? cached.loadedThumbs : {}
		}
	});
	refreshWidget();
}

function requestSplitPages(itemId, opts) {
	var key = String(itemId || '');
	if (!key) return;
	var isListing = key.indexOf('listing:') === 0;
	var gid = isListing ? key.slice(8) : null;
	var item = isListing ? null : downloadList.getItem(key);
	var ref = null;
	if (isListing) {
		for (var i = 0; i < listingRefs.length; i++) {
			if (listingRefs[i].gid === gid) {
				ref = listingRefs[i];
				break;
			}
		}
		if (!ref) return;
		var queued = downloadList.findByGid(gid);
		if (queued) {
			key = queued.id;
			item = queued;
			isListing = false;
		}
	}
	else if (!item) return;
	var cached = pageListCache.get(key);
	if (!isListing && item && item.gid && (!cached || !(cached.pages && cached.pages.length))) {
		var listingCached = pageListCache.get('listing:' + item.gid);
		if (listingCached && listingCached.pages && listingCached.pages.length) {
			pageListCache.set(key, listingCached);
			cached = listingCached;
		}
	}
	var totalPages = item ? Number(item.totalPages || item.pages) || 0 : (ref ? Number(ref.pages) || 0 : 0);
	var cachedComplete = cached && (cached.complete === true || (totalPages > 0 && cached.pages && cached.pages.length >= totalPages));
	if (cached && cached.pages && cached.pages.length && cachedComplete && !(opts && opts.force)) {
		if (cached.complete !== true) pageListCache.set(key, Object.assign({}, cached, { complete: true, loading: false, error: '' }));
		return;
	}
	if (cached && cached.loading && !(opts && opts.force)) return;
	if (!(opts && opts.force) && findPageListLoader(key)) return;
	stopPageListLoader(key);
	var target = item ? { gid: item.gid, token: item.token, url: item.url, host: item.host } : { gid: ref.gid, token: ref.token, url: ref.url, host: ref.host };
	var loader = startPageListLoader(key, target, {
		initialState: {
			loading: true,
			error: '',
			pages: cached ? cached.pages : [],
			complete: false,
			totalPages: cached && cached.totalPages ? cached.totalPages : 0,
			pageCount: cached && cached.pageCount ? cached.pageCount : 0,
			perPage: cached && cached.perPage ? cached.perPage : 0,
			loadedThumbs: cached && cached.loadedThumbs ? cached.loadedThumbs : {}
		}
	});
	var requestId = pageListCache.get(key).requestId;
	refreshWidget();
	loader.start().then(function () {
		var current = pageListCache.get(key);
		if (!current || current.requestId !== requestId) return;
		var ctx = loader.getContext();
		if (!ctx) {
			if (isListing) {
				var queuedError = downloadList.findByGid(gid);
				if (queuedError) pageListCache.set(queuedError.id, pageListCache.get(key));
			}
			refreshWidget();
			return;
		}
		var patch = buildGalleryContextPatch(ctx);
		if (item) {
			if (Object.keys(patch).length) downloadList.update(item.id, patch);
		}
		else {
			listingDetails[gid] = Object.assign({}, listingDetails[gid] || {}, patch);
			for (var j = 0; j < listingRefs.length; j++) {
				if (listingRefs[j].gid === gid) {
					Object.assign(listingRefs[j], patch);
					break;
				}
			}
			var queuedAfter = downloadList.findByGid(gid);
			if (queuedAfter) {
				pageListCache.set(queuedAfter.id, pageListCache.get(key));
				if (Object.keys(patch).length) downloadList.update(queuedAfter.id, patch);
			}
		}
		refreshAll();
	});
}

function findListingRef(gid) {
	var target = String(gid);
	for (var i = 0; i < listingRefs.length; i++) {
		if (String(listingRefs[i].gid) === target) return listingRefs[i];
	}
	var currentRef = getCurrentGalleryRef();
	if (currentRef && String(currentRef.gid) === target) {
		var ctx = getCurrentGalleryContext();
		return Object.assign({}, currentRef, ctx ? galleryRefFromContext(ctx) : {});
	}
	return null;
}

function onSplitSelectionChange(itemId, patch, meta) {
	if (!itemId || !patch) return;
	var key = String(itemId);
	var isRangeApply = !!(meta && meta.source === 'range');
	if (key.indexOf('listing:') === 0) {
		var gid = key.slice(8);
		var queued = downloadList.findByGid(gid);
		if (queued) {
			downloadList.update(queued.id, { options: patch });
			if (isRangeApply) scheduleQrRangeCheckForItem(queued.id);
			refreshAll();
			return;
		}
		var ref = findListingRef(gid);
		if (!ref) {
			listingDraftOptions[gid] = Object.assign({ range: '', excludedPages: [] }, listingDraftOptions[gid] || {}, patch);
			if (isRangeApply) scheduleQrRangeCheckForListingDraft(gid);
			refreshAll();
			return;
		}
		var merged = Object.assign({ range: '', excludedPages: [] }, listingDraftOptions[gid] || {}, patch);
		var added = addGalleryFromRef(ref, merged);
		if (!added) {
			listingDraftOptions[gid] = merged;
			refreshAll();
			return;
		}
		toast(t('gallery.addedToast', { title: getGalleryDisplayTitle(added, setting) }));
		refreshAll();
		return;
	}
	downloadList.update(key, { options: patch });
	if (isRangeApply) scheduleQrRangeCheckForItem(key);
	refreshAll();
}

function applyGalleryRange(gid, patch, meta) {
	if (!gid || !patch) return;
	var item = downloadList.findByGid(gid);
	if (item) {
		onSplitSelectionChange(item.id, patch, { source: 'range', origin: meta && meta.origin });
		return;
	}
	var currentRef = getCurrentGalleryRef();
	var isCurrent = !!(currentRef && String(currentRef.gid) === String(gid));
	var ref = findListingRef(gid);
	if (ref) {
		var base = isCurrent ? currentDraftOptions : listingDraftOptions[gid];
		var merged = Object.assign({ range: '', excludedPages: [] }, base || {}, patch);
		var added = addGalleryFromRef(ref, merged);
		if (added) {
			toast(t('gallery.addedToast', { title: getGalleryDisplayTitle(added, setting) }));
			refreshAll();
			return;
		}
		if (isCurrent) {
			currentDraftOptions.range = merged.range || '';
			if (Array.isArray(merged.excludedPages)) currentDraftOptions.excludedPages = merged.excludedPages.slice();
			scheduleQrRangeCheckForCurrentDraft();
		}
		else {
			listingDraftOptions[gid] = merged;
			scheduleQrRangeCheckForListingDraft(gid);
		}
		refreshAll();
		return;
	}
	if (isCurrent) {
		currentDraftOptions.range = patch.range || '';
		if (Array.isArray(patch.excludedPages)) currentDraftOptions.excludedPages = patch.excludedPages.slice();
		scheduleQrRangeCheckForCurrentDraft();
		refreshAll();
		return;
	}
	listingDraftOptions[gid] = Object.assign({ range: '', excludedPages: [] }, listingDraftOptions[gid] || {}, patch);
	scheduleQrRangeCheckForListingDraft(gid);
	refreshAll();
}

function onOptionChange(key, value) {
	var item = currentContext ? downloadList.findByGid(currentContext.gid) : null;
	if (item) {
		var patch = {};
		patch[key] = value;
		downloadList.update(item.id, { options: patch });
	}
	else {
		currentDraftOptions[key] = value;
		refreshAll();
	}
	if (key === 'range' && setting['qr-filter']) scheduleQrRangeCheckForCurrentDraft();
}

function handleAction(action, payload) {
	payload = payload || {};
	if (action === 'clear-logs') {
		downloadLog.clear();
		refreshWidget();
		return;
	}
	var currentItem = currentContext ? downloadList.findByGid(currentContext.gid) : null;
	if (action === 'collect-current') {
		if (!currentContext) return;
		if (currentItem) {
			toast(t('gallery.inListToast', { title: getGalleryDisplayTitle(currentItem, setting) }));
			widget.setTab('list');
			return;
		}
		var ref = Object.assign({}, getCurrentGalleryRef(), galleryRefFromContext(currentContext));
		var added = addGalleryFromRef(ref, currentDraftOptions);
		if (added) toast(t('gallery.addedToast', { title: getGalleryDisplayTitle(added, setting) }));
		return;
	}
	if (action === 'start-current') {
		if (!currentContext) return;
		var active = runner.getActive();
		if (active && active.gid !== currentContext.gid && active.status === 'downloading') {
			toast(t('gallery.busyToast'));
			return;
		}
		var item = currentItem;
		if (!item) {
			var galleryRef = Object.assign({}, getCurrentGalleryRef(), galleryRefFromContext(currentContext));
			item = addGalleryFromRef(galleryRef, currentDraftOptions);
		}
		if (!item) return;
		if (item.status === 'downloading') {
			widget.setTab('current');
			return;
		}
		runner.startItem(item.id);
		widget.setTab('current');
		return;
	}
	if (action === 'pause-current') {
		if (!currentItem) return;
		if (currentItem.status === 'paused') runner.resumeItem(currentItem.id);
		else runner.pauseItem(currentItem.id);
		return;
	}
	if (action === 'cancel-current') {
		cancelDownload();
		return;
	}
	if (action === 'force-save') {
		forceSaveCurrent();
		return;
	}
	if (action === 'retry-current' || action === 'redownload-current') {
		if (currentItem) runner.retryItem(currentItem.id);
		return;
	}
	if (action === 'abort-page') {
		var pageIndex = Number(payload.page);
		if (!Number.isNaN(pageIndex)) handleRowAbort(pageIndex, progressTableController.getCachedRow(pageIndex));
		return;
	}
	if (action === 'retry-page') {
		if (payload.page === null || payload.page === undefined) return;
		var retryIndex = Number(payload.page);
		if (!Number.isNaN(retryIndex)) handleRowRetry(retryIndex);
		return;
	}
	if (action === 'pause-continue') {
		var actions = state.pauseActions;
		state.pauseActions = null;
		if (actions && typeof actions.onContinue === 'function') actions.onContinue();
		refreshWidget();
		return;
	}
	if (action === 'pause-cancel') {
		var cancelActions = state.pauseActions;
		state.pauseActions = null;
		if (cancelActions && typeof cancelActions.onCancel === 'function') cancelActions.onCancel();
		refreshWidget();
		return;
	}
	if (action === 'toggle-gallery') {
		toggleGallery(payload.gid);
		return;
	}
	if (action === 'add-all') {
		addAllOnPage();
		return;
	}
	if (action === 'start-item') {
		runner.startItem(payload.id);
		return;
	}
	if (action === 'pause-item') {
		runner.pauseItem(payload.id);
		return;
	}
	if (action === 'resume-item') {
		runner.resumeItem(payload.id);
		return;
	}
	if (action === 'retry-item') {
		runner.retryItem(payload.id);
		return;
	}
	if (action === 'remove-item') {
		var result = runner.removeItem(payload.id);
		if (result && result.reason === 'active') toast(t('list.activeCannotRemove'));
		return;
	}
	if (action === 'start-all') {
		runner.startAll();
		return;
	}
	if (action === 'pause-all') {
		runner.pauseAll();
		return;
	}
	if (action === 'resume-all') {
		runner.resumeAll();
		return;
	}
	if (action === 'clear-done') {
		runner.clearDone();
		return;
	}
	if (action === 'clear-all') {
		runner.clearAll();
		return;
	}
}

function parseStoredSetting(res, onParseError) {
	var parsed = res;
	if (typeof res === 'string') {
		try {
			parsed = res ? JSON.parse(res) : {};
		}
		catch (e) {
			if (typeof onParseError === 'function') onParseError(e);
			parsed = {};
		}
	}
	if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) parsed = {};
	return parsed;
}

var settingsTaskQueue = Promise.resolve();

function enqueueSettingsTask(task) {
	var run = settingsTaskQueue.then(task, task);
	settingsTaskQueue = run.then(function () {}, function () {});
	return run;
}

function reloadSettingFromStorage(options) {
	options = options || {};
	return enqueueSettingsTask(function () {
		return loadSetting().then(function (res) {
			var migrated = migrateSetting(parseStoredSetting(res));
			setting = migrated.setting;
			if (widget && typeof widget.syncSettings === 'function') widget.syncSettings(setting, options.keepDraft ? { keepDraft: true } : undefined);
			applySettingToUi();
			refreshAll();
			return setting;
		}, function () {
			return setting;
		});
	});
}

function onSaveSettings(next, changedKeys) {
	var normalizedNext = normalizeSetting(next);
	var keys = Array.isArray(changedKeys)
		? changedKeys.filter(function (key) { return key !== '__version'; })
		: Object.keys(normalizedNext).filter(function (key) { return key !== '__version'; });
	return enqueueSettingsTask(function () {
		var applyMerged = function (latestRaw) {
			var merged = normalizeSetting(parseStoredSetting(latestRaw));
			keys.forEach(function (key) {
				if (Object.prototype.hasOwnProperty.call(normalizedNext, key)) merged[key] = normalizedNext[key];
			});
			merged = normalizeSetting(merged);
			setting = merged;
			saveSetting(JSON.stringify(setting));
			if (widget && typeof widget.syncSettings === 'function') widget.syncSettings(setting, { keepDraft: true });
			applySettingToUi();
			refreshAll();
		};
		return loadSetting().then(function (res) {
			applyMerged(res);
		}, function () {
			applyMerged(null);
		});
	});
}

function onPreviewTheme(theme) {
	applyTheme(theme, document, widget ? widget.getHost() : null);
}

function onPreviewLanguage(lang) {
	setLanguage(lang);
	refreshAll();
}

function applySettingToUi() {
	setLanguage(setting['language']);
	applyTheme(setting['theme'], document, widget ? widget.getHost() : null);
	state.needNumberImages = !!setting['number-images'];
	if (!setting['qr-filter']) cancelQrScans();
}

function viewerGalleryKey(viewer) {
	if (!viewer) return '';
	var gallery = viewer.gallery || {};
	var gid = gallery.gid !== undefined && gallery.gid !== null ? String(gallery.gid) : '';
	if (!gid && viewer.id !== undefined && viewer.id !== null) gid = String(viewer.id);
	return gid;
}

function viewerFullImageKey(galleryKey, page) {
	return String(galleryKey || '') + ':' + String(page && page.index || 0) + ':' + String(page && page.url || '');
}

function stopViewerPrefetchTimer() {
	if (viewerPrefetchTimer !== null) {
		clearTimeout(viewerPrefetchTimer);
		viewerPrefetchTimer = null;
	}
}

function stopViewerImagePumpTimer() {
	if (viewerImagePumpTimer !== null) {
		clearTimeout(viewerImagePumpTimer);
		viewerImagePumpTimer = null;
	}
}

function resetViewerImageState() {
	viewerImageGeneration++;
	stopViewerPrefetchTimer();
	stopViewerImagePumpTimer();
	viewerPrefetchKey = null;
	viewerImagePending.forEach(function (pending) {
		if (pending && pending.handle && typeof pending.handle.abort === 'function') {
			try { pending.handle.abort(); } catch (e) {}
		}
	});
	viewerImagePending.clear();
	viewerImageQueue = [];
	viewerImageActiveCount = 0;
	viewerImageErrors.clear();
	viewerImageAutoRetries.clear();
	viewerImageVisibleKeys = new Set();
	viewerImageCache.clear();
}

function viewerFullImageErrorReason(error) {
	var kind = error && error.kind;
	if (kind === 'quota') return t('viewer.full.error.quota');
	if (kind === 'forbidden') return t('viewer.full.error.forbidden');
	if (kind === 'timeout') return t('viewer.full.error.timeout');
	if (kind === 'parse') return t('viewer.full.error.parse');
	if (kind === 'http') return t('viewer.full.error.http', { status: error.status || '' });
	if (kind === 'mime' || kind === 'empty') return t('viewer.full.error.mime');
	if (kind === 'ip-banned' || kind === 'suspended' || kind === 'unknown') return t('viewer.full.error.unknown');
	return t('viewer.full.error.network');
}

function findViewerPage(viewer, pageIndex) {
	var pages = viewer && viewer.pages && viewer.pages.pages ? viewer.pages.pages : [];
	for (var i = 0; i < pages.length; i++) {
		if (Number(pages[i].index) === Number(pageIndex)) return pages[i];
	}
	return pages[Number(pageIndex) - 1] || null;
}

function scheduleViewerImagePump() {
	if (viewerImagePumpTimer !== null) return;
	viewerImagePumpTimer = setTimeout(function () {
		viewerImagePumpTimer = null;
		pumpViewerImageQueue();
	}, 0);
}

function enqueueViewerImageLoad(viewer, page, key, mode, prefetch) {
	if (!viewer || !page || !page.url) return false;
	if (viewerImagePending.has(key) || viewerImageCache.has(key)) return false;
	var generation = viewerImageGeneration;
	var pending = { generation: generation, handle: null, mode: mode, prefetch: !!prefetch, started: false };
	viewerImagePending.set(key, pending);
	viewerImageQueue.push({ key: key, page: page, mode: mode, generation: generation, prefetch: !!prefetch });
	scheduleViewerImagePump();
	return true;
}

function nextViewerImageQueueIndex() {
	for (var i = 0; i < viewerImageQueue.length; i++) {
		if (!viewerImageQueue[i].prefetch) return i;
	}
	return viewerImageQueue.length ? 0 : -1;
}

function startViewerImageTask(task) {
	if (task.generation !== viewerImageGeneration) return;
	var pending = viewerImagePending.get(task.key);
	if (!pending || pending.started) return;
	pending.started = true;
	viewerImageActiveCount++;
	var handle;
	try {
		handle = loadViewerFullImage(task.page, {
			transport: transportFor(task.page.url),
			timeout: 30000,
			maxRetries: 2,
			mode: task.mode,
			retryDelay: VIEWER_IMAGE_RETRY_DELAY_MS,
			isLoggedIn: readGalleryMeta().loggedIn,
			isActive: function () { return task.generation === viewerImageGeneration; }
		});
	}
	catch (error) {
		viewerImageActiveCount = Math.max(0, viewerImageActiveCount - 1);
		if (viewerImagePending.get(task.key) === pending) viewerImagePending.delete(task.key);
		if (task.prefetch && viewerPrefetchKey === task.key) viewerPrefetchKey = null;
		viewerImageErrors.set(task.key, viewerFullImageErrorReason(error));
		if (!task.prefetch || isCurrentViewerPageKey(task.key)) refreshWidget();
		pumpViewerImageQueue();
		if (task.prefetch) scheduleViewerPrefetch(lastViewerContext, lastViewerContext ? lastViewerContext.imageMode : task.mode);
		return;
	}
	pending.handle = handle;
	handle.promise.then(function (entry) {
		if (task.generation !== viewerImageGeneration) {
			revokeViewerImageEntry(entry);
			return;
		}
		viewerImageActiveCount = Math.max(0, viewerImageActiveCount - 1);
		if (viewerImagePending.get(task.key) === pending) viewerImagePending.delete(task.key);
		if (task.prefetch && viewerPrefetchKey === task.key) viewerPrefetchKey = null;
		viewerImageErrors.delete(task.key);
		viewerImageAutoRetries.delete(task.key);
		viewerImageCache.set(task.key, entry);
		if (!task.prefetch || isCurrentViewerPageKey(task.key)) refreshWidget();
		pumpViewerImageQueue();
		if (task.prefetch) scheduleViewerPrefetch(lastViewerContext, lastViewerContext ? lastViewerContext.imageMode : task.mode);
	}, function (error) {
		if (task.generation !== viewerImageGeneration) return;
		viewerImageActiveCount = Math.max(0, viewerImageActiveCount - 1);
		if (viewerImagePending.get(task.key) === pending) viewerImagePending.delete(task.key);
		if (task.prefetch && viewerPrefetchKey === task.key) viewerPrefetchKey = null;
		if (!isAbortError(error)) {
			viewerImageErrors.set(task.key, viewerFullImageErrorReason(error));
			if (!task.prefetch || isCurrentViewerPageKey(task.key)) refreshWidget();
		}
		pumpViewerImageQueue();
		if (task.prefetch) scheduleViewerPrefetch(lastViewerContext, lastViewerContext ? lastViewerContext.imageMode : task.mode);
	});
}

function pumpViewerImageQueue() {
	while (viewerImageActiveCount < VIEWER_IMAGE_CONCURRENCY) {
		var index = nextViewerImageQueueIndex();
		if (index < 0) return;
		var task = viewerImageQueue.splice(index, 1)[0];
		if (task.generation !== viewerImageGeneration) continue;
		startViewerImageTask(task);
	}
}

function cancelQueuedViewerImageLoads() {
	if (!viewerImageQueue.length) return;
	var queued = viewerImageQueue;
	viewerImageQueue = [];
	for (var i = 0; i < queued.length; i++) {
		var task = queued[i];
		var pending = viewerImagePending.get(task.key);
		if (pending && !pending.started) viewerImagePending.delete(task.key);
		if (task.prefetch && viewerPrefetchKey === task.key) viewerPrefetchKey = null;
	}
}

function scheduleViewerFullImageLoad(viewer, page, key, mode) {
	if (!viewer || !page || !page.url || viewerImagePending.has(key) || viewerImageCache.has(key)) return;
	enqueueViewerImageLoad(viewer, page, key, mode, false);
}

function getViewerFullImageState(viewer, page, mode) {
	mode = mode === 'resample' ? 'resample' : 'full';
	if (!page || !page.url) return { loading: false, error: '', src: '', unavailable: true, mode: mode, fallback: false };
	var key = viewerFullImageKey(viewerGalleryKey(viewer), page);
	var wasVisible = viewerImageVisibleKeys.has(key);
	if (viewerImageVisibleNow) viewerImageVisibleNow.add(key);
	else viewerImageVisibleKeys.add(key);
	var cached = viewerImageCache.get(key);
	if (cached) return { loading: false, error: '', src: cached.src, imageURL: cached.imageURL, key: key, mode: cached.mode || mode, fallback: !!cached.fallback, resolution: cached.resolution || null };
	if (viewerImagePending.has(key)) return { loading: true, error: '', src: '', key: key, mode: mode, fallback: false };
	if (viewerImageErrors.has(key)) {
		var retries = viewerImageAutoRetries.get(key) || 0;
		if (!wasVisible && retries < VIEWER_IMAGE_MAX_AUTO_RETRIES) {
			viewerImageAutoRetries.set(key, retries + 1);
			viewerImageErrors.delete(key);
			scheduleViewerFullImageLoad(viewer, page, key, mode);
			return { loading: true, error: '', src: '', key: key, mode: mode, fallback: false };
		}
		return { loading: false, error: viewerImageErrors.get(key), src: '', key: key, mode: mode, fallback: false };
	}
	scheduleViewerFullImageLoad(viewer, page, key, mode);
	return { loading: true, error: '', src: '', key: key, mode: mode, fallback: false };
}

function retryViewerFullImage(pageIndex) {
	var viewer = lastViewerContext;
	if (!viewer) return;
	var index = Number(pageIndex) || 1;
	var page = findViewerPage(viewer, index);
	if (!page || !page.url) return;
	var key = viewerFullImageKey(viewerGalleryKey(viewer), page);
	var mode = viewer.imageMode === 'resample' ? 'resample' : 'full';
	viewerImageErrors.delete(key);
	viewerImageAutoRetries.delete(key);
	if (viewerImagePending.has(key)) return;
	scheduleViewerFullImageLoad(viewer, page, key, mode);
	refreshWidget();
}

function getViewerFlowImages(viewer, mode, range, total, current) {
	var images = {};
	if (!viewer) return images;
	var limit = total > 0 ? total : current;
	var start = range && isFinite(Number(range.start)) ? Math.round(Number(range.start)) : current;
	var end = range && isFinite(Number(range.end)) ? Math.round(Number(range.end)) : current;
	start = Math.max(1, Math.min(limit || 1, start));
	end = Math.max(start, Math.min(limit || 1, end));
	if (end - start > 12) end = start + 12;
	for (var idx = start; idx <= end; idx++) {
		var page = findViewerPage(viewer, idx);
		if (!page || !page.url) {
			images[idx] = { loading: false, error: '', src: '', unavailable: true, mode: mode, fallback: false };
			continue;
		}
		images[idx] = getViewerFullImageState(viewer, page, mode);
	}
	return images;
}

function viewerBatchSize() {
	var value = Number(setting['viewer-batch']);
	if (!isFinite(value)) value = 5;
	return Math.max(1, Math.min(10, Math.round(value)));
}

function viewerPrefetchCandidates(viewer) {
	if (!viewer) return [];
	var total = Math.max(Number(viewer.total) || 0, viewer.pages && viewer.pages.pages ? viewer.pages.pages.length : 0);
	if (total <= 1) return [];
	var current = Math.max(1, Math.min(total, Number(viewer.pageIndex) || 1));
	var batch = viewerBatchSize();
	var pages = [];
	for (var i = 1; i <= batch; i++) {
		var ahead = current + i;
		if (ahead <= total) pages.push(ahead);
	}
	for (var j = 1; j <= batch; j++) {
		var behind = current - j;
		if (behind >= 1) pages.push(behind);
	}
	return pages;
}

function isCurrentViewerPageKey(key) {
	if (!lastViewerContext) return false;
	var page = findViewerPage(lastViewerContext, lastViewerContext.pageIndex || 1);
	if (!page) return false;
	return viewerFullImageKey(viewerGalleryKey(lastViewerContext), page) === key;
}

function scheduleViewerPrefetch(viewer, mode) {
	if (!viewer) return;
	if (viewerPrefetchTimer !== null || viewerPrefetchKey !== null) return;
	var generation = viewerImageGeneration;
	var candidates = viewerPrefetchCandidates(viewer);
	var nextPage = null;
	var nextKey = '';
	for (var i = 0; i < candidates.length; i++) {
		var page = findViewerPage(viewer, candidates[i]);
		if (!page || !page.url) continue;
		var key = viewerFullImageKey(viewerGalleryKey(viewer), page);
		if (viewerImageCache.has(key) || viewerImagePending.has(key) || viewerImageErrors.has(key)) continue;
		nextPage = page;
		nextKey = key;
		break;
	}
	if (!nextPage) return;
	viewerPrefetchTimer = setTimeout(function () {
		viewerPrefetchTimer = null;
		if (generation !== viewerImageGeneration || !lastViewerContext) return;
		if (viewerImageCache.has(nextKey) || viewerImagePending.has(nextKey) || viewerImageErrors.has(nextKey)) {
			scheduleViewerPrefetch(lastViewerContext, lastViewerContext ? lastViewerContext.imageMode : mode);
			return;
		}
		startViewerPrefetch(viewer, nextPage, nextKey, mode, generation);
	}, 0);
}

function startViewerPrefetch(viewer, page, key, mode, generation) {
	if (generation !== viewerImageGeneration || !lastViewerContext) return false;
	viewerPrefetchKey = key;
	if (!enqueueViewerImageLoad(viewer, page, key, mode, true)) {
		viewerPrefetchKey = null;
		scheduleViewerPrefetch(lastViewerContext, lastViewerContext ? lastViewerContext.imageMode : mode);
		return false;
	}
	return true;
}

function getViewModel(ui) {
	var scenario = detectScenario();
	var galleryTitleMode = normalizeGalleryTitleMode(setting['gallery-title']);
	var gallery = scenario === 'gallery' ? getCurrentGalleryContext() : null;
	var queueState = downloadList.getState();
	var queue = queueState.items;
	var activeId = queueState.activeId;
	var activeItem = activeId ? downloadList.getItem(activeId) : null;
	var currentItem = gallery ? downloadList.findByGid(gallery.gid) : null;
	var activeProgress = null;
	if (activeItem && state.currentItemId === activeItem.id && (activeItem.status === 'downloading' || activeItem.status === 'paused')) {
		activeProgress = getCurrentProgress();
	}
	var currentProgress = null;
	if (currentItem && state.currentItemId === currentItem.id && (currentItem.status === 'downloading' || currentItem.status === 'paused')) {
		currentProgress = getCurrentProgress();
	}
	var limits = getLimitsView();
	var env = getDerivedEnv();
	var options = gallery ? getCurrentOptions() : { range: '', numberImages: false, fileName: '', dirName: '' };
	var currentDerived = gallery ? derivedCache.getCurrent(gallery, options, env) : null;
	var cost = currentDerived ? currentDerived.cost : null;
	var currentPagesKey = gallery ? ('current:' + gallery.gid) : null;
	var currentPagesState = null;
	if (gallery) {
		var currentCached = pageListCache.get(currentPagesKey);
		if (!currentCached) {
			currentPagesState = { loading: true, error: '', pages: [] };
			setTimeout(requestCurrentPages, 0);
		}
		else {
			currentPagesState = currentCached;
			if (currentCached.complete === false && !currentCached.loading && !currentCached.error) setTimeout(requestCurrentPages, 0);
		}
	}
	var warnings = [];
	if (gallery) {
		if (limits.suspended) warnings.push({ tone: 'danger', text: t('gallery.suspended.note') });
		if (limits.ipBanned) warnings.push({ tone: 'danger', text: t('gallery.ipBanned.note') });
		var posted = gallery.posted;
		if (isInPeakHours() && !isRecentGallery(undefined, posted)) warnings.push({ tone: 'warn', text: t('gallery.peak.note') });
		if (isAncientGallery(undefined, posted)) warnings.push({ tone: 'warn', text: t('gallery.ancient.note') });
		if (gallery.isLive) {
			var torrentsNode = document.querySelector('#gd5 a[onclick*="gallerytorrents.php"]');
			var torrentsMatch = torrentsNode ? torrentsNode.textContent.match(/\d+/) : null;
			var torrentsCount = torrentsMatch ? Number(torrentsMatch[0]) : 0;
			if (torrentsCount > 0) warnings.push({ tone: 'accent', text: t('gallery.torrent.note', { count: torrentsCount }) });
		}
		if (!state.isTor && !readGalleryMeta().loggedIn) warnings.push({ tone: 'warn', text: t('gallery.notLoggedIn.note') });
		var galleryPages = Number(gallery.pages) || 0;
		var gallerySizeMB = Number(gallery.fileSizeMB) || (galleryPages * ESTIMATED_PAGE_SIZE_MB);
		var largeGallery = gallerySizeMB >= LARGE_GALLERY_WARN_MB || galleryPages > LARGE_GALLERY_WARN_PAGES;
		if (largeGallery) {
			if (!isFileSystemAccessSupported()) {
				warnings.push({ tone: 'warn', text: t('gallery.large.batchNote', { size: formatSize(gallerySizeMB), pages: fmtNum(galleryPages), limit: formatSize(getZipPartBudgetBytes() / 1048576) }) });
			}
			else if (gallerySizeMB >= LARGE_GALLERY_WARN_MB) {
				warnings.push({ tone: 'warn', text: t('gallery.large.note', { size: formatSize(gallerySizeMB) }) });
			}
		}
		if (limits.cur !== null && limits.total !== null && cost) {
			var costValue = cost.isUsingGP ? cost.leastCost : cost.normalCost;
			var finalLimits = limits.cur + (Number(costValue) || 0);
			if (finalLimits > limits.total) {
				warnings.push({ tone: 'warn', text: t('gallery.limits.note', { cur: fmtNum(limits.cur), cost: fmtNum(costValue), final: fmtNum(finalLimits), total: fmtNum(limits.total) }) });
			}
		}
	}
	var currentSelectedPages = currentDerived ? currentDerived.selectedPages : 0;
	var panelVisible = ui.open !== false;
	var listTabVisible = panelVisible && ui.tab === 'list';
	var listingTabVisible = panelVisible && scenario === 'listing' && ui.tab === 'current';
	var queueByGid = {};
	var itemCosts = {};
	var itemSelectedPages = {};
	var itemOutputs = {};
	queue.forEach(function (item) {
		queueByGid[item.gid] = item;
	});
	if (listTabVisible) {
		queue.forEach(function (item) {
			var derived = derivedCache.getItem(item, env);
			itemCosts[item.id] = derived.cost;
			itemSelectedPages[item.id] = derived.selectedPages;
			itemOutputs[item.id] = derived.outputName;
		});
	}
	var listingCosts = {};
	var listingSelectedPages = {};
	if (listingTabVisible) {
		listingRefs.forEach(function (ref) {
			var queuedRef = queueByGid[ref.gid];
			var listingOptions = queuedRef ? queuedRef.options : listingDraftOptions[ref.gid];
			var derived = derivedCache.getListing(ref, listingOptions || {}, env);
			listingCosts[ref.gid] = derived.cost;
			listingSelectedPages[ref.gid] = derived.selectedPages;
		});
	}
	var listingAdded = 0;
	listingRefs.forEach(function (ref) {
		if (queueByGid[ref.gid]) listingAdded++;
	});
	var splitItem = null;
	var splitPages = null;
	var splitTotal = 0;
	var splitSelected = [];
	var listingDetailActive = scenario === 'listing' && ui.tab !== 'list' && (ui.listingSplitMode || ui.expandedListingGid);
	if (listingDetailActive) {
		var detailGid = ui.listingSplitMode ? ui.listingSplitSelectedGid : ui.expandedListingGid;
		var detailRef = null;
		for (var di = 0; di < listingRefs.length; di++) {
			if (String(listingRefs[di].gid) === String(detailGid)) {
				detailRef = listingRefs[di];
				break;
			}
		}
		if (!detailRef && ui.listingSplitMode) detailRef = listingRefs[0] || null;
		if (detailRef) {
			var detailQueueItem = downloadList.findByGid(detailRef.gid);
			var detailKey = detailQueueItem ? detailQueueItem.id : ('listing:' + detailRef.gid);
			var detailOptions = detailQueueItem ? detailQueueItem.options : (listingDraftOptions[detailRef.gid] || { range: '', excludedPages: [] });
			splitItem = Object.assign({}, detailRef, {
				id: detailKey,
				gid: detailRef.gid,
				token: detailRef.token,
				url: detailRef.url,
				host: detailRef.host,
				pages: detailRef.pages,
				totalPages: detailRef.pages,
				options: detailOptions,
				listing: true,
				listingGid: detailRef.gid
			});
			var detailCached = pageListCache.get(detailKey);
			splitPages = detailCached || { loading: false, error: '', pages: [] };
			var detailPageCount = splitPages.pages ? splitPages.pages.length : 0;
			splitTotal = Math.max(Number(detailRef.pages) || 0, detailPageCount);
			splitSelected = resolveSelectedPages(detailOptions, splitTotal);
			var detailDerived = detailQueueItem ? derivedCache.getItem(detailQueueItem, env) : derivedCache.getListing(detailRef, detailOptions, env);
			itemCosts[detailKey] = detailDerived.cost;
			itemOutputs[detailKey] = detailDerived.outputName;
		}
	}
	else if ((ui.splitMode || ui.expandedItemId) && queue.length) {
		var detailItemId = ui.splitMode ? ui.splitSelectedId : ui.expandedItemId;
		splitItem = detailItemId ? downloadList.getItem(detailItemId) : null;
		if (!splitItem && ui.splitMode) splitItem = activeItem || queue[0];
		if (splitItem) {
			var cached = pageListCache.get(splitItem.id);
			if ((!cached || !(cached.pages && cached.pages.length)) && splitItem.gid) {
				var listingCached = pageListCache.get('listing:' + splitItem.gid);
				if (listingCached && listingCached.pages && listingCached.pages.length) cached = listingCached;
			}
			splitPages = cached || { loading: false, error: '', pages: [] };
			var queuePageCount = splitPages.pages ? splitPages.pages.length : 0;
			splitTotal = Math.max(Number(splitItem.totalPages || splitItem.pages) || 0, queuePageCount);
			splitSelected = resolveSelectedPages(splitItem.options, splitTotal);
			if (!listTabVisible) {
				var splitDerived = derivedCache.getItem(splitItem, env);
				itemCosts[splitItem.id] = splitDerived.cost;
				itemOutputs[splitItem.id] = splitDerived.outputName;
			}
		}
	}
	var viewer = null;
	if (ui.viewer && ui.viewer.source) {
		var viewerSource = ui.viewer.source === 'listing' ? 'listing' : (ui.viewer.source === 'current' ? 'current' : 'queue');
		if (viewerSource === 'current') {
			if (gallery && String(gallery.gid) === String(ui.viewer.id)) {
				var currentViewerPages = currentPagesState || { loading: false, error: '', pages: [] };
				viewer = {
					source: 'current',
					id: String(gallery.gid),
					detailKey: currentPagesKey,
					gallery: gallery,
					pages: currentViewerPages,
					total: Number(gallery.pages) || (currentViewerPages.pages ? currentViewerPages.pages.length : 0),
					selected: [],
					index: 0,
					count: 1,
					prev: null,
					next: null
				};
			}
		}
		else {
			var viewerList = viewerSource === 'listing' ? listingRefs : queue;
			var viewerIndex = -1;
			for (var vi = 0; vi < viewerList.length; vi++) {
				var viewerEntryId = viewerSource === 'listing' ? String(viewerList[vi].gid) : viewerList[vi].id;
				if (viewerEntryId === String(ui.viewer.id)) {
					viewerIndex = vi;
					break;
				}
			}
			if (viewerIndex >= 0) {
				var viewerEntry = viewerList[viewerIndex];
				var viewerQueueItem = viewerSource === 'listing' ? downloadList.findByGid(viewerEntry.gid) : viewerEntry;
				var viewerDetailKey = viewerSource === 'listing' ? (viewerQueueItem ? viewerQueueItem.id : ('listing:' + viewerEntry.gid)) : viewerEntry.id;
				var viewerOptions = viewerSource === 'listing' ? (viewerQueueItem ? viewerQueueItem.options : (listingDraftOptions[viewerEntry.gid] || { range: '', excludedPages: [] })) : viewerEntry.options;
				var viewerCached = pageListCache.get(viewerDetailKey);
				var viewerPages = viewerCached || { loading: true, error: '', pages: [] };
				if (!viewerCached || (viewerCached.complete === false && !viewerCached.loading && !viewerCached.error)) {
					setTimeout(function () { requestSplitPages(viewerDetailKey); }, 0);
				}
				var viewerTotal = viewerSource === 'listing'
					? (Number(viewerEntry.pages) || (viewerPages.pages ? viewerPages.pages.length : 0))
					: (Number(viewerEntry.totalPages || viewerEntry.pages) || (viewerPages.pages ? viewerPages.pages.length : 0));
				var viewerGallery = viewerSource === 'listing'
					? Object.assign({}, viewerEntry, { id: viewerDetailKey, totalPages: viewerEntry.pages, options: viewerOptions })
					: viewerEntry;
				var makeViewerTarget = function (entry) {
					if (!entry) return null;
					if (viewerSource === 'listing') {
						var q = downloadList.findByGid(entry.gid);
						return { source: 'listing', id: String(entry.gid), detailKey: q ? q.id : ('listing:' + entry.gid), title: entry.title || '', subtitle: entry.subtitle || '', thumb: entry.thumb || '', thumbSprite: entry.thumbSprite || null };
					}
					return { source: 'queue', id: entry.id, detailKey: entry.id, title: entry.title || '', subtitle: entry.subtitle || '', thumb: entry.thumb || '', thumbSprite: entry.thumbSprite || null };
				};
				viewer = {
					source: viewerSource,
					id: viewerSource === 'listing' ? String(viewerEntry.gid) : viewerEntry.id,
					detailKey: viewerDetailKey,
					gallery: viewerGallery,
					pages: viewerPages,
					total: viewerTotal,
					selected: resolveSelectedPages(viewerOptions, viewerTotal),
					index: viewerIndex,
					count: viewerList.length,
					prev: makeViewerTarget(viewerIndex > 0 ? viewerList[viewerIndex - 1] : null),
					next: makeViewerTarget(viewerIndex < viewerList.length - 1 ? viewerList[viewerIndex + 1] : null)
				};
			}
		}
	}
	if (viewer) {
		var viewerLogKey = (viewer.source || '') + ':' + viewerGalleryKey(viewer);
		if (viewerLogKey !== lastLoggedViewerKey) {
			lastLoggedViewerKey = viewerLogKey;
			var viewerLogGallery = viewer.gallery || {};
			logEvent('log.viewer.open', { title: viewerLogGallery.title || viewer.id || '', subtitle: viewerLogGallery.subtitle || '' }, 'info');
		}
	}
	else if (lastLoggedViewerKey) {
		lastLoggedViewerKey = '';
	}
	var viewerImageMode = VIEWER_IMAGE_MODES.indexOf(setting['viewer-image']) >= 0 ? setting['viewer-image'] : 'resample';
	var nextViewerGalleryKey = viewer ? viewerGalleryKey(viewer) : viewerImageGalleryKey;
	if (viewerImageMode !== viewerImageModeState || nextViewerGalleryKey !== viewerImageGalleryKey) {
		resetViewerImageState();
		viewerImageModeState = viewerImageMode;
		viewerImageGalleryKey = nextViewerGalleryKey;
	}
	if (!viewer) {
		stopViewerPrefetchTimer();
		cancelQueuedViewerImageLoads();
	}
	var viewerReadingMode = setting['viewer-reading'] === 'continuous' ? 'continuous' : 'single';
	viewerImageVisibleNow = new Set();
	if (viewer) {
		viewer.imageMode = viewerImageMode;
		viewer.readingMode = viewerReadingMode;
		var viewerPageTotal = Math.max(Number(viewer.total) || 0, viewer.pages && viewer.pages.pages ? viewer.pages.pages.length : 0);
		var viewerPageIndex = ui.viewer.page === null ? (viewerPageTotal || 1) : Math.max(1, Math.min(viewerPageTotal || 1, Number(ui.viewer.page) || 1));
		viewer.pageIndex = viewerPageIndex;
		var viewerPage = findViewerPage(viewer, viewerPageIndex);
		viewer.fullImage = getViewerFullImageState(viewer, viewerPage, viewerImageMode);
		viewer.flowImages = viewerReadingMode === 'continuous' ? getViewerFlowImages(viewer, viewerImageMode, ui.viewerFlowRange, viewerPageTotal, viewerPageIndex) : null;
		var viewerLoader = findPageListLoader(viewer.detailKey);
		if (viewerLoader) viewerLoader.ensure(viewerPageIndex);
	}
	lastViewerContext = viewer;
	viewerImageVisibleKeys = viewerImageVisibleNow;
	viewerImageVisibleNow = null;
	if (viewer) scheduleViewerPrefetch(viewer, viewerImageMode);
	var currentStatusLabel = currentItem ? statusLabel(currentItem, currentItem.progress || 0) : '';
	return {
		scenario: scenario,
		galleryTitleMode: galleryTitleMode,
		gallery: gallery,
		currentPages: currentPagesState,
		currentPagesKey: currentPagesKey,
		currentPageWindow: ui.currentPageWindow,
		currentItem: currentItem,
		currentProgress: currentProgress,
		currentResult: currentItem ? {
			durationMs: currentItem.startedAt && currentItem.finishedAt ? currentItem.finishedAt - currentItem.startedAt : 0,
			failed: currentItem.failed || 0,
			done: currentItem.downloaded || 0,
			sizeMB: currentItem.sizeMB || 0,
			pages: currentItem.totalPages || currentItem.pages || 0
		} : null,
		currentStatusLabel: currentStatusLabel,
		options: options,
		selectedPages: currentSelectedPages,
		limits: limits,
		cost: cost,
		isPeak: isInPeakHours(),
		warnings: warnings,
		pauseActions: state.pauseActions,
		retryCount: setting['retry-count'],
		listing: listingRefs,
		listingDraftOptions: Object.assign({}, listingDraftOptions),
		listingAdded: listingAdded,
		listingCosts: listingCosts,
		listingSelectedPages: listingSelectedPages,
		queue: queue,
		queueByGid: queueByGid,
		activeId: activeId,
		queuePaused: queueState.queuePaused,
		activeProgress: activeProgress,
		itemCosts: itemCosts,
		itemSelectedPages: itemSelectedPages,
		itemOutputs: itemOutputs,
		splitItem: splitItem,
		splitPages: splitPages,
		splitTotal: splitTotal,
		splitSelected: splitSelected,
		viewer: viewer,
		isFileSystemAccessSupported: isFileSystemAccessSupported(),
		favoriteCategories: favoriteCategories,
		favoriteAvailable: !!favoriteCategories,
		logs: downloadLog.list(),
		launcher: launcherInfo(queueState, activeProgress)
	};
}

function reloadVisibleData() {
	loadImageLimits();
	if (downloadList) downloadList.load().then(refreshAll);
}

function initVisibilityListener() {
	var handler = createVisibilityHandler({
		getState: function () { return state; },
		onVisible: reloadVisibleData
	});
	document.addEventListener('visibilitychange', function () {
		handler.handleVisibilityChange();
		if (document.hidden) {
			if (downloadList) {
				try {
					downloadList.flush();
				}
				catch (e) {}
			}
			return;
		}
		if (!state.emptyAudio) reloadVisibleData();
		reloadSettingFromStorage({ keepDraft: true });
	});
	state.visibleState = !document.hidden;
}

function initSetting() {
	return loadSetting().then(function (res) {
		var parsed = parseStoredSetting(res, function (e) {
			console.error('[EHD] Failed to parse setting, fallback to default.', e);
		});
		var migrated = migrateSetting(parsed);
		setting = migrated.setting;
		setLanguage(setting['language']);
		localStorage.removeItem('ehd-image-limits-g.e-hentai.org');
		localStorage.removeItem('ehd-image-limits-r.e-hentai.org');
		if (migrated.legacy.singleThread) alert(t('alert.singleThread'));
		if (migrated.changed || migrated.versionChanged) saveSetting(JSON.stringify(setting));
		state.needNumberImages = !!setting['number-images'];
	}).catch(function (e) {
		console.error('[EHD] Failed to load setting, fallback to default.', e);
		setting = normalizeSetting({});
		setLanguage(setting['language']);
		state.needNumberImages = !!setting['number-images'];
	});
}

function setupWidget() {
	widget = mountWidget({
		initialRender: false,
		getSettings: function () { return setting; },
		getViewModel: getViewModel,
		onAction: handleAction,
		onOptionChange: onOptionChange,
		onSaveSettings: onSaveSettings,
		onPreviewTheme: onPreviewTheme,
		onPreviewLanguage: onPreviewLanguage,
		onSplitRequest: requestSplitPages,
		onCurrentPagesRequest: requestCurrentPages,
		onVisiblePages: handlePageListVisiblePages,
		onViewerFullImageRetry: retryViewerFullImage,
		onRefreshLimits: function () { loadImageLimits(true); },
		onSplitSelectionChange: onSplitSelectionChange,
		onRangeApply: applyGalleryRange,
		onOpenChange: function (open) {
			if (open) {
				if (downloadList) downloadList.load().then(refreshAll);
				loadImageLimits();
				reloadSettingFromStorage({});
				refreshFavoriteCategories();
			}
		}
	});
	applyTheme(setting['theme'], document, widget.getHost());
}

function setupListing() {
	if (detectScenario() === 'gallery') return;
	listingButtons = mountListingButtons({
		getRefs: getListingRefs,
		getItem: function (gid) { return downloadList.findByGid(gid); },
		isInList: function (gid) { return !!downloadList.findByGid(gid); },
		onToggle: toggleGallery,
		onStart: function (gid) {
			var item = downloadList.findByGid(gid);
			if (item) runner.startItem(item.id);
		},
		onView: function (gid) {
			if (!widget) return;
			var queued = downloadList.findByGid(gid);
			var detailKey = queued ? queued.id : ('listing:' + gid);
			widget.openViewer({ source: 'listing', id: String(gid), page: 1, detailKey: detailKey });
		},
		onAddAll: addAllOnPage,
		onRangeRequest: function (gid, item, anchorRect) {
			if (widget && typeof widget.openRangeDialog === 'function') widget.openRangeDialog({ gid: gid, origin: 'listing', anchorRect: anchorRect || null });
		},
		onMount: function () {
			if (refreshListingRefs()) scheduleWidgetRefresh();
		}
	});
}

function setupThemeWatcher() {
	try {
		mq = window.matchMedia('(prefers-color-scheme: dark)');
	}
	catch (e) {
		mq = null;
	}
	if (!mq) return;
	var onMq = function () {
		if (setting.theme === 'auto') {
			applyTheme('auto', document, widget ? widget.getHost() : null);
			refreshWidget();
		}
	};
	if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onMq);
	else if (typeof mq.addListener === 'function') mq.addListener(onMq);
}

function initApp() {
	console.log('[EHD] UserAgent >', navigator.userAgent);
	console.log('[EHD] Script Handler >', gmInfo.scriptHandler || 'Unknown');
	console.log('[EHD] Script Handler Version >', gmInfo.version || 'Unknown');
	console.log('[EHD] E-Hentai / ExHentai Ultimate Version >', gmScript.version || 'Unknown');
	console.log('[EHD] Current URL >', window.location.href);
	console.log('[EHD] Is Logged In >', readGalleryMeta().loggedIn);

	if (gmInfo.scriptHandler === 'Tampermonkey' && compareVersions(gmInfo.version || '', '5.3.2') >= 0) {
		state.serializedRequestPatched = patchTMSerializedGMXhr();
	}

	refreshListingRefs();
	initSetting().then(function () {
		downloadList = createDownloadList({});
		return downloadList.load();
	}).then(function () {
		runner = createQueueRunner({ list: downloadList, engine: engine });
		runner.subscribe(handleRunnerEvent);
		downloadList.subscribe(function (event) {
			if (event && event.type === 'item:updated' && isProgressPatch(event.patch)) {
				scheduleWidgetRefresh();
				return;
			}
			refreshAll();
		});
		setupWidget();
		setupListing();
		setupThemeWatcher();
		initVisibilityListener();
		startLimitsPolling();
		getResolutionSetting(false);
		refreshFavoriteCategories();
		refreshAll();
	}).catch(function (e) {
		console.error('[EHD] Failed to initialize app.', e);
	});
}

window.getzip = function () {
	saveDownloaded(true);
};

function flushPersistence() {
	try {
		flushSetting();
	}
	catch (e) {}
	if (downloadList) {
		try {
			downloadList.flush();
		}
		catch (e) {}
	}
}

window.addEventListener('storage', function (event) {
	var key = event && event.key;
	switch (key) {
		case 'ehd-resolution':
			state.resolutionSettingCache = null;
			refreshAll();
			return;
		case 'ehD-download-list':
			if (downloadList) {
				downloadList.load().then(refreshAll);
				return;
			}
			break;
		case SETTING_KEY:
			reloadSettingFromStorage({ keepDraft: true });
			return;
		default:
			break;
	}
	refreshAll();
});

window.addEventListener('pagehide', function () {
	flushPersistence();
});

window.addEventListener('beforeunload', function (event) {
	flushPersistence();
	if (state.isDownloading || state.isPausing || state.isSaving) {
		event.returnValue = t('dialog.beforeUnload');
		return event.returnValue;
	}
	for (var i = 0; i < state.fetchThread.length; i++) {
		if (typeof state.fetchThread[i] !== 'undefined' && 'abort' in state.fetchThread[i]) state.fetchThread[i].abort();
	}
});

if (shouldMount()) {
	initApp();
}
