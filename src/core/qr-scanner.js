import { parsePagesRange } from './parse/pages-range.js';

var DEFAULT_PER_PAGE = 40;
var MAX_IMAGE_CACHE_ENTRIES = 6;

function yieldToMain() {
	return new Promise(function (resolve) {
		setTimeout(resolve, 0);
	});
}

function waitDelay(ms) {
	if (!(ms > 0)) return Promise.resolve();
	return new Promise(function (resolve) {
		setTimeout(resolve, ms);
	});
}

function createQrScanner(deps) {
	deps = deps || {};
	var isEnabled = typeof deps.isEnabled === 'function' ? deps.isEnabled : function () { return false; };
	var getCachedPages = typeof deps.getCachedPages === 'function' ? deps.getCachedPages : function () { return null; };
	var fetchPage = typeof deps.fetchPage === 'function' ? deps.fetchPage : null;
	var fetchImage = typeof deps.fetchImage === 'function' ? deps.fetchImage : null;
	var parsePageDoc = typeof deps.parsePageDoc === 'function' ? deps.parsePageDoc : null;
	var parsePages = typeof deps.parsePages === 'function' ? deps.parsePages : null;
	var parsePageCount = typeof deps.parsePageCount === 'function' ? deps.parsePageCount : function () { return 1; };
	var createContext = typeof deps.createContext === 'function' ? deps.createContext : null;
	var detectThumb = typeof deps.detectThumb === 'function' ? deps.detectThumb : function () { return Promise.resolve(null); };
	var detectImage = typeof deps.detectImage === 'function' ? deps.detectImage : function () { return Promise.resolve(null); };
	var thumbConcurrency = Math.max(1, Number(deps.thumbConcurrency) || 3);
	var chunkDelayMs = deps.chunkDelayMs === undefined ? 120 : Math.max(0, Number(deps.chunkDelayMs) || 0);

	var pageResults = new Map();
	var pageErrors = new Map();
	var pageInflight = new Map();
	var imageCache = new Map();
	var imageInflight = new Map();
	var activeScans = new Set();

	function resultMap(gid) {
		if (!pageResults.has(gid)) pageResults.set(gid, new Map());
		return pageResults.get(gid);
	}

	function errorSet(gid) {
		if (!pageErrors.has(gid)) pageErrors.set(gid, new Set());
		return pageErrors.get(gid);
	}

	function cacheGetImage(url) {
		if (!imageCache.has(url)) return null;
		var value = imageCache.get(url);
		imageCache.delete(url);
		imageCache.set(url, value);
		return value;
	}

	function cacheSetImage(url, value) {
		if (!value || !value.bytes) return;
		if (imageCache.has(url)) imageCache.delete(url);
		imageCache.set(url, value);
		while (imageCache.size > MAX_IMAGE_CACHE_ENTRIES) {
			var oldest = imageCache.keys().next().value;
			imageCache.delete(oldest);
		}
	}

	function fetchImageEntry(url, referer) {
		var cached = cacheGetImage(url);
		if (cached) return Promise.resolve(cached);
		if (imageInflight.has(url)) return imageInflight.get(url);
		var handle = null;
		try {
			handle = fetchImage(url, { referer: referer });
		}
		catch (e) {
			return Promise.resolve(null);
		}
		if (!handle || !handle.promise) return Promise.resolve(null);
		var promise = Promise.resolve(handle.promise).then(function (entry) {
			if (entry && entry.bytes) {
				cacheSetImage(url, entry);
				return entry;
			}
			return null;
		}, function () {
			return null;
		}).then(function (entry) {
			imageInflight.delete(url);
			return entry;
		});
		imageInflight.set(url, promise);
		return promise;
	}

	async function loadChunk(ref, chunk, token, alive) {
		if (!fetchPage || !parsePageDoc || !parsePages) return null;
		var url = ref.url + '?p=' + chunk;
		var handle = null;
		try {
			handle = fetchPage(url, {
				isActive: function () { return alive(); }
			});
		}
		catch (e) {
			return null;
		}
		if (!handle || !handle.promise) return null;
		if (typeof handle.abort === 'function') token.handles.add(handle);
		try {
			var res = await handle.promise;
			if (!alive()) return null;
			var doc = parsePageDoc(res && res.responseText);
			var pages = parsePages(doc, url) || [];
			var pageCount = 0;
			try {
				pageCount = Number(parsePageCount(doc)) || 0;
			}
			catch (e) {
				pageCount = 0;
			}
			return { pages: pages, pageCount: pageCount, doc: doc };
		}
		catch (e) {
			return null;
		}
		finally {
			if (handle) token.handles.delete(handle);
		}
	}

	async function detectPageThumb(ref, gid, page, token, alive) {
		var index = page.index;
		var results = resultMap(gid);
		if (results.has(index)) return results.get(index);
		if (errorSet(gid).has(index)) return null;
		if (!page.thumb) return null;
		var key = gid + ':' + index;
		if (pageInflight.has(key)) {
			var shared = await pageInflight.get(key);
			return shared.value === true || shared.value === false ? shared.value : null;
		}
		var promise = (async function () {
			var entry = await fetchImageEntry(page.thumb, ref.url);
			if (!alive()) return { value: null, cacheError: false };
			if (!entry) return { value: null, cacheError: false };
			var value = null;
			try {
				value = await detectThumb(entry.bytes, page, entry.contentType || '');
			}
			catch (e) {
				value = null;
			}
			if (!alive()) return { value: null, cacheError: false };
			if (value === true || value === false) return { value: value, cacheError: false };
			return { value: null, cacheError: true };
		})();
		pageInflight.set(key, promise);
		try {
			var outcome = await promise;
			if (outcome.value === true || outcome.value === false) {
				results.set(index, outcome.value);
				errorSet(gid).delete(index);
				return outcome.value;
			}
			if (outcome.cacheError) errorSet(gid).add(index);
			return null;
		}
		finally {
			pageInflight.delete(key);
		}
	}

	async function scanPageBatch(ref, gid, pages, token, alive, summary, qrSet) {
		var queue = pages.slice();
		if (!queue.length) return;
		var workerCount = Math.min(thumbConcurrency, queue.length);
		var runWorker = async function () {
			while (queue.length && alive()) {
				var page = queue.shift();
				if (!page) continue;
				var value = await detectPageThumb(ref, gid, page, token, alive);
				if (!alive()) return;
				if (value === true) {
					qrSet.add(page.index);
					summary.scanned++;
				}
				else if (value === false) {
					summary.scanned++;
				}
				else {
					summary.failed++;
				}
				await yieldToMain();
			}
		};
		var workers = [];
		for (var i = 0; i < workerCount; i++) workers.push(runWorker());
		await Promise.all(workers);
	}

	async function scanGallery(ref, options, opts) {
		opts = opts || {};
		options = options || {};
		var gid = String(ref && ref.gid || '');
		var summary = { qr: [], scanned: 0, failed: 0, cancelled: false, totalPages: 0 };
		if (!gid || !ref.url || !isEnabled() || !fetchImage) {
			summary.cancelled = true;
			return summary;
		}
		var token = { cancelled: false, handles: new Set() };
		activeScans.add(token);
		var alive = function () {
			if (token.cancelled || !isEnabled()) return false;
			if (typeof opts.isActive === 'function') {
				try {
					return !!opts.isActive();
				}
				catch (e) {
					return false;
				}
			}
			return true;
		};
		var qrSet = new Set();
		var lastReported = '';
		var report = function () {
			var list = Array.from(qrSet).sort(function (a, b) { return a - b; });
			var signature = list.join(',');
			if (signature === lastReported) return;
			lastReported = signature;
			if (typeof opts.onQrPages === 'function') {
				try {
					opts.onQrPages(list.slice());
				}
				catch (e) {}
			}
		};
		try {
			var cached = getCachedPages(ref) || null;
			var pagesByIndex = new Map();
			var totalPages = Number(options.totalPages) || Number(ref.pages) || (cached && Number(cached.totalPages)) || 0;
			var perPage = (cached && Number(cached.perPage)) || 0;
			var pageCount = (cached && Number(cached.pageCount)) || 0;
			var loadedChunks = new Set();
			if (cached && Array.isArray(cached.pages)) {
				cached.pages.forEach(function (page) {
					if (page && page.index >= 1 && !pagesByIndex.has(page.index)) pagesByIndex.set(page.index, page);
				});
			}
			if (!perPage && cached && Array.isArray(cached.pages) && cached.pages.length) {
				var contiguous = 0;
				for (var c = 1; c <= cached.pages.length; c++) {
					if (pagesByIndex.has(c)) contiguous++;
					else break;
				}
				if (contiguous > 0 && (totalPages <= 0 || contiguous < totalPages || cached.complete)) perPage = contiguous;
			}
			if ((totalPages <= 0 || !perPage) && fetchPage && parsePageDoc && parsePages && alive()) {
				var base = await loadChunk(ref, 0, token, alive);
				if (base) {
					loadedChunks.add(0);
					var basePages = base.pages || [];
					if (!perPage) perPage = basePages.length || DEFAULT_PER_PAGE;
					if (!pageCount) pageCount = base.pageCount || 0;
					if (createContext) {
						try {
							var ctx = createContext(base.doc, ref);
							if (!totalPages) totalPages = Number(ctx && ctx.pages) || basePages.length || 0;
							if (!pageCount) pageCount = Number(ctx && ctx.pageCount) || 0;
							if (ctx && Array.isArray(ctx.pageList) && ctx.pageList.length && !basePages.length) basePages = ctx.pageList;
						}
						catch (e) {}
					}
					if (!totalPages) totalPages = basePages.length || 0;
					basePages.forEach(function (page, i) {
						var index = i + 1;
						if (!pagesByIndex.has(index)) pagesByIndex.set(index, Object.assign({}, page, { index: index }));
					});
				}
			}
			if (!perPage) perPage = DEFAULT_PER_PAGE;
			if (totalPages <= 0) {
				var maxIndex = 0;
				pagesByIndex.forEach(function (page, index) {
					if (index > maxIndex) maxIndex = index;
				});
				totalPages = maxIndex;
			}
			if (!pageCount && totalPages > 0) pageCount = Math.ceil(totalPages / perPage);
			summary.totalPages = totalPages;
			var rangeText = typeof options.range === 'string' ? options.range.trim() : '';
			var selectedSet = null;
			if (rangeText && totalPages > 0) {
				var parsed = parsePagesRange(rangeText, totalPages);
				if (!parsed.error) selectedSet = new Set(parsed.pages);
			}
			var existingExcluded = new Set(Array.isArray(options.excludedPages) ? options.excludedPages : []);
			var inSelection = function (index) {
				if (index < 1 || index > totalPages) return false;
				if (selectedSet && !selectedSet.has(index)) return false;
				return true;
			};
			var results = resultMap(gid);
			var pending = new Set();
			for (var p = 1; p <= totalPages; p++) {
				if (!inSelection(p)) continue;
				if (results.has(p)) {
					if (results.get(p) === true) qrSet.add(p);
					continue;
				}
				if (existingExcluded.has(p)) continue;
				pending.add(p);
			}
			report();
			var processAvailable = async function () {
				var ready = [];
				pending.forEach(function (index) {
					if (pagesByIndex.has(index)) ready.push(index);
				});
				if (!ready.length) return;
				ready.sort(function (a, b) { return a - b; });
				var pages = [];
				for (var r = 0; r < ready.length; r++) {
					pending.delete(ready[r]);
					pages.push(pagesByIndex.get(ready[r]));
				}
				await scanPageBatch(ref, gid, pages, token, alive, summary, qrSet);
				report();
			};
			var nextMissingChunk = function () {
				var best = null;
				pending.forEach(function (index) {
					if (pagesByIndex.has(index)) return;
					var chunk = Math.floor((index - 1) / perPage);
					if (loadedChunks.has(chunk)) return;
					if (best === null || chunk < best) best = chunk;
				});
				return best;
			};
			await processAvailable();
			var fetchedChunks = 0;
			while (alive() && pending.size > 0) {
				var nextChunk = nextMissingChunk();
				if (nextChunk === null) break;
				if (fetchedChunks > 0 && chunkDelayMs > 0) await waitDelay(chunkDelayMs);
				if (!alive()) break;
				var chunkData = await loadChunk(ref, nextChunk, token, alive);
				loadedChunks.add(nextChunk);
				fetchedChunks++;
				if (!alive()) break;
				if (chunkData) {
					if (chunkData.pageCount) pageCount = Math.max(pageCount, chunkData.pageCount);
					var list = chunkData.pages || [];
					var start = nextChunk === 0 ? 0 : nextChunk * perPage;
					if (nextChunk > 0 && totalPages > 0 && pageCount > 0 && nextChunk === pageCount - 1 && list.length > 0 && list.length < perPage) {
						start = Math.max(0, totalPages - list.length);
					}
					for (var ci = 0; ci < list.length; ci++) {
						var pageIndex = start + ci + 1;
						if (!pagesByIndex.has(pageIndex)) pagesByIndex.set(pageIndex, Object.assign({}, list[ci], { index: pageIndex }));
					}
				}
				else {
					var failedInChunk = [];
					pending.forEach(function (index) {
						if (Math.floor((index - 1) / perPage) === nextChunk) failedInChunk.push(index);
					});
					failedInChunk.forEach(function (index) {
						pending.delete(index);
						summary.failed++;
					});
					if (!failedInChunk.length) break;
				}
				await processAvailable();
			}
			if (pending.size > 0) {
				if (alive()) summary.failed += pending.size;
				pending.clear();
			}
			summary.qr = Array.from(qrSet).sort(function (a, b) { return a - b; });
			report();
			if (!alive()) summary.cancelled = true;
			return summary;
		}
		finally {
			activeScans.delete(token);
			if (summary.cancelled || token.cancelled) {
				token.handles.forEach(function (handle) {
					try {
						if (handle && typeof handle.abort === 'function') handle.abort();
					}
					catch (e) {}
				});
			}
			token.handles.clear();
		}
	}

	function detectImageBytes(bytes, meta) {
		if (!isEnabled()) return Promise.resolve(null);
		return Promise.resolve().then(function () {
			return detectImage(bytes, meta || {});
		}).then(function (value) {
			return value === true || value === false ? value : null;
		}, function () {
			return null;
		});
	}

	function getQrPages(gid) {
		var map = pageResults.get(String(gid || ''));
		if (!map) return [];
		var list = [];
		map.forEach(function (value, index) {
			if (value === true) list.push(index);
		});
		list.sort(function (a, b) { return a - b; });
		return list;
	}

	function getResult(gid, index) {
		var map = pageResults.get(String(gid || ''));
		if (!map) return undefined;
		var page = Math.round(Number(index) || 0);
		return map.has(page) ? map.get(page) : undefined;
	}

	function setResult(gid, index, value) {
		gid = String(gid || '');
		var page = Math.round(Number(index) || 0);
		if (!gid || page < 1 || (value !== true && value !== false)) return;
		resultMap(gid).set(page, value);
		errorSet(gid).delete(page);
	}

	function cancelAll() {
		activeScans.forEach(function (token) {
			token.cancelled = true;
			token.handles.forEach(function (handle) {
				try {
					if (handle && typeof handle.abort === 'function') handle.abort();
				}
				catch (e) {}
			});
			token.handles.clear();
		});
		activeScans.clear();
	}

	function clearCache() {
		pageResults.clear();
		pageErrors.clear();
		imageCache.clear();
		imageInflight.clear();
	}

	return {
		isEnabled: isEnabled,
		scanGallery: scanGallery,
		detectImageBytes: detectImageBytes,
		getQrPages: getQrPages,
		getResult: getResult,
		setResult: setResult,
		cancelAll: cancelAll,
		clearCache: clearCache
	};
}

export { createQrScanner };
