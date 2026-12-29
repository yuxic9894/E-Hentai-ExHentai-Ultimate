import { describe, it, expect, afterEach } from 'vitest';
import { collectVisibleDetailPages, visiblePagesForList } from '../src/ui/detail-visibility.js';

function rect(top, bottom, left = 0, right = 400) {
  return { top, bottom, left, right, width: right - left, height: bottom - top };
}

function mockRect(el, value) {
  el.getBoundingClientRect = () => (typeof value === 'function' ? value() : value);
}

function makeList(key, options = {}) {
  const root = document.createElement('div');
  root.className = options.rootClass || 'ehD-current-pages';
  if (key !== undefined) root.setAttribute('data-page-list-key', key);
  const pages = document.createElement('div');
  pages.className = 'ehD-split-pages';
  pages.style.overflowY = options.pagesOverflow || 'auto';
  root.appendChild(pages);
  const rowAttr = options.rowAttr || 'data-current-page';
  const count = options.count || 6;
  const rows = [];
  for (let i = 1; i <= count; i++) {
    const row = document.createElement('div');
    row.className = 'ehD-split-page';
    row.setAttribute(rowAttr, String(i));
    pages.appendChild(row);
    rows.push(row);
  }
  document.body.appendChild(root);
  return { root, pages, rows };
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('detail visibility', () => {
  it('returns only page rows intersecting the scrollable list box', () => {
    const { root, pages, rows } = makeList('current:1', { count: 6 });
    mockRect(pages, rect(100, 300));
    mockRect(rows[0], rect(40, 80));
    mockRect(rows[1], rect(90, 130));
    mockRect(rows[2], rect(130, 170));
    mockRect(rows[3], rect(260, 300));
    mockRect(rows[4], rect(300, 340));
    mockRect(rows[5], rect(340, 380));
    expect(visiblePagesForList(root, window)).toEqual([2, 3, 4]);
  });

  it('clips visible rows by scrollable ancestors and supports split page rows', () => {
    const detail = document.createElement('div');
    detail.className = 'ehD-split-detail';
    detail.setAttribute('data-page-list-key', 'item-1');
    detail.style.overflowY = 'auto';
    const pages = document.createElement('div');
    pages.className = 'ehD-split-pages';
    pages.style.overflowY = 'visible';
    detail.appendChild(pages);
    const rows = [];
    for (let i = 1; i <= 5; i++) {
      const row = document.createElement('div');
      row.setAttribute('data-split-page', String(i));
      pages.appendChild(row);
      rows.push(row);
    }
    document.body.appendChild(detail);
    mockRect(pages, rect(100, 700));
    mockRect(detail, rect(100, 200));
    rows.forEach((row, index) => mockRect(row, rect(100 + index * 50, 150 + index * 50)));
    expect(collectVisibleDetailPages(document)).toEqual([{ key: 'item-1', pages: [1, 2] }]);
  });

  it('ignores lists without a key and lists with no laid-out rows', () => {
    const noKey = makeList(undefined);
    mockRect(noKey.pages, rect(100, 300));
    mockRect(noKey.rows[0], rect(100, 140));
    makeList('current:2');
    expect(collectVisibleDetailPages(document)).toEqual([{ key: 'current:2', pages: [] }]);
  });

  it('merges duplicate list keys and includes a root element that itself carries the key', () => {
    const first = makeList('current:3', { count: 2 });
    mockRect(first.pages, rect(0, 100));
    mockRect(first.rows[0], rect(0, 40));
    mockRect(first.rows[1], rect(40, 80));
    const second = makeList('current:3', { count: 2 });
    mockRect(second.pages, rect(0, 100));
    mockRect(second.rows[0], rect(0, 40));
    mockRect(second.rows[1], rect(40, 80));
    const wrapper = document.createElement('div');
    wrapper.setAttribute('data-page-list-key', 'current:3');
    wrapper.appendChild(second.root);
    const entries = collectVisibleDetailPages(wrapper);
    expect(entries).toEqual([{ key: 'current:3', pages: [1, 2] }]);
  });
});
