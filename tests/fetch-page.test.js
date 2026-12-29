import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  PAGE_FETCH_CONCURRENCY,
  PAGE_FETCH_TIMEOUT,
  fetchPage,
  fetchPageViaGm,
  fetchPageWithRetry,
  fetchPagesPool,
} from '../src/core/net/fetch-page.js';

class FakeXHR {
  constructor() {
    this.status = 0;
    this.responseText = '';
    this.responseURL = '';
    this.timeout = 0;
    this.onload = null;
    this.onerror = null;
    this.ontimeout = null;
    this.onabort = null;
    this.method = null;
    this.url = null;
    this.headers = {};
    this.body = undefined;
    this.aborted = false;
    this.sent = false;
    FakeXHR.instances.push(this);
  }
  open(method, url) {
    this.method = method;
    this.url = url;
  }
  setRequestHeader(name, value) {
    this.headers[name] = value;
  }
  send(body) {
    this.body = body;
    this.sent = true;
  }
  abort() {
    this.aborted = true;
    if (typeof this.onabort === 'function') this.onabort();
  }
  respond(status, responseText) {
    this.status = status;
    this.responseText = responseText;
    if (typeof this.onload === 'function') this.onload();
  }
  fail() {
    if (typeof this.onerror === 'function') this.onerror();
  }
  timeoutOut() {
    if (typeof this.ontimeout === 'function') this.ontimeout();
  }
}
FakeXHR.instances = [];

function wait(ms = 0) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  FakeXHR.instances = [];
  vi.stubGlobal('XMLHttpRequest', FakeXHR);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchPage', () => {
  it('resolves with status and responseText on HTTP 200', async () => {
    const handle = fetchPage('https://e-hentai.org/g/1/?p=0', { timeout: 1000 });
    const xhr = FakeXHR.instances[0];
    expect(xhr.method).toBe('GET');
    expect(xhr.url).toBe('https://e-hentai.org/g/1/?p=0');
    expect(xhr.timeout).toBe(1000);
    expect(xhr.sent).toBe(true);

    xhr.respond(200, '<html>ok</html>');
    await expect(handle.promise).resolves.toMatchObject({
      status: 200,
      responseText: '<html>ok</html>',
      url: 'https://e-hentai.org/g/1/?p=0',
    });
  });

  it('uses the default timeout and supports headers', async () => {
    const handle = fetchPage('https://e-hentai.org/g/1/?p=0', {
      headers: { 'X-Test': '1' },
    });
    const xhr = FakeXHR.instances[0];
    expect(xhr.timeout).toBe(PAGE_FETCH_TIMEOUT);
    expect(xhr.headers).toEqual({ 'X-Test': '1' });
    xhr.respond(200, 'ok');
    await expect(handle.promise).resolves.toMatchObject({ responseText: 'ok' });
  });

  it('rejects on non-200 status and empty responseText', async () => {
    const notFound = fetchPage('https://e-hentai.org/g/1/?p=0');
    FakeXHR.instances[0].respond(404, 'not found');
    await expect(notFound.promise).rejects.toMatchObject({ kind: 'http', status: 404 });

    const empty = fetchPage('https://e-hentai.org/g/1/?p=1');
    FakeXHR.instances[1].respond(200, '');
    await expect(empty.promise).rejects.toMatchObject({ kind: 'http', status: 200 });
  });

  it('rejects on network error and timeout callbacks', async () => {
    const network = fetchPage('https://e-hentai.org/g/1/?p=0');
    FakeXHR.instances[0].fail();
    await expect(network.promise).rejects.toMatchObject({ kind: 'network' });

    const timeout = fetchPage('https://e-hentai.org/g/1/?p=1');
    FakeXHR.instances[1].timeoutOut();
    await expect(timeout.promise).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('aborts the XHR and rejects with AbortError', async () => {
    const handle = fetchPage('https://e-hentai.org/g/1/?p=0');
    const xhr = FakeXHR.instances[0];
    const expectation = expect(handle.promise).rejects.toMatchObject({
      name: 'AbortError',
      kind: 'abort',
    });
    handle.abort();
    await expectation;
    expect(xhr.aborted).toBe(true);
    handle.abort();
    expect(xhr.aborted).toBe(true);
  });

  it('times out and aborts when the XHR never responds', async () => {
    const handle = fetchPage('https://e-hentai.org/g/1/?p=0', { timeout: 20 });
    const xhr = FakeXHR.instances[0];
    await expect(handle.promise).rejects.toMatchObject({ kind: 'timeout' });
    expect(xhr.aborted).toBe(true);
  });

  it('clears the timeout timer after onload', async () => {
    const handle = fetchPage('https://e-hentai.org/g/1/?p=0', { timeout: 20 });
    const xhr = FakeXHR.instances[0];
    xhr.respond(200, 'ok');
    await expect(handle.promise).resolves.toMatchObject({ responseText: 'ok' });
    await wait(40);
    expect(xhr.aborted).toBe(false);
  });
});

