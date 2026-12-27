import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc, fmtNum, summaryText, itemMeta, overallPercent, statusLabel, statusPillClass, itemDetail, formatCost } from './format.js';
import { quotaSummaryText } from './panel-listing.js';
import { renderCoverThumb, spriteInnerHtml, SPLIT_THUMB_WIDTH, SPLIT_THUMB_HEIGHT } from './thumb.js';

function pad2(n) {
	var s = String(n);
	return s.length < 2 ? '0' + s : s;
}

function itemCostText(ctx, item) {
	var cost = ctx.itemCosts && ctx.itemCosts[item.id];
	if (!cost || cost.cost === undefined || cost.cost === null) return '';
	return formatCost(cost.cost);
}

function itemMetaWithCost(ctx, item) {
	var meta = itemMeta(item);
	var costText = itemCostText(ctx, item);
	if (costText) meta += (meta ? ' · ' : '') + t('gallery.quotaShort', { cost: costText });
	return meta;
}

function renderQueueItem(ctx, item) {
	var progress = ctx.activeId === item.id ? ctx.activeProgress : null;
	var pct = overallPercent(item, progress);
	var active = item.status === 'downloading' || item.status === 'paused';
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
	var costLine = costText
		? '<div class="ehD-queue-cost">' + esc(t('list.cost', { cost: costText })) + '</div>'
		: '';
	return '<article class="ehD-queue-item' + activeCls + '" data-item-id="' + esc(item.id) + '">' +
		renderCoverThumb(item.thumb, item.thumbSprite, 40, 40) +
		'<div class="ehD-queue-body">' +
			'<div class="ehD-queue-top">' +
				'<div class="ehD-queue-title" title="' + esc(item.title) + '">' + esc(item.title) + '</div>' +
				'<div class="ehD-queue-actions">' + actions + '</div>' +
			'</div>' +
			outputLine +
			'<div class="ehD-queue-meta">' + esc(itemMetaWithCost(ctx, item)) + '</div>' +
			costLine +
			'<div class="ehD-queue-status"><span class="ehD-state-pill ' + statusPillClass(item) + '">' + esc(statusLabel(item, pct)) + '</span><span class="ehD-queue-detail' + (item.status === 'failed' ? ' ehD-queue-detail--danger' : '') + '">' + esc(itemDetail(item, progress)) + '</span></div>' +
			(showTrack ? '<div class="ehD-progress-track ehD-progress-track--sm' + trackClass + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="ehD-progress-fill" style="width:' + pct + '%"></div></div>' : '') +
		'</div>' +
	'</article>';
}

function renderSplitItem(ctx, item) {
	var selected = ctx.splitItem && ctx.splitItem.id === item.id;
	var pct = overallPercent(item, ctx.activeId === item.id ? ctx.activeProgress : null);
	var status = item.status === 'downloading' ? t('list.status.downloading', { percent: pct }) : (item.status === 'paused' ? t('list.status.paused', { percent: pct }) : (item.status === 'done' ? t('list.status.done') : (item.status === 'failed' ? t('list.status.failed') : t('list.status.queued'))));
	return '<button class="ehD-split-item' + (selected ? ' is-selected' : '') + '" type="button" data-action="split-select" data-id="' + esc(item.id) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
		'<span class="ehD-split-item-title" title="' + esc(item.title) + '">' + esc(item.title) + '</span>' +
		'<span class="ehD-split-item-meta">' + esc(status) + '</span>' +
	'</button>';
}

function renderSplitDetail(ctx) {
	var item = ctx.splitItem;
	if (!item) {
		return '<div class="ehD-split-detail"><div class="ehD-split-empty">' + esc(t('list.split.empty')) + '</div></div>';
	}
	var total = Number(ctx.splitTotal) || 0;
	var selected = ctx.splitSelected || [];
	var selectedSet = new Set(selected);
	var selectedCount = selected.length;
	var pagesState = ctx.splitPages || {};
	var pages = pagesState.pages || [];
	var costText = itemCostText(ctx, item);
	var output = ctx.itemOutputs && ctx.itemOutputs[item.id];
	var head = '<div class="ehD-split-head">' +
		'<span class="ehD-split-title" title="' + esc(item.title) + '">' + esc(item.title) + '</span>' +
		'<span class="ehD-split-count">' + esc(total > 0 ? t('list.split.selected', { selected: fmtNum(selectedCount), total: fmtNum(total) }) : t('list.split.noPages')) + '</span>' +
	'</div>';
	var metaLine = '';
	if (output && output.outputName) {
		metaLine += '<div class="ehD-queue-output" title="' + esc(t('list.output', { name: output.outputName })) + '">' + icon('file') + '<span>' + esc(output.outputName) + '</span></div>';
	}
	if (costText) {
		metaLine += '<div class="ehD-queue-cost">' + esc(t('list.cost', { cost: costText })) + '</div>';
	}
	var rangeRow = '<div class="ehD-split-range">' +
		'<input class="ehD-text-input ehD-text-input--mono" type="text" data-split-range value="' + esc(ctx.splitRangeDraft || '') + '" placeholder="' + esc(t('gallery.range.placeholder')) + '" aria-label="' + esc(t('gallery.range')) + '" title="' + esc(t('list.split.rangeTitle')) + '" autocomplete="off" spellcheck="false">' +
		'<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="split-apply-range">' + esc(t('list.split.rangeApply')) + '</button>' +
	'</div>';
	var rangeError = ctx.splitRangeError ? '<div class="ehD-split-error">' + esc(ctx.splitRangeError) + '</div>' : '';
	var actions = '<div class="ehD-split-actions">' +
		'<button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="split-select-all">' + icon('checkSquare') + '<span>' + esc(t('list.split.selectAll')) + '</span></button>' +
		'<button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="split-invert">' + icon('layers') + '<span>' + esc(t('list.split.invert')) + '</span></button>' +
		'<button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="split-clear">' + icon('square') + '<span>' + esc(t('list.split.clear')) + '</span></button>' +
	'</div>';
	var body = '';
	if (pagesState.loading) {
		body = '<div class="ehD-split-empty">' + icon('loader', 'is-spinning') + ' ' + esc(t('list.split.loading')) + '</div>';
	}
	else if (pagesState.error) {
		body = '<div class="ehD-split-empty"><div class="ehD-split-error">' + esc(t('list.split.failed', { reason: pagesState.error })) + '</div>' +
			'<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="split-retry">' + icon('retry') + '<span>' + esc(t('list.split.retry')) + '</span></button></div>';
	}
	else if (!pages.length) {
		body = '<div class="ehD-split-empty">' + esc(t('list.split.empty')) + '</div>';
	}
	else {
		var windowSize = Number(ctx.splitPageWindow) || 150;
		var pageByIndex = {};
		pages.forEach(function (page) { pageByIndex[page.index] = page; });
		var totalRows = Math.max(total, pages.length);
		var visibleCount = Math.min(totalRows, windowSize);
		var rows = '';
		for (var idx = 1; idx <= visibleCount; idx++) {
			var page = pageByIndex[idx] || { index: idx, name: '', thumb: '' };
			var index = idx;
			var isSelected = selectedSet.has(index);
			var name = page.name || ('#' + pad2(index));
			var thumb;
			if (page.thumb && page.sprite && Number(page.sprite.w) > 0 && Number(page.sprite.h) > 0) {
				thumb = '<span class="ehD-split-thumb ehD-cover--sprite">' + spriteInnerHtml(page.thumb, page.sprite, SPLIT_THUMB_WIDTH, SPLIT_THUMB_HEIGHT, 'contain') + '</span>';
			}
			else if (page.thumb) {
				thumb = '<span class="ehD-split-thumb"><img src="' + esc(page.thumb) + '" alt="' + esc(t('list.split.thumbAlt', { n: index })) + '" loading="lazy" referrerpolicy="no-referrer"></span>';
			}
			else {
				thumb = '<span class="ehD-split-thumb"></span>';
			}
			rows += '<label class="ehD-split-page' + (isSelected ? '' : ' is-excluded') + '" data-split-page="' + index + '">' +
				'<input class="ehD-input-check" type="checkbox" data-action="split-toggle-page" data-page="' + index + '"' + (isSelected ? ' checked' : '') + ' aria-label="' + esc(t('list.split.page', { n: index })) + '">' +
				thumb +
				'<span class="ehD-split-page-idx">#' + pad2(index) + '</span>' +
				'<span class="ehD-split-page-name" title="' + esc(name) + '">' + esc(name) + '</span>' +
			'</label>';
		}
		if (totalRows > visibleCount) {
			rows += '<div class="ehD-split-more"><button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="split-more">' + esc(t('list.split.more', { n: fmtNum(totalRows - visibleCount) })) + '</button></div>';
		}
		body = '<div class="ehD-split-pages">' + rows + '</div>';
	}
	var hint = '<p class="ehD-helper" style="margin-top:5px">' + esc(t('list.split.hint')) + '</p>';
	return '<div class="ehD-split-detail">' + head + metaLine + rangeRow + rangeError + actions + hint + body + '</div>';
}

function renderListTab(ctx) {
	var queue = ctx.queue || [];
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
		'</div>';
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
	var quotaText = quotaSummaryText(ctx.limits);
	var summary = summaryText(queue.length, totalPages) + (quotaText ? ' · ' + quotaText : '');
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
		return head +
			'<div class="ehD-split">' +
				'<div class="ehD-split-list" role="listbox" aria-label="' + esc(t('list.heading')) + '">' + queue.map(function (item) { return renderSplitItem(splitCtx, item); }).join('') + '</div>' +
				renderSplitDetail(splitCtx) +
			'</div>';
	}
	return head + '<div class="ehD-queue-list">' + queue.map(function (item) { return renderQueueItem(ctx, item); }).join('') + '</div>';
}

function renderListFooter(ctx) {
	var queue = ctx.queue || [];
	if (!queue.length) return '';
	var doneCount = queue.filter(function (item) { return item.status === 'done'; }).length;
	return '<footer class="ehD-panel-footer ehD-list-foot">' +
		'<button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="clear-done"' + (doneCount ? '' : ' disabled') + '>' + icon('check') + '<span>' + esc(t('list.clearDone', { n: fmtNum(doneCount) })) + '</span></button>' +
		'<button class="ehD-btn ehD-btn--danger-ghost ehD-btn--sm" type="button" data-action="clear-all">' + icon('trash') + '<span>' + esc(ctx.confirmClearAll ? t('list.clearAllConfirm') : t('list.clearAll')) + '</span></button>' +
		'<span class="ehD-helper">' + esc(t('list.footNote')) + '</span>' +
	'</footer>';
}

export { renderListTab, renderListFooter, renderQueueItem, renderSplitDetail };
