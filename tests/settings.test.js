import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  SETTING_KEY,
  KEEP_KEYS,
  resolveTheme,
  applyTheme,
  normalizeSetting,
  migrateSetting,
  applySetting,
  loadSetting,
  saveSetting,
  flushSetting,
} from '../src/core/settings.js';
import { DEFAULT_SETTINGS, SETTINGS_VERSION } from '../src/core/constants.js';
import { getLanguage, setLanguage } from '../src/i18n/index.js';

describe('v2 settings schema', () => {
  it('keeps only the 28 KEEP keys in DEFAULT_SETTINGS', () => {
    expect(SETTINGS_VERSION).toBe(2);
    expect(Object.keys(DEFAULT_SETTINGS).sort()).toEqual([
      'auto-favorite',
      'compression-level',
      'convert-image',
      'dir-name',
      'download-image',
      'favorite-category',
      'file-name',
      'gallery-title',
      'language',
      'meta-comment',
      'meta-json',
      'meta-txt',
      'number-images',
      'number-separator',
      'panel-dock',
      'panel-expand-zoom',
      'retry-count',
      'speed-detect',
      'speed-expired',
      'speed-min',
      'store-in-fs',
      'theme',
      'thread-count',
      'timeout',
      'viewer-batch',
      'viewer-image',
      'viewer-reading',
      'viewer-zoom',
    ].sort());
    expect(KEEP_KEYS.sort()).toEqual(Object.keys(DEFAULT_SETTINGS).sort());
  });
});

