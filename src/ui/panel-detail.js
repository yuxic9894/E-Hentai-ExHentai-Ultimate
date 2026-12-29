import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc, fmtNum, formatCost, formatCostTitle } from './format.js';
import { spriteInnerHtml, sharedThumbUrls, isSheetThumb, SPLIT_THUMB_WIDTH, SPLIT_THUMB_HEIGHT } from './thumb.js';
import { renderQueuePageList } from './panel-current.js';

function pad2(n) {
	var s = String(n);
	return s.length < 2 ? '0' + s : s;
}

function itemCostText(ctx, item) {
	var cost = ctx.itemCosts && ctx.itemCosts[item.id];
	if (!cost || cost.cost === undefined || cost.cost === null) return '';
	return formatCost(cost.cost);
}

function itemCostTitle(ctx, item) {
	var cost = ctx.itemCosts && ctx.itemCosts[item.id];
	if (!cost || cost.cost === undefined || cost.cost === null) return '';
	return formatCostTitle(cost.cost);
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
	var costTitle = itemCostTitle(ctx, item);
	var output = ctx.itemOutputs && ctx.itemOutputs[item.id];
	var head = '<div class="ehD-split-head">' +
		'<span class="ehD-split-title" title="' + esc(item.title) + '">' + esc(item.title) + '</span>' +
		'<span class="ehD-split-count">' + esc(total > 0 ? t('list.split.selected', { selected: fmtNum(selectedCount), total: fmtNum(total) }) : t('list.split.noPages')) + '</span>' +
	'</div>';
	var metaLine = '';
	if (output && output.outputName) {
		metaLine += '<span class="ehD-queue-output" title="' + esc(t('list.output', { name: output.outputName })) + '">' + icon('file') + '<span>' + esc(output.outputName) + '</span></span>';
	}
	if (costText) {
		metaLine += '<span class="ehD-queue-cost"' + (costTitle ? ' title="' + esc(costTitle) + '"' : '') + '>' + esc(t('list.cost', { cost: costText })) + '</span>';
	}
	var rangeRow = '<div class="ehD-split-range">' +
		'<input class="ehD-text-input ehD-text-input--mono" type="text" data-split-range value="' + esc(ctx.splitRangeDraft || '') + '" placeholder="' + esc(t('gallery.range.placeholder')) + '" aria-label="' + esc(t('gallery.range')) + '" title="' + esc(t('list.split.rangeTitle')) + '" autocomplete="off" spellcheck="false">' +
		'<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="split-apply-range">' + esc(t('list.split.rangeApply')) + '</button>' +
	'</div>';
	var rangeError = ctx.splitRangeError ? '<span class="ehD-split-error">' + esc(ctx.splitRangeError) + '</span>' : '';
	var activePageStates = ctx.activeId === item.id && ctx.activeProgress && ctx.activeProgress.pageStates ? ctx.activeProgress.pageStates : [];
	var pageStateByIndex = {};
	activePageStates.forEach(function (ps, i) {
		if (!ps) return;
		var realIndex = Number(ps.realIndex) || (i + 1);
		pageStateByIndex[realIndex] = ps;
	});
	var pageProgress = '';
	if (activePageStates.length && !pages.length) {
		pageProgress = '<div class="ehD-split-progress">' + renderQueuePageList(ctx.activeProgress, { retryCount: ctx.retryCount }) + '</div>';
	}
	var body = '';
	if (pagesState.loading && !pages.length) {
		body = '<div class="ehD-split-empty">' + icon('loader', 'is-spinning') + ' ' + esc(t('list.split.loading')) + '</div>';
	}
	else if (pagesState.error && !pages.length) {
		body = '<div class="ehD-split-empty"><span class="ehD-split-error">' + esc(t('list.split.failed', { reason: pagesState.error })) + '</span>' +
			'<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="split-retry">' + icon('retry') + '<span>' + esc(t('list.split.retry')) + '</span></button></div>';
	}
	else if (!pages.length) {
		body = '<div class="ehD-split-empty">' + esc(t('list.split.empty')) + '</div>';
	}
	else {
		var windowSize = Number(ctx.splitPageWindow) || 150;
		var pageByIndex = {};
		var sharedThumbs = sharedThumbUrls(pages);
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
			else if (page.thumb && !isSheetThumb(page, sharedThumbs)) {
				thumb = '<span class="ehD-split-thumb"><img src="' + esc(page.thumb) + '" alt="' + esc(t('list.split.thumbAlt', { n: index })) + '" loading="lazy" referrerpolicy="no-referrer"></span>';
			}
			else if (page.thumb) {
				thumb = '<span class="ehD-split-thumb ehD-split-thumb--empty">' + index + '</span>';
			}
			else {
				thumb = '<span class="ehD-split-thumb"></span>';
			}
			var checkboxId = 'ehd-split-page-' + index;
			var thumbHtml = page.thumb
				? '<button class="ehD-split-thumb-btn" type="button" data-action="open-page-viewer" data-page="' + index + '" aria-label="' + esc(t('viewer.open', { n: index })) + '" title="' + esc(t('viewer.open', { n: index })) + '">' + thumb + '</button>'
				: thumb;
			var pageState = pageStateByIndex[index];
			var progressHtml = '';
			if (pageState) {
				var state = pageState.state || 'waiting';
				var pct = Math.round((state === 'done' ? 1 : (Number(pageState.progress) || 0)) * 100);
				var barPct = state === 'failed' ? 100 : pct;
				progressHtml = '<div class="ehD-split-page-progress ehD-page-row--' + esc(state) + '" data-split-progress="' + index + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '">' +
					'<div class="ehD-page-track"><i style="width:' + barPct + '%"></i>' + (state === 'failed' ? '<span class="ehD-page-fail-mark" aria-hidden="true">!</span>' : '') + '</div>' +
				'</div>';
			}
			rows += '<div class="ehD-split-page' + (isSelected ? '' : ' is-excluded') + '" data-split-page="' + index + '">' +
				'<div class="ehD-split-page-main">' +
					'<input class="ehD-input-check" id="' + checkboxId + '" type="checkbox" data-action="split-toggle-page" data-page="' + index + '"' + (isSelected ? ' checked' : '') + ' aria-label="' + esc(t('list.split.page', { n: index })) + '">' +
					thumbHtml +
					'<label class="ehD-split-page-label" for="' + checkboxId + '">' +
						'<span class="ehD-split-page-idx">#' + pad2(index) + '</span>' +
						'<span class="ehD-split-page-name" title="' + esc(name) + '">' + esc(name) + '</span>' +
					'</label>' +
				'</div>' +
				progressHtml +
			'</div>';
		}
		if (totalRows > visibleCount) {
			rows += '<div class="ehD-split-more"><button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="split-more">' + esc(t('list.split.more', { n: fmtNum(totalRows - visibleCount) })) + '</button></div>';
		}
		var notes = '';
		if (pagesState.loading) notes += '<div class="ehD-split-note">' + icon('loader', 'is-spinning') + ' ' + esc(t('list.split.loading')) + '</div>';
		if (pagesState.error) {
			notes += '<div class="ehD-split-note"><span class="ehD-split-error">' + esc(t('list.split.failed', { reason: pagesState.error })) + '</span>' +
				'<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="split-retry">' + icon('retry') + '<span>' + esc(t('list.split.retry')) + '</span></button></div>';
		}
		body = '<div class="ehD-split-pages">' + rows + notes + '</div>';
	}
	var hint = '<p class="ehD-helper" style="margin-top:5px">' + esc(t('list.split.hint')) + '</p>';
	return '<div class="ehD-split-detail" data-page-list-key="' + esc(item.id) + '">' + head + metaLine + rangeRow + rangeError + pageProgress + hint + body + '</div>';
}

export { pad2, itemCostText, itemCostTitle, renderSplitDetail };
