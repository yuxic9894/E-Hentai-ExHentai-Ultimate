import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  SETTING_KEY,
  THEMES,
  applyTheme,
  normalizeSetting,
  migrateSetting,
  applySetting,
  loadSetting,
  saveSetting,
} from '../src/core/settings.js';
import { SETTINGS_VERSION } from '../src/core/constants.js';
import { getLanguage, setLanguage } from '../src/i18n/index.js';

describe('normalizeSetting', () => {
  it('fills defaults', () => {
    const d = normalizeSetting({});
    expect(d['thread-count']).toBe(5);
    expect(d['retry-count']).toBe(3);
    expect(d['timeout']).toBe(300);
    expect(d['speed-expired']).toBe(30);
    expect(d['speed-min']).toBe(5);
    expect(d['fs-size']).toBe(200);
    expect(d['compression-level']).toBe(0);
    expect(d['save-info']).toBe('file');
    expect(d['save-info-list']).toEqual(['title', 'metas', 'uploader-comment', 'page-links']);
    expect(d['checksum']).toBe(true);
    expect(d['auto-download-cancel']).toBe(true);
    expect(d['number-separator']).toBe('：');
    expect(d['status-in-title']).toBe('never');
  });

  it('clamps numeric settings', () => {
    const n = normalizeSetting({
      'thread-count': 0,
      'retry-count': -2,
      'timeout': -5,
      'speed-expired': 0,
      'speed-min': -1,
      'delay-request': -1,
      'compression-level': 99,
      'fs-size': -10,
    });
    expect(n['thread-count']).toBe(1);
    expect(n['retry-count']).toBe(1);
    expect(n['timeout']).toBe(0);
    expect(n['speed-expired']).toBe(1);
    expect(n['speed-min']).toBe(0);
    expect(n['delay-request']).toBe(0);
    expect(n['compression-level']).toBe(9);
    expect(n['fs-size']).toBe(0);
  });

  it('migrates legacy status-in-title true to blur', () => {
    expect(normalizeSetting({ 'status-in-title': true })['status-in-title']).toBe('blur');
  });

  it('validates enum settings', () => {
    const s = normalizeSetting({
      'status-in-title': 'bogus',
      'save-info': 'bogus',
      'number-separator': '',
      'save-info-list': 'title,tags',
      'thread-count': 'abc',
      'timeout': '',
    });
    expect(s['status-in-title']).toBe('never');
    expect(s['save-info']).toBe('file');
    expect(s['number-separator']).toBe('：');
    expect(s['save-info-list']).toEqual(['title', 'tags']);
    expect(s['thread-count']).toBe(5);
    expect(s['timeout']).toBe(300);
  });

  it('keeps valid enum values', () => {
    expect(normalizeSetting({ 'status-in-title': 'always' })['status-in-title']).toBe('always');
    expect(normalizeSetting({ 'status-in-title': 'blur' })['status-in-title']).toBe('blur');
    expect(normalizeSetting({ 'save-info': 'comment' })['save-info']).toBe('comment');
    expect(normalizeSetting({ 'save-info': 'none' })['save-info']).toBe('none');
  });

  it('copies save-info-list arrays', () => {
    const arr = ['title'];
    const a = normalizeSetting({ 'save-info-list': arr });
    a['save-info-list'].push('tags');
    expect(arr).toEqual(['title']);
    expect(a['save-info-list']).toEqual(['title', 'tags']);
  });

  it('preserves an explicitly empty save-info-list', () => {
    expect(normalizeSetting({ 'save-info-list': [] })['save-info-list']).toEqual([]);
  });

  it('uses default save-info-list when missing or null', () => {
    expect(normalizeSetting({ 'save-info-list': null })['save-info-list']).toEqual([
      'title',
      'metas',
      'uploader-comment',
      'page-links',
    ]);
  });

  it('parses numeric strings', () => {
    expect(normalizeSetting({ 'thread-count': '7' })['thread-count']).toBe(7);
  });

  it('skips prototype-polluting keys', () => {
    const raw = JSON.parse('{"__proto__":{"polluted":true},"constructor":"x","prototype":"y"}');
    const result = normalizeSetting(raw);
    expect(Object.prototype.polluted).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(result, 'constructor')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(result, 'prototype')).toBe(false);
    expect(result.constructor).toBe(Object);
  });

  it('copies unknown keys', () => {
    expect(normalizeSetting({ foo: 'bar' }).foo).toBe('bar');
  });

  it('ignores non-object input', () => {
    expect(normalizeSetting(null)['thread-count']).toBe(5);
    expect(normalizeSetting('bad')['thread-count']).toBe(5);
    expect(normalizeSetting([])['thread-count']).toBe(5);
  });

  it('defaults language to zh-CN and validates supported languages', () => {
    expect(normalizeSetting({}).language).toBe('zh-CN');
    expect(normalizeSetting({ language: 'en' }).language).toBe('en');
    expect(normalizeSetting({ language: 'zh-CN' }).language).toBe('zh-CN');
    expect(normalizeSetting({ language: 'fr' }).language).toBe('zh-CN');
    expect(normalizeSetting({ language: null }).language).toBe('zh-CN');
  });

  it('defaults theme to auto and validates supported themes', () => {
    expect(THEMES).toEqual(['auto', 'light', 'dark']);
    expect(normalizeSetting({}).theme).toBe('auto');
    expect(normalizeSetting({ theme: 'light' }).theme).toBe('light');
    expect(normalizeSetting({ theme: 'dark' }).theme).toBe('dark');
    expect(normalizeSetting({ theme: 'auto' }).theme).toBe('auto');
    expect(normalizeSetting({ theme: 'sepia' }).theme).toBe('auto');
    expect(normalizeSetting({ theme: null }).theme).toBe('auto');
  });

  it('sets the current settings schema version', () => {
    expect(normalizeSetting({}).__version).toBe(SETTINGS_VERSION);
    expect(normalizeSetting({ __version: 0 }).__version).toBe(SETTINGS_VERSION);
  });
});

