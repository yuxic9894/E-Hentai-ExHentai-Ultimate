import { describe, it, expect, afterEach, vi } from 'vitest';
import vm from 'node:vm';
import JSZip from 'jszip';
import { createGenerateConfig, buildZipStream, clearZip, normalizeZipData } from '../src/core/zip/zip-builder.js';

const originalDateDescriptor = Object.getOwnPropertyDescriptor(JSZip.defaults, 'date');

afterEach(() => {
  if (originalDateDescriptor) {
    Object.defineProperty(JSZip.defaults, 'date', originalDateDescriptor);
  } else {
    delete JSZip.defaults.date;
  }
});

function concatChunks(chunks) {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function collectStream(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    const metas = [];
    stream
      .on('data', (data, meta) => {
        chunks.push(data);
        metas.push(meta);
      })
      .on('error', reject)
      .on('end', () => resolve({ chunks, metas }));
    stream.resume();
  });
}

function compressionMagic(loadedZip, name) {
  return loadedZip.files[name]._data.compression.magic.charCodeAt(0);
}

describe('createGenerateConfig', () => {
  it('uses STORE and defaults when compression is disabled', () => {
    const config = createGenerateConfig({}, '');
    expect(config.type).toBe('arraybuffer');
    expect(config.compression).toBe('STORE');
    expect(config.compressionOptions).toEqual({ level: 1 });
    expect(config.streamFiles).toBe(false);
    expect(config.comment).toBeUndefined();
  });

  it('uses DEFLATE with the configured level', () => {
    const config = createGenerateConfig({ 'compression-level': 5 }, '');
    expect(config.compression).toBe('DEFLATE');
    expect(config.compressionOptions).toEqual({ level: 5 });
  });

  it('clamps compression level to 1..9', () => {
    expect(createGenerateConfig({ 'compression-level': 99 }, '').compressionOptions).toEqual({ level: 9 });
    expect(createGenerateConfig({ 'compression-level': 9 }, '').compressionOptions).toEqual({ level: 9 });
  });

  it('enables streamFiles when file-descriptor is set', () => {
    expect(createGenerateConfig({ 'file-descriptor': true }, '').streamFiles).toBe(true);
    expect(createGenerateConfig({ 'file-descriptor': false }, '').streamFiles).toBe(false);
  });

  it('sets a CRLF zip comment when save-info is comment', () => {
    const config = createGenerateConfig({ 'save-info': 'comment' }, 'line1\nline2');
    expect(config.comment).toBe('line1\r\nline2');
    expect(createGenerateConfig({ 'save-info': 'comment' }, undefined).comment).toBe('');
    expect(createGenerateConfig({ 'save-info': 'file' }, 'line1\nline2').comment).toBeUndefined();
  });
});

describe('clearZip', () => {
  it('removes every file entry', () => {
    const zip = new JSZip();
    zip.folder('dir').file('a.txt', 'a');
    zip.file('b.txt', 'b');
    expect(zip.file(/.*/).length).toBe(2);

    clearZip(zip);

    expect(zip.file(/.*/)).toEqual([]);
    expect(zip.files['dir/a.txt']).toBeUndefined();
    expect(zip.files['b.txt']).toBeUndefined();
  });

  it('ignores missing zip instances', () => {
    expect(() => clearZip(null)).not.toThrow();
    expect(() => clearZip(undefined)).not.toThrow();
  });
});