describe('normalizeSetting', () => {
  it('fills defaults', () => {
    const d = normalizeSetting({});
    expect(d['thread-count']).toBe(5);
    expect(d['retry-count']).toBe(3);
    expect(d['timeout']).toBe(300);
    expect(d['speed-detect']).toBe(false);
    expect(d['speed-expired']).toBe(30);
    expect(d['speed-min']).toBe(5);
    expect(d['compression-level']).toBe(0);
    expect(d['auto-favorite']).toBe(false);
    expect(d['favorite-category']).toBe(0);
    expect(d['number-images']).toBe(false);
    expect(d['number-separator']).toBe('');
    expect(d['dir-name']).toBe('{subtitle} ');
    expect(d['file-name']).toBe('{subtitle} ');
    expect(d['store-in-fs']).toBe(false);
    expect(d['meta-txt']).toBe(false);
    expect(d['meta-json']).toBe(false);
    expect(d['meta-comment']).toBe(false);
    expect(d['theme']).toBe('auto');
    expect(d['language']).toBe('auto');
    expect(d['gallery-title']).toBe('default');
    expect(d['viewer-image']).toBe('resample');
    expect(d['viewer-batch']).toBe(5);
    expect(d['viewer-zoom']).toBe(true);
    expect(d['viewer-reading']).toBe('single');
    expect(d['download-image']).toBe('resample');
    expect(d['convert-image']).toBe('none');
    expect(d['panel-dock']).toBe('br');
    expect(d['panel-expand-zoom']).toBe('1.25');
  });

  it('keeps stored dir-name and file-name values including explicitly cleared ones', () => {
    const saved = normalizeSetting({ 'dir-name': '{subtitle} ', 'file-name': '{gid}_{token}' });
    expect(saved['dir-name']).toBe('{subtitle} ');
    expect(saved['file-name']).toBe('{gid}_{token}');
    const cleared = normalizeSetting({ 'dir-name': '', 'file-name': '' });
    expect(cleared['dir-name']).toBe('');
    expect(cleared['file-name']).toBe('');
  });

  it('normalizes gallery-title to default or japanese with a default default', () => {
    expect(normalizeSetting({ 'gallery-title': 'default' })['gallery-title']).toBe('default');
    expect(normalizeSetting({ 'gallery-title': 'japanese' })['gallery-title']).toBe('japanese');
    expect(normalizeSetting({ 'gallery-title': 'ja' })['gallery-title']).toBe('default');
    expect(normalizeSetting({ 'gallery-title': '' })['gallery-title']).toBe('default');
    expect(normalizeSetting({ 'gallery-title': null })['gallery-title']).toBe('default');
    expect(normalizeSetting({})['gallery-title']).toBe('default');
  });

  it('keeps gallery-title independent from language', () => {
    expect(normalizeSetting({ language: 'ja', 'gallery-title': 'default' })).toMatchObject({ language: 'ja', 'gallery-title': 'default' });
    expect(normalizeSetting({ language: 'en', 'gallery-title': 'japanese' })).toMatchObject({ language: 'en', 'gallery-title': 'japanese' });
    expect(normalizeSetting({ language: 'bad', 'gallery-title': 'japanese' })).toMatchObject({ language: 'auto', 'gallery-title': 'japanese' });
  });

  it('normalizes viewer-image to resample or full with a resample default', () => {
    expect(normalizeSetting({ 'viewer-image': 'full' })['viewer-image']).toBe('full');
    expect(normalizeSetting({ 'viewer-image': 'resample' })['viewer-image']).toBe('resample');
    expect(normalizeSetting({ 'viewer-image': 'sprite' })['viewer-image']).toBe('resample');
    expect(normalizeSetting({ 'viewer-image': 'bad' })['viewer-image']).toBe('resample');
    expect(normalizeSetting({ 'viewer-image': null })['viewer-image']).toBe('resample');
    expect(normalizeSetting({})['viewer-image']).toBe('resample');
  });

  it('migrates a stored legacy sprite viewer-image value to resample', () => {
    const migrated = migrateSetting({ __version: SETTINGS_VERSION, 'viewer-image': 'sprite', 'viewer-batch': 4 });
    expect(migrated.setting['viewer-image']).toBe('resample');
    expect(migrated.setting['viewer-batch']).toBe(4);
  });

  it('normalizes viewer-reading to single or continuous', () => {
    expect(normalizeSetting({ 'viewer-reading': 'single' })['viewer-reading']).toBe('single');
    expect(normalizeSetting({ 'viewer-reading': 'continuous' })['viewer-reading']).toBe('continuous');
    expect(normalizeSetting({ 'viewer-reading': 'waterfall' })['viewer-reading']).toBe('single');
    expect(normalizeSetting({ 'viewer-reading': '' })['viewer-reading']).toBe('single');
    expect(normalizeSetting({ 'viewer-reading': null })['viewer-reading']).toBe('single');
    expect(normalizeSetting({})['viewer-reading']).toBe('single');
  });

  it('normalizes viewer-zoom to a boolean with a true default', () => {
    expect(normalizeSetting({ 'viewer-zoom': false })['viewer-zoom']).toBe(false);
    expect(normalizeSetting({ 'viewer-zoom': true })['viewer-zoom']).toBe(true);
    expect(normalizeSetting({ 'viewer-zoom': 'false' })['viewer-zoom']).toBe(true);
    expect(normalizeSetting({ 'viewer-zoom': 0 })['viewer-zoom']).toBe(true);
    expect(normalizeSetting({ 'viewer-zoom': null })['viewer-zoom']).toBe(true);
    expect(normalizeSetting({})['viewer-zoom']).toBe(true);
  });

  it('normalizes panel-dock to tl, tr, bl or br with a br default', () => {
    for (const dock of ['tl', 'tr', 'bl', 'br']) {
      expect(normalizeSetting({ 'panel-dock': dock })['panel-dock']).toBe(dock);
    }
    expect(normalizeSetting({ 'panel-dock': 'center' })['panel-dock']).toBe('br');
    expect(normalizeSetting({ 'panel-dock': 'TL' })['panel-dock']).toBe('br');
    expect(normalizeSetting({ 'panel-dock': '' })['panel-dock']).toBe('br');
    expect(normalizeSetting({ 'panel-dock': null })['panel-dock']).toBe('br');
    expect(normalizeSetting({})['panel-dock']).toBe('br');
  });

  it('normalizes panel-expand-zoom to 1.25 or 1.5 with a 1.25 default', () => {
    expect(normalizeSetting({ 'panel-expand-zoom': '1.25' })['panel-expand-zoom']).toBe('1.25');
    expect(normalizeSetting({ 'panel-expand-zoom': '1.5' })['panel-expand-zoom']).toBe('1.5');
    expect(normalizeSetting({ 'panel-expand-zoom': '1.75' })['panel-expand-zoom']).toBe('1.25');
    expect(normalizeSetting({ 'panel-expand-zoom': '2' })['panel-expand-zoom']).toBe('1.25');
    expect(normalizeSetting({ 'panel-expand-zoom': 1.5 })['panel-expand-zoom']).toBe('1.25');
    expect(normalizeSetting({ 'panel-expand-zoom': '' })['panel-expand-zoom']).toBe('1.25');
    expect(normalizeSetting({ 'panel-expand-zoom': null })['panel-expand-zoom']).toBe('1.25');
    expect(normalizeSetting({})['panel-expand-zoom']).toBe('1.25');
  });

  it('normalizes download-image to original or resample with a resample default', () => {
    expect(normalizeSetting({ 'download-image': 'original' })['download-image']).toBe('original');
    expect(normalizeSetting({ 'download-image': 'resample' })['download-image']).toBe('resample');
    expect(normalizeSetting({ 'download-image': 'bad' })['download-image']).toBe('resample');
    expect(normalizeSetting({ 'download-image': null })['download-image']).toBe('resample');
    expect(normalizeSetting({})['download-image']).toBe('resample');
  });

  it('normalizes convert-image to none, jpeg or png with a none default', () => {
    expect(normalizeSetting({ 'convert-image': 'none' })['convert-image']).toBe('none');
    expect(normalizeSetting({ 'convert-image': 'jpeg' })['convert-image']).toBe('jpeg');
    expect(normalizeSetting({ 'convert-image': 'png' })['convert-image']).toBe('png');
    expect(normalizeSetting({ 'convert-image': 'webp' })['convert-image']).toBe('none');
    expect(normalizeSetting({ 'convert-image': 'JPEG' })['convert-image']).toBe('none');
    expect(normalizeSetting({ 'convert-image': '' })['convert-image']).toBe('none');
    expect(normalizeSetting({ 'convert-image': null })['convert-image']).toBe('none');
    expect(normalizeSetting({})['convert-image']).toBe('none');
  });

  it('normalizes auto-favorite to a boolean with a false default', () => {
    expect(normalizeSetting({ 'auto-favorite': true })['auto-favorite']).toBe(true);
    expect(normalizeSetting({ 'auto-favorite': false })['auto-favorite']).toBe(false);
    expect(normalizeSetting({ 'auto-favorite': 'true' })['auto-favorite']).toBe(false);
    expect(normalizeSetting({ 'auto-favorite': 1 })['auto-favorite']).toBe(false);
    expect(normalizeSetting({ 'auto-favorite': null })['auto-favorite']).toBe(false);
    expect(normalizeSetting({})['auto-favorite']).toBe(false);
  });

  it('normalizes meta-txt, meta-json and meta-comment to booleans with a false default', () => {
    const defaults = normalizeSetting({});
    expect(defaults['meta-txt']).toBe(false);
    expect(defaults['meta-json']).toBe(false);
    expect(defaults['meta-comment']).toBe(false);
    expect(normalizeSetting({ 'meta-txt': true, 'meta-json': true, 'meta-comment': true })).toMatchObject({
      'meta-txt': true,
      'meta-json': true,
      'meta-comment': true,
    });
    expect(normalizeSetting({ 'meta-txt': 1, 'meta-json': 'yes', 'meta-comment': {} })).toMatchObject({
      'meta-txt': false,
      'meta-json': false,
      'meta-comment': false,
    });
  });

  it('normalizes favorite-category to an integer between 0 and 9', () => {
    expect(normalizeSetting({})['favorite-category']).toBe(0);
    expect(normalizeSetting({ 'favorite-category': 0 })['favorite-category']).toBe(0);
    expect(normalizeSetting({ 'favorite-category': 9 })['favorite-category']).toBe(9);
    expect(normalizeSetting({ 'favorite-category': '4' })['favorite-category']).toBe(4);
    expect(normalizeSetting({ 'favorite-category': 3.9 })['favorite-category']).toBe(3);
    expect(normalizeSetting({ 'favorite-category': -2 })['favorite-category']).toBe(0);
    expect(normalizeSetting({ 'favorite-category': 99 })['favorite-category']).toBe(9);
    expect(normalizeSetting({ 'favorite-category': 'abc' })['favorite-category']).toBe(0);
    expect(normalizeSetting({ 'favorite-category': null })['favorite-category']).toBe(0);
    expect(normalizeSetting({ 'favorite-category': '' })['favorite-category']).toBe(0);
  });

  it('keeps auto-favorite and favorite-category independent from other settings', () => {
    expect(normalizeSetting({ 'auto-favorite': true, 'favorite-category': 5, 'compression-level': 7 })).toMatchObject({
      'auto-favorite': true,
      'favorite-category': 5,
      'compression-level': 7,
    });
    expect(normalizeSetting({ 'auto-favorite': false, 'favorite-category': 2 })).toMatchObject({
      'auto-favorite': false,
      'favorite-category': 2,
    });
  });

  it('keeps convert-image independent from download-image', () => {
    expect(normalizeSetting({ 'download-image': 'resample', 'convert-image': 'jpeg' })).toMatchObject({
      'download-image': 'resample',
      'convert-image': 'jpeg',
    });
    expect(normalizeSetting({ 'download-image': 'original', 'convert-image': 'png' })).toMatchObject({
      'download-image': 'original',
      'convert-image': 'png',
    });
  });

  it('clamps numeric settings', () => {
    const n = normalizeSetting({
      'thread-count': 0,
      'retry-count': -2,
      'timeout': -5,
      'speed-expired': 0,
      'speed-min': -1,
      'compression-level': 99,
      'favorite-category': -3,
      'viewer-batch': 0,
    });
    expect(n['thread-count']).toBe(1);
    expect(n['retry-count']).toBe(1);
    expect(n['timeout']).toBe(0);
    expect(n['speed-expired']).toBe(1);
    expect(n['speed-min']).toBe(0);
    expect(n['compression-level']).toBe(9);
    expect(n['favorite-category']).toBe(0);
    expect(normalizeSetting({ 'favorite-category': 42 })['favorite-category']).toBe(9);
    expect(n['viewer-batch']).toBe(1);
    expect(normalizeSetting({ 'viewer-batch': 99 })['viewer-batch']).toBe(10);
    expect(normalizeSetting({ 'viewer-batch': '7' })['viewer-batch']).toBe(7);
  });

  it('validates enum settings and separator', () => {
    const s = normalizeSetting({
      theme: 'sepia',
      language: 'fr',
      'number-separator': '',
      'thread-count': 'abc',
      timeout: '',
    });
    expect(s.theme).toBe('auto');
    expect(s.language).toBe('auto');
    expect(s['number-separator']).toBe('');
    expect(s['thread-count']).toBe(5);
    expect(s.timeout).toBe(300);
  });

  it('keeps valid enum values', () => {
    expect(normalizeSetting({ theme: 'light' }).theme).toBe('light');
    expect(normalizeSetting({ theme: 'dark' }).theme).toBe('dark');
    for (const language of ['auto', 'zh-CN', 'en', 'ja', 'ko']) {
      expect(normalizeSetting({ language }).language, language).toBe(language);
    }
  });

  it('preserves stored language values and normalizes invalid ones to auto', () => {
    expect(normalizeSetting({ language: 'zh-CN' }).language).toBe('zh-CN');
    expect(normalizeSetting({ language: 'ja' }).language).toBe('ja');
    expect(normalizeSetting({ language: 'ko' }).language).toBe('ko');
    expect(normalizeSetting({ language: 'en' }).language).toBe('en');
    expect(normalizeSetting({ language: 'auto' }).language).toBe('auto');
    expect(normalizeSetting({ language: 'fr' }).language).toBe('auto');
    expect(normalizeSetting({ language: '' }).language).toBe('auto');
    expect(normalizeSetting({ language: null }).language).toBe('auto');
    expect(normalizeSetting({}).language).toBe('auto');
  });

  it('parses numeric strings', () => {
    expect(normalizeSetting({ 'thread-count': '7' })['thread-count']).toBe(7);
  });

  it('drops removed v1 keys and unknown keys', () => {
    const s = normalizeSetting({
      'delay-request': 1,
      'force-pause': true,
      'save-info': 'comment',
      'status-in-title': 'always',
      'never-new-url': true,
      'fs-size': 50,
      'save-as-cbz': true,
      'pass-cookies': true,
      'force-as-login': true,
      'original-download-domain': 'exhentai.org',
      'replace-with-full-width': true,
      'patch-tm-serialized-gm-xhr': true,
      'hide-image-limits': true,
      'hide-estimated-cost': true,
      'never-warn-peak-hours': true,
      'never-warn-limits': true,
      'never-warn-large-gallery': true,
      'ignore-torrent': true,
      'number-real-index': true,
      'number-auto-retry': false,
      'auto-download-cancel': false,
      'checksum': false,
      'recheck-file-name': true,
      'play-silent-music': true,
      'file-descriptor': true,
      'force-resized': true,
      'never-send-nl': true,
      'save-info-list': ['title'],
      foo: 'bar',
    });
    for (const key of [
      'delay-request', 'force-pause', 'save-info', 'status-in-title', 'never-new-url', 'fs-size',
      'save-as-cbz', 'pass-cookies', 'force-as-login', 'original-download-domain',
      'replace-with-full-width', 'patch-tm-serialized-gm-xhr', 'hide-image-limits',
      'hide-estimated-cost', 'never-warn-peak-hours', 'never-warn-limits',
      'never-warn-large-gallery', 'ignore-torrent', 'number-real-index', 'number-auto-retry',
      'auto-download-cancel', 'checksum', 'recheck-file-name', 'play-silent-music',
      'file-descriptor', 'force-resized', 'never-send-nl', 'save-info-list', 'foo',
    ]) {
      expect(Object.prototype.hasOwnProperty.call(s, key), key).toBe(false);
    }
  });

  it('skips prototype-polluting keys', () => {
    const raw = JSON.parse('{"__proto__":{"polluted":true},"constructor":"x","prototype":"y"}');
    const result = normalizeSetting(raw);
    expect(Object.prototype.polluted).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(result, 'constructor')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(result, 'prototype')).toBe(false);
    expect(result.constructor).toBe(Object);
  });

  it('ignores non-object input', () => {
    expect(normalizeSetting(null)['thread-count']).toBe(5);
    expect(normalizeSetting('bad')['thread-count']).toBe(5);
    expect(normalizeSetting([])['thread-count']).toBe(5);
  });

  it('sets the current settings schema version', () => {
    expect(normalizeSetting({}).__version).toBe(SETTINGS_VERSION);
    expect(normalizeSetting({ __version: 0 }).__version).toBe(SETTINGS_VERSION);
  });
});

