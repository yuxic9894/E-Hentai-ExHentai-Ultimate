import { gmRequest } from './gm-request.js';

var PAGE_FETCH_TIMEOUT = 30000;
var PAGE_FETCH_CONCURRENCY = 3;

function createAbortError(message) {
	var error = new Error(message || 'Request aborted');
	error.name = 'AbortError';
	error.kind = 'abort';
	return error;
}

function createTimeoutError(timeout) {
	var error = new Error('Request timed out after ' + timeout + 'ms');
	error.name = 'TimeoutError';
	error.kind = 'timeout';
	return error;
}

function isAbortError(error) {
	return !!error && (error.kind === 'abort' || error.name === 'AbortError');
}

function fetchPageViaGm(url, options) {
	options = options || {};
	var method = options.method || 'GET';
	var timeout = options.timeout === undefined ? PAGE_FETCH_TIMEOUT : Number(options.timeout);
	if (!isFinite(timeout) || timeout < 0) timeout = 0;
	var handle = gmRequest({
		method: method,
		url: url,
		timeout: timeout,
		anonymous: false,
		headers: options.headers
	});
	var promise = handle.promise.then(function (res) {
		var status = res && res.status;
		var responseText = res && res.responseText;
		if (status !== 200 || !responseText) {
			var error = new Error('Failed to fetch page: HTTP ' + status);
			error.name = 'FetchPageError';
			error.kind = 'http';
			error.status = status;
			error.responseText = responseText;
			error.url = url;
			throw error;
		}
		return {
			status: status,
			responseText: responseText,
			responseURL: (res && res.finalUrl) || url,
			url: url
		};
	}, function (error) {
		var kind = error && error.kind;
		if (kind === 'abort') {
			var abortError = createAbortError();
			abortError.url = url;
			throw abortError;
		}
		if (kind === 'timeout') {
			var timeoutError = createTimeoutError(timeout);
			timeoutError.url = url;
			throw timeoutError;
		}
		var networkError = new Error((error && error.message) || 'Network error while fetching page');
		networkError.name = 'FetchPageError';
		networkError.kind = 'network';
		networkError.url = url;
		networkError.cause = error;
		throw networkError;
	});
	return { promise: promise, abort: handle.abort };
}

function fetchPage(url, options) {
	options = options || {};
	if (options.transport === 'gm') return fetchPageViaGm(url, options);
	var method = options.method || 'GET';
	var timeout = options.timeout === undefined ? PAGE_FETCH_TIMEOUT : Number(options.timeout);
	if (!isFinite(timeout) || timeout < 0) timeout = 0;
	var xhr = new XMLHttpRequest();
	var settled = false;
	var timer = null;
	var resolvePromise;
	var rejectPromise;
	var promise = new Promise(function (resolve, reject) {
		resolvePromise = resolve;
		rejectPromise = reject;
	});

	function cleanup() {
		if (timer !== null) {
			clearTimeout(timer);
			timer = null;
		}
		xhr.onload = null;
		xhr.onerror = null;
		xhr.ontimeout = null;
		xhr.onabort = null;
	}

	function settle(handler, value) {
		if (settled) return;
		settled = true;
		cleanup();
		handler(value);
	}

	function createHttpError(status, responseText) {
		var error = new Error('Failed to fetch page: HTTP ' + status);
		error.name = 'FetchPageError';
		error.kind = 'http';
		error.status = status;
		error.responseText = responseText;
		error.url = url;
		return error;
	}

	xhr.onload = function () {
		if (settled) return;
		var status = xhr.status;
		var responseText = xhr.responseText;
		if (status !== 200 || !responseText) {
			settle(rejectPromise, createHttpError(status, responseText));
			return;
		}
		settle(resolvePromise, {
			status: status,
			responseText: responseText,
			responseURL: xhr.responseURL || url,
			url: url
		});
	};
	xhr.onerror = function () {
		if (settled) return;
		var error = new Error('Network error while fetching page');
		error.name = 'FetchPageError';
		error.kind = 'network';
		error.url = url;
		settle(rejectPromise, error);
	};
	xhr.ontimeout = function () {
		if (settled) return;
		var error = createTimeoutError(timeout);
		error.url = url;
		settle(rejectPromise, error);
	};
	xhr.onabort = function () {
		if (settled) return;
		settle(rejectPromise, createAbortError());
	};

	function abort() {
		if (settled) return;
		var error = createAbortError();
		error.url = url;
		settle(rejectPromise, error);
		try { xhr.abort(); } catch (e) {}
	}

	try {
		xhr.open(method, url, true);
		if (options.headers && typeof xhr.setRequestHeader === 'function') {
			Object.keys(options.headers).forEach(function (name) {
				xhr.setRequestHeader(name, options.headers[name]);
			});
		}
		if (timeout > 0) {
			xhr.timeout = timeout;
			timer = setTimeout(function () {
				timer = null;
				if (settled) return;
				var error = createTimeoutError(timeout);
				error.url = url;
				settle(rejectPromise, error);
				try { xhr.abort(); } catch (e) {}
			}, timeout);
		}
		xhr.send(options.body === undefined ? null : options.body);
	}
	catch (e) {
		var requestError = e instanceof Error ? e : new Error(String(e));
		requestError.kind = requestError.kind || 'request';
		requestError.retryable = false;
		requestError.url = url;
		settle(rejectPromise, requestError);
	}

	return { promise: promise, abort: abort };
}