describe('normalizeZipData', () => {
  it('keeps strings, Blobs and Files as-is', () => {
    expect(normalizeZipData('hello')).toBe('hello');
    const blob = new Blob(['abc'], { type: 'image/jpeg' });
    expect(normalizeZipData(blob)).toBe(blob);
    const file = new File(['abc'], '001.jpg', { type: 'image/jpeg' });
    expect(normalizeZipData(file)).toBe(file);
  });

  it('converts ArrayBuffers and typed array views to Uint8Array', () => {
    const buffer = new Uint8Array([1, 2, 3, 4]).buffer;
    const fromBuffer = normalizeZipData(buffer);
    expect(fromBuffer).toBeInstanceOf(Uint8Array);
    expect(Array.from(fromBuffer)).toEqual([1, 2, 3, 4]);

    const backing = new Uint8Array([9, 8, 7, 6, 5]);
    const view = new Uint8Array(backing.buffer, 1, 3);
    const fromView = normalizeZipData(view);
    expect(fromView).toBeInstanceOf(Uint8Array);
    expect(Array.from(fromView)).toEqual([8, 7, 6]);

    const dataView = new DataView(backing.buffer, 2, 2);
    expect(Array.from(normalizeZipData(dataView))).toEqual([7, 6]);
  });

  it('converts cross-realm ArrayBuffers and typed arrays', () => {
    const crossBuffer = vm.runInNewContext('new ArrayBuffer(4)');
    new Uint8Array(crossBuffer).set([10, 20, 30, 40]);
    expect(crossBuffer instanceof ArrayBuffer).toBe(false);
    const normalizedBuffer = normalizeZipData(crossBuffer);
    expect(normalizedBuffer).toBeInstanceOf(Uint8Array);
    expect(Array.from(normalizedBuffer)).toEqual([10, 20, 30, 40]);

    const crossView = vm.runInNewContext('new Uint8Array([5, 6, 7])');
    expect(crossView instanceof Uint8Array).toBe(false);
    const normalizedView = normalizeZipData(crossView);
    expect(normalizedView).toBeInstanceOf(Uint8Array);
    expect(Array.from(normalizedView)).toEqual([5, 6, 7]);
  });

  it('returns null for missing or unsupported values', () => {
    expect(normalizeZipData(undefined)).toBeNull();
    expect(normalizeZipData(null)).toBeNull();
    expect(normalizeZipData(42)).toBeNull();
    expect(normalizeZipData({})).toBeNull();
    expect(normalizeZipData([1, 2, 3])).toBeNull();
    expect(normalizeZipData(true)).toBeNull();
  });
});

