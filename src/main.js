'use strict';

import './core/set-immediate-shim.js';
import JSZip from 'jszip';
import { compareVersions, patchTMSerializedGMXhr, revertTMSerializedGMXhrPatch } from './vendor/tm-patch.js';
import { ehDownloadRegex } from './core/regex.js';
import { replaceHTMLEntites, escapeHTML } from './core/html-entities.js';
import { getSafeName as getSafeNamePure, getReplacedName as getReplacedNamePure, renameImages, formatImageNumber, sanitizeZipPath, sanitizeZipFileName } from './core/filename.js';
import { parsePagesRange } from './core/parse/pages-range.js';
import { parseImageUrl } from './core/parse/image-url.js';
import { parseFileSizeAndLength } from './core/parse/file-size.js';
import { parseImagePage } from './core/parse/image-page.js';
import { classifyImageResponse } from './core/parse/response.js';
import { parseMpvResponse } from './core/parse/mpv.js';
import { parseImageLimits, parseResolutionSetting } from './core/parse/limits.js';
import { preCalculateCost as preCalculateCostPure } from './core/parse/cost.js';
import { normalizeSetting, migrateSetting, applySetting as applySettingCore, loadSetting, saveSetting } from './core/settings.js';
import { readGalleryMeta, isRecentGallery, isAncientGallery, isDonator, isGPRequired, invalidateDonatorCache } from './core/gallery-meta.js';
import { isInPeakHours } from './core/time.js';
import { getSha1Checksum } from './core/checksum.js';
import { createGenerateConfig, buildZipStream, clearZip as clearZipEntries } from './core/zip/zip-builder.js';
import { downloadBlob, saveWithFileSystemAccess } from './core/zip/save.js';
import { isFileSystemAccessSupported, pickSaveFileHandle } from './core/fs/file-system-access.js';
import { t, setLanguage } from './i18n/index.js';
import { shouldPassCookies } from './core/security.js';

window.JSZip = JSZip;

console.log('[EHD] E-Hentai Ultimate Downloader is running.');
console.log('[EHD] Bugs Report >', 'https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader/issues');
console.log('[EHD] To report a bug, it\'s recommended to provide the logs started with "[EHD]", thanks. =w=');

// GM API compatibility shim (loadSetting/saveSetting) lives in core/settings.js.
var gmInfo = (typeof GM_info !== 'undefined' && GM_info) || (typeof GM !== 'undefined' && GM.info) || {};
var gmScript = gmInfo.script && typeof gmInfo.script === 'object' ? gmInfo.script : {};

function gmXmlHttpRequest(details) {
	var impl = null;
	if (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function') {
		impl = function (d) { return GM.xmlHttpRequest(d); };
	}
	else if (typeof GM_xmlhttpRequest === 'function') {
		impl = function (d) { return GM_xmlhttpRequest(d); };
	}
	if (!impl) {
		console.error('[EHD] GM_xmlhttpRequest is not available in this userscript manager.');
		if (details && typeof details.onerror === 'function') {
			setTimeout(function () {
				try {
					details.onerror({ error: 'GM_xmlhttpRequest is not available', readyState: 0, status: 0, statusText: '', finalUrl: details.url || '', responseHeaders: '' });
				}
				catch (e) {
					console.error('[EHD] Failed to handle unavailable GM_xmlhttpRequest.', e);
				}
			}, 0);
		}
		return { abort: function () {} };
	}
	return impl(details);
}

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

var zip;
var imageList = [];
var imageData = [];
var infoStr;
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
var limitsTimer = null;
var limitsLoading = false;
var sharedTextDecoder = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
var fetchCount = 0;
var downloadedCount = 0;
var totalCount = 0;
var retryCount = 0;
var failedCount = 0;
var fetchThread = [];
var dirName;
var fileName;
var progressTable = null;
var needNumberImages = false;
var pagesRange = [];
var isDownloading = false;
var isPausing = false;
var isSaving = false;
var pendingSaveHandlePromise = null;
var pageURLsList = [];
var getAllPagesURLFin = false;
var pretitle = document.title;
var needTitleStatus = false;
var delayTime = 0;
var visibleState = true;
var serializedRequestPatched = false;
var isTor = location.hostname === 'exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion';
var fetchPagesXHR = new XMLHttpRequest();
var emptyAudio;
var emptyAudioFile = 'data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU3LjcxLjEwMAAAAAAAAAAAAAAA/+M4wAAAAAAAAAAAAEluZm8AAAAPAAAAEAAABVgANTU1NTU1Q0NDQ0NDUFBQUFBQXl5eXl5ea2tra2tra3l5eXl5eYaGhoaGhpSUlJSUlKGhoaGhoaGvr6+vr6+8vLy8vLzKysrKysrX19fX19fX5eXl5eXl8vLy8vLy////////AAAAAExhdmM1Ny44OQAAAAAAAAAAAAAAACQCgAAAAAAAAAVY82AhbwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+MYxAALACwAAP/AADwQKVE9YWDGPkQWpT66yk4+zIiYPoTUaT3tnU487uNhOvEmQDaCm1Yz1c6DPjbs6zdZVBk0pdGpMzxF/+MYxA8L0DU0AP+0ANkwmYaAMkOKDDjmYoMtwNMyDxMzDHE/MEsLow9AtDnBlQgDhTx+Eye0GgMHoCyDC8gUswJcMVMABBGj/+MYxBoK4DVpQP8iAtVmDk7LPgi8wvDzI4/MWAwK1T7rxOQwtsItMMQBazAowc4wZMC5MF4AeQAGDpruNuMEzyfjLBJhACU+/+MYxCkJ4DVcAP8MAO9J9THVg6oxRMGNMIqCCTAEwzwwBkINOPAs/iwjgBnMepYyId0PhWo+80PXMVsBFzD/AiwwfcKGMEJB/+MYxDwKKDVkAP8eAF8wMwIxMlpU/OaDPLpNKkEw4dRoBh6qP2FC8jCJQFcweQIPMHOBtTBoAVcwOoCNMYDI0u0Dd8ANTIsy/+MYxE4KUDVsAP8eAFBVpgVVPjdGeTEWQr0wdcDtMCeBgDBkgRgwFYB7Pv/zqx0yQQMCCgKNgonHKj6RRVkxM0GwML0AhDAN/+MYxF8KCDVwAP8MAIHZMDDA3DArAQo3K+TF5WOBDQw0lgcKQUJxhT5sxRcwQQI+EIPWMA7AVBoTABgTgzfBN+ajn3c0lZMe/+MYxHEJyDV0AP7MAA4eEwsqP/PDmzC/gNcwXUGaMBVBIwMEsmB6gaxhVuGkpoqMZMQjooTBwM0+S8FTMC0BcjBTgPwwOQDm/+MYxIQKKDV4AP8WADAzAKQwI4CGPhWOEwCFAiBAYQnQMT+uwXUeGzjBWQVkwTcENMBzA2zAGgFEJfSPkPSZzPXgqFy2h0xB/+MYxJYJCDV8AP7WAE0+7kK7MQrATDAvQRIwOADKMBuA9TAYQNM3AiOSPjGxowgHMKFGcBNMQU1FMy45OS41VVU/31eYM4sK/+MYxKwJaDV8AP7SAI4y1Yq0MmOIADGwBZwwlgIJMztCM0qU5TQPG/MSkn8yEROzCdAxECVMQU1FMy45OS41VTe7Ohk+Pqcx/+MYxMEJMDWAAP6MADVLDFUx+4J6Mq7NsjN2zXo8V5fjVJCXNOhwM0vTCDAxFpMYYQU+RlVMQU1FMy45OS41VVVVVVVVVVVV/+MYxNcJADWAAP7EAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxOsJwDWEAP7SAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxPMLoDV8AP+eAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxPQL0DVcAP+0AFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV';


var dateOffset = new Date().getTimezoneOffset() * 60000;
Object.defineProperty(JSZip.defaults, 'date', {
	get: function() {
		return new Date(Date.now() - dateOffset);
	}
});

