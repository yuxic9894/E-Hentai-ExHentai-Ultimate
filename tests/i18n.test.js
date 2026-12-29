import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import zhCN from '../src/i18n/zh-CN.js';
import en from '../src/i18n/en.js';
import { t, setLanguage, getLanguage, LANGUAGES } from '../src/i18n/index.js';

function placeholders(str) {
  return Array.from(new Set(String(str).match(/\{(\w+)\}/g) || [])).sort();
}

afterEach(() => {
  setLanguage('zh-CN');
});

describe('i18n tables', () => {
  it('has identical key sets in zh-CN and en', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zhCN).sort());
  });

  it('has identical placeholders for every key', () => {
    for (const key of Object.keys(zhCN)) {
      expect(placeholders(en[key]), `placeholders for ${key}`).toEqual(placeholders(zhCN[key]));
    }
  });

  it('has no empty strings', () => {
    for (const key of Object.keys(zhCN)) {
      expect(zhCN[key], `zh-CN ${key}`).not.toBe('');
      expect(en[key], `en ${key}`).not.toBe('');
    }
  });

  it('supports zh-CN and en languages', () => {
    expect(LANGUAGES).toEqual(['zh-CN', 'en']);
  });

  it('includes the v2 product keys and drops removed settings keys', () => {
    for (const key of [
      'panel.title', 'panel.expand', 'panel.restore', 'tab.current', 'tab.listing', 'tab.list', 'tab.settings',
      'account.toggle', 'account.quotaLabel', 'account.quotaValue', 'account.quota.ip', 'account.quota.loading', 'account.quota.empty', 'account.ip', 'account.ip.normal', 'account.ip.banned', 'account.ip.bannedRemaining', 'account.ip.restricted', 'account.ip.suspended', 'account.ip.loading', 'account.ip.unknown', 'account.ip.fetchFailed', 'account.fetchFailed', 'account.fetchFailedCache', 'account.updated', 'account.updated.never', 'account.refresh', 'account.duration.hm', 'account.duration.h', 'account.duration.m', 'account.duration.s',
      'viewer.title', 'viewer.page', 'viewer.prev', 'viewer.next', 'viewer.close', 'viewer.imageMode', 'viewer.imageModeShort.sprite', 'viewer.imageModeShort.resample', 'viewer.imageModeShort.full', 'viewer.hint', 'viewer.strip', 'viewer.empty', 'viewer.open',
      'viewer.nextGallery', 'viewer.prevGallery', 'viewer.nextGalleryLabel', 'viewer.prevGalleryLabel', 'viewer.loadingSwitch', 'viewer.full.loading', 'viewer.resample.loading', 'viewer.full.error', 'viewer.resample.error', 'viewer.full.fallback', 'viewer.full.error.network', 'viewer.full.error.timeout', 'viewer.full.error.quota', 'viewer.full.error.forbidden', 'viewer.full.error.parse', 'viewer.full.error.mime', 'viewer.full.error.http', 'viewer.full.error.unknown', 's.viewer-image', 's.viewer-image.sprite', 's.viewer-image.resample', 's.viewer-image.full', 's.viewer-batch', 's.download-image', 's.download-image.original', 's.download-image.resample',
      'log.title', 'log.empty', 'log.clear', 'log.gallery.start', 'log.gallery.pause', 'log.gallery.resume', 'log.gallery.done', 'log.gallery.failed', 'log.page.start', 'log.page.done', 'log.page.failed', 'log.page.retry', 'log.quota', 'log.network',
      'launcher.label', 'launcher.active', 'launcher.paused', 'launcher.queued', 'launcher.failed',
      'gallery.cost', 'gallery.quotaShort', 'gallery.large.note', 'gallery.large.batchNote',
      'cost.gp', 'cost.gp.title',
      'listing.detected', 'listing.detected.one', 'listing.addAllInline',
      'list.summary.one', 'list.summary.g1', 'list.summary.p1', 'list.split',
      'list.output', 'list.cost',
      'progress.result.doneSummary', 'progress.result.failedSummary', 'progress.page.moreBefore',
      'settings.savedToast', 'settings.builtin.title', 'settings.template.gid', 'settings.template.token.title',
      'settings.template.category', 'settings.template.category.title',
      's.number-images', 's.dir-name', 's.file-name', 's.store-in-fs', 'n.compression', 'n.storeInFs',
    ]) {
      expect(zhCN[key], `zh-CN ${key}`).toBeDefined();
      expect(en[key], `en ${key}`).toBeDefined();
    }
    for (const key of [
      's.delay-request', 's.number-real-index', 's.number-auto-retry', 's.auto-download-cancel',
      's.recheck-file-name', 's.ignore-torrent', 's.status-in-title', 's.hide-image-limits',
      's.hide-estimated-cost', 's.force-resized', 's.never-new-url', 's.never-send-nl',
      's.never-warn-peak-hours', 's.never-warn-limits', 's.never-warn-large-gallery',
      's.fs-size', 's.play-silent-music', 's.save-info', 's.save-info-list',
      's.replace-with-full-width', 's.force-pause', 's.save-as-cbz', 's.pass-cookies',
      's.force-as-login', 's.original-download-domain', 's.checksum', 's.patch-tm',
      'gallery.files', 'gallery.fileName', 'gallery.dirName', 'gallery.templates', 'gallery.number',
      'gallery.limit', 'gallery.available', 'gallery.total', 'gallery.limit.title', 'gallery.available.title',
      'box.limit', 'box.limit.suspended', 'box.limit.ipBanned', 'quota.summary', 'list.quota',
      'list.footNote', 'list.split.selectAll', 'list.split.invert', 'list.split.clear',
    ]) {
      expect(zhCN[key], `removed ${key}`).toBeUndefined();
      expect(en[key], `removed ${key}`).toBeUndefined();
    }
  });

  it('lists only {category} for the gallery category template and documents the token tooltip', () => {
    setLanguage('zh-CN');
    expect(t('settings.template.category')).toBe('<code>{category}</code> 画廊分类（输出大写，如 DOUJINSHI）');
    expect(t('settings.template.category')).not.toContain('{tag}');
    expect(t('settings.template.category.title')).toBe('画廊分类名称，例如 Doujinshi、Manga、Non-H，输出为大写。');
    expect(t('settings.template.category.title')).not.toContain('{tag}');
    expect(t('settings.template.token.title')).toBe('画廊 token，可在地址栏找到，例如：exhentai.org/g/[GID]/[Token]/');
    setLanguage('en');
    expect(t('settings.template.category')).toBe('<code>{category}</code> Gallery category (uppercase, e.g. DOUJINSHI)');
    expect(t('settings.template.category')).not.toContain('{tag}');
    expect(t('settings.template.category.title')).toBe('Gallery category name, e.g. Doujinshi, Manga, Non-H, output in uppercase.');
    expect(t('settings.template.category.title')).not.toContain('{tag}');
    expect(t('settings.template.token.title')).toBe('Gallery token, found in the address bar like exhentai.org/g/[GID]/[Token]/');
  });

  it('uses the simplified number-images separator label', () => {
    setLanguage('zh-CN');
    expect(t('s.number-images', { input: '[ ]' })).toBe('为图片编号添加分隔符 [ ]');
    setLanguage('en');
    expect(t('s.number-images', { input: '[ ]' })).toBe('Add separator to image numbering [ ]');
  });

  it('labels per-gallery cost as 预计成本 / Estimated cost', () => {
    setLanguage('zh-CN');
    expect(t('gallery.cost', { cost: 424 })).toBe('预计成本: 424');
    expect(t('gallery.quotaShort', { cost: 424 })).toBe('预计成本: 424');
    expect(t('list.cost', { cost: 424 })).toBe('预计成本: 424');
    setLanguage('en');
    expect(t('gallery.cost', { cost: 424 })).toBe('Estimated cost: 424');
    expect(t('gallery.quotaShort', { cost: 424 })).toBe('Estimated cost: 424');
    expect(t('list.cost', { cost: 424 })).toBe('Estimated cost: 424');
  });

  it('formats viewer gallery switch hints in both languages', () => {
    setLanguage('zh-CN');
    expect(t('viewer.nextGallery', { title: 'Second' })).toBe('下一个画廊：Second');
    expect(t('viewer.prevGallery', { title: 'First' })).toBe('上一个画廊：First');
    expect(t('viewer.nextGalleryLabel')).toBe('下一个画廊');
    expect(t('viewer.prevGalleryLabel')).toBe('上一个画廊');
    expect(t('viewer.loadingSwitch')).toBe('加载中…');
    setLanguage('en');
    expect(t('viewer.nextGallery', { title: 'Second' })).toBe('Next gallery: Second');
    expect(t('viewer.prevGallery', { title: 'First' })).toBe('Previous gallery: First');
    expect(t('viewer.nextGalleryLabel')).toBe('Next gallery');
    expect(t('viewer.prevGalleryLabel')).toBe('Previous gallery');
    expect(t('viewer.loadingSwitch')).toBe('Loading…');
  });

  it('formats large-gallery batch warnings in both languages', () => {
    setLanguage('zh-CN');
    const zh = t('gallery.large.batchNote', { size: '350.0 MB', pages: '600' });
    expect(zh).toContain('350.0 MB');
    expect(zh).toContain('600 页');
    expect(zh).toContain('页码范围');
    expect(zh).toContain('1-500');
    expect(zh).toContain('501-1000');
    expect(zh).toContain('分批');
    setLanguage('en');
    const enText = t('gallery.large.batchNote', { size: '350.0 MB', pages: '600' });
    expect(enText).toContain('350.0 MB');
    expect(enText).toContain('600 pages');
    expect(enText).toContain('1-500');
    expect(enText).toContain('501-1000');
    expect(enText).toContain('batches');
  });

  it('formats the account status strip in both languages', () => {
    setLanguage('zh-CN');
    expect(t('account.toggle')).toBe('账号状态');
    expect(t('account.quotaLabel')).toBe('图片配额');
    expect(t('account.quotaValue', { cur: '1,234', total: '5,000', available: '3,766' })).toBe('1,234/5,000（可用 3,766）');
    expect(t('account.quota.ip')).toBe('按 IP 计算（不显示具体数值）');
    expect(t('account.ip')).toBe('IP 状态');
    expect(t('account.ip.normal')).toBe('正常');
    expect(t('account.ip.banned')).toBe('受限（IP 被暂时封禁）');
    expect(t('account.ip.bannedRemaining', { time: '59 分钟' })).toBe('受限 · 剩余 59 分钟');
    expect(t('account.ip.restricted')).toBe('受限（1280x）');
    expect(t('account.ip.suspended')).toBe('账号被暂停');
    expect(t('account.ip.loading')).toBe('加载中');
    expect(t('account.updated', { time: '19:40' })).toBe('更新于 19:40');
    expect(t('account.duration.hm', { hours: 2, minutes: 30 })).toBe('2 小时 30 分钟');
    expect(t('account.duration.m', { minutes: 59 })).toBe('59 分钟');
    expect(t('account.duration.s', { seconds: 45 })).toBe('45 秒');
    setLanguage('en');
    expect(t('account.toggle')).toBe('Account status');
    expect(t('account.quotaLabel')).toBe('Image quota');
    expect(t('account.quotaValue', { cur: '1,234', total: '5,000', available: '3,766' })).toBe('1,234/5,000 (available 3,766)');
    expect(t('account.quota.ip')).toBe('IP-based (no numbers)');
    expect(t('account.ip')).toBe('IP status');
    expect(t('account.ip.normal')).toBe('Normal');
    expect(t('account.ip.banned')).toBe('Restricted (IP temporarily banned)');
    expect(t('account.ip.bannedRemaining', { time: '59m' })).toBe('Restricted · 59m left');
    expect(t('account.ip.restricted')).toBe('Restricted (1280x)');
    expect(t('account.ip.suspended')).toBe('Account suspended');
    expect(t('account.ip.loading')).toBe('Loading');
    expect(t('account.updated', { time: '19:40' })).toBe('Updated 19:40');
    expect(t('account.duration.hm', { hours: 2, minutes: 30 })).toBe('2h 30m');
    expect(t('account.duration.m', { minutes: 59 })).toBe('59m');
    expect(t('account.duration.s', { seconds: 45 })).toBe('45s');
  });

  it('labels the viewer image source setting and image states in both languages', () => {
    setLanguage('zh-CN');
    expect(t('s.viewer-image')).toBe('图片查看器');
    expect(t('s.viewer-image.sprite')).toBe('缩略图');
    expect(t('s.viewer-image.resample')).toBe('1280x 缩放图');
    expect(t('s.viewer-image.full')).toBe('原图');
    expect(t('viewer.imageMode', { mode: '缩略图', next: '1280x 缩放图' })).toBe('图片查看器：缩略图（点击切换为1280x 缩放图）');
    expect(t('viewer.imageModeShort.resample')).toBe('1280x');
    expect(t('viewer.full.loading')).toBe('正在加载原图…');
    expect(t('viewer.resample.loading')).toBe('正在加载 1280x 缩放图…');
    expect(t('viewer.full.error', { reason: '网络错误' })).toBe('原图加载失败：网络错误');
    expect(t('viewer.resample.error', { reason: '网络错误' })).toBe('缩放图加载失败：网络错误');
    expect(t('viewer.full.fallback')).toBe('已回退为缩放图');
    expect(t('viewer.full.error.quota')).toContain('共享 IP 节点');
    expect(t('viewer.full.error.quota')).toContain('1280x');
    expect(t('viewer.full.error.http', { status: 403 })).toBe('HTTP 403');
    expect(t('s.viewer-batch', { input: '5' })).toBe('查看器前后各预加载 5 张图片（1–10）');
    expect(t('s.download-image')).toBe('下载图片');
    expect(t('s.download-image.original')).toBe('原图');
    expect(t('s.download-image.resample')).toBe('1280x 缩放图');
    expect(t('account.fetchFailedCache', { time: '13:45' })).toBe('获取失败 · 显示缓存（13:45）');
    setLanguage('en');
    expect(t('s.viewer-image')).toBe('Image viewer');
    expect(t('s.viewer-image.sprite')).toBe('Thumbnail');
    expect(t('s.viewer-image.resample')).toBe('1280x resized image');
    expect(t('s.viewer-image.full')).toBe('Original image');
    expect(t('viewer.imageMode', { mode: 'Thumbnail', next: '1280x resized image' })).toBe('Image viewer: Thumbnail (click to switch to 1280x resized image)');
    expect(t('viewer.imageModeShort.full')).toBe('Original');
    expect(t('viewer.full.loading')).toBe('Loading original image…');
    expect(t('viewer.resample.loading')).toBe('Loading 1280x image…');
    expect(t('viewer.full.error', { reason: 'Network error' })).toBe('Failed to load original image: Network error');
    expect(t('viewer.resample.error', { reason: 'Network error' })).toBe('Failed to load 1280x image: Network error');
    expect(t('viewer.full.fallback')).toBe('Fell back to 1280x image');
    expect(t('viewer.full.error.quota')).toContain('shared IP node');
    expect(t('s.viewer-batch', { input: '5' })).toBe('Prefetch 5 viewer image(s) ahead and behind (1–10)');
    expect(t('s.download-image')).toBe('Download image');
    expect(t('s.download-image.original')).toBe('Original image');
    expect(t('s.download-image.resample')).toBe('1280x resized image');
    expect(t('account.fetchFailedCache', { time: '13:45' })).toBe('Fetch failed · showing cache (13:45)');
    expect(t('viewer.full.error.http', { status: 403 })).toBe('HTTP 403');
  });

  it('documents viewer keyboard hints in both languages', () => {
    setLanguage('zh-CN');
    expect(t('viewer.hint')).toBe('←/→ 翻页 · ↑/↓ 上一个/下一个漫画 · Esc 关闭');
    expect(t('viewer.strip')).toBe('页面缩略图');
    setLanguage('en');
    expect(t('viewer.hint')).toBe('←/→ flip pages · ↑/↓ previous/next manga · Esc to close');
    expect(t('viewer.strip')).toBe('Page thumbnails');
  });

  it('uses the official Image Limits term for GP cost in both languages', () => {
    setLanguage('zh-CN');
    expect(t('cost.gp', { leastCost: '35', gp: '243' })).toBe('35 Image Limits + 243 GP');
    expect(t('cost.gp.title', { leastCost: '35', gp: '243' })).toBe('预计成本：35 Image Limits（图片浏览额度）+ 243 GP（Gallery Points，下载原图所需）');
    setLanguage('en');
    expect(t('cost.gp', { leastCost: '35', gp: '243' })).toBe('35 Image Limits + 243 GP');
    expect(t('cost.gp.title', { leastCost: '35', gp: '243' })).toBe('Estimated cost: 35 Image Limits (image viewing quota) + 243 GP (Gallery Points, for original images)');
  });
});

