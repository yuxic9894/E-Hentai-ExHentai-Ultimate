import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc, fmtNum, itemMeta, detectedText, formatCost, formatCostTitle } from './format.js';
import { renderCoverThumb } from './thumb.js';
import { renderSplitDetail } from './panel-detail.js';

function quotaSummaryText(limits) {
	if (!limits || limits.suspended || limits.ipBanned) return '';
	if (limits.total === null || limits.total === undefined) return '';
	var cur = Number(limits.cur) || 0;
	var total = Number(limits.total) || 0;
	var available = Math.max(0, total - cur);
	return t('quota.summary', { total: fmtNum(total), available: fmtNum(available) });
}

function renderListingSplitItem(ctx, g) {
	var selected = !!(ctx.splitItem && String(ctx.splitItem.gid) === String(g.gid));
	return '<button class="ehD-split-item' + (selected ? ' is-selected' : '') + '" type="button" data-action="listing-split-select" data-gid="' + esc(g.gid) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
		renderCoverThumb(g.thumb, g.thumbSprite, 32, 40, 'ehD-split-item-cover') +
		'<span class="ehD-split-item-copy">' +
			'<span class="ehD-split-item-title" title="' + esc(g.title) + '">' + esc(g.title) + '</span>' +
			'<span class="ehD-split-item-meta">' + esc(itemMeta(g)) + '</span>' +
		'</span>' +
	'</button>';
}

function renderListingTab(ctx) {
	var listing = ctx.listing || [];
	if (!listing.length) {
		return '<div class="ehD-empty">' +
			'<span class="ehD-empty-icon">' + icon('image') + '</span>' +
			'<h3>' + esc(t('gallery.notGallery')) + '</h3>' +
			'<p>' + esc(t('gallery.notGalleryDesc')) + '</p>' +
		'</div>';
	}
	var added = Number(ctx.listingAdded) || 0;
	var remaining = listing.length - added;
	var quotaText = quotaSummaryText(ctx.limits);
	var helper = detectedText(listing.length, added) + (quotaText ? ' · ' + quotaText : '');
	var costs = ctx.listingCosts || {};
	var splitToggle = '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="toggle-listing-split" aria-pressed="' + (ctx.listingSplitMode ? 'true' : 'false') + '" aria-label="' + esc(ctx.listingSplitMode ? t('list.split.close') : t('list.split')) + '" title="' + esc(ctx.listingSplitMode ? t('list.split.close') : t('list.split')) + '">' + icon('columns') + '</button>';
	var head = '<div class="ehD-list-head">' +
		'<div class="ehD-list-head-copy"><div class="ehD-section-label">' + esc(t('listing.heading')) + '</div><div class="ehD-helper">' + esc(helper) + '</div></div>' +
		splitToggle +
		'<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="add-all"' + (remaining === 0 ? ' disabled' : '') + '>' + icon(remaining === 0 ? 'check' : 'plus') + '<span>' + esc(remaining === 0 ? t('listing.addAllDone') : t('listing.addAll')) + '</span></button>' +
	'</div>';
	if (ctx.listingSplitMode) {
		var splitCtx = Object.assign({}, ctx, { splitItem: ctx.splitItem || null });
		return head +
			'<div class="ehD-split">' +
				'<div class="ehD-split-list" role="listbox" aria-label="' + esc(t('listing.heading')) + '">' + listing.map(function (g) { return renderListingSplitItem(splitCtx, g); }).join('') + '</div>' +
				renderSplitDetail(splitCtx) +
			'</div>';
	}
	var rows = listing.map(function (g) {
		var item = ctx.queueByGid ? ctx.queueByGid[g.gid] : null;
		var isAdded = !!item;
		var label = isAdded ? t('listing.added') : t('listing.addOne');
		var cost = costs[g.gid];
		var meta = itemMeta(g);
		var metaTitle = '';
		if (cost && cost.cost !== undefined && cost.cost !== null) {
			meta += (meta ? ' · ' : '') + t('gallery.quotaShort', { cost: formatCost(cost.cost) });
			metaTitle = formatCostTitle(cost.cost);
		}
		var cover = renderCoverThumb(g.thumb, g.thumbSprite, 36, 36);
		var expanded = !!(ctx.expandedListingGid && String(ctx.expandedListingGid) === String(g.gid));
		var expandLabel = expanded ? t('list.detail.collapse') : t('list.detail.expand');
		var detail = expanded
			? '<div class="ehD-queue-detail-panel">' + renderSplitDetail(Object.assign({}, ctx, { splitItem: ctx.splitItem && String(ctx.splitItem.gid) === String(g.gid) ? ctx.splitItem : null })) + '</div>'
			: '';
		return '<div class="ehD-pick-item' + (expanded ? ' is-expanded' : '') + '" data-gid="' + esc(g.gid) + '">' +
			'<div class="ehD-pick-row">' +
				cover +
				'<div class="ehD-pick-copy"><div class="ehD-pick-title" title="' + esc(g.title) + '">' + esc(g.title) + '</div><div class="ehD-pick-meta"' + (metaTitle ? ' title="' + esc(metaTitle) + '"' : '') + '>' + esc(meta) + '</div></div>' +
				'<button class="ehD-icon-btn ehD-icon-btn--sm ehD-queue-expand" type="button" data-action="toggle-listing-detail" data-gid="' + esc(g.gid) + '" aria-expanded="' + (expanded ? 'true' : 'false') + '" aria-label="' + esc(expandLabel) + '" title="' + esc(expandLabel) + '">' + icon('chevronDown') + '</button>' +
				'<button class="ehD-add-toggle" type="button" data-action="toggle-gallery" data-gid="' + esc(g.gid) + '" aria-pressed="' + (isAdded ? 'true' : 'false') + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(isAdded ? 'check' : 'plus') + '</button>' +
			'</div>' +
			detail +
		'</div>';
	}).join('');
	return head + '<div class="ehD-pick-list">' + rows + '</div>';
}

export { renderListingTab, quotaSummaryText };
