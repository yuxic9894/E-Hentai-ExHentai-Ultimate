function createPageListCache(maxEntries) {
	var limit = Math.max(1, Number(maxEntries) || 1);
	var entries = new Map();
	var cache = {
		get: function (key) {
			if (!entries.has(key)) return undefined;
			var value = entries.get(key);
			entries.delete(key);
			entries.set(key, value);
			return value;
		},
		set: function (key, value) {
			if (entries.has(key)) entries.delete(key);
			entries.set(key, value);
			while (entries.size > limit) {
				var oldest = entries.keys().next().value;
				entries.delete(oldest);
			}
			return cache;
		},
		has: function (key) {
			return entries.has(key);
		},
		delete: function (key) {
			return entries.delete(key);
		},
		clear: function () {
			entries.clear();
		},
		keys: function () {
			return entries.keys();
		},
		get size() {
			return entries.size;
		}
	};
	return cache;
}

export { createPageListCache };
