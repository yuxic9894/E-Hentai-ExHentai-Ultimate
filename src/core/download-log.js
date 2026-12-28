var DEFAULT_LOG_LIMIT = 200;

function createDownloadLog(options) {
	options = options || {};
	var limit = Math.max(1, Number(options.limit) || DEFAULT_LOG_LIMIT);
	var now = options.now || function () { return Date.now(); };
	var entries = [];
	var seq = 0;

	function add(key, params, level) {
		if (!key) return null;
		var entry = {
			id: ++seq,
			timestamp: now(),
			key: String(key),
			params: params && typeof params === 'object' ? params : {},
			level: level || 'info'
		};
		entries.push(entry);
		if (entries.length > limit) entries.splice(0, entries.length - limit);
		return entry;
	}

	function clear() {
		entries.length = 0;
	}

	function list() {
		return entries.slice();
	}

	function size() {
		return entries.length;
	}

	return {
		add: add,
		clear: clear,
		list: list,
		size: size,
		limit: limit
	};
}

export { createDownloadLog, DEFAULT_LOG_LIMIT };
