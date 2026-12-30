import { describe, it, expect, afterEach } from 'vitest';
import {
  esc,
  fmtNum,
  formatSize,
  tp,
  summaryText,
  galleryMetaText,
  galleryMetaHtml,
  itemMeta,
  detectedText,
  formatTime,
  formatDuration,
  overallPercent,
  statusLabel,
  statusPillClass,
  addListState,
  errorText,
  itemDetail,
  itemSelectedTotal,
  launcherInfo,
  formatCost,
  formatCostTitle,
} from '../src/ui/format.js';
import { setLanguage } from '../src/i18n/index.js';

afterEach(() => {
  setLanguage('zh-CN');
});

describe('format helpers', () => {
  it('escapes HTML', () => {
    expect(esc('<a href="x">&\'')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
    expect(esc(null)).toBe('');
  });

  it('formats numbers with thousands separators', () => {
    expect(fmtNum(12345)).toBe('12,345');
    expect(fmtNum(0)).toBe('0');
    expect(fmtNum('abc')).toBe('abc');
  });

  it('formats sizes in MB and GB', () => {
    expect(formatSize(86.2)).toBe('86.2 MB');
    expect(formatSize(33331.5)).toBe('32.6 GB');
    expect(formatSize(0)).toBe('0.0 MB');
  });

  it('picks singular keys with tp()', () => {
    setLanguage('en');
    expect(tp('listing.pages', 1, { n: '1' })).toBe('1 page');
    expect(tp('listing.pages', 2, { n: '2' })).toBe('2 pages');
    setLanguage('zh-CN');
    expect(tp('listing.pages', 1, { n: '1' })).toBe('1 页');
    expect(tp('listing.pages', 2, { n: '2' })).toBe('2 页');
  });

  it('formats list summaries for all four count/page combinations', () => {
    setLanguage('en');
    expect(summaryText(1, 1)).toBe('1 gallery · 1 page');
    expect(summaryText(1, 42)).toBe('1 gallery · 42 pages');
    expect(summaryText(3, 1)).toBe('3 galleries · 1 page');
    expect(summaryText(5, 378)).toBe('5 galleries · 378 pages');
    setLanguage('zh-CN');
    expect(summaryText(1, 1)).toBe('1 个画廊 · 共 1 页');
    expect(summaryText(5, 378)).toBe('5 个画廊 · 共 378 页');
  });

  it('formats gallery meta without dangling separators', () => {
    expect(galleryMetaText({ category: 'Doujinshi', pages: 15, uploader: 'Temporaling' })).toBe('Doujinshi · 15 页');
    expect(galleryMetaText({ category: '', pages: 1, uploader: '' })).toBe('1 页');
    expect(galleryMetaText({ category: 'Misc', pages: null, uploader: '' })).toBe('Misc');
    expect(galleryMetaText({})).toBe('');
    expect(itemMeta({ category: 'Manga', pages: 42 })).toBe('Manga · 42 页');
    expect(itemMeta({ category: '', pages: 1 })).toBe('1 页');
    expect(itemMeta({ category: 'Manga', pages: 27, options: { range: '7-20', excludedPages: [] } })).toBe('Manga · 27 页');
    expect(itemMeta({ category: 'Manga', pages: 27, totalPages: 27 }, 14)).toBe('Manga · 27 页 · 筛选14页');
    expect(itemMeta({ category: 'Manga', pages: 27 }, 27)).toBe('Manga · 27 页');
    expect(itemMeta({ category: 'Manga', pages: 27, options: { range: '7-20', excludedPages: [] } }, 14)).toBe('Manga · 27 页 · 筛选14页');
    expect(galleryMetaText({ category: 'Doujinshi', pages: 27, uploader: '' }, { selectedPages: 14, costText: '14' })).toBe('Doujinshi · 27 页 · 筛选14页 · 预计成本: 14');
    expect(galleryMetaText({ category: 'Doujinshi', pages: 27, uploader: '' }, { selectedPages: 27, costText: '27' })).toBe('Doujinshi · 27 页 · 预计成本: 27');
    expect(galleryMetaText({ category: 'Doujinshi', pages: 27, uploader: 'u' }, { selectedPages: 14, costText: '14' })).toBe('Doujinshi · 27 页 · 筛选14页 · 预计成本: 14');
    expect(galleryMetaHtml({ category: 'Doujinshi', pages: 27 }, { selectedPages: 14, costText: '14', costTitle: 'tip' })).toBe('Doujinshi · 27 页 · 筛选14页 · <span class="ehD-meta-cost" title="tip">预计成本: 14</span>');
  });

  it('formats detected counts with singular/plural', () => {
    setLanguage('en');
    expect(detectedText(1, 1)).toBe('1 gallery detected · 1 added');
    expect(detectedText(10, 2)).toBe('10 galleries detected · 2 added');
    setLanguage('zh-CN');
    expect(detectedText(1, 0)).toBe('检测到 1 个画廊 · 已加入 0 个');
    expect(detectedText(10, 2)).toBe('检测到 10 个画廊 · 已加入 2 个');
  });

  it('formats times and durations', () => {
    expect(formatTime('12:41')).toBe('12:41');
    expect(formatTime(null)).toBe('—');
    expect(formatTime(0)).toBe('—');
    const ts = new Date(2026, 11, 27, 9, 5).getTime();
    expect(formatTime(ts)).toBe('09:05');
    expect(formatDuration(45000)).toBe('45s');
    expect(formatDuration(60000)).toBe('1m 00s');
    expect(formatDuration(3720000)).toBe('1h 02m');
    expect(formatDuration(0)).toBe('0s');
  });

  it('computes overall percent and status labels', () => {
    expect(overallPercent({ status: 'done', progress: 10 })).toBe(100);
    expect(overallPercent({ status: 'downloading', progress: 66 })).toBe(66);
    expect(overallPercent({ status: 'downloading', progress: 66 }, { percent: 71 })).toBe(71);
    expect(overallPercent({ status: 'queued', progress: 0 })).toBe(0);
    expect(overallPercent(null)).toBe(0);
    expect(statusLabel({ status: 'queued' })).toBe('等待中');
    expect(statusLabel({ status: 'downloading', progress: 66 })).toBe('下载中 66%');
    expect(statusLabel({ status: 'paused', progress: 33 })).toBe('已暂停 33%');
    expect(statusLabel({ status: 'done' })).toBe('已下载');
    expect(statusLabel({ status: 'failed' })).toBe('失败');
    expect(statusPillClass({ status: 'downloading' })).toBe('ehD-state-pill--active');
    expect(statusPillClass({ status: 'paused' })).toBe('ehD-state-pill--paused');
    expect(statusPillClass({ status: 'done' })).toBe('ehD-state-pill--success');
    expect(statusPillClass({ status: 'failed' })).toBe('ehD-state-pill--danger');
    expect(statusPillClass({ status: 'queued' })).toBe('');
  });

  it('maps add-to-list states and labels from queue status', () => {
    expect(addListState(null)).toEqual({ state: 'none', pressed: false, label: '加入清单', icon: 'plus' });
    expect(addListState(null, 'gallery.addToList')).toEqual({ state: 'none', pressed: false, label: '加入清单', icon: 'plus' });
    for (const status of ['queued', 'downloading', 'paused', 'failed']) {
      expect(addListState({ status })).toEqual({ state: 'added', pressed: true, label: '已加入清单', icon: 'download' });
    }
    expect(addListState({ status: 'done' })).toEqual({ state: 'done', pressed: true, label: '已下载', icon: 'check' });
    for (const status of ['queued', 'downloading', 'paused', 'failed', 'done']) {
      expect(addListState({ status }, 'listing.addOne', true), status).toEqual({ state: 'confirm', pressed: true, label: '确认移除？', icon: 'trashQuestion' });
    }
    expect(addListState(null, 'listing.addOne', true)).toEqual({ state: 'none', pressed: false, label: '加入清单', icon: 'plus' });
    setLanguage('en');
    expect(addListState(null, 'gallery.addToList').label).toBe('Add to list');
    expect(addListState({ status: 'queued' }).label).toBe('Added to list');
    expect(addListState({ status: 'done' }).label).toBe('Downloaded');
    expect(addListState({ status: 'queued' }, 'listing.addOne', true).label).toBe('Confirm remove?');
  });

  it('formats error text and item details', () => {
    setLanguage('en');
    expect(errorText({ error: 'network' })).toBe('Network error');
    expect(errorText({ error: 'cancelled' })).toBe('Cancelled');
    expect(errorText({ error: 'partial', failed: 1 })).toBe('1 page failed');
    expect(errorText({ error: 'partial', failed: 3 })).toBe('3 pages failed');
    expect(errorText({ error: 'custom' })).toBe('custom');
    expect(errorText({})).toBe('Network error');
    expect(itemDetail({ status: 'downloading', downloaded: 9, totalPages: 15, speed: '1.8 MB/s' })).toBe('9/15 pages · 1.8 MB/s');
    expect(itemDetail({ status: 'paused', downloaded: 14, totalPages: 42 })).toBe('14/42 pages · paused');
    expect(itemDetail({ status: 'queued', pages: 1 })).toBe('');
    expect(itemDetail({ status: 'queued', pages: 135 })).toBe('');
    expect(itemDetail({ status: 'done', sizeMB: 86.2, finishedAt: '12:41' })).toBe('86.2 MB · 12:41');
    expect(itemDetail({ status: 'failed', error: 'network', downloaded: 6, totalPages: 84 })).toBe('Network error · 6/84 pages downloaded');
    expect(itemDetail({ status: 'downloading', downloaded: 3, totalPages: 27, speed: '1.2 MB/s' }, null, 14)).toBe('3/14 pages · 1.2 MB/s');
    expect(itemDetail({ status: 'paused', downloaded: 3, totalPages: 27 }, null, 14)).toBe('3/14 pages · paused');
    expect(itemDetail({ status: 'queued', pages: 27 }, null, 14)).toBe('14 pages selected');
    expect(itemDetail({ status: 'failed', error: 'network', downloaded: 3, totalPages: 27 }, null, 14)).toBe('Network error · 3/14 pages downloaded');
    expect(itemDetail({ status: 'queued', pages: 27, options: { range: '7-20', excludedPages: [] } })).toBe('14 pages selected');
    setLanguage('zh-CN');
    expect(itemDetail({ status: 'failed', error: 'partial', failed: 1, downloaded: 0, totalPages: 1 })).toBe('1 页失败 · 已下载 0/1 页');
    expect(itemDetail({ status: 'queued', pages: 27, options: { range: '7-20', excludedPages: [] } })).toBe('筛选14 页');
    expect(itemDetail({ status: 'queued', pages: 27, options: { range: '', excludedPages: [] } })).toBe('');
    expect(itemDetail({ status: 'downloading', downloaded: 3, totalPages: 27, speed: '1.2 MB/s' }, null, 14)).toBe('3/14 页 · 1.2 MB/s');
    expect(itemDetail({ status: 'paused', downloaded: 3, totalPages: 27 }, null, 14)).toBe('3/14 页 · 已暂停');
    expect(itemDetail({ status: 'failed', error: 'network', downloaded: 3, totalPages: 27 }, null, 14)).toBe('网络错误 · 已下载 3/14 页');
  });

  it('falls back to counting selected pages for items without a precomputed count', () => {
    setLanguage('zh-CN');
    expect(itemSelectedTotal({ pages: 27, options: { range: '7-20', excludedPages: [] } })).toBe(14);
    expect(itemSelectedTotal({ pages: 27, options: { range: '2-', excludedPages: [3] } })).toBe(25);
    expect(itemSelectedTotal({ pages: 27, options: { range: '!1', excludedPages: [] } })).toBe(26);
    expect(itemSelectedTotal({ pages: 27, options: { range: '', excludedPages: [1, 2, 3] } })).toBe(24);
    expect(itemSelectedTotal({ pages: 27, options: { range: '7-20', excludedPages: [] } }, 14)).toBe(14);
    expect(itemSelectedTotal({ pages: 27 })).toBe(27);
    expect(itemDetail({ status: 'queued', pages: 27, options: { range: '7-20', excludedPages: [] } })).toBe('筛选14 页');
    expect(itemDetail({ status: 'queued', pages: 27, options: { range: '2-10/2', excludedPages: [4] } })).toBe('筛选4 页');
    expect(itemDetail({ status: 'queued', pages: 27, options: { range: '9-', excludedPages: [10] } })).toBe('筛选18 页');
    setLanguage('en');
    expect(itemDetail({ status: 'queued', pages: 27, options: { range: '!1', excludedPages: [] } })).toBe('26 pages selected');
  });

  it('computes launcher info for all states', () => {
    const done = { id: 'a', status: 'done' };
    expect(launcherInfo({ items: [], activeId: null })).toEqual({ text: '', tone: '' });
    expect(launcherInfo({ items: [{ id: 'a', status: 'queued' }, { id: 'b', status: 'queued' }], activeId: null })).toEqual({ text: '队列 2', tone: 'accent' });
    expect(launcherInfo({ items: [{ id: 'a', status: 'downloading', progress: 66 }], activeId: 'a' })).toEqual({ text: '下载中 66%', tone: 'accent' });
    expect(launcherInfo({ items: [{ id: 'a', status: 'paused', progress: 33 }], activeId: 'a' })).toEqual({ text: '已暂停 33%', tone: 'warning' });
    expect(launcherInfo({ items: [{ id: 'a', status: 'downloading', progress: 66 }, { id: 'b', status: 'failed' }], activeId: 'a' })).toEqual({ text: '下载中 66% · 失败 1', tone: 'danger' });
    expect(launcherInfo({ items: [done, { id: 'b', status: 'failed' }], activeId: null })).toEqual({ text: '失败 1', tone: 'danger' });
  });

  it('formats costs and clarifies GP cost wording', () => {
    expect(formatCost(12)).toBe('12');
    expect(formatCost('12')).toBe('12');
    expect(formatCost('12 + 5 GP')).toBe('12 Image Limits + 5 GP');
    expect(formatCost('43 + 2299 GP')).toBe('43 Image Limits + 2,299 GP');
    expect(formatCost(null)).toBe('—');
    expect(formatCostTitle(12)).toBe('');
    expect(formatCostTitle('12 + 5 GP')).toBe('预计成本：12 Image Limits (图片浏览额度) + 5 GP (Gallery Points，下载原图所需)');
    setLanguage('en');
    expect(formatCost('12 + 5 GP')).toBe('12 Image Limits + 5 GP');
    expect(formatCost(12)).toBe('12');
    expect(formatCostTitle('12 + 5 GP')).toBe('Estimated cost: 12 Image Limits (image viewing quota) + 5 GP (Gallery Points, for original images)');
  });
});
