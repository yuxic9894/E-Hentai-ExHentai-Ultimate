import { describe, it, expect, vi } from 'vitest';
import { decodeQr, containsQr, normalizePageList, mergeExcludedPages, qrPagesInRange } from '../src/core/qr-filter.js';
import {
  guessImageMime,
  parseContentTypeHeader,
  resolveCropRect,
  computeTargetSize,
  detectQrInSource,
  detectQrInBytes,
} from '../src/core/qr-image.js';
import { createQrScanner } from '../src/core/qr-scanner.js';
import { QR_FIXTURE } from './fixtures/qr-image.js';
import { decodePngDataUrl, blankRgba, qrPixelsInBox } from './fixtures/png-decode.js';

const qrImage = decodePngDataUrl(QR_FIXTURE.pngDataUrl);

function flush(ms = 0) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('QR code detection', () => {
  it('decodes the PNG data URL fixture and detects a QR code in its pixels', () => {
    expect(qrImage.width).toBe(QR_FIXTURE.dim);
    expect(qrImage.height).toBe(QR_FIXTURE.dim);
    expect(containsQr(qrImage.data, qrImage.width, qrImage.height)).toBe(true);
    const decoded = decodeQr(qrImage.data, qrImage.width, qrImage.height);
    expect(decoded).not.toBeNull();
    expect(decoded.data).toBe('https://example.com/ehd-qr');
  });

  it('rejects clean pixels and malformed input without throwing', () => {
    const blank = blankRgba(116, 116, 255);
    expect(containsQr(blank.data, blank.width, blank.height)).toBe(false);
    const gradient = new Uint8ClampedArray(120 * 120 * 4);
    for (let y = 0; y < 120; y++) {
      for (let x = 0; x < 120; x++) {
        const i = (y * 120 + x) * 4;
        gradient[i] = x * 2;
        gradient[i + 1] = y * 2;
        gradient[i + 2] = 128;
        gradient[i + 3] = 255;
      }
    }
    expect(containsQr(gradient, 120, 120)).toBe(false);
    expect(containsQr(null, 116, 116)).toBe(false);
    expect(containsQr(new Uint8ClampedArray(4), 116, 116)).toBe(false);
    expect(containsQr(blank.data, 0, 0)).toBe(false);
    expect(decodeQr(blank.data, 0, 0)).toBeNull();
  });

  it('detects a QR code placed inside a small thumbnail-sized box', () => {
    const pixels = qrPixelsInBox(200, 282, qrImage, 0.6);
    expect(containsQr(pixels.data, pixels.width, pixels.height)).toBe(true);
  });
});

describe('QR page list helpers', () => {
  it('normalizes and merges excluded page numbers', () => {
    expect(normalizePageList([3, 1, 3, '2', 0, -1, 1.6, 'bad', null])).toEqual([1, 2, 3]);
    expect(normalizePageList(null)).toEqual([]);
    expect(mergeExcludedPages([5, 2, 'bad'], [2, 7])).toEqual([2, 5, 7]);
    expect(mergeExcludedPages(undefined, [4])).toEqual([4]);
    expect(mergeExcludedPages([3], null)).toEqual([3]);
  });

  it('filters QR pages by page range selection', () => {
    expect(qrPagesInRange([2, 5, 7], '', 10)).toEqual([2, 5, 7]);
    expect(qrPagesInRange([2, 5, 7], '4-8', 10)).toEqual([5, 7]);
    expect(qrPagesInRange([2, 5, 7], '!5', 10)).toEqual([2, 7]);
    expect(qrPagesInRange([2, 5, 7], '1-3', 10)).toEqual([2]);
    expect(qrPagesInRange([2, 5, 7], '1-2,7', 10)).toEqual([2, 7]);
    expect(qrPagesInRange([2, 5, 7], 'bad range', 10)).toEqual([]);
    expect(qrPagesInRange([2, 5, 7], '1-3', 0)).toEqual([]);
    expect(qrPagesInRange([2, 5, 7], '', 0)).toEqual([2, 5, 7]);
    expect(qrPagesInRange([], '1-3', 10)).toEqual([]);
  });
});

