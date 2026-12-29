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
	var classes = String(gdt.getAttribute('class') || '').split(/\s+/);
	if (classes.indexOf('gt100') >= 0) return 100;
	if (classes.indexOf('gt200') >= 0) return 200;
	if (classes.indexOf('gt400') >= 0) return 400;
	return 0;
}

function sheetPitch(xs) {
	var sorted = [];
	for (var i = 0; i < xs.length; i++) sorted.push(Number(xs[i]) || 0);
	sorted.sort(function (a, b) { return a - b; });
	var diffs = [];
	for (var j = 1; j < sorted.length; j++) {
		var diff = sorted[j] - sorted[j - 1];
		if (diff > 0.5) diffs.push(diff);
	}
	if (!diffs.length) return 0;
	var best = 0;
	var bestCount = 0;
	for (var k = 0; k < diffs.length; k++) {
		var count = 0;
		for (var m = 0; m < diffs.length; m++) {
			if (Math.abs(diffs[m] - diffs[k]) <= diffs[k] * 0.02) count++;
		}
		if (count > bestCount || (count === bestCount && diffs[k] < best)) {
			best = diffs[k];
			bestCount = count;
		}
	}
	return best;
}

function inferSheetCellBase(pitch, maxW) {
	if (pitch > 0) {
		var canonical = [100, 200, 400];
		for (var i = 0; i < canonical.length; i++) {
			if (Math.abs(pitch - canonical[i]) <= canonical[i] * 0.02) return canonical[i];
		}
		if (pitch > 200 * 1.02) return 200;
		if (pitch < 100 * 0.98) return 100;
		return pitch > 150 ? 200 : 100;
	}
	if (maxW > 200 * 1.05) return 200;
	return 0;
}

function gridCellIndex(x, base, gridStep, preferScaled) {
	var unscaledIndex = Math.max(0, Math.round(x / base));
	var unscaledError = Math.abs(x - unscaledIndex * base) / base;
	if (!gridStep || Math.abs(gridStep - base) <= 0.5) return unscaledIndex;
	var scaledIndex = Math.max(0, Math.round(x / gridStep));
	var scaledError = Math.abs(x - scaledIndex * gridStep) / gridStep;
	if (scaledError > 0.02 && unscaledError <= 0.02) return unscaledIndex;
	if (unscaledError > 0.02 && scaledError <= 0.02) return scaledIndex;
	if (preferScaled) return scaledError <= unscaledError + 0.001 ? scaledIndex : unscaledIndex;
	return scaledError < unscaledError - 0.001 ? scaledIndex : unscaledIndex;
}

function modeValue(values) {
	var best = null;
	var bestCount = 0;
	for (var i = 0; i < values.length; i++) {
		var count = 0;
		for (var j = 0; j < values.length; j++) {
			if (values[j] === values[i]) count++;
		}
		if (count > bestCount || (count === bestCount && (best === null || values[i] < best))) {
			best = values[i];
			bestCount = count;
		}
	}
	return best;
}

function detectSheetScales(pages, cellWidth) {
	var sheets = {};
	for (var i = 0; i < pages.length; i++) {
		var page = pages[i];
		var sprite = page && page.sprite;
		if (!sprite) continue;
		var w = Number(sprite.w) || 0;
		var h = Number(sprite.h) || 0;
		if (w <= 0 || h <= 0) continue;
		var key = page.thumb || '';
		if (!sheets[key]) sheets[key] = { entries: [] };
		sheets[key].entries.push({
			page: page,
			pos: sheets[key].entries.length,
			x: Math.max(0, Number(sprite.x) || 0),
			y: Math.max(0, Number(sprite.y) || 0),
			w: w,
			h: h
		});
	}
	var detected = {};
	Object.keys(sheets).forEach(function (key) {
		var entries = sheets[key].entries;
		var xs = [];
		var maxW = 0;
		for (var e = 0; e < entries.length; e++) {
			xs.push(entries[e].x);
			if (entries[e].w > maxW) maxW = entries[e].w;
		}
		var pitch = sheetPitch(xs);
		var base = cellWidth || inferSheetCellBase(pitch, maxW);
		if (!base) return;
		var pitchScale = pitch > 0 ? pitch / base : 0;
		var widthScale = maxW / base;
		var xScaled = pitchScale > 0 && Math.abs(pitchScale - 1) > 0.02;
		var sizeScale = 1;
		if (widthScale > 1.05) {
			sizeScale = xScaled && pitchScale > 1.05 && Math.abs(pitchScale - widthScale) <= pitchScale * 0.15 ? pitchScale : widthScale;
		}
		var gridStep = base;
		if (sizeScale > 1.05) gridStep = base * sizeScale;
		else if (xScaled) gridStep = base * pitchScale;
		var positioned = [];
		for (var p = 0; p < entries.length; p++) {
			if (entries[p].x > 0.5) positioned.push(entries[p]);
		}
		var offset = null;
		if (positioned.length) {
			var offsets = [];
			for (var q = 0; q < positioned.length; q++) {
				var entry = positioned[q];
				var positionedScaled = sizeScale !== 1 && entry.w > base * 1.02;
				offsets.push(gridCellIndex(entry.x, base, gridStep, positionedScaled) - entry.pos);
			}
			offset = modeValue(offsets);
		}
		detected[key] = {
			entries: entries,
			base: base,
			sizeScale: sizeScale,
			gridStep: gridStep,
			scaled: sizeScale !== 1 || xScaled,
			hasPositioned: positioned.length > 0,
			offset: offset
		};
	});
	return detected;
}

function normalizeGallerySprites(pages, doc) {
	if (!pages || !pages.length) return pages;
	var sheets = detectSheetScales(pages, parseGdtCellWidth(doc));
	Object.keys(sheets).forEach(function (key) {
		var sheet = sheets[key];
		for (var i = 0; i < sheet.entries.length; i++) {
			var entry = sheet.entries[i];
			var page = entry.page;
			var sprite = page.sprite;
			var placeholder = entry.x <= 0.5;
			var cellScaled = sheet.sizeScale !== 1 && entry.w > sheet.base * 1.02;
			var cellIndex;
			if (!placeholder) {
				if (!sheet.scaled) continue;
				cellIndex = gridCellIndex(entry.x, sheet.base, sheet.gridStep, cellScaled);
			}
			else if (sheet.hasPositioned && sheet.offset !== null) {
				cellIndex = Math.max(0, entry.pos + sheet.offset);
			}
			else if (sheet.scaled) {
				cellIndex = entry.pos;
			}
			else {
				continue;
			}
			var x = cellIndex * sheet.base;
			var y = cellScaled ? Math.max(0, Math.round(entry.y / sheet.sizeScale)) : entry.y;
			var w = cellScaled ? Math.max(1, Math.round(entry.w / sheet.sizeScale)) : entry.w;
			var h = cellScaled ? Math.max(1, Math.round(entry.h / sheet.sizeScale)) : entry.h;
			if (x === sprite.x && y === (Number(sprite.y) || 0) && w === sprite.w && h === sprite.h) continue;
			page.sprite = { x: x, y: y, w: w, h: h };
		}
	});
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
