var GALLERY_PATH_RE = /\/g\/(\d+)\/([0-9a-f]{10})\/?$/i;
var GALLERY_HREF_RE = /\/g\/(\d+)\/([0-9a-f]{10})\/?/i;
var PAGES_RE = /^(\d[\d,]*)\s+pages?$/i;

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
	return !!doc.querySelector('table.itg');
}

function parseListingRows(doc, baseUrl) {
	if (!doc || typeof doc.querySelectorAll !== 'function') return [];
	var rows = doc.querySelectorAll('table.itg tr');
	var result = [];
	var seen = {};
	for (var i = 0; i < rows.length; i++) {
		var row = rows[i];
		var link = row.querySelector('td.gl3c.glname a[href*="/g/"]') || row.querySelector('td.gl3c a[href*="/g/"]');
		if (!link) continue;
		var href = link.getAttribute('href') || '';
		var match = href.match(GALLERY_HREF_RE);
		if (!match) continue;
		var gid = match[1];
		var token = match[2].toLowerCase();
		if (seen[gid]) continue;

		var titleNode = row.querySelector('td.gl3c .glink');
		var title = trimText(titleNode && titleNode.textContent);
		if (!title) title = trimText(link.getAttribute('title'));
		if (!title) {
			var img = row.querySelector('td.gl3c img[alt]');
			if (img) title = trimText(img.getAttribute('alt'));
		}
		if (!title) continue;

		var pages = null;
		var metaCell = row.querySelector('td.gl4c');
		if (metaCell) {
			var divs = metaCell.querySelectorAll('div');
			for (var d = 0; d < divs.length; d++) {
				var text = trimText(divs[d].textContent);
				var pagesMatch = text.match(PAGES_RE);
				if (pagesMatch) {
					pages = Number(pagesMatch[1].replace(/,/g, ''));
					if (!isFinite(pages)) pages = null;
					break;
				}
			}
		}

		var uploaderNode = row.querySelector('td.gl4c a[href*="/uploader/"]');
		var uploader = trimText(uploaderNode && uploaderNode.textContent);

		var categoryNode = row.querySelector('td.gl1c .cn');
		var category = trimText(categoryNode && categoryNode.textContent);

		var thumb = '';
		var thumbImg = row.querySelector('td.gl2c img[data-src], td.gl2c img[src]');
		if (thumbImg) {
			var dataSrc = thumbImg.getAttribute('data-src');
			var src = thumbImg.getAttribute('src');
			var candidate = dataSrc && dataSrc.indexOf('data:') !== 0 ? dataSrc : (src && src.indexOf('data:') !== 0 ? src : '');
			if (candidate) thumb = resolveUrl(candidate, baseUrl);
		}

		var url = resolveUrl(href, baseUrl);
		var ref = parseGalleryRefFromUrl(url);
		if (ref) {
			url = ref.url;
		}
		seen[gid] = true;
		result.push({
			gid: gid,
			token: token,
			url: url,
			host: hostOf(url),
			title: title,
			pages: pages,
			category: category,
			uploader: uploader,
			thumb: thumb
		});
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
