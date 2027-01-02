import { describe, it, expect } from 'vitest';
import vm from 'node:vm';
import JSZip from 'jszip';
import {
  ZIP_PART_MAX_BYTES,
  resolveZipPartBudgetBytes,
  estimateZipPartCount,
  formatZipPartName
} from '../src/core/zip/part-policy.js';
import {
  createPageEntry,
  isPageEntry,
  createZipPartCollector
} from '../src/core/zip/zip-parts.js';
import { crc32 } from '../src/core/zip/store-zip-writer.js';

function makeBytes(text) {
  return new TextEncoder().encode(text);
}

function fillBytes(length, seed = 1) {
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i++) bytes[i] = (i * 31 + seed * 17) & 0xff;
  return bytes;
}

function makeCollector(options = {}) {
  const metas = options.metas || {};
  const parts = [];
  const released = [];
  const allocated = [];
  const errors = [];
  const collector = createZipPartCollector({
    budgetBytes: options.budgetBytes === undefined ? 1024 * 1024 : options.budgetBytes,
    compressionLevel: options.compressionLevel === undefined ? 0 : options.compressionLevel,
    dirName: options.dirName === undefined ? 'dir' : options.dirName,
    metaFiles: options.metaFiles,
    comment: options.comment,
    getImageMeta: (index) => metas[index] || { base: `img_${index + 1}.jpg`, prefix: '' },
    onNameAllocated: (index, name) => allocated.push({ index, name }),
    onPart: (part) => {
      parts.push({
        partNumber: part.partNumber,
        multi: part.multi,
        isFinal: part.isFinal,
        entryCount: part.entryCount,
        bytes: part.bytes,
        indices: part.indices.slice(),
        blob: part.blob
      });
    },
    onRelease: (indices) => released.push(indices.slice()),
    onError: (error) => errors.push(error)
  });
  return { collector, parts, released, allocated, errors };
}

async function readZip(blob) {
  const ab = await blob.arrayBuffer();
  return JSZip.loadAsync(new Uint8Array(ab));
}

function flushAsync() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function entryNamesInOrder(blob) {
  const zip = await readZip(blob);
  const names = [];
  for (const [name, file] of Object.entries(zip.files)) {
    if (!file.dir) names.push(name);
  }
  return names;
}

describe('zip part policy', () => {
  it('uses a conservative 768 MB default when deviceMemory is unavailable (Safari)', () => {
    expect(ZIP_PART_MAX_BYTES).toBe(768 * 1024 * 1024);
    expect(resolveZipPartBudgetBytes(undefined)).toBe(768 * 1024 * 1024);
    expect(resolveZipPartBudgetBytes(null)).toBe(768 * 1024 * 1024);
    expect(resolveZipPartBudgetBytes(0)).toBe(768 * 1024 * 1024);
    expect(resolveZipPartBudgetBytes('unknown')).toBe(768 * 1024 * 1024);
  });

  it('scales the part budget with reported device memory', () => {
    expect(resolveZipPartBudgetBytes(0.5)).toBe(384 * 1024 * 1024);
    expect(resolveZipPartBudgetBytes(2)).toBe(384 * 1024 * 1024);
    expect(resolveZipPartBudgetBytes(4)).toBe(512 * 1024 * 1024);
    expect(resolveZipPartBudgetBytes(6)).toBe(768 * 1024 * 1024);
    expect(resolveZipPartBudgetBytes(8)).toBe(1024 * 1024 * 1024);
  });

  it('estimates part count from estimated bytes and budget', () => {
    const budget = 768 * 1024 * 1024;
    expect(estimateZipPartCount(0, budget)).toBe(1);
    expect(estimateZipPartCount(budget, budget)).toBe(1);
    expect(estimateZipPartCount(budget + 1, budget)).toBe(2);
    expect(estimateZipPartCount(budget * 3, budget)).toBe(3);
    expect(estimateZipPartCount(budget * 2.5, budget)).toBe(3);
    expect(estimateZipPartCount(budget + 1, 0)).toBe(2);
  });

  it('formats deterministic part names', () => {
    expect(formatZipPartName('Gallery', 1)).toBe('Gallery.part1.zip');
    expect(formatZipPartName('Gallery', 12)).toBe('Gallery.part12.zip');
  });
});

