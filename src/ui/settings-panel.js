import { t, setLanguage } from '../i18n/index.js';
import { normalizeSetting } from '../core/settings.js';

var SETTINGS_SCHEMA = [
	{
		key: 'thread-count',
		type: 'number',
		group: 'basic',
		labelKey: 'settings.threadCount',
		min: 1,
		default: 5,
		inputWidth: '46px'
	},
	{
		key: 'timeout',
		type: 'number',
		group: 'basic',
		labelKey: 'settings.timeout',
		min: 0,
		default: 300,
		inputWidth: '46px'
	},
	{
		key: 'speed-detect',
		type: 'checkbox',
		group: 'basic',
		labelKey: 'settings.speedDetect',
		default: false
	},
	{
		key: 'speed-expired',
		type: 'number',
		group: 'basic',
		parentKey: 'speed-detect',
		paramName: 'expired',
		min: 1,
		default: 30,
		inputWidth: '46px'
	},
	{
		key: 'speed-min',
		type: 'number',
		group: 'basic',
		parentKey: 'speed-detect',
		paramName: 'min',
		min: 0,
		default: 5,
		inputWidth: '46px'
	},
	{
		key: 'retry-count',
		type: 'number',
		group: 'basic',
		labelKey: 'settings.retryCount',
		min: 1,
		default: 3,
		inputWidth: '46px'
	},
	{
		key: 'delay-request',
		type: 'number',
		group: 'basic',
		labelKey: 'settings.delayRequest',
		min: 0,
		step: 0.1,
		default: 0,
		inputWidth: '46px'
	},
	{
		key: 'number-images',
		type: 'checkbox',
		group: 'basic',
		labelKey: 'settings.numberImages',
		default: false
	},
	{
		key: 'number-separator',
		type: 'text',
		group: 'basic',
		parentKey: 'number-images',
		paramName: 'separator',
		placeholder: '：',
		default: '：',
		inputWidth: '46px'
	},
	{
		key: 'number-real-index',
		type: 'checkbox',
		group: 'basic',
		labelKey: 'settings.numberRealIndex',
		default: false
	},
	{
		key: 'number-auto-retry',
		type: 'checkbox',
		group: 'basic',
		labelKey: 'settings.numberAutoRetry',
		default: false
	},
	{
		key: 'auto-download-cancel',
		type: 'checkbox',
		group: 'basic',
		labelKey: 'settings.autoDownloadCancel',
		default: true
	},
	{
		key: 'dir-name',
		type: 'text',
		group: 'basic',
		labelKey: 'settings.dirName',
		placeholder: '{gid}_{token}',
		default: '',
		inputWidth: '110px'
	},
	{
		key: 'file-name',
		type: 'text',
		group: 'basic',
		labelKey: 'settings.fileName',
		placeholder: '{title}',
		default: '',
		inputWidth: '110px'
	},
	{
		key: 'recheck-file-name',
		type: 'checkbox',
		group: 'basic',
		labelKey: 'settings.recheckFileName',
		default: false
	},
	{
		key: 'ignore-torrent',
		type: 'checkbox',
		group: 'basic',
		labelKey: 'settings.ignoreTorrent',
		default: false
	},
	{
		key: 'status-in-title',
		type: 'select',
		group: 'basic',
		labelKey: 'settings.statusInTitle',
		default: 'never',
		options: [
			{ value: 'never', labelKey: 'settings.statusInTitle.never' },
			{ value: 'blur', labelKey: 'settings.statusInTitle.blur' },
			{ value: 'always', labelKey: 'settings.statusInTitle.always' }
		]
	},
	{
		key: 'hide-image-limits',
		type: 'checkbox',
		group: 'basic',
		labelKey: 'settings.hideImageLimits',
		default: false
	},
	{
		key: 'hide-estimated-cost',
		type: 'checkbox',
		group: 'basic',
		labelKey: 'settings.hideEstimatedCost',
		default: false
	},
	{
		key: 'language',
		type: 'select',
		group: 'basic',
		labelKey: 'settings.language',
		default: 'zh-CN',
		options: [
			{ value: 'zh-CN', labelKey: 'settings.language.zh-CN' },
			{ value: 'en', labelKey: 'settings.language.en' }
		]
	},
	{
		key: 'theme',
		type: 'select',
		group: 'basic',
		labelKey: 'settings.theme',
		default: 'auto',
		options: [
			{ value: 'auto', labelKey: 'settings.theme.auto' },
			{ value: 'light', labelKey: 'settings.theme.light' },
			{ value: 'dark', labelKey: 'settings.theme.dark' }
		]
	},
	{
		key: 'compression-level',
		type: 'number',
		group: 'advanced',
		labelKey: 'settings.compressionLevel',
		noteKey: 'settings.note.compression',
		min: 0,
		max: 9,
		default: 0,
		inputWidth: '46px'
	},
	{
		key: 'file-descriptor',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.fileDescriptor',
		noteKey: 'settings.note.fileDescriptor',
		default: false
	},
	{
		key: 'force-resized',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.forceResized',
		default: false
	},
	{
		key: 'never-new-url',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.neverNewUrl',
		noteKey: 'settings.note.neverNewUrl',
		default: false
	},
	{
		key: 'never-send-nl',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.neverSendNl',
		noteKey: 'settings.note.neverNewUrl',
		default: false
	},
	{
		key: 'never-warn-peak-hours',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.neverWarnPeakHours',
		default: false
	},
	{
		key: 'never-warn-limits',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.neverWarnLimits',
		default: false
	},
	{
		key: 'never-warn-large-gallery',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.neverWarnLargeGallery',
		default: false
	},
	{
		key: 'store-in-fs',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.storeInFs',
		noteKey: 'settings.note.storeInFs',
		default: false,
		disabled: function (ctx) { return !ctx.isFileSystemAccessSupported(); },
		disabledTitleKey: 'settings.storeInFs.unsupported'
	},
	{
		key: 'fs-size',
		type: 'number',
		group: 'advanced',
		parentKey: 'store-in-fs',
		paramName: 'input',
		inlineMode: 'label',
		labelKey: 'settings.fsSize',
		min: 0,
		default: 200,
		inputWidth: '46px'
	},
	{
		key: 'play-silent-music',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.playSilentMusic',
		noteKey: 'settings.note.playSilentMusic',
		default: false
	},
	{
		key: 'save-info',
		type: 'select',
		group: 'advanced',
		labelKey: 'settings.saveInfo',
		default: 'file',
		options: [
			{ value: 'file', labelKey: 'settings.saveInfo.file' },
			{ value: 'comment', labelKey: 'settings.saveInfo.comment' },
			{ value: 'none', labelKey: 'settings.saveInfo.none' }
		]
	},
	{
		key: 'save-info-list',
		type: 'checkbox-group',
		group: 'advanced',
		labelKey: 'settings.saveInfoList',
		default: ['title', 'metas', 'uploader-comment', 'page-links'],
		options: [
			{ value: 'title', labelKey: 'settings.saveInfoList.title' },
			{ value: 'metas', labelKey: 'settings.saveInfoList.metas' },
			{ value: 'tags', labelKey: 'settings.saveInfoList.tags' },
			{ value: 'uploader-comment', labelKey: 'settings.saveInfoList.uploaderComment' },
			{ value: 'page-links', labelKey: 'settings.saveInfoList.pageLinks' }
		]
	},
	{
		key: 'replace-with-full-width',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.replaceWithFullWidth',
		default: false
	},
	{
		key: 'force-pause',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.forcePause',
		default: false
	},
	{
		key: 'save-as-cbz',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.saveAsCbz',
		noteKey: 'settings.note.saveAsCbz',
		supInLabel: true,
		default: false
	},
	{
		key: 'pass-cookies',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.passCookies',
		noteKey: 'settings.note.passCookies',
		supInLabel: true,
		default: false
	},
	{
		key: 'force-as-login',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.forceAsLogin',
		noteKey: 'settings.note.forceAsLogin',
		supInLabel: true,
		default: false,
		labelParams: function (ctx) {
			var meta = ctx.meta || {};
			return {
				loggedIn: meta.loggedIn ? t('settings.loggedIn.yes') : t('settings.loggedIn.no'),
				uid: meta.apiuid
			};
		}
	},
	{
		key: 'original-download-domain',
		type: 'select',
		group: 'advanced',
		labelKey: 'settings.originalDownloadDomain',
		noteKey: 'settings.note.originalDownloadDomain',
		default: '',
		options: [
			{ value: '', labelKey: 'settings.originalDownloadDomain.current' },
			{ value: 'e-hentai.org', label: 'e-hentai.org' },
			{ value: 'exhentai.org', label: 'exhentai.org' }
		]
	},
	{
		key: 'checksum',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.checksum',
		noteKey: 'settings.note.checksum',
		supInLabel: true,
		default: true,
		disabled: function (ctx) { return !ctx.hasCrypto(); },
		disabledTitleKey: 'settings.checksum.unsupported'
	},
	{
		key: 'patch-tm-serialized-gm-xhr',
		type: 'checkbox',
		group: 'advanced',
		labelKey: 'settings.patchTm',
		noteKey: 'settings.note.patchTm',
		supInLabel: true,
		default: false,
		disabled: function (ctx) { return ctx.isTampermonkey532Plus(); },
		disabledTitleKey: 'settings.patchTm.unsupported'
	}
];

