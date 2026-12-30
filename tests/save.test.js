import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import JSZip from 'jszip';
import { downloadBlob, resolveRevokeDelayMs, saveWithFileSystemAccess } from '../src/core/zip/save.js';
import { isFileSystemAccessSupported, pickSaveFileHandle, createFileWriter } from '../src/core/fs/file-system-access.js';
import { createGenerateConfig, buildZipStream } from '../src/core/zip/zip-builder.js';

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

function createMockWriter(options = {}) {
  const chunks = [];
  let inFlight = 0;
  let maxInFlight = 0;
  let writeCount = 0;
  const writer = {
    chunks,
    closed: false,
    aborted: false,
    write: vi.fn(async (chunk) => {
      writeCount++;
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 0));
      inFlight--;
      if (options.failOnWrite === writeCount) {
        throw new Error('write failed');
      }
      chunks.push(chunk);
    }),
    close: vi.fn(async () => {
      if (options.failOnClose) throw new Error('close failed');
      writer.closed = true;
    }),
    abort: vi.fn(async () => {
      writer.aborted = true;
    }),
    get maxInFlight() {
      return maxInFlight;
    },
  };
  return writer;
}

function createFakeStream() {
  const listeners = { data: [], end: [], error: [] };
  const stream = {
    paused: true,
    listeners,
    on(event, fn) {
      listeners[event].push(fn);
      return stream;
    },
    pause: vi.fn(() => {
      stream.paused = true;
    }),
    resume: vi.fn(() => {
      stream.paused = false;
    }),
    emit(event, ...args) {
      listeners[event].slice().forEach((fn) => fn(...args));
    },
  };
  return stream;
}