describe('page entries', () => {
  it('creates STORE entries with a Blob copy and CRC32, releasing the ArrayBuffer view', () => {
    const bytes = makeBytes('hello zip');
    const entry = createPageEntry(bytes.buffer.slice(0), 0);
    expect(entry).toMatchObject({ zipEntry: true, mode: 'store', size: 9, crc32: crc32(bytes) });
    expect(entry.blob).toBeInstanceOf(Blob);
    expect(entry.bytes).toBeUndefined();
  });

  it('handles typed array views, strings and cross-realm buffers', async () => {
    const backing = new Uint8Array([0, 1, 2, 3, 4, 5]);
    const viewEntry = createPageEntry(new Uint8Array(backing.buffer, 2, 3), 0);
    expect(viewEntry.size).toBe(3);
    expect(viewEntry.crc32).toBe(crc32(new Uint8Array([2, 3, 4])));
    expect(Array.from(new Uint8Array(await viewEntry.blob.arrayBuffer()))).toEqual([2, 3, 4]);

    const stringEntry = createPageEntry('abc', 0);
    expect(stringEntry.size).toBe(3);
    expect(stringEntry.crc32).toBe(crc32(makeBytes('abc')));

    const cross = vm.runInNewContext('new ArrayBuffer(4)');
    new Uint8Array(cross).set([9, 8, 7, 6]);
    const crossEntry = createPageEntry(cross, 0);
    expect(crossEntry.size).toBe(4);
    expect(Array.from(new Uint8Array(await crossEntry.blob.arrayBuffer()))).toEqual([9, 8, 7, 6]);
  });

  it('creates DEFLATE entries keeping raw bytes for JSZip', () => {
    const bytes = makeBytes('deflate me');
    const entry = createPageEntry(bytes, 5);
    expect(entry).toMatchObject({ zipEntry: true, mode: 'deflate', size: 10 });
    expect(entry.data).toBeInstanceOf(Uint8Array);
    expect(entry.blob).toBeUndefined();
  });

  it('rejects unsupported inputs and validates entries', () => {
    expect(createPageEntry(undefined, 0)).toBeNull();
    expect(createPageEntry(null, 0)).toBeNull();
    expect(createPageEntry({ not: 'supported' }, 0)).toBeNull();
    expect(createPageEntry(new Blob(['x']), 0)).toBeNull();
    expect(createPageEntry(42, 5)).toBeNull();

    const storeEntry = createPageEntry(makeBytes('a'), 0);
    expect(isPageEntry(storeEntry)).toBe(true);
    expect(isPageEntry(new ArrayBuffer(4))).toBe(true);
    expect(isPageEntry('text')).toBe(true);
    expect(isPageEntry(new Blob(['x']))).toBe(true);
    expect(isPageEntry(undefined)).toBe(false);
    expect(isPageEntry({ not: 'supported' })).toBe(false);
    expect(isPageEntry({ zipEntry: true, mode: 'store', blob: null, size: 1, crc32: 0 })).toBe(false);
    expect(isPageEntry({ zipEntry: true, mode: 'unknown' })).toBe(false);
  });
});

