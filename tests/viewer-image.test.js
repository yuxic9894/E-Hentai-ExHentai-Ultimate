import { describe, it, expect, vi } from 'vitest';
import {
  createViewerImageCache,
  loadViewerFullImage,
  revokeViewerImageEntry,
  inferMimeFromUrl,
} from '../src/core/viewer-image.js';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('createViewerImageCache', () => {
  it('keeps a bounded LRU and revokes evicted object URLs', () => {
    const revoke = vi.fn();
    const cache = createViewerImageCache(4);
    const entry = (name) => ({ src: `blob:${name}`, objectUrl: `blob:${name}`, revokeObjectURL: revoke });
    cache.set('a', entry('a'));
    cache.set('b', entry('b'));
    cache.set('c', entry('c'));
    cache.set('d', entry('d'));
    expect(cache.size()).toBe(4);
    expect(cache.get('a')).toMatchObject({ src: 'blob:a' });
    cache.set('e', entry('e'));
    expect(cache.size()).toBe(4);
    expect(cache.has('b')).toBe(false);
    expect(revoke).toHaveBeenCalledWith('blob:b');
    expect(cache.get('a')).toMatchObject({ src: 'blob:a' });
    expect(cache.get('e')).toMatchObject({ src: 'blob:e' });
    expect(cache.delete('c')).toBe(true);
    expect(revoke).toHaveBeenCalledWith('blob:c');
    cache.clear();
    expect(cache.size()).toBe(0);
    expect(revoke).toHaveBeenCalledWith('blob:a');
    expect(revoke).toHaveBeenCalledWith('blob:d');
    expect(revoke).toHaveBeenCalledWith('blob:e');
  });

  it('clamps invalid max entries and ignores entries without object URLs', () => {
    const cache = createViewerImageCache(0);
    expect(cache.maxEntries).toBe(1);
    cache.set('a', { src: 'https://ehgt.org/a.jpg' });
    cache.set('b', { src: 'https://ehgt.org/b.jpg' });
    expect(cache.size()).toBe(1);
    expect(cache.has('a')).toBe(false);
    expect(() => revokeViewerImageEntry({ src: 'x' })).not.toThrow();
  });

  it('uses a 300-entry / 100 MB default budget and evicts by bytes while revoking object URLs', () => {
    const defaults = createViewerImageCache();
    expect(defaults.maxEntries).toBe(300);
    expect(defaults.maxBytes).toBe(100 * 1024 * 1024);
    const revoke = vi.fn();
    const cache = createViewerImageCache(10, 100);
    const entry = (name, size) => ({ src: `blob:${name}`, objectUrl: `blob:${name}`, revokeObjectURL: revoke, size });
    cache.set('a', entry('a', 40));
    cache.set('b', entry('b', 40));
    expect(cache.bytes()).toBe(80);
    cache.set('c', entry('c', 40));
    expect(cache.size()).toBe(2);
    expect(cache.has('a')).toBe(false);
    expect(cache.has('b')).toBe(true);
    expect(cache.has('c')).toBe(true);
    expect(cache.bytes()).toBe(80);
    expect(revoke).toHaveBeenCalledWith('blob:a');
    cache.get('b');
    cache.set('d', entry('d', 40));
    expect(cache.has('c')).toBe(false);
    expect(cache.has('b')).toBe(true);
    expect(cache.bytes()).toBe(80);
    expect(revoke).toHaveBeenCalledWith('blob:c');
    cache.delete('b');
    expect(cache.bytes()).toBe(40);
    cache.clear();
    expect(cache.bytes()).toBe(0);
  });

  it('keeps a single oversized entry and evicts it when another entry arrives', () => {
    const revoke = vi.fn();
    const cache = createViewerImageCache(10, 100);
    const entry = (name, size) => ({ src: `blob:${name}`, objectUrl: `blob:${name}`, revokeObjectURL: revoke, size });
    cache.set('big', entry('big', 200));
    expect(cache.size()).toBe(1);
    expect(cache.bytes()).toBe(200);
    cache.set('small', entry('small', 10));
    expect(cache.has('big')).toBe(false);
    expect(cache.has('small')).toBe(true);
    expect(cache.bytes()).toBe(10);
    expect(revoke).toHaveBeenCalledWith('blob:big');
  });

  it('evicts the least recently used entry after 300 cached images by default', () => {
    const revoke = vi.fn();
    const cache = createViewerImageCache();
    const entry = (name) => ({ src: `blob:${name}`, objectUrl: `blob:${name}`, revokeObjectURL: revoke });
    for (let i = 0; i < 300; i++) cache.set(`k${i}`, entry(`p${i}`));
    expect(cache.size()).toBe(300);
    expect(cache.get('k0')).toMatchObject({ src: 'blob:p0' });
    cache.set('k300', entry('p300'));
    expect(cache.size()).toBe(300);
    expect(cache.has('k0')).toBe(true);
    expect(cache.has('k1')).toBe(false);
    expect(revoke).toHaveBeenCalledWith('blob:p1');
    expect(cache.has('k300')).toBe(true);
  });

  it('shares one LRU pool across galleries and image modes', () => {
    const revoke = vi.fn();
    const cache = createViewerImageCache(3);
    const entry = (name) => ({ src: `blob:${name}`, objectUrl: `blob:${name}`, revokeObjectURL: revoke });
    cache.set('4435713:1:https://e-hentai.org/s/a/4435713-1:resample', entry('g1-p1-resample'));
    cache.set('4435713:1:https://e-hentai.org/s/a/4435713-1:full', entry('g1-p1-full'));
    cache.set('4435725:1:https://e-hentai.org/s/a/4435725-1:resample', entry('g2-p1-resample'));
    expect(cache.get('4435713:1:https://e-hentai.org/s/a/4435713-1:resample')).toMatchObject({ src: 'blob:g1-p1-resample' });
    cache.set('4435725:1:https://e-hentai.org/s/a/4435725-1:full', entry('g2-p1-full'));
    expect(cache.size()).toBe(3);
    expect(cache.has('4435713:1:https://e-hentai.org/s/a/4435713-1:full')).toBe(false);
    expect(revoke).toHaveBeenCalledWith('blob:g1-p1-full');
    expect(cache.has('4435713:1:https://e-hentai.org/s/a/4435713-1:resample')).toBe(true);
    expect(cache.has('4435725:1:https://e-hentai.org/s/a/4435725-1:resample')).toBe(true);
    expect(cache.has('4435725:1:https://e-hentai.org/s/a/4435725-1:full')).toBe(true);
  });
});