function fetchPageWithRetry(url, options) {
	options = options || {};
	var maxRetries = options.maxRetries === undefined ? 0 : Math.max(0, Number(options.maxRetries) || 0);
	var retryDelayMs = Math.max(0, Number(options.retryDelayMs) || 0);
	var attempt = 0;
	var current = null;
	var retryTimer = null;
	var stopped = false;
	var settled = false;
	var resolvePromise;
	var rejectPromise;
	var promise = new Promise(function (resolve, reject) {
		resolvePromise = resolve;
		rejectPromise = reject;
	});

	function clearRetryTimer() {
		if (retryTimer !== null) {
			clearTimeout(retryTimer);
			retryTimer = null;
		}
	}

	function isActive() {
		if (stopped) return false;
		if (typeof options.isActive === 'function') {
			try {
				return !!options.isActive();
			}
			catch (e) {
				return false;
			}
		}
		return true;
	}

	function finishResolve(value) {
		if (settled) return;
		settled = true;
		clearRetryTimer();
		resolvePromise(value);
	}

	function finishReject(error) {
		if (settled) return;
		settled = true;
		clearRetryTimer();
		rejectPromise(error);
	}

	function scheduleRetry() {
		var delay = retryDelayMs * Math.pow(2, Math.max(0, attempt - 1));
		if (delay <= 0) {
			start();
			return;
		}
		retryTimer = setTimeout(function () {
			retryTimer = null;
			if (settled || stopped) return;
			start();
		}, delay);
	}

	function handleError(error) {
		if (settled || stopped) return;
		if (isAbortError(error)) {
			stopped = true;
			finishReject(error);
			return;
		}
		if (!isActive()) {
			stopped = true;
			finishReject(createAbortError());
			return;
		}
		if (attempt < maxRetries && !(error && error.retryable === false)) {
			attempt++;
			if (typeof options.onRetry === 'function') {
				try {
					options.onRetry(attempt, error);
				}
				catch (e) {
					console.error('[EHD] Error in page retry handler.', e);
				}
			}
			scheduleRetry();
			return;
		}
		finishReject(error);
	}

	function start() {
		if (settled || stopped) return;
		if (!isActive()) {
			finishReject(createAbortError());
			return;
		}
		var handle = fetchPage(url, options);
		current = handle;
		handle.promise.then(function (res) {
			if (current === handle) current = null;
			if (settled || stopped) return;
			if (!isActive()) {
				finishReject(createAbortError());
				return;
			}
			var value;
			try {
				value = typeof options.validate === 'function' ? options.validate(res) : res;
			}
			catch (error) {
				handleError(error);
				return;
			}
			finishResolve(value);
		}, function (error) {
			if (current === handle) current = null;
			if (settled || stopped) return;
			handleError(error);
		});
	}

	function abort() {
		if (settled) return;
		stopped = true;
		clearRetryTimer();
		var handle = current;
		current = null;
		if (handle && typeof handle.abort === 'function') {
			try { handle.abort(); } catch (e) {}
		}
		finishReject(createAbortError());
	}

	start();
	return { promise: promise, abort: abort };
}

function fetchPagesPool(count, fetchOne, options) {
	options = options || {};
	count = Math.max(0, Number(count) || 0);
	var concurrency = Math.max(1, Math.min(Number(options.concurrency) || PAGE_FETCH_CONCURRENCY, count || 1));
	var continueOnError = !!options.continueOnError;
	var results = new Array(count);
	var next = 0;
	var stopped = false;
	var settled = false;
	var active = new Set();
	var resolvePool;
	var rejectPool;
	var promise = new Promise(function (resolve, reject) {
		resolvePool = resolve;
		rejectPool = reject;
	});

	function abortActive() {
		active.forEach(function (handle) {
			if (handle && typeof handle.abort === 'function') {
				try { handle.abort(); } catch (e) {}
			}
		});
		active.clear();
	}

	function fail(error) {
		if (settled) return;
		stopped = true;
		settled = true;
		abortActive();
		rejectPool(error);
	}

	function abort() {
		if (settled) return;
		stopped = true;
		settled = true;
		abortActive();
		rejectPool(createAbortError());
	}

	function worker() {
		if (stopped || settled) return Promise.resolve();
		var index = next++;
		if (index >= count) return Promise.resolve();
		var result;
		try {
			result = fetchOne(index);
		}
		catch (error) {
			if (continueOnError) {
				results[index] = { error: error };
				return worker();
			}
			fail(error);
			return Promise.resolve();
		}
		var handle = null;
		var pagePromise;
		if (result && typeof result.then === 'function') {
			pagePromise = result;
		}
		else if (result && result.promise && typeof result.promise.then === 'function') {
			handle = result;
			pagePromise = result.promise;
		}
		else {
			pagePromise = Promise.resolve(result);
		}
		if (handle) active.add(handle);
		return Promise.resolve(pagePromise).then(function (value) {
			if (handle) active.delete(handle);
			if (stopped || settled) return;
			results[index] = value;
			return worker();
		}, function (error) {
			if (handle) active.delete(handle);
			if (stopped || settled) return;
			if (continueOnError) {
				results[index] = { error: error };
				return worker();
			}
			fail(error);
		});
	}

	if (count === 0) {
		settled = true;
		resolvePool(results);
		return { promise: promise, abort: abort };
	}

	var workers = [];
	for (var i = 0; i < concurrency; i++) {
		workers.push(worker());
	}
	Promise.all(workers).then(function () {
		if (settled) return;
		settled = true;
		resolvePool(results);
	}, function (error) {
		fail(error);
	});

	return { promise: promise, abort: abort };
}

export {
	PAGE_FETCH_TIMEOUT,
	PAGE_FETCH_CONCURRENCY,
	createAbortError,
	createTimeoutError,
	isAbortError,
	fetchPage,
	fetchPageViaGm,
	fetchPageWithRetry,
	fetchPagesPool
};
