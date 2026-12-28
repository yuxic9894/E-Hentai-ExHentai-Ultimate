import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mountWidget } from '../src/ui/widget.js';
import { normalizeSetting } from '../src/core/settings.js';
import { resolveSelectedPages } from '../src/core/download-list.js';

function makeItem(index, overrides = {}) {
  const gid = String(4000 + index);
  const token = String(index).padStart(10, 'a').slice(-10);
  return {
    id: `${gid}_${token}`,
    gid,
    token,
    url: `https://e-hentai.org/g/${gid}/${token}/`,
    host: 'e-hentai.org',
    title: `Gallery ${index}`,
    subtitle: '',
    category: 'Doujinshi',
    uploader: 'uploader',
    pages: 15,
    thumb: '',
    addedAt: 1,
    status: 'queued',
    progress: 0,
    downloaded: 0,
    failed: 0,
    totalPages: 15,
    sizeMB: 0,
    speed: '',
    error: '',
    startedAt: 0,
    finishedAt: 0,
    options: { range: '', numberImages: null, fileName: '', dirName: '', excludedPages: [] },
    ...overrides,
  };
}

function createHarness(overrides = {}) {
  const state = {
    scenario: overrides.scenario || 'gallery',
    queue: overrides.queue || [],
    activeId: overrides.activeId || null,
    queuePaused: false,
    settings: normalizeSetting(overrides.settings || {}),
    splitPages: overrides.splitPages || { loading: false, error: '', pages: Array.from({ length: 15 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: '' })) },
    splitTotal: overrides.splitTotal || 15,
    splitItemId: null,
    gallery: overrides.gallery || {
      gid: '12345',
      token: 'abcdef0123',
      url: 'https://e-hentai.org/g/12345/abcdef0123/',
      title: 'Sample Gallery Title',
      subtitle: '',
      category: 'Doujinshi',
      uploader: 'uploader',
      pages: 15,
      thumb: '',
    },
    listing: overrides.listing || [],
    currentItem: overrides.currentItem || null,
    currentProgress: overrides.currentProgress || null,
    currentResult: overrides.currentResult || null,
    warnings: overrides.warnings || [],
    limits: overrides.limits || { cur: 1200, total: 5000, available: 3800, suspended: false, ipBanned: false, loading: false },
    cost: overrides.cost || { cost: 12, normalCost: 12, leastCost: 15, gp: 3, isUsingGP: false, isUsingOriginal: true },
  };
  const actions = [];
  const optionChanges = [];
  const splitRequests = [];
  const splitSelections = [];
  const savedSettings = [];
  const previewThemes = [];
  const previewLanguages = [];

  const widget = mountWidget({
    getSettings: () => state.settings,
    getViewModel: (ui) => {
      const queue = state.queue;
      let splitItem = null;
      if ((ui.splitMode || ui.expandedItemId) && queue.length) {
        if (ui.splitMode) splitItem = queue.find((item) => item.id === ui.splitSelectedId) || queue[0];
        else splitItem = queue.find((item) => item.id === ui.expandedItemId) || null;
        state.splitItemId = splitItem ? splitItem.id : null;
      }
      const splitTotal = splitItem ? (splitItem.totalPages || splitItem.pages || 0) : 0;
      const itemCosts = {};
      const itemOutputs = {};
      queue.forEach((item) => {
        itemCosts[item.id] = { cost: 12, estimated: true };
        itemOutputs[item.id] = { outputName: `dir/${item.title}.zip`, dirName: 'dir', fileName: item.title };
      });
      return {
        scenario: state.scenario,
        gallery: state.scenario === 'gallery' ? state.gallery : null,
        currentItem: state.currentItem,
        currentProgress: state.currentProgress,
        currentResult: state.currentResult,
        currentStatusLabel: '',
        options: { range: '', numberImages: false, fileName: '', dirName: '' },
        optionsOutputName: '12345_abcdef0123/Sample Gallery Title.zip',
        limits: state.limits,
        cost: state.cost,
        isPeak: false,
        warnings: state.warnings,
        pauseActions: null,
        retryCount: 3,
        listing: state.listing,
        listingAdded: 0,
        listingCosts: {},
        queue,
        queueByGid: {},
        activeId: state.activeId,
        queuePaused: state.queuePaused,
        activeProgress: null,
        itemCosts,
        itemOutputs,
        splitItem,
        splitPages: state.splitPages,
        splitTotal,
        splitSelected: splitItem ? resolveSelectedPages(splitItem.options, splitTotal) : [],
        isFileSystemAccessSupported: true,
        launcher: { text: '', tone: '' },
      };
    },
    onAction: (action, payload) => actions.push({ action, payload }),
    onOptionChange: (key, value) => optionChanges.push({ key, value }),
    onSaveSettings: (next) => {
      savedSettings.push(next);
      state.settings = normalizeSetting(next);
    },
    onPreviewTheme: (theme) => previewThemes.push(theme),
    onPreviewLanguage: (lang) => previewLanguages.push(lang),
    onSplitRequest: (id, opts) => splitRequests.push({ id, opts }),
    onSplitSelectionChange: (id, patch) => {
      splitSelections.push({ id, patch });
      const item = state.queue.find((entry) => entry.id === id);
      if (item) item.options = { ...item.options, ...patch };
    },
  });

  return {
    widget,
    state,
    actions,
    optionChanges,
    splitRequests,
    splitSelections,
    savedSettings,
    previewThemes,
    previewLanguages,
    shadow: widget.getShadow(),
    ui: widget.getUi(),
  };
}

