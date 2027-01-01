import { describe, it, expect, afterEach } from 'vitest';
import { renderCurrentTab, renderPageList, renderOptions, renderCurrentPages, renderChips } from '../src/ui/panel-current.js';
import { renderListingTab } from '../src/ui/panel-listing.js';
import { renderListTab, renderListItems, renderListFooter, renderSplitDetail } from '../src/ui/panel-list.js';
import { renderLogSection } from '../src/ui/panel-log.js';
import { setLanguage } from '../src/i18n/index.js';

function toDom(html) {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div;
}

function baseCtx(overrides = {}) {
  return {
    scenario: 'gallery',
    gallery: {
      gid: '4435713',
      token: '394ebf9d8b',
      url: 'https://exhentai.org/g/4435713/394ebf9d8b/',
      title: 'Sample Gallery',
      subtitle: '',
      category: 'Doujinshi',
      uploader: 'Temporaling',
      pages: 15,
      thumb: '',
    },
    currentItem: null,
    currentPages: { loading: false, error: '', pages: [] },
    currentPageWindow: 150,
    currentProgress: null,
    currentResult: null,
    currentStatusLabel: '',
    options: { range: '', numberImages: false, fileName: '', dirName: '' },
    optionsOutputName: '4435713_394ebf9d8b/Sample Gallery.zip',
    limits: { cur: 1200, total: 5000, available: 3800, suspended: false, ipBanned: false, loading: false },
    cost: { cost: 12, normalCost: 12, leastCost: 15, gp: 3, isUsingGP: false, isUsingOriginal: true },
    isPeak: false,
    warnings: [],
    pauseActions: null,
    retryCount: 3,
    filesOpen: true,
    listing: [],
    listingAdded: 0,
    listingCosts: {},
    queue: [],
    queueByGid: {},
    activeId: null,
    queuePaused: false,
    activeProgress: null,
    itemCosts: {},
    itemOutputs: {},
    splitItem: null,
    splitPages: null,
    splitTotal: 0,
    splitSelected: [],
    expandedItemId: null,
    listingSplitMode: false,
    listingSplitSelectedGid: null,
    expandedListingGid: null,
    splitRangeDraft: '',
    splitRangeError: '',
    splitPageWindow: 150,
    confirmClearAll: false,
    addConfirmGid: null,
    ...overrides,
  };
}

afterEach(() => {
  setLanguage('zh-CN');
});

describe('detail page list keys', () => {
  it('tags current gallery and split detail lists with their loader keys', () => {
    const pages = [{ index: 1, name: '001.jpg', thumb: '' }];
    const current = toDom(renderCurrentPages(baseCtx({
      currentPagesKey: 'current:4435713',
      currentPages: { loading: false, error: '', pages },
    })));
    expect(current.querySelector('.ehD-current-pages').getAttribute('data-page-list-key')).toBe('current:4435713');
    const queue = [{
      id: '4435713_394ebf9d8b',
      gid: '4435713',
      title: 'Sample',
      pages: 1,
      totalPages: 1,
      options: { range: '', excludedPages: [] },
    }];
    const split = toDom(renderSplitDetail(baseCtx({
      splitItem: queue[0],
      splitPages: { loading: false, error: '', pages },
      splitTotal: 1,
    })));
    expect(split.querySelector('.ehD-split-detail').getAttribute('data-page-list-key')).toBe(queue[0].id);
  });
});

