import { ehDownloadRegex } from './regex.js';
import { replaceHTMLEntites } from './html-entities.js';
import { ESTIMATED_PAGE_SIZE_MB } from './constants.js';
import { countSelectedPages } from './download-list.js';
import { resolveZipPartBudgetBytes, estimateZipPartCount, formatZipPartName } from './zip/part-policy.js';

var FULL_WIDTH_REPLACEMENTS = {
	':': '：',
	'"': '＂',
	'*': '＊',
	'?': '？',
	'|': '｜',
	'<': '＜',
	'>': '＞',
	'/': '／',
	'\\': '＼',
	'~': '～',
	'\n': '-'
};

function getSafeName(str, ignoreSlash, useFullWidth) {
	return String(str == null ? '' : str).trim().replace(ehDownloadRegex.dangerChars, function(match) {
		if (ignoreSlash && (match === '/' || match === '\\')) {
			return match;
		}
		return useFullWidth ? FULL_WIDTH_REPLACEMENTS[match] : '-';
	});
}

// replace dir name and zip filename
function getReplacedName(str, meta) {
	meta = meta || {};
	var title = meta.title || '';
	var subtitle = meta.subtitle || '';
	var category = (meta.category || '').trim().toUpperCase();
	var safeTitle = getSafeName(title, false, meta.useFullWidth);
	var replacements = {
		gid: meta.gid || '',
		token: meta.token || '',
		title: safeTitle,
		subtitle: subtitle ? getSafeName(subtitle, false, meta.useFullWidth) : safeTitle,
		category: category,
		uploader: getSafeName(meta.uploader || '', false, meta.useFullWidth)
	};
	return replaceHTMLEntites(String(str || '').replace(/\{(gid|token|title|subtitle|category|uploader)\}/gi, function(match, key) {
		return replacements[key.toLowerCase()];
	}));
}

function allocateImageName(elem, seen, opts) {
	if (!elem) return;
	var base = elem._imageName != null ? elem._imageName : elem.imageName;
	if (opts.needNumberImages) {
		elem.imageName = elem.imageNumber + (opts.numberSeparator || '') + base;
		return;
	}
	var key = base.toLowerCase();
	var entry = seen.get(key);
	if (!entry) {
		seen.set(key, { count: 1 });
		elem.imageName = base;
		return;
	}
	entry.count++;
	var dot = base.lastIndexOf('.');
	elem.imageName = dot > 0
		? base.slice(0, dot) + ' (' + entry.count + ')' + base.slice(dot)
		: base + ' (' + entry.count + ')';
}

// rename images that have the same name
function renameImages(imageList, opts) {
	var seen = new Map();
	imageList.forEach(function(elem) {
		allocateImageName(elem, seen, opts);
	});
}

function formatImageNumber(opts) {
	if (!opts.enabled) return '';
	var useRange = !opts.numberRealIndex && opts.pagesRangeLength > 0;
	var len = (useRange ? opts.pagesRangeLength : opts.pageURLsLength).toString().length;
	var padding = new Array(len < 3 ? len + 1 : len).join('0');
	var value = useRange ? opts.index + 1 : opts.realIndex;
	return (padding + value).slice(0 - len);
}

function sanitizeZipPath(dirName) {
	var raw = String(dirName == null ? '' : dirName).replace(/\\/g, '/');
	var segments = raw.split('/').filter(function(segment) {
		return segment !== '' && segment !== '.' && segment !== '..';
	}).map(function(segment) {
		return getSafeName(segment);
	}).filter(function(segment) {
		return segment !== '';
	});
	return segments.join('/');
}

function sanitizeZipFileName(fileName) {
	var path = sanitizeZipPath(fileName);
	if (!path) return '';
	return path.split('/').join('-');
}

function estimateOutputPartCount(meta, options) {
	var totalPages = Number(meta.totalPages || meta.pages) || 0;
	var sizeKB = Number(meta.sizeKB != null ? meta.sizeKB : meta.fileSizeKB) || 0;
	var selectedPages = totalPages > 0 ? countSelectedPages(options, totalPages) : 0;
	var estimatedBytes;
	if (sizeKB > 0) {
		var ratio = totalPages > 0 && selectedPages > 0 && selectedPages < totalPages ? selectedPages / totalPages : 1;
		estimatedBytes = sizeKB * 1024 * ratio;
	}
	else {
		estimatedBytes = (selectedPages || totalPages) * ESTIMATED_PAGE_SIZE_MB * 1024 * 1024;
	}
	var deviceMemory = typeof navigator !== 'undefined' && navigator ? navigator.deviceMemory : undefined;
	return estimateZipPartCount(estimatedBytes, resolveZipPartBudgetBytes(deviceMemory));
}

function computeOutputName(meta, options, setting) {
	meta = meta || {};
	options = options || {};
	setting = setting || {};
	var fileNameTemplate = options.fileName || setting['file-name'] || '{title}';
	var dirNameTemplate = options.dirName || setting['dir-name'] || '{gid}_{token}';
	var replacements = {
		gid: meta.gid || '',
		token: meta.token || '',
		title: meta.title || '',
		subtitle: meta.subtitle || '',
		category: meta.category || '',
		uploader: meta.uploader || '',
		useFullWidth: false
	};
	var dirName = sanitizeZipPath(getReplacedName(dirNameTemplate, replacements));
	var fileName = sanitizeZipFileName(getReplacedName(fileNameTemplate, replacements));
	if (!fileName) fileName = sanitizeZipFileName((meta.gid || '') + '_' + (meta.token || '')) || 'archive';
	var prefix = dirName ? dirName + '/' : '';
	var partCount = estimateOutputPartCount(meta, options);
	var outputName = partCount > 1
		? prefix + formatZipPartName(fileName, 1) + ' … ' + formatZipPartName(fileName, partCount)
		: prefix + fileName + '.zip';
	return { dirName: dirName, fileName: fileName, outputName: outputName };
}

export {
	getSafeName,
	getReplacedName,
	computeOutputName,
	renameImages,
	allocateImageName,
	formatImageNumber,
	sanitizeZipPath,
	sanitizeZipFileName
};
