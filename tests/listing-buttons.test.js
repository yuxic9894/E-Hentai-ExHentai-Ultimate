import { describe, it, expect, vi, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { mountListingButtons } from '../src/ui/listing-buttons.js';

const windows = [];

function setup(html, refs, overrides = {}) {
  const dom = new JSDOM(html, { url: 'https://e-hentai.org/' });
  windows.push(dom.window);
  const doc = dom.window.document;
  const onToggle = vi.fn();
  const onView = vi.fn();
  const onAddAll = vi.fn();
  const api = mountListingButtons({
    document: doc,
    getRefs: () => refs,
    getItem: overrides.getItem,
    isInList: overrides.isInList || (() => false),
    onToggle,
    onView,
    onAddAll,
  });
  return { dom, doc, api, onToggle, onView, onAddAll };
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
