import { decodeImage } from './download/image-convert.js';
import { containsQr } from './qr-filter.js';

var MIME_BY_EXTENSION = {
	webp: 'image/webp',
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	png: 'image/png',
	gif: 'image/gif',
	avif: 'image/avif',
	bmp: 'image/bmp'
};

function guessImageMime(fileNameOrUrl) {
	var text = String(fileNameOrUrl == null ? '' : fileNameOrUrl);
	var clean = text.split(/[?#]/)[0];
	var slash = clean.lastIndexOf('/');
	if (slash >= 0) clean = clean.slice(slash + 1);
	var dot = clean.lastIndexOf('.');
	if (dot < 0) return '';
	var ext = clean.slice(dot + 1).toLowerCase();
	return MIME_BY_EXTENSION[ext] || '';
}

function parseContentTypeHeader(headers) {
	if (!headers) return '';
	var text = typeof headers === 'string' ? headers : '';
	var match = text.match(/content-type:\s*([^\r\n;]+)/i);
	return match ? match[1].trim() : '';
}

function resolveCropRect(sprite, width, height) {
	if (!sprite) return { x: 0, y: 0, w: width, h: height };
	var x = Number(sprite.x);
	var y = Number(sprite.y);
	var w = Number(sprite.w);
	var h = Number(sprite.h);
	if (!isFinite(x) || !isFinite(y) || !(w > 0) || !(h > 0)) return null;
	if (x < 0 || y < 0 || x + w > width + 0.5 || y + h > height + 0.5) return null;
	return {
		x: Math.max(0, x),
		y: Math.max(0, y),
		w: Math.min(w, width - Math.max(0, x)),
		h: Math.min(h, height - Math.max(0, y))
	};
}

function computeTargetSize(width, height, maxDimension) {
	var scale = 1;
	var maxDim = Number(maxDimension) || 0;
	if (maxDim > 0) {
		var longest = Math.max(width, height);
		if (longest > maxDim) scale = maxDim / longest;
	}
	return {
		width: Math.max(1, Math.round(width * scale)),
		height: Math.max(1, Math.round(height * scale))
	};
}

function readSourceImageData(source, width, height, options) {
	options = options || {};
	var crop = options.crop !== undefined ? options.crop : resolveCropRect(options.sprite, width, height);
	if (!crop || !(crop.w > 0) || !(crop.h > 0)) return null;
	var target = computeTargetSize(crop.w, crop.h, options.maxDimension);
	var win = options.win !== undefined ? options.win : (typeof window !== 'undefined' ? window : null);
	var doc = options.document !== undefined ? options.document : (win && win.document ? win.document : (typeof document !== 'undefined' ? document : null));
	var canvas = null;
	try {
		if (typeof options.createCanvas === 'function') canvas = options.createCanvas(target.width, target.height);
		else if (doc && typeof doc.createElement === 'function') canvas = doc.createElement('canvas');
		if (!canvas) return null;
		canvas.width = target.width;
		canvas.height = target.height;
		var ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
		if (!ctx) return null;
		if (typeof ctx.clearRect === 'function') ctx.clearRect(0, 0, target.width, target.height);
		ctx.drawImage(source, crop.x, crop.y, crop.w, crop.h, 0, 0, target.width, target.height);
		if (typeof ctx.getImageData !== 'function') return null;
		var imageData = ctx.getImageData(0, 0, target.width, target.height);
		if (!imageData || !imageData.data) return null;
		return { data: imageData.data, width: target.width, height: target.height };
	}
	catch (e) {
		return null;
	}
	finally {
		if (canvas) {
			try {
				canvas.width = 0;
				canvas.height = 0;
			}
			catch (e) {}
		}
	}
}

function detectQrInSource(source, width, height, options) {
	var pixels = readSourceImageData(source, width, height, options);
	if (!pixels) return null;
	return containsQr(pixels.data, pixels.width, pixels.height);
}

function detectQrInBlob(blob, options) {
	options = options || {};
	var win = options.win !== undefined ? options.win : (typeof window !== 'undefined' ? window : null);
	var doc = options.document !== undefined ? options.document : (win && win.document ? win.document : (typeof document !== 'undefined' ? document : null));
	return Promise.resolve().then(function () {
		return decodeImage(blob, options, win, doc);
	}).then(function (decoded) {
		try {
			return detectQrInSource(decoded.source, decoded.width, decoded.height, options);
		}
		finally {
			if (decoded && typeof decoded.release === 'function') {
				try { decoded.release(); } catch (e) {}
			}
		}
	}).catch(function () {
		return null;
	});
}

function detectQrInBytes(bytes, options) {
	options = options || {};
	if (!bytes) return Promise.resolve(null);
	return Promise.resolve().then(function () {
		var type = options.contentType || guessImageMime(options.fileName || '');
		var blob;
		try {
			blob = type ? new Blob([bytes], { type: type }) : new Blob([bytes]);
		}
		catch (e) {
			return null;
		}
		return detectQrInBlob(blob, options);
	});
}

export {
	guessImageMime,
	parseContentTypeHeader,
	resolveCropRect,
	computeTargetSize,
	readSourceImageData,
	detectQrInSource,
	detectQrInBlob,
	detectQrInBytes
};
