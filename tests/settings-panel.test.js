import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  SETTINGS_SCHEMA,
  getSchemaEntry,
  getNoteNumbers,
  renderSettingsPanelHtml,
  fillSettingsPanel,
  readSettingsPanel,
  openSettingsPanel,
} from '../src/ui/settings-panel.js';
import { DEFAULT_SETTINGS, NUMERIC_SETTING_LIMITS } from '../src/core/constants.js';
import { normalizeSetting } from '../src/core/settings.js';
import { t, setLanguage, getLanguage } from '../src/i18n/index.js';
import zhCN from '../src/i18n/zh-CN.js';
import en from '../src/i18n/en.js';

function renderPanel(ctx = {}) {
  const panel = document.createElement('div');
  panel.className = 'ehD-setting';
  panel.setAttribute('data-active-setting', 'basic');
  panel.innerHTML = renderSettingsPanelHtml({
    arrow: '<img class="ehD-arrow">',
    meta: { loggedIn: true, apiuid: 42 },
    isFileSystemAccessSupported: () => true,
    hasCrypto: () => true,
    isTampermonkey532Plus: () => false,
    ...ctx,
  });
  return panel;
}

function control(panel, key) {
  return panel.querySelector(`input[data-ehd-setting="${key}"], select[data-ehd-setting="${key}"]`);
}

function groupBoxes(panel, key) {
  return Array.from(panel.querySelectorAll(`input[data-ehd-setting="${key}[]"]`));
}

const customSetting = normalizeSetting({
  'thread-count': 7,
  'timeout': 120,
  'speed-detect': true,
  'speed-expired': 15,
  'speed-min': 2,
  'retry-count': 4,
  'delay-request': 0.5,
  'number-images': true,
  'number-separator': '_',
  'number-real-index': true,
  'number-auto-retry': true,
  'auto-download-cancel': false,
  'dir-name': 'dir-{gid}',
  'file-name': 'file-{title}',
  'recheck-file-name': true,
  'ignore-torrent': true,
  'status-in-title': 'always',
  'hide-image-limits': true,
  'hide-estimated-cost': true,
  'language': 'en',
  'theme': 'dark',
  'compression-level': 5,
  'file-descriptor': true,
  'force-resized': true,
  'never-new-url': true,
  'never-send-nl': true,
  'never-warn-peak-hours': true,
  'never-warn-limits': true,
  'never-warn-large-gallery': true,
  'store-in-fs': true,
  'fs-size': 50,
  'play-silent-music': true,
  'save-info': 'comment',
  'save-info-list': ['title', 'tags'],
  'replace-with-full-width': true,
  'force-pause': true,
  'save-as-cbz': true,
  'pass-cookies': true,
  'force-as-login': true,
  'original-download-domain': 'exhentai.org',
  'checksum': false,
  'patch-tm-serialized-gm-xhr': true,
});

afterEach(() => {
  document.body.innerHTML = '';
  setLanguage('zh-CN');
});

describe('SETTINGS_SCHEMA', () => {
  it('covers every panel setting and matches DEFAULT_SETTINGS', () => {
    const keys = SETTINGS_SCHEMA.map((entry) => entry.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) {
      expect(DEFAULT_SETTINGS, `DEFAULT_SETTINGS has ${key}`).toHaveProperty(key);
    }
    for (const entry of SETTINGS_SCHEMA) {
      expect(entry.default, `default for ${entry.key}`).toEqual(DEFAULT_SETTINGS[entry.key]);
    }
    const expected = Object.keys(DEFAULT_SETTINGS).filter((key) => key !== 'actions-sticky').sort();
    expect(keys.slice().sort()).toEqual(expected);
  });

  it('matches numeric limits from core constants', () => {
    for (const [key, limits] of Object.entries(NUMERIC_SETTING_LIMITS)) {
      const entry = getSchemaEntry(key);
      expect(entry, `schema entry for ${key}`).not.toBeNull();
      expect(entry.type).toBe('number');
      expect(entry.min).toBe(limits.min);
      expect(entry.max).toBe(limits.max);
    }
  });

  it('has valid groups and inline children', () => {
    for (const entry of SETTINGS_SCHEMA) {
      expect(['basic', 'advanced']).toContain(entry.group);
      if (entry.parentKey) {
        const parent = getSchemaEntry(entry.parentKey);
        expect(parent, `parent ${entry.parentKey}`).not.toBeNull();
        expect(parent.group).toBe(entry.group);
      }
    }
  });

  it('references existing i18n keys in both languages', () => {
    const tables = { 'zh-CN': zhCN, en };
    for (const entry of SETTINGS_SCHEMA) {
      if (entry.labelKey) {
        for (const [lang, table] of Object.entries(tables)) {
          expect(table[entry.labelKey], `${lang} ${entry.labelKey}`).toBeTruthy();
        }
      }
      if (entry.noteKey) {
        for (const [lang, table] of Object.entries(tables)) {
          expect(table[entry.noteKey], `${lang} ${entry.noteKey}`).toBeTruthy();
        }
      }
      if (entry.disabledTitleKey) {
        for (const [lang, table] of Object.entries(tables)) {
          expect(table[entry.disabledTitleKey], `${lang} ${entry.disabledTitleKey}`).toBeTruthy();
        }
      }
      for (const option of entry.options || []) {
        if (!option.labelKey) continue;
        for (const [lang, table] of Object.entries(tables)) {
          expect(table[option.labelKey], `${lang} ${option.labelKey}`).toBeTruthy();
        }
      }
    }
  });
});

