import { IMAGE_CONVERT_MODES, IMAGE_CONVERT_JPEG_QUALITY } from '../constants.js';

var TARGET_FORMATS = {
	jpeg: { mode: 'jpeg', mime: 'image/jpeg', ext: 'jpg', quality: IMAGE_CONVERT_JPEG_QUALITY },
	png: { mode: 'png', mime: 'image/png', ext: 'png' }
};

var MIME_FORMATS = {
	'image/jpeg': 'jpeg',
	'image/jpg': 'jpeg',
	'image/pjpeg': 'jpeg',
	'image/png': 'png',
	'image/apng': 'png',
	'image/x-png': 'png',
	'image/gif': 'gif',
	'image/webp': 'webp',
	'image/bmp': 'bmp',
	'image/x-ms-bmp': 'bmp',
	'image/avif': 'avif',
	'image/tiff': 'tiff',
	'image/svg+xml': 'svg',
	'image/heic': 'heic',
	'image/heif': 'heif',
	'image/x-icon': 'ico',
	'image/vnd.microsoft.icon': 'ico'
};

var EXTENSION_FORMATS = {
	jpg: 'jpeg',
	jpeg: 'jpeg',
	jpe: 'jpeg',
	jfif: 'jpeg',
	pjpeg: 'jpeg',
	png: 'png',
	apng: 'png',
	gif: 'gif',
	webp: 'webp',
	bmp: 'bmp',
	dib: 'bmp',
	avif: 'avif',
	tif: 'tiff',
	tiff: 'tiff',
	svg: 'svg',
	heic: 'heic',
	heif: 'heif',
	ico: 'ico',
	jxl: 'jxl'
};

function normalizeConvertMode(mode) {
	return IMAGE_CONVERT_MODES.indexOf(mode) >= 0 ? mode : 'none';
}

function formatFromContentType(contentType) {
	if (!contentType) return null;
	var value = String(contentType).trim().toLowerCase();
	if (!value) return null;
	var semi = value.indexOf(';');
	if (semi >= 0) value = value.slice(0, semi).trim();
	if (MIME_FORMATS[value]) return MIME_FORMATS[value];
	if (value.indexOf('image/') === 0) {
		var subtype = value.slice(6).trim();
		if (!subtype) return null;
		return EXTENSION_FORMATS[subtype] || subtype;
	}
	return null;
}

function getFileExtension(fileName) {
	var name = String(fileName == null ? '' : fileName);
	var slash = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
	var base = slash >= 0 ? name.slice(slash + 1) : name;
	var dot = base.lastIndexOf('.');
	if (dot <= 0 || dot === base.length - 1) return '';
	return base.slice(dot + 1).toLowerCase();
}

function formatFromFileName(fileName) {
	var ext = getFileExtension(fileName);
	if (!ext) return null;
	return EXTENSION_FORMATS[ext] || ext;
}

function detectImageFormat(contentType, fileName) {
	var fromType = formatFromContentType(contentType);
	if (fromType) return fromType;
	return formatFromFileName(fileName);
}

function needsImageConversion(mode, contentType, fileName) {
	var target = normalizeConvertMode(mode);
	if (target === 'none') return false;
	return detectImageFormat(contentType, fileName) !== target;
}

function replaceFileExtension(fileName, ext) {
	var name = String(fileName == null ? '' : fileName);
	if (!name) return name;
	var slash = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
	var dir = slash >= 0 ? name.slice(0, slash + 1) : '';
	var base = slash >= 0 ? name.slice(slash + 1) : name;
	var dot = base.lastIndexOf('.');
	if (dot > 0) base = base.slice(0, dot);
	var previousDot = base.lastIndexOf('.');
	if (previousDot > 0 && EXTENSION_FORMATS[base.slice(previousDot + 1).toLowerCase()]) {
		base = base.slice(0, previousDot);
	}
	return dir + base + '.' + ext;
}

function getConvertedFileName(fileName, mode) {
	var target = TARGET_FORMATS[normalizeConvertMode(mode)];
	if (!target) return String(fileName == null ? '' : fileName);
	return replaceFileExtension(fileName, target.ext);
}

function mimeForFormat(format) {
	if (!format) return '';
	if (format === 'jpeg') return 'image/jpeg';
	if (format === 'png') return 'image/png';
	if (format === 'gif') return 'image/gif';
	if (format === 'webp') return 'image/webp';
	if (format === 'bmp') return 'image/bmp';
	if (format === 'avif') return 'image/avif';
	if (format === 'svg') return 'image/svg+xml';
	if (format === 'tiff') return 'image/tiff';
	return 'image/' + format;
}

