import { describe, it, expect, vi, afterEach } from 'vitest';
import { gmRequest, gmXmlHttpRequest } from '../src/core/net/gm-request.js';

const originalGM = globalThis.GM;
const originalGMXhr = globalThis.GM_xmlhttpRequest;

afterEach(() => {
  globalThis.GM = originalGM;
  globalThis.GM_xmlhttpRequest = originalGMXhr;
  vi.useRealTimers();
});

function wait(ms = 0) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('gmRequest', () => {
  it('resolves on onload and forwards progress/load callbacks', async () => {
    const requests = [];
    const abort = vi.fn();
    const xmlHttpRequest = vi.fn((details) => {
      requests.push(details);
      return { abort };
    });
    globalThis.GM = { xmlHttpRequest };
    const onprogress = vi.fn();
    const onload = vi.fn();
    const handle = gmRequest({
      method: 'GET',
      url: 'https://e-hentai.org/home.php',
      timeout: 1000,
      onprogress,
      onload,
    });

    expect(xmlHttpRequest).toHaveBeenCalledTimes(1);
    const details = requests[0];
    expect(details.method).toBe('GET');
    expect(details.url).toBe('https://e-hentai.org/home.php');
    expect(details.timeout).toBe(1000);

    const progress = { loaded: 10, total: 100 };
    details.onprogress(progress);
    expect(onprogress).toHaveBeenCalledWith(progress);

    const response = { status: 200, responseText: 'ok' };
    details.onload(response);
    await expect(handle.promise).resolves.toBe(response);
    expect(onload).toHaveBeenCalledWith(response);
    expect(abort).not.toHaveBeenCalled();
  });

  it('falls back to legacy GM_xmlhttpRequest when GM.* is absent', async () => {
    globalThis.GM = undefined;
    const xmlHttpRequest = vi.fn(() => ({ abort: vi.fn() }));
    globalThis.GM_xmlhttpRequest = xmlHttpRequest;
    const handle = gmRequest({ url: 'https://e-hentai.org/home.php' });

    expect(xmlHttpRequest).toHaveBeenCalledTimes(1);
    const details = xmlHttpRequest.mock.calls[0][0];
    details.onload({ status: 200, responseText: 'legacy' });
    await expect(handle.promise).resolves.toEqual({ status: 200, responseText: 'legacy' });
  });

  it('prefers GM.xmlHttpRequest over legacy GM_xmlhttpRequest', async () => {
    const legacy = vi.fn(() => ({ abort: vi.fn() }));
    const modern = vi.fn(() => ({ abort: vi.fn() }));
    globalThis.GM = { xmlHttpRequest: modern };
    globalThis.GM_xmlhttpRequest = legacy;
    const handle = gmRequest({ url: 'https://e-hentai.org/home.php' });

    expect(modern).toHaveBeenCalledTimes(1);
    expect(legacy).not.toHaveBeenCalled();
    modern.mock.calls[0][0].onload({ status: 200 });
    await expect(handle.promise).resolves.toEqual({ status: 200 });
  });

  it('rejects on onerror and forwards the response', async () => {
    let details;
    globalThis.GM = {
      xmlHttpRequest: vi.fn((d) => {
        details = d;
        return { abort: vi.fn() };
      }),
    };
    const onerror = vi.fn();
    const handle = gmRequest({ url: 'https://e-hentai.org/home.php', onerror });
    const response = { error: 'network down', status: 0 };
    const expectation = expect(handle.promise).rejects.toMatchObject({
      kind: 'error',
      response,
    });
    details.onerror(response);
    await expectation;
    expect(onerror).toHaveBeenCalledWith(response);
  });

  it('rejects on ontimeout and forwards the response', async () => {
    let details;
    globalThis.GM = {
      xmlHttpRequest: vi.fn((d) => {
        details = d;
        return { abort: vi.fn() };
      }),
    };
    const ontimeout = vi.fn();
    const handle = gmRequest({ url: 'https://e-hentai.org/home.php', ontimeout });
    const response = { error: 'timeout', status: 0 };
    const expectation = expect(handle.promise).rejects.toMatchObject({
      kind: 'timeout',
      response,
    });
    details.ontimeout(response);
    await expectation;
    expect(ontimeout).toHaveBeenCalledWith(response);
  });

  it('times out and aborts the underlying request when no callback fires', async () => {
    const abort = vi.fn();
    globalThis.GM = { xmlHttpRequest: vi.fn(() => ({ abort })) };
    const ontimeout = vi.fn();
    const handle = gmRequest({
      url: 'https://e-hentai.org/home.php',
      timeout: 20,
      ontimeout,
    });

    await expect(handle.promise).rejects.toMatchObject({ kind: 'timeout' });
    expect(ontimeout).toHaveBeenCalledTimes(1);
    expect(abort).toHaveBeenCalledTimes(1);
  });

  it('clears the timeout timer after onload', async () => {
    const abort = vi.fn();
    let details;
    globalThis.GM = {
      xmlHttpRequest: vi.fn((d) => {
        details = d;
        return { abort };
      }),
    };
    const ontimeout = vi.fn();
    const handle = gmRequest({
      url: 'https://e-hentai.org/home.php',
      timeout: 20,
      ontimeout,
    });
    details.onload({ status: 200 });
    await expect(handle.promise).resolves.toEqual({ status: 200 });
    await wait(40);
    expect(ontimeout).not.toHaveBeenCalled();
    expect(abort).not.toHaveBeenCalled();
  });

  it('aborts the underlying request and rejects with AbortError', async () => {
    const abort = vi.fn();
    let details;
    globalThis.GM = {
      xmlHttpRequest: vi.fn((d) => {
        details = d;
        return { abort };
      }),
    };
    const onabort = vi.fn();
    const onload = vi.fn();
    const handle = gmRequest({
      url: 'https://e-hentai.org/home.php',
      onabort,
      onload,
    });
    const expectation = expect(handle.promise).rejects.toMatchObject({
      name: 'AbortError',
      kind: 'abort',
    });
    handle.abort();
    await expectation;
    expect(abort).toHaveBeenCalledTimes(1);
    expect(onabort).toHaveBeenCalledTimes(1);

    details.onload({ status: 200 });
    expect(onload).not.toHaveBeenCalled();
    handle.abort();
    expect(abort).toHaveBeenCalledTimes(1);
  });

  it('rejects with a non-retryable error when GM_xmlhttpRequest is unavailable', async () => {
    globalThis.GM = undefined;
    globalThis.GM_xmlhttpRequest = undefined;
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onerror = vi.fn();
    const handle = gmRequest({ url: 'https://e-hentai.org/home.php', onerror });

    await expect(handle.promise).rejects.toMatchObject({
      kind: 'error',
      retryable: false,
    });
    expect(onerror).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith(
      '[EHD] GM_xmlhttpRequest is not available in this userscript manager.'
    );
  });

  it('rejects when GM_xmlhttpRequest throws synchronously', async () => {
    globalThis.GM = {
      xmlHttpRequest: vi.fn(() => {
        throw new Error('boom');
      }),
    };
    const onerror = vi.fn();
    const handle = gmRequest({ url: 'https://e-hentai.org/home.php', onerror });

    await expect(handle.promise).rejects.toMatchObject({
      kind: 'request',
      retryable: false,
      message: 'boom',
    });
    expect(onerror).toHaveBeenCalledTimes(1);
  });

  it('gmXmlHttpRequest returns the underlying request handle', () => {
    const abort = vi.fn();
    globalThis.GM = { xmlHttpRequest: vi.fn(() => ({ abort })) };
    const handle = gmXmlHttpRequest({ url: 'https://e-hentai.org/home.php' });
    expect(handle.abort).toBe(abort);
  });
});
