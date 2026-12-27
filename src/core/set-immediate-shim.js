// JSZip 3.10.x depends on the `setimmediate` polyfill, which uses postMessage and checks
// `event.source === global`. In sandboxed userscript managers (e.g. Tampermonkey with @grant)
// `global` is a proxy while `event.source` is the page window, so the check fails and zip
// generation hangs. Installing a MessageChannel-based setImmediate before JSZip loads makes
// the polyfill skip its own implementation.
(function () {
	var targets = [];
	if (typeof window !== 'undefined') targets.push(window);
	if (typeof self !== 'undefined' && self !== window) targets.push(self);
	targets = targets.filter(function (target) { return typeof target.setImmediate !== 'function'; });
	if (!targets.length) return;

	var setImmediateImpl;
	var clearImmediateImpl;

	if (typeof MessageChannel === 'function') {
		var channel = new MessageChannel();
		var tasks = new Map();
		var nextHandle = 1;
		channel.port1.onmessage = function (event) {
			var handle = event.data;
			var task = tasks.get(handle);
			if (task) {
				tasks.delete(handle);
				task();
			}
		};
		setImmediateImpl = function (callback) {
			var args = Array.prototype.slice.call(arguments, 1);
			var handle = nextHandle++;
			tasks.set(handle, function () {
				callback.apply(null, args);
			});
			channel.port2.postMessage(handle);
			return handle;
		};
		clearImmediateImpl = function (handle) {
			tasks.delete(handle);
		};
	}
	else {
		setImmediateImpl = function (callback) {
			var args = Array.prototype.slice.call(arguments, 1);
			return setTimeout(function () {
				callback.apply(null, args);
			}, 0);
		};
		clearImmediateImpl = function (handle) {
			clearTimeout(handle);
		};
	}

	targets.forEach(function (target) {
		target.setImmediate = setImmediateImpl;
		target.clearImmediate = clearImmediateImpl;
	});
})();
