import { esc } from './format.js';

var SPLIT_THUMB_WIDTH = 64;
var SPLIT_THUMB_HEIGHT = 80;

function round(value, digits) {
	var factor = Math.pow(10, digits === undefined ? 2 : digits);
	return Math.round(Number(value) * factor) / factor;
}

function spriteInnerHtml(url, sprite, boxW, boxH, fit) {
	var w = Number(sprite && sprite.w) || 0;
	var h = Number(sprite && sprite.h) || 0;
	if (!url || w <= 0 || h <= 0) return '';
	var scale = fit === 'contain' ? Math.min(boxW / w, boxH / h) : Math.max(boxW / w, boxH / h);
	var left = (boxW - w * scale) / 2;
	var top = (boxH - h * scale) / 2;
	var x = Math.max(0, Number(sprite.x) || 0);
	var y = Math.max(0, Number(sprite.y) || 0);
	var style = 'left:' + round(left) + 'px;top:' + round(top) + 'px;width:' + round(w) + 'px;height:' + round(h) + 'px;' +
		'background-image:url("' + url + '");background-position:-' + round(x) + 'px -' + round(y) + 'px;' +
		'transform:scale(' + round(scale, 4) + ')';
	return '<span class="ehD-sprite-inner" style="' + esc(style) + '"></span>';
}

function sharedThumbUrls(pages) {
	var counts = {};
	for (var i = 0; i < (pages || []).length; i++) {
		var page = pages[i];
		if (!page || !page.thumb) continue;
		counts[page.thumb] = (counts[page.thumb] || 0) + 1;
	}
	var shared = new Set();
	Object.keys(counts).forEach(function (url) {
		if (counts[url] > 1) shared.add(url);
	});
	return shared;
}

function looksLikeSpriteSheetUrl(url) {
	return /\/c2\/[^/?#]+\/[^/?#]+-\d+\.webp(?:[?#]|$)/i.test(String(url || ''));
}

function isSheetThumb(page, shared) {
	if (!page || !page.thumb) return false;
	if (page.sprite && Number(page.sprite.w) > 0 && Number(page.sprite.h) > 0) return false;
	if (shared && shared.has(page.thumb)) return true;
	return looksLikeSpriteSheetUrl(page.thumb);
}

function renderCoverThumb(thumb, sprite, boxW, boxH, cls) {
	var extra = cls ? ' ' + cls : '';
	if (thumb && sprite && Number(sprite.w) > 0 && Number(sprite.h) > 0) {
		return '<span class="ehD-cover ehD-cover--sprite' + extra + '">' + spriteInnerHtml(thumb, sprite, boxW, boxH, 'cover') + '</span>';
	}
	if (thumb && !looksLikeSpriteSheetUrl(thumb)) {
		return '<span class="ehD-cover' + extra + '"><img src="' + esc(thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></span>';
	}
	return '<span class="ehD-cover' + extra + '"></span>';
}

export {
	SPLIT_THUMB_WIDTH,
	SPLIT_THUMB_HEIGHT,
	spriteInnerHtml,
	sharedThumbUrls,
	looksLikeSpriteSheetUrl,
	isSheetThumb,
	renderCoverThumb
};
