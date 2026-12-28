import { parseFileSizeAndLength } from './parse/file-size.js';
import { getPostedTime } from './gallery-meta.js';
import { fetchPageWithRetry, fetchPagesPool, PAGE_FETCH_CONCURRENCY } from './net/fetch-page.js';
import { parseGalleryRefFromUrl } from './parse/listing.js';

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

function parseBackgroundThumb(styleText, baseUrl) {
	var style = String(styleText || '');
	if (!style) return null;
	var urlMatch = style.match(/url\(\s*(['"]?)(.*?)\1\s*\)/i);
	if (!urlMatch) return null;
	var rawUrl = String(urlMatch[2] || '').trim();
	if (!rawUrl || rawUrl.indexOf('data:') === 0) return null;
	var widthMatch = style.match(/(?:^|;)\s*width\s*:\s*([^;]+)/i);
	var heightMatch = style.match(/(?:^|;)\s*height\s*:\s*([^;]+)/i);
	var w = parsePx(widthMatch && widthMatch[1]);
	var h = parsePx(heightMatch && heightMatch[1]);
	var x = 0;
	var y = 0;
	var posMatch = style.match(/(?:^|;)\s*background-position\s*:\s*([^;]+)/i);
	var posText = posMatch ? posMatch[1] : '';
	if (!posText) {
		var afterUrl = style.slice(urlMatch.index + urlMatch[0].length);
		var tokens = afterUrl.split(/\s+/);
		var pxTokens = [];
		for (var i = 0; i < tokens.length && pxTokens.length < 2; i++) {
			var token = tokens[i].replace(/;+$/, '');
			if (!token) continue;
			if (/^-?\d+(?:\.\d+)?px$/i.test(token) || /^-?0$/.test(token)) pxTokens.push(token);
			else if (pxTokens.length > 0) break;
		}
		posText = pxTokens.join(' ');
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
		url: resolveUrl(rawUrl, baseUrl),
		x: x,
		y: y,
		w: w && w > 0 ? w : 0,
		h: h && h > 0 ? h : 0
	};
}

function parsePageTitleName(title) {
	var text = String(title || '').trim();
	if (!text) return '';
	var match = text.match(/^Page\s+\d+\s*:\s*(.+)$/i);
	if (match) return match[1].trim();
	if (/^Page\s+\d+$/i.test(text)) return '';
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

function parseGalleryPages(doc, baseUrl) {
	if (!doc || typeof doc.querySelectorAll !== 'function') return [];
	var links = doc.querySelectorAll('#gdt a[href]');
	var pages = [];
	for (var i = 0; i < links.length; i++) {
		var a = links[i];
		var href = a.getAttribute('href') || '';
		if (!href || href === '#' || /^javascript:/i.test(href)) continue;
		var img = a.querySelector('img');
		var thumb = '';
		var sprite = null;
		var name = '';
		if (img) {
			thumb = pickImgSrc(img);
			name = String(img.getAttribute('alt') || img.getAttribute('title') || '').trim();
		}
		if (!thumb) {
			var styled = a.querySelectorAll('[style]');
			for (var s = 0; s < styled.length; s++) {
				var parsed = parseBackgroundThumb(styled[s].getAttribute('style'), baseUrl);
				if (!parsed || !parsed.url) continue;
				thumb = parsed.url;
				if (parsed.w > 0 && parsed.h > 0) {
					sprite = { x: parsed.x, y: parsed.y, w: parsed.w, h: parsed.h };
				}
				if (!name) name = parsePageTitleName(styled[s].getAttribute('title'));
				break;
			}
		}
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
	return pages;
}

function parseCoverThumb(doc, baseUrl) {
	if (!doc || typeof doc.querySelector !== 'function') return { thumb: '', sprite: null };
	var gd1 = doc.querySelector('#gd1');
	if (gd1) {
		var styled = gd1.querySelectorAll('[style]');
		for (var i = 0; i < styled.length; i++) {
			var parsed = parseBackgroundThumb(styled[i].getAttribute('style'), baseUrl);
			if (!parsed || !parsed.url) continue;
			if (parsed.w > 0 && parsed.h > 0) {
				return { thumb: parsed.url, sprite: { x: parsed.x, y: parsed.y, w: parsed.w, h: parsed.h } };
			}
			return { thumb: parsed.url, sprite: null };
		}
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

function loadRemainingPages(basePages, ref, deps, basePageIndex, pageCount, transport, fetchPage) {
	var indices = [];
	for (var i = 0; i < pageCount; i++) {
		if (i !== basePageIndex) indices.push(i);
	}
	if (!indices.length) return Promise.resolve(basePages);
	var pagesByIndex = {};
	pagesByIndex[basePageIndex] = basePages || [];
	var pool = fetchPagesPool(indices.length, function (offset) {
		var pageIndex = indices[offset];
		var pageUrl = ref.url + '?p=' + pageIndex;
		return fetchPage(pageUrl, {
			transport: transport,
			timeout: 30000,
			maxRetries: deps.maxRetries === undefined ? 1 : deps.maxRetries,
			isActive: deps.isActive
		});
	}, { concurrency: deps.concurrency || PAGE_FETCH_CONCURRENCY });
	return pool.promise.then(function (results) {
		for (var k = 0; k < results.length; k++) {
			var pageIndex = indices[k];
			var pageUrl = ref.url + '?p=' + pageIndex;
			var parsedDoc = parseGalleryPageDoc(results[k] && results[k].responseText);
			pagesByIndex[pageIndex] = parseGalleryPages(parsedDoc, pageUrl);
		}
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
	});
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
	parseCoverThumb,
	createGalleryContext,
	loadGalleryContext
};