describe('QR image decoding helpers', () => {
  it('guesses image MIME types and parses content-type headers', () => {
    expect(guessImageMime('https://ehgt.org/t/abc.webp?x=1')).toBe('image/webp');
    expect(guessImageMime('https://ehgt.org/t/abc.JPG')).toBe('image/jpeg');
    expect(guessImageMime('https://ehgt.org/t/abc')).toBe('');
    expect(parseContentTypeHeader('content-type: image/webp\r\ncontent-length: 1')).toBe('image/webp');
    expect(parseContentTypeHeader('Content-Type: image/png; charset=binary')).toBe('image/png');
    expect(parseContentTypeHeader('')).toBe('');
  });

  it('resolves sprite crop rectangles and rejects out-of-bounds sprites', () => {
    expect(resolveCropRect(null, 400, 282)).toEqual({ x: 0, y: 0, w: 400, h: 282 });
    expect(resolveCropRect({ x: 200, y: 0, w: 200, h: 282 }, 400, 282)).toEqual({ x: 200, y: 0, w: 200, h: 282 });
    expect(resolveCropRect({ x: 400, y: 0, w: 200, h: 282 }, 400, 282)).toBeNull();
    expect(resolveCropRect({ x: -1, y: 0, w: 10, h: 10 }, 400, 282)).toBeNull();
    expect(resolveCropRect({ x: 0, y: 0, w: 0, h: 10 }, 400, 282)).toBeNull();
  });

  it('computes downscale targets for full images', () => {
    expect(computeTargetSize(200, 300, 1024)).toEqual({ width: 200, height: 300 });
    expect(computeTargetSize(2000, 3000, 1024)).toEqual({ width: 683, height: 1024 });
    expect(computeTargetSize(3000, 1000, 1024)).toEqual({ width: 1024, height: 341 });
    expect(computeTargetSize(10, 10, 0)).toEqual({ width: 10, height: 10 });
  });

  function fakeCanvasFactory(calls, pixelsFor) {
    return function createCanvas(width, height) {
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({
          clearRect: vi.fn(),
          drawImage: vi.fn((...args) => calls.push({ width, height, args })),
          getImageData: vi.fn((x, y, w, h) => pixelsFor(w, h)),
        }),
      };
      return canvas;
    };
  }

  it('detects QR codes in image bytes and crops sprite regions before scanning', async () => {
    const calls = [];
    const bitmap = { width: 400, height: 282, close: vi.fn() };
    const createImageBitmap = vi.fn(async () => bitmap);
    const createCanvas = fakeCanvasFactory(calls, (w, h) => qrPixelsInBox(w, h, qrImage, 0.6));
    const result = await detectQrInBytes(new Uint8Array([1, 2, 3]), {
      contentType: 'image/webp',
      createImageBitmap,
      createCanvas,
    });
    expect(result).toBe(true);
    expect(calls.length).toBe(1);
    expect(calls[0].args[1]).toBe(0);
    expect(calls[0].args[2]).toBe(0);
    expect(calls[0].args[3]).toBe(400);
    expect(calls[0].args[4]).toBe(282);
    expect(calls[0].args[5]).toBe(0);
    expect(calls[0].args[6]).toBe(0);
    expect(calls[0].args[7]).toBe(400);
    expect(calls[0].args[8]).toBe(282);
    expect(bitmap.close).toHaveBeenCalledTimes(1);

    const spriteCalls = [];
    const spriteBitmap = { width: 400, height: 282, close: vi.fn() };
    await detectQrInBytes(new Uint8Array([4]), {
      contentType: 'image/webp',
      sprite: { x: 200, y: 0, w: 200, h: 282 },
      createImageBitmap: vi.fn(async () => spriteBitmap),
      createCanvas: fakeCanvasFactory(spriteCalls, (w, h) => qrPixelsInBox(w, h, qrImage, 0.6)),
    });
    expect(spriteCalls[0].args.slice(1, 5)).toEqual([200, 0, 200, 282]);
    expect(spriteCalls[0].args.slice(5)).toEqual([0, 0, 200, 282]);
  });

  it('downscales full-size images before scanning', async () => {
    const calls = [];
    const bitmap = { width: 2000, height: 3000, close: vi.fn() };
    await detectQrInBytes(new Uint8Array([1]), {
      contentType: 'image/jpeg',
      maxDimension: 1024,
      createImageBitmap: vi.fn(async () => bitmap),
      createCanvas: fakeCanvasFactory(calls, (w, h) => qrPixelsInBox(w, h, qrImage, 0.6)),
    });
    expect(calls[0].args.slice(7)).toEqual([683, 1024]);
  });

  it('returns clean or null for clean images, bad sprites and decode failures', async () => {
    const cleanCalls = [];
    const clean = await detectQrInBytes(new Uint8Array([1]), {
      contentType: 'image/png',
      createImageBitmap: vi.fn(async () => ({ width: 400, height: 282, close: vi.fn() })),
      createCanvas: fakeCanvasFactory(cleanCalls, (w, h) => blankRgba(w, h, 255)),
    });
    expect(clean).toBe(false);

    const badSpriteCalls = [];
    const badSprite = await detectQrInBytes(new Uint8Array([1]), {
      contentType: 'image/png',
      sprite: { x: 500, y: 0, w: 200, h: 282 },
      createImageBitmap: vi.fn(async () => ({ width: 400, height: 282, close: vi.fn() })),
      createCanvas: fakeCanvasFactory(badSpriteCalls, (w, h) => qrPixelsInBox(w, h, qrImage, 0.6)),
    });
    expect(badSprite).toBeNull();
    expect(badSpriteCalls.length).toBe(0);

    const rejected = await detectQrInBytes(new Uint8Array([1]), {
      contentType: 'image/png',
      createImageBitmap: vi.fn(async () => { throw new Error('decode failed'); }),
      createCanvas: fakeCanvasFactory([], (w, h) => blankRgba(w, h, 255)),
    });
    expect(rejected).toBeNull();
    expect(await detectQrInBytes(null, {})).toBeNull();

    const direct = detectQrInSource({ width: 200, height: 282 }, 200, 282, {
      createCanvas: fakeCanvasFactory([], (w, h) => qrPixelsInBox(w, h, qrImage, 0.6)),
    });
    expect(direct).toBe(true);
  });

  it('uses the image file name to pick a Blob type when content-type is missing', async () => {
    const createImageBitmap = vi.fn(async (blob) => {
      expect(blob.type).toBe('image/webp');
      return { width: 400, height: 282, close: vi.fn() };
    });
    await detectQrInBytes(new Uint8Array([1]), {
      fileName: '001.webp',
      createImageBitmap,
      createCanvas: fakeCanvasFactory([], (w, h) => blankRgba(w, h, 255)),
    });
    expect(createImageBitmap).toHaveBeenCalledTimes(1);
  });
});

