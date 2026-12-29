import { describe, it, expect } from 'vitest';
import {
  getSafeName,
  getReplacedName,
  computeOutputName,
  renameImages,
  formatImageNumber,
  sanitizeZipPath,
  sanitizeZipFileName,
} from '../src/core/filename.js';
import { DEFAULT_SETTINGS } from '../src/core/constants.js';

describe('getSafeName', () => {
  it('replaces danger characters with dashes', () => {
    expect(getSafeName('a/b:c*d?e"f<g>h|i\\j\nk')).toBe('a-b-c-d-e-f-g-h-i-j-k');
  });

  it('trims surrounding whitespace', () => {
    expect(getSafeName('  title  ')).toBe('title');
  });

  it('uses full-width replacements when requested', () => {
    expect(getSafeName('a/b:c*d?e"f<g>h|i\\j\nk', false, true)).toBe(
      'a／b：c＊d？e＂f＜g＞h｜i＼j-k'
    );
  });

  it('keeps slashes when ignoreSlash is true', () => {
    expect(getSafeName('a/b\\c', true)).toBe('a/b\\c');
    expect(getSafeName('a:b/c', true)).toBe('a-b/c');
    expect(getSafeName('a:b/c', true, true)).toBe('a：b/c');
  });

  it('handles null, undefined and empty input', () => {
    expect(getSafeName(null)).toBe('');
    expect(getSafeName(undefined)).toBe('');
    expect(getSafeName('')).toBe('');
  });

  it('preserves Windows reserved names and trailing dots (current behavior)', () => {
    expect(getSafeName('CON')).toBe('CON');
    expect(getSafeName('name. ')).toBe('name.');
  });
});

describe('getReplacedName', () => {
  const meta = {
    gid: '12345',
    token: 'abcdef',
    title: 'Title &amp; More',
    subtitle: '副标题',
    category: ' doujinshi ',
    uploader: 'uploader/name',
    useFullWidth: false,
  };

  it('replaces gid and token', () => {
    expect(getReplacedName('{gid}_{token}', meta)).toBe('12345_abcdef');
  });

  it('replaces title and decodes HTML entities', () => {
    expect(getReplacedName('{title}', meta)).toBe('Title & More');
  });

  it('replaces subtitle', () => {
    expect(getReplacedName('{subtitle}', meta)).toBe('副标题');
  });

  it('uppercases and trims category and leaves removed {tag} literal', () => {
    expect(getReplacedName('{category}', meta)).toBe('DOUJINSHI');
    expect(getReplacedName('{tag}', meta)).toBe('{tag}');
  });

  it('sanitizes uploader', () => {
    expect(getReplacedName('{uploader}', meta)).toBe('uploader-name');
  });

  it('supports mixed-case placeholders', () => {
    expect(getReplacedName('{GID}-{Title}-{TOKEN}', meta)).toBe('12345-Title & More-abcdef');
  });

  it('keeps unknown placeholders', () => {
    expect(getReplacedName('{unknown}', meta)).toBe('{unknown}');
  });

  it('falls back to title when subtitle is empty', () => {
    expect(getReplacedName('{subtitle}', { ...meta, subtitle: '' })).toBe('Title & More');
  });

  it('falls back to empty strings for missing meta fields', () => {
    expect(getReplacedName('{title}-{subtitle}-{tag}-{uploader}', {})).toBe('--{tag}-');
  });

  it('supports full-width replacement via meta.useFullWidth', () => {
    expect(getReplacedName('{title}', { ...meta, title: 'a:b', useFullWidth: true })).toBe('a：b');
  });

  it('handles null and undefined template', () => {
    expect(getReplacedName(null, meta)).toBe('');
    expect(getReplacedName(undefined, meta)).toBe('');
  });
});