function escapeAttr(value) {
	return String(value == null ? '' : value)
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}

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
		if (numbers[entry.noteKey] === undefined) {
			numbers[entry.noteKey] = next++;
		}
	});
	return numbers;
}

function renderControl(entry) {
	var keyAttr = entry.type === 'checkbox-group' ? entry.key + '[]' : entry.key;
	if (entry.type === 'number') {
		var attrs = 'type="number" class="ehD-input ehD-input--number" data-ehd-setting="' + escapeAttr(keyAttr) + '"';
		if (entry.min !== undefined) attrs += ' min="' + entry.min + '"';
		if (entry.max !== undefined) attrs += ' max="' + entry.max + '"';
		if (entry.step !== undefined) attrs += ' step="' + entry.step + '"';
		var placeholder = entry.placeholder !== undefined ? entry.placeholder : String(entry.default);
		attrs += ' placeholder="' + escapeAttr(placeholder) + '"';
		if (entry.inputWidth) attrs += ' style="width: ' + entry.inputWidth + ';"';
		return '<input ' + attrs + '>';
	}
	if (entry.type === 'text') {
		var textAttrs = 'type="text" class="ehD-input ehD-input--text" data-ehd-setting="' + escapeAttr(keyAttr) + '"';
		if (entry.placeholder !== undefined) textAttrs += ' placeholder="' + escapeAttr(entry.placeholder) + '"';
		if (entry.inputWidth) textAttrs += ' style="width: ' + entry.inputWidth + ';"';
		return '<input ' + textAttrs + '>';
	}
	if (entry.type === 'checkbox') {
		return '<input type="checkbox" class="ehD-input-check" data-ehd-setting="' + escapeAttr(keyAttr) + '">';
	}
	if (entry.type === 'select') {
		var optionsHtml = (entry.options || []).map(function (opt) {
			var label = opt.labelKey ? t(opt.labelKey) : opt.label;
			return '<option value="' + escapeAttr(opt.value) + '">' + label + '</option>';
		}).join('');
		return '<select class="ehD-select-control" data-ehd-setting="' + escapeAttr(keyAttr) + '">' + optionsHtml + '</select>';
	}
	if (entry.type === 'checkbox-group') {
		return '<span class="ehD-check-group">' + (entry.options || []).map(function (opt) {
			var label = opt.labelKey ? t(opt.labelKey) : opt.label;
			return '<label><input type="checkbox" class="ehD-input-check" data-ehd-setting="' + escapeAttr(keyAttr) + '" value="' + escapeAttr(opt.value) + '">' + label + '</label>';
		}).join(' ') + '</span>';
	}
	return '';
}

