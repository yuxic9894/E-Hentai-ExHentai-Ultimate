function resolveGmXmlHttpRequest() {
	if (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function') {
		return function (details) { return GM.xmlHttpRequest(details); };
	}
	if (typeof GM_xmlhttpRequest === 'function') {
		return function (details) { return GM_xmlhttpRequest(details); };
	}
	return null;
}

function gmXmlHttpRequest(details) {
	var impl = resolveGmXmlHttpRequest();
	if (!impl) {
		console.error('[EHD] GM_xmlhttpRequest is not available in this userscript manager.');
		if (details && typeof details.onerror === 'function') {
			setTimeout(function () {
				try {
					details.onerror({ error: 'GM_xmlhttpRequest is not available', readyState: 0, status: 0, statusText: '', finalUrl: details.url || '', responseHeaders: '' });
				}
				catch (e) {
					console.error('[EHD] Failed to handle unavailable GM_xmlhttpRequest.', e);
				}
			}, 0);
		}
		return { abort: function () {} };
	}
	return impl(details);
}

function createRequestError(message, kind, extra) {
	var error = new Error(message);
	error.name = kind === 'abort' ? 'AbortError' : (kind === 'timeout' ? 'TimeoutError' : 'GMRequestError');
	error.kind = kind;
	if (extra) {
		Object.keys(extra).forEach(function (key) {
			error[key] = extra[key];
		});
	}
	return error;
}

function gmRequest(details) {
	details = details || {};
	var settled = false;
	var timer = null;
	var request = null;
	var resolvePromise;
	var rejectPromise;
	var promise = new Promise(function (resolve, reject) {
		resolvePromise = resolve;
		rejectPromise = reject;
	});

	function clearTimer() {
		if (timer !== null) {
			clearTimeout(timer);
			timer = null;
		}
	}

	function settle(handler, value) {
		if (settled) return;
		settled = true;
		clearTimer();
		handler(value);
	}

	function callCallback(name, arg) {
		if (typeof details[name] === 'function') {
			try {
				details[name](arg);
			}
			catch (e) {
				console.error('[EHD] Error in GM request ' + name + ' handler.', e);
			}
		}
	}

	function syntheticResponse(error) {
		return {
			error: error,
			readyState: 0,
			status: 0,
			statusText: '',
			finalUrl: details.url || '',
			responseHeaders: ''
		};
	}

	var wrapped = {};
	Object.keys(details).forEach(function (key) {
		wrapped[key] = details[key];
	});

	wrapped.onprogress = function (res) {
		if (settled) return;
		callCallback('onprogress', res);
	};
	wrapped.onload = function (res) {
		if (settled) return;
		callCallback('onload', res);
		settle(resolvePromise, res);
	};
	wrapped.onerror = function (res) {
		if (settled) return;
		var unavailable = !!(res && res.error === 'GM_xmlhttpRequest is not available');
		var error = createRequestError((res && res.error) || 'GM request failed', 'error', {
			response: res,
			retryable: !unavailable
		});
		settle(rejectPromise, error);
		callCallback('onerror', res);
	};
	wrapped.ontimeout = function (res) {
		if (settled) return;
		var error = createRequestError('GM request timed out', 'timeout', { response: res });
		settle(rejectPromise, error);
		callCallback('ontimeout', res);
	};
	wrapped.onabort = function (res) {
		if (settled) return;
		var error = createRequestError('GM request aborted', 'abort', { response: res });
		settle(rejectPromise, error);
		callCallback('onabort', res);
	};

	var timeout = Number(details.timeout);
	if (isFinite(timeout) && timeout > 0) {
		timer = setTimeout(function () {
			timer = null;
			if (settled) return;
			var res = syntheticResponse('timeout');
			var error = createRequestError('GM request timed out', 'timeout', { response: res });
			settle(rejectPromise, error);
			callCallback('ontimeout', res);
			if (request && typeof request.abort === 'function') {
				try { request.abort(); } catch (e) {}
			}
		}, timeout);
	}

	try {
		request = gmXmlHttpRequest(wrapped);
	}
	catch (e) {
		var requestError = createRequestError((e && e.message) || String(e), 'request', {
			cause: e,
			retryable: false
		});
		settle(rejectPromise, requestError);
		callCallback('onerror', syntheticResponse((e && e.message) || String(e)));
		return { promise: promise, abort: function () {} };
	}

	function abort() {
		if (settled) return;
		var res = syntheticResponse('aborted');
		var error = createRequestError('GM request aborted', 'abort', { response: res });
		settle(rejectPromise, error);
		callCallback('onabort', res);
		if (request && typeof request.abort === 'function') {
			try { request.abort(); } catch (e) {}
		}
	}

	return { promise: promise, abort: abort };
}

export { gmXmlHttpRequest, gmRequest };
