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
				return GM_getValue(key);
			}
			catch (e) {
				return null;
			}
		},
		set: function (key, value) {
			try {
				return GM_setValue(key, value);
			}
			catch (e) {
				return null;
			}
		}
	};
}

function parseStoredList(raw) {
	if (raw === null || raw === undefined || raw === '') {
		return { status: 'empty', state: null, raw: raw };
	}
	var data = raw;
	if (typeof data === 'string') {
		try {
			data = JSON.parse(data);
		}
		catch (e) {
			return { status: 'corrupt', state: null, raw: raw };
		}
	}
	if (!data || typeof data !== 'object' || Array.isArray(data)) {
		return { status: 'corrupt', state: null, raw: raw };
	}
	if (data.items === undefined) {
		return { status: 'empty', state: null, raw: raw };
	}
	if (!Array.isArray(data.items)) {
		return { status: 'corrupt', state: null, raw: raw };
	}
	var normalized = normalizeList(data);
	if (data.items.length > 0 && normalized.items.length === 0) {
		return { status: 'corrupt', state: null, raw: raw };
	}
	return { status: 'ok', state: normalized, raw: raw };
}

function salvageList(raw) {
	var text = typeof raw === 'string' ? raw : '';
	if (!text) return null;
	var items = [];
	var itemsMatch = text.search(/"items"\s*:\s*\[/);
	if (itemsMatch >= 0) {
		var bracket = text.indexOf('[', itemsMatch);
		var depth = 0;
		var objStart = -1;
		var inString = false;
		var escaped = false;
		for (var i = bracket + 1; i < text.length; i++) {
			var ch = text.charAt(i);
			if (inString) {
				if (escaped) escaped = false;
				else if (ch === '\\') escaped = true;
				else if (ch === '"') inString = false;
				continue;
			}
			if (ch === '"') {
				inString = true;
				continue;
			}
			if (ch === '{') {
				if (depth === 0) objStart = i;
				depth++;
				continue;
			}
			if (ch === '}') {
				if (depth > 0) depth--;
				if (depth === 0 && objStart >= 0) {
					var chunk = text.slice(objStart, i + 1);
					objStart = -1;
					try {
						var item = normalizeItem(JSON.parse(chunk));
						if (item) items.push(item);
					}
					catch (e) {}
				}
				continue;
			}
			if (ch === ']' && depth === 0) break;
		}
	}
	if (!items.length) return null;
	var updatedAtMatch = text.match(/"updatedAt"\s*:\s*(\d+)/);
	var activeIdMatch = text.match(/"activeId"\s*:\s*"([^"]+)"/);
	var queuePausedMatch = text.match(/"queuePaused"\s*:\s*(true|false)/);
	var seen = {};
	var unique = [];
	items.forEach(function (item) {
		if (seen[item.id]) return;
		seen[item.id] = true;
		unique.push(item);
	});
	if (unique.length > DOWNLOAD_LIST_MAX_ITEMS) unique = unique.slice(0, DOWNLOAD_LIST_MAX_ITEMS);
	return normalizeList({
		version: DOWNLOAD_LIST_VERSION,
		activeId: activeIdMatch ? activeIdMatch[1] : null,
		queuePaused: queuePausedMatch ? queuePausedMatch[1] === 'true' : false,
		updatedAt: updatedAtMatch ? Number(updatedAtMatch[1]) : 0,
		items: unique
	});
}