describe('createZipPartCollector STORE streaming', () => {
  it('buffers out-of-order arrivals and writes entries in page order into a single valid zip', async () => {
    const { collector, parts, released, allocated, errors } = makeCollector({ dirName: 'dir' });
    const entries = [makeBytes('page-zero'), makeBytes('page-one'), makeBytes('page-two')];
    expect(collector.add(2, createPageEntry(entries[2], 0))).toBe(true);
    expect(collector.add(0, createPageEntry(entries[0], 0))).toBe(true);
    await flushAsync();
    expect(parts.length).toBe(0);
    expect(allocated.map((a) => a.index)).toEqual([0]);
    expect(collector.add(1, createPageEntry(entries[1], 0))).toBe(true);

    const result = await collector.finalize();
    expect(result).toEqual({ saved: true, parts: 1 });
    expect(errors).toEqual([]);
    expect(parts.length).toBe(1);
    expect(parts[0].partNumber).toBe(1);
    expect(parts[0].multi).toBe(false);
    expect(parts[0].isFinal).toBe(true);
    expect(parts[0].entryCount).toBe(3);
    expect(parts[0].bytes).toBe(entries.reduce((sum, e) => sum + e.length, 0));
    expect(parts[0].indices).toEqual([0, 1, 2]);
    expect(allocated.map((a) => a.index)).toEqual([0, 1, 2]);
    expect(released).toEqual([[0, 1, 2]]);

    const zip = await readZip(parts[0].blob);
    expect(Object.keys(zip.files)).toEqual(['dir/', 'dir/img_1.jpg', 'dir/img_2.jpg', 'dir/img_3.jpg']);
    expect(await zip.file('dir/img_1.jpg').async('string')).toBe('page-zero');
    expect(await zip.file('dir/img_2.jpg').async('string')).toBe('page-one');
    expect(await zip.file('dir/img_3.jpg').async('string')).toBe('page-two');
  });

  it('splits parts when adding the next page would exceed the byte budget', async () => {
    const { collector, parts, released, errors } = makeCollector({ budgetBytes: 100, dirName: 'd' });
    for (let i = 0; i < 5; i++) collector.add(i, createPageEntry(fillBytes(40, i + 1), 0));
    const result = await collector.finalize();
    expect(result).toEqual({ saved: true, parts: 3 });
    expect(errors).toEqual([]);
    expect(parts.map((p) => p.partNumber)).toEqual([1, 2, 3]);
    expect(parts.map((p) => p.multi)).toEqual([true, true, true]);
    expect(parts.map((p) => p.isFinal)).toEqual([false, false, true]);
    expect(parts.map((p) => p.indices)).toEqual([[0, 1], [2, 3], [4]]);
    expect(parts.map((p) => p.bytes)).toEqual([80, 80, 40]);
    expect(released).toEqual([[0, 1], [2, 3], [4]]);
    for (let i = 0; i < parts.length; i++) {
      const zip = await readZip(parts[i].blob);
      const names = Object.keys(zip.files).filter((name) => !zip.files[name].dir);
      expect(names).toEqual(parts[i].indices.map((index) => `d/img_${index + 1}.jpg`));
      for (const index of parts[i].indices) {
        expect(Array.from(await zip.file(`d/img_${index + 1}.jpg`).async('uint8array'))).toEqual(Array.from(fillBytes(40, index + 1)));
      }
    }
  });

  it('releases each part as soon as it closes while later pages keep arriving', async () => {
    const { collector, parts, released } = makeCollector({ budgetBytes: 100, dirName: 'd' });
    collector.add(0, createPageEntry(fillBytes(60, 1), 0));
    collector.add(1, createPageEntry(fillBytes(60, 2), 0));
    await flushAsync();
    expect(parts.length).toBe(1);
    expect(parts[0].partNumber).toBe(1);
    expect(parts[0].multi).toBe(true);
    expect(parts[0].isFinal).toBe(false);
    expect(released).toEqual([[0]]);
    expect(collector.getPartsClosed()).toBe(1);
    expect(collector.getPartNumber()).toBe(2);

    collector.add(2, createPageEntry(fillBytes(10, 3), 0));
    await collector.finalize();
    expect(parts.length).toBe(2);
    expect(parts[1].partNumber).toBe(2);
    expect(parts[1].multi).toBe(true);
    expect(parts[1].isFinal).toBe(true);
    expect(parts[1].indices).toEqual([1, 2]);
    expect(released).toEqual([[0], [1, 2]]);
  });

  it('puts a single page larger than the budget alone in its part', async () => {
    const { collector, parts } = makeCollector({ budgetBytes: 50, dirName: '' });
    collector.add(0, createPageEntry(fillBytes(20, 1), 0));
    collector.add(1, createPageEntry(fillBytes(120, 2), 0));
    collector.add(2, createPageEntry(fillBytes(20, 3), 0));
    await collector.finalize();
    expect(parts.map((p) => p.indices)).toEqual([[0], [1], [2]]);
    expect(parts.map((p) => p.multi)).toEqual([true, true, true]);
    const zip = await readZip(parts[1].blob);
    expect(Object.keys(zip.files)).toEqual(['img_2.jpg']);
  });

  it('keeps names unique across parts, including duplicates and sanitization collisions', async () => {
    const metas = {
      0: { base: '001.jpg', prefix: '' },
      1: { base: '001.jpg', prefix: '' },
      2: { base: '001.jpg', prefix: '' },
      3: { base: 'a/b.jpg', prefix: '' },
      4: { base: 'a-b.jpg', prefix: '' }
    };
    const { collector, parts, allocated } = makeCollector({ budgetBytes: 60, dirName: 'dir', metas });
    for (let i = 0; i < 5; i++) collector.add(i, createPageEntry(fillBytes(30, i + 1), 0));
    await collector.finalize();
    expect(parts.map((p) => p.indices)).toEqual([[0, 1], [2, 3], [4]]);
    expect(allocated.map((a) => a.name)).toEqual(['001.jpg', '001 (2).jpg', '001 (3).jpg', 'a/b.jpg', 'a-b.jpg']);
    const allNames = [];
    for (const part of parts) allNames.push(...(await entryNamesInOrder(part.blob)));
    expect(allNames).toEqual([
      'dir/001.jpg',
      'dir/001 (2).jpg',
      'dir/001 (3).jpg',
      'dir/a-b.jpg',
      'dir/a-b (2).jpg'
    ]);
    expect(new Set(allNames.map((name) => name.toLowerCase())).size).toBe(allNames.length);
  });

  it('applies numbering prefixes without deduplicating', async () => {
    const metas = {
      0: { base: '001.jpg', prefix: '001-' },
      1: { base: '001.jpg', prefix: '002-' }
    };
    const { collector, parts, allocated } = makeCollector({ metas, dirName: 'dir' });
    collector.add(0, createPageEntry(makeBytes('a'), 0));
    collector.add(1, createPageEntry(makeBytes('b'), 0));
    await collector.finalize();
    expect(allocated.map((a) => a.name)).toEqual(['001-001.jpg', '002-001.jpg']);
    expect(await entryNamesInOrder(parts[0].blob)).toEqual(['dir/001-001.jpg', 'dir/002-001.jpg']);
  });

  it('skips missing indices at finalize and splits remaining pending pages by budget', async () => {
    const { collector, parts } = makeCollector({ budgetBytes: 100, dirName: 'd' });
    collector.add(1, createPageEntry(fillBytes(60, 1), 0));
    collector.add(3, createPageEntry(fillBytes(60, 2), 0));
    collector.add(4, createPageEntry(fillBytes(10, 3), 0));
    await flushAsync();
    expect(parts.length).toBe(0);
    const result = await collector.finalize();
    expect(result).toEqual({ saved: true, parts: 2 });
    expect(parts.map((p) => p.indices)).toEqual([[1], [3, 4]]);
    expect(parts.map((p) => p.multi)).toEqual([true, true]);
    expect(await entryNamesInOrder(parts[0].blob)).toEqual(['d/img_2.jpg']);
    expect(await entryNamesInOrder(parts[1].blob)).toEqual(['d/img_4.jpg', 'd/img_5.jpg']);
  });

  it('produces an empty archive with the folder entry when finalizing without pages', async () => {
    const { collector, parts, errors } = makeCollector({ dirName: 'only-dir' });
    const result = await collector.finalize();
    expect(result).toEqual({ saved: true, parts: 1 });
    expect(errors).toEqual([]);
    expect(parts.length).toBe(1);
    expect(parts[0].entryCount).toBe(0);
    expect(parts[0].multi).toBe(false);
    expect(parts[0].isFinal).toBe(true);
    const zip = await readZip(parts[0].blob);
    expect(Object.keys(zip.files)).toEqual(['only-dir/']);
  });

  it('ignores duplicate or stale indices after finalize', async () => {
    const { collector } = makeCollector();
    expect(collector.add(0, createPageEntry(makeBytes('a'), 0))).toBe(true);
    expect(collector.add(0, createPageEntry(makeBytes('b'), 0))).toBe(false);
    await collector.finalize();
    expect(collector.add(1, createPageEntry(makeBytes('c'), 0))).toBe(false);
    expect(await collector.finalize()).toEqual({ saved: true, parts: 1 });
  });

  it('accepts raw ArrayBuffers in add and converts them to entries', async () => {
    const { collector, parts } = makeCollector({ dirName: '' });
    const bytes = makeBytes('raw-buffer');
    expect(collector.add(0, bytes.buffer.slice(0))).toBe(true);
    expect(collector.add(1, { not: 'supported' })).toBe(false);
    await collector.finalize();
    const zip = await readZip(parts[0].blob);
    expect(await zip.file('img_1.jpg').async('string')).toBe('raw-buffer');
    expect(Object.keys(zip.files)).toEqual(['img_1.jpg']);
  });
});

