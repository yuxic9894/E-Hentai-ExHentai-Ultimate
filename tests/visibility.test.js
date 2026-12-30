import { describe, it, expect, vi } from 'vitest';
import { createVisibilityHandler } from '../src/ui/visibility.js';

describe('createVisibilityHandler', () => {
  function createHandler(overrides = {}) {
    const state = {
      visibleState: true,
      emptyAudio: null,
      isDownloading: false,
      isPausing: false,
      isSaving: false,
      ...overrides.state,
    };
    const doc = { hidden: false };
    const onVisible = vi.fn();
    const onTitleChange = vi.fn();
    const handler = createVisibilityHandler({
      getState: () => state,
      getDocument: () => doc,
      onVisible,
      onTitleChange,
    });
    return { state, doc, onVisible, onTitleChange, handler };
  }

  it('updates visibleState and title status without audio', () => {
    const env = createHandler();

    env.handler.handleVisibilityChange();
    expect(env.state.visibleState).toBe(true);
    expect(env.onTitleChange).toHaveBeenCalledTimes(1);
    expect(env.onVisible).not.toHaveBeenCalled();

    env.doc.hidden = true;
    env.handler.handleVisibilityChange();
    expect(env.state.visibleState).toBe(false);
    expect(env.onTitleChange).toHaveBeenCalledTimes(2);
    expect(env.onVisible).not.toHaveBeenCalled();
  });

  it('plays silent audio while hidden during an active download or save', () => {
    const play = vi.fn(() => Promise.resolve());
    const pause = vi.fn();
    const env = createHandler({ state: { emptyAudio: { play, pause }, isDownloading: true } });
    env.doc.hidden = true;

    env.handler.handleVisibilityChange();

    expect(play).toHaveBeenCalledTimes(1);
    expect(pause).not.toHaveBeenCalled();
    expect(env.onVisible).not.toHaveBeenCalled();

    env.state.isDownloading = false;
    env.state.isSaving = true;
    env.handler.handleVisibilityChange();
    expect(play).toHaveBeenCalledTimes(2);
    expect(pause).not.toHaveBeenCalled();
  });

  it('pauses audio and reloads limits when visible or not actively downloading', () => {
    const play = vi.fn(() => Promise.resolve());
    const pause = vi.fn();
    const env = createHandler({ state: { emptyAudio: { play, pause }, isDownloading: true } });

    env.handler.handleVisibilityChange();
    expect(play).not.toHaveBeenCalled();
    expect(pause).toHaveBeenCalledTimes(1);
    expect(env.onVisible).toHaveBeenCalledTimes(1);

    env.doc.hidden = true;
    env.state.isPausing = true;
    env.handler.handleVisibilityChange();
    expect(play).not.toHaveBeenCalled();
    expect(pause).toHaveBeenCalledTimes(2);
    expect(env.onVisible).toHaveBeenCalledTimes(2);
  });

  it('swallows rejected play promises and tolerates missing promises', async () => {
    const rejected = Promise.reject(new Error('blocked'));
    const play = vi.fn(() => rejected);
    const env = createHandler({ state: { emptyAudio: { play, pause: vi.fn() }, isDownloading: true } });
    env.doc.hidden = true;

    expect(() => env.handler.handleVisibilityChange()).not.toThrow();
    await Promise.resolve();
    await Promise.resolve();
    expect(play).toHaveBeenCalledTimes(1);

    const catchSpy = vi.fn();
    const env2 = createHandler({
      state: { emptyAudio: { play: vi.fn(() => ({ catch: catchSpy })), pause: vi.fn() }, isDownloading: true },
    });
    env2.doc.hidden = true;
    env2.handler.handleVisibilityChange();
    expect(catchSpy).toHaveBeenCalledTimes(1);

    const env3 = createHandler({
      state: { emptyAudio: { play: vi.fn(() => undefined), pause: vi.fn() }, isDownloading: true },
    });
    env3.doc.hidden = true;
    expect(() => env3.handler.handleVisibilityChange()).not.toThrow();
  });
});
