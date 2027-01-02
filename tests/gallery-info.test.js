import { describe, it, expect, afterEach } from 'vitest';
import {
  GALLERY_INFO_SCHEMA_VERSION,
  ZIP_COMMENT_MAX_BYTES,
  META_INFO_TXT_NAME,
  META_INFO_JSON_NAME,
  buildGalleryInfo,
  formatGalleryInfoJson,
  formatGalleryInfoText,
  formatGalleryInfoComment,
  truncateUtf8,
  buildZipMeta,
  makeUniqueZipName,
} from '../src/core/gallery-info.js';
import { setLanguage } from '../src/i18n/index.js';

const sampleCtx = {
  gid: '12345',
  token: 'abcdef0123',
  url: 'https://e-hentai.org/g/12345/abcdef0123/',
  host: 'e-hentai.org',
  title: 'Sample Gallery Title',
  subtitle: 'Sample Subtitle',
  category: 'Doujinshi',
  uploader: 'uploader',
  posted: '2026-12-01 12:34',
  pages: 3,
  pageList: [{}, {}, {}],
  tags: ['someone', 'language:chinese', ''],
  fileSizeKB: 12646.4,
};

afterEach(() => {
  setLanguage('zh-CN');
});

describe('buildGalleryInfo', () => {
  it('collects gallery fields, selected pages, download time and script version', () => {
    const info = buildGalleryInfo(sampleCtx, {
      selectedPages: 2,
      downloadedAt: '2027-01-02T12:00:00.000Z',
      scriptVersion: '2.0.91',
    });
    expect(info).toEqual({
      schemaVersion: GALLERY_INFO_SCHEMA_VERSION,
      gid: '12345',
      token: 'abcdef0123',
      url: 'https://e-hentai.org/g/12345/abcdef0123/',
      host: 'e-hentai.org',
      title: 'Sample Gallery Title',
      subtitle: 'Sample Subtitle',
      category: 'Doujinshi',
      uploader: 'uploader',
      posted: '2026-12-01 12:34',
      pages: 3,
      tags: ['someone', 'language:chinese'],
      fileSizeKB: 12646.4,
      selectedPages: 2,
      downloadedAt: '2027-01-02T12:00:00.000Z',
      scriptVersion: '2.0.91',
    });
  });

  it('defaults selectedPages to all pages, derives pages from pageList and fills missing values', () => {
    const info = buildGalleryInfo({ pageList: [{}, {}], gid: 123, tags: 'bad' }, { downloadedAt: '2027-01-02T00:00:00.000Z' });
    expect(info.gid).toBe('123');
    expect(info.pages).toBe(2);
    expect(info.selectedPages).toBe(2);
    expect(info.tags).toEqual([]);
    expect(info.title).toBe('');
    expect(info.fileSizeKB).toBe(0);
    expect(info.schemaVersion).toBe(1);
  });

  it('keeps an explicit selectedPages of 0 and generates an ISO download time by default', () => {
    const info = buildGalleryInfo(sampleCtx, { selectedPages: 0, scriptVersion: '2.0.91' });
    expect(info.selectedPages).toBe(0);
    expect(Number.isNaN(Date.parse(info.downloadedAt))).toBe(false);
  });
});

describe('formatGalleryInfoJson', () => {
  it('writes indented UTF-8 JSON with a trailing newline', () => {
    const info = buildGalleryInfo(sampleCtx, {
      selectedPages: 2,
      downloadedAt: '2027-01-02T12:00:00.000Z',
      scriptVersion: '2.0.91',
    });
    const json = formatGalleryInfoJson(info);
    expect(json.endsWith('\n')).toBe(true);
    expect(json).toContain('\n  "gid": "12345",');
    expect(json).toContain('\n  "title": "Sample Gallery Title",');
    expect(JSON.parse(json)).toEqual(info);
  });

  it('keeps non-ASCII text intact', () => {
    const info = buildGalleryInfo({ ...sampleCtx, title: '中文标题', tags: ['标签一', '日本語'] }, { scriptVersion: '2.0.91' });
    const parsed = JSON.parse(formatGalleryInfoJson(info));
    expect(parsed.title).toBe('中文标题');
    expect(parsed.tags).toEqual(['标签一', '日本語']);
  });
});

describe('formatGalleryInfoText', () => {
  it('formats human-readable key/value lines in the current language', () => {
    const info = buildGalleryInfo(sampleCtx, {
      selectedPages: 2,
      downloadedAt: '2027-01-02T12:00:00.000Z',
      scriptVersion: '2.0.91',
    });
    setLanguage('zh-CN');
    const text = formatGalleryInfoText(info);
    expect(text.split('\n').filter(Boolean)).toEqual([
      '标题：Sample Gallery Title',
      '副标题：Sample Subtitle',
      '分类：Doujinshi',
      '上传者：uploader',
      '发布时间：2026-12-01 12:34',
      '页数：3',
      '已选页数：2',
      '文件大小：12.35 MB (12646.4 KB)',
      'GID：12345',
      'Token：abcdef0123',
      'URL：https://e-hentai.org/g/12345/abcdef0123/',
      '站点：e-hentai.org',
      '标签：someone, language:chinese',
      '下载时间：2027-01-02T12:00:00.000Z',
      '脚本版本：2.0.91',
    ]);
    expect(text.endsWith('\n')).toBe(true);

    setLanguage('en');
    const enText = formatGalleryInfoText(info);
    expect(enText).toContain('Title: Sample Gallery Title\n');
    expect(enText).toContain('Tags: someone, language:chinese\n');
    expect(enText).toContain('Script version: 2.0.91\n');
  });

  it('omits empty optional fields and formats small file sizes in KB', () => {
    const info = buildGalleryInfo({
      gid: '1',
      token: 'abc',
      url: 'https://e-hentai.org/g/1/abc/',
      title: 'Only Title',
      pages: 1,
      fileSizeKB: 100,
    }, { downloadedAt: '2027-01-02T00:00:00.000Z', scriptVersion: '2.0.91' });
    const lines = formatGalleryInfoText(info).split('\n').filter(Boolean);
    expect(lines).toContain('标题：Only Title');
    expect(lines).toContain('文件大小：100 KB');
    expect(lines.some((line) => line.startsWith('副标题'))).toBe(false);
    expect(lines.some((line) => line.startsWith('标签'))).toBe(false);
  });
});

