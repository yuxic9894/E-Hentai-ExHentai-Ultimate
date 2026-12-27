import zhCN from './zh-CN.js';
import en from './en.js';

var LANGUAGES = ['zh-CN', 'en'];
var tables = {
	'zh-CN': zhCN,
	'en': en
};
var current = 'zh-CN';

function setLanguage(lang) {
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

export { t, setLanguage, getLanguage, LANGUAGES };
