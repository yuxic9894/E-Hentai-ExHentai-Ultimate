import { describe, it, expect } from 'vitest';
import {
  SETTINGS_SCHEMA,
  THEME_OPTIONS,
  LANGUAGE_OPTIONS,
  TEMPLATE_KEYS,
  getSchemaEntry,
  metaSummary,
  renderMetaMenu,
  renderSettingsTab,
  fillSettingsPanel,
  readSettingsPanel,
} from '../src/ui/panel-settings.js';
import { DEFAULT_SETTINGS } from '../src/core/constants.js';
import { normalizeSetting } from '../src/core/settings.js';
import { t, setLanguage } from '../src/i18n/index.js';

function renderTab(ctx = {}) {
  const panel = document.createElement('div');
  const full = {
    settingsTab: 'basic',
    notesOpen: false,
    settingsDraft: normalizeSetting({}),
    isFileSystemAccessSupported: true,
    favoriteAvailable: false,
    favoriteCategories: null,
    ...ctx,
  };
  panel.innerHTML = renderSettingsTab(full) + renderMetaMenu(full, { left: 12, top: 34, placement: 'bottom' });
  return panel;
}

function control(panel, key) {
  return panel.querySelector(`[data-setting="${key}"]`);
}

describe('v2 settings schema', () => {
  it('contains only the KEEP keys grouped into viewer, basic and advanced rows', () => {
    expect(SETTINGS_SCHEMA.map((entry) => entry.key)).toEqual([
      'gallery-title',
      'viewer-image',
      'viewer-reading',
      'viewer-zoom',
      'viewer-batch',
      'panel-expand-zoom',
      'download-image',
      'convert-image',
      'thread-count',
      'timeout',
      'speed-detect',
      'retry-count',
      'number-images',
      'dir-name',
      'file-name',
      'auto-favorite',
      'favorite-category',
      'save-meta',
      'store-in-fs',
      'compression-level',
    ]);
    expect(SETTINGS_SCHEMA.filter((entry) => entry.group === 'viewer').map((entry) => entry.key)).toEqual(['gallery-title', 'viewer-image', 'viewer-reading', 'viewer-zoom', 'viewer-batch']);
    expect(SETTINGS_SCHEMA.filter((entry) => entry.group === 'basic').map((entry) => entry.key)).toEqual(['panel-expand-zoom', 'download-image', 'convert-image', 'thread-count', 'timeout', 'speed-detect', 'retry-count', 'number-images', 'dir-name', 'file-name']);
    expect(SETTINGS_SCHEMA.filter((entry) => entry.group === 'advanced').map((entry) => entry.key)).toEqual(['auto-favorite', 'favorite-category', 'save-meta', 'store-in-fs', 'compression-level']);
    expect(getSchemaEntry('compression-level').notes).toBe(true);
    expect(getSchemaEntry('auto-favorite').type).toBe('checkbox');
    expect(getSchemaEntry('auto-favorite').default).toBe(false);
    expect(getSchemaEntry('auto-favorite').disabledTitleKey).toBe('s.auto-favorite.unavailable');
    expect(getSchemaEntry('favorite-category').type).toBe('select');
    expect(getSchemaEntry('favorite-category').default).toBe(0);
    expect(getSchemaEntry('favorite-category').disabledTitleKey).toBe('s.auto-favorite.unavailable');
    const saveMeta = getSchemaEntry('save-meta');
    expect(saveMeta.type).toBe('multi-select');
    expect(saveMeta.group).toBe('advanced');
    expect(saveMeta.default).toBe(false);
    expect(saveMeta.options.map((option) => option[0])).toEqual(['meta-txt', 'meta-json', 'meta-comment']);
    for (const option of saveMeta.options) {
      expect(DEFAULT_SETTINGS, option[0]).toHaveProperty(option[0]);
      expect(getSchemaEntry(option[0]), option[0]).toBeNull();
    }
    expect(getSchemaEntry('viewer-image').default).toBe('resample');
    expect(getSchemaEntry('viewer-image').options.map((option) => option[0])).toEqual(['resample', 'full']);
    expect(getSchemaEntry('viewer-reading').default).toBe('single');
    expect(getSchemaEntry('viewer-zoom').default).toBe(true);
    expect(getSchemaEntry('gallery-title').default).toBe('default');
    expect(getSchemaEntry('gallery-title').action).toBe('set-gallery-title');
    expect(getSchemaEntry('gallery-title').options.map((option) => option[0])).toEqual(['default', 'japanese']);
    expect(getSchemaEntry('panel-expand-zoom').type).toBe('segment');
    expect(getSchemaEntry('panel-expand-zoom').default).toBe('1.25');
    expect(getSchemaEntry('panel-expand-zoom').action).toBe('set-panel-expand-zoom');
    expect(getSchemaEntry('panel-expand-zoom').options.map((option) => option[0])).toEqual(['1.25', '1.5']);
    expect(getSchemaEntry('download-image').default).toBe('resample');
    expect(getSchemaEntry('convert-image').default).toBe('none');
    expect(getSchemaEntry('convert-image').action).toBe('set-convert-image');
    expect(getSchemaEntry('convert-image').options.map((option) => option[0])).toEqual(['none', 'jpeg', 'png']);
    expect(getSchemaEntry('convert-image').row).toBe(getSchemaEntry('download-image').row);
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      if (key === 'theme' || key === 'language' || key === 'panel-dock') continue;
      if (key === 'speed-expired' || key === 'speed-min' || key === 'number-separator') continue;
      if (key === 'meta-txt' || key === 'meta-json' || key === 'meta-comment') continue;
      expect(getSchemaEntry(key), key).not.toBeNull();
    }
    expect(THEME_OPTIONS).toEqual(['auto', 'light', 'dark']);
    expect(LANGUAGE_OPTIONS.map((option) => option[0])).toEqual(['auto', 'zh-CN', 'en', 'ja', 'ko']);
    expect(TEMPLATE_KEYS).toEqual(['gid', 'token', 'title', 'subtitle', 'category', 'uploader']);
  });

  it('defaults dir-name and file-name templates to {subtitle} ', () => {
    expect(getSchemaEntry('dir-name').default).toBe('{subtitle} ');
    expect(getSchemaEntry('file-name').default).toBe('{subtitle} ');
    expect(getSchemaEntry('dir-name').placeholder).toBe('{gid}_{token}');
    expect(getSchemaEntry('file-name').placeholder).toBe('{title}');
    const rawPanel = renderTab({ settingsDraft: {} });
    expect(control(rawPanel, 'dir-name').value).toBe('{subtitle} ');
    expect(control(rawPanel, 'file-name').value).toBe('{subtitle} ');
    const clearedPanel = renderTab({ settingsDraft: normalizeSetting({ 'dir-name': '', 'file-name': '' }) });
    expect(control(clearedPanel, 'dir-name').value).toBe('');
    expect(control(clearedPanel, 'file-name').value).toBe('');
  });
});