describe('renameImages', () => {
  it('renames duplicate names with counters', () => {
    const list = [
      { imageName: '001.jpg', _imageName: '001.jpg' },
      { imageName: '001.jpg', _imageName: '001.jpg' },
      { imageName: '001.jpg', _imageName: '001.jpg' },
      { imageName: '002.jpg', _imageName: '002.jpg' },
    ];
    renameImages(list, { needNumberImages: false });
    expect(list.map((e) => e.imageName)).toEqual([
      '001.jpg',
      '001 (2).jpg',
      '001 (3).jpg',
      '002.jpg',
    ]);
  });

  it('is idempotent', () => {
    const list = [
      { imageName: '001.jpg', _imageName: '001.jpg' },
      { imageName: '001.jpg', _imageName: '001.jpg' },
      { imageName: '001.jpg', _imageName: '001.jpg' },
    ];
    renameImages(list, { needNumberImages: false });
    renameImages(list, { needNumberImages: false });
    expect(list.map((e) => e.imageName)).toEqual(['001.jpg', '001 (2).jpg', '001 (3).jpg']);
  });

  it('deduplicates case-insensitively', () => {
    const list = [
      { imageName: 'A.JPG', _imageName: 'A.JPG' },
      { imageName: 'a.jpg', _imageName: 'a.jpg' },
    ];
    renameImages(list, { needNumberImages: false });
    expect(list[1].imageName).toBe('a (2).jpg');
  });

  it('handles names without extension', () => {
    const list = [
      { imageName: 'foo', _imageName: 'foo' },
      { imageName: 'FOO', _imageName: 'FOO' },
    ];
    renameImages(list, { needNumberImages: false });
    expect(list[1].imageName).toBe('FOO (2)');
  });

  it('handles names with multiple dots', () => {
    const list = [
      { imageName: 'a.tar.gz', _imageName: 'a.tar.gz' },
      { imageName: 'a.tar.gz', _imageName: 'a.tar.gz' },
    ];
    renameImages(list, { needNumberImages: false });
    expect(list[1].imageName).toBe('a.tar (2).gz');
  });

  it('numbers images with default separator', () => {
    const list = [
      { imageName: '01.jpg', _imageName: '01.jpg', imageNumber: '001' },
      { imageName: '02.jpg', _imageName: '02.jpg', imageNumber: '002' },
    ];
    renameImages(list, { needNumberImages: true, numberSeparator: '：' });
    expect(list.map((e) => e.imageName)).toEqual(['001：01.jpg', '002：02.jpg']);
    renameImages(list, { needNumberImages: true, numberSeparator: '：' });
    expect(list[0].imageName).toBe('001：01.jpg');
  });

  it('numbers images with custom separator', () => {
    const list = [{ imageName: '01.jpg', _imageName: '01.jpg', imageNumber: '001' }];
    renameImages(list, { needNumberImages: true, numberSeparator: '_' });
    expect(list[0].imageName).toBe('001_01.jpg');
  });

  it('uses no separator when the separator is empty or missing', () => {
    const list = [{ imageName: '01.jpg', _imageName: '01.jpg', imageNumber: '001' }];
    renameImages(list, { needNumberImages: true });
    expect(list[0].imageName).toBe('00101.jpg');
    renameImages(list, { needNumberImages: true, numberSeparator: '' });
    expect(list[0].imageName).toBe('00101.jpg');
  });

  it('skips null entries', () => {
    const list = [null, { imageName: 'x.jpg', _imageName: 'x.jpg' }];
    expect(() => renameImages(list, { needNumberImages: false })).not.toThrow();
    expect(list[1].imageName).toBe('x.jpg');
  });

  it('falls back to imageName when _imageName is missing', () => {
    const list = [
      { imageName: 'a.jpg' },
      { imageName: 'a.jpg' },
    ];
    renameImages(list, { needNumberImages: false });
    expect(list[1].imageName).toBe('a (2).jpg');
  });
});