function toArrayBuffer(data) {
	if (data === null || data === undefined) return Promise.resolve(new ArrayBuffer(0));
	var tag = Object.prototype.toString.call(data);
	if (tag === '[object ArrayBuffer]') return Promise.resolve(data);
	if (ArrayBuffer.isView(data)) {
		return Promise.resolve(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
	}
	if (typeof data.arrayBuffer === 'function') {
		return Promise.resolve().then(function () {
			return data.arrayBuffer();
		});
	}
	if (typeof FileReader !== 'undefined') {
		return new Promise(function (resolve, reject) {
			try {
				var reader = new FileReader();
				reader.onload = function () { resolve(reader.result); };
				reader.onerror = function () { reject(reader.error || new Error('Failed to read image data')); };
				reader.readAsArrayBuffer(data);
			}
			catch (error) {
				reject(error);
			}
		});
	}
	return Promise.reject(new Error('Unsupported image data'));
}

function decodeWithBitmap(blob, createBitmap) {
	return Promise.resolve().then(function () {
		return createBitmap(blob);
	}).then(function (bitmap) {
		if (!bitmap || !(bitmap.width > 0) || !(bitmap.height > 0)) {
			if (bitmap && typeof bitmap.close === 'function') {
				try { bitmap.close(); } catch (e) {}
			}
			throw new Error('Decoded image has invalid dimensions');
		}
		return {
			source: bitmap,
			width: bitmap.width,
			height: bitmap.height,
			release: function () {
				try {
					if (typeof bitmap.close === 'function') bitmap.close();
				}
				catch (e) {}
			}
		};
	});
}

function resolveUrlApi(win) {
	var urlApi = win && win.URL ? win.URL : (typeof URL !== 'undefined' ? URL : null);
	return {
		create: urlApi && typeof urlApi.createObjectURL === 'function' ? urlApi.createObjectURL.bind(urlApi) : null,
		revoke: urlApi && typeof urlApi.revokeObjectURL === 'function' ? urlApi.revokeObjectURL.bind(urlApi) : null
	};
}

function decodeWithImageElement(blob, options, win, doc) {
	return new Promise(function (resolve, reject) {
		var createImage = options.createImage || function () { return doc.createElement('img'); };
		var urls = resolveUrlApi(win);
		var createUrl = options.createObjectURL || urls.create;
		var revokeUrl = options.revokeObjectURL || urls.revoke;
		if (!createUrl) {
			reject(new Error('URL.createObjectURL is unavailable'));
			return;
		}
		var img = null;
		var url = null;
		var settled = false;
		function revoke() {
			if (!url) return;
			var target = url;
			url = null;
			try {
				if (revokeUrl) revokeUrl(target);
			}
			catch (e) {}
		}
		function cleanup() {
			try {
				if (img) {
					img.onload = null;
					img.onerror = null;
				}
			}
			catch (e) {}
			revoke();
		}
		try {
			img = createImage();
			img.onload = function () {
				if (settled) return;
				settled = true;
				var width = img.naturalWidth || img.width;
				var height = img.naturalHeight || img.height;
				if (!(width > 0) || !(height > 0)) {
					cleanup();
					reject(new Error('Decoded image has invalid dimensions'));
					return;
				}
				resolve({
					source: img,
					width: width,
					height: height,
					release: function () {
						try {
							img.onload = null;
							img.onerror = null;
						}
						catch (e) {}
						try {
							if ('src' in img) img.src = '';
						}
						catch (e) {}
						revoke();
					}
				});
			};
			img.onerror = function () {
				if (settled) return;
				settled = true;
				cleanup();
				reject(new Error('Image decode failed'));
			};
			url = createUrl(blob);
			img.src = url;
		}
		catch (error) {
			if (settled) return;
			settled = true;
			cleanup();
			reject(error);
		}
	});
}

function decodeImage(blob, options, win, doc) {
	var createBitmap;
	if (options.createImageBitmap !== undefined) createBitmap = options.createImageBitmap;
	else createBitmap = win && typeof win.createImageBitmap === 'function' ? win.createImageBitmap.bind(win) : null;
	if (typeof createBitmap === 'function') return decodeWithBitmap(blob, createBitmap);
	return decodeWithImageElement(blob, options, win, doc);
}

function encodeCanvas(canvas, target) {
	return new Promise(function (resolve, reject) {
		if (typeof canvas.toBlob !== 'function') {
			reject(new Error('canvas.toBlob is unavailable'));
			return;
		}
		var settled = false;
		function done(blob) {
			if (settled) return;
			settled = true;
			if (!blob) {
				reject(new Error('canvas.toBlob returned null'));
				return;
			}
			resolve(blob);
		}
		try {
			if (target.quality !== undefined) canvas.toBlob(done, target.mime, target.quality);
			else canvas.toBlob(done, target.mime);
		}
		catch (error) {
			if (settled) return;
			settled = true;
			reject(error);
		}
	});
}

function defaultLog(message, error) {
	if (typeof console !== 'undefined' && typeof console.warn === 'function') {
		console.warn(message, error);
	}
}

function convertImageBytes(data, options) {
	options = options || {};
	var mode = normalizeConvertMode(options.mode);
	var fileName = options.fileName == null ? '' : String(options.fileName);
	var target = TARGET_FORMATS[mode];
	if (!target) {
		return Promise.resolve({ data: data, converted: false, mode: 'none', fileName: fileName, skipped: true });
	}
	var contentType = options.contentType ? String(options.contentType) : '';
	var sourceFormat = detectImageFormat(contentType, fileName);
	if (sourceFormat === mode) {
		return Promise.resolve({
			data: data,
			converted: false,
			mode: mode,
			fileName: fileName,
			mime: target.mime,
			format: mode,
			skipped: true
		});
	}
	var log = typeof options.log === 'function' ? options.log : defaultLog;
	var win = options.win !== undefined ? options.win : (typeof window !== 'undefined' ? window : null);
	var doc = options.document !== undefined
		? options.document
		: (win && win.document ? win.document : (typeof document !== 'undefined' ? document : null));
	var decoded = null;
	var canvas = null;
	return Promise.resolve().then(function () {
		return toArrayBuffer(data);
	}).then(function (bytes) {
		var blobType = contentType || mimeForFormat(sourceFormat);
		var blob = blobType ? new Blob([bytes], { type: blobType }) : new Blob([bytes]);
		return decodeImage(blob, options, win, doc);
	}).then(function (result) {
		decoded = result;
		if (!result || !(result.width > 0) || !(result.height > 0)) {
			throw new Error('Decoded image has invalid dimensions');
		}
		var createCanvas = options.createCanvas || function () {
			if (!doc || typeof doc.createElement !== 'function') throw new Error('Canvas is unavailable');
			return doc.createElement('canvas');
		};
		canvas = createCanvas();
		if (!canvas) throw new Error('Canvas is unavailable');
		canvas.width = result.width;
		canvas.height = result.height;
		var ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
		if (!ctx) throw new Error('Canvas 2D context is unavailable');
		if (mode === 'jpeg') {
			ctx.fillStyle = '#ffffff';
			ctx.fillRect(0, 0, result.width, result.height);
		}
		else if (typeof ctx.clearRect === 'function') {
			ctx.clearRect(0, 0, result.width, result.height);
		}
		ctx.drawImage(result.source, 0, 0, result.width, result.height);
		return encodeCanvas(canvas, target);
	}).then(function (outputBlob) {
		return toArrayBuffer(outputBlob);
	}).then(function (outBytes) {
		return {
			data: outBytes,
			converted: true,
			mode: mode,
			mime: target.mime,
			ext: target.ext,
			format: mode,
			sourceFormat: sourceFormat,
			fileName: replaceFileExtension(fileName, target.ext),
			byteLength: outBytes.byteLength
		};
	}).catch(function (error) {
		log('[EHD] Image conversion failed; keeping original bytes.', error);
		return {
			data: data,
			converted: false,
			failed: true,
			mode: mode,
			fileName: fileName,
			sourceFormat: sourceFormat,
			error: error
		};
	}).then(function (result) {
		if (decoded && typeof decoded.release === 'function') {
			try { decoded.release(); } catch (e) {}
		}
		decoded = null;
		if (canvas) {
			try {
				canvas.width = 0;
				canvas.height = 0;
			}
			catch (e) {}
		}
		canvas = null;
		return result;
	});
}

export {
	IMAGE_CONVERT_MODES,
	normalizeConvertMode,
	formatFromContentType,
	formatFromFileName,
	detectImageFormat,
	needsImageConversion,
	replaceFileExtension,
	getConvertedFileName,
	convertImageBytes
};
