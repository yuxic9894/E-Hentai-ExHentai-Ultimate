import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc, itemMeta, detectedText, formatCost, formatCostTitle, addListState } from './format.js';
import { renderCoverThumb } from './thumb.js';
import { renderSplitDetail } from './panel-detail.js';
import { getGalleryDisplayTitle } from '../core/gallery-title.js';

function renderListingSplitItem(ctx, g) {
	var displayTitle = getGalleryDisplayTitle(g, ctx.galleryTitleMode);
	var selected = !!(ctx.splitItem && String(ctx.splitItem.gid) === String(g.gid));
	return '<button class="ehD-split-item' + (selected ? ' is-selected' : '') + '" type="button" data-action="listing-split-select" data-gid="' + esc(g.gid) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
		renderCoverThumb(g.thumb, g.thumbSprite, 32, 40, 'ehD-split-item-cover') +
		'<span class="ehD-split-item-copy">' +
			'<span class="ehD-split-item-title" title="' + esc(displayTitle) + '">' + esc(displayTitle) + '</span>' +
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
	var helper = detectedText(listing.length, added);
	var costs = ctx.listingCosts || {};
	var splitToggle = '<button class="ehD-icon-btn ehD-icon-btn--sm" type="button" data-action="toggle-listing-split" aria-pressed="' + (ctx.listingSplitMode ? 'true' : 'false') + '" aria-label="' + esc(ctx.listingSplitMode ? t('list.split.close') : t('list.split')) + '" title="' + esc(ctx.listingSplitMode ? t('list.split.close') : t('list.split')) + '">' + icon('columns') + '</button>';
	var head = '<div class="ehD-list-head">' +
		'<span class="ehD-section-label">' + esc(t('listing.heading')) + '</span>' +
		'<span class="ehD-helper">' + esc(helper) + '</span>' +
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
		var displayTitle = getGalleryDisplayTitle(g, ctx.galleryTitleMode);
		var item = ctx.queueByGid ? ctx.queueByGid[g.gid] : null;
		var confirming = ctx.addConfirmGid !== undefined && ctx.addConfirmGid !== null && String(ctx.addConfirmGid) === String(g.gid);
		var addState = addListState(item, 'listing.addOne', confirming);
		var cost = costs[g.gid];
		var selected = ctx.listingSelectedPages ? ctx.listingSelectedPages[g.gid] : undefined;
		var meta = itemMeta(g, selected);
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
		return '<article class="ehD-pick-item' + (expanded ? ' is-expanded' : '') + '" data-gid="' + esc(g.gid) + '">' +
			'<div class="ehD-pick-row">' +
				cover +
				'<div class="ehD-pick-copy"><span class="ehD-pick-title" title="' + esc(displayTitle) + '">' + esc(displayTitle) + '</span><span class="ehD-pick-meta"' + (metaTitle ? ' title="' + esc(metaTitle) + '"' : '') + '>' + esc(meta) + '</span></div>' +
				'<button class="ehD-icon-btn ehD-icon-btn--sm ehD-queue-expand" type="button" data-action="toggle-listing-detail" data-gid="' + esc(g.gid) + '" aria-expanded="' + (expanded ? 'true' : 'false') + '" aria-label="' + esc(expandLabel) + '" title="' + esc(expandLabel) + '">' + icon('chevronDown') + '</button>' +
				'<button class="ehD-add-toggle" type="button" data-action="toggle-gallery" data-gid="' + esc(g.gid) + '" data-add-state="' + addState.state + '" aria-pressed="' + (addState.pressed ? 'true' : 'false') + '" aria-label="' + esc(addState.label) + '" title="' + esc(addState.label) + '">' + icon(addState.icon) + '</button>' +
			'</div>' +
			detail +
		'</article>';
	}).join('');
	return head + '<div class="ehD-pick-list">' + rows + '</div>';
}

export { renderListingTab };
