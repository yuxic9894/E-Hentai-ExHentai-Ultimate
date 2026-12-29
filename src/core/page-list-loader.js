import { loadGalleryContext, parseGalleryPageDoc, parseGalleryPages } from './gallery-context.js';
import { fetchPageWithRetry } from './net/fetch-page.js';
import { PAGE_THUMB_LOAD_DELAY_MS } from './constants.js';

function isAbortError(error) {
	return !!error && (error.kind === 'abort' || error.name === 'AbortError');
}

function copyPage(page) {
	var copy = { index: page.index, name: page.name, thumb: page.thumb, url: page.url };
	if (page.sprite) copy.sprite = page.sprite;
	return copy;
}

function normalizePageNumbers(pages) {
	var source = Array.isArray(pages) ? pages : (pages === undefined || pages === null ? [] : [pages]);
	var result = [];
	var seen = {};
	for (var i = 0; i < source.length; i++) {
		var page = Math.round(Number(source[i]) || 0);
		if (page < 1 || seen[page]) continue;
		seen[page] = true;
		result.push(page);
	}
	result.sort(function (a, b) { return a - b; });
	return result;
}

function sameNumbers(a, b) {
	if (a.length !== b.length) return false;
	for (var i = 0; i < a.length; i++) {
		if (a[i] !== b[i]) return false;
	}
	return true;
}