describe('migrateSetting', () => {
  it('returns defaults for empty input', () => {
    const result = migrateSetting({});
    expect(result.changed).toBe(false);
    expect(result.legacy).toEqual({ imageLimitsBoth: false, singleThread: false });
    expect(result.setting['thread-count']).toBe(5);
  });

  it('removes legacy image-limits-both', () => {
    const result = migrateSetting({ 'image-limits-both': true });
    expect(result.changed).toBe(true);
    expect(result.legacy.imageLimitsBoth).toBe(true);
    expect(result.setting['image-limits-both']).toBeUndefined();
  });

  it('keeps falsy image-limits-both', () => {
    const result = migrateSetting({ 'image-limits-both': false });
    expect(result.changed).toBe(false);
    expect(result.legacy.imageLimitsBoth).toBe(false);
    expect(result.setting['image-limits-both']).toBe(false);
  });

  it('removes legacy single-thread setting', () => {
    const result = migrateSetting({ 'enable-multi-threading': false });
    expect(result.changed).toBe(true);
    expect(result.legacy.singleThread).toBe(true);
    expect(result.setting['enable-multi-threading']).toBeUndefined();
  });

  it('keeps truthy enable-multi-threading', () => {
    const result = migrateSetting({ 'enable-multi-threading': true });
    expect(result.changed).toBe(false);
    expect(result.legacy.singleThread).toBe(false);
    expect(result.setting['enable-multi-threading']).toBe(true);
  });

  it('handles both legacy keys', () => {
    const result = migrateSetting({
      'image-limits-both': true,
      'enable-multi-threading': false,
    });
    expect(result.changed).toBe(true);
    expect(result.legacy).toEqual({ imageLimitsBoth: true, singleThread: true });
    expect(result.setting['image-limits-both']).toBeUndefined();
    expect(result.setting['enable-multi-threading']).toBeUndefined();
  });

  it('normalizes values while migrating', () => {
    const result = migrateSetting({
      'thread-count': 0,
      'status-in-title': true,
      'image-limits-both': true,
    });
    expect(result.setting['thread-count']).toBe(1);
    expect(result.setting['status-in-title']).toBe('blur');
  });

  it('handles null and undefined input', () => {
    expect(migrateSetting(null).changed).toBe(false);
    expect(migrateSetting(undefined).setting['thread-count']).toBe(5);
  });

  it('adds __version and reports version changes', () => {
    const fresh = migrateSetting({});
    expect(fresh.setting.__version).toBe(SETTINGS_VERSION);
    expect(fresh.previousVersion).toBe(0);
    expect(fresh.versionChanged).toBe(true);

    const current = migrateSetting({ __version: SETTINGS_VERSION });
    expect(current.setting.__version).toBe(SETTINGS_VERSION);
    expect(current.previousVersion).toBe(SETTINGS_VERSION);
    expect(current.versionChanged).toBe(false);

    const old = migrateSetting({ __version: 0, 'image-limits-both': true });
    expect(old.setting.__version).toBe(SETTINGS_VERSION);
    expect(old.previousVersion).toBe(0);
    expect(old.versionChanged).toBe(true);
    expect(old.changed).toBe(true);
  });

  it('ignores invalid __version values', () => {
    expect(migrateSetting({ __version: 'bad' }).previousVersion).toBe(0);
    expect(migrateSetting({ __version: NaN }).previousVersion).toBe(0);
  });
});

