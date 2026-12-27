import { describe, it, expect, vi } from 'vitest';
import {
  shouldShowTitleStatus,
  formatTitleStatus,
  createTitleStatusUpdater,
  createVisibilityHandler,
} from '../src/ui/visibility.js';

describe('shouldShowTitleStatus', () => {
  it('never shows status when mode is never or unknown', () => {
    for (const mode of ['never', undefined, 'bogus']) {
      for (const isDownloading of [true, false]) {
        for (const isHidden of [true, false]) {
          for (const isFocused of [true, false]) {
            expect(shouldShowTitleStatus({ mode, isDownloading, isHidden, isFocused })).toBe(false);
          }
        }
      }
    }
  });

  it('always shows status when mode is always', () => {
    for (const isDownloading of [true, false]) {
      for (const isHidden of [true, false]) {
        for (const isFocused of [true, false]) {
          expect(shouldShowTitleStatus({ mode: 'always', isDownloading, isHidden, isFocused })).toBe(true);
        }
      }
    }
  });

  it('shows status in blur mode only while downloading and not focused/visible', () => {
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: false, isHidden: false, isFocused: true })).toBe(false);
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: false, isHidden: true, isFocused: false })).toBe(false);
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: true, isHidden: false, isFocused: true })).toBe(false);
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: true, isHidden: false, isFocused: false })).toBe(true);
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: true, isHidden: true, isFocused: true })).toBe(true);
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: true, isHidden: true, isFocused: false })).toBe(true);
  });

  it('keeps showing status in blur mode after completion until focus returns', () => {
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: false, isHidden: false, isFocused: false, wasShown: true })).toBe(true);
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: false, isHidden: true, isFocused: true, wasShown: true })).toBe(true);
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: false, isHidden: false, isFocused: true, wasShown: true })).toBe(false);
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: true, isHidden: false, isFocused: true, wasShown: true })).toBe(false);
  });

  it('treats omitted focus as focused and omitted hidden as visible', () => {
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: true })).toBe(false);
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: true, isHidden: true })).toBe(true);
    expect(shouldShowTitleStatus({ mode: 'blur', isDownloading: true, isFocused: false })).toBe(true);
  });
});

describe('formatTitleStatus', () => {
  it('formats paused, downloading, completed, and empty states', () => {
    expect(formatTitleStatus({ pretitle: 'Gallery', isPausing: true, downloadedCount: 1, totalCount: 5 })).toBe('[❙❙] Gallery');
    expect(formatTitleStatus({ pretitle: 'Gallery', isPausing: false, downloadedCount: 2, totalCount: 5 })).toBe('[↓ 2/5] Gallery');
    expect(formatTitleStatus({ pretitle: 'Gallery', isPausing: false, downloadedCount: 5, totalCount: 5 })).toBe('[√] Gallery');
    expect(formatTitleStatus({ pretitle: 'Gallery', isPausing: false, downloadedCount: 6, totalCount: 5 })).toBe('[√] Gallery');
    expect(formatTitleStatus({ pretitle: 'Gallery', isPausing: false, downloadedCount: 0, totalCount: 0 })).toBe('[↓] Gallery');
    expect(formatTitleStatus({ pretitle: 'Gallery', isPausing: true, downloadedCount: 0, totalCount: 0 })).toBe('[❙❙] Gallery');
  });

  it('handles missing pretitle and options', () => {
    expect(formatTitleStatus({ pretitle: '', isPausing: false, downloadedCount: 0, totalCount: 1 })).toBe('[↓ 0/1] ');
    expect(formatTitleStatus({ isPausing: false, downloadedCount: 1, totalCount: 1 })).toBe('[√] ');
    expect(formatTitleStatus()).toBe('[√] ');
  });
});

