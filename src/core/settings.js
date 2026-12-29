import { DEFAULT_SETTINGS, SETTINGS_VERSION, NUMERIC_SETTING_LIMITS, VIEWER_IMAGE_MODES, DOWNLOAD_IMAGE_MODES } from './constants.js';
import { setLanguage, LANGUAGES, AUTO_LANGUAGE } from '../i18n/index.js';

var SETTING_KEY = 'ehD-setting';
var THEMES = ['auto', 'light', 'dark'];
var KEEP_KEYS = Object.keys(DEFAULT_SETTINGS);

function resolveTheme(theme, win) {
	var value = THEMES.indexOf(theme) >= 0 ? theme : 'auto';
	if (value === 'light' || value === 'dark') return value;
	var target = win || (typeof window !== 'undefined' ? window : null);
	try {
		if (target && typeof target.matchMedia === 'function' && target.matchMedia('(prefers-color-scheme: dark)').matches) {
			return 'dark';
		}
	}
	catch (e) {}
	return 'light';
}

function applyTheme(theme, doc, host) {
	var target = doc || (typeof document !== 'undefined' ? document : null);
	var value = THEMES.indexOf(theme) >= 0 ? theme : 'auto';
	if (target && target.documentElement) {
		target.documentElement.setAttribute('data-ehd-theme', value);
	}
	var resolved = resolveTheme(value);
	if (host && typeof host.setAttribute === 'function') {
		host.setAttribute('data-theme', resolved);
	}
	return resolved;
}

function hasAsyncGmApi() {
	return typeof GM !== 'undefined' && GM && typeof GM.getValue === 'function' && typeof GM.setValue === 'function' && typeof GM.xmlHttpRequest === 'function';
}

function hasLegacyGmApi() {
	return typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
}

function loadSetting() {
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
	if (hasAsyncGmApi()) {
		return Promise.resolve().then(function () {
			return GM.getValue(SETTING_KEY);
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

var pendingSettingValue = null;

function saveSetting(value) {
	pendingSettingValue = value;
	try {
		var result;
		if (hasLegacyGmApi()) {
			result = GM_setValue(SETTING_KEY, value);
		}
		else if (hasAsyncGmApi()) {
			result = GM.setValue(SETTING_KEY, value);
		}
		else {
			result = localStorage.setItem(SETTING_KEY, value);
		}
		return Promise.resolve(result).then(function () {
			if (pendingSettingValue === value) pendingSettingValue = null;
		}, function (e) {
			console.error('[EHD] Failed to save setting.', e);
		});
	}
	catch (e) {
		console.error('[EHD] Failed to save setting.', e);
		return Promise.resolve();
	}
}

function flushSetting() {
	if (pendingSettingValue === null) return Promise.resolve();
	var value = pendingSettingValue;
	pendingSettingValue = null;
	try {
		if (hasLegacyGmApi()) {
			GM_setValue(SETTING_KEY, value);
			return Promise.resolve();
		}
		if (hasAsyncGmApi()) {
			try {
				var result = GM.setValue(SETTING_KEY, value);
				if (result && typeof result.catch === 'function') {
					result.catch(function (e) {
						console.error('[EHD] Failed to flush setting.', e);
					});
				}
			}
			catch (e) {
				console.error('[EHD] Failed to flush setting.', e);
			}
			return Promise.resolve();
		}
		localStorage.setItem(SETTING_KEY, value);
	}
	catch (e) {
		console.error('[EHD] Failed to flush setting.', e);
	}
	return Promise.resolve();
}

function normalizeSetting(raw) {
	var s = {};
	KEEP_KEYS.forEach(function (key) {
		s[key] = DEFAULT_SETTINGS[key];
	});
	if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
		KEEP_KEYS.forEach(function (key) {
			if (!Object.prototype.hasOwnProperty.call(raw, key)) return;
			var value = raw[key];
			if (value === undefined || value === null) return;
			s[key] = value;
		});
	}
	if (LANGUAGES.indexOf(s['language']) < 0 && s['language'] !== AUTO_LANGUAGE) s['language'] = DEFAULT_SETTINGS['language'];
	if (THEMES.indexOf(s['theme']) < 0) s['theme'] = 'auto';
	if (VIEWER_IMAGE_MODES.indexOf(s['viewer-image']) < 0) s['viewer-image'] = 'sprite';
	if (DOWNLOAD_IMAGE_MODES.indexOf(s['download-image']) < 0) s['download-image'] = 'original';
	if (typeof s['number-separator'] !== 'string') s['number-separator'] = String(s['number-separator'] == null ? '' : s['number-separator']);
	if (typeof s['dir-name'] !== 'string') s['dir-name'] = String(s['dir-name'] == null ? '' : s['dir-name']);
	if (typeof s['file-name'] !== 'string') s['file-name'] = String(s['file-name'] == null ? '' : s['file-name']);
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
	if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
		if (raw['image-limits-both']) legacy.imageLimitsBoth = true;
		if (raw['enable-multi-threading'] === false) legacy.singleThread = true;
	}
	s.__version = SETTINGS_VERSION;
	return {
		setting: s,
		changed: legacy.imageLimitsBoth || legacy.singleThread || previousVersion < SETTINGS_VERSION,
		legacy: legacy,
		previousVersion: previousVersion,
		versionChanged: previousVersion !== SETTINGS_VERSION
	};
}

function applySetting(setting, deps) {
	deps = deps || {};
	var s = setting || {};
	setLanguage(s['language']);
	var resolvedTheme = applyTheme(s['theme'], deps.document, deps.host);
	var derived = {
		needNumberImages: !!s['number-images'],
		theme: resolvedTheme
	};
	if (deps.numberInput) {
		deps.numberInput.checked = derived.needNumberImages;
	}
	if (typeof deps.refreshUiText === 'function') deps.refreshUiText(derived);
	return derived;
}

export {
	SETTING_KEY,
	THEMES,
	KEEP_KEYS,
	resolveTheme,
	applyTheme,
	loadSetting,
	saveSetting,
	flushSetting,
	normalizeSetting,
	migrateSetting,
	applySetting
};
