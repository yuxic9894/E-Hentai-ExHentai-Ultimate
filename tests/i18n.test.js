import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import zhCN from '../src/i18n/zh-CN.js';
import en from '../src/i18n/en.js';
import { t, setLanguage, getLanguage, LANGUAGES } from '../src/i18n/index.js';

function placeholders(str) {
  return Array.from(new Set(String(str).match(/\{(\w+)\}/g) || [])).sort();
}

afterEach(() => {
  setLanguage('zh-CN');
});

describe('i18n tables', () => {
  it('has identical key sets in zh-CN and en', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zhCN).sort());
  });

  it('has identical placeholders for every key', () => {
    for (const key of Object.keys(zhCN)) {
      expect(placeholders(en[key]), `placeholders for ${key}`).toEqual(placeholders(zhCN[key]));
    }
  });

  it('has no empty strings', () => {
    for (const key of Object.keys(zhCN)) {
      expect(zhCN[key], `zh-CN ${key}`).not.toBe('');
      expect(en[key], `en ${key}`).not.toBe('');
    }
  });

  it('supports zh-CN and en languages', () => {
    expect(LANGUAGES).toEqual(['zh-CN', 'en']);
  });
});

describe('t()', () => {
  it('defaults to zh-CN', () => {
    expect(getLanguage()).toBe('zh-CN');
    expect(t('box.title')).toBe('E-Hentai 下载器');
    expect(t('box.download')).toBe('下载压缩包');
  });

  it('interpolates named placeholders', () => {
    expect(t('status.total', { total: 10, fetching: 2, success: 7, failed: 1 })).toBe(
      '总计：10 | 下载中：2 | 成功：7 | 失败：1'
    );
    expect(t('progress.retrying', { current: 2, max: 3 })).toBe('重试中 (2/3) ...');
    expect(t('dialog.torrentConfirm', { count: 5 })).toContain('这个画廊有 5 个种子可用');
  });

  it('keeps missing placeholders and returns the key for unknown keys', () => {
    expect(t('status.total', { total: 1 })).toBe(
      '总计：1 | 下载中：{fetching} | 成功：{success} | 失败：{failed}'
    );
    expect(t('missing.key')).toBe('missing.key');
  });

  it('switches language with setLanguage and falls back to zh-CN', () => {
    setLanguage('en');
    expect(getLanguage()).toBe('en');
    expect(t('box.title')).toBe('E-Hentai Downloader');
    expect(t('status.total', { total: 3, fetching: 1, success: 2, failed: 0 })).toBe(
      'Total: 3 | Downloading: 1 | Succeed: 2 | Failed: 0'
    );
    setLanguage('fr');
    expect(getLanguage()).toBe('zh-CN');
    expect(t('box.title')).toBe('E-Hentai 下载器');
  });

  it('does not interpolate when params are omitted', () => {
    expect(t('settings.template.gid')).toBe('<code>{gid}</code> 画廊 GID');
    expect(t('box.range.placeholder')).toBe('例如 -10,!8,12,14-20,!15-17,30-40/2,50-60/3,70-');
  });
});

describe('main.js UI text', () => {
  it('contains no hardcoded Chinese characters', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/main.js'), 'utf8');
    const matches = source.match(/[\u4e00-\u9fff]+/g) || [];
    expect(matches).toEqual([]);
  });
});