describe('formatImageNumber', () => {
  it('returns empty string when disabled', () => {
    expect(formatImageNumber({ enabled: false, index: 0, realIndex: 1, pagesRangeLength: 0, pageURLsLength: 10 })).toBe('');
  });

  it('pads 1-digit totals', () => {
    expect(formatImageNumber({ enabled: true, index: 0, realIndex: 1, pagesRangeLength: 0, pageURLsLength: 9 })).toBe('1');
  });

  it('pads 2-digit totals', () => {
    expect(formatImageNumber({ enabled: true, index: 0, realIndex: 1, pagesRangeLength: 0, pageURLsLength: 12 })).toBe('01');
    expect(formatImageNumber({ enabled: true, index: 11, realIndex: 12, pagesRangeLength: 0, pageURLsLength: 12 })).toBe('12');
  });

  it('pads 3-digit totals', () => {
    expect(formatImageNumber({ enabled: true, index: 0, realIndex: 1, pagesRangeLength: 0, pageURLsLength: 100 })).toBe('001');
    expect(formatImageNumber({ enabled: true, index: 99, realIndex: 100, pagesRangeLength: 0, pageURLsLength: 100 })).toBe('100');
  });

  it('pads 4-digit totals', () => {
    expect(formatImageNumber({ enabled: true, index: 0, realIndex: 1, pagesRangeLength: 0, pageURLsLength: 1000 })).toBe('0001');
    expect(formatImageNumber({ enabled: true, index: 999, realIndex: 1000, pagesRangeLength: 0, pageURLsLength: 1000 })).toBe('1000');
  });

  it('uses range length and index+1 when pages range is set', () => {
    expect(formatImageNumber({ enabled: true, index: 0, realIndex: 50, pagesRangeLength: 10, pageURLsLength: 100 })).toBe('01');
    expect(formatImageNumber({ enabled: true, index: 9, realIndex: 59, pagesRangeLength: 10, pageURLsLength: 100 })).toBe('10');
  });

  it('uses real index when numberRealIndex is true', () => {
    expect(formatImageNumber({ enabled: true, index: 0, realIndex: 50, pagesRangeLength: 10, pageURLsLength: 100, numberRealIndex: true })).toBe('050');
    expect(formatImageNumber({ enabled: true, index: 9, realIndex: 59, pagesRangeLength: 10, pageURLsLength: 100, numberRealIndex: true })).toBe('059');
  });
});

describe('sanitizeZipPath', () => {
  it('removes parent directory segments', () => {
    expect(sanitizeZipPath('../x')).toBe('x');
    expect(sanitizeZipPath('a/../../b')).toBe('a/b');
  });

  it('removes absolute path roots', () => {
    expect(sanitizeZipPath('/etc/passwd')).toBe('etc/passwd');
  });

  it('removes empty segments and dots', () => {
    expect(sanitizeZipPath('a//b/./c')).toBe('a/b/c');
  });

  it('normalizes backslashes', () => {
    expect(sanitizeZipPath('a\\b\\c')).toBe('a/b/c');
    expect(sanitizeZipPath('..\\..\\x')).toBe('x');
  });

  it('keeps normal nested paths', () => {
    expect(sanitizeZipPath('gallery/001')).toBe('gallery/001');
  });

  it('sanitizes each segment', () => {
    expect(sanitizeZipPath('a:b/c*d')).toBe('a-b/c-d');
  });

  it('handles null, undefined and empty input', () => {
    expect(sanitizeZipPath(null)).toBe('');
    expect(sanitizeZipPath(undefined)).toBe('');
    expect(sanitizeZipPath('')).toBe('');
    expect(sanitizeZipPath('///')).toBe('');
  });
});

describe('sanitizeZipFileName', () => {
  it('removes parent directory segments and path separators', () => {
    expect(sanitizeZipFileName('../evil')).toBe('evil');
    expect(sanitizeZipFileName('..\\..\\evil')).toBe('evil');
    expect(sanitizeZipFileName('a/b/c')).toBe('a-b-c');
    expect(sanitizeZipFileName('/etc/passwd')).toBe('etc-passwd');
  });

  it('removes empty segments and dots', () => {
    expect(sanitizeZipFileName('a//b/./c')).toBe('a-b-c');
    expect(sanitizeZipFileName('..')).toBe('');
    expect(sanitizeZipFileName('.')).toBe('');
  });

  it('sanitizes dangerous characters and keeps normal names', () => {
    expect(sanitizeZipFileName('a:b*c?.zip')).toBe('a-b-c-.zip');
    expect(sanitizeZipFileName('normal.zip')).toBe('normal.zip');
    expect(sanitizeZipFileName('001：01.jpg')).toBe('001：01.jpg');
  });

  it('handles null, undefined and empty input', () => {
    expect(sanitizeZipFileName(null)).toBe('');
    expect(sanitizeZipFileName(undefined)).toBe('');
    expect(sanitizeZipFileName('')).toBe('');
  });
});


