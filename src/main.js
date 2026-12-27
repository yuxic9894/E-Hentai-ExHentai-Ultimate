'use strict';

import './vendor/jszip.js';
import { saveAs } from './vendor/filesaver.js';
import { compareVersions, patchTMSerializedGMXhr, revertTMSerializedGMXhrPatch } from './vendor/tm-patch.js';
import { ehDownloadRegex } from './core/regex.js';
import { replaceHTMLEntites, escapeHTML } from './core/html-entities.js';
import { getSafeName as getSafeNamePure, getReplacedName as getReplacedNamePure, renameImages, formatImageNumber } from './core/filename.js';
import { parsePagesRange } from './core/parse/pages-range.js';
import { parseImageUrl } from './core/parse/image-url.js';
import { parseFileSizeAndLength } from './core/parse/file-size.js';
import { parseImagePage } from './core/parse/image-page.js';
import { classifyImageResponse } from './core/parse/response.js';
import { parseMpvResponse } from './core/parse/mpv.js';
import { parseImageLimits, parseResolutionSetting } from './core/parse/limits.js';
import { preCalculateCost as preCalculateCostPure } from './core/parse/cost.js';
import { normalizeSetting, migrateSetting } from './core/settings.js';
import { isInPeakHours, isRecentGallery as isRecentGalleryAt, isAncientGallery as isAncientGalleryAt } from './core/time.js';
import { getSha1Checksum } from './core/checksum.js';

console.log('[EHD] E-Hentai Ultimate Downloader is running.');
console.log('[EHD] Bugs Report >', 'https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader/issues');
console.log('[EHD] To report a bug, it\'s recommended to provide the logs started with "[EHD]", thanks. =w=');

// GM API compatibility shim: async GM.* (GreaseMonkey 4 / Safari Userscripts / Tampermonkey / Violentmonkey)
// -> legacy sync GM_* (Tampermonkey / Violentmonkey / GreaseMonkey 3) -> localStorage fallback.
var SETTING_KEY = 'ehD-setting';
var gmInfo = (typeof GM_info !== 'undefined' && GM_info) || (typeof GM !== 'undefined' && GM.info) || {};
var gmScript = gmInfo.script && typeof gmInfo.script === 'object' ? gmInfo.script : {};
var hasAsyncGM = typeof GM !== 'undefined' && GM && typeof GM.getValue === 'function' && typeof GM.setValue === 'function' && typeof GM.xmlHttpRequest === 'function';
var hasLegacyGM = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
var loadSetting;
var saveSetting;
var rawSaveSetting;

if (hasAsyncGM) {
	loadSetting = function () {
		return Promise.resolve().then(function () {
			return GM.getValue(SETTING_KEY);
		});
	};
	rawSaveSetting = function (value) {
		return GM.setValue(SETTING_KEY, value);
	};
}
else if (hasLegacyGM) {
	loadSetting = function () {
		return new Promise(function (resolve, reject) {
			try {
				resolve(GM_getValue(SETTING_KEY));
			}
			catch (e) {
				reject(e);
			}
		});
	};
	rawSaveSetting = function (value) {
		return GM_setValue(SETTING_KEY, value);
	};
}
else {
	loadSetting = function () {
		return new Promise(function (resolve, reject) {
			try {
				resolve(localStorage.getItem(SETTING_KEY));
			}
			catch (e) {
				reject(e);
			}
		});
	};
	rawSaveSetting = function (value) {
		localStorage.setItem(SETTING_KEY, value);
	};
}

saveSetting = function (value) {
	try {
		return Promise.resolve(rawSaveSetting(value)).catch(function (e) {
			console.error('[EHD] Failed to save setting.', e);
		});
	}
	catch (e) {
		console.error('[EHD] Failed to save setting.', e);
		return Promise.resolve();
	}
};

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
	alert('当前 Opera 不支持 E-Hentai 下载器，请升级到 Opera 15 或更高版本。');
	console.error('[EHD] Opera 12- (Presto) doesn\'t support E-Hentai Ultimate Downloader. UserAgent > ' + navigator.userAgent);
}

// Remove IE support
else if (navigator.userAgent.indexOf('Trident') >= 0) {
	alert('当前浏览器不支持 E-Hentai 下载器，请换用其他浏览器。');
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
	alert('当前 GreaseMonkey 不支持 E-Hentai 下载器。最低支持版本为 GreaseMonkey 3.2 beta 2，请先升级。');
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
var galleryMeta = null;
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

var requestFileSystem = window.requestFileSystem || window.webkitRequestFileSystem;
var ehDownloadFS = {
	fs: undefined,
	needFileSystem: false,
	initHandler: function(fs) {
		ehDownloadFS.fs = fs;
		console.log('[EHD] File System is opened! Name >', fs.name);
		ehDownloadFS.removeAllFiles(fs); // It's sure that user have downloaded or ignored temp archive
	},
	errorHandler: function(e) {
		var errorMsg = 'File System Request Error > ';
		errorMsg += e.name || 'Unknown Error';
		
		console.error('[EHD] ' + errorMsg, e.message);
		console.error(e);
	},
	saveAs: function(fs, forced){
		fs = fs || ehDownloadFS.fs;
		if (fs === undefined) return;
		fs.root.getFile(readGalleryMeta().gid + '.zip', {}, function (fileEntry) {
			var url = fileEntry.toURL();
			console.log('[EHD] File URL >', url);
			var a = document.createElement('a');
			a.setAttribute('href', url);
			a.setAttribute('download', fileName + (setting['save-as-cbz'] ? '.cbz' : '.zip'));
			a.click();
			pushDialog('\n\n没有开始下载或文件损坏？<a href="' + url + '" download="' + fileName + (setting['save-as-cbz'] ? '.cbz' : '.zip') + '" style="color: #ffffff; font-weight: bold;">点此下载</a>\n\n');
			if (!forced) {
				insertCloseButton();
				if (emptyAudio) {
					emptyAudio.pause();
				}
			}
		});
	},
	removeFile: function(fileName, fs, isEntry){
		fs = fs || ehDownloadFS.fs;
		if (fs === undefined) return;
		var removeFunction = function(fileEntry){
			if (fileEntry.isFile) fileEntry.remove(function(){
				console.log('[EHD] File', fileName, 'is removed.');
			});
			else if (fileEntry.isDirectory) fileEntry.removeRecursively(function() {
				console.log('[EHD] Directory', fileName, 'is removed.');
			});
		};
		if (isEntry) removeFunction(fileName);
		else fs.root.getFile(fileName, {create: false}, removeFunction);
	},
	removeAllFiles: function(fs){
		fs = fs || ehDownloadFS.fs;
		if (fs === undefined) return;
		console.log('[EHD] Request removing all files in File System.');
		var reader = fs.root.createReader();
		var readEntries = function(){
			reader.readEntries(function(entries){
				if (entries.length === 0) return;
				for (var i = 0; i < entries.length; i++) {
					ehDownloadFS.removeFile(entries[i], fs, true);
				}
				readEntries();
			}, ehDownloadFS.errorHandler);
		};
		readEntries();
	},
	initCheckerHandler: function(fs) {
		//ehDownloadFS.fs = fs;
		console.log('[EHD] File System is opened! Name >', fs.name);
		ehDownloadFS.removeFile(readGalleryMeta().gid + '.zip', fs);
		fs.root.getFile('config.txt', {create: false}, function(fileEntry){
			fileEntry.file(function(file){
				var fileReader = new FileReader();
				fileReader.onloadend = function() {
					var value = this.result;
					if (value === '' || value == null) return;
					var data = parseJson(value, null);
					if (!data) return;
					if (confirm('发现尚未保存的压缩包，要保存吗？\n\n文件名：' + data.fileName + '\n\n* 如果已经下载过，请点取消以删除缓存文件。')) {
						fileName = data.fileName;
						dirName = data.dirName;
						ehDownloadFS.storeTempArchive(data, fs);
					}
					else {
						ehDownloadFS.removeAllFiles(fs);
					}
				};
				fileReader.readAsText(file);
			});
		});
	},
	storeTempArchive: function(data, fs){
		fs = fs || ehDownloadFS.fs;
		if (fs === undefined) return;
		fs.root.getDirectory('raw', {}, function(fileEntry){
			fileEntry.createReader().readEntries(function(entries){
				if (entries.length === 0) return;
				var index = 0;
				var fileReader = new FileReader();
				zip = new JSZip();
				ehDownloadDialog.style.display = 'block';
				ehDownloadDialog.innerHTML = '';
				pushDialog('正在准备……');
				fileReader.onloadend = function() {
					(data.dirName && !ehDownloadRegex.slashOnly.test(data.dirName) ? zip.folder(data.dirName) : zip).file(entries[index].name, this.result);
					index++;
					if (index < entries.length) addFile();
					else {
						ehDownloadFS.removeAllFiles();
						setTimeout(generateZip, 3000, true, fs); // wait for removing all files
					}
				};
				var addFile = function(){
					console.log('[EHD] TempArchiveFileIndex >', index, '| TempArchiveFileName >', entries[index].name, '| TempArchiveFilePath >', entries[index].fullPath, '| TempArchiveFileLength >', entries.length);
					pushDialog('\n' + (index + 1) + '/' + entries.length);
					fs.root.getFile(entries[index].fullPath, {create: false}, function(fileEntry){
						fileEntry.file(function(file){
							fileReader.readAsArrayBuffer(file);
						});
					});
				};
				addFile();
			}, ehDownloadFS.errorHandler);
		}, ehDownloadFS.errorHandler);
	}
};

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

		if (localStorage.getItem('ehd-image-limits-g.e-hentai.org')) {
			localStorage.removeItem('ehd-image-limits-g.e-hentai.org');
		}
		// remove config of get image limits from r.e-hentai.org
		if (migrated.legacy.imageLimitsBoth) {
			saveSetting(JSON.stringify(setting));
		}
		if (localStorage.getItem('ehd-image-limits-r.e-hentai.org')) {
			localStorage.removeItem('ehd-image-limits-r.e-hentai.org');
		}

		console.log('[EHD] E-Hentai Ultimate Downloader Setting >', res, '-->', JSON.stringify(setting));

		// disable single-thread download
		if (migrated.legacy.singleThread) {
			alert('单线程下载已不可用，相关代码过旧，难以继续维护新功能。\n\n如果仍需要该功能，请回退到最后支持的版本 1.17.4。\n\n获取地址：\n- GitHub: https://github.com/ccloli/E-Hentai-Downloader/releases\n- GreasyFork: https://greasyfork.org/scripts/10379-e-hentai-downloader/versions（需登录并开启成人内容）\n- SleazyFork: https://sleazyfork.org/scripts/10379-e-hentai-downloader/versions');
			saveSetting(JSON.stringify(setting));
		}

		if (setting['patch-tm-serialized-gm-xhr']) {
			serializedRequestPatched = patchTMSerializedGMXhr();
		}

		if (setting['recheck-file-name']) toggleFilenameConfirmInput();
		initVisibilityListener();
		applySetting(true);

		// Forced request File System to check if have temp archive
		if (setting['store-in-fs'] && requestFileSystem) {
			requestFileSystem(window.TEMPORARY, 1024 * 1024 * 1024, ehDownloadFS.initCheckerHandler, ehDownloadFS.errorHandler);
		}

		// if (setting['actions-sticky'] !== false) {
		// 	ehDownloadBox.classList.add('ehD-box-sticky');
		// }
	}).catch(function (e) {
		console.error('[EHD] Failed to load setting, fallback to default.', e);
		setting = normalizeSetting({});
		applySetting(true);
	});
}

