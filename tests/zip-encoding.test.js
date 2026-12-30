import { describe, it, expect, vi, afterEach } from 'vitest';
import crypto from 'node:crypto';
import JSZip from 'jszip';
import { encodeUtf8, crc32, createStoreZipWriter } from '../src/core/zip/store-zip-writer.js';
import { createPageEntry, createZipPartCollector } from '../src/core/zip/zip-parts.js';

function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

async function blobBytes(blob) {
  return new Uint8Array(await blob.arrayBuffer());
}

function utf8(text) {
  return new TextEncoder().encode(text);
}

const SAMPLES = [
  ['ASCII', 'hello world 123 !@#$%^&*()_+-=[]{};:,.<>/?'],
  ['Chinese', '中文内容测试：你好，世界！'],
  ['Japanese', '日本語のテスト：こんにちは世界'],
  ['Korean', '한국어 테스트: 안녕하세요'],
  ['emoji and surrogate pairs', 'emoji 😀📚🎉👨‍👩‍👧‍👦𠮷'],
  ['mixed', 'ASCII-中文-日本語-한국어-😀📚𠮷-'.repeat(40)],
  ['long', '长'.repeat(200) + 'a'.repeat(200) + '😀'.repeat(50)]
];

const ZIP_METAS = [
  { base: '01_ascii.jpg', prefix: '' },
  { base: '02_中文_图片.jpg', prefix: '' },
  { base: '03_日本語_画像.png', prefix: '' },
  { base: '04_한국어_이미지.webp', prefix: '' },
  { base: '05_emoji_😀📚𠮷.jpg', prefix: '' },
  { base: '06_special <>&"\'\\/:*?|.txt', prefix: '' },
  { base: '07_' + 'a'.repeat(150) + '_中文_😀.jpg', prefix: '' },
  { base: '08_编号前缀_', prefix: '0001_' }
];

const ZIP_CONTENTS = [
  SAMPLES[0][1],
  SAMPLES[1][1],
  SAMPLES[2][1],
  SAMPLES[3][1],
  SAMPLES[4][1],
  'line1\nline2\ttab\r\n特殊字符 & < > " \' \\ / : * ? |',
  SAMPLES[5][1],
  utf8('binary-' + SAMPLES[4][1])
];

function makeCollector(compressionLevel) {
  const parts = [];
  const names = [];
  const errors = [];
  const collector = createZipPartCollector({
    budgetBytes: 64 * 1024 * 1024,
    compressionLevel,
    dirName: '漫画_📚_dir',
    getImageMeta: (index) => ZIP_METAS[index] || { base: 'fallback-' + index + '.bin', prefix: '' },
    onNameAllocated: (index, name) => names.push({ index, name }),
    onPart: (part) => parts.push({
      partNumber: part.partNumber,
      multi: part.multi,
      isFinal: part.isFinal,
      entryCount: part.entryCount,
      bytes: part.bytes,
      indices: part.indices.slice(),
      blob: part.blob
    }),
    onError: (error) => errors.push(String((error && error.message) || error))
  });
  return { collector, parts, names, errors };
}

