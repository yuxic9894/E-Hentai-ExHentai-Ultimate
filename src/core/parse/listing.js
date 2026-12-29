var GALLERY_PATH_RE = /\/g\/(\d+)\/([0-9a-f]{10})\/?$/i;
var GALLERY_HREF_RE = /\/g\/(\d+)\/([0-9a-f]{10})\/?/i;
var PAGES_RE = /^(\d[\d,]*)\s*(?:pages?|p|页|頁|ページ|페이지|seiten|páginas|pagine|страниц)$/i;
var PAGES_TEXT_RE = /(\d[\d,]*)\s*(?:pages?|p|页|頁|ページ|페이지|seiten|páginas|pagine|страниц)(?![a-z])/i;
var PAGES_LABEL_RE = /(?:pages?|页|頁|ページ|페이지|seiten|páginas|pagine|страниц)\s*[:：]?\s*(\d[\d,]*)/i;

function trimText(value) {
	return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}

function resolveUrl(href, baseUrl) {
	try {
		var base = baseUrl || (typeof location !== 'undefined' ? location.href : undefined);
		return new URL(href, base).href;
	}
	catch (e) {
		return String(href || '');
	}
}

function hostOf(url) {
	try {
		return new URL(url).hostname;
	}
	catch (e) {
		return '';
	}
}

function parseGalleryRefFromUrl(url) {
	if (!url) return null;
	var parsed;
	try {
		parsed = new URL(url, typeof location !== 'undefined' ? location.href : undefined);
	}
	catch (e) {
		return null;
	}
	var match = parsed.pathname.match(GALLERY_PATH_RE);
	if (!match) return null;
	var gid = match[1];
	var token = match[2].toLowerCase();
	var normalized = parsed.origin + '/g/' + gid + '/' + token + '/';
	return {
		gid: gid,
		token: token,
		url: normalized,
		host: parsed.hostname
	};
}

function isGalleryUrl(url) {
	return !!parseGalleryRefFromUrl(url);
}

function isListingDoc(doc) {
	if (!doc || typeof doc.querySelector !== 'function') return false;
	return !!doc.querySelector('table.itg, div.itg.gld, div.itg');
}

function pickImgSrc(img) {
	if (!img) return '';
	var dataSrc = img.getAttribute('data-src');
	var src = img.getAttribute('src');
	if (dataSrc && dataSrc.indexOf('data:') !== 0) return dataSrc;
	if (src && src.indexOf('data:') !== 0) return src;
	return '';
}

function findGalleryLink(item) {
	return item.querySelector('td.gl3c.glname a[href*="/g/"]') ||
		item.querySelector('td.gl3c a[href*="/g/"]') ||
		item.querySelector('td.gl3m.glname a[href*="/g/"]') ||
		item.querySelector('td.gl3m a[href*="/g/"]') ||
		item.querySelector('.gl4e a[href*="/g/"]') ||
		item.querySelector('.gl4t a[href*="/g/"]') ||
		item.querySelector('.gl3t a[href*="/g/"]') ||
		item.querySelector('a[href*="/g/"]');
}

function findTitle(item, link) {
	var titleNode = item.querySelector('td.gl3c .glink') ||
		item.querySelector('.gl4e .glink') ||
		item.querySelector('.gl4t.glname') ||
		item.querySelector('.glink');
	var title = trimText(titleNode && titleNode.textContent);
	if (!title) title = trimText(link.getAttribute('title'));
	if (!title) {
		var img = item.querySelector('img[alt]');
		if (img) title = trimText(img.getAttribute('alt'));
	}
	return title;
}

function parsePagesText(text, allowBare) {
	var normalized = trimText(text);
	var match = normalized.match(PAGES_TEXT_RE) || normalized.match(PAGES_LABEL_RE);
	if (!match && allowBare) match = normalized.match(/(\d[\d,]*)/);
	if (!match) return null;
	var pages = Number(match[1].replace(/,/g, ''));
	return isFinite(pages) ? pages : null;
}

