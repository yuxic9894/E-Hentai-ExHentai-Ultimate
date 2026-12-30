import { describe, it, expect, vi, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { mountListingButtons } from '../src/ui/listing-buttons.js';

const windows = [];

function setup(html, refs, overrides = {}) {
  const dom = new JSDOM(html, { url: 'https://e-hentai.org/' });
  windows.push(dom.window);
  const doc = dom.window.document;
  const onToggle = vi.fn();
  const onStart = vi.fn();
  const onView = vi.fn();
  const onAddAll = vi.fn();
  const api = mountListingButtons({
    document: doc,
    getRefs: () => refs,
    getItem: overrides.getItem,
    isInList: overrides.isInList || (() => false),
    onToggle,
    onStart,
    onView,
    onAddAll,
  });
  return { dom, doc, api, onToggle, onStart, onView, onAddAll };
}

afterEach(() => {
  while (windows.length) windows.pop().close();
});

const refs = [
  { gid: '4436004', token: '3e11107b4c', url: 'https://e-hentai.org/g/4436004/3e11107b4c/', title: 'First', pages: 2 },
  { gid: '4436003', token: '222b534d34', url: 'https://e-hentai.org/g/4436003/222b534d34/', title: 'Second', pages: 3 },
];

const views = [
  {
    name: 'thumbnail',
    html: `<!DOCTYPE html><html><body><div class="itg gld">
<div class="gl1t"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><div class="gl4t glname glink">Thumb</div></a><div class="gl3t"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><img src="x"></a></div></div>
</div></body></html>`,
    host: '.gl3t',
    thumbHost: true,
  },
  {
    name: 'extended',
    html: `<!DOCTYPE html><html><body><table class="itg glte"><tr>
<td class="gl1e"><div><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><img src="x"></a></div></td>
<td class="gl2e"><div><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><div class="gl4e glname">Extended</div></a></div></td>
</tr></table></body></html>`,
    host: 'td.gl1e > div',
    thumbHost: true,
  },
  {
    name: 'compact',
    html: `<!DOCTYPE html><html><body><table class="itg gltc"><tr>
<td class="gl2c"><div class="glthumb"><img src="x"></div></td>
<td class="gl3c glname"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><div class="glink">Compact</div></a></td>
</tr></table></body></html>`,
    host: 'td.gl3c',
    thumbHost: false,
  },
  {
    name: 'minimal',
    html: `<!DOCTYPE html><html><body><table class="itg gltm"><tr>
<td class="gl2m"><div class="glthumb"><img src="x"></div></td>
<td class="gl3m glname"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><div class="glink">Minimal</div></a></td>
</tr></table></body></html>`,
    host: 'td.gl3m',
    thumbHost: false,
  },
];

describe('listing buttons', () => {
  for (const view of views) {
    it(`injects add and eye view buttons in ${view.name} view`, () => {
      const { dom, doc, api, onToggle, onView } = setup(view.html, refs);
      const add = doc.querySelector('.ehD-add-btn');
      const viewBtn = doc.querySelector('.ehD-view-btn');
      expect(add).not.toBeNull();
      expect(viewBtn).not.toBeNull();
      expect(add.getAttribute('data-ehd-add')).toBe('4436004');
      expect(viewBtn.getAttribute('data-ehd-view')).toBe('4436004');
      expect(add.nextElementSibling).toBe(viewBtn);
      expect(viewBtn.getAttribute('aria-label')).toBe('图片浏览');
      expect(viewBtn.getAttribute('title')).toBe('图片浏览');
      expect(viewBtn.querySelector('svg')).not.toBeNull();
      expect(viewBtn.innerHTML).toContain('<circle cx="12" cy="12" r="3"');
      expect(add.closest('a')).toBeNull();
      expect(viewBtn.closest('a')).toBeNull();
      const host = doc.querySelector(view.host);
      expect(host.classList.contains('ehD-thumb-host')).toBe(view.thumbHost);
      expect(add.parentElement).toBe(host);
      expect(viewBtn.parentElement).toBe(host);

      const viewEvent = new dom.window.MouseEvent('click', { bubbles: true, cancelable: true });
      expect(viewBtn.dispatchEvent(viewEvent)).toBe(false);
      expect(onView).toHaveBeenCalledWith('4436004');
      expect(onToggle).not.toHaveBeenCalled();

      add.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(onToggle).toHaveBeenCalledWith('4436004');
      api.destroy();
    });
  }

  it('repairs missing view buttons and mounts buttons for infinite-scroll items', () => {
    const html = `<!DOCTYPE html><html><body><div class="itg gld">
<div class="gl1t"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><div class="gl4t glname glink">Thumb</div></a><div class="gl3t"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><img src="x"></a></div></div>
</div></body></html>`;
    const { doc, api } = setup(html, refs);
    expect(doc.querySelectorAll('.ehD-add-btn').length).toBe(1);
    expect(doc.querySelectorAll('.ehD-view-btn').length).toBe(1);

    doc.querySelector('.ehD-view-btn').remove();
    api.mount();
    expect(doc.querySelectorAll('.ehD-view-btn').length).toBe(1);
    expect(doc.querySelector('.ehD-add-btn').nextElementSibling).toBe(doc.querySelector('.ehD-view-btn'));

    const grid = doc.querySelector('.itg.gld');
    const item = doc.createElement('div');
    item.className = 'gl1t';
    item.innerHTML = '<a href="https://e-hentai.org/g/4436003/222b534d34/"><div class="gl4t glname glink">Second</div></a><div class="gl3t"><a href="https://e-hentai.org/g/4436003/222b534d34/"><img src="x"></a></div>';
    grid.appendChild(item);
    api.mount();
    expect(doc.querySelectorAll('.ehD-add-btn').length).toBe(2);
    expect(doc.querySelectorAll('.ehD-view-btn').length).toBe(2);
    expect(doc.querySelectorAll('[data-ehd-add="4436004"]').length).toBe(1);
    expect(doc.querySelectorAll('[data-ehd-view="4436004"]').length).toBe(1);
    expect(doc.querySelector('[data-ehd-view="4436003"]')).not.toBeNull();

    api.destroy();
    expect(doc.querySelectorAll('.ehD-add-btn, .ehD-view-btn').length).toBe(0);
    expect(doc.querySelector('.ehD-listing-bar')).toBeNull();
  });

  it('calls onMount before reading refs so late listing refs are injected', () => {
    const html = `<!DOCTYPE html><html><body><div class="itg gld">
<div class="gl1t"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><div class="gl4t glname glink">Thumb</div></a><div class="gl3t"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><img src="x"></a></div></div>
</div></body></html>`;
    const dom = new JSDOM(html, { url: 'https://e-hentai.org/' });
    windows.push(dom.window);
    const doc = dom.window.document;
    let currentRefs = [];
    const onMount = vi.fn(() => {
      currentRefs = refs.slice(0, 1);
    });
    const api = mountListingButtons({
      document: doc,
      getRefs: () => currentRefs,
      onMount,
      onToggle: vi.fn(),
      onView: vi.fn(),
      onAddAll: vi.fn(),
    });
    expect(onMount).toHaveBeenCalledTimes(1);
    expect(doc.querySelectorAll('.ehD-add-btn').length).toBe(1);
    expect(doc.querySelectorAll('.ehD-view-btn').length).toBe(1);
    expect(doc.querySelector('.ehD-page-addall').textContent).toContain('添加本页全部 (1)');
    api.destroy();
  });

  it('syncs add state and view labels on refresh', () => {
    let added = false;
    const { doc, api } = setup(views[0].html, refs, { isInList: () => added });
    const add = doc.querySelector('.ehD-add-btn');
    const viewBtn = doc.querySelector('.ehD-view-btn');
    expect(add.getAttribute('aria-pressed')).toBe('false');
    added = true;
    api.refresh();
    expect(add.getAttribute('aria-pressed')).toBe('true');
    expect(add.getAttribute('aria-label')).toBe('已加入清单');
    expect(viewBtn.getAttribute('aria-label')).toBe('图片浏览');
    api.destroy();
  });

  it('renders not-added, added and downloaded states with matching labels and icons', () => {
    let item = null;
    const { doc, api } = setup(views[0].html, refs, { getItem: () => item });
    const add = doc.querySelector('.ehD-add-btn');
    expect(add.getAttribute('data-add-state')).toBe('none');
    expect(add.getAttribute('aria-pressed')).toBe('false');
    expect(add.getAttribute('aria-label')).toBe('加入清单');
    expect(add.getAttribute('title')).toBe('加入清单');
    expect(add.innerHTML).toContain('M12 5v14M5 12h14');

    for (const status of ['queued', 'downloading', 'paused', 'failed']) {
      item = { status };
      api.refresh();
      expect(add.getAttribute('data-add-state'), status).toBe('added');
      expect(add.getAttribute('aria-pressed'), status).toBe('true');
      expect(add.getAttribute('aria-label'), status).toBe('已加入清单');
      expect(add.getAttribute('title'), status).toBe('已加入清单');
      expect(add.innerHTML, status).toContain('M12 3v12');
      expect(add.innerHTML, status).not.toContain('m5 12 5 5L20 7');
    }

    item = { status: 'done' };
    api.refresh();
    expect(add.getAttribute('data-add-state')).toBe('done');
    expect(add.getAttribute('aria-pressed')).toBe('true');
    expect(add.getAttribute('aria-label')).toBe('已下载');
    expect(add.getAttribute('title')).toBe('已下载');
    expect(add.innerHTML).toContain('m5 12 5 5L20 7');
    expect(add.innerHTML).not.toContain('M12 3v12');

    item = null;
    api.refresh();
    expect(add.getAttribute('data-add-state')).toBe('none');
    expect(add.getAttribute('aria-pressed')).toBe('false');
    expect(add.getAttribute('aria-label')).toBe('加入清单');
    expect(add.innerHTML).toContain('M12 5v14M5 12h14');
    api.destroy();
  });
});

describe('listing buttons three-step add flow', () => {
  const PLUS_PATH = 'M12 5v14M5 12h14';
  const DOWNLOAD_PATH = 'M12 3v12';
  const CHECK_PATH = 'm5 12 5 5L20 7';
  const TRASH_PATH = 'M3.2 6.3h10.6';
  const QUESTION_PATH = 'M15.9 5.4';

  const twoItemsHtml = `<!DOCTYPE html><html><body><div class="itg gld">
<div class="gl1t"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><div class="gl4t glname glink">First</div></a><div class="gl3t"><a href="https://e-hentai.org/g/4436004/3e11107b4c/"><img src="x"></a></div></div>
<div class="gl1t"><a href="https://e-hentai.org/g/4436003/222b534d34/"><div class="gl4t glname glink">Second</div></a><div class="gl3t"><a href="https://e-hentai.org/g/4436003/222b534d34/"><img src="x"></a></div></div>
</div></body></html>`;

  function setupFlow(html, initialItems = {}, callbacks = {}) {
    const dom = new JSDOM(html, { url: 'https://e-hentai.org/' });
    windows.push(dom.window);
    const doc = dom.window.document;
    const items = { ...initialItems };
    const toggles = [];
    const starts = [];
    const rangeRequests = [];
    const rangeAnchors = [];
    const api = mountListingButtons({
      document: doc,
      getRefs: () => refs,
      getItem: (gid) => items[gid] || null,
      onToggle: (gid) => {
        toggles.push(gid);
        if (callbacks.onToggle) callbacks.onToggle(gid, items);
      },
      onStart: (gid, item) => {
        starts.push({ gid, item });
        if (callbacks.onStart) callbacks.onStart(gid, items);
      },
      onView: vi.fn(),
      onAddAll: vi.fn(),
      onRangeRequest: (gid, item, anchorRect) => {
        rangeRequests.push({ gid, item });
        rangeAnchors.push(anchorRect);
        if (callbacks.onRangeRequest) callbacks.onRangeRequest(gid, item);
      },
    });
    const clickAdd = (gid) => {
      const btn = doc.querySelector(`.ehD-add-btn[data-ehd-add="${gid}"]`);
      btn.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
      return btn;
    };
    const pointerEvent = (type, x = 100, y = 100, init = {}) => new dom.window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, ...init });
    const press = (gid, ms = 2000) => {
      const btn = doc.querySelector(`.ehD-add-btn[data-ehd-add="${gid}"]`);
      btn.dispatchEvent(pointerEvent('pointerdown', 100, 100));
      vi.advanceTimersByTime(ms);
      btn.dispatchEvent(pointerEvent('pointerup', 100, 100));
      const release = new dom.window.MouseEvent('click', { bubbles: true, cancelable: true });
      btn.dispatchEvent(release);
      return { btn, release };
    };
    return { dom, doc, api, items, toggles, starts, rangeRequests, rangeAnchors, clickAdd, pointerEvent, press };
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it('adds on first click, starts the download on second, confirms on third and removes on confirm', () => {
    vi.useFakeTimers();
    const h = setupFlow(views[0].html, {}, {
      onToggle: (gid, items) => {
        if (!items[gid]) items[gid] = { status: 'queued' };
        else if (items[gid].status !== 'downloading') delete items[gid];
      },
      onStart: (gid, items) => {
        items[gid] = { status: 'downloading' };
      },
    });
    const add = h.doc.querySelector('.ehD-add-btn[data-ehd-add="4436004"]');
    expect(add.getAttribute('data-add-state')).toBe('none');

    h.clickAdd('4436004');
    expect(h.toggles).toEqual(['4436004']);
    expect(h.starts).toEqual([]);
    expect(add.getAttribute('data-add-state')).toBe('added');
    expect(add.getAttribute('aria-pressed')).toBe('true');
    expect(add.getAttribute('aria-label')).toBe('已加入清单');
    expect(add.getAttribute('title')).toBe('已加入清单');
    expect(add.innerHTML).toContain(DOWNLOAD_PATH);
    expect(h.items['4436004']).toEqual({ status: 'queued' });

    h.clickAdd('4436004');
    expect(h.toggles).toEqual(['4436004']);
    expect(h.starts.length).toBe(1);
    expect(h.starts[0].gid).toBe('4436004');
    expect(h.starts[0].item).toEqual({ status: 'queued' });
    expect(add.getAttribute('data-add-state')).toBe('added');
    expect(add.innerHTML).toContain(DOWNLOAD_PATH);

    h.clickAdd('4436004');
    expect(h.toggles.length).toBe(1);
    expect(h.starts.length).toBe(1);
    expect(add.getAttribute('data-add-state')).toBe('confirm');
    expect(add.getAttribute('aria-pressed')).toBe('true');
    expect(add.getAttribute('aria-label')).toBe('确认移除？');
    expect(add.getAttribute('title')).toBe('确认移除？');
    expect(add.innerHTML).toContain(TRASH_PATH);
    expect(add.innerHTML).toContain(QUESTION_PATH);
    expect(add.innerHTML).not.toContain(DOWNLOAD_PATH);
    expect(h.items['4436004']).toEqual({ status: 'downloading' });

    vi.advanceTimersByTime(2999);
    expect(add.getAttribute('data-add-state')).toBe('confirm');
    vi.advanceTimersByTime(1);
    expect(add.getAttribute('data-add-state')).toBe('added');
    expect(add.getAttribute('aria-label')).toBe('已加入清单');
    expect(add.innerHTML).toContain(DOWNLOAD_PATH);

    h.clickAdd('4436004');
    expect(add.getAttribute('data-add-state')).toBe('confirm');
    h.clickAdd('4436004');
    expect(h.toggles).toEqual(['4436004', '4436004']);
    expect(add.getAttribute('data-add-state')).toBe('added');
    expect(add.getAttribute('aria-label')).toBe('已加入清单');
    expect(h.items['4436004']).toEqual({ status: 'downloading' });

    h.items['4436004'] = { status: 'failed' };
    h.api.refresh();
    expect(add.getAttribute('data-add-state')).toBe('added');
    h.clickAdd('4436004');
    expect(add.getAttribute('data-add-state')).toBe('confirm');
    h.clickAdd('4436004');
    expect(h.toggles).toEqual(['4436004', '4436004', '4436004']);
    expect(h.items['4436004']).toBeUndefined();
    expect(add.getAttribute('data-add-state')).toBe('none');
    expect(add.getAttribute('aria-pressed')).toBe('false');
    expect(add.getAttribute('aria-label')).toBe('加入清单');
    expect(add.getAttribute('title')).toBe('加入清单');
    expect(add.innerHTML).toContain(PLUS_PATH);
    h.api.destroy();
  });

  it('enters confirm directly for done items, restores the green check after 3s and removes on confirm', () => {
    vi.useFakeTimers();
    const h = setupFlow(views[0].html, { '4436004': { status: 'done' } }, {
      onToggle: (gid, items) => { delete items[gid]; },
    });
    const add = h.doc.querySelector('.ehD-add-btn[data-ehd-add="4436004"]');
    expect(add.getAttribute('data-add-state')).toBe('done');
    expect(add.getAttribute('aria-label')).toBe('已下载');
    expect(add.innerHTML).toContain(CHECK_PATH);

    h.clickAdd('4436004');
    expect(h.toggles).toEqual([]);
    expect(h.starts).toEqual([]);
    expect(add.getAttribute('data-add-state')).toBe('confirm');
    expect(add.getAttribute('aria-pressed')).toBe('true');
    expect(add.getAttribute('aria-label')).toBe('确认移除？');
    expect(add.getAttribute('title')).toBe('确认移除？');
    expect(add.innerHTML).toContain(TRASH_PATH);
    expect(add.innerHTML).toContain(QUESTION_PATH);

    vi.advanceTimersByTime(2999);
    expect(add.getAttribute('data-add-state')).toBe('confirm');
    vi.advanceTimersByTime(1);
    expect(add.getAttribute('data-add-state')).toBe('done');
    expect(add.getAttribute('aria-label')).toBe('已下载');
    expect(add.innerHTML).toContain(CHECK_PATH);

    h.clickAdd('4436004');
    expect(add.getAttribute('data-add-state')).toBe('confirm');
    h.clickAdd('4436004');
    expect(h.toggles).toEqual(['4436004']);
    expect(h.items['4436004']).toBeUndefined();
    expect(add.getAttribute('data-add-state')).toBe('none');
    expect(add.getAttribute('aria-label')).toBe('加入清单');
    expect(add.innerHTML).toContain(PLUS_PATH);
    h.api.destroy();
  });

  it('scopes confirm to a single gid and resets the 3s timer when another item is clicked', () => {
    vi.useFakeTimers();
    const h = setupFlow(twoItemsHtml, { '4436004': { status: 'queued' }, '4436003': { status: 'done' } }, {
      onToggle: (gid, items) => { delete items[gid]; },
      onStart: (gid, items) => { items[gid] = { status: 'downloading' }; },
    });
    const first = () => h.doc.querySelector('.ehD-add-btn[data-ehd-add="4436004"]');
    const second = () => h.doc.querySelector('.ehD-add-btn[data-ehd-add="4436003"]');

    h.clickAdd('4436004');
    expect(h.starts.length).toBe(1);
    h.clickAdd('4436004');
    expect(first().getAttribute('data-add-state')).toBe('confirm');
    expect(second().getAttribute('data-add-state')).toBe('done');
    vi.advanceTimersByTime(2000);

    h.clickAdd('4436003');
    expect(second().getAttribute('data-add-state')).toBe('confirm');
    expect(first().getAttribute('data-add-state')).toBe('added');
    vi.advanceTimersByTime(2000);
    expect(second().getAttribute('data-add-state')).toBe('confirm');
    vi.advanceTimersByTime(1000);
    expect(second().getAttribute('data-add-state')).toBe('done');
    expect(first().getAttribute('data-add-state')).toBe('added');

    h.clickAdd('4436003');
    expect(second().getAttribute('data-add-state')).toBe('confirm');
    h.clickAdd('4436004');
    expect(first().getAttribute('data-add-state')).toBe('confirm');
    expect(second().getAttribute('data-add-state')).toBe('done');
    h.api.destroy();
  });

  it('syncs with queue changes and clears confirm and steps when items disappear', () => {
    vi.useFakeTimers();
    const h = setupFlow(views[0].html, {}, {
      onToggle: (gid, items) => {
        if (!items[gid]) items[gid] = { status: 'queued' };
        else delete items[gid];
      },
      onStart: (gid, items) => { items[gid] = { status: 'downloading' }; },
    });
    const add = h.doc.querySelector('.ehD-add-btn[data-ehd-add="4436004"]');
    h.clickAdd('4436004');
    expect(add.getAttribute('data-add-state')).toBe('added');
    h.clickAdd('4436004');
    expect(h.starts.length).toBe(1);
    h.clickAdd('4436004');
    expect(add.getAttribute('data-add-state')).toBe('confirm');

    delete h.items['4436004'];
    h.api.refresh();
    expect(add.getAttribute('data-add-state')).toBe('none');
    expect(add.getAttribute('aria-pressed')).toBe('false');
    expect(add.getAttribute('aria-label')).toBe('加入清单');
    expect(add.innerHTML).toContain(PLUS_PATH);
    vi.advanceTimersByTime(3000);
    expect(add.getAttribute('data-add-state')).toBe('none');

    h.items['4436004'] = { status: 'queued' };
    h.api.refresh();
    expect(add.getAttribute('data-add-state')).toBe('added');
    h.clickAdd('4436004');
    expect(h.starts.length).toBe(2);
    expect(add.getAttribute('data-add-state')).toBe('added');
    h.clickAdd('4436004');
    expect(add.getAttribute('data-add-state')).toBe('confirm');

    h.items['4436004'] = { status: 'done' };
    vi.advanceTimersByTime(3000);
    expect(add.getAttribute('data-add-state')).toBe('done');
    expect(add.getAttribute('aria-label')).toBe('已下载');
    expect(add.innerHTML).toContain(CHECK_PATH);
    h.api.destroy();
  });

  it('clears the confirm timer on destroy', () => {
    vi.useFakeTimers();
    const h = setupFlow(views[0].html, { '4436004': { status: 'done' } });
    h.clickAdd('4436004');
    expect(h.doc.querySelector('.ehD-add-btn').getAttribute('data-add-state')).toBe('confirm');
    h.api.destroy();
    expect(() => vi.advanceTimersByTime(3000)).not.toThrow();
  });

  it('opens the range dialog after a 2s long press with the button rect, suppresses the release click and keeps short clicks working', () => {
    vi.useFakeTimers();
    const h = setupFlow(views[0].html, {}, {
      onToggle: (gid, items) => { if (!items[gid]) items[gid] = { status: 'queued' }; },
    });
    const btn = h.doc.querySelector('.ehD-add-btn[data-ehd-add="4436004"]');
    btn.getBoundingClientRect = () => ({ left: 300, top: 200, width: 24, height: 24, right: 324, bottom: 224 });
    btn.dispatchEvent(h.pointerEvent('pointerdown', 100, 100));
    expect(btn.classList.contains('ehD-longpress-pressing')).toBe(true);
    vi.advanceTimersByTime(1999);
    expect(h.rangeRequests).toEqual([]);
    expect(h.toggles).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(h.rangeRequests).toEqual([{ gid: '4436004', item: null }]);
    expect(h.rangeAnchors).toEqual([{ left: 300, top: 200, width: 24, height: 24, right: 324, bottom: 224 }]);
    expect(btn.classList.contains('ehD-longpress-pressing')).toBe(false);
    btn.dispatchEvent(h.pointerEvent('pointerup', 100, 100));
    const release = new h.dom.window.MouseEvent('click', { bubbles: true, cancelable: true });
    btn.dispatchEvent(release);
    expect(release.defaultPrevented).toBe(true);
    expect(h.toggles).toEqual([]);
    expect(h.items['4436004']).toBeUndefined();
    expect(btn.getAttribute('data-add-state')).toBe('none');

    btn.dispatchEvent(h.pointerEvent('pointerdown', 100, 100));
    vi.advanceTimersByTime(800);
    btn.dispatchEvent(h.pointerEvent('pointerup', 100, 100));
    h.clickAdd('4436004');
    expect(h.toggles).toEqual(['4436004']);
    expect(btn.getAttribute('data-add-state')).toBe('added');
    h.api.destroy();
  });

  it('passes queued items to onRangeRequest and cancels on pointerup, pointercancel, pointerleave, movement and scroll', () => {
    vi.useFakeTimers();
    const h = setupFlow(views[0].html, { '4436004': { status: 'queued' } });
    const btn = h.doc.querySelector('.ehD-add-btn[data-ehd-add="4436004"]');
    const cancelCases = [
      ['pointerup', () => btn.dispatchEvent(h.pointerEvent('pointerup', 100, 100))],
      ['pointercancel', () => btn.dispatchEvent(h.pointerEvent('pointercancel', 100, 100))],
      ['pointerleave', () => btn.dispatchEvent(new h.dom.window.MouseEvent('pointerleave', { bubbles: false, cancelable: false }))],
      ['move 11px', () => btn.dispatchEvent(h.pointerEvent('pointermove', 111, 100))],
      ['scroll', () => h.doc.dispatchEvent(new h.dom.window.Event('scroll'))],
    ];
    for (const [name, cancel] of cancelCases) {
      btn.dispatchEvent(h.pointerEvent('pointerdown', 100, 100));
      expect(btn.classList.contains('ehD-longpress-pressing'), name).toBe(true);
      cancel();
      expect(btn.classList.contains('ehD-longpress-pressing'), name).toBe(false);
      vi.advanceTimersByTime(2000);
      expect(h.rangeRequests, name).toEqual([]);
    }

    btn.dispatchEvent(h.pointerEvent('pointerdown', 100, 100));
    btn.dispatchEvent(h.pointerEvent('pointermove', 108, 105));
    vi.advanceTimersByTime(2000);
    expect(h.rangeRequests).toEqual([{ gid: '4436004', item: { status: 'queued' } }]);
    h.api.destroy();
  });

  it('prevents the context menu while pressing, ignores right clicks and cleans up on destroy', () => {
    vi.useFakeTimers();
    const h = setupFlow(views[0].html, {});
    const btn = h.doc.querySelector('.ehD-add-btn[data-ehd-add="4436004"]');
    const idleMenu = new h.dom.window.MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    btn.dispatchEvent(idleMenu);
    expect(idleMenu.defaultPrevented).toBe(false);

    btn.dispatchEvent(h.pointerEvent('pointerdown', 100, 100));
    const menu = new h.dom.window.MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    btn.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
    btn.dispatchEvent(h.pointerEvent('pointerup', 100, 100));

    btn.dispatchEvent(h.pointerEvent('pointerdown', 100, 100, { button: 2 }));
    vi.advanceTimersByTime(2000);
    expect(h.rangeRequests).toEqual([]);

    btn.dispatchEvent(h.pointerEvent('pointerdown', 100, 100));
    h.api.destroy();
    expect(btn.classList.contains('ehD-longpress-pressing')).toBe(false);
    expect(() => vi.advanceTimersByTime(2000)).not.toThrow();
    expect(h.rangeRequests).toEqual([]);
  });
});
