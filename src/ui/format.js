import { t } from '../i18n/index.js';
import { countSelectedPages } from '../core/download-list.js';

function esc(value) {
	return String(value == null ? '' : value)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

function pad2(n) {
	var s = String(n);
	return s.length < 2 ? '0' + s : s;
}

function round(value, digits) {
	var factor = Math.pow(10, digits === undefined ? 2 : digits);
	return Math.round(Number(value) * factor) / factor;
}

function fmtNum(n) {
	var v = Number(n);
	if (!isFinite(v)) return String(n == null ? '' : n);
	return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatSize(mb) {
	var v = Number(mb) || 0;
	if (v >= 1024) return (v / 1024).toFixed(1) + ' GB';
	return v.toFixed(1) + ' MB';
}

function tp(key, n, params) {
	var oneKey = key + '.one';
	var useOne = Number(n) === 1 && t(oneKey) !== oneKey;
	return t(useOne ? oneKey : key, params);
}

function summaryText(count, pages) {
	var key = 'list.summary';
	if (count === 1 && pages === 1) key = 'list.summary.one';
	else if (count === 1) key = 'list.summary.g1';
	else if (pages === 1) key = 'list.summary.p1';
	return t(key, { count: fmtNum(count), pages: fmtNum(pages) });
}

function metaFilterText(totalPages, selectedPages) {
	var total = Number(totalPages) || 0;
	var selected = Number(selectedPages);
	if (total > 0 && isFinite(selected) && selected >= 0 && selected < total) {
		return t('meta.filtered', { selected: fmtNum(selected) });
	}
	return '';
}

function metaPartsHtml(parts, costTitle) {
	return parts.map(function (part) {
		if (part.cost) {
			return '<span class="ehD-meta-cost"' + (costTitle ? ' title="' + esc(costTitle) + '"' : '') + '>' + esc(part.text) + '</span>';
		}
		return esc(part.text);
	}).join(' · ');
}

function galleryMetaParts(g, opts) {
	g = g || {};
	opts = opts || {};
	var parts = [];
	if (g.category) parts.push({ text: g.category });
	if (g.pages !== undefined && g.pages !== null && g.pages !== '') parts.push({ text: tp('listing.pages', g.pages, { n: fmtNum(g.pages) }) });
	var filterText = metaFilterText(g.pages, opts.selectedPages);
	if (filterText) parts.push({ text: filterText });
	if (opts.costText) parts.push({ text: t('gallery.cost', { cost: opts.costText }), cost: true });
	return parts;
}

function galleryMetaText(g, opts) {
	return galleryMetaParts(g, opts).map(function (part) { return part.text; }).join(' · ');
}

function galleryMetaHtml(g, opts) {
	opts = opts || {};
	return metaPartsHtml(galleryMetaParts(g, opts), opts.costTitle);
}

function itemTotalPages(item) {
	var total = Number(item && item.pages);
	if (!isFinite(total) || total <= 0) total = Number(item && item.totalPages) || 0;
	return total;
}

function itemSelectedTotal(item, selectedPages) {
	var total = itemTotalPages(item);
	if (selectedPages !== undefined && selectedPages !== null && isFinite(Number(selectedPages))) return Number(selectedPages);
	if (total > 0 && item && item.options) return countSelectedPages(item.options, total);
	return total;
}

function itemMeta(item, selectedPages) {
	item = item || {};
	var parts = [];
	if (item.category) parts.push(item.category);
	var total = itemTotalPages(item);
	if (total > 0) parts.push(tp('listing.pages', total, { n: fmtNum(total) }));
	if (selectedPages !== undefined && selectedPages !== null && isFinite(Number(selectedPages))) {
		var filterText = metaFilterText(total, selectedPages);
		if (filterText) parts.push(filterText);
	}
	return parts.join(' · ');
}

function detectedText(n, added) {
	return tp('listing.detected', n, { n: fmtNum(n), added: fmtNum(added) });
}

function formatTime(value) {
	if (!value) return '—';
	if (typeof value === 'string') return value;
	var date = new Date(Number(value));
	if (isNaN(date.getTime())) return '—';
	var hh = String(date.getHours()).padStart(2, '0');
	var mm = String(date.getMinutes()).padStart(2, '0');
	return hh + ':' + mm;
}

function formatClock(value) {
	if (!value) return '--:--:--';
	var date = new Date(Number(value));
	if (isNaN(date.getTime())) return '--:--:--';
	var hh = String(date.getHours()).padStart(2, '0');
	var mm = String(date.getMinutes()).padStart(2, '0');
	var ss = String(date.getSeconds()).padStart(2, '0');
	return hh + ':' + mm + ':' + ss;
}

function formatDuration(ms) {
	var total = Math.max(0, Math.round((Number(ms) || 0) / 1000));
	if (total < 60) return total + 's';
	var minutes = Math.floor(total / 60);
	var seconds = total % 60;
	if (minutes < 60) return minutes + 'm ' + String(seconds).padStart(2, '0') + 's';
	var hours = Math.floor(minutes / 60);
	return hours + 'h ' + String(minutes % 60).padStart(2, '0') + 'm';
}

function overallPercent(item, progress) {
	if (!item) return 0;
	if (item.status === 'done') return 100;
	if (progress && progress.percent !== undefined && progress.percent !== null && isFinite(Number(progress.percent))) {
		return Math.max(0, Math.min(100, Math.round(Number(progress.percent))));
	}
	var value = Number(item.progress);
	if (!isFinite(value)) value = 0;
	return Math.max(0, Math.min(100, Math.round(value)));
}

function statusLabel(item, percent) {
	if (!item) return '';
	var pct = percent === undefined ? overallPercent(item) : percent;
	if (item.status === 'downloading') return t('list.status.downloading', { percent: pct });
	if (item.status === 'paused') return t('list.status.paused', { percent: pct });
	if (item.status === 'done') return t('list.status.done');
	if (item.status === 'failed') return t('list.status.failed');
	return t('list.status.queued');
}

function addListState(item, notAddedKey, confirming) {
	if (!item) return { state: 'none', pressed: false, label: t(notAddedKey || 'listing.addOne'), icon: 'plus' };
	if (confirming) return { state: 'confirm', pressed: true, label: t('listing.confirmRemove'), icon: 'trashQuestion' };
	if (item.status === 'done') return { state: 'done', pressed: true, label: t('list.status.done'), icon: 'check' };
	return { state: 'added', pressed: true, label: t('listing.added'), icon: 'download' };
}

function statusPillClass(item) {
	if (!item) return '';
	if (item.status === 'downloading') return 'ehD-state-pill--active';
	if (item.status === 'paused') return 'ehD-state-pill--paused';
	if (item.status === 'done') return 'ehD-state-pill--success';
	if (item.status === 'failed') return 'ehD-state-pill--danger';
	return '';
}

function errorText(item) {
	item = item || {};
	if (item.error === 'network') return t('list.error.network');
	if (item.error === 'cancelled') return t('list.error.cancelled');
	if (item.error === 'partial') return tp('list.error.partial', item.failed || 1, { n: fmtNum(item.failed || 1) });
	return item.error || t('list.error.network');
}

function itemPageTotal(item, selectedPages) {
	if (selectedPages !== undefined && selectedPages !== null && isFinite(Number(selectedPages))) return Number(selectedPages);
	var total = Number(item.totalPages || item.pages) || 0;
	if (total > 0 && item.options) return countSelectedPages(item.options, total);
	return total;
}

function itemDetail(item, progress, selectedPages) {
	if (!item) return '';
	var total = itemPageTotal(item, selectedPages);
	if (item.status === 'downloading') {
		var speed = (progress && progress.speed) || item.speed || '—';
		return t('list.detail.progress', { done: fmtNum(item.downloaded), total: fmtNum(total), speed: speed });
	}
	if (item.status === 'paused') return t('list.detail.paused', { done: fmtNum(item.downloaded), total: fmtNum(total) });
	if (item.status === 'done') return t('list.detail.done', { size: formatSize(item.sizeMB || 0), time: formatTime(item.finishedAt) });
	if (item.status === 'failed') return t('list.detail.failed', { error: errorText(item), done: fmtNum(item.downloaded), total: fmtNum(total) });
	var galleryTotal = itemTotalPages(item);
	var selected = itemSelectedTotal(item, selectedPages);
	if (galleryTotal > 0 && selected < galleryTotal) return t('list.detail.filtered', { selected: fmtNum(selected) });
	return '';
}

function launcherInfo(queueState, activeProgress) {
	var items = (queueState && queueState.items) || [];
	var activeId = queueState && queueState.activeId;
	var active = null;
	for (var i = 0; i < items.length; i++) {
		if (items[i].id === activeId) {
			active = items[i];
			break;
		}
	}
	var queued = 0;
	var failed = 0;
	for (var j = 0; j < items.length; j++) {
		if (items[j].status === 'queued') queued++;
		if (items[j].status === 'failed') failed++;
	}
	var parts = [];
	var tone = '';
	if (active && active.status === 'downloading') {
		parts.push(t('launcher.active', { percent: overallPercent(active, activeProgress) }));
		tone = 'accent';
	}
	else if (active && active.status === 'paused') {
		parts.push(t('launcher.paused', { percent: overallPercent(active, activeProgress) }));
		tone = 'warning';
	}
	else if (queued > 0) {
		parts.push(t('launcher.queued', { n: fmtNum(queued) }));
		tone = 'accent';
	}
	if (failed > 0) {
		parts.push(t('launcher.failed', { n: fmtNum(failed) }));
		tone = 'danger';
	}
	return { text: parts.join(' · '), tone: tone };
}

function parseGPCost(cost) {
	if (typeof cost !== 'string') return null;
	var match = cost.match(/^\s*(\d[\d,]*)\s*\+\s*(\d[\d,]*)\s*GP\s*$/i);
	if (!match) return null;
	return {
		leastCost: match[1].replace(/,/g, ''),
		gp: match[2].replace(/,/g, '')
	};
}

function formatCost(cost) {
	if (cost === null || cost === undefined || cost === '') return '—';
	var gp = parseGPCost(cost);
	if (gp) return t('cost.gp', { leastCost: fmtNum(gp.leastCost), gp: fmtNum(gp.gp) });
	return String(cost);
}

function formatCostTitle(cost) {
	var gp = parseGPCost(cost);
	if (!gp) return '';
	return t('cost.gp.title', { leastCost: fmtNum(gp.leastCost), gp: fmtNum(gp.gp) });
}

export {
	esc,
	pad2,
	round,
	fmtNum,
	formatSize,
	tp,
	summaryText,
	galleryMetaText,
	galleryMetaHtml,
	itemMeta,
	itemSelectedTotal,
	detectedText,
	formatTime,
	formatClock,
	formatDuration,
	overallPercent,
	statusLabel,
	statusPillClass,
	addListState,
	errorText,
	itemDetail,
	launcherInfo,
	formatCost,
	formatCostTitle
};