describe('migrateSetting (v1 -> v2)', () => {
  it('keeps KEEP keys from a v1 setting and drops the rest', () => {
    const result = migrateSetting({
      __version: 1,
      'thread-count': 8,
      timeout: 120,
      'speed-detect': true,
      'speed-expired': 15,
      'speed-min': 2,
      'retry-count': 4,
      'number-images': true,
      'number-separator': '_',
      'dir-name': 'dir-{gid}',
      'file-name': 'file-{title}',
      'compression-level': 5,
      'store-in-fs': true,
      theme: 'dark',
      language: 'en',
      'delay-request': 0.5,
      'force-pause': true,
      'save-info': 'comment',
      'status-in-title': 'always',
      'never-warn-limits': true,
      'number-auto-retry': true,
      'auto-download-cancel': false,
      checksum: false,
    });
    expect(result.previousVersion).toBe(1);
    expect(result.versionChanged).toBe(true);
    expect(result.changed).toBe(true);
    const s = result.setting;
    expect(s['thread-count']).toBe(8);
    expect(s.timeout).toBe(120);
    expect(s['speed-detect']).toBe(true);
    expect(s['speed-expired']).toBe(15);
    expect(s['speed-min']).toBe(2);
    expect(s['retry-count']).toBe(4);
    expect(s['number-images']).toBe(true);
    expect(s['number-separator']).toBe('_');
    expect(s['dir-name']).toBe('dir-{gid}');
    expect(s['file-name']).toBe('file-{title}');
    expect(s['compression-level']).toBe(5);
    expect(s['store-in-fs']).toBe(true);
    expect(s.theme).toBe('dark');
    expect(s.language).toBe('en');
    expect(s['delay-request']).toBeUndefined();
    expect(s['force-pause']).toBeUndefined();
    expect(s['save-info']).toBeUndefined();
    expect(s['status-in-title']).toBeUndefined();
    expect(s['never-warn-limits']).toBeUndefined();
    expect(s['number-auto-retry']).toBeUndefined();
    expect(s['auto-download-cancel']).toBeUndefined();
    expect(s.checksum).toBeUndefined();
    expect(s.__version).toBe(2);
  });

  it('reports legacy flags and version changes', () => {
    const fresh = migrateSetting({});
    expect(fresh.previousVersion).toBe(0);
    expect(fresh.versionChanged).toBe(true);
    expect(fresh.changed).toBe(true);
    expect(fresh.legacy).toEqual({ imageLimitsBoth: false, singleThread: false });

    const current = migrateSetting({ __version: SETTINGS_VERSION });
    expect(current.previousVersion).toBe(SETTINGS_VERSION);
    expect(current.versionChanged).toBe(false);
    expect(current.changed).toBe(false);

    const legacy = migrateSetting({ __version: 1, 'image-limits-both': true, 'enable-multi-threading': false });
    expect(legacy.legacy).toEqual({ imageLimitsBoth: true, singleThread: true });
    expect(legacy.changed).toBe(true);
  });

  it('handles null and undefined input', () => {
    expect(migrateSetting(null).setting['thread-count']).toBe(5);
    expect(migrateSetting(undefined).setting['thread-count']).toBe(5);
  });
});

