import { FAVORITE_CATEGORY_MIN, FAVORITE_CATEGORY_MAX } from './constants.js';
import { gmRequest } from './net/gm-request.js';

var FAVORITE_HOST_EHENTAI = 'e-hentai.org';
var FAVORITE_HOST_EXHENTAI = 'exhentai.org';
var FAVORITE_HOST_ONION = 'exhentai55ld2wyap5juskbm67czulomrouspdacjamjeloj7ugjbsad.onion';
var FAVORITE_FETCH_TIMEOUT = 20000;
var FAVORITE_ADD_TIMEOUT = 20000;
var FAVORITE_ADD_RETRY_DELAY_MS = 1000;
var FAVORITE_LOGIN_PATTERNS = [
	/This page requires you to log on/i,
	/ipb_login_form/i,
	/E-Hentai\.org Login/i,
	/bounce_login\.php/i,
	/You are not logged in/i
];
var FAVORITE_ALREADY_PATTERNS = [
	/already\s+(?:in|added\s+to|on)\s+(?:your\s+)?favou?rites/i,
	/already\s+favou?rited/i,
	/has\s+already\s+been\s+(?:added|favou?rited)/i,
	/已在收藏夹|已经收藏|已收藏过/,
	/すでにお気に入り/,
	/이미 즐겨찾기/
];
var FAVORITE_ERROR_PATTERNS = [
	/Your IP address has been temporarily banned/i,
	/as your account has been suspended/i,
	/maximum number of favou?rites/i,
	/favou?rites(?:\s+list)?\s+(?:are|is)\s+full/i,
	/You have reached .*favou?rites/i,
	/cannot add .*favou?rites/i
];

function normalizeFavoriteHost(host) {
	var value = String(host == null ? '' : host).toLowerCase().trim();
	if (value === FAVORITE_HOST_EXHENTAI || value === FAVORITE_HOST_ONION) return FAVORITE_HOST_EXHENTAI;
	return FAVORITE_HOST_EHENTAI;
}

function resolveFavoriteHost(item) {
	if (item && typeof item === 'object') {
		if (item.host) return normalizeFavoriteHost(item.host);
		if (item.url) {
			try {
				return normalizeFavoriteHost(new URL(item.url).hostname);
			}
			catch (e) {}
		}
	}
	return normalizeFavoriteHost(typeof location !== 'undefined' && location ? location.hostname : '');
}

function normalizeFavoriteCategory(value) {
	var num = Number(value);
	if (!isFinite(num)) return FAVORITE_CATEGORY_MIN;
	num = Math.floor(num);
	if (num < FAVORITE_CATEGORY_MIN) return FAVORITE_CATEGORY_MIN;
	if (num > FAVORITE_CATEGORY_MAX) return FAVORITE_CATEGORY_MAX;
	return num;
}

function favoriteCategoryLabel(index, categories) {
	var i = normalizeFavoriteCategory(index);
	var name = Array.isArray(categories) ? categories[i] : '';
	if (typeof name === 'string' && name.trim()) return name.trim();
	return 'Favorites ' + i;
}

function isFavoriteLoginPage(html) {
	var text = typeof html === 'string' ? html : '';
	if (!text) return false;
	for (var i = 0; i < FAVORITE_LOGIN_PATTERNS.length; i++) {
		if (FAVORITE_LOGIN_PATTERNS[i].test(text)) return true;
	}
	return false;
}

function parseFavoriteCategories(html) {
	if (typeof html !== 'string' || !html) return null;
	if (isFavoriteLoginPage(html)) return null;
	var doc = null;
	try {
		doc = new DOMParser().parseFromString(html, 'text/html');
	}
	catch (e) {
		doc = null;
	}
	if (!doc) return null;
	var names = {};
	var blocks = doc.querySelectorAll('div.fp');
	for (var i = 0; i < blocks.length; i++) {
		var block = blocks[i];
		var onclick = block.getAttribute('onclick') || '';
		if (onclick.indexOf('favorites.php') < 0) continue;
		var match = onclick.match(/favcat=(\d+)/);
		if (!match) continue;
		var index = Number(match[1]);
		if (!isFinite(index) || index < FAVORITE_CATEGORY_MIN || index > FAVORITE_CATEGORY_MAX) continue;
		if (names[index] !== undefined) continue;
		var icon = block.querySelector('.i');
		var name = icon ? (icon.getAttribute('title') || '') : '';
		if (!name.trim() && block.children.length >= 3) name = block.children[2].textContent || '';
		name = String(name || '').replace(/\s+/g, ' ').trim();
		names[index] = name || ('Favorites ' + index);
	}
	var found = 0;
	for (var j = FAVORITE_CATEGORY_MIN; j <= FAVORITE_CATEGORY_MAX; j++) {
		if (names[j] !== undefined) found++;
	}
	if (found === 0) return null;
	var result = [];
	for (var k = FAVORITE_CATEGORY_MIN; k <= FAVORITE_CATEGORY_MAX; k++) {
		result.push(names[k] !== undefined ? names[k] : ('Favorites ' + k));
	}
	return result;
}

