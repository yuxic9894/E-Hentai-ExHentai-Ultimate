import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc } from './format.js';
import { renderLogSection } from './panel-log.js';
import { FAVORITE_CATEGORY_MIN, FAVORITE_CATEGORY_MAX } from '../core/constants.js';
import { favoriteCategoryLabel } from '../core/favorites.js';

var SETTINGS_SCHEMA = [
	{
		key: 'gallery-title',
		type: 'segment',
		group: 'viewer',
		default: 'default',
		action: 'set-gallery-title',
		options: [['default', 's.gallery-title.default'], ['japanese', 's.gallery-title.japanese']]
	},
	{
		key: 'viewer-image',
		type: 'segment',
		group: 'viewer',
		default: 'resample',
		action: 'set-viewer-image',
		options: [['resample', 's.viewer-image.resample'], ['full', 's.viewer-image.full']]
	},
	{
		key: 'viewer-reading',
		type: 'segment',
		group: 'viewer',
		default: 'single',
		action: 'set-viewer-reading',
		options: [['single', 's.viewer-reading.single'], ['continuous', 's.viewer-reading.continuous']]
	},
	{
		key: 'viewer-zoom',
		type: 'checkbox',
		group: 'viewer',
		default: true
	},
	{
		key: 'viewer-batch',
		type: 'number',
		group: 'viewer',
		min: 1,
		max: 10,
		default: 5,
		inputWidth: '46px'
	},
	{
		key: 'panel-expand-zoom',
		type: 'segment',
		group: 'basic',
		default: '1.25',
		action: 'set-panel-expand-zoom',
		options: [['1.25', 's.panel-expand-zoom.1.25'], ['1.5', 's.panel-expand-zoom.1.5']]
	},
	{
		key: 'download-image',
		type: 'segment',
		group: 'basic',
		row: 'download',
		default: 'resample',
		action: 'set-download-image',
		options: [['resample', 's.download-image.resample'], ['original', 's.download-image.original']]
	},
	{
		key: 'convert-image',
		type: 'segment',
		group: 'basic',
		row: 'download',
		default: 'none',
		action: 'set-convert-image',
		options: [['none', 's.convert-image.none'], ['jpeg', 's.convert-image.jpeg'], ['png', 's.convert-image.png']]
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
		default: '{subtitle} ',
		inputWidth: '112px'
	},
	{
		key: 'file-name',
		type: 'text',
		group: 'basic',
		placeholder: '{title}',
		default: '{subtitle} ',
		inputWidth: '112px'
	},
	{
		key: 'auto-favorite',
		type: 'checkbox',
		group: 'advanced',
		default: false,
		disabled: function (ctx) { return !ctx.favoriteAvailable; },
		disabledTitleKey: 's.auto-favorite.unavailable',
		append: ['favorite-category']
	},
	{
		key: 'favorite-category',
		type: 'select',
		group: 'advanced',
		default: 0,
		attachedTo: 'auto-favorite',
		disabled: function (ctx) { return !ctx.favoriteAvailable; },
		disabledTitleKey: 's.auto-favorite.unavailable'
	},
	{
		key: 'save-meta',
		type: 'multi-select',
		group: 'advanced',
		default: false,
		options: [
			['meta-txt', 's.save-meta.option.txt', 's.save-meta.short.txt'],
			['meta-json', 's.save-meta.option.json', 's.save-meta.short.json'],
			['meta-comment', 's.save-meta.option.comment', 's.save-meta.short.comment']
		]
	},
	{
		key: 'store-in-fs',
		type: 'checkbox',
		group: 'advanced',
		default: false,
		disabled: function (ctx) { return !ctx.isFileSystemAccessSupported; },
		disabledTitleKey: 's.store-in-fs.unsupported'
	},
	{
		key: 'compression-level',
		type: 'number',
		group: 'advanced',
		min: 0,
		max: 9,
		default: 0,
		inputWidth: '46px',
		notes: true
	}
];

var THEME_OPTIONS = ['auto', 'light', 'dark'];
var LANGUAGE_OPTIONS = [
	['auto', 'settings.language.auto'],
	['zh-CN', '简中'],
	['en', 'English'],
	['ja', '日本語'],
	['ko', '한국어']
];
var TEMPLATE_KEYS = ['gid', 'token', 'title', 'subtitle', 'category', 'uploader'];