var bodyBackground = getComputedStyle(document.body).backgroundColor || '#34353b';
var ehDownloadStyle = '\
	@-webkit-keyframes progress { \
		from { -webkit-transform: translateX(-50%) scaleX(0); transform: translateX(-50%) scaleX(0); } \
		60% { -webkit-transform: translateX(15%) scaleX(0.7); transform: translateX(15%) scaleX(0.7); } \
		to { -webkit-transform: translateX(50%) scaleX(0); transform: translateX(50%) scaleX(0); } \
	} \
	@-moz-keyframes progress { \
		from { -moz-transform: translateX(-50%) scaleX(0); transform: translateX(-50%) scaleX(0); } \
		60% { -moz-transform: translateX(15%) scaleX(0.7); transform: translateX(15%) scaleX(0.7); } \
		to { -moz-transform: translateX(50%) scaleX(0); transform: translateX(50%) scaleX(0); } \
	} \
	@-ms-keyframes progress { \
		from { -ms-transform: translateX(-50%) scaleX(0); transform: translateX(-50%) scaleX(0); } \
		60% { -ms-transform: translateX(15%) scaleX(0.7); transform: translateX(15%) scaleX(0.7); } \
		to { -ms-transform: translateX(50%) scaleX(0); transform: translateX(50%) scaleX(0); } \
	} \
	@keyframes progress { \
		from { -webkit-transform: translateX(-50%) scaleX(0); transform: translateX(-50%) scaleX(0); } \
		60% { -webkit-transform: translateX(15%) scaleX(0.7); transform: translateX(15%) scaleX(0.7); } \
		to { -webkit-transform: translateX(50%) scaleX(0); transform: translateX(50%) scaleX(0); } \
	} \
	.ehD-box { margin: 16px auto 20px; width: 732px; box-sizing: border-box; font-size: 12px; border: 1px groove #000000; }\
	.ehD-box a { cursor: pointer; }\
	.ehD-box .g2 { display: inline-block; margin: 10px; padding: 0; line-height: 14px; }\
	.ehD-box legend { font-weight: 700; padding: 4px 10px 0; } \
	.ehD-box legend a { color: inherit; text-decoration: none; }\
	.ehD-box input[type="text"] { width: 250px; }\
	.ehD-box-extend input[type="text"] { width: 255px; }\
	.ehD-box input::placeholder { color: #999999; -webkit-text-fill-color: #999999; }\
	.ehD-box.ehD-box-sticky { position: sticky; top: 0px; z-index: 5; background: ' + bodyBackground + '; box-shadow: 0 0 0 12px ' + bodyBackground + '; }\
	.ehD-setting { position: fixed; left: 0; right: 0; top: 0; bottom: 0; padding: 5px; border: 1px solid #000000; background: #34353b; color: #dddddd; width: 720px; height: 420px; max-width: 100%; max-height: 100%; overflow-x: hidden; overflow-y: auto; box-sizing: border-box; margin: auto; z-index: 999; text-align: left; font-size: 12px; outline: 5px rgba(0, 0, 0, 0.25) solid; }\
	.ehD-setting-tab { list-style: none; margin: 5px 0; padding: 0 10px; border-bottom: 1px solid #cccccc; overflow: auto; }\
	.ehD-setting-tab li { float: left; padding: 5px 10px; border-bottom: 0; cursor: pointer; }\
	.ehD-setting[data-active-setting="basic"] li[data-target-setting="basic"], .ehD-setting[data-active-setting="advanced"] li[data-target-setting="advanced"] { font-weight: bold; background: #cccccc; color: #000000; }\
	.ehD-setting-main { overflow: hidden }\
	.ehD-setting-wrapper { width: 200%; overflow: hidden; -webkit-transform: translateX(0%); -moz-transform: translateX(0%); -o-transform: translateX(0%); -ms-transform: translateX(0%); transform: translateX(0%); -webkit-transition: all 0.5s cubic-bezier(0.86, 0, 0.07, 1); -moz-transition: all 0.5s cubic-bezier(0.86, 0, 0.07, 1); -o-transition: all 0.5s cubic-bezier(0.86, 0, 0.07, 1); -ms-transition: all 0.5s cubic-bezier(0.86, 0, 0.07, 1); transition: all 0.5s cubic-bezier(0.86, 0, 0.07, 1); }\
	.ehD-setting[data-active-setting="advanced"] .ehD-setting-wrapper { -webkit-transform: translateX(-50%); -moz-transform: translateX(-50%); -o-transform: translateX(-50%); -ms-transform: translateX(-50%); transform: translateX(-50%); }\
	.ehD-setting-content { width: 50%; float: left; box-sizing: border-box; padding: 5px 10px; height: 335px; max-height: calc(100vh - 85px); overflow: auto; }\
	.ehD-setting .g2 { padding-bottom: 10px; }\
	.ehD-setting input, .ehD-box input, .ehD-setting select, .ehD-box select { vertical-align: middle; top: 0; margin: 0; }\
	.ehD-setting input[type="text"], .ehD-box input[type="text"], .ehD-setting input[type="number"] { height: 18px; padding: 0 0 0 3px; line-height: 18px; border-radius: 3px; }\
	.ehD-setting input[type="text"], .ehD-setting input[type="number"] { border: 1px solid #8d8d8d; } \
	.ehD-setting input[type="checkbox"] { margin: 3px 3px 4px 0 } \
	.ehD-setting select { padding: 0 3px 1px; } \
	.ehD-setting-note { border: 1px dashed #999999; padding: 10px 10px 0 10px; }\
	.ehD-setting-footer { text-align: center; margin-top: 5px; border-top: 1px solid #cccccc; padding-top: 5px; }\
	.ehD-setting sup { vertical-align: top; }\
	.ehD-setting a { color: #ffffff; }\
	.ehD-box input[type="number"] { height: 17px; }\
	.ehD-dialog progress { height: 12px; -webkit-appearance: none; border: 1px solid #4f535b; color: #4f535b; background: #34353b; position: relative; } \
	.ehD-dialog progress::-webkit-progress-bar { background: #34353b; } \
	.ehD-dialog progress::-webkit-progress-value { background: #4f535b; -webkit-transition: all 0.2s ease; transition: all 0.2s ease; } \
	.ehD-dialog progress::-moz-progress-bar { background: #4f535b; -moz-transition: all 0.2s ease; transition: all 0.2s ease; } \
	.ehD-dialog progress::-ms-fill { background: #4f535b; -ms-transition: all 0.2s ease; transition: all 0.2s ease; } \
	.ehD-dialog progress:not([value])::after { content: ""; will-change: transform; width: 100%; height: 100%; left: 0; top: 0; display: block; background: #4f535b; position: absolute; -webkit-animation: progress 1s linear infinite; -moz-animation: progress 1s linear infinite; -ms-animation: progress 1s linear infinite; animation: progress 1s linear infinite; } \
	.ehD-dialog progress:not([value])::-moz-progress-bar { width: 0px !important; } \
	.ehD-pt { table-layout: fixed; width: 100%; }\
	.ehD-pt-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }\
	.ehD-pt-progress-outer { width: 160px; position: relative; }\
	.ehD-pt-progress { width: 150px; }\
	.ehD-pt-progress-text { position: absolute; width: 100%; text-align: center; color: #b8b8b8; left: 0; right: 0; }\
	.ehD-pt-status { width: 160px; }\
	.ehD-pt-succeed .ehD-pt-status { color: #00ff00; }\
	.ehD-pt-warning .ehD-pt-status { color: #ffff00; }\
	.ehD-pt-failed .ehD-pt-status { color: #ff0000; }\
	.ehD-pt-abort { color: #ffff00; display: none; cursor: pointer; }\
	.ehD-pt-status[data-inited-abort]:hover .ehD-pt-abort, .ehD-pt-failed .ehD-pt-status[data-inited-abort]:hover .ehD-pt-status-text, .ehD-pt-succeed .ehD-pt-status[data-inited-abort]:hover .ehD-pt-status-text { display: inline; }\
	.ehD-pt-status[data-inited-abort]:hover .ehD-pt-status-text, .ehD-pt-failed .ehD-pt-status[data-inited-abort]:hover .ehD-pt-abort, .ehD-pt-succeed .ehD-pt-status[data-inited-abort]:hover .ehD-pt-abort { display: none; }\
	.ehD-pt-gen-progress { width: 50%; }\
	.ehD-pt-gen-filename { margin-bottom: 1em; }\
	.ehD-dialog { position: fixed; right: 0; bottom: 0; display: none; padding: 5px; border: 1px solid #000000; background: #34353b; color: #dddddd; width: 550px; height: 300px; overflow: auto; z-index: 999; word-break: break-all; }\
	.ehD-status { position: fixed; right: 0; bottom: 311px; width: 550px; padding: 5px; border: 1px solid #000000; background: #34353b; color: #dddddd; cursor: pointer; -webkit-user-select: none; -moz-user-select: none; -o-user-select: none; -ms-user-select: none; user-select: none; }\
	.ehD-dialog, .ehD-status { -webkit-transition: margin 0.5s ease; -moz-transition: margin 0.5s ease; -o-transition: margin 0.5s ease; -ms-transition: margin 0.5s ease; transition: margin 0.5s ease; }\
	.ehD-dialog.hidden, .ehD-dialog.hidden .ehD-status { margin-bottom: -311px; }\
	.ehD-dialog .ehD-force-download-tips { position: fixed; right: 0; bottom: 288px; border: 1px solid #000000; width: 550px; padding: 5px; background: rgba(0, 0, 0, 0.75); color: #ffffff; cursor: pointer; opacity: 0; pointer-events: none; -webkit-transition: opacity 0.5s ease, bottom 0.5s ease; -moz-transition: opacity 0.5s ease, bottom 0.5s ease; -o-transition: opacity 0.5s ease, bottom 0.5s ease; -ms-transition: opacity 0.5s ease, bottom 0.5s ease; transition: opacity 0.5s ease, bottom 0.5s ease; }\
	.ehD-dialog:hover .ehD-force-download-tips { opacity: 1; }\
	.ehD-dialog.hidden .ehD-force-download-tips { bottom: -24px; }\
	.ehD-close-tips { position: fixed; left: 0; right: 0; bottom: 0; padding: 10px; border: 1px solid #000000; background: #34353b; color: #dddddd; width: 732px; max-width: 100%; max-height: 100%; overflow-x: hidden; overflow-y: auto; box-sizing: border-box; margin: auto; z-index: 1000; text-align: left; font-size: 14px; outline: 5px rgba(0, 0, 0, 0.25) solid; }\
	.ehD-feedback { position: absolute; right: 5px; top: 14px; }\
';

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
			serializedRequestPatched = patchTMSerializedGMXhr();
		}

		if (setting['recheck-file-name']) toggleFilenameConfirmInput();
		initVisibilityListener();
		applySetting(true);

		// if (setting['actions-sticky'] !== false) {
		// 	ehDownloadBox.classList.add('ehD-box-sticky');
		// }
	}).catch(function (e) {
		console.error('[EHD] Failed to load setting, fallback to default.', e);
		setting = normalizeSetting({});
		setLanguage(setting['language']);
		applySetting(true);
	});
}