describe('renderSettingsPanelHtml', () => {
  it('renders tabs, pages, footer and a control for every schema entry', () => {
    const panel = renderPanel();
    const tabs = Array.from(panel.querySelectorAll('.ehD-setting-tab li')).map((li) => li.dataset.targetSetting);
    expect(tabs).toEqual(['basic', 'advanced']);
    const pages = Array.from(panel.querySelectorAll('.ehD-setting-content')).map((page) => page.dataset.settingPage);
    expect(pages).toEqual(['basic', 'advanced']);
    expect(panel.querySelector('.ehD-setting-footer button[data-action="save"]').textContent).toBe(t('settings.save'));
    expect(panel.querySelector('.ehD-setting-footer button[data-action="cancel"]').textContent).toBe(t('settings.cancel'));
    expect(panel.querySelector('.ehD-feedback a').getAttribute('href')).toBe(
      'https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader/issues'
    );

    for (const entry of SETTINGS_SCHEMA) {
      if (entry.type === 'checkbox-group') {
        expect(groupBoxes(panel, entry.key).length, entry.key).toBe(entry.options.length);
      } else {
        expect(control(panel, entry.key), entry.key).not.toBeNull();
      }
    }
    expect(panel.querySelectorAll('.ehD-setting-content[data-setting-page="basic"] > .g2').length).toBe(18);
    expect(panel.querySelectorAll('.ehD-setting-content[data-setting-page="advanced"] > .g2').length).toBe(20);
  });

  it('renders numeric attributes, options and labels from the schema', () => {
    const panel = renderPanel();
    const threadCount = control(panel, 'thread-count');
    expect(threadCount.getAttribute('type')).toBe('number');
    expect(threadCount.getAttribute('min')).toBe('1');
    expect(threadCount.getAttribute('placeholder')).toBe('5');
    expect(threadCount.getAttribute('style')).toContain('width: 46px');
    expect(control(panel, 'delay-request').getAttribute('step')).toBe('0.1');
    expect(control(panel, 'compression-level').getAttribute('max')).toBe('9');
    expect(control(panel, 'dir-name').getAttribute('placeholder')).toBe('{gid}_{token}');
    expect(control(panel, 'file-name').getAttribute('placeholder')).toBe('{title}');
    expect(control(panel, 'number-separator').getAttribute('placeholder')).toBe('：');

    const statusOptions = Array.from(control(panel, 'status-in-title').options).map((option) => option.value);
    expect(statusOptions).toEqual(['never', 'blur', 'always']);
    const languageOptions = Array.from(control(panel, 'language').options).map((option) => option.value);
    expect(languageOptions).toEqual(['zh-CN', 'en']);
    const themeOptions = Array.from(control(panel, 'theme').options).map((option) => option.value);
    expect(themeOptions).toEqual(['auto', 'light', 'dark']);
    const saveInfoOptions = Array.from(control(panel, 'save-info').options).map((option) => option.value);
    expect(saveInfoOptions).toEqual(['file', 'comment', 'none']);
    const domainOptions = Array.from(control(panel, 'original-download-domain').options).map((option) => option.value);
    expect(domainOptions).toEqual(['', 'e-hentai.org', 'exhentai.org']);
    const infoListValues = groupBoxes(panel, 'save-info-list').map((box) => box.value);
    expect(infoListValues).toEqual(['title', 'metas', 'tags', 'uploader-comment', 'page-links']);

    const forceAsLogin = control(panel, 'force-as-login').closest('label');
    expect(forceAsLogin.textContent).toContain('是');
    expect(forceAsLogin.textContent).toContain('42');
    expect(panel.innerHTML).not.toMatch(/\{(input|select|separator|expired|min|loggedIn|uid)\}/);
  });

  it('renders numbered notes from schema noteKey entries', () => {
    const panel = renderPanel();
    const numbers = getNoteNumbers();
    expect(Object.keys(numbers).length).toBe(11);
    expect(numbers['settings.note.compression']).toBe(1);
    expect(numbers['settings.note.neverNewUrl']).toBe(3);
    expect(numbers['settings.note.patchTm']).toBe(11);
    const advanced = panel.querySelector('.ehD-setting-content[data-setting-page="advanced"]');
    const notes = advanced.querySelector('.ehD-setting-note');
    expect(notes.querySelectorAll('.g2').length).toBe(11);
    expect(advanced.querySelectorAll('sup').length).toBe(12);
    const neverNewUrlRow = control(panel, 'never-new-url').closest('.g2');
    const neverSendNlRow = control(panel, 'never-send-nl').closest('.g2');
    expect(neverNewUrlRow.querySelector('sup').textContent).toBe('(3)');
    expect(neverSendNlRow.querySelector('sup').textContent).toBe('(3)');
    expect(control(panel, 'patch-tm-serialized-gm-xhr').closest('.g2').querySelector('sup').textContent).toBe('(11)');
  });

  it('marks unsupported features with opacity and title', () => {
    const panel = renderPanel({
      isFileSystemAccessSupported: () => false,
      hasCrypto: () => false,
      isTampermonkey532Plus: () => true,
    });
    const storeRow = control(panel, 'store-in-fs').closest('.g2');
    expect(storeRow.getAttribute('style')).toContain('opacity: 0.5');
    expect(storeRow.getAttribute('title')).toBe(t('settings.storeInFs.unsupported'));
    const checksumRow = control(panel, 'checksum').closest('.g2');
    expect(checksumRow.getAttribute('style')).toContain('opacity: 0.5');
    expect(checksumRow.getAttribute('title')).toBe(t('settings.checksum.unsupported'));
    const patchRow = control(panel, 'patch-tm-serialized-gm-xhr').closest('.g2');
    expect(patchRow.getAttribute('style')).toContain('opacity: 0.5');
    expect(patchRow.getAttribute('title')).toBe(t('settings.patchTm.unsupported'));
  });
});