function renderSettingRow(entry, ctx, noteNumbers) {
	var children = SETTINGS_SCHEMA.filter(function (child) {
		return child.parentKey === entry.key;
	});
	var params = {};
	if (typeof entry.labelParams === 'function') {
		var extra = entry.labelParams(ctx) || {};
		Object.keys(extra).forEach(function (key) {
			params[key] = extra[key];
		});
	}
	var extraLabels = [];
	children.forEach(function (child) {
		var childHtml = renderControl(child);
		if (child.inlineMode === 'label') {
			extraLabels.push('<label>' + t(child.labelKey, { input: childHtml }) + '</label>');
		}
		else {
			params[child.paramName || child.key] = childHtml;
		}
	});
	var sup = entry.noteKey ? '<sup>(' + noteNumbers[entry.noteKey] + ')</sup>' : '';
	var disabledAttrs = '';
	if (typeof entry.disabled === 'function' && entry.disabled(ctx)) {
		disabledAttrs = ' style="opacity: 0.5;" title="' + escapeAttr(t(entry.disabledTitleKey)) + '"';
	}
	var rowContent;
	if (entry.type === 'checkbox') {
		var control = renderControl(entry);
		var labelText = t(entry.labelKey, params);
		if (entry.supInLabel) {
			rowContent = '<label class="ehD-setting-label">' + control + ' ' + labelText + (sup ? ' ' + sup : '') + '</label>';
		}
		else {
			rowContent = '<label class="ehD-setting-label">' + control + ' ' + labelText + '</label>' +
				extraLabels.map(function (label) { return ' ' + label; }).join('') + sup;
		}
	}
	else if (entry.type === 'checkbox-group') {
		rowContent = '<span class="ehD-setting-label">' + t(entry.labelKey) + '</span>' + renderControl(entry);
	}
	else if (entry.type === 'select') {
		params.select = renderControl(entry);
		rowContent = '<label class="ehD-setting-label">' + t(entry.labelKey, params) + (sup ? ' ' + sup : '') + '</label>';
	}
	else {
		params.input = renderControl(entry);
		rowContent = '<label class="ehD-setting-label">' + t(entry.labelKey, params) + '</label>' + sup;
	}
	return '<div class="g2 ehD-setting-row"' + disabledAttrs + '>' + rowContent + '</div>';
}

