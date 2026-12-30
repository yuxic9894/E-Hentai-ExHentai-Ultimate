import { describe, it, expect, vi, afterEach } from 'vitest';
import { createAddFlow, ADD_CONFIRM_MS } from '../src/ui/add-flow.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('shared add flow state machine', () => {
  it('returns add for items outside the list and clears pending steps', () => {
    const state = { addConfirmGid: null, addSteps: { '100': 2 } };
    const flow = createAddFlow({ state });
    expect(flow.click('100', null)).toBe('add');
    expect(state.addSteps).toEqual({});
    expect(state.addConfirmGid).toBeNull();
  });

  it('cycles add, start, confirm and remove for queued items', () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    const state = {};
    const flow = createAddFlow({ state, onExpire });
    const queued = { status: 'queued' };

    expect(flow.click('100', null)).toBe('add');
    expect(flow.click('100', queued)).toBe('start');
    expect(state.addSteps['100']).toBe(2);
    expect(state.addConfirmGid).toBeNull();
    expect(flow.isConfirming('100')).toBe(false);

    expect(flow.click('100', queued)).toBe('confirm');
    expect(flow.isConfirming('100')).toBe(true);
    expect(state.addConfirmGid).toBe('100');

    vi.advanceTimersByTime(ADD_CONFIRM_MS - 1);
    expect(state.addConfirmGid).toBe('100');
    vi.advanceTimersByTime(1);
    expect(state.addConfirmGid).toBeNull();
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(onExpire).toHaveBeenCalledWith('100');
    expect(state.addSteps['100']).toBe(2);

    expect(flow.click('100', queued)).toBe('confirm');
    expect(flow.click('100', queued)).toBe('remove');
    expect(state.addConfirmGid).toBeNull();
    expect(state.addSteps['100']).toBeUndefined();
    expect(flow.click('100', null)).toBe('add');
  });

  it('enters confirm directly for done items and keeps them confirmed until timeout', () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    const state = {};
    const flow = createAddFlow({ state, onExpire });
    const done = { status: 'done' };

    expect(flow.click('200', done)).toBe('confirm');
    expect(flow.isConfirming('200')).toBe(true);
    expect(state.addSteps['200']).toBeUndefined();
    vi.advanceTimersByTime(ADD_CONFIRM_MS);
    expect(state.addConfirmGid).toBeNull();
    expect(onExpire).toHaveBeenCalledTimes(1);

    expect(flow.click('200', done)).toBe('confirm');
    expect(flow.click('200', done)).toBe('remove');
    expect(state.addConfirmGid).toBeNull();
    expect(flow.click('200', null)).toBe('add');
  });

  it('keeps steps when removing a downloading item and clears them for other statuses', () => {
    const state = {};
    const flow = createAddFlow({ state });
    const downloading = { status: 'downloading' };

    expect(flow.click('300', null)).toBe('add');
    expect(flow.click('300', downloading)).toBe('start');
    expect(flow.click('300', downloading)).toBe('confirm');
    expect(flow.click('300', downloading)).toBe('remove');
    expect(state.addSteps['300']).toBe(2);
    expect(flow.click('300', downloading)).toBe('confirm');

    const failed = { status: 'failed' };
    expect(flow.click('300', failed)).toBe('remove');
    expect(state.addSteps['300']).toBeUndefined();
  });

  it('replaces confirm and resets the timer when another gid enters confirm', () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    const state = {};
    const flow = createAddFlow({ state, onExpire });
    const done = { status: 'done' };

    flow.click('400', done);
    vi.advanceTimersByTime(2000);
    flow.click('500', done);
    expect(flow.isConfirming('400')).toBe(false);
    expect(flow.isConfirming('500')).toBe(true);
    vi.advanceTimersByTime(2000);
    expect(flow.isConfirming('500')).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(flow.isConfirming('500')).toBe(false);
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(onExpire).toHaveBeenCalledWith('500');
  });

  it('prunes absent gids and clears confirm for removed items', () => {
    const state = {};
    const flow = createAddFlow({ state });
    flow.click('600', { status: 'done' });
    expect(flow.isConfirming('600')).toBe(true);
    flow.prune({ '600': true });
    expect(flow.isConfirming('600')).toBe(true);
    flow.prune({});
    expect(flow.isConfirming('600')).toBe(false);
    expect(state.addConfirmGid).toBeNull();
  });

  it('clears the pending timer on dispose without firing onExpire', () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    const state = {};
    const flow = createAddFlow({ state, onExpire });
    flow.click('700', { status: 'done' });
    flow.dispose();
    vi.advanceTimersByTime(ADD_CONFIRM_MS);
    expect(onExpire).not.toHaveBeenCalled();
  });
});