describe('createTitleStatusUpdater', () => {
  function createUpdater(overrides = {}) {
    const state = {
      pretitle: 'Gallery',
      isDownloading: true,
      isPausing: false,
      downloadedCount: 1,
      totalCount: 3,
      windowFocused: true,
      needTitleStatus: false,
      ...overrides.state,
    };
    const setting = { 'status-in-title': 'blur', ...overrides.setting };
    let title = 'Gallery';
    let hidden = false;
    const setTitle = vi.fn((value) => {
      title = value;
    });
    const updater = createTitleStatusUpdater({
      getState: () => state,
      getSetting: () => setting,
      getTitle: () => title,
      setTitle,
      isHidden: () => hidden,
    });
    return {
      state,
      setting,
      updater,
      setTitle,
      get title() {
        return title;
      },
      setHidden(value) {
        hidden = value;
      },
    };
  }

  it('shows status on blur/hidden while downloading and restores the title on focus/visible', () => {
    const env = createUpdater();

    env.updater.update();
    expect(env.title).toBe('Gallery');
    expect(env.state.needTitleStatus).toBe(false);
    expect(env.setTitle).not.toHaveBeenCalled();

    env.state.windowFocused = false;
    env.updater.update();
    expect(env.title).toBe('[↓ 1/3] Gallery');
    expect(env.state.needTitleStatus).toBe(true);

    env.state.downloadedCount = 2;
    env.updater.update();
    expect(env.title).toBe('[↓ 2/3] Gallery');

    env.state.windowFocused = true;
    env.updater.update();
    expect(env.title).toBe('Gallery');
    expect(env.state.needTitleStatus).toBe(false);

    env.setHidden(true);
    env.updater.update();
    expect(env.title).toBe('[↓ 2/3] Gallery');
    expect(env.state.needTitleStatus).toBe(true);

    env.setHidden(false);
    env.updater.update();
    expect(env.title).toBe('Gallery');
    expect(env.state.needTitleStatus).toBe(false);
  });

  it('does not show status in blur mode when not downloading', () => {
    const env = createUpdater({ state: { isDownloading: false } });
    env.state.windowFocused = false;
    env.setHidden(true);

    env.updater.update();

    expect(env.title).toBe('Gallery');
    expect(env.state.needTitleStatus).toBe(false);
    expect(env.setTitle).not.toHaveBeenCalled();
  });

  it('keeps the completed status visible while blurred until focus returns', () => {
    const env = createUpdater();
    env.state.windowFocused = false;
    env.updater.update();
    expect(env.title).toBe('[↓ 1/3] Gallery');

    env.state.isDownloading = false;
    env.state.downloadedCount = 3;
    env.updater.update();
    expect(env.title).toBe('[√] Gallery');
    expect(env.state.needTitleStatus).toBe(true);

    env.state.windowFocused = true;
    env.updater.update();
    expect(env.title).toBe('Gallery');
    expect(env.state.needTitleStatus).toBe(false);
  });

  it('keeps status visible in always mode and restores when switching to never', () => {
    const env = createUpdater({ setting: { 'status-in-title': 'always' }, state: { isDownloading: false } });

    env.updater.update();
    expect(env.title).toBe('[↓ 1/3] Gallery');
    expect(env.state.needTitleStatus).toBe(true);

    env.setting['status-in-title'] = 'never';
    env.updater.update();
    expect(env.title).toBe('Gallery');
    expect(env.state.needTitleStatus).toBe(false);
  });

  it('formats paused and empty totals', () => {
    const env = createUpdater({ setting: { 'status-in-title': 'always' } });

    env.state.isPausing = true;
    env.updater.update();
    expect(env.title).toBe('[❙❙] Gallery');

    env.state.isPausing = false;
    env.state.downloadedCount = 0;
    env.state.totalCount = 0;
    env.updater.update();
    expect(env.title).toBe('[↓] Gallery');
  });

  it('skips redundant title writes', () => {
    const env = createUpdater({ setting: { 'status-in-title': 'always' } });

    env.updater.update();
    env.updater.update();
    env.updater.update();

    expect(env.setTitle).toHaveBeenCalledTimes(1);
  });
});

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
