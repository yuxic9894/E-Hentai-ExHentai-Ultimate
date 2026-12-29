import { DOWNLOAD_LIST_KEY, DOWNLOAD_LIST_VERSION, DOWNLOAD_LIST_MAX_ITEMS, DOWNLOAD_LIST_WRITE_THROTTLE } from './constants.js';
import { parsePagesRange } from './parse/pages-range.js';

var ITEM_STATUSES = ['queued', 'downloading', 'paused', 'done', 'failed'];

function hostOf(url) {
	try {
		return new URL(url).hostname;
	}
	catch (e) {
		return '';
	}
}

function normalizeOptions(raw) {
	raw = raw && typeof raw === 'object' ? raw : {};
	var excluded = [];
	if (Array.isArray(raw.excludedPages)) {
		var seen = {};
		raw.excludedPages.forEach(function (value) {
			var num = Number(value);
			if (!isFinite(num) || num < 1 || Math.floor(num) !== num) return;
			if (seen[num]) return;
			seen[num] = true;
			excluded.push(num);
		});
		excluded.sort(function (a, b) { return a - b; });
	}
	return {
		range: typeof raw.range === 'string' ? raw.range : '',
		numberImages: typeof raw.numberImages === 'boolean' ? raw.numberImages : null,
		fileName: typeof raw.fileName === 'string' ? raw.fileName : '',
		dirName: typeof raw.dirName === 'string' ? raw.dirName : '',
		excludedPages: excluded
	};
}

function normalizeSprite(raw) {
	if (!raw || typeof raw !== 'object') return null;
	var x = Number(raw.x);
	var y = Number(raw.y);
	var w = Number(raw.w);
	var h = Number(raw.h);
	if (!isFinite(x) || !isFinite(y) || !isFinite(w) || !isFinite(h)) return null;
	if (w <= 0 || h <= 0) return null;
	return { x: Math.max(0, x), y: Math.max(0, y), w: w, h: h };
}

function normalizeItem(raw) {
	if (!raw || typeof raw !== 'object') return null;
	var gid = raw.gid != null ? String(raw.gid) : '';
	var token = raw.token != null ? String(raw.token).toLowerCase() : '';
	var url = typeof raw.url === 'string' ? raw.url : '';
	if (!gid || !token || !url) return null;
	var status = ITEM_STATUSES.indexOf(raw.status) >= 0 ? raw.status : 'queued';
	if (status === 'downloading') status = 'paused';
	var progress = Number(raw.progress);
	if (!isFinite(progress)) progress = 0;
	progress = Math.max(0, Math.min(100, Math.round(progress)));
	var pages = raw.pages === null || raw.pages === undefined || raw.pages === '' ? null : Number(raw.pages);
	if (pages !== null && (!isFinite(pages) || pages < 0)) pages = null;
	var totalPages = Number(raw.totalPages);
	if (!isFinite(totalPages) || totalPages < 0) totalPages = pages || 0;
	if (pages && totalPages < pages) totalPages = pages;
	var selectedPages = Number(raw.selectedPages);
	if (!isFinite(selectedPages) || selectedPages < 0) selectedPages = 0;
	var sizeKB = Number(raw.sizeKB);
	if (!isFinite(sizeKB) || sizeKB < 0) sizeKB = 0;
	return {
		id: gid + '_' + token,
		gid: gid,
		token: token,
		url: url,
		host: typeof raw.host === 'string' && raw.host ? raw.host : hostOf(url),
		title: typeof raw.title === 'string' ? raw.title : '',
		subtitle: typeof raw.subtitle === 'string' ? raw.subtitle : '',
		category: typeof raw.category === 'string' ? raw.category : '',
		uploader: typeof raw.uploader === 'string' ? raw.uploader : '',
		pages: pages,
		thumb: typeof raw.thumb === 'string' ? raw.thumb : '',
		thumbSprite: normalizeSprite(raw.thumbSprite),
		addedAt: Number(raw.addedAt) || 0,
		status: status,
		progress: progress,
		downloaded: Math.max(0, Number(raw.downloaded) || 0),
		failed: Math.max(0, Number(raw.failed) || 0),
		totalPages: totalPages,
		selectedPages: selectedPages,
		sizeKB: sizeKB,
		posted: typeof raw.posted === 'string' ? raw.posted : '',
		sizeMB: Math.max(0, Number(raw.sizeMB) || 0),
		speed: typeof raw.speed === 'string' ? raw.speed : '',
		error: typeof raw.error === 'string' ? raw.error : '',
		startedAt: Number(raw.startedAt) || 0,
		finishedAt: Number(raw.finishedAt) || 0,
		options: normalizeOptions(raw.options)
	};
}