describe('downloadBlob', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('creates an object URL, clicks a hidden download link, removes it, and revokes later', () => {
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    let clickedAnchor = null;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      clickedAnchor = this;
      expect(this.parentNode).toBe(document.body);
    });

    const blob = new Blob(['zip-bytes'], { type: 'application/zip' });
    const url = downloadBlob(blob, 'gallery.zip');

    expect(url).toBe('blob:mock-url');
    expect(createSpy).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(clickedAnchor).not.toBeNull();
    expect(clickedAnchor.download).toBe('gallery.zip');
    expect(clickedAnchor.getAttribute('href')).toBe('blob:mock-url');
    expect(clickedAnchor.hasAttribute('data-ehd-save')).toBe(true);
    expect(clickedAnchor.getAttribute('data-ehd-save')).toBe('');
    expect(clickedAnchor.style.display).toBe('none');
    expect(clickedAnchor.parentNode).toBeNull();
    expect(document.body.contains(clickedAnchor)).toBe(false);

    expect(revokeSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(59999);
    expect(revokeSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-url');
  });

  it('supports a shorter revoke delay for split zip parts', () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:part-url');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const blob = new Blob(['part-bytes'], { type: 'application/zip' });
    downloadBlob(blob, 'gallery.part1.zip', { revokeDelayMs: 5000 });

    expect(revokeSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(4999);
    expect(revokeSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:part-url');
  });

  it('scales the default revoke delay with blob size and ignores non-positive overrides', () => {
    expect(resolveRevokeDelayMs(new Blob(['tiny']))).toBe(60000);
    expect(resolveRevokeDelayMs({ size: 300 * 1024 * 1024 })).toBe(300000);
    expect(resolveRevokeDelayMs({ size: 768 * 1024 * 1024 })).toBe(768000);
    expect(resolveRevokeDelayMs({ size: 300 * 1024 * 1024 }, { revokeDelayMs: 5000 })).toBe(5000);
    expect(resolveRevokeDelayMs({ size: 300 * 1024 * 1024 }, { revokeDelayMs: 0 })).toBe(300000);
    expect(resolveRevokeDelayMs({ size: 300 * 1024 * 1024 }, { revokeDelayMs: -1 })).toBe(300000);

    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:big-url');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadBlob({ size: 300 * 1024 * 1024 }, 'gallery.part1.zip');
    vi.advanceTimersByTime(299999);
    expect(revokeSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:big-url');

    revokeSpy.mockClear();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:fallback-url');
    downloadBlob(new Blob(['x']), 'gallery.zip', { revokeDelayMs: 0 });
    vi.advanceTimersByTime(59999);
    expect(revokeSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:fallback-url');
  });

  it('revokes each object URL independently', () => {
    let counter = 0;
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:mock-${++counter}`);
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadBlob(new Blob(['a']), 'a.zip');
    vi.advanceTimersByTime(30000);
    downloadBlob(new Blob(['b']), 'b.zip');

    expect(createSpy).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(30000);
    expect(revokeSpy).toHaveBeenCalledTimes(1);
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-1');
    vi.advanceTimersByTime(30000);
    expect(revokeSpy).toHaveBeenCalledTimes(2);
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-2');
  });
});

describe('file-system-access helpers', () => {
  it('detects showSaveFilePicker support', () => {
    expect(isFileSystemAccessSupported({ showSaveFilePicker: () => {} })).toBe(true);
    expect(isFileSystemAccessSupported({})).toBe(false);
    expect(isFileSystemAccessSupported(null)).toBe(false);
  });

  it('calls showSaveFilePicker synchronously and resolves the picked handle', async () => {
    const handle = { name: 'gallery.zip' };
    const picker = vi.fn(() => Promise.resolve(handle));
    const promise = pickSaveFileHandle('gallery.zip', { showSaveFilePicker: picker });

    expect(picker).toHaveBeenCalledTimes(1);
    expect(picker).toHaveBeenCalledWith({ suggestedName: 'gallery.zip' });
    await expect(promise).resolves.toBe(handle);
  });

  it('accepts a non-promise handle result', async () => {
    const handle = { name: 'gallery.zip' };
    await expect(pickSaveFileHandle('gallery.zip', { showSaveFilePicker: () => handle })).resolves.toBe(handle);
  });

  it('falls back to null when the picker is unavailable', async () => {
    await expect(pickSaveFileHandle('gallery.zip', {})).resolves.toBeNull();
    await expect(pickSaveFileHandle('gallery.zip', null)).resolves.toBeNull();
  });

  it('falls back to null when the user cancels or the picker rejects', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const abortError = Object.assign(new Error('The user aborted a request.'), { name: 'AbortError' });
    const securityError = Object.assign(new Error('Must be handling a user gesture.'), { name: 'SecurityError' });

    await expect(pickSaveFileHandle('a.zip', { showSaveFilePicker: () => Promise.reject(abortError) })).resolves.toBeNull();
    expect(warnSpy).not.toHaveBeenCalled();
    await expect(pickSaveFileHandle('a.zip', { showSaveFilePicker: () => Promise.reject(securityError) })).resolves.toBeNull();
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back to null when showSaveFilePicker throws synchronously', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const securityError = Object.assign(new Error('Must be handling a user gesture.'), { name: 'SecurityError' });
    const picker = vi.fn(() => {
      throw securityError;
    });

    await expect(pickSaveFileHandle('a.zip', { showSaveFilePicker: picker })).resolves.toBeNull();
    expect(picker).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('creates a writable from a file handle', async () => {
    const writer = { write: vi.fn(), close: vi.fn(), abort: vi.fn() };
    const handle = { createWritable: vi.fn(async () => writer) };
    await expect(createFileWriter(handle)).resolves.toBe(writer);
    expect(handle.createWritable).toHaveBeenCalledTimes(1);
  });

  it('rejects when createWritable is missing or throws', async () => {
    await expect(createFileWriter({})).rejects.toThrow(/createWritable/);
    await expect(createFileWriter(null)).rejects.toThrow(/createWritable/);
    await expect(createFileWriter({
      createWritable: () => {
        throw new Error('no writable');
      },
    })).rejects.toThrow('no writable');
  });
});

describe('saveWithFileSystemAccess', () => {
  it('writes real JSZip stream chunks in order with backpressure and closes the writer', async () => {
    const zip = new JSZip();
    zip.file('a.txt', 'A'.repeat(50 * 1024));
    zip.file('b.txt', 'B'.repeat(50 * 1024));
    zip.file('c.txt', 'C'.repeat(50 * 1024));
    const config = createGenerateConfig({ 'compression-level': 0 }, 'arraybuffer');
    const expected = new Uint8Array(await zip.generateAsync(config));
    const writer = createMockWriter();
    const fileHandle = { createWritable: vi.fn(async () => writer) };

    await saveWithFileSystemAccess(buildZipStream(zip, config), fileHandle);

    expect(fileHandle.createWritable).toHaveBeenCalledTimes(1);
    expect(writer.write.mock.calls.length).toBeGreaterThan(1);
    expect(writer.maxInFlight).toBe(1);
    expect(writer.closed).toBe(true);
    expect(writer.aborted).toBe(false);
    expect(writer.abort).not.toHaveBeenCalled();
    expect(concatChunks(writer.chunks)).toEqual(expected);
  });

  it('reports progress and chunks through options callbacks', async () => {
    const zip = new JSZip();
    zip.file('a.txt', 'A'.repeat(40 * 1024));
    const config = createGenerateConfig({ 'compression-level': 0 }, 'arraybuffer');
    const writer = createMockWriter();
    const progress = [];
    const seen = [];

    await saveWithFileSystemAccess(buildZipStream(zip, config), { createWritable: async () => writer }, {
      onProgress: (meta) => progress.push(meta),
      onChunk: (chunk) => seen.push(chunk),
    });

    expect(progress.length).toBe(writer.write.mock.calls.length);
    expect(seen.length).toBe(writer.write.mock.calls.length);
    expect(progress[0]).toHaveProperty('percent');
  });

  it('writes chunks from a stream and closes on end', async () => {
    const stream = createFakeStream();
    const writer = createMockWriter();
    const promise = saveWithFileSystemAccess(stream, { createWritable: async () => writer });
    await new Promise((resolve) => setTimeout(resolve, 0));

    stream.emit('data', new Uint8Array([1, 2, 3]), { percent: 50 });
    stream.emit('data', new Uint8Array([4, 5]), { percent: 100 });
    stream.emit('end');
    await promise;

    expect(writer.chunks.map((chunk) => Array.from(chunk))).toEqual([[1, 2, 3], [4, 5]]);
    expect(writer.closed).toBe(true);
    expect(writer.aborted).toBe(false);
  });

  it('aborts the writer and rejects when the stream errors', async () => {
    const stream = createFakeStream();
    const writer = createMockWriter();
    const promise = saveWithFileSystemAccess(stream, { createWritable: async () => writer });
    await new Promise((resolve) => setTimeout(resolve, 0));

    stream.emit('error', new Error('stream boom'));

    await expect(promise).rejects.toThrow('stream boom');
    expect(writer.abort).toHaveBeenCalledTimes(1);
    expect(writer.aborted).toBe(true);
    expect(writer.close).not.toHaveBeenCalled();
    expect(stream.pause).toHaveBeenCalled();
  });

  it('aborts the writer and rejects when a write fails', async () => {
    const stream = createFakeStream();
    const writer = createMockWriter({ failOnWrite: 1 });
    const promise = saveWithFileSystemAccess(stream, { createWritable: async () => writer });
    await new Promise((resolve) => setTimeout(resolve, 0));

    stream.emit('data', new Uint8Array([1]), { percent: 10 });
    stream.emit('end');

    await expect(promise).rejects.toThrow('write failed');
    expect(writer.abort).toHaveBeenCalledTimes(1);
    expect(writer.closed).toBe(false);
    expect(stream.pause).toHaveBeenCalled();
  });

  it('aborts the writer and rejects when close fails', async () => {
    const stream = createFakeStream();
    const writer = createMockWriter({ failOnClose: true });
    const promise = saveWithFileSystemAccess(stream, { createWritable: async () => writer });
    await new Promise((resolve) => setTimeout(resolve, 0));

    stream.emit('data', new Uint8Array([1]), { percent: 10 });
    stream.emit('end');

    await expect(promise).rejects.toThrow('close failed');
    expect(writer.abort).toHaveBeenCalledTimes(1);
    expect(writer.closed).toBe(false);
  });

  it('rejects without resuming the stream when createWritable fails', async () => {
    const stream = createFakeStream();
    const promise = saveWithFileSystemAccess(stream, {
      createWritable: async () => {
        throw new Error('no writable');
      },
    });

    await expect(promise).rejects.toThrow('no writable');
    expect(stream.resume).not.toHaveBeenCalled();
  });

  it('rejects when the file handle cannot create a writable', async () => {
    await expect(saveWithFileSystemAccess(createFakeStream(), {})).rejects.toThrow(/createWritable/);
  });
});