function click(shadow, selector) {
  const el = shadow.querySelector(selector);
  if (!el) throw new Error(`not found: ${selector}`);
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return el;
}

function input(shadow, selector, value) {
  const el = shadow.querySelector(selector);
  if (!el) throw new Error(`not found: ${selector}`);
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  return el;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('data-ehd-theme');
});

describe('widget shell', () => {
  it('mounts a shadow DOM host with style, panel, tabs and a persistent toast container', () => {
    const { shadow, widget } = createHarness();
    const host = widget.getHost();
    expect(host.id).toBe('ehd-root');
    expect(host.parentNode).toBe(document.documentElement);
    expect(shadow.querySelector('style')).not.toBeNull();
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    expect(shadow.querySelector('.ehD-panel-version').textContent).toBe('v2.0.4');
    expect(shadow.querySelectorAll('.ehD-tab').length).toBe(3);
    expect(shadow.getElementById('ehd-toasts')).not.toBeNull();
    expect(shadow.getElementById('ehd-widget').contains(shadow.getElementById('ehd-toasts'))).toBe(false);
    widget.destroy();
    expect(document.getElementById('ehd-root')).toBeNull();
  });

  it('minimizes to the launcher with a closing animation and reopens with an enter animation', () => {
    const { shadow, ui } = createHarness();
    click(shadow, '[data-action="minimize"]');
    expect(shadow.querySelector('.ehD-panel--closing')).not.toBeNull();
    vi.advanceTimersByTime(160);
    expect(shadow.querySelector('.ehD-panel')).toBeNull();
    expect(shadow.querySelector('.ehD-launcher--enter')).not.toBeNull();
    const launcher = shadow.querySelector('.ehD-launcher');
    launcher.dispatchEvent(new Event('animationend'));
    expect(shadow.querySelector('.ehD-launcher--enter')).toBeNull();
    click(shadow, '[data-action="open-panel"]');
    expect(shadow.querySelector('.ehD-panel--enter')).not.toBeNull();
    expect(ui.open).toBe(true);
    const panel = shadow.querySelector('.ehD-panel');
    panel.dispatchEvent(new Event('animationend'));
    expect(shadow.querySelector('.ehD-panel--enter')).toBeNull();
  });

  it('minimizes on Escape and switches tabs with clicks and arrow keys', () => {
    const { shadow, ui } = createHarness();
    const tab = shadow.querySelector('.ehD-tab[data-tab="current"]');
    tab.focus();
    tab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(ui.tab).toBe('list');
    expect(shadow.querySelector('.ehD-tab[data-tab="list"]').getAttribute('aria-selected')).toBe('true');
    shadow.querySelector('.ehD-tab[data-tab="list"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(ui.tab).toBe('settings');
    shadow.querySelector('.ehD-tab[data-tab="settings"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(ui.tab).toBe('list');
    click(shadow, '[data-action="tab"][data-tab="current"]');
    expect(ui.tab).toBe('current');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(shadow.querySelector('.ehD-panel--closing')).not.toBeNull();
    vi.advanceTimersByTime(160);
    expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
  });

  it('shows toasts in the persistent container, caps at 3, and removes them after leaving', () => {
    const { widget, shadow } = createHarness();
    widget.toast('one');
    widget.toast('two');
    widget.toast('three');
    widget.toast('four');
    const toasts = shadow.querySelectorAll('.ehD-toast');
    expect(toasts.length).toBe(3);
    expect(toasts[0].textContent).toBe('two');
    expect(toasts[2].textContent).toBe('four');
    widget.refresh();
    expect(shadow.querySelectorAll('.ehD-toast').length).toBe(3);
    vi.advanceTimersByTime(2400);
    expect(shadow.querySelectorAll('.ehD-toast.is-leaving').length).toBe(3);
    vi.advanceTimersByTime(240);
    expect(shadow.querySelectorAll('.ehD-toast').length).toBe(0);
  });

  it('restores focus across re-renders', () => {
    const { widget, shadow } = createHarness();
    const range = shadow.getElementById('ehd-range');
    range.focus();
    range.value = '1-5';
    widget.refresh();
    const next = shadow.getElementById('ehd-range');
    expect(next).not.toBe(range);
    expect(shadow.activeElement).toBe(next);
  });

  it('applies the resolved theme to the shadow host', () => {
    const { widget } = createHarness();
    widget.setTheme('dark');
    expect(widget.getHost().getAttribute('data-theme')).toBe('dark');
    widget.setTheme('light');
    expect(widget.getHost().getAttribute('data-theme')).toBe('light');
  });
});

describe('scroll preservation and fixed footer', () => {
  it('keeps the panel scroll position across re-renders in every tab', () => {
    const queue = [makeItem(1), makeItem(2), makeItem(3)];
    const { widget, shadow, ui } = createHarness({ queue });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    const scroll = shadow.querySelector('.ehD-panel-scroll');
    scroll.scrollTop = 140;
    expect(scroll.scrollTop).toBe(140);
    widget.refresh();
    expect(shadow.querySelector('.ehD-panel-scroll').scrollTop).toBe(140);

    // clicking a list action (e.g. clear-done) must not jump the list to the top
    click(shadow, '[data-action="clear-done"]');
    expect(shadow.querySelector('.ehD-panel-scroll').scrollTop).toBe(140);

    // per-tab scroll memory
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(shadow.querySelector('.ehD-panel-scroll').scrollTop).toBe(0);
    shadow.querySelector('.ehD-panel-scroll').scrollTop = 60;
    click(shadow, '[data-action="tab"][data-tab="list"]');
    expect(shadow.querySelector('.ehD-panel-scroll').scrollTop).toBe(140);
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(shadow.querySelector('.ehD-panel-scroll').scrollTop).toBe(60);
    expect(ui.tab).toBe('settings');
  });

  it('renders the download list footer outside the scrollable area', () => {
    const queue = [makeItem(1, { status: 'done' }), makeItem(2)];
    const { shadow } = createHarness({ queue });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    const scroll = shadow.querySelector('.ehD-panel-scroll');
    const footer = shadow.querySelector('.ehD-list-foot');
    expect(footer).not.toBeNull();
    expect(scroll.contains(footer)).toBe(false);
    expect(footer.parentElement).toBe(shadow.querySelector('.ehD-panel'));
    expect(footer.querySelector('[data-action="clear-done"]').textContent).toContain('清除已完成 (1)');
    expect(footer.querySelector('[data-action="clear-all"]').textContent).toContain('清空清单');
    expect(footer.querySelector('.ehD-helper')).toBeNull();
    expect(footer.textContent).not.toContain('清单保存在本地');
  });

  it('requires a second click to clear the list and keeps the scroll position', () => {
    const queue = [makeItem(1), makeItem(2)];
    const { shadow, actions } = createHarness({ queue });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    shadow.querySelector('.ehD-panel-scroll').scrollTop = 80;
    click(shadow, '[data-action="clear-all"]');
    expect(actions.length).toBe(0);
    expect(shadow.querySelector('[data-action="clear-all"]').textContent).toContain('确认清空？');
    expect(shadow.querySelector('.ehD-panel-scroll').scrollTop).toBe(80);
    vi.advanceTimersByTime(3000);
    expect(shadow.querySelector('[data-action="clear-all"]').textContent).toContain('清空清单');
    click(shadow, '[data-action="clear-all"]');
    click(shadow, '[data-action="clear-all"]');
    expect(actions).toEqual([{ action: 'clear-all', payload: {} }]);
  });

  it('preserves the inner page list scroll unless the active page changes', () => {
    const pageStates = [];
    for (let i = 0; i < 10; i++) pageStates.push({ state: i < 2 ? 'done' : (i === 2 ? 'downloading' : 'waiting'), progress: 0, name: `p${i}.jpg`, realIndex: i + 1 });
    const currentItem = makeItem(1, { status: 'downloading' });
    const { widget, shadow } = createHarness({
      queue: [currentItem],
      activeId: currentItem.id,
      currentItem,
      currentProgress: { done: 2, failed: 0, total: 10, percent: 20, speed: '', sizeMB: 0, pageStates, activity: { kind: 'downloading' } },
    });
    const list = shadow.getElementById('ehd-page-list');
    expect(list).not.toBeNull();
    list.scrollTop = 50;
    widget.refresh();
    expect(shadow.getElementById('ehd-page-list').scrollTop).toBe(50);

    pageStates[2].state = 'done';
    pageStates[3].state = 'downloading';
    widget.refresh();
    expect(shadow.getElementById('ehd-page-list').scrollTop).not.toBe(50);
  });
});

describe('settings tab', () => {
  it('tracks dirty state, saves normalized settings, and cancels back to saved values', () => {
    const { shadow, savedSettings, previewThemes, previewLanguages, widget } = createHarness();
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(shadow.querySelector('.ehD-dirty-dot')).toBeNull();
    const threadCount = shadow.querySelector('[data-setting="thread-count"]');
    threadCount.value = '9';
    threadCount.dispatchEvent(new Event('input', { bubbles: true }));
    expect(shadow.querySelector('.ehD-dirty-dot')).not.toBeNull();

    click(shadow, '[data-action="set-theme"][data-value="dark"]');
    expect(previewThemes).toEqual(['dark']);
    click(shadow, '[data-action="set-lang"][data-value="en"]');
    expect(previewLanguages).toEqual(['en']);

    click(shadow, '[data-action="settings-save"]');
    expect(savedSettings.length).toBe(1);
    expect(savedSettings[0]['thread-count']).toBe(9);
    expect(savedSettings[0].theme).toBe('dark');
    expect(savedSettings[0].language).toBe('en');
    expect(shadow.querySelector('.ehD-dirty-dot')).toBeNull();
    expect(shadow.querySelector('.ehD-toast').textContent).toBe('设置已保存');

    const timeout = shadow.querySelector('[data-setting="timeout"]');
    timeout.value = '10';
    timeout.dispatchEvent(new Event('input', { bubbles: true }));
    expect(shadow.querySelector('.ehD-dirty-dot')).not.toBeNull();
    click(shadow, '[data-action="settings-cancel"]');
    expect(shadow.querySelector('.ehD-dirty-dot')).toBeNull();
    expect(shadow.querySelector('[data-setting="timeout"]').value).toBe('300');
    expect(previewThemes[previewThemes.length - 1]).toBe('dark');
    widget.refresh();
  });

  it('switches between basic and advanced subtabs and toggles notes', () => {
    const { shadow } = createHarness();
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(shadow.querySelector('[data-setting="thread-count"]')).not.toBeNull();
    click(shadow, '[data-action="settings-tab"][data-subtab="advanced"]');
    expect(shadow.querySelector('[data-setting="compression-level"]')).not.toBeNull();
    expect(shadow.querySelector('.ehD-notes-body').hasAttribute('hidden')).toBe(true);
    click(shadow, '[data-action="toggle-notes"]');
    expect(shadow.querySelector('.ehD-notes-body').hasAttribute('hidden')).toBe(false);
  });
});

describe('download list split view', () => {
  it('opens split view, selects items, and keeps range input + checkboxes without bulk buttons', () => {
    const queue = [makeItem(1), makeItem(2)];
    const { shadow, splitRequests, ui } = createHarness({ queue });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    expect(ui.splitMode).toBe(true);
    expect(splitRequests.length).toBe(1);
    expect(splitRequests[0].id).toBe(queue[0].id);
    expect(shadow.querySelector('.ehD-split')).not.toBeNull();
    expect(shadow.querySelectorAll('.ehD-split-item').length).toBe(2);
    expect(shadow.querySelector('.ehD-split-actions')).toBeNull();
    expect(shadow.querySelector('[data-action="split-select-all"]')).toBeNull();
    expect(shadow.querySelector('[data-action="split-invert"]')).toBeNull();
    expect(shadow.querySelector('[data-action="split-clear"]')).toBeNull();
    expect(shadow.querySelector('[data-split-range]')).not.toBeNull();
    expect(shadow.querySelector('[data-action="split-apply-range"]')).not.toBeNull();
    expect(shadow.querySelectorAll('[data-action="split-toggle-page"]').length).toBe(15);

    click(shadow, `[data-action="split-select"][data-id="${queue[1].id}"]`);
    expect(splitRequests[splitRequests.length - 1].id).toBe(queue[1].id);
  });

  it('keeps split list scroll and resets detail scroll when selecting another item', () => {
    const queue = [makeItem(1), makeItem(2)];
    const { shadow } = createHarness({ queue });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    expect(shadow.querySelector('.ehD-panel-scroll').className).toContain('ehD-panel-scroll--split');
    shadow.querySelector('.ehD-split-list').scrollTop = 120;
    shadow.querySelector('.ehD-split-detail').scrollTop = 80;
    click(shadow, `[data-action="split-select"][data-id="${queue[1].id}"]`);
    expect(shadow.querySelector('.ehD-split-list').scrollTop).toBe(120);
    expect(shadow.querySelector('.ehD-split-detail').scrollTop).toBe(0);
  });

  it('expands and collapses per-item detail inline in list view', () => {
    const queue = [makeItem(1), makeItem(2)];
    const { shadow, splitRequests, splitSelections, ui } = createHarness({ queue });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    expect(shadow.querySelector('.ehD-queue-detail-panel')).toBeNull();
    expect(shadow.querySelector(`[data-action="toggle-item-detail"][data-id="${queue[0].id}"]`).getAttribute('aria-expanded')).toBe('false');
    click(shadow, `[data-action="toggle-item-detail"][data-id="${queue[0].id}"]`);
    expect(ui.expandedItemId).toBe(queue[0].id);
    expect(splitRequests[splitRequests.length - 1].id).toBe(queue[0].id);
    const item = () => shadow.querySelector(`.ehD-queue-item[data-item-id="${queue[0].id}"]`);
    expect(item().classList.contains('is-expanded')).toBe(true);
    expect(item().querySelector('[data-action="toggle-item-detail"]').getAttribute('aria-expanded')).toBe('true');
    expect(item().querySelector('.ehD-queue-detail-panel .ehD-split-detail')).not.toBeNull();
    expect(item().querySelector('.ehD-queue-detail-panel [data-split-range]')).not.toBeNull();
    expect(item().querySelector('.ehD-queue-detail-panel [data-action="split-apply-range"]')).not.toBeNull();
    expect(item().querySelectorAll('.ehD-queue-detail-panel [data-action="split-toggle-page"]').length).toBe(15);
    expect(item().querySelector('.ehD-queue-detail-panel .ehD-queue-cost').textContent).toContain('预计成本: 12');
    expect(item().querySelector('.ehD-queue-detail-panel .ehD-queue-output').textContent).toContain('dir/Gallery 1.zip');
    const other = shadow.querySelector(`.ehD-queue-item[data-item-id="${queue[1].id}"]`);
    expect(other.querySelector('.ehD-queue-detail-panel')).toBeNull();
    expect(other.querySelector('[data-action="toggle-item-detail"]').getAttribute('aria-expanded')).toBe('false');

    const checkbox = item().querySelector('[data-action="split-toggle-page"][data-page="2"]');
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    expect(splitSelections[splitSelections.length - 1].patch).toEqual({ range: '', excludedPages: [2] });
    expect(item().querySelector('[data-split-page="2"]').className).toContain('is-excluded');

    click(shadow, `[data-action="toggle-item-detail"][data-id="${queue[0].id}"]`);
    expect(ui.expandedItemId).toBeNull();
    expect(shadow.querySelector('.ehD-queue-detail-panel')).toBeNull();
    expect(shadow.querySelector(`[data-action="toggle-item-detail"][data-id="${queue[0].id}"]`).getAttribute('aria-expanded')).toBe('false');
  });

  it('toggles individual pages and applies a page range', () => {
    const queue = [makeItem(1)];
    const { shadow, splitSelections } = createHarness({ queue });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    const checkbox = shadow.querySelector('[data-action="split-toggle-page"][data-page="2"]');
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    expect(splitSelections[splitSelections.length - 1].patch).toEqual({ range: '', excludedPages: [2] });
    expect(shadow.querySelector('[data-split-page="2"]').className).toContain('is-excluded');

    input(shadow, '[data-split-range]', '2-4');
    click(shadow, '[data-action="split-apply-range"]');
    expect(splitSelections[splitSelections.length - 1].patch).toEqual({ range: '2-4', excludedPages: [] });
    expect(shadow.querySelectorAll('.ehD-split-page:not(.is-excluded)').length).toBe(3);

    input(shadow, '[data-split-range]', 'bad range');
    click(shadow, '[data-action="split-apply-range"]');
    expect(shadow.querySelector('.ehD-split-error').textContent).toContain('页码范围格式不正确');
  });

  it('shows loading, error, retry and show-more states for split pages', () => {
    const queue = [makeItem(1, { totalPages: 200 })];
    const { shadow, splitRequests } = createHarness({
      queue,
      splitPages: { loading: true, error: '', pages: [] },
      splitTotal: 200,
    });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    expect(shadow.querySelector('.ehD-split-empty').textContent).toContain('正在读取画廊页面');

    const pages = [];
    for (let i = 1; i <= 200; i++) pages.push({ index: i, name: `${String(i).padStart(3, '0')}.jpg`, thumb: `https://ehgt.org/t/${i}.jpg` });
    const second = createHarness({ queue: [makeItem(1, { totalPages: 200 })], splitPages: { loading: false, error: '', pages }, splitTotal: 200 });
    click(second.shadow, '[data-action="tab"][data-tab="list"]');
    click(second.shadow, '[data-action="toggle-split"]');
    expect(second.shadow.querySelectorAll('.ehD-split-page').length).toBe(150);
    expect(second.shadow.querySelector('[data-action="split-more"]').textContent).toContain('还有 50 页');
    click(second.shadow, '[data-action="split-more"]');
    expect(second.shadow.querySelectorAll('.ehD-split-page').length).toBe(200);

    const third = createHarness({ queue: [makeItem(1)], splitPages: { loading: false, error: 'network', pages: [] } });
    click(third.shadow, '[data-action="tab"][data-tab="list"]');
    click(third.shadow, '[data-action="toggle-split"]');
    expect(third.shadow.querySelector('.ehD-split-error').textContent).toContain('无法读取画廊页面');
    click(third.shadow, '[data-action="split-retry"]');
    expect(splitRequests.length).toBe(1);
    expect(third.splitRequests[third.splitRequests.length - 1].opts).toEqual({ force: true });
  });
});

describe('tabs and actions', () => {
  it('renders the listing tab for listing pages and forwards add/toggle actions', () => {
    const listing = [
      { gid: '4435713', token: '394ebf9d8b', url: 'https://ehentai.org/g/4435713/394ebf9d8b/', title: 'First', pages: 15, category: 'Doujinshi', uploader: 'u', thumb: '' },
      { gid: '4435725', token: 'a529d7c71d', url: 'https://ehentai.org/g/4435725/a529d7c71d/', title: 'Second', pages: 135, category: 'Misc', uploader: 'v', thumb: '' },
    ];
    const { shadow, actions } = createHarness({ scenario: 'listing', listing });
    expect(shadow.querySelector('.ehD-tab[data-tab="current"]').textContent).toContain('本页画廊');
    expect(shadow.querySelectorAll('.ehD-pick-row').length).toBe(2);
    expect(shadow.querySelector('.ehD-pick-meta').textContent).toContain('Doujinshi · 15 页');
    click(shadow, '[data-action="toggle-gallery"][data-gid="4435713"]');
    expect(actions[0]).toEqual({ action: 'toggle-gallery', payload: { id: null, gid: '4435713', page: null, tab: null } });
    click(shadow, '[data-action="add-all"]');
    expect(actions[1].action).toBe('add-all');
  });

  it('renders the current gallery tab with quota chips, warnings and actions', () => {
    const { shadow, actions } = createHarness({
      warnings: [{ tone: 'warn', text: 'Peak hours warning' }],
    });
    expect(shadow.querySelector('.ehD-gallery-title').textContent).toBe('Sample Gallery Title');
    const chips = Array.from(shadow.querySelectorAll('.ehD-chip')).map((chip) => chip.textContent);
    expect(chips).toContain('额度 1,200/5,000');
    expect(chips).toContain('可用额度 3,800');
    expect(chips).toContain('总额度 5,000');
    expect(chips).toContain('预计成本: 12');
    expect(shadow.querySelector('.ehD-inline-note--warn').textContent).toContain('Peak hours warning');
    click(shadow, '[data-action="collect-current"]');
    click(shadow, '[data-action="start-current"]');
    expect(actions.map((entry) => entry.action)).toEqual(['collect-current', 'start-current']);
  });

  it('renders the task well with metrics, page list and pause/cancel actions', () => {
    const pageStates = [];
    for (let i = 0; i < 5; i++) pageStates.push({ state: i < 2 ? 'done' : (i === 2 ? 'downloading' : (i === 3 ? 'failed' : 'waiting')), progress: i === 2 ? 0.5 : 0, name: `00${i + 1}.jpg`, realIndex: i + 1, retry: 0, error: i === 3 ? '失败！(网络错误)' : '' });
    const currentItem = makeItem(1, { status: 'downloading', progress: 40, downloaded: 2, failed: 1, totalPages: 5 });
    const { shadow, actions } = createHarness({
      queue: [currentItem],
      activeId: currentItem.id,
      currentItem,
      currentProgress: { done: 2, failed: 1, total: 5, percent: 40, speed: '1.8 MB/s', sizeMB: 24.3, pageStates, activity: { kind: 'downloading' } },
    });
    const well = shadow.querySelector('.ehD-task-well');
    expect(well).not.toBeNull();
    expect(well.querySelector('.ehD-state-pill').textContent).toBe('下载中 40%');
    expect(well.querySelector('.ehD-progress-head strong').textContent).toBe('40%');
    expect(well.querySelectorAll('.ehD-metric')[0].textContent).toContain('2成功');
    expect(well.querySelectorAll('.ehD-metric')[1].textContent).toContain('1失败');
    expect(well.querySelectorAll('.ehD-metric')[2].textContent).toContain('2待处理');
    expect(well.querySelectorAll('.ehD-metric')[3].textContent).toContain('1.8 MB/s');
    expect(well.querySelectorAll('.ehD-metric')[4].textContent).toContain('24.3 MB');
    expect(well.querySelectorAll('.ehD-page-row').length).toBe(5);
    expect(well.querySelector('.ehD-page-row--downloading .ehD-page-status').textContent).toBe('下载中…');
    expect(well.querySelector('.ehD-page-row--failed .ehD-page-status').textContent).toBe('失败！(网络错误)');
    expect(well.querySelector('[data-action="abort-page"]')).not.toBeNull();
    click(shadow, '[data-action="pause-current"]');
    click(shadow, '[data-action="cancel-current"]');
    click(shadow, '[data-action="force-save"]');
    expect(actions.map((entry) => entry.action)).toEqual(['pause-current', 'cancel-current', 'force-save']);
  });

  it('renders the result well for done and failed items', () => {
    const doneItem = makeItem(1, { status: 'done', progress: 100, downloaded: 15, totalPages: 15, sizeMB: 86.2, startedAt: 1000, finishedAt: 61000 });
    const done = createHarness({ queue: [doneItem], currentItem: doneItem, currentResult: { durationMs: 60000, pages: 15, sizeMB: 86.2 } });
    expect(done.shadow.querySelector('.ehD-state-pill--success').textContent).toBe('已完成');
    expect(done.shadow.querySelector('.ehD-task-note--success').textContent).toContain('15 页');
    expect(done.shadow.querySelector('.ehD-task-note--success').textContent).toContain('86.2 MB');
    expect(done.shadow.querySelector('.ehD-task-note--success').textContent).toContain('用时 1m 00s');
    click(done.shadow, '[data-action="redownload-current"]');
    expect(done.actions[0].action).toBe('redownload-current');

    const failedItem = makeItem(2, { status: 'failed', progress: 50, downloaded: 5, failed: 2, totalPages: 10, error: 'partial' });
    const failed = createHarness({ queue: [failedItem], currentItem: failedItem, currentResult: { failed: 2, done: 5, pages: 10 } });
    expect(failed.shadow.querySelector('.ehD-state-pill--danger').textContent).toBe('失败');
    expect(failed.shadow.querySelector('.ehD-task-note--danger').textContent).toContain('2 页失败，5 页已下载');
    click(failed.shadow, '[data-action="retry-current"]');
    expect(failed.actions[0].action).toBe('retry-current');
  });

  it('renders the empty list state and forwards the empty action', () => {
    const { shadow, actions } = createHarness({ scenario: 'listing' });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    expect(shadow.querySelector('.ehD-empty h3').textContent).toBe('清单还是空的');
    expect(shadow.querySelector('.ehD-list-foot')).toBeNull();
    click(shadow, '[data-action="add-all"]');
    expect(actions[0].action).toBe('add-all');
  });

  it('renders queue items with output name, cost, status and actions', () => {
    const queue = [
      makeItem(1, { status: 'downloading', progress: 66, downloaded: 9, failed: 1, totalPages: 15, speed: '1.8 MB/s' }),
      makeItem(2, { status: 'done', progress: 100, downloaded: 15, totalPages: 15, sizeMB: 86.2, finishedAt: 1700000000000 }),
      makeItem(3, { status: 'failed', progress: 7, downloaded: 6, failed: 1, pages: 84, totalPages: 84, error: 'network' }),
    ];
    const { shadow, actions } = createHarness({ queue, activeId: queue[0].id });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    const items = shadow.querySelectorAll('.ehD-queue-item');
    expect(items.length).toBe(3);
    expect(items[0].className).toContain('is-active');
    expect(items[0].querySelector('.ehD-queue-output').textContent).toContain('dir/Gallery 1.zip');
    expect(items[0].querySelector('.ehD-queue-meta').textContent).toContain('Doujinshi · 15 页');
    expect(items[0].querySelector('.ehD-queue-meta').textContent).not.toContain('预计成本');
    expect(items[0].querySelector('.ehD-queue-cost').textContent).toContain('预计成本: 12');
    expect(items[0].textContent.match(/预计成本/g).length).toBe(1);
    expect(items[0].querySelector('.ehD-state-pill').textContent).toBe('下载中 66%');
    expect(items[1].querySelector('.ehD-state-pill').textContent).toBe('已完成');
    expect(items[1].querySelector('.ehD-queue-detail').textContent).toContain('86.2 MB');
    expect(items[2].querySelector('.ehD-queue-detail').textContent).toContain('网络错误');
    expect(shadow.querySelector('.ehD-list-head .ehD-helper').textContent).toContain('3 个画廊 · 共 114 页');
    expect(shadow.querySelector('.ehD-list-head .ehD-helper').textContent).toContain('总额度 5,000 · 可用额度 3,800');
    expect(shadow.querySelector('.ehD-list-chips').textContent).toContain('预计成本: 24');
    click(shadow, '[data-action="pause-item"]');
    click(shadow, '[data-action="remove-item"]');
    click(shadow, '[data-action="open-split"]');
    expect(actions.map((entry) => entry.action)).toEqual(['pause-item', 'remove-item']);
    expect(actions[0].payload.id).toBe(queue[0].id);
    expect(actions[1].payload.id).toBe(queue[0].id);
  });

  it('windows long page lists to 40 rows with before/after notes', () => {
    const pageStates = [];
    for (let i = 0; i < 12345; i++) {
      pageStates.push({ state: i < 9 ? 'done' : (i === 9 ? 'downloading' : 'waiting'), progress: 0, name: `${String(i + 1).padStart(4, '0')}.jpg`, realIndex: i + 1 });
    }
    const currentItem = makeItem(1, { status: 'downloading', totalPages: 12345 });
    const { shadow } = createHarness({
      queue: [currentItem],
      activeId: currentItem.id,
      currentItem,
      currentProgress: { done: 9, failed: 0, total: 12345, percent: 0, speed: '', sizeMB: 0, pageStates, activity: { kind: 'downloading' } },
    });
    const rows = shadow.querySelectorAll('.ehD-page-row');
    expect(rows.length).toBe(40);
    const notes = Array.from(shadow.querySelectorAll('.ehD-page-list-note')).map((note) => note.textContent);
    expect(notes[0]).toContain('前面还有 6 页');
    expect(notes[1]).toContain('后面还有 12,299 页');
  });

  it('forwards option edits from the current tab and keeps file/folder fields out of it', () => {
    const { shadow, optionChanges } = createHarness();
    expect(shadow.getElementById('ehd-filename')).toBeNull();
    expect(shadow.getElementById('ehd-dirname')).toBeNull();
    input(shadow, '#ehd-range', '2-3');
    const checkbox = shadow.getElementById('ehd-number');
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    expect(optionChanges).toEqual([
      { key: 'range', value: '2-3' },
      { key: 'numberImages', value: true },
    ]);
  });

  it('renders a sprite cover thumbnail in the current gallery tab', () => {
    const { shadow } = createHarness({
      gallery: {
        gid: '4436003',
        token: '222b534d34',
        url: 'https://e-hentai.org/g/4436003/222b534d34/',
        title: 'Sprite Cover Gallery',
        subtitle: '',
        category: 'Doujinshi',
        uploader: 'uploader',
        pages: 6,
        thumb: 'https://ehgt.org/w/02/909/83100-vecs82f6.webp',
        thumbSprite: { x: 0, y: 0, w: 236, h: 375 },
      },
    });
    const cover = shadow.querySelector('.ehD-gallery .ehD-cover--sprite');
    expect(cover).not.toBeNull();
    expect(cover.querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('background-image:url("https://ehgt.org/w/02/909/83100-vecs82f6.webp")');
  });
});