function normalizeList(raw) {
	var data = raw;
	if (typeof data === 'string') {
		try {
			data = JSON.parse(data);
		}
		catch (e) {
			data = null;
		}
	}
	if (!data || typeof data !== 'object' || Array.isArray(data)) {
		return { version: DOWNLOAD_LIST_VERSION, activeId: null, queuePaused: false, updatedAt: 0, items: [] };
	}
	var items = [];
	var seen = {};
	if (Array.isArray(data.items)) {
		data.items.forEach(function (entry) {
			var item = normalizeItem(entry);
			if (!item || seen[item.id]) return;
			seen[item.id] = true;
			items.push(item);
		});
	}
	if (items.length > DOWNLOAD_LIST_MAX_ITEMS) items = items.slice(0, DOWNLOAD_LIST_MAX_ITEMS);
	var activeId = typeof data.activeId === 'string' && seen[data.activeId] ? data.activeId : null;
	return {
		version: DOWNLOAD_LIST_VERSION,
		activeId: activeId,
		queuePaused: !!data.queuePaused,
		updatedAt: Number(data.updatedAt) || 0,
		items: items
	};
}

function allPages(total) {
	var out = [];
	for (var i = 1; i <= total; i++) out.push(i);
	return out;
}

function resolveSelectedPages(options, totalPages) {
	var total = Number(totalPages) || 0;
	if (total <= 0) return [];
	var excluded = new Set((options && Array.isArray(options.excludedPages)) ? options.excludedPages : []);
	var base;
	if (options && options.range) {
		var parsed = parsePagesRange(options.range, total);
		if (parsed.error) base = allPages(total);
		else base = parsed.pages.filter(function (page) { return page >= 1 && page <= total; });
	}
	else {
		base = allPages(total);
	}
	return base.filter(function (page) { return !excluded.has(page); });
}

function countSelectedPages(options, totalPages) {
	var total = Number(totalPages) || 0;
	if (total <= 0) return 0;
	var excludedList = (options && Array.isArray(options.excludedPages)) ? options.excludedPages : null;
	var excluded = excludedList && excludedList.length ? new Set(excludedList) : null;
	if (options && options.range) {
		var parsed = parsePagesRange(options.range, total);
		if (!parsed.error) {
			var count = 0;
			for (var i = 0; i < parsed.pages.length; i++) {
				var page = parsed.pages[i];
				if (page >= 1 && page <= total && (!excluded || !excluded.has(page))) count++;
			}
			return count;
		}
	}
	if (!excluded) return total;
	var selected = 0;
	for (var p = 1; p <= total; p++) {
		if (!excluded.has(p)) selected++;
	}
	return selected;
}

function togglePageSelection(options, page, totalPages) {
	var total = Number(totalPages) || 0;
	var selected = new Set(resolveSelectedPages(options, total));
	if (selected.has(page)) selected.delete(page);
	else selected.add(page);
	var excluded = allPages(total).filter(function (p) { return !selected.has(p); });
	return { range: '', excludedPages: excluded };
}

function selectAllPages() {
	return { range: '', excludedPages: [] };
}

function clearAllPages(totalPages) {
	return { range: '', excludedPages: allPages(Number(totalPages) || 0) };
}

function invertSelection(options, totalPages) {
	var total = Number(totalPages) || 0;
	var selected = new Set(resolveSelectedPages(options, total));
	var excluded = allPages(total).filter(function (p) { return selected.has(p); });
	return { range: '', excludedPages: excluded };
}

function applyRangeSelection(options, rangeText, totalPages) {
	var total = Number(totalPages) || 0;
	var text = String(rangeText == null ? '' : rangeText).trim();
	if (!text) return { range: '', excludedPages: [] };
	var parsed = parsePagesRange(text, total);
	if (parsed.error) return { error: parsed.error };
	if (total <= 0) return { error: 'empty' };
	var resolved = parsed.pages.filter(function (page) { return page >= 1 && page <= total; });
	if (!resolved.length) return { error: 'empty' };
	return { range: text, excludedPages: [] };
}

function effectivePagesForDownload(options, totalPages) {
	var total = Number(totalPages) || 0;
	if (total <= 0) return [];
	var selected = resolveSelectedPages(options, total);
	if (selected.length === total) return [];
	return selected;
}

function createDefaultStorage() {
	return {
		get: function (key) {
			try {
				if (typeof GM_getValue === 'function') return GM_getValue(key);
				if (typeof GM !== 'undefined' && GM && typeof GM.getValue === 'function') return GM.getValue(key);
				return localStorage.getItem(key);
			}
			catch (e) {
				return null;
			}
		},
		set: function (key, value) {
			try {
				if (typeof GM_setValue === 'function') return GM_setValue(key, value);
				if (typeof GM !== 'undefined' && GM && typeof GM.setValue === 'function') return GM.setValue(key, value);
				localStorage.setItem(key, value);
			}
			catch (e) {
				return null;
			}
		}
	};
}