function getSchemaEntry(key) {
	for (var i = 0; i < SETTINGS_SCHEMA.length; i++) {
		if (SETTINGS_SCHEMA[i].key === key) return SETTINGS_SCHEMA[i];
	}
	return null;
}

function metaSelectedKeys(entry, setting) {
	var selected = [];
	(entry.options || []).forEach(function (option) {
		if (setting && setting[option[0]]) selected.push(option[0]);
	});
	return selected;
}

function metaSummary(entry, setting) {
	var options = entry.options || [];
	var selected = metaSelectedKeys(entry, setting);
	if (!selected.length) return t('s.' + entry.key + '.summary.none');
	if (selected.length === options.length) return t('s.' + entry.key + '.summary.all');
	return selected.map(function (key) {
		for (var i = 0; i < options.length; i++) {
			if (options[i][0] === key) return t(options[i][2] || options[i][1]);
		}
		return key;
	}).join(' / ');
}

function renderMetaMenu(ctx, position) {
	if (!ctx || !ctx.metaMenuOpen) return '';
	var entry = getSchemaEntry('save-meta');
	if (!entry) return '';
	var setting = ctx.settingsDraft || {};
	var label = t('s.' + entry.key);
	var pos = position || { left: 0, top: 0, placement: 'bottom' };
	var left = Math.round(Number(pos.left) || 0);
	var top = Math.round(Number(pos.top) || 0);
	return '<div class="ehD-meta-menu" id="ehd-meta-menu" role="group" aria-label="' + esc(label) + '" data-placement="' + esc(pos.placement || 'bottom') + '" style="left:' + left + 'px;top:' + top + 'px">' +
		(entry.options || []).map(function (option) {
			return '<label class="ehD-check-row ehD-meta-option"><input class="ehD-input-check" type="checkbox" data-setting="' + esc(option[0]) + '"' + (setting[option[0]] ? ' checked' : '') + '><span>' + esc(t(option[1])) + '</span></label>';
		}).join('') +
	'</div>';
}