describe('fillSettingsPanel / readSettingsPanel', () => {
  it('fills every control from a setting object', () => {
    const panel = renderPanel();
    fillSettingsPanel(panel, customSetting);

    expect(control(panel, 'thread-count').value).toBe('7');
    expect(control(panel, 'timeout').value).toBe('120');
    expect(control(panel, 'speed-detect').checked).toBe(true);
    expect(control(panel, 'speed-expired').value).toBe('15');
    expect(control(panel, 'speed-min').value).toBe('2');
    expect(control(panel, 'retry-count').value).toBe('4');
    expect(control(panel, 'delay-request').value).toBe('0.5');
    expect(control(panel, 'number-images').checked).toBe(true);
    expect(control(panel, 'number-separator').value).toBe('_');
    expect(control(panel, 'number-real-index').checked).toBe(true);
    expect(control(panel, 'number-auto-retry').checked).toBe(true);
    expect(control(panel, 'auto-download-cancel').checked).toBe(false);
    expect(control(panel, 'dir-name').value).toBe('dir-{gid}');
    expect(control(panel, 'file-name').value).toBe('file-{title}');
    expect(control(panel, 'recheck-file-name').checked).toBe(true);
    expect(control(panel, 'ignore-torrent').checked).toBe(true);
    expect(control(panel, 'status-in-title').value).toBe('always');
    expect(control(panel, 'hide-image-limits').checked).toBe(true);
    expect(control(panel, 'hide-estimated-cost').checked).toBe(true);
    expect(control(panel, 'language').value).toBe('en');
    expect(control(panel, 'theme').value).toBe('dark');
    expect(control(panel, 'compression-level').value).toBe('5');
    expect(control(panel, 'file-descriptor').checked).toBe(true);
    expect(control(panel, 'force-resized').checked).toBe(true);
    expect(control(panel, 'never-new-url').checked).toBe(true);
    expect(control(panel, 'never-send-nl').checked).toBe(true);
    expect(control(panel, 'never-warn-peak-hours').checked).toBe(true);
    expect(control(panel, 'never-warn-limits').checked).toBe(true);
    expect(control(panel, 'never-warn-large-gallery').checked).toBe(true);
    expect(control(panel, 'store-in-fs').checked).toBe(true);
    expect(control(panel, 'fs-size').value).toBe('50');
    expect(control(panel, 'play-silent-music').checked).toBe(true);
    expect(control(panel, 'save-info').value).toBe('comment');
    expect(groupBoxes(panel, 'save-info-list').map((box) => [box.value, box.checked])).toEqual([
      ['title', true],
      ['metas', false],
      ['tags', true],
      ['uploader-comment', false],
      ['page-links', false],
    ]);
    expect(control(panel, 'replace-with-full-width').checked).toBe(true);
    expect(control(panel, 'force-pause').checked).toBe(true);
    expect(control(panel, 'save-as-cbz').checked).toBe(true);
    expect(control(panel, 'pass-cookies').checked).toBe(true);
    expect(control(panel, 'force-as-login').checked).toBe(true);
    expect(control(panel, 'original-download-domain').value).toBe('exhentai.org');
    expect(control(panel, 'checksum').checked).toBe(false);
    expect(control(panel, 'patch-tm-serialized-gm-xhr').checked).toBe(true);
  });

  it('fills defaults from normalizeSetting({})', () => {
    const panel = renderPanel();
    fillSettingsPanel(panel, normalizeSetting({}));
    expect(control(panel, 'thread-count').value).toBe('5');
    expect(control(panel, 'timeout').value).toBe('300');
    expect(control(panel, 'speed-detect').checked).toBe(false);
    expect(control(panel, 'auto-download-cancel').checked).toBe(true);
    expect(control(panel, 'status-in-title').value).toBe('never');
    expect(control(panel, 'language').value).toBe('zh-CN');
    expect(control(panel, 'theme').value).toBe('auto');
    expect(control(panel, 'save-info').value).toBe('file');
    expect(control(panel, 'checksum').checked).toBe(true);
    expect(groupBoxes(panel, 'save-info-list').filter((box) => box.checked).map((box) => box.value)).toEqual([
      'title',
      'metas',
      'uploader-comment',
      'page-links',
    ]);
  });

  it('reads back the same normalized setting', () => {
    const panel = renderPanel();
    fillSettingsPanel(panel, customSetting);
    const raw = readSettingsPanel(panel);
    expect(normalizeSetting(raw)).toEqual(customSetting);
  });

  it('clamps numbers, falls back to defaults for empty values and keeps arrays', () => {
    const panel = renderPanel();
    fillSettingsPanel(panel, normalizeSetting({}));
    control(panel, 'thread-count').value = '0';
    control(panel, 'timeout').value = '';
    control(panel, 'retry-count').value = '-5';
    control(panel, 'compression-level').value = '99';
    control(panel, 'delay-request').value = 'abc';
    control(panel, 'number-separator').value = '';
    for (const box of groupBoxes(panel, 'save-info-list')) box.checked = false;

    const raw = readSettingsPanel(panel);
    expect(raw['thread-count']).toBe(1);
    expect(raw['timeout']).toBeUndefined();
    expect(raw['retry-count']).toBe(1);
    expect(raw['compression-level']).toBe(9);
    expect(raw['delay-request']).toBeUndefined();
    expect(raw['number-separator']).toBeUndefined();
    expect(raw['save-info-list']).toEqual([]);

    const normalized = normalizeSetting(raw);
    expect(normalized['thread-count']).toBe(1);
    expect(normalized['timeout']).toBe(300);
    expect(normalized['retry-count']).toBe(1);
    expect(normalized['compression-level']).toBe(9);
    expect(normalized['delay-request']).toBe(0);
    expect(normalized['number-separator']).toBe('：');
    expect(normalized['save-info-list']).toEqual([]);
  });
});