describe('t()', () => {
  it('defaults to zh-CN', () => {
    expect(getLanguage()).toBe('zh-CN');
    expect(t('box.title')).toBe('E-Hentai 下载器');
    expect(t('box.download')).toBe('下载压缩包');
  });

  it('interpolates named placeholders', () => {
    expect(t('status.total', { total: 10, fetching: 2, success: 7, failed: 1 })).toBe(
      '总计：10 | 下载中：2 | 成功：7 | 失败：1'
    );
    expect(t('progress.retrying', { current: 2, max: 3 })).toBe('重试中 (2/3) ...');
    expect(t('dialog.torrentConfirm', { count: 5 })).toContain('这个画廊有 5 个种子可用');
  });

  it('keeps missing placeholders and returns the key for unknown keys', () => {
    expect(t('status.total', { total: 1 })).toBe(
      '总计：1 | 下载中：{fetching} | 成功：{success} | 失败：{failed}'
    );
    expect(t('missing.key')).toBe('missing.key');
  });

  it('switches language with setLanguage and falls back to zh-CN', () => {
    setLanguage('en');
    expect(getLanguage()).toBe('en');
    expect(t('box.title')).toBe('E-Hentai Downloader');
    expect(t('status.total', { total: 3, fetching: 1, success: 2, failed: 0 })).toBe(
      'Total: 3 | Downloading: 1 | Succeed: 2 | Failed: 0'
    );
    setLanguage('fr');
    expect(getLanguage()).toBe('zh-CN');
    expect(t('box.title')).toBe('E-Hentai 下载器');
  });

  it('does not interpolate when params are omitted', () => {
    expect(t('settings.template.gid')).toBe('<code>{gid}</code> 画廊 GID');
    expect(t('box.range.placeholder')).toBe('例如 -10,!8,12,14-20,!15-17,30-40/2,50-60/3,70-');
  });
});

describe('main.js UI text', () => {
  it('contains no hardcoded Chinese characters', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/main.js'), 'utf8');
    const matches = source.match(/[\u4e00-\u9fff]+/g) || [];
    expect(matches).toEqual([]);
  });
});
