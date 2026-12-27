import { t } from '../i18n/index.js';
import { requestFrame, cancelFrame } from './raf.js';

function setText(element, value) {
	var text = value == null ? '' : String(value);
	if (element.textContent !== text) element.textContent = text;
}

function updateProgress(nodeList, data) {
	if (!nodeList) return;
	if (data.name !== undefined) setText(nodeList.fileName, data.name);
	if (data.progress !== undefined && !Number.isNaN(data.progress)) {
		var nextValue = Number(data.progress);
		if (Number.isNaN(nextValue)) nextValue = 0;
		if (nodeList.progress.value !== nextValue) nodeList.progress.value = data.progress;
	}
	if (data.progressText !== undefined) setText(nodeList.progressText, data.progressText);
	if (data.status !== undefined) setText(nodeList.statusText, data.status);
	if (data.class !== undefined) {
		var className = ['ehD-pt-item', data.class == null ? '' : data.class].join(' ').trim();
		if (nodeList.current.className !== className) nodeList.current.className = className;
	}
}

function createProgressTable(deps) {
	deps = deps || {};
	var getTable = deps.getTable || function () { return null; };
	var getRealIndex = deps.getRealIndex || function (index) { return index + 1; };
	var onAbort = deps.onAbort || function () {};
	var onNameClick = deps.onNameClick || function () {};
	var rowCache = new Map();
	var boundTable = null;

	function createRow(index, name) {
		var row = document.createElement('tr');
		row.className = 'ehD-pt-item';
		row.setAttribute('data-index', index);

		var fileName = document.createElement('td');
		fileName.className = 'ehD-pt-name';
		fileName.textContent = name;

		var progressOuter = document.createElement('td');
		progressOuter.className = 'ehD-pt-progress-outer';
		var progress = document.createElement('progress');
		progress.className = 'ehD-pt-progress';
		var progressText = document.createElement('span');
		progressText.className = 'ehD-pt-progress-text';
		progressOuter.appendChild(progress);
		progressOuter.appendChild(progressText);

		var status = document.createElement('td');
		status.className = 'ehD-pt-status';
		var statusText = document.createElement('span');
		statusText.className = 'ehD-pt-status-text';
		statusText.textContent = t('progress.waiting');
		var abort = document.createElement('span');
		abort.className = 'ehD-pt-abort';
		abort.textContent = t('progress.abort');
		status.appendChild(statusText);
		status.appendChild(abort);

		row.appendChild(fileName);
		row.appendChild(progressOuter);
		row.appendChild(status);

		return {
			current: row,
			fileName: fileName,
			status: status,
			statusText: statusText,
			progress: progress,
			progressText: progressText,
			abort: abort
		};
	}

	function getRow(index, name) {
		var cached = rowCache.get(index);
		if (cached) return cached;
		var row = createRow(index, name !== undefined ? name : '#' + getRealIndex(index));
		rowCache.set(index, row);
		var table = getTable();
		if (table) table.appendChild(row.current);
		return row;
	}

	function getCachedRow(index) {
		return rowCache.get(index);
	}

	function handleClick(event) {
		var target = event.target;
		if (!target || typeof target.closest !== 'function') return;
		var abortNode = target.closest('.ehD-pt-abort');
		if (abortNode) {
			var abortRow = abortNode.closest('tr');
			if (!abortRow) return;
			var abortAttr = abortRow.getAttribute('data-index');
			if (abortAttr === null) return;
			var abortIndex = Number(abortAttr);
			if (!Number.isNaN(abortIndex)) onAbort(abortIndex, rowCache.get(abortIndex), event);
			return;
		}
		var nameNode = target.closest('.ehD-pt-name');
		if (nameNode) {
			if (!event.ctrlKey && !event.altKey) return;
			var nameRow = nameNode.closest('tr');
			if (!nameRow) return;
			var nameAttr = nameRow.getAttribute('data-index');
			if (nameAttr === null) return;
			var nameIndex = Number(nameAttr);
			if (!Number.isNaN(nameIndex)) onNameClick(nameIndex, rowCache.get(nameIndex), event);
		}
	}

	function init(table) {
		rowCache.clear();
		if (boundTable && boundTable !== table) {
			boundTable.removeEventListener('click', handleClick);
		}
		if (table && table !== boundTable) {
			boundTable = table;
			table.addEventListener('click', handleClick);
		}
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
