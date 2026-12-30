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

function pickImgSrc(img) {
	if (!img) return '';
	var dataSrc = img.getAttribute('data-src');
	var src = img.getAttribute('src');
	if (dataSrc && dataSrc.indexOf('data:') !== 0) return dataSrc;
	if (src && src.indexOf('data:') !== 0) return src;
	return '';
}

export {
	resolveUrl,
	hostOf,
	pickImgSrc
};