describe('openSettingsPanel', () => {
  function open(overrides = {}) {
    const onSave = vi.fn();
    const onClose = vi.fn();
    const setting = overrides.setting || normalizeSetting({});
    const panel = openSettingsPanel({
      getSetting: () => setting,
      meta: { loggedIn: true, apiuid: 42 },
      arrow: '<img>',
      isFileSystemAccessSupported: () => true,
      hasCrypto: () => true,
      isTampermonkey532Plus: () => false,
      onSave,
      onClose,
      ...overrides,
    });
    return { panel, onSave, onClose, setting };
  }

  it('renders, fills and saves modified values through normalizeSetting', () => {
    const { panel, onSave, onClose } = open();
    expect(panel).not.toBeNull();
    expect(document.querySelectorAll('.ehD-setting').length).toBe(1);

    control(panel, 'thread-count').value = '9';
    control(panel, 'timeout').value = '';
    control(panel, 'retry-count').value = '0';
    control(panel, 'compression-level').value = '99';
    control(panel, 'speed-detect').checked = true;
    control(panel, 'speed-expired').value = '10';
    control(panel, 'speed-min').value = '3';
    control(panel, 'number-images').checked = true;
    control(panel, 'number-separator').value = '|';
    control(panel, 'dir-name').value = 'my-dir';
    control(panel, 'file-name').value = 'my-file';
    control(panel, 'status-in-title').value = 'blur';
    control(panel, 'language').value = 'en';
    control(panel, 'theme').value = 'dark';
    control(panel, 'save-info').value = 'none';
    for (const box of groupBoxes(panel, 'save-info-list')) {
      box.checked = box.value === 'tags' || box.value === 'page-links';
    }
    control(panel, 'force-pause').checked = true;
    control(panel, 'original-download-domain').value = 'e-hentai.org';
    control(panel, 'checksum').checked = false;
    control(panel, 'patch-tm-serialized-gm-xhr').checked = true;

    panel.querySelector('button[data-action="save"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0][0];
    expect(saved['thread-count']).toBe(9);
    expect(saved['timeout']).toBe(300);
    expect(saved['retry-count']).toBe(1);
    expect(saved['compression-level']).toBe(9);
    expect(saved['speed-detect']).toBe(true);
    expect(saved['speed-expired']).toBe(10);
    expect(saved['speed-min']).toBe(3);
    expect(saved['number-images']).toBe(true);
    expect(saved['number-separator']).toBe('|');
    expect(saved['dir-name']).toBe('my-dir');
    expect(saved['file-name']).toBe('my-file');
    expect(saved['status-in-title']).toBe('blur');
    expect(saved['language']).toBe('en');
    expect(saved['theme']).toBe('dark');
    expect(saved['save-info']).toBe('none');
    expect(saved['save-info-list']).toEqual(['tags', 'page-links']);
    expect(saved['force-pause']).toBe(true);
    expect(saved['original-download-domain']).toBe('e-hentai.org');
    expect(saved['checksum']).toBe(false);
    expect(saved['patch-tm-serialized-gm-xhr']).toBe(true);
    expect(saved['auto-download-cancel']).toBe(true);
    expect(saved.__version).toBe(1);
    expect(getLanguage()).toBe('en');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.ehD-setting')).toBeNull();
  });

  it('cancels without saving or switching language', () => {
    const { panel, onSave, onClose } = open();
    control(panel, 'thread-count').value = '9';
    control(panel, 'language').value = 'en';
    panel.querySelector('button[data-action="cancel"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(getLanguage()).toBe('zh-CN');
    expect(document.querySelector('.ehD-setting')).toBeNull();
  });

  it('ignores duplicate open requests', () => {
    const first = open();
    const second = open();
    expect(second.panel).toBeNull();
    expect(document.querySelectorAll('.ehD-setting').length).toBe(1);
    expect(first.panel).not.toBeNull();
  });

  it('switches tabs on click and focusin', () => {
    const { panel } = open();
    const advancedTab = panel.querySelector('li[data-target-setting="advanced"]');
    advancedTab.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(panel.getAttribute('data-active-setting')).toBe('advanced');
    expect(advancedTab.getAttribute('aria-selected')).toBe('true');

    const basicContent = panel.querySelector('.ehD-setting-content[data-setting-page="basic"]');
    basicContent.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(panel.getAttribute('data-active-setting')).toBe('basic');
    expect(panel.querySelector('li[data-target-setting="basic"]').getAttribute('aria-selected')).toBe('true');
    expect(panel.scrollLeft).toBe(0);
  });

  it('closes without saving from the header close button and Escape', () => {
    const first = open();
    first.panel.querySelector('.ehD-setting-close').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(first.onSave).not.toHaveBeenCalled();
    expect(first.onClose).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.ehD-setting')).toBeNull();

    const second = open();
    second.panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(second.onSave).not.toHaveBeenCalled();
    expect(second.onClose).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.ehD-setting')).toBeNull();
  });
});