describe('renderSettingsTab', () => {
  it('renders theme and language segments plus basic rows, with 基础 / 浏览 / 高级 / 日志 subtabs', () => {
    const panel = renderTab();
    const subtabs = Array.from(panel.querySelectorAll('.ehD-subtab'));
    expect(subtabs.map((el) => el.dataset.subtab)).toEqual(['basic', 'viewer', 'advanced', 'log']);
    expect(subtabs.map((el) => el.textContent)).toEqual(['基础', '浏览', '高级', '日志']);
    expect(subtabs.map((el) => el.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false', 'false']);
    expect(panel.querySelector('[data-action="set-theme"][data-value="auto"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-lang"][data-value="auto"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-lang"][data-value="zh-CN"]').getAttribute('aria-checked')).toBe('false');
    expect(panel.querySelector('[data-action="set-gallery-title"]')).toBeNull();
    expect(panel.querySelector('[data-action="set-panel-expand-zoom"][data-value="1.25"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-panel-expand-zoom"][data-value="1.5"]').getAttribute('aria-checked')).toBe('false');
    expect(panel.querySelector('[data-action="set-download-image"][data-value="resample"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-download-image"][data-value="original"]').getAttribute('aria-checked')).toBe('false');
    expect(panel.querySelector('[data-action="set-convert-image"][data-value="none"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-convert-image"][data-value="jpeg"]').getAttribute('aria-checked')).toBe('false');
    expect(panel.querySelector('[data-action="set-convert-image"][data-value="png"]').getAttribute('aria-checked')).toBe('false');
    for (const key of ['thread-count', 'timeout', 'speed-detect', 'speed-expired', 'speed-min', 'retry-count', 'number-images', 'number-separator', 'dir-name', 'file-name']) {
      expect(control(panel, key), key).not.toBeNull();
    }
    for (const key of ['viewer-image', 'viewer-reading', 'viewer-zoom', 'viewer-batch']) {
      expect(panel.querySelector(`[data-setting="${key}"]`), key).toBeNull();
    }
    expect(panel.querySelector('[data-action="set-viewer-image"]')).toBeNull();
    expect(panel.querySelector('[data-action="set-gallery-title"]')).toBeNull();
    expect(panel.querySelector('[data-action="set-viewer-reading"]')).toBeNull();
    expect(panel.querySelector('[data-action="set-panel-expand-zoom"]')).not.toBeNull();
    expect(control(panel, 'thread-count').getAttribute('min')).toBe('1');
    expect(control(panel, 'thread-count').value).toBe('5');
    expect(control(panel, 'dir-name').value).toBe('{subtitle} ');
    expect(control(panel, 'file-name').value).toBe('{subtitle} ');
    expect(control(panel, 'compression-level')).toBeNull();
  });

  it('renders the 浏览 subtab with the moved and new viewer settings', () => {
    setLanguage('zh-CN');
    const panel = renderTab({ settingsTab: 'viewer' });
    expect(Array.from(panel.querySelectorAll('.ehD-subtab')).map((el) => el.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false', 'false']);
    const viewerKeys = Array.from(panel.querySelectorAll('.ehD-settings-body > .ehD-setting-row')).map((row) => {
      const first = row.querySelector('.ehD-setting-label, [data-setting]');
      return first ? first.textContent.trim() : '';
    });
    expect(viewerKeys.slice(0, 2)).toEqual(['图库显示名称', '图片浏览']);
    const galleryTitleRow = panel.querySelector('[data-action="set-gallery-title"]').closest('.ehD-setting-row');
    const viewerImageRow = panel.querySelector('[data-action="set-viewer-image"]').closest('.ehD-setting-row');
    expect(galleryTitleRow.nextElementSibling).toBe(viewerImageRow);
    expect(panel.querySelector('[data-action="set-viewer-image"][data-value="sprite"]')).toBeNull();
    expect(panel.querySelector('[data-action="set-viewer-image"][data-value="resample"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-viewer-image"][data-value="full"]').getAttribute('aria-checked')).toBe('false');
    expect(Array.from(panel.querySelectorAll('[data-action="set-viewer-image"]')).map((el) => el.dataset.value)).toEqual(['resample', 'full']);
    expect(panel.querySelector('[data-action="set-viewer-reading"][data-value="single"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-viewer-reading"][data-value="continuous"]').getAttribute('aria-checked')).toBe('false');
    const zoomRow = control(panel, 'viewer-zoom').closest('.ehD-setting-row');
    expect(zoomRow.textContent).toContain('启用图片缩放');
    expect(zoomRow.textContent).toContain('100% ↔ 150%');
    expect(zoomRow.textContent).toContain('双击');
    expect(zoomRow.textContent).toContain('滚轮');
    expect(zoomRow.textContent).not.toContain('缩放按钮');
    expect(control(panel, 'viewer-zoom').checked).toBe(true);
    const readingRow = panel.querySelector('[data-action="set-viewer-reading"]').closest('.ehD-setting-row');
    expect(readingRow.textContent).toContain('阅读模式');
    expect(readingRow.querySelector('[data-value="single"]').textContent).toBe('单页模式');
    expect(readingRow.querySelector('[data-value="continuous"]').textContent).toBe('连续模式');
    expect(control(panel, 'viewer-batch').getAttribute('min')).toBe('1');
    expect(control(panel, 'viewer-batch').getAttribute('max')).toBe('10');
    expect(control(panel, 'viewer-batch').value).toBe('5');
    expect(control(panel, 'thread-count')).toBeNull();
    expect(control(panel, 'dir-name')).toBeNull();
    expect(panel.querySelector('[data-action="set-theme"]')).toBeNull();
    expect(panel.querySelector('[data-action="set-panel-expand-zoom"]')).toBeNull();
    setLanguage('en');
    const enPanel = renderTab({ settingsTab: 'viewer' });
    expect(Array.from(enPanel.querySelectorAll('.ehD-subtab')).map((el) => el.textContent)).toEqual(['Basic', 'Browse', 'Advanced', 'Log']);
    expect(enPanel.querySelector('[data-action="set-viewer-reading"]').closest('.ehD-setting-row').textContent).toContain('Reading mode');
    expect(enPanel.querySelector('[data-action="set-viewer-reading"][data-value="single"]').textContent).toBe('Single Page');
    expect(enPanel.querySelector('[data-action="set-viewer-reading"][data-value="continuous"]').textContent).toBe('Continuous');
    expect(control(enPanel, 'viewer-zoom').closest('.ehD-setting-row').textContent).toContain('Enable image zoom');
    expect(control(enPanel, 'viewer-zoom').closest('.ehD-setting-row').textContent).toContain('wheel');
    expect(control(enPanel, 'viewer-zoom').closest('.ehD-setting-row').textContent).toContain('double-click');
    setLanguage('zh-CN');
  });

  it('renders gallery display name as an independent segment with default and japanese options', () => {
    const expected = {
      'zh-CN': { label: '图库显示名称', options: ['默认标题', '日文标题'] },
      en: { label: 'Gallery display name', options: ['Default title', 'Japanese title'] },
      ja: { label: 'ギャラリー表示名', options: ['デフォルトタイトル', '日本語タイトル'] },
      ko: { label: '갤러리 표시 이름', options: ['기본 제목', '일본어 제목'] },
    };
    for (const [lang, labels] of Object.entries(expected)) {
      setLanguage(lang);
      const panel = renderTab({ settingsTab: 'viewer' });
      const row = panel.querySelector('[data-action="set-gallery-title"]').closest('.ehD-setting-row');
      expect(row.textContent, lang).toContain(labels.label);
      const buttons = Array.from(panel.querySelectorAll('[data-action="set-gallery-title"]'));
      expect(buttons.map((el) => el.dataset.value), lang).toEqual(['default', 'japanese']);
      expect(buttons.map((el) => el.textContent), lang).toEqual(labels.options);
      expect(buttons[0].getAttribute('aria-checked'), lang).toBe('true');
      expect(buttons[1].getAttribute('aria-checked'), lang).toBe('false');
      const basicPanel = renderTab();
      expect(basicPanel.querySelector('[data-action="set-gallery-title"]'), lang).toBeNull();
      expect(basicPanel.querySelectorAll('[data-action="set-lang"]').length, lang).toBe(5);
      expect(basicPanel.querySelector('[data-action="set-lang"][data-value="ja"]').textContent, lang).toBe('日本語');
    }
    setLanguage('zh-CN');
    const japanesePanel = renderTab({ settingsTab: 'viewer', settingsDraft: normalizeSetting({ 'gallery-title': 'japanese' }) });
    expect(japanesePanel.querySelector('[data-action="set-gallery-title"][data-value="japanese"]').getAttribute('aria-checked')).toBe('true');
    expect(japanesePanel.querySelector('[data-action="set-gallery-title"][data-value="default"]').getAttribute('aria-checked')).toBe('false');
    const basicDraft = renderTab({ settingsDraft: normalizeSetting({ 'gallery-title': 'japanese' }) });
    expect(basicDraft.querySelector('[data-action="set-lang"][data-value="auto"]').getAttribute('aria-checked')).toBe('true');
    expect(basicDraft.querySelector('[data-action="set-gallery-title"]')).toBeNull();
  });

  it('renders theme + language and download-image + convert-image in shared side-by-side rows', () => {
    setLanguage('zh-CN');
    const panel = renderTab();
    const rows = Array.from(panel.querySelectorAll('.ehD-settings-body > .ehD-setting-row'));
    const themeRow = panel.querySelector('[data-action="set-theme"]').closest('.ehD-setting-row');
    const langRow = panel.querySelector('[data-action="set-lang"]').closest('.ehD-setting-row');
    expect(themeRow).toBe(langRow);
    expect(themeRow.classList.contains('ehD-setting-row--pair')).toBe(true);
    expect(Array.from(themeRow.querySelectorAll('.ehD-setting-field')).map((el) => el.querySelector('.ehD-setting-label').textContent)).toEqual(['界面主题', '界面语言']);
    const downloadRow = panel.querySelector('[data-action="set-download-image"]').closest('.ehD-setting-row');
    const convertRow = panel.querySelector('[data-action="set-convert-image"]').closest('.ehD-setting-row');
    expect(downloadRow).toBe(convertRow);
    expect(downloadRow.classList.contains('ehD-setting-row--pair')).toBe(true);
    expect(Array.from(downloadRow.querySelectorAll('.ehD-setting-field')).map((el) => el.querySelector('.ehD-setting-label').textContent)).toEqual(['下载图片', '图片格式转换']);
    expect(Array.from(downloadRow.querySelectorAll('[data-action="set-convert-image"]')).map((el) => [el.dataset.value, el.textContent])).toEqual([
      ['none', '不转换'],
      ['jpeg', 'JPEG'],
      ['png', 'PNG'],
    ]);
    const expandRow = panel.querySelector('[data-action="set-panel-expand-zoom"]').closest('.ehD-setting-row');
    expect(rows.indexOf(themeRow) + 1).toBe(rows.indexOf(expandRow));
    expect(rows.indexOf(expandRow) + 1).toBe(rows.indexOf(downloadRow));
    expect(expandRow.classList.contains('ehD-setting-row--stack')).toBe(true);
    const threadRow = control(panel, 'thread-count').closest('.ehD-setting-row');
    expect(threadRow.classList.contains('ehD-setting-row--pair')).toBe(false);
    expect(panel.querySelectorAll('.ehD-setting-row--pair').length).toBe(2);
    setLanguage('en');
    const enPanel = renderTab();
    const enDownloadRow = enPanel.querySelector('[data-action="set-download-image"]').closest('.ehD-setting-row');
    expect(enDownloadRow).toBe(enPanel.querySelector('[data-action="set-convert-image"]').closest('.ehD-setting-row'));
    expect(enDownloadRow.querySelector('[data-action="set-convert-image"]').closest('.ehD-setting-field').querySelector('.ehD-setting-label').textContent).toBe('Image format conversion');
    expect(Array.from(enDownloadRow.querySelectorAll('[data-action="set-convert-image"]')).map((el) => [el.dataset.value, el.textContent])).toEqual([
      ['none', 'None'],
      ['jpeg', 'JPEG'],
      ['png', 'PNG'],
    ]);
    setLanguage('ja');
    const jaRow = renderTab().querySelector('[data-action="set-convert-image"]').closest('.ehD-setting-row');
    expect(jaRow.querySelector('[data-action="set-convert-image"]').closest('.ehD-setting-field').querySelector('.ehD-setting-label').textContent).toBe('画像形式の変換');
    expect(Array.from(jaRow.querySelectorAll('[data-action="set-convert-image"]')).map((el) => el.textContent)).toEqual(['変換なし', 'JPEG', 'PNG']);
    setLanguage('ko');
    const koRow = renderTab().querySelector('[data-action="set-convert-image"]').closest('.ehD-setting-row');
    expect(koRow.querySelector('[data-action="set-convert-image"]').closest('.ehD-setting-field').querySelector('.ehD-setting-label').textContent).toBe('이미지 형식 변환');
    expect(Array.from(koRow.querySelectorAll('[data-action="set-convert-image"]')).map((el) => el.textContent)).toEqual(['변환 안 함', 'JPEG', 'PNG']);
    setLanguage('zh-CN');
  });

  it('renders the language segment with a localized auto label and native language names', () => {
    const expected = {
      'zh-CN': ['自动', '简中', 'English', '日本語', '한국어'],
      en: ['Auto', '简中', 'English', '日本語', '한국어'],
      ja: ['自動', '简中', 'English', '日本語', '한국어'],
      ko: ['자동', '简中', 'English', '日本語', '한국어'],
    };
    for (const [lang, labels] of Object.entries(expected)) {
      setLanguage(lang);
      const panel = renderTab();
      const buttons = Array.from(panel.querySelectorAll('[data-action="set-lang"]'));
      expect(buttons.map((el) => el.dataset.value), lang).toEqual(['auto', 'zh-CN', 'en', 'ja', 'ko']);
      expect(buttons.map((el) => el.textContent), lang).toEqual(labels);
      expect(buttons[0].getAttribute('aria-checked'), lang).toBe('true');
    }
    setLanguage('zh-CN');
  });

  it('renders the viewer image source segment with zh-CN and en labels in the viewer subtab', () => {
    setLanguage('zh-CN');
    const panel = renderTab({ settingsTab: 'viewer' });
    const row = panel.querySelector('[data-action="set-viewer-image"]').closest('.ehD-setting-row');
    expect(row.textContent).toContain('图片浏览');
    expect(row.querySelector('[data-value="sprite"]')).toBeNull();
    expect(row.querySelector('[data-value="resample"]').textContent).toBe('1280x 缩放图');
    expect(row.querySelector('[data-value="full"]').textContent).toBe('原图');
    const batchRow = control(panel, 'viewer-batch').closest('.ehD-setting-row');
    expect(batchRow.textContent).toContain('浏览前后各预加载');
    expect(batchRow.textContent).toContain('1–10');
    expect(Array.from(row.querySelectorAll('[data-action="set-viewer-image"]')).map((el) => el.dataset.value)).toEqual(['resample', 'full']);
    const basicPanel = renderTab();
    const downloadRow = basicPanel.querySelector('[data-action="set-download-image"]').closest('.ehD-setting-row');
    expect(downloadRow.textContent).toContain('下载图片');
    expect(downloadRow.querySelector('[data-value="original"]').textContent).toBe('原图');
    expect(downloadRow.querySelector('[data-value="resample"]').textContent).toBe('1280x 缩放图');
    expect(Array.from(downloadRow.querySelectorAll('[data-action="set-download-image"]')).map((el) => el.dataset.value)).toEqual(['resample', 'original']);
    setLanguage('en');
    const enPanel = renderTab({ settingsTab: 'viewer' });
    const enRow = enPanel.querySelector('[data-action="set-viewer-image"]').closest('.ehD-setting-row');
    expect(enRow.textContent).toContain('Image browsing');
    expect(enRow.querySelector('[data-value="sprite"]')).toBeNull();
    expect(enRow.querySelector('[data-value="resample"]').textContent).toBe('1280x resized image');
    expect(enRow.querySelector('[data-value="full"]').textContent).toBe('Original image');
    const enBatchRow = control(enPanel, 'viewer-batch').closest('.ehD-setting-row');
    expect(enBatchRow.textContent).toContain('Prefetch');
    expect(enBatchRow.textContent).toContain('1–10');
    const enBasicPanel = renderTab();
    const enDownloadRow = enBasicPanel.querySelector('[data-action="set-download-image"]').closest('.ehD-setting-row');
    expect(enDownloadRow.textContent).toContain('Download image');
    expect(enDownloadRow.querySelector('[data-value="original"]').textContent).toBe('Original image');
    expect(enDownloadRow.querySelector('[data-value="resample"]').textContent).toBe('1280x resized image');
    expect(Array.from(enDownloadRow.querySelectorAll('[data-action="set-download-image"]')).map((el) => el.dataset.value)).toEqual(['resample', 'original']);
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
    expect(text).not.toContain('{tag}');
    expect(text).toContain('{category}');
    expect(text).toContain('{uploader}');
    expect(text).toContain('画廊 GID');
    expect(text).toContain('画廊 token');
    expect(text).toContain('画廊标题');
    expect(text).toContain('画廊副标题');
    expect(text).toContain('画廊分类');
    expect(text).toContain('上传者');
    expect(text).toContain('画廊分类 (输出大写，如 DOUJINSHI)');
    for (const token of tokens) {
      expect(token.getAttribute('title')).toBeTruthy();
      expect(token.getAttribute('title')).not.toContain('settings.');
      expect(token.getAttribute('title')).not.toContain('{tag}');
    }
    const category = Array.from(tokens).find((token) => token.textContent.includes('画廊分类'));
    expect(category.getAttribute('title')).toContain('Doujinshi、Manga、Non-H');
    expect(category.getAttribute('title')).toBe('画廊分类名称，例如 Doujinshi、Manga、Non-H，输出为大写。');
    const tokenChip = Array.from(tokens).find((token) => token.textContent.includes('{token}'));
    expect(tokenChip.getAttribute('title')).toBe('画廊 token，可在地址栏找到，例如：exhentai.org/g/[GID]/[Token]/');
  });

  it('renders advanced rows, builtin note and notes disclosure', () => {
    const panel = renderTab({ settingsTab: 'advanced', notesOpen: true });
    expect(control(panel, 'auto-favorite')).not.toBeNull();
    expect(control(panel, 'favorite-category')).not.toBeNull();
    expect(control(panel, 'compression-level')).not.toBeNull();
    expect(control(panel, 'compression-level').getAttribute('max')).toBe('9');
    expect(control(panel, 'store-in-fs')).not.toBeNull();
    const metaTrigger = panel.querySelector('[data-action="toggle-meta-menu"]');
    expect(metaTrigger).not.toBeNull();
    expect(metaTrigger.getAttribute('aria-expanded')).toBe('false');
    expect(metaTrigger.querySelector('.ehD-multi-summary').textContent).toBe('未选择');
    expect(metaTrigger.closest('.ehD-setting-row').textContent).toContain('保存漫画信息');
    for (const key of ['meta-txt', 'meta-json', 'meta-comment']) {
      expect(control(panel, key), key).toBeNull();
    }
    expect(panel.querySelector('.ehD-meta-menu')).toBeNull();
    const rows = Array.from(panel.querySelectorAll('.ehD-settings-body > .ehD-setting-row'));
    const rowKeys = rows.map((row) => {
      if (row.querySelector('[data-action="toggle-meta-menu"]')) return 'save-meta';
      const field = row.querySelector('[data-setting]');
      return field ? field.dataset.setting : null;
    });
    expect(rowKeys).toEqual(['auto-favorite', 'save-meta', 'store-in-fs', 'compression-level']);
    expect(Array.from(panel.querySelectorAll('.ehD-settings-body [data-setting]')).map((field) => field.dataset.setting)).toEqual(['auto-favorite', 'favorite-category', 'store-in-fs', 'compression-level']);
    const compressionRow = control(panel, 'compression-level').closest('.ehD-setting-row');
    const notesTrigger = panel.querySelector('[data-action="toggle-notes"]');
    expect(notesTrigger).not.toBeNull();
    expect(notesTrigger.closest('.ehD-setting-row')).toBe(compressionRow);
    expect(notesTrigger.closest('.ehD-setting-row-head')).not.toBeNull();
    expect(compressionRow.querySelector('.ehD-setting-row-head').lastElementChild).toBe(notesTrigger);
    expect(notesTrigger.getAttribute('aria-expanded')).toBe('true');
    expect(panel.querySelector('.ehD-disclosure')).toBeNull();
    const notesBody = panel.querySelector('.ehD-notes-body');
    expect(notesBody.closest('.ehD-setting-row')).toBe(compressionRow);
    expect(notesBody.hasAttribute('hidden')).toBe(false);
    const bodyChildren = Array.from(panel.querySelector('.ehD-settings-body').children);
    expect(bodyChildren[0]).toBe(control(panel, 'auto-favorite').closest('.ehD-setting-row'));
    expect(bodyChildren[1]).toBe(metaTrigger.closest('.ehD-setting-row'));
    expect(bodyChildren[2]).toBe(control(panel, 'store-in-fs').closest('.ehD-setting-row'));
    expect(bodyChildren[3]).toBe(compressionRow);
    expect(bodyChildren[4].className).toBe('ehD-inline-note');
    expect(bodyChildren[5].className).toBe('ehD-settings-feedback');
    expect(bodyChildren[4].textContent).toContain(t('settings.builtin.title'));
    expect(bodyChildren[4].textContent).toContain(t('settings.builtin.list'));
    expect(bodyChildren[4].textContent).toContain('图片 SHA-1 校验 (对比 URL 里的校验值，可发现 H@H 传坏的图)');
    expect(bodyChildren[4].textContent).not.toContain('校验和校验');
    expect(panel.textContent).toContain(t('n.compression'));
    expect(panel.textContent).toContain(t('n.storeInFs'));
    expect(panel.querySelector('.ehD-log')).toBeNull();
    expect(panel.querySelector('[data-action="toggle-log"]')).toBeNull();
    const feedback = panel.querySelector('[data-action="feedback"]');
    expect(feedback).not.toBeNull();
    expect(feedback.textContent).toContain(t('settings.feedback'));
    expect(feedback.querySelector('svg')).not.toBeNull();
    expect(panel.lastElementChild.contains(feedback)).toBe(true);
    expect(control(panel, 'thread-count')).toBeNull();
  });

  it('renders the save-meta multi-select dropdown with summaries and a portal menu', () => {
    setLanguage('zh-CN');
    const cases = [
      [{}, '未选择'],
      [{ 'meta-txt': true }, 'txt'],
      [{ 'meta-json': true }, 'json'],
      [{ 'meta-comment': true }, '注释'],
      [{ 'meta-txt': true, 'meta-json': true }, 'txt / json'],
      [{ 'meta-txt': true, 'meta-comment': true }, 'txt / 注释'],
      [{ 'meta-json': true, 'meta-comment': true }, 'json / 注释'],
      [{ 'meta-txt': true, 'meta-json': true, 'meta-comment': true }, '全部'],
    ];
    for (const [patch, summary] of cases) {
      const panel = renderTab({ settingsTab: 'advanced', settingsDraft: normalizeSetting(patch) });
      const trigger = panel.querySelector('[data-action="toggle-meta-menu"]');
      expect(trigger, JSON.stringify(patch)).not.toBeNull();
      expect(trigger.querySelector('.ehD-multi-summary').textContent, JSON.stringify(patch)).toBe(summary);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(trigger.getAttribute('aria-haspopup')).toBe('true');
      expect(trigger.getAttribute('aria-controls')).toBe('ehd-meta-menu');
      expect(trigger.getAttribute('aria-label')).toBe('保存漫画信息：' + summary);
      expect(panel.querySelector('.ehD-meta-menu')).toBeNull();
      const metaRow = trigger.closest('.ehD-setting-row');
      expect(metaRow.children[0].className, JSON.stringify(patch)).toBe('ehD-setting-label');
      expect(metaRow.children[0].textContent).toBe('保存漫画信息');
      expect(metaRow.children[1]).toBe(trigger);
      const rows = Array.from(panel.querySelectorAll('.ehD-settings-body > .ehD-setting-row'));
      expect(rows.indexOf(metaRow), JSON.stringify(patch)).toBe(rows.indexOf(control(panel, 'auto-favorite').closest('.ehD-setting-row')) + 1);
      expect(rows.indexOf(metaRow)).toBeLessThan(rows.indexOf(control(panel, 'compression-level').closest('.ehD-setting-row')));
    }
    expect(metaSummary(getSchemaEntry('save-meta'), normalizeSetting({ 'meta-txt': true, 'meta-json': true }))).toBe('txt / json');
    const open = renderTab({ settingsTab: 'advanced', metaMenuOpen: true, settingsDraft: normalizeSetting({ 'meta-txt': true }) });
    const trigger = open.querySelector('[data-action="toggle-meta-menu"]');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const menu = open.querySelector('.ehD-meta-menu');
    expect(menu).not.toBeNull();
    expect(menu.getAttribute('role')).toBe('group');
    expect(menu.getAttribute('aria-label')).toBe('保存漫画信息');
    expect(menu.getAttribute('data-placement')).toBe('bottom');
    expect(menu.style.left).toBe('12px');
    expect(menu.style.top).toBe('34px');
    const options = Array.from(menu.querySelectorAll('input[type="checkbox"]'));
    expect(options.map((input) => input.dataset.setting)).toEqual(['meta-txt', 'meta-json', 'meta-comment']);
    expect(options.map((input) => input.checked)).toEqual([true, false, false]);
    expect(Array.from(menu.querySelectorAll('.ehD-meta-option span')).map((el) => el.textContent)).toEqual([
      'txt 格式 (info.txt)',
      'json 格式 (info.json)',
      '压缩包注释',
    ]);
    expect(menu.parentElement).toBe(open);
    expect(open.querySelector('.ehD-settings-body').contains(menu)).toBe(false);
    setLanguage('zh-CN');
  });

  it('renders no (1)/(2) footnote markers in the advanced tab and keeps both notes paragraphs', () => {
    setLanguage('zh-CN');
    const panel = renderTab({ settingsTab: 'advanced', notesOpen: true });
    expect(panel.querySelectorAll('sup').length).toBe(0);
    expect(panel.textContent).not.toContain('(1)');
    expect(panel.textContent).not.toContain('(2)');
    const notes = panel.querySelector('.ehD-notes-body');
    expect(notes.hasAttribute('hidden')).toBe(false);
    const paragraphs = Array.from(notes.querySelectorAll('p')).map((p) => p.textContent);
    expect(paragraphs).toEqual([t('n.compression'), t('n.storeInFs')]);
    expect(paragraphs[0].startsWith('(1)')).toBe(false);
    expect(paragraphs[1].startsWith('(2)')).toBe(false);
    expect(paragraphs[0]).toContain('更高的压缩级别');
    expect(paragraphs[1]).toContain('需要 Chrome / Edge');
    setLanguage('en');
    const enPanel = renderTab({ settingsTab: 'advanced', notesOpen: true });
    expect(enPanel.querySelectorAll('sup').length).toBe(0);
    expect(enPanel.textContent).not.toContain('(1)');
    expect(enPanel.textContent).not.toContain('(2)');
    const enParagraphs = Array.from(enPanel.querySelectorAll('.ehD-notes-body p')).map((p) => p.textContent);
    expect(enParagraphs).toEqual([t('n.compression'), t('n.storeInFs')]);
    expect(enParagraphs[0]).toContain('Higher compression level');
    expect(enParagraphs[1]).toContain('Requires Chrome / Edge');
    setLanguage('zh-CN');
  });

  it('marks store-in-fs as disabled when File System Access is unsupported', () => {
    const panel = renderTab({ settingsTab: 'advanced', isFileSystemAccessSupported: false });
    const row = control(panel, 'store-in-fs').closest('.ehD-setting-row');
    expect(row.className).toContain('ehD-setting-row--disabled');
    expect(row.getAttribute('title')).toBe(t('s.store-in-fs.unsupported'));
    expect(control(panel, 'store-in-fs').disabled).toBe(true);
  });

  it('renders auto-favorite and favorite-category at the top of advanced settings on the same row with custom category names', () => {
    setLanguage('zh-CN');
    const categories = ['Favorites 0', 'Action', 'RPG', 'Doujinshi & More', 'Favorites 4', 'Favorites 5', 'Favorites 6', 'Favorites 7', 'Favorites 8', 'To Read'];
    const panel = renderTab({ settingsTab: 'advanced', favoriteAvailable: true, favoriteCategories: categories });
    const rows = Array.from(panel.querySelectorAll('.ehD-settings-body > .ehD-setting-row'));
    const keys = rows.map((row) => {
      if (row.querySelector('[data-action="toggle-meta-menu"]')) return 'save-meta';
      const field = row.querySelector('[data-setting]');
      return field ? field.dataset.setting : null;
    }).filter(Boolean);
    expect(keys).toEqual(['auto-favorite', 'save-meta', 'store-in-fs', 'compression-level']);
    expect(Array.from(panel.querySelectorAll('.ehD-settings-body [data-setting]')).map((field) => field.dataset.setting)).toEqual(['auto-favorite', 'favorite-category', 'store-in-fs', 'compression-level']);
    const checkbox = control(panel, 'auto-favorite');
    const select = control(panel, 'favorite-category');
    const favoriteRow = checkbox.closest('.ehD-setting-row');
    expect(checkbox.type).toBe('checkbox');
    expect(checkbox.checked).toBe(false);
    expect(checkbox.disabled).toBe(false);
    expect(favoriteRow.className).toContain('ehD-setting-row--inline');
    expect(favoriteRow.className).not.toContain('ehD-setting-row--disabled');
    expect(favoriteRow.getAttribute('title')).toBeNull();
    expect(favoriteRow.textContent).toContain('下载完成后加入收藏夹');
    expect(favoriteRow.textContent).not.toContain('收藏夹分类');
    expect(favoriteRow.children.length).toBe(2);
    expect(favoriteRow.children[0].classList.contains('ehD-check-row')).toBe(true);
    expect(favoriteRow.children[1]).toBe(select);
    expect(select.closest('.ehD-setting-row')).toBe(favoriteRow);
    expect(select.tagName).toBe('SELECT');
    expect(select.disabled).toBe(false);
    expect(select.value).toBe('0');
    expect(select.getAttribute('aria-label')).toBe('收藏夹分类');
    expect(Array.from(select.options).map((option) => option.value)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
    expect(Array.from(select.options).map((option) => option.textContent)).toEqual(categories);
    const selectedPanel = renderTab({ settingsTab: 'advanced', favoriteAvailable: true, favoriteCategories: categories, settingsDraft: normalizeSetting({ 'favorite-category': 9 }) });
    expect(control(selectedPanel, 'favorite-category').value).toBe('9');
    const checkedPanel = renderTab({ settingsTab: 'advanced', favoriteAvailable: true, favoriteCategories: categories, settingsDraft: normalizeSetting({ 'auto-favorite': true }) });
    expect(control(checkedPanel, 'auto-favorite').checked).toBe(true);
  });

  it('disables auto-favorite and favorite-category with Favorites 0..9 fallback when categories are unavailable', () => {
    setLanguage('zh-CN');
    for (const favoriteCategories of [null, undefined, []]) {
      const panel = renderTab({ settingsTab: 'advanced', favoriteAvailable: false, favoriteCategories });
      const checkbox = control(panel, 'auto-favorite');
      const select = control(panel, 'favorite-category');
      const checkboxRow = checkbox.closest('.ehD-setting-row');
      const selectRow = select.closest('.ehD-setting-row');
      expect(checkboxRow).toBe(selectRow);
      expect(checkboxRow.className).toContain('ehD-setting-row--inline');
      expect(checkbox.disabled).toBe(true);
      expect(select.disabled).toBe(true);
      expect(checkboxRow.className).toContain('ehD-setting-row--disabled');
      expect(checkboxRow.getAttribute('title')).toBe(t('s.auto-favorite.unavailable'));
      expect(checkboxRow.textContent).not.toContain('收藏夹分类');
      expect(select.getAttribute('aria-label')).toBe('收藏夹分类');
      expect(Array.from(select.options).map((option) => option.textContent)).toEqual(['Favorites 0', 'Favorites 1', 'Favorites 2', 'Favorites 3', 'Favorites 4', 'Favorites 5', 'Favorites 6', 'Favorites 7', 'Favorites 8', 'Favorites 9']);
    }
    const availablePanel = renderTab({ settingsTab: 'advanced', favoriteAvailable: true, favoriteCategories: null });
    expect(control(availablePanel, 'auto-favorite').disabled).toBe(false);
    expect(control(availablePanel, 'favorite-category').disabled).toBe(false);
    expect(control(availablePanel, 'auto-favorite').closest('.ehD-setting-row')).toBe(control(availablePanel, 'favorite-category').closest('.ehD-setting-row'));
    expect(Array.from(control(availablePanel, 'favorite-category').options).map((option) => option.textContent)).toEqual(['Favorites 0', 'Favorites 1', 'Favorites 2', 'Favorites 3', 'Favorites 4', 'Favorites 5', 'Favorites 6', 'Favorites 7', 'Favorites 8', 'Favorites 9']);
  });

  it('labels the auto-favorite settings in all four languages', () => {
    const expected = {
      'zh-CN': { label: '下载完成后加入收藏夹', category: '收藏夹分类', unavailable: '未登录或无法读取收藏夹分类，暂不可用' },
      en: { label: 'Add to favorites after download completes', category: 'Favorite category', unavailable: 'Log in and load your favorite categories to use this' },
      ja: { label: 'ダウンロード完了後にお気に入りに追加', category: 'お気に入りカテゴリ', unavailable: 'ログインしてお気に入りカテゴリを取得すると利用できます' },
      ko: { label: '다운로드 완료 후 즐겨찾기에 추가', category: '즐겨찾기 카테고리', unavailable: '로그인하고 즐겨찾기 카테고리를 불러와야 사용할 수 있습니다' },
    };
    for (const [lang, labels] of Object.entries(expected)) {
      setLanguage(lang);
      const panel = renderTab({ settingsTab: 'advanced', favoriteAvailable: false });
      const row = control(panel, 'auto-favorite').closest('.ehD-setting-row');
      expect(row.textContent, lang).toContain(labels.label);
      expect(row.textContent, lang).not.toContain(labels.category);
      expect(control(panel, 'favorite-category').closest('.ehD-setting-row'), lang).toBe(row);
      expect(control(panel, 'favorite-category').getAttribute('aria-label'), lang).toBe(labels.category);
      expect(row.getAttribute('title'), lang).toBe(labels.unavailable);
    }
    setLanguage('zh-CN');
    const basicPanel = renderTab();
    expect(control(basicPanel, 'auto-favorite')).toBeNull();
    expect(control(basicPanel, 'favorite-category')).toBeNull();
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
    'gallery-title': 'japanese',
    'viewer-image': 'full',
    'viewer-reading': 'continuous',
    'viewer-zoom': false,
    'viewer-batch': 8,
    'panel-expand-zoom': '1.5',
    'download-image': 'resample',
    'convert-image': 'png',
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
    expect(panel.querySelector('[data-action="set-gallery-title"]')).toBeNull();
    expect(panel.querySelector('[data-action="set-panel-expand-zoom"][data-value="1.5"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-panel-expand-zoom"][data-value="1.25"]').getAttribute('aria-checked')).toBe('false');
    expect(panel.querySelector('[data-action="set-download-image"][data-value="resample"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-download-image"][data-value="original"]').getAttribute('aria-checked')).toBe('false');
    expect(panel.querySelector('[data-action="set-convert-image"][data-value="png"]').getAttribute('aria-checked')).toBe('true');
    expect(panel.querySelector('[data-action="set-convert-image"][data-value="none"]').getAttribute('aria-checked')).toBe('false');
    expect(panel.querySelector('[data-action="set-convert-image"][data-value="jpeg"]').getAttribute('aria-checked')).toBe('false');
    const viewerPanel = renderTab({ settingsTab: 'viewer' });
    fillSettingsPanel(viewerPanel, custom);
    expect(control(viewerPanel, 'viewer-batch').value).toBe('8');
    expect(control(viewerPanel, 'viewer-zoom').checked).toBe(false);
    expect(viewerPanel.querySelector('[data-action="set-gallery-title"][data-value="japanese"]').getAttribute('aria-checked')).toBe('true');
    expect(viewerPanel.querySelector('[data-action="set-gallery-title"][data-value="default"]').getAttribute('aria-checked')).toBe('false');
    expect(viewerPanel.querySelector('[data-action="set-viewer-image"][data-value="full"]').getAttribute('aria-checked')).toBe('true');
    expect(viewerPanel.querySelector('[data-action="set-viewer-image"][data-value="sprite"]')).toBeNull();
    expect(viewerPanel.querySelector('[data-action="set-viewer-image"][data-value="resample"]').getAttribute('aria-checked')).toBe('false');
    expect(viewerPanel.querySelector('[data-action="set-viewer-reading"][data-value="continuous"]').getAttribute('aria-checked')).toBe('true');
    expect(viewerPanel.querySelector('[data-action="set-viewer-reading"][data-value="single"]').getAttribute('aria-checked')).toBe('false');
    expect(viewerPanel.querySelector('[data-action="set-panel-expand-zoom"]')).toBeNull();
  });

  it('renders the panel-expand-zoom segment with 1.25 and 1.5 options in the basic tab in all four languages', () => {
    const expected = {
      'zh-CN': { label: '放大面板缩放比例', options: ['1.25×', '1.5×'] },
      en: { label: 'Expanded panel zoom', options: ['1.25×', '1.5×'] },
      ja: { label: '拡大パネルの拡大率', options: ['1.25×', '1.5×'] },
      ko: { label: '확대 패널 배율', options: ['1.25×', '1.5×'] },
    };
    for (const [lang, labels] of Object.entries(expected)) {
      setLanguage(lang);
      const panel = renderTab();
      const row = panel.querySelector('[data-action="set-panel-expand-zoom"]').closest('.ehD-setting-row');
      expect(row.textContent, lang).toContain(labels.label);
      const buttons = Array.from(panel.querySelectorAll('[data-action="set-panel-expand-zoom"]'));
      expect(buttons.map((el) => el.dataset.value), lang).toEqual(['1.25', '1.5']);
      expect(buttons.map((el) => el.textContent), lang).toEqual(labels.options);
      expect(buttons[0].getAttribute('aria-checked'), lang).toBe('true');
      expect(buttons[1].getAttribute('aria-checked'), lang).toBe('false');
      const viewerPanel = renderTab({ settingsTab: 'viewer' });
      expect(viewerPanel.querySelector('[data-action="set-panel-expand-zoom"]'), lang).toBeNull();
    }
    setLanguage('zh-CN');
    const selected = renderTab({ settingsDraft: normalizeSetting({ 'panel-expand-zoom': '1.5' }) });
    expect(selected.querySelector('[data-action="set-panel-expand-zoom"][data-value="1.5"]').getAttribute('aria-checked')).toBe('true');
    expect(selected.querySelector('[data-action="set-panel-expand-zoom"][data-value="1.25"]').getAttribute('aria-checked')).toBe('false');
    const fallback = renderTab({ settingsDraft: normalizeSetting({ 'panel-expand-zoom': 'bogus' }) });
    expect(fallback.querySelector('[data-action="set-panel-expand-zoom"][data-value="1.25"]').getAttribute('aria-checked')).toBe('true');
  });

  it('reads back the same normalized setting', () => {
    const basic = renderTab();
    fillSettingsPanel(basic, custom);
    const viewer = renderTab({ settingsTab: 'viewer' });
    fillSettingsPanel(viewer, custom);
    const raw = Object.assign({}, readSettingsPanel(basic), readSettingsPanel(viewer));
    expect(normalizeSetting(raw)).toEqual(custom);
  });

  it('fills and reads advanced controls', () => {
    const advanced = normalizeSetting({ 'compression-level': 5, 'store-in-fs': true, 'auto-favorite': true, 'favorite-category': 7, 'meta-txt': true, 'meta-json': true, 'meta-comment': true });
    const panel = renderTab({ settingsTab: 'advanced', favoriteAvailable: true, metaMenuOpen: true });
    fillSettingsPanel(panel, advanced);
    expect(control(panel, 'compression-level').value).toBe('5');
    expect(control(panel, 'store-in-fs').checked).toBe(true);
    expect(control(panel, 'auto-favorite').checked).toBe(true);
    expect(control(panel, 'favorite-category').value).toBe('7');
    expect(control(panel, 'meta-txt').checked).toBe(true);
    expect(control(panel, 'meta-json').checked).toBe(true);
    expect(control(panel, 'meta-comment').checked).toBe(true);
    const metaTrigger = panel.querySelector('[data-action="toggle-meta-menu"]');
    expect(metaTrigger.querySelector('.ehD-multi-summary').textContent).toBe('全部');
    expect(metaTrigger.getAttribute('data-meta-selected')).toBe('meta-txt,meta-json,meta-comment');
    const raw = readSettingsPanel(panel);
    expect(raw['compression-level']).toBe(5);
    expect(raw['store-in-fs']).toBe(true);
    expect(raw['auto-favorite']).toBe(true);
    expect(raw['favorite-category']).toBe(7);
    expect(raw['meta-txt']).toBe(true);
    expect(raw['meta-json']).toBe(true);
    expect(raw['meta-comment']).toBe(true);
    const closedPanel = renderTab({ settingsTab: 'advanced', favoriteAvailable: true });
    fillSettingsPanel(closedPanel, normalizeSetting({ 'meta-txt': true, 'meta-comment': true }));
    expect(closedPanel.querySelector('[data-action="toggle-meta-menu"]').querySelector('.ehD-multi-summary').textContent).toBe('txt / 注释');
    const closedRaw = readSettingsPanel(closedPanel);
    expect(closedRaw['meta-txt']).toBe(true);
    expect(closedRaw['meta-json']).toBe(false);
    expect(closedRaw['meta-comment']).toBe(true);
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
    const viewerPanel = renderTab({ settingsTab: 'viewer' });
    fillSettingsPanel(viewerPanel, normalizeSetting({}));
    control(viewerPanel, 'viewer-batch').value = '0';
    const viewerRaw = readSettingsPanel(viewerPanel);
    expect(viewerRaw['viewer-batch']).toBe(1);
    expect(viewerRaw['viewer-zoom']).toBe(true);
    const normalized = normalizeSetting(Object.assign({}, raw, viewerRaw));
    expect(normalized['timeout']).toBe(300);
    expect(normalized['number-separator']).toBe('');
    expect(normalized['viewer-batch']).toBe(1);
    const advancedPanel = renderTab({ settingsTab: 'advanced' });
    fillSettingsPanel(advancedPanel, normalizeSetting({}));
    control(advancedPanel, 'compression-level').value = '99';
    expect(readSettingsPanel(advancedPanel)['compression-level']).toBe(9);
    expect(Array.from(control(advancedPanel, 'favorite-category').options).map((option) => option.value)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
  });
});

describe('settings auto-save layout', () => {
  it('renders no manual save/cancel footer, dirty indicator, log or feedback in the basic tab', () => {
    const basic = renderTab();
    expect(basic.querySelector('[data-action="settings-save"]')).toBeNull();
    expect(basic.querySelector('[data-action="settings-cancel"]')).toBeNull();
    expect(basic.querySelector('.ehD-dirty-dot')).toBeNull();
    expect(basic.querySelector('[data-action="feedback"]')).toBeNull();
    expect(basic.querySelector('.ehD-log')).toBeNull();
    const logPanel = renderTab({ settingsTab: 'log' });
    expect(logPanel.querySelector('[data-action="settings-save"]')).toBeNull();
    expect(logPanel.querySelector('.ehD-dirty-dot')).toBeNull();
    expect(logPanel.querySelector('.ehD-log')).not.toBeNull();
  });

  it('renders the log list directly in the dedicated log tab and keeps feedback in the advanced tab', () => {
    const logs = [{ id: 1, timestamp: new Date(2026, 11, 28, 9, 5, 7).getTime(), key: 'log.gallery.start', params: { title: 'Sample' }, level: 'info' }];
    const advanced = renderTab({ settingsTab: 'advanced', logs, logOpen: false });
    expect(advanced.querySelector('.ehD-log')).toBeNull();
    expect(advanced.querySelector('[data-action="toggle-log"]')).toBeNull();
    const feedback = advanced.querySelector('[data-action="feedback"]');
    expect(feedback).not.toBeNull();
    expect(feedback.textContent).toContain(t('settings.feedback'));
    expect(feedback.querySelector('svg')).not.toBeNull();
    expect(advanced.lastElementChild.contains(feedback)).toBe(true);

    const logPanel = renderTab({ settingsTab: 'log', logs, logOpen: false });
    const subtabs = Array.from(logPanel.querySelectorAll('.ehD-subtab'));
    expect(subtabs.map((el) => el.dataset.subtab)).toEqual(['basic', 'viewer', 'advanced', 'log']);
    expect(subtabs.map((el) => el.getAttribute('aria-selected'))).toEqual(['false', 'false', 'false', 'true']);
    expect(logPanel.querySelector('.ehD-log--tab')).not.toBeNull();
    expect(logPanel.querySelector('.ehD-log-title').textContent).toContain('日志');
    expect(logPanel.querySelector('.ehD-log-count').textContent).toBe('1');
    expect(logPanel.querySelector('[data-action="toggle-log"]')).toBeNull();
    const body = logPanel.querySelector('.ehD-log-body');
    expect(body).not.toBeNull();
    expect(body.querySelectorAll('.ehD-log-row').length).toBe(1);
    expect(body.querySelector('.ehD-log-text').textContent).toBe('开始下载：Sample');
    expect(logPanel.querySelector('[data-action="clear-logs"]')).not.toBeNull();
    expect(logPanel.querySelector('[data-action="feedback"]')).toBeNull();

    const empty = renderTab({ settingsTab: 'log', logs: [] });
    expect(empty.querySelector('.ehD-log-empty').textContent).toBe('暂无日志');
    expect(empty.querySelector('[data-action="clear-logs"]').disabled).toBe(true);

    setLanguage('en');
    const enPanel = renderTab({ settingsTab: 'log', logs });
    expect(Array.from(enPanel.querySelectorAll('.ehD-subtab')).map((el) => el.textContent)).toEqual(['Basic', 'Browse', 'Advanced', 'Log']);
    expect(enPanel.querySelector('.ehD-log-title').textContent).toContain('Log');
    setLanguage('ja');
    expect(Array.from(renderTab({ settingsTab: 'log', logs }).querySelectorAll('.ehD-subtab')).map((el) => el.textContent)).toEqual(['基本', '閲覧', '詳細', 'ログ']);
    setLanguage('ko');
    expect(Array.from(renderTab({ settingsTab: 'log', logs }).querySelectorAll('.ehD-subtab')).map((el) => el.textContent)).toEqual(['기본', '탐색', '고급', '로그']);
    setLanguage('zh-CN');
  });
});