function createPageListLoader(ref, deps) {
	deps = deps || {};
	var delayMs = deps.pageDelayMs === undefined ? PAGE_THUMB_LOAD_DELAY_MS : Math.max(0, Number(deps.pageDelayMs) || 0);
	var fetchPage = deps.fetchPage || fetchPageWithRetry;
	var maxRetries = deps.maxRetries === undefined ? 1 : deps.maxRetries;
	var onUpdate = typeof deps.onUpdate === 'function' ? deps.onUpdate : function () {};
	var onError = typeof deps.onError === 'function' ? deps.onError : function () {};
	var isActive = function () {
		if (stopped) return false;
		if (typeof deps.isActive !== 'function') return true;
		try {
			return !!deps.isActive();
		}
		catch (e) {
			return false;
		}
	};

	var stopped = false;
	var started = false;
	var startedPromise = null;
	var baseContext = null;
	var requestedPage = 1;
	var visiblePages = [];
	var basePageIndex = 0;
	var pagesByThumb = {};
	var loadedThumbs = {};
	var loadingThumbs = {};
	var failedThumbs = {};
	var timer = null;
	var timerThumb = -1;
	var inFlight = null;
	var lastFetchAt = 0;
	var state = {
		loading: true,
		error: '',
		pages: [],
		complete: false,
		totalPages: 0,
		pageCount: 0,
		perPage: 0,
		loadedThumbs: {},
		activeThumb: 0
	};

	function thumbPageFor(pageNumber) {
		var page = Math.max(1, Number(pageNumber) || 1);
		if (state.perPage > 0) return Math.max(0, Math.floor((page - 1) / state.perPage));
		if (state.pageCount > 1 && state.totalPages > 0) return Math.max(0, Math.floor((page - 1) / Math.ceil(state.totalPages / state.pageCount)));
		return 0;
	}

	function visibleThumbs() {
		var thumbs = [];
		var seen = {};
		for (var i = 0; i < visiblePages.length; i++) {
			var thumb = thumbPageFor(visiblePages[i]);
			if (seen[thumb]) continue;
			seen[thumb] = true;
			thumbs.push(thumb);
		}
		thumbs.sort(function (a, b) { return a - b; });
		return thumbs;
	}

	function isValidThumb(thumb) {
		return thumb >= 0 && (!state.pageCount || thumb < state.pageCount);
	}

	function isThumbPending(thumb) {
		return !loadedThumbs[thumb] && !loadingThumbs[thumb] && !failedThumbs[thumb];
	}

	function pickNextThumb() {
		if (stopped || !started || !state.pageCount) return null;
		var active = thumbPageFor(requestedPage);
		var thumbs = visibleThumbs();
		for (var i = 0; i < thumbs.length; i++) {
			var thumb = thumbs[i];
			if (thumb === active || !isValidThumb(thumb) || !isThumbPending(thumb)) continue;
			return thumb;
		}
		var next = active + 1;
		if (isValidThumb(next) && isThumbPending(next)) return next;
		return null;
	}

	function pageStart(thumb, list) {
		if (state.pageCount > 1 && thumb === state.pageCount - 1 && state.totalPages > 0) {
			return Math.max(0, state.totalPages - list.length);
		}
		if (!state.perPage) state.perPage = list.length;
		return thumb * state.perPage;
	}

	function rebuildPages() {
		var merged = [];
		var count = state.pageCount || 1;
		for (var q = 0; q < count; q++) {
			var list = pagesByThumb[q];
			if (!list) continue;
			var start = pageStart(q, list);
			for (var i = 0; i < list.length; i++) {
				var copy = copyPage(list[i]);
				copy.index = start + i + 1;
				merged.push(copy);
			}
		}
		merged.sort(function (a, b) { return a.index - b.index; });
		state.pages = merged;
	}

	function isAllLoaded() {
		var count = state.pageCount || 1;
		for (var q = 0; q < count; q++) {
			if (!loadedThumbs[q]) return false;
		}
		return true;
	}

	function clearTimer() {
		if (timer !== null) {
			clearTimeout(timer);
			timer = null;
		}
		timerThumb = -1;
	}

	function syncState() {
		var active = thumbPageFor(requestedPage);
		state.activeThumb = active;
		state.complete = isAllLoaded();
		state.loading = !state.complete && !state.error && (!!inFlight || timer !== null || !loadedThumbs[active]);
		var copy = {};
		Object.keys(loadedThumbs).forEach(function (key) { copy[key] = true; });
		state.loadedThumbs = copy;
	}

	function notify() {
		syncState();
		onUpdate(state);
	}

	function fetchThumb(thumb) {
		var pageUrl = ref.url + '?p=' + thumb;
		var handle;
		try {
			handle = fetchPage(pageUrl, {
				transport: deps.transport,
				timeout: 30000,
				maxRetries: maxRetries,
				isActive: isActive
			});
		}
		catch (error) {
			return { promise: Promise.reject(error), abort: null };
		}
		var promise = handle.promise.then(function (res) {
			var parsedDoc = parseGalleryPageDoc(res && res.responseText);
			return parseGalleryPages(parsedDoc, pageUrl);
		});
		return { promise: promise, abort: handle.abort };
	}

	function startFetch(thumb) {
		if (stopped || !isActive()) return false;
		if (inFlight) return false;
		if (loadedThumbs[thumb] || loadingThumbs[thumb]) return false;
		if (thumb < 0 || (state.pageCount > 0 && thumb >= state.pageCount)) return false;
		clearTimer();
		loadingThumbs[thumb] = true;
		delete failedThumbs[thumb];
		lastFetchAt = Date.now();
		var handle = null;
		var promise;
		try {
			handle = fetchThumb(thumb);
			promise = handle.promise;
		}
		catch (error) {
			promise = Promise.reject(error);
		}
		inFlight = { thumb: thumb, handle: handle, promise: promise };
		notify();
		promise.then(function (pages) {
			if (!inFlight || inFlight.promise !== promise) return;
			inFlight = null;
			delete loadingThumbs[thumb];
			if (stopped) return;
			if (!isActive()) { stop(); return; }
			loadedThumbs[thumb] = true;
			delete failedThumbs[thumb];
			pagesByThumb[thumb] = (pages || []).map(copyPage);
			rebuildPages();
			state.error = '';
			update();
			notify();
		}, function (error) {
			if (!inFlight || inFlight.promise !== promise) return;
			inFlight = null;
			delete loadingThumbs[thumb];
			if (stopped) return;
			if (isAbortError(error)) return;
			if (!isActive()) return;
			var active = thumbPageFor(requestedPage);
			if (!state.pages.length || thumb === active) {
				state.error = (error && error.message) || 'network';
				clearTimer();
				notify();
				onError(error);
				return;
			}
			failedThumbs[thumb] = true;
			update();
			notify();
		});
		return true;
	}

	function scheduleThumb(thumb) {
		if (stopped || !isActive()) return;
		if (!isValidThumb(thumb) || !isThumbPending(thumb)) return;
		if (timer !== null) {
			if (timerThumb === thumb) return;
			clearTimer();
		}
		var wait = Math.max(0, delayMs - (Date.now() - lastFetchAt));
		if (wait <= 0) {
			startFetch(thumb);
			return;
		}
		timerThumb = thumb;
		timer = setTimeout(function () {
			timer = null;
			var target = timerThumb;
			timerThumb = -1;
			if (stopped || !isActive()) return;
			if (target !== pickNextThumb()) {
				update();
				return;
			}
			if (!startFetch(target)) update();
		}, wait);
	}

	function update() {
		if (stopped || !started || !state.pageCount) return;
		var active = thumbPageFor(requestedPage);
		if (isThumbPending(active)) {
			startFetch(active);
			return;
		}
		var next = pickNextThumb();
		if (next === null) {
			if (timer !== null) clearTimer();
			return;
		}
		scheduleThumb(next);
	}

	function ensure(pageNumber) {
		var page = Math.max(1, Math.round(Number(pageNumber) || 1));
		var changed = page !== requestedPage;
		requestedPage = page;
		if (changed) {
			var active = thumbPageFor(page);
			if (failedThumbs[active]) delete failedThumbs[active];
		}
		update();
	}

	function setVisiblePages(pages) {
		var next = normalizePageNumbers(pages);
		if (sameNumbers(next, visiblePages)) return;
		var previousThumbs = visibleThumbs();
		visiblePages = next;
		var nextThumbs = visibleThumbs();
		for (var i = 0; i < nextThumbs.length; i++) {
			var thumb = nextThumbs[i];
			if (previousThumbs.indexOf(thumb) >= 0) continue;
			if (failedThumbs[thumb]) delete failedThumbs[thumb];
		}
		update();
	}

	function start() {
		if (started) return startedPromise;
		started = true;
		lastFetchAt = Date.now();
		notify();
		startedPromise = loadGalleryContext(ref, {
			doc: deps.doc,
			location: deps.location,
			fetchPage: fetchPage,
			transport: deps.transport,
			maxRetries: maxRetries,
			isActive: isActive
		}).then(function (ctx) {
			if (stopped) return state;
			if (!isActive()) { stop(); return state; }
			baseContext = ctx || null;
			var baseList = (ctx && ctx.pageList) || [];
			state.totalPages = Number(ctx && ctx.pages) || baseList.length || 0;
			basePageIndex = Math.max(0, Number(ctx && ctx.pageIndex) || 0);
			var pageCount = Math.max(1, Number(ctx && ctx.pageCount) || 1);
			if (pageCount <= 1 && basePageIndex === 0 && baseList.length > 0 && state.totalPages > baseList.length) {
				pageCount = Math.ceil(state.totalPages / baseList.length);
			}
			if (pageCount <= basePageIndex) pageCount = basePageIndex + 1;
			state.pageCount = pageCount;
			loadedThumbs[basePageIndex] = true;
			pagesByThumb[basePageIndex] = baseList.map(copyPage);
			rebuildPages();
			state.error = '';
			update();
			notify();
			return state;
		}, function (error) {
			if (stopped) return state;
			if (isAbortError(error)) { stop(); return state; }
			state.error = (error && error.message) || 'network';
			state.loading = false;
			onUpdate(state);
			onError(error);
			return state;
		});
		return startedPromise;
	}

	function stop() {
		if (stopped) return;
		stopped = true;
		clearTimer();
		if (inFlight && inFlight.handle && typeof inFlight.handle.abort === 'function') {
			try { inFlight.handle.abort(); } catch (e) {}
		}
		inFlight = null;
		loadingThumbs = {};
	}

	return {
		start: start,
		ensure: ensure,
		setVisiblePages: setVisiblePages,
		stop: stop,
		getContext: function () { return baseContext; },
		getState: function () { return state; },
		isStopped: function () { return stopped; }
	};
}

export { createPageListLoader };
