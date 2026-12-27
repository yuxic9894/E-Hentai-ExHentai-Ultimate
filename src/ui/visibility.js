function shouldShowTitleStatus(options) {
	options = options || {};
	var mode = options.mode;
	if (mode === 'always') return true;
	if (mode === 'blur') {
		var isHidden = !!options.isHidden;
		var isFocused = options.isFocused !== false;
		var inactive = isHidden || !isFocused;
		return inactive && (!!options.isDownloading || !!options.wasShown);
	}
	return false;
}

function formatTitleStatus(options) {
	options = options || {};
	var status;
	if (options.isPausing) {
		status = '❙❙';
	}
	else if (options.downloadedCount < options.totalCount) {
		status = '↓ ' + options.downloadedCount + '/' + options.totalCount;
	}
	else if (options.totalCount === 0) {
		status = '↓';
	}
	else {
		status = '√';
	}
	var pretitle = options.pretitle == null ? '' : options.pretitle;
	return '[' + status + '] ' + pretitle;
}

function createTitleStatusUpdater(deps) {
	deps = deps || {};
	var getState = deps.getState || function () { return {}; };
	var getSetting = deps.getSetting || function () { return {}; };
	var getTitle = deps.getTitle || function () { return ''; };
	var setTitle = deps.setTitle || function () {};
	var isHidden = deps.isHidden || function () {
		return typeof document !== 'undefined' && !!document.hidden;
	};

	function update() {
		var state = getState() || {};
		var setting = getSetting() || {};
		var pretitle = state.pretitle == null ? '' : state.pretitle;
		var show = shouldShowTitleStatus({
			mode: setting['status-in-title'],
			isDownloading: !!state.isDownloading,
			isHidden: !!isHidden(),
			isFocused: state.windowFocused !== false,
			wasShown: !!state.needTitleStatus
		});
		if (show) {
			var title = formatTitleStatus({
				pretitle: pretitle,
				isPausing: !!state.isPausing,
				downloadedCount: state.downloadedCount,
				totalCount: state.totalCount
			});
			if (getTitle() !== title) setTitle(title);
		}
		else if (state.needTitleStatus) {
			if (getTitle() !== pretitle) setTitle(pretitle);
		}
		state.needTitleStatus = show;
	}

	return { update: update };
}

function createVisibilityHandler(deps) {
	deps = deps || {};
	var getState = deps.getState || function () { return {}; };
	var getDocument = deps.getDocument || function () { return document; };
	var onVisible = deps.onVisible || function () {};
	var onTitleChange = deps.onTitleChange || function () {};

	function handleVisibilityChange() {
		var state = getState();
		var doc = getDocument();
		var isHidden = !!(doc && doc.hidden);
		state.visibleState = !isHidden;
		onTitleChange();
		var emptyAudio = state.emptyAudio;
		if (!emptyAudio) return;
		if (isHidden && ((state.isDownloading && !state.isPausing) || state.isSaving)) {
			var playPromise = emptyAudio.play();
			if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(function () {});
		}
		else {
			emptyAudio.pause();
			onVisible();
		}
	}

	return { handleVisibilityChange: handleVisibilityChange };
}

export {
	shouldShowTitleStatus,
	formatTitleStatus,
	createTitleStatusUpdater,
	createVisibilityHandler
};
