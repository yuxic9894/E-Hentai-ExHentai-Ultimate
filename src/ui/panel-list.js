import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc, fmtNum, formatClock, summaryText, itemMeta, overallPercent, statusLabel, statusPillClass, itemDetail } from './format.js';
import { renderCoverThumb } from './thumb.js';
import { renderSplitDetail, itemCostText, itemCostTitle } from './panel-detail.js';
import { renderQueuePageList } from './panel-current.js';

function renderQueueItem(ctx, item) {
	var progress = ctx.activeId === item.id ? ctx.activeProgress : null;
	var pct = overallPercent(item, progress);
	var active = item.status === 'downloading' || item.status === 'paused';
	var expanded = !!(ctx.expandedItemId && ctx.expandedItemId === item.id);
	var actions = '';
	if (item.status === 'downloading') {
		actions += '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="pause-item" data-id="' + esc(item.id) + '" aria-label="' + esc(t('list.action.pause')) + '" title="' + esc(t('list.action.pause')) + '">' + icon('pause') + '</button>';
	}
	else if (item.status === 'paused') {
		actions += '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="resume-item" data-id="' + esc(item.id) + '" aria-label="' + esc(t('list.action.resume')) + '" title="' + esc(t('list.action.resume')) + '">' + icon('play') + '</button>';
	}
	else if (item.status === 'queued') {
		actions += '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="start-item" data-id="' + esc(item.id) + '" aria-label="' + esc(t('list.action.start')) + '" title="' + esc(t('list.action.start')) + '">' + icon('play') + '</button>';
	}
	else if (item.status === 'failed') {
		actions += '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="retry-item" data-id="' + esc(item.id) + '" aria-label="' + esc(t('list.action.retry')) + '" title="' + esc(t('list.action.retry')) + '">' + icon('retry') + '</button>';
	}
	var expandLabel = expanded ? t('list.detail.collapse') : t('list.detail.expand');
	actions += '<button class="ehD-icon-btn ehD-icon-btn--sm ehD-queue-expand" type="button" data-action="toggle-item-detail" data-id="' + esc(item.id) + '" aria-expanded="' + (expanded ? 'true' : 'false') + '" aria-label="' + esc(expandLabel) + '" title="' + esc(expandLabel) + '">' + icon('chevronDown') + '</button>';
	actions += '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="open-split" data-id="' + esc(item.id) + '" aria-label="' + esc(t('list.split')) + '" title="' + esc(t('list.split')) + '">' + icon('columns') + '</button>';
	actions += '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="remove-item" data-id="' + esc(item.id) + '" aria-label="' + esc(t('list.action.remove')) + '" title="' + esc(t('list.action.remove')) + '">' + icon('trash') + '</button>';
	var trackClass = item.status === 'paused' ? ' ehD-progress-track--paused' : (item.status === 'failed' ? ' ehD-progress-track--failed' : (item.status === 'done' ? ' ehD-progress-track--done' : ''));
	var showTrack = active || item.status === 'failed';
	var activeCls = item.id === ctx.activeId ? (' is-active' + (item.status === 'paused' ? ' is-paused' : '')) : '';
	var output = ctx.itemOutputs && ctx.itemOutputs[item.id];
	var outputLine = output && output.outputName
		? '<div class="ehD-queue-output" title="' + esc(t('list.output', { name: output.outputName })) + '">' + icon('file') + '<span>' + esc(output.outputName) + '</span></div>'
		: '';
	var costText = itemCostText(ctx, item);
	var costTitle = itemCostTitle(ctx, item);
	var costLine = costText
		? '<div class="ehD-queue-cost"' + (costTitle ? ' title="' + esc(costTitle) + '"' : '') + '>' + esc(t('list.cost', { cost: costText })) + '</div>'
		: '';
	var detail = expanded
		? '<div class="ehD-queue-detail-panel">' + renderSplitDetail(Object.assign({}, ctx, { splitItem: item })) + '</div>'
		: '';
	var pageProgress = active && !expanded && progress && progress.pageStates && progress.pageStates.length
		? '<div class="ehD-queue-pages">' + renderQueuePageList(progress, { retryCount: ctx.retryCount }) + '</div>'
		: '';
	return '<article class="ehD-queue-item' + activeCls + (expanded ? ' is-expanded' : '') + '" data-item-id="' + esc(item.id) + '">' +
		renderCoverThumb(item.thumb, item.thumbSprite, 40, 40) +
		'<div class="ehD-queue-body">' +
			'<div class="ehD-queue-top">' +
				'<div class="ehD-queue-title" title="' + esc(item.title) + '">' + esc(item.title) + '</div>' +
				'<div class="ehD-queue-actions">' + actions + '</div>' +
			'</div>' +
			outputLine +
			'<div class="ehD-queue-meta">' + esc(itemMeta(item)) + '</div>' +
			costLine +
			'<div class="ehD-queue-status"><span class="ehD-state-pill ' + statusPillClass(item) + '">' + esc(statusLabel(item, pct)) + '</span><span class="ehD-queue-detail' + (item.status === 'failed' ? ' ehD-queue-detail--danger' : '') + '">' + esc(itemDetail(item, progress)) + '</span></div>' +
			(showTrack ? '<div class="ehD-progress-track ehD-progress-track--sm' + trackClass + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="ehD-progress-fill" style="width:' + pct + '%"></div></div>' : '') +
			pageProgress +
			detail +
		'</div>' +
	'</article>';
}

function renderSplitItem(ctx, item) {
	var selected = ctx.splitItem && ctx.splitItem.id === item.id;
	var pct = overallPercent(item, ctx.activeId === item.id ? ctx.activeProgress : null);
	var status = item.status === 'downloading' ? t('list.status.downloading', { percent: pct }) : (item.status === 'paused' ? t('list.status.paused', { percent: pct }) : (item.status === 'done' ? t('list.status.done') : (item.status === 'failed' ? t('list.status.failed') : t('list.status.queued'))));
	return '<button class="ehD-split-item' + (selected ? ' is-selected' : '') + '" type="button" data-action="split-select" data-id="' + esc(item.id) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
		renderCoverThumb(item.thumb, item.thumbSprite, 32, 40, 'ehD-split-item-cover') +
		'<span class="ehD-split-item-copy">' +
			'<span class="ehD-split-item-title" title="' + esc(item.title) + '">' + esc(item.title) + '</span>' +
			'<span class="ehD-split-item-meta">' + esc(status) + '</span>' +
		'</span>' +
	'</button>';
}

function sortQueueForDisplay(queue) {
	var pending = [];
	var done = [];
	for (var i = 0; i < queue.length; i++) {
		if (queue[i].status === 'done') done.push(queue[i]);
		else pending.push(queue[i]);
	}
	return pending.concat(done);
}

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

function renderListTab(ctx) {
	var queue = sortQueueForDisplay(ctx.queue || []);
	var logSection = renderLogSection(ctx);
	if (!queue.length) {
		var isListing = ctx.scenario === 'listing';
		return '<div class="ehD-empty">' +
			'<span class="ehD-empty-icon">' + icon('inbox') + '</span>' +
			'<h3>' + esc(t('list.empty.title')) + '</h3>' +
			'<p>' + esc(t('list.empty.desc')) + '</p>' +
			'<div class="ehD-empty-actions">' +
				(isListing
					? '<button class="ehD-btn ehD-btn--primary ehD-btn--md" type="button" data-action="add-all">' + icon('plus') + '<span>' + esc(t('list.empty.action')) + '</span></button>'
					: '<button class="ehD-btn ehD-btn--primary ehD-btn--md" type="button" data-action="start-current">' + icon('download') + '<span>' + esc(t('list.empty.actionGallery')) + '</span></button>') +
			'</div>' +
		'</div>' + logSection;
	}
	var active = null;
	for (var i = 0; i < queue.length; i++) {
		if (queue[i].id === ctx.activeId) {
			active = queue[i];
			break;
		}
	}
	var startable = queue.some(function (item) { return item.status === 'queued' || item.status === 'paused' || item.status === 'failed'; });
	var headBtn;
	if (active && active.status === 'downloading') {
		headBtn = '<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="pause-all">' + icon('pause') + '<span>' + esc(t('list.pauseAll')) + '</span></button>';
	}
	else if (ctx.queuePaused || (active && active.status === 'paused')) {
		headBtn = '<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="resume-all">' + icon('play') + '<span>' + esc(t('list.resumeAll')) + '</span></button>';
	}
	else {
		headBtn = '<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="start-all"' + (startable ? '' : ' disabled') + '>' + icon('play') + '<span>' + esc(t('list.startAll')) + '</span></button>';
	}
	var totalPages = queue.reduce(function (sum, item) { return sum + (Number(item.pages) || 0); }, 0);
	var summary = summaryText(queue.length, totalPages);
	var banner = ctx.queuePaused ? '<div class="ehD-inline-note" style="margin-top:8px">' + icon('pause') + '<span>' + esc(t('list.pausedBanner')) + '</span></div>' : '';
	var listCost = 0;
	var hasCost = false;
	queue.forEach(function (item) {
		if (item.status === 'done') return;
		var cost = ctx.itemCosts && ctx.itemCosts[item.id];
		if (cost && typeof cost.cost === 'number') {
			listCost += cost.cost;
			hasCost = true;
		}
	});
	var chips = hasCost
		? '<div class="ehD-chips ehD-list-chips"><span class="ehD-chip ehD-chip--accent">' + esc(t('list.cost', { cost: fmtNum(listCost) })) + '</span></div>'
		: '';
	var splitToggle = '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="toggle-split" aria-pressed="' + (ctx.splitMode ? 'true' : 'false') + '" aria-label="' + esc(ctx.splitMode ? t('list.split.close') : t('list.split')) + '" title="' + esc(ctx.splitMode ? t('list.split.close') : t('list.split')) + '">' + icon('columns') + '</button>';
	var head = '<div class="ehD-list-head">' +
		'<div class="ehD-list-head-copy"><div class="ehD-section-label">' + esc(t('list.heading')) + '</div><div class="ehD-helper">' + esc(summary) + '</div></div>' +
		splitToggle +
		headBtn +
	'</div>' + banner + chips;
	if (ctx.splitMode) {
		var splitItem = ctx.splitItem || queue[0];
		var splitCtx = Object.assign({}, ctx, { splitItem: splitItem });
		return head + logSection +
			'<div class="ehD-split">' +
				'<div class="ehD-split-list" role="listbox" aria-label="' + esc(t('list.heading')) + '">' + queue.map(function (item) { return renderSplitItem(splitCtx, item); }).join('') + '</div>' +
				renderSplitDetail(splitCtx) +
			'</div>';
	}
	return head + logSection + '<div class="ehD-queue-list">' + queue.map(function (item) { return renderQueueItem(ctx, item); }).join('') + '</div>';
}

function renderListFooter(ctx) {
	var queue = ctx.queue || [];
	if (!queue.length) return '';
	var doneCount = queue.filter(function (item) { return item.status === 'done'; }).length;
	return '<footer class="ehD-panel-footer ehD-list-foot">' +
		'<button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="clear-done"' + (doneCount ? '' : ' disabled') + '>' + icon('check') + '<span>' + esc(t('list.clearDone', { n: fmtNum(doneCount) })) + '</span></button>' +
		'<button class="ehD-btn ehD-btn--danger-ghost ehD-btn--sm" type="button" data-action="clear-all">' + icon('trash') + '<span>' + esc(ctx.confirmClearAll ? t('list.clearAllConfirm') : t('list.clearAll')) + '</span></button>' +
	'</footer>';
}

export { renderListTab, renderListFooter, renderQueueItem, renderSplitDetail, renderLogSection, sortQueueForDisplay };