function findPages(item) {
	var divs = item.querySelectorAll('div');
	for (var i = 0; i < divs.length; i++) {
		var text = trimText(divs[i].textContent);
		var match = text.match(PAGES_RE);
		if (match) {
			var pages = Number(match[1].replace(/,/g, ''));
			return isFinite(pages) ? pages : null;
		}
	}
	var gl5t = item.querySelector('.gl5t');
	if (gl5t) {
		var nodes = gl5t.querySelectorAll('div, span, a');
		for (var j = 0; j < nodes.length; j++) {
			var parsed = parsePagesText(nodes[j].textContent, false);
			if (parsed !== null) return parsed;
		}
		var direct = item.querySelector('.gl5t > div:nth-child(2) > div:nth-child(2)');
		if (direct) {
			var directPages = parsePagesText(direct.textContent, true);
			if (directPages !== null) return directPages;
		}
		var link = item.querySelector('a[href*="/g/"]');
		var gidMatch = link ? (link.getAttribute('href') || '').match(/\/g\/(\d+)\//) : null;
		console.log('[EHD] Listing page count not found for gid ' + (gidMatch ? gidMatch[1] : '?') + ': ' + trimText(gl5t.textContent));
	}
	return null;
}

function findCategory(item) {
	var node = item.querySelector('td.gl1c .cn') ||
		item.querySelector('td.gl1c .cs') ||
		item.querySelector('td.gl1m .cs') ||
		item.querySelector('td.gl1m .cn') ||
		item.querySelector('td.gl2e .cn') ||
		item.querySelector('td.gl2e .cs') ||
		item.querySelector('.gl5t .cs') ||
		item.querySelector('.gl5t .cn') ||
		item.querySelector('.cn') ||
		item.querySelector('.cs');
	return trimText(node && node.textContent);
}

function findUploader(item) {
	var node = item.querySelector('td.gl4c a[href*="/uploader/"]') ||
		item.querySelector('td.gl5m a[href*="/uploader/"]') ||
		item.querySelector('td.gl2e a[href*="/uploader/"]') ||
		item.querySelector('a[href*="/uploader/"]');
	return trimText(node && node.textContent);
}

function findPosted(item) {
	var node = item.querySelector('[id^="posted_"]');
	return trimText(node && node.textContent);
}

function findThumb(item, baseUrl) {
	var img = item.querySelector('td.gl2c img[data-src], td.gl2c img[src], td.gl2m img[data-src], td.gl2m img[src], td.gl1e img[data-src], td.gl1e img[src], .gl3t img[data-src], .gl3t img[src]') ||
		item.querySelector('img[data-src], img[src]');
	var candidate = pickImgSrc(img);
	return candidate ? resolveUrl(candidate, baseUrl) : '';
}

function parseListingItem(item, baseUrl, seen, result) {
	var link = findGalleryLink(item);
	if (!link) return;
	var href = link.getAttribute('href') || '';
	var match = href.match(GALLERY_HREF_RE);
	if (!match) return;
	var gid = match[1];
	var token = match[2].toLowerCase();
	if (seen[gid]) return;
	var title = findTitle(item, link);
	if (!title) return;
	var url = resolveUrl(href, baseUrl);
	var ref = parseGalleryRefFromUrl(url);
	if (ref) url = ref.url;
	seen[gid] = true;
	result.push({
		gid: gid,
		token: token,
		url: url,
		host: hostOf(url),
		title: title,
		pages: findPages(item),
		category: findCategory(item),
		uploader: findUploader(item),
		posted: findPosted(item),
		thumb: findThumb(item, baseUrl)
	});
}

function parseListingRows(doc, baseUrl) {
	if (!doc || typeof doc.querySelectorAll !== 'function') return [];
	var result = [];
	var seen = {};
	var rows = doc.querySelectorAll('table.itg tr');
	for (var i = 0; i < rows.length; i++) {
		parseListingItem(rows[i], baseUrl, seen, result);
	}
	var items = doc.querySelectorAll('div.itg.gld > div.gl1t, div.itg > div.gl1t');
	for (var j = 0; j < items.length; j++) {
		parseListingItem(items[j], baseUrl, seen, result);
	}
	return result;
}

export {
	GALLERY_PATH_RE,
	GALLERY_HREF_RE,
	parseGalleryRefFromUrl,
	isGalleryUrl,
	isListingDoc,
	parseListingRows
};
