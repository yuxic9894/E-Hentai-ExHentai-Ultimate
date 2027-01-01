import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc, fmtNum, formatClock } from './format.js';
import { getGalleryDisplayTitle } from '../core/gallery-title.js';

function renderLogSection(ctx, options) {
	var logs = Array.isArray(ctx.logs) ? ctx.logs : [];
	var expanded = !!(options && options.expanded);
	var open = expanded || !!ctx.logOpen;
	var rows = '';
	if (open) {
		if (!logs.length) {
			rows = '<div class="ehD-log-empty">' + esc(t('log.empty')) + '</div>';
		}
		else {
			rows = logs.map(function (entry) {
				var params = entry.params || {};
				if (Object.prototype.hasOwnProperty.call(params, 'subtitle')) {
					params = Object.assign({}, params, { title: getGalleryDisplayTitle(params, ctx.galleryTitleMode) });
				}
				var text = entry.key ? t(entry.key, params) : (entry.message || '');
				var level = entry.level || 'info';
				return '<div class="ehD-log-row ehD-log-row--' + esc(level) + '" data-log-id="' + esc(entry.id) + '">' +
					'<span class="ehD-log-time">' + esc(formatClock(entry.timestamp)) + '</span>' +
					'<span class="ehD-log-text">' + esc(text) + '</span>' +
				'</div>';
			}).join('');
		}
	}
	var clearButton = '<button class="ehD-btn ehD-btn--ghost ehD-btn--sm ehD-log-clear" type="button" data-action="clear-logs"' + (logs.length ? '' : ' disabled') + '>' + icon('trash') + '<span>' + esc(t('log.clear')) + '</span></button>';
	if (expanded) {
		return '<section class="ehD-log ehD-log--tab is-open" aria-label="' + esc(t('log.title')) + '">' +
			'<div class="ehD-log-head">' +
				'<span class="ehD-log-title"><span class="ehD-log-count">' + fmtNum(logs.length) + '</span><span>' + esc(t('log.title')) + '</span></span>' +
				clearButton +
			'</div>' +
			'<div class="ehD-log-body" id="ehd-log-body" role="log" aria-live="polite">' + rows + '</div>' +
		'</section>';
	}
	return '<section class="ehD-log' + (open ? ' is-open' : '') + '" aria-label="' + esc(t('log.title')) + '">' +
		'<div class="ehD-log-head">' +
			'<button class="ehD-log-toggle" type="button" data-action="toggle-log" aria-expanded="' + (open ? 'true' : 'false') + '"><span class="ehD-log-count">' + fmtNum(logs.length) + '</span><span>' + esc(t('log.title')) + '</span>' + icon('chevronDown', 'ehD-log-chevron') + '</button>' +
			clearButton +
		'</div>' +
		(open ? '<div class="ehD-log-body" id="ehd-log-body" role="log" aria-live="polite">' + rows + '</div>' : '') +
	'</section>';
}

export { renderLogSection };
