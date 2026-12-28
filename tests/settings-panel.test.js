import { describe, it, expect } from 'vitest';
import {
  SETTINGS_SCHEMA,
  THEME_OPTIONS,
  LANGUAGE_OPTIONS,
  TEMPLATE_KEYS,
  getSchemaEntry,
  getNoteNumbers,
  renderSettingsTab,
  renderSettingsFooter,
  settingsDirty,
  fillSettingsPanel,
  readSettingsPanel,
} from '../src/ui/panel-settings.js';
import { DEFAULT_SETTINGS } from '../src/core/constants.js';
import { normalizeSetting } from '../src/core/settings.js';
import { t, setLanguage } from '../src/i18n/index.js';

function renderTab(ctx = {}) {
  const panel = document.createElement('div');
  panel.innerHTML = renderSettingsTab({
    settingsTab: 'basic',
    notesOpen: false,
    settingsDraft: normalizeSetting({}),
    isFileSystemAccessSupported: true,
    ...ctx,
  });
  return panel;
}

function control(panel, key) {
  return panel.querySelector(`[data-setting="${key}"]`);
}

describe('v2 settings schema', () => {
  it('contains only the KEEP keys (9 rows + viewer-image/theme/language segments)', () => {
    expect(SETTINGS_SCHEMA.map((entry) => entry.key)).toEqual([
      'viewer-image',
      'thread-count',
      'timeout',
      'speed-detect',
      'retry-count',
      'number-images',
      'dir-name',
      'file-name',
      'compression-level',
      'store-in-fs',
    ]);
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      if (key === 'theme' || key === 'language') continue;
      if (key === 'speed-expired' || key === 'speed-min' || key === 'number-separator') continue;
      expect(getSchemaEntry(key), key).not.toBeNull();
    }
    expect(THEME_OPTIONS).toEqual(['auto', 'light', 'dark']);
    expect(LANGUAGE_OPTIONS.map((option) => option[0])).toEqual(['zh-CN', 'en']);
    expect(TEMPLATE_KEYS).toEqual(['gid', 'token', 'title', 'subtitle', 'category', 'uploader']);
  });

  it('numbers the two advanced notes', () => {
    const numbers = getNoteNumbers();
    expect(numbers).toEqual({ 'n.compression': 1, 'n.storeInFs': 2 });
  });
});

