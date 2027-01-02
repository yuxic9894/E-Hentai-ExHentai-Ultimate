import { t } from '../i18n/index.js';

var GALLERY_INFO_SCHEMA_VERSION = 1;
var ZIP_COMMENT_MAX_BYTES = 65535;
var META_INFO_TXT_NAME = 'info.txt';
var META_INFO_JSON_NAME = 'info.json';

function normalizeText(value) {
	return value == null ? '' : String(value).trim();
}

function normalizeNumber(value) {
	var num = Number(value);
	return isFinite(num) ? num : 0;
}

function normalizeTags(tags) {
	if (!Array.isArray(tags)) return [];
	var out = [];
	for (var i = 0; i < tags.length; i++) {
		var text = normalizeText(tags[i]);
		if (text) out.push(text);
	}
	return out;
}

function buildGalleryInfo(ctx, options) {
	ctx = ctx || {};
	options = options || {};
	var pages = normalizeNumber(ctx.pages);
	if (!pages && Array.isArray(ctx.pageList)) pages = ctx.pageList.length;
	var selectedPages = options.selectedPages === undefined || options.selectedPages === null
		? pages
		: normalizeNumber(options.selectedPages);
	return {
		schemaVersion: GALLERY_INFO_SCHEMA_VERSION,
		gid: normalizeText(ctx.gid),
		token: normalizeText(ctx.token),
		url: normalizeText(ctx.url),
		host: normalizeText(ctx.host),
		title: normalizeText(ctx.title),
		subtitle: normalizeText(ctx.subtitle),
		category: normalizeText(ctx.category),
		uploader: normalizeText(ctx.uploader),
		posted: normalizeText(ctx.posted),
		pages: pages,
		tags: normalizeTags(ctx.tags),
		fileSizeKB: normalizeNumber(ctx.fileSizeKB),
		selectedPages: selectedPages,
		downloadedAt: normalizeText(options.downloadedAt) || new Date().toISOString(),
		scriptVersion: normalizeText(options.scriptVersion)
	};
}

function formatGalleryInfoJson(info) {
	return JSON.stringify(info, null, 2) + '\n';
}

function formatFileSize(kb) {
	var num = normalizeNumber(kb);
	var rounded = Math.round(num * 100) / 100;
	if (rounded >= 1024) return (rounded / 1024).toFixed(2) + ' MB (' + rounded + ' KB)';
	return rounded + ' KB';
}

function formatGalleryInfoText(info) {
	info = info || {};
	var sep = t('meta.separator');
	var lines = [];
	function add(labelKey, value) {
		if (value === undefined || value === null || value === '') return;
		lines.push(t(labelKey) + sep + value);
	}
	add('meta.title', info.title);
	add('meta.subtitle', info.subtitle);
	add('meta.category', info.category);
	add('meta.uploader', info.uploader);
	add('meta.posted', info.posted);
	add('meta.pages', info.pages);
	add('meta.selectedPages', info.selectedPages);
	add('meta.fileSize', formatFileSize(info.fileSizeKB));
	add('meta.gid', info.gid);
	add('meta.token', info.token);
	add('meta.url', info.url);
	add('meta.host', info.host);
	var tags = Array.isArray(info.tags) ? info.tags : [];
	if (tags.length) add('meta.tags', tags.join(', '));
	add('meta.downloadedAt', info.downloadedAt);
	add('meta.scriptVersion', info.scriptVersion);
	return lines.join('\n') + (lines.length ? '\n' : '');
}

function utf8ByteLength(codePoint) {
	if (codePoint < 0x80) return 1;
	if (codePoint < 0x800) return 2;
	if (codePoint < 0x10000) return 3;
	return 4;
}

function truncateUtf8(str, maxBytes) {
	str = String(str == null ? '' : str);
	maxBytes = Math.floor(Number(maxBytes) || 0);
	if (maxBytes <= 0) return '';
	var bytes = 0;
	var index = 0;
	while (index < str.length) {
		var codePoint = str.codePointAt(index);
		var size = utf8ByteLength(codePoint);
		if (bytes + size > maxBytes) break;
		bytes += size;
		index += codePoint > 0xffff ? 2 : 1;
	}
	if (index >= str.length) return str;
	var ellipsis = '…';
	var limit = maxBytes - 3;
	if (limit <= 0) return '';
	var cut = 0;
	var used = 0;
	var pos = 0;
	while (pos < str.length) {
		var cp = str.codePointAt(pos);
		var cpSize = utf8ByteLength(cp);
		if (used + cpSize > limit) break;
		used += cpSize;
		pos += cp > 0xffff ? 2 : 1;
		cut = pos;
	}
	return str.slice(0, cut) + ellipsis;
}

function formatGalleryInfoComment(info) {
	info = info || {};
	var lines = [];
	var title = normalizeText(info.title);
	var subtitle = normalizeText(info.subtitle);
	if (title) lines.push(title);
	if (subtitle && subtitle !== title) lines.push(subtitle);
	var url = normalizeText(info.url);
	if (url) lines.push(url);
	var tags = normalizeTags(info.tags);
	if (tags.length) lines.push(t('meta.tags') + t('meta.separator') + tags.join(', '));
	if (!lines.length) return '';
	return truncateUtf8(lines.join('\n'), ZIP_COMMENT_MAX_BYTES);
}

function buildZipMeta(info, flags) {
	flags = flags || {};
	var files = [];
	if (flags.txt) files.push({ name: META_INFO_TXT_NAME, content: formatGalleryInfoText(info) });
	if (flags.json) files.push({ name: META_INFO_JSON_NAME, content: formatGalleryInfoJson(info) });
	var comment = flags.comment ? formatGalleryInfoComment(info) : '';
	return { files: files, comment: comment };
}

function makeUniqueZipName(name, usedLower) {
	var base = name || 'file';
	var candidate = base;
	var counter = 1;
	while (usedLower.has(candidate.toLowerCase())) {
		counter++;
		var dot = base.lastIndexOf('.');
		if (dot > 0) candidate = base.slice(0, dot) + ' (' + counter + ')' + base.slice(dot);
		else candidate = base + ' (' + counter + ')';
	}
	usedLower.add(candidate.toLowerCase());
	return candidate;
}

export {
	GALLERY_INFO_SCHEMA_VERSION,
	ZIP_COMMENT_MAX_BYTES,
	META_INFO_TXT_NAME,
	META_INFO_JSON_NAME,
	buildGalleryInfo,
	formatGalleryInfoJson,
	formatGalleryInfoText,
	formatGalleryInfoComment,
	truncateUtf8,
	buildZipMeta,
	makeUniqueZipName
};
