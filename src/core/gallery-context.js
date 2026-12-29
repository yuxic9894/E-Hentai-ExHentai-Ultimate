import { parseFileSizeAndLength } from './parse/file-size.js';
import { getPostedTime } from './gallery-meta.js';
import { fetchPageWithRetry } from './net/fetch-page.js';
import { parseGalleryRefFromUrl } from './parse/listing.js';
import { PAGE_THUMB_LOAD_DELAY_MS } from './constants.js';

function resolveUrl(href, baseUrl) {
	try {
		return new URL(href, baseUrl).href;
	}
	catch (e) {
		return String(href || '');
	}
}

function createContextError(kind, message) {
	var error = new Error(message || 'Failed to load gallery context');
	error.name = 'GalleryContextError';
	error.kind = kind || 'unknown';
	return error;
}

function textOf(doc, selector) {
	if (!doc || typeof doc.querySelector !== 'function') return '';
	var node = doc.querySelector(selector);
	return node ? String(node.textContent || '').trim() : '';
}

function parsePx(value) {
	if (value === undefined || value === null) return null;
	var text = String(value).trim();
	if (!text) return null;
	var match = text.match(/^(-?\d+(?:\.\d+)?)px$/i);
	if (match) return Number(match[1]);
	if (/^-?0$/.test(text)) return 0;
	return null;
}