describe('panel-current', () => {
  it('renders the empty state when no gallery is detected', () => {
    const dom = toDom(renderCurrentTab(baseCtx({ gallery: null })));
    expect(dom.querySelector('.ehD-empty h3').textContent).toBe('当前页面没有可添加的画廊');
    expect(dom.querySelector('.ehD-empty p').textContent).toContain('打开画廊页或列表页');
  });

  it('renders the peak chip and keeps the estimated cost inline in the gallery meta', () => {
    const dom = toDom(renderChips(baseCtx({ isPeak: true })));
    const chips = Array.from(dom.querySelectorAll('.ehD-chip')).map((chip) => chip.textContent);
    expect(chips).toEqual(['高峰时段']);
    expect(dom.querySelector('.ehD-chip--warn')).not.toBeNull();
    const tab = toDom(renderCurrentTab(baseCtx({ isPeak: true })));
    expect(tab.querySelector('.ehD-gallery-meta').textContent).toBe('Doujinshi · 15 页 · 预计成本: 12');
    expect(tab.querySelector('.ehD-gallery-meta .ehD-meta-cost').getAttribute('title')).toContain('预计成本：自 2019 年 8 月起');
  });

  it('uses Image Limits wording for the inline GP cost and tooltip', () => {
    const dom = toDom(renderCurrentTab(baseCtx({ cost: { cost: '35 + 243 GP', normalCost: 35, leastCost: 35, gp: 243, isUsingGP: true, isUsingOriginal: true } })));
    const cost = dom.querySelector('.ehD-gallery-meta .ehD-meta-cost');
    expect(cost.textContent).toBe('预计成本: 35 Image Limits + 243 GP');
    expect(cost.getAttribute('title')).toBe('预计成本：35 Image Limits (图片浏览额度) + 243 GP (Gallery Points，下载原图所需)');
    const plain = toDom(renderCurrentTab(baseCtx()));
    const plainCost = plain.querySelector('.ehD-gallery-meta .ehD-meta-cost');
    expect(plainCost.textContent).toBe('预计成本: 12');
    expect(plainCost.getAttribute('title')).toContain('若浏览额度不足，则消耗 15 Image Limits + 3 GP');
  });

  it('shows the filtered page count inline in the current gallery meta', () => {
    const dom = toDom(renderCurrentTab(baseCtx({
      gallery: { gid: '4439364', token: '653e9d6472', url: 'https://e-hentai.org/g/4439364/653e9d6472/', title: 'Sample', category: 'Doujinshi', uploader: '', pages: 27, thumb: '' },
      options: { range: '7-20', numberImages: false, fileName: '', dirName: '' },
      selectedPages: 14,
      cost: { cost: 14, normalCost: 14, leastCost: 14, gp: 0, isUsingGP: false, isUsingOriginal: true },
    })));
    expect(dom.querySelector('.ehD-gallery-meta').textContent).toBe('Doujinshi · 27 页 · 筛选14页 · 预计成本: 14');
    const unfiltered = toDom(renderCurrentTab(baseCtx({
      gallery: { gid: '4439364', token: '653e9d6472', url: 'https://e-hentai.org/g/4439364/653e9d6472/', title: 'Sample', category: 'Doujinshi', uploader: '', pages: 27, thumb: '' },
      selectedPages: 27,
      cost: { cost: 27, normalCost: 27, leastCost: 27, gp: 0, isUsingGP: false, isUsingOriginal: true },
    })));
    expect(unfiltered.querySelector('.ehD-gallery-meta').textContent).toBe('Doujinshi · 27 页 · 预计成本: 27');
  });

  it('omits quota chips for suspended, banned and loading limits', () => {
    for (const limits of [{ suspended: true }, { ipBanned: true }, { loading: true }]) {
      const dom = toDom(renderCurrentTab(baseCtx({ limits })));
      expect(dom.textContent).not.toContain('额度');
      expect(dom.querySelector('.ehD-gallery-meta .ehD-meta-cost').textContent).toBe('预计成本: 12');
      expect(dom.querySelector('.ehD-chip--danger')).toBeNull();
    }
  });

  it('omits missing category/uploader fields without dangling separators', () => {
    const dom = toDom(renderCurrentTab(baseCtx({
      gallery: { gid: '1', token: 'aaaaaaaaaa', url: 'https://e-hentai.org/g/1/aaaaaaaaaa/', title: 'A', category: '', uploader: '', pages: 1, thumb: '' },
    })));
    expect(dom.querySelector('.ehD-gallery-meta').textContent).toBe('1 页 · 预计成本: 12');
  });

  it('renders warnings as inline notes', () => {
    const dom = toDom(renderCurrentTab(baseCtx({
      warnings: [
        { tone: 'warn', text: 'Peak warning' },
        { tone: 'danger', text: 'Suspended warning' },
        { tone: 'accent', text: 'Torrent note' },
      ],
    })));
    expect(dom.querySelectorAll('.ehD-inline-note').length).toBe(3);
    expect(dom.querySelector('.ehD-inline-note--warn').textContent).toContain('Peak warning');
    expect(dom.querySelector('.ehD-inline-note--danger').textContent).toContain('Suspended warning');
  });

  it('renders the collect/start actions and in-list note', () => {
    const dom = toDom(renderCurrentTab(baseCtx()));
    expect(dom.querySelector('[data-action="collect-current"]').textContent).toContain('加入清单');
    expect(dom.querySelector('[data-action="start-current"]').textContent).toContain('下载压缩包');
    expect(dom.querySelector('.ehD-inline-note')).toBeNull();

    const inList = toDom(renderCurrentTab(baseCtx({
      currentItem: { id: '4435713_394ebf9d8b', gid: '4435713', status: 'queued', title: 'Sample Gallery', pages: 15 },
      currentStatusLabel: '等待中',
    })));
    const inListBtn = inList.querySelector('[data-action="collect-current"]');
    expect(inListBtn.getAttribute('aria-pressed')).toBe('true');
    expect(inListBtn.getAttribute('data-add-state')).toBe('added');
    expect(inListBtn.textContent).toContain('已加入清单');
    expect(inListBtn.innerHTML).toContain('M12 3v12');
    expect(inList.querySelector('.ehD-inline-note').textContent).toContain('已在清单中 · 等待中');
  });

  it('renders the collect button in three states for not added, added and downloaded', () => {
    const none = toDom(renderCurrentTab(baseCtx()));
    const noneBtn = none.querySelector('[data-action="collect-current"]');
    expect(noneBtn.getAttribute('data-add-state')).toBe('none');
    expect(noneBtn.getAttribute('aria-pressed')).toBeNull();
    expect(noneBtn.textContent).toBe('加入清单');
    expect(noneBtn.innerHTML).toContain('M12 5v14M5 12h14');

    const added = toDom(renderCurrentTab(baseCtx({
      currentItem: { id: 'a', gid: '4435713', status: 'queued', title: 'Sample Gallery', pages: 15 },
    })));
    const addedBtn = added.querySelector('[data-action="collect-current"]');
    expect(addedBtn.getAttribute('data-add-state')).toBe('added');
    expect(addedBtn.getAttribute('aria-pressed')).toBe('true');
    expect(addedBtn.textContent).toBe('已加入清单');
    expect(addedBtn.innerHTML).toContain('M12 3v12');
    expect(addedBtn.innerHTML).not.toContain('m5 12 5 5L20 7');

    for (const status of ['downloading', 'paused', 'failed']) {
      const dom = toDom(renderCurrentTab(baseCtx({
        currentItem: { id: 'a', gid: '4435713', status, progress: 20, downloaded: 3, failed: status === 'failed' ? 1 : 0, totalPages: 15, title: 'Sample Gallery', pages: 15 },
        currentProgress: status === 'downloading' ? { percent: 20, done: 3, failed: 0, total: 15, activity: { kind: 'downloading' } } : null,
        currentResult: status === 'failed' ? { failed: 1, done: 3, pages: 15 } : null,
      })));
      const btn = dom.querySelector('[data-action="collect-current"]');
      expect(btn, status).not.toBeNull();
      expect(btn.getAttribute('data-add-state'), status).toBe('added');
      expect(btn.getAttribute('aria-pressed'), status).toBe('true');
      expect(btn.textContent, status).toBe('已加入清单');
      expect(btn.innerHTML, status).toContain('M12 3v12');
    }

    const done = toDom(renderCurrentTab(baseCtx({
      currentItem: { id: 'a', gid: '4435713', status: 'done', progress: 100, downloaded: 15, totalPages: 15, sizeMB: 2.5, startedAt: 1000, finishedAt: 4000, title: 'Sample Gallery', pages: 15 },
      currentResult: { durationMs: 3000, pages: 15, sizeMB: 2.5 },
    })));
    const doneBtn = done.querySelector('[data-action="collect-current"]');
    expect(doneBtn).not.toBeNull();
    expect(doneBtn.getAttribute('data-add-state')).toBe('done');
    expect(doneBtn.getAttribute('aria-pressed')).toBe('true');
    expect(doneBtn.textContent).toBe('已下载');
    expect(doneBtn.innerHTML).toContain('m5 12 5 5L20 7');
    expect(doneBtn.innerHTML).not.toContain('M12 3v12');
    expect(done.querySelector('.ehD-task-well .ehD-state-pill--success').textContent).toBe('已完成');
  });

  it('renders the remove-confirm state on the collect button across idle, task and result views', () => {
    const statuses = [
      { status: 'queued' },
      { status: 'downloading', progress: 20, downloaded: 3, totalPages: 15, currentProgress: { percent: 20, done: 3, failed: 0, total: 15, activity: { kind: 'downloading' } } },
      { status: 'paused', progress: 20, downloaded: 3, totalPages: 15 },
      { status: 'done', progress: 100, downloaded: 15, totalPages: 15, sizeMB: 2.5, startedAt: 1000, finishedAt: 4000, currentResult: { durationMs: 3000, pages: 15, sizeMB: 2.5 } },
      { status: 'failed', progress: 40, downloaded: 3, failed: 2, totalPages: 15, currentResult: { failed: 2, done: 3, pages: 15 } },
    ];
    for (const entry of statuses) {
      const dom = toDom(renderCurrentTab(baseCtx({
        currentItem: { id: 'a', gid: '4435713', title: 'Sample Gallery', pages: 15, ...entry },
        currentProgress: entry.currentProgress || null,
        currentResult: entry.currentResult || null,
        addConfirmGid: '4435713',
      })));
      const btn = dom.querySelector('[data-action="collect-current"]');
      expect(btn, entry.status).not.toBeNull();
      expect(btn.getAttribute('data-add-state'), entry.status).toBe('confirm');
      expect(btn.getAttribute('aria-pressed'), entry.status).toBe('true');
      expect(btn.getAttribute('aria-label'), entry.status).toBe('确认移除？');
      expect(btn.getAttribute('title'), entry.status).toBe('确认移除？');
      expect(btn.textContent, entry.status).toBe('确认移除？');
      expect(btn.innerHTML, entry.status).toContain('M3.2 6.3h10.6');
      expect(btn.innerHTML, entry.status).toContain('M15.9 5.4');
      expect(btn.innerHTML, entry.status).not.toContain('M12 5v14M5 12h14');
      expect(btn.innerHTML, entry.status).not.toContain('m5 12 5 5L20 7');
    }

    const otherGid = toDom(renderCurrentTab(baseCtx({
      currentItem: { id: 'a', gid: '4435713', status: 'done', title: 'Sample Gallery', pages: 15 },
      addConfirmGid: '9999999',
    })));
    const otherBtn = otherGid.querySelector('[data-action="collect-current"]');
    expect(otherBtn.getAttribute('data-add-state')).toBe('done');
    expect(otherBtn.textContent).toBe('已下载');

    const none = toDom(renderCurrentTab(baseCtx({ addConfirmGid: '4435713' })));
    const noneBtn = none.querySelector('[data-action="collect-current"]');
    expect(noneBtn.getAttribute('data-add-state')).toBe('none');
    expect(noneBtn.getAttribute('aria-pressed')).toBeNull();
    expect(noneBtn.textContent).toBe('加入清单');

    setLanguage('en');
    const english = toDom(renderCurrentTab(baseCtx({
      currentItem: { id: 'a', gid: '4435713', status: 'queued', title: 'Sample Gallery', pages: 15 },
      addConfirmGid: '4435713',
    })));
    expect(english.querySelector('[data-action="collect-current"]').textContent).toBe('Confirm remove?');
  });

  it('renders options with range only; numbering and file/folder fields live in settings', () => {
    const dom = toDom(renderOptions(baseCtx({
      options: { range: '2-3', numberImages: true, fileName: 'my-{title}', dirName: 'dir-{gid}' },
    })));
    expect(dom.querySelector('#ehd-range').value).toBe('2-3');
    expect(dom.querySelector('#ehd-number')).toBeNull();
    expect(dom.querySelector('#ehd-filename')).toBeNull();
    expect(dom.querySelector('#ehd-dirname')).toBeNull();
    expect(dom.querySelector('.ehD-disclosure')).toBeNull();
    expect(dom.querySelector('.ehD-token-list')).toBeNull();
    const infoBtn = dom.querySelector('.ehD-info-btn');
    expect(infoBtn.getAttribute('data-action')).toBe('toggle-info');
    expect(infoBtn.getAttribute('data-info')).toBe('range');
    expect(infoBtn.hasAttribute('title')).toBe(false);
    expect(infoBtn.getAttribute('aria-expanded')).toBe('false');
    expect(infoBtn.getAttribute('aria-controls')).toBe('ehd-range-help');
    expect(infoBtn.getAttribute('aria-label')).toBe('按页码范围下载，多个范围用逗号分隔；! 开头表示排除；30-40/2 表示步长；70- 表示到最后一页');
    const popover = dom.querySelector('#ehd-range-help');
    expect(popover.getAttribute('role')).toBe('note');
    expect(popover.hasAttribute('hidden')).toBe(true);
    expect(popover.textContent).toContain('按页码范围下载，多个范围用逗号 (,) 分隔');
    expect(popover.textContent).toContain('30-40/2');
    expect(popover.textContent.split('\n').length).toBeGreaterThan(10);
    expect(popover.textContent).not.toContain('&#13;');
  });

  it('shows the range help popover when the info button is toggled open', () => {
    const dom = toDom(renderOptions(baseCtx({ infoOpen: 'range' })));
    const infoBtn = dom.querySelector('.ehD-info-btn');
    expect(infoBtn.getAttribute('aria-expanded')).toBe('true');
    const popover = dom.querySelector('#ehd-range-help');
    expect(popover.hasAttribute('hidden')).toBe(false);
    expect(popover.textContent).toContain('1-10,!1-8/2,!4,5');
    const other = toDom(renderOptions(baseCtx({ infoOpen: 'other' })));
    expect(other.querySelector('#ehd-range-help').hasAttribute('hidden')).toBe(true);
    expect(other.querySelector('.ehD-info-btn').getAttribute('aria-expanded')).toBe('false');
  });

  it('renders the current gallery page list with thumbnails, placeholders and viewer buttons', () => {
    const pages = [
      { index: 1, name: 'pageTitle_sketch.png', thumb: 'https://ehgt.org/w/sprite.webp', sprite: { x: 0, y: 0, w: 189, h: 300 } },
      { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/t/2.jpg' },
    ];
    const dom = toDom(renderCurrentPages(baseCtx({
      gallery: { ...baseCtx().gallery, pages: 25 },
      currentPages: { loading: false, error: '', pages },
    })));
    expect(dom.querySelector('.ehD-current-pages-head').textContent).toContain('图片列表');
    expect(dom.querySelector('.ehD-current-pages-head').textContent).toContain('25 页');
    expect(dom.querySelectorAll('.ehD-current-page').length).toBe(25);
    const first = dom.querySelector('[data-current-page="1"]');
    expect(first.querySelector('.ehD-split-thumb').className).toContain('ehD-cover--sprite');
    expect(first.querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('background-image:url("https://ehgt.org/w/sprite.webp")');
    expect(first.querySelector('[data-action="open-page-viewer"]').getAttribute('data-page')).toBe('1');
    expect(first.querySelector('.ehD-split-page-name').textContent).toBe('pageTitle_sketch.png');
    const second = dom.querySelector('[data-current-page="2"]');
    expect(second.querySelector('.ehD-split-thumb img').getAttribute('src')).toBe('https://ehgt.org/t/2.jpg');
    expect(second.querySelector('[data-action="open-page-viewer"]').getAttribute('data-page')).toBe('2');
    const placeholder = dom.querySelector('[data-current-page="3"]');
    expect(placeholder.querySelector('.ehD-split-thumb-btn')).toBeNull();
    expect(placeholder.querySelector('.ehD-split-page-name').textContent).toBe('#03');
  });

  it('renders current gallery page list loading, error, retry and show-more states', () => {
    const loading = toDom(renderCurrentPages(baseCtx({ currentPages: { loading: true, error: '', pages: [] } })));
    expect(loading.textContent).toContain('正在读取画廊页面');
    const error = toDom(renderCurrentPages(baseCtx({ currentPages: { loading: false, error: 'network', pages: [] } })));
    expect(error.textContent).toContain('无法读取画廊页面：network');
    expect(error.querySelector('[data-action="current-pages-retry"]')).not.toBeNull();
    const empty = toDom(renderCurrentPages(baseCtx({ gallery: { ...baseCtx().gallery, pages: 0 }, currentPages: { loading: false, error: '', pages: [] } })));
    expect(empty.textContent).toContain('没有可显示的图片');

    const pages = Array.from({ length: 200 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: `https://ehgt.org/t/${i + 1}.jpg` }));
    const many = toDom(renderCurrentPages(baseCtx({ gallery: { ...baseCtx().gallery, pages: 200 }, currentPages: { loading: false, error: '', pages } })));
    expect(many.querySelectorAll('.ehD-current-page').length).toBe(150);
    expect(many.querySelector('[data-action="current-more"]').textContent).toContain('还有 50 页');

    const partial = toDom(renderCurrentPages(baseCtx({
      gallery: { ...baseCtx().gallery, pages: 25 },
      currentPages: { loading: true, error: '', pages: [{ index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' }] },
    })));
    expect(partial.querySelectorAll('.ehD-current-page').length).toBe(25);
    expect(partial.querySelector('.ehD-split-note').textContent).toContain('正在读取画廊页面');
  });

  it('renders sprite covers with scaled background-position thumbnails', () => {
    const dom = toDom(renderCurrentTab(baseCtx({
      gallery: {
        gid: '4436003',
        token: '222b534d34',
        url: 'https://e-hentai.org/g/4436003/222b534d34/',
        title: 'Sprite Cover Gallery',
        category: 'Doujinshi',
        uploader: 'FireStickX',
        pages: 6,
        thumb: 'https://ehgt.org/w/02/909/83100-vecs82f6.webp',
        thumbSprite: { x: 0, y: 0, w: 236, h: 375 },
      },
    })));
    const cover = dom.querySelector('.ehD-cover--sprite');
    expect(cover).not.toBeNull();
    const inner = cover.querySelector('.ehD-sprite-inner');
    expect(inner).not.toBeNull();
    const style = inner.getAttribute('style');
    expect(style).toContain('background-image:url("https://ehgt.org/w/02/909/83100-vecs82f6.webp")');
    expect(style).toContain('background-position:-0px -0px');
    expect(style).toContain('width:236px;height:375px');
    expect(style).toContain('transform:scale(0.2034)');
  });

  it('renders the task well with pause actions and page statuses', () => {
    const pageStates = [
      { state: 'done', progress: 1, name: '001.jpg', realIndex: 1 },
      { state: 'downloading', progress: 0.5, name: '002.jpg', realIndex: 2 },
      { state: 'retrying', progress: 0.3, name: '003.jpg', realIndex: 3, retry: 1 },
      { state: 'failed', progress: 0, name: '004.jpg', realIndex: 4, error: '失败！(网络错误)' },
      { state: 'waiting', progress: 0, name: '005.jpg', realIndex: 5 },
    ];
    const item = { id: 'a', gid: '4435713', status: 'paused', progress: 20, downloaded: 1, failed: 1, totalPages: 5 };
    const dom = toDom(renderCurrentTab(baseCtx({
      currentItem: item,
      currentProgress: { done: 1, failed: 1, total: 5, percent: 20, speed: '1.8 MB/s', sizeMB: 12.3, pageStates, activity: { kind: 'paused' } },
      pauseActions: { resetLink: 'https://e-hentai.org/home.php', message: 'Quota exceeded', onContinue: () => {}, onCancel: () => {} },
    })));
    expect(dom.querySelector('.ehD-state-pill--paused').textContent).toBe('已暂停 20%');
    expect(dom.querySelector('.ehD-pause-button').textContent).toContain('继续');
    expect(dom.querySelector('.ehD-progress-track--paused')).not.toBeNull();
    expect(dom.querySelector('.ehD-task-note--warn').textContent).toContain('已暂停，点击「继续」恢复下载');
    const statuses = Array.from(dom.querySelectorAll('.ehD-page-status')).map((el) => el.textContent);
    expect(statuses).toEqual(['成功！', '下载中…', '重试中 (1/3)…', '失败！(网络错误)', '等待中…']);
    expect(dom.querySelectorAll('.ehD-page-abort').length).toBe(2);
    expect(dom.querySelectorAll('.ehD-page-retry').length).toBe(1);
    expect(dom.querySelector('.ehD-inline-note--stack').textContent).toContain('Quota exceeded');
    expect(dom.querySelector('[data-action="pause-continue"]')).not.toBeNull();
    expect(dom.querySelector('[data-action="pause-cancel"]')).not.toBeNull();
    expect(dom.querySelector('.ehD-inline-note a[href="https://e-hentai.org/home.php"]').textContent).toBe('重置额度');
  });

  it('renders state-aware page row actions: abort while active, retry when failed, none when done or waiting', () => {
    const pageStates = [
      { state: 'done', progress: 1, name: '001.jpg', realIndex: 1 },
      { state: 'downloading', progress: 0.5, name: '002.jpg', realIndex: 2 },
      { state: 'retrying', progress: 0.3, name: '003.jpg', realIndex: 3, retry: 1 },
      { state: 'failed', progress: 0, name: '004.jpg', realIndex: 4, error: '失败！(用户中止)' },
      { state: 'waiting', progress: 0, name: '005.jpg', realIndex: 5 },
    ];
    const dom = toDom(renderPageList(baseCtx({ currentProgress: { pageStates } })));
    const rows = Array.from(dom.querySelectorAll('.ehD-page-row'));
    expect(rows.length).toBe(5);
    expect(rows[0].querySelector('button')).toBeNull();
    expect(rows[0].querySelector('.ehD-page-abort, .ehD-page-retry')).toBeNull();
    expect(rows[1].querySelector('[data-action="abort-page"]').textContent).toBe('强制中止');
    expect(rows[1].querySelector('[data-action="abort-page"]').getAttribute('data-page')).toBe('1');
    expect(rows[1].querySelector('.ehD-page-retry')).toBeNull();
    expect(rows[2].querySelector('[data-action="abort-page"]').textContent).toBe('强制中止');
    expect(rows[2].querySelector('[data-action="retry-page"]')).toBeNull();
    expect(rows[3].querySelector('[data-action="retry-page"]').textContent).toBe('继续下载');
    expect(rows[3].querySelector('[data-action="retry-page"]').getAttribute('data-page')).toBe('3');
    expect(rows[3].querySelector('.ehD-page-retry').className).toBe('ehD-page-retry');
    expect(rows[3].querySelector('[data-action="abort-page"]')).toBeNull();
    expect(rows[4].querySelector('button')).toBeNull();
    expect(rows[4].querySelector('.ehD-page-abort, .ehD-page-retry')).toBeNull();
    expect(dom.querySelectorAll('.ehD-page-abort').length).toBe(2);
    expect(dom.querySelectorAll('.ehD-page-retry').length).toBe(1);

    setLanguage('en');
    const enDom = toDom(renderPageList(baseCtx({ currentProgress: { pageStates } })));
    const enRows = Array.from(enDom.querySelectorAll('.ehD-page-row'));
    expect(enRows[1].querySelector('[data-action="abort-page"]').textContent).toBe('Force abort');
    expect(enRows[3].querySelector('[data-action="retry-page"]').textContent).toBe('Resume');
  });

  it('renders the result well for done and failed items with singular/plural summaries', () => {
    setLanguage('en');
    const done = toDom(renderCurrentTab(baseCtx({
      currentItem: { id: 'a', gid: '4435713', status: 'done', progress: 100, downloaded: 1, totalPages: 1, sizeMB: 2.5, startedAt: 1000, finishedAt: 4000 },
      currentResult: { durationMs: 3000, pages: 1, sizeMB: 2.5 },
    })));
    expect(done.querySelector('.ehD-state-pill--success').textContent).toBe('Completed');
    expect(done.querySelector('.ehD-task-note--success').textContent).toBe('1 page · 2.5 MB · 3s');
    expect(done.querySelector('[data-action="redownload-current"]').textContent).toContain('Download again');

    const failed = toDom(renderCurrentTab(baseCtx({
      currentItem: { id: 'a', gid: '4435713', status: 'failed', progress: 0, downloaded: 0, failed: 1, totalPages: 1 },
      currentResult: { failed: 1, done: 0, pages: 1 },
    })));
    expect(failed.querySelector('.ehD-state-pill--danger').textContent).toBe('Failed');
    expect(failed.querySelector('.ehD-task-note--danger').textContent).toBe('1 page failed, 0 downloaded');
    expect(failed.querySelector('[data-action="retry-current"]').textContent).toContain('Retry failed pages');
  });

  it('windows long page lists and keeps real page indices for ranges', () => {
    const pages = [];
    for (let i = 0; i < 12345; i++) pages.push({ state: i < 9 ? 'done' : 'waiting', progress: 0, name: `${i + 1}.jpg`, realIndex: i + 1 });
    const dom = toDom(renderPageList(baseCtx({ currentProgress: { pageStates: pages } })));
    expect(dom.querySelectorAll('.ehD-page-row').length).toBe(40);
    const notes = Array.from(dom.querySelectorAll('.ehD-page-list-note')).map((n) => n.textContent);
    expect(notes[0]).toContain('前面还有 6 页');
    expect(notes[1]).toContain('后面还有 12,299 页');

    const ranged = toDom(renderPageList(baseCtx({
      currentProgress: { pageStates: [
        { state: 'waiting', progress: 0, name: '', realIndex: 2 },
        { state: 'waiting', progress: 0, name: '', realIndex: 3 },
      ] },
    })));
    expect(Array.from(ranged.querySelectorAll('.ehD-page-idx')).map((el) => el.textContent)).toEqual(['#02', '#03']);
  });
});

describe('panel-listing', () => {
  const listing = [
    { gid: '4435713', token: '394ebf9d8b', url: 'https://exhentai.org/g/4435713/394ebf9d8b/', title: 'First', pages: 15, category: 'Doujinshi', uploader: 'u', thumb: 'https://ehgt.org/t/1.jpg' },
    { gid: '4435725', token: 'a529d7c71d', url: 'https://exhentai.org/g/4435725/a529d7c71d/', title: 'Second', pages: 135, category: 'Misc', uploader: 'v', thumb: '' },
  ];

  it('renders the empty state when no galleries are detected', () => {
    const dom = toDom(renderListingTab(baseCtx({ scenario: 'listing', listing: [] })));
    expect(dom.querySelector('.ehD-empty h3').textContent).toBe('当前页面没有可添加的画廊');
  });

  it('omits quota from the detected summary and shows per-gallery cost in each meta', () => {
    const dom = toDom(renderListingTab(baseCtx({
      scenario: 'listing',
      listing,
      listingAdded: 1,
      queueByGid: { 4435713: { id: '4435713_394ebf9d8b' } },
      listingCosts: { 4435713: { cost: 123 }, 4435725: { cost: 456 } },
    })));
    const helper = dom.querySelector('.ehD-list-head .ehD-helper').textContent;
    expect(helper).toBe('检测到 2 个画廊 · 已加入 1 个');
    expect(helper).not.toContain('总额度');
    expect(helper).not.toContain('可用额度');
    const metas = Array.from(dom.querySelectorAll('.ehD-pick-meta')).map((el) => el.textContent);
    expect(metas[0]).toBe('Doujinshi · 15 页 · 预计成本: 123');
    expect(metas[1]).toBe('Misc · 135 页 · 预计成本: 456');
    expect(dom.querySelectorAll('.ehD-add-toggle')[0].getAttribute('aria-pressed')).toBe('true');
    expect(dom.querySelectorAll('.ehD-add-toggle')[1].getAttribute('aria-pressed')).toBe('false');
    expect(dom.querySelector('[data-action="add-all"]').disabled).toBe(false);
  });

  it('renders listing add toggles in three states synced to queue status', () => {
    const dom = toDom(renderListingTab(baseCtx({
      scenario: 'listing',
      listing,
      listingAdded: 2,
      queueByGid: {
        4435713: { id: '4435713_394ebf9d8b', gid: '4435713', status: 'downloading' },
        4435725: { id: '4435725_a529d7c71d', gid: '4435725', status: 'done' },
      },
    })));
    const toggles = dom.querySelectorAll('.ehD-add-toggle');
    expect(toggles[0].getAttribute('data-add-state')).toBe('added');
    expect(toggles[0].getAttribute('aria-pressed')).toBe('true');
    expect(toggles[0].getAttribute('aria-label')).toBe('已加入清单');
    expect(toggles[0].getAttribute('title')).toBe('已加入清单');
    expect(toggles[0].innerHTML).toContain('M12 3v12');
    expect(toggles[1].getAttribute('data-add-state')).toBe('done');
    expect(toggles[1].getAttribute('aria-pressed')).toBe('true');
    expect(toggles[1].getAttribute('aria-label')).toBe('已下载');
    expect(toggles[1].getAttribute('title')).toBe('已下载');
    expect(toggles[1].innerHTML).toContain('m5 12 5 5L20 7');

    const none = toDom(renderListingTab(baseCtx({ scenario: 'listing', listing })));
    const noneToggle = none.querySelector('.ehD-add-toggle');
    expect(noneToggle.getAttribute('data-add-state')).toBe('none');
    expect(noneToggle.getAttribute('aria-pressed')).toBe('false');
    expect(noneToggle.getAttribute('aria-label')).toBe('加入清单');
    expect(noneToggle.getAttribute('title')).toBe('加入清单');
    expect(noneToggle.innerHTML).toContain('M12 5v14M5 12h14');
  });

  it('renders the remove-confirm state on listing add toggles for the confirmed gid only', () => {
    const dom = toDom(renderListingTab(baseCtx({
      scenario: 'listing',
      listing,
      listingAdded: 2,
      queueByGid: {
        4435713: { id: '4435713_394ebf9d8b', gid: '4435713', status: 'queued' },
        4435725: { id: '4435725_a529d7c71d', gid: '4435725', status: 'done' },
      },
      addConfirmGid: '4435713',
    })));
    const toggles = dom.querySelectorAll('.ehD-add-toggle');
    expect(toggles[0].getAttribute('data-add-state')).toBe('confirm');
    expect(toggles[0].getAttribute('aria-pressed')).toBe('true');
    expect(toggles[0].getAttribute('aria-label')).toBe('确认移除？');
    expect(toggles[0].getAttribute('title')).toBe('确认移除？');
    expect(toggles[0].innerHTML).toContain('M3.2 6.3h10.6');
    expect(toggles[0].innerHTML).toContain('M15.9 5.4');
    expect(toggles[1].getAttribute('data-add-state')).toBe('done');
    expect(toggles[1].getAttribute('aria-label')).toBe('已下载');

    const doneConfirm = toDom(renderListingTab(baseCtx({
      scenario: 'listing',
      listing,
      listingAdded: 1,
      queueByGid: { 4435725: { id: '4435725_a529d7c71d', gid: '4435725', status: 'done' } },
      addConfirmGid: '4435725',
    })));
    const doneToggle = doneConfirm.querySelectorAll('.ehD-add-toggle')[1];
    expect(doneToggle.getAttribute('data-add-state')).toBe('confirm');
    expect(doneToggle.getAttribute('aria-label')).toBe('确认移除？');
    expect(doneToggle.innerHTML).toContain('M3.2 6.3h10.6');
    const noneToggle = doneConfirm.querySelectorAll('.ehD-add-toggle')[0];
    expect(noneToggle.getAttribute('data-add-state')).toBe('none');
    expect(noneToggle.getAttribute('aria-label')).toBe('加入清单');

    setLanguage('en');
    const english = toDom(renderListingTab(baseCtx({
      scenario: 'listing',
      listing,
      listingAdded: 1,
      queueByGid: { 4435713: { id: '4435713_394ebf9d8b', gid: '4435713', status: 'queued' } },
      addConfirmGid: '4435713',
    })));
    expect(english.querySelector('.ehD-add-toggle').getAttribute('aria-label')).toBe('Confirm remove?');
  });

  it('clarifies GP cost in listing meta with tooltip', () => {
    const dom = toDom(renderListingTab(baseCtx({
      scenario: 'listing',
      listing,
      listingCosts: { 4435713: { cost: '35 + 243 GP' }, 4435725: { cost: 456 } },
    })));
    const metas = dom.querySelectorAll('.ehD-pick-meta');
    expect(metas[0].textContent).toBe('Doujinshi · 15 页 · 预计成本: 35 Image Limits + 243 GP');
    expect(metas[0].getAttribute('title')).toBe('预计成本：35 Image Limits (图片浏览额度) + 243 GP (Gallery Points，下载原图所需)');
    expect(metas[1].textContent).toBe('Misc · 135 页 · 预计成本: 456');
    expect(metas[1].hasAttribute('title')).toBe(false);
  });

  it('omits per-gallery cost when the listing cost is unknown', () => {
    const dom = toDom(renderListingTab(baseCtx({
      scenario: 'listing',
      listing,
      listingCosts: { 4435713: null, 4435725: { cost: 456 } },
    })));
    const metas = Array.from(dom.querySelectorAll('.ehD-pick-meta')).map((el) => el.textContent);
    expect(metas[0]).toBe('Doujinshi · 15 页');
    expect(metas[1]).toBe('Misc · 135 页 · 预计成本: 456');
  });

  it('disables add-all when every gallery is already in the list', () => {
    const dom = toDom(renderListingTab(baseCtx({
      scenario: 'listing',
      listing,
      listingAdded: 2,
      queueByGid: { 4435713: {}, 4435725: {} },
    })));
    const btn = dom.querySelector('[data-action="add-all"]');
    expect(btn.disabled).toBe(true);
    expect(btn.textContent).toContain('本页已全部加入');
  });

  it('renders an expand toggle and inline detail with thumbnails, range, cost and output', () => {
    const pages = [
      { index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' },
      { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/t/2.jpg' },
    ];
    const splitItem = { ...listing[0], id: 'listing:4435713', totalPages: 15, options: { range: '', excludedPages: [] } };
    const dom = toDom(renderListingTab(baseCtx({
      scenario: 'listing',
      listing,
      expandedListingGid: '4435713',
      splitItem,
      splitPages: { loading: false, error: '', pages },
      splitTotal: 15,
      splitSelected: [1],
      itemCosts: { 'listing:4435713': { cost: 123 } },
      itemOutputs: { 'listing:4435713': { outputName: 'dir/First.zip' } },
    })));
    const items = dom.querySelectorAll('.ehD-pick-item');
    expect(items.length).toBe(2);
    expect(items[0].classList.contains('is-expanded')).toBe(true);
    expect(items[0].querySelector('[data-action="toggle-listing-detail"]').getAttribute('aria-expanded')).toBe('true');
    expect(items[1].querySelector('.ehD-queue-detail-panel')).toBeNull();
    const detail = items[0].querySelector('.ehD-queue-detail-panel .ehD-split-detail');
    expect(detail).not.toBeNull();
    expect(detail.querySelector('[data-split-range]')).not.toBeNull();
    expect(detail.querySelector('[data-action="split-apply-range"]')).not.toBeNull();
    expect(detail.querySelectorAll('.ehD-split-page').length).toBe(15);
    expect(detail.querySelector('[data-split-page="1"] .ehD-split-thumb-btn[data-action="open-page-viewer"]').getAttribute('data-page')).toBe('1');
    expect(detail.querySelector('[data-split-page="2"]').className).toContain('is-excluded');
    expect(detail.querySelector('.ehD-queue-cost')).toBeNull();
    expect(detail.querySelector('.ehD-queue-output').textContent).toContain('dir/First.zip');
    expect(detail.querySelector('.ehD-split-title')).toBeNull();
    expect(detail.querySelector('.ehD-split-head')).toBeNull();
    expect(detail.querySelector('.ehD-split-count')).toBeNull();
  });

  it('renders listing split view with cover nav items and detail pane', () => {
    const pages = [
      { index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' },
      { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/t/2.jpg' },
    ];
    const splitItem = { ...listing[0], id: 'listing:4435713', totalPages: 15, options: { range: '', excludedPages: [] } };
    const dom = toDom(renderListingTab(baseCtx({
      scenario: 'listing',
      listing,
      listingSplitMode: true,
      listingSplitSelectedGid: '4435713',
      splitItem,
      splitPages: { loading: false, error: '', pages },
      splitTotal: 15,
      splitSelected: [1, 2],
      itemCosts: { 'listing:4435713': { cost: 123 } },
      itemOutputs: { 'listing:4435713': { outputName: 'dir/First.zip' } },
    })));
    expect(dom.querySelector('[data-action="toggle-listing-split"]').getAttribute('aria-pressed')).toBe('true');
    expect(dom.querySelector('.ehD-split')).not.toBeNull();
    const navItems = dom.querySelectorAll('.ehD-split-list .ehD-split-item');
    expect(navItems.length).toBe(2);
    expect(navItems[0].classList.contains('is-selected')).toBe(true);
    expect(navItems[0].getAttribute('data-action')).toBe('listing-split-select');
    expect(navItems[0].querySelector('.ehD-split-item-cover img').getAttribute('src')).toBe('https://ehgt.org/t/1.jpg');
    expect(navItems[1].querySelector('.ehD-split-item-cover').children.length).toBe(0);
    expect(dom.querySelector('.ehD-split-detail .ehD-split-title')).toBeNull();
    expect(dom.querySelector('.ehD-split-detail .ehD-split-head')).toBeNull();
    expect(dom.querySelector('.ehD-split-detail .ehD-split-count')).toBeNull();
    expect(dom.querySelectorAll('.ehD-split-detail .ehD-split-page').length).toBe(15);
    expect(dom.querySelector('.ehD-split-detail .ehD-queue-cost')).toBeNull();
    expect(dom.querySelector('.ehD-split-detail .ehD-queue-output').textContent).toContain('dir/First.zip');
  });
});

describe('panel-list', () => {
  const item = (overrides = {}) => ({
    id: '4435713_394ebf9d8b',
    gid: '4435713',
    token: '394ebf9d8b',
    url: 'https://exhentai.org/g/4435713/394ebf9d8b/',
    title: 'Sample Gallery',
    category: 'Doujinshi',
    uploader: 'u',
    pages: 15,
    totalPages: 15,
    thumb: '',
    status: 'queued',
    progress: 0,
    downloaded: 0,
    failed: 0,
    sizeMB: 0,
    speed: '',
    error: '',
    finishedAt: 0,
    options: { range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [] },
    ...overrides,
  });

  it('renders the empty state with the listing or gallery action', () => {
    const listing = toDom(renderListTab(baseCtx({ scenario: 'listing' })));
    expect(listing.querySelector('.ehD-empty h3').textContent).toBe('清单还是空的');
    expect(listing.querySelector('[data-action="add-all"]')).not.toBeNull();
    const gallery = toDom(renderListTab(baseCtx({ scenario: 'gallery' })));
    expect(gallery.querySelector('[data-action="start-current"]')).not.toBeNull();
    expect(renderListFooter(baseCtx())).toBe('');
  });

  it('renders summary without quota, list cost chips, per-item output/cost and actions', () => {
    const queue = [
      item({ status: 'downloading', progress: 66, downloaded: 9, failed: 1, speed: '1.8 MB/s' }),
      item({ id: 'b', gid: '4435725', token: 'a529d7c71d', title: 'Second', status: 'done', progress: 100, downloaded: 15, sizeMB: 86.2, finishedAt: '12:41' }),
      item({ id: 'c', gid: '4435708', token: 'ba28673f98', title: 'Third', status: 'failed', progress: 7, downloaded: 6, failed: 1, pages: 84, totalPages: 84, error: 'network' }),
    ];
    const dom = toDom(renderListTab(baseCtx({
      queue,
      activeId: queue[0].id,
      itemCosts: { [queue[0].id]: { cost: 123 }, [queue[1].id]: { cost: 456 }, [queue[2].id]: { cost: 789 } },
      itemOutputs: {
        [queue[0].id]: { outputName: 'dir/Sample Gallery.zip' },
        [queue[1].id]: { outputName: 'dir/Second.zip' },
        [queue[2].id]: { outputName: 'dir/Third.zip' },
      },
    })));
    const helperEl = dom.querySelector('.ehD-list-head .ehD-helper');
    const helper = helperEl.textContent;
    expect(helper).toBe('3 个画廊 · 共 114 页 预计成本: 912');
    expect(helper).not.toContain('总额度');
    expect(helper).not.toContain('可用额度');
    expect(helperEl.lastElementChild.className).toBe('ehD-chip ehD-chip--accent');
    expect(helperEl.lastElementChild.textContent).toBe('预计成本: 912');
    expect(dom.querySelector('.ehD-list-chips')).toBeNull();
    expect(dom.querySelector('.ehD-chips')).toBeNull();
    const items = dom.querySelectorAll('.ehD-queue-item');
    expect(items[0].className).toContain('is-active');
    expect(items[0].querySelector('.ehD-queue-output')).toBeNull();
    expect(items[0].querySelector('.ehD-queue-meta').textContent).toBe('Doujinshi · 15 页');
    expect(items[0].querySelector('.ehD-queue-cost').textContent).toBe('预计成本: 123');
    expect(items[0].querySelector('.ehD-queue-status').textContent).toBe('下载中 66% Doujinshi · 15 页 · 9/15 页 · 1.8 MB/s · 预计成本: 123');
    expect(items[0].textContent.match(/预计成本/g).length).toBe(1);
    expect(items[0].querySelector('[data-action="toggle-item-detail"]').getAttribute('aria-expanded')).toBe('false');
    expect(items[0].querySelector('[data-action="open-split"]')).not.toBeNull();
    expect(items[0].querySelector('.ehD-state-pill').textContent).toBe('下载中 66%');
    expect(items[0].querySelector('.ehD-queue-detail').textContent).toBe('9/15 页 · 1.8 MB/s');
    expect(items[1].querySelector('.ehD-state-pill').textContent).toBe('失败');
    expect(items[1].querySelector('.ehD-queue-detail').textContent).toBe('网络错误 · 已下载 6/84 页');
    expect(items[1].querySelector('.ehD-queue-detail--danger')).not.toBeNull();
    const donePill = items[2].querySelector('.ehD-state-pill');
    expect(donePill.textContent).toBe('已下载');
    expect(donePill.className).toContain('ehD-state-pill--success');
    expect(donePill.className).toContain('ehD-state-pill--done');
    expect(donePill.innerHTML).toContain('m5 12 5 5L20 7');
    expect(items[2].querySelector('.ehD-queue-detail').textContent).toContain('86.2 MB');
    expect(dom.querySelector('[data-action="pause-all"]')).not.toBeNull();
  });

  it('labels completed queue rows as downloaded in all four languages', () => {
    const queue = [item({ status: 'done', progress: 100, downloaded: 15, sizeMB: 86.2, finishedAt: '12:41' })];
    const expected = { 'zh-CN': '已下载', en: 'Downloaded', ja: 'ダウンロード済み', ko: '다운로드됨' };
    for (const [lang, label] of Object.entries(expected)) {
      setLanguage(lang);
      const dom = toDom(renderListTab(baseCtx({ queue })));
      const pill = dom.querySelector('.ehD-queue-item .ehD-state-pill');
      expect(pill.textContent, lang).toBe(label);
      expect(pill.className, lang).toContain('ehD-state-pill--success');
      expect(pill.className, lang).toContain('ehD-state-pill--done');
      expect(pill.querySelector('.ehD-icon'), lang).not.toBeNull();
    }
    setLanguage('zh-CN');
    const split = toDom(renderListTab(baseCtx({ queue, splitMode: true, splitItem: queue[0] })));
    expect(split.querySelector('.ehD-split-item-meta').textContent).toBe('已下载');
  });

  it('sorts done items after non-done items stably in list and split views', () => {
    const queue = [
      item({ id: 'done-1', gid: '4435701', token: 'aaaaaaaaa1', title: 'Done 1', status: 'done' }),
      item({ id: 'queued-1', gid: '4435702', token: 'aaaaaaaaa2', title: 'Queued 1', status: 'queued' }),
      item({ id: 'done-2', gid: '4435703', token: 'aaaaaaaaa3', title: 'Done 2', status: 'done' }),
      item({ id: 'downloading-1', gid: '4435704', token: 'aaaaaaaaa4', title: 'Downloading 1', status: 'downloading' }),
      item({ id: 'failed-1', gid: '4435705', token: 'aaaaaaaaa5', title: 'Failed 1', status: 'failed' }),
      item({ id: 'paused-1', gid: '4435706', token: 'aaaaaaaaa6', title: 'Paused 1', status: 'paused' }),
    ];
    const originalOrder = queue.map((entry) => entry.id);
    const expected = ['queued-1', 'downloading-1', 'failed-1', 'paused-1', 'done-1', 'done-2'];
    const list = toDom(renderListTab(baseCtx({ queue, activeId: 'downloading-1' })));
    expect(Array.from(list.querySelectorAll('.ehD-queue-item')).map((el) => el.getAttribute('data-item-id'))).toEqual(expected);
    const split = toDom(renderListTab(baseCtx({ queue, splitMode: true, splitItem: queue[1] })));
    expect(Array.from(split.querySelectorAll('.ehD-split-item')).map((el) => el.getAttribute('data-id'))).toEqual(expected);
    expect(queue.map((entry) => entry.id)).toEqual(originalOrder);
  });

  it('renders per-image progress bars for the active queue item with state colors and failed mark', () => {
    const queue = [item({ status: 'downloading', progress: 40, downloaded: 2, failed: 1, totalPages: 5 })];
    const pageStates = [
      { state: 'done', progress: 1, name: '001.jpg', realIndex: 1 },
      { state: 'downloading', progress: 0.5, name: '002.jpg', realIndex: 2 },
      { state: 'retrying', progress: 0.3, name: '003.jpg', realIndex: 3, retry: 1 },
      { state: 'failed', progress: 0, name: '004.jpg', realIndex: 4, error: '失败！(网络错误)' },
      { state: 'waiting', progress: 0, name: '005.jpg', realIndex: 5 },
    ];
    const dom = toDom(renderListTab(baseCtx({
      queue,
      activeId: queue[0].id,
      activeProgress: { done: 1, failed: 1, total: 5, percent: 40, pageStates },
    })));
    const pages = dom.querySelector('.ehD-queue-pages .ehD-page-list--queue');
    expect(pages).not.toBeNull();
    const rows = Array.from(pages.querySelectorAll('.ehD-page-row'));
    expect(rows.length).toBe(5);
    expect(rows.map((row) => row.className)).toEqual([
      'ehD-page-row ehD-page-row--done',
      'ehD-page-row ehD-page-row--downloading',
      'ehD-page-row ehD-page-row--retrying',
      'ehD-page-row ehD-page-row--failed',
      'ehD-page-row ehD-page-row--waiting',
    ]);
    expect(rows[0].querySelector('.ehD-page-track i').getAttribute('style')).toBe('width:100%');
    expect(rows[1].querySelector('.ehD-page-track i').getAttribute('style')).toBe('width:50%');
    expect(rows[2].querySelector('.ehD-page-track i').getAttribute('style')).toBe('width:30%');
    expect(rows[3].querySelector('.ehD-page-track i').getAttribute('style')).toBe('width:100%');
    expect(rows[3].querySelector('.ehD-page-fail-mark').textContent).toBe('!');
    expect(rows[3].querySelector('.ehD-page-pct').textContent).toBe('0%');
    expect(rows[0].querySelector('.ehD-page-fail-mark')).toBeNull();
    expect(rows[2].querySelector('.ehD-page-fail-mark')).toBeNull();
  });

  it('renders per-image progress under each split page row for the active item', () => {
    const queue = [item({ status: 'downloading', progress: 40, downloaded: 2, failed: 1, totalPages: 3 })];
    const pageStates = [
      { state: 'done', progress: 1, name: '001.jpg', realIndex: 1 },
      { state: 'downloading', progress: 0.5, name: '002.jpg', realIndex: 2 },
      { state: 'failed', progress: 0, name: '003.jpg', realIndex: 3, error: '失败！(网络错误)' },
    ];
    const activeProgress = { done: 1, failed: 1, total: 3, percent: 40, pageStates };
    const splitPages = {
      loading: false,
      error: '',
      pages: [
        { index: 1, name: '001.jpg', thumb: '' },
        { index: 2, name: '002.jpg', thumb: '' },
        { index: 3, name: '003.jpg', thumb: '' },
      ],
    };
    const expanded = toDom(renderListTab(baseCtx({
      queue,
      activeId: queue[0].id,
      expandedItemId: queue[0].id,
      splitItem: queue[0],
      splitPages,
      splitTotal: 3,
      activeProgress,
    })));
    expect(expanded.querySelector('.ehD-queue-pages')).toBeNull();
    expect(expanded.querySelector('.ehD-split-progress')).toBeNull();
    const expandedRows = Array.from(expanded.querySelectorAll('.ehD-queue-detail-panel .ehD-split-page'));
    expect(expandedRows.length).toBe(3);
    expect(expandedRows[0].querySelector('.ehD-split-page-progress').className).toContain('ehD-page-row--done');
    expect(expandedRows[0].querySelector('.ehD-page-track i').getAttribute('style')).toBe('width:100%');
    expect(expandedRows[1].querySelector('.ehD-split-page-progress').className).toContain('ehD-page-row--downloading');
    expect(expandedRows[1].querySelector('.ehD-page-track i').getAttribute('style')).toBe('width:50%');
    expect(expandedRows[2].querySelector('.ehD-split-page-progress').className).toContain('ehD-page-row--failed');
    expect(expandedRows[2].querySelector('.ehD-page-track i').getAttribute('style')).toBe('width:100%');
    expect(expandedRows[2].querySelector('.ehD-page-fail-mark').textContent).toBe('!');
    expect(expandedRows[0].querySelector('.ehD-page-fail-mark')).toBeNull();

    const split = toDom(renderListTab(baseCtx({
      queue,
      activeId: queue[0].id,
      splitMode: true,
      splitItem: queue[0],
      splitPages,
      splitTotal: 3,
      activeProgress,
    })));
    expect(split.querySelector('.ehD-split-detail .ehD-split-progress')).toBeNull();
    const splitRows = Array.from(split.querySelectorAll('.ehD-split-detail .ehD-split-page'));
    expect(splitRows.length).toBe(3);
    expect(splitRows[0].querySelector('.ehD-split-page-progress').className).toContain('ehD-page-row--done');
    expect(splitRows[1].querySelector('.ehD-split-page-progress').className).toContain('ehD-page-row--downloading');
    expect(splitRows[2].querySelector('.ehD-split-page-progress').className).toContain('ehD-page-row--failed');
    expect(splitRows[2].querySelector('.ehD-page-fail-mark').textContent).toBe('!');

    const inactive = toDom(renderListTab(baseCtx({
      queue,
      activeId: 'other',
      splitMode: true,
      splitItem: queue[0],
      splitPages,
      splitTotal: 3,
      activeProgress,
    })));
    expect(inactive.querySelectorAll('.ehD-split-page-progress').length).toBe(0);

    const fallback = toDom(renderListTab(baseCtx({
      queue,
      activeId: queue[0].id,
      splitMode: true,
      splitItem: queue[0],
      splitPages: { loading: false, error: '', pages: [] },
      splitTotal: 3,
      activeProgress,
    })));
    const fallbackPages = fallback.querySelector('.ehD-split-detail .ehD-split-progress .ehD-page-list--queue');
    expect(fallbackPages).not.toBeNull();
    expect(fallbackPages.querySelectorAll('.ehD-page-row').length).toBe(3);
  });

  it('renders a collapsible timestamped log section with count, levels and clear button', () => {
    const logs = [
      { id: 1, timestamp: new Date(2026, 11, 28, 9, 5, 7).getTime(), key: 'log.gallery.start', params: { title: 'Sample' }, level: 'info' },
      { id: 2, timestamp: new Date(2026, 11, 28, 9, 5, 8).getTime(), key: 'log.page.failed', params: { page: 2, reason: '网络错误' }, level: 'error' },
      { id: 3, timestamp: new Date(2026, 11, 28, 9, 5, 9).getTime(), key: 'log.page.retry', params: { page: 2, current: 1, max: 3 }, level: 'warn' },
    ];
    const collapsed = toDom(renderLogSection(baseCtx({ logs })));
    const toggle = collapsed.querySelector('.ehD-log-toggle');
    expect(toggle.textContent).toContain('日志');
    expect(collapsed.querySelector('.ehD-log-count').textContent).toBe('3');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    const toggleChildren = Array.from(toggle.children);
    expect(toggleChildren.length).toBe(3);
    expect(toggleChildren[0].tagName).toBe('SPAN');
    expect(toggleChildren[0].className).toBe('ehD-log-count');
    expect(toggleChildren[0].textContent).toBe('3');
    expect(toggleChildren[1].tagName).toBe('SPAN');
    expect(toggleChildren[1].textContent).toBe('日志');
    expect(toggleChildren[2].tagName.toLowerCase()).toBe('svg');
    expect(toggleChildren[2].classList.contains('ehD-log-chevron')).toBe(true);
    expect(toggleChildren[2].querySelector('path').getAttribute('d')).toBe('m6 9 6 6 6-6');
    expect(collapsed.querySelector('.ehD-log-body')).toBeNull();
    expect(collapsed.querySelector('[data-action="clear-logs"]').disabled).toBe(false);

    const open = toDom(renderLogSection(baseCtx({ logs, logOpen: true })));
    const body = open.querySelector('.ehD-log-body');
    expect(body).not.toBeNull();
    expect(body.getAttribute('role')).toBe('log');
    const rows = Array.from(body.querySelectorAll('.ehD-log-row'));
    expect(rows.length).toBe(3);
    expect(rows[0].querySelector('.ehD-log-time').textContent).toBe('09:05:07');
    expect(rows[0].querySelector('.ehD-log-text').textContent).toBe('开始下载：Sample');
    expect(rows[1].className).toContain('ehD-log-row--error');
    expect(rows[1].querySelector('.ehD-log-text').textContent).toBe('第 2 页：网络错误');
    expect(rows[2].className).toContain('ehD-log-row--warn');
    expect(rows[2].querySelector('.ehD-log-text').textContent).toBe('第 2 页重连中 (第 1/3 次)');

    const empty = toDom(renderLogSection(baseCtx({ logs: [], logOpen: true })));
    expect(empty.querySelector('.ehD-log-empty').textContent).toBe('暂无日志');
    expect(empty.querySelector('[data-action="clear-logs"]').disabled).toBe(true);
  });

  it('renders an always-open log section without a collapse toggle for the dedicated log tab', () => {
    const logs = [
      { id: 1, timestamp: new Date(2026, 11, 28, 9, 5, 7).getTime(), key: 'log.list.add', params: { title: 'Sample' }, level: 'info' },
      { id: 2, timestamp: new Date(2026, 11, 28, 9, 5, 8).getTime(), key: 'log.viewer.open', params: { title: 'Other' }, level: 'info' },
    ];
    const dom = toDom(renderLogSection(baseCtx({ logs, logOpen: false }), { expanded: true }));
    expect(dom.querySelector('.ehD-log--tab')).not.toBeNull();
    expect(dom.querySelector('[data-action="toggle-log"]')).toBeNull();
    expect(dom.querySelector('.ehD-log-toggle')).toBeNull();
    expect(dom.querySelector('.ehD-log-title').textContent).toContain('日志');
    expect(dom.querySelector('.ehD-log-count').textContent).toBe('2');
    const rows = Array.from(dom.querySelectorAll('.ehD-log-body .ehD-log-row'));
    expect(rows.length).toBe(2);
    expect(rows[0].querySelector('.ehD-log-text').textContent).toBe('加入下载清单：Sample');
    expect(rows[1].querySelector('.ehD-log-text').textContent).toBe('打开图片浏览：Other');
    expect(dom.querySelector('[data-action="clear-logs"]').disabled).toBe(false);
    const empty = toDom(renderLogSection(baseCtx({ logs: [] }), { expanded: true }));
    expect(empty.querySelector('.ehD-log-empty').textContent).toBe('暂无日志');
    expect(empty.querySelector('[data-action="clear-logs"]').disabled).toBe(true);
  });

  it('does not include the log section in the list tab empty state or with queue items', () => {
    const logs = [{ id: 1, timestamp: 1000, key: 'log.gallery.start', params: { title: 'Sample' }, level: 'info' }];
    const empty = toDom(renderListTab(baseCtx({ scenario: 'gallery', logs })));
    expect(empty.querySelector('.ehD-empty')).not.toBeNull();
    expect(empty.querySelector('.ehD-log')).toBeNull();
    const queue = [item()];
    const list = toDom(renderListTab(baseCtx({ queue, logs })));
    expect(list.querySelector('.ehD-log')).toBeNull();
    expect(list.querySelector('.ehD-queue-list')).not.toBeNull();
  });

  it('clarifies GP cost on queue items with tooltip and omits it from split detail', () => {
    const queue = [item()];
    const dom = toDom(renderListTab(baseCtx({ queue, itemCosts: { [queue[0].id]: { cost: '35 + 243 GP' } } })));
    const cost = dom.querySelector('.ehD-queue-cost');
    expect(cost.textContent).toBe('预计成本: 35 Image Limits + 243 GP');
    expect(cost.getAttribute('title')).toBe('预计成本：35 Image Limits (图片浏览额度) + 243 GP (Gallery Points，下载原图所需)');
    const detail = toDom(renderSplitDetail(baseCtx({ splitItem: queue[0], splitPages: { loading: false, error: '', pages: [] }, splitTotal: 15, itemCosts: { [queue[0].id]: { cost: '35 + 243 GP' } } })));
    expect(detail.querySelector('.ehD-queue-cost')).toBeNull();
  });

  it('hides per-item cost when the cost is unknown', () => {
    const queue = [item(), item({ id: 'b', gid: '4435725', token: 'a529d7c71d', title: 'Second', pages: null, totalPages: 0 })];
    const dom = toDom(renderListTab(baseCtx({
      queue,
      itemCosts: { [queue[0].id]: null, [queue[1].id]: null },
    })));
    const items = dom.querySelectorAll('.ehD-queue-item');
    expect(items[0].querySelector('.ehD-queue-cost')).toBeNull();
    expect(items[1].querySelector('.ehD-queue-cost')).toBeNull();
    expect(items[0].querySelector('.ehD-queue-meta').textContent).toBe('Doujinshi · 15 页');
    expect(dom.querySelector('.ehD-list-head .ehD-chip')).toBeNull();
    expect(dom.querySelector('.ehD-list-chips')).toBeNull();
    expect(dom.querySelector('.ehD-list-head .ehD-helper').textContent).toBe('2 个画廊 · 共 15 页');
    expect(dom.textContent).not.toContain('预计成本: 0');
  });

  it('places the status pill before the meta line with inline filter and cost', () => {
    const rangeOptions = { range: '7-20', numberImages: null, fileName: '', dirName: '', excludedPages: [] };
    const queue = [
      item({ pages: 27, totalPages: 27, options: rangeOptions }),
      item({ id: 'b', gid: '4435725', token: 'a529d7c71d', title: 'Second', status: 'downloading', progress: 21, downloaded: 3, pages: 27, totalPages: 27, speed: '1.2 MB/s', options: rangeOptions }),
      item({ id: 'c', gid: '4435708', token: 'ba28673f98', title: 'Third', status: 'paused', progress: 21, downloaded: 3, pages: 27, totalPages: 27, options: rangeOptions }),
      item({ id: 'd', gid: '4435709', token: 'ba28673f99', title: 'Fourth', status: 'failed', progress: 21, downloaded: 3, failed: 1, pages: 27, totalPages: 27, error: 'network', options: rangeOptions }),
    ];
    const itemSelectedPages = { [queue[0].id]: 14, [queue[1].id]: 14, [queue[2].id]: 14, [queue[3].id]: 14 };
    const dom = toDom(renderListTab(baseCtx({
      queue,
      activeId: queue[1].id,
      itemSelectedPages,
      itemCosts: { [queue[0].id]: { cost: 14 }, [queue[1].id]: { cost: 14 }, [queue[2].id]: { cost: 14 }, [queue[3].id]: { cost: 14 } },
    })));
    const items = dom.querySelectorAll('.ehD-queue-item');
    expect(items[0].querySelector('.ehD-queue-status').textContent).toBe('等待中 Doujinshi · 27 页 · 筛选14 页 · 预计成本: 14');
    expect(items[0].querySelector('.ehD-queue-meta').textContent).toBe('Doujinshi · 27 页');
    expect(items[0].querySelector('.ehD-queue-detail').textContent).toBe('筛选14 页');
    const status = items[0].querySelector('.ehD-queue-status');
    const children = Array.from(status.children);
    expect(children.map((el) => el.className.split(' ')[0])).toEqual(['ehD-state-pill', 'ehD-queue-meta', 'ehD-queue-sep', 'ehD-queue-detail', 'ehD-queue-sep', 'ehD-queue-cost']);
    expect(children[5].textContent).toBe('预计成本: 14');
    expect(items[0].querySelectorAll('.ehD-queue-cost').length).toBe(1);
    expect(items[0].querySelector('.ehD-queue-body > .ehD-queue-cost')).toBeNull();
    expect(items[1].querySelector('.ehD-queue-meta').textContent).toBe('Doujinshi · 27 页');
    expect(items[1].querySelector('.ehD-queue-detail').textContent).toBe('3/14 页 · 1.2 MB/s');
    expect(items[1].querySelector('.ehD-queue-cost').textContent).toBe('预计成本: 14');
    expect(items[2].querySelector('.ehD-queue-detail').textContent).toBe('3/14 页 · 已暂停');
    expect(items[3].querySelector('.ehD-queue-detail').textContent).toBe('网络错误 · 已下载 3/14 页');
  });

  it('omits the filter detail and its separator for an unfiltered queued item', () => {
    const queue = [item({ pages: 27, totalPages: 27 })];
    const dom = toDom(renderListTab(baseCtx({ queue, itemCosts: { [queue[0].id]: { cost: 27 } } })));
    const status = dom.querySelector('.ehD-queue-status');
    expect(status.textContent).toBe('等待中 Doujinshi · 27 页 · 预计成本: 27');
    expect(dom.querySelector('.ehD-queue-detail')).toBeNull();
    expect(Array.from(status.children).map((el) => el.className.split(' ')[0])).toEqual(['ehD-state-pill', 'ehD-queue-meta', 'ehD-queue-sep', 'ehD-queue-cost']);
  });

  it('derives the selected page count from item options when the view model map is absent', () => {
    const rangeOptions = { range: '7-20', numberImages: null, fileName: '', dirName: '', excludedPages: [] };
    const queue = [item({ pages: 27, totalPages: 27, options: rangeOptions })];
    const dom = toDom(renderListTab(baseCtx({ queue, itemCosts: { [queue[0].id]: { cost: 14 } } })));
    expect(dom.querySelector('.ehD-queue-meta').textContent).toBe('Doujinshi · 27 页');
    expect(dom.querySelector('.ehD-queue-detail').textContent).toBe('筛选14 页');
    expect(dom.querySelector('.ehD-queue-cost').textContent).toBe('预计成本: 14');
  });

  it('shows resume-all when paused and the paused banner', () => {
    const queue = [item({ status: 'paused', progress: 33, downloaded: 5 })];
    const dom = toDom(renderListTab(baseCtx({ queue, activeId: queue[0].id, queuePaused: true })));
    expect(dom.querySelector('[data-action="resume-all"]')).not.toBeNull();
    expect(dom.querySelector('.ehD-inline-note').textContent).toContain('队列已暂停');
  });

  it('renders the fixed footer with clear-done count and confirm label', () => {
    const queue = [item({ status: 'done' }), item({ id: 'b', status: 'queued' })];
    const dom = toDom(renderListFooter(baseCtx({ queue })));
    expect(dom.querySelector('.ehD-list-foot')).not.toBeNull();
    expect(dom.querySelector('[data-action="clear-done"]').textContent).toContain('清除已完成 (1)');
    expect(dom.querySelector('[data-action="clear-done"]').disabled).toBe(false);
    expect(dom.querySelector('[data-action="clear-all"]').textContent).toContain('清空清单');
    expect(dom.querySelector('.ehD-list-foot .ehD-helper')).toBeNull();
    expect(dom.querySelector('.ehD-list-foot').textContent).not.toContain('清单保存在本地');
    const confirm = toDom(renderListFooter(baseCtx({ queue, confirmClearAll: true })));
    expect(confirm.querySelector('[data-action="clear-all"]').textContent).toContain('确认清空？');
    const noneDone = toDom(renderListFooter(baseCtx({ queue: [item()] })));
    expect(noneDone.querySelector('[data-action="clear-done"]').disabled).toBe(true);
  });

  it('renders inline detail for the expanded queue item', () => {
    const queue = [item(), item({ id: 'b', gid: '4435725', token: 'a529d7c71d', title: 'Second' })];
    const pages = Array.from({ length: 15 }, (_, i) => ({ index: i + 1, name: `${String(i + 1).padStart(3, '0')}.jpg`, thumb: `https://ehgt.org/t/${i + 1}.jpg` }));
    const dom = toDom(renderListTab(baseCtx({
      queue,
      expandedItemId: queue[0].id,
      splitItem: queue[0],
      splitPages: { loading: false, error: '', pages },
      splitTotal: 15,
      splitSelected: [1, 3],
      itemCosts: { [queue[0].id]: { cost: 123 } },
      itemOutputs: { [queue[0].id]: { outputName: 'dir/Sample Gallery.zip' } },
    })));
    const items = dom.querySelectorAll('.ehD-queue-item');
    expect(items[0].classList.contains('is-expanded')).toBe(true);
    expect(items[0].querySelector('[data-action="toggle-item-detail"]').getAttribute('aria-expanded')).toBe('true');
    expect(items[0].querySelector('.ehD-queue-detail-panel .ehD-split-detail')).not.toBeNull();
    expect(items[0].querySelector('.ehD-queue-detail-panel [data-split-range]')).not.toBeNull();
    expect(items[0].querySelector('.ehD-queue-detail-panel [data-action="split-apply-range"]').textContent).toContain('应用');
    expect(items[0].querySelectorAll('.ehD-queue-detail-panel .ehD-split-page').length).toBe(15);
    expect(items[0].querySelector('.ehD-queue-detail-panel .ehD-queue-cost')).toBeNull();
    expect(items[0].querySelector('.ehD-queue-detail-panel .ehD-queue-output').textContent).toContain('dir/Sample Gallery.zip');
    expect(items[0].querySelector('.ehD-queue-cost').textContent).toContain('预计成本: 123');
    expect(items[0].querySelector('.ehD-queue-detail-panel .ehD-split-title')).toBeNull();
    expect(items[0].querySelector('.ehD-queue-detail-panel .ehD-split-head')).toBeNull();
    expect(items[0].querySelector('.ehD-queue-detail-panel .ehD-split-count')).toBeNull();
    const rowOutputs = Array.from(items[0].querySelectorAll('.ehD-queue-output'));
    expect(rowOutputs.every((el) => el.closest('.ehD-queue-detail-panel'))).toBe(true);
    expect(items[1].querySelector('.ehD-queue-output')).toBeNull();
    expect(items[0].querySelector('.ehD-queue-detail-panel [data-split-page="2"]').className).toContain('is-excluded');
    expect(items[1].classList.contains('is-expanded')).toBe(false);
    expect(items[1].querySelector('.ehD-queue-detail-panel')).toBeNull();
    expect(items[1].querySelector('[data-action="toggle-item-detail"]').getAttribute('aria-expanded')).toBe('false');
  });

  it('renders split view with compact items and page selection controls', () => {
    const queue = [
      item({ thumb: 'https://ehgt.org/w/cover.webp', thumbSprite: { x: 0, y: 0, w: 200, h: 280 }, options: { range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [2] } }),
      item({ id: 'b', gid: '4435725', token: 'a529d7c71d', title: 'Second', thumb: 'https://ehgt.org/t/cover2.jpg' }),
    ];
    const pages = Array.from({ length: 15 }, (_, i) => ({ index: i + 1, name: `${String(i + 1).padStart(3, '0')}.jpg`, thumb: `https://ehgt.org/t/${i + 1}.jpg` }));
    const dom = toDom(renderListTab(baseCtx({
      queue,
      splitMode: true,
      splitItem: queue[0],
      splitPages: { loading: false, error: '', pages },
      splitTotal: 15,
      splitSelected: [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      itemCosts: { [queue[0].id]: { cost: 123 } },
      itemOutputs: { [queue[0].id]: { outputName: 'dir/Sample Gallery.zip' } },
    })));
    expect(dom.querySelectorAll('.ehD-split-item').length).toBe(2);
    expect(dom.querySelector('.ehD-split-item.is-selected')).not.toBeNull();
    const navItems = dom.querySelectorAll('.ehD-split-item');
    const firstCover = navItems[0].querySelector('.ehD-split-item-cover');
    expect(firstCover.className).toContain('ehD-cover--sprite');
    expect(firstCover.querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('background-image:url("https://ehgt.org/w/cover.webp")');
    expect(navItems[1].querySelector('.ehD-split-item-cover img').getAttribute('src')).toBe('https://ehgt.org/t/cover2.jpg');
    expect(navItems[0].querySelector('.ehD-split-item-copy .ehD-split-item-title').textContent).toBe('Sample Gallery');
    expect(dom.querySelector('[data-action="open-page-viewer"][data-page="1"]').getAttribute('aria-label')).toBe('查看第 1 页');
    expect(dom.querySelector('[data-action="open-page-viewer"][data-page="1"] .ehD-split-thumb img').getAttribute('src')).toBe('https://ehgt.org/t/1.jpg');
    expect(dom.querySelector('.ehD-split-count')).toBeNull();
    expect(dom.querySelector('.ehD-split-head')).toBeNull();
    expect(dom.querySelector('.ehD-split-title')).toBeNull();
    expect(dom.querySelector('.ehD-split-actions')).toBeNull();
    expect(dom.querySelector('[data-action="split-select-all"]')).toBeNull();
    expect(dom.querySelector('[data-action="split-invert"]')).toBeNull();
    expect(dom.querySelector('[data-action="split-clear"]')).toBeNull();
    expect(dom.querySelector('[data-split-range]')).not.toBeNull();
    expect(dom.querySelector('[data-action="split-apply-range"]').textContent).toContain('应用');
    expect(dom.querySelectorAll('.ehD-split-page').length).toBe(15);
    expect(dom.querySelector('[data-split-page="2"]').className).toContain('is-excluded');
    expect(dom.querySelector('[data-split-page="2"] input').checked).toBe(false);
    expect(dom.querySelector('[data-split-page="1"] input').checked).toBe(true);
    expect(dom.querySelector('.ehD-split-detail .ehD-queue-output').textContent).toContain('dir/Sample Gallery.zip');
    expect(dom.querySelector('.ehD-split-detail .ehD-queue-cost')).toBeNull();
    expect(dom.querySelector('.ehD-queue-cost')).toBeNull();
  });

  it('renders sprite page thumbnails and placeholders for pages without parsed thumbnails', () => {
    const queue = [item({ totalPages: 25 })];
    const spriteUrl = 'https://praogxqcch.hath.network/c2/qcvgfzu7h3zkw91at3/4436003-0.webp';
    const pages = [
      { index: 1, name: 'pageTitle_sketch.png', thumb: spriteUrl, sprite: { x: 0, y: 0, w: 189, h: 300 } },
      { index: 2, name: 'page0_sketch.png', thumb: spriteUrl, sprite: { x: 200, y: 0, w: 189, h: 300 } },
    ];
    const dom = toDom(renderSplitDetail(baseCtx({
      splitItem: queue[0],
      splitPages: { loading: false, error: '', pages },
      splitTotal: 25,
      splitSelected: Array.from({ length: 25 }, (_, i) => i + 1),
    })));
    expect(dom.querySelectorAll('.ehD-split-page').length).toBe(25);
    const first = dom.querySelector('[data-split-page="1"] .ehD-split-thumb');
    expect(first.className).toContain('ehD-cover--sprite');
    const inner = first.querySelector('.ehD-sprite-inner');
    expect(inner).not.toBeNull();
    const style = inner.getAttribute('style');
    expect(style).toContain('background-image:url("' + spriteUrl + '")');
    expect(style).toContain('background-position:-0px -0px');
    expect(style).toContain('transform:scale(0.2667)');
    const second = dom.querySelector('[data-split-page="2"] .ehD-sprite-inner').getAttribute('style');
    expect(second).toContain('background-position:-200px -0px');
    expect(dom.querySelector('[data-split-page="1"] .ehD-split-page-name').textContent).toBe('pageTitle_sketch.png');
    expect(dom.querySelector('[data-split-page="1"] .ehD-split-thumb-btn').getAttribute('data-action')).toBe('open-page-viewer');
    expect(dom.querySelector('[data-split-page="1"] .ehD-split-thumb-btn').getAttribute('data-page')).toBe('1');
    expect(dom.querySelector('[data-split-page="1"] .ehD-split-page-label').getAttribute('for')).toBe('ehd-split-page-1');
    const placeholder = dom.querySelector('[data-split-page="21"]');
    expect(placeholder.querySelector('.ehD-split-thumb').children.length).toBe(0);
    expect(placeholder.querySelector('.ehD-split-thumb-btn')).toBeNull();
    expect(placeholder.querySelector('.ehD-split-page-name').textContent).toBe('#21');
  });

  it('renders split detail loading, error and empty states', () => {
    const queue = [item()];
    const loading = toDom(renderSplitDetail(baseCtx({ splitItem: queue[0], splitPages: { loading: true, error: '', pages: [] }, splitTotal: 15 })));
    expect(loading.textContent).toContain('正在读取画廊页面');
    const error = toDom(renderSplitDetail(baseCtx({ splitItem: queue[0], splitPages: { loading: false, error: 'network', pages: [] }, splitTotal: 15 })));
    expect(error.textContent).toContain('无法读取画廊页面：network');
    expect(error.querySelector('[data-action="split-retry"]')).not.toBeNull();
    const empty = toDom(renderSplitDetail(baseCtx({ splitItem: queue[0], splitPages: { loading: false, error: '', pages: [] }, splitTotal: 0 })));
    expect(empty.textContent).toContain('没有可显示的图片');
  });

  it('collects deferred queue and split items identical to the full list renderer for 200 items', () => {
    const queue = [];
    for (let i = 0; i < 200; i++) {
      const status = i % 7 === 0 ? 'done' : (i % 11 === 0 ? 'failed' : (i === 3 ? 'downloading' : (i === 5 ? 'paused' : 'queued')));
      queue.push(item({
        id: `queue-item-${i}`,
        gid: String(4435000 + i),
        token: String(i + 1).padStart(10, 'a').slice(-10),
        title: `Gallery ${i} <&> "quoted"`,
        status,
        progress: status === 'done' ? 100 : (i === 3 ? 42 : 0),
        downloaded: status === 'done' ? 15 : (i === 3 ? 6 : 0),
        failed: status === 'failed' ? 1 : 0,
        speed: i === 3 ? '1.2 MB/s' : '',
        error: status === 'failed' ? 'network' : '',
        sizeMB: status === 'done' ? 86.2 : 0,
        finishedAt: status === 'done' ? '12:41' : 0,
      }));
    }
    const itemCosts = {};
    const itemOutputs = {};
    queue.forEach((entry, i) => {
      itemCosts[entry.id] = { cost: 10 + i };
      itemOutputs[entry.id] = { outputName: `dir/Gallery ${i}.zip` };
    });
    const ctx = baseCtx({
      queue,
      activeId: queue[3].id,
      activeProgress: {
        done: 6,
        failed: 0,
        total: 15,
        percent: 42,
        speed: '1.2 MB/s',
        pageStates: [
          { state: 'done', progress: 1, name: '001.jpg', realIndex: 1 },
          { state: 'downloading', progress: 0.5, name: '002.jpg', realIndex: 2 },
        ],
      },
      itemCosts,
      itemOutputs,
    });
    const fullHtml = renderListTab(ctx);
    const fullDom = toDom(fullHtml);
    const data = renderListItems(ctx);
    expect(data.mode).toBe('queue');
    expect(data.keyAttr).toBe('data-item-id');
    expect(data.items.length).toBe(200);
    expect(data.items.map((entry) => entry.id)).toEqual(Array.from(fullDom.querySelectorAll('.ehD-queue-item')).map((el) => el.getAttribute('data-item-id')));
    const joined = data.items.map((entry) => entry.html).join('');
    expect(toDom(joined).innerHTML).toBe(fullDom.querySelector('.ehD-queue-list').innerHTML);
    const shellHtml = renderListTab(ctx, { deferItems: true });
    expect(shellHtml).toBe(fullHtml.replace('<div class="ehD-queue-list">' + joined + '</div>', '<div class="ehD-queue-list"></div>'));
    expect(toDom(shellHtml).querySelector('.ehD-queue-list').children.length).toBe(0);

    const splitCtx = baseCtx({
      queue,
      splitMode: true,
      splitItem: queue[1],
      splitPages: {
        loading: false,
        error: '',
        pages: [
          { index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' },
          { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/t/2.jpg' },
        ],
      },
      splitTotal: 15,
      splitSelected: [1, 2],
      itemCosts,
      itemOutputs,
    });
    const splitFullHtml = renderListTab(splitCtx);
    const splitDom = toDom(splitFullHtml);
    const splitData = renderListItems(splitCtx);
    expect(splitData.mode).toBe('split');
    expect(splitData.keyAttr).toBe('data-id');
    expect(splitData.items.length).toBe(200);
    expect(splitData.items.map((entry) => entry.id)).toEqual(Array.from(splitDom.querySelectorAll('.ehD-split-list .ehD-split-item')).map((el) => el.getAttribute('data-id')));
    const splitJoined = splitData.items.map((entry) => entry.html).join('');
    expect(toDom(splitJoined).innerHTML).toBe(splitDom.querySelector('.ehD-split-list').innerHTML);
    const splitShellHtml = renderListTab(splitCtx, { deferItems: true });
    expect(splitShellHtml).toBe(splitFullHtml.replace('<div class="ehD-split-list" role="listbox" aria-label="下载清单">' + splitJoined + '</div>', '<div class="ehD-split-list" role="listbox" aria-label="下载清单"></div>'));
    expect(toDom(splitShellHtml).querySelector('.ehD-split-list').children.length).toBe(0);
  });

  it('returns no deferred items for an empty queue', () => {
    expect(renderListItems(baseCtx())).toBeNull();
    expect(renderListItems(baseCtx({ splitMode: true }))).toBeNull();
    expect(toDom(renderListTab(baseCtx(), { deferItems: true })).querySelector('.ehD-empty')).not.toBeNull();
  });
});

describe('safe sprite sheet fallback in panels', () => {
  const sheetUrl = 'https://zurswtyclg.hath.network/c2/key0/4433088-0.webp';

  it('shows numbered placeholders instead of sheet images in the current page list', () => {
    const pages = [
      { index: 1, name: '001.jpg', thumb: sheetUrl },
      { index: 2, name: '002.jpg', thumb: sheetUrl },
    ];
    const dom = toDom(renderCurrentPages(baseCtx({
      gallery: { ...baseCtx().gallery, pages: 2 },
      currentPages: { loading: false, error: '', pages },
    })));
    expect(dom.querySelectorAll('.ehD-split-thumb img').length).toBe(0);
    expect(dom.querySelector('[data-current-page="1"] .ehD-split-thumb--empty').textContent).toBe('1');
    expect(dom.querySelector('[data-current-page="2"] .ehD-split-thumb--empty').textContent).toBe('2');
    expect(dom.querySelector('[data-current-page="1"] .ehD-split-thumb-btn')).not.toBeNull();
  });

  it('shows numbered placeholders instead of sheet images in split detail', () => {
    const queue = [{
      id: '4001_aaaaaaaaa1', gid: '4001', token: 'aaaaaaaaa1', title: 'Gallery 1', pages: 2, totalPages: 2,
      options: { range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [] },
    }];
    const pages = [
      { index: 1, name: '001.jpg', thumb: sheetUrl },
      { index: 2, name: '002.jpg', thumb: sheetUrl },
    ];
    const dom = toDom(renderSplitDetail(baseCtx({
      splitItem: queue[0],
      splitPages: { loading: false, error: '', pages },
      splitTotal: 2,
      splitSelected: [1, 2],
    })));
    expect(dom.querySelectorAll('.ehD-split-thumb img').length).toBe(0);
    expect(dom.querySelector('[data-split-page="1"] .ehD-split-thumb--empty').textContent).toBe('1');
    expect(dom.querySelector('[data-split-page="2"] .ehD-split-thumb--empty').textContent).toBe('2');
  });

  it('renders an empty cover instead of a sheet image when cover sprite metadata is missing', () => {
    const dom = toDom(renderCurrentTab(baseCtx({
      gallery: { ...baseCtx().gallery, thumb: sheetUrl, thumbSprite: null },
    })));
    const cover = dom.querySelector('.ehD-gallery .ehD-cover');
    expect(cover).not.toBeNull();
    expect(cover.querySelector('img')).toBeNull();
    expect(cover.children.length).toBe(0);
  });
});

describe('DOM structure semantics', () => {
  const queueItem = (overrides = {}) => ({
    id: '4435713_394ebf9d8b',
    gid: '4435713',
    token: '394ebf9d8b',
    url: 'https://exhentai.org/g/4435713/394ebf9d8b/',
    title: 'Sample Gallery',
    category: 'Doujinshi',
    uploader: 'u',
    pages: 15,
    totalPages: 15,
    thumb: '',
    status: 'queued',
    progress: 0,
    downloaded: 0,
    failed: 0,
    sizeMB: 0,
    speed: '',
    error: '',
    finishedAt: 0,
    options: { range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [] },
    ...overrides,
  });

  it('keeps structural grouping while rendering gallery and task metadata with span elements', () => {
    const queue = [queueItem({ status: 'downloading', progress: 40, downloaded: 2, failed: 1, totalPages: 5 })];
    const current = toDom(renderCurrentTab(baseCtx({
      queue,
      activeId: queue[0].id,
      currentItem: queue[0],
      currentProgress: {
        done: 2,
        failed: 1,
        total: 5,
        percent: 40,
        speed: '1.8 MB/s',
        sizeMB: 24.3,
        pageStates: [{ state: 'done', progress: 1, name: '001.jpg', realIndex: 1 }],
        activity: { kind: 'downloading' },
      },
      currentPages: { loading: false, error: '', pages: [{ index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' }] },
    })));
    expect(current.querySelector('.ehD-gallery-copy')).not.toBeNull();
    expect(current.querySelector('.ehD-gallery-title').tagName).toBe('SPAN');
    expect(current.querySelector('.ehD-gallery-meta').tagName).toBe('SPAN');
    expect(current.querySelector('.ehD-task-title').tagName).toBe('SPAN');
    expect(current.querySelector('.ehD-progress-head').tagName).toBe('SPAN');
    expect(current.querySelector('.ehD-metric-group').tagName).toBe('SPAN');
    expect(current.querySelector('.ehD-metric-values').tagName).toBe('SPAN');
    expect(current.querySelector('.ehD-progress-track').tagName).toBe('DIV');
    expect(current.querySelector('.ehD-split-page-label').tagName).toBe('SPAN');
    const pages = current.querySelector('.ehD-current-pages .ehD-split-pages');
    expect(pages.classList.contains('ehD-current-pages-list')).toBe(false);
  });

  it('uses span rows for page progress lines and page-list notes', () => {
    const pageStates = Array.from({ length: 50 }, (_, i) => ({ state: i === 9 ? 'downloading' : (i < 9 ? 'done' : 'waiting'), progress: 0, name: `${i + 1}.jpg`, realIndex: i + 1 }));
    const dom = toDom(renderPageList(baseCtx({ currentProgress: { pageStates } })));
    expect(dom.querySelector('.ehD-page-line').tagName).toBe('SPAN');
    expect(dom.querySelector('.ehD-page-list-note').tagName).toBe('SPAN');
    expect(dom.querySelector('.ehD-page-row').tagName).toBe('DIV');
    expect(dom.querySelector('.ehD-page-track').tagName).toBe('DIV');
  });

  it('renders the download list head without a copy wrapper and queue metadata as spans', () => {
    const queue = [queueItem({ options: { range: '7-20', numberImages: null, fileName: '', dirName: '', excludedPages: [] } })];
    const dom = toDom(renderListTab(baseCtx({
      queue,
      itemCosts: { [queue[0].id]: { cost: 14 } },
      itemOutputs: { [queue[0].id]: { outputName: 'dir/Sample.zip' } },
    })));
    const head = dom.querySelector('.ehD-list-head');
    expect(head.querySelector('.ehD-list-head-copy')).toBeNull();
    expect(Array.from(head.children).map((el) => el.tagName)).toEqual(['SPAN', 'SPAN', 'BUTTON', 'BUTTON']);
    expect(dom.querySelector('.ehD-queue-title').tagName).toBe('SPAN');
    expect(dom.querySelector('.ehD-queue-meta').tagName).toBe('SPAN');
    expect(dom.querySelector('.ehD-queue-output')).toBeNull();
    expect(dom.querySelector('.ehD-queue-status').tagName).toBe('DIV');
  });

  it('renders split detail metadata as spans and listing entries as articles', () => {
    const queue = [queueItem()];
    const detail = toDom(renderSplitDetail(baseCtx({
      splitItem: queue[0],
      splitPages: { loading: false, error: 'network', pages: [] },
      splitTotal: 15,
      itemCosts: { [queue[0].id]: { cost: 14 } },
      itemOutputs: { [queue[0].id]: { outputName: 'dir/Sample.zip' } },
      splitRangeError: '范围无效',
    })));
    expect(detail.querySelector('.ehD-queue-output').tagName).toBe('SPAN');
    expect(detail.querySelector('.ehD-queue-cost')).toBeNull();
    expect(detail.querySelector('.ehD-split-error').tagName).toBe('SPAN');
    const listing = toDom(renderListingTab(baseCtx({
      scenario: 'listing',
      listing: [{ gid: '4435713', token: '394ebf9d8b', url: 'https://exhentai.org/g/4435713/394ebf9d8b/', title: 'First', pages: 15, category: 'Doujinshi', thumb: '' }],
      listingCosts: { 4435713: { cost: 15 } },
    })));
    const head = listing.querySelector('.ehD-list-head');
    expect(head.querySelector('.ehD-list-head-copy')).toBeNull();
    expect(Array.from(head.children).map((el) => el.tagName)).toEqual(['SPAN', 'SPAN', 'BUTTON', 'BUTTON']);
    const pick = listing.querySelector('.ehD-pick-item');
    expect(pick.tagName).toBe('ARTICLE');
    expect(pick.querySelector('.ehD-pick-copy')).not.toBeNull();
    expect(pick.querySelector('.ehD-pick-title').tagName).toBe('SPAN');
    expect(pick.querySelector('.ehD-pick-meta').tagName).toBe('SPAN');
  });
});

describe('gallery display title', () => {
  const item = (overrides = {}) => ({
    id: '4435713_394ebf9d8b',
    gid: '4435713',
    token: '394ebf9d8b',
    url: 'https://exhentai.org/g/4435713/394ebf9d8b/',
    title: 'English Gallery Title',
    subtitle: '日本語タイトル',
    category: 'Doujinshi',
    uploader: 'u',
    pages: 15,
    totalPages: 15,
    thumb: '',
    status: 'queued',
    progress: 0,
    downloaded: 0,
    failed: 0,
    sizeMB: 0,
    speed: '',
    error: '',
    finishedAt: 0,
    options: { range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [] },
    ...overrides,
  });

  it('renders the panel-current gallery summary in default and japanese modes with fallback', () => {
    const gallery = { ...baseCtx().gallery, title: 'English Gallery Title', subtitle: '日本語タイトル' };
    const defaultDom = toDom(renderCurrentTab(baseCtx({ gallery, galleryTitleMode: 'default' })));
    expect(defaultDom.querySelector('.ehD-gallery-title').textContent).toBe('English Gallery Title');
    expect(defaultDom.querySelector('.ehD-gallery-title').getAttribute('title')).toBe('English Gallery Title');
    const japaneseDom = toDom(renderCurrentTab(baseCtx({ gallery, galleryTitleMode: 'japanese' })));
    expect(japaneseDom.querySelector('.ehD-gallery-title').textContent).toBe('日本語タイトル');
    expect(japaneseDom.querySelector('.ehD-gallery-title').getAttribute('title')).toBe('日本語タイトル');
    const fallbackDom = toDom(renderCurrentTab(baseCtx({ gallery: { ...gallery, subtitle: '' }, galleryTitleMode: 'japanese' })));
    expect(fallbackDom.querySelector('.ehD-gallery-title').textContent).toBe('English Gallery Title');
  });

  it('renders download list queue rows and split items in japanese mode with fallback', () => {
    const queue = [
      item(),
      item({ id: '4435725_a529d7c71d', gid: '4435725', token: 'a529d7c71d', title: 'Fallback Gallery Title', subtitle: '' }),
    ];
    const japaneseDom = toDom(renderListTab(baseCtx({ queue, galleryTitleMode: 'japanese' })));
    const titles = japaneseDom.querySelectorAll('.ehD-queue-title');
    expect(titles[0].textContent).toBe('日本語タイトル');
    expect(titles[0].getAttribute('title')).toBe('日本語タイトル');
    expect(titles[1].textContent).toBe('Fallback Gallery Title');
    const splitDom = toDom(renderListTab(baseCtx({ queue, splitMode: true, splitItem: queue[0], galleryTitleMode: 'japanese' })));
    const splitTitles = splitDom.querySelectorAll('.ehD-split-item-title');
    expect(splitTitles[0].textContent).toBe('日本語タイトル');
    expect(splitTitles[1].textContent).toBe('Fallback Gallery Title');
    const defaultDom = toDom(renderListTab(baseCtx({ queue, galleryTitleMode: 'default' })));
    expect(defaultDom.querySelectorAll('.ehD-queue-title')[0].textContent).toBe('English Gallery Title');
  });

  it('renders listing tab rows and split items in japanese mode with fallback', () => {
    const listing = [
      { gid: '4435713', token: '394ebf9d8b', url: 'https://exhentai.org/g/4435713/394ebf9d8b/', title: 'Listing English Title', subtitle: 'リスト日本語タイトル', pages: 15, category: 'Doujinshi', uploader: 'u', thumb: '' },
      { gid: '4435725', token: 'a529d7c71d', url: 'https://exhentai.org/g/4435725/a529d7c71d/', title: 'Listing Fallback Title', subtitle: '', pages: 5, category: 'Misc', uploader: 'v', thumb: '' },
    ];
    const japaneseDom = toDom(renderListingTab(baseCtx({ scenario: 'listing', listing, galleryTitleMode: 'japanese' })));
    const titles = japaneseDom.querySelectorAll('.ehD-pick-title');
    expect(titles[0].textContent).toBe('リスト日本語タイトル');
    expect(titles[0].getAttribute('title')).toBe('リスト日本語タイトル');
    expect(titles[1].textContent).toBe('Listing Fallback Title');
    const splitDom = toDom(renderListingTab(baseCtx({ scenario: 'listing', listing, listingSplitMode: true, splitItem: listing[0], galleryTitleMode: 'japanese' })));
    const splitTitles = splitDom.querySelectorAll('.ehD-split-item-title');
    expect(splitTitles[0].textContent).toBe('リスト日本語タイトル');
    expect(splitTitles[1].textContent).toBe('Listing Fallback Title');
    const defaultDom = toDom(renderListingTab(baseCtx({ scenario: 'listing', listing, galleryTitleMode: 'default' })));
    expect(defaultDom.querySelectorAll('.ehD-pick-title')[0].textContent).toBe('Listing English Title');
  });

  it('resolves gallery titles in log rows using the current display name mode', () => {
    const logs = [
      { id: 1, timestamp: new Date(2026, 11, 28, 9, 5, 7).getTime(), key: 'log.gallery.start', params: { title: 'English Gallery Title', subtitle: '日本語タイトル' }, level: 'info' },
      { id: 2, timestamp: new Date(2026, 11, 28, 9, 5, 8).getTime(), key: 'log.gallery.done', params: { title: 'Fallback Gallery Title', subtitle: '' }, level: 'success' },
      { id: 3, timestamp: new Date(2026, 11, 28, 9, 5, 9).getTime(), key: 'log.gallery.pause', params: { title: 'Legacy Title' }, level: 'warn' },
    ];
    const japaneseDom = toDom(renderLogSection(baseCtx({ logs, logOpen: true, galleryTitleMode: 'japanese' })));
    const texts = Array.from(japaneseDom.querySelectorAll('.ehD-log-text')).map((el) => el.textContent);
    expect(texts).toEqual(['开始下载：日本語タイトル', '下载完成：Fallback Gallery Title', '已暂停：Legacy Title']);
    const defaultDom = toDom(renderLogSection(baseCtx({ logs, logOpen: true, galleryTitleMode: 'default' })));
    expect(defaultDom.querySelectorAll('.ehD-log-text')[0].textContent).toBe('开始下载：English Gallery Title');
  });
});