function classifyAddFavoriteResponse(status, responseText) {
	var code = Number(status) || 0;
	if (code !== 200) {
		return {
			kind: 'error',
			reason: 'http',
			status: code,
			retryable: code === 0 || code === 408 || code === 429 || code >= 500
		};
	}
	var text = typeof responseText === 'string' ? responseText : '';
	if (!text.trim()) return { kind: 'not-logged-in', status: code, reason: 'empty' };
	if (isFavoriteLoginPage(text)) return { kind: 'not-logged-in', status: code, reason: 'login' };
	for (var i = 0; i < FAVORITE_ALREADY_PATTERNS.length; i++) {
		if (FAVORITE_ALREADY_PATTERNS[i].test(text)) return { kind: 'already', status: code };
	}
	for (var j = 0; j < FAVORITE_ERROR_PATTERNS.length; j++) {
		if (FAVORITE_ERROR_PATTERNS[j].test(text)) return { kind: 'error', reason: 'site', status: code, retryable: false };
	}
	return { kind: 'ok', status: code };
}

function buildAddFavoriteRequest(item, category) {
	var source = item && typeof item === 'object' ? item : {};
	var gid = source.gid == null ? '' : String(source.gid);
	var token = source.token == null ? '' : String(source.token);
	var host = resolveFavoriteHost(source);
	var cat = normalizeFavoriteCategory(category);
	return {
		host: host,
		url: 'https://' + host + '/gallerypopups.php?gid=' + encodeURIComponent(gid) + '&t=' + encodeURIComponent(token) + '&act=addfav',
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: 'favcat=' + cat + '&favnote=&apply=Add+to+Favorites&update=1'
	};
}

function defaultRequest(details) {
	return gmRequest(details).promise;
}

function fetchFavoriteCategories(host, options) {
	options = options || {};
	var request = typeof options.request === 'function' ? options.request : defaultRequest;
	var normalizedHost = normalizeFavoriteHost(host);
	var timeout = options.timeout === undefined ? FAVORITE_FETCH_TIMEOUT : Number(options.timeout);
	if (!isFinite(timeout)) timeout = FAVORITE_FETCH_TIMEOUT;
	var details = {
		method: 'GET',
		url: 'https://' + normalizedHost + '/favorites.php',
		timeout: timeout,
		anonymous: false
	};
	return Promise.resolve().then(function () {
		return request(details);
	}).then(function (res) {
		var status = res && res.status;
		var text = (res && res.responseText) || '';
		if (status !== 200) return { ok: false, reason: 'http', status: Number(status) || 0, host: normalizedHost };
		if (isFavoriteLoginPage(text)) return { ok: false, reason: 'not-logged-in', status: 200, host: normalizedHost };
		var categories = parseFavoriteCategories(text);
		if (!categories) return { ok: false, reason: 'unavailable', status: 200, host: normalizedHost };
		return { ok: true, categories: categories, host: normalizedHost };
	}, function (error) {
		return { ok: false, reason: 'network', error: error, host: normalizedHost };
	});
}

function addGalleryToFavorites(item, category, options) {
	options = options || {};
	var request = typeof options.request === 'function' ? options.request : defaultRequest;
	var requestData = buildAddFavoriteRequest(item, category);
	var maxRetries = options.maxRetries === undefined ? 1 : Math.max(0, Math.floor(Number(options.maxRetries) || 0));
	var retryDelayMs = options.retryDelayMs === undefined ? FAVORITE_ADD_RETRY_DELAY_MS : Math.max(0, Number(options.retryDelayMs) || 0);
	var timeout = options.timeout === undefined ? FAVORITE_ADD_TIMEOUT : Number(options.timeout);
	if (!isFinite(timeout)) timeout = FAVORITE_ADD_TIMEOUT;
	var details = {
		method: requestData.method,
		url: requestData.url,
		headers: requestData.headers,
		data: requestData.body,
		timeout: timeout,
		anonymous: false
	};
	var attempt = 0;
	function retry() {
		if (retryDelayMs <= 0) return run();
		return new Promise(function (resolve) {
			setTimeout(function () {
				resolve(run());
			}, retryDelayMs);
		});
	}
	function run() {
		attempt++;
		return Promise.resolve().then(function () {
			return request(details);
		}).then(function (res) {
			var result = classifyAddFavoriteResponse(res && res.status, res && res.responseText);
			if (result.kind === 'error' && result.retryable && attempt <= maxRetries) return retry();
			return result;
		}, function (error) {
			var kind = error && error.kind;
			var retryable = kind !== 'abort' && !(error && error.retryable === false);
			if (retryable && attempt <= maxRetries) return retry();
			return { kind: 'error', reason: 'network', status: 0, network: true, error: error };
		});
	}
	return run();
}

export {
	FAVORITE_HOST_EHENTAI,
	FAVORITE_HOST_EXHENTAI,
	FAVORITE_FETCH_TIMEOUT,
	FAVORITE_ADD_TIMEOUT,
	FAVORITE_ADD_RETRY_DELAY_MS,
	normalizeFavoriteHost,
	resolveFavoriteHost,
	normalizeFavoriteCategory,
	favoriteCategoryLabel,
	isFavoriteLoginPage,
	parseFavoriteCategories,
	classifyAddFavoriteResponse,
	buildAddFavoriteRequest,
	fetchFavoriteCategories,
	addGalleryToFavorites
};