describe('renderSettingsTab', () => {
  it('renders theme and language segments plus basic rows', () => {
    const panel = renderTab();
    expect(panel.querySelectorAll('.ehD-subtab').length).toBe(2);
    expect(panel.querySelector('[data-action="set-theme"][data-value="auto"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-lang"][data-value="zh-CN"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-viewer-image"][data-value="sprite"]').getAttribute('aria-checked')).toBe('false');
    expect(panel.querySelector('[data-action="set-viewer-image"][data-value="resample"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-viewer-image"][data-value="full"]').getAttribute('aria-checked')).toBe('false');
    for (const key of ['thread-count', 'timeout', 'speed-detect', 'speed-expired', 'speed-min', 'retry-count', 'number-images', 'number-separator', 'dir-name', 'file-name']) {
      expect(control(panel, key), key).not.toBeNull();
    }
    expect(control(panel, 'thread-count').getAttribute('min')).toBe('1');
    expect(control(panel, 'thread-count').value).toBe('5');
    expect(control(panel, 'compression-level')).toBeNull();
  });

  it('renders the viewer image source segment with zh-CN and en labels', () => {
    setLanguage('zh-CN');
    const panel = renderTab();
    const row = panel.querySelector('[data-action="set-viewer-image"]').closest('.ehD-setting-row');
    expect(row.textContent).toContain('查看器图片');
    expect(row.querySelector('[data-value="sprite"]').textContent).toBe('缩略图');
    expect(row.querySelector('[data-value="resample"]').textContent).toBe('1280x 缩放图');
    expect(row.querySelector('[data-value="full"]').textContent).toBe('原图');
    setLanguage('en');
    const enPanel = renderTab();
    const enRow = enPanel.querySelector('[data-action="set-viewer-image"]').closest('.ehD-setting-row');
    expect(enRow.textContent).toContain('Viewer image');
    expect(enRow.querySelector('[data-value="sprite"]').textContent).toBe('Thumbnail');
    expect(enRow.querySelector('[data-value="resample"]').textContent).toBe('1280x resized image');
    expect(enRow.querySelector('[data-value="full"]').textContent).toBe('Original image');
    setLanguage('zh-CN');
  });

  it('uses the simplified number-images label with an inline separator input', () => {
    setLanguage('zh-CN');
    const panel = renderTab();
    const row = control(panel, 'number-images').closest('.ehD-setting-row');
    expect(row.textContent).toContain('为图片编号添加分隔符');
    expect(row.textContent).not.toContain('001：01.jpg');
    expect(control(panel, 'number-separator')).not.toBeNull();
    setLanguage('en');
    const enPanel = renderTab();
    const enRow = control(enPanel, 'number-images').closest('.ehD-setting-row');
    expect(enRow.textContent).toContain('Add separator to image numbering');
    setLanguage('zh-CN');
  });

  it('lists template variables once in a shared block below dir-name and file-name', () => {
    const panel = renderTab();
    const dirRow = control(panel, 'dir-name').closest('.ehD-setting-row');
    const fileRow = control(panel, 'file-name').closest('.ehD-setting-row');
    expect(dirRow.querySelector('.ehD-token-list')).toBeNull();
    expect(fileRow.querySelector('.ehD-token-list')).toBeNull();
    const lists = panel.querySelectorAll('.ehD-token-list');
    expect(lists.length).toBe(1);
    const shared = lists[0].closest('.ehD-setting-templates');
    expect(shared).not.toBeNull();
    expect(shared.classList.contains('ehD-setting-templates--shared')).toBe(true);
    expect(dirRow.nextElementSibling).toBe(fileRow);
    expect(fileRow.nextElementSibling).toBe(shared);
    const tokens = shared.querySelectorAll('.ehD-token-list > span');
    expect(tokens.length).toBe(6);
    const text = shared.textContent;
    expect(text).toContain('{gid}');
    expect(text).toContain('{token}');
    expect(text).toContain('{title}');
    expect(text).toContain('{subtitle}');
    expect(text).toContain('{tag}');
    expect(text).toContain('{category}');
    expect(text).toContain('{uploader}');
    expect(text).toContain('画廊 GID');
    expect(text).toContain('画廊 token');
    expect(text).toContain('画廊标题');
    expect(text).toContain('画廊副标题');
    expect(text).toContain('画廊分类');
    expect(text).toContain('上传者');
  });

  it('renders advanced rows, builtin note and notes disclosure', () => {
    const panel = renderTab({ settingsTab: 'advanced', notesOpen: true });
    expect(control(panel, 'compression-level')).not.toBeNull();
    expect(control(panel, 'compression-level').getAttribute('max')).toBe('9');
    expect(control(panel, 'store-in-fs')).not.toBeNull();
    expect(panel.textContent).toContain(t('settings.builtin.title'));
    expect(panel.textContent).toContain(t('settings.builtin.list'));
    expect(panel.querySelector('.ehD-notes-body').hasAttribute('hidden')).toBe(false);
    expect(panel.textContent).toContain(t('n.compression'));
    expect(panel.textContent).toContain(t('n.storeInFs'));
    expect(control(panel, 'thread-count')).toBeNull();
  });

  it('marks store-in-fs as disabled when File System Access is unsupported', () => {
    const panel = renderTab({ settingsTab: 'advanced', isFileSystemAccessSupported: false });
    const row = control(panel, 'store-in-fs').closest('.ehD-setting-row');
    expect(row.className).toContain('ehD-setting-row--disabled');
    expect(row.getAttribute('title')).toBe(t('s.store-in-fs.unsupported'));
    expect(control(panel, 'store-in-fs').disabled).toBe(true);
  });
});