function applySetting(forceResolution) {
	var derived = applySettingCore(setting, {
		isPausing: isPausing,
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
	needNumberImages = derived.needNumberImages;
	needTitleStatus = derived.needTitleStatus;
}

function startLimitsPolling() {
	if (limitsTimer !== null) return;
	loadImageLimits(true);
	limitsTimer = setInterval(loadImageLimits, 60000);
}

function stopLimitsPolling() {
	if (limitsTimer !== null) {
		clearInterval(limitsTimer);
		limitsTimer = null;
	}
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
	var curData = readJson('ehd-resolution', { timestamp: 0 });
	return !!curData.mpvAvailable;
}

function createBlob(abdata, config) {
	try { // to detect if blob generates successfully
		return new Blob(abdata, config);
	}
	catch (error) {
		pushDialog(t('dialog.blobError'));
		console.error('[EHD] An error occurred when generating Blob object. Error Name >', error.name, '| Error Message >', error.message);
		if (confirm(t('dialog.blobErrorConfirm', { name: error.name, message: error.message }))) return createBlob(abdata, config);

		abdata = undefined;
		throw new Error('[EHD] An error occurred when generating Blob object, and user refused to retry.');
	}
}


// show info in dialog box
function pushDialog(str) {
	var needScrollIntoView = ehDownloadDialog.clientHeight + ehDownloadDialog.scrollTop >= ehDownloadDialog.scrollHeight - 5;

	if (typeof str === 'string') {
		var tn = document.createElement('span');
		tn.innerHTML += str.replace(/\n/gi, '<br>');
		ehDownloadDialog.appendChild(tn);
	}
	else ehDownloadDialog.appendChild(str);

	if (getAllPagesURLFin && isDownloading && ehDownloadDialog.contains(ehDownloadPauseBtn)) {
		ehDownloadDialog.appendChild(ehDownloadPauseBtn);
	}

	if (needScrollIntoView) {
		ehDownloadDialog.scrollTop = ehDownloadDialog.scrollHeight;
	}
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
	if (!isDownloading) return;
	imageData[index] = res;
	downloadedCount++;
	console.log('[EHD] Index >', index + 1, ' | RealIndex >', imageList[index]['realIndex'], ' | Name >', imageList[index]['imageName'], ' | RetryCount >', retryCount[index], ' | DownloadedCount >', downloadedCount, ' | FetchCount >', fetchCount, ' | FailedCount >', failedCount);
	fetchCount--;

	updateTotalStatus();
	if (!isPausing) checkFailed();
}

function clearZip() {
	clearZipEntries(zip);
}

function releaseResponse(res) {
	if (!res) return;
	for (var key in res) {
		try { delete res[key]; } catch (e) {}
	}
}

function generateZip(isRetry, forced){
	isSaving = true;

	// remove pause button
	if (!forced && ehDownloadDialog.contains(ehDownloadPauseBtn)) {
		ehDownloadDialog.removeChild(ehDownloadPauseBtn);
		fetchThread.length = 0;
	}

	if (!isRetry) {
		if ((setting['save-info-list'] || []).indexOf('page-links') >= 0) {
			imageList.forEach(function(elem){
				// Image URL may useless, see https://github.com/ccloli/E-Hentai-Downloader/issues/6
				infoStr += t('info.page', { index: elem['realIndex'], url: elem['pageURL'], name: elem['imageName'] }) /*+ '\nImage URL: ' + elem['imageURL']*/;
			});
		}
		pushDialog(t('dialog.downloadFinishedAt', { time: new Date() }));
		infoStr += t('info.downloadedAt', { time: new Date() });

		if (setting['save-info'] === 'file' || !setting['save-info']) {
			var safeDirName = sanitizeZipPath(dirName);
			var infoTarget = safeDirName ? zip.folder(safeDirName) : zip;
			infoTarget.file('info.txt', infoStr.replace(/\n/gi, '\r\n'));
		}
	}

	pushDialog(t('dialog.generatingZip'));

	var progress = document.createElement('progress');
	var curFile = document.createElement('div');
	progress.className = 'ehD-pt-gen-progress';
	curFile.className = 'ehD-pt-gen-filename';
	curFile.textContent = ' ';
	ehDownloadDialog.appendChild(progress);
	ehDownloadDialog.appendChild(curFile);
	ehDownloadDialog.scrollTop = ehDownloadDialog.scrollHeight;

	var saveToBlob = function(abData){
		curFile.textContent = t('dialog.generatingBlob');
		var save = function() {
			// rebuild blob object if "File is not exist" occured
			var blob = createBlob([abData], {type: setting['save-as-cbz'] ? 'application/vnd.comicbook+zip' : 'application/zip'});
			downloadBlob(blob, fileName + (setting['save-as-cbz'] ? '.cbz' : '.zip'));

			setTimeout(function(){
				blob = null;
			}, 10e3); // 10s to fixed Chrome delay downloads
		};
		save();

		var redownloadBtn = document.createElement('button');
		redownloadBtn.textContent = t('dialog.redownload');
		redownloadBtn.addEventListener('click', save);
		ehDownloadDialog.appendChild(redownloadBtn);

		if (!forced) {
			insertCloseButton(function() {
				redownloadBtn.removeEventListener('click', save);
				ehDownloadDialog.removeChild(redownloadBtn);
				abData = null;
				save = null;
			});
		}
		isSaving = false;
	};

	var errorHandler = function (error) {
		pushDialog(t('dialog.zipArrayBufferError'));
		console.error('[EHD] An error occurred when generating Zip file as ArrayBuffer.');
		console.error(error);
		if (confirm(t('dialog.zipArrayBufferErrorConfirm'))) return generateZip(1, forced);
		isSaving = false;
		insertCloseButton();
	};

	var defaultHandle = function() {
		// build arraybuffer object to detect if it generates successfully
		zip.generateAsync(generateConfig, onProgress).then(function (abData) {
			progress.value = 1;
			saveToBlob(abData);
			if (!forced) {
				if (emptyAudio) {
					emptyAudio.pause();
				}
				clearZip();
			}
			abData = undefined;
		}).catch(errorHandler);
	};

	var saveWithStream = function (fileHandle) {
		curFile.textContent = t('dialog.writingFile');
		var stream = buildZipStream(zip, generateConfig, onProgress);
		saveWithFileSystemAccess(stream, fileHandle).then(function () {
			progress.value = 1;
			curFile.textContent = ' ';
			pushDialog(t('dialog.zipSavedToFile'));
			if (!forced) {
				if (emptyAudio) {
					emptyAudio.pause();
				}
				clearZip();
			}
			isSaving = false;
			if (!forced) {
				insertCloseButton();
			}
		}).catch(function (error) {
			console.error('[EHD] An error occurred when writing Zip file with File System Access API.', error);
			pushDialog(t('dialog.writeFileError', {
				name: (error && error.name) || t('dialog.unknownError'),
				message: (error && error.message) || error
			}));
			defaultHandle();
		});
	};

	try {
		var lastMetaTime = 0;
		var generateConfig = createGenerateConfig(setting, infoStr);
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
		if (!forced && pendingSaveHandlePromise) {
			handlePromise = pendingSaveHandlePromise;
			pendingSaveHandlePromise = null;
		}

		if (handlePromise) {
			curFile.textContent = t('dialog.preparingSaveLocation');
			handlePromise.then(function (fileHandle) {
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

// update progress table info
function updateProgress(nodeList, data) {
	if (data.name !== undefined) nodeList.fileName.textContent = data.name;
	if (data.progress !== undefined && !Number.isNaN(data.progress)) nodeList.progress.value = data.progress;
	if (data.progressText !== undefined) nodeList.progressText.textContent = data.progressText;
	if (data.status !== undefined) nodeList.statusText.textContent = data.status;
	if (data.class !== undefined) nodeList.current.className = ['ehD-pt-item', data.class].join(' ').trim();
}

// update ehDownloadStatus
function updateTotalStatus(){
	ehDownloadStatus.textContent = t('status.total', { total: totalCount, fetching: fetchCount, success: downloadedCount, failed: failedCount });
	if (needTitleStatus) document.title = '[' + (isPausing ? '❙❙' : downloadedCount < totalCount ? '↓ ' + downloadedCount + '/' + totalCount : totalCount === 0 ? '↓' : '√' ) + '] ' + pretitle;
}

// Updated on 1.19: Now the index argument is the page's number - 1 (original is page's number)
function failedFetching(index, nodeList, forced){
	if (!isDownloading || (isPausing && setting['force-pause']) || imageData[index] == null || imageData[index] instanceof ArrayBuffer) return; // Temporarily fixes #31
	if (typeof fetchThread[index] !== 'undefined' && 'abort' in fetchThread[index]) fetchThread[index].abort();
	console.error('[EHD] Index >', index + 1, ' | RealIndex >', (imageList[index] || {})['realIndex'], ' | Name >', (imageList[index] || {})['imageName'], ' | RetryCount >', retryCount[index], ' | DownloadedCount >', downloadedCount, ' | FetchCount >', fetchCount, ' | FailedCount >', failedCount);

	if (!forced && retryCount[index] < setting['retry-count']) {
		retryCount[index]++;
		if (isPausing) {
			imageData[index] = null;
			fetchCount--;
			updateTotalStatus();
			return;
		}
		fetchOriginalImage(index, nodeList);
	}
	else {
		updateProgress(nodeList, {
			class: 'ehD-pt-failed'
		});

		if (imageList[index]) {
			imageList[index]['imageFinalURL'] = null;
		}
		failedCount++;
		if (!isPausing || !setting['force-pause']) fetchCount--;

		updateTotalStatus();
		checkFailed();
	}
}

function saveDownloaded(forced){
	renameImages(imageList, { needNumberImages: needNumberImages, numberSeparator: setting['number-separator'] });
	var safeDirName = sanitizeZipPath(dirName);
	var target = safeDirName ? zip.folder(safeDirName) : zip;

	for (var j = 0; j < imageData.length; j++) {
		if (imageData[j] != null && imageData[j] !== 'Fetching') {
			target.file(sanitizeZipFileName(imageList[j]['imageName']), imageData[j]);
			if (!forced) imageData[j] = null;
		}
	}
	generateZip(false, forced);
	if (forced) {
		// if force download zip file, image data should be recoverd to original content
		imageList.forEach(function(elem) {
			elem.imageName = elem._imageName;
		});
	}
}

function checkFailed() {
	if (!isDownloading) return;
	if (downloadedCount + failedCount < totalCount) { // download not finished, some files are not being called to download
		requestDownload();
	}
	else if (failedCount > 0) { // all files are called to download and some files can't be downloaded
		if (fetchCount === 0) { // all files are finished downloading
			for (var i = 0; i < fetchThread.length; i++) {
				if (typeof fetchThread[i] !== 'undefined' && 'abort' in fetchThread[i]) fetchThread[i].abort();
			}
			if (setting['number-auto-retry'] || confirm(t('dialog.partialFailedConfirm'))) {
				retryAllFailed();
			}
			else {
				var failedPages = [];
				for (i = 0; i < imageData.length; i++) {
					if (imageData[i] == null || imageData[i] === 'Fetching') {
						failedPages.push(i + 1);
					}
				}
				pushDialog(t('dialog.fetchImagesFailed', { pages: failedPages.join(',') }));
				if (setting['auto-download-cancel'] || confirm(t('dialog.fetchImagesFailedConfirm'))) {
					saveDownloaded();
				}
				else {
					insertCloseButton();
				}
				isDownloading = false;

				loadImageLimits(true);
			}
		}
	}
	else { // all files are downloaded successfully
		renameImages(imageList, { needNumberImages: needNumberImages, numberSeparator: setting['number-separator'] });
		var safeDirName = sanitizeZipPath(dirName);
		var target = safeDirName ? zip.folder(safeDirName) : zip;
		for (var j = 0; j < totalCount; j++) {
			target.file(sanitizeZipFileName(imageList[j]['imageName']), imageData[j]);
			imageData[j] = null;
		}
		generateZip();
		isDownloading = false;

		loadImageLimits(true);
	}
}

// Updated on 1.19: Now the index argument is the page's number - 1 (original is page's number)
function fetchOriginalImage(index, nodeList) {
	// GM_xhr started supporting responseType for ArrayBuffer responses in GreaseMonkey 2.3 / 2.4
	// GM_xhr support responseType to fetch ArrayBuffer request on 2.3 / 2.4
	// https://github.com/greasemonkey/greasemonkey/issues/1834
	//console.log(imageList[index]);
	if (!isDownloading || isPausing) return;
	if (retryCount[index] === undefined) retryCount[index] = 0;

	var requestURL = imageList[index]['imageFinalURL'] || imageList[index]['imageURL'];
	var needScrollIntoView = ehDownloadDialog.clientHeight + ehDownloadDialog.scrollTop >= ehDownloadDialog.scrollHeight - 5;

	if (setting['original-download-domain']) {
		requestURL = requestURL.replace(location.hostname, setting['original-download-domain']);
	}

	if (nodeList === undefined) {
		var node = progressTable.querySelector('tr[data-index="' + index + '"]');
		if (!node) {
			node = document.createElement('tr');
			node.className = 'ehD-pt-item';
			node.setAttribute('data-index', index);
			node.innerHTML = '\
				<td class="ehD-pt-name">#' + imageList[index]['realIndex'] + ': ' + imageList[index]['imageName'] + '</td>\
				<td class="ehD-pt-progress-outer">\
					<progress class="ehD-pt-progress"></progress>\
					<span class="ehD-pt-progress-text"></span>\
				</td>\
				<td class="ehD-pt-status">\
					<span class="ehD-pt-status-text">' + escapeHTML(t('progress.waiting')) + '</span>\
					<span class="ehD-pt-abort">' + escapeHTML(t('progress.abort')) + '</span>\
				</td>';
			progressTable.appendChild(node);
		}

		nodeList = {
			current: node,
			fileName: node.getElementsByTagName('td')[0],
			status: node.getElementsByTagName('td')[2],
			statusText: node.getElementsByClassName('ehD-pt-status-text')[0],
			progress: node.getElementsByTagName('progress')[0],
			progressText: node.getElementsByTagName('span')[0],
			abort: node.getElementsByClassName('ehD-pt-abort')[0]
		};
	}
	var speedInfo = {
		lastProgress: 0,
		lastTimestamp: new Date().getTime(),
		zeroDetect: null,
		expiredDetect: null
	};

	if (needScrollIntoView) {
		ehDownloadDialog.scrollTop = ehDownloadDialog.scrollHeight;
	}

	var zeroSpeedHandler = function(res){
		if (imageData[index] instanceof ArrayBuffer) { // Has already downloaded
			updateProgress(nodeList, {
				name: '#' + imageList[index]['realIndex'] + ': ' + imageList[index]['imageName'],
				status: t('progress.success'),
				progress: '1',
				progressText: '100%',
				class: 'ehD-pt-succeed'
			});

			return;
		}
		if (!isDownloading) return; // Temporarily fixes #31
		if (isPausing && setting['force-pause']) return;

		updateProgress(nodeList, { progressText: '0 KB/s' });

		if (setting['speed-detect'] && res.lengthComputable && speedInfo.expiredDetect === null) {
			speedInfo.expiredDetect = setTimeout(expiredSpeedHandler, setting['speed-expired'] * 1000, res);
		}
	};

	var expiredSpeedHandler = function(res){
		if (imageData[index] instanceof ArrayBuffer) { // Has already downloaded
			updateProgress(nodeList, {
				name: '#' + imageList[index]['realIndex'] + ': ' + imageList[index]['imageName'],
				status: t('progress.success'),
				progress: '1',
				progressText: '100%',
				class: 'ehD-pt-succeed'
			});

			return;
		}
		if (!isDownloading) return; // Temporarily fixes #31
		if (isPausing && setting['force-pause']) return;

		if (typeof fetchThread[index] !== 'undefined' && 'abort' in fetchThread[index]) fetchThread[index].abort();

		console.log('[EHD] #' + (index + 1) + ': Speed Too Low');
		console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);

		updateProgress(nodeList, {
			status: t('progress.failed.lowSpeed'),
			progress: '0',
			progressText: '',
			class: 'ehD-pt-warning'
		});

		if (ehDownloadRegex.originalImagePattern.test(imageList[index]['imageURL']) && imageList[index]['imageURL'] !== res.finalUrl) {
			imageList[index]['imageFinalURL'] = res.finalUrl;
		}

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

	var requestHeaders = {
		Referer: imageList[index]['pageURL'],
		'X-Alt-Referer': imageList[index]['pageURL']
	};

	if (setting['pass-cookies'] && shouldPassCookies(requestURL)) {
		requestHeaders.Cookie = document.cookie;
	}

	if (ehDownloadRegex.originalImagePattern.test(requestURL)) {
		requestHeaders['Cache-Control'] = 'no-cache';
	}

	fetchThread[index] = gmXmlHttpRequest({
		method: 'GET',
		url: requestURL,
		responseType: 'arraybuffer',
		timeout: Number(setting['timeout']) * 1000 || undefined,
		headers: requestHeaders,
		onprogress: function(res) {
			if (!isDownloading) return;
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
				name: '#' + imageList[index]['realIndex'] + ': ' + imageList[index]['imageName'],
				progress: res.lengthComputable ? res.loaded / (res.total || 1) : '',
				progressText: speedText,
				class: '',
				status: retryCount[index] === 0 ? t('progress.downloading') : t('progress.retrying', { current: retryCount[index], max: setting['retry-count'] })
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

			if (ehDownloadRegex.originalImagePattern.test(imageList[index]['imageURL']) && imageList[index]['imageURL'] !== res.finalUrl) {
				imageList[index]['imageFinalURL'] = res.finalUrl;
			}
		},
		onload: function(res) {
			try {
				removeTimerHandler();
				if (!isDownloading || (isPausing && setting['force-pause']) || imageData[index] instanceof ArrayBuffer) return; // Temporarily fixes #31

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
					if (!sharedTextDecoder) sharedTextDecoder = new TextDecoder();
					responseText = sharedTextDecoder.decode(new DataView(response));
				}

				var classification = classifyImageResponse(res, responseText, mime);
				if (classification.kind === 'empty') {
					console.log('[EHD] #' + (index + 1) + ': Empty Response (See: https://github.com/ccloli/E-Hentai-Downloader/issues/16 )');
					console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);

					updateProgress(nodeList, {
						status: t('progress.failed.empty'),
						progress: '0',
						progressText: '',
						class: 'ehD-pt-warning'
					});

					releaseResponse(res);
					return failedFetching(index, nodeList);

					// res.response polyfill is useless, so it has been removed
				}
				if (classification.kind === 'forbidden') {
					if (classification.reason === 'access-denied') {
						// GM_xhr only support abort()
						console.log('[EHD] #' + (index + 1) + ': 403 Access Denied');
						console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);

						updateProgress(nodeList, {
							status: t('progress.failed.403'),
							progress: '0',
							progressText: '',
							class: 'ehD-pt-warning'
						});

						releaseResponse(res);
						return failedFetching(index, nodeList, true);
					}
					else {
						console.log('[EHD] #' + (index + 1) + ': An error has occurred. (403)');
						console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);
					
						updateProgress(nodeList, {
							status: t('progress.failed.403'),
							progress: '0',
							progressText: '',
							class: 'ehD-pt-warning'
						});

						releaseResponse(res);
						return failedFetching(index, nodeList, true);
					}
				}
				if (classification.kind === 'quota') {
					// thought exceed the limits, downloading image is still accessable
					/*for (var i = 0; i < fetchThread.length; i++) {
						if (typeof fetchThread[i] !== 'undefined' && 'abort' in fetchThread[i]) fetchThread[i].abort();
					}*/
					console.log('[EHD] #' + (index + 1) + ': Exceed Image Viewing Limits / 509 Bandwidth Exceeded');
					console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);

					updateProgress(nodeList, {
						status: t('progress.failed.quota'),
						progress: '0',
						progressText: '',
						class: 'ehD-pt-failed'
					});

					releaseResponse(res);

					failedCount++;
					fetchCount--;
					updateTotalStatus();

					if (isPausing) return;

					pushDialog(t('dialog.quotaExceeded'));
					isPausing = true;
					updateTotalStatus();
					if (emptyAudio) {
						emptyAudio.pause();
					}

					if (ehDownloadDialog.contains(ehDownloadPauseBtn)) {
						ehDownloadDialog.removeChild(ehDownloadPauseBtn);
					}

					if (confirm(t('dialog.quotaConfirm'))) {
						window.open('https://e-hentai.org/home.php');
					}

					var resetButton = document.createElement('a');
					resetButton.innerHTML = '<button>' + escapeHTML(t('dialog.resetLimits')) + '</button>';
					resetButton.setAttribute('href', 'https://e-hentai.org/home.php');
					resetButton.setAttribute('target', '_blank');
					ehDownloadDialog.appendChild(resetButton);

					var continueButton = document.createElement('button');
					continueButton.textContent = t('dialog.continueDownload');
					continueButton.addEventListener('click', function(){
						//fetchCount = 0;
						ehDownloadDialog.removeChild(resetButton);
						ehDownloadDialog.removeChild(continueButton);
						ehDownloadDialog.removeChild(cancelButton);
						ehDownloadDialog.appendChild(ehDownloadPauseBtn);

						isPausing = false;
						initProgressTable();
						checkFailed();
					});
					ehDownloadDialog.appendChild(continueButton);

					var cancelButton = document.createElement('button');
					cancelButton.textContent = t('dialog.cancelDownload');
					cancelButton.addEventListener('click', function(){
						ehDownloadDialog.removeChild(resetButton);
						ehDownloadDialog.removeChild(continueButton);
						ehDownloadDialog.removeChild(cancelButton);

						isPausing = false;
						isDownloading = false;
						abortAllRequests();
						if (setting['auto-download-cancel'] || confirm(t('dialog.quotaCancelConfirm'))) {
							saveDownloaded();
						}
						else {
							insertCloseButton();
						}

						loadImageLimits(true);
					});
					ehDownloadDialog.appendChild(cancelButton);

					return;
				}
				if (classification.kind === 'ip-banned') {
					console.log('[EHD] #' + (index + 1) + ': IP address banned');
					console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);

					updateProgress(nodeList, {
						status: t('progress.failed.ipBanned'),
						progress: '0',
						progressText: '',
						class: 'ehD-pt-failed'
					});

					releaseResponse(res);

					failedCount++;
					fetchCount--;
					updateTotalStatus();

					if (isPausing) return;

					pushDialog(t('dialog.ipBanned'));
					isPausing = true;
					updateTotalStatus();
					if (emptyAudio) {
						emptyAudio.pause();
					}

					if (ehDownloadDialog.contains(ehDownloadPauseBtn)) {
						ehDownloadDialog.removeChild(ehDownloadPauseBtn);
					}

					var expiredTime = classification.expires;

					alert(t('dialog.ipBannedAlert') + (expiredTime ? '\n' + expiredTime[0] : ''));

					continueButton = document.createElement('button');
					continueButton.textContent = t('dialog.continueDownload');
					continueButton.addEventListener('click', function () {
						//fetchCount = 0;
						ehDownloadDialog.removeChild(continueButton);
						ehDownloadDialog.removeChild(cancelButton);
						ehDownloadDialog.appendChild(ehDownloadPauseBtn);

						isPausing = false;
						initProgressTable();
						checkFailed();
					});
					ehDownloadDialog.appendChild(continueButton);

					cancelButton = document.createElement('button');
					cancelButton.textContent = t('dialog.cancelDownload');
					cancelButton.addEventListener('click', function () {
						ehDownloadDialog.removeChild(continueButton);
						ehDownloadDialog.removeChild(cancelButton);

						isPausing = false;
						isDownloading = false;
						abortAllRequests();
						if (setting['auto-download-cancel'] || confirm(t('dialog.saveDownloadedConfirm'))) {
							saveDownloaded();
						}
						else {
							insertCloseButton();
						}

						loadImageLimits(true);
					});
					ehDownloadDialog.appendChild(cancelButton);

					return;
				}
				if (classification.kind === 'suspended') {
					console.log('[EHD] #' + (index + 1) + ': Account Suspended');
					console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);

					updateProgress(nodeList, {
						status: t('progress.failed.suspended'),
						progress: '0',
						progressText: '',
						class: 'ehD-pt-failed'
					});

					releaseResponse(res);
					
					if (setting['force-resized'] || confirm(t('dialog.suspendedConfirm'))) {
						setting['force-resized'] = true;
						getPageData(index);
						return;
					}

					isDownloading = false;
					abortAllRequests();
					if (setting['auto-download-cancel'] || confirm(t('dialog.saveDownloadedConfirm'))) {
						saveDownloaded();
					}
					else {
						insertCloseButton();
					}

					loadImageLimits(true);
					return;
				}
				if (classification.kind === 'bad-status') {
					console.log('[EHD] #' + (index + 1) + ': Wrong Response Status (' + res.status + ')');
					console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);

					updateProgress(nodeList, {
						status: t('progress.failed.status', { status: res.status }),
						progress: '0',
						progressText: '',
						class: 'ehD-pt-warning'
					});

					releaseResponse(res);
					return failedFetching(index, nodeList, res.status === 404);
				}
				if (classification.kind === 'bad-mime') {
					console.log('[EHD] #' + (index + 1) + ': Wrong Content-Type');
					console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);

					updateProgress(nodeList, {
						status: t('progress.failed.mime'),
						progress: '0',
						progressText: '',
						class: 'ehD-pt-warning'
					});

					releaseResponse(res);
					return failedFetching(index, nodeList);
				}

				// logs in #80 shows sometimes it didn't match the regex, but cannot reproduce right now
				try {
					var imageName = imageList[index]['imageName'];
					if (ehDownloadRegex.resFileName.test(res.responseHeaders)) {
						imageName = getSafeName(res.responseHeaders.match(ehDownloadRegex.resFileName)[1].trim())
					} else {
						var fileNameFromUrl = (res.finalUrl || requestURL).split('/').pop().split('?').shift();
						// TODO: enum all image file extensions? at least blocks fullimg.php
						if (fileNameFromUrl.indexOf('.') > 0 && fileNameFromUrl.indexOf('.php') < 0) {
							imageName = getSafeName(fileNameFromUrl);
						} else {
							imageName = imageList[index]['imageName'];
						}
					}
					imageList[index]['_imageName'] = imageList[index]['imageName'] = imageName;
				}
				catch (error) {
					console.log('[EHD] #' + (index + 1) + ': Parse file name failed');
					console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);

					imageList[index]['_imageName'] = imageList[index]['imageName'];
				}

				if (setting['checksum'] && typeof crypto !== 'undefined') {
					var parsedImageUrl = parseImageUrl(res.finalUrl || requestURL);
					// full sha1
					var checksum = parsedImageUrl.sha1;
					if (!checksum) {
						var parsedPageUrl = imageList[index]['pageURL'].match(ehDownloadRegex.pageUrlParse) || [];
						// segment sha1, only has the first 10 chars
						checksum = parsedPageUrl[1];
					}

					if (checksum) {
						updateProgress(nodeList, {
							name: '#' + imageList[index]['realIndex'] + ': ' + imageList[index]['imageName'],
							status: t('progress.verifying'),
							progress: '1',
							progressText: '100%',
						});

						getSha1Checksum(response).then((hash) => {
							// required to be matched at start
							// hash may be null, which may because the browser doesn't support it
							if (!hash) {
								console.log('[EHD] #' + (index + 1) + ': Checksum is empty');
								console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);
								console.log('[EHD] #' + (index + 1) + ': Expected Checksum >', checksum, ' | Actual Checksum >', hash);
								// do not throw error for such case?
							} else if (hash.indexOf(checksum) !== 0) {
								console.log('[EHD] #' + (index + 1) + ': Checksum mismatch');
								console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);
								console.log('[EHD] #' + (index + 1) + ': Expected Checksum >', checksum, ' | Actual Checksum >', hash);

								updateProgress(nodeList, {
									status: t('progress.failed.checksumMismatch'),
									progress: '0',
									progressText: '',
									class: 'ehD-pt-warning'
								});

								releaseResponse(res);
								response = null;
								return failedFetching(index, nodeList);
							}

							updateProgress(nodeList, {
								name: '#' + imageList[index]['realIndex'] + ': ' + imageList[index]['imageName'],
								status: t('progress.success'),
								progress: '1',
								progressText: '100%',
								class: 'ehD-pt-succeed'
							});

							storeRes(response, index);

							releaseResponse(res);
							response = null;
						}).catch(function (error) {
							console.log('[EHD] #' + (index + 1) + ': Checksum failed');
							console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);
							console.error(error);

							updateProgress(nodeList, {
								status: t('progress.failed.checksumError'),
								progress: '0',
								progressText: '',
								class: 'ehD-pt-failed'
							});

							releaseResponse(res);
							return failedFetching(index, nodeList);
						});
						return;
					}
				}

				updateProgress(nodeList, {
					name: '#' + imageList[index]['realIndex'] + ': ' + imageList[index]['imageName'],
					status: t('progress.success'),
					progress: '1',
					progressText: '100%',
					class: 'ehD-pt-succeed'
				});

				storeRes(response, index);

				releaseResponse(res);
				response = null;
			}
			catch (error) {
				console.log('[EHD] #' + (index + 1) + ': Unknown Error (Please send feedback)');
				console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);
				console.error(error);

				updateProgress(nodeList, {
					status: t('progress.failed.unknown'),
					progress: '0',
					progressText: '',
					class: 'ehD-pt-failed'
				});

				releaseResponse(res);
				return failedFetching(index, nodeList);
			}
		},
		onerror: function(res){
			removeTimerHandler();
			if (!isDownloading || (isPausing && setting['force-pause']) || imageData[index] instanceof ArrayBuffer) return; // Temporarily fixes #31

			console.log('[EHD] #' + (index + 1) + ': Network Error');
			console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);

			updateProgress(nodeList, {
				status: t('progress.failed.network'),
				progress: '0',
				progressText: '',
				class: 'ehD-pt-warning'
			});

			if (ehDownloadRegex.originalImagePattern.test(imageList[index]['imageURL']) && imageList[index]['imageURL'] !== res.finalUrl) {
				imageList[index]['imageFinalURL'] = res.finalUrl;
			}

			releaseResponse(res);

			failedFetching(index, nodeList);
		},
		ontimeout: function(res){
			removeTimerHandler();
			if (!isDownloading || (isPausing && setting['force-pause']) || imageData[index] instanceof ArrayBuffer) return; // Temporarily fixes #31

			console.log('[EHD] #' + (index + 1) + ': Timed Out');
			console.log('[EHD] #' + (index + 1) + ': RealIndex >', imageList[index]['realIndex'], ' | ReadyState >', res.readyState, ' | Status >', res.status, ' | StatusText >', res.statusText + '\nRequest URL >', requestURL, '\nFinal URL >', res.finalUrl, '\nResposeHeaders >' + res.responseHeaders);

			updateProgress(nodeList, {
				status: t('progress.failed.timeout'),
				progress: '0',
				progressText: '',
				class: 'ehD-pt-warning'
			});

			if (ehDownloadRegex.originalImagePattern.test(imageList[index]['imageURL']) && imageList[index]['imageURL'] !== res.finalUrl) {
				imageList[index]['imageFinalURL'] = res.finalUrl;
			}


			releaseResponse(res);

			failedFetching(index, nodeList);
		}
	});

	if (nodeList.status.dataset.initedAbort !== '2') {
		nodeList.abort.addEventListener('click', function () {
			removeTimerHandler();
		});

		nodeList.status.setAttribute('data-inited-abort', '2');
	}

	if (nodeList.fileName.dataset.initedClick !== '1') {
		nodeList.fileName.addEventListener('click', function(event) {
			if (event.ctrlKey || event.altKey) {
				var targetWindow = window.open(imageList[index]['imageFinalURL'] || imageList[index]['imageURL']);
				try {
					targetWindow.focus();
				}
				catch (e) {}
			}
		});
		nodeList.fileName.setAttribute('data-inited-click', '2');
	}

	updateTotalStatus();
}