describe('applySetting', () => {
  afterEach(() => {
    setLanguage('zh-CN');
    document.documentElement.removeAttribute('data-ehd-theme');
  });

  it('applies the theme attribute to the document root', () => {
    applyTheme('dark');
    expect(document.documentElement.getAttribute('data-ehd-theme')).toBe('dark');
    applyTheme('light');
    expect(document.documentElement.getAttribute('data-ehd-theme')).toBe('light');
    applyTheme('auto');
    expect(document.documentElement.getAttribute('data-ehd-theme')).toBe('auto');
    applyTheme('bogus');
    expect(document.documentElement.getAttribute('data-ehd-theme')).toBe('auto');
  });

  it('applies the theme from settings', () => {
    applySetting({ language: 'zh-CN', theme: 'dark' });
    expect(document.documentElement.getAttribute('data-ehd-theme')).toBe('dark');
    applySetting({ language: 'zh-CN', theme: 'light' });
    expect(document.documentElement.getAttribute('data-ehd-theme')).toBe('light');
    applySetting({ language: 'zh-CN' });
    expect(document.documentElement.getAttribute('data-ehd-theme')).toBe('auto');
  });

  function createDeps(overrides = {}) {
    return {
      isPausing: false,
      pauseButton: { textContent: '' },
      numberInput: { checked: false },
      forceResolution: false,
      stopLimitsPolling: vi.fn(),
      startLimitsPolling: vi.fn(),
      getResolutionSetting: vi.fn(),
      hideCost: vi.fn(),
      showPreCalcCost: vi.fn(),
      refreshUiText: vi.fn(),
      ...overrides,
    };
  }

  it('applies derived state, pause text and callbacks', () => {
    const deps = createDeps({ forceResolution: true });
    const derived = applySetting(
      {
        'number-images': true,
        'status-in-title': 'always',
        'force-pause': false,
        'hide-image-limits': false,
        'hide-estimated-cost': false,
        language: 'zh-CN',
      },
      deps
    );
    expect(derived).toEqual({ needNumberImages: true, needTitleStatus: true });
    expect(deps.pauseButton.textContent).toBe('暂停（正在下载的图片会继续完成）');
    expect(deps.numberInput.checked).toBe(true);
    expect(deps.getResolutionSetting).toHaveBeenCalledWith(true);
    expect(deps.startLimitsPolling).toHaveBeenCalledTimes(1);
    expect(deps.stopLimitsPolling).not.toHaveBeenCalled();
    expect(deps.showPreCalcCost).toHaveBeenCalledTimes(1);
    expect(deps.hideCost).not.toHaveBeenCalled();
    expect(deps.refreshUiText).toHaveBeenCalledWith(derived);
  });

  it('switches language and updates pause text', () => {
    const deps = createDeps({ isPausing: true });
    applySetting({ language: 'en', 'force-pause': true }, deps);
    expect(getLanguage()).toBe('en');
    expect(deps.pauseButton.textContent).toBe('Resume');
    const deps2 = createDeps({ isPausing: false });
    applySetting({ language: 'en', 'force-pause': true }, deps2);
    expect(deps2.pauseButton.textContent).toBe('Pause (Downloading images will be aborted)');
  });

  it('stops limits polling and hides cost when disabled', () => {
    const deps = createDeps();
    applySetting(
      {
        'hide-image-limits': true,
        'hide-estimated-cost': true,
        language: 'zh-CN',
      },
      deps
    );
    expect(deps.stopLimitsPolling).toHaveBeenCalledTimes(1);
    expect(deps.startLimitsPolling).not.toHaveBeenCalled();
    expect(deps.getResolutionSetting).not.toHaveBeenCalled();
    expect(deps.hideCost).toHaveBeenCalledTimes(1);
    expect(deps.showPreCalcCost).not.toHaveBeenCalled();
  });

  it('swallows errors from showPreCalcCost', () => {
    const deps = createDeps({
      showPreCalcCost: vi.fn(() => {
        throw new Error('boom');
      }),
    });
    expect(() => applySetting({ language: 'zh-CN' }, deps)).not.toThrow();
  });

  it('works without deps', () => {
    expect(applySetting({ 'number-images': true, language: 'zh-CN' })).toEqual({
      needNumberImages: true,
      needTitleStatus: false,
    });
  });
});

