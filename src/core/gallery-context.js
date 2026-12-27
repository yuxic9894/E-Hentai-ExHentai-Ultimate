import { parseFileSizeAndLength } from './parse/file-size.js';
import { getPostedTime } from './gallery-meta.js';
import { fetchPageWithRetry } from './net/fetch-page.js';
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
		if (img) {
			var dataSrc = img.getAttribute('data-src');
			var src = img.getAttribute('src');
			thumb = dataSrc && dataSrc.indexOf('data:') !== 0 ? dataSrc : (src && src.indexOf('data:') !== 0 ? src : '');
		}
		if (!thumb) {
			var bgNode = a.querySelector('[style*="background-image"]');
			if (bgNode) {
				var bgMatch = (bgNode.getAttribute('style') || '').match(/url\((['"]?)(.*?)\1\)/);
				if (bgMatch) thumb = bgMatch[2];
			}
		}
		var name = '';
		if (img) name = String(img.getAttribute('alt') || img.getAttribute('title') || '').trim();
		if (!name) name = String(a.getAttribute('title') || '').trim();
		pages.push({
			index: pages.length + 1,
			name: name,
			thumb: thumb ? resolveUrl(thumb, baseUrl) : '',
			url: resolveUrl(href, baseUrl)
		});
	}
	return pages;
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
	var coverImg = doc && typeof doc.querySelector === 'function'
		? (doc.querySelector('#gd1 img') || doc.querySelector('#gdt img'))
		: null;
	var thumb = '';
	if (coverImg) {
		var dataSrc = coverImg.getAttribute('data-src');
		var src = coverImg.getAttribute('src');
		thumb = dataSrc && dataSrc.indexOf('data:') !== 0 ? dataSrc : (src && src.indexOf('data:') !== 0 ? src : '');
	}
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
		thumb: thumb ? resolveUrl(thumb, ref.url) : '',
		mpvUrl: mpvUrl
	};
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
			return Promise.resolve(liveCtx);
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
		maxRetries: deps.maxRetries === undefined ? 1 : deps.maxRetries
	});
	return handle.promise.then(function (res) {
		var html = res && res.responseText;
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
		return createGalleryContext(parsedDoc, ref);
	});
}

export {
	createContextError,
	parseGalleryPages,
	createGalleryContext,
	loadGalleryContext
};