function renderTemplateNote() {
	return '<div class="ehD-setting-note">' +
		'<div class="g2">' +
		t('settings.template.note') +
		'<span title="' + escapeAttr(t('settings.template.gid.title')) + '">' + t('settings.template.gid') + '</span> | ' +
		'<span title="' + escapeAttr(t('settings.template.gid.title')) + '">' + t('settings.template.token') + '</span> | ' +
		'<span title="' + escapeAttr(t('settings.template.title.title')) + '">' + t('settings.template.title') + '</span> | ' +
		'<span title="' + escapeAttr(t('settings.template.subtitle.title')) + '">' + t('settings.template.subtitle') + '</span> | ' +
		'<span title="' + escapeAttr(t('settings.template.category.title')) + '">' + t('settings.template.category') + '</span> | ' +
		'<span title="' + escapeAttr(t('settings.template.uploader.title')) + '">' + t('settings.template.uploader') + '</span>' +
		'</div></div>';
}

function renderAdvancedNotes() {
	var seen = {};
	var notes = [];
	SETTINGS_SCHEMA.forEach(function (entry) {
		if (!entry.noteKey || seen[entry.noteKey]) return;
		seen[entry.noteKey] = true;
		notes.push('<div class="g2">' + t(entry.noteKey) + '</div>');
	});
	return '<div class="ehD-setting-note">' + notes.join('') + '</div>';
}