describe('loadViewerFullImage', () => {
  const page = { index: 1, url: 'https://e-hentai.org/s/abc/4436003-1' };

  it('fetches the page HTML, parses the image URL, fetches the binary and returns a blob URL', async () => {
    const fetchPage = vi.fn(() => ({
      promise: Promise.resolve({ status: 200, responseText: '<html>page</html>', url: page.url }),
      abort: vi.fn(),
    }));
    const parseImagePage = vi.fn(() => ({ imageURL: 'https://ehgt.org/full/1.jpg', fileName: '1.jpg', nextNL: null, resolution: { width: 1017, height: 1430 } }));
    const gmRequest = vi.fn(() => ({
      promise: Promise.resolve({
        status: 200,
        response: new Uint8Array([1, 2, 3]).buffer,
        responseHeaders: 'content-type: image/jpeg',
        finalUrl: 'https://ehgt.org/full/1.jpg',
      }),
      abort: vi.fn(),
    }));
    const createObjectURL = vi.fn(() => 'blob:full-1');
    const revokeObjectURL = vi.fn();
    const isActive = vi.fn(() => true);
    const handle = loadViewerFullImage(page, {
      fetchPage,
      parseImagePage,
      gmRequest,
      createObjectURL,
      revokeObjectURL,
      transport: 'xhr',
      timeout: 1234,
      maxRetries: 2,
      isLoggedIn: true,
      isActive,
    });
    const entry = await handle.promise;
    expect(fetchPage).toHaveBeenCalledWith(page.url, expect.objectContaining({
      transport: 'xhr',
      timeout: 1234,
      maxRetries: 2,
      isActive,
    }));
    expect(parseImagePage).toHaveBeenCalledWith('<html>page</html>', expect.objectContaining({
      isLoggedIn: true,
      forceAsLogin: false,
      forceResized: false,
      neverSendNL: false,
      prevNextNL: null,
    }));
    expect(gmRequest).toHaveBeenCalledWith(expect.objectContaining({
      method: 'GET',
      url: 'https://ehgt.org/full/1.jpg',
      responseType: 'arraybuffer',
      timeout: 1234,
      headers: { Referer: page.url, 'X-Alt-Referer': page.url },
    }));
    expect(entry).toMatchObject({
      src: 'blob:full-1',
      imageURL: 'https://ehgt.org/full/1.jpg',
      objectUrl: 'blob:full-1',
      pageURL: page.url,
      size: 3,
      resolution: { width: 1017, height: 1430 },
    });
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(createObjectURL.mock.calls[0][0].type).toBe('image/jpeg');
  });

  it('rejects with a parse error when the page image URL cannot be parsed', async () => {
    const fetchPage = vi.fn(() => ({ promise: Promise.resolve({ status: 200, responseText: '<html></html>' }), abort: vi.fn() }));
    const gmRequest = vi.fn();
    const handle = loadViewerFullImage(page, { fetchPage, parseImagePage: () => null, gmRequest });
    await expect(handle.promise).rejects.toMatchObject({ kind: 'parse' });
    expect(gmRequest).not.toHaveBeenCalled();

    const throwing = loadViewerFullImage(page, {
      fetchPage,
      parseImagePage: () => { throw new Error('bad html'); },
      gmRequest,
    });
    await expect(throwing.promise).rejects.toMatchObject({ kind: 'parse' });
  });

  it('rejects with HTTP and classification errors from the image request', async () => {
    const fetchPage = () => ({ promise: Promise.resolve({ status: 200, responseText: '<html></html>' }), abort: vi.fn() });
    const parseImagePage = () => ({ imageURL: 'https://ehgt.org/full/1.jpg' });
    const httpHandle = loadViewerFullImage(page, {
      fetchPage,
      parseImagePage,
      gmRequest: () => ({ promise: Promise.resolve({ status: 403, response: new ArrayBuffer(1) }), abort: vi.fn() }),
    });
    await expect(httpHandle.promise).rejects.toMatchObject({ kind: 'http', status: 403 });

    const quotaHandle = loadViewerFullImage(page, {
      fetchPage,
      parseImagePage,
      gmRequest: () => ({ promise: Promise.resolve({ status: 200, response: new ArrayBuffer(1), responseHeaders: 'content-type: text/html' }), abort: vi.fn() }),
      classifyImageResponse: () => ({ kind: 'quota' }),
    });
    await expect(quotaHandle.promise).rejects.toMatchObject({ kind: 'quota' });

    const mimeHandle = loadViewerFullImage(page, {
      fetchPage,
      parseImagePage,
      gmRequest: () => ({ promise: Promise.resolve({ status: 200, response: new ArrayBuffer(1), responseHeaders: 'content-type: text/html' }), abort: vi.fn() }),
      classifyImageResponse: () => ({ kind: 'bad-mime' }),
    });
    await expect(mimeHandle.promise).rejects.toMatchObject({ kind: 'mime' });
  });

  it('aborts the active page or image request', async () => {
    const pageDeferred = deferred();
    const pageAbort = vi.fn(() => pageDeferred.reject(Object.assign(new Error('aborted'), { kind: 'abort' })));
    const handle = loadViewerFullImage(page, {
      fetchPage: () => ({ promise: pageDeferred.promise, abort: pageAbort }),
      parseImagePage: () => ({ imageURL: 'https://ehgt.org/full/1.jpg' }),
      gmRequest: vi.fn(),
    });
    handle.abort();
    expect(pageAbort).toHaveBeenCalledTimes(1);
    await expect(handle.promise).rejects.toMatchObject({ kind: 'abort' });

    const imageDeferred = deferred();
    const imageAbort = vi.fn(() => imageDeferred.reject(Object.assign(new Error('aborted'), { kind: 'abort' })));
    const imageHandle = loadViewerFullImage(page, {
      fetchPage: () => ({ promise: Promise.resolve({ status: 200, responseText: '<html></html>' }), abort: vi.fn() }),
      parseImagePage: () => ({ imageURL: 'https://ehgt.org/full/1.jpg' }),
      gmRequest: () => ({ promise: imageDeferred.promise, abort: imageAbort }),
    });
    await Promise.resolve();
    await Promise.resolve();
    imageHandle.abort();
    expect(imageAbort).toHaveBeenCalledTimes(1);
    await expect(imageHandle.promise).rejects.toMatchObject({ kind: 'abort' });
  });

  it('loads the 1280x resampled image with forceResized in resample mode', async () => {
    const fetchPage = vi.fn(() => ({ promise: Promise.resolve({ status: 200, responseText: '<html>page</html>' }), abort: vi.fn() }));
    const parseImagePage = vi.fn(() => ({ imageURL: 'https://ehgt.org/h/resample-1280.jpg' }));
    const gmRequest = vi.fn(() => ({
      promise: Promise.resolve({
        status: 200,
        response: new Uint8Array([1, 2, 3]).buffer,
        responseHeaders: 'content-type: image/jpeg',
      }),
      abort: vi.fn(),
    }));
    const handle = loadViewerFullImage(page, {
      fetchPage,
      parseImagePage,
      gmRequest,
      createObjectURL: () => 'blob:resample-1',
      isLoggedIn: true,
      mode: 'resample',
    });
    const entry = await handle.promise;
    expect(parseImagePage).toHaveBeenCalledWith('<html>page</html>', expect.objectContaining({ forceResized: true }));
    expect(gmRequest).toHaveBeenCalledWith(expect.objectContaining({ url: 'https://ehgt.org/h/resample-1280.jpg' }));
    expect(entry).toMatchObject({ src: 'blob:resample-1', imageURL: 'https://ehgt.org/h/resample-1280.jpg', mode: 'resample', fallback: false, resolution: null });
  });

  it('falls back to the resampled image when the original image hits the quota limit', async () => {
    const fetchPage = vi.fn(() => ({ promise: Promise.resolve({ status: 200, responseText: '<html>page</html>' }), abort: vi.fn() }));
    const parseImagePage = vi.fn((html, opts) => ({
      imageURL: opts.forceResized ? 'https://ehgt.org/h/resample-1280.jpg' : 'https://e-hentai.org/fullimg.php?gid=1&page=1&key=x',
      resolution: { width: 1017, height: 1430 },
    }));
    const gmRequest = vi.fn((opts) => {
      if (opts.url.includes('fullimg.php')) {
        return {
          promise: Promise.resolve({ status: 200, response: new ArrayBuffer(144), responseHeaders: 'content-type: text/html' }),
          abort: vi.fn(),
        };
      }
      return {
        promise: Promise.resolve({ status: 200, response: new Uint8Array([1, 2, 3]).buffer, responseHeaders: 'content-type: image/jpeg' }),
        abort: vi.fn(),
      };
    });
    const handle = loadViewerFullImage(page, {
      fetchPage,
      parseImagePage,
      gmRequest,
      createObjectURL: () => 'blob:resample-fallback',
      isLoggedIn: true,
      mode: 'full',
    });
    const entry = await handle.promise;
    expect(fetchPage).toHaveBeenCalledTimes(1);
    expect(parseImagePage).toHaveBeenNthCalledWith(1, '<html>page</html>', expect.objectContaining({ forceResized: false }));
    expect(parseImagePage).toHaveBeenNthCalledWith(2, '<html>page</html>', expect.objectContaining({ forceResized: true }));
    expect(gmRequest).toHaveBeenCalledTimes(2);
    expect(entry).toMatchObject({
      src: 'blob:resample-fallback',
      imageURL: 'https://ehgt.org/h/resample-1280.jpg',
      mode: 'resample',
      fallback: true,
      resolution: { width: 1017, height: 1430 },
    });
  });

  it('rejects with the original quota error when the resample fallback also fails', async () => {
    const fetchPage = () => ({ promise: Promise.resolve({ status: 200, responseText: '<html>page</html>' }), abort: vi.fn() });
    const parseImagePage = vi.fn((html, opts) => ({ imageURL: opts.forceResized ? 'https://ehgt.org/h/resample.jpg' : 'https://e-hentai.org/fullimg.php?gid=1&page=1&key=x' }));
    const gmRequest = vi.fn(() => ({
      promise: Promise.resolve({ status: 200, response: new ArrayBuffer(144), responseHeaders: 'content-type: text/html' }),
      abort: vi.fn(),
    }));
    const handle = loadViewerFullImage(page, { fetchPage, parseImagePage, gmRequest, mode: 'full' });
    await expect(handle.promise).rejects.toMatchObject({ kind: 'quota' });
    expect(gmRequest).toHaveBeenCalledTimes(2);

    const noFallback = loadViewerFullImage(page, { fetchPage, parseImagePage, gmRequest, mode: 'full', fallbackOnQuota: false });
    await expect(noFallback.promise).rejects.toMatchObject({ kind: 'quota' });
  });

  it('rejects immediately when the page URL is missing', async () => {
    const handle = loadViewerFullImage({ index: 1, url: '' });
    await expect(handle.promise).rejects.toMatchObject({ kind: 'missing-page' });
  });

  it('retries transient network and timeout image failures with backoff and resolves', async () => {
    const fetchPage = () => ({ promise: Promise.resolve({ status: 200, responseText: '<html>page</html>' }), abort: vi.fn() });
    const parseImagePage = () => ({ imageURL: 'https://ehgt.org/h/resample-1.jpg' });
    const calls = [];
    const gmRequest = vi.fn(() => {
      calls.push(calls.length + 1);
      if (calls.length === 1) return { promise: Promise.reject(Object.assign(new Error('request'), { kind: 'request', retryable: false })), abort: vi.fn() };
      if (calls.length === 2) return { promise: Promise.reject(Object.assign(new Error('timeout'), { kind: 'timeout' })), abort: vi.fn() };
      return {
        promise: Promise.resolve({ status: 200, response: new Uint8Array([1, 2, 3]).buffer, responseHeaders: 'content-type: image/jpeg' }),
        abort: vi.fn(),
      };
    });
    const started = Date.now();
    const handle = loadViewerFullImage(page, {
      fetchPage,
      parseImagePage,
      gmRequest,
      createObjectURL: () => 'blob:retry-ok',
      imageRetries: 2,
      retryDelay: 5,
      mode: 'resample',
    });
    const entry = await handle.promise;
    expect(gmRequest).toHaveBeenCalledTimes(3);
    expect(Date.now() - started).toBeGreaterThanOrEqual(10);
    expect(entry).toMatchObject({ src: 'blob:retry-ok', mode: 'resample', fallback: false });
  });

  it('stops after the configured image retry budget and does not retry non-transient errors', async () => {
    const fetchPage = () => ({ promise: Promise.resolve({ status: 200, responseText: '<html>page</html>' }), abort: vi.fn() });
    const parseImagePage = () => ({ imageURL: 'https://ehgt.org/h/resample-1.jpg' });
    const failing = vi.fn(() => ({
      promise: Promise.reject(Object.assign(new Error('network'), { kind: 'error', retryable: true })),
      abort: vi.fn(),
    }));
    const exhausted = loadViewerFullImage(page, { fetchPage, parseImagePage, gmRequest: failing, mode: 'resample', imageRetries: 2, retryDelay: 0 });
    await expect(exhausted.promise).rejects.toMatchObject({ kind: 'error' });
    expect(failing).toHaveBeenCalledTimes(3);

    const forbidden = vi.fn(() => ({
      promise: Promise.resolve({ status: 200, response: new Uint8Array([1]).buffer, responseHeaders: 'content-type: text/html' }),
      abort: vi.fn(),
    }));
    const rejected = loadViewerFullImage(page, {
      fetchPage,
      parseImagePage,
      gmRequest: forbidden,
      classifyImageResponse: () => ({ kind: 'forbidden' }),
      imageRetries: 2,
      retryDelay: 0,
    });
    await expect(rejected.promise).rejects.toMatchObject({ kind: 'forbidden' });
    expect(forbidden).toHaveBeenCalledTimes(1);
  });

  it('aborts while waiting between image retries without issuing another request', async () => {
    const fetchPage = () => ({ promise: Promise.resolve({ status: 200, responseText: '<html>page</html>' }), abort: vi.fn() });
    const parseImagePage = () => ({ imageURL: 'https://ehgt.org/h/resample-1.jpg' });
    const gmRequest = vi.fn(() => ({
      promise: Promise.reject(Object.assign(new Error('network'), { kind: 'error', retryable: true })),
      abort: vi.fn(),
    }));
    const handle = loadViewerFullImage(page, { fetchPage, parseImagePage, gmRequest, imageRetries: 2, retryDelay: 40 });
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(gmRequest).toHaveBeenCalledTimes(1);
    handle.abort();
    await expect(handle.promise).rejects.toMatchObject({ kind: 'abort' });
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 60));
    expect(gmRequest).toHaveBeenCalledTimes(1);
  });

  it('falls back to the resampled image when the original fails with a network error', async () => {
    const fetchPage = vi.fn(() => ({ promise: Promise.resolve({ status: 200, responseText: '<html>page</html>' }), abort: vi.fn() }));
    const parseImagePage = vi.fn((html, opts) => ({
      imageURL: opts.forceResized ? 'https://ehgt.org/h/resample-1280.jpg' : 'https://e-hentai.org/fullimg.php?gid=1&page=1&key=x',
      resolution: { width: 1017, height: 1430 },
    }));
    const requested = [];
    const gmRequest = vi.fn((opts) => {
      requested.push(opts.url);
      if (opts.url.includes('fullimg.php')) {
        return {
          promise: Promise.reject(Object.assign(new Error('network'), { kind: 'error', retryable: true })),
          abort: vi.fn(),
        };
      }
      return {
        promise: Promise.resolve({ status: 200, response: new Uint8Array([1, 2, 3]).buffer, responseHeaders: 'content-type: image/jpeg' }),
        abort: vi.fn(),
      };
    });
    const handle = loadViewerFullImage(page, {
      fetchPage,
      parseImagePage,
      gmRequest,
      createObjectURL: () => 'blob:network-fallback',
      isLoggedIn: true,
      mode: 'full',
      imageRetries: 1,
      retryDelay: 0,
    });
    const entry = await handle.promise;
    expect(fetchPage).toHaveBeenCalledTimes(1);
    expect(parseImagePage).toHaveBeenNthCalledWith(1, '<html>page</html>', expect.objectContaining({ forceResized: false }));
    expect(parseImagePage).toHaveBeenNthCalledWith(2, '<html>page</html>', expect.objectContaining({ forceResized: true }));
    expect(requested).toEqual([
      'https://e-hentai.org/fullimg.php?gid=1&page=1&key=x',
      'https://e-hentai.org/fullimg.php?gid=1&page=1&key=x',
      'https://ehgt.org/h/resample-1280.jpg',
    ]);
    expect(entry).toMatchObject({
      src: 'blob:network-fallback',
      imageURL: 'https://ehgt.org/h/resample-1280.jpg',
      mode: 'resample',
      fallback: true,
      resolution: { width: 1017, height: 1430 },
    });
  });

  it('does not fall back to resample on network errors in resample mode', async () => {
    const fetchPage = () => ({ promise: Promise.resolve({ status: 200, responseText: '<html>page</html>' }), abort: vi.fn() });
    const parseImagePage = vi.fn(() => ({ imageURL: 'https://ehgt.org/h/resample-1280.jpg' }));
    const gmRequest = vi.fn(() => ({
      promise: Promise.reject(Object.assign(new Error('network'), { kind: 'error', retryable: true })),
      abort: vi.fn(),
    }));
    const handle = loadViewerFullImage(page, { fetchPage, parseImagePage, gmRequest, mode: 'resample', imageRetries: 0, retryDelay: 0 });
    await expect(handle.promise).rejects.toMatchObject({ kind: 'error' });
    expect(parseImagePage).toHaveBeenCalledTimes(1);
    expect(gmRequest).toHaveBeenCalledTimes(1);
  });
});

describe('inferMimeFromUrl', () => {
  it('maps common image extensions and ignores query strings', () => {
    expect(inferMimeFromUrl('https://ehgt.org/a.jpg?x=1')).toBe('image/jpeg');
    expect(inferMimeFromUrl('https://ehgt.org/a.jpeg')).toBe('image/jpeg');
    expect(inferMimeFromUrl('https://ehgt.org/a.png')).toBe('image/png');
    expect(inferMimeFromUrl('https://ehgt.org/a.webp')).toBe('image/webp');
    expect(inferMimeFromUrl('https://ehgt.org/a.gif')).toBe('image/gif');
    expect(inferMimeFromUrl('https://ehgt.org/a')).toBe('');
  });
});
