import jsQR from '../vendor/jsqr.js';
import { parsePagesRange } from './parse/pages-range.js';

function decodeQr(imageData, width, height) {
	if (!imageData || !(width > 0) || !(height > 0)) return null;
	var data = imageData.data || imageData;
	if (!data || typeof data.length !== 'number' || data.length < width * height * 4) return null;
	try {
		return jsQR(data, width, height, { inversionAttempts: 'attemptBoth' });
	}
	catch (e) {
		return null;
	}
}

function containsQr(imageData, width, height) {
	return !!decodeQr(imageData, width, height);
}

function normalizePageList(values) {
	var source = Array.isArray(values) ? values : (values === undefined || values === null ? [] : [values]);
	var seen = {};
	var result = [];
	for (var i = 0; i < source.length; i++) {
		var page = Math.round(Number(source[i]) || 0);
		if (page < 1 || seen[page]) continue;
		seen[page] = true;
		result.push(page);
	}
	result.sort(function (a, b) { return a - b; });
	return result;
}

function mergeExcludedPages(existing, detected) {
	return normalizePageList((Array.isArray(existing) ? existing : []).concat(Array.isArray(detected) ? detected : []));
}

function qrPagesInRange(qrPages, rangeText, totalPages) {
	var total = Number(totalPages) || 0;
	var qr = normalizePageList(qrPages);
	if (!qr.length) return [];
	var text = String(rangeText == null ? '' : rangeText).trim();
	if (!text) {
		if (total <= 0) return qr.slice();
		return qr.filter(function (page) { return page >= 1 && page <= total; });
	}
	if (total <= 0) return [];
	var parsed = parsePagesRange(text, total);
	if (parsed.error) return [];
	var selected = new Set(parsed.pages);
	return qr.filter(function (page) { return page >= 1 && page <= total && selected.has(page); });
}

export {
	decodeQr,
	containsQr,
	normalizePageList,
	mergeExcludedPages,
	qrPagesInRange
};