describe('formatGalleryInfoComment', () => {
  it('builds a short summary with title, subtitle, URL and tags', () => {
    setLanguage('zh-CN');
    const info = buildGalleryInfo(sampleCtx, { downloadedAt: '2027-01-02T00:00:00.000Z', scriptVersion: '2.0.91' });
    expect(formatGalleryInfoComment(info)).toBe([
      'Sample Gallery Title',
      'Sample Subtitle',
      'https://e-hentai.org/g/12345/abcdef0123/',
      '标签：someone, language:chinese',
    ].join('\n'));
  });

  it('returns an empty string when there is nothing to summarize', () => {
    const info = buildGalleryInfo({}, { downloadedAt: '2027-01-02T00:00:00.000Z' });
    expect(formatGalleryInfoComment(info)).toBe('');
  });

  it('truncates oversized comments to the ZIP comment byte limit on UTF-8 boundaries', () => {
    const info = buildGalleryInfo({
      title: '标'.repeat(100),
      url: 'https://e-hentai.org/g/1/a/',
      tags: Array.from({ length: 10000 }, (_, i) => 'tag' + i),
    }, { downloadedAt: '2027-01-02T00:00:00.000Z' });
    const comment = formatGalleryInfoComment(info);
    expect(new TextEncoder().encode(comment).length).toBeLessThanOrEqual(ZIP_COMMENT_MAX_BYTES);
    expect(comment.endsWith('…')).toBe(true);
    expect(comment.startsWith('标')).toBe(true);
    expect(new TextEncoder().encode(comment).length).toBeGreaterThan(ZIP_COMMENT_MAX_BYTES - 8);
  });

  it('truncates ASCII and multi-byte text without splitting characters', () => {
    expect(truncateUtf8('hello', 10)).toBe('hello');
    expect(truncateUtf8('hello', 5)).toBe('hello');
    expect(truncateUtf8('hello', 4)).toBe('h…');
    expect(truncateUtf8('😀😀😀', 12)).toBe('😀😀😀');
    expect(truncateUtf8('😀😀😀', 9)).toBe('😀…');
    expect(truncateUtf8('😀😀😀', 8)).toBe('😀…');
    expect(truncateUtf8('anything', 0)).toBe('');
    expect(truncateUtf8('anything', 2)).toBe('');
  });
});

describe('buildZipMeta', () => {
  const info = buildGalleryInfo(sampleCtx, {
    selectedPages: 2,
    downloadedAt: '2027-01-02T12:00:00.000Z',
    scriptVersion: '2.0.91',
  });

  it('returns no files and no comment when every flag is off', () => {
    expect(buildZipMeta(info, {})).toEqual({ files: [], comment: '' });
    expect(buildZipMeta(info)).toEqual({ files: [], comment: '' });
  });

  it('builds info.txt, info.json and the comment independently', () => {
    const txtOnly = buildZipMeta(info, { txt: true });
    expect(txtOnly.files.map((file) => file.name)).toEqual([META_INFO_TXT_NAME]);
    expect(txtOnly.files[0].content).toContain('标题：Sample Gallery Title');
    expect(txtOnly.comment).toBe('');

    const jsonOnly = buildZipMeta(info, { json: true });
    expect(jsonOnly.files.map((file) => file.name)).toEqual([META_INFO_JSON_NAME]);
    expect(JSON.parse(jsonOnly.files[0].content).gid).toBe('12345');
    expect(jsonOnly.comment).toBe('');

    const commentOnly = buildZipMeta(info, { comment: true });
    expect(commentOnly.files).toEqual([]);
    expect(commentOnly.comment).toContain('Sample Gallery Title');

    const all = buildZipMeta(info, { txt: true, json: true, comment: true });
    expect(all.files.map((file) => file.name)).toEqual(['info.txt', 'info.json']);
    expect(all.comment).toContain('https://e-hentai.org/g/12345/abcdef0123/');
  });
});

describe('makeUniqueZipName', () => {
  it('adds a numeric suffix when a name collides case-insensitively', () => {
    const used = new Set(['info.txt', 'other.jpg']);
    expect(makeUniqueZipName('info.txt', used)).toBe('info (2).txt');
    expect(used.has('info (2).txt')).toBe(true);
    expect(makeUniqueZipName('info.txt', used)).toBe('info (3).txt');
    expect(makeUniqueZipName('INFO.JSON', used)).toBe('INFO.JSON');
    expect(makeUniqueZipName('INFO.JSON', used)).toBe('INFO (2).JSON');
  });

  it('appends a suffix to extensionless names', () => {
    const used = new Set(['readme']);
    expect(makeUniqueZipName('readme', used)).toBe('readme (2)');
  });
});
