import { describe, it, expect, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { createPageListLoader } from '../src/core/page-list-loader.js';

const ref = {
  gid: '12345',
  token: 'abcdef0123',
  url: 'https://e-hentai.org/g/12345/abcdef0123/',
  host: 'e-hentai.org',
};

function thumbPageHtml(thumbPage, totalThumbPages, totalPages, perPage = 20) {
  const start = thumbPage * perPage;
  const count = Math.max(0, Math.min(perPage, totalPages - start));
  let gdt = '';
  for (let i = 1; i <= count; i++) {
    const pageNo = start + i;
    gdt += `<a href="https://e-hentai.org/s/x${pageNo}/12345-${pageNo}"><div title="Page ${pageNo}: img_${pageNo}.jpg" style="width:200px;height:267px;background:transparent url(https://ehgt.org/c2/key/12345-${thumbPage}.webp) -${(i - 1) * 200}px 0 no-repeat"></div></a>`;
  }
  let ptt = '';
  for (let p = 0; p < totalThumbPages; p++) ptt += `<td><a href="?p=${p}">${p + 1}</a></td>`;
  return `<!DOCTYPE html><html><head><title>Gallery</title></head><body>
<h1 id="gn">Gallery</h1>
<div id="gdd"><table><tr><td class="gdt1">Length:</td><td class="gdt2">${totalPages} pages</td></tr></table></div>
<div id="gdt" class="gt200">${gdt}</div>
<table class="ptt"><tr>${ptt}</tr></table>
</body></html>`;
}

function makeFetch(totalThumbPages, totalPages, perPage = 20) {
  return vi.fn((url) => {
    const match = url.match(/\?p=(\d+)/);
    const thumbPage = match ? Number(match[1]) : 0;
    return {
      promise: Promise.resolve({ status: 200, responseText: thumbPageHtml(thumbPage, totalThumbPages, totalPages, perPage), url }),
      abort: vi.fn(),
    };
  });
}

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('createPageListLoader', () => {
  it('loads the base page and keeps loading every remaining thumbnail page every 2s until complete', async () => {
    vi.useFakeTimers();
    try {
      const fetchPage = makeFetch(5, 100);
      const updates = [];
      const loader = createPageListLoader(ref, {
        fetchPage,
        doc: null,
        location: null,
        onUpdate: (state) => updates.push({ pages: state.pages.length, complete: state.complete, loading: state.loading }),
      });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      expect(fetchPage).toHaveBeenCalledTimes(1);
      expect(fetchPage.mock.calls[0][0]).toBe(ref.url);
      let state = loader.getState();
      expect(state.pages.map((page) => page.index)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
      expect(state.complete).toBe(false);
      expect(state.loading).toBe(true);
      expect(state.pageCount).toBe(5);
      expect(state.perPage).toBe(20);
      expect(state.totalPages).toBe(100);

      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchPage).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(fetchPage.mock.calls[1][0]).toBe(ref.url + '?p=1');
      await flush();
      state = loader.getState();
      expect(state.pages.map((page) => page.index)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
      expect(state.pages[20].name).toBe('img_21.jpg');
      expect(state.pages[20].sprite).toEqual({ x: 0, y: 0, w: 200, h: 267 });

      for (let thumb = 2; thumb < 5; thumb++) {
        const before = fetchPage.mock.calls.length;
        await vi.advanceTimersByTimeAsync(1999);
        expect(fetchPage).toHaveBeenCalledTimes(before);
        await vi.advanceTimersByTimeAsync(1);
        expect(fetchPage).toHaveBeenCalledTimes(before + 1);
        expect(fetchPage.mock.calls[before][0]).toBe(ref.url + '?p=' + thumb);
        await flush();
      }
      state = loader.getState();
      expect(state.loadedThumbs).toEqual({ 0: true, 1: true, 2: true, 3: true, 4: true });
      expect(state.pages.map((page) => page.index)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
      expect(state.complete).toBe(true);
      expect(state.loading).toBe(false);
      expect(updates.length).toBeGreaterThan(0);

      await vi.advanceTimersByTimeAsync(10000);
      expect(fetchPage).toHaveBeenCalledTimes(5);
      loader.ensure(21);
      loader.ensure(81);
      await vi.advanceTimersByTimeAsync(10000);
      expect(fetchPage).toHaveBeenCalledTimes(5);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('loads the requested thumbnail page immediately, then wraps around to earlier unloaded chunks', async () => {
    vi.useFakeTimers();
    try {
      const fetchPage = makeFetch(5, 100);
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null });
      loader.ensure(61);
      const started = loader.start();
      await flush();
      await started;
      await flush();
      expect(fetchPage.mock.calls.map((call) => call[0])).toEqual([ref.url, ref.url + '?p=3']);
      expect(loader.getState().loadedThumbs).toEqual({ 0: true, 3: true });

      for (const thumb of [4, 1, 2]) {
        const before = fetchPage.mock.calls.length;
        await vi.advanceTimersByTimeAsync(1999);
        expect(fetchPage).toHaveBeenCalledTimes(before);
        await vi.advanceTimersByTimeAsync(1);
        expect(fetchPage).toHaveBeenCalledTimes(before + 1);
        expect(fetchPage.mock.calls[before][0]).toBe(ref.url + '?p=' + thumb);
        await flush();
      }
      const state = loader.getState();
      expect(state.loadedThumbs).toEqual({ 0: true, 1: true, 2: true, 3: true, 4: true });
      expect(state.complete).toBe(true);
      expect(state.loading).toBe(false);
      await vi.advanceTimersByTimeAsync(10000);
      expect(fetchPage).toHaveBeenCalledTimes(5);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('loads an unloaded thumbnail page immediately when jumping to it and cancels the old lookahead', async () => {
    vi.useFakeTimers();
    try {
      const fetchPage = makeFetch(7, 140);
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      expect(fetchPage).toHaveBeenCalledTimes(1);

      loader.ensure(85);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(fetchPage.mock.calls[1][0]).toBe(ref.url + '?p=4');
      await flush();
      let state = loader.getState();
      expect(state.loadedThumbs).toEqual({ 0: true, 4: true });
      expect(state.pages.map((page) => page.index)).toEqual([
        ...Array.from({ length: 20 }, (_, i) => i + 1),
        ...Array.from({ length: 20 }, (_, i) => i + 81),
      ]);
      expect(state.pages[20].name).toBe('img_81.jpg');

      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(3);
      expect(fetchPage.mock.calls[2][0]).toBe(ref.url + '?p=5');
      await flush();
      state = loader.getState();
      expect(state.pages.length).toBe(60);
      expect(state.pages[40].index).toBe(101);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('marks the list complete once every thumbnail page is loaded', async () => {
    vi.useFakeTimers();
    try {
      const fetchPage = makeFetch(2, 25);
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      expect(loader.getState().complete).toBe(false);
      await vi.advanceTimersByTimeAsync(2000);
      await flush();
      const state = loader.getState();
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(state.complete).toBe(true);
      expect(state.loading).toBe(false);
      expect(state.pages.length).toBe(25);
      expect(state.pages.map((page) => page.index)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
      await vi.advanceTimersByTimeAsync(10000);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('stops scheduling work when isActive becomes false', async () => {
    vi.useFakeTimers();
    try {
      let active = true;
      const fetchPage = makeFetch(5, 100);
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null, isActive: () => active });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      expect(fetchPage).toHaveBeenCalledTimes(1);
      active = false;
      await vi.advanceTimersByTimeAsync(10000);
      expect(fetchPage).toHaveBeenCalledTimes(1);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps loading other thumbnail pages when a lookahead page fails and retries the failed one after entering that page', async () => {
    vi.useFakeTimers();
    try {
      let failPage1 = true;
      const baseFetch = makeFetch(5, 100);
      const fetchPage = vi.fn((url) => {
        if (url.includes('?p=1') && failPage1) {
          return { promise: Promise.reject(Object.assign(new Error('network'), { kind: 'network' })), abort: vi.fn() };
        }
        return baseFetch(url);
      });
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      await vi.advanceTimersByTimeAsync(2000);
      await flush();
      let state = loader.getState();
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(fetchPage.mock.calls[1][0]).toBe(ref.url + '?p=1');
      expect(state.error).toBe('');
      expect(state.pages.length).toBe(20);
      expect(state.loadedThumbs).toEqual({ 0: true });

      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(3);
      expect(fetchPage.mock.calls[2][0]).toBe(ref.url + '?p=2');
      await flush();

      await vi.advanceTimersByTimeAsync(4000);
      await flush();
      expect(fetchPage).toHaveBeenCalledTimes(5);
      expect(fetchPage.mock.calls.map((call) => call[0])).toEqual([
        ref.url,
        ref.url + '?p=1',
        ref.url + '?p=2',
        ref.url + '?p=3',
        ref.url + '?p=4',
      ]);
      state = loader.getState();
      expect(state.error).toBe('');
      expect(state.complete).toBe(false);
      expect(state.loading).toBe(false);
      expect(state.loadedThumbs).toEqual({ 0: true, 2: true, 3: true, 4: true });
      await vi.advanceTimersByTimeAsync(10000);
      expect(fetchPage).toHaveBeenCalledTimes(5);

      failPage1 = false;
      loader.ensure(21);
      expect(fetchPage).toHaveBeenCalledTimes(6);
      expect(fetchPage.mock.calls[5][0]).toBe(ref.url + '?p=1');
      await flush();
      state = loader.getState();
      expect(state.error).toBe('');
      expect(state.complete).toBe(true);
      expect(state.loading).toBe(false);
      expect(state.pages.length).toBe(100);
      expect(state.pages[20].index).toBe(21);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('reports an error when the base page fails and when the active page fails', async () => {
    vi.useFakeTimers();
    try {
      const failing = vi.fn(() => ({ promise: Promise.reject(Object.assign(new Error('base down'), { kind: 'network' })), abort: vi.fn() }));
      const baseLoader = createPageListLoader(ref, { fetchPage: failing, doc: null, location: null });
      const baseStarted = baseLoader.start();
      await flush();
      await baseStarted;
      let state = baseLoader.getState();
      expect(state.error).toBe('base down');
      expect(state.loading).toBe(false);
      expect(state.pages).toEqual([]);

      const fetchPage = vi.fn((url) => {
        if (url.includes('?p=4')) {
          return { promise: Promise.reject(Object.assign(new Error('page down'), { kind: 'network' })), abort: vi.fn() };
        }
        return makeFetch(5, 100)(url);
      });
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      loader.ensure(85);
      await flush();
      state = loader.getState();
      expect(state.error).toBe('page down');
      expect(state.pages.length).toBe(20);
      expect(state.loading).toBe(false);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses the live gallery document as the base page and maps global page indexes', async () => {
    vi.useFakeTimers();
    try {
      const liveDoc = new JSDOM(thumbPageHtml(1, 3, 49), { url: 'https://e-hentai.org/g/12345/abcdef0123/?p=1' }).window.document;
      const fetchPage = makeFetch(3, 49);
      const loader = createPageListLoader(ref, {
        fetchPage,
        doc: liveDoc,
        location: { href: 'https://e-hentai.org/g/12345/abcdef0123/?p=1', origin: 'https://e-hentai.org' },
      });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      await flush();
      expect(fetchPage).toHaveBeenCalledTimes(1);
      expect(fetchPage.mock.calls[0][0]).toBe(ref.url + '?p=0');
      let state = loader.getState();
      expect(state.pageCount).toBe(3);
      expect(state.perPage).toBe(20);
      expect(state.pages.map((page) => page.index)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
      expect(state.pages[0].name).toBe('img_1.jpg');
      expect(state.pages[20].name).toBe('img_21.jpg');
      loader.ensure(21);
      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchPage).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(fetchPage.mock.calls[1][0]).toBe(ref.url + '?p=2');
      await flush();
      state = loader.getState();
      expect(state.pages.length).toBe(49);
      expect(state.complete).toBe(true);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('maps the last thumbnail page to the tail of the gallery when the live page is the last one', async () => {
    vi.useFakeTimers();
    try {
      const liveDoc = new JSDOM(thumbPageHtml(2, 3, 49), { url: 'https://e-hentai.org/g/12345/abcdef0123/?p=2' }).window.document;
      const fetchPage = makeFetch(3, 49);
      const loader = createPageListLoader(ref, {
        fetchPage,
        doc: liveDoc,
        location: { href: 'https://e-hentai.org/g/12345/abcdef0123/?p=2', origin: 'https://e-hentai.org' },
      });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      await flush();
      let state = loader.getState();
      expect(fetchPage).toHaveBeenCalledTimes(1);
      expect(fetchPage.mock.calls[0][0]).toBe(ref.url + '?p=0');
      expect(state.pages.map((page) => page.index)).toEqual([
        ...Array.from({ length: 20 }, (_, i) => i + 1),
        ...Array.from({ length: 9 }, (_, i) => i + 41),
      ]);
      expect(state.perPage).toBe(20);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('normalizes scaled thumbnail pages fetched on demand with each fetched document gdt class', async () => {
    vi.useFakeTimers();
    try {
      const fetchPage = vi.fn((url) => {
        const match = url.match(/\?p=(\d+)/);
        const thumbPage = match ? Number(match[1]) : 0;
        let body;
        if (thumbPage === 2) {
          body = thumbPageHtml(thumbPage, 6, 111).replace(
            /style="width:200px;height:267px;background:transparent url\(([^)]+)\) -(\d+)px 0 no-repeat"/g,
            (m, u, x) => `style="width:512px;height:683px;background:transparent url(${u}) -${x}px 0 no-repeat"`
          );
        } else if (thumbPage === 1) {
          body = thumbPageHtml(thumbPage, 6, 111)
            .replace('<div id="gdt" class="gt200">', '<div id="gdt" class="gt100">')
            .replace(
              /style="width:200px;height:267px;background:transparent url\(([^)]+)\) -(\d+)px 0 no-repeat"/g,
              (m, u, x) => `style="width:150px;height:200px;background:transparent url(${u}) -${Math.round(Number(x) * 0.75)}px 0 no-repeat"`
            );
        } else {
          body = thumbPageHtml(thumbPage, 6, 111);
        }
        return { promise: Promise.resolve({ status: 200, responseText: body, url }), abort: vi.fn() };
      });
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      loader.ensure(21);
      await flush();
      let state = loader.getState();
      expect(fetchPage.mock.calls.map((call) => call[0])).toEqual([ref.url, ref.url + '?p=1']);
      expect(state.pages[20].index).toBe(21);
      expect(state.pages[20].sprite).toEqual({ x: 0, y: 0, w: 100, h: 133 });
      expect(state.pages[21].sprite).toEqual({ x: 100, y: 0, w: 100, h: 133 });
      expect(state.pages[39].sprite).toEqual({ x: 1900, y: 0, w: 100, h: 133 });

      loader.ensure(41);
      await flush();
      state = loader.getState();
      expect(fetchPage.mock.calls.map((call) => call[0])).toEqual([ref.url, ref.url + '?p=1', ref.url + '?p=2']);
      expect(state.pages[40].index).toBe(41);
      expect(state.pages[40].sprite).toEqual({ x: 0, y: 0, w: 200, h: 267 });
      expect(state.pages[41].sprite).toEqual({ x: 200, y: 0, w: 200, h: 267 });
      expect(state.pages[59].sprite).toEqual({ x: 3800, y: 0, w: 200, h: 267 });
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('loads thumbnail pages for visible detail pages as they scroll and keeps the 2s rate limit', async () => {
    vi.useFakeTimers();
    try {
      const fetchPage = makeFetch(10, 200);
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      expect(fetchPage).toHaveBeenCalledTimes(1);
      loader.setVisiblePages([101]);
      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchPage).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(fetchPage.mock.calls[1][0]).toBe(ref.url + '?p=5');
      await flush();
      let state = loader.getState();
      expect(state.pages.length).toBe(40);
      expect(state.pages[20].index).toBe(101);
      expect(state.pages[39].index).toBe(120);
      expect(state.loadedThumbs).toEqual({ 0: true, 5: true });

      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(3);
      expect(fetchPage.mock.calls[2][0]).toBe(ref.url + '?p=1');
      await flush();

      loader.setVisiblePages([181]);
      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchPage).toHaveBeenCalledTimes(3);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(4);
      expect(fetchPage.mock.calls[3][0]).toBe(ref.url + '?p=9');
      await flush();
      state = loader.getState();
      expect(state.pages.length).toBe(80);
      expect(state.pages.some((page) => page.index === 181)).toBe(true);
      expect(state.loadedThumbs).toEqual({ 0: true, 1: true, 5: true, 9: true });
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('loads each visible thumbnail page once in order when visible rows span thumb pages', async () => {
    vi.useFakeTimers();
    try {
      const fetchPage = makeFetch(10, 200);
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      loader.setVisiblePages([19, 20, 21]);
      await vi.advanceTimersByTimeAsync(2000);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(fetchPage.mock.calls[1][0]).toBe(ref.url + '?p=1');
      await flush();
      loader.setVisiblePages([39, 40, 41]);
      await vi.advanceTimersByTimeAsync(2000);
      expect(fetchPage).toHaveBeenCalledTimes(3);
      expect(fetchPage.mock.calls[2][0]).toBe(ref.url + '?p=2');
      await flush();
      const state = loader.getState();
      expect(state.loadedThumbs).toEqual({ 0: true, 1: true, 2: true });
      expect(state.pages.length).toBe(60);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not re-request loaded or loading visible thumbnail pages when the viewer keeps calling ensure', async () => {
    vi.useFakeTimers();
    try {
      let resolveFetch;
      const baseFetch = makeFetch(10, 200);
      const fetchPage = vi.fn((url) => {
        if (url.includes('?p=3')) {
          return {
            promise: new Promise((resolve) => {
              resolveFetch = () => resolve({ status: 200, responseText: thumbPageHtml(3, 10, 200), url });
            }),
            abort: vi.fn(),
          };
        }
        return baseFetch(url);
      });
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      expect(fetchPage).toHaveBeenCalledTimes(1);

      loader.setVisiblePages([61, 62, 80]);
      loader.setVisiblePages([61, 62, 80]);
      loader.ensure(1);
      await vi.advanceTimersByTimeAsync(1000);
      loader.ensure(1);
      loader.setVisiblePages([61, 62, 80]);
      await vi.advanceTimersByTimeAsync(999);
      expect(fetchPage).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(fetchPage.mock.calls[1][0]).toBe(ref.url + '?p=3');

      loader.setVisiblePages([61]);
      loader.ensure(1);
      loader.setVisiblePages([61, 62, 80]);
      await vi.advanceTimersByTimeAsync(500);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      resolveFetch();
      await flush();
      let state = loader.getState();
      expect(state.loadedThumbs[3]).toBe(true);
      expect(state.pages.some((page) => page.index === 61)).toBe(true);
      loader.setVisiblePages([61, 62, 80]);
      loader.ensure(1);
      expect(fetchPage).toHaveBeenCalledTimes(2);

      await vi.advanceTimersByTimeAsync(1499);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(3);
      expect(fetchPage.mock.calls[2][0]).toBe(ref.url + '?p=1');
      await flush();
      state = loader.getState();
      expect(state.loadedThumbs[3]).toBe(true);
      expect(fetchPage.mock.calls.filter((call) => call[0] === ref.url + '?p=3').length).toBe(1);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('handles visible thumbnail page failures like lookahead failures and retries after the page leaves and re-enters view', async () => {
    vi.useFakeTimers();
    try {
      let failPage4 = true;
      const baseFetch = makeFetch(10, 200);
      const fetchPage = vi.fn((url) => {
        if (url.includes('?p=4') && failPage4) {
          return { promise: Promise.reject(Object.assign(new Error('network'), { kind: 'network' })), abort: vi.fn() };
        }
        return baseFetch(url);
      });
      const onError = vi.fn();
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null, onError });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      loader.setVisiblePages([81]);
      await vi.advanceTimersByTimeAsync(2000);
      await flush();
      let state = loader.getState();
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(state.error).toBe('');
      expect(onError).not.toHaveBeenCalled();
      expect(state.pages.length).toBe(20);
      expect(state.loadedThumbs[4]).toBeUndefined();

      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(3);
      expect(fetchPage.mock.calls[2][0]).toBe(ref.url + '?p=1');
      await flush();
      await vi.advanceTimersByTimeAsync(10000);
      loader.setVisiblePages([82]);
      loader.ensure(1);
      await vi.advanceTimersByTimeAsync(10000);
      expect(fetchPage).toHaveBeenCalledTimes(10);
      expect(fetchPage.mock.calls.map((call) => call[0])).toEqual([
        ref.url,
        ref.url + '?p=4',
        ref.url + '?p=1',
        ref.url + '?p=2',
        ref.url + '?p=3',
        ref.url + '?p=5',
        ref.url + '?p=6',
        ref.url + '?p=7',
        ref.url + '?p=8',
        ref.url + '?p=9',
      ]);
      state = loader.getState();
      expect(fetchPage.mock.calls.filter((call) => call[0] === ref.url + '?p=4').length).toBe(1);
      expect(state.error).toBe('');
      expect(onError).not.toHaveBeenCalled();
      expect(state.pages.length).toBe(180);
      expect(state.loadedThumbs).toEqual({ 0: true, 1: true, 2: true, 3: true, 5: true, 6: true, 7: true, 8: true, 9: true });
      expect(state.complete).toBe(false);
      expect(state.loading).toBe(false);
      await vi.advanceTimersByTimeAsync(10000);
      expect(fetchPage).toHaveBeenCalledTimes(10);

      loader.setVisiblePages([1]);
      failPage4 = false;
      loader.setVisiblePages([81]);
      expect(fetchPage).toHaveBeenCalledTimes(11);
      expect(fetchPage.mock.calls[10][0]).toBe(ref.url + '?p=4');
      await flush();
      state = loader.getState();
      expect(state.pages.some((page) => page.index === 81)).toBe(true);
      expect(state.pages.length).toBe(200);
      expect(state.complete).toBe(true);
      expect(state.loading).toBe(false);
      expect(state.error).toBe('');
      expect(onError).not.toHaveBeenCalled();
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('reports an error when the active viewer page and visible detail page share a failing thumbnail page', async () => {
    vi.useFakeTimers();
    try {
      const fetchPage = vi.fn((url) => {
        if (url.includes('?p=4')) {
          return { promise: Promise.reject(Object.assign(new Error('page down'), { kind: 'network' })), abort: vi.fn() };
        }
        return makeFetch(10, 200)(url);
      });
      const onError = vi.fn();
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null, onError });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      loader.ensure(81);
      loader.setVisiblePages([81]);
      await flush();
      const state = loader.getState();
      expect(state.error).toBe('page down');
      expect(state.loading).toBe(false);
      expect(onError).toHaveBeenCalledTimes(1);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('serves viewer ensure and detail visible pages together without ping-pong or duplicate requests', async () => {
    vi.useFakeTimers();
    try {
      const fetchPage = makeFetch(10, 200);
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      loader.ensure(5);
      loader.setVisiblePages([196, 197, 198, 199, 200]);
      expect(loader.getState().activeThumb).toBe(0);
      loader.ensure(5);
      loader.ensure(5);
      loader.setVisiblePages([196, 197, 198, 199, 200]);
      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchPage).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(fetchPage.mock.calls[1][0]).toBe(ref.url + '?p=9');
      await flush();
      expect(loader.getState().activeThumb).toBe(0);
      expect(loader.getState().pages.some((page) => page.index === 200)).toBe(true);

      loader.ensure(45);
      expect(fetchPage).toHaveBeenCalledTimes(3);
      expect(fetchPage.mock.calls[2][0]).toBe(ref.url + '?p=2');
      await flush();
      expect(loader.getState().activeThumb).toBe(2);
      loader.ensure(45);
      loader.setVisiblePages([196, 197, 198, 199, 200]);
      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchPage).toHaveBeenCalledTimes(3);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(4);
      expect(fetchPage.mock.calls[3][0]).toBe(ref.url + '?p=3');
      await flush();

      loader.ensure(5);
      expect(fetchPage).toHaveBeenCalledTimes(4);
      await vi.advanceTimersByTimeAsync(2000);
      await flush();
      expect(fetchPage).toHaveBeenCalledTimes(5);
      expect(fetchPage.mock.calls[4][0]).toBe(ref.url + '?p=1');
      expect(fetchPage.mock.calls.filter((call) => call[0] === ref.url + '?p=9').length).toBe(1);
      expect(fetchPage.mock.calls.filter((call) => call[0] === ref.url + '?p=2').length).toBe(1);
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not request the same loading thumbnail page twice when the viewer and detail list demand it', async () => {
    vi.useFakeTimers();
    try {
      let resolveFetch;
      const baseFetch = makeFetch(10, 200);
      const fetchPage = vi.fn((url) => {
        if (url.includes('?p=4')) {
          return {
            promise: new Promise((resolve) => {
              resolveFetch = () => resolve({ status: 200, responseText: thumbPageHtml(4, 10, 200), url });
            }),
            abort: vi.fn(),
          };
        }
        return baseFetch(url);
      });
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null });
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      loader.ensure(81);
      loader.setVisiblePages([81, 82]);
      loader.ensure(81);
      loader.setVisiblePages([81, 82]);
      await vi.advanceTimersByTimeAsync(500);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(fetchPage.mock.calls[1][0]).toBe(ref.url + '?p=4');
      resolveFetch();
      await flush();
      loader.setVisiblePages([81, 82]);
      loader.ensure(81);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(loader.getState().loadedThumbs[4]).toBe(true);
      await vi.advanceTimersByTimeAsync(1499);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(3);
      expect(fetchPage.mock.calls[2][0]).toBe(ref.url + '?p=5');
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps pending visible thumbnail demand when the viewer jumps to an unloaded page', async () => {
    vi.useFakeTimers();
    try {
      const fetchPage = makeFetch(10, 200);
      const loader = createPageListLoader(ref, { fetchPage, doc: null, location: null });
      loader.setVisiblePages([200]);
      loader.ensure(1);
      const started = loader.start();
      await flush();
      await started;
      await vi.advanceTimersByTimeAsync(500);
      loader.ensure(45);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      expect(fetchPage.mock.calls[1][0]).toBe(ref.url + '?p=2');
      await flush();
      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchPage).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchPage).toHaveBeenCalledTimes(3);
      expect(fetchPage.mock.calls[2][0]).toBe(ref.url + '?p=9');
      await flush();
      await vi.advanceTimersByTimeAsync(2000);
      await flush();
      expect(fetchPage).toHaveBeenCalledTimes(4);
      expect(fetchPage.mock.calls[3][0]).toBe(ref.url + '?p=3');
      loader.stop();
    } finally {
      vi.useRealTimers();
    }
  });
});