function retryAllFailed(){
	var index;
	initProgressTable();

	for (index = 0; index < imageData.length; index++) {
		if (imageData[index] === 'Fetching') {
			imageData[index] = null;
			retryCount[index] = 0;
		}
	}

	failedCount = 0;
	fetchCount = 0;
	requestDownload();
}

function insertCloseButton(handle) {
	var exitButton = document.createElement('button');
	exitButton.style.display = 'block';
	exitButton.style.margin = '0 auto';
	exitButton.textContent = t('dialog.close');
	exitButton.onclick = function(){
		ehDownloadDialog.removeChild(exitButton);
		ehDownloadDialog.style.display = 'none';
		clearZip();
		exitButton.onclick = null;
		if (handle) {
			handle();
		}
	};
	ehDownloadDialog.appendChild(exitButton);
	ehDownloadDialog.scrollTop = ehDownloadDialog.scrollHeight;

	if (ehDownloadDialog.contains(forceDownloadTips)) ehDownloadDialog.removeChild(forceDownloadTips);
}

function getPagesURLFromMPV() {
	var meta = readGalleryMeta();
	var mpvURL = location.origin + '/mpv/' + meta.gid + '/' + meta.token + '/';

	var retryCount = 0;

	var xhr = new XMLHttpRequest();
	var retryOrFail = function (failMessage, showAlert) {
		if (retryCount < setting['retry-count']) {
			pushDialog(t('dialog.retrying'));
			retryCount++;
			xhr.open('GET', mpvURL);
			xhr.timeout = 30000;
			xhr.send();
		}
		else {
			pushDialog(t('dialog.failedPrefix', { failMessage: failMessage }));
			isDownloading = false;
			if (showAlert) alert(failMessage);
		}
	};
	xhr.onload = function () {
		if (!isDownloading) return;
		var responseText = xhr.responseText;
		if (xhr.status !== 200 || !responseText) {
			retryOrFail(t('dialog.fetchPagesFailed'), true);
			return;
		}

		var parsedMpv = parseMpvResponse(responseText);
		if (parsedMpv.jsonError) {
			console.warn('[EHD] Failed to parse MPV response as JSON, fallback to regex.', parsedMpv.jsonError);
		}
		if (parsedMpv.error) {
			console.error('[EHD] Response content is incorrect!');
			retryOrFail(t('dialog.parsePagesFailed'), false);
			return;
		}
		var list = parsedMpv.list;

		list.forEach(function (elem, index) {
			var curURL = location.origin + '/s/' + elem.k + '/' + meta.gid + '-' + (index + 1);
			pageURLsList.push(curURL);
		});
		pushDialog(t('dialog.succeed'));


		// copied from getAllPagesURL(), THAT's UGLY!!!
		// so when will 2.0 comes out /_\
		getAllPagesURLFin = true;
		var wrongPages = pagesRange.filter(function (elem) { return elem > pageURLsList.length; });
		if (wrongPages.length !== 0) {
			pagesRange = pagesRange.filter(function (elem) { return elem <= pageURLsList.length; });
			pushDialog(t('dialog.wrongPages', { pages: wrongPages.join(', ') }));
			if (pagesRange.length === 0) {
				pushDialog(t('dialog.noMatchingPages'));
				alert(t('dialog.noMatchingPages'));
				isDownloading = false;
				if (emptyAudio) {
					emptyAudio.pause();
				}
				insertCloseButton();
				return;
			}
		}
		totalCount = pagesRange.length || pageURLsList.length;
		pushDialog('\n\n');
		initProgressTable();
		requestDownload();
	};
	xhr.onerror = xhr.ontimeout = function () {
		if (!isDownloading) return;
		retryOrFail(t('dialog.fetchPagesFailed'), true);
	};
	xhr.open('GET', mpvURL);
	xhr.timeout = 30000;
	xhr.send();
	pushDialog(t('dialog.fetchingFromMpv'));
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

// /*if pages range is set, then*/ get all pages URL to select needed pages
function getAllPagesURL() {
	var retryCount = 0;

	ehDownloadDialog.style.display = 'block';
	if (!getAllPagesURLFin) {
		pageURLsList = [];

		if (isMPVAvailable()) {
			console.log('[EHD] MPV is available, use MPV to fetch all pages');
			pushDialog(t('dialog.mpvAvailable'));
			return getPagesURLFromMPV();
		}

		var pagesLength = 0;
		try { // in case pages has been modified like #56
			pagesLength = [].reduce.call(document.querySelectorAll('.ptt td'), function(x, y){
				var i = Number(y.textContent);
				if (!isNaN(i)) return x > i ? x : i;
				else return x;
			}, 0);
		}
		catch (error) {}
		var curPage = 0;

		var xhr = fetchPagesXHR;
		var retryOrFail = function (failMessage, showAlert) {
			if (retryCount < setting['retry-count']) {
				pushDialog(t('dialog.retrying'));
				retryCount++;
				xhr.open('GET', location.origin + location.pathname + '?p=' + curPage);
				xhr.timeout = 30000;
				xhr.send();
			}
			else {
				pushDialog(t('dialog.failedPrefix', { failMessage: failMessage }));
				isDownloading = false;
				if (showAlert) alert(failMessage);
			}
		};
		xhr.onload = function(){
			if (!isDownloading) return;
			var responseText = xhr.responseText;
			if (xhr.status !== 200 || !responseText) {
				retryOrFail(t('dialog.fetchPagesFailed'), true);
				return;
			}

			var gdtStart = responseText.indexOf('<div id="gdt"');
			if (gdtStart < 0) {
				console.error('[EHD] Response content is incorrect!');
				retryOrFail(t('dialog.parsePagesFailed'), false);
				return;
			}
			var gdtEnd = responseText.indexOf('<div class="gtb"', gdtStart);
			var gdtHtml = responseText.slice(gdtStart, gdtEnd >= 0 ? gdtEnd : undefined);
			var pagesURL = gdtHtml.match(ehDownloadRegex.pagesURL);
			if (!pagesURL) {
				console.error('[EHD] Response content is incorrect!');
				retryOrFail(t('dialog.parsePagesFailed'), false);
				return;
			}

			if (pagesURL[0].indexOf('/mpv/') >= 0) {
				console.log('[EHD] Page 1 URL > ' + pagesURL[0] + ' , use MPV fetch');
				pushDialog(t('dialog.mpvLink'));

				getPagesURLFromMPV();
				return;
			}

			for (var i = 0; i < pagesURL.length; i++) {
				pageURLsList.push(replaceHTMLEntites(pagesURL[i].split('"')[1]));
			}
			pushDialog(t('dialog.succeed'));

			curPage++;
			
			if (!pagesLength) { // can't get pagesLength correctly before
				var pagesLengthMatch = responseText.match(ehDownloadRegex.pagesLength);
				pagesLength = pagesLengthMatch ? Number(pagesLengthMatch[1]) : curPage;
			}
		
			if (curPage === pagesLength) {
				getAllPagesURLFin = true;
				var wrongPages = pagesRange.filter(function(elem){ return elem > pageURLsList.length; });
				if (wrongPages.length !== 0) {
					pagesRange = pagesRange.filter(function(elem){ return elem <= pageURLsList.length; });
					pushDialog(t('dialog.wrongPages', { pages: wrongPages.join(', ') }));
					if (pagesRange.length === 0) {
						pushDialog(t('dialog.noMatchingPages'));
						alert(t('dialog.noMatchingPages'));
						isDownloading = false;
						insertCloseButton();
						return;
					}
				}
				totalCount = pagesRange.length || pageURLsList.length;
				pushDialog('\n\n');
				initProgressTable();
				requestDownload();
			}
			else {
				xhr.open('GET', location.origin + location.pathname + '?p=' + curPage);
				xhr.send();
				pushDialog(t('dialog.fetchingPages', { current: curPage + 1, total: pagesLength }));
			}
		};
		xhr.ontimeout = xhr.onerror = function(){
			if (!isDownloading) return;
			retryOrFail(t('dialog.fetchPagesFailed'), true);
		};
		xhr.open('GET', location.origin + location.pathname + '?p=' + curPage);
		xhr.timeout = 30000;
		xhr.send();
		pushDialog(t('dialog.fetchingPages', { current: curPage + 1, total: pagesLength || '?' }));
	}
	else {
		var wrongPages = pagesRange.filter(function(elem){ return elem > pageURLsList.length; });
		if (wrongPages.length !== 0) {
			pagesRange = pagesRange.filter(function(elem){ return elem <= pageURLsList.length; });
			pushDialog(t('dialog.wrongPages', { pages: wrongPages.join(', ') }));
			if (pagesRange.length === 0) {
				pushDialog(t('dialog.noMatchingPages'));
				alert(t('dialog.noMatchingPages'));
				isDownloading = false;
				insertCloseButton();
				return;
			}
		}

		totalCount = pagesRange.length || pageURLsList.length;
		pushDialog('\n\n');
		initProgressTable();
		requestDownload();
	}
}

function abortAllRequests() {
	for (var i = 0; i < fetchThread.length; i++) {
		if (fetchThread[i] && typeof fetchThread[i].abort === 'function') fetchThread[i].abort();
	}
	fetchThread = [];
	if (fetchPagesXHR && typeof fetchPagesXHR.abort === 'function') fetchPagesXHR.abort();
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

function initEHDownload(pages) {
	if (pages === undefined) {
		var range = parsePagesRangeInput();
		if (range.error) {
			alert(t('alert.pagesRangeInvalid'));
			return;
		}
		pages = range.pages;
	}
	pagesRange = pages;
	isDownloading = false;
	isPausing = false;
	isSaving = false;
	abortAllRequests();
	imageList = [];
	imageData = [];
	fetchThread = [];
	retryCount = [];
	downloadedCount = fetchCount = failedCount = 0;
	zip = new JSZip();
	infoStr = '';

	var resolvedNames = resolveFileNames();
	dirName = resolvedNames.dirName;
	fileName = resolvedNames.fileName;
	needNumberImages = ehDownloadNumberInput.querySelector('input').checked;

	var fileSizeInfo = getFileSizeAndLength();
	var requiredMBs = fileSizeInfo.sizeMB + 0.1;

	if ((!isTor && !setting['store-in-fs'] && !setting['never-warn-large-gallery'] && requiredMBs >= 300) && !confirm(t('dialog.largeGalleryConfirm'))) return;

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
	infoStr = infoLines.join('');
	isDownloading = true;
	pushDialog(infoStr);

	pushDialog(t('dialog.startDownloadingAt', { time: new Date() }));
	ehDownloadDialog.appendChild(ehDownloadStatus);

	// get all pages url to fix 403 forbidden (download request was timed out)
	getAllPagesURL();

	// init playing music
	if (setting['play-silent-music'] && !emptyAudio) {
		emptyAudio = new Audio(emptyAudioFile);
		emptyAudio.loop = true;
	}
}

function initVisibilityListener() {
	var hidden, visibilityChange;
	if (typeof document.hidden !== 'undefined') { // Opera 12.10 and Firefox 18 and later support 
		hidden = 'hidden';
		visibilityChange = 'visibilitychange';
	}
	else if (typeof document.mozHidden !== 'undefined') {
		hidden = 'mozHidden';
		visibilityChange = 'mozvisibilitychange';
	}
	else if (typeof document.webkitHidden !== 'undefined') {
		hidden = 'webkitHidden';
		visibilityChange = 'webkitvisibilitychange';
	}

	var visibilityChangeHandler = function (isHidden) {
		if (typeof isHidden !== 'boolean') {
			isHidden = document[hidden];
		}
		visibleState = !isHidden;
		if (!emptyAudio) {
			return;
		}
		if (isHidden && ((isDownloading && !isPausing) || isSaving)) {
			var playPromise = emptyAudio.play();
			if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(function(){});
		}
		else {
			emptyAudio.pause();
			loadImageLimits();
		}
	};

	if (visibilityChange) {
		window.addEventListener(visibilityChange, visibilityChangeHandler);
	}
	else {
		window.addEventListener('focus', function () {
			visibilityChangeHandler(false);
		});
		window.addEventListener('blur', function () {
			visibilityChangeHandler(true);
		});
	}

	visibilityChangeHandler();
}

function initProgressTable(){
	if (progressTable && progressTable.parentNode) {
		progressTable.parentNode.removeChild(progressTable);
	}
	progressTable = document.createElement('table');
	progressTable.className = 'ehD-pt';
	ehDownloadDialog.style.display = 'block';
	ehDownloadDialog.appendChild(progressTable);
	ehDownloadDialog.appendChild(forceDownloadTips);
	ehDownloadDialog.appendChild(ehDownloadPauseBtn);
	ehDownloadDialog.scrollTop = ehDownloadDialog.scrollHeight;
}

function requestDownload(){
	if (!isDownloading || isPausing) return;
	
	if (setting['delay-request']) {
		var curTime = Date.now();
		if (delayTime < curTime) {
			delayTime = curTime;
		}
	}

	var j = 0;
	for (var i = fetchCount; i < setting['thread-count']; i++) {
		for (/*var j = 0*/; j < totalCount; j++) {
			if (imageData[j] == null && (retryCount[j] || 0) <= setting['retry-count']) {
				imageData[j] = 'Fetching';
				if (imageList[j] && setting['never-new-url']) fetchOriginalImage(j);
				else if (setting['delay-request']) {
					setTimeout(function(j) {
						if (!isDownloading || isPausing || fetchCount >= setting['thread-count']) {
							imageData[j] = null;
							return;
						}
						getPageData(j);
						fetchCount++;
					}, delayTime - curTime + setting['delay-request'] * 1000, j);
					delayTime += setting['delay-request'] * 1000;
				}
				else {
					getPageData(j);
					fetchCount++;
				}
				break;
			}
		}
	}

}

function getPageData(index) {
	if (!isDownloading || isPausing) return;

	if (pagesRange.length) var realIndex = pagesRange[index];
	else realIndex = index + 1;

	var needScrollIntoView = ehDownloadDialog.clientHeight + ehDownloadDialog.scrollTop >= ehDownloadDialog.scrollHeight - 5;

	var node = progressTable.querySelector('tr[data-index="' + index + '"]');
	if (!node) {
		node = document.createElement('tr');
		node.className = 'ehD-pt-item';
		node.setAttribute('data-index', index);
		node.innerHTML = '\
			<td class="ehD-pt-name">#' + realIndex + '</td>\
			<td class="ehD-pt-progress-outer">\
				<progress class="ehD-pt-progress"></progress>\
				<span class="ehD-pt-progress-text"></span>\
			</td>\
			<td class="ehD-pt-status">\
				<span class="ehD-pt-status-text">' + escapeHTML(t('progress.waiting')) + '</span>\
				<span class="ehD-pt-abort">' + escapeHTML(t('progress.abort')) + '</span>\
			</td>';
		progressTable.appendChild(node);
	}
	if (needScrollIntoView) {
		ehDownloadDialog.scrollTop = ehDownloadDialog.scrollHeight;
	}

	var nodeList = {
		current: node,
		fileName: node.getElementsByTagName('td')[0],
		status: node.getElementsByTagName('td')[2],
		statusText: node.getElementsByClassName('ehD-pt-status-text')[0],
		progress: node.getElementsByTagName('progress')[0],
		progressText: node.getElementsByTagName('span')[0],
		abort: node.getElementsByClassName('ehD-pt-abort')[0]
	};

	if (retryCount[index] === undefined) retryCount[index] = 0;
	var fetchURL = replaceHTMLEntites(imageList[index] ? (
		imageList[index]['pageURL'] + (
			(!setting['never-send-nl'] && imageList[index]['nextNL']) ? (
				imageList[index]['pageURL'].indexOf('?') >= 0 ? '&' : '?'
			) + 'nl=' + imageList[index]['nextNL'] : ''
		)
	) : pageURLsList[realIndex - 1])/*.replace(/^https?:/, '')*/;

	// assign to fetchThread, so that we can abort them and all GM_xhr by one command fetchThread[i].abort()
	var xhr = fetchThread[index] = new XMLHttpRequest();
	xhr.onload = function() {
		if (!isDownloading || (isPausing && setting['force-pause'])) return;
		var responseText = xhr.responseText;
		if (xhr.status !== 200 || !responseText) {
			if (retryCount[index] < setting['retry-count']) {
				retryCount[index]++;

				updateProgress(nodeList, {
					status: t('progress.retryingPage', { current: retryCount[index], max: setting['retry-count'] }),
					progress: '',
					progressText: '',
					class: 'ehD-pt-warning'
				});

				xhr.open('GET', fetchURL);
				xhr.timeout = 30000;
				xhr.send();
			}
			else {
				failedCount++;
				fetchCount--;

				console.error('[EHD] #' + realIndex + ': Failed getting image URL');
				updateProgress(nodeList, {
					status: t('progress.failed.fetchUrl'),
					progress: '0',
					progressText: '',
					class: 'ehD-pt-failed'
				});
				updateTotalStatus();

				checkFailed();
			}

			return;
		}

		try {
			var parsedPage = parseImagePage(responseText, {
				isLoggedIn: readGalleryMeta().loggedIn,
				forceAsLogin: setting['force-as-login'],
				forceResized: setting['force-resized'],
				neverSendNL: setting['never-send-nl'],
				prevNextNL: imageList[index] && imageList[index]['nextNL']
			});
			var imageURL = parsedPage.imageURL;
			var fileName = parsedPage.fileName;
			var nextNL = parsedPage.nextNL;
		}
		catch (error) {
			console.error('[EHD] Response content is not correct!', error);
			if (retryCount[index] < setting['retry-count']) {
				retryCount[index]++;

				updateProgress(nodeList, {
					status: t('progress.retryingPage', { current: retryCount[index], max: setting['retry-count'] }),
					progress: '',
					progressText: '',
					class: 'ehD-pt-warning'
				});

				xhr.open('GET', fetchURL);
				xhr.timeout = 30000;
				xhr.send();
			}
			else {
				failedCount++;
				fetchCount--;

				console.error('[EHD] #' + realIndex + ': Can\'t get request content from response content');
				updateProgress(nodeList, {
					status: t('progress.failed.response'),
					progress: '0',
					progressText: '',
					class: 'ehD-pt-failed'
				});
				updateTotalStatus();
				//alert('We can\'t get request content from response content. It\'s possible that E-Hentai changes source code format so that we can\'t find them, or your ISP modifies (or say hijacks) the page content. If it\'s sure that you can access to any pages of E-Hentai, including current page: ' + fetchURL + ' , please report a bug.');

				checkFailed();
			}
			return;
		}

		var imageNumber = formatImageNumber({
			enabled: needNumberImages,
			index: index,
			realIndex: realIndex,
			pagesRangeLength: pagesRange.length,
			pageURLsLength: pageURLsList.length,
			numberRealIndex: setting['number-real-index']
		});

		//imageList.push(new PageData(fetchURL, imageURL, fileName, nextNL, realIndex));
		imageList[index] = new PageData(fetchURL, imageURL, fileName, nextNL, realIndex, imageNumber);

		if (isPausing) {
			updateProgress(nodeList, {
				name: '#' + realIndex + ': ' + fileName,
				status: t('progress.autoPaused'),
				progress: '',
				progressText: '', 
				class: 'ehD-pt-failed'
			});
			fetchCount--;
			imageData[index] = null;
			
			updateTotalStatus();
		}
		else {
			fetchOriginalImage(index, nodeList);
		}

	};
	xhr.onerror = xhr.ontimeout = function() {
		if (!isDownloading || (isPausing && setting['force-pause'])) return;
		if (retryCount[index] < setting['retry-count']) {
			retryCount[index]++;

			updateProgress(nodeList, {
				status: t('progress.retryingPage', { current: retryCount[index], max: setting['retry-count'] }),
				progress: '',
				progressText: '',
				class: 'ehD-pt-warning'
			});

			xhr.open('GET', fetchURL);
			xhr.timeout = 30000;
			xhr.send();
		}
		else {
			failedCount++;
			fetchCount--;

			console.error('[EHD] #' + realIndex + ': Failed getting image URL');
			updateProgress(nodeList, {
				status: t('progress.failed.fetchUrl'),
				progress: '0',
				progressText: '',
				class: 'ehD-pt-failed'
			});
			updateTotalStatus();

			checkFailed();
		}
	};
	
	xhr.open('GET', fetchURL);
	xhr.timeout = 30000;
	xhr.send();

	if (nodeList.abort.dataset.initedAbort !== '1') {
		nodeList.abort.addEventListener('click', function () {
			if (!isDownloading || imageData[index] instanceof ArrayBuffer) return; // Temporarily fixes #31

			if (typeof fetchThread[index] !== 'undefined' && 'abort' in fetchThread[index]) fetchThread[index].abort();

			console.log('[EHD] #' + (index + 1) + ': Force Aborted By User');
			updateProgress(nodeList, {
				status: t('progress.failed.aborted'),
				progress: '0',
				progressText: '',
				class: 'ehD-pt-warning'
			});

			failedFetching(index, nodeList);
		});
		nodeList.abort.setAttribute('data-inited-abort', '1');
	}

	nodeList.status.setAttribute('data-inited-abort', '1');
}

function showSettings() {
	if (document.querySelector('.ehD-setting')) return;
	var meta = readGalleryMeta();
	var ehDownloadSettingPanel = document.createElement('div');
	ehDownloadSettingPanel.className = 'ehD-setting';
	ehDownloadSettingPanel.setAttribute('data-active-setting', 'basic');
	var threadCountInput = '<input type="number" data-ehd-setting="thread-count" min="1" placeholder="5" style="width: 46px;">';
	var timeoutInput = '<input type="number" data-ehd-setting="timeout" min="0" placeholder="300" style="width: 46px;">';
	var speedExpiredInput = '<input type="number" data-ehd-setting="speed-expired" min="1" placeholder="30" style="width: 46px;">';
	var speedMinInput = '<input type="number" data-ehd-setting="speed-min" min="0" placeholder="5" style="width: 46px;">';
	var retryCountInput = '<input type="number" data-ehd-setting="retry-count" min="1" placeholder="3" style="width: 46px;">';
	var delayRequestInput = '<input type="number" data-ehd-setting="delay-request" min="0" placeholder="0" step="0.1" style="width: 46px;">';
	var numberSeparatorInput = '<input type="text" data-ehd-setting="number-separator" style="width: 46px;" placeholder="：">';
	var dirNameInput = '<input type="text" data-ehd-setting="dir-name" placeholder="{gid}_{token}" style="width: 110px;">';
	var fileNameInput = '<input type="text" data-ehd-setting="file-name" placeholder="{title}" style="width: 110px;">';
	var statusSelect = '<select data-ehd-setting="status-in-title"><option value="never">' + t('settings.statusInTitle.never') + '</option><option value="blur">' + t('settings.statusInTitle.blur') + '</option><option value="always">' + t('settings.statusInTitle.always') + '</option></select>';
	var languageSelect = '<select data-ehd-setting="language"><option value="zh-CN">' + t('settings.language.zh-CN') + '</option><option value="en">' + t('settings.language.en') + '</option></select>';
	var compressionInput = '<input type="number" data-ehd-setting="compression-level" min="0" max="9" placeholder="0" style="width: 46px;">';
	var fsSizeInput = '<input type="number" data-ehd-setting="fs-size" min="0" placeholder="200" style="width: 46px;">';
	var saveInfoSelect = '<select data-ehd-setting="save-info"><option value="file">' + t('settings.saveInfo.file') + '</option><option value="comment">' + t('settings.saveInfo.comment') + '</option><option value="none">' + t('settings.saveInfo.none') + '</option></select>';
	var originalDomainSelect = '<select data-ehd-setting="original-download-domain"><option value="">' + t('settings.originalDownloadDomain.current') + '</option><option value="e-hentai.org">e-hentai.org</option><option value="exhentai.org">exhentai.org</option></select>';
	ehDownloadSettingPanel.innerHTML = `
		<ul class="ehD-setting-tab">
			<li data-target-setting="basic">${t('settings.tab.basic')}</li>
			<li data-target-setting="advanced">${t('settings.tab.advanced')}</li>
		</ul>
		<div class="ehD-feedback">
			${ehDownloadArrow} <strong>${t('settings.feedback')}</strong>
			<a href="https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader/issues" target="_blank">GitHub</a>
		</div>
		<div class="ehD-setting-main">
			<div class="ehD-setting-wrapper">
				<div data-setting-page="basic" class="ehD-setting-content">
					<div class="g2"><label>${t('settings.threadCount', { input: threadCountInput })}</label></div>
					<div class="g2"><label>${t('settings.timeout', { input: timeoutInput })}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="speed-detect"> ${t('settings.speedDetect', { expired: speedExpiredInput, min: speedMinInput })}</label></div>
					<div class="g2"><label>${t('settings.retryCount', { input: retryCountInput })}</label></div>
					<div class="g2"><label>${t('settings.delayRequest', { input: delayRequestInput })}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="number-images"> ${t('settings.numberImages', { separator: numberSeparatorInput })}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="number-real-index"> ${t('settings.numberRealIndex')}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="number-auto-retry"> ${t('settings.numberAutoRetry')}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="auto-download-cancel"> ${t('settings.autoDownloadCancel')}</label></div>
					<div class="g2"><label>${t('settings.dirName', { input: dirNameInput })}</label></div>
					<div class="g2"><label>${t('settings.fileName', { input: fileNameInput })}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="recheck-file-name"> ${t('settings.recheckFileName')}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="ignore-torrent"> ${t('settings.ignoreTorrent')}</label></div>
					<div class="g2"><label>${t('settings.statusInTitle', { select: statusSelect })}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="hide-image-limits"> ${t('settings.hideImageLimits')}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="hide-estimated-cost"> ${t('settings.hideEstimatedCost')}</label></div>
					<div class="g2"><label>${t('settings.language', { select: languageSelect })}</label></div>
					<!--<div class="g2"><label><input type="checkbox" data-ehd-setting="actions-sticky"> Pin download actions box at the top of the page</label></div>-->
					<div class="ehD-setting-note">
						<div class="g2">
							${t('settings.template.note')}
							<span title="${t('settings.template.gid.title')}">${t('settings.template.gid')}</span> |
							<span title="${t('settings.template.gid.title')}">${t('settings.template.token')}</span> |
							<span title="${t('settings.template.title.title')}">${t('settings.template.title')}</span> |
							<span title="${t('settings.template.subtitle.title')}">${t('settings.template.subtitle')}</span> |
							<span title="${t('settings.template.category.title')}">${t('settings.template.category')}</span> |
							<span title="${t('settings.template.uploader.title')}">${t('settings.template.uploader')}</span>
						</div>
					</div>
				</div>
				<div data-setting-page="advanced" class="ehD-setting-content">
					<div class="g2"><label>${t('settings.compressionLevel', { input: compressionInput })}</label><sup>(1)</sup></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="file-descriptor"> ${t('settings.fileDescriptor')} </label><sup>(2)</sup></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="force-resized"> ${t('settings.forceResized')}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="never-new-url"> ${t('settings.neverNewUrl')} </label><sup>(3)</sup></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="never-send-nl"> ${t('settings.neverSendNl')} </label><sup>(3)</sup></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="never-warn-peak-hours"> ${t('settings.neverWarnPeakHours')} </label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="never-warn-limits"> ${t('settings.neverWarnLimits')}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="never-warn-large-gallery"> ${t('settings.neverWarnLargeGallery')} </label></div>
					<div class="g2"${isFileSystemAccessSupported() ? '' : ` style="opacity: 0.5;" title="${t('settings.storeInFs.unsupported')}"`}><label><input type="checkbox" data-ehd-setting="store-in-fs"> ${t('settings.storeInFs')}</label> <label>${t('settings.fsSize', { input: fsSizeInput })}</label><sup>(4)</sup></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="play-silent-music"> ${t('settings.playSilentMusic')} </label><sup>(5)</sup></div>
					<div class="g2"><label>${t('settings.saveInfo', { select: saveInfoSelect })}</label></div>
					<div class="g2">${t('settings.saveInfoList')}<label><input type="checkbox" data-ehd-setting="save-info-list[]" value="title">${t('settings.saveInfoList.title')}</label> <label><input type="checkbox" data-ehd-setting="save-info-list[]" value="metas">${t('settings.saveInfoList.metas')}</label> <label><input type="checkbox" data-ehd-setting="save-info-list[]" value="tags">${t('settings.saveInfoList.tags')}</label> <label><input type="checkbox" data-ehd-setting="save-info-list[]" value="uploader-comment">${t('settings.saveInfoList.uploaderComment')}</label> <label><input type="checkbox" data-ehd-setting="save-info-list[]" value="page-links">${t('settings.saveInfoList.pageLinks')}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="replace-with-full-width"> ${t('settings.replaceWithFullWidth')}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="force-pause"> ${t('settings.forcePause')}</label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="save-as-cbz"> ${t('settings.saveAsCbz')}<sup>(6)</sup></label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="pass-cookies"> ${t('settings.passCookies')} <sup>(7)</sup></label></div>
					<div class="g2"><label><input type="checkbox" data-ehd-setting="force-as-login"> ${t('settings.forceAsLogin', { loggedIn: meta.loggedIn ? t('settings.loggedIn.yes') : t('settings.loggedIn.no'), uid: meta.apiuid })} <sup>(8)</sup></label></div>
					<div class="g2"><label>${t('settings.originalDownloadDomain', { select: originalDomainSelect })} <sup>(9)</sup></label></div>
					<div class="g2"${typeof crypto === 'undefined' ? ` style="opacity: 0.5;" title="${t('settings.checksum.unsupported')}"` : ''}><label><input type="checkbox" data-ehd-setting="checksum"> ${t('settings.checksum')} <sup>(10)</sup></label></div>
					<div class="g2"${gmInfo.scriptHandler === 'Tampermonkey' && compareVersions(gmInfo.version || '', '5.3.2') >= 0 ? ` style="opacity: 0.5;" title="${t('settings.patchTm.unsupported')}"` : ''}><label><input type="checkbox" data-ehd-setting="patch-tm-serialized-gm-xhr"> ${t('settings.patchTm')} <sup>(11)</sup></label></div>
					<div class="ehD-setting-note">
						<div class="g2">${t('settings.note.compression')}</div>
						<div class="g2">${t('settings.note.fileDescriptor')}</div>
						<div class="g2">${t('settings.note.neverNewUrl')}</div>
						<div class="g2">${t('settings.note.storeInFs')}</div>
						<div class="g2">${t('settings.note.playSilentMusic')}</div>
						<div class="g2">${t('settings.note.saveAsCbz')}</div>
						<div class="g2">${t('settings.note.passCookies')}</div>
						<div class="g2">${t('settings.note.forceAsLogin')}</div>
						<div class="g2">${t('settings.note.originalDownloadDomain')}</div>
						<div class="g2">${t('settings.note.checksum')}</div>
						<div class="g2">${t('settings.note.patchTm')}</div>
					</div>
				</div>
			</div>
		</div>
		<div class="ehD-setting-footer" style="text-align: center">
			<button data-action="save">${t('settings.save')}</button> <button data-action="cancel">${t('settings.cancel')}</button>
		</div>`;
	document.body.appendChild(ehDownloadSettingPanel);
	
	for (var i in setting) {
		if (setting[i] instanceof Array) {
			setting[i].forEach(function(elem){
				var element = ehDownloadSettingPanel.querySelector('input[data-ehd-setting="' + i + '[]"][value="' + elem + '"], select[data-ehd-setting="' + i + '[]"] option[value="' + elem + '"]');
				if (!element) return;

				if (element.getAttribute('type') === 'checkbox') {
					element.setAttribute('checked', 'checked');
				}
				else if (element.tagName.toLowerCase() === 'option') {
					element.setAttribute('selected', 'selected');
				}
				else element.value = elem;
			});
		}
		else {
			var element = ehDownloadSettingPanel.querySelector('input[data-ehd-setting="' + i + '"], select[data-ehd-setting="' + i + '"]');
			if (!element) continue;
			if (element.getAttribute('type') === 'checkbox') {
				if (setting[i]) element.setAttribute('checked', 'checked');
			}
			else if (element.tagName.toLowerCase() === 'select') {
				element = element.querySelector('option[value="' + setting[i] + '"]');
				if (!element) continue;
				element.setAttribute('selected', 'selected');
			}
			else element.setAttribute('value', setting[i]);
		}
	}

	ehDownloadSettingPanel.getElementsByClassName('ehD-setting-tab')[0].addEventListener('click', function(event){
		var target = event.target;
		if (target.tagName.toLowerCase() === 'li') {
			ehDownloadSettingPanel.setAttribute('data-active-setting', target.dataset.targetSetting);
		}
	});

	ehDownloadSettingPanel.getElementsByClassName('ehD-setting-footer')[0].addEventListener('click', function(event){
		var target = event.target;
		if (target.tagName.toLowerCase() === 'button') {
			if (target.dataset.action === 'save') {
				var inputs = ehDownloadSettingPanel.querySelectorAll('input[data-ehd-setting], select[data-ehd-setting]');
				setting = {};
				for (var i = 0; i < inputs.length; i++) {
					if (inputs[i].getAttribute('type') !== 'checkbox' && inputs[i].value === '') continue;

					var curSettingName = inputs[i].dataset.ehdSetting;

					if (inputs[i].getAttribute('type') === 'checkbox') {
						if (curSettingName.indexOf('[]') >= 0) {
							curSettingName = curSettingName.split('[]')[0];
							if (!setting[curSettingName]) setting[curSettingName] = [];
							if (inputs[i].checked) setting[curSettingName].push(inputs[i].getAttribute('value'));
						}
						else if (inputs[i].checked) {
							if (inputs[i].hasAttribute('value')) {
								setting[curSettingName] = inputs[i].getAttribute('value');
							}
							else {
								setting[curSettingName] = inputs[i].checked;
							}
						}
						else {
							setting[curSettingName] = inputs[i].checked;
						}
					}
					else if (inputs[i].getAttribute('type') === 'number') {
						var numValue = inputs[i].value === '' ? NaN : Number(inputs[i].value);
						if (isNaN(numValue)) {
							numValue = Number(inputs[i].getAttribute('placeholder'));
						}
						if (isNaN(numValue)) numValue = 0;
						var min = inputs[i].getAttribute('min');
						var max = inputs[i].getAttribute('max');
						if (min !== null && !isNaN(Number(min)) && numValue < Number(min)) numValue = Number(min);
						if (max !== null && !isNaN(Number(max)) && numValue > Number(max)) numValue = Number(max);
						setting[curSettingName] = numValue;
					}
					else {
						setting[curSettingName] = inputs[i].value;
					}
				}
				setting = normalizeSetting(setting);
				setLanguage(setting['language']);

				if (setting['patch-tm-serialized-gm-xhr'] && !serializedRequestPatched) {
					serializedRequestPatched = patchTMSerializedGMXhr();
					if (!serializedRequestPatched) {
						alert(t('dialog.patchFailed'));
					}
				} else if (!setting['patch-tm-serialized-gm-xhr'] && serializedRequestPatched) {
					serializedRequestPatched = !revertTMSerializedGMXhrPatch();
					if (serializedRequestPatched) {
						alert(t('dialog.revertPatchFailed'));
					}
				}

				saveSetting(JSON.stringify(setting));
			}
			document.body.removeChild(ehDownloadSettingPanel);

			if (document.querySelector('.ehD-box-extend')) {
				toggleFilenameConfirmInput('reset');
			}
			else {
				toggleFilenameConfirmInput(!setting['recheck-file-name']);
			}

			// ehDownloadBox.classList[setting['actions-sticky'] ? 'add' : 'remove']('ehD-box-sticky');

			applySetting();
		}
	});

	Array.prototype.forEach.call(ehDownloadSettingPanel.getElementsByClassName('ehD-setting-content'), function(elem) {
		elem.addEventListener('focusin', function(){
			ehDownloadSettingPanel.setAttribute('data-active-setting', this.dataset.settingPage);
			// prevent auto-scroll from browser
			ehDownloadSettingPanel.scrollLeft = 0;
		}, true);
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
	if (!visibleState) {
		return;
	}
	if (limitsLoading) {
		return;
	}
	host = host || location.hostname;
	if (host === 'exhentai.org') {
		host = 'e-hentai.org';
	}
	var url = 'https://' + host + '/home.php';

	var preData = getImageLimits();
	if (!forced && new Date() - preData.timestamp < 30000) {
		return showImageLimits();
	}

	console.log('[EHD] Request Image Limits From ' + host);

	limitsLoading = true;
	try {
		gmXmlHttpRequest({
			method: 'GET',
			url: url,
			timeout: 300000,
			onload: function(res) {
				limitsLoading = false;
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
				localStorage.setItem('ehd-image-limits-' + host, JSON.stringify(preData));
				invalidateDonatorCache();
				showImageLimits();
			},
			onerror: function(res) {
				limitsLoading = false;
				console.warn('[EHD] Failed to load image limits.', res);
			},
			ontimeout: function(res) {
				limitsLoading = false;
				console.warn('[EHD] Timeout loading image limits.', res);
			}
		});
	}
	catch (e) {
		limitsLoading = false;
		console.warn('[EHD] Failed to request image limits.', e);
	}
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
			suspendedLink.style.color = '#f00';
			suspendedLink.textContent = t('box.limit.suspended');
			return suspendedLink;
		}
		if (curData.ipBanned) {
			var bannedSpan = document.createElement('span');
			bannedSpan.style.color = '#f00';
			bannedSpan.textContent = t('box.limit.ipBanned');
			return bannedSpan;
		}
		if (curData.cur == null || curData.total == null) return null;
		if (+curData.cur >= +curData.total) {
			var limitSpan = document.createElement('span');
			limitSpan.style.color = '#f00';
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
	limitNode.appendChild(document.createTextNode(' | '));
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


var cachedFileSize = null;
function getFileSizeAndLength() {
	// TODO: use api.php if fails
	if (!cachedFileSize) {
		cachedFileSize = parseFileSizeAndLength(
			(document.getElementById('gdd') || {}).textContent || '',
			(document.querySelector('.gpc') || {}).textContent || ''
		);
	}
	return cachedFileSize;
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
		extendNodes.innerHTML = '<div class="g2">' + ehDownloadArrow + ' <a><label><span class="ehD-extend-filename-label">' + escapeHTML(t('box.fileName')) + '</span> <input type="text" class="ehD-box-extend-filename"></label></a></div>' +
		                        '<div class="g2">' + ehDownloadArrow + ' <a><label><span class="ehD-extend-dirname-label">' + escapeHTML(t('box.dirName')) + '</span> <input type="text" class="ehD-box-extend-dirname"></label></a></div>';
		ehDownloadBox.appendChild(extendNodes);

		dirName = sanitizeZipPath(getReplacedName(!setting['dir-name'] ? '{gid}_{token}' : setting['dir-name']));
		fileName = sanitizeZipFileName(getReplacedName(!setting['file-name'] ? '{title}' : setting['file-name']));
		extendNodes.getElementsByClassName('ehD-box-extend-filename')[0].value = fileName;
		extendNodes.getElementsByClassName('ehD-box-extend-dirname')[0].value = dirName;
	}
}

function getResolutionSetting(forced){
	var url = '/uconfig.php';

	var preData = readJson('ehd-resolution', { timestamp: 0 });
	if (!forced && new Date() - preData.timestamp < 3600e3) {
		return;
	}

	// tor site don't have original image feature
	if (isTor) {
		localStorage.setItem('ehd-resolution', JSON.stringify({
			withoutHentaiAtHome: 0,
			resolution: 0,
			timestamp: Date.now()
		}));
		return;
	}

	console.log('[EHD] Request Resolution Setting');

	var xhr = new XMLHttpRequest();
	xhr.onload = function() {
		var responseText = xhr.responseText;
		if (!responseText) return;
		var parsedResolution = parseResolutionSetting(responseText);
		var preData = {
			withoutHentaiAtHome: parsedResolution.withoutHentaiAtHome,
			resolution: parsedResolution.resolution,
			originalImages: parsedResolution.originalImages,
			mpvAvailable: parsedResolution.mpvAvailable,
			timestamp: Date.now()
		};
		console.log('[EHD] Resolution Setting >', JSON.stringify(preData));
		localStorage.setItem('ehd-resolution', JSON.stringify(preData));
		if (!setting['hide-estimated-cost']) {
			try {
				showPreCalcCost();
			}
			catch (e) { }
		}
	};
	xhr.open('GET', url);
	xhr.send();
}

function preCalculateCost(){
	var resolutionSetting = readJson('ehd-resolution', { timestamp: 0 });
	var info = getFileSizeAndLength();
	var isUsingOriginal = !setting['force-resized'] && !isTor;
	var result = preCalculateCostPure({
		resolutionSetting: resolutionSetting,
		size: info.size,
		page: info.page,
		forceResized: setting['force-resized'],
		isTor: isTor,
		isGPRequired: isUsingOriginal ? isGPRequired() : false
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
	costNode.innerHTML = ' | <a href="https://github.com/ccloli/E-Hentai-Downloader/wiki/E%E2%88%92Hentai-Image-Viewing-Limits" target="_blank" title="' + tooltip + '">' + escapeHTML(t('box.cost')) + escapeHTML(cost || '???') + '</a>';
}

// EHD Box, thanks to JingJang@GitHub, source: https://github.com/JingJang/E-Hentai-Downloader
var ehDownloadBox = document.createElement('fieldset');
ehDownloadBox.className = 'ehD-box';
var ehDownloadBoxTitle = document.createElement('legend');
ehDownloadBoxTitle.innerHTML = '<span class="ehD-box-title-text"></span> <span class="ehD-box-limit"></span> <span class="ehD-box-cost"></span> ';
ehDownloadBoxTitleText = ehDownloadBoxTitle.querySelector('.ehD-box-title-text');
ehDownloadBoxTitleText.textContent = t('box.title');
if (origin.indexOf('exhentai.org') >= 0) ehDownloadBoxTitle.style.color = '#ffff66';
ehDownloadBox.appendChild(ehDownloadBoxTitle);
var ehDownloadStylesheet = document.createElement('style');
ehDownloadStylesheet.textContent = ehDownloadStyle;
ehDownloadBox.appendChild(ehDownloadStylesheet);

var extraHint;
if (isInPeakHours() && !isRecentGallery()) {
	extraHint = document.createElement('a');
	extraHint.setAttribute('title', t('box.peakHint'));
	extraHint.textContent = '[P]';
	ehDownloadBoxTitle.appendChild(extraHint);
	peakHint = extraHint;
}
if (isAncientGallery()) {
	extraHint = document.createElement('a');
	extraHint.setAttribute('title', t('box.ancientHint'));
	extraHint.textContent = '[A]';
	ehDownloadBoxTitle.appendChild(extraHint);
	ancientHint = extraHint;
}

var ehDownloadArrow = '<img src="data:image/gif;base64,R0lGODlhBQAHALMAAK6vr7OztK+urra2tkJCQsDAwEZGRrKyskdHR0FBQUhISP///wAAAAAAAAAAAAAAACH5BAEAAAsALAAAAAAFAAcAAAQUUI1FlREVpbOUSkTgbZ0CUEhBLREAOw==">';

var ehDownloadAction = document.createElement('div');
ehDownloadAction.className = 'g2';
ehDownloadAction.innerHTML = ehDownloadArrow + ' <a></a>';
ehDownloadAction.querySelector('a').textContent = t('box.download');
ehDownloadAction.addEventListener('click', function(event){
	event.preventDefault();

	var range = parsePagesRangeInput();
	if (range.error) {
		alert(t('alert.pagesRangeInvalid'));
		return;
	}

	var torrentsNode = document.querySelector('#gd5 a[onclick*="gallerytorrents.php"]');
	var torrentsMatch = torrentsNode ? torrentsNode.textContent.match(/\d+/) : null;
	var torrentsCount = torrentsMatch ? torrentsMatch[0] - 0 : 0;
	if (isDownloading && !confirm(t('dialog.runningConfirm'))) return;

	if (!setting['ignore-torrent'] && torrentsCount > 0 && !confirm(t('dialog.torrentConfirm', { count: torrentsCount }))) {
		return torrentsNode.dispatchEvent(new MouseEvent('click'));
	}

	if (!isTor && !readGalleryMeta().loggedIn && !setting['force-as-login'] && !confirm(t('dialog.notLoggedInConfirm'))) return;

	console.log('[EHD] Is Peak Hours >', isInPeakHours(), ' | Is Recent Gallery >', isRecentGallery(), ' | Is Ancient Gallery >', isAncientGallery(), ' | Is Donator >', isDonator());

	if (
		!setting['force-resized'] &&
		!isTor &&
		!setting['never-warn-peak-hours'] &&
		isGPRequired()
	) {
		if (isAncientGallery() && isDonator() < 1) {
			if (!confirm(t('dialog.ancientConfirm'))) {
				return;
			}
		} else {
			if (!confirm(t('dialog.peakConfirm'))) {
				return;
			}
		}
	}

	if (!isTor && !setting['never-warn-limits']) {
		var costData = preCalculateCost();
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
	fileName = resolvedNames.fileName;
	dirName = resolvedNames.dirName;
	pendingSaveHandlePromise = null;
	if (setting['store-in-fs'] && isFileSystemAccessSupported()) {
		var fileSizeInfo = getFileSizeAndLength();
		var requiredMBs = fileSizeInfo.sizeMB + 0.1;
		if (requiredMBs >= setting['fs-size']) {
			var suggestedName = fileName + (setting['save-as-cbz'] ? '.cbz' : '.zip');
			pendingSaveHandlePromise = pickSaveFileHandle(suggestedName);
		}
	}

	ehDownloadDialog.innerHTML = '';

	initEHDownload(range.pages);
});
ehDownloadBox.appendChild(ehDownloadAction);

var ehDownloadNumberInput = document.createElement('div');
ehDownloadNumberInput.className = 'g2';
ehDownloadNumberInput.innerHTML = ehDownloadArrow + ' <a><label><input type="checkbox" style="vertical-align: middle; margin: 0;"> <span class="ehD-number-label"></span></label></a>';
ehDownloadNumberInput.querySelector('.ehD-number-label').textContent = t('box.numberImages');
ehDownloadBox.appendChild(ehDownloadNumberInput);

var ehDownloadRange = document.createElement('div');
ehDownloadRange.className = 'g2';
ehDownloadRange.innerHTML = ehDownloadArrow + ' <a><label title="' + t('box.range.title') + '"><span class="ehD-range-label">' + escapeHTML(t('box.range')) + '</span> <input type="text" placeholder="' + escapeHTML(t('box.range.placeholder')) + '"></label></a>';
ehDownloadBox.appendChild(ehDownloadRange);

var ehDownloadSetting = document.createElement('div');
ehDownloadSetting.className = 'g2';
ehDownloadSetting.innerHTML = ehDownloadArrow + ' <a></a>';
ehDownloadSetting.querySelector('a').textContent = t('box.settings');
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

var ehDownloadStatus = document.createElement('div');
ehDownloadStatus.className = 'ehD-status';
ehDownloadStatus.addEventListener('click', function(event){
	event.preventDefault();
	ehDownloadDialog.classList.toggle('hidden');
});

var ehDownloadPauseBtn = document.createElement('button');
ehDownloadPauseBtn.className = 'ehD-pause';
ehDownloadPauseBtn.textContent = t('pause.pause');
ehDownloadPauseBtn.addEventListener('click', function(){
	if (!isPausing) {
		isPausing = true;
		ehDownloadPauseBtn.textContent = t('pause.resume');
		
		if (setting['force-pause']) {
			// waiting Tampermonkey for transfering string to ArrayBuffer, it may stuck for a second 
			setTimeout(function(){
				for (var i = 0; i < fetchThread.length; i++) {
					if (typeof fetchThread[i] !== 'undefined' && 'abort' in fetchThread[i]) fetchThread[i].abort();

					if (imageData[i] === 'Fetching' && fetchThread[i]) {
						var elem = progressTable.querySelector('tr[data-index="' + i + '"] .ehD-pt-status-text');
						if (elem) elem.textContent = t('progress.forcePaused');

						elem = progressTable.querySelector('tr[data-index="' + i + '"] .ehD-pt-progress-text');
						if (elem) elem.textContent = '';

						imageData[i] = null;
						//fetchCount = 0; // fixed for async
						fetchCount--;

						updateTotalStatus();
					}
				}
			}, 0);
		}

		if (emptyAudio) {
			emptyAudio.pause();
		}
	}
	else {
		isPausing = false;
		ehDownloadPauseBtn.textContent = setting['force-pause'] ? t('pause.force') : t('pause.normal');

		checkFailed();
	}
});

window.addEventListener('focus', function(){
	if (setting['status-in-title'] === 'blur') {
		if (!needTitleStatus) return;
		document.title = pretitle;
		needTitleStatus = false;
	}
});

window.addEventListener('blur', function(){
	if (isDownloading && setting['status-in-title'] === 'blur') {
		needTitleStatus = true;
		document.title = '[' + (isPausing ? '❙❙' : downloadedCount < totalCount ? '↓ ' + downloadedCount + '/' + totalCount : totalCount === 0 ? '↓' : '√' ) + '] ' + pretitle;
	}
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
		needNumberImages = derived.needNumberImages;
		needTitleStatus = derived.needTitleStatus;
	}
	if (ehDownloadBoxTitleText) ehDownloadBoxTitleText.textContent = t('box.title');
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

window.addEventListener('storage', showImageLimits);

window.addEventListener('beforeunload', function(event){
	function clearRubbish(){
		for (var i = 0; i < fetchThread.length; i++) {
			if (typeof fetchThread[i] !== 'undefined' && 'abort' in fetchThread[i]) fetchThread[i].abort();
		}
	}
	if (isDownloading || isPausing || isSaving) {
		document.body.appendChild(closeTips);

		setTimeout(function(){
			document.body.removeChild(closeTips);
		}, 100);

		event.returnValue = t('dialog.beforeUnload');
		return event.returnValue;
	}
	clearRubbish();
});
