import { DEFAULT_SETTINGS, NUMERIC_SETTING_LIMITS } from './constants.js';

function normalizeSetting(raw) {
	var s = {};
	Object.keys(DEFAULT_SETTINGS).forEach(function (key) {
		s[key] = DEFAULT_SETTINGS[key];
	});
	if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
		Object.keys(raw).forEach(function (key) {
			if (key === '__proto__' || key === 'constructor' || key === 'prototype') return;
			s[key] = raw[key];
		});
	}
	if (s['status-in-title'] === true) s['status-in-title'] = 'blur';
	if (['never', 'blur', 'always'].indexOf(s['status-in-title']) < 0) s['status-in-title'] = 'never';
	if (['file', 'comment', 'none'].indexOf(s['save-info']) < 0) s['save-info'] = 'file';
	if (!s['number-separator']) s['number-separator'] = '：';
	if (!Array.isArray(s['save-info-list'])) {
		s['save-info-list'] = s['save-info-list'] ? String(s['save-info-list']).split(',') : DEFAULT_SETTINGS['save-info-list'].slice();
	}
	else {
		s['save-info-list'] = s['save-info-list'].slice();
	}
	Object.keys(NUMERIC_SETTING_LIMITS).forEach(function (key) {
		var limits = NUMERIC_SETTING_LIMITS[key];
		var value = s[key];
		var num = (value === '' || value === null || value === undefined) ? NaN : Number(value);
		if (!isFinite(num)) num = DEFAULT_SETTINGS[key];
		if (limits.min !== undefined && num < limits.min) num = limits.min;
		if (limits.max !== undefined && num > limits.max) num = limits.max;
		s[key] = num;
	});
	return s;
}

function migrateSetting(raw) {
	var s = normalizeSetting(raw);
	var legacy = {
		imageLimitsBoth: false,
		singleThread: false
	};
	if (s['image-limits-both']) {
		delete s['image-limits-both'];
		legacy.imageLimitsBoth = true;
	}
	if (s['enable-multi-threading'] === false) {
		delete s['enable-multi-threading'];
		legacy.singleThread = true;
	}
	return {
		setting: s,
		changed: legacy.imageLimitsBoth || legacy.singleThread,
		legacy: legacy
	};
}

export { normalizeSetting, migrateSetting };