describe('theme helpers', () => {
  afterEach(() => {
    setLanguage('zh-CN');
    document.documentElement.removeAttribute('data-ehd-theme');
  });

  it('resolves auto theme from matchMedia', () => {
    expect(resolveTheme('light')).toBe('light');
    expect(resolveTheme('dark')).toBe('dark');
    expect(resolveTheme('auto', { matchMedia: () => ({ matches: true }) })).toBe('dark');
    expect(resolveTheme('auto', { matchMedia: () => ({ matches: false }) })).toBe('light');
    expect(resolveTheme('bogus', { matchMedia: () => ({ matches: false }) })).toBe('light');
  });

  it('applies the theme attribute to the document root and the shadow host', () => {
    const host = document.createElement('div');
    applyTheme('dark', document, host);
    expect(document.documentElement.getAttribute('data-ehd-theme')).toBe('dark');
    expect(host.getAttribute('data-theme')).toBe('dark');
    applyTheme('light', document, host);
    expect(document.documentElement.getAttribute('data-ehd-theme')).toBe('light');
    expect(host.getAttribute('data-theme')).toBe('light');
    applyTheme('auto', document, host);
    expect(document.documentElement.getAttribute('data-ehd-theme')).toBe('auto');
    expect(['light', 'dark']).toContain(host.getAttribute('data-theme'));
    applyTheme('bogus', document, host);
    expect(document.documentElement.getAttribute('data-ehd-theme')).toBe('auto');
  });

  it('applySetting sets language, theme and derived state', () => {
    const host = document.createElement('div');
    const numberInput = { checked: false };
    const refreshUiText = vi.fn();
    const derived = applySetting({ language: 'en', theme: 'dark', 'number-images': true }, { host, numberInput, refreshUiText });
    expect(getLanguage()).toBe('en');
    expect(document.documentElement.getAttribute('data-ehd-theme')).toBe('dark');
    expect(host.getAttribute('data-theme')).toBe('dark');
    expect(numberInput.checked).toBe(true);
    expect(derived.needNumberImages).toBe(true);
    expect(derived.theme).toBe('dark');
    expect(refreshUiText).toHaveBeenCalledWith(derived);
  });

  it('resolves auto language from navigator in applySetting', () => {
    vi.stubGlobal('navigator', { languages: ['ko-KR', 'en-US'], language: 'ko-KR' });
    applySetting({ language: 'auto' });
    expect(getLanguage()).toBe('ko');
    vi.unstubAllGlobals();
    setLanguage('zh-CN');
  });

  it('works without deps', () => {
    expect(applySetting({ 'number-images': true, language: 'zh-CN' })).toEqual({
      needNumberImages: true,
      theme: 'light',
    });
  });
});

