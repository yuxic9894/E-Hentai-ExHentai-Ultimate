import { t } from '../i18n/index.js';
import { icon } from './icons.js';
import { esc, pad2, fmtNum, formatSize, tp, galleryMetaHtml, formatDuration, formatCost, formatCostTitle, addListState } from './format.js';
import { renderCoverThumb, spriteInnerHtml, sharedThumbUrls, isSheetThumb, SPLIT_THUMB_WIDTH, SPLIT_THUMB_HEIGHT } from './thumb.js';
import { PAGE_LIST_WINDOW_ROWS, SPLIT_PAGE_WINDOW } from '../core/constants.js';
import { getGalleryDisplayTitle } from '../core/gallery-title.js';

function costTitleText(ctx) {
	if (!ctx || !ctx.cost) return '';
	var gpTitle = formatCostTitle(ctx.cost.cost);
	var costTitle = gpTitle || t('gallery.cost.title');
	if (!gpTitle && ctx.cost.isUsingOriginal && !ctx.cost.isUsingGP) {
		costTitle = t('box.cost.tooltip.extra', { leastCost: fmtNum(ctx.cost.leastCost), gp: fmtNum(ctx.cost.gp) }) + costTitle;
	}
	return costTitle;
}

function renderChips(ctx) {
	var chips = [];
	if (ctx.isPeak) {
		chips.push('<span class="ehD-chip ehD-chip--warn" title="' + esc(t('gallery.peak.note')) + '">' + esc(t('gallery.peak')) + '</span>');
	}
	if (!chips.length) return '';
	return '<div class="ehD-chips">' + chips.join('') + '</div>';
}

function renderWarnings(ctx) {
	var warnings = ctx.warnings || [];
	if (!warnings.length) return '';
	return warnings.map(function (warning) {
		var tone = warning.tone === 'danger' ? ' ehD-inline-note--danger' : (warning.tone === 'warn' ? ' ehD-inline-note--warn' : '');
		return '<div class="ehD-inline-note' + tone + '">' + icon(warning.tone === 'danger' ? 'alert' : 'info') + '<span>' + esc(warning.text) + '</span></div>';
	}).join('');
}

function renderGallerySummary(gallery, ctx) {
	ctx = ctx || {};
	var costText = ctx.cost ? formatCost(ctx.cost.cost) : '';
	var title = getGalleryDisplayTitle(gallery, ctx.galleryTitleMode);
	var metaHtml = galleryMetaHtml(gallery, {
		selectedPages: ctx.selectedPages,
		costText: costText,
		costTitle: costText ? costTitleText(ctx) : ''
	});
	return '<div class="ehD-gallery">' +
		renderCoverThumb(gallery.thumb, gallery.thumbSprite, 48, 48) +
		'<div class="ehD-gallery-copy">' +
			'<span class="ehD-gallery-title" title="' + esc(title) + '">' + esc(title) + '</span>' +
			'<span class="ehD-gallery-meta">' + metaHtml + '</span>' +
		'</div>' +
	'</div>';
}