describe('createZipPartCollector DEFLATE mode', () => {
  it('builds JSZip parts with DEFLATE compression in page order and splits by budget', async () => {
    const { collector, parts, errors } = makeCollector({ budgetBytes: 100, compressionLevel: 6, dirName: 'dir' });
    const payloads = ['A'.repeat(60), 'B'.repeat(60), 'C'.repeat(10)];
    for (let i = 0; i < payloads.length; i++) collector.add(i, createPageEntry(payloads[i], 6));
    const result = await collector.finalize();
    expect(result).toEqual({ saved: true, parts: 2 });
    expect(errors).toEqual([]);
    expect(parts.map((p) => p.indices)).toEqual([[0], [1, 2]]);
    const zip0 = await readZip(parts[0].blob);
    expect(zip0.files['dir/img_1.jpg']._data.compression.magic).toBe('\x08\x00');
    expect(await zip0.file('dir/img_1.jpg').async('string')).toBe(payloads[0]);
    const zip1 = await readZip(parts[1].blob);
    expect(await zip1.file('dir/img_2.jpg').async('string')).toBe(payloads[1]);
    expect(await zip1.file('dir/img_3.jpg').async('string')).toBe(payloads[2]);
  });
});

describe('createZipPartCollector snapshot', () => {
  it('returns null when nothing has been downloaded yet', async () => {
    const { collector } = makeCollector();
    expect(await collector.snapshot()).toBeNull();
  });

  it('snapshots current and pending entries in order without mutating the allocator state', async () => {
    const metas = {
      0: { base: '001.jpg', prefix: '' },
      1: { base: '001.jpg', prefix: '' },
      2: { base: '001.jpg', prefix: '' }
    };
    const { collector, parts, allocated } = makeCollector({ budgetBytes: 1024, dirName: 'dir', metas });
    collector.add(0, createPageEntry(makeBytes('zero'), 0));
    collector.add(2, createPageEntry(makeBytes('two'), 0));
    const snapshot = await collector.snapshot();
    expect(snapshot).toMatchObject({ partNumber: 1, multi: false, entryCount: 2, bytes: 7 });
    const snapZip = await readZip(snapshot.blob);
    expect(Object.keys(snapZip.files)).toEqual(['dir/', 'dir/001.jpg', 'dir/001 (2).jpg']);
    expect(await snapZip.file('dir/001.jpg').async('string')).toBe('zero');
    expect(await snapZip.file('dir/001 (2).jpg').async('string')).toBe('two');
    expect(allocated.map((a) => a.index)).toEqual([0]);

    collector.add(1, createPageEntry(makeBytes('one'), 0));
    await collector.finalize();
    expect(allocated.map((a) => a.name)).toEqual(['001.jpg', '001 (2).jpg', '001 (3).jpg']);
    const finalZip = await readZip(parts[0].blob);
    expect(await finalZip.file('dir/001.jpg').async('string')).toBe('zero');
    expect(await finalZip.file('dir/001 (2).jpg').async('string')).toBe('one');
    expect(await finalZip.file('dir/001 (3).jpg').async('string')).toBe('two');
  });

  it('uses the next part number and multi naming after a part has been saved', async () => {
    const { collector, parts } = makeCollector({ budgetBytes: 100, dirName: 'd' });
    collector.add(0, createPageEntry(fillBytes(60, 1), 0));
    collector.add(1, createPageEntry(fillBytes(60, 2), 0));
    await flushAsync();
    expect(parts.length).toBe(1);
    const snapshot = await collector.snapshot();
    expect(snapshot).toMatchObject({ partNumber: 2, multi: true, entryCount: 1 });
    const zip = await readZip(snapshot.blob);
    expect(Object.keys(zip.files)).toEqual(['d/', 'd/img_2.jpg']);
    expect(await collector.finalize()).toEqual({ saved: true, parts: 2 });
  });

  it('supports DEFLATE snapshots', async () => {
    const { collector } = makeCollector({ compressionLevel: 5, dirName: 'dir' });
    collector.add(0, createPageEntry('snapshot deflate', 5));
    const snapshot = await collector.snapshot();
    const zip = await readZip(snapshot.blob);
    expect(await zip.file('dir/img_1.jpg').async('string')).toBe('snapshot deflate');
  });
});