describe('loadSetting / saveSetting', () => {
  const originalGM = globalThis.GM;
  const originalGetValue = globalThis.GM_getValue;
  const originalSetValue = globalThis.GM_setValue;

  afterEach(() => {
    globalThis.GM = originalGM;
    globalThis.GM_getValue = originalGetValue;
    globalThis.GM_setValue = originalSetValue;
    localStorage.clear();
  });

  it('uses async GM.* API when available', async () => {
    const getValue = vi.fn(async () => 'stored');
    const setValue = vi.fn(async () => {});
    globalThis.GM = { getValue, setValue, xmlHttpRequest: vi.fn() };
    await expect(loadSetting()).resolves.toBe('stored');
    expect(getValue).toHaveBeenCalledWith(SETTING_KEY);
    await saveSetting('value');
    expect(setValue).toHaveBeenCalledWith(SETTING_KEY, 'value');
  });

  it('catches rejected GM.setValue promises', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    globalThis.GM = {
      getValue: vi.fn(async () => undefined),
      setValue: vi.fn(() => Promise.reject(new Error('storage full'))),
      xmlHttpRequest: vi.fn(),
    };
    await expect(saveSetting('value')).resolves.toBeUndefined();
    expect(errorSpy).toHaveBeenCalled();
  });

  it('falls back to legacy GM_getValue/GM_setValue', async () => {
    delete globalThis.GM;
    const getValue = vi.fn(() => 'legacy');
    const setValue = vi.fn();
    globalThis.GM_getValue = getValue;
    globalThis.GM_setValue = setValue;
    await expect(loadSetting()).resolves.toBe('legacy');
    expect(getValue).toHaveBeenCalledWith(SETTING_KEY);
    await saveSetting('legacy-value');
    expect(setValue).toHaveBeenCalledWith(SETTING_KEY, 'legacy-value');
  });

  it('falls back to localStorage', async () => {
    delete globalThis.GM;
    delete globalThis.GM_getValue;
    delete globalThis.GM_setValue;
    localStorage.setItem(SETTING_KEY, 'local');
    await expect(loadSetting()).resolves.toBe('local');
    await saveSetting('local-value');
    expect(localStorage.getItem(SETTING_KEY)).toBe('local-value');
  });
});