var SETTINGS_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';

function renderSettingsPanelHtml(ctx) {
	ctx = ctx || {};
	var noteNumbers = getNoteNumbers();
	var pagesHtml = ['basic', 'advanced'].map(function (group) {
		var rowsHtml = SETTINGS_SCHEMA.filter(function (entry) {
			return entry.group === group && !entry.parentKey;
		}).map(function (entry) {
			return renderSettingRow(entry, ctx, noteNumbers);
		}).join('');
		var notesHtml = group === 'basic' ? renderTemplateNote() : renderAdvancedNotes();
		return '<div data-setting-page="' + group + '" class="ehD-setting-content">' + rowsHtml + notesHtml + '</div>';
	}).join('');
	return `
		<div class="ehD-setting-head">
			<div class="ehD-setting-brand">
				<span class="ehD-brand-mark" aria-hidden="true">${SETTINGS_ICON}</span>
				<div class="ehD-setting-heading">
					<strong class="ehD-setting-title">${t('box.title')}</strong>
					<span class="ehD-setting-sub">${t('box.settings')}</span>
				</div>
			</div>
			<ul class="ehD-setting-tab" role="tablist">
				<li data-target-setting="basic" role="tab" aria-selected="true">${t('settings.tab.basic')}</li>
				<li data-target-setting="advanced" role="tab" aria-selected="false">${t('settings.tab.advanced')}</li>
			</ul>
			<div class="ehD-feedback">
				${ctx.arrow || ''} <strong>${t('settings.feedback')}</strong>
				<a href="https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader/issues" target="_blank">GitHub</a>
			</div>
			<button type="button" class="ehD-setting-close" data-action="close" aria-label="${escapeAttr(t('dialog.close'))}">×</button>
		</div>
		<div class="ehD-setting-main">
			<div class="ehD-setting-wrapper">
				${pagesHtml}
			</div>
		</div>
		<div class="ehD-setting-footer">
			<button type="button" data-action="cancel">${t('settings.cancel')}</button>
			<button type="button" data-action="save">${t('settings.save')}</button>
		</div>`;
}

function fillSettingsPanel(panel, setting) {
	if (!panel || !setting) return;
	SETTINGS_SCHEMA.forEach(function (entry) {
		if (entry.type === 'checkbox-group') {
			var values = Array.isArray(setting[entry.key]) ? setting[entry.key] : [];
			var boxes = panel.querySelectorAll('input[data-ehd-setting="' + entry.key + '[]"]');
			Array.prototype.forEach.call(boxes, function (box) {
				box.checked = values.indexOf(box.value) >= 0;
			});
			return;
		}
		var control = panel.querySelector('input[data-ehd-setting="' + entry.key + '"], select[data-ehd-setting="' + entry.key + '"]');
		if (!control) return;
		if (entry.type === 'checkbox') {
			control.checked = !!setting[entry.key];
		}
		else if (entry.type === 'select') {
			var value = setting[entry.key];
			for (var i = 0; i < control.options.length; i++) {
				if (control.options[i].value === String(value)) {
					control.value = control.options[i].value;
					break;
				}
			}
		}
		else {
			var raw = setting[entry.key];
			control.value = raw === undefined || raw === null ? '' : String(raw);
		}
	});
}

