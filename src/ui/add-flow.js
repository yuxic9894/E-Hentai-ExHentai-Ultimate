var ADD_CONFIRM_MS = 3000;

function createAddFlow(options) {
	options = options || {};
	var state = options.state || {};
	if (state.addConfirmGid === undefined) state.addConfirmGid = null;
	if (!state.addSteps || typeof state.addSteps !== 'object') state.addSteps = {};
	var confirmMs = typeof options.confirmMs === 'number' && options.confirmMs > 0 ? options.confirmMs : ADD_CONFIRM_MS;
	var onExpire = options.onExpire || function () {};
	var confirmTimer = null;

	function clearConfirm() {
		if (confirmTimer !== null) {
			clearTimeout(confirmTimer);
			confirmTimer = null;
		}
		state.addConfirmGid = null;
	}

	function isConfirming(gid) {
		return state.addConfirmGid !== null && state.addConfirmGid !== undefined && gid !== undefined && gid !== null && String(state.addConfirmGid) === String(gid);
	}

	function beginConfirm(gid) {
		gid = String(gid);
		if (confirmTimer !== null) clearTimeout(confirmTimer);
		state.addConfirmGid = gid;
		confirmTimer = setTimeout(function () {
			confirmTimer = null;
			if (state.addConfirmGid === gid) {
				state.addConfirmGid = null;
				onExpire(gid);
			}
		}, confirmMs);
	}

	function prune(presentGids) {
		presentGids = presentGids || {};
		Object.keys(state.addSteps).forEach(function (gid) {
			if (!presentGids[gid]) delete state.addSteps[gid];
		});
		if (state.addConfirmGid !== null && !presentGids[state.addConfirmGid]) clearConfirm();
	}

	function click(gid, item) {
		gid = String(gid);
		if (!item) {
			clearConfirm();
			delete state.addSteps[gid];
			return 'add';
		}
		if (state.addConfirmGid === gid) {
			clearConfirm();
			if (item.status !== 'downloading') delete state.addSteps[gid];
			return 'remove';
		}
		if (item.status === 'done' || state.addSteps[gid]) {
			beginConfirm(gid);
			return 'confirm';
		}
		state.addSteps[gid] = 2;
		clearConfirm();
		return 'start';
	}

	function dispose() {
		if (confirmTimer !== null) {
			clearTimeout(confirmTimer);
			confirmTimer = null;
		}
	}

	return {
		state: state,
		isConfirming: isConfirming,
		clearConfirm: clearConfirm,
		beginConfirm: beginConfirm,
		prune: prune,
		click: click,
		dispose: dispose
	};
}

export { ADD_CONFIRM_MS, createAddFlow };
