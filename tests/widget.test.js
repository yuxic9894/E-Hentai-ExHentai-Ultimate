import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mountWidget, scrollIntoViewMinimal, scrollIntoViewCenter, resolveViewerSwipe, computeRangeDialogPosition, computeMetaMenuPosition, resolvePanelDock, clampPanelPosition, panelExpandZoom } from '../src/ui/widget.js';
import { normalizeSetting } from '../src/core/settings.js';
import { resolveSelectedPages } from '../src/core/download-list.js';
import { renderListTab } from '../src/ui/panel-list.js';
import { setLanguage } from '../src/i18n/index.js';
import { downloadBlob } from '../src/core/zip/save.js';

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
    currentPages: overrides.currentPages || { loading: false, error: '', pages: [] },
    viewerImageMode: overrides.viewerImageMode || 'resample',
    viewerFullImage: overrides.viewerFullImage || null,
    viewerFlowImages: overrides.viewerFlowImages || null,
    pagesByKey: overrides.pagesByKey || {},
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
    listingCosts: overrides.listingCosts || {},
    itemCosts: overrides.itemCosts || {},
    currentItem: overrides.currentItem || null,
    currentProgress: overrides.currentProgress || null,
    currentResult: overrides.currentResult || null,
    activeProgress: overrides.activeProgress || null,
    logs: overrides.logs || [],
    listingDraftOptions: overrides.listingDraftOptions || {},
    currentRange: overrides.currentRange || '',
    warnings: overrides.warnings || [],
    limits: overrides.limits || { cur: 1200, total: 5000, available: 3800, suspended: false, ipBanned: false, loading: false },
    cost: overrides.cost || { cost: 12, normalCost: 12, leastCost: 15, gp: 3, isUsingGP: false, isUsingOriginal: true },
  };
  const actions = [];
  const optionChanges = [];
  const splitRequests = [];
  const currentPageRequests = [];
  const visiblePageReports = [];
  const splitSelections = [];
  const rangeApplies = [];
  const fullImageRetries = [];
  const refreshLimits = [];
  const savedSettings = [];
  const previewThemes = [];
  const previewLanguages = [];

  const widget = mountWidget({
    getSettings: () => state.settings,
    getViewModel: (ui) => {
      const queue = state.queue;
      const pagesFor = (key) => state.pagesByKey[key] || state.splitPages;
      const itemCosts = {};
      const itemOutputs = {};
      const queueByGid = {};
      queue.forEach((item) => {
        queueByGid[item.gid] = item;
        itemCosts[item.id] = state.itemCosts[item.id] || { cost: 12, estimated: true };
        itemOutputs[item.id] = { outputName: `dir/${item.title}.zip`, dirName: 'dir', fileName: item.title };
      });
      let splitItem = null;
      let splitPages = state.splitPages;
      let splitTotal = 0;
      let splitSelected = [];
      const listingDetailActive = state.scenario === 'listing' && ui.tab !== 'list' && (ui.listingSplitMode || ui.expandedListingGid);
      if (listingDetailActive) {
        const gid = ui.listingSplitMode ? ui.listingSplitSelectedGid : ui.expandedListingGid;
        let ref = state.listing.find((entry) => String(entry.gid) === String(gid)) || null;
        if (!ref && ui.listingSplitMode) ref = state.listing[0] || null;
        if (ref) {
          const detailKey = `listing:${ref.gid}`;
          splitItem = { ...ref, id: detailKey, totalPages: ref.pages, options: ref.options || { range: '', excludedPages: [] }, listing: true };
          splitPages = pagesFor(detailKey);
          splitTotal = Number(ref.pages) || (splitPages.pages ? splitPages.pages.length : 0);
          splitSelected = resolveSelectedPages(splitItem.options, splitTotal);
          itemCosts[detailKey] = state.itemCosts[detailKey] || { cost: 123, estimated: true };
          itemOutputs[detailKey] = { outputName: `dir/${ref.title}.zip`, dirName: 'dir', fileName: ref.title };
        }
      }
      else if ((ui.splitMode || ui.expandedItemId) && queue.length) {
        if (ui.splitMode) splitItem = queue.find((item) => item.id === ui.splitSelectedId) || queue[0];
        else splitItem = queue.find((item) => item.id === ui.expandedItemId) || null;
        state.splitItemId = splitItem ? splitItem.id : null;
        if (splitItem) {
          splitPages = pagesFor(splitItem.id);
          splitTotal = Number(splitItem.totalPages || splitItem.pages) || (splitPages.pages ? splitPages.pages.length : 0);
          splitSelected = resolveSelectedPages(splitItem.options, splitTotal);
        }
      }
      let viewer = null;
      if (ui.viewer && ui.viewer.source) {
        if (ui.viewer.source === 'current') {
          if (state.scenario === 'gallery' && String(state.gallery.gid) === String(ui.viewer.id)) {
            const pages = state.currentPages;
            viewer = {
              source: 'current',
              id: String(state.gallery.gid),
              detailKey: `current:${state.gallery.gid}`,
              gallery: state.gallery,
              pages,
              total: Number(state.gallery.pages) || (pages.pages ? pages.pages.length : 0),
              selected: [],
              index: 0,
              count: 1,
              prev: null,
              next: null,
              imageMode: state.viewerImageMode,
              fullImage: state.viewerFullImage,
              flowImages: state.viewerFlowImages,
              pageIndex: Number(ui.viewer.page) || 1,
            };
          }
        }
        else {
          const source = ui.viewer.source === 'listing' ? 'listing' : 'queue';
          const list = source === 'listing' ? state.listing : queue;
          const index = list.findIndex((entry) => (source === 'listing' ? String(entry.gid) : entry.id) === String(ui.viewer.id));
          if (index >= 0) {
            const entry = list[index];
            const detailKey = source === 'listing' ? `listing:${entry.gid}` : entry.id;
            const pages = pagesFor(detailKey);
            const total = source === 'listing' ? (Number(entry.pages) || (pages.pages ? pages.pages.length : 0)) : (Number(entry.totalPages || entry.pages) || (pages.pages ? pages.pages.length : 0));
            const target = (e) => e ? { source, id: source === 'listing' ? String(e.gid) : e.id, detailKey: source === 'listing' ? `listing:${e.gid}` : e.id, title: e.title || '', subtitle: e.subtitle || '', thumb: e.thumb || '', thumbSprite: e.thumbSprite || null } : null;
            viewer = {
              source,
              id: source === 'listing' ? String(entry.gid) : entry.id,
              detailKey,
              gallery: source === 'listing' ? { ...entry, id: detailKey, options: state.listingDraftOptions[String(entry.gid)] || entry.options || { range: '', excludedPages: [] } } : entry,
              pages,
              total,
              selected: [],
              index,
              count: list.length,
              prev: target(index > 0 ? list[index - 1] : null),
              next: target(index < list.length - 1 ? list[index + 1] : null),
              imageMode: state.viewerImageMode,
              fullImage: state.viewerFullImage,
              flowImages: state.viewerFlowImages,
              pageIndex: Number(ui.viewer.page) || 1,
            };
          }
        }
      }
      return {
        scenario: state.scenario,
        galleryTitleMode: state.settings['gallery-title'],
        gallery: state.scenario === 'gallery' ? state.gallery : null,
        currentPages: state.currentPages,
        currentPagesKey: state.scenario === 'gallery' && state.gallery ? `current:${state.gallery.gid}` : null,
        currentPageWindow: ui.currentPageWindow,
        currentItem: state.currentItem,
        currentProgress: state.currentProgress,
        currentResult: state.currentResult,
        currentStatusLabel: '',
        options: { range: state.currentRange || '', numberImages: false, fileName: '', dirName: '' },
        optionsOutputName: '12345_abcdef0123/Sample Gallery Title.zip',
        limits: state.limits,
        cost: state.cost,
        isPeak: false,
        warnings: state.warnings,
        pauseActions: null,
        retryCount: 3,
        listing: state.listing,
        listingDraftOptions: state.listingDraftOptions,
        listingAdded: 0,
        listingCosts: state.listingCosts,
        queue,
        queueByGid,
        activeId: state.activeId,
        queuePaused: state.queuePaused,
        activeProgress: state.activeProgress,
        itemCosts,
        itemOutputs,
        splitItem,
        splitPages,
        splitTotal,
        splitSelected,
        viewer,
        logs: state.logs,
        isFileSystemAccessSupported: true,
        favoriteCategories: overrides.favoriteCategories !== undefined ? overrides.favoriteCategories : null,
        favoriteAvailable: overrides.favoriteAvailable !== undefined ? overrides.favoriteAvailable : false,
        launcher: { text: '', tone: '' },
      };
    },
    onAction: (action, payload) => actions.push({ action, payload }),
    onOptionChange: (key, value) => optionChanges.push({ key, value }),
    onSaveSettings: (next) => {
      savedSettings.push(next);
      state.settings = normalizeSetting(next);
      state.viewerImageMode = state.settings['viewer-image'];
    },
    onPreviewTheme: (theme) => previewThemes.push(theme),
    onPreviewLanguage: (lang) => previewLanguages.push(lang),
    onSplitRequest: (id, opts) => splitRequests.push({ id, opts }),
    onCurrentPagesRequest: (force) => currentPageRequests.push({ force }),
    onVisiblePages: (key, pages) => visiblePageReports.push({ key, pages: [...pages] }),
    onViewerFullImageRetry: (page) => fullImageRetries.push(page),
    onRefreshLimits: () => refreshLimits.push(true),
    onSplitSelectionChange: (id, patch) => {
      splitSelections.push({ id, patch });
      if (String(id).startsWith('listing:')) {
        const gid = String(id).slice(8);
        const ref = state.listing.find((entry) => String(entry.gid) === gid);
        if (ref) ref.options = { ...(ref.options || { range: '', excludedPages: [] }), ...patch };
        return;
      }
      const item = state.queue.find((entry) => entry.id === id);
      if (item) item.options = { ...item.options, ...patch };
    },
    onRangeApply: (gid, patch, meta) => {
      rangeApplies.push({ gid, patch, meta });
      const item = state.queue.find((entry) => String(entry.gid) === String(gid));
      if (item) {
        item.options = { ...item.options, ...patch };
        return;
      }
      if (state.scenario === 'gallery' && state.gallery && String(state.gallery.gid) === String(gid)) {
        state.currentRange = patch.range || '';
        return;
      }
      state.listingDraftOptions[gid] = { ...(state.listingDraftOptions[gid] || { range: '', excludedPages: [] }), ...patch };
    },
  });

  return {
    widget,
    state,
    actions,
    optionChanges,
    splitRequests,
    currentPageRequests,
    visiblePageReports,
    splitSelections,
    rangeApplies,
    fullImageRetries,
    refreshLimits,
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

function clickComposed(shadow, selector) {
  const el = shadow.querySelector(selector);
  if (!el) throw new Error(`not found: ${selector}`);
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true }));
  return el;
}

function clickOutsidePage() {
  document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true }));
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
  window.localStorage.removeItem('ehd-panel-open');
  window.localStorage.removeItem('ehd-panel-expanded');
});

describe('widget shell', () => {
  it('persists minimized and expanded panel state across mounts', () => {
    const first = createHarness();
    expect(first.ui.open).toBe(true);
    expect(first.ui.panelExpanded).toBe(false);
    click(first.shadow, '[data-action="toggle-expand"]');
    expect(first.ui.panelExpanded).toBe(true);
    expect(window.localStorage.getItem('ehd-panel-expanded')).toBe('1');
    click(first.shadow, '[data-action="minimize"]');
    vi.advanceTimersByTime(200);
    expect(first.ui.open).toBe(false);
    expect(window.localStorage.getItem('ehd-panel-open')).toBe('0');
    first.widget.destroy();

    const second = createHarness();
    expect(second.ui.open).toBe(false);
    expect(second.ui.panelExpanded).toBe(true);
    expect(second.shadow.querySelector('.ehD-panel')).toBeNull();
    expect(second.shadow.querySelector('.ehD-launcher')).not.toBeNull();
    click(second.shadow, '[data-action="open-panel"]');
    expect(second.ui.open).toBe(true);
    expect(second.ui.panelExpanded).toBe(true);
    expect(window.localStorage.getItem('ehd-panel-open')).toBe('1');
    expect(second.shadow.querySelector('.ehD-panel--expanded')).not.toBeNull();
    second.widget.destroy();
  });

  it('mounts a shadow DOM host with style, panel, tabs and a persistent toast container', () => {
    const { shadow, widget } = createHarness();
    const host = widget.getHost();
    expect(host.id).toBe('ehd-root');
    expect(host.parentNode).toBe(document.documentElement);
    expect(shadow.querySelector('style')).not.toBeNull();
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    expect(shadow.querySelector('.ehD-panel-version').textContent).toBe('v2.0.97');
    expect(shadow.querySelectorAll('.ehD-tab').length).toBe(3);
    expect(shadow.getElementById('ehd-toasts')).not.toBeNull();
    expect(shadow.getElementById('ehd-widget').contains(shadow.getElementById('ehd-toasts'))).toBe(false);
    widget.destroy();
    expect(document.getElementById('ehd-root')).toBeNull();
  });

  it('attaches wheel listeners to the shadow layer instead of the shadow root so WebKit delivers them', () => {
    const wheelAdded = [];
    const wheelRemoved = [];
    const originalAdd = EventTarget.prototype.addEventListener;
    const originalRemove = EventTarget.prototype.removeEventListener;
    const addSpy = vi.spyOn(EventTarget.prototype, 'addEventListener').mockImplementation(function (type, listener, options) {
      if (type === 'wheel') wheelAdded.push({ target: this, listener, options });
      return originalAdd.call(this, type, listener, options);
    });
    let harness;
    try {
      harness = createHarness();
    } finally {
      addSpy.mockRestore();
    }
    const shadow = harness.widget.getShadow();
    const layer = shadow.querySelector('.ehD-layer');
    expect(layer).not.toBeNull();
    expect(wheelAdded.some((call) => call.target === shadow)).toBe(false);
    const layerAdded = wheelAdded.filter((call) => call.target === layer);
    expect(layerAdded).toHaveLength(2);
    expect(layerAdded.filter((call) => call.options && call.options.passive === true)).toHaveLength(1);
    expect(layerAdded.filter((call) => call.options && call.options.passive === false)).toHaveLength(1);
    const removeSpy = vi.spyOn(EventTarget.prototype, 'removeEventListener').mockImplementation(function (type, listener, options) {
      if (type === 'wheel') wheelRemoved.push({ target: this, listener, options });
      return originalRemove.call(this, type, listener, options);
    });
    try {
      harness.widget.destroy();
    } finally {
      removeSpy.mockRestore();
    }
    expect(wheelRemoved.some((call) => call.target === shadow)).toBe(false);
    expect(wheelRemoved.filter((call) => call.target === layer)).toHaveLength(2);
  });

  it('attaches touch listeners to the shadow layer instead of the shadow root so iOS Safari delivers them', () => {
    const touchTypes = ['touchstart', 'touchmove', 'touchend', 'touchcancel'];
    const touchAdded = [];
    const touchRemoved = [];
    const originalAdd = EventTarget.prototype.addEventListener;
    const originalRemove = EventTarget.prototype.removeEventListener;
    const addSpy = vi.spyOn(EventTarget.prototype, 'addEventListener').mockImplementation(function (type, listener, options) {
      if (touchTypes.includes(type)) touchAdded.push({ type, target: this, listener, options });
      return originalAdd.call(this, type, listener, options);
    });
    let harness;
    try {
      harness = createHarness();
    } finally {
      addSpy.mockRestore();
    }
    const shadow = harness.widget.getShadow();
    const layer = shadow.querySelector('.ehD-layer');
    expect(layer).not.toBeNull();
    expect(touchAdded.some((call) => call.target === shadow)).toBe(false);
    const layerAdded = touchAdded.filter((call) => call.target === layer);
    expect(layerAdded).toHaveLength(5);
    expect(layerAdded.filter((call) => call.type === 'touchstart')).toHaveLength(1);
    expect(layerAdded.filter((call) => call.type === 'touchend')).toHaveLength(1);
    expect(layerAdded.filter((call) => call.type === 'touchcancel')).toHaveLength(1);
    const touchMoves = layerAdded.filter((call) => call.type === 'touchmove');
    expect(touchMoves).toHaveLength(2);
    expect(touchMoves.filter((call) => call.options && call.options.passive === false)).toHaveLength(1);
    expect(touchMoves.filter((call) => call.options && call.options.passive === true)).toHaveLength(1);
    const removeSpy = vi.spyOn(EventTarget.prototype, 'removeEventListener').mockImplementation(function (type, listener, options) {
      if (touchTypes.includes(type)) touchRemoved.push({ type, target: this, listener, options });
      return originalRemove.call(this, type, listener, options);
    });
    try {
      harness.widget.destroy();
    } finally {
      removeSpy.mockRestore();
    }
    expect(touchRemoved.some((call) => call.target === shadow)).toBe(false);
    expect(touchRemoved.filter((call) => call.target === layer)).toHaveLength(5);
  });

  it('renders the account status strip in flow under the tabs with quota, IP status, updated time and refresh', () => {
    const { shadow, widget } = createHarness({
      limits: {
        cur: 1234,
        total: 5000,
        available: 3766,
        suspended: false,
        ipBanned: false,
        loading: false,
        timestamp: Date.UTC(2026, 11, 28, 11, 40),
        ipBanExpiresAt: 0,
        ipBanRemainingMs: 0,
      },
    });
    const panel = shadow.querySelector('.ehD-panel');
    const children = Array.from(panel.children);
    expect(children[1].classList.contains('ehD-tabs-row')).toBe(true);
    expect(children[2].id).toBe('ehd-account-strip');
    expect(children[3].classList.contains('ehD-panel-scroll')).toBe(true);
    const strip = shadow.getElementById('ehd-account-strip');
    expect(strip.classList.contains('is-collapsed')).toBe(false);
    expect(strip.textContent).toContain('图片配额');
    expect(strip.textContent).toContain('1,234/5,000');
    expect(strip.textContent).toContain('可用 3,766');
    expect(strip.textContent).toContain('IP 状态');
    expect(strip.textContent).toContain('正常');
    expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('ok');
    expect(strip.querySelector('.ehD-account-updated').textContent).toMatch(/\d{2}:\d{2}/);
    expect(strip.querySelector('[data-action="refresh-limits"]')).not.toBeNull();
    const toggle = shadow.querySelector('[data-action="toggle-account-strip"]');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.querySelector('circle')).not.toBeNull();
    expect(toggle.querySelector('path')).not.toBeNull();
    expect(shadow.querySelector('.ehD-account-dot').dataset.tone).toBe('ok');
    widget.destroy();
  });

  it('auto-hides the account strip after 7s and reopens it with a fresh limits request', () => {
    const { shadow, widget, refreshLimits } = createHarness();
    const strip = shadow.getElementById('ehd-account-strip');
    expect(strip.classList.contains('is-collapsed')).toBe(false);
    vi.advanceTimersByTime(6999);
    expect(strip.classList.contains('is-collapsed')).toBe(false);
    vi.advanceTimersByTime(1);
    expect(strip.classList.contains('is-collapsed')).toBe(true);
    expect(shadow.querySelector('[data-action="toggle-account-strip"]').getAttribute('aria-expanded')).toBe('false');
    const before = refreshLimits.length;
    click(shadow, '[data-action="toggle-account-strip"]');
    expect(refreshLimits.length).toBe(before + 1);
    expect(shadow.getElementById('ehd-account-strip').classList.contains('is-collapsed')).toBe(false);
    expect(shadow.querySelector('[data-action="toggle-account-strip"]').getAttribute('aria-expanded')).toBe('true');
    vi.advanceTimersByTime(7000);
    expect(shadow.getElementById('ehd-account-strip').classList.contains('is-collapsed')).toBe(true);
    click(shadow, '[data-action="toggle-account-strip"]');
    expect(shadow.getElementById('ehd-account-strip').classList.contains('is-collapsed')).toBe(false);
    click(shadow, '[data-action="toggle-account-strip"]');
    expect(shadow.getElementById('ehd-account-strip').classList.contains('is-collapsed')).toBe(true);
    widget.destroy();
  });

  it('pauses account strip auto-hide while the pointer is inside the panel or focused in the strip and restarts on leave', () => {
    const { shadow, widget } = createHarness();
    const strip = shadow.getElementById('ehd-account-strip');
    const panel = shadow.querySelector('.ehD-panel');
    panel.dispatchEvent(new MouseEvent('mouseenter'));
    strip.dispatchEvent(new MouseEvent('mouseleave'));
    vi.advanceTimersByTime(10000);
    expect(strip.classList.contains('is-collapsed')).toBe(false);
    panel.dispatchEvent(new MouseEvent('mouseleave'));
    vi.advanceTimersByTime(6999);
    expect(strip.classList.contains('is-collapsed')).toBe(false);
    vi.advanceTimersByTime(1);
    expect(strip.classList.contains('is-collapsed')).toBe(true);

    click(shadow, '[data-action="toggle-account-strip"]');
    const reopened = shadow.getElementById('ehd-account-strip');
    const refreshBtn = reopened.querySelector('[data-action="refresh-limits"]');
    const updated = reopened.querySelector('.ehD-account-updated');
    refreshBtn.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    vi.advanceTimersByTime(10000);
    expect(reopened.classList.contains('is-collapsed')).toBe(false);
    refreshBtn.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: updated }));
    vi.advanceTimersByTime(8000);
    expect(reopened.classList.contains('is-collapsed')).toBe(false);
    refreshBtn.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));
    vi.advanceTimersByTime(6999);
    expect(reopened.classList.contains('is-collapsed')).toBe(false);
    vi.advanceTimersByTime(1);
    expect(reopened.classList.contains('is-collapsed')).toBe(true);
    widget.destroy();
  });

  it('refreshes limits from the strip button and resets the auto-hide countdown', () => {
    const { shadow, widget, refreshLimits } = createHarness();
    vi.advanceTimersByTime(4000);
    const btn = shadow.querySelector('[data-action="refresh-limits"]');
    click(shadow, '[data-action="refresh-limits"]');
    expect(refreshLimits.length).toBe(1);
    expect(btn.disabled).toBe(true);
    expect(btn.querySelector('.ehD-icon').classList.contains('is-spinning')).toBe(true);
    vi.advanceTimersByTime(6000);
    expect(shadow.getElementById('ehd-account-strip').classList.contains('is-collapsed')).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(shadow.getElementById('ehd-account-strip').classList.contains('is-collapsed')).toBe(true);
    widget.destroy();
  });

  it('shows IP ban remaining time, suspended, loading and unknown states in the strip', () => {
    const cases = [
      {
        limits: { suspended: false, ipBanned: true, cur: null, total: null, available: null, loading: false, timestamp: Date.now(), ipBanExpiresAt: Date.now() + 3599000, ipBanRemainingMs: 3599000 },
        text: '受限 · 剩余 59 分钟',
        tone: 'warn',
      },
      {
        limits: { suspended: false, ipBanned: true, cur: null, total: null, available: null, loading: false, timestamp: Date.now(), ipBanExpiresAt: Date.now() + 9000000, ipBanRemainingMs: 9000000 },
        text: '受限 · 剩余 2 小时 30 分钟',
        tone: 'warn',
      },
      {
        limits: { suspended: false, ipBanned: true, cur: null, total: null, available: null, loading: false, timestamp: Date.now(), ipBanExpiresAt: 0, ipBanRemainingMs: 0 },
        text: '受限 (IP 被暂时封禁)',
        tone: 'warn',
      },
      {
        limits: { suspended: true, ipBanned: false, cur: null, total: null, available: null, loading: false, timestamp: Date.now(), ipBanExpiresAt: 0, ipBanRemainingMs: 0 },
        text: '账号被暂停',
        tone: 'danger',
      },
      {
        limits: { suspended: false, ipBanned: false, cur: null, total: null, available: null, loading: true, timestamp: 0, ipBanExpiresAt: 0, ipBanRemainingMs: 0 },
        text: '加载中',
        tone: 'muted',
      },
      {
        limits: { suspended: false, ipBanned: false, cur: null, total: null, available: null, loading: false, timestamp: 0, ipBanExpiresAt: 0, ipBanRemainingMs: 0 },
        text: '未知',
        tone: 'muted',
      },
    ];
    for (const entry of cases) {
      const { shadow, widget } = createHarness({ limits: entry.limits });
      const ip = shadow.querySelector('.ehD-account-ip');
      expect(ip.textContent).toContain(entry.text);
      expect(ip.dataset.tone).toBe(entry.tone);
      expect(shadow.querySelector('.ehD-account-dot').dataset.tone).toBe(entry.tone);
      widget.destroy();
    }
  });

  it('shows IP-based quota and normal or 1280x restricted IP status in the strip', () => {
    const base = { suspended: false, ipBanned: false, cur: null, total: null, available: null, loading: false, timestamp: Date.now(), ipBanExpiresAt: 0, ipBanRemainingMs: 0 };
    const unrestricted = createHarness({ limits: { ...base, mode: 'ip', restricted: false } });
    let strip = unrestricted.shadow.getElementById('ehd-account-strip');
    expect(strip.textContent).toContain('图片配额');
    expect(strip.textContent).toContain('按 IP 计算 (不显示具体数值)');
    expect(strip.textContent).toContain('IP 状态');
    expect(strip.textContent).toContain('正常');
    expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('ok');
    expect(unrestricted.shadow.querySelector('.ehD-account-dot').dataset.tone).toBe('ok');
    unrestricted.widget.destroy();

    const restricted = createHarness({ limits: { ...base, mode: 'ip', restricted: true } });
    strip = restricted.shadow.getElementById('ehd-account-strip');
    expect(strip.textContent).toContain('按 IP 计算 (不显示具体数值)');
    expect(strip.textContent).toContain('受限 (1280x)');
    expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
    expect(restricted.shadow.querySelector('.ehD-account-dot').dataset.tone).toBe('warn');
    restricted.widget.destroy();
  });

  it('keeps cached IP-based quota visible while refreshing', () => {
    const { shadow, widget } = createHarness({
      limits: {
        mode: 'ip',
        restricted: false,
        suspended: false,
        ipBanned: false,
        cur: null,
        total: null,
        available: null,
        loading: true,
        timestamp: Date.now(),
        ipBanExpiresAt: 0,
        ipBanRemainingMs: 0,
      },
    });
    const strip = shadow.getElementById('ehd-account-strip');
    expect(strip.textContent).toContain('按 IP 计算 (不显示具体数值)');
    expect(strip.textContent).toContain('正常');
    expect(strip.textContent).not.toContain('加载中…');
    const refresh = strip.querySelector('[data-action="refresh-limits"]');
    expect(refresh.disabled).toBe(true);
    expect(refresh.querySelector('.ehD-icon').classList.contains('is-spinning')).toBe(true);
    widget.destroy();
  });

  it('reopens the account strip and refreshes limits when the panel is reopened', () => {
    const { shadow, widget, refreshLimits } = createHarness();
    vi.advanceTimersByTime(7000);
    expect(shadow.getElementById('ehd-account-strip').classList.contains('is-collapsed')).toBe(true);
    click(shadow, '[data-action="minimize"]');
    vi.advanceTimersByTime(160);
    expect(shadow.querySelector('.ehD-panel')).toBeNull();
    click(shadow, '[data-action="open-panel"]');
    expect(refreshLimits.length).toBe(1);
    const strip = shadow.getElementById('ehd-account-strip');
    expect(strip.classList.contains('is-collapsed')).toBe(false);
    vi.advanceTimersByTime(7000);
    expect(shadow.getElementById('ehd-account-strip').classList.contains('is-collapsed')).toBe(true);
    widget.destroy();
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

  it('labels the launcher as EH Ultimate in every language', () => {
    const { shadow, widget } = createHarness();
    click(shadow, '[data-action="minimize"]');
    vi.advanceTimersByTime(160);
    const launcher = shadow.querySelector('.ehD-launcher');
    expect(launcher.querySelector('.ehD-launcher-label').textContent).toBe('EH Ultimate');
    expect(launcher.getAttribute('title')).toBe('打开 EH Ultimate');
    expect(launcher.getAttribute('aria-label')).toBe('打开 EH Ultimate');
    setLanguage('en');
    widget.refresh();
    const enLauncher = shadow.querySelector('.ehD-launcher');
    expect(enLauncher.querySelector('.ehD-launcher-label').textContent).toBe('EH Ultimate');
    expect(enLauncher.getAttribute('title')).toBe('Open EH Ultimate');
    expect(enLauncher.getAttribute('aria-label')).toBe('Open EH Ultimate');
    setLanguage('zh-CN');
    widget.destroy();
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

  it('preserves focus, input node and value across re-renders', () => {
    const { widget, shadow } = createHarness();
    const range = shadow.getElementById('ehd-range');
    range.focus();
    range.value = '1-5';
    range.setSelectionRange(1, 3);
    widget.refresh();
    const next = shadow.getElementById('ehd-range');
    expect(next).toBe(range);
    expect(shadow.activeElement).toBe(range);
    expect(range.value).toBe('1-5');
    expect(range.selectionStart).toBe(1);
    expect(range.selectionEnd).toBe(3);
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

describe('stable DOM across download progress updates', () => {
  function progressHarness(overrides = {}) {
    const pageStates = Array.from({ length: 15 }, (_, i) => ({
      state: i === 0 ? 'downloading' : 'waiting',
      progress: i === 0 ? 0.2 : 0,
      name: `p${i + 1}.jpg`,
      realIndex: i + 1,
    }));
    const currentItem = makeItem(1, { status: 'downloading', progress: 10, totalPages: 15 });
    const state = {
      currentItem,
      currentProgress: {
        done: 0,
        failed: 0,
        total: 15,
        percent: 10,
        speed: '100 KB/s',
        sizeMB: 1,
        pageStates,
        activity: { kind: 'downloading' },
      },
      ...overrides,
    };
    const harness = createHarness({
      queue: [currentItem],
      activeId: currentItem.id,
      currentItem: state.currentItem,
      currentProgress: state.currentProgress,
      ...overrides,
    });
    return { ...harness, pageStates };
  }

  it('keeps panel shell, tab buttons, inputs and scroll positions across progress refreshes', () => {
    const harness = progressHarness();
    const { widget, shadow, ui, pageStates } = harness;
    const panel = shadow.getElementById('ehd-panel');
    const header = shadow.querySelector('.ehD-panel-header');
    const tabsRow = shadow.querySelector('.ehD-tabs-row');
    const tabs = Array.from(shadow.querySelectorAll('.ehD-tab'));
    const strip = shadow.getElementById('ehd-account-strip');
    const scroll = shadow.querySelector('.ehD-panel-scroll');
    const range = shadow.getElementById('ehd-range');
    const pageList = shadow.getElementById('ehd-page-list');
    const firstRow = shadow.querySelector('.ehD-page-row');
    const secondRow = shadow.querySelectorAll('.ehD-page-row')[1];
    scroll.scrollTop = 120;
    pageList.scrollTop = 40;
    range.focus();
    range.value = '1-5';
    range.setSelectionRange(1, 3);

    pageStates[0].progress = 0.8;
    harness.state.currentProgress = {
      ...harness.state.currentProgress,
      percent: 40,
      speed: '200 KB/s',
      sizeMB: 2,
    };
    widget.refresh();

    expect(shadow.getElementById('ehd-panel')).toBe(panel);
    expect(shadow.querySelector('.ehD-panel-header')).toBe(header);
    expect(shadow.querySelector('.ehD-tabs-row')).toBe(tabsRow);
    expect(shadow.getElementById('ehd-account-strip')).toBe(strip);
    expect(shadow.querySelector('.ehD-panel-scroll')).toBe(scroll);
    expect(shadow.getElementById('ehd-range')).toBe(range);
    expect(shadow.getElementById('ehd-page-list')).toBe(pageList);
    expect(shadow.querySelector('.ehD-page-row')).toBe(firstRow);
    expect(shadow.querySelectorAll('.ehD-page-row')[1]).toBe(secondRow);
    expect(Array.from(shadow.querySelectorAll('.ehD-tab'))).toEqual(tabs);
    expect(shadow.querySelector('.ehD-progress-head strong').textContent).toBe('40%');
    expect(shadow.querySelector('.ehD-progress-fill').getAttribute('style')).toBe('width:40%');
    expect(firstRow.querySelector('.ehD-page-pct').textContent).toBe('80%');
    expect(firstRow.querySelector('.ehD-page-track i').getAttribute('style')).toBe('width:80%');
    expect(shadow.activeElement).toBe(range);
    expect(range.value).toBe('1-5');
    expect(range.selectionStart).toBe(1);
    expect(range.selectionEnd).toBe(3);
    expect(scroll.scrollTop).toBe(120);
    expect(pageList.scrollTop).toBe(40);

    tabs[1].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(ui.tab).toBe('list');
    expect(shadow.querySelector('.ehD-tab[data-tab="list"]')).toBe(tabs[1]);
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(shadow.getElementById('ehd-panel')).toBe(panel);
    expect(shadow.querySelector('.ehD-panel-header')).toBe(header);
    expect(shadow.querySelector('.ehD-tabs-row')).toBe(tabsRow);
    expect(shadow.getElementById('ehd-account-strip')).toBe(strip);

    tabs[0].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(ui.tab).toBe('current');
    expect(shadow.querySelector('.ehD-tab[data-tab="current"]')).toBe(tabs[0]);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
  });

  it('keeps queue item progress nodes stable across progress refreshes', () => {
    const currentItem = makeItem(1, { status: 'downloading', progress: 10, totalPages: 10 });
    const queued = makeItem(2, { status: 'queued', totalPages: 10 });
    const { widget, shadow, state } = createHarness({
      queue: [currentItem, queued],
      activeId: currentItem.id,
      currentItem,
      activeProgress: { done: 1, failed: 0, total: 10, percent: 10, speed: '50 KB/s', sizeMB: 0.5, pageStates: [], activity: { kind: 'downloading' } },
    });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    const item = shadow.querySelector(`.ehD-queue-item[data-item-id="${currentItem.id}"]`);
    const fill = item.querySelector('.ehD-progress-fill');
    const status = item.querySelector('.ehD-queue-detail');
    const panel = shadow.getElementById('ehd-panel');
    currentItem.downloaded = 5;
    state.activeProgress = { ...state.activeProgress, done: 5, percent: 50, speed: '80 KB/s', sizeMB: 2.5 };
    widget.refresh();
    expect(shadow.querySelector(`.ehD-queue-item[data-item-id="${currentItem.id}"]`)).toBe(item);
    expect(item.querySelector('.ehD-progress-fill')).toBe(fill);
    expect(item.querySelector('.ehD-queue-detail')).toBe(status);
    expect(fill.getAttribute('style')).toBe('width:50%');
    expect(status.textContent).toBe('5/10 页 · 80 KB/s');
    expect(shadow.getElementById('ehd-panel')).toBe(panel);
  });

  it('keeps per-image progress rows stable while updating their bars in the list tab', () => {
    const currentItem = makeItem(1, { status: 'downloading', progress: 20, totalPages: 3 });
    const pageStates = [
      { state: 'downloading', progress: 0.2, name: '001.jpg', realIndex: 1 },
      { state: 'retrying', progress: 0.4, name: '002.jpg', realIndex: 2, retry: 1 },
      { state: 'failed', progress: 0, name: '003.jpg', realIndex: 3, error: '失败！(网络错误)' },
    ];
    const { widget, shadow, state } = createHarness({
      queue: [currentItem],
      activeId: currentItem.id,
      currentItem,
      activeProgress: { done: 0, failed: 1, total: 3, percent: 20, pageStates },
    });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    const pages = shadow.querySelector('.ehD-queue-pages .ehD-page-list--queue');
    const rows = Array.from(pages.querySelectorAll('.ehD-page-row'));
    const firstFill = rows[0].querySelector('.ehD-page-track i');
    const failedMark = rows[2].querySelector('.ehD-page-fail-mark');
    expect(rows.length).toBe(3);
    expect(failedMark.textContent).toBe('!');
    pageStates[0].progress = 0.7;
    pageStates[1].state = 'downloading';
    pageStates[1].progress = 0.6;
    state.activeProgress = { ...state.activeProgress, percent: 50, pageStates };
    widget.refresh();
    expect(shadow.querySelector('.ehD-queue-pages .ehD-page-list--queue')).toBe(pages);
    expect(Array.from(pages.querySelectorAll('.ehD-page-row'))).toEqual(rows);
    expect(rows[0].querySelector('.ehD-page-track i')).toBe(firstFill);
    expect(firstFill.getAttribute('style')).toBe('width:70%');
    expect(rows[1].className).toContain('ehD-page-row--downloading');
    expect(rows[2].querySelector('.ehD-page-fail-mark')).toBe(failedMark);
  });

  it('keeps account strip hover pause and auto-hide timer across progress refreshes', () => {
    const { widget, shadow } = progressHarness();
    const panel = shadow.querySelector('.ehD-panel');
    const strip = shadow.getElementById('ehd-account-strip');
    expect(strip.classList.contains('is-collapsed')).toBe(false);
    vi.advanceTimersByTime(3000);
    widget.refresh();
    vi.advanceTimersByTime(4000);
    expect(shadow.getElementById('ehd-account-strip')).toBe(strip);
    expect(strip.classList.contains('is-collapsed')).toBe(true);

    click(shadow, '[data-action="toggle-account-strip"]');
    expect(shadow.getElementById('ehd-account-strip')).toBe(strip);
    expect(strip.classList.contains('is-collapsed')).toBe(false);
    panel.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }));
    vi.advanceTimersByTime(8000);
    widget.refresh();
    vi.advanceTimersByTime(8000);
    expect(strip.classList.contains('is-collapsed')).toBe(false);
    panel.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }));
    vi.advanceTimersByTime(7000);
    expect(strip.classList.contains('is-collapsed')).toBe(true);
  });

  it('preserves settings and split range inputs across progress refreshes', () => {
    const { widget, shadow } = progressHarness();
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    const panel = shadow.getElementById('ehd-panel');
    const header = shadow.querySelector('.ehD-panel-header');
    const tabsRow = shadow.querySelector('.ehD-tabs-row');
    const threadCount = shadow.querySelector('[data-setting="thread-count"]');
    threadCount.focus();
    threadCount.value = '9';
    threadCount.dispatchEvent(new Event('input', { bubbles: true }));
    expect(shadow.querySelector('.ehD-dirty-dot')).toBeNull();
    widget.refresh();
    expect(shadow.querySelector('[data-setting="thread-count"]')).toBe(threadCount);
    expect(threadCount.value).toBe('9');
    expect(shadow.activeElement).toBe(threadCount);
    expect(shadow.getElementById('ehd-panel')).toBe(panel);
    expect(shadow.querySelector('.ehD-panel-header')).toBe(header);
    expect(shadow.querySelector('.ehD-tabs-row')).toBe(tabsRow);

    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    const splitList = shadow.querySelector('.ehD-split-list');
    const splitDetail = shadow.querySelector('.ehD-split-detail');
    const splitRange = shadow.querySelector('[data-split-range]');
    splitList.scrollTop = 120;
    splitDetail.scrollTop = 80;
    splitRange.focus();
    splitRange.value = '2-4';
    splitRange.dispatchEvent(new Event('input', { bubbles: true }));
    widget.refresh();
    expect(shadow.querySelector('.ehD-split-list')).toBe(splitList);
    expect(shadow.querySelector('.ehD-split-detail')).toBe(splitDetail);
    expect(shadow.querySelector('[data-split-range]')).toBe(splitRange);
    expect(splitRange.value).toBe('2-4');
    expect(shadow.activeElement).toBe(splitRange);
    expect(splitList.scrollTop).toBe(120);
    expect(splitDetail.scrollTop).toBe(80);
  });

  it('renders localized log entries in the dedicated log tab and forwards clear-logs', () => {
    const logs = [
      { id: 1, timestamp: new Date(2026, 11, 28, 9, 5, 7).getTime(), key: 'log.gallery.start', params: { title: 'Sample' }, level: 'info' },
      { id: 2, timestamp: new Date(2026, 11, 28, 9, 5, 8).getTime(), key: 'log.page.failed', params: { page: 2, reason: '网络错误' }, level: 'error' },
    ];
    const { widget, shadow, state, actions } = createHarness({ logs });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    expect(shadow.querySelector('.ehD-log')).toBeNull();
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(shadow.querySelector('.ehD-log')).toBeNull();
    click(shadow, '[data-action="settings-tab"][data-subtab="log"]');
    expect(widget.getUi().settingsTab).toBe('log');
    expect(shadow.querySelector('[data-action="toggle-log"]')).toBeNull();
    expect(shadow.querySelector('.ehD-log-count').textContent).toBe('2');
    const body = shadow.getElementById('ehd-log-body');
    expect(body).not.toBeNull();
    expect(Array.from(body.querySelectorAll('.ehD-log-row')).length).toBe(2);
    expect(body.querySelector('.ehD-log-text').textContent).toBe('开始下载：Sample');
    expect(body.querySelector('.ehD-log-row--error .ehD-log-text').textContent).toBe('第 2 页：网络错误');
    click(shadow, '[data-action="clear-logs"]');
    expect(actions[actions.length - 1].action).toBe('clear-logs');
    state.logs = [];
    widget.refresh();
    expect(shadow.querySelector('.ehD-log-empty').textContent).toBe('暂无日志');
    expect(shadow.querySelector('[data-action="clear-logs"]').disabled).toBe(true);
    click(shadow, '[data-action="settings-tab"][data-subtab="advanced"]');
    expect(shadow.querySelector('.ehD-log')).toBeNull();
    expect(shadow.querySelector('[data-action="feedback"]')).not.toBeNull();
  });

  it('auto-scrolls the log body in the dedicated log tab to the newest entry', () => {
    const logs = [{ id: 1, timestamp: 1000, key: 'log.gallery.start', params: { title: 'Sample' }, level: 'info' }];
    const { widget, shadow, state } = createHarness({ logs });
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    click(shadow, '[data-action="settings-tab"][data-subtab="log"]');
    const body = shadow.getElementById('ehd-log-body');
    Object.defineProperty(body, 'scrollHeight', { configurable: true, value: 480 });
    body.scrollTop = 0;
    state.logs = logs.concat([{ id: 2, timestamp: 2000, key: 'log.page.done', params: { page: 1, name: '001.jpg' }, level: 'success' }]);
    widget.refresh();
    expect(shadow.getElementById('ehd-log-body')).toBe(body);
    expect(body.scrollTop).toBe(480);
    expect(body.querySelectorAll('.ehD-log-row').length).toBe(2);
  });

  it('preserves the viewer and filmstrip scroll across progress refreshes', () => {
    const pages = Array.from({ length: 5 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: `https://ehgt.org/${i + 1}.jpg` }));
    const currentItem = makeItem(1, { status: 'downloading', progress: 10, totalPages: 5 });
    const { widget, shadow, state } = createHarness({
      queue: [currentItem],
      activeId: currentItem.id,
      currentItem,
      currentProgress: { done: 0, failed: 0, total: 5, percent: 10, speed: '100 KB/s', sizeMB: 1, pageStates: [], activity: { kind: 'downloading' } },
      pagesByKey: { [currentItem.id]: { loading: false, error: '', pages } },
      splitTotal: 5,
    });
    widget.openViewer({ source: 'queue', id: currentItem.id, page: 1, detailKey: currentItem.id });
    const viewer = shadow.querySelector('.ehD-viewer');
    const track = shadow.querySelector('.ehD-viewer-strip-track');
    const current = shadow.querySelector('.ehD-viewer-strip-page.is-current');
    track.getBoundingClientRect = () => ({ left: 0, width: 300, right: 300, top: 0, bottom: 0, height: 0 });
    current.getBoundingClientRect = () => ({ left: 100, width: 40, right: 140, top: 0, bottom: 0, height: 0 });
    track.scrollLeft = 120;
    state.currentProgress = { ...state.currentProgress, percent: 40, speed: '200 KB/s' };
    widget.refresh();
    expect(shadow.querySelector('.ehD-viewer')).toBe(viewer);
    expect(shadow.querySelector('.ehD-viewer-strip-track')).toBe(track);
    expect(shadow.querySelector('.ehD-viewer-strip-page.is-current')).toBe(current);
    expect(track.scrollLeft).toBe(120);
  });
});

describe('settings tab', () => {
  it('auto-saves segment changes immediately and previews theme/language', () => {
    const { shadow, savedSettings, previewThemes, previewLanguages } = createHarness();
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(shadow.querySelector('[data-action="settings-save"]')).toBeNull();
    expect(shadow.querySelector('[data-action="settings-cancel"]')).toBeNull();
    expect(shadow.querySelector('.ehD-dirty-dot')).toBeNull();
    expect(shadow.querySelector('.ehD-panel-footer')).toBeNull();
    click(shadow, '[data-action="set-theme"][data-value="dark"]');
    expect(previewThemes).toEqual(['dark']);
    expect(savedSettings[savedSettings.length - 1].theme).toBe('dark');
    click(shadow, '[data-action="set-lang"][data-value="en"]');
    expect(previewLanguages).toEqual(['en']);
    expect(savedSettings[savedSettings.length - 1].language).toBe('en');
    click(shadow, '[data-action="set-lang"][data-value="auto"]');
    expect(previewLanguages).toEqual(['en', 'auto']);
    expect(savedSettings[savedSettings.length - 1].language).toBe('auto');
    click(shadow, '[data-action="set-download-image"][data-value="resample"]');
    expect(savedSettings[savedSettings.length - 1]['download-image']).toBe('resample');
    expect(shadow.querySelector('[data-action="set-download-image"][data-value="resample"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-convert-image"][data-value="none"]').getAttribute('aria-checked')).toBe('true');
    click(shadow, '[data-action="set-convert-image"][data-value="jpeg"]');
    expect(savedSettings[savedSettings.length - 1]['convert-image']).toBe('jpeg');
    expect(shadow.querySelector('[data-action="set-convert-image"][data-value="jpeg"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-convert-image"][data-value="none"]').getAttribute('aria-checked')).toBe('false');
    click(shadow, '[data-action="set-convert-image"][data-value="png"]');
    expect(savedSettings[savedSettings.length - 1]['convert-image']).toBe('png');
    expect(shadow.querySelector('[data-action="set-convert-image"][data-value="png"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-convert-image"][data-value="jpeg"]').getAttribute('aria-checked')).toBe('false');
    expect(shadow.querySelector('[data-action="set-download-image"]').closest('.ehD-setting-row')).toBe(shadow.querySelector('[data-action="set-convert-image"]').closest('.ehD-setting-row'));
    expect(shadow.querySelector('[data-action="set-theme"]').closest('.ehD-setting-row')).toBe(shadow.querySelector('[data-action="set-lang"]').closest('.ehD-setting-row'));
    click(shadow, '[data-action="settings-tab"][data-subtab="viewer"]');
    expect(shadow.querySelector('[data-setting="thread-count"]')).toBeNull();
    click(shadow, '[data-action="set-viewer-image"][data-value="full"]');
    expect(savedSettings[savedSettings.length - 1]['viewer-image']).toBe('full');
    click(shadow, '[data-action="set-viewer-reading"][data-value="continuous"]');
    expect(savedSettings[savedSettings.length - 1]['viewer-reading']).toBe('continuous');
    expect(shadow.querySelector('[data-action="set-viewer-reading"][data-value="continuous"]').getAttribute('aria-checked')).toBe('true');
    click(shadow, '[data-action="set-viewer-reading"][data-value="single"]');
    expect(savedSettings[savedSettings.length - 1]['viewer-reading']).toBe('single');
  });

  it('saves number, text and checkbox inputs on change rather than input', () => {
    const { shadow, savedSettings } = createHarness({ settings: { 'number-images': true, 'number-separator': '：' } });
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    const threadCount = shadow.querySelector('[data-setting="thread-count"]');
    threadCount.value = '9';
    threadCount.dispatchEvent(new Event('input', { bubbles: true }));
    expect(savedSettings.length).toBe(0);
    threadCount.dispatchEvent(new Event('change', { bubbles: true }));
    expect(savedSettings.length).toBe(1);
    expect(savedSettings[0]['thread-count']).toBe(9);
    const timeout = shadow.querySelector('[data-setting="timeout"]');
    timeout.value = '10';
    timeout.dispatchEvent(new Event('input', { bubbles: true }));
    expect(savedSettings.length).toBe(1);
    timeout.dispatchEvent(new Event('change', { bubbles: true }));
    expect(savedSettings[savedSettings.length - 1].timeout).toBe(10);
    const separator = shadow.querySelector('[data-setting="number-separator"]');
    separator.value = '';
    separator.dispatchEvent(new Event('input', { bubbles: true }));
    expect(savedSettings.length).toBe(2);
    separator.dispatchEvent(new Event('change', { bubbles: true }));
    expect(savedSettings[savedSettings.length - 1]['number-separator']).toBe('');
    const checkbox = shadow.querySelector('[data-setting="number-images"]');
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    expect(savedSettings[savedSettings.length - 1]['number-images']).toBe(false);
    click(shadow, '[data-action="settings-tab"][data-subtab="viewer"]');
    const batch = shadow.querySelector('[data-setting="viewer-batch"]');
    batch.value = '99';
    batch.dispatchEvent(new Event('change', { bubbles: true }));
    expect(savedSettings[savedSettings.length - 1]['viewer-batch']).toBe(10);
    const zoom = shadow.querySelector('[data-setting="viewer-zoom"]');
    expect(zoom.checked).toBe(true);
    zoom.checked = false;
    zoom.dispatchEvent(new Event('change', { bubbles: true }));
    expect(savedSettings[savedSettings.length - 1]['viewer-zoom']).toBe(false);
  });

  it('renders the viewer image source segment and saves full-resolution mode', () => {
    const { shadow, savedSettings } = createHarness();
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(shadow.querySelector('[data-action="set-viewer-image"]')).toBeNull();
    click(shadow, '[data-action="settings-tab"][data-subtab="viewer"]');
    const row = shadow.querySelector('[data-action="set-viewer-image"]').closest('.ehD-setting-row');
    expect(row.textContent).toContain('图片浏览');
    expect(row.querySelector('[data-value="sprite"]')).toBeNull();
    expect(row.querySelector('[data-value="resample"]').textContent).toBe('1280x 缩放图');
    expect(row.querySelector('[data-value="full"]').textContent).toBe('原图');
    expect(Array.from(row.querySelectorAll('[data-action="set-viewer-image"]')).map((el) => el.dataset.value)).toEqual(['resample', 'full']);
    expect(shadow.querySelector('[data-action="set-viewer-image"][data-value="sprite"]')).toBeNull();
    expect(shadow.querySelector('[data-action="set-viewer-image"][data-value="resample"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-viewer-image"][data-value="full"]').getAttribute('aria-checked')).toBe('false');
    const batch = shadow.querySelector('[data-setting="viewer-batch"]');
    expect(batch).not.toBeNull();
    expect(batch.getAttribute('min')).toBe('1');
    expect(batch.getAttribute('max')).toBe('10');
    expect(batch.value).toBe('5');
    expect(shadow.querySelector('[data-action="set-viewer-reading"][data-value="single"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-viewer-reading"][data-value="continuous"]').getAttribute('aria-checked')).toBe('false');
    expect(shadow.querySelector('[data-setting="viewer-zoom"]').checked).toBe(true);
    click(shadow, '[data-action="set-viewer-image"][data-value="full"]');
    expect(shadow.querySelector('[data-action="set-viewer-image"][data-value="full"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-viewer-image"][data-value="resample"]').getAttribute('aria-checked')).toBe('false');
    expect(savedSettings[savedSettings.length - 1]['viewer-image']).toBe('full');
    click(shadow, '[data-action="settings-tab"][data-subtab="basic"]');
    const downloadRow = shadow.querySelector('[data-action="set-download-image"]').closest('.ehD-setting-row');
    expect(downloadRow.textContent).toContain('下载图片');
    expect(Array.from(downloadRow.querySelectorAll('[data-action="set-download-image"]')).map((el) => el.dataset.value)).toEqual(['resample', 'original']);
    expect(shadow.querySelector('[data-action="set-download-image"][data-value="resample"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-download-image"][data-value="original"]').getAttribute('aria-checked')).toBe('false');
    click(shadow, '[data-action="set-download-image"][data-value="original"]');
    expect(shadow.querySelector('[data-action="set-download-image"][data-value="original"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-download-image"][data-value="resample"]').getAttribute('aria-checked')).toBe('false');
    expect(savedSettings[savedSettings.length - 1]['download-image']).toBe('original');
    expect(shadow.querySelector('.ehD-dirty-dot')).toBeNull();
    const convertRow = shadow.querySelector('[data-action="set-convert-image"]').closest('.ehD-setting-row');
    expect(convertRow).toBe(downloadRow);
    expect(Array.from(convertRow.querySelectorAll('[data-action="set-convert-image"]')).map((el) => [el.dataset.value, el.textContent])).toEqual([
      ['none', '不转换'],
      ['jpeg', 'JPEG'],
      ['png', 'PNG'],
    ]);
    expect(shadow.querySelector('[data-action="set-convert-image"][data-value="none"]').getAttribute('aria-checked')).toBe('true');
    click(shadow, '[data-action="set-convert-image"][data-value="png"]');
    expect(savedSettings[savedSettings.length - 1]['convert-image']).toBe('png');
    expect(shadow.querySelector('[data-action="set-convert-image"][data-value="png"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-convert-image"][data-value="none"]').getAttribute('aria-checked')).toBe('false');
  });

  it('saves an empty numbering separator as no separator', () => {
    const { shadow, savedSettings } = createHarness({ settings: { 'number-images': true, 'number-separator': '：' } });
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    const checkbox = shadow.querySelector('[data-setting="number-images"]');
    expect(checkbox.checked).toBe(true);
    const separator = shadow.querySelector('[data-setting="number-separator"]');
    expect(separator.value).toBe('：');
    separator.value = '';
    separator.dispatchEvent(new Event('input', { bubbles: true }));
    expect(savedSettings.length).toBe(0);
    separator.dispatchEvent(new Event('change', { bubbles: true }));
    expect(savedSettings[savedSettings.length - 1]['number-images']).toBe(true);
    expect(savedSettings[savedSettings.length - 1]['number-separator']).toBe('');
    expect(shadow.querySelector('[data-setting="number-separator"]').value).toBe('');
  });

  it('switches between basic, viewer, advanced and log subtabs and toggles notes', () => {
    const { shadow, ui } = createHarness();
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(shadow.querySelector('[data-setting="thread-count"]')).not.toBeNull();
    expect(shadow.querySelector('[data-setting="viewer-batch"]')).toBeNull();
    expect(shadow.querySelector('.ehD-log')).toBeNull();
    expect(Array.from(shadow.querySelectorAll('.ehD-subtab')).map((el) => el.textContent)).toEqual(['基础', '浏览', '高级', '日志']);
    click(shadow, '[data-action="settings-tab"][data-subtab="viewer"]');
    expect(shadow.querySelector('[data-action="set-viewer-image"]')).not.toBeNull();
    expect(shadow.querySelector('[data-action="set-viewer-reading"]')).not.toBeNull();
    expect(shadow.querySelector('[data-setting="viewer-zoom"]')).not.toBeNull();
    expect(shadow.querySelector('[data-setting="viewer-batch"]')).not.toBeNull();
    expect(shadow.querySelector('[data-setting="thread-count"]')).toBeNull();
    click(shadow, '[data-action="settings-tab"][data-subtab="advanced"]');
    expect(shadow.querySelector('[data-setting="compression-level"]')).not.toBeNull();
    expect(shadow.querySelector('.ehD-log')).toBeNull();
    expect(shadow.querySelector('[data-action="feedback"]')).not.toBeNull();
    const notesTrigger = shadow.querySelector('[data-action="toggle-notes"]');
    const compressionRow = shadow.querySelector('[data-setting="compression-level"]').closest('.ehD-setting-row');
    expect(notesTrigger.closest('.ehD-setting-row')).toBe(compressionRow);
    expect(notesTrigger.closest('.ehD-setting-row-head').lastElementChild).toBe(notesTrigger);
    expect(shadow.querySelector('.ehD-notes-body').hasAttribute('hidden')).toBe(true);
    expect(shadow.querySelector('.ehD-notes-body').closest('.ehD-setting-row')).toBe(compressionRow);
    click(shadow, '[data-action="toggle-notes"]');
    expect(shadow.querySelector('.ehD-notes-body').hasAttribute('hidden')).toBe(false);
    click(shadow, '[data-action="settings-tab"][data-subtab="log"]');
    expect(ui.settingsTab).toBe('log');
    expect(shadow.querySelector('.ehD-log')).not.toBeNull();
    expect(shadow.querySelector('.ehD-log-body')).not.toBeNull();
    expect(shadow.querySelector('[data-action="toggle-log"]')).toBeNull();
    expect(shadow.querySelector('[data-action="feedback"]')).toBeNull();
    expect(shadow.querySelector('[data-setting="compression-level"]')).toBeNull();
    expect(Array.from(shadow.querySelectorAll('.ehD-subtab')).map((el) => el.getAttribute('aria-selected'))).toEqual(['false', 'false', 'false', 'true']);
  });

  it('renders auto-favorite and favorite-category first in advanced settings and saves changes immediately', () => {
    const categories = ['Favorites 0', 'Action', 'RPG', 'Doujinshi', 'Favorites 4', 'Favorites 5', 'Favorites 6', 'Favorites 7', 'Favorites 8', 'To Read'];
    const { shadow, savedSettings } = createHarness({ favoriteAvailable: true, favoriteCategories: categories });
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(shadow.querySelector('[data-setting="auto-favorite"]')).toBeNull();
    expect(shadow.querySelector('[data-setting="favorite-category"]')).toBeNull();
    click(shadow, '[data-action="settings-tab"][data-subtab="advanced"]');
    const rows = Array.from(shadow.querySelectorAll('.ehD-settings-body > .ehD-setting-row'));
    const keys = rows.map((row) => {
      if (row.querySelector('[data-action="toggle-meta-menu"]')) return 'save-meta';
      const field = row.querySelector('[data-setting]');
      return field ? field.dataset.setting : null;
    }).filter(Boolean);
    expect(keys).toEqual(['auto-favorite', 'save-meta', 'store-in-fs', 'compression-level']);
    expect(Array.from(shadow.querySelectorAll('.ehD-settings-body [data-setting]')).map((field) => field.dataset.setting)).toEqual(['auto-favorite', 'favorite-category', 'store-in-fs', 'compression-level']);
    const checkbox = shadow.querySelector('[data-setting="auto-favorite"]');
    const select = shadow.querySelector('[data-setting="favorite-category"]');
    const favoriteRow = checkbox.closest('.ehD-setting-row');
    expect(favoriteRow).toBe(select.closest('.ehD-setting-row'));
    expect(favoriteRow.className).toContain('ehD-setting-row--inline');
    expect(favoriteRow.textContent).toContain('下载完成后加入收藏夹');
    expect(favoriteRow.textContent).not.toContain('收藏夹分类');
    expect(select.getAttribute('aria-label')).toBe('收藏夹分类');
    expect(checkbox.checked).toBe(false);
    expect(checkbox.disabled).toBe(false);
    expect(select.disabled).toBe(false);
    expect(select.value).toBe('0');
    expect(Array.from(select.options).map((option) => option.textContent)).toEqual(categories);
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    expect(savedSettings.length).toBe(1);
    expect(savedSettings[0]['auto-favorite']).toBe(true);
    expect(shadow.querySelector('[data-setting="auto-favorite"]').checked).toBe(true);
    select.value = '9';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(savedSettings.length).toBe(2);
    expect(savedSettings[1]['auto-favorite']).toBe(true);
    expect(savedSettings[1]['favorite-category']).toBe(9);
    expect(shadow.querySelector('[data-setting="favorite-category"]').value).toBe('9');
    expect(shadow.querySelector('[data-setting="auto-favorite"]').closest('.ehD-setting-row').className).not.toContain('ehD-setting-row--disabled');
  });

  it('renders gallery metadata as a dropdown multi-select in advanced settings and saves toggles immediately', () => {
    const { shadow, savedSettings, ui } = createHarness();
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    click(shadow, '[data-action="settings-tab"][data-subtab="advanced"]');
    const trigger = () => shadow.querySelector('[data-action="toggle-meta-menu"]');
    const menu = () => shadow.querySelector('.ehD-meta-menu');
    expect(trigger()).not.toBeNull();
    expect(trigger().closest('.ehD-setting-row').textContent).toContain('保存漫画信息');
    const metaRow = trigger().closest('.ehD-setting-row');
    const settingRows = Array.from(shadow.querySelectorAll('.ehD-settings-body > .ehD-setting-row'));
    expect(settingRows.indexOf(metaRow)).toBe(settingRows.indexOf(shadow.querySelector('[data-setting="auto-favorite"]').closest('.ehD-setting-row')) + 1);
    expect(metaRow.children[0].className).toBe('ehD-setting-label');
    expect(metaRow.children[1]).toBe(trigger());
    expect(trigger().querySelector('.ehD-multi-summary').textContent).toBe('未选择');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(menu()).toBeNull();
    for (const key of ['meta-txt', 'meta-json', 'meta-comment']) {
      expect(shadow.querySelector(`[data-setting="${key}"]`), key).toBeNull();
    }

    click(shadow, '[data-action="toggle-meta-menu"]');
    expect(ui.metaMenuOpen).toBe(true);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(menu()).not.toBeNull();
    expect(menu().parentElement.id).toBe('ehd-widget');
    expect(shadow.querySelector('.ehD-panel').contains(menu())).toBe(false);
    expect(shadow.querySelector('.ehD-panel-scroll').contains(menu())).toBe(false);
    const options = Array.from(menu().querySelectorAll('input[type="checkbox"]'));
    expect(options.map((input) => input.dataset.setting)).toEqual(['meta-txt', 'meta-json', 'meta-comment']);
    expect(Array.from(menu().querySelectorAll('.ehD-meta-option span')).map((el) => el.textContent)).toEqual([
      'txt 格式 (info.txt)',
      'json 格式 (info.json)',
      '压缩包注释',
    ]);
    expect(options.every((input) => input.checked === false)).toBe(true);

    const toggleOption = (key, checked) => {
      const input = shadow.querySelector(`[data-setting="${key}"]`);
      expect(input, key).not.toBeNull();
      input.checked = checked;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    toggleOption('meta-txt', true);
    expect(savedSettings.length).toBe(1);
    expect(savedSettings[0]['meta-txt']).toBe(true);
    expect(savedSettings[0]['meta-json']).toBe(false);
    expect(savedSettings[0]['meta-comment']).toBe(false);
    expect(trigger().querySelector('.ehD-multi-summary').textContent).toBe('txt');
    expect(menu()).not.toBeNull();
    expect(shadow.querySelector('[data-setting="meta-txt"]').checked).toBe(true);

    toggleOption('meta-json', true);
    expect(savedSettings.length).toBe(2);
    expect(savedSettings[1]['meta-txt']).toBe(true);
    expect(savedSettings[1]['meta-json']).toBe(true);
    expect(trigger().querySelector('.ehD-multi-summary').textContent).toBe('txt / json');

    toggleOption('meta-comment', true);
    expect(savedSettings.length).toBe(3);
    expect(savedSettings[2]['meta-comment']).toBe(true);
    expect(trigger().querySelector('.ehD-multi-summary').textContent).toBe('全部');

    toggleOption('meta-json', false);
    expect(savedSettings.length).toBe(4);
    expect(savedSettings[3]['meta-json']).toBe(false);
    expect(savedSettings[3]['meta-txt']).toBe(true);
    expect(savedSettings[3]['meta-comment']).toBe(true);
    expect(trigger().querySelector('.ehD-multi-summary').textContent).toBe('txt / 注释');
    expect(shadow.querySelector('[data-setting="meta-txt"]').checked).toBe(true);
    expect(shadow.querySelector('[data-setting="meta-json"]').checked).toBe(false);
    expect(shadow.querySelector('[data-setting="meta-comment"]').checked).toBe(true);

    clickOutsidePage();
    expect(ui.metaMenuOpen).toBe(false);
    expect(menu()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().querySelector('.ehD-multi-summary').textContent).toBe('txt / 注释');
  });

  it('closes the save-meta menu on Escape, trigger toggle, subtab or tab switches and panel expand', () => {
    const { shadow, ui } = createHarness();
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    click(shadow, '[data-action="settings-tab"][data-subtab="advanced"]');
    const menu = () => shadow.querySelector('.ehD-meta-menu');
    const openMenu = () => {
      click(shadow, '[data-action="toggle-meta-menu"]');
      expect(ui.metaMenuOpen).toBe(true);
      expect(menu()).not.toBeNull();
    };
    openMenu();
    shadow.querySelector('[data-setting="meta-txt"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(ui.metaMenuOpen).toBe(false);
    expect(menu()).toBeNull();
    expect(shadow.activeElement).toBe(shadow.querySelector('[data-action="toggle-meta-menu"]'));
    expect(ui.open).toBe(true);

    openMenu();
    click(shadow, '[data-action="toggle-meta-menu"]');
    expect(ui.metaMenuOpen).toBe(false);
    expect(menu()).toBeNull();

    openMenu();
    click(shadow, '[data-action="settings-tab"][data-subtab="basic"]');
    expect(ui.metaMenuOpen).toBe(false);
    expect(menu()).toBeNull();

    click(shadow, '[data-action="settings-tab"][data-subtab="advanced"]');
    openMenu();
    click(shadow, '[data-action="toggle-expand"]');
    expect(ui.metaMenuOpen).toBe(false);
    expect(menu()).toBeNull();
    expect(shadow.querySelector('.ehD-panel--expanded')).not.toBeNull();

    click(shadow, '[data-action="toggle-expand"]');
    openMenu();
    click(shadow, '[data-action="tab"][data-tab="current"]');
    expect(ui.metaMenuOpen).toBe(false);
    expect(menu()).toBeNull();
  });

  it('positions the save-meta menu below the trigger, flips above near the bottom and clamps to the viewport', () => {
    const size = { width: 180, height: 104 };
    expect(computeMetaMenuPosition({ left: 700, top: 300, width: 120, height: 26, right: 820, bottom: 326 }, size, { width: 1000, height: 800 })).toEqual({ left: 640, top: 330, placement: 'bottom' });
    expect(computeMetaMenuPosition({ left: 700, top: 700, width: 120, height: 26, right: 820, bottom: 726 }, size, { width: 1000, height: 800 })).toEqual({ left: 640, top: 592, placement: 'top' });
    expect(computeMetaMenuPosition({ left: 20, top: 100, width: 120, height: 26, right: 140, bottom: 126 }, size, { width: 1000, height: 800 })).toEqual({ left: 8, top: 130, placement: 'bottom' });
    expect(computeMetaMenuPosition({ left: 900, top: 100, width: 120, height: 26, right: 1020, bottom: 126 }, size, { width: 1000, height: 800 })).toEqual({ left: 812, top: 130, placement: 'bottom' });
    expect(computeMetaMenuPosition(null, size, { width: 1000, height: 800 })).toEqual({ left: 8, top: 8, placement: 'bottom' });
  });

  it('disables auto-favorite controls with fallback names when favorite categories are unavailable', () => {
    const { shadow, savedSettings } = createHarness({ favoriteAvailable: false, favoriteCategories: null });
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    click(shadow, '[data-action="settings-tab"][data-subtab="advanced"]');
    const checkbox = shadow.querySelector('[data-setting="auto-favorite"]');
    const select = shadow.querySelector('[data-setting="favorite-category"]');
    const checkboxRow = checkbox.closest('.ehD-setting-row');
    const selectRow = select.closest('.ehD-setting-row');
    expect(checkboxRow).toBe(selectRow);
    expect(checkboxRow.className).toContain('ehD-setting-row--inline');
    expect(checkbox.disabled).toBe(true);
    expect(select.disabled).toBe(true);
    expect(checkboxRow.className).toContain('ehD-setting-row--disabled');
    expect(checkboxRow.getAttribute('title')).toBe('未登录或无法读取收藏夹分类，暂不可用');
    expect(checkboxRow.textContent).not.toContain('收藏夹分类');
    expect(select.getAttribute('aria-label')).toBe('收藏夹分类');
    expect(Array.from(select.options).map((option) => option.textContent)).toEqual(['Favorites 0', 'Favorites 1', 'Favorites 2', 'Favorites 3', 'Favorites 4', 'Favorites 5', 'Favorites 6', 'Favorites 7', 'Favorites 8', 'Favorites 9']);
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    expect(savedSettings.length).toBe(0);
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
    expect(item().querySelector('.ehD-queue-detail-panel .ehD-queue-cost')).toBeNull();
    expect(item().querySelector('.ehD-queue-cost').textContent).toContain('预计成本: 12');
    expect(item().querySelector('.ehD-queue-detail-panel .ehD-queue-output').textContent).toContain('dir/Gallery 1.zip');
    expect(item().querySelector('.ehD-queue-detail-panel .ehD-split-title')).toBeNull();
    expect(item().querySelector('.ehD-queue-detail-panel .ehD-split-head')).toBeNull();
    expect(item().querySelector('.ehD-queue-detail-panel .ehD-split-count')).toBeNull();
    expect(item().querySelector('.ehD-queue-body > .ehD-queue-output')).toBeNull();
    const other = shadow.querySelector(`.ehD-queue-item[data-item-id="${queue[1].id}"]`);
    expect(other.querySelector('.ehD-queue-output')).toBeNull();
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

    input(shadow, '[data-split-range]', '2-');
    click(shadow, '[data-action="split-apply-range"]');
    expect(splitSelections[splitSelections.length - 1].patch).toEqual({ range: '2-', excludedPages: [] });
    expect(shadow.querySelectorAll('.ehD-split-page:not(.is-excluded)').length).toBe(14);
    expect(shadow.querySelector('[data-split-range]').value).toBe('2-');

    input(shadow, '[data-split-range]', '9-');
    click(shadow, '[data-action="split-apply-range"]');
    expect(splitSelections[splitSelections.length - 1].patch).toEqual({ range: '9-', excludedPages: [] });
    expect(shadow.querySelectorAll('.ehD-split-page:not(.is-excluded)').length).toBe(7);

    input(shadow, '[data-split-range]', '!1');
    click(shadow, '[data-action="split-apply-range"]');
    expect(splitSelections[splitSelections.length - 1].patch).toEqual({ range: '!1', excludedPages: [] });
    expect(shadow.querySelectorAll('.ehD-split-page:not(.is-excluded)').length).toBe(14);

    input(shadow, '[data-split-range]', '99-');
    click(shadow, '[data-action="split-apply-range"]');
    expect(shadow.querySelector('.ehD-split-error').textContent).toContain('未选择任何图片');
    expect(splitSelections[splitSelections.length - 1].patch).toEqual({ range: '!1', excludedPages: [] });
    expect(shadow.querySelector('[data-split-range]').value).toBe('99-');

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

describe('panel expand and split nav thumbnails', () => {
  it('toggles the expanded panel from the header and restores compact state', () => {
    const { shadow, ui } = createHarness();
    const btn = shadow.querySelector('[data-action="toggle-expand"]');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(shadow.querySelector('.ehD-panel').classList.contains('ehD-panel--expanded')).toBe(false);
    expect(shadow.querySelector('.ehD-panel').style.getPropertyValue('--ehd-panel-zoom')).toBe('');
    click(shadow, '[data-action="toggle-expand"]');
    expect(ui.panelExpanded).toBe(true);
    expect(shadow.querySelector('.ehD-panel').classList.contains('ehD-panel--expanded')).toBe(true);
    expect(parseFloat(shadow.querySelector('.ehD-panel').style.getPropertyValue('--ehd-panel-zoom'))).toBeCloseTo(1.25, 5);
    expect(shadow.querySelector('[data-action="toggle-expand"]').getAttribute('aria-pressed')).toBe('true');
    expect(shadow.querySelector('[data-action="toggle-expand"]').getAttribute('aria-label')).toBe('还原面板');
    click(shadow, '[data-action="toggle-expand"]');
    expect(ui.panelExpanded).toBe(false);
    expect(shadow.querySelector('.ehD-panel').classList.contains('ehD-panel--expanded')).toBe(false);
    expect(shadow.querySelector('.ehD-panel').style.getPropertyValue('--ehd-panel-zoom')).toBe('');
  });

  it('computes the expanded panel zoom from the viewport so the layout stays 480px wide', () => {
    expect(panelExpandZoom({ width: 1200, height: 900 })).toBeCloseTo(1.25, 6);
    expect(panelExpandZoom({ width: 632, height: 900 })).toBeCloseTo(1.25, 6);
    expect(panelExpandZoom({ width: 631, height: 900 })).toBeCloseTo(599 / 480, 6);
    expect(panelExpandZoom({ width: 700, height: 600 })).toBeCloseTo(1.25, 6);
    expect(panelExpandZoom({ width: 600, height: 700 })).toBeCloseTo(568 / 480, 6);
    expect(panelExpandZoom({ width: 521, height: 700 })).toBeCloseTo(489 / 480, 6);
    expect(panelExpandZoom({ width: 520, height: 700 })).toBe(1);
    expect(panelExpandZoom({ width: 390, height: 800 })).toBe(1);
    expect(panelExpandZoom({ width: 0, height: 0 })).toBeCloseTo(1.25, 6);
    expect(panelExpandZoom(null)).toBeCloseTo(1.25, 6);
  });

  it('uses the panel-expand-zoom setting as the base zoom and still clamps it to the viewport', () => {
    expect(panelExpandZoom({ width: 1200, height: 900 }, '1.25')).toBeCloseTo(1.25, 6);
    expect(panelExpandZoom({ width: 1200, height: 900 }, '1.5')).toBeCloseTo(1.5, 6);
    expect(panelExpandZoom({ width: 1200, height: 900 }, '1.75')).toBeCloseTo(1.25, 6);
    expect(panelExpandZoom({ width: 1200, height: 900 }, 1.5)).toBeCloseTo(1.5, 6);
    expect(panelExpandZoom({ width: 1200, height: 900 }, '')).toBeCloseTo(1.25, 6);
    expect(panelExpandZoom({ width: 800, height: 600 }, '1.5')).toBeCloseTo(1.5, 6);
    expect(panelExpandZoom({ width: 752, height: 600 }, '1.5')).toBeCloseTo(1.5, 6);
    expect(panelExpandZoom({ width: 751, height: 600 }, '1.5')).toBeCloseTo(719 / 480, 6);
    expect(panelExpandZoom({ width: 700, height: 600 }, '1.5')).toBeCloseTo(668 / 480, 6);
    expect(panelExpandZoom({ width: 700, height: 600 }, '1.25')).toBeCloseTo(1.25, 6);
    expect(panelExpandZoom({ width: 631, height: 900 }, '1.5')).toBeCloseTo(599 / 480, 6);
    expect(panelExpandZoom({ width: 521, height: 700 }, '1.5')).toBeCloseTo(489 / 480, 6);
    expect(panelExpandZoom({ width: 520, height: 700 }, '1.5')).toBe(1);
    expect(panelExpandZoom({ width: 0, height: 0 }, '1.5')).toBeCloseTo(1.5, 6);
    expect(panelExpandZoom(null, '1.5')).toBeCloseTo(1.5, 6);
  });

  it('applies the panel-expand-zoom setting from the basic settings tab while expanded', () => {
    const { shadow, ui, savedSettings, widget } = createHarness();
    click(shadow, '[data-action="toggle-expand"]');
    const panel = shadow.querySelector('.ehD-panel');
    expect(parseFloat(panel.style.getPropertyValue('--ehd-panel-zoom'))).toBeCloseTo(1.25, 5);
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    const zoomRow = shadow.querySelector('[data-action="set-panel-expand-zoom"]').closest('.ehD-setting-row');
    expect(zoomRow).not.toBeNull();
    expect(zoomRow.textContent).toContain('放大面板缩放比例');
    expect(Array.from(zoomRow.querySelectorAll('[data-action="set-panel-expand-zoom"]')).map((el) => el.dataset.value)).toEqual(['1.25', '1.5']);
    expect(shadow.querySelector('[data-action="set-panel-expand-zoom"][data-value="1.25"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-panel-expand-zoom"][data-value="1.5"]').getAttribute('aria-checked')).toBe('false');
    click(shadow, '[data-action="set-panel-expand-zoom"][data-value="1.5"]');
    expect(ui.settingsSaved['panel-expand-zoom']).toBe('1.5');
    expect(ui.settingsDraft['panel-expand-zoom']).toBe('1.5');
    expect(savedSettings[savedSettings.length - 1]['panel-expand-zoom']).toBe('1.5');
    expect(shadow.querySelector('[data-action="set-panel-expand-zoom"][data-value="1.5"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-panel-expand-zoom"][data-value="1.25"]').getAttribute('aria-checked')).toBe('false');
    const expandedPanel = shadow.querySelector('.ehD-panel');
    expect(parseFloat(expandedPanel.style.getPropertyValue('--ehd-panel-zoom'))).toBeCloseTo(1.5, 5);
    click(shadow, '[data-action="set-panel-expand-zoom"][data-value="1.25"]');
    expect(ui.settingsSaved['panel-expand-zoom']).toBe('1.25');
    expect(parseFloat(shadow.querySelector('.ehD-panel').style.getPropertyValue('--ehd-panel-zoom'))).toBeCloseTo(1.25, 5);
    widget.destroy();
  });

  it('keeps the expanded zoom in sync on window resize and clamps expanded drags with the scaled size', () => {
    const origW = window.innerWidth;
    const origH = window.innerHeight;
    const setViewport = (width, height) => {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
      window.dispatchEvent(new Event('resize'));
    };
    try {
      const { shadow, widget } = createHarness();
      click(shadow, '[data-action="toggle-expand"]');
      const panel = shadow.querySelector('.ehD-panel');
      expect(parseFloat(panel.style.getPropertyValue('--ehd-panel-zoom'))).toBeCloseTo(1.25, 5);
      setViewport(700, 600);
      expect(parseFloat(panel.style.getPropertyValue('--ehd-panel-zoom'))).toBeCloseTo(1.25, 5);
      setViewport(600, 600);
      expect(parseFloat(panel.style.getPropertyValue('--ehd-panel-zoom'))).toBeCloseTo(568 / 480, 5);
      setViewport(500, 700);
      expect(parseFloat(panel.style.getPropertyValue('--ehd-panel-zoom'))).toBe(1);
      setViewport(1024, 768);
      expect(parseFloat(panel.style.getPropertyValue('--ehd-panel-zoom'))).toBeCloseTo(1.25, 5);
      const header = shadow.querySelector('.ehD-panel-header');
      header.dispatchEvent(pointerEvent('pointerdown', 600, 400));
      expect(panel.style.left).toBe('408px');
      expect(panel.style.top).toBe('99px');
      header.dispatchEvent(pointerEvent('pointermove', 99999, 99999));
      expect(panel.style.left).toBe('416px');
      expect(panel.style.top).toBe('107px');
      header.dispatchEvent(pointerEvent('pointermove', -99999, -99999));
      expect(panel.style.left).toBe('8px');
      expect(panel.style.top).toBe('8px');
      header.dispatchEvent(pointerEvent('pointerup', -99999, -99999));
      expect(panel.getAttribute('data-dock')).toBe('tl');
      expect(panel.classList.contains('ehD-panel--expanded')).toBe(true);
      expect(parseFloat(panel.style.getPropertyValue('--ehd-panel-zoom'))).toBeCloseTo(1.25, 5);
      widget.destroy();
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: origW });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: origH });
    }
  });

  it('renders cover thumbnails in split nav items for sprite, image and empty covers', () => {
    const queue = [
      makeItem(1, { thumb: 'https://ehgt.org/w/cover.webp', thumbSprite: { x: 0, y: 0, w: 200, h: 280 } }),
      makeItem(2, { thumb: 'https://ehgt.org/t/cover2.jpg' }),
      makeItem(3),
    ];
    const { shadow } = createHarness({ queue });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    const items = shadow.querySelectorAll('.ehD-split-item');
    expect(items.length).toBe(3);
    const firstCover = items[0].querySelector('.ehD-split-item-cover');
    expect(firstCover.className).toContain('ehD-cover--sprite');
    expect(firstCover.querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('background-image:url("https://ehgt.org/w/cover.webp")');
    const secondCover = items[1].querySelector('.ehD-split-item-cover');
    expect(secondCover.querySelector('img').getAttribute('src')).toBe('https://ehgt.org/t/cover2.jpg');
    const thirdCover = items[2].querySelector('.ehD-split-item-cover');
    expect(thirdCover.children.length).toBe(0);
    expect(items[0].querySelector('.ehD-split-item-copy .ehD-split-item-title').textContent).toBe('Gallery 1');
  });
});

describe('panel drag and corner docking', () => {
  function dragFrom(shadow, selector, fromX, fromY, toX, toY) {
    const target = shadow.querySelector(selector);
    if (!target) throw new Error(`not found: ${selector}`);
    target.dispatchEvent(pointerEvent('pointerdown', fromX, fromY));
    target.dispatchEvent(pointerEvent('pointermove', toX, toY));
    target.dispatchEvent(pointerEvent('pointerup', toX, toY));
    return target;
  }

  it('drags the panel by its header title and docks to the nearest corner', () => {
    const { shadow, ui, widget, savedSettings } = createHarness();
    const panel = shadow.querySelector('.ehD-panel');
    const header = shadow.querySelector('.ehD-panel-header');
    expect(panel.getAttribute('data-dock')).toBe('br');
    expect(header.getAttribute('title')).toBe('拖动面板头部移动，松手自动停靠到最近的角');
    const title = shadow.querySelector('.ehD-panel-title strong');
    title.dispatchEvent(pointerEvent('pointerdown', 600, 100));
    expect(panel.classList.contains('ehD-panel--dragging')).toBe(true);
    expect(panel.style.left).toBe('528px');
    expect(panel.style.top).toBe('72px');
    expect(panel.style.right).toBe('auto');
    expect(panel.style.bottom).toBe('auto');
    expect(panel.style.width).toBe('');
    expect(panel.style.height).toBe('');
    title.dispatchEvent(pointerEvent('pointermove', 100, 108));
    expect(panel.style.left).toBe('28px');
    expect(panel.style.top).toBe('80px');
    title.dispatchEvent(pointerEvent('pointerup', 100, 108));
    expect(panel.classList.contains('ehD-panel--dragging')).toBe(false);
    expect(panel.style.left).toBe('');
    expect(panel.style.top).toBe('');
    expect(panel.getAttribute('data-dock')).toBe('bl');
    expect(ui.settingsSaved['panel-dock']).toBe('bl');
    expect(ui.settingsDraft['panel-dock']).toBe('bl');
    expect(savedSettings.length).toBe(1);
    expect(savedSettings[0]['panel-dock']).toBe('bl');
    expect(ui.open).toBe(true);
    widget.destroy();
  });

  it('clamps a dragged panel inside the viewport with an 8px margin', () => {
    const { shadow, widget } = createHarness();
    const panel = shadow.querySelector('.ehD-panel');
    const header = shadow.querySelector('.ehD-panel-header');
    header.dispatchEvent(pointerEvent('pointerdown', 600, 400));
    header.dispatchEvent(pointerEvent('pointermove', 99999, 99999));
    expect(panel.style.left).toBe('536px');
    expect(panel.style.top).toBe('80px');
    header.dispatchEvent(pointerEvent('pointermove', -99999, -99999));
    expect(panel.style.left).toBe('8px');
    expect(panel.style.top).toBe('8px');
    header.dispatchEvent(pointerEvent('pointerup', -99999, -99999));
    expect(panel.getAttribute('data-dock')).toBe('tl');
    widget.destroy();
  });

  it('ignores drags starting on header buttons and keeps header clicks working', () => {
    const { shadow, ui, widget, savedSettings } = createHarness();
    const expandBtn = shadow.querySelector('[data-action="toggle-expand"]');
    expandBtn.dispatchEvent(pointerEvent('pointerdown', 900, 100));
    expandBtn.dispatchEvent(pointerEvent('pointermove', 100, 100));
    expandBtn.dispatchEvent(pointerEvent('pointerup', 100, 100));
    const panel = shadow.querySelector('.ehD-panel');
    expect(panel.classList.contains('ehD-panel--dragging')).toBe(false);
    expect(panel.style.left).toBe('');
    expect(panel.getAttribute('data-dock')).toBe('br');
    expect(savedSettings.length).toBe(0);
    expect(ui.panelExpanded).toBe(false);
    expandBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(ui.panelExpanded).toBe(true);

    const minimizeBtn = shadow.querySelector('[data-action="minimize"]');
    minimizeBtn.dispatchEvent(pointerEvent('pointerdown', 950, 100));
    minimizeBtn.dispatchEvent(pointerEvent('pointermove', 100, 100));
    minimizeBtn.dispatchEvent(pointerEvent('pointerup', 100, 100));
    expect(panel.classList.contains('ehD-panel--dragging')).toBe(false);
    expect(savedSettings.length).toBe(0);
    minimizeBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    vi.advanceTimersByTime(200);
    expect(ui.open).toBe(false);
    expect(shadow.querySelector('.ehD-launcher').getAttribute('data-dock')).toBe('br');
    widget.destroy();
  });

  it('docks to each quadrant based on the panel center', () => {
    const cases = [
      { dock: 'tl', dx: -500, dy: -64 },
      { dock: 'tr', dx: 8, dy: -64 },
      { dock: 'bl', dx: -500, dy: 8 },
      { dock: 'br', dx: 8, dy: 8 },
    ];
    for (const item of cases) {
      const { shadow, ui, widget } = createHarness();
      const header = shadow.querySelector('.ehD-panel-header');
      header.dispatchEvent(pointerEvent('pointerdown', 600, 400));
      header.dispatchEvent(pointerEvent('pointermove', 600 + item.dx, 400 + item.dy));
      header.dispatchEvent(pointerEvent('pointerup', 600 + item.dx, 400 + item.dy));
      const panel = shadow.querySelector('.ehD-panel');
      expect(panel.getAttribute('data-dock'), item.dock).toBe(item.dock);
      expect(ui.settingsSaved['panel-dock'], item.dock).toBe(item.dock);
      expect(panel.classList.contains('ehD-panel--dragging')).toBe(false);
      widget.destroy();
    }
  });

  it('persists panel-dock and restores it across mounts while the launcher follows the same corner', () => {
    const first = createHarness();
    dragFrom(first.shadow, '.ehD-panel-header', 600, 400, 100, 8);
    expect(first.ui.settingsSaved['panel-dock']).toBe('tl');
    const persisted = first.savedSettings[first.savedSettings.length - 1];
    expect(persisted['panel-dock']).toBe('tl');
    first.widget.destroy();

    const second = createHarness({ settings: persisted });
    expect(second.shadow.querySelector('.ehD-panel').getAttribute('data-dock')).toBe('tl');
    click(second.shadow, '[data-action="minimize"]');
    vi.advanceTimersByTime(200);
    const launcher = second.shadow.querySelector('.ehD-launcher');
    expect(launcher).not.toBeNull();
    expect(launcher.getAttribute('data-dock')).toBe('tl');
    click(second.shadow, '[data-action="open-panel"]');
    expect(second.shadow.querySelector('.ehD-panel').getAttribute('data-dock')).toBe('tl');
    second.widget.destroy();
  });

  it('renders the collapsed launcher in the persisted corner', () => {
    window.localStorage.setItem('ehd-panel-open', '0');
    const { shadow, widget } = createHarness({ settings: { 'panel-dock': 'tr' } });
    expect(shadow.querySelector('.ehD-panel')).toBeNull();
    expect(shadow.querySelector('.ehD-launcher').getAttribute('data-dock')).toBe('tr');
    widget.destroy();
  });

  it('falls back to the bottom-right dock for invalid stored values', () => {
    expect(normalizeSetting({ 'panel-dock': 'tl' })['panel-dock']).toBe('tl');
    expect(normalizeSetting({ 'panel-dock': 'tr' })['panel-dock']).toBe('tr');
    expect(normalizeSetting({ 'panel-dock': 'bl' })['panel-dock']).toBe('bl');
    expect(normalizeSetting({ 'panel-dock': 'br' })['panel-dock']).toBe('br');
    expect(normalizeSetting({ 'panel-dock': 'center' })['panel-dock']).toBe('br');
    expect(normalizeSetting({ 'panel-dock': '' })['panel-dock']).toBe('br');
    expect(normalizeSetting({ 'panel-dock': null })['panel-dock']).toBe('br');
    expect(normalizeSetting({})['panel-dock']).toBe('br');
    const { shadow, widget } = createHarness({ settings: { 'panel-dock': 'nope' } });
    expect(shadow.querySelector('.ehD-panel').getAttribute('data-dock')).toBe('br');
    widget.destroy();
  });

  it('does not start dragging while the page viewer is open', () => {
    const queue = [makeItem(1, { totalPages: 2, pages: 2 })];
    const pagesByKey = {
      [queue[0].id]: { loading: false, error: '', pages: [{ index: 1, name: 'a.jpg', thumb: '' }, { index: 2, name: 'b.jpg', thumb: '' }] },
    };
    const { shadow, ui, widget, savedSettings } = createHarness({ queue, pagesByKey, splitTotal: 2 });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(ui.viewer).not.toBeNull();
    const panel = shadow.querySelector('.ehD-panel');
    const header = shadow.querySelector('.ehD-panel-header');
    header.dispatchEvent(pointerEvent('pointerdown', 600, 100));
    header.dispatchEvent(pointerEvent('pointermove', 100, 100));
    header.dispatchEvent(pointerEvent('pointerup', 100, 100));
    expect(panel.classList.contains('ehD-panel--dragging')).toBe(false);
    expect(panel.style.left).toBe('');
    expect(panel.getAttribute('data-dock')).toBe('br');
    expect(ui.settingsSaved['panel-dock']).toBe('br');
    expect(savedSettings.length).toBe(0);
    widget.destroy();
  });

  it('re-clamps an active drag on window resize and keeps docked/expanded panels anchored', () => {
    const origW = window.innerWidth;
    const origH = window.innerHeight;
    const setViewport = (width, height) => {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
      window.dispatchEvent(new Event('resize'));
    };
    try {
      const first = createHarness();
      const panel = first.shadow.querySelector('.ehD-panel');
      const header = first.shadow.querySelector('.ehD-panel-header');
      header.dispatchEvent(pointerEvent('pointerdown', 600, 400));
      header.dispatchEvent(pointerEvent('pointermove', 99999, 99999));
      expect(panel.style.left).toBe('536px');
      expect(panel.style.top).toBe('80px');
      setViewport(600, 500);
      expect(panel.style.left).toBe('112px');
      expect(panel.style.top).toBe('24px');
      header.dispatchEvent(pointerEvent('pointerup', 99999, 99999));
      expect(panel.getAttribute('data-dock')).toBe('br');
      first.widget.destroy();

      const second = createHarness({ settings: { 'panel-dock': 'tr' } });
      click(second.shadow, '[data-action="toggle-expand"]');
      expect(second.shadow.querySelector('.ehD-panel').classList.contains('ehD-panel--expanded')).toBe(true);
      setViewport(800, 600);
      const expanded = second.shadow.querySelector('.ehD-panel');
      expect(expanded.getAttribute('data-dock')).toBe('tr');
      expect(expanded.classList.contains('ehD-panel--expanded')).toBe(true);
      expect(expanded.style.left).toBe('');
      expect(expanded.style.top).toBe('');
      second.widget.destroy();
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: origW });
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: origH });
    }
  });

  it('computes nearest-corner docks and clamps drag positions with pure helpers', () => {
    const viewport = { width: 1024, height: 768 };
    expect(resolvePanelDock(10, 10, 480, 680, viewport)).toBe('tl');
    expect(resolvePanelDock(534, 10, 480, 680, viewport)).toBe('tr');
    expect(resolvePanelDock(10, 78, 480, 680, viewport)).toBe('bl');
    expect(resolvePanelDock(534, 78, 480, 680, viewport)).toBe('br');
    expect(resolvePanelDock(0, 0, 100, 100, { width: 0, height: 0 })).toBe('br');
    expect(clampPanelPosition(-100, -100, 480, 680, viewport)).toEqual({ left: 8, top: 8 });
    expect(clampPanelPosition(5000, 5000, 480, 680, viewport)).toEqual({ left: 536, top: 80 });
    expect(clampPanelPosition(300, 300, 800, 600, { width: 600, height: 500 })).toEqual({ left: 8, top: 8 });
  });
});

describe('page image viewer', () => {
  it('opens from split detail thumbnails and flips pages with buttons and keys', () => {
    const queue = [makeItem(1)];
    const pages = {
      loading: false,
      error: '',
      pages: [
        { index: 1, name: 'pageTitle_sketch.png', thumb: 'https://ehgt.org/w/sprite.webp', sprite: { x: 0, y: 0, w: 200, h: 280 } },
        { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/t/2.jpg' },
        { index: 3, name: '003.jpg', thumb: 'https://ehgt.org/t/3.jpg' },
      ],
    };
    const { shadow, ui } = createHarness({ queue, splitPages: pages, splitTotal: 15 });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    const thumbBtn = shadow.querySelector('[data-action="open-page-viewer"][data-page="1"]');
    expect(thumbBtn).not.toBeNull();
    expect(thumbBtn.getAttribute('aria-label')).toBe('查看第 1 页');
    click(shadow, '[data-action="open-page-viewer"][data-page="1"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 1');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 15 页');
    expect(shadow.querySelector('.ehD-viewer-name').textContent).toBe('pageTitle_sketch.png');
    expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');
    expect(shadow.querySelector('.ehD-viewer-nav--prev').disabled).toBe(true);
    expect(shadow.querySelector('.ehD-viewer-nav--next').disabled).toBe(false);
    expect(shadow.querySelector('.ehD-viewer-step[data-action="viewer-prev"]').textContent).toContain('上一页');
    expect(shadow.querySelector('.ehD-viewer-step[data-action="viewer-next"]').textContent).toContain('下一页');
    expect(shadow.querySelector('.ehD-viewer-hint').textContent).toBe('←/→ 翻页 · ↑/↓ 上一个/下一个漫画 · Esc 关闭 · 滚轮缩放 · 双击切换');
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer.page).toBe(2);
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 2 / 15 页');
    expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#2');
    expect(shadow.querySelector('.ehD-viewer-nav--prev').disabled).toBe(false);
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(ui.viewer.page).toBe(3);
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(ui.viewer.page).toBe(3);
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(ui.viewer.page).toBe(3);
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(ui.viewer.page).toBe(4);
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toContain('该页没有可显示的缩略图');
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(ui.viewer.page).toBe(3);
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(ui.viewer.page).toBe(2);
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(ui.viewer).toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).toBeNull();
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    expect(ui.open).toBe(true);
  });

  it('opens from inline detail and closes via close button or outside click', () => {
    const queue = [makeItem(1, { totalPages: 1, pages: 1 })];
    const pages = { loading: false, error: '', pages: [{ index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' }] };
    const { shadow, ui } = createHarness({ queue, splitPages: pages, splitTotal: 1 });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, `[data-action="toggle-item-detail"][data-id="${queue[0].id}"]`);
    click(shadow, '[data-action="open-page-viewer"][data-page="1"]');
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-nav--next').disabled).toBe(true);
    click(shadow, '.ehD-viewer-close');
    expect(ui.viewer).toBeNull();
    expect(shadow.querySelector('.ehD-queue-detail-panel')).not.toBeNull();
    click(shadow, '[data-action="open-page-viewer"][data-page="1"]');
    clickOutsidePage();
    expect(ui.viewer).toBeNull();
    expect(shadow.querySelector('.ehD-queue-detail-panel')).not.toBeNull();
  });

  it('moves to the next and previous gallery at page boundaries in queue order', () => {
    const queue = [makeItem(1, { totalPages: 2, pages: 2 }), makeItem(2, { totalPages: 3, pages: 3 })];
    const pagesByKey = {
      [queue[0].id]: { loading: false, error: '', pages: [{ index: 1, name: 'a1.jpg', thumb: 'https://ehgt.org/a1.jpg' }, { index: 2, name: 'a2.jpg', thumb: 'https://ehgt.org/a2.jpg' }] },
      [queue[1].id]: { loading: false, error: '', pages: [{ index: 1, name: 'b1.jpg', thumb: 'https://ehgt.org/b1.jpg' }, { index: 2, name: 'b2.jpg', thumb: 'https://ehgt.org/b2.jpg' }, { index: 3, name: 'b3.jpg', thumb: 'https://ehgt.org/b3.jpg' }] },
    };
    const { shadow, ui, splitRequests } = createHarness({ queue, pagesByKey, splitTotal: 2 });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    click(shadow, '[data-action="open-page-viewer"][data-page="2"]');
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 1');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 2 / 2 页');
    expect(shadow.querySelector('.ehD-viewer-nav--next').disabled).toBe(false);
    expect(shadow.querySelector('.ehD-viewer-nav--next').getAttribute('aria-label')).toBe('下一个画廊');
    expect(shadow.querySelector('.ehD-viewer-nav--next').getAttribute('title')).toBe('下一个画廊');
    expect(shadow.querySelector('.ehD-viewer-step[data-action="viewer-next"]').textContent).toContain('下一个画廊');
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(ui.splitSelectedId).toBe(queue[1].id);
    expect(splitRequests[splitRequests.length - 1].id).toBe(queue[1].id);
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 2');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 3 页');
    expect(shadow.querySelector('.ehD-viewer-gallery-count').textContent).toBe('2/2');
    expect(shadow.querySelector('.ehD-viewer-nav--prev').disabled).toBe(false);
    expect(shadow.querySelector('.ehD-viewer-nav--prev').getAttribute('aria-label')).toBe('上一个画廊');
    expect(shadow.querySelector('.ehD-viewer-nav--prev').getAttribute('title')).toBe('上一个画廊');
    expect(shadow.querySelector('.ehD-viewer-step[data-action="viewer-prev"]').textContent).toContain('上一个画廊');
    expect(shadow.querySelector('.ehD-toast').textContent).toBe('下一个画廊：Gallery 2');
    click(shadow, '.ehD-viewer-step[data-action="viewer-prev"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    expect(ui.splitSelectedId).toBe(queue[0].id);
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 1');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
    expect(shadow.querySelectorAll('.ehD-toast')[shadow.querySelectorAll('.ehD-toast').length - 1].textContent).toBe('上一个画廊：Gallery 1');
    vi.advanceTimersByTime(2000);
    expect(shadow.querySelectorAll('.ehD-toast.is-leaving').length).toBe(2);
    vi.advanceTimersByTime(240);
    expect(shadow.querySelectorAll('.ehD-toast').length).toBe(0);
    click(shadow, '.ehD-viewer-step[data-action="viewer-prev"]');
    expect(ui.viewer.page).toBe(1);
    expect(shadow.querySelector('.ehD-viewer-nav--prev').disabled).toBe(true);
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 3 });
    expect(shadow.querySelector('.ehD-viewer-nav--next').disabled).toBe(true);
  });

  it('switches galleries directly with ArrowUp/ArrowDown and always lands on page 1', () => {
    const queue = [
      makeItem(1, { totalPages: 2, pages: 2 }),
      makeItem(2, { totalPages: 3, pages: 3 }),
      makeItem(3, { totalPages: 2, pages: 2 }),
    ];
    const pagesByKey = {
      [queue[0].id]: { loading: false, error: '', pages: [{ index: 1, name: 'a1.jpg', thumb: 'https://ehgt.org/a1.jpg' }, { index: 2, name: 'a2.jpg', thumb: 'https://ehgt.org/a2.jpg' }] },
      [queue[1].id]: { loading: false, error: '', pages: [{ index: 1, name: 'b1.jpg', thumb: 'https://ehgt.org/b1.jpg' }, { index: 2, name: 'b2.jpg', thumb: 'https://ehgt.org/b2.jpg' }, { index: 3, name: 'b3.jpg', thumb: 'https://ehgt.org/b3.jpg' }] },
      [queue[2].id]: { loading: false, error: '', pages: [{ index: 1, name: 'c1.jpg', thumb: 'https://ehgt.org/c1.jpg' }, { index: 2, name: 'c2.jpg', thumb: 'https://ehgt.org/c2.jpg' }] },
    };
    const { shadow, ui } = createHarness({ queue, pagesByKey, splitTotal: 2 });
    const press = (key) => shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    const lastToast = () => {
      const toasts = shadow.querySelectorAll('.ehD-toast');
      return toasts.length ? toasts[toasts.length - 1].textContent : '';
    };
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    click(shadow, '[data-action="open-page-viewer"][data-page="1"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });

    press('ArrowDown');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 2');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 3 页');
    expect(lastToast()).toBe('下一个画廊：Gallery 2');

    press('ArrowRight');
    expect(ui.viewer.page).toBe(2);
    press('ArrowUp');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 1');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
    expect(lastToast()).toBe('上一个画廊：Gallery 1');

    press('ArrowDown');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    press('ArrowRight');
    expect(ui.viewer.page).toBe(2);
    press('ArrowDown');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[2].id, page: 1 });
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 3');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
    expect(lastToast()).toBe('下一个画廊：Gallery 3');

    press('ArrowDown');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[2].id, page: 1 });
    press('ArrowUp');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    press('ArrowUp');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    press('ArrowUp');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });

    press('ArrowLeft');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    press('ArrowRight');
    expect(ui.viewer.page).toBe(2);
    press('ArrowRight');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 3 页');
    press('ArrowLeft');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
  });

  it('renders a page filmstrip with page numbers and gallery covers', () => {
    const queue = [
      makeItem(1, { totalPages: 5, pages: 5, thumb: 'https://ehgt.org/cover1.webp', thumbSprite: { x: 0, y: 0, w: 200, h: 280 } }),
      makeItem(2, { totalPages: 5, pages: 5, thumb: 'https://ehgt.org/cover2.jpg' }),
      makeItem(3, { totalPages: 5, pages: 5, thumb: 'https://ehgt.org/cover3.webp', thumbSprite: { x: 200, y: 0, w: 200, h: 280 } }),
    ];
    const makePages = (prefix) => ({
      loading: false,
      error: '',
      pages: Array.from({ length: 5 }, (_, i) => ({ index: i + 1, name: `${prefix}${i + 1}.jpg`, thumb: `https://ehgt.org/${prefix}${i + 1}.jpg` })),
    });
    const pagesByKey = {
      [queue[0].id]: makePages('a'),
      [queue[1].id]: makePages('b'),
      [queue[2].id]: makePages('c'),
    };
    const { shadow, ui } = createHarness({ queue, pagesByKey, splitTotal: 5 });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    click(shadow, '[data-action="open-page-viewer"][data-page="1"]');
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    click(shadow, '.ehD-viewer-strip-page[data-page="3"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 3 });

    const strip = shadow.querySelector('.ehD-viewer-strip');
    expect(strip).not.toBeNull();
    expect(strip.getAttribute('aria-label')).toBe('页面缩略图');
    const pageButtons = Array.from(strip.querySelectorAll('.ehD-viewer-strip-page'));
    expect(pageButtons.map((b) => b.dataset.page)).toEqual(['1', '2', '3', '4', '5']);
    expect(pageButtons.map((b) => b.querySelector('.ehD-viewer-strip-num').textContent)).toEqual(['1', '2', '3', '4', '5']);
    const current = strip.querySelector('.ehD-viewer-strip-page.is-current');
    expect(current.dataset.page).toBe('3');
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(current.querySelector('.ehD-viewer-strip-num').textContent).toBe('3');
    expect(current.querySelector('.ehD-viewer-strip-thumb img').getAttribute('src')).toBe('https://ehgt.org/b3.jpg');

    const covers = Array.from(strip.querySelectorAll('.ehD-viewer-strip-cover'));
    expect(covers.length).toBe(2);
    expect(covers[0].dataset.action).toBe('viewer-gallery-prev');
    expect(covers[0].getAttribute('aria-label')).toBe('上一个画廊');
    expect(covers[0].querySelector('.ehD-cover--sprite')).not.toBeNull();
    expect(covers[0].querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('cover1.webp');
    expect(covers[1].dataset.action).toBe('viewer-gallery-next');
    expect(covers[1].getAttribute('aria-label')).toBe('下一个画廊');
    expect(covers[1].querySelector('.ehD-cover--sprite')).not.toBeNull();
    expect(covers[1].querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('cover3.webp');

    click(shadow, '.ehD-viewer-strip-page[data-page="5"]');
    expect(ui.viewer.page).toBe(5);
    expect(shadow.querySelector('.ehD-viewer-strip-page.is-current').dataset.page).toBe('5');
    click(shadow, '.ehD-viewer-strip-cover[data-action="viewer-gallery-prev"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    expect(shadow.querySelector('.ehD-viewer-strip-page.is-current').dataset.page).toBe('1');
    expect(shadow.querySelectorAll('.ehD-viewer-strip-cover').length).toBe(1);
    expect(shadow.querySelector('.ehD-viewer-strip-cover').dataset.action).toBe('viewer-gallery-next');
    click(shadow, '.ehD-viewer-strip-cover[data-action="viewer-gallery-next"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(shadow.querySelectorAll('.ehD-viewer-strip-cover').length).toBe(2);
  });

  it('renders only a window of page thumbnails around the current page for huge galleries', () => {
    const pages = Array.from({ length: 2005 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: `https://ehgt.org/${i + 1}.jpg` }));
    const queue = [makeItem(1, { totalPages: 2005, pages: 2005 })];
    const { shadow, ui, widget } = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
      splitTotal: 2005,
    });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1000, detailKey: queue[0].id });
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1000 });
    const buttons = Array.from(shadow.querySelectorAll('.ehD-viewer-strip-page'));
    expect(buttons.length).toBe(41);
    expect(buttons[0].dataset.page).toBe('980');
    expect(buttons[40].dataset.page).toBe('1020');
    expect(shadow.querySelector('.ehD-viewer-strip-page.is-current').dataset.page).toBe('1000');
    expect(shadow.querySelector('.ehD-viewer-strip-page.is-current .ehD-viewer-strip-num').textContent).toBe('1000');

    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(ui.viewer.page).toBe(1001);
    const nextButtons = Array.from(shadow.querySelectorAll('.ehD-viewer-strip-page'));
    expect(nextButtons.length).toBe(41);
    expect(nextButtons[0].dataset.page).toBe('981');
    expect(nextButtons[40].dataset.page).toBe('1021');
    expect(shadow.querySelector('.ehD-viewer-strip-page.is-current').dataset.page).toBe('1001');
  });

  it('renders all page thumbnails for moderate galleries up to the all-pages limit', () => {
    const pages = Array.from({ length: 80 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: `https://ehgt.org/${i + 1}.jpg` }));
    const queue = [makeItem(1, { totalPages: 80, pages: 80 })];
    const { shadow, ui, widget } = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
      splitTotal: 80,
    });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 40, detailKey: queue[0].id });
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 40 });
    const buttons = Array.from(shadow.querySelectorAll('.ehD-viewer-strip-page'));
    expect(buttons.length).toBe(80);
    expect(buttons[0].dataset.page).toBe('1');
    expect(buttons[79].dataset.page).toBe('80');
    expect(shadow.querySelector('.ehD-viewer-strip-page.is-current').dataset.page).toBe('40');
    const track = shadow.querySelector('.ehD-viewer-strip-track');
    expect(track.getAttribute('data-strip-all')).toBe('1');
    expect(track.getAttribute('data-strip-start')).toBe('1');
    expect(track.getAttribute('data-strip-end')).toBe('80');
    expect(track.getAttribute('data-strip-total')).toBe('80');
  });

  it('expands huge gallery filmstrip windows on scroll near either edge', () => {
    const pages = Array.from({ length: 2005 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: `https://ehgt.org/${i + 1}.jpg` }));
    const queue = [makeItem(1, { totalPages: 2005, pages: 2005 })];
    const { shadow, widget } = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
      splitTotal: 2005,
    });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1000, detailKey: queue[0].id });
    const track = shadow.querySelector('.ehD-viewer-strip-track');
    let scrollWidth = 1000;
    Object.defineProperty(track, 'scrollWidth', { configurable: true, get: () => scrollWidth });
    Object.defineProperty(track, 'clientWidth', { configurable: true, value: 300 });
    expect(track.getAttribute('data-strip-all')).toBe('0');
    expect(track.getAttribute('data-strip-start')).toBe('980');
    expect(track.getAttribute('data-strip-end')).toBe('1020');

    track.scrollLeft = 0;
    track.dispatchEvent(new Event('scroll'));
    let buttons = Array.from(shadow.querySelectorAll('.ehD-viewer-strip-page'));
    expect(buttons.length).toBe(61);
    expect(buttons[0].dataset.page).toBe('960');
    expect(buttons[60].dataset.page).toBe('1020');
    expect(track.getAttribute('data-strip-start')).toBe('960');
    expect(track.getAttribute('data-strip-end')).toBe('1020');

    scrollWidth = 2000;
    track.scrollLeft = 1700;
    track.dispatchEvent(new Event('scroll'));
    buttons = Array.from(shadow.querySelectorAll('.ehD-viewer-strip-page'));
    expect(buttons.length).toBe(81);
    expect(buttons[0].dataset.page).toBe('960');
    expect(buttons[80].dataset.page).toBe('1040');
    expect(track.getAttribute('data-strip-start')).toBe('960');
    expect(track.getAttribute('data-strip-end')).toBe('1040');
    expect(shadow.querySelector('.ehD-viewer-strip-page.is-current').dataset.page).toBe('1000');
  });

  it('shows a loading state in the filmstrip while gallery pages are loading', () => {
    const queue = [makeItem(1, { totalPages: 5, pages: 5 })];
    const { shadow, widget, state } = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: true, error: '', pages: [] } },
      splitTotal: 5,
    });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    const loading = shadow.querySelector('.ehD-viewer-strip-empty--loading');
    expect(loading).not.toBeNull();
    expect(loading.textContent).toContain('正在读取画廊页面…');
    expect(shadow.querySelectorAll('.ehD-viewer-strip-page').length).toBe(0);
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toContain('正在读取画廊页面…');

    state.pagesByKey[queue[0].id] = {
      loading: false,
      error: '',
      pages: Array.from({ length: 5 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: `https://ehgt.org/${i + 1}.jpg` })),
    };
    widget.refresh();
    expect(shadow.querySelector('.ehD-viewer-strip-empty--loading')).toBeNull();
    expect(Array.from(shadow.querySelectorAll('.ehD-viewer-strip-page')).map((b) => b.dataset.page)).toEqual(['1', '2', '3', '4', '5']);
  });

  it('shows sprite placeholders in the filmstrip until sprite images load', () => {
    const originalImage = window.Image;
    const loadedUrls = [];
    class FakeImage {
      set src(value) {
        this._src = value;
        loadedUrls.push(value);
        if (typeof this.onload === 'function') this.onload();
      }
      get src() { return this._src; }
    }
    window.Image = FakeImage;
    try {
      const queue = [
        makeItem(1, { totalPages: 3, pages: 3, thumb: 'https://ehgt.org/cover1.webp', thumbSprite: { x: 0, y: 0, w: 200, h: 280 } }),
        makeItem(2, { totalPages: 3, pages: 3, thumb: 'https://ehgt.org/cover2.webp', thumbSprite: { x: 200, y: 0, w: 200, h: 280 } }),
      ];
      const pages = Array.from({ length: 3 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: 'https://ehgt.org/sprite.webp', sprite: { x: i * 200, y: 0, w: 200, h: 280 } }));
      const { shadow, widget } = createHarness({
        queue,
        pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
        splitTotal: 3,
      });
      widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
      const thumbs = Array.from(shadow.querySelectorAll('.ehD-viewer-strip-thumb[data-sprite-url]'));
      expect(thumbs.length).toBe(3);
      expect(thumbs.every((thumb) => thumb.classList.contains('is-loaded'))).toBe(true);
      expect(thumbs.every((thumb) => !!thumb.querySelector('.ehD-viewer-strip-thumb-loading'))).toBe(true);
      const cover = shadow.querySelector('.ehD-viewer-strip-cover-sprite[data-sprite-url]');
      expect(cover).not.toBeNull();
      expect(cover.classList.contains('is-loaded')).toBe(true);
      expect(cover.querySelector('.ehD-viewer-strip-thumb-loading')).not.toBeNull();
      expect(loadedUrls).toContain('https://ehgt.org/sprite.webp');
      expect(loadedUrls).toContain('https://ehgt.org/cover2.webp');
    }
    finally {
      window.Image = originalImage;
    }
  });

  it('opens the viewer without expanding the panel and requests pages via openViewer', () => {
    const listing = [
      { gid: '4435713', token: '394ebf9d8b', url: 'https://exhentai.org/g/4435713/394ebf9d8b/', host: 'exhentai.org', title: 'First', pages: 2, category: 'Doujinshi', uploader: 'u', thumb: 'https://ehgt.org/t/1.jpg' },
      { gid: '4435725', token: 'a529d7c71d', url: 'https://exhentai.org/g/4435725/a529d7c71d/', host: 'exhentai.org', title: 'Second', pages: 3, category: 'Misc', uploader: 'v', thumb: '' },
    ];
    const pagesByKey = {
      'listing:4435713': { loading: false, error: '', pages: [{ index: 1, name: 'a1.jpg', thumb: 'https://ehgt.org/a1.jpg' }, { index: 2, name: 'a2.jpg', thumb: 'https://ehgt.org/a2.jpg' }] },
      'listing:4435725': { loading: false, error: '', pages: [{ index: 1, name: 'b1.jpg', thumb: 'https://ehgt.org/b1.jpg' }, { index: 2, name: 'b2.jpg', thumb: 'https://ehgt.org/b2.jpg' }, { index: 3, name: 'b3.jpg', thumb: 'https://ehgt.org/b3.jpg' }] },
    };
    const { shadow, ui, widget, splitRequests } = createHarness({ scenario: 'listing', listing, pagesByKey });
    widget.close();
    vi.advanceTimersByTime(200);
    expect(ui.open).toBe(false);
    widget.openViewer({ source: 'listing', id: '4435713', page: 1, detailKey: 'listing:4435713' });
    expect(ui.open).toBe(false);
    expect(window.localStorage.getItem('ehd-panel-open')).toBe('0');
    expect(ui.tab).toBe('current');
    expect(ui.viewer).toEqual({ source: 'listing', id: '4435713', page: 1 });
    expect(ui.expandedListingGid).toBe('4435713');
    expect(splitRequests[splitRequests.length - 1].id).toBe('listing:4435713');
    expect(shadow.querySelector('.ehD-panel')).toBeNull();
    expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    expect(shadow.activeElement).toBe(shadow.querySelector('.ehD-viewer-close'));
    expect(shadow.getElementById('ehd-toasts').classList.contains('ehD-toasts--viewer')).toBe(true);
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('First');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
    expect(shadow.querySelector('.ehD-viewer-nav--prev').disabled).toBe(true);
    expect(shadow.querySelector('.ehD-viewer-nav--next').disabled).toBe(false);
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer).toEqual({ source: 'listing', id: '4435713', page: 2 });
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 2 / 2 页');
    expect(shadow.querySelector('.ehD-viewer-nav--next').getAttribute('aria-label')).toBe('下一个画廊');
    expect(shadow.querySelector('.ehD-viewer-step[data-action="viewer-next"]').textContent).toContain('下一个画廊');
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer).toEqual({ source: 'listing', id: '4435725', page: 1 });
    expect(ui.expandedListingGid).toBe('4435725');
    expect(splitRequests[splitRequests.length - 1].id).toBe('listing:4435725');
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Second');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 3 页');
    expect(shadow.querySelector('.ehD-viewer-nav--prev').getAttribute('aria-label')).toBe('上一个画廊');
    expect(shadow.querySelector('.ehD-viewer-step[data-action="viewer-prev"]').textContent).toContain('上一个画廊');
    expect(shadow.querySelector('.ehD-toast').textContent).toBe('下一个画廊：Second');
    click(shadow, '.ehD-viewer-close');
    expect(ui.viewer).toBeNull();
    expect(ui.open).toBe(false);
    expect(shadow.querySelector('.ehD-panel')).toBeNull();
    expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
    expect(shadow.activeElement).toBe(shadow.querySelector('.ehD-launcher'));
    expect(shadow.getElementById('ehd-toasts').classList.contains('ehD-toasts--viewer')).toBe(false);
    click(shadow, '[data-action="open-panel"]');
    expect(ui.open).toBe(true);
    expect(ui.tab).toBe('current');
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    expect(shadow.querySelector('.ehD-pick-item[data-gid="4435725"]').classList.contains('is-expanded')).toBe(true);
    widget.openViewer({ source: 'listing', id: '4435713', page: 1, detailKey: 'listing:4435713' });
    expect(ui.open).toBe(true);
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
  });

  it('shows a viewer header add toggle for queue, listing and current sources', () => {
    const queue = [makeItem(1)];
    const queuePages = { loading: false, error: '', pages: [{ index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' }] };
    const queueHarness = createHarness({ queue, splitPages: queuePages, splitTotal: 1 });
    click(queueHarness.shadow, '[data-action="tab"][data-tab="list"]');
    click(queueHarness.shadow, '[data-action="toggle-split"]');
    click(queueHarness.shadow, '[data-action="open-page-viewer"][data-page="1"]');
    const queueAdd = queueHarness.shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4001"]');
    expect(queueAdd).not.toBeNull();
    expect(queueAdd.getAttribute('aria-pressed')).toBe('true');
    expect(queueAdd.getAttribute('data-add-state')).toBe('added');
    expect(queueAdd.getAttribute('aria-label')).toBe('已加入清单');
    expect(queueAdd.getAttribute('title')).toBe('已加入清单');
    expect(queueAdd.innerHTML).toContain('M12 3v12');
    expect(queueAdd.querySelector('.ehD-icon')).not.toBeNull();
    queueAdd.focus();
    click(queueHarness.shadow, '.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4001"]');
    expect(queueHarness.actions[queueHarness.actions.length - 1]).toEqual({ action: 'start-item', payload: { id: '4001_aaaaaaaaa1', gid: '4001', page: null, tab: null } });
    expect(queueHarness.shadow.activeElement).toBe(queueHarness.shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4001"]'));

    const listing = [{ gid: '4435713', token: '394ebf9d8b', url: 'https://exhentai.org/g/4435713/394ebf9d8b/', host: 'exhentai.org', title: 'First', pages: 2, category: 'Doujinshi', uploader: 'u', thumb: '' }];
    const listingPages = { 'listing:4435713': { loading: false, error: '', pages: [{ index: 1, name: 'a1.jpg', thumb: 'https://ehgt.org/a1.jpg' }] } };
    const listingHarness = createHarness({ scenario: 'listing', listing, pagesByKey: listingPages });
    listingHarness.widget.openViewer({ source: 'listing', id: '4435713', page: 1, detailKey: 'listing:4435713' });
    const listingAdd = listingHarness.shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
    expect(listingAdd).not.toBeNull();
    expect(listingAdd.getAttribute('aria-pressed')).toBe('false');
    expect(listingAdd.getAttribute('data-add-state')).toBe('none');
    expect(listingAdd.getAttribute('aria-label')).toBe('加入清单');
    expect(listingAdd.innerHTML).toContain('M12 5v14M5 12h14');
    click(listingHarness.shadow, '.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
    expect(listingHarness.actions[listingHarness.actions.length - 1]).toEqual({ action: 'toggle-gallery', payload: { id: null, gid: '4435713', page: null, tab: null } });

    const addedListingHarness = createHarness({
      scenario: 'listing',
      listing,
      queue: [makeItem(1, { gid: '4435713', token: '394ebf9d8b', id: '4435713_394ebf9d8b' })],
      pagesByKey: listingPages,
    });
    addedListingHarness.widget.openViewer({ source: 'listing', id: '4435713', page: 1, detailKey: '4435713_394ebf9d8b' });
    const addedListingAdd = addedListingHarness.shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="4435713"]');
    expect(addedListingAdd.getAttribute('aria-pressed')).toBe('true');
    expect(addedListingAdd.getAttribute('data-add-state')).toBe('added');
    expect(addedListingAdd.getAttribute('aria-label')).toBe('已加入清单');
    expect(addedListingAdd.innerHTML).toContain('M12 3v12');

    const currentPages = { loading: false, error: '', pages: [{ index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' }] };
    const currentHarness = createHarness({ currentPages });
    click(currentHarness.shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    const currentAdd = currentHarness.shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="12345"]');
    expect(currentAdd).not.toBeNull();
    expect(currentAdd.getAttribute('aria-pressed')).toBe('false');
    expect(currentAdd.getAttribute('data-add-state')).toBe('none');
    expect(currentAdd.getAttribute('aria-label')).toBe('加入清单');
    expect(currentAdd.innerHTML).toContain('M12 5v14M5 12h14');
    click(currentHarness.shadow, '.ehD-viewer-head [data-action="toggle-gallery"][data-gid="12345"]');
    expect(currentHarness.actions[currentHarness.actions.length - 1]).toEqual({ action: 'toggle-gallery', payload: { id: null, gid: '12345', page: null, tab: null } });

    const addedCurrentHarness = createHarness({
      currentPages,
      queue: [makeItem(1, { gid: '12345', token: 'abcdef0123', id: '12345_abcdef0123' })],
    });
    click(addedCurrentHarness.shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    const addedCurrentAdd = addedCurrentHarness.shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="12345"]');
    expect(addedCurrentAdd.getAttribute('aria-pressed')).toBe('true');
    expect(addedCurrentAdd.getAttribute('data-add-state')).toBe('added');
    expect(addedCurrentAdd.getAttribute('aria-label')).toBe('已加入清单');

    const doneCurrentHarness = createHarness({
      currentPages,
      queue: [makeItem(1, { gid: '12345', token: 'abcdef0123', id: '12345_abcdef0123', status: 'done' })],
    });
    click(doneCurrentHarness.shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    const doneCurrentAdd = doneCurrentHarness.shadow.querySelector('.ehD-viewer-head [data-action="toggle-gallery"][data-gid="12345"]');
    expect(doneCurrentAdd.getAttribute('data-add-state')).toBe('done');
    expect(doneCurrentAdd.getAttribute('aria-pressed')).toBe('true');
    expect(doneCurrentAdd.getAttribute('aria-label')).toBe('已下载');
    expect(doneCurrentAdd.getAttribute('title')).toBe('已下载');
    expect(doneCurrentAdd.innerHTML).toContain('m5 12 5 5L20 7');
    expect(doneCurrentAdd.innerHTML).not.toContain('M12 3v12');
  });

  it('syncs listing and viewer add controls live as queue status changes', () => {
    const item = makeItem(1, { gid: '4435713', token: '394ebf9d8b', id: '4435713_394ebf9d8b', status: 'queued' });
    const listing = [{ gid: '4435713', token: '394ebf9d8b', url: 'https://e-hentai.org/g/4435713/394ebf9d8b/', host: 'e-hentai.org', title: 'First', pages: 2, category: 'Doujinshi', uploader: 'u', thumb: '' }];
    const pagesByKey = { 'listing:4435713': { loading: false, error: '', pages: [{ index: 1, name: 'a1.jpg', thumb: 'https://ehgt.org/a1.jpg' }] } };
    const { widget, shadow, state } = createHarness({ scenario: 'listing', listing, queue: [item], pagesByKey });
    const toggle = () => shadow.querySelector('.ehD-add-toggle[data-gid="4435713"]');
    expect(toggle().getAttribute('data-add-state')).toBe('added');
    expect(toggle().getAttribute('aria-label')).toBe('已加入清单');
    expect(toggle().innerHTML).toContain('M12 3v12');

    widget.openViewer({ source: 'listing', id: '4435713', page: 1, detailKey: '4435713_394ebf9d8b' });
    expect(shadow.querySelector('.ehD-viewer-add').getAttribute('data-add-state')).toBe('added');
    expect(shadow.querySelector('.ehD-viewer-add').getAttribute('aria-label')).toBe('已加入清单');

    item.status = 'done';
    widget.refresh();
    expect(toggle().getAttribute('data-add-state')).toBe('done');
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(toggle().getAttribute('aria-label')).toBe('已下载');
    expect(toggle().innerHTML).toContain('m5 12 5 5L20 7');
    expect(shadow.querySelector('.ehD-viewer-add').getAttribute('data-add-state')).toBe('done');
    expect(shadow.querySelector('.ehD-viewer-add').getAttribute('aria-label')).toBe('已下载');
    expect(shadow.querySelector('.ehD-viewer-add').innerHTML).toContain('m5 12 5 5L20 7');

    state.queue = [];
    widget.refresh();
    expect(toggle().getAttribute('data-add-state')).toBe('none');
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    expect(toggle().getAttribute('aria-label')).toBe('加入清单');
    expect(toggle().innerHTML).toContain('M12 5v14M5 12h14');
    expect(shadow.querySelector('.ehD-viewer-add').getAttribute('data-add-state')).toBe('none');
    expect(shadow.querySelector('.ehD-viewer-add').getAttribute('aria-label')).toBe('加入清单');
  });

  it('renders the current gallery collect button in three states and syncs with the queue', () => {
    const currentItem = makeItem(1, { gid: '12345', token: 'abcdef0123', id: '12345_abcdef0123', status: 'queued' });
    const { widget, shadow, state } = createHarness({ currentItem, queue: [currentItem] });
    const btn = () => shadow.querySelector('.ehD-collect-btn');
    expect(btn().getAttribute('data-add-state')).toBe('added');
    expect(btn().getAttribute('aria-pressed')).toBe('true');
    expect(btn().textContent).toBe('已加入清单');
    expect(btn().innerHTML).toContain('M12 3v12');

    currentItem.status = 'downloading';
    currentItem.progress = 40;
    state.currentProgress = { percent: 40, done: 6, failed: 0, total: 15, activity: { kind: 'downloading' } };
    widget.refresh();
    expect(shadow.querySelector('.ehD-task-well')).not.toBeNull();
    expect(btn().getAttribute('data-add-state')).toBe('added');
    expect(btn().textContent).toBe('已加入清单');
    expect(btn().innerHTML).toContain('M12 3v12');

    currentItem.status = 'done';
    currentItem.progress = 100;
    currentItem.downloaded = 15;
    currentItem.finishedAt = 1700000000000;
    state.currentResult = { durationMs: 60000, pages: 15, sizeMB: 12 };
    widget.refresh();
    expect(shadow.querySelector('.ehD-task-well')).not.toBeNull();
    expect(btn().getAttribute('data-add-state')).toBe('done');
    expect(btn().getAttribute('aria-pressed')).toBe('true');
    expect(btn().textContent).toBe('已下载');
    expect(btn().innerHTML).toContain('m5 12 5 5L20 7');
    expect(shadow.querySelector('.ehD-task-well .ehD-state-pill--success').textContent).toBe('已完成');

    state.currentItem = null;
    state.queue = [];
    widget.refresh();
    expect(btn().getAttribute('data-add-state')).toBe('none');
    expect(btn().getAttribute('aria-pressed')).toBeNull();
    expect(btn().textContent).toBe('加入清单');
    expect(btn().innerHTML).toContain('M12 5v14M5 12h14');
  });
});

describe('three-step add-to-list controls', () => {
  const listing = [
    { gid: '4435713', token: '394ebf9d8b', url: 'https://exhentai.org/g/4435713/394ebf9d8b/', host: 'exhentai.org', title: 'First', pages: 2, category: 'Doujinshi', uploader: 'u', thumb: '' },
    { gid: '4435725', token: 'a529d7c71d', url: 'https://exhentai.org/g/4435725/a529d7c71d/', host: 'exhentai.org', title: 'Second', pages: 3, category: 'Misc', uploader: 'v', thumb: '' },
  ];
  const listingPages = {
    'listing:4435713': { loading: false, error: '', pages: [{ index: 1, name: 'a1.jpg', thumb: '' }] },
    'listing:4435725': { loading: false, error: '', pages: [{ index: 1, name: 'b1.jpg', thumb: '' }] },
  };
  const currentPages = { loading: false, error: '', pages: [{ index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' }] };
  const firstItem = () => makeItem(1, { gid: '4435713', token: '394ebf9d8b', id: '4435713_394ebf9d8b', title: 'First' });
  const secondItem = () => makeItem(2, { gid: '4435725', token: 'a529d7c71d', id: '4435725_a529d7c71d', title: 'Second' });
  const currentItem = () => makeItem(1, { gid: '12345', token: 'abcdef0123', id: '12345_abcdef0123', title: 'Sample Gallery Title' });

  it('cycles listing rows through add, jump-to-list, confirm and remove with a 3s auto reset', () => {
    const first = firstItem();
    const second = secondItem();
    const { widget, shadow, state, actions, ui } = createHarness({ scenario: 'listing', listing, pagesByKey: listingPages });
    const toggle = (gid) => shadow.querySelector(`.ehD-add-toggle[data-gid="${gid}"]`);
    expect(toggle('4435713').getAttribute('data-add-state')).toBe('none');

    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(actions).toEqual([{ action: 'toggle-gallery', payload: { id: null, gid: '4435713', page: null, tab: null } }]);

    state.queue = [first, second];
    widget.refresh();
    expect(toggle('4435713').getAttribute('data-add-state')).toBe('added');
    expect(toggle('4435713').innerHTML).toContain('M12 3v12');

    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(actions.length).toBe(1);
    expect(ui.tab).toBe('list');
    const toasts = shadow.querySelectorAll('.ehD-toast');
    expect(toasts[toasts.length - 1].textContent).toBe('已在清单中：First');
    expect(shadow.querySelector('.ehD-queue-item')).not.toBeNull();

    click(shadow, '[data-action="tab"][data-tab="current"]');
    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(actions.length).toBe(1);
    let btn = toggle('4435713');
    expect(btn.getAttribute('data-add-state')).toBe('confirm');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(btn.getAttribute('aria-label')).toBe('确认移除？');
    expect(btn.getAttribute('title')).toBe('确认移除？');
    expect(btn.innerHTML).toContain('M3.2 6.3h10.6');
    expect(btn.innerHTML).toContain('M15.9 5.4');
    expect(toggle('4435725').getAttribute('data-add-state')).toBe('added');

    vi.advanceTimersByTime(2999);
    expect(toggle('4435713').getAttribute('data-add-state')).toBe('confirm');
    vi.advanceTimersByTime(1);
    btn = toggle('4435713');
    expect(btn.getAttribute('data-add-state')).toBe('added');
    expect(btn.getAttribute('aria-label')).toBe('已加入清单');
    expect(btn.innerHTML).toContain('M12 3v12');

    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(toggle('4435713').getAttribute('data-add-state')).toBe('confirm');
    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(actions[actions.length - 1]).toEqual({ action: 'toggle-gallery', payload: { id: null, gid: '4435713', page: null, tab: null } });
    expect(actions.length).toBe(2);

    state.queue = [second];
    widget.refresh();
    expect(toggle('4435713').getAttribute('data-add-state')).toBe('none');
    expect(toggle('4435713').getAttribute('aria-label')).toBe('加入清单');
    expect(toggle('4435713').innerHTML).toContain('M12 5v14M5 12h14');

    state.queue = [first, second];
    widget.refresh();
    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(ui.tab).toBe('list');
    expect(actions.length).toBe(2);
    click(shadow, '[data-action="tab"][data-tab="current"]');
    expect(toggle('4435713').getAttribute('data-add-state')).toBe('added');
  });

  it('enters the confirm state directly for done listing rows and restores the green check after 3s', () => {
    const done = firstItem();
    done.status = 'done';
    const { widget, shadow, state, actions, ui } = createHarness({ scenario: 'listing', listing, queue: [done], pagesByKey: listingPages });
    const toggle = () => shadow.querySelector('.ehD-add-toggle[data-gid="4435713"]');
    expect(toggle().getAttribute('data-add-state')).toBe('done');
    expect(toggle().innerHTML).toContain('m5 12 5 5L20 7');

    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(actions.length).toBe(0);
    expect(ui.tab).toBe('current');
    expect(toggle().getAttribute('data-add-state')).toBe('confirm');
    expect(toggle().getAttribute('aria-label')).toBe('确认移除？');
    expect(toggle().innerHTML).toContain('M3.2 6.3h10.6');

    vi.advanceTimersByTime(3000);
    expect(toggle().getAttribute('data-add-state')).toBe('done');
    expect(toggle().getAttribute('aria-label')).toBe('已下载');
    expect(toggle().innerHTML).toContain('m5 12 5 5L20 7');

    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(toggle().getAttribute('data-add-state')).toBe('confirm');
    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(actions).toEqual([{ action: 'toggle-gallery', payload: { id: null, gid: '4435713', page: null, tab: null } }]);
    state.queue = [];
    widget.refresh();
    expect(toggle().getAttribute('data-add-state')).toBe('none');
  });

  it('cycles the current gallery collect button through add, jump-to-list, confirm and remove', () => {
    const item = currentItem();
    const { widget, shadow, state, actions, ui } = createHarness({ currentPages });
    const collect = () => shadow.querySelector('.ehD-collect-btn');
    expect(collect().getAttribute('data-add-state')).toBe('none');
    expect(collect().getAttribute('aria-label')).toBe('加入清单');
    expect(collect().getAttribute('title')).toBe('加入清单');

    click(shadow, '.ehD-collect-btn');
    expect(actions).toEqual([{ action: 'collect-current', payload: { id: null, gid: null, page: null, tab: null } }]);

    state.currentItem = item;
    state.queue = [item];
    widget.refresh();
    expect(collect().getAttribute('data-add-state')).toBe('added');
    expect(collect().getAttribute('aria-label')).toBe('已加入清单');

    click(shadow, '.ehD-collect-btn');
    expect(actions.length).toBe(1);
    expect(ui.tab).toBe('list');
    const toasts = shadow.querySelectorAll('.ehD-toast');
    expect(toasts[toasts.length - 1].textContent).toBe('已在清单中：Sample Gallery Title');

    click(shadow, '[data-action="tab"][data-tab="current"]');
    click(shadow, '.ehD-collect-btn');
    expect(collect().getAttribute('data-add-state')).toBe('confirm');
    expect(collect().getAttribute('aria-pressed')).toBe('true');
    expect(collect().textContent).toBe('确认移除？');
    expect(collect().getAttribute('aria-label')).toBe('确认移除？');
    expect(collect().getAttribute('title')).toBe('确认移除？');
    expect(collect().innerHTML).toContain('M3.2 6.3h10.6');
    expect(collect().innerHTML).toContain('M15.9 5.4');

    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="tab"][data-tab="current"]');
    expect(collect().getAttribute('data-add-state')).toBe('added');
    expect(ui.addConfirmGid).toBeNull();

    click(shadow, '.ehD-collect-btn');
    expect(collect().getAttribute('data-add-state')).toBe('confirm');
    click(shadow, '.ehD-collect-btn');
    expect(actions[actions.length - 1]).toEqual({ action: 'toggle-gallery', payload: { id: null, gid: '12345', page: null, tab: null } });
    state.currentItem = null;
    state.queue = [];
    widget.refresh();
    expect(collect().getAttribute('data-add-state')).toBe('none');
    expect(collect().textContent).toBe('加入清单');
  });

  it('enters confirm directly for done collect buttons and handles downloading items without removing', () => {
    const done = currentItem();
    done.status = 'done';
    const harness = createHarness({ queue: [done], currentItem: done, currentResult: { durationMs: 1000, pages: 15, sizeMB: 2 } });
    click(harness.shadow, '.ehD-collect-btn');
    expect(harness.actions.length).toBe(0);
    expect(harness.shadow.querySelector('.ehD-collect-btn').getAttribute('data-add-state')).toBe('confirm');
    expect(harness.shadow.querySelector('.ehD-collect-btn').textContent).toBe('确认移除？');
    vi.advanceTimersByTime(3000);
    expect(harness.shadow.querySelector('.ehD-collect-btn').getAttribute('data-add-state')).toBe('done');
    expect(harness.shadow.querySelector('.ehD-collect-btn').textContent).toBe('已下载');
    click(harness.shadow, '.ehD-collect-btn');
    click(harness.shadow, '.ehD-collect-btn');
    expect(harness.actions[harness.actions.length - 1]).toEqual({ action: 'toggle-gallery', payload: { id: null, gid: '12345', page: null, tab: null } });

    const downloading = currentItem();
    downloading.status = 'downloading';
    downloading.progress = 30;
    const active = createHarness({
      queue: [downloading],
      activeId: downloading.id,
      currentItem: downloading,
      currentProgress: { percent: 30, done: 4, failed: 0, total: 15, activity: { kind: 'downloading' } },
    });
    const collect = () => active.shadow.querySelector('.ehD-collect-btn');
    click(active.shadow, '.ehD-collect-btn');
    expect(active.actions.length).toBe(0);
    expect(active.ui.tab).toBe('list');
    click(active.shadow, '[data-action="tab"][data-tab="current"]');
    click(active.shadow, '.ehD-collect-btn');
    expect(collect().getAttribute('data-add-state')).toBe('confirm');
    click(active.shadow, '.ehD-collect-btn');
    expect(active.actions).toEqual([{ action: 'toggle-gallery', payload: { id: null, gid: '12345', page: null, tab: null } }]);
    expect(active.ui.addConfirmGid).toBeNull();
    expect(collect().getAttribute('data-add-state')).toBe('added');
    expect(collect().textContent).toBe('已加入清单');
  });

  it('starts the download on the second viewer click, confirms on the third and removes on the fourth', () => {
    const item = currentItem();
    const { widget, shadow, state, actions, ui } = createHarness({ currentPages });
    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    const viewerAdd = () => shadow.querySelector('.ehD-viewer-add');
    expect(viewerAdd().getAttribute('data-add-state')).toBe('none');

    click(shadow, '.ehD-viewer-add');
    expect(actions).toEqual([{ action: 'toggle-gallery', payload: { id: null, gid: '12345', page: null, tab: null } }]);

    state.queue = [item];
    state.currentItem = item;
    widget.refresh();
    expect(viewerAdd().getAttribute('data-add-state')).toBe('added');

    click(shadow, '.ehD-viewer-add');
    expect(actions[actions.length - 1]).toEqual({ action: 'start-item', payload: { id: '12345_abcdef0123', gid: '12345', page: null, tab: null } });
    expect(ui.tab).toBe('current');
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();

    item.status = 'downloading';
    widget.refresh();
    expect(viewerAdd().getAttribute('data-add-state')).toBe('added');
    click(shadow, '.ehD-viewer-add');
    expect(viewerAdd().getAttribute('data-add-state')).toBe('confirm');
    expect(viewerAdd().getAttribute('aria-pressed')).toBe('true');
    expect(viewerAdd().getAttribute('aria-label')).toBe('确认移除？');
    expect(viewerAdd().getAttribute('title')).toBe('确认移除？');
    expect(viewerAdd().innerHTML).toContain('M3.2 6.3h10.6');
    expect(viewerAdd().innerHTML).toContain('M15.9 5.4');

    vi.advanceTimersByTime(3000);
    expect(viewerAdd().getAttribute('data-add-state')).toBe('added');
    expect(viewerAdd().innerHTML).toContain('M12 3v12');

    click(shadow, '.ehD-viewer-add');
    expect(viewerAdd().getAttribute('data-add-state')).toBe('confirm');
    click(shadow, '.ehD-viewer-add');
    expect(actions[actions.length - 1]).toEqual({ action: 'toggle-gallery', payload: { id: null, gid: '12345', page: null, tab: null } });
    expect(ui.addConfirmGid).toBeNull();
    widget.refresh();
    expect(viewerAdd().getAttribute('data-add-state')).toBe('added');
    expect(viewerAdd().innerHTML).toContain('M12 3v12');
  });

  it('enters confirm directly for a done viewer item and restores done after 3s', () => {
    const done = currentItem();
    done.status = 'done';
    const { shadow, actions } = createHarness({ queue: [done], currentItem: done, currentPages });
    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    const viewerAdd = () => shadow.querySelector('.ehD-viewer-add');
    expect(viewerAdd().getAttribute('data-add-state')).toBe('done');
    click(shadow, '.ehD-viewer-add');
    expect(actions.length).toBe(0);
    expect(viewerAdd().getAttribute('data-add-state')).toBe('confirm');
    expect(viewerAdd().getAttribute('aria-label')).toBe('确认移除？');
    expect(viewerAdd().innerHTML).toContain('M3.2 6.3h10.6');
    vi.advanceTimersByTime(3000);
    expect(viewerAdd().getAttribute('data-add-state')).toBe('done');
    expect(viewerAdd().getAttribute('aria-label')).toBe('已下载');
    expect(viewerAdd().innerHTML).toContain('m5 12 5 5L20 7');
    click(shadow, '.ehD-viewer-add');
    expect(viewerAdd().getAttribute('data-add-state')).toBe('confirm');
    click(shadow, '.ehD-viewer-add');
    expect(actions).toEqual([{ action: 'toggle-gallery', payload: { id: null, gid: '12345', page: null, tab: null } }]);
  });

  it('resumes paused viewer items through start-item on the second click', () => {
    const paused = currentItem();
    paused.status = 'paused';
    const { shadow, actions } = createHarness({ queue: [paused], currentItem: paused, currentPages });
    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    click(shadow, '.ehD-viewer-add');
    expect(actions).toEqual([{ action: 'start-item', payload: { id: '12345_abcdef0123', gid: '12345', page: null, tab: null } }]);
    expect(shadow.querySelector('.ehD-viewer-add').getAttribute('data-add-state')).toBe('added');
  });

  it('keeps the confirm state scoped to one gid and clears it on viewer close or item removal', () => {
    const first = firstItem();
    const second = secondItem();
    const { widget, shadow, state, ui } = createHarness({ scenario: 'listing', listing, queue: [first, second], pagesByKey: listingPages });
    const toggle = (gid) => shadow.querySelector(`.ehD-add-toggle[data-gid="${gid}"]`);

    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(ui.tab).toBe('list');
    click(shadow, '[data-action="tab"][data-tab="current"]');
    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(toggle('4435713').getAttribute('data-add-state')).toBe('confirm');
    expect(toggle('4435725').getAttribute('data-add-state')).toBe('added');

    click(shadow, '.ehD-add-toggle[data-gid="4435725"]');
    expect(ui.tab).toBe('list');
    expect(ui.addConfirmGid).toBeNull();
    click(shadow, '[data-action="tab"][data-tab="current"]');
    expect(toggle('4435713').getAttribute('data-add-state')).toBe('added');
    expect(toggle('4435725').getAttribute('data-add-state')).toBe('added');

    click(shadow, '.ehD-add-toggle[data-gid="4435725"]');
    expect(toggle('4435725').getAttribute('data-add-state')).toBe('confirm');
    expect(toggle('4435713').getAttribute('data-add-state')).toBe('added');
    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(toggle('4435713').getAttribute('data-add-state')).toBe('confirm');
    expect(toggle('4435725').getAttribute('data-add-state')).toBe('added');

    state.queue = [second];
    widget.refresh();
    expect(ui.addConfirmGid).toBeNull();
    expect(toggle('4435713').getAttribute('data-add-state')).toBe('none');

    const galleryItem = currentItem();
    const viewerHarness = createHarness({ queue: [galleryItem], currentItem: galleryItem, currentPages });
    click(viewerHarness.shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    click(viewerHarness.shadow, '.ehD-viewer-add');
    click(viewerHarness.shadow, '.ehD-viewer-add');
    expect(viewerHarness.shadow.querySelector('.ehD-viewer-add').getAttribute('data-add-state')).toBe('confirm');
    click(viewerHarness.shadow, '.ehD-viewer-close');
    expect(viewerHarness.ui.addConfirmGid).toBeNull();
    click(viewerHarness.shadow, '[data-action="open-page-viewer"][data-page="1"]');
    expect(viewerHarness.shadow.querySelector('.ehD-viewer-add').getAttribute('data-add-state')).toBe('added');
    expect(viewerHarness.actions.filter((entry) => entry.action === 'toggle-gallery').length).toBe(0);
  });

  it('uses the gallery display title in the jump-to-list toast', () => {
    const item = makeItem(1, { gid: '4435713', token: '394ebf9d8b', id: '4435713_394ebf9d8b', title: 'English Title', subtitle: '日本語タイトル' });
    const { shadow, ui } = createHarness({
      scenario: 'listing',
      listing,
      queue: [item],
      pagesByKey: listingPages,
      settings: { 'gallery-title': 'japanese' },
    });
    click(shadow, '.ehD-add-toggle[data-gid="4435713"]');
    expect(ui.tab).toBe('list');
    const toasts = shadow.querySelectorAll('.ehD-toast');
    expect(toasts[toasts.length - 1].textContent).toBe('已在清单中：日本語タイトル');
  });
});

describe('panel and viewer interaction', () => {
  const pages = {
    loading: false,
    error: '',
    pages: [
      { index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' },
      { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/t/2.jpg' },
      { index: 3, name: '003.jpg', thumb: 'https://ehgt.org/t/3.jpg' },
    ],
  };

  it('keeps the panel non-interactive while the viewer is open and closes the viewer from panel clicks without triggering panel actions', () => {
    const { shadow, ui } = createHarness({ currentPages: pages });
    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    expect(ui.viewer).toEqual({ source: 'current', id: '12345', page: 1 });
    expect(shadow.getElementById('ehd-widget').classList.contains('ehD-viewer-open')).toBe(true);

    clickComposed(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(ui.viewer).toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).toBeNull();
    expect(ui.tab).toBe('current');
    expect(ui.open).toBe(true);
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    expect(shadow.getElementById('ehd-widget').classList.contains('ehD-viewer-open')).toBe(false);

    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    expect(ui.viewer).not.toBeNull();
    clickComposed(shadow, '.ehD-panel');
    expect(ui.viewer).toBeNull();
    expect(ui.tab).toBe('current');
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();

    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    click(shadow, '[data-action="tab"][data-tab="list"]');
    expect(ui.viewer).toBeNull();
    expect(ui.tab).toBe('current');
    expect(ui.open).toBe(true);

    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    const stage = shadow.querySelector('.ehD-viewer-stage');
    stage.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(ui.viewer).not.toBeNull();
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer.page).toBe(2);
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();

    clickOutsidePage();
    expect(ui.viewer).toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).toBeNull();
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    expect(ui.open).toBe(true);
  });

  it('closes the viewer on composed outside clicks and lets the page receive the click', () => {
    const { shadow, ui } = createHarness({ currentPages: pages });
    const link = document.createElement('a');
    link.href = 'https://example.org/';
    document.body.appendChild(link);
    let pageClicks = 0;
    link.addEventListener('click', (event) => {
      pageClicks += 1;
      event.preventDefault();
    });
    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    expect(ui.viewer).not.toBeNull();

    clickComposed(shadow, '.ehD-viewer-panel');
    expect(ui.viewer).not.toBeNull();
    clickComposed(shadow, '.ehD-panel');
    expect(ui.viewer).toBeNull();
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    expect(ui.viewer).not.toBeNull();

    link.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true }));
    expect(pageClicks).toBe(1);
    expect(ui.viewer).toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).toBeNull();
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
  });

  it('keeps the viewer open when a completed save clicks its synthetic download link', () => {
    const { shadow, ui, widget } = createHarness({ currentPages: pages });
    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    expect(ui.viewer).toEqual({ source: 'current', id: '12345', page: 1 });
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:save-url');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    let savedAnchor = null;
    let pageClicks = 0;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      savedAnchor = this;
      this.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    document.addEventListener('click', (event) => {
      pageClicks += 1;
      event.preventDefault();
    }, { once: true });

    const url = downloadBlob(new Blob(['zip-bytes'], { type: 'application/zip' }), 'gallery.zip', { revokeDelayMs: 1000 });

    expect(url).toBe('blob:save-url');
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(savedAnchor).not.toBeNull();
    expect(savedAnchor.getAttribute('data-ehd-save')).toBe('');
    expect(pageClicks).toBe(1);
    expect(ui.viewer).toEqual({ source: 'current', id: '12345', page: 1 });
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    expect(shadow.getElementById('ehd-widget').classList.contains('ehD-viewer-open')).toBe(true);
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    vi.advanceTimersByTime(1000);
    expect(revokeSpy).toHaveBeenCalledWith('blob:save-url');
    widget.destroy();
  });

  it('keeps the detail info popover open when a save link click bubbles past the document', () => {
    const { ui, widget } = createHarness({ currentPages: pages });
    ui.infoOpen = 'range';
    widget.refresh();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:save-info-url');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      this.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    document.addEventListener('click', (event) => event.preventDefault(), { once: true });
    downloadBlob(new Blob(['zip']), 'gallery.zip', { revokeDelayMs: 1000 });
    expect(ui.infoOpen).toBe('range');
    expect(ui.viewer).toBeNull();
    widget.destroy();
  });

  it('keeps Escape closing the viewer first and ignores panel controls until the viewer is closed', () => {
    const { shadow, ui } = createHarness({ currentPages: pages });
    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    shadow.querySelector('.ehD-viewer').dispatchEvent(esc);
    expect(esc.defaultPrevented).toBe(true);
    expect(ui.viewer).toBeNull();
    expect(ui.open).toBe(true);
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();

    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    expect(ui.viewer).toEqual({ source: 'current', id: '12345', page: 1 });
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(ui.viewer).toBeNull();
    expect(ui.open).toBe(true);
    expect(ui.tab).toBe('current');
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).toBeNull();

    click(shadow, '[data-action="minimize"]');
    expect(ui.panelClosing).toBe(true);
    vi.advanceTimersByTime(200);
    expect(ui.open).toBe(false);
    expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
    expect(shadow.querySelector('.ehD-panel')).toBeNull();
  });

  it('minimizes the panel from the header button without closing the viewer and keeps browsing usable', () => {
    const gallery = { gid: '12345', token: 'abcdef0123', url: 'https://e-hentai.org/g/12345/abcdef0123/', title: 'Sample Gallery Title', subtitle: '', category: 'Doujinshi', uploader: 'uploader', pages: 3, thumb: '' };
    const { shadow, ui, widget } = createHarness({ currentPages: pages, gallery, settings: { 'viewer-zoom': true } });
    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    expect(ui.viewer).toEqual({ source: 'current', id: '12345', page: 1 });
    expect(shadow.getElementById('ehd-widget').classList.contains('ehD-viewer-open')).toBe(true);

    clickComposed(shadow, '[data-action="minimize"]');
    expect(ui.viewer).toEqual({ source: 'current', id: '12345', page: 1 });
    expect(ui.panelClosing).toBe(true);
    expect(ui.open).toBe(true);
    expect(shadow.querySelector('.ehD-panel--closing')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    expect(shadow.getElementById('ehd-widget').classList.contains('ehD-viewer-open')).toBe(true);
    vi.advanceTimersByTime(160);
    expect(ui.open).toBe(false);
    expect(ui.panelClosing).toBe(false);
    expect(shadow.querySelector('.ehD-panel')).toBeNull();
    expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 3 页');
    expect(shadow.getElementById('ehd-widget').classList.contains('ehD-viewer-open')).toBe(true);
    expect(shadow.getElementById('ehd-toasts').classList.contains('ehD-toasts--viewer')).toBe(true);
    expect(shadow.getElementById('ehd-toasts').classList.contains('ehD-toasts--raised')).toBe(true);

    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(ui.viewer.page).toBe(2);
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 2 / 3 页');
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(ui.viewer.page).toBe(3);
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(ui.viewer.page).toBe(1);
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer.page).toBe(2);
    click(shadow, '.ehD-viewer-strip [data-action="viewer-page"][data-page="3"]');
    expect(ui.viewer.page).toBe(3);
    shadow.querySelector('.ehD-viewer-stage').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').classList.contains('is-zoomed')).toBe(true);
    shadow.querySelector('.ehD-viewer-stage').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').classList.contains('is-zoomed')).toBe(false);

    click(shadow, '.ehD-viewer-actions [data-action="toggle-viewer-immersive"]');
    expect(ui.viewerImmersive).toBe(true);
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-immersive')).toBe('true');
    const escImmersive = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    shadow.querySelector('.ehD-viewer').dispatchEvent(escImmersive);
    expect(escImmersive.defaultPrevented).toBe(true);
    expect(ui.viewerImmersive).toBe(false);
    expect(ui.viewer).toEqual({ source: 'current', id: '12345', page: 3 });
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    const escClose = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    shadow.querySelector('.ehD-viewer').dispatchEvent(escClose);
    expect(escClose.defaultPrevented).toBe(true);
    expect(ui.viewer).toBeNull();
    expect(ui.open).toBe(false);
    expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
    expect(shadow.querySelector('.ehD-panel')).toBeNull();
    expect(shadow.activeElement).toBe(shadow.querySelector('.ehD-launcher'));
    expect(shadow.getElementById('ehd-widget').classList.contains('ehD-viewer-open')).toBe(false);
    widget.destroy();
  });

  it('keeps the viewer open across setPanelOpen(false) and setPanelOpen(true)', () => {
    const gallery = { gid: '12345', token: 'abcdef0123', url: 'https://e-hentai.org/g/12345/abcdef0123/', title: 'Sample Gallery Title', subtitle: '', category: 'Doujinshi', uploader: 'uploader', pages: 3, thumb: '' };
    const { shadow, ui, widget } = createHarness({ currentPages: pages, gallery });
    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    click(shadow, '.ehD-viewer-actions [data-action="toggle-viewer-immersive"]');
    expect(ui.viewerImmersive).toBe(true);
    widget.close();
    expect(ui.viewer).toEqual({ source: 'current', id: '12345', page: 1 });
    expect(ui.viewerImmersive).toBe(true);
    expect(ui.panelClosing).toBe(true);
    expect(shadow.querySelector('.ehD-panel--closing')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-immersive')).toBe('true');
    vi.advanceTimersByTime(160);
    expect(ui.open).toBe(false);
    expect(shadow.querySelector('.ehD-panel')).toBeNull();
    expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-immersive')).toBe('true');

    widget.open();
    expect(ui.open).toBe(true);
    expect(ui.viewer).toEqual({ source: 'current', id: '12345', page: 1 });
    expect(ui.viewerImmersive).toBe(true);
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    expect(shadow.querySelector('.ehD-launcher')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-immersive')).toBe('true');
    expect(shadow.getElementById('ehd-widget').classList.contains('ehD-viewer-open')).toBe(true);
    click(shadow, '.ehD-viewer-actions [data-action="toggle-viewer-immersive"]');
    expect(ui.viewerImmersive).toBe(false);
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer).toEqual({ source: 'current', id: '12345', page: 2 });
    clickComposed(shadow, '.ehD-panel');
    expect(ui.viewer).toBeNull();
    expect(ui.open).toBe(true);
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).toBeNull();
    widget.destroy();
  });

  it('keeps queue viewer navigation and gallery switching working while the panel is minimized', () => {
    const queue = [makeItem(1, { pages: 2, totalPages: 2 }), makeItem(2, { pages: 2, totalPages: 2 })];
    const pagesByKey = {
      [queue[0].id]: { loading: false, error: '', pages: [{ index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' }, { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/t/2.jpg' }] },
      [queue[1].id]: { loading: false, error: '', pages: [{ index: 1, name: '101.jpg', thumb: 'https://ehgt.org/t/11.jpg' }, { index: 2, name: '102.jpg', thumb: 'https://ehgt.org/t/12.jpg' }] },
    };
    const { shadow, ui } = createHarness({ queue, pagesByKey, splitTotal: 2 });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    click(shadow, '[data-action="open-page-viewer"][data-page="1"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    click(shadow, '[data-action="minimize"]');
    vi.advanceTimersByTime(160);
    expect(ui.open).toBe(false);
    expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 1');
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 2');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 2 });
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 1');
    const toastTexts = Array.from(shadow.querySelectorAll('.ehD-toast')).map((el) => el.textContent);
    expect(toastTexts[toastTexts.length - 1]).toContain('Gallery 1');
  });

  it('keeps continuous reading mode and flow pages while the panel is minimized', () => {
    const gallery = { gid: '12345', token: 'abcdef0123', url: 'https://e-hentai.org/g/12345/abcdef0123/', title: 'Sample Gallery Title', subtitle: '', category: 'Doujinshi', uploader: 'uploader', pages: 3, thumb: '' };
    const { shadow, ui } = createHarness({ currentPages: pages, gallery, settings: { 'viewer-reading': 'continuous' } });
    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    expect(shadow.querySelector('.ehD-viewer-flow')).not.toBeNull();
    click(shadow, '[data-action="minimize"]');
    vi.advanceTimersByTime(160);
    expect(ui.open).toBe(false);
    expect(shadow.querySelector('.ehD-viewer-flow')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 3 页');
    click(shadow, '.ehD-viewer-close');
    expect(ui.viewer).toBeNull();
    expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
  });

  it('keeps the launcher non-interactive while the viewer is open and closes the viewer on launcher clicks', () => {
    const listing = [
      { gid: '4435713', token: '394ebf9d8b', url: 'https://exhentai.org/g/4435713/394ebf9d8b/', host: 'exhentai.org', title: 'First', pages: 2, category: 'Doujinshi', uploader: 'u', thumb: 'https://ehgt.org/t/1.jpg' },
    ];
    const pagesByKey = {
      'listing:4435713': { loading: false, error: '', pages: pages.pages.slice(0, 2) },
    };
    const { shadow, ui, widget } = createHarness({ scenario: 'listing', listing, pagesByKey });
    widget.close();
    vi.advanceTimersByTime(200);
    expect(ui.open).toBe(false);
    widget.openViewer({ source: 'listing', id: '4435713', page: 1, detailKey: 'listing:4435713' });
    expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    clickComposed(shadow, '.ehD-launcher');
    expect(ui.open).toBe(false);
    expect(ui.viewer).toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).toBeNull();
    expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
    click(shadow, '.ehD-launcher');
    expect(ui.open).toBe(true);
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
    expect(ui.viewer).toBeNull();
  });
});

describe('current gallery page viewer', () => {
  it('opens the viewer from the current gallery page list and flips pages', () => {
    const pages = {
      loading: false,
      error: '',
      pages: [
        { index: 1, name: 'pageTitle_sketch.png', thumb: 'https://ehgt.org/w/sprite.webp', sprite: { x: 0, y: 0, w: 200, h: 280 } },
        { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/t/2.jpg' },
        { index: 3, name: '003.jpg', thumb: 'https://ehgt.org/t/3.jpg' },
      ],
    };
    const { shadow, ui } = createHarness({ currentPages: pages });
    expect(shadow.querySelectorAll('.ehD-current-page').length).toBe(15);
    const thumbBtn = shadow.querySelector('.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    expect(thumbBtn).not.toBeNull();
    click(shadow, '.ehD-current-page [data-action="open-page-viewer"][data-page="1"]');
    expect(ui.viewer).toEqual({ source: 'current', id: '12345', page: 1 });
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Sample Gallery Title');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 15 页');
    expect(shadow.querySelector('.ehD-viewer-name').textContent).toBe('pageTitle_sketch.png');
    expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');
    expect(shadow.querySelector('.ehD-viewer-nav--prev').disabled).toBe(true);
    expect(shadow.querySelector('.ehD-viewer-nav--next').disabled).toBe(false);
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer.page).toBe(2);
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 2 / 15 页');
    expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#2');
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(ui.viewer.page).toBe(3);
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(ui.viewer.page).toBe(2);
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(ui.viewer).toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).toBeNull();
    expect(shadow.querySelector('.ehD-panel')).not.toBeNull();
  });

  it('shows more current pages and retries current page loading', () => {
    const pages = Array.from({ length: 200 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: `https://ehgt.org/t/${i + 1}.jpg` }));
    const { shadow, ui } = createHarness({
      gallery: { gid: '12345', token: 'abcdef0123', url: 'https://e-hentai.org/g/12345/abcdef0123/', title: 'Sample Gallery Title', subtitle: '', category: 'Doujinshi', uploader: 'uploader', pages: 200, thumb: '' },
      currentPages: { loading: false, error: '', pages },
    });
    expect(shadow.querySelectorAll('.ehD-current-page').length).toBe(150);
    click(shadow, '[data-action="current-more"]');
    expect(ui.currentPageWindow).toBe(300);
    expect(shadow.querySelectorAll('.ehD-current-page').length).toBe(200);
    const errorHarness = createHarness({ currentPages: { loading: false, error: 'network', pages: [] } });
    click(errorHarness.shadow, '[data-action="current-pages-retry"]');
    expect(errorHarness.currentPageRequests).toEqual([{ force: true }]);
  });
});

describe('listing detail and split view', () => {
  const listing = [
    { gid: '4435713', token: '394ebf9d8b', url: 'https://exhentai.org/g/4435713/394ebf9d8b/', host: 'exhentai.org', title: 'First', pages: 2, category: 'Doujinshi', uploader: 'u', thumb: 'https://ehgt.org/t/1.jpg' },
    { gid: '4435725', token: 'a529d7c71d', url: 'https://exhentai.org/g/4435725/a529d7c71d/', host: 'exhentai.org', title: 'Second', pages: 3, category: 'Misc', uploader: 'v', thumb: '' },
  ];
  const pagesByKey = {
    'listing:4435713': { loading: false, error: '', pages: [{ index: 1, name: 'a1.jpg', thumb: 'https://ehgt.org/a1.jpg' }, { index: 2, name: 'a2.jpg', thumb: 'https://ehgt.org/a2.jpg' }] },
    'listing:4435725': { loading: false, error: '', pages: [{ index: 1, name: 'b1.jpg', thumb: 'https://ehgt.org/b1.jpg' }, { index: 2, name: 'b2.jpg', thumb: 'https://ehgt.org/b2.jpg' }, { index: 3, name: 'b3.jpg', thumb: 'https://ehgt.org/b3.jpg' }] },
  };

  it('expands inline detail with thumbnails, range, cost and output in the listing tab', () => {
    const { shadow, ui, splitRequests, splitSelections } = createHarness({ scenario: 'listing', listing, pagesByKey });
    expect(shadow.querySelectorAll('.ehD-pick-row').length).toBe(2);
    expect(shadow.querySelector('[data-action="toggle-listing-detail"][data-gid="4435713"]').getAttribute('aria-expanded')).toBe('false');
    click(shadow, '[data-action="toggle-listing-detail"][data-gid="4435713"]');
    expect(ui.expandedListingGid).toBe('4435713');
    expect(splitRequests[splitRequests.length - 1].id).toBe('listing:4435713');
    const item = shadow.querySelector('.ehD-pick-item[data-gid="4435713"]');
    expect(item.classList.contains('is-expanded')).toBe(true);
    const detail = item.querySelector('.ehD-queue-detail-panel .ehD-split-detail');
    expect(detail).not.toBeNull();
    expect(detail.querySelector('[data-split-range]')).not.toBeNull();
    expect(detail.querySelector('[data-action="split-apply-range"]')).not.toBeNull();
    expect(detail.querySelectorAll('.ehD-split-page').length).toBe(2);
    expect(detail.querySelector('.ehD-split-thumb-btn[data-action="open-page-viewer"][data-page="1"]')).not.toBeNull();
    expect(detail.querySelector('.ehD-queue-cost')).toBeNull();
    expect(detail.querySelector('.ehD-queue-output').textContent).toContain('dir/First.zip');
    expect(detail.querySelector('.ehD-split-title')).toBeNull();
    expect(detail.querySelector('.ehD-split-head')).toBeNull();
    expect(detail.querySelector('.ehD-split-count')).toBeNull();
    const checkbox = detail.querySelector('[data-action="split-toggle-page"][data-page="2"]');
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    expect(splitSelections[splitSelections.length - 1]).toEqual({ id: 'listing:4435713', patch: { range: '', excludedPages: [2] } });
    expect(shadow.querySelector('.ehD-pick-item[data-gid="4435713"] [data-split-page="2"]').className).toContain('is-excluded');
    click(shadow, '[data-action="toggle-listing-detail"][data-gid="4435713"]');
    expect(ui.expandedListingGid).toBeNull();
    expect(shadow.querySelector('.ehD-queue-detail-panel')).toBeNull();
  });

  it('renders listing split view with cover nav items and independent detail', () => {
    const { shadow, ui, splitRequests } = createHarness({ scenario: 'listing', listing, pagesByKey });
    click(shadow, '[data-action="toggle-listing-split"]');
    expect(ui.listingSplitMode).toBe(true);
    expect(ui.listingSplitSelectedGid).toBe('4435713');
    expect(splitRequests[splitRequests.length - 1].id).toBe('listing:4435713');
    expect(shadow.querySelector('.ehD-panel-scroll').className).toContain('ehD-panel-scroll--split');
    expect(shadow.querySelector('.ehD-split')).not.toBeNull();
    const navItems = shadow.querySelectorAll('.ehD-split-list .ehD-split-item');
    expect(navItems.length).toBe(2);
    expect(navItems[0].classList.contains('is-selected')).toBe(true);
    expect(navItems[0].querySelector('.ehD-split-item-cover img').getAttribute('src')).toBe('https://ehgt.org/t/1.jpg');
    expect(navItems[1].querySelector('.ehD-split-item-cover').children.length).toBe(0);
    expect(shadow.querySelectorAll('.ehD-split-detail .ehD-split-page').length).toBe(2);
    click(shadow, '[data-action="listing-split-select"][data-gid="4435725"]');
    expect(ui.listingSplitSelectedGid).toBe('4435725');
    expect(splitRequests[splitRequests.length - 1].id).toBe('listing:4435725');
    expect(shadow.querySelector('.ehD-split-item.is-selected').getAttribute('data-gid')).toBe('4435725');
    expect(shadow.querySelectorAll('.ehD-split-detail .ehD-split-page').length).toBe(3);
    click(shadow, '[data-action="toggle-listing-split"]');
    expect(ui.listingSplitMode).toBe(false);
    expect(shadow.querySelector('.ehD-split')).toBeNull();
  });

  it('navigates across listing galleries in the viewer', () => {
    const { shadow, ui, splitRequests } = createHarness({ scenario: 'listing', listing, pagesByKey });
    click(shadow, '[data-action="toggle-listing-detail"][data-gid="4435713"]');
    click(shadow, '[data-action="open-page-viewer"][data-page="2"]');
    expect(ui.viewer).toEqual({ source: 'listing', id: '4435713', page: 2 });
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('First');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 2 / 2 页');
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer).toEqual({ source: 'listing', id: '4435725', page: 1 });
    expect(ui.expandedListingGid).toBe('4435725');
    expect(splitRequests[splitRequests.length - 1].id).toBe('listing:4435725');
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Second');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 3 页');
    click(shadow, '.ehD-viewer-step[data-action="viewer-prev"]');
    expect(ui.viewer).toEqual({ source: 'listing', id: '4435713', page: 1 });
    expect(ui.expandedListingGid).toBe('4435713');
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('First');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 2 页');
  });
});

describe('tabs and actions', () => {
  it('clarifies GP cost wording and tooltips in current, listing and queue views', () => {
    const gpCost = { cost: '35 + 243 GP', normalCost: 35, leastCost: 35, gp: 243, isUsingGP: true, isUsingOriginal: true };
    const gpTitle = '预计成本：35 Image Limits (图片浏览额度) + 243 GP (Gallery Points，下载原图所需)';
    const queue = [makeItem(1)];
    const listing = [{ gid: '4435713', token: '394ebf9d8b', url: 'https://exhentai.org/g/4435713/394ebf9d8b/', host: 'exhentai.org', title: 'First', pages: 15, category: 'Doujinshi', uploader: 'u', thumb: '' }];
    const { shadow } = createHarness({
      queue,
      listing,
      cost: gpCost,
      itemCosts: { [queue[0].id]: gpCost },
      listingCosts: { 4435713: gpCost },
    });
    const cost = shadow.querySelector('.ehD-gallery-meta .ehD-meta-cost');
    expect(cost.textContent).toBe('预计成本: 35 Image Limits + 243 GP');
    expect(cost.getAttribute('title')).toBe(gpTitle);
    click(shadow, '[data-action="tab"][data-tab="list"]');
    const queueCost = shadow.querySelector('.ehD-queue-cost');
    expect(queueCost.textContent).toBe('预计成本: 35 Image Limits + 243 GP');
    expect(queueCost.getAttribute('title')).toBe(gpTitle);
    click(shadow, '[data-action="toggle-item-detail"]');
    expect(shadow.querySelector('.ehD-queue-detail-panel .ehD-queue-cost')).toBeNull();
    expect(shadow.querySelector('.ehD-queue-cost').textContent).toBe('预计成本: 35 Image Limits + 243 GP');

    const listingHarness = createHarness({ scenario: 'listing', listing, listingCosts: { 4435713: gpCost } });
    const meta = listingHarness.shadow.querySelector('.ehD-pick-meta');
    expect(meta.textContent).toBe('Doujinshi · 15 页 · 预计成本: 35 Image Limits + 243 GP');
    expect(meta.getAttribute('title')).toBe(gpTitle);
  });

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

  it('renders the current gallery tab with estimated cost, warnings and actions', () => {
    const { shadow, actions } = createHarness({
      warnings: [{ tone: 'warn', text: 'Peak hours warning' }],
    });
    expect(shadow.querySelector('.ehD-gallery-title').textContent).toBe('Sample Gallery Title');
    const chips = Array.from(shadow.querySelectorAll('.ehD-chip')).map((chip) => chip.textContent);
    expect(chips).toEqual([]);
    const meta = shadow.querySelector('.ehD-gallery-meta');
    expect(meta.textContent).toBe('Doujinshi · 15 页 · 预计成本: 12');
    expect(meta.querySelector('.ehD-meta-cost').getAttribute('title')).toContain('预计成本：自 2019 年 8 月起');
    expect(chips).not.toContain('额度 1,200/5,000');
    expect(chips).not.toContain('可用额度 3,800');
    expect(chips).not.toContain('总额度 5,000');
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

  it('renders state-aware page row actions and forwards retry-page clicks with the page index', () => {
    const pageStates = [
      { state: 'done', progress: 1, name: '001.jpg', realIndex: 1 },
      { state: 'downloading', progress: 0.5, name: '002.jpg', realIndex: 2 },
      { state: 'retrying', progress: 0.3, name: '003.jpg', realIndex: 3, retry: 1 },
      { state: 'failed', progress: 0, name: '004.jpg', realIndex: 4, error: '失败！(用户中止)' },
      { state: 'waiting', progress: 0, name: '005.jpg', realIndex: 5 },
    ];
    const currentItem = makeItem(1, { status: 'downloading', progress: 40, downloaded: 1, failed: 1, totalPages: 5 });
    const { shadow, actions } = createHarness({
      queue: [currentItem],
      activeId: currentItem.id,
      currentItem,
      currentProgress: { done: 1, failed: 1, total: 5, percent: 20, speed: '', sizeMB: 1, pageStates, activity: { kind: 'downloading' } },
    });
    const rows = Array.from(shadow.querySelectorAll('.ehD-page-row'));
    expect(rows[0].querySelector('button')).toBeNull();
    expect(rows[1].querySelector('[data-action="abort-page"]').textContent).toBe('强制中止');
    expect(rows[2].querySelector('[data-action="abort-page"]').textContent).toBe('强制中止');
    expect(rows[3].querySelector('[data-action="retry-page"]').textContent).toBe('继续下载');
    expect(rows[3].querySelector('[data-action="abort-page"]')).toBeNull();
    expect(rows[4].querySelector('button')).toBeNull();
    click(shadow, '[data-action="retry-page"]');
    expect(actions[actions.length - 1].action).toBe('retry-page');
    expect(actions[actions.length - 1].payload.page).toBe(3);
    click(shadow, '[data-action="abort-page"]');
    expect(actions[actions.length - 1].action).toBe('abort-page');
    expect(actions[actions.length - 1].payload.page).toBe(1);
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

  it('renders queue items with cost, status and actions without inline output', () => {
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
    expect(items[0].querySelector('.ehD-queue-output')).toBeNull();
    expect(items[0].querySelector('.ehD-queue-meta').textContent).toBe('Doujinshi · 15 页');
    expect(items[0].querySelector('.ehD-queue-status').textContent).toBe('下载中 66% Doujinshi · 15 页 · 9/15 页 · 1.8 MB/s · 预计成本: 12');
    expect(items[0].querySelector('.ehD-queue-cost').textContent).toBe('预计成本: 12');
    expect(items[0].textContent.match(/预计成本/g).length).toBe(1);
    expect(items[0].querySelector('.ehD-state-pill').textContent).toBe('下载中 66%');
    expect(items[1].querySelector('.ehD-state-pill').textContent).toBe('失败');
    expect(items[1].querySelector('.ehD-queue-detail').textContent).toContain('网络错误');
    const donePill = items[2].querySelector('.ehD-state-pill');
    expect(donePill.textContent).toBe('已下载');
    expect(donePill.className).toContain('ehD-state-pill--success');
    expect(donePill.className).toContain('ehD-state-pill--done');
    expect(donePill.innerHTML).toContain('m5 12 5 5L20 7');
    expect(items[2].querySelector('.ehD-queue-detail').textContent).toContain('86.2 MB');
    const helperEl = shadow.querySelector('.ehD-list-head .ehD-helper');
    const helper = helperEl.textContent;
    expect(helper).toBe('3 个画廊 · 共 114 页 预计成本: 24');
    expect(helper).not.toContain('总额度');
    expect(helper).not.toContain('可用额度');
    expect(helperEl.querySelector('.ehD-chip--accent').textContent).toBe('预计成本: 24');
    expect(shadow.querySelector('.ehD-list-chips')).toBeNull();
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

  it('forwards range edits from the current tab and keeps numbering and file/folder fields out of it', () => {
    const { shadow, optionChanges } = createHarness();
    expect(shadow.getElementById('ehd-filename')).toBeNull();
    expect(shadow.getElementById('ehd-dirname')).toBeNull();
    expect(shadow.getElementById('ehd-number')).toBeNull();
    input(shadow, '#ehd-range', '2-3');
    expect(optionChanges).toEqual([
      { key: 'range', value: '2-3' },
    ]);
  });

  it('toggles the range help popover by click and closes it on outside clicks or Escape', () => {
    const { shadow, ui } = createHarness();
    const button = () => shadow.querySelector('.ehD-info-btn');
    const popover = () => shadow.getElementById('ehd-range-help');
    expect(button().hasAttribute('title')).toBe(false);
    expect(button().getAttribute('aria-expanded')).toBe('false');
    expect(popover().hasAttribute('hidden')).toBe(true);

    click(shadow, '.ehD-info-btn');
    expect(ui.infoOpen).toBe('range');
    expect(button().getAttribute('aria-expanded')).toBe('true');
    expect(popover().hasAttribute('hidden')).toBe(false);
    expect(popover().textContent).toContain('30-40/2');
    expect(popover().textContent.split('\n').length).toBeGreaterThan(10);

    click(shadow, '#ehd-range-help');
    expect(ui.infoOpen).toBe('range');
    expect(popover().hasAttribute('hidden')).toBe(false);

    click(shadow, '.ehD-gallery-title');
    expect(ui.infoOpen).toBeNull();
    expect(popover().hasAttribute('hidden')).toBe(true);
    expect(button().getAttribute('aria-expanded')).toBe('false');

    click(shadow, '.ehD-info-btn');
    expect(ui.infoOpen).toBe('range');
    click(shadow, '.ehD-info-btn');
    expect(ui.infoOpen).toBeNull();
    expect(popover().hasAttribute('hidden')).toBe(true);

    click(shadow, '.ehD-info-btn');
    clickOutsidePage();
    expect(ui.infoOpen).toBeNull();
    expect(popover().hasAttribute('hidden')).toBe(true);

    click(shadow, '.ehD-info-btn');
    button().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(ui.infoOpen).toBeNull();
    expect(ui.open).toBe(true);
    expect(popover().hasAttribute('hidden')).toBe(true);

    click(shadow, '.ehD-info-btn');
    click(shadow, '[data-action="tab"][data-tab="list"]');
    expect(ui.tab).toBe('list');
    expect(ui.infoOpen).toBeNull();
    click(shadow, '[data-action="tab"][data-tab="current"]');
    expect(shadow.getElementById('ehd-range-help').hasAttribute('hidden')).toBe(true);
  });

  it('marks the gallery current and list scroll containers so their page lists flex with the panel', () => {
    const gallery = createHarness({ queue: [makeItem(1)] });
    let scroll = gallery.shadow.querySelector('.ehD-panel-scroll');
    expect(scroll.classList.contains('ehD-panel-scroll--gallery')).toBe(true);
    expect(scroll.classList.contains('ehD-panel-scroll--gallery-list')).toBe(false);
    click(gallery.shadow, '[data-action="tab"][data-tab="list"]');
    scroll = gallery.shadow.querySelector('.ehD-panel-scroll');
    expect(scroll.classList.contains('ehD-panel-scroll--gallery-list')).toBe(true);
    expect(scroll.classList.contains('ehD-panel-scroll--gallery')).toBe(false);
    click(gallery.shadow, '[data-action="toggle-split"]');
    scroll = gallery.shadow.querySelector('.ehD-panel-scroll');
    expect(scroll.classList.contains('ehD-panel-scroll--split')).toBe(true);
    expect(scroll.classList.contains('ehD-panel-scroll--gallery-list')).toBe(true);

    const listing = createHarness({ scenario: 'listing', listing: [{ gid: '4435713', token: '394ebf9d8b', url: 'https://exhentai.org/g/4435713/394ebf9d8b/', host: 'exhentai.org', title: 'First', pages: 2, category: 'Doujinshi', uploader: 'u', thumb: '' }] });
    expect(listing.shadow.querySelector('.ehD-panel-scroll').classList.contains('ehD-panel-scroll--gallery')).toBe(false);
    click(listing.shadow, '[data-action="tab"][data-tab="list"]');
    expect(listing.shadow.querySelector('.ehD-panel-scroll').classList.contains('ehD-panel-scroll--gallery-list')).toBe(false);

    const none = createHarness({ scenario: 'none', queue: [makeItem(1)] });
    click(none.shadow, '[data-action="tab"][data-tab="list"]');
    expect(none.shadow.querySelector('.ehD-panel-scroll').classList.contains('ehD-panel-scroll--gallery-list')).toBe(false);
  });

  it('keeps the gallery current page list scroll position across re-renders', () => {
    const pages = Array.from({ length: 25 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: `https://ehgt.org/t/${i + 1}.jpg` }));
    const { widget, shadow } = createHarness({ currentPages: { loading: false, error: '', pages } });
    const list = shadow.querySelector('.ehD-current-pages .ehD-split-pages');
    expect(list).not.toBeNull();
    list.scrollTop = 120;
    widget.refresh();
    expect(shadow.querySelector('.ehD-current-pages .ehD-split-pages')).toBe(list);
    expect(shadow.querySelector('.ehD-current-pages .ehD-split-pages').scrollTop).toBe(120);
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

function installFakeImage() {
  const original = window.Image;
  const loadedUrls = [];
  class FakeImage {
    set src(value) {
      this._src = value;
      loadedUrls.push(value);
      if (typeof this.onload === 'function') this.onload();
    }
    get src() { return this._src; }
  }
  window.Image = FakeImage;
  return {
    loadedUrls,
    restore() { window.Image = original; },
  };
}

function makeSheetPages(count) {
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    const sheet = Math.floor(i / 20);
    const cell = i % 20;
    return {
      index: n,
      name: `${n}.jpg`,
      thumb: `https://zurswtyclg.hath.network/c2/key${sheet}/4433088-${sheet}.webp`,
      sprite: { x: cell * 200, y: 0, w: 200, h: 283 },
    };
  });
}

describe('viewer lazy sprite loading and gallery switch gate', () => {
  it('lazy-loads strip sprite sheets only for the current page neighbors and clicked pages', () => {
    const fake = installFakeImage();
    try {
      const pages = makeSheetPages(108);
      const queue = [makeItem(1, { totalPages: 108, pages: 108 })];
      const { shadow, ui, widget } = createHarness({
        queue,
        pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
        splitTotal: 108,
      });
      widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
      expect(shadow.querySelectorAll('.ehD-viewer-strip-page').length).toBe(108);
      expect(fake.loadedUrls).toEqual(['https://zurswtyclg.hath.network/c2/key0/4433088-0.webp']);
      const thumbOf = (n) => shadow.querySelector(`.ehD-viewer-strip-page[data-page="${n}"] .ehD-viewer-strip-thumb`);
      expect(thumbOf(1).classList.contains('is-loaded')).toBe(true);
      expect(thumbOf(4).classList.contains('is-loaded')).toBe(true);
      expect(thumbOf(5).getAttribute('data-sprite-state')).toBe('pending');
      expect(thumbOf(5).querySelector('.ehD-sprite-inner')).toBeNull();
      expect(thumbOf(50).getAttribute('data-sprite-state')).toBe('pending');

      click(shadow, '.ehD-viewer-strip-page[data-page="21"]');
      expect(ui.viewer.page).toBe(21);
      expect(fake.loadedUrls).toContain('https://zurswtyclg.hath.network/c2/key1/4433088-1.webp');
      expect(thumbOf(21).classList.contains('is-loaded')).toBe(true);
      expect(thumbOf(50).getAttribute('data-sprite-state')).toBe('pending');

      click(shadow, '.ehD-viewer-strip-page[data-page="108"]');
      expect(ui.viewer.page).toBe(108);
      expect(fake.loadedUrls).toContain('https://zurswtyclg.hath.network/c2/key5/4433088-5.webp');
      expect(thumbOf(108).classList.contains('is-loaded')).toBe(true);
      expect(thumbOf(108).querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('background-position:-1400px -0px');
    }
    finally {
      fake.restore();
    }
  });

  it('activates a pending strip thumbnail when IntersectionObserver reports it visible', () => {
    const fake = installFakeImage();
    const originalIO = window.IntersectionObserver;
    let observer = null;
    class FakeIntersectionObserver {
      constructor(callback, options) {
        this.callback = callback;
        this.options = options;
        this.observed = [];
        this.disconnected = false;
        observer = this;
      }
      observe(el) { this.observed.push(el); }
      disconnect() { this.disconnected = true; }
    }
    window.IntersectionObserver = FakeIntersectionObserver;
    try {
      const pages = makeSheetPages(108);
      const queue = [makeItem(1, { totalPages: 108, pages: 108 })];
      const { shadow, widget } = createHarness({
        queue,
        pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
        splitTotal: 108,
      });
      widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
      expect(observer).not.toBeNull();
      expect(observer.options.root).toBe(shadow.querySelector('.ehD-viewer-strip-track'));
      expect(observer.options.rootMargin).toBe('0px 160px');
      const target = shadow.querySelector('.ehD-viewer-strip-page[data-page="50"] .ehD-viewer-strip-thumb');
      expect(observer.observed).toContain(target);
      observer.callback([{ isIntersecting: true, target }]);
      expect(fake.loadedUrls).toContain('https://zurswtyclg.hath.network/c2/key2/4433088-2.webp');
      expect(target.classList.contains('is-loaded')).toBe(true);
      expect(target.querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('background-position:-1800px -0px');
      expect(fake.loadedUrls).not.toContain('https://zurswtyclg.hath.network/c2/key5/4433088-5.webp');
    }
    finally {
      window.IntersectionObserver = originalIO;
      fake.restore();
    }
  });

  it('never renders a shared sprite sheet as an img fallback when sprite metadata is missing', () => {
    const sheetUrl = 'https://zurswtyclg.hath.network/c2/key0/4433088-0.webp';
    const pages = Array.from({ length: 3 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: sheetUrl }));
    const queue = [makeItem(1, { totalPages: 3, pages: 3, thumb: sheetUrl })];
    const { shadow, widget } = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
      splitTotal: 3,
    });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(shadow.querySelectorAll('.ehD-viewer-strip-thumb img').length).toBe(0);
    expect(shadow.querySelector('.ehD-viewer-strip-thumb--empty').textContent).toBe('1');
    expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');
    expect(shadow.querySelector('.ehD-viewer-strip-cover-sprite')).toBeNull();
  });

  it('treats a single sheet-like thumbnail URL without sprite metadata as a numbered placeholder', () => {
    const sheetUrl = 'https://zurswtyclg.hath.network/c2/key0/4433088-0.webp';
    const pages = [{ index: 1, name: '1.jpg', thumb: sheetUrl }];
    const queue = [makeItem(1, { totalPages: 1, pages: 1 })];
    const { shadow, widget } = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
      splitTotal: 1,
    });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(shadow.querySelectorAll('.ehD-viewer-strip-thumb img').length).toBe(0);
    expect(shadow.querySelector('.ehD-viewer-strip-thumb--empty').textContent).toBe('1');
    expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');
  });

  it('blocks gallery switching while pages load but allows within-page flips and Esc', () => {
    const queue = [
      makeItem(1, { totalPages: 5, pages: 5 }),
      makeItem(2, { totalPages: 5, pages: 5 }),
      makeItem(3, { totalPages: 5, pages: 5 }),
    ];
    const loadedPages = {
      loading: false,
      error: '',
      pages: Array.from({ length: 5 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: `https://ehgt.org/${i + 1}.jpg` })),
    };
    const pagesByKey = {
      [queue[0].id]: loadedPages,
      [queue[1].id]: { loading: true, error: '', pages: [] },
      [queue[2].id]: loadedPages,
    };
    const { shadow, ui, widget, state } = createHarness({ queue, pagesByKey, splitTotal: 5 });
    widget.openViewer({ source: 'queue', id: queue[1].id, page: 1, detailKey: queue[1].id });
    const press = (key) => shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    const lastToast = () => {
      const toasts = shadow.querySelectorAll('.ehD-toast');
      return toasts.length ? toasts[toasts.length - 1].textContent : '';
    };
    press('ArrowUp');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(lastToast()).toBe('加载中…');
    press('ArrowDown');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(lastToast()).toBe('加载中…');
    press('ArrowLeft');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(lastToast()).toBe('加载中…');
    click(shadow, '.ehD-viewer-strip-cover[data-action="viewer-gallery-prev"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(lastToast()).toBe('加载中…');
    click(shadow, '.ehD-viewer-step[data-action="viewer-prev"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(lastToast()).toBe('加载中…');

    press('ArrowRight');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 2 });
    for (let i = 0; i < 3; i++) press('ArrowRight');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 5 });
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 5 });
    expect(lastToast()).toBe('加载中…');
    click(shadow, '.ehD-viewer-strip-cover[data-action="viewer-gallery-next"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 5 });
    expect(lastToast()).toBe('加载中…');
    press('ArrowDown');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 5 });
    expect(lastToast()).toBe('加载中…');

    press('Escape');
    expect(ui.viewer).toBeNull();

    widget.openViewer({ source: 'queue', id: queue[1].id, page: 1, detailKey: queue[1].id });
    state.pagesByKey[queue[1].id] = loadedPages;
    widget.refresh();
    press('ArrowDown');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[2].id, page: 1 });
  });

  it('retries viewer page loading from the error state for queue and current sources', () => {
    const queue = [makeItem(1, { totalPages: 5, pages: 5 })];
    const queueHarness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: 'network', pages: [] } },
      splitTotal: 5,
    });
    queueHarness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(queueHarness.shadow.querySelector('.ehD-viewer-strip-empty--error')).not.toBeNull();
    expect(queueHarness.shadow.querySelector('.ehD-viewer-empty [data-action="viewer-pages-retry"]')).not.toBeNull();
    click(queueHarness.shadow, '.ehD-viewer-strip-empty--error [data-action="viewer-pages-retry"]');
    expect(queueHarness.splitRequests[queueHarness.splitRequests.length - 1]).toEqual({ id: queue[0].id, opts: { force: true } });

    const currentHarness = createHarness({ currentPages: { loading: false, error: 'network', pages: [] } });
    currentHarness.widget.openViewer({ source: 'current', id: '12345', page: 1 });
    expect(currentHarness.shadow.querySelector('.ehD-viewer-strip-empty--error')).not.toBeNull();
    click(currentHarness.shadow, '.ehD-viewer-empty [data-action="viewer-pages-retry"]');
    expect(currentHarness.currentPageRequests[currentHarness.currentPageRequests.length - 1]).toEqual({ force: true });
  });
});


describe('account strip fetch failure', () => {
  it('shows fetch failure with cached time instead of pretending normal', () => {
    const timestamp = new Date(2026, 11, 28, 13, 45, 0).getTime();
    const { shadow } = createHarness({
      limits: { cur: 1200, total: 5000, available: 3800, suspended: false, ipBanned: false, loading: false, timestamp, lastFetchOk: false, lastError: 'network' },
    });
    const strip = shadow.getElementById('ehd-account-strip');
    expect(strip.textContent).toContain('获取失败 · 显示缓存 (13:45)');
    expect(strip.querySelector('.ehD-account-fetch-error').dataset.tone).toBe('warn');
    expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
    expect(strip.querySelector('.ehD-account-ip').textContent).toContain('未知');
    expect(strip.textContent).not.toContain('正常');
    expect(shadow.querySelector('.ehD-account-dot').dataset.tone).toBe('warn');
    expect(strip.textContent).toContain('1,200/5,000');
  });

  it('shows fetch failed and unknown IP when there is no cached data', () => {
    const { shadow } = createHarness({
      limits: { cur: null, total: null, available: null, suspended: false, ipBanned: false, loading: false, timestamp: 0, lastFetchOk: false, lastError: 'timeout' },
    });
    const strip = shadow.getElementById('ehd-account-strip');
    expect(strip.querySelector('.ehD-account-fetch-error').textContent).toBe('获取失败');
    expect(strip.querySelector('.ehD-account-ip').textContent).toContain('获取失败');
    expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('warn');
  });

  it('keeps normal display when the last fetch succeeded', () => {
    const timestamp = new Date(2026, 11, 28, 13, 45, 0).getTime();
    const { shadow } = createHarness({
      limits: { cur: 1200, total: 5000, available: 3800, suspended: false, ipBanned: false, loading: false, timestamp, lastFetchOk: true, lastError: '' },
    });
    const strip = shadow.getElementById('ehd-account-strip');
    expect(strip.querySelector('.ehD-account-fetch-error')).toBeNull();
    expect(strip.querySelector('.ehD-account-ip').dataset.tone).toBe('ok');
  });
});

describe('settings sync', () => {
  it('syncSettings updates saved settings and keeps dirty drafts when keepDraft is set', () => {
    const { widget, shadow, ui } = createHarness();
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    const threadCount = shadow.querySelector('[data-setting="thread-count"]');
    threadCount.value = '9';
    threadCount.dispatchEvent(new Event('input', { bubbles: true }));
    widget.syncSettings(normalizeSetting({ 'viewer-image': 'full', 'thread-count': 7 }), { keepDraft: true });
    expect(ui.settingsSaved['viewer-image']).toBe('full');
    expect(ui.settingsSaved['thread-count']).toBe(7);
    expect(ui.settingsDraft['viewer-image']).toBe('full');
    expect(ui.settingsDraft['thread-count']).toBe(9);
    widget.syncSettings(normalizeSetting({ 'viewer-image': 'sprite', 'thread-count': 4 }));
    expect(ui.settingsSaved['viewer-image']).toBe('resample');
    expect(ui.settingsDraft['thread-count']).toBe(4);
  });
});

describe('viewer image mode quick toggle', () => {
  const sheet = 'https://zurswtyclg.hath.network/c2/key0/4433088-0.webp';
  const pages = [
    { index: 1, name: '001.jpg', thumb: sheet, sprite: { x: 0, y: 0, w: 200, h: 283 } },
    { index: 2, name: '002.jpg', thumb: sheet, sprite: { x: 200, y: 0, w: 200, h: 283 } },
  ];
  const queue = [makeItem(1, { totalPages: 2, pages: 2 })];

  it('toggles between 1280x resample and original modes from the viewer header and persists the setting', () => {
    const harness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
      splitTotal: 2,
      viewerImageMode: 'resample',
      viewerFullImage: { loading: false, error: '', src: 'blob:full-1' },
    });
    const { widget, shadow, savedSettings, ui } = harness;
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    const button = shadow.querySelector('.ehD-viewer-mode');
    expect(button).not.toBeNull();
    expect(button.getAttribute('data-mode')).toBe('resample');
    expect(button.querySelector('.ehD-viewer-mode-label').textContent).toBe('1280x');
    expect(button.getAttribute('aria-label')).toBe('图片浏览：1280x 缩放图 (点击切换为原图)');
    expect(button.getAttribute('title')).toBe('图片浏览：1280x 缩放图 (点击切换为原图)');
    expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-full-img').getAttribute('src')).toBe('blob:full-1');

    click(shadow, '.ehD-viewer-mode');
    expect(savedSettings[savedSettings.length - 1]['viewer-image']).toBe('full');
    expect(ui.settingsSaved['viewer-image']).toBe('full');
    expect(ui.settingsDraft['viewer-image']).toBe('full');
    expect(shadow.querySelector('.ehD-viewer-mode').getAttribute('data-mode')).toBe('full');
    expect(shadow.querySelector('.ehD-viewer-mode-label').textContent).toBe('原图');
    expect(shadow.querySelector('.ehD-viewer-mode').getAttribute('aria-label')).toBe('图片浏览：原图 (点击切换为1280x 缩放图)');
    expect(shadow.querySelector('.ehD-viewer-full-img').getAttribute('src')).toBe('blob:full-1');
    expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();

    click(shadow, '.ehD-viewer-mode');
    expect(savedSettings[savedSettings.length - 1]['viewer-image']).toBe('resample');
    expect(ui.settingsSaved['viewer-image']).toBe('resample');
    expect(ui.settingsDraft['viewer-image']).toBe('resample');
    expect(shadow.querySelector('.ehD-viewer-mode').getAttribute('data-mode')).toBe('resample');
    expect(shadow.querySelector('.ehD-viewer-mode-label').textContent).toBe('1280x');
    expect(shadow.querySelector('.ehD-viewer-mode').getAttribute('aria-label')).toBe('图片浏览：1280x 缩放图 (点击切换为原图)');
    expect(shadow.querySelector('.ehD-viewer-full-img').getAttribute('src')).toBe('blob:full-1');
    expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
  });

  it('cycles only between 1280x resample and original from the viewer header', () => {
    const harness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
      splitTotal: 2,
      viewerImageMode: 'resample',
      viewerFullImage: { loading: false, error: '', src: 'blob:full-1' },
    });
    const { widget, shadow, savedSettings } = harness;
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(shadow.querySelector('.ehD-viewer-mode').getAttribute('data-mode')).toBe('resample');
    click(shadow, '.ehD-viewer-mode');
    expect(savedSettings[savedSettings.length - 1]['viewer-image']).toBe('full');
    expect(shadow.querySelector('.ehD-viewer-mode').getAttribute('data-mode')).toBe('full');
    click(shadow, '.ehD-viewer-mode');
    expect(savedSettings[savedSettings.length - 1]['viewer-image']).toBe('resample');
    expect(shadow.querySelector('.ehD-viewer-mode').getAttribute('data-mode')).toBe('resample');
  });

  it('persists only the viewer image mode without saving unrelated settings drafts', () => {
    const { widget, shadow, savedSettings, ui } = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
      splitTotal: 2,
      viewerImageMode: 'resample',
    });
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    const threadCount = shadow.querySelector('[data-setting="thread-count"]');
    threadCount.value = '9';
    threadCount.dispatchEvent(new Event('input', { bubbles: true }));
    expect(shadow.querySelector('.ehD-dirty-dot')).toBeNull();
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    click(shadow, '.ehD-viewer-mode');
    expect(savedSettings[savedSettings.length - 1]['viewer-image']).toBe('full');
    expect(savedSettings[savedSettings.length - 1]['thread-count']).toBe(5);
    expect(ui.settingsDraft['thread-count']).toBe(9);
    expect(ui.settingsSaved['thread-count']).toBe(5);
  });
});

describe('viewer full-resolution image mode', () => {
  const pages = [
    { index: 1, name: '001.jpg', thumb: 'https://zurswtyclg.hath.network/c2/key0/4433088-0.webp', sprite: { x: 0, y: 0, w: 200, h: 283 }, url: 'https://e-hentai.org/s/a/4433088-1' },
    { index: 2, name: '002.jpg', thumb: 'https://zurswtyclg.hath.network/c2/key0/4433088-0.webp', sprite: { x: 200, y: 0, w: 200, h: 283 }, url: 'https://e-hentai.org/s/b/4433088-2' },
  ];
  const queue = [makeItem(1, { totalPages: 2, pages: 2 })];
  function fullHarness(fullImage) {
    return createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
      splitTotal: 2,
      viewerImageMode: 'full',
      viewerFullImage: fullImage,
    });
  }

  it('shows the loading overlay without requesting the thumbnail as the main image while the full image loads', () => {
    const { shadow, widget } = fullHarness({ loading: true, error: '', src: '' });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(shadow.querySelector('.ehD-viewer-full-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');
    const loading = shadow.querySelector('.ehD-viewer-full-status--loading');
    expect(loading).not.toBeNull();
    expect(loading.querySelector('.ehD-viewer-full-pill').tagName).toBe('SPAN');
    expect(loading.textContent).toContain('正在加载原图…');
    expect(shadow.querySelectorAll('.ehD-viewer-strip-thumb[data-sprite-url]').length).toBe(2);
  });

  it('renders the loaded full-resolution image while the filmstrip stays sprite thumbnails', () => {
    const { shadow, widget } = fullHarness({ loading: false, error: '', src: 'blob:full-1' });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    const img = shadow.querySelector('.ehD-viewer-full-img');
    expect(img).not.toBeNull();
    expect(img.getAttribute('src')).toBe('blob:full-1');
    expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-full-status')).toBeNull();
    expect(shadow.querySelectorAll('.ehD-viewer-strip-thumb[data-sprite-url]').length).toBe(2);
  });

  it('shows the error and retry button without requesting the thumbnail as the main image', () => {
    const { shadow, widget, fullImageRetries } = fullHarness({ loading: false, error: '网络错误', src: '' });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(shadow.querySelector('.ehD-viewer-full-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');
    const status = shadow.querySelector('.ehD-viewer-full-status--error');
    expect(status).not.toBeNull();
    expect(status.querySelector('.ehD-viewer-full-pill').tagName).toBe('SPAN');
    expect(status.querySelector('.ehD-split-error').tagName).toBe('SPAN');
    expect(status.textContent).toContain('原图加载失败：网络错误');
    const retry = status.querySelector('[data-action="viewer-full-retry"]');
    expect(retry).not.toBeNull();
    expect(retry.getAttribute('data-page')).toBe('1');
    click(shadow, '.ehD-viewer-full-status--error [data-action="viewer-full-retry"]');
    expect(fullImageRetries).toEqual([1]);
  });

  it('shows an empty page placeholder without an overlay when the page has no full-image URL', () => {
    const { shadow, widget } = fullHarness({ loading: false, error: '', src: '', unavailable: true });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');
    expect(shadow.querySelector('.ehD-viewer-full-status')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-full-img')).toBeNull();
  });

  it('shows resample loading and error text in 1280x resample mode', () => {
    const loadingHarness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
      splitTotal: 2,
      viewerImageMode: 'resample',
      viewerFullImage: { loading: true, error: '', src: '' },
    });
    loadingHarness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(loadingHarness.shadow.querySelector('.ehD-viewer-full-status--loading').textContent).toContain('正在加载 1280x 缩放图…');

    const errorHarness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
      splitTotal: 2,
      viewerImageMode: 'resample',
      viewerFullImage: { loading: false, error: '网络错误', src: '' },
    });
    errorHarness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(errorHarness.shadow.querySelector('.ehD-viewer-full-status--error').textContent).toContain('缩放图加载失败：网络错误');
  });

  it('shows the fallback badge after the viewer name in the top bar when the original image fell back to the resampled image', () => {
    const { shadow, widget } = fullHarness({ loading: false, error: '', src: 'blob:resample-1', fallback: true, mode: 'resample' });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(shadow.querySelector('.ehD-viewer-full-img').getAttribute('src')).toBe('blob:resample-1');
    const badge = shadow.querySelector('.ehD-viewer-fallback-badge');
    expect(badge.tagName).toBe('SPAN');
    expect(badge.textContent).toBe('已回退为缩放图');
    expect(badge.parentElement.classList.contains('ehD-viewer-sub')).toBe(true);
    expect(badge.previousElementSibling).toBe(shadow.querySelector('.ehD-viewer-name'));
    expect(shadow.querySelector('.ehD-viewer-stage .ehD-viewer-fallback-badge')).toBeNull();
  });

  it('shows the page resolution after the viewer name in resample and original modes', () => {
    const { shadow, widget } = fullHarness({ loading: false, error: '', src: 'blob:full-1', mode: 'full', resolution: { width: 1017, height: 1430 } });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    const sub = shadow.querySelector('.ehD-viewer-sub');
    expect(sub.children.length).toBe(3);
    expect(sub.children[0].classList.contains('ehD-viewer-page')).toBe(true);
    expect(sub.children[1].classList.contains('ehD-viewer-name')).toBe(true);
    expect(sub.children[2].classList.contains('ehD-viewer-resolution')).toBe(true);
    expect(sub.children[2].textContent).toBe('1017 x 1430');
    expect(shadow.querySelector('.ehD-viewer-fallback-badge')).toBeNull();

    const resample = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: { loading: false, error: '', pages } },
      splitTotal: 2,
      viewerImageMode: 'resample',
      viewerFullImage: { loading: false, error: '', src: 'blob:resample-1', mode: 'resample', resolution: { width: 800, height: 1200 } },
    });
    resample.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(resample.shadow.querySelector('.ehD-viewer-resolution').textContent).toBe('800 x 1200');
  });

  it('keeps the header order filename, resolution and fallback badge when the original falls back', () => {
    const { shadow, widget } = fullHarness({ loading: false, error: '', src: 'blob:resample-1', fallback: true, mode: 'resample', resolution: { width: 1017, height: 1430 } });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    const sub = shadow.querySelector('.ehD-viewer-sub');
    expect(sub.children.length).toBe(4);
    expect(Array.from(sub.children).map((node) => node.className)).toEqual(['ehD-viewer-page', 'ehD-viewer-name', 'ehD-viewer-resolution', 'ehD-viewer-fallback-badge']);
    expect(sub.children[2].textContent).toBe('1017 x 1430');
    expect(sub.children[3].textContent).toBe('已回退为缩放图');
  });

  it('omits the resolution when it is unknown or invalid', () => {
    const unknown = fullHarness({ loading: false, error: '', src: 'blob:full-1' });
    unknown.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(unknown.shadow.querySelector('.ehD-viewer-resolution')).toBeNull();
    expect(unknown.shadow.querySelector('.ehD-viewer-sub').children.length).toBe(2);

    for (const resolution of [{ width: 0, height: 1430 }, { width: 1017, height: -1 }, { width: 'x', height: 1430 }, {}]) {
      const invalid = fullHarness({ loading: false, error: '', src: 'blob:full-1', resolution });
      invalid.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
      expect(invalid.shadow.querySelector('.ehD-viewer-resolution')).toBeNull();
      expect(invalid.shadow.querySelector('.ehD-viewer-sub').children.length).toBe(2);
    }
  });
});

describe('viewer fallback badge in header', () => {
  it('keeps the fallback badge after a long truncated file name in the header', () => {
    const longName = 'very-long-file-name-'.repeat(8) + '001.jpg';
    const longQueue = [makeItem(1, { totalPages: 1, pages: 1 })];
    const longPages = { loading: false, error: '', pages: [{ index: 1, name: longName, thumb: 'https://ehgt.org/t/1.jpg' }] };
    const { shadow, widget } = createHarness({
      queue: longQueue,
      pagesByKey: { [longQueue[0].id]: longPages },
      splitTotal: 1,
      viewerImageMode: 'resample',
      viewerFullImage: { loading: false, error: '', src: 'blob:resample-1', fallback: true },
    });
    widget.openViewer({ source: 'queue', id: longQueue[0].id, page: 1, detailKey: longQueue[0].id });
    const sub = shadow.querySelector('.ehD-viewer-sub');
    expect(sub.children.length).toBe(3);
    expect(sub.children[0].classList.contains('ehD-viewer-page')).toBe(true);
    expect(sub.children[1].classList.contains('ehD-viewer-name')).toBe(true);
    expect(sub.children[1].textContent).toBe(longName);
    expect(sub.children[2].classList.contains('ehD-viewer-fallback-badge')).toBe(true);
    expect(sub.children[2].textContent).toBe('已回退为缩放图');
  });

  it('keeps resolution and the fallback badge after a long truncated file name', () => {
    const longName = 'very-long-file-name-'.repeat(8) + '001.jpg';
    const longQueue = [makeItem(1, { totalPages: 1, pages: 1 })];
    const longPages = { loading: false, error: '', pages: [{ index: 1, name: longName, thumb: 'https://ehgt.org/t/1.jpg' }] };
    const { shadow, widget } = createHarness({
      queue: longQueue,
      pagesByKey: { [longQueue[0].id]: longPages },
      splitTotal: 1,
      viewerImageMode: 'resample',
      viewerFullImage: { loading: false, error: '', src: 'blob:resample-1', fallback: true, resolution: { width: 1017, height: 1430 } },
    });
    widget.openViewer({ source: 'queue', id: longQueue[0].id, page: 1, detailKey: longQueue[0].id });
    const sub = shadow.querySelector('.ehD-viewer-sub');
    expect(sub.children.length).toBe(4);
    expect(sub.children[1].classList.contains('ehD-viewer-name')).toBe(true);
    expect(sub.children[1].textContent).toBe(longName);
    expect(sub.children[2].classList.contains('ehD-viewer-resolution')).toBe(true);
    expect(sub.children[2].textContent).toBe('1017 x 1430');
    expect(sub.children[3].classList.contains('ehD-viewer-fallback-badge')).toBe(true);
    expect(sub.children[3].textContent).toBe('已回退为缩放图');
  });
});

describe('incremental viewer page loading', () => {
  function partialPages(count = 20) {
    return Array.from({ length: count }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: `https://ehgt.org/t/${i + 1}.jpg` }));
  }

  it('shows loaded pages, filmstrip placeholders and a page loading placeholder for unloaded pages', () => {
    const queue = [makeItem(1, { totalPages: 49, pages: 49 })];
    const splitPages = { loading: true, error: '', complete: false, pages: partialPages(20) };
    const { shadow, ui, widget } = createHarness({ queue, splitPages, splitTotal: 49 });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(shadow.querySelector('.ehD-viewer-strip-empty--loading')).toBeNull();
    expect(shadow.querySelectorAll('.ehD-viewer-strip-page').length).toBe(49);
    const emptyThumbs = Array.from(shadow.querySelectorAll('.ehD-viewer-strip-thumb--empty')).map((node) => node.textContent);
    expect(emptyThumbs).toEqual(Array.from({ length: 29 }, (_, i) => String(i + 21)));
    expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 49 页');

    shadow.querySelector('.ehD-viewer-strip-page[data-page="21"]').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(ui.viewer.page).toBe(21);
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 21 / 49 页');
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toContain('正在加载此页缩略图…');
    expect(shadow.querySelector('.ehD-viewer-strip-page.is-current').dataset.page).toBe('21');
  });

  it('keeps the split detail pages visible with a loading note while more thumbnail pages load', () => {
    const queue = [makeItem(1, { totalPages: 49, pages: 49 })];
    const splitPages = { loading: true, error: '', complete: false, pages: partialPages(20) };
    const { shadow } = createHarness({ queue, splitPages, splitTotal: 49 });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    expect(shadow.querySelectorAll('.ehD-split-page').length).toBe(49);
    expect(shadow.querySelector('.ehD-split-empty')).toBeNull();
    expect(shadow.querySelector('.ehD-split-note').textContent).toContain('正在读取画廊页面…');
    expect(shadow.querySelector('[data-split-page="20"] .ehD-split-thumb img').getAttribute('src')).toBe('https://ehgt.org/t/20.jpg');
    const pendingRow = shadow.querySelector('[data-split-page="21"]');
    expect(pendingRow.querySelector('.ehD-split-thumb-btn')).toBeNull();
    expect(pendingRow.querySelector('.ehD-split-thumb').children.length).toBe(0);
    expect(pendingRow.querySelector('.ehD-split-page-name').textContent).toBe('#21');
  });

  it('does not block switching galleries while a lookahead page is still loading', () => {
    const queue = [makeItem(1, { totalPages: 49, pages: 49 }), makeItem(2, { totalPages: 2, pages: 2 })];
    const pagesByKey = {
      [queue[0].id]: { loading: true, error: '', complete: false, pages: partialPages(20) },
      [queue[1].id]: { loading: false, error: '', pages: [{ index: 1, name: 'b1.jpg', thumb: 'https://ehgt.org/b1.jpg' }, { index: 2, name: 'b2.jpg', thumb: 'https://ehgt.org/b2.jpg' }] },
    };
    const { shadow, ui, widget } = createHarness({ queue, pagesByKey, splitTotal: 49 });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 49, detailKey: queue[0].id });
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toContain('正在加载此页缩略图…');
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 2');
  });
});

describe('DOM structure semantics', () => {
  it('merges the panel title wrapper into the title row and keeps header controls semantic', () => {
    const { shadow, widget } = createHarness();
    const header = shadow.querySelector('.ehD-panel-header');
    expect(header.querySelector('.ehD-panel-brand')).toBeNull();
    const title = header.querySelector('.ehD-panel-title');
    expect(title.parentElement).toBe(header);
    expect(Array.from(title.children).map((el) => el.tagName)).toEqual(['STRONG', 'SPAN']);
    expect(title.querySelector('.ehD-panel-version').textContent).toBe('v2.0.97');
    widget.destroy();
  });

  it('uses span metadata inside the viewer header rows', () => {
    const queue = [makeItem(1, { totalPages: 2, pages: 2 })];
    const pagesByKey = {
      [queue[0].id]: { loading: false, error: '', pages: [{ index: 1, name: 'a1.jpg', thumb: 'https://ehgt.org/a1.jpg' }, { index: 2, name: 'a2.jpg', thumb: 'https://ehgt.org/a2.jpg' }] },
    };
    const { shadow, widget } = createHarness({ queue, pagesByKey, splitTotal: 2 });
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(shadow.querySelector('.ehD-viewer-info').tagName).toBe('SPAN');
    expect(shadow.querySelector('.ehD-viewer-gallery-row').tagName).toBe('SPAN');
    expect(shadow.querySelector('.ehD-viewer-sub').tagName).toBe('SPAN');
    widget.destroy();
  });
});

describe('minimal scroll helper', () => {
  const makeRect = (top, bottom, left, right) => ({ top, bottom, left, right, width: right - left, height: bottom - top });
  function makeContainer(metrics = {}) {
    return {
      scrollTop: metrics.scrollTop || 0,
      scrollLeft: metrics.scrollLeft || 0,
      scrollHeight: metrics.scrollHeight || 0,
      clientHeight: metrics.clientHeight || 0,
      scrollWidth: metrics.scrollWidth || 0,
      clientWidth: metrics.clientWidth || 0,
      getBoundingClientRect: () => makeRect(metrics.top ?? 100, metrics.bottom ?? 400, metrics.left ?? 0, metrics.right ?? 400),
    };
  }
  function makeTarget(rectFn) {
    return { getBoundingClientRect: rectFn };
  }

  it('returns false for missing elements', () => {
    expect(scrollIntoViewMinimal(null, makeTarget(() => makeRect(0, 10, 0, 10)))).toBe(false);
    expect(scrollIntoViewMinimal(makeContainer({ scrollHeight: 600, clientHeight: 300 }), null)).toBe(false);
  });

  it('scrolls down just enough when the target is below the visible area', () => {
    const container = makeContainer({ scrollHeight: 1000, clientHeight: 300 });
    const target = makeTarget(() => makeRect(600, 652, 0, 400));
    expect(scrollIntoViewMinimal(container, target, { padding: 8 })).toBe(true);
    expect(container.scrollTop).toBe(260);
  });

  it('scrolls up just enough when the target is above the visible area', () => {
    const container = makeContainer({ scrollTop: 300, scrollHeight: 1000, clientHeight: 300 });
    const target = makeTarget(() => makeRect(50, 102, 0, 400));
    expect(scrollIntoViewMinimal(container, target, { padding: 8 })).toBe(true);
    expect(container.scrollTop).toBe(242);
  });

  it('does not move when the target is already visible', () => {
    const container = makeContainer({ scrollTop: 120, scrollHeight: 1000, clientHeight: 300 });
    const target = makeTarget(() => makeRect(200, 252, 0, 400));
    expect(scrollIntoViewMinimal(container, target, { padding: 8 })).toBe(false);
    expect(container.scrollTop).toBe(120);
  });

  it('scrolls the minimum needed when the target is partially cut off', () => {
    const below = makeContainer({ scrollTop: 100, scrollHeight: 1000, clientHeight: 300 });
    expect(scrollIntoViewMinimal(below, makeTarget(() => makeRect(200, 420, 0, 400)), { padding: 8 })).toBe(true);
    expect(below.scrollTop).toBe(128);
    const above = makeContainer({ scrollTop: 200, scrollHeight: 1000, clientHeight: 300 });
    expect(scrollIntoViewMinimal(above, makeTarget(() => makeRect(80, 130, 0, 400)), { padding: 8 })).toBe(true);
    expect(above.scrollTop).toBe(172);
  });

  it('clamps at the start of the scroll range', () => {
    const container = makeContainer({ scrollTop: 20, scrollHeight: 1000, clientHeight: 300 });
    const target = makeTarget(() => makeRect(0, 52, 0, 400));
    expect(scrollIntoViewMinimal(container, target, { padding: 8 })).toBe(true);
    expect(container.scrollTop).toBe(0);
  });

  it('does nothing when the container has no overflow on either axis', () => {
    const container = makeContainer({ scrollTop: 40, scrollHeight: 300, clientHeight: 300, scrollWidth: 400, clientWidth: 400 });
    const target = makeTarget(() => makeRect(900, 950, 0, 400));
    expect(scrollIntoViewMinimal(container, target)).toBe(false);
    expect(container.scrollTop).toBe(40);
    expect(container.scrollLeft).toBe(0);
  });

  it('scrolls horizontally for a horizontal-only split list', () => {
    const container = makeContainer({ scrollLeft: 0, scrollWidth: 1000, clientWidth: 300, scrollHeight: 60, clientHeight: 60, top: 100, bottom: 160, left: 0, right: 300 });
    const target = makeTarget(() => makeRect(100, 144, 400, 532));
    expect(scrollIntoViewMinimal(container, target, { padding: 8 })).toBe(true);
    expect(container.scrollLeft).toBe(240);
    expect(container.scrollTop).toBe(0);

    const back = makeContainer({ scrollLeft: 240, scrollWidth: 1000, clientWidth: 300, scrollHeight: 60, clientHeight: 60, top: 100, bottom: 160, left: 0, right: 300 });
    expect(scrollIntoViewMinimal(back, makeTarget(() => makeRect(100, 144, -100, 32)), { padding: 8 })).toBe(true);
    expect(back.scrollLeft).toBe(132);
  });

  it('falls back to the full container rect when the padding is larger than the container', () => {
    const container = makeContainer({ scrollHeight: 1000, clientHeight: 10, top: 100, bottom: 110 });
    const target = makeTarget(() => makeRect(300, 304, 0, 400));
    expect(scrollIntoViewMinimal(container, target, { padding: 8 })).toBe(true);
    expect(container.scrollTop).toBe(194);
  });

  it('normalizes for a scaled ancestor transform such as the panel enter animation', () => {
    const scale = 0.97;
    const container = makeContainer({ scrollHeight: 1000, clientHeight: 300, top: 100, bottom: 100 + 300 * scale, left: 0, right: 400 * scale });
    container.offsetHeight = 300;
    container.offsetWidth = 400;
    const target = makeTarget(() => makeRect(100 + 500 * scale, 100 + 552 * scale, 0, 400 * scale));
    expect(scrollIntoViewMinimal(container, target, { padding: 8 })).toBe(true);
    expect(container.scrollTop).toBeCloseTo(260, 5);
    const horizontal = makeContainer({ scrollWidth: 1000, clientWidth: 300, scrollHeight: 60, clientHeight: 60, top: 100, bottom: 160, left: 0, right: 300 * scale });
    horizontal.offsetWidth = 300;
    horizontal.offsetHeight = 60;
    const hTarget = makeTarget(() => makeRect(100, 100 + 44 * scale, 400 * scale, 532 * scale));
    expect(scrollIntoViewMinimal(horizontal, hTarget, { padding: 8 })).toBe(true);
    expect(horizontal.scrollLeft).toBeCloseTo(240, 5);
  });

  it('bottom-aligns a tall target that is entirely below the visible band', () => {
    const container = makeContainer({ scrollHeight: 2000, clientHeight: 300 });
    const target = makeTarget(() => makeRect(1300, 1592, 0, 400));
    expect(scrollIntoViewMinimal(container, target, { padding: 8 })).toBe(true);
    expect(container.scrollTop).toBe(1200);
  });

  it('top-aligns a tall target whose top is above the visible band', () => {
    const container = makeContainer({ scrollTop: 1260, scrollHeight: 2000, clientHeight: 300 });
    const target = makeTarget(() => makeRect(40, 332, 0, 400));
    expect(scrollIntoViewMinimal(container, target, { padding: 8 })).toBe(true);
    expect(container.scrollTop).toBe(1192);
  });
});

describe('center scroll helper', () => {
  const makeRect = (top, bottom, left, right) => ({ top, bottom, left, right, width: right - left, height: bottom - top });
  function makeContainer(metrics = {}) {
    return {
      scrollTop: metrics.scrollTop || 0,
      scrollLeft: metrics.scrollLeft || 0,
      scrollHeight: metrics.scrollHeight || 0,
      clientHeight: metrics.clientHeight || 0,
      scrollWidth: metrics.scrollWidth || 0,
      clientWidth: metrics.clientWidth || 0,
      getBoundingClientRect: () => makeRect(metrics.top ?? 100, metrics.bottom ?? 400, metrics.left ?? 0, metrics.right ?? 400),
    };
  }
  function makeTarget(rectFn) {
    return { getBoundingClientRect: rectFn };
  }

  it('returns false for missing elements and containers without overflow', () => {
    expect(scrollIntoViewCenter(null, makeTarget(() => makeRect(0, 10, 0, 10)))).toBe(false);
    expect(scrollIntoViewCenter(makeContainer({ scrollHeight: 600, clientHeight: 300 }), null)).toBe(false);
    const container = makeContainer({ scrollTop: 40, scrollHeight: 300, clientHeight: 300, scrollWidth: 400, clientWidth: 400 });
    expect(scrollIntoViewCenter(container, makeTarget(() => makeRect(900, 950, 0, 400)))).toBe(false);
    expect(container.scrollTop).toBe(40);
  });

  it('centers the target vertically and falls back to scrollTop when scrollTo is unavailable', () => {
    const container = makeContainer({ scrollHeight: 1000, clientHeight: 300 });
    const target = makeTarget(() => makeRect(600, 652, 0, 400));
    expect(scrollIntoViewCenter(container, target)).toBe(true);
    expect(container.scrollTop).toBe(376);
  });

  it('clamps the centered position to the scroll range', () => {
    const top = makeContainer({ scrollTop: 120, scrollHeight: 1000, clientHeight: 300 });
    expect(scrollIntoViewCenter(top, makeTarget(() => makeRect(100, 152, 0, 400)))).toBe(true);
    expect(top.scrollTop).toBe(0);

    const bottom = makeContainer({ scrollHeight: 1000, clientHeight: 300 });
    expect(scrollIntoViewCenter(bottom, makeTarget(() => makeRect(1500, 1592, 0, 400)))).toBe(true);
    expect(bottom.scrollTop).toBe(700);
  });

  it('centers a tall target so both edges are clipped equally', () => {
    const container = makeContainer({ scrollHeight: 2000, clientHeight: 300 });
    const target = makeTarget(() => makeRect(850, 1350, 0, 400));
    expect(scrollIntoViewCenter(container, target)).toBe(true);
    expect(container.scrollTop).toBe(850);
    const cRect = container.getBoundingClientRect();
    const tRect = makeRect(850 - container.scrollTop, 1350 - container.scrollTop, 0, 400);
    expect(tRect.top).toBeLessThan(cRect.top);
    expect(tRect.bottom).toBeGreaterThan(cRect.bottom);
    expect((tRect.top + tRect.bottom) / 2).toBe((cRect.top + cRect.bottom) / 2);
  });

  it('scrolls horizontally for a horizontal-only split list and clamps at the max', () => {
    const container = makeContainer({ scrollWidth: 1000, clientWidth: 300, scrollHeight: 60, clientHeight: 60, top: 100, bottom: 160, left: 0, right: 300 });
    const target = makeTarget(() => makeRect(100, 144, 400, 532));
    expect(scrollIntoViewCenter(container, target)).toBe(true);
    expect(container.scrollLeft).toBe(316);
    expect(container.scrollTop).toBe(0);

    const far = makeContainer({ scrollWidth: 1000, clientWidth: 300, scrollHeight: 60, clientHeight: 60, top: 100, bottom: 160, left: 0, right: 300 });
    expect(scrollIntoViewCenter(far, makeTarget(() => makeRect(100, 144, 2500, 2632)))).toBe(true);
    expect(far.scrollLeft).toBe(700);
  });

  it('normalizes for a scaled ancestor transform such as the panel enter animation', () => {
    const scale = 0.97;
    const container = makeContainer({ scrollHeight: 1000, clientHeight: 300, top: 100, bottom: 100 + 300 * scale, left: 0, right: 400 * scale });
    container.offsetHeight = 300;
    container.offsetWidth = 400;
    const target = makeTarget(() => makeRect(100 + 500 * scale, 100 + 552 * scale, 0, 400 * scale));
    expect(scrollIntoViewCenter(container, target)).toBe(true);
    expect(container.scrollTop).toBeCloseTo(376, 5);

    const horizontal = makeContainer({ scrollWidth: 1000, clientWidth: 300, scrollHeight: 60, clientHeight: 60, top: 100, bottom: 160, left: 0, right: 300 * scale });
    horizontal.offsetWidth = 300;
    horizontal.offsetHeight = 60;
    const hTarget = makeTarget(() => makeRect(100, 100 + 44 * scale, 400 * scale, 532 * scale));
    expect(scrollIntoViewCenter(horizontal, hTarget)).toBe(true);
    expect(horizontal.scrollLeft).toBeCloseTo(316, 5);
  });

  it('uses smooth scrolling through scrollTo when available', () => {
    const calls = [];
    const container = makeContainer({ scrollHeight: 1000, clientHeight: 300 });
    container.scrollTo = (opts) => calls.push(opts);
    expect(scrollIntoViewCenter(container, makeTarget(() => makeRect(600, 652, 0, 400)))).toBe(true);
    expect(calls).toEqual([{ top: 376, behavior: 'smooth' }]);
    expect(container.scrollTop).toBe(0);

    const horizontalCalls = [];
    const horizontal = makeContainer({ scrollWidth: 1000, clientWidth: 300, scrollHeight: 60, clientHeight: 60, top: 100, bottom: 160, left: 0, right: 300 });
    horizontal.scrollTo = (opts) => horizontalCalls.push(opts);
    expect(scrollIntoViewCenter(horizontal, makeTarget(() => makeRect(100, 144, 400, 532)))).toBe(true);
    expect(horizontalCalls).toEqual([{ left: 316, behavior: 'smooth' }]);
    expect(horizontal.scrollLeft).toBe(0);
  });

  it('skips when the target is already centered within half a pixel', () => {
    const calls = [];
    const container = makeContainer({ scrollTop: 376, scrollHeight: 1000, clientHeight: 300 });
    container.scrollTo = (opts) => calls.push(opts);
    expect(scrollIntoViewCenter(container, makeTarget(() => makeRect(224, 276, 0, 400)))).toBe(false);
    expect(calls).toEqual([]);
    expect(container.scrollTop).toBe(376);

    const near = makeContainer({ scrollTop: 376.4, scrollHeight: 1000, clientHeight: 300 });
    near.scrollTo = (opts) => calls.push(opts);
    expect(scrollIntoViewCenter(near, makeTarget(() => makeRect(223.6, 275.6, 0, 400)))).toBe(false);
    expect(calls).toEqual([]);
    expect(near.scrollTop).toBe(376.4);
  });

  it('uses instant scrolling when reduced motion is requested or matchMedia is missing', () => {
    const originalMatchMedia = window.matchMedia;
    try {
      window.matchMedia = (query) => ({ matches: query === '(prefers-reduced-motion: reduce)', media: query, addEventListener() {}, removeEventListener() {} });
      const calls = [];
      const container = makeContainer({ scrollHeight: 1000, clientHeight: 300 });
      container.scrollTo = (opts) => calls.push(opts);
      expect(scrollIntoViewCenter(container, makeTarget(() => makeRect(600, 652, 0, 400)))).toBe(true);
      expect(calls).toEqual([{ top: 376, behavior: 'auto' }]);

      window.matchMedia = undefined;
      const fallbackCalls = [];
      const fallback = makeContainer({ scrollHeight: 1000, clientHeight: 300 });
      fallback.scrollTo = (opts) => fallbackCalls.push(opts);
      expect(scrollIntoViewCenter(fallback, makeTarget(() => makeRect(600, 652, 0, 400)))).toBe(true);
      expect(fallbackCalls).toEqual([{ top: 376, behavior: 'smooth' }]);
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});

describe('listing viewer scrolls 本页画廊 to the viewed gallery', () => {
  function makeListingGallery(index) {
    const gid = String(5000000 + index);
    const token = String(index + 1).padStart(10, 'a').slice(-10);
    return {
      gid,
      token,
      url: `https://e-hentai.org/g/${gid}/${token}/`,
      host: 'e-hentai.org',
      title: `Listing Gallery ${index}`,
      pages: 2,
      category: 'Doujinshi',
      uploader: 'u',
      thumb: '',
    };
  }

  function makeListingHarness(count, options = {}) {
    const listing = Array.from({ length: count }, (_, i) => makeListingGallery(i));
    const pagesByKey = {};
    listing.forEach((gallery) => {
      pagesByKey[`listing:${gallery.gid}`] = {
        loading: false,
        error: '',
        pages: [
          { index: 1, name: '1.jpg', thumb: '' },
          { index: 2, name: '2.jpg', thumb: '' },
        ],
      };
    });
    const harness = createHarness({ scenario: 'listing', listing, pagesByKey, ...options });
    return { ...harness, listing };
  }

  function installListingLayout(options = {}) {
    const horizontalSplit = !!options.horizontalSplit;
    const layout = {
      panel: { top: 100, bottom: 400, left: 0, right: 400, scrollHeight: 2000, scrollWidth: 400 },
      split: horizontalSplit
        ? { top: 100, bottom: 160, left: 0, right: 300, scrollHeight: 60, scrollWidth: 3510 }
        : { top: 100, bottom: 400, left: 0, right: 132, scrollHeight: 1500, scrollWidth: 132 },
      rowHeight: 52,
      expandedExtra: 240,
      itemGap: 8,
      splitItemWidth: 132,
      splitItemHeight: 44,
      splitGap: 3,
    };
    const makeRect = (top, bottom, left, right) => ({ top, bottom, left, right, width: right - left, height: bottom - top, x: left, y: top });
    const hasClass = (el, cls) => !!(el && el.classList && el.classList.contains(cls));
    const originalRect = Element.prototype.getBoundingClientRect;
    const originalDescriptors = {};
    for (const key of ['scrollHeight', 'clientHeight', 'scrollWidth', 'clientWidth']) {
      originalDescriptors[key] = Object.getOwnPropertyDescriptor(Element.prototype, key);
    }
    function pickItemHeight(item) {
      return layout.rowHeight + (item.classList.contains('is-expanded') ? layout.expandedExtra : 0) + layout.itemGap;
    }
    function pickItemTop(item) {
      const list = item.parentNode;
      if (!list) return 0;
      const items = Array.from(list.children).filter((child) => hasClass(child, 'ehD-pick-item'));
      let top = 0;
      for (const entry of items) {
        if (entry === item) break;
        top += pickItemHeight(entry);
      }
      return top;
    }
    function pickRect(el) {
      const row = hasClass(el, 'ehD-pick-row');
      const item = row ? el.closest('.ehD-pick-item') : el;
      const scrollEl = item ? item.closest('.ehD-panel-scroll') : null;
      const scrollTop = scrollEl ? Number(scrollEl.scrollTop) || 0 : 0;
      const top = layout.panel.top + pickItemTop(item) - scrollTop;
      const height = row ? layout.rowHeight : Math.max(0, pickItemHeight(item) - layout.itemGap);
      return makeRect(top, top + height, layout.panel.left, layout.panel.right);
    }
    function splitRect(el) {
      const list = el.closest('.ehD-split-list');
      const items = list ? Array.from(list.children).filter((child) => hasClass(child, 'ehD-split-item')) : [];
      const index = Math.max(0, items.indexOf(el));
      const scrollTop = list ? Number(list.scrollTop) || 0 : 0;
      const scrollLeft = list ? Number(list.scrollLeft) || 0 : 0;
      if (horizontalSplit) {
        const left = layout.split.left + index * (layout.splitItemWidth + layout.splitGap) - scrollLeft;
        const top = layout.split.top;
        return makeRect(top, top + layout.splitItemHeight, left, left + layout.splitItemWidth);
      }
      const top = layout.split.top + index * (layout.splitItemHeight + layout.splitGap) - scrollTop;
      return makeRect(top, top + layout.splitItemHeight, layout.split.left, layout.split.right);
    }
    Element.prototype.getBoundingClientRect = function () {
      if (hasClass(this, 'ehD-panel-scroll')) return makeRect(layout.panel.top, layout.panel.bottom, layout.panel.left, layout.panel.right);
      if (hasClass(this, 'ehD-split-list')) return makeRect(layout.split.top, layout.split.bottom, layout.split.left, layout.split.right);
      if (hasClass(this, 'ehD-split-item')) return splitRect(this);
      if (hasClass(this, 'ehD-pick-row') || hasClass(this, 'ehD-pick-item')) return pickRect(this);
      return originalRect.call(this);
    };
    const getter = (key, pick) => function () {
      const value = pick(this);
      return value !== null ? value : originalDescriptors[key].get.call(this);
    };
    Object.defineProperty(Element.prototype, 'scrollHeight', {
      configurable: true,
      get: getter('scrollHeight', (el) => (hasClass(el, 'ehD-panel-scroll') ? layout.panel.scrollHeight : (hasClass(el, 'ehD-split-list') ? layout.split.scrollHeight : null))),
    });
    Object.defineProperty(Element.prototype, 'clientHeight', {
      configurable: true,
      get: getter('clientHeight', (el) => (hasClass(el, 'ehD-panel-scroll') ? layout.panel.bottom - layout.panel.top : (hasClass(el, 'ehD-split-list') ? layout.split.bottom - layout.split.top : null))),
    });
    Object.defineProperty(Element.prototype, 'scrollWidth', {
      configurable: true,
      get: getter('scrollWidth', (el) => (hasClass(el, 'ehD-panel-scroll') ? layout.panel.scrollWidth : (hasClass(el, 'ehD-split-list') ? layout.split.scrollWidth : null))),
    });
    Object.defineProperty(Element.prototype, 'clientWidth', {
      configurable: true,
      get: getter('clientWidth', (el) => (hasClass(el, 'ehD-panel-scroll') ? layout.panel.right - layout.panel.left : (hasClass(el, 'ehD-split-list') ? layout.split.right - layout.split.left : null))),
    });
    return {
      layout,
      restore() {
        Element.prototype.getBoundingClientRect = originalRect;
        for (const key of Object.keys(originalDescriptors)) Object.defineProperty(Element.prototype, key, originalDescriptors[key]);
      },
    };
  }

  function expectVisible(container, target) {
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    expect(tRect.top).toBeGreaterThanOrEqual(cRect.top);
    expect(tRect.bottom).toBeLessThanOrEqual(cRect.bottom);
    expect(tRect.left).toBeGreaterThanOrEqual(cRect.left);
    expect(tRect.right).toBeLessThanOrEqual(cRect.right);
  }

  function expectCenteredY(container, target, tol = 1) {
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    expect(Math.abs((tRect.top + tRect.bottom) / 2 - (cRect.top + cRect.bottom) / 2)).toBeLessThanOrEqual(tol);
  }

  function expectCenteredX(container, target, tol = 1) {
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    expect(Math.abs((tRect.left + tRect.right) / 2 - (cRect.left + cRect.right) / 2)).toBeLessThanOrEqual(tol);
  }

  it('centers the pick list on the viewed gallery on open and follows gallery switches without scrolling on page flips or refreshes', () => {
    const layout = installListingLayout();
    try {
      const { shadow, ui, widget, listing } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      expect(scroll.scrollTop).toBe(0);
      const gid20 = listing[20].gid;
      const item20 = () => shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`);
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(ui.expandedListingGid).toBe(gid20);
      expect(scroll.scrollTop).toBe(1196);
      expectVisible(scroll, item20());
      expectCenteredY(scroll, item20());

      scroll.scrollTop = 0;
      click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
      expect(ui.viewer).toEqual({ source: 'listing', id: gid20, page: 2 });
      expect(scroll.scrollTop).toBe(0);

      widget.refresh();
      expect(scroll.scrollTop).toBe(0);

      click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
      const gid21 = listing[21].gid;
      const item21 = () => shadow.querySelector(`.ehD-pick-item[data-gid="${gid21}"]`);
      expect(ui.viewer).toEqual({ source: 'listing', id: gid21, page: 1 });
      expect(ui.expandedListingGid).toBe(gid21);
      expect(scroll.scrollTop).toBe(1256);
      expectVisible(scroll, item21());
      expectCenteredY(scroll, item21());

      shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      expect(ui.viewer).toEqual({ source: 'listing', id: gid20, page: 1 });
      expect(scroll.scrollTop).toBe(1196);
      expectVisible(scroll, item20());
      expectCenteredY(scroll, item20());

      shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      expect(ui.viewer).toEqual({ source: 'listing', id: gid21, page: 1 });
      expect(scroll.scrollTop).toBe(1256);
      expectVisible(scroll, item21());
      expectCenteredY(scroll, item21());

      const gid0 = listing[0].gid;
      const item0 = () => shadow.querySelector(`.ehD-pick-item[data-gid="${gid0}"]`);
      widget.openViewer({ source: 'listing', id: gid0, page: 1, detailKey: `listing:${gid0}` });
      expect(scroll.scrollTop).toBe(0);
      expectVisible(scroll, item0());
      expect(item0().getBoundingClientRect().top).toBeCloseTo(scroll.getBoundingClientRect().top, 5);
    } finally {
      layout.restore();
    }
  });

  it('jumps to 本页画廊 from the list or settings tab and centers the viewed gallery', () => {
    const layout = installListingLayout();
    try {
      const { shadow, ui, widget, listing } = makeListingHarness(26);
      click(shadow, '[data-action="tab"][data-tab="list"]');
      expect(ui.tab).toBe('list');
      const gid20 = listing[20].gid;
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(ui.tab).toBe('current');
      expect(shadow.querySelector('.ehD-tab[data-tab="current"]').getAttribute('aria-selected')).toBe('true');
      expect(shadow.querySelector('.ehD-pick-list')).not.toBeNull();
      expect(shadow.querySelector('.ehD-panel-scroll').scrollTop).toBe(1196);
      expectVisible(shadow.querySelector('.ehD-panel-scroll'), shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`));
      expectCenteredY(shadow.querySelector('.ehD-panel-scroll'), shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`));

      shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(ui.viewer).toBeNull();
      click(shadow, '[data-action="tab"][data-tab="settings"]');
      expect(ui.tab).toBe('settings');
      expect(shadow.querySelector('.ehD-pick-list')).toBeNull();
      const gid3 = listing[3].gid;
      widget.openViewer({ source: 'listing', id: gid3, page: 1, detailKey: `listing:${gid3}` });
      expect(ui.tab).toBe('current');
      expect(shadow.querySelector('.ehD-pick-list')).not.toBeNull();
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      expect(scroll.scrollTop).toBe(176);
      expectVisible(scroll, shadow.querySelector(`.ehD-pick-item[data-gid="${gid3}"]`));
      expectCenteredY(scroll, shadow.querySelector(`.ehD-pick-item[data-gid="${gid3}"]`));
    } finally {
      layout.restore();
    }
  });

  it('centers the split-mode listing list on the selected gallery on open and switch', () => {
    const layout = installListingLayout();
    try {
      const { shadow, ui, widget, listing } = makeListingHarness(26);
      click(shadow, '[data-action="toggle-listing-split"]');
      expect(ui.listingSplitMode).toBe(true);
      expect(ui.listingSplitSelectedGid).toBe(listing[0].gid);
      const splitList = shadow.querySelector('.ehD-split-list');
      expect(splitList.scrollTop).toBe(0);
      const gid20 = listing[20].gid;
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(ui.listingSplitSelectedGid).toBe(gid20);
      expect(splitList.scrollTop).toBe(812);
      const item20 = shadow.querySelector(`.ehD-split-item[data-gid="${gid20}"]`);
      expect(item20.classList.contains('is-selected')).toBe(true);
      expectVisible(splitList, item20);
      expectCenteredY(splitList, item20);

      click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
      expect(ui.viewer.page).toBe(2);
      expect(splitList.scrollTop).toBe(812);
      click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
      const gid21 = listing[21].gid;
      expect(ui.listingSplitSelectedGid).toBe(gid21);
      expect(splitList.scrollTop).toBe(859);
      expectVisible(splitList, shadow.querySelector(`.ehD-split-item[data-gid="${gid21}"]`));
      expectCenteredY(splitList, shadow.querySelector(`.ehD-split-item[data-gid="${gid21}"]`));
    } finally {
      layout.restore();
    }
  });

  it('centers the split list horizontally when it is laid out as a row on narrow screens', () => {
    const layout = installListingLayout({ horizontalSplit: true });
    try {
      const { shadow, widget, listing } = makeListingHarness(26);
      click(shadow, '[data-action="toggle-listing-split"]');
      const splitList = shadow.querySelector('.ehD-split-list');
      const gid20 = listing[20].gid;
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(splitList.scrollLeft).toBe(2616);
      expect(splitList.scrollTop).toBe(0);
      expectVisible(splitList, shadow.querySelector(`.ehD-split-item[data-gid="${gid20}"]`));
      expectCenteredX(splitList, shadow.querySelector(`.ehD-split-item[data-gid="${gid20}"]`));

      const gid19 = listing[19].gid;
      widget.openViewer({ source: 'listing', id: gid19, page: 1, detailKey: `listing:${gid19}` });
      expect(splitList.scrollLeft).toBe(2481);
      expectVisible(splitList, shadow.querySelector(`.ehD-split-item[data-gid="${gid19}"]`));
      expectCenteredX(splitList, shadow.querySelector(`.ehD-split-item[data-gid="${gid19}"]`));
    } finally {
      layout.restore();
    }
  });

  it('does not force the minimized panel open and applies the pending scroll when it is reopened', () => {
    const layout = installListingLayout();
    try {
      const { shadow, ui, widget, listing } = makeListingHarness(26);
      click(shadow, '[data-action="minimize"]');
      vi.advanceTimersByTime(200);
      expect(ui.open).toBe(false);
      expect(shadow.querySelector('.ehD-panel')).toBeNull();
      const gid20 = listing[20].gid;
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(ui.open).toBe(false);
      expect(shadow.querySelector('.ehD-panel')).toBeNull();
      expect(shadow.querySelector('.ehD-launcher')).not.toBeNull();
      expect(ui.tab).toBe('current');
      expect(ui.expandedListingGid).toBe(gid20);
      shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(ui.viewer).toBeNull();
      click(shadow, '[data-action="open-panel"]');
      expect(ui.open).toBe(true);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      expect(scroll.scrollTop).toBe(1196);
      expectVisible(scroll, shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`));
      expectCenteredY(scroll, shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`));
      scroll.scrollTop = 0;
      widget.refresh();
      expect(scroll.scrollTop).toBe(0);
    } finally {
      layout.restore();
    }
  });

  it('re-centers even when the expanded item is already visible', () => {
    const layout = installListingLayout();
    try {
      const { shadow, widget, listing } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      const gid20 = listing[20].gid;
      const item20 = () => shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`);
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(scroll.scrollTop).toBe(1196);
      scroll.scrollTop = 1192;
      expectVisible(scroll, item20());
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(scroll.scrollTop).toBe(1196);
      expectCenteredY(scroll, item20());
    } finally {
      layout.restore();
    }
  });

  it('centers a tall expanded item so both edges are clipped equally', () => {
    const layout = installListingLayout();
    layout.layout.expandedExtra = 400;
    try {
      const { shadow, widget, listing } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      const gid20 = listing[20].gid;
      const item20 = () => shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`);
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(scroll.scrollTop).toBe(1276);
      expectCenteredY(scroll, item20());
      const cRect = scroll.getBoundingClientRect();
      const tRect = item20().getBoundingClientRect();
      expect(tRect.top).toBeLessThan(cRect.top);
      expect(tRect.bottom).toBeGreaterThan(cRect.bottom);
      expect(cRect.top - tRect.top).toBeCloseTo(tRect.bottom - cRect.bottom, 5);
    } finally {
      layout.restore();
    }
  });

  it('re-scrolls when the expanded item grows after its detail loads', () => {
    const layout = installListingLayout();
    layout.layout.expandedExtra = 40;
    try {
      const { shadow, widget, listing } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      const gid20 = listing[20].gid;
      const item20 = () => shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`);
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(scroll.scrollTop).toBe(1096);
      expectVisible(scroll, item20());
      expectCenteredY(scroll, item20());

      layout.layout.expandedExtra = 100;
      widget.refresh();
      expect(scroll.scrollTop).toBe(1126);
      expectVisible(scroll, item20());
      expectCenteredY(scroll, item20());

      layout.layout.expandedExtra = 240;
      widget.refresh();
      expect(scroll.scrollTop).toBe(1196);
      expectVisible(scroll, item20());
      expectCenteredY(scroll, item20());

      widget.refresh();
      expect(scroll.scrollTop).toBe(1196);
    } finally {
      layout.restore();
    }
  });

  it('stops following the item height after the user scrolls or interacts with the list', () => {
    const layout = installListingLayout();
    try {
      const first = makeListingHarness(26);
      const gid20 = first.listing[20].gid;
      first.widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      const scroll = first.shadow.querySelector('.ehD-panel-scroll');
      expect(scroll.scrollTop).toBe(1196);
      first.shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`).dispatchEvent(new Event('wheel', { bubbles: true }));
      layout.layout.expandedExtra = 300;
      first.widget.refresh();
      expect(scroll.scrollTop).toBe(1196);
      first.widget.destroy();

      layout.layout.expandedExtra = 240;
      const second = makeListingHarness(26);
      second.widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      const scroll2 = second.shadow.querySelector('.ehD-panel-scroll');
      expect(scroll2.scrollTop).toBe(1196);
      second.shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`).dispatchEvent(new Event('pointerdown', { bubbles: true }));
      layout.layout.expandedExtra = 300;
      second.widget.refresh();
      expect(scroll2.scrollTop).toBe(1196);
      second.widget.destroy();
    } finally {
      layout.restore();
    }
  });

  it('clears the follow on list scroll keys but keeps following after viewer gallery-switch keys', () => {
    const layout = installListingLayout();
    layout.layout.expandedExtra = 100;
    try {
      const { shadow, ui, widget, listing } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      const gid20 = listing[20].gid;
      const gid21 = listing[21].gid;
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(scroll.scrollTop).toBe(1126);

      scroll.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
      expect(ui.viewer).toEqual({ source: 'listing', id: gid21, page: 1 });
      expect(scroll.scrollTop).toBe(1186);

      layout.layout.expandedExtra = 140;
      widget.refresh();
      expect(scroll.scrollTop).toBe(1206);
      expectCenteredY(scroll, shadow.querySelector(`.ehD-pick-item[data-gid="${gid21}"]`));

      scroll.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, cancelable: true }));
      layout.layout.expandedExtra = 180;
      widget.refresh();
      expect(scroll.scrollTop).toBe(1206);
    } finally {
      layout.restore();
    }
  });

  it('clears the follow when the viewer is closed', () => {
    const layout = installListingLayout();
    try {
      const { shadow, ui, widget, listing } = makeListingHarness(26);
      const gid20 = listing[20].gid;
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      expect(scroll.scrollTop).toBe(1196);
      click(shadow, '.ehD-viewer-close');
      expect(ui.viewer).toBeNull();
      expect(scroll.scrollTop).toBe(1196);
      layout.layout.expandedExtra = 40;
      widget.refresh();
      expect(scroll.scrollTop).toBe(1196);
      expectVisible(scroll, shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`));
    } finally {
      layout.restore();
    }
  });

  it('keeps an in-flight smooth scroll running across a mid-animation render and stops tracking on scrollend', () => {
    const layout = installListingLayout();
    try {
      const { shadow, ui, widget, listing } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      const calls = [];
      scroll.scrollTo = vi.fn((opts) => {
        calls.push(opts);
        if (opts && opts.behavior === 'smooth' && typeof opts.top === 'number') scroll.scrollTop = 600;
      });
      const gid20 = listing[20].gid;
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(calls).toEqual([{ top: 1196, behavior: 'smooth' }]);
      expect(scroll.scrollTop).toBe(600);

      widget.refresh();
      expect(scroll.scrollTop).toBe(600);
      expect(ui.scrollByTab.current).toBe(1196);
      expect(calls.length).toBe(1);

      layout.layout.expandedExtra = 300;
      widget.refresh();
      expect(calls.length).toBe(2);
      expect(calls[1]).toEqual({ top: 1226, behavior: 'smooth' });
      expect(ui.scrollByTab.current).toBe(1226);

      scroll.scrollTop = 1226;
      scroll.dispatchEvent(new Event('scrollend'));
      scroll.scrollTop = 400;
      widget.refresh();
      expect(scroll.scrollTop).toBe(400);
      expect(ui.scrollByTab.current).toBe(400);
    } finally {
      layout.restore();
    }
  });

  it('restores the smooth scroll destination when the panel DOM is recreated mid-animation', () => {
    const layout = installListingLayout();
    try {
      const { shadow, ui, widget, listing } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      scroll.scrollTo = vi.fn((opts) => {
        if (opts && opts.behavior === 'smooth' && typeof opts.top === 'number') scroll.scrollTop = 600;
      });
      const gid20 = listing[20].gid;
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(scroll.scrollTop).toBe(600);
      shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(ui.viewer).toBeNull();
      click(shadow, '[data-action="minimize"]');
      vi.advanceTimersByTime(200);
      expect(ui.open).toBe(false);
      expect(shadow.querySelector('.ehD-panel')).toBeNull();
      click(shadow, '[data-action="open-panel"]');
      const reopened = shadow.querySelector('.ehD-panel-scroll');
      expect(reopened).not.toBe(scroll);
      expect(reopened.scrollTop).toBe(1196);
    } finally {
      layout.restore();
    }
  });

  it('keeps an in-flight split-list smooth scroll running across a mid-animation render', () => {
    const layout = installListingLayout({ horizontalSplit: true });
    try {
      const { shadow, ui, widget, listing } = makeListingHarness(26);
      click(shadow, '[data-action="toggle-listing-split"]');
      const splitList = shadow.querySelector('.ehD-split-list');
      const calls = [];
      splitList.scrollTo = vi.fn((opts) => {
        calls.push(opts);
        if (opts && opts.behavior === 'smooth' && typeof opts.left === 'number') splitList.scrollLeft = 1000;
      });
      const gid20 = listing[20].gid;
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(calls).toEqual([{ left: 2616, behavior: 'smooth' }]);
      expect(splitList.scrollLeft).toBe(1000);
      widget.refresh();
      expect(splitList.scrollLeft).toBe(1000);
      expect(calls.length).toBe(1);
      splitList.dispatchEvent(new Event('scrollend'));
      splitList.scrollLeft = 900;
      widget.refresh();
      expect(splitList.scrollLeft).toBe(900);
      expect(ui.scrollByTab.current).toBe(0);
    } finally {
      layout.restore();
    }
  });

  it('stops an in-flight smooth scroll and clears the follow on user interaction', () => {
    const layout = installListingLayout();
    try {
      const { shadow, widget, listing } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      const calls = [];
      scroll.scrollTo = vi.fn((opts) => {
        calls.push(opts);
        if (opts && opts.behavior === 'smooth' && typeof opts.top === 'number') scroll.scrollTop = 500;
      });
      const gid20 = listing[20].gid;
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(scroll.scrollTop).toBe(500);
      shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`).dispatchEvent(new Event('wheel', { bubbles: true }));
      expect(calls[calls.length - 1]).toEqual({ top: 500, behavior: 'auto' });
      expect(scroll.scrollTop).toBe(500);
      layout.layout.expandedExtra = 300;
      widget.refresh();
      expect(scroll.scrollTop).toBe(500);
    } finally {
      layout.restore();
    }
  });

  it('clears the smooth scroll tracking after the fallback settle timeout', () => {
    const layout = installListingLayout();
    try {
      const { shadow, ui, widget, listing } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      scroll.scrollTo = vi.fn((opts) => {
        if (opts && opts.behavior === 'smooth' && typeof opts.top === 'number') scroll.scrollTop = 700;
      });
      const gid20 = listing[20].gid;
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(scroll.scrollTop).toBe(700);
      vi.advanceTimersByTime(700);
      scroll.scrollTop = 300;
      widget.refresh();
      expect(scroll.scrollTop).toBe(300);
      expect(ui.scrollByTab.current).toBe(300);
    } finally {
      layout.restore();
    }
  });

  it('uses instant scrolling when the user prefers reduced motion', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = (query) => ({ matches: query === '(prefers-reduced-motion: reduce)', media: query, addEventListener() {}, removeEventListener() {} });
    const layout = installListingLayout();
    try {
      const { shadow, widget, listing } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      const calls = [];
      scroll.scrollTo = vi.fn((opts) => calls.push(opts));
      const gid20 = listing[20].gid;
      widget.openViewer({ source: 'listing', id: gid20, page: 1, detailKey: `listing:${gid20}` });
      expect(calls).toEqual([{ top: 1196, behavior: 'auto' }]);
      widget.destroy();
    } finally {
      layout.restore();
      window.matchMedia = originalMatchMedia;
    }
  });

  it('centers the listing item when its detail is expanded via toggle and leaves the position alone on collapse', () => {
    const layout = installListingLayout();
    try {
      const { shadow, ui, listing, splitRequests } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      scroll.scrollTop = 200;
      const gid20 = listing[20].gid;
      const item20 = () => shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`);
      click(shadow, `[data-action="toggle-listing-detail"][data-gid="${gid20}"]`);
      expect(ui.expandedListingGid).toBe(gid20);
      expect(ui.viewer).toBeNull();
      expect(splitRequests[splitRequests.length - 1].id).toBe(`listing:${gid20}`);
      expect(scroll.scrollTop).toBe(1196);
      expectVisible(scroll, item20());
      expectCenteredY(scroll, item20());

      click(shadow, `[data-action="toggle-listing-detail"][data-gid="${gid20}"]`);
      expect(ui.expandedListingGid).toBeNull();
      expect(scroll.scrollTop).toBe(1196);

      const gid3 = listing[3].gid;
      const item3 = () => shadow.querySelector(`.ehD-pick-item[data-gid="${gid3}"]`);
      click(shadow, `[data-action="toggle-listing-detail"][data-gid="${gid3}"]`);
      expect(ui.expandedListingGid).toBe(gid3);
      expect(scroll.scrollTop).toBe(176);
      expectVisible(scroll, item3());
      expectCenteredY(scroll, item3());
    } finally {
      layout.restore();
    }
  });

  it('keeps the expanded listing item centered as its detail grows and clears the follow on collapse', () => {
    const layout = installListingLayout();
    layout.layout.expandedExtra = 40;
    try {
      const { shadow, ui, widget, listing } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      const gid20 = listing[20].gid;
      const item20 = () => shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`);
      click(shadow, `[data-action="toggle-listing-detail"][data-gid="${gid20}"]`);
      expect(scroll.scrollTop).toBe(1096);
      expectCenteredY(scroll, item20());

      layout.layout.expandedExtra = 100;
      widget.refresh();
      expect(scroll.scrollTop).toBe(1126);
      expectCenteredY(scroll, item20());

      layout.layout.expandedExtra = 240;
      widget.refresh();
      expect(scroll.scrollTop).toBe(1196);
      expectCenteredY(scroll, item20());

      widget.refresh();
      expect(scroll.scrollTop).toBe(1196);

      click(shadow, `[data-action="toggle-listing-detail"][data-gid="${gid20}"]`);
      expect(ui.expandedListingGid).toBeNull();
      expect(scroll.scrollTop).toBe(1196);

      layout.layout.expandedExtra = 40;
      widget.refresh();
      expect(scroll.scrollTop).toBe(1196);
    } finally {
      layout.restore();
    }
  });

  it('stops following the expanded listing item after the user scrolls the list', () => {
    const layout = installListingLayout();
    layout.layout.expandedExtra = 40;
    try {
      const { shadow, widget, listing } = makeListingHarness(26);
      const scroll = shadow.querySelector('.ehD-panel-scroll');
      const gid20 = listing[20].gid;
      click(shadow, `[data-action="toggle-listing-detail"][data-gid="${gid20}"]`);
      expect(scroll.scrollTop).toBe(1096);
      shadow.querySelector(`.ehD-pick-item[data-gid="${gid20}"]`).dispatchEvent(new Event('wheel', { bubbles: true }));
      layout.layout.expandedExtra = 240;
      widget.refresh();
      expect(scroll.scrollTop).toBe(1096);
    } finally {
      layout.restore();
    }
  });
});

describe('incremental queue list patching', () => {
  function templateCreations(spy) {
    return spy.mock.calls.filter(([tag]) => tag === 'template').length;
  }

  function canonicalHtml(root) {
    const walk = (node) => {
      if (node.nodeType === 3) return node.nodeValue;
      if (node.nodeType !== 1) return '';
      const attrs = Array.from(node.attributes).map((attr) => `${attr.name}="${attr.value}"`).sort();
      const tag = node.tagName.toLowerCase();
      return `<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>${Array.from(node.childNodes).map(walk).join('')}</${tag}>`;
    };
    return Array.from(root.childNodes).map(walk).join('');
  }

  it('renders a 200-item queue with HTML identical to the full list renderer', () => {
    const queue = Array.from({ length: 200 }, (_, i) => makeItem(i + 1, {
      status: i % 7 === 0 ? 'done' : (i % 11 === 0 ? 'failed' : (i === 3 ? 'downloading' : 'queued')),
      progress: i === 3 ? 42 : (i % 7 === 0 ? 100 : 0),
      downloaded: i === 3 ? 6 : 0,
      failed: i % 11 === 0 ? 1 : 0,
      error: i % 11 === 0 ? 'network' : '',
      sizeMB: i % 7 === 0 ? 12.5 : 0,
      finishedAt: i % 7 === 0 ? '12:41' : 0,
    }));
    const itemCosts = {};
    const itemOutputs = {};
    queue.forEach((entry, i) => {
      itemCosts[entry.id] = { cost: 10 + i };
      itemOutputs[entry.id] = { outputName: `dir/Gallery ${i}.zip` };
    });
    const ctx = {
      scenario: 'gallery',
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
      itemSelectedPages: {},
      expandedItemId: null,
      splitMode: false,
      splitItem: null,
      splitPages: null,
      splitTotal: 0,
      splitSelected: [],
      splitRangeDraft: '',
      splitRangeError: '',
      splitPageWindow: 150,
      retryCount: 3,
      queuePaused: false,
      confirmClearAll: false,
      settings: normalizeSetting({}),
      limits: {},
      logs: [],
      listing: [],
      warnings: [],
      gallery: null,
      currentItem: null,
      currentProgress: null,
      currentResult: null,
      currentPages: { loading: false, error: '', pages: [] },
      currentPageWindow: 150,
      options: { range: '', numberImages: false, fileName: '', dirName: '' },
      optionsOutputName: '',
      cost: null,
      isPeak: false,
      pauseActions: null,
      listingAdded: 0,
      listingCosts: {},
      queueByGid: {},
      viewer: null,
    };
    const widget = mountWidget({
      getSettings: () => normalizeSetting({}),
      getViewModel: () => ctx,
    });
    const shadow = widget.getShadow();
    click(shadow, '[data-action="tab"][data-tab="list"]');
    const expected = document.createElement('div');
    expected.innerHTML = renderListTab(ctx);
    expect(shadow.getElementById('ehd-tabpanel').innerHTML).toBe(expected.innerHTML);
    expect(shadow.querySelector('.ehD-queue-list').innerHTML).toBe(expected.querySelector('.ehD-queue-list').innerHTML);
    expect(shadow.querySelectorAll('.ehD-queue-item').length).toBe(200);
    expect(Array.from(shadow.querySelectorAll('.ehD-queue-item')).map((el) => el.getAttribute('data-item-id'))).toEqual(Array.from(expected.querySelectorAll('.ehD-queue-item')).map((el) => el.getAttribute('data-item-id')));
    widget.destroy();
  });

  it('keeps unchanged queue items untouched and re-parses only changed items', () => {
    const queued = makeItem(1);
    const active = makeItem(2, { status: 'downloading', progress: 10, downloaded: 1, totalPages: 15 });
    const other = makeItem(3);
    const done = makeItem(4, { status: 'done', progress: 100, downloaded: 15, sizeMB: 86.2, finishedAt: '12:41' });
    const { widget, shadow, state } = createHarness({
      queue: [queued, active, other, done],
      activeId: active.id,
      activeProgress: { done: 1, failed: 0, total: 15, percent: 10, speed: '50 KB/s', sizeMB: 0.5, pageStates: [], activity: { kind: 'downloading' } },
    });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    const list = shadow.querySelector('.ehD-queue-list');
    const nodes = Array.from(list.children);
    expect(nodes.length).toBe(4);
    const activeNode = shadow.querySelector(`.ehD-queue-item[data-item-id="${active.id}"]`);
    const fill = activeNode.querySelector('.ehD-progress-fill');
    const detail = activeNode.querySelector('.ehD-queue-detail');
    expect(fill.getAttribute('style')).toBe('width:10%');

    let spy = vi.spyOn(document, 'createElement');
    widget.refresh();
    expect(templateCreations(spy)).toBe(1);
    spy.mockRestore();
    expect(Array.from(list.children)).toEqual(nodes);
    expect(list.children[0]).toBe(nodes[0]);
    expect(list.children[1]).toBe(nodes[1]);
    expect(list.children[2]).toBe(nodes[2]);
    expect(list.children[3]).toBe(nodes[3]);

    active.downloaded = 5;
    state.activeProgress = { ...state.activeProgress, done: 5, percent: 50, speed: '80 KB/s', sizeMB: 2.5 };
    spy = vi.spyOn(document, 'createElement');
    widget.refresh();
    expect(templateCreations(spy)).toBe(2);
    spy.mockRestore();
    expect(Array.from(list.children)).toEqual(nodes);
    expect(list.children[1]).toBe(nodes[1]);
    expect(activeNode.querySelector('.ehD-progress-fill')).toBe(fill);
    expect(activeNode.querySelector('.ehD-queue-detail')).toBe(detail);
    expect(fill.getAttribute('style')).toBe('width:50%');
    expect(detail.textContent).toBe('5/15 页 · 80 KB/s');
    expect(list.children[0]).toBe(nodes[0]);
    expect(list.children[2]).toBe(nodes[2]);
    expect(list.children[3]).toBe(nodes[3]);
  });

  it('reconciles added, removed and reordered queue items while preserving node identity', () => {
    const a = makeItem(1);
    const b = makeItem(2);
    const c = makeItem(3, { status: 'done', progress: 100, downloaded: 15, sizeMB: 86.2, finishedAt: '12:41' });
    const d = makeItem(4);
    const { widget, shadow, state } = createHarness({ queue: [a, b, c, d] });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    const list = shadow.querySelector('.ehD-queue-list');
    const nodeOf = (id) => shadow.querySelector(`.ehD-queue-item[data-item-id="${id}"]`);
    const ids = () => Array.from(list.querySelectorAll('.ehD-queue-item')).map((el) => el.getAttribute('data-item-id'));
    const nodeA = nodeOf(a.id);
    const nodeB = nodeOf(b.id);
    const nodeC = nodeOf(c.id);
    const nodeD = nodeOf(d.id);
    expect(ids()).toEqual([a.id, b.id, d.id, c.id]);

    b.status = 'done';
    b.progress = 100;
    b.downloaded = 15;
    b.sizeMB = 86.2;
    b.finishedAt = '12:41';
    widget.refresh();
    expect(ids()).toEqual([a.id, d.id, b.id, c.id]);
    expect(nodeOf(a.id)).toBe(nodeA);
    expect(nodeOf(d.id)).toBe(nodeD);
    expect(nodeOf(c.id)).toBe(nodeC);
    expect(nodeOf(b.id)).toBe(nodeB);
    const nodeBPill = nodeB.querySelector('.ehD-state-pill');
    expect(nodeBPill.textContent).toBe('已下载');
    expect(nodeBPill.className).toContain('ehD-state-pill--success');
    expect(nodeBPill.className).toContain('ehD-state-pill--done');
    expect(nodeBPill.innerHTML).toContain('m5 12 5 5L20 7');

    state.queue = [a, b, c];
    widget.refresh();
    expect(ids()).toEqual([a.id, b.id, c.id]);
    expect(nodeOf(d.id)).toBeNull();
    expect(nodeOf(a.id)).toBe(nodeA);
    expect(nodeOf(c.id)).toBe(nodeC);
    expect(nodeOf(b.id)).toBe(nodeB);

    const e = makeItem(5);
    state.queue = [a, e, b, c];
    widget.refresh();
    expect(ids()).toEqual([a.id, e.id, b.id, c.id]);
    expect(nodeOf(a.id)).toBe(nodeA);
    expect(nodeOf(c.id)).toBe(nodeC);
    expect(nodeOf(b.id)).toBe(nodeB);
    expect(nodeOf(e.id)).not.toBeNull();

    const incremental = canonicalHtml(list);
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    click(shadow, '[data-action="tab"][data-tab="list"]');
    expect(canonicalHtml(shadow.querySelector('.ehD-queue-list'))).toBe(incremental);

    state.queue = [];
    widget.refresh();
    expect(shadow.querySelector('.ehD-queue-list')).toBeNull();
    expect(shadow.querySelector('.ehD-empty')).not.toBeNull();

    state.queue = [makeItem(6)];
    widget.refresh();
    expect(shadow.querySelectorAll('.ehD-queue-item').length).toBe(1);
  });

  it('patches split-mode list items incrementally and updates selection in place', () => {
    const queue = Array.from({ length: 20 }, (_, i) => makeItem(i + 1));
    const { widget, shadow, state } = createHarness({ queue });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    const list = shadow.querySelector('.ehD-split-list');
    expect(list).not.toBeNull();
    const buttons = Array.from(list.querySelectorAll('.ehD-split-item'));
    expect(buttons.length).toBe(20);
    expect(buttons[0].classList.contains('is-selected')).toBe(true);

    let spy = vi.spyOn(document, 'createElement');
    widget.refresh();
    expect(templateCreations(spy)).toBe(1);
    spy.mockRestore();
    expect(Array.from(list.querySelectorAll('.ehD-split-item'))).toEqual(buttons);

    spy = vi.spyOn(document, 'createElement');
    const origSetAttribute = Element.prototype.setAttribute;
    const touchedSplitItems = new Set();
    const attrSpy = vi.spyOn(Element.prototype, 'setAttribute').mockImplementation(function (name, value) {
      if (this.classList && this.classList.contains('ehD-split-item')) touchedSplitItems.add(this);
      return origSetAttribute.call(this, name, value);
    });
    buttons[2].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(templateCreations(spy)).toBe(2);
    expect(Array.from(touchedSplitItems)).toEqual([buttons[0], buttons[2]]);
    spy.mockRestore();
    attrSpy.mockRestore();
    const afterSelect = Array.from(list.querySelectorAll('.ehD-split-item'));
    expect(afterSelect).toEqual(buttons);
    expect(buttons[0].classList.contains('is-selected')).toBe(false);
    expect(buttons[0].getAttribute('aria-pressed')).toBe('false');
    expect(buttons[2].classList.contains('is-selected')).toBe(true);
    expect(buttons[2].getAttribute('aria-pressed')).toBe('true');

    queue[4].status = 'downloading';
    queue[4].progress = 30;
    state.activeId = queue[4].id;
    state.activeProgress = { done: 4, failed: 0, total: 15, percent: 30, speed: '1 MB/s', pageStates: [], activity: { kind: 'downloading' } };
    widget.refresh();
    expect(Array.from(list.querySelectorAll('.ehD-split-item'))).toEqual(buttons);
    expect(buttons[4].querySelector('.ehD-split-item-meta').textContent).toContain('30%');

    click(shadow, '[data-action="toggle-split"]');
    expect(shadow.querySelector('.ehD-split-list')).toBeNull();
    expect(Array.from(shadow.querySelectorAll('.ehD-queue-list .ehD-queue-item')).map((el) => el.getAttribute('data-item-id'))).toEqual(queue.map((entry) => entry.id));
  });

  it('keeps the expanded inline detail and its focused range input across progress refreshes', () => {
    const active = makeItem(1, { status: 'downloading', progress: 10, totalPages: 15, downloaded: 1 });
    const other = makeItem(2);
    const pageStates = Array.from({ length: 15 }, (_, i) => ({ state: i === 0 ? 'downloading' : 'waiting', progress: i === 0 ? 0.2 : 0, name: `p${i + 1}.jpg`, realIndex: i + 1 }));
    const { widget, shadow, state } = createHarness({
      queue: [active, other],
      activeId: active.id,
      activeProgress: { done: 0, failed: 0, total: 15, percent: 10, speed: '100 KB/s', sizeMB: 1, pageStates, activity: { kind: 'downloading' } },
    });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, `.ehD-queue-item[data-item-id="${active.id}"] [data-action="toggle-item-detail"]`);
    const item = shadow.querySelector(`.ehD-queue-item[data-item-id="${active.id}"]`);
    const detail = item.querySelector('.ehD-queue-detail-panel');
    const range = item.querySelector('[data-split-range]');
    expect(detail).not.toBeNull();
    expect(range).not.toBeNull();
    range.focus();
    range.value = '2-4';
    range.dispatchEvent(new Event('input', { bubbles: true }));
    range.setSelectionRange(1, 2);
    expect(shadow.activeElement).toBe(range);

    active.downloaded = 4;
    pageStates[0].state = 'done';
    pageStates[0].progress = 1;
    pageStates[1].state = 'downloading';
    pageStates[1].progress = 0.5;
    state.activeProgress = { ...state.activeProgress, done: 4, percent: 40, speed: '200 KB/s', sizeMB: 2, pageStates };
    widget.refresh();
    expect(shadow.querySelector(`.ehD-queue-item[data-item-id="${active.id}"]`)).toBe(item);
    expect(item.querySelector('.ehD-queue-detail-panel')).toBe(detail);
    expect(item.querySelector('[data-split-range]')).toBe(range);
    expect(range.value).toBe('2-4');
    expect(shadow.activeElement).toBe(range);
    expect(range.selectionStart).toBe(1);
    expect(range.selectionEnd).toBe(2);
    expect(item.querySelector('.ehD-queue-detail').textContent).toContain('4/15');
    expect(detail.querySelector('[data-split-page="1"] .ehD-split-page-progress').getAttribute('aria-valuenow')).toBe('100');
    expect(detail.querySelector('[data-split-page="2"] .ehD-split-page-progress').getAttribute('aria-valuenow')).toBe('50');
  });
});

function wheelEvent(deltaY, init = {}) {
  const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true, ...init });
  return event;
}

function touchEvent(type, points, cancelable = true) {
  const event = new Event(type, { bubbles: true, cancelable });
  Object.defineProperty(event, 'touches', { configurable: true, value: points.map((p, i) => ({ identifier: i, clientX: p[0], clientY: p[1] })) });
  return event;
}

function pointerEvent(type, x, y, init = {}) {
  return new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, ...init });
}

function flowPagesOf(shadow) {
  return Array.from(shadow.querySelectorAll('.ehD-viewer-flow-page'));
}

function stubFlowGeometry(shadow, options = {}) {
  const flow = shadow.querySelector('.ehD-viewer-flow');
  const pages = flowPagesOf(shadow);
  const height = options.clientHeight || 600;
  const pageHeight = options.pageHeight || 1000;
  Object.defineProperty(flow, 'clientHeight', { configurable: true, value: height });
  pages.forEach((node, index) => {
    Object.defineProperty(node, 'offsetTop', { configurable: true, value: index * pageHeight });
    Object.defineProperty(node, 'offsetHeight', { configurable: true, value: pageHeight });
  });
  return { flow, pages };
}

function stubFlowZoomGeometry(shadow, options = {}) {
  const flow = shadow.querySelector('.ehD-viewer-flow');
  const pages = flowPagesOf(shadow);
  const baseWidth = options.baseWidth || 600;
  const baseHeight = options.baseHeight || 1000;
  const gap = options.gap !== undefined ? options.gap : 8;
  const viewportHeight = options.clientHeight || 600;
  const zoomOf = () => Number(flow.style.getPropertyValue('--ehd-viewer-zoom')) || 1;
  Object.defineProperty(flow, 'clientWidth', { configurable: true, get: () => baseWidth });
  Object.defineProperty(flow, 'clientHeight', { configurable: true, value: viewportHeight });
  Object.defineProperty(flow, 'scrollWidth', { configurable: true, get: () => baseWidth * zoomOf() });
  flow.getBoundingClientRect = () => ({ left: 0, top: 0, width: baseWidth, height: viewportHeight, right: baseWidth, bottom: viewportHeight, x: 0, y: 0 });
  pages.forEach((node, index) => {
    Object.defineProperty(node, 'offsetWidth', { configurable: true, get: () => baseWidth * zoomOf() });
    Object.defineProperty(node, 'offsetHeight', { configurable: true, get: () => baseHeight * zoomOf() });
    Object.defineProperty(node, 'offsetTop', { configurable: true, get: () => index * (baseHeight * zoomOf() + gap) });
    Object.defineProperty(node, 'offsetLeft', { configurable: true, value: 0 });
  });
  return { flow, pages };
}

function scrollFlow(shadow, top) {
  const flow = shadow.querySelector('.ehD-viewer-flow');
  flow.scrollTop = top;
  flow.dispatchEvent(new Event('scroll', { bubbles: false }));
}

function dblclickEvent() {
  return new MouseEvent('dblclick', { bubbles: true, cancelable: true });
}

describe('viewer zoom via double-click', () => {
  const queue = [makeItem(1, { totalPages: 3, pages: 3 })];
  const pages = {
    loading: false,
    error: '',
    pages: [
      { index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' },
      { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/t/2.jpg' },
      { index: 3, name: '003.jpg', thumb: 'https://ehgt.org/t/3.jpg' },
    ],
  };

  function openSingle(overrides = {}) {
    const harness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: pages },
      splitTotal: 3,
      settings: { 'viewer-zoom': true, ...overrides },
      viewerFullImage: { loading: false, error: '', src: 'blob:viewer-1' },
    });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    return harness;
  }

  it('enables zoom by default on a fresh install and still has no zoom buttons', () => {
    const harness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: pages },
      splitTotal: 3,
    });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(harness.ui.settingsSaved['viewer-zoom']).toBe(true);
    expect(harness.shadow.querySelector('.ehD-viewer-zoom')).toBeNull();
    expect(harness.shadow.querySelector('[data-action="viewer-zoom-toggle"]')).toBeNull();
    expect(harness.shadow.querySelector('[data-action="viewer-zoom-reset"]')).toBeNull();
    expect(harness.shadow.querySelector('.ehD-viewer-zoom-value')).toBeNull();
    expect(harness.shadow.querySelector('.ehD-viewer-hint').textContent).toBe('←/→ 翻页 · ↑/↓ 上一个/下一个漫画 · Esc 关闭 · 滚轮缩放 · 双击切换');
    const stage = harness.shadow.querySelector('.ehD-viewer-stage');
    const dbl = dblclickEvent();
    stage.dispatchEvent(dbl);
    expect(dbl.defaultPrevented).toBe(true);
    expect(harness.ui.viewerZoom).toEqual({ scale: 1.5, tx: 0, ty: 0 });
    expect(harness.shadow.querySelector('.ehD-viewer-zoom-layer').style.transform).toContain('scale(1.5)');
    const move = touchEvent('touchmove', [[50, 100], [250, 100]]);
    stage.dispatchEvent(touchEvent('touchstart', [[100, 100], [200, 100]]));
    stage.dispatchEvent(move);
    expect(move.defaultPrevented).toBe(true);
    expect(harness.ui.viewerZoom.scale).toBeCloseTo(3, 4);
  });

  it('renders the zoom layer at 100% without zoom controls and hints wheel and double-click zoom', () => {
    const { shadow, ui } = openSingle();
    const root = shadow.querySelector('.ehD-viewer');
    expect(root.getAttribute('data-reading')).toBe('single');
    expect(root.getAttribute('data-zoom')).toBe('1');
    expect(root.getAttribute('aria-label')).toBe('图片浏览');
    expect(shadow.querySelector('.ehD-viewer-zoom')).toBeNull();
    expect(shadow.querySelector('[data-action="viewer-zoom-toggle"]')).toBeNull();
    expect(shadow.querySelector('[data-action="viewer-zoom-reset"]')).toBeNull();
    expect(shadow.querySelector('[data-action="viewer-zoom-in"]')).toBeNull();
    expect(shadow.querySelector('[data-action="viewer-zoom-out"]')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-zoom-value')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-hint').textContent).toBe('←/→ 翻页 · ↑/↓ 上一个/下一个漫画 · Esc 关闭 · 滚轮缩放 · 双击切换');
    const layer = shadow.querySelector('.ehD-viewer-zoom-layer');
    expect(layer).not.toBeNull();
    expect(layer.querySelector('.ehD-viewer-img').getAttribute('src')).toBe('blob:viewer-1');
    expect(layer.style.transform).toBe('');
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
  });

  it('toggles between 100% and 150% on double-click of the stage or image', () => {
    const { shadow, ui } = openSingle();
    const root = shadow.querySelector('.ehD-viewer');
    const stage = shadow.querySelector('.ehD-viewer-stage');
    const img = shadow.querySelector('.ehD-viewer-zoom-layer .ehD-viewer-img');
    const dblStage = dblclickEvent();
    stage.dispatchEvent(dblStage);
    expect(dblStage.defaultPrevented).toBe(true);
    expect(ui.viewerZoom).toEqual({ scale: 1.5, tx: 0, ty: 0 });
    expect(root.getAttribute('data-zoom')).toBe('1.5');
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').style.transform).toContain('scale(1.5)');
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').classList.contains('is-zoomed')).toBe(true);
    const dblImg = dblclickEvent();
    img.dispatchEvent(dblImg);
    expect(dblImg.defaultPrevented).toBe(true);
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
    expect(root.getAttribute('data-zoom')).toBe('1');
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').style.transform).toBe('');
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').classList.contains('is-zoomed')).toBe(false);
    for (let i = 0; i < 5; i++) {
      stage.dispatchEvent(dblclickEvent());
      expect([1, 1.5]).toContain(ui.viewerZoom.scale);
    }
    expect(ui.viewerZoom.scale).toBe(1.5);
    shadow.querySelector('.ehD-viewer-hint').dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom.scale).toBe(1.5);
    stage.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
  });

  function openSingleWithImage(fullImage) {
    const harness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: pages },
      splitTotal: 3,
      settings: { 'viewer-zoom': true },
      viewerFullImage: fullImage,
    });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    return harness;
  }

  function stubSingleGeometry(shadow, rect = { left: 0, top: 0, width: 800, height: 600 }) {
    const stage = shadow.querySelector('.ehD-viewer-stage');
    stage.getBoundingClientRect = () => ({ left: rect.left, top: rect.top, width: rect.width, height: rect.height, right: rect.left + rect.width, bottom: rect.top + rect.height, x: rect.left, y: rect.top });
    const img = shadow.querySelector('.ehD-viewer-zoom-layer img');
    if (img) {
      Object.defineProperty(img, 'offsetWidth', { configurable: true, value: rect.width });
      Object.defineProperty(img, 'offsetHeight', { configurable: true, value: rect.height });
    }
    return { stage, img };
  }

  it('zooms around the mouse pointer in single-page mode and keeps the pointed image point fixed', () => {
    const { shadow, ui } = openSingle();
    const { stage } = stubSingleGeometry(shadow, { left: 100, top: 50, width: 800, height: 600 });
    const wheelIn = wheelEvent(-100, { clientX: 700, clientY: 350 });
    stage.dispatchEvent(wheelIn);
    expect(wheelIn.defaultPrevented).toBe(true);
    const factor = Math.exp(0.15);
    expect(ui.viewerZoom.scale).toBeCloseTo(factor, 6);
    expect(ui.viewerZoom.tx).toBeCloseTo(200 - 200 * factor, 6);
    expect(ui.viewerZoom.ty).toBeCloseTo(0, 6);
    expect((200 - ui.viewerZoom.tx) / ui.viewerZoom.scale).toBeCloseTo(200, 6);
    expect((0 - ui.viewerZoom.ty) / ui.viewerZoom.scale).toBeCloseTo(0, 6);
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-zoom')).toBe(String(ui.viewerZoom.scale));
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').style.transform).toContain('scale(');
    const beforeX = (0 - ui.viewerZoom.tx) / ui.viewerZoom.scale;
    const beforeY = (100 - ui.viewerZoom.ty) / ui.viewerZoom.scale;
    const wheelIn2 = wheelEvent(-100, { clientX: 500, clientY: 450 });
    stage.dispatchEvent(wheelIn2);
    expect(wheelIn2.defaultPrevented).toBe(true);
    expect(ui.viewerZoom.scale).toBeCloseTo(factor * factor, 6);
    expect((0 - ui.viewerZoom.tx) / ui.viewerZoom.scale).toBeCloseTo(beforeX, 6);
    expect((100 - ui.viewerZoom.ty) / ui.viewerZoom.scale).toBeCloseTo(beforeY, 6);
    const wheelOut = wheelEvent(10000, { clientX: 700, clientY: 350 });
    stage.dispatchEvent(wheelOut);
    expect(wheelOut.defaultPrevented).toBe(true);
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').style.transform).toBe('');
  });

  it('normalizes line and page wheel delta modes', () => {
    const { shadow, ui } = openSingle();
    const { stage } = stubSingleGeometry(shadow, { left: 0, top: 0, width: 800, height: 600 });
    stage.dispatchEvent(wheelEvent(-3, { deltaMode: 1, clientX: 400, clientY: 300 }));
    expect(ui.viewerZoom.scale).toBeCloseTo(Math.exp(48 * 0.0015), 6);
    stage.dispatchEvent(wheelEvent(-1, { deltaMode: 2, clientX: 400, clientY: 300 }));
    expect(ui.viewerZoom.scale).toBeCloseTo(Math.exp((48 + 600) * 0.0015), 5);
    expect(ui.viewerZoom.tx).toBeCloseTo(0, 6);
    expect(ui.viewerZoom.ty).toBeCloseTo(0, 6);
  });

  it('caps wheel zoom at the 250% floor when the image resolution ratio is lower and resets pan at 100%', () => {
    const { shadow, ui } = openSingleWithImage({ loading: false, error: '', src: 'blob:viewer-1', resolution: { width: 1600, height: 1000 } });
    const { stage } = stubSingleGeometry(shadow, { left: 0, top: 0, width: 800, height: 500 });
    const wheelIn = wheelEvent(-5000, { clientX: 600, clientY: 250 });
    stage.dispatchEvent(wheelIn);
    expect(wheelIn.defaultPrevented).toBe(true);
    expect(ui.viewerZoom.scale).toBeCloseTo(2.5, 6);
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-zoom')).toBe('2.5');
    expect(ui.viewerZoom.tx).toBeCloseTo(-300, 6);
    expect(ui.viewerZoom.ty).toBeCloseTo(0, 6);
    const wheelAgain = wheelEvent(-100, { clientX: 600, clientY: 250 });
    stage.dispatchEvent(wheelAgain);
    expect(wheelAgain.defaultPrevented).toBe(true);
    expect(ui.viewerZoom.scale).toBeCloseTo(2.5, 6);
    expect(ui.viewerZoom.tx).toBeCloseTo(-300, 6);
    const wheelOut = wheelEvent(10000, { clientX: 600, clientY: 250 });
    stage.dispatchEvent(wheelOut);
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').style.transform).toBe('');
  });

  it('caps wheel zoom at the image resolution ratio above 250% and at 5x overall', () => {
    const high = openSingleWithImage({ loading: false, error: '', src: 'blob:viewer-1', resolution: { width: 3000, height: 1875 } });
    const highGeo = stubSingleGeometry(high.shadow, { left: 0, top: 0, width: 800, height: 500 });
    highGeo.stage.dispatchEvent(wheelEvent(-5000, { clientX: 400, clientY: 250 }));
    expect(high.ui.viewerZoom.scale).toBeCloseTo(3.75, 6);
    high.widget.destroy();
    const huge = openSingleWithImage({ loading: false, error: '', src: 'blob:viewer-1', resolution: { width: 8000, height: 5000 } });
    const hugeGeo = stubSingleGeometry(huge.shadow, { left: 0, top: 0, width: 800, height: 500 });
    hugeGeo.stage.dispatchEvent(wheelEvent(-50000, { clientX: 400, clientY: 250 }));
    expect(huge.ui.viewerZoom.scale).toBe(5);
    huge.widget.destroy();
  });

  it('applies the 250% zoom floor when the image resolution ratio is below 250%', () => {
    const { shadow, ui } = openSingleWithImage({ loading: false, error: '', src: 'blob:viewer-1', resolution: { width: 1000, height: 625 } });
    const { stage } = stubSingleGeometry(shadow, { left: 0, top: 0, width: 800, height: 500 });
    const dbl = dblclickEvent();
    stage.dispatchEvent(dbl);
    expect(dbl.defaultPrevented).toBe(true);
    expect(ui.viewerZoom).toEqual({ scale: 1.5, tx: 0, ty: 0 });
    stage.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
    stage.dispatchEvent(touchEvent('touchstart', [[100, 100], [200, 100]]));
    const move = touchEvent('touchmove', [[0, 100], [400, 100]]);
    stage.dispatchEvent(move);
    expect(move.defaultPrevented).toBe(true);
    expect(ui.viewerZoom.scale).toBeCloseTo(2.5, 6);
    const move2 = touchEvent('touchmove', [[-100, 100], [500, 100]]);
    stage.dispatchEvent(move2);
    expect(ui.viewerZoom.scale).toBeCloseTo(2.5, 6);
    stage.dispatchEvent(touchEvent('touchend', [], false));
    stage.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
    const wheel = wheelEvent(-5000, { clientX: 400, clientY: 250 });
    stage.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    expect(ui.viewerZoom.scale).toBeCloseTo(2.5, 6);
  });

  it('still zooms to the 250% floor when the image resolution is smaller than the displayed size', () => {
    const { shadow, ui } = openSingleWithImage({ loading: false, error: '', src: 'blob:viewer-1', resolution: { width: 400, height: 300 } });
    const { stage } = stubSingleGeometry(shadow, { left: 0, top: 0, width: 800, height: 500 });
    const dbl = dblclickEvent();
    stage.dispatchEvent(dbl);
    expect(dbl.defaultPrevented).toBe(true);
    expect(ui.viewerZoom).toEqual({ scale: 1.5, tx: 0, ty: 0 });
    stage.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
    stage.dispatchEvent(touchEvent('touchstart', [[100, 100], [200, 100]]));
    stage.dispatchEvent(touchEvent('touchmove', [[0, 100], [400, 100]]));
    expect(ui.viewerZoom.scale).toBeCloseTo(2.5, 6);
    stage.dispatchEvent(touchEvent('touchend', [], false));
    const wheel = wheelEvent(-5000, { clientX: 500, clientY: 250 });
    stage.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    expect(ui.viewerZoom.scale).toBeCloseTo(2.5, 6);
  });

  it('falls back to the image natural dimensions for the zoom limit when resolution metadata is missing', () => {
    const { shadow, ui } = openSingle();
    const { stage, img } = stubSingleGeometry(shadow, { left: 0, top: 0, width: 800, height: 500 });
    Object.defineProperty(img, 'naturalWidth', { configurable: true, value: 3200 });
    Object.defineProperty(img, 'naturalHeight', { configurable: true, value: 2000 });
    stage.dispatchEvent(wheelEvent(-5000, { clientX: 500, clientY: 250 }));
    expect(ui.viewerZoom.scale).toBeCloseTo(4, 6);
  });

  it('ignores wheel over viewer chrome and stops handling wheel after destroy', () => {
    const { shadow, ui, widget } = openSingle();
    const { stage } = stubSingleGeometry(shadow, { left: 0, top: 0, width: 800, height: 600 });
    for (const selector of ['.ehD-viewer-head', '.ehD-viewer-strip', '.ehD-viewer-foot', '.ehD-viewer-body', '.ehD-viewer-panel']) {
      const target = shadow.querySelector(selector);
      const event = wheelEvent(-100, { clientX: 400, clientY: 300 });
      target.dispatchEvent(event);
      expect(event.defaultPrevented, selector).toBe(false);
    }
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
    stage.dispatchEvent(wheelEvent(-100, { clientX: 400, clientY: 300 }));
    expect(ui.viewerZoom.scale).toBeGreaterThan(1);
    const scaleBefore = ui.viewerZoom.scale;
    widget.destroy();
    const detached = wheelEvent(-100, { clientX: 400, clientY: 300 });
    stage.dispatchEvent(detached);
    expect(detached.defaultPrevented).toBe(false);
    expect(ui.viewerZoom.scale).toBe(scaleBefore);
  });

  it('supports two-finger pinch zoom via touch events up to 5x and double-click reset', () => {
    const { shadow, ui } = openSingle();
    const stage = shadow.querySelector('.ehD-viewer-stage');
    stage.dispatchEvent(touchEvent('touchstart', [[100, 100], [200, 100]]));
    const move = touchEvent('touchmove', [[75, 100], [225, 100]]);
    stage.dispatchEvent(move);
    expect(move.defaultPrevented).toBe(true);
    expect(ui.viewerZoom.scale).toBeCloseTo(1.5, 4);
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-zoom')).toBe('1.5');
    const move2 = touchEvent('touchmove', [[0, 100], [300, 100]]);
    stage.dispatchEvent(move2);
    expect(ui.viewerZoom.scale).toBeCloseTo(3, 4);
    const move3 = touchEvent('touchmove', [[-300, 100], [600, 100]]);
    stage.dispatchEvent(move3);
    expect(ui.viewerZoom.scale).toBe(5);
    stage.dispatchEvent(touchEvent('touchend', [], false));
    stage.dispatchEvent(touchEvent('touchmove', [[0, 100], [50, 100]]));
    expect(ui.viewerZoom.scale).toBe(5);
    stage.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
    stage.dispatchEvent(touchEvent('touchstart', [[100, 100], [200, 100]]));
    stage.dispatchEvent(touchEvent('touchmove', [[90, 100], [210, 100]]));
    expect(ui.viewerZoom.scale).toBeCloseTo(1.2, 4);
    stage.dispatchEvent(touchEvent('touchend', [], false));
    stage.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom).toEqual({ scale: 1.5, tx: 0, ty: 0 });
  });

  it('pans a zoomed image with pointer drag, clamps inside the stage and resets on double-click', () => {
    const { shadow, ui } = openSingle();
    const stage = shadow.querySelector('.ehD-viewer-stage');
    stage.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom).toEqual({ scale: 1.5, tx: 0, ty: 0 });
    stage.dispatchEvent(pointerEvent('pointerdown', 100, 100));
    stage.dispatchEvent(pointerEvent('pointermove', 160, 130));
    stage.dispatchEvent(pointerEvent('pointerup', 160, 130));
    expect(ui.viewerZoom.tx).toBe(60);
    expect(ui.viewerZoom.ty).toBe(30);
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').style.transform).toContain('translate(60px, 30px)');
    stage.dispatchEvent(pointerEvent('pointerdown', 100, 100));
    stage.dispatchEvent(pointerEvent('pointermove', 5000, 5000));
    stage.dispatchEvent(pointerEvent('pointerup', 5000, 5000));
    const stageW = parseFloat(stage.style.width);
    const stageH = parseFloat(stage.style.height);
    expect(stageW).toBe(813.6);
    expect(stageH).toBe(518);
    const maxTx = (stageW * ui.viewerZoom.scale - stageW) / 2;
    expect(ui.viewerZoom.tx).toBeCloseTo(maxTx, 4);
    expect(ui.viewerZoom.ty).toBeCloseTo((stageH * ui.viewerZoom.scale - stageH) / 2, 4);
    stage.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').style.transform).toBe('');
  });

  it('resets zoom on page change and keeps it across refreshes of the same page', () => {
    const { shadow, ui, widget } = openSingle();
    const stage = shadow.querySelector('.ehD-viewer-stage');
    stage.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom.scale).toBe(1.5);
    widget.refresh();
    expect(ui.viewerZoom.scale).toBe(1.5);
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-zoom')).toBe('1.5');
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').style.transform).toContain('scale(1.5)');
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer.page).toBe(2);
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-zoom')).toBe('1');
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').style.transform).toBe('');
  });

  it('has no zoom controls and ignores double-click, wheel and pinch when viewer-zoom is disabled', () => {
    const { shadow, ui } = openSingle({ 'viewer-zoom': false });
    expect(shadow.querySelector('.ehD-viewer-zoom')).toBeNull();
    expect(shadow.querySelector('[data-action="viewer-zoom-toggle"]')).toBeNull();
    expect(shadow.querySelector('[data-action="viewer-zoom-reset"]')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-hint').textContent).toBe('←/→ 翻页 · ↑/↓ 上一个/下一个漫画 · Esc 关闭');
    const stage = shadow.querySelector('.ehD-viewer-stage');
    const dbl = dblclickEvent();
    stage.dispatchEvent(dbl);
    expect(dbl.defaultPrevented).toBe(false);
    expect(ui.viewerZoom).toEqual({ scale: 1, tx: 0, ty: 0 });
    const wheel = wheelEvent(-200);
    stage.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(false);
    expect(ui.viewerZoom.scale).toBe(1);
    stage.dispatchEvent(touchEvent('touchstart', [[100, 100], [200, 100]]));
    stage.dispatchEvent(touchEvent('touchmove', [[50, 100], [250, 100]]));
    expect(ui.viewerZoom.scale).toBe(1);
  });

  it('localizes the viewer title and wheel/double-click zoom hint in English', () => {
    const { shadow, widget, ui } = openSingle();
    setLanguage('en');
    widget.refresh();
    expect(shadow.querySelector('.ehD-viewer').getAttribute('aria-label')).toBe('Image browsing');
    expect(shadow.querySelector('.ehD-viewer-hint').textContent).toBe('←/→ flip pages · ↑/↓ previous/next manga · Esc to close · wheel to zoom · double-click to toggle');
    shadow.querySelector('.ehD-viewer-stage').dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom.scale).toBe(1.5);
    expect(shadow.querySelector('.ehD-viewer-zoom')).toBeNull();
    setLanguage('zh-CN');
  });
});

describe('viewer stage sizing', () => {
  const queue = [makeItem(1, { totalPages: 3, pages: 3 })];
  const spritePages = {
    loading: false,
    error: '',
    pages: [
      { index: 1, name: '001.jpg', thumb: 'https://ehgt.org/w/sprite.webp', sprite: { x: 0, y: 0, w: 200, h: 280 } },
      { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/w/sprite.webp', sprite: { x: 200, y: 0, w: 200, h: 280 } },
      { index: 3, name: '003.jpg', thumb: 'https://ehgt.org/w/sprite.webp', sprite: { x: 400, y: 0, w: 200, h: 280 } },
    ],
  };

  function setViewport(width, height) {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
  }

  function openStageViewer(overrides = {}) {
    const harness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: spritePages },
      splitTotal: 3,
      settings: { 'viewer-zoom': true, ...overrides },
    });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    return harness;
  }

  afterEach(() => {
    setViewport(1024, 768);
  });

  it('sizes the stage to the viewer body inner box without rendering the sprite stage', () => {
    const { shadow, ui, widget } = openStageViewer();
    const stage = shadow.querySelector('.ehD-viewer-stage');
    expect(stage.style.width).toBe('813.6px');
    expect(stage.style.height).toBe('518px');
    expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#1');

    const body = shadow.querySelector('.ehD-viewer-body');
    body.getBoundingClientRect = () => ({ width: 860, height: 612, left: 0, top: 0, right: 860, bottom: 612, x: 0, y: 0 });
    widget.refresh();
    expect(stage.style.width).toBe('752px');
    expect(stage.style.height).toBe('592px');
    expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });

    body.getBoundingClientRect = () => ({ width: 700, height: 500, left: 0, top: 0, right: 700, bottom: 500, x: 0, y: 0 });
    window.dispatchEvent(new Event('resize'));
    expect(stage.style.width).toBe('592px');
    expect(stage.style.height).toBe('480px');
    expect(shadow.querySelector('.ehD-viewer-sprite')).toBeNull();
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
  });

  it('recomputes the stage and clamps zoom pan on window resize without resetting the viewer', () => {
    setViewport(1440, 900);
    const { shadow, ui } = openStageViewer();
    const stage = shadow.querySelector('.ehD-viewer-stage');
    expect(stage.style.width).toBe('1188px');
    expect(stage.style.height).toBe('650px');

    stage.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom.scale).toBe(1.5);
    stage.dispatchEvent(pointerEvent('pointerdown', 100, 100));
    stage.dispatchEvent(pointerEvent('pointermove', 5000, 5000));
    stage.dispatchEvent(pointerEvent('pointerup', 5000, 5000));
    expect(ui.viewerZoom.tx).toBeCloseTo(297, 4);
    expect(ui.viewerZoom.ty).toBeCloseTo(162.5, 4);

    setViewport(1280, 800);
    window.dispatchEvent(new Event('resize'));
    expect(stage.style.width).toBe('1044px');
    expect(stage.style.height).toBe('550px');
    expect(ui.viewerZoom.scale).toBe(1.5);
    expect(ui.viewerZoom.tx).toBeCloseTo(261, 4);
    expect(ui.viewerZoom.ty).toBeCloseTo(137.5, 4);
    expect(shadow.querySelector('.ehD-viewer-zoom-layer').style.transform).toContain('translate(261px, 137.5px) scale(1.5)');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });

    setViewport(390, 844);
    window.dispatchEvent(new Event('resize'));
    expect(stage.style.width).toBe('243px');
    expect(stage.style.height).toBe('614px');
    expect(ui.viewerZoom.tx).toBeCloseTo(60.75, 4);
    expect(ui.viewerZoom.ty).toBeCloseTo(137.5, 4);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
  });
});

describe('viewer continuous reading mode', () => {
  const makePages = (count) => Array.from({ length: count }, (_, i) => ({ index: i + 1, name: `p${i + 1}.jpg`, thumb: `https://ehgt.org/t/${i + 1}.jpg`, url: `https://e-hentai.org/s/p/${i + 1}` }));
  const queue = [makeItem(1, { totalPages: 8, pages: 8 }), makeItem(2, { totalPages: 4, pages: 4 })];
  const defaultFlowImages = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, { loading: false, error: '', src: 'blob:flow-' + (i + 1), mode: 'resample', fallback: false }]));

  function openFlow(overrides = {}) {
    const pagesByKey = overrides.pagesByKey || {
      [queue[0].id]: { loading: false, error: '', pages: makePages(8) },
      [queue[1].id]: { loading: false, error: '', pages: makePages(4) },
    };
    const harness = createHarness({
      queue,
      pagesByKey,
      splitTotal: 8,
      settings: { 'viewer-reading': 'continuous', 'viewer-zoom': true, ...(overrides.settings || {}) },
      viewerImageMode: overrides.viewerImageMode || 'resample',
      viewerFlowImages: overrides.viewerFlowImages !== undefined ? overrides.viewerFlowImages : defaultFlowImages,
    });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: overrides.page || 1, detailKey: queue[0].id });
    return harness;
  }

  it('renders a scrollable flow of sized page placeholders instead of the single-page stage', () => {
    const { shadow, ui } = openFlow();
    const root = shadow.querySelector('.ehD-viewer');
    expect(root.getAttribute('data-reading')).toBe('continuous');
    expect(shadow.querySelector('.ehD-viewer-flow')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-stage')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-nav')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-zoom')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-flow').getAttribute('data-zoom')).toBe('1');
    const pages = flowPagesOf(shadow);
    expect(pages.length).toBe(8);
    expect(pages.map((node) => node.getAttribute('data-flow-page'))).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
    expect(pages[0].getAttribute('style')).toContain('aspect-ratio');
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 8 页');
    expect(shadow.querySelector('.ehD-viewer-strip-page.is-current').dataset.page).toBe('1');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    expect(ui.viewerFlowRange).toEqual({ start: 1, end: 2 });
    const mounted = pages.filter((node) => node.classList.contains('is-mounted'));
    expect(mounted.map((node) => node.getAttribute('data-flow-page'))).toEqual(['1', '2']);
    expect(mounted[0].querySelector('img.ehD-viewer-flow-img').getAttribute('src')).toBe('blob:flow-1');
    expect(pages[2].querySelector('img')).toBeNull();
    expect(pages[2].querySelector('.ehD-viewer-flow-placeholder').textContent).toBe('#3');
  });

  it('uses sprite metadata for placeholder aspect ratios without rendering sprite crops or sheet thumbnails', () => {
    const sheet = 'https://hath.example/c2/key0/sheet-0.webp';
    const pages = Array.from({ length: 6 }, (_, i) => ({ index: i + 1, name: `p${i + 1}.jpg`, thumb: sheet, sprite: { x: i * 200, y: 0, w: 200, h: 283 } }));
    const { shadow } = openFlow({ pagesByKey: { [queue[0].id]: { loading: false, error: '', pages }, [queue[1].id]: { loading: false, error: '', pages: pages.slice(0, 4) } } });
    const nodes = flowPagesOf(shadow);
    expect(nodes.length).toBe(8);
    expect(nodes[0].getAttribute('style')).toContain('aspect-ratio:200 / 283');
    expect(nodes[0].querySelector('.ehD-viewer-flow-sprite')).toBeNull();
    expect(nodes[1].querySelector('.ehD-viewer-flow-sprite')).toBeNull();
    expect(nodes[0].querySelector('img.ehD-viewer-flow-img').getAttribute('src')).toBe('blob:flow-1');
    expect(nodes[0].querySelector('img[src="' + sheet + '"]')).toBeNull();
    expect(nodes[4].querySelector('img')).toBeNull();
    expect(nodes[4].classList.contains('is-mounted')).toBe(false);
  });

  it('shows per-page loading, loaded and error states from flowImages in resample/full modes', () => {
    const flowImages = {
      1: { loading: false, error: '', src: 'blob:flow-1', mode: 'full', fallback: true },
      2: { loading: true, error: '', src: '', mode: 'full', fallback: false },
      3: { loading: false, error: '网络错误', src: '', mode: 'full', fallback: false },
    };
    const { shadow, fullImageRetries } = openFlow({ page: 2, viewerImageMode: 'full', viewerFlowImages: flowImages });
    const nodes = flowPagesOf(shadow);
    expect(nodes[0].querySelector('img.ehD-viewer-flow-img').getAttribute('src')).toBe('blob:flow-1');
    expect(nodes[0].querySelector('.ehD-viewer-fallback-badge')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-flow .ehD-viewer-fallback-badge')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-fallback-badge')).toBeNull();
    expect(nodes[1].querySelector('.ehD-viewer-full-pill').textContent).toContain('正在加载原图');
    expect(nodes[2].querySelector('.ehD-split-error').textContent).toBe('原图加载失败：网络错误');
    const retry = nodes[2].querySelector('[data-action="viewer-full-retry"]');
    expect(retry.getAttribute('data-page')).toBe('3');
    click(shadow, '.ehD-viewer-flow-page[data-flow-page="3"] [data-action="viewer-full-retry"]');
    expect(fullImageRetries).toEqual([3]);
  });

  it('shows the fallback badge in the top bar after the name for the current flow page only', () => {
    const flowImages = {
      1: { loading: false, error: '', src: 'blob:flow-1', mode: 'full', fallback: true },
      2: { loading: false, error: '', src: 'blob:flow-2', mode: 'full', fallback: false },
    };
    const { shadow, ui } = openFlow({ page: 1, viewerImageMode: 'full', viewerFlowImages: flowImages });
    const badge = shadow.querySelector('.ehD-viewer-fallback-badge');
    expect(badge).not.toBeNull();
    expect(badge.textContent).toBe('已回退为缩放图');
    expect(badge.parentElement.classList.contains('ehD-viewer-sub')).toBe(true);
    expect(badge.previousElementSibling).toBe(shadow.querySelector('.ehD-viewer-name'));
    expect(shadow.querySelector('.ehD-viewer-flow .ehD-viewer-fallback-badge')).toBeNull();
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer.page).toBe(2);
    expect(shadow.querySelector('.ehD-viewer-fallback-badge')).toBeNull();
  });

  it('shows the current flow page resolution in the top bar and updates it when switching pages', () => {
    const flowImages = {
      1: { loading: false, error: '', src: 'blob:flow-1', mode: 'resample', fallback: false, resolution: { width: 1017, height: 1430 } },
      2: { loading: false, error: '', src: 'blob:flow-2', mode: 'resample', fallback: true, resolution: { width: 800, height: 1200 } },
    };
    const { shadow, ui } = openFlow({ page: 1, viewerImageMode: 'resample', viewerFlowImages: flowImages });
    let sub = shadow.querySelector('.ehD-viewer-sub');
    expect(sub.children.length).toBe(3);
    expect(sub.children[2].classList.contains('ehD-viewer-resolution')).toBe(true);
    expect(sub.children[2].textContent).toBe('1017 x 1430');
    expect(shadow.querySelector('.ehD-viewer-flow .ehD-viewer-resolution')).toBeNull();
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer.page).toBe(2);
    sub = shadow.querySelector('.ehD-viewer-sub');
    expect(sub.children.length).toBe(4);
    expect(sub.children[2].classList.contains('ehD-viewer-resolution')).toBe(true);
    expect(sub.children[2].textContent).toBe('800 x 1200');
    expect(sub.children[3].classList.contains('ehD-viewer-fallback-badge')).toBe(true);
  });

  it('tracks the current page on scroll, keeps only nearby pages mounted and syncs the header and filmstrip', () => {
    const { shadow, ui } = openFlow();
    const { flow, pages } = stubFlowGeometry(shadow);
    expect(ui.viewerFlowRange).toEqual({ start: 1, end: 2 });
    scrollFlow(shadow, 2000);
    vi.advanceTimersByTime(50);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 3 });
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 3 / 8 页');
    expect(shadow.querySelector('.ehD-viewer-strip-page.is-current').dataset.page).toBe('3');
    expect(ui.viewerFlowRange).toEqual({ start: 2, end: 4 });
    const mounted = flowPagesOf(shadow).filter((node) => node.classList.contains('is-mounted')).map((node) => node.getAttribute('data-flow-page'));
    expect(mounted).toEqual(['2', '3', '4']);
    expect(pages[0].classList.contains('is-mounted')).toBe(false);
    expect(pages[0].querySelector('img')).toBeNull();
    expect(flow.scrollTop).toBe(2000);
    scrollFlow(shadow, 7000);
    vi.advanceTimersByTime(50);
    expect(ui.viewer.page).toBe(8);
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 8 / 8 页');
    const lastMounted = flowPagesOf(shadow).filter((node) => node.classList.contains('is-mounted')).map((node) => node.getAttribute('data-flow-page'));
    expect(lastMounted).toEqual(['7', '8']);
  });

  it('scrolls to prev/next pages with keyboard and footer buttons and switches galleries at boundaries', () => {
    const { shadow, ui } = openFlow();
    const { flow } = stubFlowGeometry(shadow);
    const press = (key) => shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    press('ArrowRight');
    expect(ui.viewer.page).toBe(2);
    expect(flow.scrollTop).toBe(1000);
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 2 / 8 页');
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(ui.viewer.page).toBe(3);
    expect(flow.scrollTop).toBe(2000);
    click(shadow, '.ehD-viewer-step[data-action="viewer-prev"]');
    expect(ui.viewer.page).toBe(2);
    expect(flow.scrollTop).toBe(1000);
    press('ArrowLeft');
    expect(ui.viewer.page).toBe(1);
    expect(flow.scrollTop).toBe(0);
    press('ArrowLeft');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    press('ArrowDown');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 2');
    expect(flowPagesOf(shadow).length).toBe(4);
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 4 页');
    press('ArrowUp');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    for (let i = 0; i < 7; i++) press('ArrowRight');
    expect(ui.viewer.page).toBe(8);
    expect(shadow.querySelector('.ehD-viewer-step[data-action="viewer-next"]').textContent).toContain('下一个画廊');
    press('ArrowRight');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
  });

  it('jumps to a page when a filmstrip thumbnail is clicked', () => {
    const { shadow, ui } = openFlow();
    const { flow } = stubFlowGeometry(shadow);
    click(shadow, '.ehD-viewer-strip-page[data-page="5"]');
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 5 });
    expect(flow.scrollTop).toBe(4000);
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 5 / 8 页');
    expect(shadow.querySelector('.ehD-viewer-strip-page.is-current').dataset.page).toBe('5');
  });

  it('toggles the flow between 100% and 150% on double-click and leaves plain wheel scrolling untouched', () => {
    const { shadow, ui } = openFlow();
    const { flow } = stubFlowGeometry(shadow);
    const root = shadow.querySelector('.ehD-viewer');
    expect(root.getAttribute('data-zoom')).toBe('1');
    expect(flow.getAttribute('data-zoom')).toBe('1');
    expect(flow.style.getPropertyValue('--ehd-viewer-zoom')).toBe('1');
    expect(shadow.querySelector('.ehD-viewer-zoom')).toBeNull();
    expect(shadow.querySelector('[data-action="viewer-zoom-toggle"]')).toBeNull();
    shadow.querySelector('.ehD-viewer-flow-page').dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom.scale).toBe(1.5);
    expect(root.getAttribute('data-zoom')).toBe('1.5');
    expect(flow.getAttribute('data-zoom')).toBe('1.5');
    expect(flow.style.getPropertyValue('--ehd-viewer-zoom')).toBe('1.5');
    const plain = wheelEvent(-120);
    flow.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    expect(ui.viewerZoom.scale).toBe(1.5);
    flow.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom.scale).toBe(1);
    expect(flow.style.getPropertyValue('--ehd-viewer-zoom')).toBe('1');
    flow.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom.scale).toBe(1.5);
    const pinchStart = touchEvent('touchstart', [[100, 100], [200, 100]]);
    flow.dispatchEvent(pinchStart);
    const pinchMove = touchEvent('touchmove', [[50, 100], [250, 100]]);
    flow.dispatchEvent(pinchMove);
    expect(pinchMove.defaultPrevented).toBe(true);
    expect(ui.viewerZoom.scale).toBeCloseTo(3, 4);
    flow.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom.scale).toBe(1);
    expect(flow.style.getPropertyValue('--ehd-viewer-zoom')).toBe('1');
    expect(root.getAttribute('data-zoom')).toBe('1');
  });

  it('zooms the flow around the pointer with Ctrl or Meta + wheel while plain wheel still scrolls', () => {
    const { shadow, ui } = openFlow();
    const { flow, pages } = stubFlowZoomGeometry(shadow);
    const plain = wheelEvent(-120, { clientX: 200, clientY: 300 });
    pages[0].dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    expect(ui.viewerZoom.scale).toBe(1);
    const ctrl = wheelEvent(-100, { clientX: 200, clientY: 300, ctrlKey: true });
    pages[0].dispatchEvent(ctrl);
    expect(ctrl.defaultPrevented).toBe(true);
    const factor = Math.exp(0.15);
    expect(ui.viewerZoom.scale).toBeCloseTo(factor, 6);
    expect(parseFloat(flow.style.getPropertyValue('--ehd-viewer-zoom'))).toBeCloseTo(factor, 6);
    expect(flow.scrollTop).toBeCloseTo(0.3 * 1000 * factor - 300, 4);
    expect(flow.scrollLeft).toBeCloseTo((1 / 3) * 600 * factor - 200, 4);
    const beforeTop = flow.scrollTop;
    const beforeLeft = flow.scrollLeft;
    const plainZoomed = wheelEvent(-120, { clientX: 200, clientY: 300 });
    pages[0].dispatchEvent(plainZoomed);
    expect(plainZoomed.defaultPrevented).toBe(false);
    expect(ui.viewerZoom.scale).toBeCloseTo(factor, 6);
    expect(flow.scrollTop).toBe(beforeTop);
    expect(flow.scrollLeft).toBe(beforeLeft);
    const meta = wheelEvent(10000, { clientX: 200, clientY: 300, metaKey: true });
    pages[0].dispatchEvent(meta);
    expect(meta.defaultPrevented).toBe(true);
    expect(ui.viewerZoom.scale).toBe(1);
    expect(flow.scrollTop).toBeCloseTo(0, 4);
    expect(flow.scrollLeft).toBeCloseTo(0, 4);
  });

  it('caps continuous-mode wheel, double-click and pinch zoom at the 250% floor when the image resolution ratio is lower', () => {
    const flowImages = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, { loading: false, error: '', src: 'blob:flow-' + (i + 1), mode: 'resample', fallback: false, resolution: { width: 1200, height: 2000 } }]));
    const { shadow, ui } = openFlow({ viewerFlowImages: flowImages });
    const { flow, pages } = stubFlowZoomGeometry(shadow);
    const wheelIn = wheelEvent(-10000, { clientX: 300, clientY: 300, ctrlKey: true });
    pages[0].dispatchEvent(wheelIn);
    expect(wheelIn.defaultPrevented).toBe(true);
    expect(ui.viewerZoom.scale).toBeCloseTo(2.5, 6);
    expect(flow.style.getPropertyValue('--ehd-viewer-zoom')).toBe('2.5');
    const beforeTop = flow.scrollTop;
    const beforeLeft = flow.scrollLeft;
    const wheelAgain = wheelEvent(-100, { clientX: 300, clientY: 300, ctrlKey: true });
    pages[0].dispatchEvent(wheelAgain);
    expect(wheelAgain.defaultPrevented).toBe(true);
    expect(ui.viewerZoom.scale).toBeCloseTo(2.5, 6);
    expect(flow.scrollTop).toBe(beforeTop);
    expect(flow.scrollLeft).toBe(beforeLeft);
    flow.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom.scale).toBe(1);
    flow.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom.scale).toBeCloseTo(1.5, 6);
    flow.dispatchEvent(touchEvent('touchstart', [[100, 100], [200, 100]]));
    const pinchMove = touchEvent('touchmove', [[0, 100], [300, 100]]);
    flow.dispatchEvent(pinchMove);
    expect(pinchMove.defaultPrevented).toBe(true);
    expect(ui.viewerZoom.scale).toBeCloseTo(2.5, 6);
    flow.dispatchEvent(touchEvent('touchend', [], false));
  });

  it('caps continuous-mode zoom at the image resolution ratio above 250% and at 5x overall', () => {
    const highImages = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, { loading: false, error: '', src: 'blob:flow-' + (i + 1), mode: 'resample', fallback: false, resolution: { width: 2400, height: 4000 } }]));
    const high = openFlow({ viewerFlowImages: highImages });
    const highGeometry = stubFlowZoomGeometry(high.shadow);
    highGeometry.flow.dispatchEvent(wheelEvent(-10000, { clientX: 300, clientY: 300, ctrlKey: true }));
    expect(high.ui.viewerZoom.scale).toBeCloseTo(4, 6);
    high.widget.destroy();
    const hugeImages = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, { loading: false, error: '', src: 'blob:flow-' + (i + 1), mode: 'resample', fallback: false, resolution: { width: 6000, height: 10000 } }]));
    const huge = openFlow({ viewerFlowImages: hugeImages });
    const hugeGeometry = stubFlowZoomGeometry(huge.shadow);
    hugeGeometry.flow.dispatchEvent(wheelEvent(-100000, { clientX: 300, clientY: 300, ctrlKey: true }));
    expect(huge.ui.viewerZoom.scale).toBe(5);
    huge.widget.destroy();
  });

  it('applies the 250% zoom floor in continuous mode when the image resolution ratio is lower', () => {
    const lowImages = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, { loading: false, error: '', src: 'blob:flow-' + (i + 1), mode: 'resample', fallback: false, resolution: { width: 720, height: 1200 } }]));
    const low = openFlow({ viewerFlowImages: lowImages });
    const lowGeometry = stubFlowZoomGeometry(low.shadow);
    lowGeometry.flow.dispatchEvent(dblclickEvent());
    expect(low.ui.viewerZoom.scale).toBeCloseTo(1.5, 6);
    lowGeometry.flow.dispatchEvent(dblclickEvent());
    expect(low.ui.viewerZoom.scale).toBe(1);
    lowGeometry.flow.dispatchEvent(wheelEvent(-10000, { clientX: 300, clientY: 300, ctrlKey: true }));
    expect(low.ui.viewerZoom.scale).toBeCloseTo(2.5, 6);
    low.widget.destroy();
    const sameImages = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, { loading: false, error: '', src: 'blob:flow-' + (i + 1), mode: 'resample', fallback: false, resolution: { width: 300, height: 500 } }]));
    const same = openFlow({ viewerFlowImages: sameImages });
    const { flow } = stubFlowZoomGeometry(same.shadow);
    const dbl = dblclickEvent();
    flow.dispatchEvent(dbl);
    expect(dbl.defaultPrevented).toBe(true);
    expect(same.ui.viewerZoom.scale).toBeCloseTo(1.5, 6);
    const ctrl = wheelEvent(-5000, { clientX: 200, clientY: 300, ctrlKey: true });
    flow.dispatchEvent(ctrl);
    expect(ctrl.defaultPrevented).toBe(true);
    expect(same.ui.viewerZoom.scale).toBeCloseTo(2.5, 6);
    same.widget.destroy();
  });

  it('keeps flow zoom across scroll page changes but resets it when switching galleries', () => {
    const { shadow, ui } = openFlow();
    const { flow } = stubFlowGeometry(shadow);
    flow.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom.scale).toBe(1.5);
    scrollFlow(shadow, 2000);
    vi.advanceTimersByTime(50);
    expect(ui.viewer.page).toBe(3);
    expect(ui.viewerZoom.scale).toBe(1.5);
    expect(flow.style.getPropertyValue('--ehd-viewer-zoom')).toBe('1.5');
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(ui.viewer.id).toBe(queue[1].id);
    expect(ui.viewerZoom.scale).toBe(1);
    expect(shadow.querySelector('.ehD-viewer-flow').style.getPropertyValue('--ehd-viewer-zoom')).toBe('1');
  });

  it('switches between single-page and continuous reading when the setting changes while open', () => {
    const harness = createHarness({ queue, pagesByKey: { [queue[0].id]: { loading: false, error: '', pages: makePages(8) } }, splitTotal: 8, settings: { 'viewer-zoom': true } });
    const { widget, shadow, ui } = harness;
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 3, detailKey: queue[0].id });
    expect(shadow.querySelector('.ehD-viewer-stage')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-flow')).toBeNull();
    widget.syncSettings(normalizeSetting({ 'viewer-reading': 'continuous', 'viewer-zoom': true }));
    widget.refresh();
    expect(shadow.querySelector('.ehD-viewer-flow')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-stage')).toBeNull();
    expect(ui.viewer.page).toBe(3);
    expect(flowPagesOf(shadow).length).toBe(8);
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 3 / 8 页');
    widget.syncSettings(normalizeSetting({ 'viewer-reading': 'single', 'viewer-zoom': true }));
    widget.refresh();
    expect(shadow.querySelector('.ehD-viewer-stage')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-flow')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-zoom')).toBe('1');
  });

  it('has no zoom controls and ignores double-click and wheel when viewer-zoom is disabled in continuous mode', () => {
    const { shadow, ui } = openFlow({ settings: { 'viewer-zoom': false } });
    const { flow } = stubFlowGeometry(shadow);
    expect(shadow.querySelector('.ehD-viewer-zoom')).toBeNull();
    expect(shadow.querySelector('[data-action="viewer-zoom-toggle"]')).toBeNull();
    const dbl = dblclickEvent();
    flow.dispatchEvent(dbl);
    expect(dbl.defaultPrevented).toBe(false);
    expect(ui.viewerZoom.scale).toBe(1);
    const plain = wheelEvent(-120);
    flow.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    const ctrl = wheelEvent(-120, { ctrlKey: true });
    flow.dispatchEvent(ctrl);
    expect(ctrl.defaultPrevented).toBe(false);
    expect(ui.viewerZoom.scale).toBe(1);
  });
});

describe('viewer swipe gestures', () => {
  const makePages = (count) => Array.from({ length: count }, (_, i) => ({ index: i + 1, name: 'p' + (i + 1) + '.jpg', thumb: 'https://ehgt.org/t/' + (i + 1) + '.jpg', url: 'https://e-hentai.org/s/p/' + (i + 1) }));
  const queue = [makeItem(1, { totalPages: 3, pages: 3 }), makeItem(2, { totalPages: 2, pages: 2 })];
  const pagesByKey = {
    [queue[0].id]: { loading: false, error: '', pages: makePages(3) },
    [queue[1].id]: { loading: false, error: '', pages: makePages(2) },
  };

  function openSingle(overrides = {}) {
    const harness = createHarness({
      queue,
      pagesByKey,
      splitTotal: 3,
      settings: { 'viewer-zoom': true, ...(overrides.settings || {}) },
      viewerImageMode: overrides.viewerImageMode || 'resample',
      viewerFlowImages: overrides.viewerFlowImages || null,
    });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: overrides.page || 1, detailKey: queue[0].id });
    return harness;
  }

  function swipePointer(target, x1, y1, x2, y2) {
    target.dispatchEvent(pointerEvent('pointerdown', x1, y1));
    target.dispatchEvent(pointerEvent('pointermove', x2, y2));
    target.dispatchEvent(pointerEvent('pointerup', x2, y2));
  }

  function swipeTouch(target, x1, y1, x2, y2) {
    target.dispatchEvent(touchEvent('touchstart', [[x1, y1]]));
    target.dispatchEvent(touchEvent('touchmove', [[x2, y2]]));
    target.dispatchEvent(touchEvent('touchend', []));
  }

  function touchPointerEvent(type, x, y) {
    const ev = pointerEvent(type, x, y);
    Object.defineProperty(ev, 'pointerType', { configurable: true, value: 'touch' });
    return ev;
  }

  it('maps swipe deltas to page flips and gallery switches with a distance threshold', () => {
    expect(resolveViewerSwipe(-120, 0)).toBe('next');
    expect(resolveViewerSwipe(120, 0)).toBe('prev');
    expect(resolveViewerSwipe(0, -120)).toBe('nextGallery');
    expect(resolveViewerSwipe(0, 120)).toBe('prevGallery');
    expect(resolveViewerSwipe(-47, 0)).toBeNull();
    expect(resolveViewerSwipe(47, 0)).toBeNull();
    expect(resolveViewerSwipe(0, 47)).toBeNull();
    expect(resolveViewerSwipe(-48, 0)).toBe('next');
    expect(resolveViewerSwipe(0, -48)).toBe('nextGallery');
    expect(resolveViewerSwipe(-100, 40)).toBe('next');
    expect(resolveViewerSwipe(-40, 100)).toBe('prevGallery');
    expect(resolveViewerSwipe(0, 0)).toBeNull();
  });

  it('flips pages with pointer drags left/right and switches galleries with pointer drags up/down', () => {
    const { shadow, ui } = openSingle();
    swipePointer(shadow.querySelector('.ehD-viewer-stage'), 300, 200, 180, 200);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 2 });
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 2 / 3 页');
    swipePointer(shadow.querySelector('.ehD-viewer-stage'), 180, 200, 300, 200);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    swipePointer(shadow.querySelector('.ehD-viewer-stage'), 300, 300, 300, 180);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 2');
    swipePointer(shadow.querySelector('.ehD-viewer-stage'), 300, 180, 300, 300);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
  });

  it('ignores pointer drags below the threshold and drags starting outside the stage', () => {
    const { shadow, ui } = openSingle();
    const stage = shadow.querySelector('.ehD-viewer-stage');
    swipePointer(stage, 300, 200, 270, 200);
    expect(ui.viewer.page).toBe(1);
    swipePointer(stage, 300, 200, 270, 250);
    expect(ui.viewer.page).toBe(1);
    const nav = shadow.querySelector('.ehD-viewer-nav--next');
    nav.dispatchEvent(pointerEvent('pointerdown', 300, 200));
    nav.dispatchEvent(pointerEvent('pointermove', 180, 200));
    nav.dispatchEvent(pointerEvent('pointerup', 180, 200));
    expect(ui.viewer.page).toBe(1);
  });

  it('flips pages and switches galleries with single-finger touch swipes and prevents scrolling past the slop', () => {
    const { shadow, ui } = openSingle();
    let stage = shadow.querySelector('.ehD-viewer-stage');
    stage.dispatchEvent(touchEvent('touchstart', [[300, 200]]));
    const move = touchEvent('touchmove', [[180, 200]]);
    stage.dispatchEvent(move);
    expect(move.defaultPrevented).toBe(true);
    stage.dispatchEvent(touchEvent('touchend', []));
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 2 });
    swipeTouch(shadow.querySelector('.ehD-viewer-stage'), 180, 200, 300, 200);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    swipeTouch(shadow.querySelector('.ehD-viewer-stage'), 300, 300, 300, 180);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[1].id, page: 1 });
    swipeTouch(shadow.querySelector('.ehD-viewer-stage'), 300, 180, 300, 300);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    stage = shadow.querySelector('.ehD-viewer-stage');
    stage.dispatchEvent(touchEvent('touchstart', [[300, 200]]));
    const smallMove = touchEvent('touchmove', [[295, 200]]);
    stage.dispatchEvent(smallMove);
    expect(smallMove.defaultPrevented).toBe(false);
    stage.dispatchEvent(touchEvent('touchend', []));
    expect(ui.viewer.page).toBe(1);
  });

  it('keeps single-finger pointer drag as pan when zoomed and does not flip pages or galleries', () => {
    const { shadow, ui } = openSingle();
    const stage = shadow.querySelector('.ehD-viewer-stage');
    stage.dispatchEvent(dblclickEvent());
    expect(ui.viewerZoom.scale).toBe(1.5);
    swipePointer(stage, 300, 200, 240, 200);
    expect(ui.viewerZoom.tx).toBe(-60);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    swipePointer(stage, 300, 200, 300, 140);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    swipeTouch(stage, 300, 200, 180, 200);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
  });

  it('still swipes pages when viewer-zoom is disabled', () => {
    const { shadow, ui } = openSingle({ settings: { 'viewer-zoom': false } });
    swipeTouch(shadow.querySelector('.ehD-viewer-stage'), 300, 200, 180, 200);
    expect(ui.viewer.page).toBe(2);
    swipePointer(shadow.querySelector('.ehD-viewer-stage'), 180, 200, 300, 200);
    expect(ui.viewer.page).toBe(1);
    expect(ui.viewerZoom.scale).toBe(1);
  });

  it('handles touch pointer events only through touch gestures', () => {
    const { shadow, ui } = openSingle();
    const stage = shadow.querySelector('.ehD-viewer-stage');
    stage.dispatchEvent(touchPointerEvent('pointerdown', 300, 200));
    stage.dispatchEvent(touchPointerEvent('pointermove', 180, 200));
    stage.dispatchEvent(touchPointerEvent('pointerup', 180, 200));
    expect(ui.viewer.page).toBe(1);
    swipeTouch(stage, 300, 200, 180, 200);
    expect(ui.viewer.page).toBe(2);
  });

  it('does not attach swipe gestures in continuous reading mode', () => {
    const harness = createHarness({
      queue,
      pagesByKey,
      splitTotal: 3,
      settings: { 'viewer-reading': 'continuous', 'viewer-zoom': true },
    });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    const { shadow, ui } = harness;
    const flow = shadow.querySelector('.ehD-viewer-flow');
    flow.dispatchEvent(pointerEvent('pointerdown', 300, 200));
    flow.dispatchEvent(pointerEvent('pointermove', 180, 200));
    flow.dispatchEvent(pointerEvent('pointerup', 180, 200));
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    swipeTouch(flow, 300, 200, 180, 200);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
    swipeTouch(flow, 300, 300, 300, 180);
    expect(ui.viewer).toEqual({ source: 'queue', id: queue[0].id, page: 1 });
  });
});

describe('viewer immersive mode and reading toggle', () => {
  const makePages = (count) => Array.from({ length: count }, (_, i) => ({ index: i + 1, name: 'p' + (i + 1) + '.jpg', thumb: 'https://ehgt.org/t/' + (i + 1) + '.jpg', url: 'https://e-hentai.org/s/p/' + (i + 1) }));
  const queue = [makeItem(1, { totalPages: 3, pages: 3 }), makeItem(2, { totalPages: 2, pages: 2 })];
  const pagesByKey = {
    [queue[0].id]: { loading: false, error: '', pages: makePages(3) },
    [queue[1].id]: { loading: false, error: '', pages: makePages(2) },
  };

  function openSingle(settings = {}) {
    const harness = createHarness({ queue, pagesByKey, splitTotal: 3, settings });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    return harness;
  }

  it('toggles immersive mode from the header and exits with the floating button', () => {
    const { shadow, ui } = openSingle();
    const root = shadow.querySelector('.ehD-viewer');
    expect(root.getAttribute('data-immersive')).toBe('false');
    expect(root.classList.contains('ehD-viewer--immersive')).toBe(false);
    expect(shadow.querySelector('.ehD-viewer-head')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-strip')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-foot')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-immersive-exit')).toBeNull();
    click(shadow, '.ehD-viewer-actions [data-action="toggle-viewer-immersive"]');
    expect(ui.viewerImmersive).toBe(true);
    const immersiveRoot = shadow.querySelector('.ehD-viewer');
    expect(immersiveRoot.getAttribute('data-immersive')).toBe('true');
    expect(immersiveRoot.classList.contains('ehD-viewer--immersive')).toBe(true);
    expect(shadow.querySelector('.ehD-viewer-head')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-strip')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-foot')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-actions [data-action="toggle-viewer-immersive"]').getAttribute('aria-pressed')).toBe('true');
    const exit = shadow.querySelector('.ehD-viewer-immersive-exit');
    expect(exit).not.toBeNull();
    expect(exit.textContent).toContain('退出沉浸');
    expect(exit.getAttribute('data-action')).toBe('toggle-viewer-immersive');
    expect(exit.getAttribute('aria-label')).toBe('退出沉浸');
    click(shadow, '.ehD-viewer-immersive-exit');
    expect(ui.viewerImmersive).toBe(false);
    expect(shadow.querySelector('.ehD-viewer-immersive-exit')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer').classList.contains('ehD-viewer--immersive')).toBe(false);
  });

  it('exits immersive mode on Escape before closing the viewer and resets on close/reopen', () => {
    const { shadow, ui, widget } = openSingle();
    click(shadow, '.ehD-viewer-actions [data-action="toggle-viewer-immersive"]');
    expect(ui.viewerImmersive).toBe(true);
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    shadow.querySelector('.ehD-viewer').dispatchEvent(esc);
    expect(esc.defaultPrevented).toBe(true);
    expect(ui.viewerImmersive).toBe(false);
    expect(ui.viewer).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-immersive-exit')).toBeNull();
    click(shadow, '.ehD-viewer-actions [data-action="toggle-viewer-immersive"]');
    expect(ui.viewerImmersive).toBe(true);
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(ui.viewerImmersive).toBe(false);
    expect(ui.viewer).not.toBeNull();
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(ui.viewer).toBeNull();
    expect(ui.viewerImmersive).toBe(false);
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(shadow.querySelector('.ehD-viewer').classList.contains('ehD-viewer--immersive')).toBe(false);
    click(shadow, '.ehD-viewer-actions [data-action="toggle-viewer-immersive"]');
    click(shadow, '.ehD-viewer-close');
    expect(ui.viewer).toBeNull();
    expect(ui.viewerImmersive).toBe(false);
  });

  it('toggles between single-page and continuous reading from the top bar and saves viewer-reading', () => {
    const { shadow, ui, widget, savedSettings } = openSingle();
    const button = shadow.querySelector('.ehD-viewer-actions [data-action="toggle-viewer-reading"]');
    expect(button).not.toBeNull();
    expect(button.getAttribute('data-reading')).toBe('single');
    expect(button.querySelector('.ehD-viewer-mode-label').textContent).toBe('单页模式');
    expect(button.getAttribute('aria-label')).toBe('阅读模式：单页模式 (点击切换为连续模式)');
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-reading')).toBe('single');
    expect(shadow.querySelector('.ehD-viewer-stage')).not.toBeNull();
    click(shadow, '[data-action="toggle-viewer-reading"]');
    expect(savedSettings[savedSettings.length - 1]['viewer-reading']).toBe('continuous');
    expect(ui.settingsSaved['viewer-reading']).toBe('continuous');
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-reading')).toBe('continuous');
    expect(shadow.querySelector('.ehD-viewer-flow')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-stage')).toBeNull();
    const flowButton = shadow.querySelector('.ehD-viewer-actions [data-action="toggle-viewer-reading"]');
    expect(flowButton.getAttribute('data-reading')).toBe('continuous');
    expect(flowButton.querySelector('.ehD-viewer-mode-label').textContent).toBe('连续模式');
    expect(flowButton.getAttribute('aria-label')).toBe('阅读模式：连续模式 (点击切换为单页模式)');
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(ui.viewer).toBeNull();
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    click(shadow, '[data-action="settings-tab"][data-subtab="viewer"]');
    expect(shadow.querySelector('[data-action="set-viewer-reading"][data-value="continuous"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-viewer-reading"][data-value="single"]').getAttribute('aria-checked')).toBe('false');
    widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-reading')).toBe('continuous');
    click(shadow, '[data-action="toggle-viewer-reading"]');
    expect(savedSettings[savedSettings.length - 1]['viewer-reading']).toBe('single');
    expect(ui.settingsSaved['viewer-reading']).toBe('single');
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-reading')).toBe('single');
    expect(shadow.querySelector('.ehD-viewer-stage')).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-flow')).toBeNull();
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(ui.viewer).toBeNull();
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    click(shadow, '[data-action="settings-tab"][data-subtab="viewer"]');
    expect(shadow.querySelector('[data-action="set-viewer-reading"][data-value="single"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-viewer-reading"][data-value="continuous"]').getAttribute('aria-checked')).toBe('false');
  });
});

describe('viewer Home/End navigation', () => {
  const queue = [makeItem(1, { totalPages: 15, pages: 15 })];
  const pages = { loading: false, error: '', pages: Array.from({ length: 15 }, (_, i) => ({ index: i + 1, name: (i + 1) + '.jpg', thumb: 'https://ehgt.org/t/' + (i + 1) + '.jpg' })) };

  function openSingle(settings = {}) {
    const harness = createHarness({ queue, pagesByKey: { [queue[0].id]: pages }, splitTotal: 15, settings });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 2, detailKey: queue[0].id });
    return harness;
  }

  it('jumps to the first and last page with Home/End in single-page mode', () => {
    const { shadow, ui } = openSingle();
    expect(ui.viewer.page).toBe(2);
    const endEvent = new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true });
    shadow.querySelector('.ehD-viewer').dispatchEvent(endEvent);
    expect(endEvent.defaultPrevented).toBe(true);
    expect(ui.viewer.page).toBe(15);
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 15 / 15 页');
    const homeEvent = new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true });
    shadow.querySelector('.ehD-viewer').dispatchEvent(homeEvent);
    expect(homeEvent.defaultPrevented).toBe(true);
    expect(ui.viewer.page).toBe(1);
    expect(shadow.querySelector('.ehD-viewer-page').textContent).toBe('第 1 / 15 页');
  });

  it('leaves Home/End to the flow in continuous mode and to the panel list when it has focus', () => {
    const flowHarness = openSingle({ 'viewer-reading': 'continuous' });
    const flowEnd = new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true });
    flowHarness.shadow.querySelector('.ehD-viewer-flow').dispatchEvent(flowEnd);
    expect(flowEnd.defaultPrevented).toBe(false);
    expect(flowHarness.ui.viewer.page).toBe(2);
    const flowHome = new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true });
    flowHarness.shadow.querySelector('.ehD-viewer-flow').dispatchEvent(flowHome);
    expect(flowHome.defaultPrevented).toBe(false);
    expect(flowHarness.ui.viewer.page).toBe(2);

    const { shadow, ui } = openSingle();
    const panel = shadow.querySelector('.ehD-panel');
    const panelHome = new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true });
    panel.dispatchEvent(panelHome);
    expect(panelHome.defaultPrevented).toBe(false);
    expect(ui.viewer.page).toBe(2);
    const panelEnd = new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true });
    panel.dispatchEvent(panelEnd);
    expect(panelEnd.defaultPrevented).toBe(false);
    expect(ui.viewer.page).toBe(2);
    const viewer = shadow.querySelector('.ehD-viewer');
    const pageDown = new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, cancelable: true });
    viewer.dispatchEvent(pageDown);
    expect(pageDown.defaultPrevented).toBe(false);
    expect(ui.viewer.page).toBe(2);
    const pageUp = new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true, cancelable: true });
    viewer.dispatchEvent(pageUp);
    expect(pageUp.defaultPrevented).toBe(false);
    expect(ui.viewer.page).toBe(2);
  });
});

describe('detail list visible pages', () => {
  function rectObj(top, bottom, left = 0, right = 400) {
    return { top, bottom, left, right, width: right - left, height: bottom - top };
  }

  function stubDetailGeometry(shadow, options = {}) {
    const listTop = 100;
    const listHeight = 200;
    const rowHeight = 40;
    const list = shadow.querySelector(options.listSelector);
    const scrollEl = options.scrollEl || list;
    const panel = shadow.querySelector('.ehD-panel');
    const panelScroll = shadow.querySelector('.ehD-panel-scroll');
    if (panel) panel.getBoundingClientRect = () => rectObj(0, 600, 0, 480);
    if (panelScroll) panelScroll.getBoundingClientRect = () => rectObj(60, 600, 0, 480);
    const rows = Array.from(list.querySelectorAll('[data-current-page], [data-split-page]'));
    const detail = list.closest('.ehD-split-detail');
    if (detail) detail.getBoundingClientRect = () => rectObj(listTop, listTop + rows.length * rowHeight, 0, 400);
    list.getBoundingClientRect = () => rectObj(listTop, listTop + listHeight, 0, 400);
    rows.forEach((row, index) => {
      row.getBoundingClientRect = () => {
        const offset = Number(scrollEl.scrollTop) || 0;
        const top = listTop - offset + index * rowHeight;
        return rectObj(top, top + rowHeight, 0, 400);
      };
    });
    return { list, scrollEl, rows };
  }

  it('reports visible pages for the current gallery list on render and scroll and clears demand when hidden', () => {
    const pages = Array.from({ length: 150 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: '' }));
    const gallery = {
      gid: '12345',
      token: 'abcdef0123',
      url: 'https://e-hentai.org/g/12345/abcdef0123/',
      title: 'Sample Gallery Title',
      subtitle: '',
      category: 'Doujinshi',
      uploader: 'uploader',
      pages: 200,
      thumb: '',
    };
    const { shadow, widget, visiblePageReports } = createHarness({
      scenario: 'gallery',
      gallery,
      currentPages: { loading: false, error: '', pages },
    });
    expect(shadow.querySelector('.ehD-current-pages').getAttribute('data-page-list-key')).toBe('current:12345');
    visiblePageReports.length = 0;
    const { scrollEl, rows } = stubDetailGeometry(shadow, { listSelector: '.ehD-current-pages .ehD-split-pages' });
    expect(rows.length).toBe(150);
    widget.refresh();
    expect(visiblePageReports[visiblePageReports.length - 1]).toEqual({ key: 'current:12345', pages: [1, 2, 3, 4, 5] });

    scrollEl.scrollTop = 4000;
    scrollEl.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(50);
    expect(visiblePageReports[visiblePageReports.length - 1]).toEqual({ key: 'current:12345', pages: [101, 102, 103, 104, 105] });

    click(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(visiblePageReports[visiblePageReports.length - 1]).toEqual({ key: 'current:12345', pages: [] });
  });

  it('reports visible pages for the download list split detail on scroll', () => {
    const item = makeItem(1, { totalPages: 200, pages: 200 });
    const pages = Array.from({ length: 150 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: '' }));
    const { shadow, widget, visiblePageReports } = createHarness({
      scenario: 'gallery',
      queue: [item],
      splitPages: { loading: false, error: '', pages },
      splitTotal: 200,
    });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    click(shadow, '[data-action="toggle-split"]');
    const detail = shadow.querySelector('.ehD-split-detail');
    expect(detail.getAttribute('data-page-list-key')).toBe(item.id);
    visiblePageReports.length = 0;
    const { rows } = stubDetailGeometry(shadow, {
      listSelector: '.ehD-split-detail .ehD-split-pages',
      scrollEl: detail,
    });
    expect(rows.length).toBe(150);
    widget.refresh();
    expect(visiblePageReports[visiblePageReports.length - 1]).toEqual({ key: item.id, pages: [1, 2, 3, 4, 5] });

    detail.scrollTop = 3600;
    detail.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(50);
    expect(visiblePageReports[visiblePageReports.length - 1]).toEqual({ key: item.id, pages: [91, 92, 93, 94, 95] });
  });

  it('reports visible pages for the listing detail key and ignores viewer scroll events', () => {
    const ref = {
      gid: '4435713',
      token: '394ebf9d8b',
      url: 'https://e-hentai.org/g/4435713/394ebf9d8b/',
      host: 'e-hentai.org',
      title: 'Listing Gallery',
      subtitle: '',
      category: 'Doujinshi',
      uploader: 'uploader',
      pages: 200,
      thumb: '',
      addedAt: 1,
    };
    const pages = Array.from({ length: 150 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: '' }));
    const { shadow, widget, visiblePageReports } = createHarness({
      scenario: 'listing',
      listing: [ref],
      pagesByKey: { [`listing:${ref.gid}`]: { loading: false, error: '', pages } },
    });
    click(shadow, '[data-action="toggle-listing-detail"]');
    const detail = shadow.querySelector('.ehD-split-detail');
    expect(detail.getAttribute('data-page-list-key')).toBe(`listing:${ref.gid}`);
    visiblePageReports.length = 0;
    const { scrollEl, rows } = stubDetailGeometry(shadow, {
      listSelector: '.ehD-split-detail .ehD-split-pages',
    });
    expect(rows.length).toBe(150);
    widget.refresh();
    expect(visiblePageReports[visiblePageReports.length - 1]).toEqual({ key: `listing:${ref.gid}`, pages: [1, 2, 3, 4, 5] });
    scrollEl.scrollTop = 3600;
    scrollEl.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(50);
    expect(visiblePageReports[visiblePageReports.length - 1]).toEqual({ key: `listing:${ref.gid}`, pages: [91, 92, 93, 94, 95] });
    const countBefore = visiblePageReports.length;
    const viewerScroller = document.createElement('div');
    viewerScroller.className = 'ehD-viewer';
    const flow = document.createElement('div');
    flow.className = 'ehD-viewer-flow';
    viewerScroller.appendChild(flow);
    shadow.appendChild(viewerScroller);
    flow.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(50);
    expect(visiblePageReports.length).toBe(countBefore);
  });
});

describe('gallery display name setting', () => {
  const gallery = {
    gid: '12345',
    token: 'abcdef0123',
    url: 'https://e-hentai.org/g/12345/abcdef0123/',
    title: 'English Gallery Title',
    subtitle: '日本語タイトル',
    category: 'Doujinshi',
    uploader: 'uploader',
    pages: 15,
    thumb: '',
  };

  it('renders the gallery display name segment separately from language and applies changes immediately', () => {
    const { shadow, savedSettings, previewLanguages, state } = createHarness({ gallery });
    expect(shadow.querySelector('.ehD-gallery-title').textContent).toBe('English Gallery Title');
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    expect(shadow.querySelector('[data-action="set-gallery-title"]')).toBeNull();
    click(shadow, '[data-action="settings-tab"][data-subtab="viewer"]');
    const row = shadow.querySelector('[data-action="set-gallery-title"]').closest('.ehD-setting-row');
    expect(row.textContent).toContain('图库显示名称');
    expect(row.querySelector('[data-value="default"]').textContent).toBe('默认标题');
    expect(row.querySelector('[data-value="japanese"]').textContent).toBe('日文标题');
    expect(row.nextElementSibling).toBe(shadow.querySelector('[data-action="set-viewer-image"]').closest('.ehD-setting-row'));
    expect(shadow.querySelector('[data-action="set-gallery-title"][data-value="default"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-gallery-title"][data-value="japanese"]').getAttribute('aria-checked')).toBe('false');
    expect(shadow.querySelector('[data-action="set-lang"]')).toBeNull();

    click(shadow, '[data-action="set-gallery-title"][data-value="japanese"]');
    expect(savedSettings[savedSettings.length - 1]['gallery-title']).toBe('japanese');
    expect(savedSettings[savedSettings.length - 1].language).toBe('auto');
    expect(previewLanguages).toEqual([]);
    expect(state.settings['gallery-title']).toBe('japanese');
    expect(shadow.querySelector('[data-action="set-gallery-title"][data-value="japanese"]').getAttribute('aria-checked')).toBe('true');
    expect(shadow.querySelector('[data-action="set-gallery-title"][data-value="default"]').getAttribute('aria-checked')).toBe('false');

    click(shadow, '[data-action="tab"][data-tab="current"]');
    expect(shadow.querySelector('.ehD-gallery-title').textContent).toBe('日本語タイトル');
    expect(shadow.querySelector('.ehD-gallery-title').getAttribute('title')).toBe('日本語タイトル');

    click(shadow, '[data-action="tab"][data-tab="settings"]');
    click(shadow, '[data-action="settings-tab"][data-subtab="basic"]');
    expect(shadow.querySelector('[data-action="set-lang"][data-value="auto"]').getAttribute('aria-checked')).toBe('true');
    click(shadow, '[data-action="set-lang"][data-value="ja"]');
    expect(savedSettings[savedSettings.length - 1].language).toBe('ja');
    expect(savedSettings[savedSettings.length - 1]['gallery-title']).toBe('japanese');
    expect(previewLanguages).toEqual(['ja']);

    click(shadow, '[data-action="settings-tab"][data-subtab="viewer"]');
    click(shadow, '[data-action="set-gallery-title"][data-value="default"]');
    expect(savedSettings[savedSettings.length - 1]['gallery-title']).toBe('default');
    expect(savedSettings[savedSettings.length - 1].language).toBe('ja');
    click(shadow, '[data-action="tab"][data-tab="current"]');
    expect(shadow.querySelector('.ehD-gallery-title').textContent).toBe('English Gallery Title');
  });

  it('falls back to the default title in japanese mode when the subtitle is missing', () => {
    const { shadow } = createHarness({ gallery: { ...gallery, subtitle: '' }, settings: { 'gallery-title': 'japanese' } });
    expect(shadow.querySelector('.ehD-gallery-title').textContent).toBe('English Gallery Title');
    const queue = [makeItem(1, { subtitle: '' })];
    const second = createHarness({ queue, settings: { 'gallery-title': 'japanese' } });
    click(second.shadow, '[data-action="tab"][data-tab="list"]');
    expect(second.shadow.querySelector('.ehD-queue-title').textContent).toBe('Gallery 1');
    second.widget.destroy();
  });

  it('renders queue rows, split items, viewer header and gallery switch toasts in japanese mode', () => {
    const queue = [
      makeItem(1, { subtitle: '日本語ギャラリー1' }),
      makeItem(2, { subtitle: '' }),
    ];
    const pages = { loading: false, error: '', pages: [{ index: 1, name: '001.jpg', thumb: 'https://ehgt.org/t/1.jpg' }] };
    const { shadow } = createHarness({
      queue,
      settings: { 'gallery-title': 'japanese' },
      pagesByKey: { [queue[0].id]: pages, [queue[1].id]: pages },
      splitTotal: 1,
    });
    click(shadow, '[data-action="tab"][data-tab="list"]');
    let titles = shadow.querySelectorAll('.ehD-queue-title');
    expect(titles[0].textContent).toBe('日本語ギャラリー1');
    expect(titles[0].getAttribute('title')).toBe('日本語ギャラリー1');
    expect(titles[1].textContent).toBe('Gallery 2');

    click(shadow, '[data-action="toggle-split"]');
    titles = shadow.querySelectorAll('.ehD-split-item-title');
    expect(titles[0].textContent).toBe('日本語ギャラリー1');
    expect(titles[1].textContent).toBe('Gallery 2');

    click(shadow, '[data-action="open-page-viewer"][data-page="1"]');
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('日本語ギャラリー1');
    expect(shadow.querySelector('.ehD-viewer-gallery').getAttribute('title')).toBe('日本語ギャラリー1');

    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('Gallery 2');
    let toasts = Array.from(shadow.querySelectorAll('.ehD-toast')).map((el) => el.textContent);
    expect(toasts[toasts.length - 1]).toContain('Gallery 2');

    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(shadow.querySelector('.ehD-viewer-gallery').textContent).toBe('日本語ギャラリー1');
    toasts = Array.from(shadow.querySelectorAll('.ehD-toast')).map((el) => el.textContent);
    expect(toasts[toasts.length - 1]).toContain('日本語ギャラリー1');
  });

  it('renders listing rows and split items in japanese mode with fallback', () => {
    const listing = [
      { gid: '4435713', token: '394ebf9d8b', url: 'https://exhentai.org/g/4435713/394ebf9d8b/', title: 'Listing English', subtitle: 'リスト日本語', pages: 1, category: 'Doujinshi', uploader: 'u', thumb: '' },
      { gid: '4435725', token: 'a529d7c71d', url: 'https://exhentai.org/g/4435725/a529d7c71d/', title: 'Listing Fallback', subtitle: '', pages: 1, category: 'Misc', uploader: 'v', thumb: '' },
    ];
    const { shadow } = createHarness({ scenario: 'listing', listing, settings: { 'gallery-title': 'japanese' } });
    const titles = shadow.querySelectorAll('.ehD-pick-title');
    expect(titles[0].textContent).toBe('リスト日本語');
    expect(titles[1].textContent).toBe('Listing Fallback');
    click(shadow, '[data-action="toggle-listing-split"]');
    const splitTitles = shadow.querySelectorAll('.ehD-split-item-title');
    expect(splitTitles[0].textContent).toBe('リスト日本語');
    expect(splitTitles[1].textContent).toBe('Listing Fallback');
  });

  it('resolves gallery log rows in japanese mode with fallback', () => {
    const logs = [
      { id: 1, timestamp: 1000, key: 'log.gallery.start', params: { title: 'English Log Title', subtitle: 'ログ日本語' }, level: 'info' },
      { id: 2, timestamp: 1001, key: 'log.gallery.done', params: { title: 'Fallback Log Title', subtitle: '' }, level: 'success' },
    ];
    const { shadow } = createHarness({ logs, settings: { 'gallery-title': 'japanese' } });
    click(shadow, '[data-action="tab"][data-tab="settings"]');
    click(shadow, '[data-action="settings-tab"][data-subtab="log"]');
    const texts = Array.from(shadow.querySelectorAll('.ehD-log-text')).map((el) => el.textContent);
    expect(texts).toEqual(['开始下载：ログ日本語', '下载完成：Fallback Log Title']);
  });
});

function longPressTarget(target, duration = 500) {
  target.dispatchEvent(pointerEvent('pointerdown', 100, 100));
  vi.advanceTimersByTime(duration);
  target.dispatchEvent(pointerEvent('pointerup', 100, 100));
  const release = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true });
  target.dispatchEvent(release);
  return release;
}

function keydownOn(target, key) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true });
  target.dispatchEvent(event);
  return event;
}

function composedClickOn(target) {
  const event = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

describe('viewer and listing range dialog long press', () => {
  function openCurrentViewer(overrides = {}) {
    const harness = createHarness(overrides);
    harness.widget.openViewer({ source: 'current', id: harness.state.gallery.gid, page: 1 });
    return harness;
  }

  function openQueueViewer(overrides = {}) {
    const queue = overrides.queue || [makeItem(1)];
    const harness = createHarness({ ...overrides, queue });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    return harness;
  }

  it('opens the range dialog after a 0.5s long press on the viewer add button and suppresses the release click', () => {
    const harness = openCurrentViewer();
    const { shadow, ui } = harness;
    const btn = shadow.querySelector('.ehD-viewer-add');
    expect(btn).not.toBeNull();
    btn.dispatchEvent(pointerEvent('pointerdown', 100, 100));
    expect(btn.classList.contains('ehD-longpress-pressing')).toBe(true);
    vi.advanceTimersByTime(499);
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(ui.rangeDialog).toBeNull();
    vi.advanceTimersByTime(1);
    const dialog = shadow.querySelector('.ehD-range-dialog');
    expect(dialog).not.toBeNull();
    expect(btn.classList.contains('ehD-longpress-pressing')).toBe(false);
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.getAttribute('aria-label')).toBe('页码范围');
    expect(dialog.getAttribute('data-range-origin')).toBe('viewer');
    expect(dialog.getAttribute('data-range-dialog')).toBe('12345');
    expect(dialog.querySelector('.ehD-range-dialog-title').textContent).toBe('页码范围');
    expect(dialog.querySelector('.ehD-range-dialog-gallery').textContent).toBe('Sample Gallery Title');
    const rangeInput = dialog.querySelector('[data-range-input]');
    expect(rangeInput).not.toBeNull();
    expect(rangeInput.value).toBe('');
    expect(rangeInput.getAttribute('placeholder')).toBe('例如 -10,!8,12,14-20,70-');
    expect(rangeInput.getAttribute('title')).toBeNull();
    expect(rangeInput.getAttribute('aria-label')).toBe('页码范围');
    expect(dialog.querySelector('.ehD-range-dialog-hint')).toBeNull();
    expect(dialog.textContent).not.toContain('按页码范围下载');
    expect(dialog.textContent).not.toContain('30-40/2');
    expect(dialog.querySelector('[data-action="range-apply"]').textContent).toBe('应用');
    expect(dialog.querySelector('[data-action="range-cancel"]').textContent).toBe('取消');
    expect(dialog.querySelector('.ehD-range-dialog-error')).toBeNull();
    expect(ui.viewer).not.toBeNull();
    expect(shadow.activeElement).toBe(rangeInput);

    btn.dispatchEvent(pointerEvent('pointerup', 100, 100));
    const release = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true });
    btn.dispatchEvent(release);
    expect(release.defaultPrevented).toBe(true);
    expect(harness.actions).toEqual([]);
    expect(shadow.querySelector('.ehD-range-dialog')).not.toBeNull();
    expect(ui.viewer).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer-add').getAttribute('data-add-state')).toBe('none');

    btn.dispatchEvent(pointerEvent('pointerdown', 100, 100));
    vi.advanceTimersByTime(200);
    btn.dispatchEvent(pointerEvent('pointerup', 100, 100));
    click(shadow, '[data-action="range-cancel"]');
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    click(shadow, '.ehD-viewer-add');
    expect(harness.actions[harness.actions.length - 1]).toEqual({ action: 'toggle-gallery', payload: { id: null, gid: '12345', page: null, tab: null } });
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    harness.widget.destroy();
  });

  it('keeps short clicks on the viewer add button working without opening the dialog', () => {
    const harness = openCurrentViewer();
    const { shadow } = harness;
    const btn = shadow.querySelector('.ehD-viewer-add');
    btn.dispatchEvent(pointerEvent('pointerdown', 100, 100));
    vi.advanceTimersByTime(200);
    btn.dispatchEvent(pointerEvent('pointerup', 100, 100));
    const clickEvent = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true });
    btn.dispatchEvent(clickEvent);
    expect(clickEvent.defaultPrevented).toBe(false);
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(harness.actions).toEqual([{ action: 'toggle-gallery', payload: { id: null, gid: '12345', page: null, tab: null } }]);
    harness.widget.destroy();
  });

  it('cancels the viewer long press on pointerup, pointercancel, pointerleave, movement over 10px and scroll', () => {
    const harness = openCurrentViewer();
    const { shadow } = harness;
    const btn = shadow.querySelector('.ehD-viewer-add');
    const cancelCases = [
      ['pointerup', () => btn.dispatchEvent(pointerEvent('pointerup', 100, 100))],
      ['pointercancel', () => btn.dispatchEvent(pointerEvent('pointercancel', 100, 100))],
      ['pointerleave', () => btn.dispatchEvent(new MouseEvent('pointerleave', { bubbles: false, cancelable: false }))],
      ['move 11px', () => btn.dispatchEvent(pointerEvent('pointermove', 111, 100))],
      ['scroll', () => shadow.querySelector('.ehD-viewer-panel').dispatchEvent(new Event('scroll'))],
      ['document scroll', () => document.dispatchEvent(new Event('scroll'))],
    ];
    for (const [name, cancel] of cancelCases) {
      btn.dispatchEvent(pointerEvent('pointerdown', 100, 100));
      expect(btn.classList.contains('ehD-longpress-pressing'), name).toBe(true);
      cancel();
      expect(btn.classList.contains('ehD-longpress-pressing'), name).toBe(false);
      vi.advanceTimersByTime(500);
      expect(shadow.querySelector('.ehD-range-dialog'), name).toBeNull();
      expect(harness.ui.rangeDialog, name).toBeNull();
    }
    btn.dispatchEvent(pointerEvent('pointerdown', 100, 100));
    btn.dispatchEvent(pointerEvent('pointermove', 107, 107));
    vi.advanceTimersByTime(500);
    expect(shadow.querySelector('.ehD-range-dialog')).not.toBeNull();
    harness.widget.destroy();
  });

  it('prevents the context menu while pressing the viewer add button', () => {
    const harness = openCurrentViewer();
    const { shadow } = harness;
    const btn = shadow.querySelector('.ehD-viewer-add');
    const idle = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    btn.dispatchEvent(idle);
    expect(idle.defaultPrevented).toBe(false);
    btn.dispatchEvent(pointerEvent('pointerdown', 100, 100));
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    btn.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
    btn.dispatchEvent(pointerEvent('pointerup', 100, 100));
    harness.widget.destroy();
  });

  it('applies a range to the current gallery draft, prefills it next time and validates errors', () => {
    const harness = openCurrentViewer();
    const { shadow, ui } = harness;
    const btn = shadow.querySelector('.ehD-viewer-add');

    longPressTarget(btn);
    input(shadow, '[data-range-input]', '2-4');
    click(shadow, '[data-action="range-apply"]');
    expect(harness.rangeApplies).toEqual([{ gid: '12345', patch: { range: '2-4', excludedPages: [] }, meta: { origin: 'viewer' } }]);
    expect(harness.state.currentRange).toBe('2-4');
    expect(harness.splitSelections).toEqual([]);
    expect(harness.actions).toEqual([]);
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(ui.rangeDialog).toBeNull();
    expect(ui.viewer).not.toBeNull();

    longPressTarget(btn);
    expect(shadow.querySelector('[data-range-input]').value).toBe('2-4');
    input(shadow, '[data-range-input]', 'bad range');
    click(shadow, '[data-action="range-apply"]');
    expect(shadow.querySelector('.ehD-range-dialog')).not.toBeNull();
    expect(shadow.querySelector('.ehD-range-dialog-error').textContent).toBe('页码范围格式不正确');
    expect(shadow.querySelector('[data-range-input]').value).toBe('bad range');
    expect(harness.rangeApplies.length).toBe(1);
    expect(ui.viewer).not.toBeNull();

    input(shadow, '[data-range-input]', '99-');
    click(shadow, '[data-action="range-apply"]');
    expect(shadow.querySelector('.ehD-range-dialog-error').textContent).toBe('未选择任何图片');
    expect(harness.rangeApplies.length).toBe(1);

    setLanguage('en');
    harness.widget.refresh();
    expect(shadow.querySelector('.ehD-range-dialog-title').textContent).toBe('Pages Range');
    expect(shadow.querySelector('.ehD-range-dialog-hint')).toBeNull();
    expect(shadow.querySelector('.ehD-range-dialog').textContent).not.toContain('Download page ranges');
    expect(shadow.querySelector('[data-range-input]').getAttribute('title')).toBeNull();
    expect(shadow.querySelector('[data-range-input]').getAttribute('placeholder')).toBe('e.g. -10,!8,12,14-20,70-');
    expect(shadow.querySelector('[data-action="range-apply"]').textContent).toBe('Apply');
    expect(shadow.querySelector('[data-action="range-cancel"]').textContent).toBe('Cancel');
    input(shadow, '[data-range-input]', 'nope');
    click(shadow, '[data-action="range-apply"]');
    expect(shadow.querySelector('.ehD-range-dialog-error').textContent).toBe('Invalid pages range');
    setLanguage('zh-CN');
    harness.widget.refresh();
    expect(shadow.querySelector('.ehD-range-dialog-title').textContent).toBe('页码范围');

    input(shadow, '[data-range-input]', '1-3,5');
    const enterEvent = keydownOn(shadow.querySelector('[data-range-input]'), 'Enter');
    expect(enterEvent.defaultPrevented).toBe(true);
    expect(harness.rangeApplies[harness.rangeApplies.length - 1]).toEqual({ gid: '12345', patch: { range: '1-3,5', excludedPages: [] }, meta: { origin: 'viewer' } });
    expect(harness.state.currentRange).toBe('1-3,5');
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();

    longPressTarget(btn);
    input(shadow, '[data-range-input]', '');
    click(shadow, '[data-action="range-apply"]');
    expect(harness.rangeApplies[harness.rangeApplies.length - 1]).toEqual({ gid: '12345', patch: { range: '', excludedPages: [] }, meta: { origin: 'viewer' } });
    expect(harness.state.currentRange).toBe('');
    harness.widget.destroy();
  });

  it('updates queue item options through onSplitSelectionChange when the gallery is in the download list', () => {
    const item = makeItem(1, { options: { range: '1-2', numberImages: null, fileName: '', dirName: '', excludedPages: [] } });
    const harness = openQueueViewer({ queue: [item] });
    const { shadow, ui } = harness;
    const btn = shadow.querySelector('.ehD-viewer-add');
    expect(btn.getAttribute('data-gid')).toBe(item.gid);
    longPressTarget(btn);
    expect(shadow.querySelector('[data-range-input]').value).toBe('1-2');
    expect(shadow.querySelector('.ehD-range-dialog-gallery').textContent).toBe('Gallery 1');
    input(shadow, '[data-range-input]', '3-5');
    click(shadow, '[data-action="range-apply"]');
    expect(harness.splitSelections).toEqual([{ id: item.id, patch: { range: '3-5', excludedPages: [] } }]);
    expect(item.options.range).toBe('3-5');
    expect(item.options.excludedPages).toEqual([]);
    expect(harness.rangeApplies).toEqual([]);
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(ui.viewer).not.toBeNull();
    expect(ui.rangeDialog).toBeNull();

    longPressTarget(btn);
    expect(shadow.querySelector('[data-range-input]').value).toBe('3-5');
    click(shadow, '[data-action="range-cancel"]');
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(item.options.range).toBe('3-5');
    harness.widget.destroy();
  });

  it('cancels on cancel button, Escape and outside clicks while clicks inside the dialog keep the viewer open', () => {
    const harness = openCurrentViewer();
    const { shadow, ui } = harness;
    const btn = shadow.querySelector('.ehD-viewer-add');

    longPressTarget(btn);
    expect(shadow.querySelector('.ehD-range-dialog')).not.toBeNull();
    const rangeInput = shadow.querySelector('[data-range-input]');
    const inputClick = composedClickOn(rangeInput);
    expect(inputClick.defaultPrevented).toBe(false);
    expect(ui.viewer).not.toBeNull();
    expect(shadow.querySelector('.ehD-range-dialog')).not.toBeNull();

    const dialogClick = composedClickOn(shadow.querySelector('.ehD-range-dialog-title'));
    expect(dialogClick.defaultPrevented).toBe(false);
    expect(ui.viewer).not.toBeNull();
    expect(shadow.querySelector('.ehD-range-dialog')).not.toBeNull();

    click(shadow, '[data-action="range-cancel"]');
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(ui.rangeDialog).toBeNull();
    expect(ui.viewer).not.toBeNull();

    longPressTarget(btn);
    const escapeEvent = keydownOn(shadow.querySelector('[data-range-input]'), 'Escape');
    expect(escapeEvent.defaultPrevented).toBe(true);
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(ui.viewer).not.toBeNull();

    longPressTarget(btn);
    composedClickOn(shadow.querySelector('.ehD-viewer-body'));
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(ui.viewer).not.toBeNull();

    longPressTarget(btn);
    composedClickOn(shadow.querySelector('.ehD-range-dialog'));
    expect(shadow.querySelector('.ehD-range-dialog')).not.toBeNull();
    expect(ui.viewer).not.toBeNull();

    longPressTarget(btn);
    clickOutsidePage();
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(ui.rangeDialog).toBeNull();
    expect(ui.viewer).toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).toBeNull();
    harness.widget.destroy();
  });

  it('applies through a composed click inside the dialog without closing the viewer', () => {
    const harness = openCurrentViewer();
    const { shadow, ui } = harness;
    longPressTarget(shadow.querySelector('.ehD-viewer-add'));
    input(shadow, '[data-range-input]', '2');
    composedClickOn(shadow.querySelector('[data-action="range-apply"]'));
    expect(harness.rangeApplies).toEqual([{ gid: '12345', patch: { range: '2', excludedPages: [] }, meta: { origin: 'viewer' } }]);
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(ui.viewer).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    harness.widget.destroy();
  });

  it('opens from the listing page entry and writes drafts vs queue options for the right gid', () => {
    const queued = makeItem(2, { gid: '5002', id: '5002_aaaaaaaaa2', title: 'Listing Two', totalPages: 8, pages: 8, options: { range: '1', numberImages: null, fileName: '', dirName: '', excludedPages: [] } });
    const listing = [
      { gid: '5001', token: 'aaaaaaaaa1', url: 'https://e-hentai.org/g/5001/aaaaaaaaa1/', host: 'e-hentai.org', title: 'Listing One', pages: 10, category: 'Doujinshi', uploader: 'u', thumb: '' },
      { gid: '5002', token: 'aaaaaaaaa2', url: 'https://e-hentai.org/g/5002/aaaaaaaaa2/', host: 'e-hentai.org', title: 'Listing Two', pages: 8, category: 'Doujinshi', uploader: 'u', thumb: '' },
    ];
    const harness = createHarness({ scenario: 'listing', listing, queue: [queued] });
    const { shadow, ui } = harness;

    harness.widget.openRangeDialog({ gid: '5001', origin: 'listing' });
    let dialog = shadow.querySelector('.ehD-range-dialog');
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('data-range-origin')).toBe('listing');
    expect(dialog.getAttribute('data-range-dialog')).toBe('5001');
    expect(dialog.querySelector('.ehD-range-dialog-gallery').textContent).toBe('Listing One');
    expect(dialog.querySelector('[data-range-input]').value).toBe('');
    expect(ui.viewer).toBeNull();
    input(shadow, '[data-range-input]', '2-4');
    click(shadow, '[data-action="range-apply"]');
    expect(harness.rangeApplies).toEqual([{ gid: '5001', patch: { range: '2-4', excludedPages: [] }, meta: { origin: 'listing' } }]);
    expect(harness.state.listingDraftOptions['5001']).toEqual({ range: '2-4', excludedPages: [] });
    expect(harness.splitSelections).toEqual([]);
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();

    harness.widget.openRangeDialog({ gid: '5001', origin: 'listing' });
    expect(shadow.querySelector('[data-range-input]').value).toBe('2-4');
    input(shadow, '[data-range-input]', 'nope');
    click(shadow, '[data-action="range-apply"]');
    expect(shadow.querySelector('.ehD-range-dialog-error').textContent).toBe('页码范围格式不正确');
    expect(harness.rangeApplies.length).toBe(1);
    click(shadow, '[data-action="range-cancel"]');
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(harness.state.listingDraftOptions['5001']).toEqual({ range: '2-4', excludedPages: [] });

    harness.widget.openRangeDialog({ gid: '5002', origin: 'listing' });
    dialog = shadow.querySelector('.ehD-range-dialog');
    expect(dialog.querySelector('.ehD-range-dialog-gallery').textContent).toBe('Listing Two');
    expect(dialog.querySelector('[data-range-input]').value).toBe('1');
    input(shadow, '[data-range-input]', '3-6');
    click(shadow, '[data-action="range-apply"]');
    expect(harness.splitSelections).toEqual([{ id: queued.id, patch: { range: '3-6', excludedPages: [] } }]);
    expect(queued.options.range).toBe('3-6');
    expect(harness.rangeApplies.length).toBe(1);
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();

    harness.widget.openRangeDialog({ gid: '5001', origin: 'listing' });
    clickOutsidePage();
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(ui.rangeDialog).toBeNull();
    harness.widget.destroy();
  });

  it('opens from the listing viewer add button for a listing gallery and saves a draft', () => {
    const listing = [
      { gid: '5001', token: 'aaaaaaaaa1', url: 'https://e-hentai.org/g/5001/aaaaaaaaa1/', host: 'e-hentai.org', title: 'Listing One', pages: 10, category: 'Doujinshi', uploader: 'u', thumb: '' },
    ];
    const harness = createHarness({ scenario: 'listing', listing, pagesByKey: { 'listing:5001': { loading: false, error: '', pages: Array.from({ length: 10 }, (_, i) => ({ index: i + 1, name: `${i + 1}.jpg`, thumb: '' })) } } });
    harness.widget.openViewer({ source: 'listing', id: '5001', page: 1, detailKey: 'listing:5001' });
    const { shadow, ui } = harness;
    const btn = shadow.querySelector('.ehD-viewer-add');
    expect(btn.getAttribute('data-gid')).toBe('5001');
    longPressTarget(btn);
    const dialog = shadow.querySelector('.ehD-range-dialog');
    expect(dialog).not.toBeNull();
    expect(dialog.querySelector('.ehD-range-dialog-gallery').textContent).toBe('Listing One');
    expect(dialog.querySelector('[data-range-input]').value).toBe('');
    input(shadow, '[data-range-input]', '5-');
    click(shadow, '[data-action="range-apply"]');
    expect(harness.rangeApplies).toEqual([{ gid: '5001', patch: { range: '5-', excludedPages: [] }, meta: { origin: 'viewer' } }]);
    expect(harness.state.listingDraftOptions['5001']).toEqual({ range: '5-', excludedPages: [] });
    expect(ui.viewer).not.toBeNull();
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();

    longPressTarget(btn);
    expect(shadow.querySelector('[data-range-input]').value).toBe('5-');
    keydownOn(shadow.querySelector('[data-range-input]'), 'Escape');
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    expect(ui.viewer).not.toBeNull();
    harness.widget.destroy();
  });

  it('anchors the viewer range dialog below the add button, clamps horizontally and flips above near the bottom edge', () => {
    const harness = openCurrentViewer();
    const { shadow } = harness;
    const btn = shadow.querySelector('.ehD-viewer-add');
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    btn.getBoundingClientRect = () => ({ left: 400, top: 100, width: 32, height: 32, right: 432, bottom: 132 });
    longPressTarget(btn);
    let dialog = shadow.querySelector('.ehD-range-dialog');
    expect(dialog.getAttribute('data-placement')).toBe('bottom');
    expect(dialog.style.left).toBe(`${Math.min(Math.max(416 - 220, 8), vw - 8 - 440)}px`);
    expect(dialog.style.top).toBe('138px');
    click(shadow, '[data-action="range-cancel"]');

    btn.getBoundingClientRect = () => ({ left: vw - 24, top: 100, width: 32, height: 32, right: vw + 8, bottom: 132 });
    longPressTarget(btn);
    dialog = shadow.querySelector('.ehD-range-dialog');
    expect(dialog.getAttribute('data-placement')).toBe('bottom');
    expect(dialog.style.left).toBe(`${vw - 8 - 440}px`);
    expect(dialog.style.top).toBe('138px');
    click(shadow, '[data-action="range-cancel"]');

    btn.getBoundingClientRect = () => ({ left: 0, top: 100, width: 32, height: 32, right: 32, bottom: 132 });
    longPressTarget(btn);
    dialog = shadow.querySelector('.ehD-range-dialog');
    expect(dialog.style.left).toBe('8px');
    click(shadow, '[data-action="range-cancel"]');

    btn.getBoundingClientRect = () => ({ left: 400, top: vh - 28, width: 32, height: 32, right: 432, bottom: vh + 4 });
    longPressTarget(btn);
    dialog = shadow.querySelector('.ehD-range-dialog');
    expect(dialog.getAttribute('data-placement')).toBe('top');
    expect(dialog.style.top).toBe(`${vh - 28 - 6 - 80}px`);
    expect(dialog.style.left).toBe(`${Math.min(Math.max(416 - 220, 8), vw - 8 - 440)}px`);
    harness.widget.destroy();
  });

  it('anchors the listing range dialog below the clicked listing button and keeps the anchor on validation rerender', () => {
    const listing = [
      { gid: '5001', token: 'aaaaaaaaa1', url: 'https://e-hentai.org/g/5001/aaaaaaaaa1/', host: 'e-hentai.org', title: 'Listing One', pages: 10, category: 'Doujinshi', uploader: 'u', thumb: '' },
    ];
    const harness = createHarness({ scenario: 'listing', listing });
    const { shadow } = harness;
    const vw = window.innerWidth;
    harness.widget.openRangeDialog({ gid: '5001', origin: 'listing', anchorRect: { left: 200, top: 300, width: 24, height: 24, right: 224, bottom: 324 } });
    let dialog = shadow.querySelector('.ehD-range-dialog');
    expect(dialog.getAttribute('data-placement')).toBe('bottom');
    expect(dialog.style.left).toBe('8px');
    expect(dialog.style.top).toBe('330px');
    input(shadow, '[data-range-input]', 'bad');
    click(shadow, '[data-action="range-apply"]');
    dialog = shadow.querySelector('.ehD-range-dialog');
    expect(dialog.querySelector('.ehD-range-dialog-error')).not.toBeNull();
    expect(dialog.getAttribute('data-placement')).toBe('bottom');
    expect(dialog.style.left).toBe('8px');
    expect(dialog.style.top).toBe('330px');
    click(shadow, '[data-action="range-cancel"]');

    harness.widget.openRangeDialog({ gid: '5001', origin: 'listing', anchorRect: { left: vw - 20, top: 300, width: 24, height: 24, right: vw + 4, bottom: 324 } });
    dialog = shadow.querySelector('.ehD-range-dialog');
    expect(dialog.style.left).toBe(`${vw - 8 - 440}px`);
    expect(dialog.style.top).toBe('330px');
    harness.widget.destroy();
  });

  it('never renders the range help hint or title tooltip in any language', () => {
    const harness = openCurrentViewer();
    const { shadow } = harness;
    longPressTarget(shadow.querySelector('.ehD-viewer-add'));
    for (const lang of ['zh-CN', 'en', 'ja', 'ko']) {
      setLanguage(lang);
      harness.widget.refresh();
      const dialog = shadow.querySelector('.ehD-range-dialog');
      expect(dialog, lang).not.toBeNull();
      expect(dialog.querySelector('.ehD-range-dialog-hint'), lang).toBeNull();
      expect(dialog.querySelector('[data-range-input]').getAttribute('title'), lang).toBeNull();
      expect(dialog.textContent, lang).not.toContain('30-40/2');
    }
    setLanguage('zh-CN');
    harness.widget.destroy();
  });

  it('keeps the viewer and dialog open when a drag-select starts inside the input and releases outside', () => {
    const harness = openCurrentViewer();
    const { shadow, ui } = harness;
    longPressTarget(shadow.querySelector('.ehD-viewer-add'));
    const rangeInput = shadow.querySelector('[data-range-input]');
    rangeInput.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, composed: true, cancelable: true, button: 0 }));
    document.body.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, composed: true, cancelable: true, button: 0 }));
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true }));
    expect(ui.viewer).not.toBeNull();
    expect(ui.rangeDialog).not.toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).not.toBeNull();
    expect(shadow.querySelector('.ehD-range-dialog')).not.toBeNull();

    shadow.querySelector('.ehD-range-dialog-title').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, composed: true, cancelable: true, button: 0 }));
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true }));
    expect(ui.viewer).not.toBeNull();
    expect(ui.rangeDialog).not.toBeNull();

    shadow.querySelector('.ehD-viewer-body').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, composed: true, cancelable: true, button: 0 }));
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true }));
    expect(ui.viewer).not.toBeNull();
    expect(ui.rangeDialog).toBeNull();

    longPressTarget(shadow.querySelector('.ehD-viewer-add'));
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, composed: true, cancelable: true, button: 0 }));
    document.body.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, composed: true, cancelable: true, button: 0 }));
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, cancelable: true }));
    expect(ui.viewer).toBeNull();
    expect(ui.rangeDialog).toBeNull();
    expect(shadow.querySelector('.ehD-viewer')).toBeNull();
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    harness.widget.destroy();
  });

  it('keeps the long press timing and positions from the live button after a re-render replaces it', () => {
    const harness = openCurrentViewer();
    const { shadow } = harness;
    const btn = shadow.querySelector('.ehD-viewer-add');
    btn.dispatchEvent(pointerEvent('pointerdown', 100, 100, { composed: true }));
    const replacement = btn.cloneNode(true);
    replacement.getBoundingClientRect = () => ({ left: 400, top: 100, width: 32, height: 32, right: 432, bottom: 132 });
    btn.parentNode.replaceChild(replacement, btn);
    harness.widget.refresh();
    const live = shadow.querySelector('.ehD-viewer-add');
    live.getBoundingClientRect = () => ({ left: 400, top: 100, width: 32, height: 32, right: 432, bottom: 132 });
    live.dispatchEvent(pointerEvent('pointermove', 103, 102, { composed: true }));
    vi.advanceTimersByTime(499);
    expect(shadow.querySelector('.ehD-range-dialog')).toBeNull();
    vi.advanceTimersByTime(1);
    const dialog = shadow.querySelector('.ehD-range-dialog');
    expect(dialog).not.toBeNull();
    expect(dialog.style.top).toBe('138px');
    expect(dialog.style.left).toBe(`${Math.min(Math.max(416 - 220, 8), window.innerWidth - 8 - 440)}px`);
    live.dispatchEvent(pointerEvent('pointerup', 103, 102, { composed: true }));
    const release = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true });
    live.dispatchEvent(release);
    expect(release.defaultPrevented).toBe(true);
    expect(shadow.querySelector('.ehD-range-dialog')).not.toBeNull();
    harness.widget.destroy();

    const second = openCurrentViewer();
    const btn2 = second.shadow.querySelector('.ehD-viewer-add');
    btn2.dispatchEvent(pointerEvent('pointerdown', 100, 100, { composed: true }));
    const clone2 = btn2.cloneNode(true);
    btn2.parentNode.replaceChild(clone2, btn2);
    clone2.dispatchEvent(pointerEvent('pointerup', 100, 100, { composed: true }));
    vi.advanceTimersByTime(500);
    expect(second.shadow.querySelector('.ehD-range-dialog')).toBeNull();
    second.widget.destroy();
  });

  it('opens the dialog on pointerup when the hold elapsed the threshold even if the timer was delayed', () => {
    const harness = openCurrentViewer();
    const { shadow, ui } = harness;
    const btn = shadow.querySelector('.ehD-viewer-add');
    btn.dispatchEvent(pointerEvent('pointerdown', 100, 100, { composed: true }));
    vi.setSystemTime(Date.now() + 500);
    btn.dispatchEvent(pointerEvent('pointerup', 100, 100, { composed: true }));
    expect(shadow.querySelector('.ehD-range-dialog')).not.toBeNull();
    expect(ui.rangeDialog).not.toBeNull();
    expect(ui.viewer).not.toBeNull();
    harness.widget.destroy();
  });

  it('does not reuse a suppressed long-press pointerdown as an outside click origin', () => {
    const harness = openCurrentViewer();
    const { shadow, ui } = harness;
    const btn = shadow.querySelector('.ehD-viewer-add');
    btn.dispatchEvent(pointerEvent('pointerdown', 100, 100, { composed: true }));
    vi.advanceTimersByTime(500);
    btn.dispatchEvent(pointerEvent('pointerup', 100, 100, { composed: true }));
    const release = new MouseEvent('click', { bubbles: true, composed: true, cancelable: true });
    btn.dispatchEvent(release);
    expect(release.defaultPrevented).toBe(true);
    expect(ui.viewer).not.toBeNull();
    expect(ui.rangeDialog).not.toBeNull();
    clickOutsidePage();
    expect(ui.viewer).toBeNull();
    expect(ui.rangeDialog).toBeNull();
    harness.widget.destroy();
  });
});

describe('range dialog popover position', () => {
  const viewport = { width: 1024, height: 768 };

  it('places the dialog below the button, horizontally centered on it', () => {
    const pos = computeRangeDialogPosition({ left: 400, top: 100, width: 32, height: 32, right: 432, bottom: 132 }, { width: 440, height: 80 }, viewport);
    expect(pos).toEqual({ left: 196, top: 138, placement: 'bottom' });
  });

  it('clamps the dialog inside the viewport margins on both horizontal edges', () => {
    const right = computeRangeDialogPosition({ left: 1000, top: 100, width: 32, height: 32, right: 1032, bottom: 132 }, { width: 440, height: 80 }, viewport);
    expect(right).toEqual({ left: 576, top: 138, placement: 'bottom' });
    const left = computeRangeDialogPosition({ left: 0, top: 100, width: 32, height: 32, right: 32, bottom: 132 }, { width: 440, height: 80 }, viewport);
    expect(left).toEqual({ left: 8, top: 138, placement: 'bottom' });
  });

  it('flips above the button when space below is insufficient and clamps to the viewport', () => {
    const flipped = computeRangeDialogPosition({ left: 400, top: 700, width: 32, height: 32, right: 432, bottom: 732 }, { width: 440, height: 80 }, viewport);
    expect(flipped).toEqual({ left: 196, top: 614, placement: 'top' });
    const tight = computeRangeDialogPosition({ left: 400, top: 720, width: 32, height: 32, right: 432, bottom: 752 }, { width: 440, height: 80 }, { width: 1024, height: 720 });
    expect(tight.top).toBeGreaterThanOrEqual(8);
    expect(tight.top + 80).toBeLessThanOrEqual(712);
    const narrow = computeRangeDialogPosition({ left: 20, top: 100, width: 32, height: 32, right: 52, bottom: 132 }, { width: 344, height: 80 }, { width: 360, height: 800 });
    expect(narrow).toEqual({ left: 8, top: 138, placement: 'bottom' });
  });

  it('falls back to centering only when no anchor rect exists', () => {
    const pos = computeRangeDialogPosition(null, { width: 440, height: 80 }, viewport);
    expect(pos).toEqual({ left: 292, top: 344, placement: 'center' });
  });
});

describe('viewer thumbnail placeholder while loading', () => {
  const pages = {
    loading: false,
    error: '',
    pages: [
      { index: 1, name: '001.jpg', thumb: 'https://ehgt.org/sprite.webp', sprite: { x: 0, y: 0, w: 200, h: 280 }, url: 'https://e-hentai.org/s/a/1' },
      { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/t/2.jpg', url: 'https://e-hentai.org/s/b/2' },
      { index: 3, name: '003.jpg', thumb: '', url: 'https://e-hentai.org/s/c/3' },
      { index: 4, name: '004.jpg', thumb: 'https://hath.example/c2/key0/sheet-0.webp', url: 'https://e-hentai.org/s/d/4' },
    ],
  };
  const queue = [makeItem(1, { totalPages: 4, pages: 4 })];

  function openSingle(fullImage) {
    const harness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: pages },
      splitTotal: 4,
      viewerImageMode: 'resample',
      viewerFullImage: fullImage,
    });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    return harness;
  }

  it('shows a blurred sprite thumbnail background in single mode while the resample image loads', () => {
    const { shadow, widget } = openSingle({ loading: true, error: '', src: '' });
    expect(shadow.querySelector('.ehD-viewer-full-img')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-full-status--loading')).not.toBeNull();
    const placeholder = shadow.querySelector('.ehD-viewer-stage .ehD-viewer-thumb-ph');
    expect(placeholder).not.toBeNull();
    expect(placeholder.classList.contains('ehD-viewer-empty')).toBe(true);
    expect(placeholder.textContent).toBe('#1');
    const sprite = placeholder.querySelector('.ehD-viewer-thumb-ph-bg .ehD-sprite-inner');
    expect(sprite).not.toBeNull();
    expect(sprite.getAttribute('style')).toContain('background-image:url("https://ehgt.org/sprite.webp")');
    expect(sprite.getAttribute('style')).toContain('background-position:-0px -0px');
    expect(shadow.querySelector('.ehD-viewer-stage img')).toBeNull();

    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    const direct = shadow.querySelector('.ehD-viewer-stage .ehD-viewer-thumb-ph');
    expect(direct).not.toBeNull();
    expect(direct.textContent).toBe('#2');
    expect(direct.querySelector('.ehD-viewer-thumb-ph-bg img').getAttribute('src')).toBe('https://ehgt.org/t/2.jpg');
    expect(direct.querySelector('.ehD-sprite-inner')).toBeNull();

    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(shadow.querySelector('.ehD-viewer-thumb-ph')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('该页没有可显示的缩略图');

    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    expect(shadow.querySelector('.ehD-viewer-thumb-ph')).toBeNull();
    expect(shadow.querySelector('.ehD-viewer-empty').textContent).toBe('#4');
    widget.destroy();
  });

  it('does not treat the thumbnail placeholder image as the zoom display image', () => {
    const { shadow, ui, widget } = openSingle({ loading: true, error: '', src: '' });
    click(shadow, '.ehD-viewer-step[data-action="viewer-next"]');
    const placeholder = shadow.querySelector('.ehD-viewer-stage .ehD-viewer-thumb-ph-bg img');
    expect(placeholder).not.toBeNull();
    Object.defineProperty(placeholder, 'naturalWidth', { configurable: true, value: 200 });
    Object.defineProperty(placeholder, 'naturalHeight', { configurable: true, value: 280 });
    Object.defineProperty(placeholder, 'offsetWidth', { configurable: true, value: 800 });
    Object.defineProperty(placeholder, 'offsetHeight', { configurable: true, value: 500 });
    const stage = shadow.querySelector('.ehD-viewer-stage');
    stage.dispatchEvent(wheelEvent(-5000, { clientX: 600, clientY: 250 }));
    expect(ui.viewerZoom.scale).toBeGreaterThan(2.5);
    expect(shadow.querySelector('.ehD-viewer').getAttribute('data-zoom')).toBe(String(ui.viewerZoom.scale));
    expect(shadow.querySelector('.ehD-viewer-stage .ehD-viewer-thumb-ph')).not.toBeNull();
    widget.destroy();
  });

  it('keeps the thumbnail placeholder behind error and unavailable overlays and drops it once the image is loaded', () => {
    const errored = openSingle({ loading: false, error: '网络错误', src: '' });
    expect(errored.shadow.querySelector('.ehD-viewer-full-status--error')).not.toBeNull();
    expect(errored.shadow.querySelector('.ehD-viewer-stage .ehD-viewer-thumb-ph .ehD-sprite-inner')).not.toBeNull();
    errored.widget.destroy();

    const unavailable = openSingle({ loading: false, error: '', src: '', unavailable: true });
    expect(unavailable.shadow.querySelector('.ehD-viewer-stage .ehD-viewer-thumb-ph')).not.toBeNull();
    expect(unavailable.shadow.querySelector('.ehD-viewer-full-status')).toBeNull();
    unavailable.widget.destroy();

    const loaded = openSingle({ loading: false, error: '', src: 'blob:resample-1' });
    expect(loaded.shadow.querySelector('.ehD-viewer-full-img').getAttribute('src')).toBe('blob:resample-1');
    expect(loaded.shadow.querySelector('.ehD-viewer-thumb-ph')).toBeNull();
    loaded.widget.destroy();
  });

  it('shows per-page thumbnail backgrounds in continuous mode while flow images load or fail', () => {
    const flowImages = {
      1: { loading: true, error: '', src: '', mode: 'resample', fallback: false },
      2: { loading: false, error: '网络错误', src: '', mode: 'resample', fallback: false },
      3: { loading: false, error: '', src: 'blob:flow-3', mode: 'resample', fallback: false },
    };
    const harness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: pages },
      splitTotal: 4,
      settings: { 'viewer-reading': 'continuous', 'viewer-zoom': true },
      viewerImageMode: 'resample',
      viewerFlowImages: flowImages,
    });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 2, detailKey: queue[0].id });
    const { shadow } = harness;
    const node1 = shadow.querySelector('.ehD-viewer-flow-page[data-flow-page="1"]');
    const node2 = shadow.querySelector('.ehD-viewer-flow-page[data-flow-page="2"]');
    const node3 = shadow.querySelector('.ehD-viewer-flow-page[data-flow-page="3"]');

    const ph1 = node1.querySelector('.ehD-viewer-thumb-ph');
    expect(ph1).not.toBeNull();
    expect(ph1.textContent).toBe('#1');
    expect(ph1.querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('sprite.webp');
    expect(node1.querySelector('.ehD-viewer-full-status--loading')).not.toBeNull();

    const ph2 = node2.querySelector('.ehD-viewer-thumb-ph');
    expect(ph2).not.toBeNull();
    expect(ph2.querySelector('.ehD-viewer-thumb-ph-bg img').getAttribute('src')).toBe('https://ehgt.org/t/2.jpg');
    expect(node2.querySelector('.ehD-viewer-full-status--error')).not.toBeNull();

    expect(node3.querySelector('.ehD-viewer-flow-img').getAttribute('src')).toBe('blob:flow-3');
    expect(node3.querySelector('.ehD-viewer-thumb-ph')).toBeNull();
    harness.widget.destroy();
  });

  it('shows the thumbnail background behind the unavailable overlay in continuous mode', () => {
    const harness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: pages },
      splitTotal: 4,
      settings: { 'viewer-reading': 'continuous', 'viewer-zoom': true },
      viewerFlowImages: {
        1: { loading: false, error: '', src: 'blob:flow-1', mode: 'resample', fallback: false },
        2: { loading: false, error: '', src: '', unavailable: true, mode: 'resample', fallback: false },
      },
    });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    const node2 = harness.shadow.querySelector('.ehD-viewer-flow-page[data-flow-page="2"]');
    expect(node2.querySelector('.ehD-viewer-thumb-ph .ehD-viewer-thumb-ph-bg img').getAttribute('src')).toBe('https://ehgt.org/t/2.jpg');
    expect(node2.querySelector('.ehD-viewer-full-pill').textContent).toBe('#2');
    harness.widget.destroy();
  });

  it('re-hydrates the sprite placeholder crop to the measured flow page size on resize', () => {
    const harness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: pages },
      splitTotal: 4,
      settings: { 'viewer-reading': 'continuous', 'viewer-zoom': true },
      viewerFlowImages: {
        1: { loading: true, error: '', src: '', mode: 'resample', fallback: false },
        2: { loading: true, error: '', src: '', mode: 'resample', fallback: false },
      },
    });
    harness.widget.openViewer({ source: 'queue', id: queue[0].id, page: 1, detailKey: queue[0].id });
    const node = harness.shadow.querySelector('.ehD-viewer-flow-page[data-flow-page="1"]');
    Object.defineProperty(node, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(node, 'clientHeight', { configurable: true, value: 566 });
    window.dispatchEvent(new Event('resize'));
    const placeholder = node.querySelector('.ehD-viewer-thumb-ph');
    expect(placeholder.getAttribute('data-ph-box-w')).toBe('400');
    expect(placeholder.getAttribute('data-ph-box-h')).toBe('566');
    expect(placeholder.querySelector('.ehD-sprite-inner').getAttribute('style')).toContain('transform:scale(2)');
    harness.widget.destroy();
  });
});

describe('viewer filmstrip hover preview', () => {
  const pages = {
    loading: false,
    error: '',
    pages: [
      { index: 1, name: '001.jpg', thumb: 'https://ehgt.org/sprite.webp', sprite: { x: 0, y: 0, w: 200, h: 280 }, url: 'https://e-hentai.org/s/a/1' },
      { index: 2, name: '002.jpg', thumb: 'https://ehgt.org/t/2.jpg', url: 'https://e-hentai.org/s/b/2' },
      { index: 3, name: '003.jpg', thumb: '', url: 'https://e-hentai.org/s/c/3' },
    ],
  };
  const queue = [
    makeItem(1, { totalPages: 3, pages: 3, thumb: 'https://ehgt.org/cover1.webp', thumbSprite: { x: 0, y: 0, w: 200, h: 280 } }),
    makeItem(2, { totalPages: 3, pages: 3, thumb: 'https://ehgt.org/cover2.jpg' }),
  ];

  function open(galleryIndex = 0) {
    const harness = createHarness({
      queue,
      pagesByKey: { [queue[0].id]: pages, [queue[1].id]: pages },
      splitTotal: 3,
      viewerFullImage: { loading: true, error: '', src: '' },
    });
    const item = queue[galleryIndex];
    harness.widget.openViewer({ source: 'queue', id: item.id, page: 1, detailKey: item.id });
    return harness;
  }

  function hover(el, relatedTarget) {
    el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, cancelable: true, relatedTarget: relatedTarget || null }));
  }

  function leave(el, relatedTarget) {
    el.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, cancelable: true, relatedTarget: relatedTarget || null }));
  }

  it('shows an enlarged preview above the hovered filmstrip thumbnail outside the scroll track', () => {
    const { shadow, widget } = open();
    const preview = shadow.querySelector('.ehD-viewer-strip-preview');
    expect(preview).not.toBeNull();
    expect(preview.hasAttribute('hidden')).toBe(true);
    expect(preview.parentElement).toBe(shadow.querySelector('.ehD-layer'));
    expect(shadow.querySelector('.ehD-viewer-strip-track .ehD-viewer-strip-preview')).toBeNull();

    const page2 = shadow.querySelector('.ehD-viewer-strip-page[data-page="2"]');
    page2.getBoundingClientRect = () => ({ left: 300, top: 700, width: 40, height: 66, right: 340, bottom: 766 });
    hover(page2);
    expect(preview.hasAttribute('hidden')).toBe(false);
    expect(preview.getAttribute('data-page')).toBe('2');
    expect(preview.querySelector('.ehD-viewer-strip-preview-frame img').getAttribute('src')).toBe('https://ehgt.org/t/2.jpg');
    expect(preview.querySelector('.ehD-viewer-strip-preview-cap').textContent).toBe('第 2 / 3 页');
    expect(preview.style.left).not.toBe('');
    expect(preview.style.top).not.toBe('');

    leave(page2, null);
    expect(preview.hasAttribute('hidden')).toBe(true);
    expect(preview.innerHTML).toBe('');

    const page1 = shadow.querySelector('.ehD-viewer-strip-page[data-page="1"]');
    hover(page1);
    expect(preview.hasAttribute('hidden')).toBe(false);
    expect(preview.querySelector('.ehD-viewer-strip-preview-frame .ehD-sprite-inner').getAttribute('style')).toContain('sprite.webp');
    expect(preview.querySelector('.ehD-viewer-strip-preview-frame img')).toBeNull();
    expect(preview.querySelector('.ehD-viewer-strip-preview-cap').textContent).toBe('第 1 / 3 页');

    leave(page1, page1.querySelector('.ehD-viewer-strip-thumb'));
    expect(preview.hasAttribute('hidden')).toBe(false);
    leave(page1, shadow.querySelector('.ehD-viewer-stage'));
    expect(preview.hasAttribute('hidden')).toBe(true);

    const page3 = shadow.querySelector('.ehD-viewer-strip-page[data-page="3"]');
    hover(page3);
    expect(preview.hasAttribute('hidden')).toBe(true);
    widget.destroy();
  });

  it('shows enlarged cover previews for the adjacent gallery buttons', () => {
    const first = open(0);
    const firstPreview = first.shadow.querySelector('.ehD-viewer-strip-preview');
    const nextCover = first.shadow.querySelector('.ehD-viewer-strip-cover[data-action="viewer-gallery-next"]');
    expect(nextCover).not.toBeNull();
    hover(nextCover);
    expect(firstPreview.hasAttribute('hidden')).toBe(false);
    expect(firstPreview.querySelector('.ehD-viewer-strip-preview-frame img').getAttribute('src')).toBe('https://ehgt.org/cover2.jpg');
    expect(firstPreview.querySelector('.ehD-viewer-strip-preview-cap').textContent).toBe('下一个画廊');
    leave(nextCover, null);
    expect(firstPreview.hasAttribute('hidden')).toBe(true);
    first.widget.destroy();

    const second = open(1);
    const secondPreview = second.shadow.querySelector('.ehD-viewer-strip-preview');
    const prevCover = second.shadow.querySelector('.ehD-viewer-strip-cover[data-action="viewer-gallery-prev"]');
    expect(prevCover).not.toBeNull();
    hover(prevCover);
    expect(secondPreview.hasAttribute('hidden')).toBe(false);
    expect(secondPreview.querySelector('.ehD-viewer-strip-preview-frame .ehD-sprite-inner').getAttribute('style')).toContain('cover1.webp');
    expect(secondPreview.querySelector('.ehD-viewer-strip-preview-frame img')).toBeNull();
    expect(secondPreview.querySelector('.ehD-viewer-strip-preview-cap').textContent).toBe('上一个画廊');
    leave(prevCover, null);
    expect(secondPreview.hasAttribute('hidden')).toBe(true);
    second.widget.destroy();
  });

  it('keeps the preview across a re-render for the hovered page and hides it on scroll or close', () => {
    const { shadow, ui, widget } = open();
    const preview = shadow.querySelector('.ehD-viewer-strip-preview');
    hover(shadow.querySelector('.ehD-viewer-strip-page[data-page="2"]'));
    expect(preview.hasAttribute('hidden')).toBe(false);

    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(ui.viewer.page).toBe(2);
    expect(preview.hasAttribute('hidden')).toBe(false);
    expect(preview.getAttribute('data-page')).toBe('2');
    expect(preview.querySelector('.ehD-viewer-strip-preview-cap').textContent).toBe('第 2 / 3 页');

    leave(shadow.querySelector('.ehD-viewer-strip-page[data-page="2"]'), null);
    expect(preview.hasAttribute('hidden')).toBe(true);

    hover(shadow.querySelector('.ehD-viewer-strip-page[data-page="2"]'));
    expect(preview.hasAttribute('hidden')).toBe(false);
    shadow.querySelector('.ehD-viewer-strip-track').dispatchEvent(new Event('scroll'));
    expect(preview.hasAttribute('hidden')).toBe(true);

    hover(shadow.querySelector('.ehD-viewer-strip-page[data-page="2"]'));
    expect(preview.hasAttribute('hidden')).toBe(false);
    shadow.querySelector('.ehD-viewer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(ui.viewer).toBeNull();
    expect(preview.hasAttribute('hidden')).toBe(true);
    expect(preview.innerHTML).toBe('');
    widget.destroy();
  });

  it('does not show the hover preview on devices without hover support', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = (query) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} });
    try {
      const { shadow, widget } = open();
      const preview = shadow.querySelector('.ehD-viewer-strip-preview');
      hover(shadow.querySelector('.ehD-viewer-strip-page[data-page="2"]'));
      expect(preview.hasAttribute('hidden')).toBe(true);
      widget.destroy();
    }
    finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
