import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import { crc32, createStoreZipWriter } from '../src/core/zip/store-zip-writer.js';

function referenceCrc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let k = 0; k < 8; k++) {
      crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function textBytes(text) {
  return new TextEncoder().encode(text);
}

async function loadZip(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  return JSZip.loadAsync(new Uint8Array(arrayBuffer));
}

describe('crc32', () => {
  it('matches known CRC-32 test vectors', () => {
    expect(crc32(new Uint8Array(0))).toBe(0);
    expect(crc32(textBytes('123456789'))).toBe(0xcbf43926);
    expect(crc32(textBytes('The quick brown fox jumps over the lazy dog'))).toBe(0x414fa339);
  });

  it('matches a bitwise reference for arbitrary lengths around slice boundaries', () => {
    for (let length = 0; length < 64; length++) {
      const bytes = new Uint8Array(length);
      for (let i = 0; i < length; i++) bytes[i] = (i * 37 + length * 11) & 0xff;
      expect(crc32(bytes), `length ${length}`).toBe(referenceCrc32(bytes));
    }
    const big = new Uint8Array(4099);
    for (let i = 0; i < big.length; i++) big[i] = (i * 131 + 7) & 0xff;
    expect(crc32(big)).toBe(referenceCrc32(big));
  });

  it('supports seeding and returns unsigned 32-bit values', () => {
    const bytes = textBytes('hello');
    const first = crc32(bytes);
    expect(first).toBe(referenceCrc32(bytes));
    expect(first).toBeGreaterThanOrEqual(0);
    const second = crc32(textBytes(' world'), first);
    expect(second).toBe(crc32(textBytes('hello world')));
  });
});

describe('createStoreZipWriter', () => {
  it('builds a STORE zip with directory entry and UTF-8 names readable by JSZip', async () => {
    const fixed = new Date(2024, 0, 2, 3, 4, 6);
    const writer = createStoreZipWriter({ now: () => fixed });
    writer.addDirectory('目录');
    const a = new Uint8Array([1, 2, 3, 4]);
    const b = new Uint8Array([9, 8, 7, 6, 5]);
    writer.addEntry('目录/一.jpg', new Blob([a]), a.length, crc32(a));
    writer.addEntry('目录/two.bin', new Blob([b]), b.length, crc32(b));
    const blob = writer.close();

    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('application/zip');
    expect(writer.isClosed()).toBe(true);
    expect(writer.getEntryCount()).toBe(3);
    expect(writer.getDataBytes()).toBe(a.length + b.length);
    expect(writer.getEntryNames()).toEqual(['目录/', '目录/一.jpg', '目录/two.bin']);

    const zip = await loadZip(blob);
    expect(Object.keys(zip.files).sort()).toEqual(['目录/', '目录/two.bin', '目录/一.jpg'].sort());
    expect(zip.files['目录/'].dir).toBe(true);
    expect(Array.from(await zip.file('目录/一.jpg').async('uint8array'))).toEqual([1, 2, 3, 4]);
    expect(Array.from(await zip.file('目录/two.bin').async('uint8array'))).toEqual([9, 8, 7, 6, 5]);
    expect(zip.files['目录/一.jpg']._data.compression.magic).toBe('\x00\x00');
    const entryDate = zip.file('目录/一.jpg').date;
    expect([
      entryDate.getUTCFullYear(),
      entryDate.getUTCMonth(),
      entryDate.getUTCDate(),
      entryDate.getUTCHours(),
      entryDate.getUTCMinutes(),
      entryDate.getUTCSeconds()
    ]).toEqual([2024, 0, 2, 3, 4, 6]);
  });

  it('supports empty entries and empty archives', async () => {
    const writer = createStoreZipWriter({});
    writer.addEntry('empty.txt', null, 0, 0);
    const zip = await loadZip(writer.close());
    expect(await zip.file('empty.txt').async('string')).toBe('');

    const emptyWriter = createStoreZipWriter({});
    const emptyZip = await loadZip(emptyWriter.close());
    expect(Object.keys(emptyZip.files)).toEqual([]);
  });

  it('rejects duplicate names, invalid names, oversized entries and writes after close', () => {
    const writer = createStoreZipWriter({});
    const data = new Uint8Array([1]);
    writer.addEntry('a.bin', new Blob([data]), 1, crc32(data));
    expect(() => writer.addEntry('a.bin', new Blob([data]), 1, crc32(data))).toThrow(/Duplicate/);
    expect(() => writer.addEntry('', new Blob([data]), 1, crc32(data))).toThrow(/non-empty/);
    expect(() => writer.addEntry('big.bin', new Blob([data]), 0x100000000, 0)).toThrow(/too large/);
    expect(() => writer.addEntry('missing.bin', null, 10, 0)).toThrow(/data is missing/);
    writer.close();
    expect(() => writer.addEntry('late.bin', new Blob([data]), 1, crc32(data))).toThrow(/closed/);
  });

  it('close is idempotent and dispose releases references', async () => {
    const writer = createStoreZipWriter({});
    const data = new Uint8Array([5, 6, 7]);
    writer.addEntry('x.bin', new Blob([data]), 3, crc32(data));
    const first = writer.close();
    expect(writer.close()).toBe(first);
    const zip = await loadZip(first);
    expect(Array.from(await zip.file('x.bin').async('uint8array'))).toEqual([5, 6, 7]);
    writer.dispose();
    expect(writer.getEntryNames()).toEqual([]);
    expect(writer.getEntryCount()).toBe(0);
  });

  it('writes a UTF-8 archive comment into the EOCD readable by JSZip', async () => {
    const writer = createStoreZipWriter({});
    const data = new Uint8Array([1, 2, 3]);
    writer.addEntry('a.bin', new Blob([data]), data.length, crc32(data));
    expect(writer.setComment('标题 / Title\nhttps://e-hentai.org/g/1/a/')).toBe(new TextEncoder().encode('标题 / Title\nhttps://e-hentai.org/g/1/a/').length);
    const zip = await loadZip(writer.close());
    expect(zip.comment).toBe('标题 / Title\nhttps://e-hentai.org/g/1/a/');
    expect(Array.from(await zip.file('a.bin').async('uint8array'))).toEqual([1, 2, 3]);
  });

  it('supports comments on empty archives and clearing the comment', async () => {
    const empty = createStoreZipWriter({});
    empty.setComment('summary');
    expect((await loadZip(empty.close())).comment).toBe('summary');

    const cleared = createStoreZipWriter({});
    cleared.setComment('first');
    expect(cleared.setComment('')).toBe(0);
    expect((await loadZip(cleared.close())).comment).toBeNull();
  });

  it('rejects comments over 65535 bytes and comment changes after close', () => {
    const writer = createStoreZipWriter({});
    expect(() => writer.setComment('a'.repeat(65535))).not.toThrow();
    expect(() => writer.setComment('a'.repeat(65536))).toThrow(/comment/);
    expect(() => writer.setComment('汉'.repeat(21846))).toThrow(/comment/);
    expect(() => writer.setComment('汉'.repeat(21845))).not.toThrow();
    writer.close();
    expect(() => writer.setComment('late')).toThrow(/closed/);
  });

  it('accepts ArrayBuffer, typed array views and Blob parts without copying data into headers', async () => {
    const writer = createStoreZipWriter({});
    const buffer = new Uint8Array([1, 2, 3, 4, 5, 6]).buffer;
    const view = new Uint8Array(buffer, 2, 3);
    const blobData = new Blob([new Uint8Array([7, 8])]);
    writer.addEntry('view.bin', view, view.byteLength, crc32(view));
    writer.addEntry('buffer.bin', buffer, buffer.byteLength, crc32(new Uint8Array(buffer)));
    writer.addEntry('blob.bin', blobData, 2, crc32(new Uint8Array([7, 8])));
    const zip = await loadZip(writer.close());
    expect(Array.from(await zip.file('view.bin').async('uint8array'))).toEqual([3, 4, 5]);
    expect(Array.from(await zip.file('buffer.bin').async('uint8array'))).toEqual([1, 2, 3, 4, 5, 6]);
    expect(Array.from(await zip.file('blob.bin').async('uint8array'))).toEqual([7, 8]);
  });
});