describe('fetchPageWithRetry', () => {
  it('retries failed requests and resolves on a later success', async () => {
    const onRetry = vi.fn();
    const handle = fetchPageWithRetry('https://e-hentai.org/g/1/?p=0', {
      timeout: 1000,
      maxRetries: 2,
      onRetry,
    });
    expect(FakeXHR.instances.length).toBe(1);
    FakeXHR.instances[0].fail();
    await wait();
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(FakeXHR.instances.length).toBe(2);

    FakeXHR.instances[1].respond(200, 'ok');
    await expect(handle.promise).resolves.toMatchObject({ responseText: 'ok' });
  });

  it('stops after maxRetries and rejects with the last error', async () => {
    const onRetry = vi.fn();
    const handle = fetchPageWithRetry('https://e-hentai.org/g/1/?p=0', {
      timeout: 1000,
      maxRetries: 1,
      onRetry,
    });
    const expectation = expect(handle.promise).rejects.toMatchObject({ kind: 'network' });
    FakeXHR.instances[0].fail();
    await wait();
    expect(FakeXHR.instances.length).toBe(2);
    FakeXHR.instances[1].fail();
    await expectation;
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('retries when validate throws and reports the parse error', async () => {
    const handle = fetchPageWithRetry('https://e-hentai.org/g/1/?p=0', {
      timeout: 1000,
      maxRetries: 1,
      validate: () => {
        const error = new Error('bad page');
        error.kind = 'parse';
        throw error;
      },
    });
    const expectation = expect(handle.promise).rejects.toMatchObject({ kind: 'parse' });
    FakeXHR.instances[0].respond(200, 'bad');
    await wait();
    expect(FakeXHR.instances.length).toBe(2);
    FakeXHR.instances[1].respond(200, 'bad');
    await expectation;
  });

  it('waits for retryDelayMs between retries and aborts a pending retry timer', async () => {
    const onRetry = vi.fn();
    const delayed = fetchPageWithRetry('https://e-hentai.org/g/1/?p=0', { timeout: 1000, maxRetries: 2, retryDelayMs: 15, onRetry });
    expect(FakeXHR.instances.length).toBe(1);
    FakeXHR.instances[0].fail();
    await wait(5);
    expect(FakeXHR.instances.length).toBe(1);
    await wait(20);
    expect(FakeXHR.instances.length).toBe(2);
    FakeXHR.instances[1].fail();
    await wait(5);
    expect(FakeXHR.instances.length).toBe(2);
    await wait(40);
    expect(FakeXHR.instances.length).toBe(3);
    FakeXHR.instances[2].respond(200, '<html>ok</html>');
    await expect(delayed.promise).resolves.toMatchObject({ responseText: '<html>ok</html>' });
    expect(onRetry).toHaveBeenCalledTimes(2);

    const aborted = fetchPageWithRetry('https://e-hentai.org/g/1/?p=1', { timeout: 1000, maxRetries: 2, retryDelayMs: 25 });
    FakeXHR.instances[3].fail();
    await wait(2);
    aborted.abort();
    await expect(aborted.promise).rejects.toMatchObject({ kind: 'abort' });
    await wait(40);
    expect(FakeXHR.instances.length).toBe(4);
  });

  it('does not retry non-retryable errors', async () => {
    const onRetry = vi.fn();
    const handle = fetchPageWithRetry('https://e-hentai.org/g/1/?p=0', {
      timeout: 1000,
      maxRetries: 3,
      onRetry,
      validate: () => {
        const error = new Error('fatal');
        error.kind = 'parse';
        error.retryable = false;
        throw error;
      },
    });
    const expectation = expect(handle.promise).rejects.toMatchObject({ kind: 'parse' });
    FakeXHR.instances[0].respond(200, 'bad');
    await expectation;
    expect(onRetry).not.toHaveBeenCalled();
    expect(FakeXHR.instances.length).toBe(1);
  });

  it('aborts the current request and stops retrying', async () => {
    const handle = fetchPageWithRetry('https://e-hentai.org/g/1/?p=0', {
      timeout: 1000,
      maxRetries: 3,
    });
    const xhr = FakeXHR.instances[0];
    const expectation = expect(handle.promise).rejects.toMatchObject({ kind: 'abort' });
    handle.abort();
    await expectation;
    expect(xhr.aborted).toBe(true);
    expect(FakeXHR.instances.length).toBe(1);
  });

  it('rejects with AbortError when isActive is false', async () => {
    const handle = fetchPageWithRetry('https://e-hentai.org/g/1/?p=0', {
      isActive: () => false,
    });
    await expect(handle.promise).rejects.toMatchObject({ kind: 'abort' });
    expect(FakeXHR.instances.length).toBe(0);
  });
});

describe('fetchPagesPool', () => {
  it('respects the concurrency limit and preserves result order', async () => {
    const handles = [];
    let active = 0;
    let maxActive = 0;
    const fetchOne = vi.fn((index) => {
      active++;
      maxActive = Math.max(maxActive, active);
      const d = deferred();
      const handle = {
        promise: d.promise,
        abort: vi.fn(() => {
          d.reject(Object.assign(new Error('aborted'), { name: 'AbortError', kind: 'abort' }));
        }),
        resolve: (value) => {
          active--;
          d.resolve(value);
        },
        reject: (error) => {
          active--;
          d.reject(error);
        },
      };
      handles[index] = handle;
      return handle;
    });

    const pool = fetchPagesPool(5, fetchOne, { concurrency: 2 });
    expect(fetchOne).toHaveBeenCalledTimes(2);
    expect(maxActive).toBe(2);

    handles[1].resolve('page-1');
    await wait();
    expect(fetchOne).toHaveBeenCalledTimes(3);
    handles[0].resolve('page-0');
    await wait();
    expect(fetchOne).toHaveBeenCalledTimes(4);
    handles[3].resolve('page-3');
    await wait();
    expect(fetchOne).toHaveBeenCalledTimes(5);
    handles[2].resolve('page-2');
    await wait();
    handles[4].resolve('page-4');

    await expect(pool.promise).resolves.toEqual([
      'page-0',
      'page-1',
      'page-2',
      'page-3',
      'page-4',
    ]);
    expect(maxActive).toBe(2);
  });

  it('uses the default concurrency constant', async () => {
    const handles = [];
    const fetchOne = vi.fn((index) => {
      const d = deferred();
      handles[index] = { promise: d.promise, abort: vi.fn(), resolve: d.resolve };
      return handles[index];
    });
    const pool = fetchPagesPool(10, fetchOne);
    expect(fetchOne).toHaveBeenCalledTimes(PAGE_FETCH_CONCURRENCY);
    pool.abort();
    await expect(pool.promise).rejects.toMatchObject({ kind: 'abort' });
  });

  it('aborts active requests and stops scheduling on partial failure', async () => {
    const handles = [];
    const fetchOne = vi.fn((index) => {
      const d = deferred();
      const handle = {
        promise: d.promise,
        abort: vi.fn(() => {
          d.reject(Object.assign(new Error('aborted'), { name: 'AbortError', kind: 'abort' }));
        }),
        resolve: d.resolve,
        reject: d.reject,
      };
      handles[index] = handle;
      return handle;
    });
    const pool = fetchPagesPool(5, fetchOne, { concurrency: 3 });
    const failure = Object.assign(new Error('page failed'), { kind: 'network' });
    const expectation = expect(pool.promise).rejects.toMatchObject({ kind: 'network' });
    handles[1].reject(failure);
    await expectation;

    expect(handles[0].abort).toHaveBeenCalledTimes(1);
    expect(handles[2].abort).toHaveBeenCalledTimes(1);
    expect(fetchOne).toHaveBeenCalledTimes(3);
  });

  it('abort cancels all active requests and rejects with AbortError', async () => {
    const handles = [];
    const fetchOne = vi.fn((index) => {
      const d = deferred();
      const handle = {
        promise: d.promise,
        abort: vi.fn(() => {
          d.reject(Object.assign(new Error('aborted'), { name: 'AbortError', kind: 'abort' }));
        }),
      };
      handles[index] = handle;
      return handle;
    });
    const pool = fetchPagesPool(5, fetchOne, { concurrency: 2 });
    const expectation = expect(pool.promise).rejects.toMatchObject({ kind: 'abort' });
    pool.abort();
    await expectation;

    expect(handles[0].abort).toHaveBeenCalledTimes(1);
    expect(handles[1].abort).toHaveBeenCalledTimes(1);
    expect(fetchOne).toHaveBeenCalledTimes(2);
  });

  it('resolves an empty pool immediately', async () => {
    const fetchOne = vi.fn();
    const pool = fetchPagesPool(0, fetchOne);
    await expect(pool.promise).resolves.toEqual([]);
    expect(fetchOne).not.toHaveBeenCalled();
  });

  it('accepts plain promises from fetchOne', async () => {
    const pool = fetchPagesPool(3, (index) => Promise.resolve(index * 2), { concurrency: 2 });
    await expect(pool.promise).resolves.toEqual([0, 2, 4]);
  });

  it('collects per-page errors and keeps loading other pages when continueOnError is set', async () => {
    const failure = Object.assign(new Error('page failed'), { kind: 'network' });
    const fetchOne = vi.fn((index) => {
      if (index === 1) return Promise.reject(failure);
      if (index === 2) throw failure;
      return Promise.resolve(`page-${index}`);
    });
    const pool = fetchPagesPool(4, fetchOne, { concurrency: 2, continueOnError: true });
    const results = await pool.promise;
    expect(results[0]).toBe('page-0');
    expect(results[1]).toEqual({ error: failure });
    expect(results[2]).toEqual({ error: failure });
    expect(results[3]).toBe('page-3');
    expect(fetchOne).toHaveBeenCalledTimes(4);
  });
});


describe('fetchPage transport: gm', () => {
  const originalLegacy = globalThis.GM_xmlhttpRequest;
  function setGmImpl(impl) {
    globalThis.GM_xmlhttpRequest = impl;
  }
  afterEach(() => {
    globalThis.GM_xmlhttpRequest = originalLegacy;
  });

  it('uses GM_xmlhttpRequest with anonymous:false and maps the response', async () => {
    const calls = [];
    setGmImpl((details) => {
      calls.push(details);
      setTimeout(() => details.onload({ status: 200, responseText: '<html>ok</html>', finalUrl: 'https://exhentai.org/g/1/aaaaaaaaaa/' }), 0);
      return { abort: vi.fn() };
    });
    const handle = fetchPage('https://exhentai.org/g/1/aaaaaaaaaa/', { transport: 'gm', timeout: 1234 });
    const res = await handle.promise;
    expect(calls.length).toBe(1);
    expect(calls[0]).toMatchObject({ method: 'GET', url: 'https://exhentai.org/g/1/aaaaaaaaaa/', timeout: 1234, anonymous: false });
    expect(res).toEqual({
      status: 200,
      responseText: '<html>ok</html>',
      responseURL: 'https://exhentai.org/g/1/aaaaaaaaaa/',
      url: 'https://exhentai.org/g/1/aaaaaaaaaa/',
    });
  });

  it('rejects with http errors for non-200 or empty responses', async () => {
    setGmImpl((details) => {
      setTimeout(() => details.onload({ status: 403, responseText: 'denied' }), 0);
      return { abort: vi.fn() };
    });
    await expect(fetchPageViaGm('https://exhentai.org/g/1/aaaaaaaaaa/').promise).rejects.toMatchObject({ kind: 'http', status: 403 });
  });

  it('maps GM timeouts, aborts and network errors', async () => {
    setGmImpl((details) => {
      setTimeout(() => details.ontimeout({ status: 0 }), 0);
      return { abort: vi.fn() };
    });
    await expect(fetchPageViaGm('https://exhentai.org/g/1/aaaaaaaaaa/', { timeout: 50 }).promise).rejects.toMatchObject({ kind: 'timeout' });

    setGmImpl((details) => {
      setTimeout(() => details.onerror({ error: 'network down', status: 0 }), 0);
      return { abort: vi.fn() };
    });
    await expect(fetchPageViaGm('https://exhentai.org/g/1/aaaaaaaaaa/').promise).rejects.toMatchObject({ kind: 'network' });

    const abort = vi.fn();
    setGmImpl(() => ({ abort }));
    const handle = fetchPageViaGm('https://exhentai.org/g/1/aaaaaaaaaa/');
    handle.abort();
    await expect(handle.promise).rejects.toMatchObject({ kind: 'abort' });
    expect(abort).toHaveBeenCalledTimes(1);
  });

  it('passes transport through fetchPageWithRetry', async () => {
    const calls = [];
    setGmImpl((details) => {
      calls.push(details);
      setTimeout(() => details.onload({ status: 200, responseText: 'ok' }), 0);
      return { abort: vi.fn() };
    });
    const handle = fetchPageWithRetry('https://exhentai.org/g/1/aaaaaaaaaa/', { transport: 'gm', maxRetries: 1 });
    await expect(handle.promise).resolves.toMatchObject({ responseText: 'ok' });
    expect(calls.length).toBe(1);
    expect(calls[0].anonymous).toBe(false);
  });
});
