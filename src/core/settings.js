import { DEFAULT_SETTINGS, SETTINGS_VERSION, NUMERIC_SETTING_LIMITS } from './constants.js';
import { t, setLanguage, LANGUAGES } from '../i18n/index.js';

var SETTING_KEY = 'ehD-setting';
var THEMES = ['auto', 'light', 'dark'];

function applyTheme(theme, doc) {
	var target = doc || (typeof document !== 'undefined' ? document : null);
	if (!target || !target.documentElement) return;
	var value = THEMES.indexOf(theme) >= 0 ? theme : 'auto';
	target.documentElement.setAttribute('data-ehd-theme', value);
}

function hasAsyncGmApi() {
	return typeof GM !== 'undefined' && GM && typeof GM.getValue === 'function' && typeof GM.setValue === 'function' && typeof GM.xmlHttpRequest === 'function';
}

function hasLegacyGmApi() {
	return typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
}

function loadSetting() {
	if (hasAsyncGmApi()) {
		return Promise.resolve().then(function () {
			return GM.getValue(SETTING_KEY);
		});
	}
	if (hasLegacyGmApi()) {
		return new Promise(function (resolve, reject) {
			try {
				resolve(GM_getValue(SETTING_KEY));
			}
			catch (e) {
				reject(e);
			}
		});
	}
	return new Promise(function (resolve, reject) {
		try {
			resolve(localStorage.getItem(SETTING_KEY));
		}
		catch (e) {
			reject(e);
		}
	});
}

function saveSetting(value) {
	try {
		var result;
		if (hasAsyncGmApi()) {
			result = GM.setValue(SETTING_KEY, value);
		}
		else if (hasLegacyGmApi()) {
			result = GM_setValue(SETTING_KEY, value);
		}
		else {
			result = localStorage.setItem(SETTING_KEY, value);
		}
		return Promise.resolve(result).catch(function (e) {
			console.error('[EHD] Failed to save setting.', e);
		});
	}
	catch (e) {
		console.error('[EHD] Failed to save setting.', e);
		return Promise.resolve();
	}
}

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
	if (LANGUAGES.indexOf(s['language']) < 0) s['language'] = 'zh-CN';
	if (THEMES.indexOf(s['theme']) < 0) s['theme'] = 'auto';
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
	s.__version = SETTINGS_VERSION;
	return s;
}

function migrateSetting(raw) {
	var previousVersion = 0;
	if (raw && typeof raw === 'object' && !Array.isArray(raw) && typeof raw.__version === 'number' && isFinite(raw.__version)) {
		previousVersion = raw.__version;
	}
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
	s.__version = SETTINGS_VERSION;
	return {
		setting: s,
		changed: legacy.imageLimitsBoth || legacy.singleThread,
		legacy: legacy,
		previousVersion: previousVersion,
		versionChanged: previousVersion !== SETTINGS_VERSION
	};
}

function applySetting(setting, deps) {
	deps = deps || {};
	var s = setting || {};
	setLanguage(s['language']);
	applyTheme(s['theme'], deps.document);
	var derived = {
		needNumberImages: !!s['number-images'],
		needTitleStatus: s['status-in-title'] === 'always'
	};
	if (deps.pauseButton) {
		deps.pauseButton.textContent = deps.isPausing
			? t('pause.resume')
			: (s['force-pause'] ? t('pause.force') : t('pause.normal'));
	}
	if (deps.numberInput) {
		deps.numberInput.checked = derived.needNumberImages;
	}
	if (s['hide-image-limits']) {
		if (typeof deps.stopLimitsPolling === 'function') deps.stopLimitsPolling();
	}
	else {
		if (typeof deps.getResolutionSetting === 'function') deps.getResolutionSetting(deps.forceResolution);
		if (typeof deps.startLimitsPolling === 'function') deps.startLimitsPolling();
	}
	if (s['hide-estimated-cost']) {
		if (typeof deps.hideCost === 'function') deps.hideCost();
	}
	else if (typeof deps.showPreCalcCost === 'function') {
		try {
			deps.showPreCalcCost();
		}
		catch (e) { }
	}
	if (typeof deps.refreshUiText === 'function') deps.refreshUiText(derived);
	return derived;
}

export {
	SETTING_KEY,
	THEMES,
	applyTheme,
	loadSetting,
	saveSetting,
	normalizeSetting,
	migrateSetting,
	applySetting
};