function createDownloadList(deps) {
	deps = deps || {};
	var storage = deps.storage || createDefaultStorage();
	var now = deps.now || function () { return Date.now(); };
	var throttleMs = deps.throttleMs === undefined ? DOWNLOAD_LIST_WRITE_THROTTLE : deps.throttleMs;
	var key = deps.key || DOWNLOAD_LIST_KEY;
	var state = normalizeList(null);
	var base = snapshotState(state);
	var listeners = [];
	var writeTimer = null;
	var retryTimer = null;
	var retryDelay = 0;
	var pendingWrite = false;
	var dirty = false;
	var loaded = false;
	var mutationSeq = 0;
	var writeVersion = 0;
	var asyncPending = 0;
	var asyncChain = Promise.resolve();
	var corruptBackupRaw = '';
	var clearAllPending = false;
	var clearDonePending = false;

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

	function serializeState(target) {
		return JSON.stringify({
			version: DOWNLOAD_LIST_VERSION,
			activeId: target.activeId,
			queuePaused: target.queuePaused,
			updatedAt: target.updatedAt,
			items: target.items
		});
	}

	function snapshotState(target) {
		return normalizeList(serializeState(target));
	}

	function sameItem(a, b) {
		if (!a || !b) return a === b;
		return JSON.stringify(a) === JSON.stringify(b);
	}

	function sameContent(a, b) {
		if (!a || !b) return false;
		if ((a.activeId || null) !== (b.activeId || null)) return false;
		if (!!a.queuePaused !== !!b.queuePaused) return false;
		if (!a.items || !b.items || a.items.length !== b.items.length) return false;
		for (var i = 0; i < a.items.length; i++) {
			if (a.items[i].id !== b.items[i].id) return false;
			if (!sameItem(a.items[i], b.items[i])) return false;
		}
		return true;
	}

	function mapItems(items) {
		var map = {};
		for (var i = 0; i < items.length; i++) map[items[i].id] = items[i];
		return map;
	}

	function syncItemFrom(target, source) {
		var fresh = normalizeItem(source);
		if (!fresh) return target;
		Object.keys(target).forEach(function (field) {
			if (!Object.prototype.hasOwnProperty.call(fresh, field)) delete target[field];
		});
		Object.keys(fresh).forEach(function (field) {
			target[field] = fresh[field];
		});
		return target;
	}

	function mergeItemFieldwise(baseItem, localItem, storedItem) {
		var baseNormalized = baseItem ? (normalizeItem(baseItem) || {}) : null;
		var localNormalized = normalizeItem(localItem) || {};
		var storedNormalized = normalizeItem(storedItem) || {};
		var keys = {};
		Object.keys(storedNormalized).forEach(function (field) { keys[field] = true; });
		Object.keys(localNormalized).forEach(function (field) { keys[field] = true; });
		var out = {};
		Object.keys(keys).forEach(function (field) {
			if (field === 'id') {
				out[field] = localNormalized.id;
				return;
			}
			if (!baseNormalized) {
				out[field] = localNormalized[field] !== undefined ? localNormalized[field] : storedNormalized[field];
				return;
			}
			var baseJson = JSON.stringify(baseNormalized[field]);
			var localJson = JSON.stringify(localNormalized[field]);
			if (localJson !== baseJson) out[field] = localNormalized[field];
			else out[field] = storedNormalized[field];
		});
		return normalizeItem(out) || normalizeItem(localItem) || localItem;
	}

	function mergeStates(baseState, localState, storedState, flags) {
		flags = flags || {};
		var baseItems = (baseState && baseState.items) || [];
		var localItems = (localState && localState.items) || [];
		if (!storedState) {
			return {
				activeId: localState ? localState.activeId : null,
				queuePaused: !!(localState && localState.queuePaused),
				items: localItems.slice(),
				updatedAt: localState ? localState.updatedAt : 0
			};
		}
		var baseMap = mapItems(baseItems);
		var localMap = mapItems(localItems);
		var storedMap = mapItems(storedState.items);
		var items = [];
		var included = {};
		localItems.forEach(function (localItem) {
			var id = localItem.id;
			var baseItem = baseMap[id] || null;
			var storedItem = storedMap[id] || null;
			var isActiveDownload = localItem.status === 'downloading';
			if (!storedItem) {
				if (baseItem && !isActiveDownload) return;
				included[id] = true;
				items.push(localItem);
				return;
			}
			if (baseItem && sameItem(baseItem, localItem)) {
				included[id] = true;
				items.push(sameItem(localItem, storedItem) ? localItem : (normalizeItem(storedItem) || storedItem));
				return;
			}
			if (isActiveDownload) {
				included[id] = true;
				items.push(localItem);
				return;
			}
			if (baseItem && !sameItem(baseItem, storedItem)) {
				included[id] = true;
				items.push(mergeItemFieldwise(baseItem, localItem, storedItem));
				return;
			}
			included[id] = true;
			items.push(localItem);
		});
		storedState.items.forEach(function (storedItem) {
			var id = storedItem.id;
			if (included[id] || localMap[id] || baseMap[id]) return;
			if (flags.clearAll) return;
			if (flags.clearDone && storedItem.status === 'done') return;
			included[id] = true;
			items.push(normalizeItem(storedItem) || storedItem);
		});
		if (flags.clearAll) {
			items = items.filter(function (item) { return !!localMap[item.id]; });
		}
		if (flags.clearDone) {
			items = items.filter(function (item) {
				if (item.status !== 'done') return true;
				var localItem = localMap[item.id];
				return !!(localItem && !baseMap[item.id]);
			});
		}
		if (items.length > DOWNLOAD_LIST_MAX_ITEMS) items = items.slice(0, DOWNLOAD_LIST_MAX_ITEMS);
		var localActiveId = localState && localState.activeId && localMap[localState.activeId] ? localState.activeId : null;
		var baseActiveId = baseState && baseState.activeId && baseMap[baseState.activeId] ? baseState.activeId : null;
		var storedActiveId = storedState.activeId && storedMap[storedState.activeId] ? storedState.activeId : null;
		var localDownloadingActive = !!localActiveId && localItems.some(function (item) {
			return item.id === localActiveId && item.status === 'downloading';
		});
		var activeId;
		if (localDownloadingActive) activeId = localActiveId;
		else if (localActiveId !== baseActiveId) activeId = localActiveId;
		else if (storedActiveId !== baseActiveId) activeId = storedActiveId;
		else activeId = localActiveId;
		if (activeId && !included[activeId]) activeId = null;
		var localPaused = !!(localState && localState.queuePaused);
		var basePaused = !!(baseState && baseState.queuePaused);
		var storedPaused = !!storedState.queuePaused;
		var queuePaused;
		if (localPaused !== basePaused) queuePaused = localPaused;
		else if (storedPaused !== basePaused) queuePaused = storedPaused;
		else queuePaused = localPaused;
		return {
			activeId: activeId,
			queuePaused: queuePaused,
			items: items,
			updatedAt: Math.max(Number(storedState.updatedAt) || 0, Number(localState && localState.updatedAt) || 0)
		};
	}

	function applyContent(merged, updatedAt) {
		var localMap = mapItems(state.items);
		var nextItems = merged.items.map(function (item) {
			var existing = localMap[item.id];
			if (existing && existing !== item) return syncItemFrom(existing, item);
			return item;
		});
		state.items = nextItems;
		state.activeId = merged.activeId && nextItems.some(function (item) { return item.id === merged.activeId; }) ? merged.activeId : null;
		state.queuePaused = !!merged.queuePaused;
		if (updatedAt !== undefined) state.updatedAt = updatedAt;
	}

	function nextRevision(storedUpdatedAt) {
		var current = Number(now()) || 0;
		var prev = Math.max(
			Number(state.updatedAt) || 0,
			Number(base && base.updatedAt) || 0,
			Number(storedUpdatedAt) || 0
		);
		if (current <= prev) current = prev + 1;
		return current;
	}

	function touch() {
		state.updatedAt = now();
		mutationSeq++;
		dirty = true;
	}

	function backupCorruptRaw(raw) {
		var text = typeof raw === 'string' ? raw : '';
		if (!text) {
			try {
				text = JSON.stringify(raw);
			}
			catch (e) {
				text = String(raw);
			}
		}
		if (!text || text === corruptBackupRaw) return;
		corruptBackupRaw = text;
		try {
			var result = storage.set(key + '-backup', text);
			if (result && typeof result.then === 'function') {
				result.catch(function (e) {
					console.error('[EHD] Failed to back up corrupted download list.', e);
				});
			}
		}
		catch (e) {
			console.error('[EHD] Failed to back up corrupted download list.', e);
		}
	}

	function handleCorrupt(raw) {
		console.error('[EHD] Download list storage is corrupted; keeping a backup and attempting recovery.');
		backupCorruptRaw(raw);
		var salvaged = salvageList(raw);
		if (salvaged && salvaged.items.length) {
			console.error('[EHD] Recovered ' + salvaged.items.length + ' download list item(s) from corrupted storage.');
			return salvaged;
		}
		return null;
	}

	function onWriteSuccess(seqAtWrite, writtenSnapshot, usedFlags) {
		retryDelay = 0;
		if (retryTimer !== null) {
			clearTimeout(retryTimer);
			retryTimer = null;
		}
		base = writtenSnapshot;
		writeVersion++;
		if (usedFlags) {
			if (usedFlags.clearAll) clearAllPending = false;
			if (usedFlags.clearDone) clearDonePending = false;
		}
		if (mutationSeq === seqAtWrite) {
			dirty = false;
		}
		else {
			dirty = true;
			scheduleWrite();
		}
	}

	function onWriteFailed(error) {
		console.error('[EHD] Failed to save download list.', error);
		dirty = true;
		if (retryTimer === null) {
			retryDelay = retryDelay ? Math.min(retryDelay * 2, 5000) : 500;
			retryTimer = setTimeout(function () {
				retryTimer = null;
				if (dirty || pendingWrite) writeNow();
			}, retryDelay);
		}
	}

	function scheduleWrite() {
		if (writeTimer !== null) return;
		writeTimer = setTimeout(function () {
			writeTimer = null;
			if (pendingWrite || dirty) writeNow();
		}, throttleMs);
	}

	function writeSerialized() {
		if (!state.updatedAt) state.updatedAt = now();
		var payload = serializeState(state);
		var seqAtWrite = mutationSeq;
		var writtenSnapshot = snapshotState(state);
		var usedFlags = {
			clearAll: clearAllPending,
			clearDone: clearDonePending
		};
		var result;
		try {
			result = storage.set(key, payload);
		}
		catch (e) {
			onWriteFailed(e);
			return;
		}
		if (result && typeof result.then === 'function') {
			asyncPending++;
			result.then(function () {
				asyncPending = Math.max(0, asyncPending - 1);
				onWriteSuccess(seqAtWrite, writtenSnapshot, usedFlags);
			}, function (e) {
				asyncPending = Math.max(0, asyncPending - 1);
				onWriteFailed(e);
			});
			return;
		}
		if (result === false || result === null) {
			onWriteFailed(new Error('storage rejected write'));
			return;
		}
		onWriteSuccess(seqAtWrite, writtenSnapshot, usedFlags);
	}

	function performWrite(raw, readError, options) {
		options = options || {};
		var parsed = readError ? { status: 'error', state: null, raw: raw } : parseStoredList(raw);
		var stored = null;
		if (parsed.status === 'ok') stored = parsed.state;
		else if (parsed.status === 'corrupt') {
			var recovered = handleCorrupt(parsed.raw);
			if (recovered) {
				stored = recovered;
				parsed = { status: 'salvaged', state: recovered, raw: parsed.raw };
			}
		}
		var flags = { clearAll: clearAllPending, clearDone: clearDonePending };
		var merged = mergeStates(base, state, stored, flags);
		var stateChanged = !sameContent(merged, state);
		if (stateChanged) {
			applyContent(merged, stored ? Math.max(Number(merged.updatedAt) || 0, Number(stored.updatedAt) || 0) : merged.updatedAt);
		}
		var storedChanged = !!stored && !sameContent(merged, stored);
		var needsWrite;
		if (!stored) {
			if (parsed.status === 'corrupt' || parsed.status === 'error') needsWrite = state.items.length > 0 || dirty;
			else needsWrite = dirty || pendingWrite || state.items.length > 0 || Number(state.updatedAt) > 0;
		}
		else {
			needsWrite = storedChanged || parsed.status === 'salvaged';
		}
		if (!needsWrite) {
			if (stored) {
				base = snapshotState(stored);
				dirty = false;
				if (!state.updatedAt) state.updatedAt = stored.updatedAt;
				if (flags.clearAll) clearAllPending = false;
				if (flags.clearDone) clearDonePending = false;
			}
			if (stateChanged && !options.silent) emit({ type: 'loaded' });
			return stateChanged;
		}
		state.updatedAt = nextRevision(stored ? stored.updatedAt : 0);
		writeSerialized();
		if (stateChanged && !options.silent) emit({ type: 'loaded' });
		return stateChanged;
	}

	function readStoredSync() {
		var raw;
		var readError = false;
		try {
			raw = storage.get(key);
		}
		catch (e) {
			raw = undefined;
			readError = true;
		}
		return { raw: raw, readError: readError };
	}

	function writeNow(flushMode) {
		if (writeTimer !== null) {
			clearTimeout(writeTimer);
			writeTimer = null;
		}
		if (retryTimer !== null) {
			clearTimeout(retryTimer);
			retryTimer = null;
		}
		pendingWrite = false;
		var read = readStoredSync();
		var raw = read.raw;
		if (raw && typeof raw.then === 'function') {
			if (flushMode) {
				if (!dirty && !pendingWrite) return;
				state.updatedAt = nextRevision(0);
				writeSerialized();
				return;
			}
			asyncPending++;
			asyncChain = asyncChain.then(function () {
				var fresh = readStoredSync();
				return Promise.resolve(fresh.raw).then(function (value) {
					performWrite(value, fresh.readError);
				}, function () {
					performWrite(undefined, true);
				});
			}).then(function () {
				asyncPending = Math.max(0, asyncPending - 1);
			}, function () {
				asyncPending = Math.max(0, asyncPending - 1);
			});
			return;
		}
		performWrite(raw, read.readError);
	}

	function save(immediate) {
		if (immediate === false) {
			pendingWrite = true;
			scheduleWrite();
			return;
		}
		writeNow();
	}

	function flush() {
		if (writeTimer !== null) {
			clearTimeout(writeTimer);
			writeTimer = null;
		}
		if (retryTimer !== null) {
			clearTimeout(retryTimer);
			retryTimer = null;
		}
		if (!loaded && !dirty && !pendingWrite && asyncPending === 0 && state.items.length === 0) return;
		writeNow(true);
	}

	function applyLoaded(raw, readError) {
		var parsed = readError ? { status: 'error', state: null, raw: raw } : parseStoredList(raw);
		var stored = null;
		if (parsed.status === 'ok') stored = parsed.state;
		else if (parsed.status === 'corrupt') {
			var recovered = handleCorrupt(parsed.raw);
			if (recovered) {
				stored = recovered;
				parsed = { status: 'salvaged', state: recovered, raw: parsed.raw };
			}
		}
		if (!loaded) {
			loaded = true;
			if (stored) {
				var merged = mergeStates(base, state, stored, null);
				applyContent(merged, stored.updatedAt);
				base = snapshotState(stored);
				var localExtra = !sameContent(merged, stored);
				dirty = localExtra;
				emit({ type: 'loaded' });
				if (parsed.status === 'salvaged' || localExtra) {
					state.updatedAt = nextRevision(stored.updatedAt);
					writeSerialized();
				}
				return;
			}
			base = snapshotState(state);
			emit({ type: 'loaded' });
			return;
		}
		if (!stored) {
			emit({ type: 'loaded' });
			return;
		}
		performWrite(raw, readError, { silent: true });
		emit({ type: 'loaded' });
	}

	function load() {
		var startWriteVersion = writeVersion;
		var first = readStoredSync();
		return Promise.resolve(first.raw).then(function () {
			var current = first;
			if (writeVersion !== startWriteVersion) current = readStoredSync();
			return Promise.resolve(current.raw).then(function (freshValue) {
				applyLoaded(freshValue, current.readError);
				return state;
			}, function () {
				applyLoaded(undefined, true);
				return state;
			});
		}, function () {
			applyLoaded(undefined, true);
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
			clearDonePending = true;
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
		clearAllPending = true;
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
	parseStoredList,
	salvageList,
	createDownloadList
};