describe('createZipPartCollector skip and continuation', () => {
  it('skip flushes buffered later pages in order and keeps pending bytes bounded', async () => {
    const { collector, parts, released, errors } = makeCollector({ budgetBytes: 100, dirName: 'd' });
    collector.add(1, createPageEntry(fillBytes(40, 1), 0));
    collector.add(2, createPageEntry(fillBytes(40, 2), 0));
    collector.add(3, createPageEntry(fillBytes(40, 3), 0));
    collector.add(4, createPageEntry(fillBytes(40, 4), 0));
    expect(collector.getPendingCount()).toBe(4);
    expect(collector.getPendingBytes()).toBe(160);
    expect(collector.skip(0)).toBe(true);
    expect(collector.getPendingCount()).toBe(0);
    expect(collector.getPendingBytes()).toBe(0);
    expect(collector.getNextIndex()).toBe(5);
    await flushAsync();
    expect(parts.map((p) => p.indices)).toEqual([[1, 2]]);
    expect(released).toEqual([[1, 2]]);
    const result = await collector.finalize();
    expect(result).toEqual({ saved: true, parts: 2 });
    expect(errors).toEqual([]);
    expect(collector.getPendingBytes()).toBe(0);
    expect(parts.map((p) => p.indices)).toEqual([[1, 2], [3, 4]]);
    expect(released).toEqual([[1, 2], [3, 4]]);
    expect(released.flat()).toEqual([1, 2, 3, 4]);
  });

  it('keeps pending empty while streaming 199 pages after a skipped first page', async () => {
    const { collector, parts, released, errors } = makeCollector({ budgetBytes: 512, dirName: '' });
    expect(collector.skip(0)).toBe(true);
    let maxPending = 0;
    for (let i = 1; i < 200; i++) {
      expect(collector.add(i, createPageEntry(fillBytes(64, i), 0))).toBe(true);
      maxPending = Math.max(maxPending, collector.getPendingCount());
    }
    expect(maxPending).toBe(0);
    expect(collector.getPendingBytes()).toBe(0);
    expect(collector.getPartsClosed()).toBe(24);
    await flushAsync();
    expect(released.flat().length).toBe(192);
    const result = await collector.finalize();
    expect(result).toEqual({ saved: true, parts: 25 });
    expect(errors).toEqual([]);
    expect(released.flat()).toEqual(Array.from({ length: 199 }, (_, i) => i + 1));
    expect(parts.map((p) => p.partNumber)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    expect(parts.slice(0, -1).every((p) => !p.isFinal)).toBe(true);
    expect(parts[parts.length - 1].isFinal).toBe(true);
    expect(parts.flatMap((p) => p.indices)).toEqual(Array.from({ length: 199 }, (_, i) => i + 1));
    expect(parts.reduce((sum, p) => sum + p.entryCount, 0)).toBe(199);
    const lastZip = await readZip(parts[parts.length - 1].blob);
    expect(Object.keys(lastZip.files).filter((name) => !lastZip.files[name].dir)).toEqual([
      'img_194.jpg',
      'img_195.jpg',
      'img_196.jpg',
      'img_197.jpg',
      'img_198.jpg',
      'img_199.jpg',
      'img_200.jpg',
    ]);
  });

  it('inserts a late recovered skipped page in index order while no part has closed', async () => {
    const { collector, parts, allocated, errors } = makeCollector({ budgetBytes: 1024, dirName: 'd' });
    expect(collector.skip(0)).toBe(true);
    expect(collector.add(1, createPageEntry(fillBytes(10, 2), 0))).toBe(true);
    expect(collector.add(2, createPageEntry(fillBytes(10, 3), 0))).toBe(true);
    expect(collector.getPartsClosed()).toBe(0);
    expect(collector.add(0, createPageEntry(fillBytes(10, 1), 0))).toBe(true);
    expect(collector.add(0, createPageEntry(fillBytes(10, 1), 0))).toBe(false);
    const result = await collector.finalize();
    expect(result).toEqual({ saved: true, parts: 1 });
    expect(errors).toEqual([]);
    expect(parts[0].indices).toEqual([0, 1, 2]);
    expect(allocated.map((a) => a.index)).toEqual([1, 2, 0]);
    const zip = await readZip(parts[0].blob);
    expect(Object.keys(zip.files)).toEqual(['d/', 'd/img_1.jpg', 'd/img_2.jpg', 'd/img_3.jpg']);
    expect(Array.from(await zip.file('d/img_1.jpg').async('uint8array'))).toEqual(Array.from(fillBytes(10, 1)));
    expect(Array.from(await zip.file('d/img_2.jpg').async('uint8array'))).toEqual(Array.from(fillBytes(10, 2)));
    expect(Array.from(await zip.file('d/img_3.jpg').async('uint8array'))).toEqual(Array.from(fillBytes(10, 3)));
  });

  it('delivers a late recovered skipped page in a continuation part after a part has closed', async () => {
    const { collector, parts, released, errors } = makeCollector({ budgetBytes: 100, dirName: 'd' });
    expect(collector.skip(0)).toBe(true);
    expect(collector.add(1, createPageEntry(fillBytes(60, 1), 0))).toBe(true);
    expect(collector.add(2, createPageEntry(fillBytes(60, 2), 0))).toBe(true);
    await flushAsync();
    expect(collector.getPartsClosed()).toBe(1);
    expect(released).toEqual([[1]]);
    expect(collector.add(0, createPageEntry(fillBytes(60, 3), 0))).toBe(true);
    const result = await collector.finalize();
    expect(result).toEqual({ saved: true, parts: 3 });
    expect(errors).toEqual([]);
    expect(parts.map((p) => p.indices)).toEqual([[1], [2], [0]]);
    expect(parts.flatMap((p) => p.indices).sort((a, b) => a - b)).toEqual([0, 1, 2]);
    expect(new Set(parts.flatMap((p) => p.indices)).size).toBe(3);
    expect(released.flat().sort((a, b) => a - b)).toEqual([0, 1, 2]);
    const recoveredZip = await readZip(parts[2].blob);
    expect(Object.keys(recoveredZip.files)).toEqual(['d/', 'd/img_1.jpg']);
    expect(Array.from(await recoveredZip.file('d/img_1.jpg').async('uint8array'))).toEqual(Array.from(fillBytes(60, 3)));
  });

  it('honors a skip scheduled ahead of the pump', async () => {
    const { collector, parts } = makeCollector({ budgetBytes: 1024, dirName: '' });
    expect(collector.skip(2)).toBe(true);
    collector.add(0, createPageEntry(fillBytes(10, 1), 0));
    collector.add(1, createPageEntry(fillBytes(10, 2), 0));
    collector.add(3, createPageEntry(fillBytes(10, 4), 0));
    await collector.finalize();
    expect(parts[0].indices).toEqual([0, 1, 3]);
    const zip = await readZip(parts[0].blob);
    expect(Object.keys(zip.files)).toEqual(['img_1.jpg', 'img_2.jpg', 'img_4.jpg']);
  });

  it('accepts a skipped page that arrives before the pump reaches it', async () => {
    const { collector, parts } = makeCollector({ budgetBytes: 1024, dirName: '' });
    expect(collector.skip(2)).toBe(true);
    collector.add(3, createPageEntry(fillBytes(10, 4), 0));
    collector.add(0, createPageEntry(fillBytes(10, 1), 0));
    expect(collector.add(2, createPageEntry(fillBytes(10, 3), 0))).toBe(true);
    collector.add(1, createPageEntry(fillBytes(10, 2), 0));
    await collector.finalize();
    expect(parts[0].indices).toEqual([0, 1, 2, 3]);
    const zip = await readZip(parts[0].blob);
    expect(Object.keys(zip.files)).toEqual(['img_1.jpg', 'img_2.jpg', 'img_3.jpg', 'img_4.jpg']);
  });

  it('resumes after a partial finalize and delivers retried pages as a continuation part', async () => {
    const { collector, parts, released, errors } = makeCollector({ budgetBytes: 200, dirName: 'd' });
    collector.add(0, createPageEntry(fillBytes(60, 1), 0));
    collector.add(1, createPageEntry(fillBytes(60, 2), 0));
    const first = await collector.finalize();
    expect(first).toEqual({ saved: true, parts: 1 });
    expect(parts.map((p) => p.indices)).toEqual([[0, 1]]);
    expect(parts[0].isFinal).toBe(true);
    expect(parts[0].multi).toBe(false);
    expect(collector.add(2, createPageEntry(fillBytes(60, 3), 0))).toBe(false);
    expect(collector.resume()).toBe(true);
    expect(collector.add(2, createPageEntry(fillBytes(60, 3), 0))).toBe(true);
    expect(collector.add(3, createPageEntry(fillBytes(60, 4), 0))).toBe(true);
    const second = await collector.finalize();
    expect(second).toEqual({ saved: true, parts: 2 });
    expect(errors).toEqual([]);
    expect(parts.map((p) => p.indices)).toEqual([[0, 1], [2, 3]]);
    expect(parts[1].partNumber).toBe(2);
    expect(parts[1].multi).toBe(true);
    expect(parts[1].isFinal).toBe(true);
    expect(released).toEqual([[0, 1], [2, 3]]);
    expect(await entryNamesInOrder(parts[1].blob)).toEqual(['d/img_3.jpg', 'd/img_4.jpg']);
  });
});

describe('createZipPartCollector gallery metadata', () => {
  const metaFiles = [
    { name: 'info.txt', content: '标题：Sample\nURL：https://e-hentai.org/g/12345/abcdef0123/\n' },
    { name: 'info.json', content: '{\n  "schemaVersion": 1,\n  "title": "Sample"\n}\n' }
  ];
  const comment = 'Sample\nhttps://e-hentai.org/g/12345/abcdef0123/';

  it('adds info.txt and info.json plus the archive comment in STORE mode', async () => {
    const { collector, parts, errors } = makeCollector({ dirName: 'dir', metaFiles, comment });
    collector.add(0, createPageEntry(makeBytes('page-zero'), 0));
    collector.add(1, createPageEntry(makeBytes('page-one'), 0));
    const result = await collector.finalize();
    expect(result).toEqual({ saved: true, parts: 1 });
    expect(errors).toEqual([]);
    expect(parts[0].entryCount).toBe(2);
    const zip = await readZip(parts[0].blob);
    expect(Object.keys(zip.files)).toEqual([
      'dir/',
      'dir/img_1.jpg',
      'dir/img_2.jpg',
      'dir/info.txt',
      'dir/info.json'
    ]);
    expect(await zip.file('dir/info.txt').async('string')).toBe(metaFiles[0].content);
    expect(await zip.file('dir/info.json').async('string')).toBe(metaFiles[1].content);
    expect(zip.comment).toBe(comment);
    expect(await zip.file('dir/img_1.jpg').async('string')).toBe('page-zero');
  });

  it('writes metadata files and comment at the archive root when dirName is empty', async () => {
    const { collector, parts } = makeCollector({ dirName: '', metaFiles, comment });
    collector.add(0, createPageEntry(makeBytes('page-zero'), 0));
    await collector.finalize();
    const zip = await readZip(parts[0].blob);
    expect(Object.keys(zip.files)).toEqual(['img_1.jpg', 'info.txt', 'info.json']);
    expect(zip.comment).toBe(comment);
  });

  it('adds metadata files and comment in DEFLATE mode', async () => {
    const { collector, parts, errors } = makeCollector({ compressionLevel: 6, dirName: 'dir', metaFiles, comment });
    collector.add(0, createPageEntry('page-zero', 6));
    const result = await collector.finalize();
    expect(result).toEqual({ saved: true, parts: 1 });
    expect(errors).toEqual([]);
    const zip = await readZip(parts[0].blob);
    expect(await zip.file('dir/info.txt').async('string')).toBe(metaFiles[0].content);
    expect(JSON.parse(await zip.file('dir/info.json').async('string'))).toEqual({ schemaVersion: 1, title: 'Sample' });
    expect(zip.comment).toBe(comment);
    expect(await zip.file('dir/img_1.jpg').async('string')).toBe('page-zero');
  });

  it('includes metadata files and comment in every split part', async () => {
    const { collector, parts, errors } = makeCollector({ budgetBytes: 100, dirName: 'd', metaFiles, comment });
    for (let i = 0; i < 5; i++) collector.add(i, createPageEntry(fillBytes(40, i + 1), 0));
    const result = await collector.finalize();
    expect(result).toEqual({ saved: true, parts: 3 });
    expect(errors).toEqual([]);
    for (const part of parts) {
      const zip = await readZip(part.blob);
      expect(await zip.file('d/info.txt').async('string')).toBe(metaFiles[0].content);
      expect(await zip.file('d/info.json').async('string')).toBe(metaFiles[1].content);
      expect(zip.comment).toBe(comment);
      expect(part.entryCount).toBe(part.indices.length);
    }
  });

  it('includes metadata files and comment in snapshots', async () => {
    const { collector } = makeCollector({ dirName: 'dir', metaFiles, comment });
    collector.add(0, createPageEntry(makeBytes('page-zero'), 0));
    const snapshot = await collector.snapshot();
    expect(snapshot.entryCount).toBe(1);
    const zip = await readZip(snapshot.blob);
    expect(await zip.file('dir/info.txt').async('string')).toBe(metaFiles[0].content);
    expect(await zip.file('dir/info.json').async('string')).toBe(metaFiles[1].content);
    expect(zip.comment).toBe(comment);
  });

  it('renames metadata files that collide with an image name', async () => {
    const metas = {
      0: { base: 'info.txt', prefix: '' },
      1: { base: 'INFO.JSON', prefix: '' }
    };
    const { collector, parts } = makeCollector({ dirName: 'dir', metas, metaFiles, comment });
    collector.add(0, createPageEntry(makeBytes('image-one'), 0));
    collector.add(1, createPageEntry(makeBytes('image-two'), 0));
    await collector.finalize();
    const zip = await readZip(parts[0].blob);
    expect(Object.keys(zip.files)).toEqual([
      'dir/',
      'dir/info.txt',
      'dir/INFO.JSON',
      'dir/info (2).txt',
      'dir/info (2).json'
    ]);
    expect(await zip.file('dir/info.txt').async('string')).toBe('image-one');
    expect(await zip.file('dir/info (2).txt').async('string')).toBe(metaFiles[0].content);
    expect(await zip.file('dir/info (2).json').async('string')).toBe(metaFiles[1].content);
    expect(zip.comment).toBe(comment);
  });

  it('adds nothing when metadata options are omitted', async () => {
    const { collector, parts } = makeCollector({ dirName: 'dir' });
    collector.add(0, createPageEntry(makeBytes('page-zero'), 0));
    await collector.finalize();
    const zip = await readZip(parts[0].blob);
    expect(Object.keys(zip.files)).toEqual(['dir/', 'dir/img_1.jpg']);
    expect(zip.comment).toBeNull();
  });
});

describe('createZipPartCollector lifecycle', () => {
  it('dispose clears pending entries without emitting parts', async () => {
    const { collector, parts } = makeCollector({ budgetBytes: 100 });
    collector.add(1, createPageEntry(fillBytes(30, 1), 0));
    expect(collector.getPendingCount()).toBe(1);
    collector.dispose();
    expect(collector.getPendingCount()).toBe(0);
    await collector.finalize();
    expect(parts.length).toBe(1);
    expect(parts[0].entryCount).toBe(0);
    expect(parts[0].indices).toEqual([]);
  });

  it('reports part errors through onError and rejects finalize', async () => {
    const errors = [];
    const collector = createZipPartCollector({
      budgetBytes: 100,
      compressionLevel: 0,
      dirName: 'd',
      getImageMeta: (index) => ({ base: `img_${index + 1}.jpg`, prefix: '' }),
      onPart: () => {
        throw new Error('save failed');
      },
      onError: (error) => errors.push(error)
    });
    collector.add(0, createPageEntry(makeBytes('a'), 0));
    await expect(collector.finalize()).rejects.toThrow('save failed');
    expect(errors.length).toBe(1);
  });
});