describe('JSZip 3.10.2 zip generation', () => {
  it('adds cross-realm ArrayBuffers and typed arrays and generates a zip', async () => {
    const crossBuffer = vm.runInNewContext('new ArrayBuffer(8)');
    new Uint8Array(crossBuffer).set([1, 2, 3, 4, 5, 6, 7, 8]);
    const crossView = vm.runInNewContext('new Uint8Array([9, 10, 11])');
    expect(crossBuffer instanceof ArrayBuffer).toBe(false);
    expect(crossView instanceof Uint8Array).toBe(false);

    const zip = new JSZip();
    zip.file('cross-buffer.bin', crossBuffer);
    zip.file('cross-view.bin', crossView);
    zip.file('normalized.bin', normalizeZipData(crossBuffer));

    const ab = await zip.generateAsync(createGenerateConfig({ 'compression-level': 0 }, ''));
    const loaded = await JSZip.loadAsync(ab);
    expect(Array.from(await loaded.file('cross-buffer.bin').async('uint8array'))).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(Array.from(await loaded.file('cross-view.bin').async('uint8array'))).toEqual([9, 10, 11]);
    expect(Array.from(await loaded.file('normalized.bin').async('uint8array'))).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('generates STORE and DEFLATE archives with matching content', async () => {
    const zip = new JSZip();
    const content = 'hello world '.repeat(200);
    zip.file('a.txt', content);

    const storeAb = await zip.generateAsync(createGenerateConfig({ 'compression-level': 0 }, ''));
    const deflateAb = await zip.generateAsync(createGenerateConfig({ 'compression-level': 5 }, ''));

    const storeLoaded = await JSZip.loadAsync(storeAb);
    const deflateLoaded = await JSZip.loadAsync(deflateAb);

    expect(compressionMagic(storeLoaded, 'a.txt')).toBe(0);
    expect(compressionMagic(deflateLoaded, 'a.txt')).toBe(8);
    expect(await storeLoaded.file('a.txt').async('string')).toBe(content);
    expect(await deflateLoaded.file('a.txt').async('string')).toBe(content);
    expect(deflateAb.byteLength).toBeLessThan(storeAb.byteLength);
  });

  it('keeps the zip comment and streamFiles output readable', async () => {
    const zip = new JSZip();
    zip.folder('dir').file('a.txt', 'alpha');
    zip.file('b.txt', 'beta');

    const ab = await zip.generateAsync(createGenerateConfig({
      'compression-level': 0,
      'file-descriptor': true,
      'save-info': 'comment',
    }, 'line1\nline2'));

    const loaded = await JSZip.loadAsync(ab);
    expect(loaded.comment).toBe('line1\r\nline2');
    expect(await loaded.file('dir/a.txt').async('string')).toBe('alpha');
    expect(await loaded.file('b.txt').async('string')).toBe('beta');
  });

  it('supports zip.file(regex), zip.remove and zip.folder', () => {
    const zip = new JSZip();
    zip.folder('dir').file('a.txt', 'a');
    zip.file('b.txt', 'b');

    expect(zip.file(/.*/).map((file) => file.name).sort()).toEqual(['b.txt', 'dir/a.txt']);
    expect(zip.files['dir/']).toBeDefined();
    zip.remove('dir/a.txt');
    expect(zip.file('dir/a.txt')).toBeNull();
    expect(zip.files['dir/']).toBeDefined();
  });

  it('respects a JSZip.defaults.date getter override', async () => {
    const fixed = new Date(Date.UTC(2024, 0, 2, 3, 4, 6));
    const getter = vi.fn(() => new Date(fixed.getTime()));
    Object.defineProperty(JSZip.defaults, 'date', { get: getter });

    const zip = new JSZip();
    zip.file('a.txt', 'hello');

    expect(getter).toHaveBeenCalled();
    expect(zip.file('a.txt').date.getTime()).toBe(fixed.getTime());

    const ab = await zip.generateAsync(createGenerateConfig({ 'compression-level': 0 }, ''));
    const loaded = await JSZip.loadAsync(ab);
    expect(loaded.file('a.txt').date.getTime()).toBe(fixed.getTime());
  });
});

describe('buildZipStream', () => {
  it('streams chunks that match generateAsync output and reports progress', async () => {
    const zip = new JSZip();
    zip.file('a.txt', 'A'.repeat(40 * 1024));
    zip.file('b.txt', 'B'.repeat(40 * 1024));
    const config = createGenerateConfig({ 'compression-level': 0 }, '');
    const expected = new Uint8Array(await zip.generateAsync(config));
    const progress = [];

    const stream = buildZipStream(zip, config, (meta) => progress.push(meta));
    const { chunks, metas } = await collectStream(stream);

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk instanceof Uint8Array)).toBe(true);
    expect(concatChunks(chunks)).toEqual(expected);
    expect(progress.length).toBe(chunks.length);
    expect(progress[0]).toHaveProperty('percent');
    expect(metas.length).toBe(chunks.length);
  });

  it('streams DEFLATE archives with streamFiles and comment', async () => {
    const zip = new JSZip();
    zip.file('a.txt', 'compress me '.repeat(500));
    const config = createGenerateConfig({
      'compression-level': 6,
      'file-descriptor': true,
      'save-info': 'comment',
    }, 'stream comment');

    const { chunks } = await collectStream(buildZipStream(zip, config));
    const loaded = await JSZip.loadAsync(concatChunks(chunks));

    expect(loaded.comment).toBe('stream comment');
    expect(compressionMagic(loaded, 'a.txt')).toBe(8);
    expect(await loaded.file('a.txt').async('string')).toBe('compress me '.repeat(500));
  });

  it('supports pausing and resuming without losing chunks', async () => {
    const zip = new JSZip();
    zip.file('big.bin', new Uint8Array(100 * 1024).fill(7));
    const config = createGenerateConfig({ 'compression-level': 0 }, '');
    const expected = new Uint8Array(await zip.generateAsync(config));
    const stream = zip.generateInternalStream(config);
    const chunks = [];

    await new Promise((resolve, reject) => {
      stream
        .on('data', (chunk) => {
          chunks.push(chunk);
          stream.pause();
          setTimeout(() => stream.resume(), 0);
        })
        .on('error', reject)
        .on('end', resolve);
      stream.resume();
    });

    expect(chunks.length).toBeGreaterThan(1);
    expect(concatChunks(chunks)).toEqual(expected);
  });

  it('emits an error for invalid compression methods', async () => {
    const zip = new JSZip();
    zip.file('a.txt', 'a');
    const stream = buildZipStream(zip, { type: 'arraybuffer', compression: 'BOGUS' });
    await expect(collectStream(stream)).rejects.toThrow(/not a valid compression/);
  });
});