function readSettingsPanel(panel) {
	var result = {};
	SETTINGS_SCHEMA.forEach(function (entry) {
		if (entry.type === 'checkbox-group') {
			var values = [];
			var boxes = panel.querySelectorAll('input[data-ehd-setting="' + entry.key + '[]"]');
			Array.prototype.forEach.call(boxes, function (box) {
				if (box.checked) values.push(box.value);
			});
			result[entry.key] = values;
			return;
		}
		var control = panel.querySelector('input[data-ehd-setting="' + entry.key + '"], select[data-ehd-setting="' + entry.key + '"]');
		if (!control) return;
		if (entry.type === 'checkbox') {
			if (control.checked) {
				if (control.hasAttribute('value')) result[entry.key] = control.getAttribute('value');
				else result[entry.key] = true;
			}
			else {
				result[entry.key] = false;
			}
			return;
		}
		if (control.value === '') return;
		if (entry.type === 'number') {
			var numValue = Number(control.value);
			if (isNaN(numValue)) numValue = Number(entry.default);
			if (isNaN(numValue)) numValue = 0;
			if (entry.min !== undefined && numValue < entry.min) numValue = entry.min;
			if (entry.max !== undefined && numValue > entry.max) numValue = entry.max;
			result[entry.key] = numValue;
			return;
		}
		result[entry.key] = control.value;
	});
	return result;
}

function openSettingsPanel(deps) {
	deps = deps || {};
	if (document.querySelector('.ehD-setting')) return null;
	var panel = document.createElement('div');
	panel.className = 'ehD-setting';
	panel.setAttribute('data-active-setting', 'basic');
	panel.innerHTML = renderSettingsPanelHtml({
		arrow: deps.arrow,
		meta: deps.meta || {},
		isFileSystemAccessSupported: deps.isFileSystemAccessSupported || function () { return false; },
		hasCrypto: deps.hasCrypto || function () { return typeof crypto !== 'undefined'; },
		isTampermonkey532Plus: deps.isTampermonkey532Plus || function () { return false; }
	});
	fillSettingsPanel(panel, deps.getSetting ? deps.getSetting() : {});
	document.body.appendChild(panel);

	function setActiveTab(group) {
		panel.setAttribute('data-active-setting', group);
		var tabs = panel.querySelectorAll('.ehD-setting-tab li');
		Array.prototype.forEach.call(tabs, function (tab) {
			tab.setAttribute('aria-selected', tab.dataset.targetSetting === group ? 'true' : 'false');
		});
	}

	function closePanel() {
		if (panel.parentNode) panel.parentNode.removeChild(panel);
		if (typeof deps.onClose === 'function') deps.onClose();
	}

	var tabNode = panel.getElementsByClassName('ehD-setting-tab')[0];
	if (tabNode) {
		tabNode.addEventListener('click', function (event) {
			var target = event.target;
			if (target && target.tagName && target.tagName.toLowerCase() === 'li') {
				setActiveTab(target.dataset.targetSetting);
			}
		});
	}

	var footerNode = panel.getElementsByClassName('ehD-setting-footer')[0];
	if (footerNode) {
		footerNode.addEventListener('click', function (event) {
			var target = event.target;
			if (!target || !target.tagName || target.tagName.toLowerCase() !== 'button') return;
			if (target.dataset.action === 'save') {
				var nextSetting = normalizeSetting(readSettingsPanel(panel));
				setLanguage(nextSetting['language']);
				if (typeof deps.onSave === 'function') deps.onSave(nextSetting);
			}
			closePanel();
		});
	}

	var closeNode = panel.getElementsByClassName('ehD-setting-close')[0];
	if (closeNode) {
		closeNode.addEventListener('click', function (event) {
			event.preventDefault();
			closePanel();
		});
	}

	panel.addEventListener('keydown', function (event) {
		if (event.key === 'Escape') {
			event.preventDefault();
			closePanel();
		}
	});

	Array.prototype.forEach.call(panel.getElementsByClassName('ehD-setting-content'), function (elem) {
		elem.addEventListener('focusin', function () {
			setActiveTab(this.dataset.settingPage);
			panel.scrollLeft = 0;
		}, true);
	});

	return panel;
}

export {
	SETTINGS_SCHEMA,
	getSchemaEntry,
	getNoteNumbers,
	renderSettingsPanelHtml,
	fillSettingsPanel,
	readSettingsPanel,
	openSettingsPanel
};