function parseBackgroundStyle(styleText, baseUrl) {
	var style = String(styleText || '');
	if (!style) return null;
	var urlMatch = style.match(/url\(\s*(['"]?)(.*?)\1\s*\)/i);
	var rawUrl = urlMatch ? String(urlMatch[2] || '').trim() : '';
	if (rawUrl.indexOf('data:') === 0) rawUrl = '';
	var widthMatch = style.match(/(?:^|;)\s*width\s*:\s*([^;]+)/i);
	var heightMatch = style.match(/(?:^|;)\s*height\s*:\s*([^;]+)/i);
	var w = parsePx(widthMatch && widthMatch[1]);
	var h = parsePx(heightMatch && heightMatch[1]);
	var x = 0;
	var y = 0;
	var hasPos = false;
	var posMatch = style.match(/(?:^|;)\s*background-position\s*:\s*([^;]+)/i);
	var posText = posMatch ? posMatch[1] : '';
	if (posText) hasPos = true;
	if (!posText && urlMatch) {
		var afterUrl = style.slice(urlMatch.index + urlMatch[0].length);
		var tokens = afterUrl.split(/\s+/);
		var pxTokens = [];
		for (var i = 0; i < tokens.length && pxTokens.length < 2; i++) {
			var token = tokens[i].replace(/;+$/, '');
			if (!token) continue;
			if (/^-?\d+(?:\.\d+)?px$/i.test(token) || /^-?0$/.test(token)) pxTokens.push(token);
			else if (pxTokens.length > 0) break;
		}
		if (pxTokens.length) {
			posText = pxTokens.join(' ');
			hasPos = true;
		}
	}
	var posTokens = posText.trim().split(/\s+/).filter(Boolean);
	if (posTokens.length >= 1) {
		var px = parsePx(posTokens[0]);
		if (px !== null) x = Math.abs(px);
	}
	if (posTokens.length >= 2) {
		var py = parsePx(posTokens[1]);
		if (py !== null) y = Math.abs(py);
	}
	return {
		url: rawUrl ? resolveUrl(rawUrl, baseUrl) : '',
		x: x,
		y: y,
		w: w && w > 0 ? w : 0,
		h: h && h > 0 ? h : 0,
		hasPos: hasPos
	};
}

function parseBackgroundThumb(styleText, baseUrl) {
	var parsed = parseBackgroundStyle(styleText, baseUrl);
	if (!parsed || !parsed.url) return null;
	return { url: parsed.url, x: parsed.x, y: parsed.y, w: parsed.w, h: parsed.h };
}

function parseStyledThumb(container, baseUrl) {
	if (!container || typeof container.getAttribute !== 'function') return { thumb: '', sprite: null };
	var styles = [];
	var ownStyle = container.getAttribute('style');
	if (ownStyle) styles.push(ownStyle);
	if (typeof container.querySelectorAll === 'function') {
		var styled = container.querySelectorAll('[style]');
		for (var i = 0; i < styled.length; i++) styles.push(styled[i].getAttribute('style'));
	}
	var urlCandidate = null;
	var geometry = null;
	var pos = null;
	for (var s = 0; s < styles.length; s++) {
		var parsed = parseBackgroundStyle(styles[s], baseUrl);
		if (!parsed) continue;
		if (parsed.url && !urlCandidate) urlCandidate = parsed;
		if (parsed.w > 0 && parsed.h > 0 && !geometry) geometry = parsed;
		if (parsed.hasPos && !pos) pos = parsed;
		if (parsed.url && parsed.w > 0 && parsed.h > 0) {
			return { thumb: parsed.url, sprite: { x: parsed.x, y: parsed.y, w: parsed.w, h: parsed.h } };
		}
	}
	if (urlCandidate) {
		if (geometry) {
			var x = pos ? pos.x : (urlCandidate.hasPos ? urlCandidate.x : geometry.x);
			var y = pos ? pos.y : (urlCandidate.hasPos ? urlCandidate.y : geometry.y);
			return { thumb: urlCandidate.url, sprite: { x: x, y: y, w: geometry.w, h: geometry.h } };
		}
		return { thumb: urlCandidate.url, sprite: null };
	}
	return { thumb: '', sprite: null };
}

function parsePageTitleName(title) {
	var text = String(title || '').trim();
	if (!text) return '';
	var match = text.match(/^(?:Page\s+|第\s*|페이지\s*)?\d+\s*(?:页|頁|ページ|페이지)?\s*[:：]\s*(.*)$/i);
	if (match) return match[1].trim();
	if (/^(?:Page\s+|第\s*|페이지\s*)?\d+\s*(?:页|頁|ページ|페이지)?$/i.test(text)) return '';
	return text;
}

function pickImgSrc(img) {
	if (!img) return '';
	var dataSrc = img.getAttribute('data-src');
	var src = img.getAttribute('src');
	if (dataSrc && dataSrc.indexOf('data:') !== 0) return dataSrc;
	if (src && src.indexOf('data:') !== 0) return src;
	return '';
}

function parseGdtCellWidth(doc) {
	if (!doc || typeof doc.querySelector !== 'function') return 0;
	var gdt = doc.querySelector('#gdt');
	if (!gdt) return 0;
	var cls = ' ' + String(gdt.getAttribute('class') || '') + ' ';
	if (cls.indexOf(' gt100 ') >= 0) return 100;
	if (cls.indexOf(' gt200 ') >= 0) return 200;
	if (cls.indexOf(' gt400 ') >= 0) return 400;
	return 0;
}

function sheetPitch(xs) {
	var sorted = xs.slice().sort(function (a, b) { return a - b; });
	var pitch = 0;
	for (var i = 1; i < sorted.length; i++) {
		var diff = sorted[i] - sorted[i - 1];
		if (diff > 0.5 && (!pitch || diff < pitch)) pitch = diff;
	}
	return pitch;
}

function detectScaledSheetBase(pages, cellWidth) {
	var sheets = {};
	for (var i = 0; i < pages.length; i++) {
		var page = pages[i];
		var sprite = page && page.sprite;
		if (!sprite) continue;
		var w = Number(sprite.w) || 0;
		var h = Number(sprite.h) || 0;
		if (w <= 0 || h <= 0) continue;
		var key = page.thumb || '';
		if (!sheets[key]) sheets[key] = { xs: [], maxW: 0 };
		sheets[key].xs.push(Number(sprite.x) || 0);
		if (w > sheets[key].maxW) sheets[key].maxW = w;
	}
	var bases = {};
	Object.keys(sheets).forEach(function (key) {
		var info = sheets[key];
		var pitch = sheetPitch(info.xs);
		var base = cellWidth;
		if (!base) {
			if (pitch > 200 * 1.02) base = 200;
			else if (pitch > 0 && pitch < 100 * 0.98) base = 100;
			else if (!pitch && info.maxW > 200 * 1.05) base = 200;
		}
		if (!base) return;
		var scale = 0;
		if (pitch > 0) scale = pitch / base;
		else if (info.maxW > base * 1.05) scale = info.maxW / base;
		if (scale > 0 && Math.abs(scale - 1) > 0.02) bases[key] = { base: base, scale: scale };
	});
	return bases;
}

function normalizeGallerySprites(pages, doc) {
	if (!pages || !pages.length) return pages;
	var bases = detectScaledSheetBase(pages, parseGdtCellWidth(doc));
	var keys = Object.keys(bases);
	if (!keys.length) return pages;
	for (var i = 0; i < pages.length; i++) {
		var page = pages[i];
		var sprite = page && page.sprite;
		if (!sprite) continue;
		var info = bases[page.thumb || ''];
		if (!info) continue;
		var w = Number(sprite.w) || 0;
		var h = Number(sprite.h) || 0;
		if (w <= 0 || h <= 0) continue;
		var pitch = info.base * info.scale;
		var cellIndex = Math.max(0, Math.round((Number(sprite.x) || 0) / pitch));
		page.sprite = {
			x: cellIndex * info.base,
			y: Math.max(0, Math.round((Number(sprite.y) || 0) / info.scale)),
			w: Math.max(1, Math.round(w / info.scale)),
			h: Math.max(1, Math.round(h / info.scale))
		};
	}
	return pages;
}

function parseGalleryPages(doc, baseUrl) {
	if (!doc || typeof doc.querySelectorAll !== 'function') return [];
	var links = doc.querySelectorAll('#gdt a[href]');
	var pages = [];
	for (var i = 0; i < links.length; i++) {
		var a = links[i];
		var href = a.getAttribute('href') || '';
		if (!href || href === '#' || /^javascript:/i.test(href)) continue;
		var img = a.querySelector('img');
		var imgThumb = img ? pickImgSrc(img) : '';
		var name = '';
		var styledThumb = parseStyledThumb(a, baseUrl);
		var thumb = '';
		var sprite = null;
		if (styledThumb.sprite) {
			thumb = styledThumb.thumb;
			sprite = styledThumb.sprite;
		}
		else if (imgThumb) {
			thumb = imgThumb;
		}
		else if (styledThumb.thumb) {
			thumb = styledThumb.thumb;
		}
		var styled = a.querySelectorAll('[style]');
		for (var s = 0; s < styled.length; s++) {
			var styledTitle = parsePageTitleName(styled[s].getAttribute('title'));
			if (styledTitle) {
				name = styledTitle;
				break;
			}
		}
		if (!name && img) name = String(img.getAttribute('alt') || img.getAttribute('title') || '').trim();
		if (!name) name = parsePageTitleName(a.getAttribute('title'));
		var page = {
			index: pages.length + 1,
			name: name,
			thumb: thumb ? resolveUrl(thumb, baseUrl) : '',
			url: resolveUrl(href, baseUrl)
		};
		if (sprite) page.sprite = sprite;
		pages.push(page);
	}
	return normalizeGallerySprites(pages, doc);
}

function parseCoverThumb(doc, baseUrl) {
	if (!doc || typeof doc.querySelector !== 'function') return { thumb: '', sprite: null };
	var gd1 = doc.querySelector('#gd1');
	if (gd1) {
		var styledThumb = parseStyledThumb(gd1, baseUrl);
		if (styledThumb.thumb) return { thumb: styledThumb.thumb, sprite: styledThumb.sprite };
		var coverImg = gd1.querySelector('img');
		if (coverImg) {
			var picked = pickImgSrc(coverImg);
			if (picked) return { thumb: resolveUrl(picked, baseUrl), sprite: null };
		}
	}
	var pages = parseGalleryPages(doc, baseUrl);
	if (pages.length && pages[0].thumb) {
		return { thumb: pages[0].thumb, sprite: pages[0].sprite || null };
	}
	var gdtImg = doc.querySelector('#gdt img');
	if (gdtImg) {
		var gdtPicked = pickImgSrc(gdtImg);
		if (gdtPicked) return { thumb: resolveUrl(gdtPicked, baseUrl), sprite: null };
	}
	return { thumb: '', sprite: null };
}

function readTags(doc) {
	var tags = [];
	if (!doc || typeof doc.querySelectorAll !== 'function') return tags;
	var rows = doc.querySelectorAll('#taglist tr');
	for (var i = 0; i < rows.length; i++) {
		var tds = rows[i].querySelectorAll('td');
		if (tds.length < 2) continue;
		var links = tds[1].querySelectorAll('a');
		for (var j = 0; j < links.length; j++) {
			var text = String(links[j].textContent || '').trim();
			if (text) tags.push(text);
		}
	}
	return tags;
}

function createGalleryContext(doc, ref) {
	ref = ref || {};
	var gdd = doc && typeof doc.getElementById === 'function' ? doc.getElementById('gdd') : null;
	var gpc = doc && typeof doc.querySelector === 'function' ? doc.querySelector('.gpc') : null;
	var fileInfo = parseFileSizeAndLength(gdd ? gdd.textContent : '', gpc ? gpc.textContent : '');
	var pageList = parseGalleryPages(doc, ref.url);
	var pageCount = fileInfo.page || pageList.length || 0;
	var thumbPageCount = parseGalleryPageCount(doc);
	var cover = parseCoverThumb(doc, ref.url);
	var mpvUrl = '';
	if (ref.url) {
		try {
			mpvUrl = new URL('/mpv/' + ref.gid + '/' + ref.token + '/', ref.url).href;
		}
		catch (e) {}
	}
	var liveDoc = typeof document !== 'undefined' ? document : null;
	return {
		ref: ref,
		doc: doc,
		isLive: !!doc && doc === liveDoc,
		gid: ref.gid || '',
		token: ref.token || '',
		url: ref.url || '',
		host: ref.host || '',
		title: textOf(doc, '#gn'),
		subtitle: textOf(doc, '#gj'),
		category: textOf(doc, '#gdc .cs'),
		uploader: textOf(doc, '#gdn'),
		pages: pageCount,
		pageList: pageList,
		pageIndex: 0,
		pageCount: thumbPageCount,
		tags: readTags(doc),
		posted: getPostedTime(doc),
		fileSizeKB: fileInfo.sizeKB,
		fileSizeMB: fileInfo.sizeMB,
		size: fileInfo.size,
		thumb: cover.thumb,
		thumbSprite: cover.sprite,
		mpvUrl: mpvUrl
	};
}

function parseGalleryPageCount(doc) {
	if (!doc || typeof doc.querySelectorAll !== 'function') return 1;
	var max = 0;
	var cells = doc.querySelectorAll('.ptt td');
	for (var i = 0; i < cells.length; i++) {
		var text = String(cells[i].textContent || '').trim();
		if (/^\d+$/.test(text)) {
			var n = Number(text);
			if (n > max) max = n;
		}
	}
	var links = doc.querySelectorAll('.ptt a[href]');
	for (var j = 0; j < links.length; j++) {
		var href = links[j].getAttribute('href') || '';
		var match = href.match(/[?&]p=(\d+)/);
		if (match) {
			var p = Number(match[1]) + 1;
			if (p > max) max = p;
		}
	}
	return max > 0 ? max : 1;
}

function getPageIndexFromLocation(loc) {
	var href = loc && loc.href ? loc.href : (typeof location !== 'undefined' ? location.href : '');
	var match = String(href || '').match(/[?&]p=(\d+)/);
	return match ? Number(match[1]) : 0;
}

function parseGalleryPageDoc(html) {
	if (!html) throw createContextError('empty', 'Empty gallery page');
	var parsedDoc;
	try {
		parsedDoc = new DOMParser().parseFromString(html, 'text/html');
	}
	catch (e) {
		throw createContextError('parse', 'Failed to parse gallery page');
	}
	if (!parsedDoc || !parsedDoc.querySelector('#gn')) {
		throw createContextError('login', 'Unable to read gallery page; make sure you are logged in to exhentai.org');
	}
	return parsedDoc;
}

function isAbortError(error) {
	return !!error && (error.kind === 'abort' || error.name === 'AbortError');
}

function waitForNextPage(ms, isActive) {
	return new Promise(function (resolve, reject) {
		if (ms <= 0) {
			resolve();
			return;
		}
		function checkActive() {
			if (typeof isActive !== 'function') return true;
			try {
				return !!isActive();
			}
			catch (e) {
				return false;
			}
		}
		if (!checkActive()) {
			reject(createContextError('abort', 'Request aborted'));
			return;
		}
		if (typeof isActive !== 'function') {
			setTimeout(resolve, ms);
			return;
		}
		var remaining = ms;
		function tick() {
			if (!checkActive()) {
				reject(createContextError('abort', 'Request aborted'));
				return;
			}
			var step = Math.min(100, remaining);
			remaining -= step;
			if (remaining <= 0) {
				resolve();
				return;
			}
			setTimeout(tick, step);
		}
		setTimeout(tick, Math.min(100, remaining));
	});
}

function loadRemainingPages(basePages, ref, deps, basePageIndex, pageCount, transport, fetchPage) {
	var indices = [];
	for (var i = 0; i < pageCount; i++) {
		if (i !== basePageIndex) indices.push(i);
	}
	if (!indices.length) return Promise.resolve(basePages);
	var pagesByIndex = {};
	pagesByIndex[basePageIndex] = basePages || [];
	var delayMs = deps.pageDelayMs === undefined ? PAGE_THUMB_LOAD_DELAY_MS : Math.max(0, Number(deps.pageDelayMs) || 0);
	function fetchPageAt(pageIndex) {
		var pageUrl = ref.url + '?p=' + pageIndex;
		return fetchPage(pageUrl, {
			transport: transport,
			timeout: 30000,
			maxRetries: deps.maxRetries === undefined ? 1 : deps.maxRetries,
			isActive: deps.isActive
		});
	}
	function fetchPageOnce(pageIndex) {
		var handle;
		try {
			handle = fetchPageAt(pageIndex);
		}
		catch (error) {
			return Promise.reject(error);
		}
		return handle.promise.catch(function (error) {
			if (isAbortError(error)) throw error;
			var retryHandle;
			try {
				retryHandle = fetchPageAt(pageIndex);
			}
			catch (retryError) {
				throw retryError;
			}
			return retryHandle.promise;
		});
	}
	function mergePages() {
		var merged = [];
		for (var p = 0; p < pageCount; p++) {
			var list = pagesByIndex[p] || [];
			for (var j = 0; j < list.length; j++) {
				var page = list[j];
				var copy = { index: merged.length + 1, name: page.name, thumb: page.thumb, url: page.url };
				if (page.sprite) copy.sprite = page.sprite;
				merged.push(copy);
			}
		}
		return merged;
	}
	var chain = Promise.resolve();
	indices.forEach(function (pageIndex) {
		chain = chain.then(function () {
			if (typeof deps.isActive === 'function') {
				var active = false;
				try {
					active = !!deps.isActive();
				}
				catch (e) {
					active = false;
				}
				if (!active) throw createContextError('abort', 'Request aborted');
			}
			return waitForNextPage(delayMs, deps.isActive);
		}).then(function () {
			return fetchPageOnce(pageIndex);
		}).then(function (res) {
			var pageUrl = ref.url + '?p=' + pageIndex;
			var parsedDoc = parseGalleryPageDoc(res && res.responseText);
			pagesByIndex[pageIndex] = parseGalleryPages(parsedDoc, pageUrl);
		});
	});
	return chain.then(mergePages);
}

function loadGalleryContext(ref, deps) {
	deps = deps || {};
	var doc = deps.doc || (typeof document !== 'undefined' ? document : null);
	var loc = deps.location || (typeof location !== 'undefined' ? location : null);
	var fetchPage = deps.fetchPage || fetchPageWithRetry;
	if (!ref || !ref.url) {
		return Promise.reject(createContextError('missing-url', 'Missing gallery URL'));
	}
	if (doc && loc) {
		var currentRef = parseGalleryRefFromUrl(loc.href);
		if (currentRef && currentRef.gid === String(ref.gid) && currentRef.token === String(ref.token).toLowerCase()) {
			var liveCtx = createGalleryContext(doc, currentRef);
			liveCtx.isLive = true;
			liveCtx.pageIndex = getPageIndexFromLocation(loc);
			if (!deps.allPages) return Promise.resolve(liveCtx);
			var livePageCount = parseGalleryPageCount(doc);
			if (livePageCount <= 1) return Promise.resolve(liveCtx);
			var liveTransport = deps.transport || 'xhr';
			return loadRemainingPages(liveCtx.pageList || [], currentRef, deps, getPageIndexFromLocation(loc), livePageCount, liveTransport, fetchPage).then(function (pages) {
				liveCtx.pageList = pages;
				return liveCtx;
			});
		}
	}
	var sameOrigin = false;
	try {
		sameOrigin = !!(loc && new URL(ref.url, loc.href).origin === loc.origin);
	}
	catch (e) {}
	var transport = deps.transport || (sameOrigin ? 'xhr' : 'gm');
	var handle = fetchPage(ref.url, {
		transport: transport,
		timeout: 30000,
		maxRetries: deps.maxRetries === undefined ? 1 : deps.maxRetries,
		isActive: deps.isActive
	});
	return handle.promise.then(function (res) {
		var parsedDoc = parseGalleryPageDoc(res && res.responseText);
		var ctx = createGalleryContext(parsedDoc, ref);
		if (!deps.allPages) return ctx;
		var pageCount = parseGalleryPageCount(parsedDoc);
		if (pageCount <= 1) return ctx;
		return loadRemainingPages(ctx.pageList || [], ref, deps, 0, pageCount, transport, fetchPage).then(function (pages) {
			ctx.pageList = pages;
			return ctx;
		});
	});
}

export {
	createContextError,
	parsePx,
	parseBackgroundThumb,
	parsePageTitleName,
	parseGalleryPages,
	parseGalleryPageCount,
	parseGalleryPageDoc,
	getPageIndexFromLocation,
	parseCoverThumb,
	createGalleryContext,
	loadGalleryContext
};
