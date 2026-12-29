import zhCN from './zh-CN.js';
import en from './en.js';
import ja from './ja.js';
import ko from './ko.js';

var LANGUAGES = ['zh-CN', 'en', 'ja', 'ko'];
var AUTO_LANGUAGE = 'auto';
var tables = {
	'zh-CN': zhCN,
	'en': en,
	'ja': ja,
	'ko': ko
};
var current = 'zh-CN';

function detectLanguage(navLangs) {
	var list = Array.isArray(navLangs) ? navLangs : (navLangs ? [navLangs] : []);
	for (var i = 0; i < list.length; i++) {
		var tag = String(list[i] == null ? '' : list[i]).toLowerCase();
		if (!tag) continue;
		if (tag.indexOf('zh') === 0) return 'zh-CN';
		if (tag.indexOf('ja') === 0) return 'ja';
		if (tag.indexOf('ko') === 0) return 'ko';
		if (tag.indexOf('en') === 0) return 'en';
	}
	return 'en';
}

function setLanguage(lang) {
	if (lang === AUTO_LANGUAGE) {
		var navLangs = '';
		if (typeof navigator !== 'undefined' && navigator) {
			navLangs = navigator.languages || navigator.language || '';
		}
		current = detectLanguage(navLangs);
		return current;
	}
	current = tables[lang] ? lang : 'zh-CN';
	return current;
}

function getLanguage() {
	return current;
}

function t(key, params) {
	var table = tables[current] || tables['zh-CN'];
	var str = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : tables['zh-CN'][key];
	if (str === undefined) return key;
	if (!params) return str;
	return str.replace(/\{(\w+)\}/g, function (match, name) {
		return params[name] !== undefined && params[name] !== null ? String(params[name]) : match;
	});
}

export { t, setLanguage, getLanguage, LANGUAGES, AUTO_LANGUAGE, detectLanguage };
