import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc, fmtNum, itemMeta, detectedText, formatCost } from './format.js';

function quotaSummaryText(limits) {
	if (!limits || limits.suspended || limits.ipBanned) return '';
	if (limits.total === null || limits.total === undefined) return '';
	var cur = Number(limits.cur) || 0;
	var total = Number(limits.total) || 0;
	var available = Math.max(0, total - cur);
	return t('quota.summary', { total: fmtNum(total), available: fmtNum(available) });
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
	var rows = listing.map(function (g) {
		var item = ctx.queueByGid ? ctx.queueByGid[g.gid] : null;
		var isAdded = !!item;
		var label = isAdded ? t('listing.added') : t('listing.addOne');
		var cost = costs[g.gid];
		var meta = itemMeta(g);
		if (cost && cost.cost !== undefined && cost.cost !== null) {
			meta += (meta ? ' · ' : '') + t('gallery.quotaShort', { cost: formatCost(cost.cost) });
		}
		var cover = g.thumb
			? '<span class="ehD-cover"><img src="' + esc(g.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer"></span>'
			: '<span class="ehD-cover"></span>';
		return '<div class="ehD-pick-row">' +
			cover +
			'<div class="ehD-pick-copy"><div class="ehD-pick-title" title="' + esc(g.title) + '">' + esc(g.title) + '</div><div class="ehD-pick-meta">' + esc(meta) + '</div></div>' +
			'<button class="ehD-add-toggle" type="button" data-action="toggle-gallery" data-gid="' + esc(g.gid) + '" aria-pressed="' + (isAdded ? 'true' : 'false') + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(isAdded ? 'check' : 'plus') + '</button>' +
		'</div>';
	}).join('');
	return '<div class="ehD-list-head">' +
		'<div class="ehD-list-head-copy"><div class="ehD-section-label">' + esc(t('listing.heading')) + '</div><div class="ehD-helper">' + esc(helper) + '</div></div>' +
		'<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="add-all"' + (remaining === 0 ? ' disabled' : '') + '>' + icon(remaining === 0 ? 'check' : 'plus') + '<span>' + esc(remaining === 0 ? t('listing.addAllDone') : t('listing.addAll')) + '</span></button>' +
	'</div>' +
	'<div class="ehD-pick-list">' + rows + '</div>';
}

export { renderListingTab, quotaSummaryText };