function applySetting(forceResolution) {
	needNumberImages = !!setting['number-images'];
	needTitleStatus = setting['status-in-title'] === 'always';
	ehDownloadPauseBtn.textContent = isPausing ? '继续' : (setting['force-pause']
		? '暂停（正在下载的图片会被中断）'
		: '暂停（正在下载的图片会继续完成）');
	var numberInput = ehDownloadNumberInput.querySelector('input');
	if (numberInput) numberInput.checked = needNumberImages;
	if (setting['hide-image-limits']) {
		stopLimitsPolling();
	}
	else {
		getResolutionSetting(forceResolution);
		startLimitsPolling();
	}
	if (setting['hide-estimated-cost']) {
		hideCost();
	}
	else {
		try {
			showPreCalcCost();
		}
		catch (e) { }
	}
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



function getPostedTime() {
	return (document.documentElement.innerHTML.match(ehDownloadRegex.postedTime) || [])[1];
}

function isRecentGallery() {
	return isRecentGalleryAt(getPostedTime(), Date.now());
}

function isAncientGallery() {
	return isAncientGalleryAt(getPostedTime(), Date.now());
}

function isDonator() {
	return Object.keys(localStorage).filter(function (elem) {
		return elem.indexOf('ehd-image-limits-') === 0;
	}).some(function(elem) {
		try {
			var curData = JSON.parse(localStorage.getItem(elem));
			return curData.donatorPower;
		} catch (err) {
			console.error(err);
			return 0;
		}
	});
}

function isMPVAvailable() {
	var curData = readJson('ehd-resolution', { timestamp: 0 });
	return !!curData.mpvAvailable;
}

function isGPRequired() {
	return (
		(
			isInPeakHours() && !isRecentGallery() && !isDonator()
		) || (
			isAncientGallery() && isDonator() < 1
		)
	);
}

function createBlob(abdata, config) {
	try { // to detect if blob generates successfully
		return new Blob(abdata, config);
	}
	catch (error) {
		pushDialog('生成 Blob 对象时出错。');
		console.error('[EHD] An error occurred when generating Blob object. Error Name >', error.name, '| Error Message >', error.message);
		if (confirm('生成 Blob 对象时出错。\n\n错误名称：' + error.name + '\n错误信息：' + error.message + '\n\n是否重试？')) return createBlob(abdata, config);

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

function readGalleryMeta() {
	if (galleryMeta) return galleryMeta;
	var pathMatch = (location.pathname || '').match(/\/g\/(\d+)\/([0-9a-f]+)/i) || [];
	var hasDocument = typeof document !== 'undefined' && document;
	var cookieText = (hasDocument && document.cookie) || '';
	var cookieMatch = cookieText.match(/(?:^|;\s*)ipb_member_id=(\d+)/);
	var apiuid = cookieMatch ? Number(cookieMatch[1]) : -1;
	var loggedIn = apiuid !== -1;
	if (!loggedIn && hasDocument && typeof document.getElementById === 'function') {
		var nav = document.getElementById('nb');
		if (nav) {
			var navText = nav.textContent || '';
			if (navText.indexOf('Settings') >= 0 || navText.indexOf('Logout') >= 0 ||
				(typeof nav.querySelector === 'function' && nav.querySelector('a[href*="uconfig.php"]'))) {
				loggedIn = true;
			}
		}
	}
	var ratingEl = (hasDocument && typeof document.getElementById === 'function')
		? document.getElementById('rating_label')
		: null;
	var averageRating = ratingEl ? (ratingEl.textContent.match(/[\d.]+/) || [''])[0] : '';
	galleryMeta = {
		gid: pathMatch[1] || '',
		token: pathMatch[2] || '',
		apiuid: apiuid,
		loggedIn: loggedIn,
		averageRating: averageRating
	};
	return galleryMeta;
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
	if (!zip) return;
	zip.file(/.*/).forEach(function (elem) {
		zip.remove(elem.name);
	});
}

function releaseResponse(res) {
	if (!res) return;
	for (var key in res) {
		try { delete res[key]; } catch (e) {}
	}
}

function generateZip(isFromFS, fs, isRetry, forced){
	isSaving = true;

	// remove pause button
	if (!forced && ehDownloadDialog.contains(ehDownloadPauseBtn)) {
		ehDownloadDialog.removeChild(ehDownloadPauseBtn);
		fetchThread.length = 0;
	}

	if (!isFromFS && !isRetry) {
		if ((setting['save-info-list'] || []).indexOf('page-links') >= 0) {
			imageList.forEach(function(elem){
				// Image URL may useless, see https://github.com/ccloli/E-Hentai-Downloader/issues/6
				infoStr += '\n\n页面 ' + elem['realIndex'] + '：' + elem['pageURL'] + '\n图片 ' + elem['realIndex'] + '：' + elem['imageName'] /*+ '\nImage URL: ' + elem['imageURL']*/;
			});
		}
		pushDialog('\n下载完成时间：' + new Date() + '\n');
		infoStr += '\n\n下载时间：' + new Date() + '\n\n由 E-Hentai Ultimate Downloader 生成。https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader（基于 ccloli/E-Hentai-Downloader）';

		if (setting['save-info'] === 'file' || !setting['save-info']) {
			var infoTarget = dirName && !ehDownloadRegex.slashOnly.test(dirName) ? zip.folder(dirName) : zip;
			infoTarget.file('info.txt', infoStr.replace(/\n/gi, '\r\n'));
		}
	}

	pushDialog('\n\n正在生成 Zip 文件...\n');

	fs = fs || ehDownloadFS.fs;

	var progress = document.createElement('progress');
	var curFile = document.createElement('div');
	progress.className = 'ehD-pt-gen-progress';
	curFile.className = 'ehD-pt-gen-filename';
	curFile.textContent = ' ';
	ehDownloadDialog.appendChild(progress);
	ehDownloadDialog.appendChild(curFile);
	ehDownloadDialog.scrollTop = ehDownloadDialog.scrollHeight;

	var saveToFileSystem = function(abData) {
		curFile.textContent = ' ';

		var fsErrorHandler = function(error) {
			ehDownloadFS.errorHandler(error);
			ehDownloadFS.removeAllFiles();

			if (confirm('将文件写入 FileSystem 时出错。\n' +
						'错误名称：' + (error.name || '未知错误') + '\n' +
						'错误信息：' + error.message + '\n\n' +
						'点「确定」再次尝试 FileSystem，点「取消」改用 Blob。\n' +
						'* 如果提示磁盘空间不足，请清理 Chrome 安装盘（Windows 上通常是 C:）上的文件')) {
				saveToFileSystem(abData);
			}
			else {
				ehDownloadFS.needFileSystem = false;
				saveToBlob(abData);
			}
		};

		var fs = fs || ehDownloadFS.fs;
		pushDialog('\n\n正在切片并将 Zip 写入 FileSystem...');
		var data = abData;
		var dataIndex = 0;
		var dataLength = data.byteLength;
		var loopWrite = function(fileEntry){
			fileEntry.createWriter(function(fileWriter){
				//fileWriter.seek(fileWriter.length);
				dataIndex = fileWriter.length;
				if (dataIndex >= dataLength) {
					data = undefined;
					abData = undefined;
					return setTimeout(function(){
						ehDownloadFS.saveAs(isFromFS ? fs : undefined, forced);
						isSaving = false;
					}, 1500);
				}
				fileWriter.seek(dataIndex);
				var dataLastIndex = dataIndex + 1024 * 1024 * 10;
				// I tried setting it as 100MB but some parts were still gone, so I have to make it smaller.
				console.log('[EHD] DataIndex >', dataIndex, '| DataLastIndex >', dataLastIndex, '| FileWriterLength >', fileWriter.length, '| DataLength >', dataLength);
				pushDialog('\n' + dataIndex + '-' + dataLastIndex + '/' + dataLength);
				var blob = createBlob([data.slice(dataIndex, dataLastIndex)], {type: 'application/zip'});
				fileWriter.write(blob);
				blob = null;
				setTimeout(loopWrite, 100, fileEntry);
			}, fsErrorHandler);
		};
		
		fs.root.getFile(readGalleryMeta().gid + '.zip', {create: true}, function(fileEntry){
			if (fileEntry.isFile) fileEntry.remove(function(){
				console.log('[EHD] File', fileName, 'is removed.');
			}, fsErrorHandler);
			else if (fileEntry.isDirectory) fileEntry.removeRecursively(function() {
				console.log('[EHD] Directory', fileName, 'is removed.');
			}, fsErrorHandler);
			
			fs.root.getFile(readGalleryMeta().gid + '.zip', {create: true}, loopWrite, fsErrorHandler);
		}, fsErrorHandler);
	};

	var saveToBlob = function(abData){
		curFile.textContent = '正在生成 Blob 对象...';
		var save = function() {
			// rebuild blob object if "File is not exist" occured
			var blob = createBlob([abData], {type: setting['save-as-cbz'] ? 'application/vnd.comicbook+zip' : 'application/zip'});
			saveAs(blob, fileName + (setting['save-as-cbz'] ? '.cbz' : '.zip'));

			setTimeout(function(){
				blob = null;
			}, 10e3); // 10s to fixed Chrome delay downloads
		}
		save();

		var redownloadBtn = document.createElement('button');
		redownloadBtn.textContent = '没有开始下载？点此重新下载';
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
		pushDialog('将 Zip 生成为 ArrayBuffer 时出错。');
		console.error('[EHD] An error occurred when generating Zip file as ArrayBuffer.');
		console.error(error);
		if (confirm('将 Zip 生成为 ArrayBuffer 时出错。是否重试？')) return generateZip(isFromFS, fs, 1, forced);

		var fsErrorHandler = function(error) {
			ehDownloadFS.errorHandler(error);
			ehDownloadFS.removeAllFiles();

			if (confirm('将文件写入 FileSystem 时出错。\n' +
						'错误名称：' + (error.name || '未知错误') + '\n' +
						'错误信息：' + error.message + '\n\n' +
						'点「确定」重试，点「取消」停止（已下载文件会被删除）。\n' +
						'* 如果提示磁盘空间不足，请清理 Chrome 安装盘（Windows 上通常是 C:）上的文件')) {
				generateZip(isFromFS, fs, isRetry, forced);
			}
			else {
				isSaving = false;
				insertCloseButton();
			}
		};

		if (isFromFS || ehDownloadFS.needFileSystem) {
			// if enabled file system, then store all files into file system
			pushDialog('正在将文件写入 File System...');
			var files = zip.file(/.*/);
			var fileIndex = 0;
			var filesLength = files.length;
			var initFS = function(r){
				fs = r;
				fs.root.getDirectory('raw', {create: true}, loopWrite, fsErrorHandler);
			};
			var loopWrite = function(){
				fs.root.getFile('raw/' + files[fileIndex]['name'], {create: true}, function(fileEntry){
					fileEntry.createWriter(function(fileWriter){
						console.log('[EHD] FileIndex >', fileIndex, '| FilesLength >', filesLength);
						var blob = createBlob([files[fileIndex].asArrayBuffer()], {type: 'application/octet-stream'});
						fileWriter.write(blob);
						blob = null;
						fileIndex++; // some files may still gone in this way, I have no good way to solve it
						if (fileIndex < filesLength) setTimeout(loopWrite, 100);
						else {
							fs.root.getFile('config.txt', {create: true}, function(fileEntry){
								fileEntry.createWriter(function(fileWriter){
									var t = JSON.stringify({fileName: fileName, dirName: dirName});
									var blob = createBlob([t], {type: 'text/plain'});
									fileWriter.write(blob);
									blob = null;
									pushDialog('成功！\n请关闭此标签页并打开新标签页再下载。\n如果仍然无法下载，可使用 <a href="https://chrome.google.com/webstore/detail/nhnjmpbdkieehidddbaeajffijockaea" target="_blank">HTML5 FileSystem Explorer</a> 保存文件。');

									clearZip();
									zip = undefined;
									isSaving = false;
								});
							});
						}
					}, fsErrorHandler);
				}, fsErrorHandler);
			};
			requestFileSystem(window.TEMPORARY, 1024 * 1024 * 1024 * 1024, initFS, fsErrorHandler);
		}
		else {
			isSaving = false;
			insertCloseButton();
		}
	}

	try {
		var lastMetaTime = 0;
		var generateConfig = {
			type: 'arraybuffer',
			compression: setting['compression-level'] ? 'DEFLATE' : 'STORE',
			compressionOptions: {
				level: Math.min(Math.max(Number(setting['compression-level']) || 0, 1), 9)
			},
			streamFiles: setting['file-descriptor'] ? true : false,
			comment: setting['save-info'] === 'comment' ? infoStr.replace(/\n/gi, '\r\n') : undefined
		};
		var onProgress = function (meta) {
			// meta update function will be called nearly every 1ms, for performance, update every 300ms
			// anyway it's still too fast so that you may still cannot see the update
			var thisMetaTime = Date.now();
			if (thisMetaTime - lastMetaTime < 300) {
				return;
			}
			lastMetaTime = thisMetaTime;
			progress.value = meta.percent / 100;
			curFile.textContent = meta.currentFile || '正在计算额外数据...';
		};

		var defaultHandle = function() {
			// build arraybuffer object to detect if it generates successfully
			zip.generateAsync(generateConfig, onProgress).then(function (abData) {
				progress.value = 1;

				if (isFromFS || ehDownloadFS.needFileSystem) { // using filesystem to save file is needed
					saveToFileSystem(abData);
				}
				else { // or just using blob
					saveToBlob(abData);
				}

				if (!forced) {
					if (emptyAudio) {
						emptyAudio.pause();
					}
					clearZip();
				}
				abData = undefined;
			}).catch(errorHandler);
		};

		var streamHandle = function () {
			var stream = zip.generateInternalStream(generateConfig, onProgress);
			var fs = fs || ehDownloadFS.fs;
			var writer;

			var fsErrorHandler = function (err) {
				console.error('[EHD] An error occurred when generating Zip file as stream, fallback to default generate.');
				console.error(err);
				pushDialog('以流方式生成 Zip 时出错，已改用默认方式。');
				stream.pause();
				defaultHandle();
			};

			var chunk = [];
			var done = false;
			stream.on('data', function (data, meta) {
				if (!writer) {
					throw new Error('FileWriter is not usable.');
				}

				onProgress(meta);
				chunk.push(data);
			}).on('end', function () {
				progress.value = 1;

				if (!forced) {
					if (emptyAudio) {
						emptyAudio.pause();
					}
					clearZip();
				}
				done = true;
			}).on('error', fsErrorHandler);

			fs.root.getFile(readGalleryMeta().gid + '.zip', { create: true }, function (fileEntry) {
				if (fileEntry.isFile) fileEntry.remove(function () {
					console.log('[EHD] File', fileName, 'is removed.');
				}, fsErrorHandler);
				else if (fileEntry.isDirectory) fileEntry.removeRecursively(function () {
					console.log('[EHD] Directory', fileName, 'is removed.');
				}, fsErrorHandler);

				fs.root.getFile(readGalleryMeta().gid + '.zip', { create: true }, function (entry) {
					entry.createWriter(function (fileWriter) {
						writer = fileWriter;
						writer.onwriteend = function () {
							if (done && !chunk.length) {
								setTimeout(function () {
									ehDownloadFS.saveAs(isFromFS ? fs : undefined, forced);
									isSaving = false;
								}, 0);
								return;
							}
							var blob = createBlob(chunk, { type: 'application/zip' });
							writer.write(blob);
							blob = null;
							chunk = [];
						};
						writer.onerror = fsErrorHandler;
						if (stream) {
							stream.resume();
							setTimeout(function () {
								writer.write(new Blob(chunk, { type: 'application/zip' }));
							}, 0);
						}
					});
				}, fsErrorHandler);
			}, fsErrorHandler);
		}

		if (isFromFS || ehDownloadFS.needFileSystem) {
			streamHandle();
			return;
		}
		defaultHandle();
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
	ehDownloadStatus.textContent = '总计：' + totalCount + ' | 下载中：' + fetchCount + ' | 成功：' + downloadedCount + ' | 失败：' + failedCount;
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
	var target = dirName && !ehDownloadRegex.slashOnly.test(dirName) ? zip.folder(dirName) : zip;

	for (var j = 0; j < imageData.length; j++) {
		if (imageData[j] != null && imageData[j] !== 'Fetching') {
			target.file(imageList[j]['imageName'], imageData[j]);
			if (!forced) imageData[j] = null;
		}
	}
	generateZip(false, undefined, false, forced);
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
			if (setting['number-auto-retry'] || confirm('部分图片下载失败，是否重试？')) {
				retryAllFailed();
			}
			else {
				var failedPages = [];
				for (i = 0; i < imageData.length; i++) {
					if (imageData[i] == null || imageData[i] === 'Fetching') {
						failedPages.push(i + 1);
					}
				}
				pushDialog('\n获取图片失败。\n失败页：' + failedPages.join(',') + '\n');
				if (setting['auto-download-cancel'] || confirm('获取图片失败，请稍后再试。\n\n是否保存已下载的图片？')) {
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
		var target = dirName && !ehDownloadRegex.slashOnly.test(dirName) ? zip.folder(dirName) : zip;
		for (var j = 0; j < totalCount; j++) {
			target.file(imageList[j]['imageName'], imageData[j]);
			imageData[j] = null;
		}
		generateZip();
		isDownloading = false;

		loadImageLimits(true);
	}
}

// Updated on 1.19: Now the index argument is the page's number - 1 (original is page's number)
function fetchOriginalImage(index, nodeList) {
	// GM_xhr 于 GreaseMonkey 2.3 / 2.4 中开始支持 responseType 以获取返回类型为 ArrayBuffer 的请求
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
					<span class="ehD-pt-status-text">等待中...</span>\
					<span class="ehD-pt-abort">强制中止</span>\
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
				status: '成功！',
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
				status: '成功！',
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
			status: '失败！(速度过低)',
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

	if (setting['pass-cookies']) {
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
			var t = new Date().getTime();
			var elapsed = t - speedInfo.lastTimestamp;
			var speedText;
			var speedKBs = res.lengthComputable && elapsed > 0
				? (res.loaded - speedInfo.lastProgress) / elapsed / 1.024
				: null;

			if (elapsed >= 1000 || speedInfo.lastProgress === 0) {
				speedText = speedKBs !== null ? speedKBs.toFixed(2) + ' KB/s' : '';
				speedInfo.lastProgress = res.loaded;
				speedInfo.lastTimestamp = t;
			}

			updateProgress(nodeList, {
				name: '#' + imageList[index]['realIndex'] + ': ' + imageList[index]['imageName'],
				progress: res.lengthComputable ? res.loaded / (res.total || 1) : '',
				progressText: speedText,
				class: '',
				status: retryCount[index] === 0 ? '下载中...' : '重试中 (' + retryCount[index] + '/' + setting['retry-count'] + ') ...'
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
						status: '失败！(空响应)',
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
							status: '失败！(错误 403)',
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
							status: '失败！(错误 403)',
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
						status: '失败！(额度/GP 不足)',
						progress: '0',
						progressText: '',
						class: 'ehD-pt-failed'
					});

					releaseResponse(res);

					failedCount++;
					fetchCount--;
					updateTotalStatus();

					if (isPausing) return;

					pushDialog('已超出图片浏览额度，或需要 GP 才能下载。\n');
					isPausing = true;
					updateTotalStatus();
					if (emptyAudio) {
						emptyAudio.pause();
					}

					if (ehDownloadDialog.contains(ehDownloadPauseBtn)) {
						ehDownloadDialog.removeChild(ehDownloadPauseBtn);
					}

					if (confirm('暂时达到了可浏览图片数量上限。\n\
额度不足、处于高峰时段，或画廊上传时间过久时，下载原图需要 GP，但当前 GP 不足以增加额度。\n\n\
增加浏览额度的方法：\n\
- 未登录时先登录以获得额度。\n\
- 运行 Hentai@Home，用获得的积分提高额度。\n\
- 过几小时额度会缓慢恢复（默认每分钟 3 点）。\n\
- 可用 GP 或 Credits 重置额度。\n\n\
获得 GP 的方法：\n\
- 上传画廊，通过访问量和官方压缩包下载获得 GP。\n\
- 运行 Hentai@Home，通过命中获得 GP。\n\
- 上传种子。\n\
- 写评论并获得他人投票。\n\
- 用 Credits、Hath 兑换，或捐赠。\n\
- 等待额度恢复或高峰时段结束。\n\n\
若要立即用 GP/Credits 重置额度或兑换 GP，请选「确定」并在打开的窗口中操作；若想稍等额度恢复后再继续，请选「取消」。')) {
						window.open('https://e-hentai.org/home.php');
					}

					var resetButton = document.createElement('a');
					resetButton.innerHTML = '<button>重置额度</button>';
					resetButton.setAttribute('href', 'https://e-hentai.org/home.php');
					resetButton.setAttribute('target', '_blank');
					ehDownloadDialog.appendChild(resetButton);

					var continueButton = document.createElement('button');
					continueButton.innerHTML = '继续下载';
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
					cancelButton.innerHTML = '取消下载';
					cancelButton.addEventListener('click', function(){
						ehDownloadDialog.removeChild(resetButton);
						ehDownloadDialog.removeChild(continueButton);
						ehDownloadDialog.removeChild(cancelButton);

						isPausing = false;
						isDownloading = false;
						abortAllRequests();
						if (setting['auto-download-cancel'] || confirm('已超出图片浏览额度。是否保存已下载的图片？')) {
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
						status: '失败！(IP 被封)',
						progress: '0',
						progressText: '',
						class: 'ehD-pt-failed'
					});

					releaseResponse(res);

					failedCount++;
					fetchCount--;
					updateTotalStatus();

					if (isPausing) return;

					pushDialog('你的 IP 已被暂时封禁。\n');
					isPausing = true;
					updateTotalStatus();
					if (emptyAudio) {
						emptyAudio.pause();
					}

					if (ehDownloadDialog.contains(ehDownloadPauseBtn)) {
						ehDownloadDialog.removeChild(ehDownloadPauseBtn);
					}

					var expiredTime = classification.expires;

					alert('你的 IP 已被暂时封禁。\n\n\
						请确认下载设置没有过快。如果规则已经比较保守，请检查电脑是否中毒，或是否与他人共用 IP。\n\
						如果可以更换 IP（例如使用代理）或等到解封后再继续下载；也可以取消下载并保存已下好的图片。\n\n' + 
						(expiredTime ? '\n' + expiredTime[0] : '')
					);

					continueButton = document.createElement('button');
					continueButton.innerHTML = '继续下载';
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
					cancelButton.innerHTML = '取消下载';
					cancelButton.addEventListener('click', function () {
						ehDownloadDialog.removeChild(continueButton);
						ehDownloadDialog.removeChild(cancelButton);

						isPausing = false;
						isDownloading = false;
						abortAllRequests();
						if (setting['auto-download-cancel'] || confirm('是否保存已下载的图片？')) {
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
						status: '失败！(账号已停用)',
						progress: '0',
						progressText: '',
						class: 'ehD-pt-failed'
					});

					releaseResponse(res);
					
					if (setting['force-resized'] || confirm('你的账号已被停用。\n\n\
						E-Hentai 已停用该账号，可在论坛查看解封时间。此时无法访问任何用户相关页面，也无法下载原图。\n\
						仍可下载缩放图，是否改为下载缩放图？')) {
						setting['force-resized'] = true;
						getPageData(index);
						return;
					}

					isDownloading = false;
					abortAllRequests();
					if (setting['auto-download-cancel'] || confirm('是否保存已下载的图片？')) {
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
						status: '失败！(状态 ' + res.status + ')',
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
						status: '失败！(MIME 错误)',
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
							status: '校验中...',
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
									status: '失败！(校验不匹配)',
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
								status: '成功！',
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
								status: '失败！(校验出错)',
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
					status: '成功！',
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
					status: '失败！(未知错误)',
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
				status: '失败！(网络错误)',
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
				status: '失败！(超时)',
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
	exitButton.textContent = '关闭';
	exitButton.onclick = function(){
		ehDownloadDialog.removeChild(exitButton);
		ehDownloadDialog.style.display = 'none';
		clearZip();
		exitButton.onclick = null;
		if (handle) {
			handle();
		}
		if (ehDownloadFS.needFileSystem) ehDownloadFS.removeFile(readGalleryMeta().gid + '.zip');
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
			pushDialog('失败！正在重试... ');
			retryCount++;
			xhr.open('GET', mpvURL);
			xhr.timeout = 30000;
			xhr.send();
		}
		else {
			pushDialog('失败！\n' + failMessage);
			isDownloading = false;
			if (showAlert) alert(failMessage);
		}
	};
	xhr.onload = function () {
		if (!isDownloading) return;
		var responseText = xhr.responseText;
		if (xhr.status !== 200 || !responseText) {
			retryOrFail('获取画廊页面链接失败，请稍后再试。', true);
			return;
		}

		var parsedMpv = parseMpvResponse(responseText);
		if (parsedMpv.jsonError) {
			console.warn('[EHD] Failed to parse MPV response as JSON, fallback to regex.', parsedMpv.jsonError);
		}
		if (parsedMpv.error) {
			console.error('[EHD] Response content is incorrect!');
			retryOrFail('无法从响应内容中解析页面链接。', false);
			return;
		}
		var list = parsedMpv.list;

		list.forEach(function (elem, index) {
			var curURL = location.origin + '/s/' + elem.k + '/' + meta.gid + '-' + (index + 1);
			pageURLsList.push(curURL);
		});
		pushDialog('成功！');


		// copied from getAllPagesURL(), THAT's UGLY!!!
		// so when will 2.0 comes out /_\
		getAllPagesURLFin = true;
		var wrongPages = pagesRange.filter(function (elem) { return elem > pageURLsList.length; });
		if (wrongPages.length !== 0) {
			pagesRange = pagesRange.filter(function (elem) { return elem <= pageURLsList.length; });
			pushDialog('\n第 ' + wrongPages.join(', ') + ' 页不存在，将被忽略。\n');
			if (pagesRange.length === 0) {
				pushDialog('没有匹配指定页码范围的页面，已停止下载。');
				alert('没有匹配指定页码范围的页面，已停止下载。');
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
		retryOrFail('获取画廊页面链接失败，请稍后再试。', true);
	};
	xhr.open('GET', mpvURL);
	xhr.timeout = 30000;
	xhr.send();
	pushDialog('正在从 MPV 获取画廊页面链接...');
}


function parsePagesRangeInput() {
	var input = ehDownloadRange.querySelector('input');
	var text = input ? input.value : '';
	var result = parsePagesRange(text, getFileSizeAndLength().page);
	if (String(text || '').replace(/，/g, ',').trim()) {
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
			pushDialog('可使用 MPV，改为通过 MPV 获取全部页面。\n');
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
				pushDialog('失败！正在重试... ');
				retryCount++;
				xhr.open('GET', location.origin + location.pathname + '?p=' + curPage);
				xhr.timeout = 30000;
				xhr.send();
			}
			else {
				pushDialog('失败！\n' + failMessage);
				isDownloading = false;
				if (showAlert) alert(failMessage);
			}
		};
		xhr.onload = function(){
			if (!isDownloading) return;
			var responseText = xhr.responseText;
			if (xhr.status !== 200 || !responseText) {
				retryOrFail('获取画廊页面链接失败，请稍后再试。', true);
				return;
			}

			var gdtStart = responseText.indexOf('<div id="gdt"');
			if (gdtStart < 0) {
				console.error('[EHD] Response content is incorrect!');
				retryOrFail('无法从响应内容中解析页面链接。', false);
				return;
			}
			var gdtEnd = responseText.indexOf('<div class="gtb"', gdtStart);
			var gdtHtml = responseText.slice(gdtStart, gdtEnd >= 0 ? gdtEnd : undefined);
			var pagesURL = gdtHtml.match(ehDownloadRegex.pagesURL);
			if (!pagesURL) {
				console.error('[EHD] Response content is incorrect!');
				retryOrFail('无法从响应内容中解析页面链接。', false);
				return;
			}

			if (pagesURL[0].indexOf('/mpv/') >= 0) {
				console.log('[EHD] Page 1 URL > ' + pagesURL[0] + ' , use MPV fetch');
				pushDialog('页面链接为 MPV 地址\n');

				getPagesURLFromMPV();
				return;
			}

			for (var i = 0; i < pagesURL.length; i++) {
				pageURLsList.push(replaceHTMLEntites(pagesURL[i].split('"')[1]));
			}
			pushDialog('成功！');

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
					pushDialog('\n第 ' + wrongPages.join(', ') + ' 页不存在，将被忽略。\n');
					if (pagesRange.length === 0) {
						pushDialog('没有匹配指定页码范围的页面，已停止下载。');
						alert('没有匹配指定页码范围的页面，已停止下载。');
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
				pushDialog('\n正在获取画廊页面链接 (' + (curPage + 1) + '/' + pagesLength + ') ... ');
			}
		};
		xhr.ontimeout = xhr.onerror = function(){
			if (!isDownloading) return;
			retryOrFail('获取画廊页面链接失败，请稍后再试。', true);
		};
		xhr.open('GET', location.origin + location.pathname + '?p=' + curPage);
		xhr.timeout = 30000;
		xhr.send();
		pushDialog('\n正在获取画廊页面链接 (' + (curPage + 1) + '/' + (pagesLength || '?') + ') ... ');
	}
	else {
		var wrongPages = pagesRange.filter(function(elem){ return elem > pageURLsList.length; });
		if (wrongPages.length !== 0) {
			pagesRange = pagesRange.filter(function(elem){ return elem <= pageURLsList.length; });
			pushDialog('\n第 ' + wrongPages.join(', ') + ' 页不存在，将被忽略。\n');
			if (pagesRange.length === 0) {
				pushDialog('没有匹配指定页码范围的页面，已停止下载。');
				alert('没有匹配指定页码范围的页面，已停止下载。');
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

function initEHDownload(pages) {
	if (pages === undefined) {
		var range = parsePagesRangeInput();
		if (range.error) {
			alert(range.error);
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

	if (setting['recheck-file-name']) {
		var dirNameNode = document.querySelector('.ehD-box-extend-dirname');
		var fileNameNode = document.querySelector('.ehD-box-extend-filename');

		if (dirNameNode && dirNameNode.value) {
			dirName = getSafeName(dirNameNode.value, true);
		}
		else {
			dirName = getReplacedName(!setting['dir-name'] ? '{gid}_{token}' : setting['dir-name']);
		}

		if (fileNameNode && fileNameNode.value) {
			fileName = getSafeName(fileNameNode.value);
		}
		else {
			fileName = getReplacedName(!setting['file-name'] ? '{title}' : setting['file-name']);
		}
	}
	else {
		dirName = getReplacedName(!setting['dir-name'] ? '{gid}_{token}' : setting['dir-name']);
		fileName = getReplacedName(!setting['file-name'] ? '{title}' : setting['file-name']);
	}

	if (dirName.trim() === '/') dirName = '';
	needNumberImages = ehDownloadNumberInput.querySelector('input').checked;

	var fileSizeInfo = getFileSizeAndLength();
	var requiredBytes = Math.ceil(fileSizeInfo.size + 100 * 1024);
	var requiredMBs = fileSizeInfo.sizeMB + 0.1;

	var fsErrorHandler = function (error) {
		ehDownloadFS.errorHandler(error);

		// roll back and use Blob to handle file
		ehDownloadFS.needFileSystem = false;
		alert('请求 FileSystem 时出错。\n' +
			'错误名称：' + (error.name || '未知错误') + '\n' +
			'错误信息：' + error.message + '\n\n' +
			'已回退为使用 Blob 处理文件。');
	};

	if ((!isTor && !setting['store-in-fs'] && !setting['never-warn-large-gallery'] && requiredMBs >= 300) && !confirm('这个压缩包体积较大（按原图估算），建议换一种方式下载。\n\n浏览器允许的大致上限：Chrome 56 及更早 500MB | Chrome 57+ 2 GB | Firefox 约 800 MB（取决于内存）\n\n请同时注意系统可用内存，生成 ZIP 时可能占用大约两倍压缩包大小的内存。\n\n* 若继续，内存不足时可能出现「Failed - No File」或「内存不足」，导致无法保存。\n\n* 若使用 Chrome，可在设置中启用「使用 File System 处理大型 Zip」。\n\n* 也可设置页码范围分段下载。若已启用页码范围，可忽略本提示。\n\n确定继续下载？')) return;
	else if (setting['store-in-fs'] && requestFileSystem && requiredMBs >= setting['fs-size']) {
		ehDownloadFS.needFileSystem = true;
		console.log('[EHD] Required File System Space >', requiredBytes);

		// Chrome can use about 10% of free space of disk where Chrome User Data stored in as TEMPORARY File System Storage.
		if (navigator.webkitTemporaryStorage) { // if support navigator.webkitTemporaryStorage to check usable space
			// use `queryUsageAndQuota` instead of `requestQuota` to check storage space, 
			// because `requestQuota` is incorrect when harddisk is full, says have about 5GB storage
			navigator.webkitTemporaryStorage.queryUsageAndQuota(function (usage, quota) {
				console.log('[EHD] Free TEMPORARY File System Space >', quota - usage);
				if (quota - usage < requiredBytes) {
					console.log('[EHD] Free TEMPORARY File System Space is not enough.');

					// free space is not enough, then use persistent space
					// in fact, free space of persisent file storage is always 10GiB, even free disk space is not enough
					navigator.webkitPersistentStorage.queryUsageAndQuota(function (usage, quota) {
						console.log('[EHD] Free PERSISTENT File System Space >', quota - usage);
						if (quota - usage < requiredBytes) {
							// roll back and use Blob to handle file
							ehDownloadFS.needFileSystem = false;
							alert('Chrome 用户数据所在磁盘（默认是系统盘，Windows 上通常是 C:）空间不足，请先删除一些文件。\n\n还需要超过 ' + (requiredBytes - (quota - usage)) + ' 字节。\n\n已回退为使用 Blob 处理文件。');
						}
						else {
							pushDialog('\n<strong>如果浏览器询问是否允许存储大文件，请允许。</strong>\n');
							requestFileSystem(window.PERSISTENT, requiredBytes, ehDownloadFS.initHandler, fsErrorHandler);
						}
					}, fsErrorHandler);
				}
				else requestFileSystem(window.TEMPORARY, requiredBytes, ehDownloadFS.initHandler, fsErrorHandler);
			}, fsErrorHandler);
		}
		else requestFileSystem(window.TEMPORARY, requiredBytes, ehDownloadFS.initHandler, fsErrorHandler);
	}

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
		infoLines.push('分类：' + escapeHTML(textOf('#gdc .cs').trim()) + '\n' +
				   '上传者：' + escapeHTML(replaceHTMLEntites(textOf('#gdn'))) + '\n');
		var metaNodes = document.querySelectorAll('#gdd tr');
		for (var i = 0; i < metaNodes.length; i++) {
			var c1Node = metaNodes[i].querySelector('.gdt1');
			var c2Node = metaNodes[i].querySelector('.gdt2');
			if (!c1Node || !c2Node) continue;
			infoLines.push(escapeHTML(replaceHTMLEntites(c1Node.textContent)) + ' ' +
						   escapeHTML(replaceHTMLEntites(c2Node.textContent)) + '\n');
		}
		infoLines.push('评分：' + escapeHTML(readGalleryMeta().averageRating) + '\n\n');
	}

	if (infoNeeds.has('tags')) {
		var tagsList = document.querySelectorAll('#taglist tr');
		if (tagsList.length && ((tagsList[0] || {}).textContent || '').trim() !== '') {
			infoLines.push('标签：\n');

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
		infoLines.push('上传者评论：\n' + escapeHTML(commentClone.textContent) + '\n\n');
	}
	infoStr = infoLines.join('');
	isDownloading = true;
	pushDialog(infoStr);

	pushDialog('开始下载时间：' + new Date() + '\n');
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
				<span class="ehD-pt-status-text">等待中...</span>\
				<span class="ehD-pt-abort">强制中止</span>\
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
					status: '重试中 (' + retryCount[index] + '/' + setting['retry-count'] + ')...',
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
					status: '获取链接失败',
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
					status: '重试中 (' + retryCount[index] + '/' + setting['retry-count'] + ')...',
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
					status: '响应错误',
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
				status: '已自动暂停',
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
				status: '重试中 (' + retryCount[index] + '/' + setting['retry-count'] + ')...',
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
				status: '获取链接失败',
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
				status: '失败！(用户中止)',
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
	ehDownloadSettingPanel.innerHTML = '\
		<ul class="ehD-setting-tab">\
			<li data-target-setting="basic">基础</li>\
			<li data-target-setting="advanced">高级</li>\
		</ul>\
		<div class="ehD-feedback">\
			' + ehDownloadArrow + ' <strong>反馈</strong>\
			<a href="https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader/issues" target="_blank">GitHub</a>\
		</div>\
		<div class="ehD-setting-main">\
			<div class="ehD-setting-wrapper">\
				<div data-setting-page="basic" class="ehD-setting-content">\
					<div class="g2"><label>同时下载 <input type="number" data-ehd-setting="thread-count" min="1" placeholder="5" style="width: 46px;"> 张图片（建议不超过 5）</label></div>\
					<div class="g2"><label>当前图片下载超过 <input type="number" data-ehd-setting="timeout" min="0" placeholder="300" style="width: 46px;"> 秒后中止（0 表示永不中止）</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="speed-detect"> 若速度连续 <input type="number" data-ehd-setting="speed-expired" min="1" placeholder="30" style="width: 46px;"> 秒低于 <input type="number" data-ehd-setting="speed-min" min="0" placeholder="5" style="width: 46px;"> KB/s，则中止当前图片</label></div>\
					<div class="g2"><label>重试 <input type="number" data-ehd-setting="retry-count" min="1" placeholder="3" style="width: 46px;"> 次后跳过当前图片</label></div>\
					<div class="g2"><label>请求下一张图片前延迟 <input type="number" data-ehd-setting="delay-request" min="0" placeholder="0" step="0.1" style="width: 46px;"> 秒</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="number-images"> 为图片编号（001：01.jpg, 002：01_theme.jpg...）（分隔符 <input type="text" data-ehd-setting="number-separator" style="width: 46px;" placeholder="：">）</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="number-real-index"> 设置了页码范围时，仍使用原始页码编号</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="number-auto-retry"> 图片下载失败时自动重试</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="auto-download-cancel"> 取消下载时自动保存已下载的图片</label></div>\
					<div class="g2"><label>文件夹名称设为 <input type="text" data-ehd-setting="dir-name" placeholder="{gid}_{token}" style="width: 110px;">（不想创建文件夹请填 "<code>/</code>"）*</label></div>\
					<div class="g2"><label>Zip 文件名设为 <input type="text" data-ehd-setting="file-name" placeholder="{title}" style="width: 110px;"> *</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="recheck-file-name"> 下载前显示输入框以确认文件名和文件夹名</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="ignore-torrent"> 有种子可用时不再提示</label></div>\
					<div class="g2"><label><select data-ehd-setting="status-in-title"><option value="never">从不</option><option value="blur">当前标签页未聚焦时</option><option value="always">始终</option></select> 在标题栏显示下载进度</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="hide-image-limits"> 不请求、不显示图片浏览额度</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="hide-estimated-cost"> 不预先计算额度消耗</label></div>\
					<!--<div class="g2"><label><input type="checkbox" data-ehd-setting="actions-sticky"> Pin download actions box at the top of the page</label></div>-->\
					<div class="ehD-setting-note">\
						<div class="g2">\
							* 可用模板： \
							<span title="可在地址栏找到，例如：exhentai.org/g/[GID]/[Token]/"><code>{gid}</code> 画廊 GID</span> | \
							<span title="可在地址栏找到，例如：exhentai.org/g/[GID]/[Token]/"><code>{token}</code> 画廊 token</span> | \
							<span title="英文标题或拉丁转写，通常是标题第一行。"><code>{title}</code> 画廊标题</span> | \
							<span title="原语言标题，通常是标题第二行。"><code>{subtitle}</code> 画廊副标题</span> | \
							<span title="画廊分类名称，输出为大写。"><code>{tag}</code>、<code>{category}</code> 画廊分类</span> | \
							<span title="可在画廊页面左侧找到。"><code>{uploader}</code> 上传者</span>\
						</div>\
					</div>\
				</div>\
				<div data-setting-page="advanced" class="ehD-setting-content">\
					<div class="g2"><label>压缩级别设为 <input type="number" data-ehd-setting="compression-level" min="0" max="9" placeholder="0" style="width: 46px;">（0 ~ 9，0 表示仅存储）</label><sup>(1)</sup></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="file-descriptor"> 以流式方式写入并使用文件描述符创建 Zip </label><sup>(2)</sup></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="force-resized"> 强制下载缩放图（从不下载原图）</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="never-new-url"> 下载失败时不再获取新的图片链接 </label><sup>(3)</sup></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="never-send-nl"> 获取新图片链接时不发送 "nl" 参数 </label><sup>(3)</sup></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="never-warn-peak-hours"> 高峰时段不再弹出警告 </label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="never-warn-limits"> 开始下载时若额度可能耗尽也不再警告</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="never-warn-large-gallery"> 下载大型画廊（≥ 300 MB）时不再警告 </label></div>\
					<div class="g2"' + (requestFileSystem ? '' : ' style="opacity: 0.5;" title="仅 Chrome 支持此功能"') + '><label><input type="checkbox" data-ehd-setting="store-in-fs"> 使用 File System 处理大型 Zip</label> <label>当画廊大于 <input type="number" data-ehd-setting="fs-size" min="0" placeholder="200" style="width: 46px;"> MB 时启用（0 表示始终启用）</label><sup>(4)</sup></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="play-silent-music"> 下载过程中播放静音音频，避免后台冻结 </label><sup>(5)</sup></div>\
					<div class="g2"><label>将画廊信息保存为 <select data-ehd-setting="save-info"><option value="file">文件 info.txt</option><option value="comment">Zip 注释</option><option value="none">不保存</option></select></label></div>\
					<div class="g2">包含：<label><input type="checkbox" data-ehd-setting="save-info-list[]" value="title">标题和画廊链接</label> <label><input type="checkbox" data-ehd-setting="save-info-list[]" value="metas">元数据</label> <label><input type="checkbox" data-ehd-setting="save-info-list[]" value="tags">标签</label> <label><input type="checkbox" data-ehd-setting="save-info-list[]" value="uploader-comment">上传者评论</label> <label><input type="checkbox" data-ehd-setting="save-info-list[]" value="page-links">页面链接</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="replace-with-full-width"> 用全角字符替换非法字符，而不是用短横线 (-)</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="force-pause"> 暂停时强制丢弃正在下载的图片数据</label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="save-as-cbz"> 保存为 CBZ（漫画压缩包）<sup>(6)</sup></label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="pass-cookies"> 下载图片时手动附带 Cookie <sup>(7)</sup></label></div>\
					<div class="g2"><label><input type="checkbox" data-ehd-setting="force-as-login"> 强制视为已登录（实际登录状态：' + (meta.loggedIn ? '是' : '否') + '，uid：' + meta.apiuid + ') <sup>(8)</sup></label></div>\
					<div class="g2"><label>从 <select data-ehd-setting="original-download-domain"><option value="">当前站点</option><option value="e-hentai.org">e-hentai.org</option><option value="exhentai.org">exhentai.org</option></select> 下载原图 <sup>(9)</sup></label></div>\
					<div class="g2"' + (typeof crypto === 'undefined' ? ' style="opacity: 0.5;" title="当前环境没有 Crypto API"' : '') + '><label><input type="checkbox" data-ehd-setting="checksum"> 校验已下载图片的校验和 <sup>(10)</sup></label></div>\
					<div class="g2"' + (gmInfo.scriptHandler === 'Tampermonkey' && compareVersions(gmInfo.version || '', '5.3.2') >= 0 ? ' style="opacity: 0.5;" title="该补丁仅适用于 Tampermonkey 5.3.2+"' : '') + '><label><input type="checkbox" data-ehd-setting="patch-tm-serialized-gm-xhr"> 为 Chrome Manifest v3 扩展修补 Tampermonkey 序列化请求 <sup>(11)</sup></label></div>\
					<div class="ehD-setting-note">\
						<div class="g2">\
							(1) 更高的压缩级别可以得到更小的文件且不损失数据，但更耗时。CPU 较好可设高一些；macOS 建议至少设为 1。\
						</div>\
						<div class="g2">\
							(2) 可降低内存占用，但部分解压软件可能不支持生成的 Zip。详见 <a href="https://stuk.github.io/jszip/documentation/api_jszip/generate_async.html" target="_blank" style="color: #ffffff;">JSZip 文档</a>。\
						</div>\
						<div class="g2">\
							(3) 启用后将不会从普通图床加载（相当于强制走 H@H）。这样可能节省浏览额度 <a href="https://github.com/ccloli/E-Hentai-Downloader/wiki/E%E2%88%92Hentai-Image-Viewing-Limits" target="_blank" style="color: #ffffff;">（见 Wiki）</a>，但也可能导致下载问题，尤其是网络连不上特定 H@H 节点时。\
						</div>\
						<div class="g2">\
							(4) 启用后可保存更大的 Zip（大约可达 1GB）。\
						</div>\
						<div class="g2">\
							(5) 启用后会播放静音音频，避免页面在后台时下载被冻结 <a href="https://github.com/ccloli/E-Hentai-Downloader/issues/65" target="_blank">（见相关议题）</a>。仅在遇到该问题时启用，因为播放图标可能比较碍眼。\
						</div>\
						<div class="g2">\
							(6) <a href="https://en.wikipedia.org/wiki/Comic_book_archive">Comic book archive</a> 是漫画图片压缩格式，可用 CDisplay/CDisplayEX 等阅读器打开，也可当 Zip 解压。为保持顺序，建议同时启用图片编号。\
						</div>\
						<div class="g2">\
							(7) 若无法下载原图，但已登录且账号未被封、额度也未用尽，可能是 Cookie 没有发给服务器。此功能会把当前 Cookie 附到下载请求上；请仅在完全无法下载原图时启用。\
						</div>\
						<div class="g2">\
							(8) 若实际已登录，但脚本检测为未登录，可启用此项跳过登录检查。如果其实并未登录，脚本可能无法按预期工作。\
						</div>\
						<div class="g2">\
							(9) 若在当前站点下载异常（例如会话错乱），可强制把原图下载链接转到另一域名。可能需要同时手动附带 Cookie。\
						</div>\
						<div class="g2">\
							(10) 下载后校验图片 SHA-1，以防服务器（多为 H@H）返回损坏文件或出现网络杂错。\
						</div>\
						<div class="g2">\
							(11) 启用后可能修复最新 Chrome（Manifest V3 扩展）+ Tampermonkey 5.3.2+ 的序列化请求问题，但下载进度、速度检测和超时中止可能失效 <a href="https://github.com/Tampermonkey/tampermonkey/issues/2215" target="_blank">（见相关议题）</a>。\
						</div>\
					</div>\
				</div>\
			</div>\
		</div>\
		<div class="ehD-setting-footer" style="text-align: center">\
			<button data-action="save">保存</button> <button data-action="cancel">取消</button>\
		</div>';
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

				if (setting['patch-tm-serialized-gm-xhr'] && !serializedRequestPatched) {
					serializedRequestPatched = patchTMSerializedGMXhr();
					if (!serializedRequestPatched) {
						alert('修补 GM_xhr 失败，可能需要强制刷新页面后才会生效。')
					}
				} else if (!setting['patch-tm-serialized-gm-xhr'] && serializedRequestPatched) {
					serializedRequestPatched = !revertTMSerializedGMXhrPatch();
					if (serializedRequestPatched) {
						alert('撤销 GM_xhr 补丁失败，可能需要强制刷新页面后才会生效。')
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
			suspendedLink.textContent = '！账号已停用！';
			return suspendedLink;
		}
		if (curData.ipBanned) {
			var bannedSpan = document.createElement('span');
			bannedSpan.style.color = '#f00';
			bannedSpan.textContent = '！IP 已被封禁！';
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
	limitLink.appendChild(document.createTextNode('图片额度：'));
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
		extendNodes.innerHTML = '<div class="g2">' + ehDownloadArrow + ' <a><label>文件名 <input type="text" class="ehD-box-extend-filename"></label></a></div>' +
		                        '<div class="g2">' + ehDownloadArrow + ' <a><label>文件夹名 <input type="text" class="ehD-box-extend-dirname"></label></a></div>';
		ehDownloadBox.appendChild(extendNodes);

		dirName = getReplacedName(!setting['dir-name'] ? '{gid}_{token}' : setting['dir-name']);
		fileName = getReplacedName(!setting['file-name'] ? '{title}' : setting['file-name']);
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
	costNode.innerHTML = ' | \
		<a \
			href="https://github.com/ccloli/E-Hentai-Downloader/wiki/E%E2%88%92Hentai-Image-Viewing-Limits" \
			target="_blank" \
			title="' +
			(isUsingOriginal && !isUsingGP ? '……若浏览额度不足，则消耗 ' + leastCost + ' + ' + gp + ' GP。&#10;' : '') +
			'自 2019 年 8 月起，每 0.1 MB 消耗 1 点额度，不足 0.1 MB 也按 0.1 MB 计算。&#10;高峰时段下载原图会消耗 GP。&#10;自 2023 年 7 月起，下载上传超过 1 年的画廊原图会消耗 GP。&#10;消耗的 GP 与重置浏览额度相同。&#10;预估 GP 消耗比使用官方归档下载略高，因为逐张图片大小之和可能大于打包后的体积。">'
		+ '预估消耗：' + (cost || '???') + '</a>';
}

// EHD Box, thanks to JingJang@GitHub, source: https://github.com/JingJang/E-Hentai-Downloader
var ehDownloadBox = document.createElement('fieldset');
ehDownloadBox.className = 'ehD-box';
var ehDownloadBoxTitle = document.createElement('legend');
ehDownloadBoxTitle.innerHTML = 'E-Hentai 下载器 <span class="ehD-box-limit"></span> <span class="ehD-box-cost"></span> ';
if (origin.indexOf('exhentai.org') >= 0) ehDownloadBoxTitle.style.color = '#ffff66';
ehDownloadBox.appendChild(ehDownloadBoxTitle);
var ehDownloadStylesheet = document.createElement('style');
ehDownloadStylesheet.textContent = ehDownloadStyle;
ehDownloadBox.appendChild(ehDownloadStylesheet);

var extraHint;
if (isInPeakHours() && !isRecentGallery()) {
	extraHint = document.createElement('a');
	extraHint.setAttribute('title', '高峰时段：当前处于高峰时段，下载 90 天前画廊的原图会消耗 GP');
	extraHint.textContent = '[P]';
	ehDownloadBoxTitle.appendChild(extraHint);
}
if (isAncientGallery()) {
	extraHint = document.createElement('a');
	extraHint.setAttribute('title', '旧画廊：下载 1 年前画廊的原图会消耗 GP');
	extraHint.textContent = '[A]';
	ehDownloadBoxTitle.appendChild(extraHint);
}

var ehDownloadArrow = '<img src="data:image/gif;base64,R0lGODlhBQAHALMAAK6vr7OztK+urra2tkJCQsDAwEZGRrKyskdHR0FBQUhISP///wAAAAAAAAAAAAAAACH5BAEAAAsALAAAAAAFAAcAAAQUUI1FlREVpbOUSkTgbZ0CUEhBLREAOw==">';

var ehDownloadAction = document.createElement('div');
ehDownloadAction.className = 'g2';
ehDownloadAction.innerHTML = ehDownloadArrow + ' <a>下载压缩包</a>';
ehDownloadAction.addEventListener('click', function(event){
	event.preventDefault();

	var range = parsePagesRangeInput();
	if (range.error) {
		alert(range.error);
		return;
	}

	var torrentsNode = document.querySelector('#gd5 a[onclick*="gallerytorrents.php"]');
	var torrentsMatch = torrentsNode ? torrentsNode.textContent.match(/\d+/) : null;
	var torrentsCount = torrentsMatch ? torrentsMatch[0] - 0 : 0;
	if (isDownloading && !confirm('E-Hentai 下载器正在运行，确定要停止当前任务并开始新的下载吗？')) return;

	if (!setting['ignore-torrent'] && torrentsCount > 0 && !confirm('这个画廊有 ' + torrentsCount + ' 个种子可用。用种子下载更稳定、可控，还不消耗图片额度，有时还能得到额外内容。\n\n继续用 E-Hentai 下载器下载请选「确定」，直接使用种子请选「取消」。\n（可在设置中关闭此提示）')) {
		return torrentsNode.dispatchEvent(new MouseEvent('click'));
	}

	if (!isTor && !readGalleryMeta().loggedIn && !setting['force-as-login'] && !confirm('尚未登录 E-Hentai 论坛，因此无法下载原图。\n如果其实已经登录，请先登出再重新登录。\n是否继续下载缩放图？')) return;

	console.log('[EHD] Is Peak Hours >', isInPeakHours(), ' | Is Recent Gallery >', isRecentGallery(), ' | Is Ancient Gallery >', isAncientGallery(), ' | Is Donator >', isDonator());

	if (
		!setting['force-resized'] &&
		!isTor &&
		!setting['never-warn-peak-hours'] &&
		isGPRequired()
	) {
		if (isAncientGallery() && isDonator() < 1) {
			if (!confirm('这个画廊上传时间很久了，下载原图会消耗 GP 而不是浏览额度。\n可以改下缩放图，或在脚本设置中关闭此提示。\n\n仍要下载原图吗？')) {
				return;
			}
		} else {
			if (!confirm('当前是高峰时段，下载原图会消耗 GP 而不是浏览额度。\n可以改下缩放图，或在脚本设置中关闭此提示。\n\n仍要下载原图吗？')) {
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
			if (!confirm('图片额度可能已经用尽或即将用尽。超出额度后会改消耗 GP，GP 用尽则会消耗 Credits。\n已用 + 预估 = ' + (limitsData.cur || 0) + ' + ' + totalLimitsCost + ' = ' + finalLimits + ' > ' + limitsData.total + '\n\n仍要继续下载吗？')) {
				return;
			}
		}
	}

	ehDownloadDialog.innerHTML = '';

	initEHDownload(range.pages);
});
ehDownloadBox.appendChild(ehDownloadAction);

var ehDownloadNumberInput = document.createElement('div');
ehDownloadNumberInput.className = 'g2';
ehDownloadNumberInput.innerHTML = ehDownloadArrow + ' <a><label><input type="checkbox" style="vertical-align: middle; margin: 0;"> 为图片编号</label></a>';
ehDownloadBox.appendChild(ehDownloadNumberInput);

var ehDownloadRange = document.createElement('div');
ehDownloadRange.className = 'g2';
ehDownloadRange.innerHTML = ehDownloadArrow + ' <a><label title="按页码范围下载，多个范围用逗号 (,) 分隔&#13;以 ! 开头表示排除该范围&#13;示例：&#13;  -10：下载第 1 到 10 页&#13;  !8：排除第 8 页&#13;  12：下载第 12 页&#13;  14-20：下载第 14 到 20 页&#13;  !15-17：排除第 15 到 17 页&#13;  30-40/2：在 30-40 中每隔 2 页下载（30, 32, 34, 36, 38, 40）&#13;  50-60/3：在 50-60 中每隔 3 页下载（50, 53, 56, 59）&#13;  70-：从第 70 页下载到最后一页&#13;范围按书写顺序生效，排除范围可去掉已选页面，后面的正范围可再加回来&#13;示例：&#13;  !10-20：下载除第 10 到 20 页以外的全部页面&#13;  1-10,!1-8/2,!4,5：先选 1 到 10 页，去掉 1、3、5、7 和 4，再把 5 加回（结果为 2, 5, 6, 8, 9, 10）">页码范围 <input type="text" placeholder="例如 -10,!8,12,14-20,!15-17,30-40/2,50-60/3,70-"></label></a>';
ehDownloadBox.appendChild(ehDownloadRange);

var ehDownloadSetting = document.createElement('div');
ehDownloadSetting.className = 'g2';
ehDownloadSetting.innerHTML = ehDownloadArrow + ' <a>设置</a>';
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
ehDownloadPauseBtn.textContent ='暂停';
ehDownloadPauseBtn.addEventListener('click', function(){
	if (!isPausing) {
		isPausing = true;
		ehDownloadPauseBtn.textContent = '继续';
		
		if (setting['force-pause']) {
			// waiting Tampermonkey for transfering string to ArrayBuffer, it may stuck for a second 
			setTimeout(function(){
				for (var i = 0; i < fetchThread.length; i++) {
					if (typeof fetchThread[i] !== 'undefined' && 'abort' in fetchThread[i]) fetchThread[i].abort();

					if (imageData[i] === 'Fetching' && fetchThread[i]) {
						var elem = progressTable.querySelector('tr[data-index="' + i + '"] .ehD-pt-status-text');
						if (elem) elem.textContent = '已强制暂停';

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
		ehDownloadPauseBtn.textContent = setting['force-pause'] ? '暂停（正在下载的图片会被中断）' : '暂停（正在下载的图片会继续完成）';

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
forceDownloadTips.innerHTML = '如果出错导致脚本无法继续，可点<a href="#" style="font-weight: bold; pointer-events: auto;" title="强制保存不会中止当前下载任务。">这里</a>强制保存已下载的图片。';
forceDownloadTips.getElementsByTagName('a')[0].addEventListener('click', function(event){
	// fixed permission denied on GreaseMonkey
	event.preventDefault();
	saveDownloaded(true);
});

var closeTips = document.createElement('div');
closeTips.className = 'ehD-close-tips';
closeTips.innerHTML = 'E-Hentai 下载器仍在运行，请等下载完成后再关闭此标签页。<br><br>如果脚本出错无法继续，可将鼠标移到进度框上，在离开前强制保存已下载的图片。';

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
		ehDownloadFS.removeFile(readGalleryMeta().gid + '.zip');
	}
	if (isDownloading || isPausing || isSaving) {
		document.body.appendChild(closeTips);

		setTimeout(function(){
			document.body.removeChild(closeTips);
		}, 100);

		event.returnValue = 'E-Hentai 下载器仍在运行，请等下载完成后再关闭此标签页。';
		return event.returnValue;
	}
	clearRubbish();
});