describe('fillSettingsPanel / readSettingsPanel', () => {
  const custom = normalizeSetting({
    'thread-count': 7,
    timeout: 120,
    'speed-detect': true,
    'speed-expired': 15,
    'speed-min': 2,
    'retry-count': 4,
    'number-images': true,
    'number-separator': '_',
    'dir-name': 'dir-{gid}',
    'file-name': 'file-{title}',
    theme: 'dark',
    language: 'en',
    'viewer-image': 'full',
  });

  it('fills every control from a setting object', () => {
    const panel = renderTab();
    fillSettingsPanel(panel, custom);
    expect(control(panel, 'thread-count').value).toBe('7');
    expect(control(panel, 'timeout').value).toBe('120');
    expect(control(panel, 'speed-detect').checked).toBe(true);
    expect(control(panel, 'speed-expired').value).toBe('15');
    expect(control(panel, 'speed-min').value).toBe('2');
    expect(control(panel, 'retry-count').value).toBe('4');
    expect(control(panel, 'number-images').checked).toBe(true);
    expect(control(panel, 'number-separator').value).toBe('_');
    expect(control(panel, 'dir-name').value).toBe('dir-{gid}');
    expect(control(panel, 'file-name').value).toBe('file-{title}');
    expect(panel.querySelector('[data-action="set-theme"][data-value="dark"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-lang"][data-value="en"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-viewer-image"][data-value="full"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-viewer-image"][data-value="sprite"]').getAttribute('aria-checked')).toBe('false');
    expect(panel.querySelector('[data-action="set-viewer-image"][data-value="resample"]').getAttribute('aria-checked')).toBe('false');
  });

  it('reads back the same normalized setting', () => {
    const panel = renderTab();
    fillSettingsPanel(panel, custom);
    const raw = readSettingsPanel(panel);
    expect(normalizeSetting(raw)).toEqual(custom);
  });

  it('fills and reads advanced controls', () => {
    const advanced = normalizeSetting({ 'compression-level': 5, 'store-in-fs': true });
    const panel = renderTab({ settingsTab: 'advanced' });
    fillSettingsPanel(panel, advanced);
    expect(control(panel, 'compression-level').value).toBe('5');
    expect(control(panel, 'store-in-fs').checked).toBe(true);
    const raw = readSettingsPanel(panel);
    expect(raw['compression-level']).toBe(5);
    expect(raw['store-in-fs']).toBe(true);
  });

  it('clamps numbers and falls back to defaults for empty values', () => {
    const panel = renderTab();
    fillSettingsPanel(panel, normalizeSetting({}));
    control(panel, 'thread-count').value = '0';
    control(panel, 'timeout').value = '';
    control(panel, 'retry-count').value = '-5';
    control(panel, 'number-separator').value = '';
    const raw = readSettingsPanel(panel);
    expect(raw['thread-count']).toBe(1);
    expect(raw['timeout']).toBeUndefined();
    expect(raw['retry-count']).toBe(1);
    expect(raw['number-separator']).toBe('');
    const normalized = normalizeSetting(raw);
    expect(normalized['timeout']).toBe(300);
    expect(normalized['number-separator']).toBe('');
    const advancedPanel = renderTab({ settingsTab: 'advanced' });
    fillSettingsPanel(advancedPanel, normalizeSetting({}));
    control(advancedPanel, 'compression-level').value = '99';
    expect(readSettingsPanel(advancedPanel)['compression-level']).toBe(9);
  });
});

describe('settings footer and dirty state', () => {
  it('detects dirty drafts', () => {
    const saved = normalizeSetting({});
    expect(settingsDirty(saved, saved)).toBe(false);
    expect(settingsDirty({ ...saved, 'thread-count': 9 }, saved)).toBe(true);
    expect(settingsDirty({ ...saved, theme: 'dark' }, saved)).toBe(true);
  });

  it('renders feedback, dirty dot, cancel and save buttons', () => {
    const saved = normalizeSetting({});
    const dirtyDraft = { ...saved, 'thread-count': 9 };
    const footer = document.createElement('div');
    footer.innerHTML = renderSettingsFooter({ settings: saved, settingsDraft: dirtyDraft, settingsDirty: true });
    expect(footer.querySelector('[data-action="feedback"]')).not.toBeNull();
    expect(footer.querySelector('.ehD-dirty-dot').textContent).toBe(t('settings.dirty'));
    expect(footer.querySelector('[data-action="settings-cancel"]').textContent).toBe(t('settings.cancel'));
    expect(footer.querySelector('[data-action="settings-save"]').textContent).toBe(t('settings.save'));
    footer.innerHTML = renderSettingsFooter({ settings: saved, settingsDraft: saved, settingsDirty: false });
    expect(footer.querySelector('.ehD-dirty-dot')).toBeNull();
  });
});
