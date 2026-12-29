var FAILURE_REASONS = ['network', 'cancelled', 'partial'];
var PROGRESS_PATCH_FIELDS = {
	progress: true,
	downloaded: true,
	failed: true,
	totalPages: true,
	selectedPages: true,
	speed: true,
	sizeMB: true,
	pages: true
};

function isProgressPatch(patch) {
	if (!patch || typeof patch !== 'object') return false;
	if (!Object.prototype.hasOwnProperty.call(patch, 'progress')) return false;
	var keys = Object.keys(patch);
	for (var i = 0; i < keys.length; i++) {
		if (!PROGRESS_PATCH_FIELDS[keys[i]]) return false;
	}
	return true;
}

function createQueueRunner(deps) {
	deps = deps || {};
	var list = deps.list;
	if (!list) throw new Error('createQueueRunner requires a download list');
	var engine = deps.engine || {};
	var now = deps.now || function () { return Date.now(); };
	var listeners = [];
	var clearing = false;

	function emit(event) {
		listeners.slice().forEach(function (fn) {
			try {
				fn(event);
			}
			catch (e) {
				console.error('[EHD] Queue runner listener error.', e);
			}
		});
	}

	function subscribe(fn) {
		if (typeof fn !== 'function') return function () {};
		listeners.push(fn);
		return function () {
			var index = listeners.indexOf(fn);
			if (index >= 0) listeners.splice(index, 1);
		};
	}

	function getActive() {
		var state = list.getState();
		return state.activeId ? list.getItem(state.activeId) : null;
	}

	function hasResumableSession(item) {
		return typeof engine.canResumeItem === 'function' && !!engine.canResumeItem(item);
	}

	function startNext() {
		var state = list.getState();
		if (state.queuePaused) return null;
		var active = getActive();
		if (active && (active.status === 'downloading' || active.status === 'paused')) return null;
		for (var i = 0; i < state.items.length; i++) {
			if (state.items[i].status === 'queued') {
				return startItem(state.items[i].id);
			}
		}
		return null;
	}

	function launch(item, options) {
		var startResult;
		try {
			startResult = engine.start ? engine.start(item, options || {}) : null;
		}
		catch (error) {
			startResult = Promise.reject(error);
		}
		if (!startResult || typeof startResult.then !== 'function') return;
		startResult.catch(function (error) {
			if (clearing) return;
			var current = list.getItem(item.id);
			if (!current || current.status !== 'downloading') return;
			if (error && error.kind !== 'range' && error.kind !== 'empty-selection') {
				console.error('[EHD] Failed to start download.', error);
			}
			var reason = error && error.kind === 'cancelled' ? 'cancelled' : 'network';
			reportFailed(reason, { detail: error && error.message ? error.message : '' });
		});
	}

	function startItem(id) {
		var item = list.getItem(id);
		if (!item) return { ok: false, reason: 'missing' };
		var active = getActive();
		if (active && active.id !== id && active.status === 'downloading') {
			emit({ type: 'busy', item: item, id: id });
			return { ok: false, reason: 'busy', item: item };
		}
		if (active && active.id !== id && active.status === 'paused') {
			list.update(active.id, { status: 'queued', speed: '' });
		}
		if (item.status === 'paused' && list.getState().activeId === id) return resumeItem(id);
		if (item.status === 'downloading') return { ok: true, item: item };
		list.setQueuePaused(false);
		list.setActive(id);
		list.update(id, {
			status: 'downloading',
			error: '',
			speed: '',
			progress: 0,
			downloaded: 0,
			failed: 0,
			startedAt: now(),
			finishedAt: 0
		});
		emit({ type: 'item:started', item: list.getItem(id), id: id });
		launch(list.getItem(id), { retryFailed: false });
		return { ok: true, item: list.getItem(id) };
	}

	function pauseItem(id) {
		var item = list.getItem(id);
		if (!item) return { ok: false, reason: 'missing' };
		if (item.status !== 'downloading') return { ok: false, reason: 'not-downloading', item: item };
		var state = list.getState();
		if (state.activeId !== id) return { ok: false, reason: 'not-active', item: item };
		list.update(id, { status: 'paused', speed: '' });
		if (typeof engine.pause === 'function') engine.pause();
		emit({ type: 'item:paused', item: list.getItem(id), id: id });
		return { ok: true, item: list.getItem(id) };
	}

	function resumeItem(id) {
		var item = list.getItem(id);
		if (!item) return { ok: false, reason: 'missing' };
		if (item.status !== 'paused') return { ok: false, reason: 'not-paused', item: item };
		var active = getActive();
		if (active && active.id !== id && active.status === 'downloading') {
			emit({ type: 'busy', item: item, id: id });
			return { ok: false, reason: 'busy', item: item };
		}
		var state = list.getState();
		if (state.activeId === id) {
			if (hasResumableSession(item)) {
				list.setQueuePaused(false);
				list.update(id, { status: 'downloading', error: '', speed: '' });
				if (typeof engine.resume === 'function') engine.resume();
				emit({ type: 'item:resumed', item: list.getItem(id), id: id });
				return { ok: true, item: list.getItem(id) };
			}
			list.setQueuePaused(false);
			list.update(id, {
				status: 'downloading',
				error: '',
				speed: '',
				progress: 0,
				downloaded: 0,
				failed: 0,
				startedAt: now(),
				finishedAt: 0
			});
			emit({ type: 'item:resumed', item: list.getItem(id), id: id, restarted: true });
			launch(list.getItem(id), { retryFailed: false });
			return { ok: true, item: list.getItem(id) };
		}
		return startItem(id);
	}

	function retryItem(id) {
		var item = list.getItem(id);
		if (!item) return { ok: false, reason: 'missing' };
		if (item.status !== 'failed') return startItem(id);
		var active = getActive();
		if (active && active.id !== id && active.status === 'downloading') {
			emit({ type: 'busy', item: item, id: id });
			return { ok: false, reason: 'busy', item: item };
		}
		if (active && active.id !== id && active.status === 'paused') {
			list.update(active.id, { status: 'queued', speed: '' });
		}
		list.setQueuePaused(false);
		list.setActive(id);
		list.update(id, {
			status: 'downloading',
			error: '',
			speed: '',
			progress: 0,
			downloaded: 0,
			failed: 0,
			startedAt: now(),
			finishedAt: 0
		});
		emit({ type: 'item:started', item: list.getItem(id), id: id, retry: true });
		launch(list.getItem(id), { retryFailed: true });
		return { ok: true, item: list.getItem(id) };
	}

	function removeItem(id) {
		var item = list.getItem(id);
		if (!item) return { ok: false, reason: 'missing' };
		if (item.status === 'downloading') {
			emit({ type: 'busy', item: item, id: id });
			return { ok: false, reason: 'active', item: item };
		}
		var state = list.getState();
		var wasActive = state.activeId === id;
		if (wasActive) {
			if (typeof engine.cancel === 'function') engine.cancel();
			list.setActive(null);
		}
		list.remove(id);
		emit({ type: 'item:removed', item: item, id: id });
		if (wasActive && !list.getState().queuePaused) startNext();
		return { ok: true, item: item };
	}

	function pauseAll() {
		list.setQueuePaused(true);
		var active = getActive();
		if (active && active.status === 'downloading') {
			list.update(active.id, { status: 'paused', speed: '' });
			if (typeof engine.pause === 'function') engine.pause();
			emit({ type: 'item:paused', item: list.getItem(active.id), id: active.id });
		}
		emit({ type: 'queue:paused' });
		return { ok: true };
	}

	function resumeAll() {
		list.setQueuePaused(false);
		var active = getActive();
		if (active && active.status === 'paused') {
			resumeItem(active.id);
		}
		else if (!active || active.status !== 'downloading') {
			startNext();
		}
		emit({ type: 'queue:resumed' });
		return { ok: true };
	}

	function startAll() {
		list.setQueuePaused(false);
		var active = getActive();
		if (active && active.status === 'downloading') return { ok: true };
		if (active && active.status === 'paused') return resumeItem(active.id);
		return startNext() || { ok: true };
	}

	function clearDone() {
		var removed = list.clearDone();
		if (removed > 0) emit({ type: 'queue:cleared-done', removed: removed });
		return removed;
	}

	function clearAll() {
		var active = getActive();
		clearing = true;
		try {
			list.setActive(null);
			if (active && (active.status === 'downloading' || active.status === 'paused')) {
				if (typeof engine.cancel === 'function') engine.cancel();
			}
			var removed = list.clearAll();
			emit({ type: 'queue:cleared', removed: removed });
			return removed;
		}
		finally {
			clearing = false;
		}
	}

	function reportProgress(progress) {
		var active = getActive();
		if (!active || active.status !== 'downloading') return;
		progress = progress || {};
		var selectedTotal = Number(progress.total) || Number(active.selectedPages) || Number(active.totalPages) || Number(active.pages) || 0;
		var galleryTotal = Math.max(Number(active.totalPages) || 0, Number(active.pages) || 0) || selectedTotal;
		var done = Number(progress.done) || 0;
		var failed = Number(progress.failed) || 0;
		var percent = progress.percent;
		if (percent === undefined || percent === null || !isFinite(Number(percent))) {
			percent = selectedTotal > 0 ? Math.round(((done + failed) / selectedTotal) * 100) : 0;
		}
		percent = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
		var patch = {
			progress: percent,
			downloaded: done,
			failed: failed,
			totalPages: galleryTotal,
			selectedPages: selectedTotal,
			speed: progress.speed || '',
			sizeMB: Number(progress.sizeMB) || active.sizeMB || 0
		};
		if (progress.pages !== undefined && progress.pages !== null) patch.pages = progress.pages;
		var item = list.update(active.id, patch, { immediate: false });
		emit({ type: 'item:progress', item: item, id: active.id, progress: progress });
	}

	function reportDone(result) {
		var active = getActive();
		if (!active) return;
		result = result || {};
		var selectedTotal = Number(active.selectedPages) || Number(active.totalPages) || Number(active.pages) || Number(active.downloaded) || 0;
		var galleryTotal = Math.max(Number(active.totalPages) || 0, Number(active.pages) || 0) || selectedTotal;
		list.update(active.id, {
			status: 'done',
			progress: 100,
			downloaded: selectedTotal,
			failed: 0,
			totalPages: galleryTotal,
			selectedPages: selectedTotal,
			sizeMB: Number(result.sizeMB) || active.sizeMB || 0,
			speed: '',
			error: '',
			finishedAt: result.finishedAt || now()
		});
		list.setActive(null);
		emit({ type: 'item:done', item: list.getItem(active.id), id: active.id });
		if (!list.getState().queuePaused) startNext();
	}

	function reportFailed(reason, detail) {
		var active = getActive();
		if (!active) return;
		var normalized = FAILURE_REASONS.indexOf(reason) >= 0 ? reason : 'network';
		var patch = {
			status: 'failed',
			error: normalized,
			speed: '',
			finishedAt: now()
		};
		if (detail && typeof detail === 'object') {
			if (detail.failed !== undefined) patch.failed = Number(detail.failed) || 0;
			if (detail.done !== undefined) patch.downloaded = Number(detail.done) || 0;
			if (detail.total !== undefined) patch.selectedPages = Number(detail.total) || Number(active.selectedPages) || 0;
		}
		list.update(active.id, patch);
		list.setActive(null);
		emit({ type: 'item:failed', item: list.getItem(active.id), id: active.id, reason: normalized });
		if (!list.getState().queuePaused) startNext();
	}

	return {
		subscribe: subscribe,
		getActive: getActive,
		startItem: startItem,
		pauseItem: pauseItem,
		resumeItem: resumeItem,
		retryItem: retryItem,
		removeItem: removeItem,
		pauseAll: pauseAll,
		resumeAll: resumeAll,
		startAll: startAll,
		clearDone: clearDone,
		clearAll: clearAll,
		startNext: startNext,
		reportProgress: reportProgress,
		reportDone: reportDone,
		reportFailed: reportFailed
	};
}

export { FAILURE_REASONS, isProgressPatch, createQueueRunner };