async function collectZip(compressionLevel) {
  const { collector, parts, names, errors } = makeCollector(compressionLevel);
  for (let i = 0; i < ZIP_CONTENTS.length; i++) collector.add(i, ZIP_CONTENTS[i]);
  const snapshot = await collector.snapshot();
  const snapshotBytes = await blobBytes(snapshot.blob);
  const finalized = await collector.finalize();
  const partBytes = await blobBytes(parts[0].blob);
  return { snapshot, snapshotBytes, finalized, parts, partBytes, names, errors };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('encodeUtf8', () => {
  it('encodes ASCII, CJK, emoji and mixed text as UTF-8', () => {
    for (const [label, text] of SAMPLES) {
      const bytes = encodeUtf8(text);
      const expected = utf8(text);
      expect(Array.from(bytes), label).toEqual(Array.from(expected));
    }
  });

  it('encodes astral characters as 4-byte sequences and keeps BMP widths', () => {
    expect(Array.from(encodeUtf8('A'))).toEqual([0x41]);
    expect(Array.from(encodeUtf8('é'))).toEqual([0xc3, 0xa9]);
    expect(Array.from(encodeUtf8('中'))).toEqual([0xe4, 0xb8, 0xad]);
    expect(Array.from(encodeUtf8('😀'))).toEqual([0xf0, 0x9f, 0x98, 0x80]);
    expect(Array.from(encodeUtf8('𠮷'))).toEqual([0xf0, 0xa0, 0xae, 0xb7]);
  });

  it('normalizes nullish input to an empty string', () => {
    expect(encodeUtf8(null).length).toBe(0);
    expect(encodeUtf8(undefined).length).toBe(0);
    expect(Array.from(encodeUtf8(''))).toEqual([]);
  });
});

describe('page entries encode strings with the shared UTF-8 encoder', () => {
  it('produces identical STORE and DEFLATE payload bytes and CRC32 for every sample', async () => {
    for (const [label, text] of SAMPLES) {
      const expected = utf8(text);
      const store = createPageEntry(text, 0);
      const storeBytes = await blobBytes(store.blob);
      expect(Array.from(storeBytes), label).toEqual(Array.from(expected));
      expect(store.size, label).toBe(expected.length);
      expect(store.crc32, label).toBe(crc32(expected));

      const deflate = createPageEntry(text, 6);
      expect(Array.from(deflate.data), label).toEqual(Array.from(expected));
      expect(deflate.size, label).toBe(expected.length);
    }
  });

  it('keeps long unicode filenames and special characters intact in entry names', () => {
    const { collector, names, errors } = makeCollector(0);
    for (let i = 0; i < ZIP_CONTENTS.length; i++) collector.add(i, ZIP_CONTENTS[i]);
    expect(errors).toEqual([]);
    expect(names.map((item) => item.name)).toEqual(ZIP_METAS.map((meta) => (meta.prefix || '') + meta.base));
    expect(names[4].name).toBe('05_emoji_😀📚𠮷.jpg');
    expect(names[6].name.length).toBeGreaterThan(150);
  });
});

describe('ZIP output is byte-for-byte stable', () => {
  it('matches the reference STORE archive bytes for unicode names and mixed contents', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 30, 12, 0, 0));
    const result = await collectZip(0);
    expect(result.errors).toEqual([]);
    expect(result.finalized).toEqual({ saved: true, parts: 1 });
    expect(result.parts[0].entryCount).toBe(ZIP_CONTENTS.length);
    expect(result.snapshotBytes.length).toBe(3792);
    expect(result.partBytes.length).toBe(3792);
    expect(sha256(result.snapshotBytes)).toBe('ec9ce87dfcec9f5d5b4614940b87c927303bb2048a6383540162f7939e47fabd');
    expect(sha256(result.partBytes)).toBe('ec9ce87dfcec9f5d5b4614940b87c927303bb2048a6383540162f7939e47fabd');
    expect(result.names.map((item) => item.name)).toContain('06_special <>&"\'\\/:*?|.txt');
    const zip = await JSZip.loadAsync(result.partBytes);
    const names = Object.keys(zip.files);
    expect(names).toContain('漫画_📚_dir/');
    expect(names).toContain('漫画_📚_dir/05_emoji_😀📚𠮷.jpg');
    expect(names).toContain("漫画_📚_dir/06_special --&-'-----.txt");
    const emojiEntry = await zip.file('漫画_📚_dir/05_emoji_😀📚𠮷.jpg').async('uint8array');
    expect(Array.from(emojiEntry)).toEqual(Array.from(utf8(SAMPLES[4][1])));
  });

  it('matches the reference DEFLATE archive bytes for unicode names and mixed contents', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(Date.UTC(2026, 11, 30, 12, 0, 0)));
    const result = await collectZip(6);
    expect(result.errors).toEqual([]);
    expect(result.finalized).toEqual({ saved: true, parts: 1 });
    expect(result.parts[0].entryCount).toBe(ZIP_CONTENTS.length);
    expect(result.snapshotBytes.length).toBe(3121);
    expect(result.partBytes.length).toBe(3121);
    expect(sha256(result.snapshotBytes)).toBe('95b1457ec7f22220b0fa3da7144134360808359f85254198e8dfd978b4ee1a68');
    expect(sha256(result.partBytes)).toBe('95b1457ec7f22220b0fa3da7144134360808359f85254198e8dfd978b4ee1a68');
    const zip = await JSZip.loadAsync(result.partBytes);
    const longName = '漫画_📚_dir/' + '07_' + 'a'.repeat(150) + '_中文_😀.jpg';
    expect(zip.files[longName]).toBeDefined();
    const mixedEntry = await zip.file(longName).async('uint8array');
    expect(Array.from(mixedEntry)).toEqual(Array.from(utf8(ZIP_CONTENTS[6])));
  });

  it('round-trips unicode entry names through the store writer', async () => {
    const fixed = new Date(2024, 0, 2, 3, 4, 6);
    const writer = createStoreZipWriter({ now: () => fixed });
    writer.addDirectory('目录_📚');
    const data = utf8('内容 😀');
    writer.addEntry('目录_📚/图片_😀𠮷.jpg', new Blob([data]), data.length, crc32(data));
    expect(writer.getEntryNames()).toEqual(['目录_📚/', '目录_📚/图片_😀𠮷.jpg']);
    const zip = await JSZip.loadAsync(await blobBytes(writer.close()));
    expect(Array.from(await zip.file('目录_📚/图片_😀𠮷.jpg').async('uint8array'))).toEqual(Array.from(data));
  });
});