function renderControl(entry, setting, ctx) {
	var value = setting[entry.key];
	var attrs = 'class="ehD-text-input ehD-text-input--sm ehD-setting-num" data-setting="' + esc(entry.key) + '"';
	if (entry.type === 'select') {
		var rawValue = value === undefined || value === null || value === '' ? entry.default : value;
		var numericValue = Number(rawValue);
		if (!isFinite(numericValue)) numericValue = Number(entry.default) || 0;
		var categories = ctx && Array.isArray(ctx.favoriteCategories) ? ctx.favoriteCategories : null;
		var disabled = typeof entry.disabled === 'function' && entry.disabled(ctx || {});
		var optionsHtml = '';
		for (var index = FAVORITE_CATEGORY_MIN; index <= FAVORITE_CATEGORY_MAX; index++) {
			optionsHtml += '<option value="' + index + '"' + (numericValue === index ? ' selected' : '') + '>' + esc(favoriteCategoryLabel(index, categories)) + '</option>';
		}
		return '<select class="ehD-select" data-setting="' + esc(entry.key) + '" aria-label="' + esc(t('s.' + entry.key)) + '"' + (disabled ? ' disabled' : '') + '>' + optionsHtml + '</select>';
	}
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
		attrs += ' value="' + esc(value === undefined || value === null ? (entry.default === undefined ? '' : entry.default) : value) + '" autocomplete="off" spellcheck="false"';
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

function renderSettingRow(entry, ctx) {
	var setting = ctx.settingsDraft || {};
	if (entry.type === 'segment') {
		var options = (entry.options || []).map(function (option) { return [option[0], t(option[1])]; });
		return renderSegment(t('s.' + entry.key), entry.action, options, setting[entry.key] || entry.default);
	}
	var label = t('s.' + entry.key);
	var disabled = typeof entry.disabled === 'function' && entry.disabled(ctx);
	var disabledClass = disabled ? ' ehD-setting-row--disabled' : '';
	var disabledTitle = disabled && entry.disabledTitleKey ? ' title="' + esc(t(entry.disabledTitleKey)) + '"' : '';
	var content = '';
	if (entry.type === 'multi-select') {
		var summary = metaSummary(entry, setting);
		var selectedKeys = metaSelectedKeys(entry, setting);
		var expanded = !!(ctx && ctx.metaMenuOpen);
		return '<div class="ehD-setting-row ehD-setting-row--multi">' +
			'<span class="ehD-setting-label">' + esc(label) + '</span>' +
			'<button class="ehD-multi-toggle" type="button" data-action="toggle-meta-menu" data-meta-selected="' + esc(selectedKeys.join(',')) + '" aria-haspopup="true" aria-expanded="' + (expanded ? 'true' : 'false') + '" aria-controls="ehd-meta-menu" aria-label="' + esc(label + t('meta.separator') + summary) + '">' +
				'<span class="ehD-multi-summary">' + esc(summary) + '</span>' +
				icon('chevronDown', 'ehD-multi-chevron') +
			'</button>' +
		'</div>';
	}
	if (entry.type === 'checkbox') {
		var controls = {};
		(entry.inline || []).forEach(function (sub) {
			controls[sub.paramName || sub.key] = renderControl(sub, setting);
		});
		var inner = entry.inline && entry.inline.length ? interpolateLabel(label, controls) : esc(label);
		var appended = '';
		(entry.append || []).forEach(function (subKey) {
			var subEntry = getSchemaEntry(subKey);
			if (subEntry) appended += renderControl(subEntry, setting, ctx);
		});
		var checkboxRowClass = 'ehD-setting-row' + disabledClass + (appended ? ' ehD-setting-row--inline' : '');
		return '<div class="' + checkboxRowClass + '"' + disabledTitle + '>' +
			'<label class="ehD-check-row"><input class="ehD-input-check" type="checkbox" data-setting="' + esc(entry.key) + '"' + (setting[entry.key] ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span>' + inner + '</span></label>' +
			appended +
		'</div>';
	}
	else if (entry.type === 'number' || entry.type === 'text' || entry.type === 'select') {
		var input = renderControl(entry, setting, ctx);
		content = '<label>' + interpolateLabel(label, { input: input, select: input }) + '</label>';
		if (entry.notes) {
			var notesOpen = !!(ctx && ctx.notesOpen);
			return '<div class="ehD-setting-row ehD-setting-row--notes' + disabledClass + '"' + disabledTitle + '>' +
				'<div class="ehD-setting-row-head">' + content +
					'<button class="ehD-disclosure-trigger ehD-notes-trigger" type="button" data-action="toggle-notes" aria-expanded="' + (notesOpen ? 'true' : 'false') + '" aria-controls="ehd-notes-body">' + icon('info') + '<span class="ehD-disclosure-label">' + esc(t('settings.notes')) + '</span>' + icon('chevronDown', 'ehD-disclosure-chevron') + '</button>' +
				'</div>' +
				'<div class="ehD-notes-body" id="ehd-notes-body"' + (notesOpen ? '' : ' hidden') + '>' +
					'<p>' + esc(t('n.compression')) + '</p>' +
					'<p>' + esc(t('n.storeInFs')) + '</p>' +
				'</div>' +
			'</div>';
		}
	}
	else {
		content = esc(label);
	}
	return '<div class="ehD-setting-row' + disabledClass + '"' + disabledTitle + '>' + content + '</div>';
}

function resolveLanguageOptions() {
	return LANGUAGE_OPTIONS.map(function (option) {
		var label = option[1];
		if (label.indexOf('settings.') === 0) label = t(label);
		return [option[0], label];
	});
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

function renderSegmentField(label, action, options, current) {
	return '<div class="ehD-setting-field">' +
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

function renderSegmentPair(fields) {
	return '<div class="ehD-setting-row ehD-setting-row--pair">' + fields.join('') + '</div>';
}

function renderSchemaSegmentGroup(entries, ctx) {
	var setting = ctx.settingsDraft || {};
	var fields = entries.map(function (entry) {
		var options = (entry.options || []).map(function (option) { return [option[0], t(option[1])]; });
		return renderSegmentField(t('s.' + entry.key), entry.action, options, setting[entry.key] || entry.default);
	});
	return renderSegmentPair(fields);
}

function renderSettingsTab(ctx) {
	var setting = ctx.settingsDraft || {};
	var subtabs = [['basic', 'settings.tab.basic'], ['viewer', 'settings.tab.viewer'], ['advanced', 'settings.tab.advanced'], ['log', 'settings.tab.log']];
	var html = '<div class="ehD-subtabs" role="tablist" aria-label="' + esc(t('tab.settings')) + '">' +
		subtabs.map(function (tab) {
			return '<button class="ehD-subtab" type="button" role="tab" data-action="settings-tab" data-subtab="' + tab[0] + '" aria-selected="' + (ctx.settingsTab === tab[0] ? 'true' : 'false') + '">' + esc(t(tab[1])) + '</button>';
		}).join('') +
	'</div>';
	html += '<div class="ehD-settings-body">';
	if (ctx.settingsTab === 'viewer') {
		SETTINGS_SCHEMA.filter(function (entry) { return entry.group === 'viewer'; }).forEach(function (entry) {
			html += renderSettingRow(entry, ctx);
		});
	}
	else if (ctx.settingsTab === 'advanced') {
		SETTINGS_SCHEMA.filter(function (entry) { return entry.group === 'advanced' && !entry.attachedTo; }).forEach(function (entry) {
			html += renderSettingRow(entry, ctx);
		});
		html += '<div class="ehD-inline-note" style="margin-top:10px;align-items:flex-start">' + icon('info') + '<span><strong>' + esc(t('settings.builtin.title')) + '</strong><br>' + esc(t('settings.builtin.list')) + '</span></div>';
		html += '<div class="ehD-settings-feedback"><button class="ehD-btn ehD-btn--text ehD-btn--sm" type="button" data-action="feedback">' + icon('external') + '<span>' + esc(t('settings.feedback')) + '</span></button></div>';
	}
	else if (ctx.settingsTab === 'log') {
		html += renderLogSection(ctx, { expanded: true });
	}
	else {
		html += renderSegmentPair([
			renderSegmentField(t('settings.theme'), 'set-theme', THEME_OPTIONS.map(function (value) { return [value, t('settings.theme.' + value)]; }), setting.theme),
			renderSegmentField(t('settings.language'), 'set-lang', resolveLanguageOptions(), setting.language)
		]);
		var basicEntries = SETTINGS_SCHEMA.filter(function (entry) { return entry.group === 'basic'; });
		for (var i = 0; i < basicEntries.length; i++) {
			var entry = basicEntries[i];
			if (entry.type === 'segment' && entry.row) {
				var group = [entry];
				while (i + 1 < basicEntries.length && basicEntries[i + 1].type === 'segment' && basicEntries[i + 1].row === entry.row) {
					group.push(basicEntries[++i]);
				}
				html += renderSchemaSegmentGroup(group, ctx);
			}
			else {
				html += renderSettingRow(entry, ctx);
			}
		}
		html += '<div class="ehD-setting-templates ehD-setting-templates--shared"><p class="ehD-helper">' + esc(t('settings.template.note')) + '</p>' + renderTemplateList() + '</div>';
	}
	html += '</div>';
	return html;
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
		if (entry.type === 'multi-select') {
			var trigger = panel.querySelector('[data-action="toggle-meta-menu"]');
			var summary = metaSummary(entry, setting);
			if (trigger) {
				trigger.setAttribute('data-meta-selected', metaSelectedKeys(entry, setting).join(','));
				var summaryEl = trigger.querySelector('.ehD-multi-summary');
				if (summaryEl) summaryEl.textContent = summary;
				trigger.setAttribute('aria-label', t('s.' + entry.key) + t('meta.separator') + summary);
			}
			(entry.options || []).forEach(function (option) {
				var optionControl = panel.querySelector('[data-setting="' + option[0] + '"]');
				if (optionControl) optionControl.checked = !!setting[option[0]];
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
		if (entry.type === 'multi-select') {
			var metaTrigger = panel.querySelector('[data-action="toggle-meta-menu"]');
			var metaSelectedAttr = metaTrigger ? (metaTrigger.getAttribute('data-meta-selected') || '') : '';
			var metaSelectedList = metaSelectedAttr ? metaSelectedAttr.split(',') : [];
			(entry.options || []).forEach(function (option) {
				var metaOptionControl = panel.querySelector('[data-setting="' + option[0] + '"]');
				if (metaOptionControl) result[option[0]] = !!metaOptionControl.checked;
				else result[option[0]] = metaSelectedList.indexOf(option[0]) >= 0;
			});
			return;
		}
		var control = panel.querySelector('[data-setting="' + entry.key + '"]');
		if (control) {
			if (entry.type === 'checkbox') {
				result[entry.key] = !!control.checked;
			}
			else if (control.value !== '') {
				if (entry.type === 'number' || entry.type === 'select') {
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
	metaSummary,
	renderMetaMenu,
	renderSettingsTab,
	fillSettingsPanel,
	readSettingsPanel
};