describe('computeOutputName', () => {
  const meta = {
    gid: '4435713',
    token: '394ebf9d8b',
    title: '[Argon (Kuzuya)] Sample Title',
    subtitle: '副标题',
    category: 'Doujinshi',
    uploader: 'Temporaling',
  };

  it('uses default templates when options and settings are empty', () => {
    expect(computeOutputName(meta, {}, {})).toEqual({
      dirName: '4435713_394ebf9d8b',
      fileName: '[Argon (Kuzuya)] Sample Title',
      outputName: '4435713_394ebf9d8b/[Argon (Kuzuya)] Sample Title.zip',
    });
  });

  it('uses the {subtitle} default templates from DEFAULT_SETTINGS and trims the trailing space', () => {
    const result = computeOutputName(meta, {}, DEFAULT_SETTINGS);
    expect(result.dirName).toBe('副标题');
    expect(result.fileName).toBe('副标题');
    expect(result.outputName).toBe('副标题/副标题.zip');
    const noSubtitle = computeOutputName({ ...meta, subtitle: '' }, {}, DEFAULT_SETTINGS);
    expect(noSubtitle.dirName).toBe('[Argon (Kuzuya)] Sample Title');
    expect(noSubtitle.fileName).toBe('[Argon (Kuzuya)] Sample Title');
    expect(noSubtitle.outputName).toBe('[Argon (Kuzuya)] Sample Title/[Argon (Kuzuya)] Sample Title.zip');
  });

  it('prefers per-item options over global settings', () => {
    const result = computeOutputName(meta, { fileName: '{uploader} - {title}', dirName: '{category}' }, { 'file-name': '{gid}', 'dir-name': '{token}' });
    expect(result.dirName).toBe('DOUJINSHI');
    expect(result.fileName).toBe('Temporaling - [Argon (Kuzuya)] Sample Title');
    expect(result.outputName).toBe('DOUJINSHI/Temporaling - [Argon (Kuzuya)] Sample Title.zip');
  });

  it('uses global settings when item options are empty', () => {
    const result = computeOutputName(meta, {}, { 'file-name': '{gid}_{token}', 'dir-name': '/' });
    expect(result.dirName).toBe('');
    expect(result.fileName).toBe('4435713_394ebf9d8b');
    expect(result.outputName).toBe('4435713_394ebf9d8b.zip');
  });

  it('sanitizes zip-slip paths and falls back when the file name is empty', () => {
    const result = computeOutputName({ gid: '1', token: 'aaaaaaaaaa', title: '' }, { fileName: '../evil', dirName: '../../dir' }, {});
    expect(result.dirName).toBe('dir');
    expect(result.fileName).toBe('evil');
    expect(result.outputName).toBe('dir/evil.zip');
    const fallback = computeOutputName({ gid: '1', token: 'aaaaaaaaaa', title: '' }, {}, {});
    expect(fallback.fileName).toBe('1_aaaaaaaaaa');
    expect(fallback.outputName).toBe('1_aaaaaaaaaa/1_aaaaaaaaaa.zip');
  });

  it('previews part names when the estimated size exceeds the default part budget', () => {
    const result = computeOutputName({ ...meta, pages: 3000, sizeKB: 2 * 1024 * 1024 }, {}, DEFAULT_SETTINGS);
    expect(result.outputName).toBe('副标题/副标题.part1.zip … 副标题.part3.zip');
  });

  it('scales the part estimate by the selected page range', () => {
    const single = computeOutputName({ ...meta, pages: 3000, sizeKB: 2 * 1024 * 1024 }, { range: '1-900' }, DEFAULT_SETTINGS);
    expect(single.outputName).toBe('副标题/副标题.zip');
    const split = computeOutputName({ ...meta, pages: 3000, sizeKB: 2 * 1024 * 1024 }, { range: '1-2000' }, DEFAULT_SETTINGS);
    expect(split.outputName).toBe('副标题/副标题.part1.zip … 副标题.part2.zip');
  });

  it('estimates from the average page size when gallery size is unknown', () => {
    const result = computeOutputName({ ...meta, pages: 1000, sizeKB: 0 }, {}, DEFAULT_SETTINGS);
    expect(result.outputName).toBe('副标题/副标题.part1.zip … 副标题.part4.zip');
    const small = computeOutputName({ ...meta, pages: 10, sizeKB: 0 }, {}, DEFAULT_SETTINGS);
    expect(small.outputName).toBe('副标题/副标题.zip');
  });
});