describe('encodeUtf8 fallback without TextEncoder', () => {
  it('encodes surrogate pairs correctly in the hand-written fallback', async () => {
    vi.resetModules();
    const originalTextEncoder = globalThis.TextEncoder;
    try {
      delete globalThis.TextEncoder;
      expect(typeof TextEncoder).toBe('undefined');
      const writer = await import('../src/core/zip/store-zip-writer.js');
      const parts = await import('../src/core/zip/zip-parts.js');
      expect(Array.from(writer.encodeUtf8('A'))).toEqual([0x41]);
      expect(Array.from(writer.encodeUtf8('中'))).toEqual([0xe4, 0xb8, 0xad]);
      expect(Array.from(writer.encodeUtf8('😀'))).toEqual([0xf0, 0x9f, 0x98, 0x80]);
      expect(Array.from(writer.encodeUtf8('A😀𠮷'))).toEqual([0x41, 0xf0, 0x9f, 0x98, 0x80, 0xf0, 0xa0, 0xae, 0xb7]);
      const text = 'ASCII-中文-日本語-한국어-😀📚𠮷';
      const expected = [0x41, 0x53, 0x43, 0x49, 0x49, 0x2d, 0xe4, 0xb8, 0xad, 0xe6, 0x96, 0x87, 0x2d, 0xe6, 0x97, 0xa5, 0xe6, 0x9c, 0xac, 0xe8, 0xaa, 0x9e, 0x2d, 0xed, 0x95, 0x9c, 0xea, 0xb5, 0xad, 0xec, 0x96, 0xb4, 0x2d, 0xf0, 0x9f, 0x98, 0x80, 0xf0, 0x9f, 0x93, 0x9a, 0xf0, 0xa0, 0xae, 0xb7];
      expect(Array.from(writer.encodeUtf8(text))).toEqual(expected);
      const store = parts.createPageEntry(text, 0);
      const storeBytes = new Uint8Array(await store.blob.arrayBuffer());
      expect(Array.from(storeBytes)).toEqual(expected);
      expect(store.size).toBe(expected.length);
      expect(store.crc32).toBe(writer.crc32(new Uint8Array(expected)));
      const deflate = parts.createPageEntry(text, 6);
      expect(Array.from(deflate.data)).toEqual(expected);
      expect(deflate.size).toBe(expected.length);
    } finally {
      globalThis.TextEncoder = originalTextEncoder;
      vi.resetModules();
    }
  });
});