describe('loadSetting / saveSetting', () => {
  const originalGetValue = globalThis.GM_getValue;
  const originalSetValue = globalThis.GM_setValue;

  afterEach(() => {
    globalThis.GM_getValue = originalGetValue;
    globalThis.GM_setValue = originalSetValue;
  });

  it('loads and saves via synchronous GM_getValue/GM_setValue', async () => {
    const getValue = vi.fn(() => 'stored');
    const setValue = vi.fn();
    globalThis.GM_getValue = getValue;
    globalThis.GM_setValue = setValue;
    await expect(loadSetting()).resolves.toBe('stored');
    expect(getValue).toHaveBeenCalledWith(SETTING_KEY);
    await saveSetting('sync-value');
    expect(setValue).toHaveBeenCalledWith(SETTING_KEY, 'sync-value');
  });

  it('re-writes a pending value when flushed before the save promise settles', async () => {
    const setValue = vi.fn();
    globalThis.GM_getValue = vi.fn(() => 'stored');
    globalThis.GM_setValue = setValue;
    const saving = saveSetting('pending-value');
    expect(setValue).toHaveBeenCalledTimes(1);
    await flushSetting();
    expect(setValue).toHaveBeenCalledTimes(2);
    expect(setValue).toHaveBeenLastCalledWith(SETTING_KEY, 'pending-value');
    await saving;
    await flushSetting();
    expect(setValue).toHaveBeenCalledTimes(2);
  });

  it('logs and resolves when GM_setValue throws', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    globalThis.GM_getValue = vi.fn(() => undefined);
    globalThis.GM_setValue = vi.fn(() => { throw new Error('storage full'); });
    await expect(saveSetting('value')).resolves.toBeUndefined();
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('rejects when GM_getValue throws', async () => {
    globalThis.GM_getValue = vi.fn(() => { throw new Error('blocked'); });
    globalThis.GM_setValue = vi.fn();
    await expect(loadSetting()).rejects.toThrow('blocked');
  });
});
