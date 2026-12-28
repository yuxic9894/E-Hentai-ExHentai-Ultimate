import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc } from './format.js';

var SETTINGS_SCHEMA = [
	{
		key: 'viewer-image',
		type: 'segment',
		group: 'basic',
		default: 'resample',
		action: 'set-viewer-image',
		options: [['sprite', 's.viewer-image.sprite'], ['resample', 's.viewer-image.resample'], ['full', 's.viewer-image.full']]
	},
	{
		key: 'thread-count',
		type: 'number',
		group: 'basic',
		min: 1,
		default: 5,
		inputWidth: '46px'
	},
	{
		key: 'timeout',
		type: 'number',
		group: 'basic',
		min: 0,
		default: 300,
		inputWidth: '46px'
	},
	{
		key: 'speed-detect',
		type: 'checkbox',
		group: 'basic',
		default: false,
		inline: [
			{ key: 'speed-expired', type: 'number', paramName: 'expired', min: 1, default: 30, inputWidth: '46px' },
			{ key: 'speed-min', type: 'number', paramName: 'min', min: 0, default: 5, inputWidth: '46px' }
		]
	},
	{
		key: 'retry-count',
		type: 'number',
		group: 'basic',
		min: 1,
		default: 3,
		inputWidth: '46px'
	},
	{
		key: 'number-images',
		type: 'checkbox',
		group: 'basic',
		default: false,
		inline: [
			{ key: 'number-separator', type: 'text', paramName: 'input', placeholder: '：', default: '', inputWidth: '46px' }
		]
	},
	{
		key: 'dir-name',
		type: 'text',
		group: 'basic',
		placeholder: '{gid}_{token}',
		default: '',
		inputWidth: '112px'
	},
	{
		key: 'file-name',
		type: 'text',
		group: 'basic',
		placeholder: '{title}',
		default: '',
		inputWidth: '112px'
	},
	{
		key: 'compression-level',
		type: 'number',
		group: 'advanced',
		min: 0,
		max: 9,
		default: 0,
		inputWidth: '46px',
		noteKey: 'n.compression'
	},
	{
		key: 'store-in-fs',
		type: 'checkbox',
		group: 'advanced',
		default: false,
		noteKey: 'n.storeInFs',
		disabled: function (ctx) { return !ctx.isFileSystemAccessSupported; },
		disabledTitleKey: 's.store-in-fs.unsupported'
	}
];

var THEME_OPTIONS = ['auto', 'light', 'dark'];
var LANGUAGE_OPTIONS = [['zh-CN', '简体中文'], ['en', 'English']];
var TEMPLATE_KEYS = ['gid', 'token', 'title', 'subtitle', 'category', 'uploader'];

function getSchemaEntry(key) {
	for (var i = 0; i < SETTINGS_SCHEMA.length; i++) {
		if (SETTINGS_SCHEMA[i].key === key) return SETTINGS_SCHEMA[i];
	}
	return null;
}

function getNoteNumbers() {
	var numbers = {};
	var next = 1;
	SETTINGS_SCHEMA.forEach(function (entry) {
		if (!entry.noteKey) return;
		if (numbers[entry.noteKey] === undefined) numbers[entry.noteKey] = next++;
	});
	return numbers;
}

function renderControl(entry, setting) {
	var value = setting[entry.key];
	var attrs = 'class="ehD-text-input ehD-text-input--sm ehD-setting-num" data-setting="' + esc(entry.key) + '"';
	if (entry.type === 'number') {
		attrs = 'type="number" ' + attrs;
		if (entry.min !== undefined) attrs += ' min="' + entry.min + '"';
		if (entry.max !== undefined) attrs += ' max="' + entry.max + '"';
		if (entry.step !== undefined) attrs += ' step="' + entry.step + '"';
		attrs += ' value="' + esc(value === undefined || value === null ? entry.default : value) + '"';
		return '<input ' + attrs + '>';
	}
	if (entry.type === 'text') {
		attrs = 'type="text" class="ehD-text-input ehD-text-input--sm ehD-setting-text" data-setting="' + esc(entry.key) + '"';
		if (entry.placeholder !== undefined) attrs += ' placeholder="' + esc(entry.placeholder) + '"';
		attrs += ' value="' + esc(value === undefined || value === null ? '' : value) + '" autocomplete="off" spellcheck="false"';
		return '<input ' + attrs + '>';
	}
	if (entry.type === 'checkbox') {
		return '<input class="ehD-input-check" type="checkbox" data-setting="' + esc(entry.key) + '"' + (value ? ' checked' : '') + '>';
	}
	return '';
}