function rangeHelpText() {
	return t('box.range.title').replace(/&#13;|&#x0[dD];/g, '\n');
}

function renderOptions(ctx) {
	var options = ctx.options || {};
	var rangeTitle = t('gallery.range.title');
	var helpOpen = ctx.infoOpen === 'range';
	return '<section class="ehD-options" aria-label="' + esc(t('gallery.range')) + '">' +
		'<div class="ehD-field">' +
			'<div class="ehD-field-top"><label for="ehd-range">' + esc(t('gallery.range')) + '</label><button class="ehD-info-btn" type="button" data-action="toggle-info" data-info="range" aria-expanded="' + (helpOpen ? 'true' : 'false') + '" aria-controls="ehd-range-help" aria-label="' + esc(rangeTitle) + '">' + icon('info') + '</button></div>' +
			'<input class="ehD-text-input ehD-text-input--mono" id="ehd-range" type="text" data-option="range" value="' + esc(options.range || '') + '" placeholder="' + esc(t('gallery.range.placeholder')) + '" autocomplete="off" spellcheck="false">' +
			'<div class="ehD-info-popover" id="ehd-range-help" role="note"' + (helpOpen ? '' : ' hidden') + '>' + esc(rangeHelpText()) + '</div>' +
		'</div>' +
	'</section>';
}

function renderCurrentPages(ctx) {
	var pagesState = ctx.currentPages || { loading: false, error: '', pages: [] };
	var pages = pagesState.pages || [];
	var total = Number(ctx.gallery && ctx.gallery.pages) || pages.length;
	var windowSize = Number(ctx.currentPageWindow) || SPLIT_PAGE_WINDOW;
	var pageByIndex = {};
	var sharedThumbs = sharedThumbUrls(pages);
	pages.forEach(function (page) { pageByIndex[page.index] = page; });
	var totalRows = Math.max(total, pages.length);
	var visibleCount = Math.min(totalRows, windowSize);
	var rows = '';
	for (var idx = 1; idx <= visibleCount; idx++) {
		var page = pageByIndex[idx] || { index: idx, name: '', thumb: '' };
		var name = page.name || ('#' + pad2(idx));
		var thumb;
		if (page.thumb && page.sprite && Number(page.sprite.w) > 0 && Number(page.sprite.h) > 0) {
			thumb = '<span class="ehD-split-thumb ehD-cover--sprite">' + spriteInnerHtml(page.thumb, page.sprite, SPLIT_THUMB_WIDTH, SPLIT_THUMB_HEIGHT, 'contain') + '</span>';
		}
		else if (page.thumb && !isSheetThumb(page, sharedThumbs)) {
			thumb = '<span class="ehD-split-thumb"><img src="' + esc(page.thumb) + '" alt="' + esc(t('list.split.thumbAlt', { n: idx })) + '" loading="lazy" referrerpolicy="no-referrer"></span>';
		}
		else if (page.thumb) {
			thumb = '<span class="ehD-split-thumb ehD-split-thumb--empty">' + idx + '</span>';
		}
		else {
			thumb = '<span class="ehD-split-thumb"></span>';
		}
		var thumbHtml = page.thumb
			? '<button class="ehD-split-thumb-btn" type="button" data-action="open-page-viewer" data-page="' + idx + '" aria-label="' + esc(t('viewer.open', { n: idx })) + '" title="' + esc(t('viewer.open', { n: idx })) + '">' + thumb + '</button>'
			: thumb;
		rows += '<div class="ehD-split-page ehD-current-page" data-current-page="' + idx + '">' +
			thumbHtml +
			'<span class="ehD-split-page-label">' +
				'<span class="ehD-split-page-idx">#' + pad2(idx) + '</span>' +
				'<span class="ehD-split-page-name" title="' + esc(name) + '">' + esc(name) + '</span>' +
			'</span>' +
		'</div>';
	}
	var body = '';
	if (pagesState.loading && !pages.length) {
		body = '<div class="ehD-split-empty">' + icon('loader', 'is-spinning') + ' ' + esc(t('list.split.loading')) + '</div>';
	}
	else if (pagesState.error && !pages.length) {
		body = '<div class="ehD-split-empty"><span class="ehD-split-error">' + esc(t('list.split.failed', { reason: pagesState.error })) + '</span>' +
			'<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="current-pages-retry">' + icon('retry') + '<span>' + esc(t('list.split.retry')) + '</span></button></div>';
	}
	else if (!visibleCount) {
		body = '<div class="ehD-split-empty">' + esc(t('list.split.empty')) + '</div>';
	}
	else {
		var notes = '';
		if (pagesState.loading) notes += '<div class="ehD-split-note">' + icon('loader', 'is-spinning') + ' ' + esc(t('list.split.loading')) + '</div>';
		if (pagesState.error) {
			notes += '<div class="ehD-split-note"><span class="ehD-split-error">' + esc(t('list.split.failed', { reason: pagesState.error })) + '</span>' +
				'<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="current-pages-retry">' + icon('retry') + '<span>' + esc(t('list.split.retry')) + '</span></button></div>';
		}
		body = '<div class="ehD-split-pages">' + rows + notes + '</div>';
		if (totalRows > visibleCount) {
			body += '<div class="ehD-split-more"><button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="current-more">' + esc(t('list.split.more', { n: fmtNum(totalRows - visibleCount) })) + '</button></div>';
		}
	}
	var countText = total > 0 ? tp('listing.pages', total, { n: fmtNum(total) }) : '';
	var listKeyAttr = ctx.currentPagesKey ? ' data-page-list-key="' + esc(ctx.currentPagesKey) + '"' : '';
	return '<section class="ehD-current-pages"' + listKeyAttr + ' aria-label="' + esc(t('list.split.pages')) + '">' +
		'<div class="ehD-current-pages-head"><span class="ehD-section-label">' + esc(t('list.split.pages')) + '</span>' + (countText ? '<span class="ehD-helper">' + esc(countText) + '</span>' : '') + '</div>' +
		body +
	'</section>';
}

function pageStatusText(p, retryMax) {
	if (p.state === 'done') return t('progress.page.done');
	if (p.state === 'skipped') return p.error || t('progress.skipped.qr');
	if (p.state === 'downloading') return t('progress.page.downloading');
	if (p.state === 'retrying') return t('progress.page.retrying', { current: p.retry || 1, max: retryMax || 3 });
	if (p.state === 'failed') return p.error || t('progress.page.failed', { reason: t('list.error.network') });
	return t('progress.page.waiting');
}

function renderPageProgressHtml(state, barPct) {
	return '<div class="ehD-page-track"><i style="width:' + barPct + '%"></i>' + (state === 'failed' ? '<span class="ehD-page-fail-mark" aria-hidden="true">!</span>' : '') + '</div>';
}

function renderPageRows(progress, options) {
	options = options || {};
	var all = (progress && progress.pageStates) || [];
	var total = all.length;
	if (!total) return '';
	var windowRows = Number(options.windowRows) || PAGE_LIST_WINDOW_ROWS;
	var start = 0;
	var end = total;
	if (total > windowRows) {
		var firstActive = 0;
		for (var k = 0; k < total; k++) {
			if (all[k].state !== 'done') {
				firstActive = k;
				break;
			}
		}
		start = Math.max(0, firstActive - 3);
		end = Math.min(total, start + windowRows);
		if (end - start < windowRows) start = Math.max(0, end - windowRows);
	}
	var retryMax = options.retryCount || 3;
	var rows = '';
	if (start > 0) rows += '<span class="ehD-page-list-note">' + esc(t('progress.page.moreBefore', { n: fmtNum(start) })) + '</span>';
	for (var i = start; i < end; i++) {
		var p = all[i] || {};
		var state = p.state || 'waiting';
		var pct = Math.round((state === 'done' ? 1 : (Number(p.progress) || 0)) * 100);
		var barPct = state === 'failed' ? 100 : pct;
		var rowAction = '';
		if (state === 'failed') {
			rowAction = '<button class="ehD-page-retry" type="button" data-action="retry-page" data-page="' + i + '">' + esc(t('progress.page.retry')) + '</button>';
		}
		else if (state !== 'done' && state !== 'waiting' && state !== 'skipped') {
			rowAction = '<button class="ehD-page-abort" type="button" data-action="abort-page" data-page="' + i + '">' + esc(t('progress.page.abort')) + '</button>';
		}
		var realIndex = p.realIndex || (i + 1);
		var name = p.name || ('#' + pad2(realIndex));
		rows += '<div class="ehD-page-row ehD-page-row--' + esc(state) + '" data-page-row="' + i + '">' +
			'<span class="ehD-page-line">' +
				'<span class="ehD-page-idx">#' + pad2(realIndex) + '</span>' +
				'<span class="ehD-page-name" title="' + esc(name) + '">' + esc(name) + '</span>' +
				'<span class="ehD-page-pct">' + pct + '%</span>' +
				'<span class="ehD-page-status">' + esc(pageStatusText({ state: state, retry: p.retry, error: p.error }, retryMax)) + '</span>' +
				rowAction +
			'</span>' +
			renderPageProgressHtml(state, barPct) +
		'</div>';
	}
	if (end < total) rows += '<span class="ehD-page-list-note">' + esc(t('progress.page.moreAfter', { n: fmtNum(total - end) })) + '</span>';
	return rows;
}

function renderPageList(ctx) {
	var rows = renderPageRows(ctx.currentProgress || {}, { retryCount: ctx.retryCount, windowRows: PAGE_LIST_WINDOW_ROWS });
	if (!rows) return '';
	return '<div class="ehD-page-list" id="ehd-page-list" aria-label="' + esc(t('progress.heading')) + '">' + rows + '</div>';
}

function renderQueuePageList(progress, options) {
	var rows = renderPageRows(progress, options || {});
	if (!rows) return '';
	return '<div class="ehD-page-list ehD-page-list--queue" aria-label="' + esc(t('progress.heading')) + '">' + rows + '</div>';
}

function activityText(progress) {
	var activity = (progress && progress.activity) || progress || { kind: 'downloading' };
	if (activity.kind === 'fetching') return t('progress.activity.fetching', { current: fmtNum(activity.current || 0), total: fmtNum(activity.total || 0) });
	if (activity.kind === 'generating') return t('progress.activity.generating');
	if (activity.kind === 'saving') return t('progress.activity.saving');
	if (activity.kind === 'paused') return t('progress.activity.paused');
	if (activity.kind === 'done') return t('progress.activity.done');
	if (activity.kind === 'failed') return t('progress.activity.failed', { reason: activity.reason || t('list.error.network') });
	return t('progress.activity.downloading');
}

function renderPauseActions(ctx) {
	var actions = ctx.pauseActions;
	if (!actions) return '';
	var buttons = [];
	if (actions.resetLink) {
		buttons.push('<a class="ehD-btn ehD-btn--secondary ehD-btn--sm" href="' + esc(actions.resetLink) + '" target="_blank" rel="noopener noreferrer">' + esc(t('dialog.resetLimits')) + '</a>');
	}
	buttons.push('<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="pause-continue">' + esc(t('dialog.continueDownload')) + '</button>');
	buttons.push('<button class="ehD-btn ehD-btn--danger-ghost ehD-btn--sm" type="button" data-action="pause-cancel">' + esc(t('dialog.cancelDownload')) + '</button>');
	return '<div class="ehD-inline-note ehD-inline-note--warn ehD-inline-note--stack">' +
		'<div class="ehD-inline-note-row">' + icon('alert') + '<span>' + esc(actions.message || t('dialog.quotaExceeded')) + '</span></div>' +
		'<div class="ehD-inline-note-actions">' + buttons.join('') + '</div>' +
	'</div>';
}

function renderTaskWell(ctx) {
	var item = ctx.currentItem || {};
	var progress = ctx.currentProgress || {};
	var pct = Math.max(0, Math.min(100, Math.round(Number(progress.percent) || 0)));
	var paused = item.status === 'paused' || !!progress.paused;
	var pages = progress.pageStates || [];
	var done = 0;
	var failed = 0;
	for (var i = 0; i < pages.length; i++) {
		if (pages[i].state === 'done') done++;
		else if (pages[i].state === 'failed') failed++;
	}
	if (progress.done !== undefined) done = Number(progress.done) || done;
	if (progress.failed !== undefined) failed = Number(progress.failed) || failed;
	var total = Number(progress.total) || pages.length || item.totalPages || item.pages || 0;
	var waiting = Math.max(0, total - done - failed);
	var speedText = paused ? '—' : (progress.speed || '—');
	var sizeText = formatSize(progress.sizeMB || 0);
	var activity = paused ? { kind: 'paused' } : (progress.activity || { kind: 'downloading' });
	var noteClass = paused ? ' ehD-task-note--warn' : '';
	return '<section class="ehD-task-well" aria-label="' + esc(t('progress.heading')) + '">' +
		'<div class="ehD-task-head">' +
			'<span class="ehD-task-title"><span class="ehD-section-label">' + esc(t('progress.heading')) + '</span><span class="ehD-state-pill ' + (paused ? 'ehD-state-pill--paused' : 'ehD-state-pill--active') + '">' + esc(paused ? t('list.status.paused', { percent: pct }) : t('list.status.downloading', { percent: pct })) + '</span></span>' +
			'<button class="ehD-btn ehD-btn--ghost ehD-btn--sm ehD-pause-button" type="button" data-action="pause-current">' + icon(paused ? 'play' : 'pause') + '<span>' + esc(paused ? t('progress.resume') : t('progress.pause')) + '</span></button>' +
		'</div>' +
		'<span class="ehD-progress-head"><span>' + esc(t('progress.overall')) + '</span><strong>' + pct + '%</strong></span>' +
		'<div class="ehD-progress-track' + (paused ? ' ehD-progress-track--paused' : '') + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="ehD-progress-fill" style="width:' + pct + '%"></div></div>' +
		'<div class="ehD-task-metrics">' +
			'<span class="ehD-metric-group"><span class="ehD-metric-key">' + esc(t('progress.queueKey')) + '</span><span class="ehD-metric-values">' +
				'<span class="ehD-metric ehD-metric--success"><strong>' + fmtNum(done) + '</strong>' + esc(t('progress.metric.done')) + '</span>' +
				'<span class="ehD-metric' + (failed ? ' ehD-metric--danger' : '') + '"><strong>' + fmtNum(failed) + '</strong>' + esc(t('progress.metric.failed')) + '</span>' +
				'<span class="ehD-metric"><strong>' + fmtNum(waiting) + '</strong>' + esc(t('progress.metric.waiting')) + '</span>' +
			'</span></span>' +
			'<span class="ehD-metric-group"><span class="ehD-metric-key">' + esc(t('progress.resultKey')) + '</span><span class="ehD-metric-values">' +
				'<span class="ehD-metric"><strong>' + esc(speedText) + '</strong>' + esc(t('progress.metric.speed')) + '</span>' +
				'<span class="ehD-metric"><strong>' + esc(sizeText) + '</strong>' + esc(t('progress.metric.size')) + '</span>' +
			'</span></span>' +
		'</div>' +
		'<div class="ehD-task-actions">' +
			'<button class="ehD-btn ehD-btn--danger-ghost ehD-btn--sm" type="button" data-action="cancel-current">' + icon('x') + '<span>' + esc(t('progress.cancel')) + '</span></button>' +
			'<button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="force-save">' + icon('download') + '<span>' + esc(t('progress.forceSave')) + '</span></button>' +
		'</div>' +
		renderPauseActions(ctx) +
		'<p class="ehD-task-note' + noteClass + '">' + icon('info') + '<span>' + esc(activityText(activity)) + '</span></p>' +
		renderPageList(ctx) +
	'</section>';
}

function renderResultWell(ctx) {
	var item = ctx.currentItem || {};
	var result = ctx.currentResult || {};
	var done = item.status === 'done';
	var pct = done ? 100 : Math.max(0, Math.min(100, Math.round(Number(item.progress) || 0)));
	var pages = Number(item.totalPages || item.pages || result.pages || 0);
	var summary;
	if (done) {
		summary = tp('progress.result.doneSummary', pages, {
			pages: fmtNum(pages),
			size: formatSize(item.sizeMB || result.sizeMB || 0),
			time: formatDuration(result.durationMs || (item.finishedAt && item.startedAt ? item.finishedAt - item.startedAt : 0))
		});
	}
	else {
		var failedCount = Number(item.failed || result.failed || 1) || 1;
		summary = tp('progress.result.failedSummary', failedCount, {
			failed: fmtNum(failedCount),
			done: fmtNum(item.downloaded || result.done || 0)
		});
	}
	return '<section class="ehD-task-well" aria-label="' + esc(t('progress.heading')) + '">' +
		'<div class="ehD-task-head">' +
			'<span class="ehD-task-title"><span class="ehD-section-label">' + esc(t('progress.heading')) + '</span><span class="ehD-state-pill ' + (done ? 'ehD-state-pill--success' : 'ehD-state-pill--danger') + '">' + esc(done ? t('progress.result.done') : t('progress.result.failed')) + '</span></span>' +
		'</div>' +
		'<span class="ehD-progress-head"><span>' + esc(t('progress.overall')) + '</span><strong>' + pct + '%</strong></span>' +
		'<div class="ehD-progress-track ' + (done ? 'ehD-progress-track--done' : 'ehD-progress-track--failed') + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="ehD-progress-fill" style="width:' + pct + '%"></div></div>' +
		'<p class="ehD-task-note ' + (done ? 'ehD-task-note--success' : 'ehD-task-note--danger') + '">' + icon(done ? 'check' : 'alert') + '<span>' + esc(summary) + '</span></p>' +
		'<div class="ehD-task-actions">' +
			(done
				? '<button class="ehD-btn ehD-btn--secondary ehD-btn--sm" type="button" data-action="redownload-current">' + icon('retry') + '<span>' + esc(t('progress.result.redownload')) + '</span></button>'
				: '<button class="ehD-btn ehD-btn--primary ehD-btn--sm" type="button" data-action="retry-current">' + icon('retry') + '<span>' + esc(t('progress.result.retryFailed')) + '</span></button>') +
			'<button class="ehD-btn ehD-btn--ghost ehD-btn--sm" type="button" data-action="tab" data-tab="list">' + icon('list') + '<span>' + esc(t('progress.result.viewList')) + '</span></button>' +
		'</div>' +
	'</section>';
}

function renderCollectRow(item, confirming) {
	var state = addListState(item, 'gallery.addToList', confirming);
	return '<div class="ehD-collect-row">' +
		'<button class="ehD-btn ehD-btn--subtle ehD-btn--md ehD-collect-btn" type="button" data-action="collect-current" data-add-state="' + state.state + '"' + (state.pressed ? ' aria-pressed="true"' : '') + ' aria-label="' + esc(state.label) + '" title="' + esc(state.label) + '">' + icon(state.icon) + '<span>' + esc(state.label) + '</span></button>' +
		'<button class="ehD-btn ehD-btn--subtle ehD-btn--md ehD-square-btn" type="button" data-action="tab" data-tab="list" aria-label="' + esc(t('gallery.viewList')) + '" title="' + esc(t('gallery.viewList')) + '">' + icon('list') + '</button>' +
	'</div>';
}

function renderCurrentTab(ctx) {
	var gallery = ctx.gallery;
	if (!gallery) {
		return '<div class="ehD-empty">' +
			'<span class="ehD-empty-icon">' + icon('image') + '</span>' +
			'<h3>' + esc(t('gallery.notGallery')) + '</h3>' +
			'<p>' + esc(t('gallery.notGalleryDesc')) + '</p>' +
		'</div>';
	}
	var item = ctx.currentItem;
	var confirming = !!item && ctx.addConfirmGid !== undefined && ctx.addConfirmGid !== null && String(ctx.addConfirmGid) === String(item.gid);
	var html = renderGallerySummary(gallery, ctx) + renderChips(ctx) + renderWarnings(ctx);
	if (item && (item.status === 'downloading' || item.status === 'paused')) {
		html += '<div class="ehD-actions">' + renderCollectRow(item, confirming) + '</div>';
		html += renderTaskWell(ctx);
		html += renderOptions(ctx);
		html += renderCurrentPages(ctx);
		return html;
	}
	if (item && (item.status === 'done' || item.status === 'failed')) {
		html += '<div class="ehD-actions">' + renderCollectRow(item, confirming) + '</div>';
		html += renderResultWell(ctx);
		html += renderOptions(ctx);
		html += renderCurrentPages(ctx);
		return html;
	}
	var inList = !!item;
	html += '<div class="ehD-actions">' +
		renderCollectRow(item, confirming) +
		'<button class="ehD-btn ehD-btn--primary ehD-btn--md ehD-save-all" type="button" data-action="start-current">' + icon('download') + '<span>' + esc(t('gallery.start')) + '</span></button>' +
	'</div>';
	if (inList) {
		html += '<div class="ehD-inline-note">' + icon('clock') + '<span>' + esc(t('gallery.statusInList', { status: ctx.currentStatusLabel || '' })) + '</span><span class="ehD-inline-spacer"></span><button type="button" data-action="tab" data-tab="list">' + esc(t('progress.result.viewList')) + '</button></div>';
	}
	html += renderOptions(ctx);
	html += renderCurrentPages(ctx);
	return html;
}

export {
	renderCurrentTab,
	renderPageList,
	renderQueuePageList,
	renderPageProgressHtml,
	renderOptions,
	renderCurrentPages,
	renderChips
};
