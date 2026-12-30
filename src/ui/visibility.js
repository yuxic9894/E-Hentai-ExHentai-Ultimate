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

export { createVisibilityHandler };