function createDownloadList(deps) {
	deps = deps || {};
	var storage = deps.storage || createDefaultStorage();
	var now = deps.now || function () { return Date.now(); };
	var throttleMs = deps.throttleMs === undefined ? DOWNLOAD_LIST_WRITE_THROTTLE : deps.throttleMs;
	var key = deps.key || DOWNLOAD_LIST_KEY;
	var state = normalizeList(null);
	var listeners = [];
	var writeTimer = null;
	var pendingWrite = false;
	var dirty = false;
	var loaded = false;

	function emit(event) {
		listeners.slice().forEach(function (fn) {
			try {
				fn(event);
			}
			catch (e) {
				console.error('[EHD] Download list listener error.', e);
			}
		});
	}

	function serialize() {
		return JSON.stringify({
			version: DOWNLOAD_LIST_VERSION,
			activeId: state.activeId,
			queuePaused: state.queuePaused,
			updatedAt: state.updatedAt,
			items: state.items
		});
	}

	function touch() {
		state.updatedAt = now();
		dirty = true;
	}

	function hasLocalActiveDownload() {
		return state.items.some(function (item) { return item.status === 'downloading'; });
	}

	function applyStoredIfNewer(raw) {
		var stored = normalizeList(raw);
		if (stored.updatedAt > state.updatedAt) {
			state = stored;
			emit({ type: 'loaded' });
			return true;
		}
		return false;
	}

	function writeSerialized() {
		if (!state.updatedAt) state.updatedAt = now();
		dirty = false;
		try {
			var result = storage.set(key, serialize());
			if (result && typeof result.then === 'function') {
				result.catch(function (e) {
					console.error('[EHD] Failed to save download list.', e);
				});
			}
		}
		catch (e) {
			console.error('[EHD] Failed to save download list.', e);
		}
	}

	function writeNow() {
		if (writeTimer !== null) {
			clearTimeout(writeTimer);
			writeTimer = null;
		}
		pendingWrite = false;
		var raw;
		try {
			raw = storage.get(key);
		}
		catch (e) {
			raw = null;
		}
		if (raw && typeof raw.then === 'function') {
			raw.then(function (value) {
				if (!hasLocalActiveDownload()) applyStoredIfNewer(value);
				writeSerialized();
			}, function () {
				writeSerialized();
			});
			return;
		}
		if (!hasLocalActiveDownload()) applyStoredIfNewer(raw);
		writeSerialized();
	}

	function save(immediate) {
		if (immediate === false) {
			pendingWrite = true;
			if (writeTimer === null) {
				writeTimer = setTimeout(function () {
					writeTimer = null;
					if (pendingWrite) writeNow();
				}, throttleMs);
			}
			return;
		}
		writeNow();
	}

	function flush() {
		if (pendingWrite || writeTimer !== null || dirty) writeNow();
	}

	function load() {
		var raw;
		try {
			raw = storage.get(key);
		}
		catch (e) {
			raw = null;
		}
		return Promise.resolve(raw).then(function (value) {
			var incoming = normalizeList(value);
			if (loaded && hasLocalActiveDownload()) {
				writeNow();
				return state;
			}
			if (!loaded || incoming.updatedAt >= state.updatedAt) {
				state = incoming;
				dirty = false;
			}
			loaded = true;
			emit({ type: 'loaded' });
			return state;
		}, function () {
			loaded = true;
			return state;
		});
	}

	function getState() {
		return state;
	}

	function getItem(id) {
		for (var i = 0; i < state.items.length; i++) {
			if (state.items[i].id === id) return state.items[i];
		}
		return null;
	}

	function findByGid(gid) {
		var target = String(gid);
		for (var i = 0; i < state.items.length; i++) {
			if (state.items[i].gid === target) return state.items[i];
		}
		return null;
	}

	function has(id) {
		return !!getItem(id);
	}

	function count() {
		return state.items.length;
	}

	function add(ref) {
		if (!ref || !ref.gid || !ref.token || !ref.url) return { ok: false, reason: 'invalid' };
		var id = String(ref.gid) + '_' + String(ref.token).toLowerCase();
		var existing = getItem(id);
		if (existing) return { ok: false, reason: 'duplicate', item: existing };
		if (state.items.length >= DOWNLOAD_LIST_MAX_ITEMS) return { ok: false, reason: 'limit' };
		var item = normalizeItem({
			gid: ref.gid,
			token: ref.token,
			url: ref.url,
			host: ref.host,
			title: ref.title,
			subtitle: ref.subtitle,
			category: ref.category,
			uploader: ref.uploader,
			pages: ref.pages,
			selectedPages: ref.selectedPages,
			thumb: ref.thumb,
			thumbSprite: ref.thumbSprite,
			sizeKB: ref.sizeKB,
			posted: ref.posted,
			addedAt: now(),
			status: 'queued',
			options: ref.options
		});
		if (!item) return { ok: false, reason: 'invalid' };
		state.items.push(item);
		touch();
		save(true);
		emit({ type: 'item:added', item: item, id: item.id });
		return { ok: true, item: item };
	}

	function remove(id) {
		var index = -1;
		for (var i = 0; i < state.items.length; i++) {
			if (state.items[i].id === id) {
				index = i;
				break;
			}
		}
		if (index < 0) return null;
		var item = state.items[index];
		state.items.splice(index, 1);
		if (state.activeId === id) state.activeId = null;
		touch();
		save(true);
		emit({ type: 'item:removed', item: item, id: id });
		return item;
	}

	function update(id, patch, opts) {
		var item = getItem(id);
		if (!item) return null;
		if (patch && typeof patch === 'object') {
			Object.keys(patch).forEach(function (field) {
				if (field === 'id' || field === 'gid' || field === 'token') return;
				if (field === 'options') {
					item.options = normalizeOptions(Object.assign({}, item.options, patch.options));
					return;
				}
				if (field === 'progress') {
					var progress = Number(patch.progress);
					if (isFinite(progress)) item.progress = Math.max(0, Math.min(100, Math.round(progress)));
					return;
				}
				if (field === 'status') {
					if (ITEM_STATUSES.indexOf(patch.status) >= 0) item.status = patch.status;
					return;
				}
				if (field === 'pages') {
					item.pages = patch.pages === null || patch.pages === undefined ? null : Number(patch.pages);
					if (item.pages !== null && !isFinite(item.pages)) item.pages = null;
					return;
				}
				if (field === 'excludedPages') return;
				if (field === 'thumbSprite') {
					item.thumbSprite = normalizeSprite(patch.thumbSprite);
					return;
				}
				if (field === 'sizeKB') {
					var sizeKB = Number(patch.sizeKB);
					item.sizeKB = isFinite(sizeKB) && sizeKB > 0 ? sizeKB : 0;
					return;
				}
				if (field === 'posted') {
					item.posted = typeof patch.posted === 'string' ? patch.posted : '';
					return;
				}
				item[field] = patch[field];
			});
		}
		var immediate = !opts || opts.immediate !== false;
		touch();
		save(immediate);
		emit({ type: 'item:updated', item: item, id: id, patch: patch });
		return item;
	}

	function clearDone() {
		var before = state.items.length;
		state.items = state.items.filter(function (item) { return item.status !== 'done'; });
		var removed = before - state.items.length;
		if (removed > 0) {
			touch();
			save(true);
			emit({ type: 'queue:cleared-done', removed: removed });
		}
		return removed;
	}

	function clearAll() {
		var removed = state.items.length;
		state.items = [];
		state.activeId = null;
		state.queuePaused = false;
		touch();
		save(true);
		emit({ type: 'queue:cleared', removed: removed });
		return removed;
	}

	function setActive(id) {
		var next = id && getItem(id) ? id : null;
		if (state.activeId === next) return;
		state.activeId = next;
		touch();
		save(true);
		emit({ type: 'active:changed', id: next });
	}

	function setQueuePaused(paused) {
		var next = !!paused;
		if (state.queuePaused === next) return;
		state.queuePaused = next;
		touch();
		save(true);
		emit({ type: 'queue:paused', paused: next });
	}

	function subscribe(fn) {
		if (typeof fn !== 'function') return function () {};
		listeners.push(fn);
		return function () {
			var index = listeners.indexOf(fn);
			if (index >= 0) listeners.splice(index, 1);
		};
	}

	return {
		load: load,
		save: save,
		flush: flush,
		getState: getState,
		getItem: getItem,
		findByGid: findByGid,
		has: has,
		count: count,
		add: add,
		remove: remove,
		update: update,
		clearDone: clearDone,
		clearAll: clearAll,
		setActive: setActive,
		setQueuePaused: setQueuePaused,
		subscribe: subscribe
	};
}

export {
	ITEM_STATUSES,
	normalizeOptions,
	normalizeSprite,
	normalizeItem,
	normalizeList,
	resolveSelectedPages,
	countSelectedPages,
	togglePageSelection,
	selectAllPages,
	clearAllPages,
	invertSelection,
	applyRangeSelection,
	effectivePagesForDownload,
	createDefaultStorage,
	createDownloadList
};