describe('createQrScanner', () => {
  function makePages(count) {
    const pages = [];
    for (let i = 1; i <= count; i++) pages.push({ index: i, name: `${i}.jpg`, thumb: `https://hath.network/c2/sheet-${Math.floor((i - 1) / 2)}.webp`, sprite: { x: 0, y: 0, w: 200, h: 282 } });
    return pages;
  }

  function makeDeps(overrides = {}) {
    const state = {
      fetchImageCalls: [],
      detectCalls: [],
      fetchPageCalls: [],
      activeDetects: 0,
      maxActiveDetects: 0,
    };
    const deps = {
      isEnabled: () => true,
      getCachedPages: () => null,
      fetchImage: (url, opts) => {
        state.fetchImageCalls.push({ url, opts });
        return {
          promise: Promise.resolve({ bytes: new Uint8Array([url.length]), contentType: 'image/webp' }),
          abort: vi.fn(),
        };
      },
      detectThumb: async (bytes, page) => {
        state.detectCalls.push(page.index);
        state.activeDetects++;
        state.maxActiveDetects = Math.max(state.maxActiveDetects, state.activeDetects);
        await flush(overrides.detectDelayMs || 0);
        state.activeDetects--;
        return overrides.isQr ? overrides.isQr(page) : false;
      },
      detectImage: vi.fn(async () => false),
      parsePageDoc: (html) => html,
      parsePages: (doc) => {
        if (doc === 'chunk1') return [
          { name: 'p3', thumb: 't3' },
          { name: 'p4', thumb: 't4' },
        ];
        if (doc === 'base') return [
          { name: 'p1', thumb: 't1' },
          { name: 'p2', thumb: 't2' },
          { name: 'p3', thumb: 't3' },
        ];
        return [];
      },
      parsePageCount: (doc) => (doc === 'chunk1' ? 2 : 1),
      chunkDelayMs: 0,
      ...overrides.deps,
    };
    return { deps, state };
  }

  it('scans cached pages from the last selected page backwards, honors the range, and caches per-page results', async () => {
    const pages = makePages(5);
    const { deps, state } = makeDeps({
      isQr: (page) => page.index >= 3,
      deps: {
        getCachedPages: (ref) => (ref.gid === '100' ? { pages, totalPages: 5, perPage: 5, pageCount: 1, complete: true } : null),
      },
    });
    const scanner = createQrScanner(deps);
    const ref = { gid: '100', url: 'https://e-hentai.org/g/100/tok/' };

    const first = await scanner.scanGallery(ref, { range: '4-5', excludedPages: [] }, {});
    expect(first.cancelled).toBe(false);
    expect(first.qr).toEqual([4, 5]);
    expect(first.scanned).toBe(2);
    expect(first.failed).toBe(0);
    expect(first.totalPages).toBe(5);
    expect(state.detectCalls).toEqual([5, 4]);

    const fetchCountAfterFirst = state.fetchImageCalls.length;
    const second = await scanner.scanGallery(ref, { range: '', excludedPages: [] }, {});
    expect(second.qr).toEqual([3, 4, 5]);
    expect(second.scanned).toBe(2);
    expect(state.detectCalls).toEqual([5, 4, 3, 2]);
    expect(state.fetchImageCalls.length).toBe(fetchCountAfterFirst + 1);
    expect(state.fetchImageCalls[fetchCountAfterFirst].url).toBe('https://hath.network/c2/sheet-0.webp');

    const fetchCountAfterSecond = state.fetchImageCalls.length;
    const detectCountAfterSecond = state.detectCalls.length;
    const third = await scanner.scanGallery(ref, { range: '', excludedPages: [] }, {});
    expect(third.qr).toEqual([3, 4, 5]);
    expect(third.scanned).toBe(0);
    expect(state.fetchImageCalls.length).toBe(fetchCountAfterSecond);
    expect(state.detectCalls.length).toBe(detectCountAfterSecond);

    expect(scanner.getQrPages('100')).toEqual([3, 4, 5]);
    expect(scanner.getResult('100', 2)).toBe(false);
    expect(scanner.getResult('100', 3)).toBe(true);
    expect(scanner.getResult('100', 99)).toBeUndefined();
    scanner.setResult('100', 1, true);
    expect(scanner.getQrPages('100')).toEqual([1, 3, 4, 5]);
    scanner.setResult('100', 1, 'bad');
    expect(scanner.getResult('100', 1)).toBe(true);
  });

  it('skips pages already excluded and shares cached sprite sheet bytes', async () => {
    const pages = makePages(4);
    const { deps, state } = makeDeps({
      isQr: (page) => page.index === 3 || page.index === 4,
      deps: {
        getCachedPages: () => ({ pages, totalPages: 4, perPage: 4, pageCount: 1 }),
      },
    });
    const scanner = createQrScanner(deps);
    const result = await scanner.scanGallery({ gid: '101', url: 'https://e-hentai.org/g/101/tok/' }, { range: '', excludedPages: [2] }, {});
    expect(result.qr).toEqual([3, 4]);
    expect(state.detectCalls).toEqual([4, 3, 1]);
    expect(state.fetchImageCalls.length).toBe(2);
    expect(new Set(state.fetchImageCalls.map((call) => call.url)).size).toBe(2);
  });

  it('fetches missing gallery chunks from the last page and reports QR pages incrementally', async () => {
    const cachedPages = [
      { index: 1, name: 'p1', thumb: 't1' },
      { index: 2, name: 'p2', thumb: 't2' },
    ];
    const { deps, state } = makeDeps({
      isQr: (page) => page.index === 3 || page.index === 4,
      deps: {
        getCachedPages: () => ({ pages: cachedPages, totalPages: 4, perPage: 2, pageCount: 2 }),
        fetchPage: (url) => {
          state.fetchPageCalls.push(url);
          return { promise: Promise.resolve({ responseText: 'chunk1' }), abort: vi.fn() };
        },
      },
    });
    const scanner = createQrScanner(deps);
    const reports = [];
    const result = await scanner.scanGallery({ gid: '200', url: 'https://e-hentai.org/g/200/tok/' }, { range: '', excludedPages: [] }, {
      onQrPages: (list) => reports.push(list.slice()),
    });
    expect(state.fetchPageCalls).toEqual(['https://e-hentai.org/g/200/tok/?p=1']);
    expect(result.qr).toEqual([3, 4]);
    expect(result.scanned).toBe(3);
    expect(reports).toEqual([[4], [3, 4]]);
    expect(state.detectCalls).toEqual([4, 3, 2]);

    const fetchBefore = state.fetchPageCalls.length;
    const detectBefore = state.detectCalls.length;
    const again = await scanner.scanGallery({ gid: '200', url: 'https://e-hentai.org/g/200/tok/' }, { range: '', excludedPages: [] }, {});
    expect(again.qr).toEqual([3, 4]);
    expect(again.scanned).toBe(0);
    expect(state.fetchPageCalls.length).toBe(fetchBefore);
    expect(state.detectCalls.length).toBe(detectBefore);
  });

  it('loads the base gallery chunk when total pages are unknown', async () => {
    const { deps, state } = makeDeps({
      isQr: (page) => page.index === 3,
      deps: {
        getCachedPages: () => null,
        fetchPage: (url) => {
          state.fetchPageCalls.push(url);
          return { promise: Promise.resolve({ responseText: 'base' }), abort: vi.fn() };
        },
        createContext: () => ({
          pages: 3,
          pageCount: 1,
          pageList: [
            { index: 1, name: 'p1', thumb: 't1' },
            { index: 2, name: 'p2', thumb: 't2' },
            { index: 3, name: 'p3', thumb: 't3' },
          ],
        }),
      },
    });
    const scanner = createQrScanner(deps);
    const result = await scanner.scanGallery({ gid: '201', url: 'https://e-hentai.org/g/201/tok/' }, { range: '', excludedPages: [] }, {});
    expect(state.fetchPageCalls).toEqual(['https://e-hentai.org/g/201/tok/?p=0']);
    expect(result.totalPages).toBe(3);
    expect(result.qr).toEqual([3]);
    expect(result.scanned).toBe(2);
    expect(state.detectCalls).toEqual([3, 2]);
  });

  it('scans thumbnails one at a time in reverse page order', async () => {
    const pages = makePages(6);
    const { deps, state } = makeDeps({
      detectDelayMs: 4,
      isQr: (page) => page.index >= 4,
      deps: {
        getCachedPages: () => ({ pages, totalPages: 6, perPage: 6, pageCount: 1 }),
      },
    });
    const scanner = createQrScanner(deps);
    const result = await scanner.scanGallery({ gid: '300', url: 'https://e-hentai.org/g/300/tok/' }, { range: '', excludedPages: [] }, {});
    expect(result.qr).toEqual([4, 5, 6]);
    expect(result.scanned).toBe(4);
    expect(state.detectCalls).toEqual([6, 5, 4, 3]);
    expect(state.maxActiveDetects).toBe(1);
  });

  it('stops at the first clean page from the end without fetching extra chunks', async () => {
    const { deps, state } = makeDeps({
      isQr: (page) => page.index >= 26,
      deps: {
        getCachedPages: () => ({ pages: [], totalPages: 30, perPage: 5, pageCount: 6 }),
        parsePages: (doc) => {
          const chunk = Number(String(doc).replace('chunk-', ''));
          const list = [];
          for (let i = 0; i < 5; i++) list.push({ name: `p${chunk * 5 + i + 1}`, thumb: `t${chunk * 5 + i + 1}` });
          return list;
        },
        parsePageCount: () => 6,
        fetchPage: (url) => {
          state.fetchPageCalls.push(url);
          const chunk = /[?&]p=(\d+)/.exec(url)[1];
          return { promise: Promise.resolve({ responseText: `chunk-${chunk}` }), abort: vi.fn() };
        },
      },
    });
    const scanner = createQrScanner(deps);
    const result = await scanner.scanGallery({ gid: '310', url: 'https://e-hentai.org/g/310/tok/' }, { range: '', excludedPages: [] }, {});
    expect(state.fetchPageCalls).toEqual([
      'https://e-hentai.org/g/310/tok/?p=5',
      'https://e-hentai.org/g/310/tok/?p=4',
    ]);
    expect(state.detectCalls).toEqual([30, 29, 28, 27, 26, 25]);
    expect(result.qr).toEqual([26, 27, 28, 29, 30]);
    expect(result.scanned).toBe(6);
    expect(result.failed).toBe(0);
  });

  it('scans to the first page when every page contains a QR code', async () => {
    const { deps, state } = makeDeps({
      isQr: () => true,
      deps: {
        getCachedPages: () => ({ pages: [], totalPages: 6, perPage: 2, pageCount: 3 }),
        parsePages: (doc) => {
          const chunk = Number(String(doc).replace('chunk-', ''));
          return [
            { name: `p${chunk * 2 + 1}`, thumb: `t${chunk * 2 + 1}` },
            { name: `p${chunk * 2 + 2}`, thumb: `t${chunk * 2 + 2}` },
          ];
        },
        parsePageCount: () => 3,
        fetchPage: (url) => {
          state.fetchPageCalls.push(url);
          const chunk = /[?&]p=(\d+)/.exec(url)[1];
          return { promise: Promise.resolve({ responseText: `chunk-${chunk}` }), abort: vi.fn() };
        },
      },
    });
    const scanner = createQrScanner(deps);
    const result = await scanner.scanGallery({ gid: '311', url: 'https://e-hentai.org/g/311/tok/' }, { range: '', excludedPages: [] }, {});
    expect(state.fetchPageCalls).toEqual([
      'https://e-hentai.org/g/311/tok/?p=2',
      'https://e-hentai.org/g/311/tok/?p=1',
      'https://e-hentai.org/g/311/tok/?p=0',
    ]);
    expect(state.detectCalls).toEqual([6, 5, 4, 3, 2, 1]);
    expect(result.qr).toEqual([1, 2, 3, 4, 5, 6]);
    expect(result.scanned).toBe(6);
    expect(result.failed).toBe(0);
  });

  it('scans only the last page when it has no QR code', async () => {
    const pages = makePages(6);
    const { deps, state } = makeDeps({
      isQr: () => false,
      deps: {
        getCachedPages: () => ({ pages, totalPages: 6, perPage: 6, pageCount: 1 }),
      },
    });
    const scanner = createQrScanner(deps);
    const result = await scanner.scanGallery({ gid: '312', url: 'https://e-hentai.org/g/312/tok/' }, { range: '', excludedPages: [] }, {});
    expect(result.qr).toEqual([]);
    expect(result.scanned).toBe(1);
    expect(result.failed).toBe(0);
    expect(state.detectCalls).toEqual([6]);
    expect(state.fetchImageCalls.length).toBe(1);
  });

  it('does not cache fetch failures but caches decode failures', async () => {
    const pages = makePages(2);
    let failFetch = true;
    let failDecode = true;
    const { deps, state } = makeDeps({
      deps: {
        getCachedPages: () => ({ pages, totalPages: 2, perPage: 2, pageCount: 1 }),
        fetchImage: (url) => {
          state.fetchImageCalls.push({ url });
          if (failFetch) return { promise: Promise.reject(new Error('network')), abort: vi.fn() };
          return { promise: Promise.resolve({ bytes: new Uint8Array([1]), contentType: 'image/webp' }), abort: vi.fn() };
        },
        detectThumb: async (bytes, page) => {
          state.detectCalls.push(page.index);
          if (page.index === 1 && failDecode) return null;
          return page.index === 2;
        },
      },
    });
    const scanner = createQrScanner(deps);
    const ref = { gid: '301', url: 'https://e-hentai.org/g/301/tok/' };
    const first = await scanner.scanGallery(ref, { range: '', excludedPages: [] }, {});
    expect(first.failed).toBe(2);
    expect(first.qr).toEqual([]);
    expect(state.detectCalls).toEqual([]);

    failFetch = false;
    const second = await scanner.scanGallery(ref, { range: '', excludedPages: [] }, {});
    expect(second.qr).toEqual([2]);
    expect(second.failed).toBe(1);
    expect(state.detectCalls).toEqual([2, 1]);

    failDecode = false;
    const detectBefore = state.detectCalls.filter((index) => index === 1).length;
    const third = await scanner.scanGallery(ref, { range: '', excludedPages: [] }, {});
    expect(third.qr).toEqual([2]);
    expect(third.failed).toBe(1);
    expect(state.detectCalls.filter((index) => index === 1).length).toBe(detectBefore);
  });

  it('cancels active scans and aborts in-flight gallery page fetches', async () => {
    let aborted = false;
    let rejectChunk;
    const chunkPromise = new Promise((resolve, reject) => {
      rejectChunk = reject;
    });
    const abort = vi.fn(() => {
      aborted = true;
      const error = new Error('aborted');
      error.kind = 'abort';
      rejectChunk(error);
    });
    const { deps } = makeDeps({
      deps: {
        getCachedPages: () => ({ pages: [], totalPages: 4, perPage: 2, pageCount: 2 }),
        fetchPage: () => ({ promise: chunkPromise, abort }),
      },
    });
    const scanner = createQrScanner(deps);
    const pending = scanner.scanGallery({ gid: '400', url: 'https://e-hentai.org/g/400/tok/' }, { range: '', excludedPages: [] }, {});
    await flush(5);
    scanner.cancelAll();
    const result = await pending;
    expect(aborted).toBe(true);
    expect(abort).toHaveBeenCalledTimes(1);
    expect(result.cancelled).toBe(true);
    expect(result.qr).toEqual([]);
  });

  it('stops when disabled mid-scan', async () => {
    let enabled = true;
    const pages = makePages(4);
    const { deps, state } = makeDeps({
      deps: {
        isEnabled: () => enabled,
        getCachedPages: () => ({ pages: pages.slice(0, 2), totalPages: 4, perPage: 2, pageCount: 2 }),
        fetchPage: () => ({ promise: Promise.resolve({ responseText: 'chunk1' }), abort: vi.fn() }),
      },
    });
    const scanner = createQrScanner(deps);
    const pending = scanner.scanGallery({ gid: '401', url: 'https://e-hentai.org/g/401/tok/' }, { range: '', excludedPages: [] }, {});
    enabled = false;
    const result = await pending;
    expect(result.cancelled).toBe(true);
    expect(state.fetchPageCalls.length).toBe(0);
  });

  it('handles failed chunk fetches without crashing and skips gallery scans when disabled', async () => {
    const { deps } = makeDeps({
      deps: {
        getCachedPages: () => ({ pages: [], totalPages: 4, perPage: 2, pageCount: 2 }),
        fetchPage: () => ({ promise: Promise.reject(new Error('network')), abort: vi.fn() }),
      },
    });
    const scanner = createQrScanner(deps);
    const result = await scanner.scanGallery({ gid: '500', url: 'https://e-hentai.org/g/500/tok/' }, { range: '', excludedPages: [] }, {});
    expect(result.qr).toEqual([]);
    expect(result.failed).toBe(4);

    const disabled = createQrScanner({ isEnabled: () => false, fetchImage: () => ({ promise: Promise.resolve(null) }) });
    const skipped = await disabled.scanGallery({ gid: '501', url: 'https://e-hentai.org/g/501/tok/' }, {}, {});
    expect(skipped.cancelled).toBe(true);
  });

  it('detects QR codes in downloaded image bytes through the injected detector', async () => {
    const detectImage = vi.fn(async (bytes, meta) => (meta.page === 2 ? true : false));
    const scanner = createQrScanner({ isEnabled: () => true, detectImage });
    expect(await scanner.detectImageBytes(new Uint8Array([1]), { page: 2 })).toBe(true);
    expect(await scanner.detectImageBytes(new Uint8Array([1]), { page: 1 })).toBe(false);
    detectImage.mockRejectedValueOnce(new Error('boom'));
    expect(await scanner.detectImageBytes(new Uint8Array([1]), { page: 3 })).toBeNull();
    const disabled = createQrScanner({ isEnabled: () => false, detectImage });
    expect(await disabled.detectImageBytes(new Uint8Array([1]), { page: 2 })).toBeNull();
  });
});
