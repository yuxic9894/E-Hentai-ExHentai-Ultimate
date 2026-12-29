import { fetchPageWithRetry } from './net/fetch-page.js';
import { parseImagePage } from './parse/image-page.js';
import { classifyImageResponse } from './parse/response.js';
import { gmRequest } from './net/gm-request.js';
import { VIEWER_IMAGE_CACHE_MAX_ENTRIES, VIEWER_IMAGE_CACHE_MAX_BYTES } from './constants.js';

function createViewerImageError(kind, message, extra) {
	var error = new Error(message || 'Viewer image error');
	error.name = 'ViewerImageError';
	error.kind = kind || 'unknown';
	if (extra) {
		Object.keys(extra).forEach(function (key) {
			error[key] = extra[key];
		});
	}
	return error;
}

function revokeViewerImageEntry(entry) {
	if (!entry || !entry.objectUrl) return;
	var revoke = entry.revokeObjectURL || (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function' ? URL.revokeObjectURL.bind(URL) : null);
	if (!revoke) return;
	try {
		revoke(entry.objectUrl);
	}
	catch (e) {}
}

function createViewerImageCache(maxEntries, maxBytes) {
	var limit = maxEntries === undefined || maxEntries === null ? VIEWER_IMAGE_CACHE_MAX_ENTRIES : Math.max(1, Number(maxEntries) || 1);
	var byteLimit = maxBytes === undefined || maxBytes === null ? VIEWER_IMAGE_CACHE_MAX_BYTES : Math.max(0, Number(maxBytes) || 0);
	var entries = new Map();
	var totalBytes = 0;
	function entryBytes(entry) {
		var size = entry && Number(entry.size);
		return isFinite(size) && size > 0 ? size : 0;
	}
	function get(key) {
		if (!entries.has(key)) return null;
		var entry = entries.get(key);
		entries.delete(key);
		entries.set(key, entry);
		return entry;
	}
	function set(key, entry) {
		if (entries.has(key)) {
			var previous = entries.get(key);
			entries.delete(key);
			totalBytes -= entryBytes(previous);
			if (previous !== entry) revokeViewerImageEntry(previous);
		}
		entries.set(key, entry);
		totalBytes += entryBytes(entry);
		while (entries.size > limit || (byteLimit > 0 && totalBytes > byteLimit && entries.size > 1)) {
			var oldestKey = entries.keys().next().value;
			var oldest = entries.get(oldestKey);
			entries.delete(oldestKey);
			totalBytes -= entryBytes(oldest);
			revokeViewerImageEntry(oldest);
		}
		return entry;
	}
	function remove(key) {
		if (!entries.has(key)) return false;
		var entry = entries.get(key);
		entries.delete(key);
		totalBytes -= entryBytes(entry);
		revokeViewerImageEntry(entry);
		return true;
	}
	function clear() {
		entries.forEach(function (entry) {
			revokeViewerImageEntry(entry);
		});
		entries.clear();
		totalBytes = 0;
	}
	return {
		get: get,
		set: set,
		delete: remove,
		clear: clear,
		has: function (key) { return entries.has(key); },
		size: function () { return entries.size; },
		bytes: function () { return totalBytes; },
		maxEntries: limit,
		maxBytes: byteLimit
	};
}

function inferMimeFromUrl(url) {
	var path = String(url || '').split(/[?#]/)[0];
	var match = path.match(/\.([a-z0-9]+)$/i);
	var ext = match ? match[1].toLowerCase() : '';
	if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
	if (ext === 'png') return 'image/png';
	if (ext === 'gif') return 'image/gif';
	if (ext === 'webp') return 'image/webp';
	if (ext === 'bmp') return 'image/bmp';
	if (ext === 'avif') return 'image/avif';
	if (ext === 'tif' || ext === 'tiff') return 'image/tiff';
	if (ext === 'apng') return 'image/apng';
	return '';
}

function decodeResponseText(response, mimeParts) {
	if (!response || !mimeParts || mimeParts[0] !== 'text') return '';
	try {
		if (typeof TextDecoder !== 'undefined') return new TextDecoder().decode(response);
	}
	catch (e) {}
	return '';
}

function handlePromise(handle) {
	if (handle && handle.promise && typeof handle.promise.then === 'function') return handle.promise;
	return handle;
}

function loadViewerFullImage(page, options) {
	options = options || {};
	if (!page || !page.url) {
		return {
			promise: Promise.reject(createViewerImageError('missing-page', 'Missing page URL')),
			abort: function () {}
		};
	}
	var fetchPageFn = options.fetchPage || fetchPageWithRetry;
	var parseFn = options.parseImagePage || parseImagePage;
	var requestFn = options.gmRequest || gmRequest;
	var classifyFn = options.classifyImageResponse || classifyImageResponse;
	var createObjectURL = options.createObjectURL || (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL.bind(URL) : null);
	var revokeObjectURL = options.revokeObjectURL || (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function' ? URL.revokeObjectURL.bind(URL) : null);
	var timeout = options.timeout === undefined ? 30000 : Number(options.timeout);
	var mode = options.mode === 'resample' ? 'resample' : 'full';
	var fallbackOnQuota = mode === 'full' && options.fallbackOnQuota !== false;
	var aborted = false;
	var pageHandle = null;
	var imageHandle = null;
	var promise = new Promise(function (resolve, reject) {
		function rejectAbort() {
			reject(createViewerImageError('abort', 'Aborted'));
		}
		function parseHtml(html, forceResized) {
			var parsed;
			try {
				parsed = parseFn(html, {
					isLoggedIn: !!options.isLoggedIn,
					forceAsLogin: false,
					forceResized: forceResized,
					neverSendNL: false,
					prevNextNL: null
				});
			}
			catch (error) {
				throw createViewerImageError('parse', 'Failed to parse image page', { cause: error });
			}
			if (!parsed || !parsed.imageURL) {
				throw createViewerImageError('parse', 'Failed to parse image page');
			}
			return parsed;
		}
		function requestImage(imageURL) {
			var handle;
			try {
				handle = requestFn({
					method: 'GET',
					url: imageURL,
					responseType: 'arraybuffer',
					timeout: timeout,
					headers: {
						Referer: page.url,
						'X-Alt-Referer': page.url
					}
				});
			}
			catch (error) {
				return Promise.reject(error);
			}
			imageHandle = handle;
			return handlePromise(handle).then(function (imageRes) {
				if (aborted) throw createViewerImageError('abort', 'Aborted');
				if (!imageRes || imageRes.status !== 200) {
					throw createViewerImageError('http', 'HTTP ' + (imageRes && imageRes.status), { status: imageRes && imageRes.status });
				}
				var response = imageRes.response;
				if (!response) throw createViewerImageError('empty', 'Empty image response');
				var headerMatch = String(imageRes.responseHeaders || '').match(/content-type:\s*([^\r\n;]+)/i);
				var mimeText = headerMatch ? headerMatch[1].trim() : inferMimeFromUrl(imageURL);
				var mimeParts = mimeText ? mimeText.split('/') : ['image', ''];
				var responseText = decodeResponseText(response, mimeParts);
				var classification = classifyFn(imageRes, responseText, mimeParts);
				if (classification && classification.kind && classification.kind !== 'ok') {
					var kind = classification.kind === 'bad-status' ? 'http' : (classification.kind === 'bad-mime' ? 'mime' : classification.kind);
					throw createViewerImageError(kind, 'Image request failed: ' + classification.kind, {
						status: imageRes.status,
						classification: classification
					});
				}
				var blob = new Blob([response], { type: mimeText || 'image/jpeg' });
				var objectUrl = '';
				if (createObjectURL) {
					try {
						objectUrl = createObjectURL(blob);
					}
					catch (e) {
						objectUrl = '';
					}
				}
				return {
					src: objectUrl || imageURL,
					imageURL: imageURL,
					objectUrl: objectUrl,
					revokeObjectURL: revokeObjectURL,
					pageURL: page.url,
					mode: mode,
					fallback: false,
					size: response.byteLength || 0
				};
			});
		}
		try {
			pageHandle = fetchPageFn(page.url, {
				transport: options.transport || 'gm',
				timeout: timeout,
				maxRetries: options.maxRetries === undefined ? 1 : options.maxRetries,
				isActive: options.isActive
			});
		}
		catch (error) {
			reject(error);
			return;
		}
		handlePromise(pageHandle).then(function (res) {
			if (aborted) {
				rejectAbort();
				return;
			}
			var html = res && res.responseText;
			var parsed;
			try {
				parsed = parseHtml(html, mode === 'resample');
			}
			catch (error) {
				reject(error);
				return;
			}
			requestImage(parsed.imageURL).then(function (entry) {
				resolve(entry);
			}, function (error) {
				if (aborted) {
					rejectAbort();
					return;
				}
				if (error && error.kind === 'quota' && fallbackOnQuota) {
					var fallbackParsed;
					try {
						fallbackParsed = parseHtml(html, true);
					}
					catch (parseError) {
						reject(error);
						return;
					}
					requestImage(fallbackParsed.imageURL).then(function (entry) {
						entry.fallback = true;
						entry.mode = 'resample';
						resolve(entry);
					}, function (fallbackError) {
						if (aborted) {
							rejectAbort();
							return;
						}
						if (fallbackError && fallbackError.kind === 'quota') reject(error);
						else reject(fallbackError);
					});
					return;
				}
				reject(error);
			});
		}, function (error) {
			reject(error);
		});
	});
	function abort() {
		if (aborted) return;
		aborted = true;
		if (pageHandle && typeof pageHandle.abort === 'function') {
			try { pageHandle.abort(); } catch (e) {}
		}
		if (imageHandle && typeof imageHandle.abort === 'function') {
			try { imageHandle.abort(); } catch (e) {}
		}
	}
	return { promise: promise, abort: abort };
}

export {
	createViewerImageError,
	revokeViewerImageEntry,
	createViewerImageCache,
	inferMimeFromUrl,
	loadViewerFullImage
};
