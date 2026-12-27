import { describe, it, expect, vi, afterEach } from 'vitest';

describe('setImmediate shim', () => {
  const originalSetImmediate = window.setImmediate;
  const originalClearImmediate = window.clearImmediate;
  const originalMessageChannel = window.MessageChannel;

  afterEach(() => {
    if (originalSetImmediate === undefined) delete window.setImmediate;
    else window.setImmediate = originalSetImmediate;
    if (originalClearImmediate === undefined) delete window.clearImmediate;
    else window.clearImmediate = originalClearImmediate;
    if (originalMessageChannel === undefined) delete window.MessageChannel;
    else window.MessageChannel = originalMessageChannel;
    vi.resetModules();
  });

  it('falls back to setTimeout when MessageChannel is unavailable', async () => {
    delete window.setImmediate;
    delete window.clearImmediate;
    delete window.MessageChannel;
    vi.resetModules();
    await import('../src/core/set-immediate-shim.js');

    expect(typeof window.setImmediate).toBe('function');
    expect(typeof window.clearImmediate).toBe('function');

    const calls = [];
    await new Promise((resolve) => {
      window.setImmediate((a, b) => {
        calls.push([a, b]);
        resolve();
      }, 'x', 42);
    });
    expect(calls).toEqual([['x', 42]]);

    const fn = vi.fn();
    const handle = window.setImmediate(fn);
    window.clearImmediate(handle);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(fn).not.toHaveBeenCalled();
  });

  it('uses MessageChannel when available', async () => {
    delete window.setImmediate;
    delete window.clearImmediate;
    let channelInstance = null;
    class FakeMessageChannel {
      constructor() {
        this.posted = [];
        this.port1 = { onmessage: null };
        this.port2 = {
          postMessage: (data) => {
            this.posted.push(data);
          },
        };
        channelInstance = this;
      }
    }
    window.MessageChannel = FakeMessageChannel;
    vi.resetModules();
    await import('../src/core/set-immediate-shim.js');

    expect(typeof window.setImmediate).toBe('function');

    const fn = vi.fn();
    const handle = window.setImmediate(fn, 'arg');
    expect(channelInstance.posted).toEqual([handle]);
    channelInstance.port1.onmessage({ data: handle });
    expect(fn).toHaveBeenCalledWith('arg');

    const fn2 = vi.fn();
    const handle2 = window.setImmediate(fn2);
    window.clearImmediate(handle2);
    channelInstance.port1.onmessage({ data: handle2 });
    expect(fn2).not.toHaveBeenCalled();
  });

  it('does not override an existing setImmediate', async () => {
    const existing = vi.fn();
    window.setImmediate = existing;
    delete window.MessageChannel;
    vi.resetModules();
    await import('../src/core/set-immediate-shim.js');
    expect(window.setImmediate).toBe(existing);
  });
});