function interpolateLabel(label, controls) {
	var parts = String(label).split(/(\{input\}|\{select\}|\{expired\}|\{min\})/g);
	return parts.map(function (part) {
		var key = part.replace(/[{}]/g, '');
		if (controls[key] !== undefined) return controls[key];
		return esc(part);
	}).join('');
}

function renderTemplateList() {
	return '<div class="ehD-token-list">' + TEMPLATE_KEYS.map(function (key) {
		return '<span title="' + esc(t('settings.template.' + key + '.title')) + '">' + t('settings.template.' + key) + '</span>';
	}).join('') + '</div>';
}

function renderSettingRow(entry, ctx, noteNumbers) {
	var setting = ctx.settingsDraft || {};
	if (entry.type === 'segment') {
		var options = (entry.options || []).map(function (option) { return [option[0], t(option[1])]; });
		return renderSegment(t('s.' + entry.key), entry.action, options, setting[entry.key] || entry.default);
	}
	var label = t('s.' + entry.key);
	var sup = entry.noteKey ? '<sup>(' + noteNumbers[entry.noteKey] + ')</sup>' : '';
	var disabled = typeof entry.disabled === 'function' && entry.disabled(ctx);
	var disabledClass = disabled ? ' ehD-setting-row--disabled' : '';
	var disabledTitle = disabled && entry.disabledTitleKey ? ' title="' + esc(t(entry.disabledTitleKey)) + '"' : '';
	var content = '';
	if (entry.type === 'checkbox') {
		var controls = {};
		(entry.inline || []).forEach(function (sub) {
			controls[sub.paramName || sub.key] = renderControl(sub, setting);
		});
		var inner = entry.inline && entry.inline.length ? interpolateLabel(label, controls) : esc(label);
		content = '<label class="ehD-check-row"><input class="ehD-input-check" type="checkbox" data-setting="' + esc(entry.key) + '"' + (setting[entry.key] ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span>' + inner + '</span></label>' + (sup ? ' ' + sup : '');
	}
	else if (entry.type === 'number' || entry.type === 'text') {
		var input = renderControl(entry, setting);
		content = '<label>' + interpolateLabel(label, { input: input }) + '</label>' + (sup ? ' ' + sup : '');
	}
	else {
		content = esc(label);
	}
	return '<div class="ehD-setting-row' + disabledClass + '"' + disabledTitle + '>' + content + '</div>';
}

function renderSegment(label, action, options, current) {
	return '<div class="ehD-setting-row ehD-setting-row--stack">' +
		'<span class="ehD-setting-label">' + esc(label) + '</span>' +
		'<div class="ehD-seg" role="radiogroup" aria-label="' + esc(label) + '">' +
			options.map(function (option) {
				var value = option[0];
				var text = option[1];
				return '<button type="button" role="radio" aria-checked="' + (current === value ? 'true' : 'false') + '" data-action="' + action + '" data-value="' + esc(value) + '">' + esc(text) + '</button>';
			}).join('') +
		'</div>' +
	'</div>';
}

function renderSettingsTab(ctx) {
	var setting = ctx.settingsDraft || {};
	var noteNumbers = getNoteNumbers();
	var html = '<div class="ehD-subtabs" role="tablist" aria-label="' + esc(t('tab.settings')) + '">' +
		'<button class="ehD-subtab" type="button" role="tab" data-action="settings-tab" data-subtab="basic" aria-selected="' + (ctx.settingsTab === 'basic' ? 'true' : 'false') + '">' + esc(t('settings.tab.basic')) + '</button>' +
		'<button class="ehD-subtab" type="button" role="tab" data-action="settings-tab" data-subtab="advanced" aria-selected="' + (ctx.settingsTab === 'advanced' ? 'true' : 'false') + '">' + esc(t('settings.tab.advanced')) + '</button>' +
	'</div>';
	html += '<div class="ehD-settings-body">';
	if (ctx.settingsTab === 'advanced') {
		SETTINGS_SCHEMA.filter(function (entry) { return entry.group === 'advanced'; }).forEach(function (entry) {
			html += renderSettingRow(entry, ctx, noteNumbers);
		});
		html += '<div class="ehD-inline-note" style="margin-top:10px;align-items:flex-start">' + icon('info') + '<span><strong>' + esc(t('settings.builtin.title')) + '</strong><br>' + esc(t('settings.builtin.list')) + '</span></div>';
		html += '<div class="ehD-disclosure ehD-notes">' +
			'<button class="ehD-disclosure-trigger" type="button" data-action="toggle-notes" aria-expanded="' + (ctx.notesOpen ? 'true' : 'false') + '">' + icon('info') + '<span class="ehD-disclosure-label">' + esc(t('settings.notes')) + '</span>' + icon('chevronDown', 'ehD-disclosure-chevron') + '</button>' +
			'<div class="ehD-notes-body"' + (ctx.notesOpen ? '' : ' hidden') + '>' +
				'<p>' + esc(t('n.compression')) + '</p>' +
				'<p>' + esc(t('n.storeInFs')) + '</p>' +
			'</div>' +
		'</div>';
	}
	else {
		html += renderSegment(t('settings.theme'), 'set-theme', THEME_OPTIONS.map(function (value) { return [value, t('settings.theme.' + value)]; }), setting.theme);
		html += renderSegment(t('settings.language'), 'set-lang', LANGUAGE_OPTIONS, setting.language);
		SETTINGS_SCHEMA.filter(function (entry) { return entry.group === 'basic'; }).forEach(function (entry) {
			html += renderSettingRow(entry, ctx, noteNumbers);
		});
		html += '<div class="ehD-setting-templates ehD-setting-templates--shared"><p class="ehD-helper">' + esc(t('settings.template.note')) + '</p>' + renderTemplateList() + '</div>';
	}
	html += '</div>';
	return html;
}

function settingsDirty(draft, saved) {
	if (!draft || !saved) return false;
	var keys = Object.keys(saved);
	for (var i = 0; i < keys.length; i++) {
		var key = keys[i];
		if (key === '__version') continue;
		if (String(draft[key]) !== String(saved[key])) return true;
	}
	return false;
}

function renderSettingsFooter(ctx) {
	var dirty = ctx.settingsDirty !== undefined ? ctx.settingsDirty : settingsDirty(ctx.settingsDraft, ctx.settings);
	return '<footer class="ehD-panel-footer">' +
		'<button class="ehD-btn ehD-btn--text ehD-btn--sm" type="button" data-action="feedback">' + icon('external') + '<span>' + esc(t('settings.feedback')) + '</span></button>' +
		(dirty ? '<span class="ehD-dirty-dot">' + esc(t('settings.dirty')) + '</span>' : '') +
		'<span class="ehD-footer-spacer"></span>' +
		'<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="settings-cancel">' + esc(t('settings.cancel')) + '</button>' +
		'<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="settings-save">' + esc(t('settings.save')) + '</button>' +
	'</footer>';
}

function fillSettingsPanel(panel, setting) {
	if (!panel || !setting) return;
	SETTINGS_SCHEMA.forEach(function (entry) {
		if (entry.type === 'segment') {
			(entry.options || []).forEach(function (option) {
				var btn = panel.querySelector('[data-action="' + entry.action + '"][data-value="' + option[0] + '"]');
				if (btn) btn.setAttribute('aria-checked', setting[entry.key] === option[0] ? 'true' : 'false');
			});
			return;
		}
		var control = panel.querySelector('[data-setting="' + entry.key + '"]');
		if (!control) return;
		if (entry.type === 'checkbox') {
			control.checked = !!setting[entry.key];
		}
		else {
			var raw = setting[entry.key];
			control.value = raw === undefined || raw === null ? '' : String(raw);
		}
		(entry.inline || []).forEach(function (sub) {
			var subControl = panel.querySelector('[data-setting="' + sub.key + '"]');
			if (!subControl) return;
			if (sub.type === 'checkbox') subControl.checked = !!setting[sub.key];
			else {
				var subRaw = setting[sub.key];
				subControl.value = subRaw === undefined || subRaw === null ? '' : String(subRaw);
			}
		});
	});
	THEME_OPTIONS.forEach(function (value) {
		var btn = panel.querySelector('[data-action="set-theme"][data-value="' + value + '"]');
		if (btn) btn.setAttribute('aria-checked', setting.theme === value ? 'true' : 'false');
	});
	LANGUAGE_OPTIONS.forEach(function (option) {
		var btn = panel.querySelector('[data-action="set-lang"][data-value="' + option[0] + '"]');
		if (btn) btn.setAttribute('aria-checked', setting.language === option[0] ? 'true' : 'false');
	});
}

function readSettingsPanel(panel) {
	var result = {};
	SETTINGS_SCHEMA.forEach(function (entry) {
		if (entry.type === 'segment') {
			var selected = panel.querySelector('[data-action="' + entry.action + '"][aria-checked="true"]');
			if (selected) result[entry.key] = selected.getAttribute('data-value');
			return;
		}
		var control = panel.querySelector('[data-setting="' + entry.key + '"]');
		if (control) {
			if (entry.type === 'checkbox') {
				result[entry.key] = !!control.checked;
			}
			else if (control.value !== '') {
				if (entry.type === 'number') {
					var numValue = Number(control.value);
					if (isNaN(numValue)) numValue = Number(entry.default);
					if (isNaN(numValue)) numValue = 0;
					if (entry.min !== undefined && numValue < entry.min) numValue = entry.min;
					if (entry.max !== undefined && numValue > entry.max) numValue = entry.max;
					result[entry.key] = numValue;
				}
				else {
					result[entry.key] = control.value;
				}
			}
		}
		(entry.inline || []).forEach(function (sub) {
			var subControl = panel.querySelector('[data-setting="' + sub.key + '"]');
			if (!subControl) return;
			if (sub.type === 'checkbox') {
				result[sub.key] = !!subControl.checked;
			}
			else if (sub.type === 'number') {
				if (subControl.value !== '') {
					var subNum = Number(subControl.value);
					if (isNaN(subNum)) subNum = Number(sub.default);
					if (isNaN(subNum)) subNum = 0;
					if (sub.min !== undefined && subNum < sub.min) subNum = sub.min;
					if (sub.max !== undefined && subNum > sub.max) subNum = sub.max;
					result[sub.key] = subNum;
				}
			}
			else {
				result[sub.key] = subControl.value;
			}
		});
	});
	var themeBtn = panel.querySelector('[data-action="set-theme"][aria-checked="true"]');
	if (themeBtn) result.theme = themeBtn.getAttribute('data-value');
	var langBtn = panel.querySelector('[data-action="set-lang"][aria-checked="true"]');
	if (langBtn) result.language = langBtn.getAttribute('data-value');
	return result;
}

export {
	SETTINGS_SCHEMA,
	THEME_OPTIONS,
	LANGUAGE_OPTIONS,
	TEMPLATE_KEYS,
	getSchemaEntry,
	getNoteNumbers,
	renderSettingsTab,
	renderSettingsFooter,
	settingsDirty,
	fillSettingsPanel,
	readSettingsPanel
};
