import { t } from '../i18n/index.js';
import { requestFrame, cancelFrame } from './raf.js';

function setText(element, value) {
	var text = value == null ? '' : String(value);
	if (element.textContent !== text) element.textContent = text;
}

function createField(initial) {
	var field = {
		textContent: initial == null ? '' : String(initial),
		dataset: {},
		setAttribute: function (name, value) {
			this.dataset[name] = String(value);
		},
		getAttribute: function (name) {
			return Object.prototype.hasOwnProperty.call(this.dataset, name) ? this.dataset[name] : null;
		}
	};
	return field;
}

function updateProgress(nodeList, data) {
	if (!nodeList) return;
	if (data.name !== undefined) setText(nodeList.fileName, data.name);
	if (data.progress !== undefined && !Number.isNaN(data.progress)) {
		var nextValue = Number(data.progress);
		if (Number.isNaN(nextValue)) nextValue = 0;
		if (nodeList.progress.value !== nextValue) nodeList.progress.value = nextValue;
	}
	if (data.progressText !== undefined) setText(nodeList.progressText, data.progressText);
	if (data.status !== undefined) setText(nodeList.statusText, data.status);
	if (data.class !== undefined) {
		var className = ['ehD-page-row', data.class == null ? '' : data.class].join(' ').trim();
		if (nodeList.current.className !== className) nodeList.current.className = className;
	}
	if (typeof nodeList.onUpdate === 'function') nodeList.onUpdate(data);
}

function createProgressTable(deps) {
	deps = deps || {};
	var getRealIndex = deps.getRealIndex || function (index) { return index + 1; };
	var onAbort = deps.onAbort || function () {};
	var onNameClick = deps.onNameClick || function () {};
	var onUpdate = deps.onUpdate || null;
	var rowCache = new Map();

	function createRow(index, name) {
		var row = {
			index: index,
			current: { className: 'ehD-page-row' },
			fileName: createField(name),
			status: createField(''),
			statusText: createField(t('progress.waiting')),
			progress: { value: 0 },
			progressText: createField(''),
			abort: createField(t('progress.abort')),
			downloadId: undefined,
			onUpdate: onUpdate ? function (data) { onUpdate(index, data); } : null
		};
		return row;
	}

	function getRow(index, name) {
		var cached = rowCache.get(index);
		if (cached) return cached;
		var row = createRow(index, name !== undefined ? name : '#' + getRealIndex(index));
		rowCache.set(index, row);
		return row;
	}

	function getCachedRow(index) {
		return rowCache.get(index);
	}

	function handleClick(event) {
		var target = event && event.target;
		if (!target || typeof target.closest !== 'function') return;
		var abortNode = target.closest('.ehD-page-abort');
		if (abortNode) {
			var abortRow = abortNode.closest('[data-index]');
			if (!abortRow) return;
			var abortAttr = abortRow.getAttribute('data-index');
			if (abortAttr === null) return;
			var abortIndex = Number(abortAttr);
			if (!Number.isNaN(abortIndex)) onAbort(abortIndex, rowCache.get(abortIndex), event);
			return;
		}
		var nameNode = target.closest('.ehD-page-name');
		if (nameNode) {
			if (!event.ctrlKey && !event.altKey) return;
			var nameRow = nameNode.closest('[data-index]');
			if (!nameRow) return;
			var nameAttr = nameRow.getAttribute('data-index');
			if (nameAttr === null) return;
			var nameIndex = Number(nameAttr);
			if (!Number.isNaN(nameIndex)) onNameClick(nameIndex, rowCache.get(nameIndex), event);
		}
	}

	function init() {
		rowCache.clear();
	}

	function clear() {
		rowCache.clear();
	}

	return {
		init: init,
		clear: clear,
		getRow: getRow,
		getCachedRow: getCachedRow,
		handleClick: handleClick,
		rowCache: rowCache
	};
}

function createStatusUpdater(deps) {
	deps = deps || {};
	var getStatusElement = deps.getStatusElement || function () { return null; };
	var getState = deps.getState || function () { return {}; };
	var updateTitle = deps.updateTitle || function () {};
	var frameRequest = deps.requestAnimationFrame || requestFrame;
	var frameCancel = deps.cancelAnimationFrame || cancelFrame;
	var frameId = null;
	var pending = false;

	function render() {
		var state = getState() || {};
		var statusElement = getStatusElement();
		if (statusElement) {
			var statusText = t('status.total', {
				total: state.totalCount,
				fetching: state.inFlight ? state.inFlight.size : 0,
				success: state.downloadedCount,
				failed: state.failedCount
			});
			if (statusElement.textContent !== statusText) statusElement.textContent = statusText;
		}
		updateTitle();
	}

	function schedule() {
		if (pending) return;
		pending = true;
		frameId = frameRequest(function () {
			pending = false;
			frameId = null;
			render();
		});
	}

	function flush() {
		if (!pending) return;
		if (frameId !== null) frameCancel(frameId);
		pending = false;
		frameId = null;
		render();
	}

	return {
		schedule: schedule,
		flush: flush,
		render: render,
		isPending: function () { return pending; }
	};
}

export { updateProgress, createProgressTable, createStatusUpdater };
