import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc, fmtNum, formatClock } from './format.js';

function renderLogSection(ctx) {
	var logs = Array.isArray(ctx.logs) ? ctx.logs : [];
	var open = !!ctx.logOpen;
	var rows = '';
	if (open) {
		if (!logs.length) {
			rows = '<div class="ehD-log-empty">' + esc(t('log.empty')) + '</div>';
		}
		else {
			rows = logs.map(function (entry) {
				var text = entry.key ? t(entry.key, entry.params || {}) : (entry.message || '');
				var level = entry.level || 'info';
				return '<div class="ehD-log-row ehD-log-row--' + esc(level) + '" data-log-id="' + esc(entry.id) + '">' +
					'<span class="ehD-log-time">' + esc(formatClock(entry.timestamp)) + '</span>' +
					'<span class="ehD-log-text">' + esc(text) + '</span>' +
				'</div>';
			}).join('');
		}
	}
	return '<section class="ehD-log' + (open ? ' is-open' : '') + '" aria-label="' + esc(t('log.title')) + '">' +
		'<div class="ehD-log-head">' +
			'<button class="ehD-log-toggle" type="button" data-action="toggle-log" aria-expanded="' + (open ? 'true' : 'false') + '">' + icon('chevronDown', 'ehD-log-chevron') + '<span>' + esc(t('log.title')) + '</span><span class="ehD-log-count">' + fmtNum(logs.length) + '</span></button>' +
			'<button class="ehD-btn ehD-btn--ghost ehD-btn--sm ehD-log-clear" type="button" data-action="clear-logs"' + (logs.length ? '' : ' disabled') + '>' + icon('trash') + '<span>' + esc(t('log.clear')) + '</span></button>' +
		'</div>' +
		(open ? '<div class="ehD-log-body" id="ehd-log-body" role="log" aria-live="polite">' + rows + '</div>' : '') +
	'</section>';
}

export { renderLogSection };
