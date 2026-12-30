import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  normalizeConvertMode,
  formatFromContentType,
  formatFromFileName,
  detectImageFormat,
  needsImageConversion,
  replaceFileExtension,
  getConvertedFileName,
  convertImageBytes,
} from '../src/core/download/image-convert.js';

afterEach(() => {
  vi.restoreAllMocks();
});

function bytesOf(...values) {
  return new Uint8Array(values);
}

function createFakeCanvas(options = {}) {
  const calls = { fillRect: [], clearRect: [], drawImage: [], toBlob: [] };
  const ctx = {
    fillStyle: '',
    fillRect: vi.fn((...args) => calls.fillRect.push({ fillStyle: ctx.fillStyle, args })),
    clearRect: vi.fn((...args) => calls.clearRect.push(args)),
    drawImage: vi.fn((...args) => calls.drawImage.push(args)),
  };
  const canvas = {
    width: 0,
    height: 0,
    calls,
    ctx,
    getContext: vi.fn((type) => (options.noContext ? null : type === '2d' ? ctx : null)),
    toBlob: vi.fn(function (callback, mime, quality) {
      calls.toBlob.push({ mime, quality, args: arguments.length });
      if (options.toBlobThrows) throw new Error('toBlob failed');
      if (options.toBlobNull) {
        callback(null);
        return;
      }
      const output = options.outputBytes || bytesOf(0xff, 0xd8, 0xff, 0xe0, 1, 2, 3);
      callback(new Blob([output], { type: mime }));
    }),
  };
  if (options.noToBlob) delete canvas.toBlob;
  return canvas;
}

function createBitmap(options = {}) {
  const bitmap = {
    width: options.width === undefined ? 40 : options.width,
    height: options.height === undefined ? 30 : options.height,
    close: vi.fn(),
  };
  return bitmap;
}

describe('convert-image format detection', () => {
  it('normalizes modes to none, jpeg or png', () => {
    expect(normalizeConvertMode('none')).toBe('none');
    expect(normalizeConvertMode('jpeg')).toBe('jpeg');
    expect(normalizeConvertMode('png')).toBe('png');
    expect(normalizeConvertMode('webp')).toBe('none');
    expect(normalizeConvertMode('')).toBe('none');
    expect(normalizeConvertMode(null)).toBe('none');
    expect(normalizeConvertMode(undefined)).toBe('none');
  });

  it('detects formats from content-type headers', () => {
    expect(formatFromContentType('image/jpeg')).toBe('jpeg');
    expect(formatFromContentType('image/jpg')).toBe('jpeg');
    expect(formatFromContentType('image/pjpeg')).toBe('jpeg');
    expect(formatFromContentType('image/png')).toBe('png');
    expect(formatFromContentType('image/apng')).toBe('png');
    expect(formatFromContentType('image/webp')).toBe('webp');
    expect(formatFromContentType('image/gif')).toBe('gif');
    expect(formatFromContentType('IMAGE/JPEG; charset=binary')).toBe('jpeg');
    expect(formatFromContentType('image/webp; charset=utf-8')).toBe('webp');
    expect(formatFromContentType('image/x-custom')).toBe('x-custom');
    expect(formatFromContentType('application/octet-stream')).toBeNull();
    expect(formatFromContentType('text/html')).toBeNull();
    expect(formatFromContentType('')).toBeNull();
    expect(formatFromContentType(null)).toBeNull();
  });

  it('detects formats from file extensions', () => {
    expect(formatFromFileName('0003.webp')).toBe('webp');
    expect(formatFromFileName('001.JPG')).toBe('jpeg');
    expect(formatFromFileName('001.jpeg')).toBe('jpeg');
    expect(formatFromFileName('001.jfif')).toBe('jpeg');
    expect(formatFromFileName('001.png')).toBe('png');
    expect(formatFromFileName('001.APNG')).toBe('png');
    expect(formatFromFileName('001.gif')).toBe('gif');
    expect(formatFromFileName('001.avif')).toBe('avif');
    expect(formatFromFileName('dir/001.webp')).toBe('webp');
    expect(formatFromFileName('dir\\001.webp')).toBe('webp');
    expect(formatFromFileName('001')).toBeNull();
    expect(formatFromFileName('.webp')).toBeNull();
    expect(formatFromFileName('001.')).toBeNull();
    expect(formatFromFileName('')).toBeNull();
    expect(formatFromFileName(null)).toBeNull();
    expect(formatFromFileName('001.xyz')).toBe('xyz');
  });

  it('prefers content-type over the extension and falls back to the extension', () => {
    expect(detectImageFormat('image/webp', '001.jpg')).toBe('webp');
    expect(detectImageFormat('image/jpeg', '001.webp')).toBe('jpeg');
    expect(detectImageFormat('', '001.webp')).toBe('webp');
    expect(detectImageFormat('application/octet-stream', '001.png')).toBe('png');
    expect(detectImageFormat('', '001')).toBeNull();
    expect(detectImageFormat(null, null)).toBeNull();
  });

  it('skips conversion when the source already matches the target format', () => {
    expect(needsImageConversion('none', 'image/webp', '001.webp')).toBe(false);
    expect(needsImageConversion('none', '', '001')).toBe(false);
    expect(needsImageConversion('jpeg', 'image/jpeg', '001.jpg')).toBe(false);
    expect(needsImageConversion('jpeg', 'image/jpg', '001.jpg')).toBe(false);
    expect(needsImageConversion('jpeg', '', '001.JPG')).toBe(false);
    expect(needsImageConversion('jpeg', '', '001.jpeg')).toBe(false);
    expect(needsImageConversion('png', 'image/png', '001.png')).toBe(false);
    expect(needsImageConversion('png', 'image/apng', '001.apng')).toBe(false);
    expect(needsImageConversion('png', '', '001.PNG')).toBe(false);
  });

  it('converts when the source format differs or is unknown', () => {
    expect(needsImageConversion('jpeg', 'image/png', '001.png')).toBe(true);
    expect(needsImageConversion('png', 'image/jpeg', '001.jpg')).toBe(true);
    expect(needsImageConversion('jpeg', 'image/webp', '001.webp')).toBe(true);
    expect(needsImageConversion('png', 'image/webp', '001.webp')).toBe(true);
    expect(needsImageConversion('jpeg', 'image/gif', '001.gif')).toBe(true);
    expect(needsImageConversion('png', 'image/gif', '001.gif')).toBe(true);
    expect(needsImageConversion('jpeg', '', '001.webp')).toBe(true);
    expect(needsImageConversion('png', '', '001.webp')).toBe(true);
    expect(needsImageConversion('jpeg', '', '001')).toBe(true);
    expect(needsImageConversion('png', 'application/octet-stream', '001')).toBe(true);
    expect(needsImageConversion('jpeg', 'image/avif', '001.avif')).toBe(true);
  });

  it('maps converted file names to the target extension without double extensions', () => {
    expect(replaceFileExtension('0003.webp', 'jpg')).toBe('0003.jpg');
    expect(replaceFileExtension('0003.webp', 'png')).toBe('0003.png');
    expect(replaceFileExtension('0003.WEBP', 'jpg')).toBe('0003.jpg');
    expect(replaceFileExtension('0003', 'jpg')).toBe('0003.jpg');
    expect(replaceFileExtension('0003.', 'png')).toBe('0003.png');
    expect(replaceFileExtension('.hidden', 'jpg')).toBe('.hidden.jpg');
    expect(replaceFileExtension('dir/0003.webp', 'jpg')).toBe('dir/0003.jpg');
    expect(replaceFileExtension('0003.jpg.webp', 'jpg')).toBe('0003.jpg');
    expect(replaceFileExtension('0003.jpg.webp', 'png')).toBe('0003.png');
    expect(replaceFileExtension('page.1.webp', 'png')).toBe('page.1.png');
    expect(replaceFileExtension('0003.xyz', 'jpg')).toBe('0003.jpg');
    expect(replaceFileExtension('', 'jpg')).toBe('');
    expect(getConvertedFileName('0003.webp', 'jpeg')).toBe('0003.jpg');
    expect(getConvertedFileName('0003.webp', 'png')).toBe('0003.png');
    expect(getConvertedFileName('0003.webp', 'none')).toBe('0003.webp');
    expect(getConvertedFileName('0003.webp', 'bad')).toBe('0003.webp');
  });
});

describe('convertImageBytes', () => {
  it('returns the original bytes untouched when conversion is off or unnecessary', async () => {
    const input = bytesOf(1, 2, 3, 4);
    const decode = vi.fn();
    const off = await convertImageBytes(input, { mode: 'none', fileName: '0003.webp', contentType: 'image/webp', createImageBitmap: decode });
    expect(off.converted).toBe(false);
    expect(off.data).toBe(input);
    expect(off.fileName).toBe('0003.webp');
    expect(decode).not.toHaveBeenCalled();

    const same = await convertImageBytes(input, { mode: 'jpeg', fileName: '0003.jpg', contentType: 'image/jpeg', createImageBitmap: decode });
    expect(same.converted).toBe(false);
    expect(same.skipped).toBe(true);
    expect(same.data).toBe(input);
    expect(same.fileName).toBe('0003.jpg');
    expect(same.mime).toBe('image/jpeg');
    expect(decode).not.toHaveBeenCalled();

    const samePng = await convertImageBytes(input, { mode: 'png', fileName: '0003.png', contentType: '', createImageBitmap: decode });
    expect(samePng.converted).toBe(false);
    expect(samePng.data).toBe(input);
    expect(decode).not.toHaveBeenCalled();
  });

  it('decodes with createImageBitmap and encodes JPEG with white background at quality 0.92', async () => {
    const input = bytesOf(9, 8, 7, 6);
    const bitmap = createBitmap({ width: 40, height: 30 });
    const canvas = createFakeCanvas({ outputBytes: bytesOf(0xff, 0xd8, 0xff, 0x00, 5) });
    const decode = vi.fn(async () => bitmap);
    const log = vi.fn();

    const result = await convertImageBytes(input, {
      mode: 'jpeg',
      fileName: '0003.webp',
      contentType: 'image/webp',
      createImageBitmap: decode,
      createCanvas: () => canvas,
      log,
    });

    expect(result.converted).toBe(true);
    expect(result.failed).toBeUndefined();
    expect(result.mime).toBe('image/jpeg');
    expect(result.ext).toBe('jpg');
    expect(result.fileName).toBe('0003.jpg');
    expect(result.sourceFormat).toBe('webp');
    expect(result.byteLength).toBe(5);
    expect(Array.from(new Uint8Array(result.data))).toEqual([0xff, 0xd8, 0xff, 0x00, 5]);

    expect(decode).toHaveBeenCalledTimes(1);
    const blob = decode.mock.calls[0][0];
    expect(blob.type).toBe('image/webp');
    expect(blob.size).toBe(4);

    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
    expect(canvas.calls.fillRect).toEqual([{ fillStyle: '#ffffff', args: [0, 0, 40, 30] }]);
    expect(canvas.calls.clearRect).toEqual([]);
    expect(canvas.calls.drawImage).toEqual([[bitmap, 0, 0, 40, 30]]);
    expect(canvas.calls.toBlob).toEqual([{ mime: 'image/jpeg', quality: 0.92, args: 3 }]);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalled();
  });

  it('encodes PNG without a white background and renames to .png', async () => {
    const input = bytesOf(1, 2, 3);
    const bitmap = createBitmap({ width: 12, height: 18 });
    const canvas = createFakeCanvas({ outputBytes: bytesOf(0x89, 0x50, 0x4e, 0x47) });
    const decode = vi.fn(async () => bitmap);
    const log = vi.fn();

    const result = await convertImageBytes(input, {
      mode: 'png',
      fileName: '0003.jpg',
      contentType: 'image/jpeg',
      createImageBitmap: decode,
      createCanvas: () => canvas,
      log,
    });

    expect(result.converted).toBe(true);
    expect(result.mime).toBe('image/png');
    expect(result.ext).toBe('png');
    expect(result.fileName).toBe('0003.png');
    expect(result.sourceFormat).toBe('jpeg');
    expect(Array.from(new Uint8Array(result.data))).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect(canvas.calls.fillRect).toEqual([]);
    expect(canvas.calls.clearRect).toEqual([[0, 0, 12, 18]]);
    expect(canvas.calls.toBlob).toEqual([{ mime: 'image/png', quality: undefined, args: 2 }]);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
    expect(log).not.toHaveBeenCalled();
  });

  it('converts GIF and other non-target sources with the first frame', async () => {
    const input = bytesOf(0x47, 0x49, 0x46, 0x38);
    const bitmap = createBitmap({ width: 5, height: 6 });
    const canvas = createFakeCanvas({ outputBytes: bytesOf(0xff, 0xd8, 0xff) });
    const decode = vi.fn(async () => bitmap);

    const result = await convertImageBytes(input, {
      mode: 'jpeg',
      fileName: '0003.gif',
      contentType: 'image/gif',
      createImageBitmap: decode,
      createCanvas: () => canvas,
      log: vi.fn(),
    });

    expect(result.converted).toBe(true);
    expect(result.sourceFormat).toBe('gif');
    expect(result.fileName).toBe('0003.jpg');
    expect(decode.mock.calls[0][0].type).toBe('image/gif');
    expect(canvas.calls.drawImage).toEqual([[bitmap, 0, 0, 5, 6]]);
  });

  it('falls back to HTMLImageElement with an object URL when createImageBitmap is unavailable', async () => {
    const input = bytesOf(4, 4, 4);
    const canvas = createFakeCanvas({ outputBytes: bytesOf(0xff, 0xd8, 0xff) });
    const createObjectURL = vi.fn(() => 'blob:mock-1');
    const revokeObjectURL = vi.fn();
    let createdImage = null;
    const createImage = vi.fn(() => {
      const img = { naturalWidth: 20, naturalHeight: 10 };
      Object.defineProperty(img, 'src', {
        configurable: true,
        get() { return this._src; },
        set(value) {
          this._src = value;
          Promise.resolve().then(() => {
            if (typeof this.onload === 'function') this.onload();
          });
        },
      });
      createdImage = img;
      return img;
    });
    const log = vi.fn();

    const result = await convertImageBytes(input, {
      mode: 'jpeg',
      fileName: '0003.webp',
      contentType: 'image/webp',
      createImageBitmap: null,
      createImage,
      createObjectURL,
      revokeObjectURL,
      createCanvas: () => canvas,
      log,
    });

    expect(result.converted).toBe(true);
    expect(result.fileName).toBe('0003.jpg');
    expect(createImage).toHaveBeenCalledTimes(1);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(createObjectURL.mock.calls[0][0]).toBeInstanceOf(Blob);
    expect(createObjectURL.mock.calls[0][0].type).toBe('image/webp');
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-1');
    expect(canvas.calls.drawImage).toEqual([[createdImage, 0, 0, 20, 10]]);
    expect(createdImage.src).toBe('');
    expect(log).not.toHaveBeenCalled();
  });

  it('releases the object URL and keeps original bytes when the image element fails to load', async () => {
    const input = bytesOf(7, 7);
    const createObjectURL = vi.fn(() => 'blob:mock-fail');
    const revokeObjectURL = vi.fn();
    const createImage = vi.fn(() => {
      const img = {};
      Object.defineProperty(img, 'src', {
        configurable: true,
        get() { return this._src; },
        set(value) {
          this._src = value;
          Promise.resolve().then(() => {
            if (typeof this.onerror === 'function') this.onerror();
          });
        },
      });
      return img;
    });
    const log = vi.fn();

    const result = await convertImageBytes(input, {
      mode: 'png',
      fileName: '0003.webp',
      contentType: 'image/webp',
      createImageBitmap: null,
      createImage,
      createObjectURL,
      revokeObjectURL,
      log,
    });

    expect(result.converted).toBe(false);
    expect(result.failed).toBe(true);
    expect(result.data).toBe(input);
    expect(result.fileName).toBe('0003.webp');
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-fail');
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toBe('[EHD] Image conversion failed; keeping original bytes.');
    expect(log.mock.calls[0][1]).toBeInstanceOf(Error);
  });

  it('keeps original bytes and logs when decoding fails', async () => {
    const input = bytesOf(1, 1, 1);
    const log = vi.fn();
    const error = new Error('decode failed');
    const decode = vi.fn(async () => {
      throw error;
    });
    const canvas = createFakeCanvas();

    const result = await convertImageBytes(input, {
      mode: 'jpeg',
      fileName: '0003.webp',
      contentType: 'image/webp',
      createImageBitmap: decode,
      createCanvas: () => canvas,
      log,
    });

    expect(result.converted).toBe(false);
    expect(result.failed).toBe(true);
    expect(result.data).toBe(input);
    expect(result.fileName).toBe('0003.webp');
    expect(result.error).toBe(error);
    expect(log).toHaveBeenCalledWith('[EHD] Image conversion failed; keeping original bytes.', error);
    expect(canvas.getContext).not.toHaveBeenCalled();
  });

  it('closes the bitmap when decoding returns invalid dimensions', async () => {
    const input = bytesOf(1, 1);
    const bitmap = createBitmap({ width: 0, height: 0 });
    const log = vi.fn();
    const result = await convertImageBytes(input, {
      mode: 'jpeg',
      fileName: '0003.webp',
      contentType: 'image/webp',
      createImageBitmap: vi.fn(async () => bitmap),
      createCanvas: () => createFakeCanvas(),
      log,
    });
    expect(result.converted).toBe(false);
    expect(result.data).toBe(input);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('keeps original bytes and cleans up when encoding fails or returns null', async () => {
    const input = bytesOf(2, 2, 2);

    for (const options of [{ toBlobNull: true }, { toBlobThrows: true }, { noToBlob: true }, { noContext: true }]) {
      const bitmap = createBitmap();
      const canvas = createFakeCanvas(options);
      const log = vi.fn();
      const result = await convertImageBytes(input, {
        mode: 'jpeg',
        fileName: '0003.webp',
        contentType: 'image/webp',
        createImageBitmap: vi.fn(async () => bitmap),
        createCanvas: () => canvas,
        log,
      });
      expect(result.converted, JSON.stringify(options)).toBe(false);
      expect(result.failed, JSON.stringify(options)).toBe(true);
      expect(result.data, JSON.stringify(options)).toBe(input);
      expect(result.fileName, JSON.stringify(options)).toBe('0003.webp');
      expect(bitmap.close, JSON.stringify(options)).toHaveBeenCalledTimes(1);
      expect(canvas.width, JSON.stringify(options)).toBe(0);
      expect(canvas.height, JSON.stringify(options)).toBe(0);
      expect(log, JSON.stringify(options)).toHaveBeenCalledTimes(1);
    }
  });

  it('uses console.warn for failures when no log callback is provided', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const input = bytesOf(3, 3);
    const error = new Error('boom');
    const result = await convertImageBytes(input, {
      mode: 'png',
      fileName: '0003.webp',
      contentType: 'image/webp',
      createImageBitmap: vi.fn(async () => {
        throw error;
      }),
      createCanvas: () => createFakeCanvas(),
      win: null,
    });
    expect(result.converted).toBe(false);
    expect(warn).toHaveBeenCalledWith('[EHD] Image conversion failed; keeping original bytes.', error);
  });

  it('accepts typed array views and blobs as input', async () => {
    const backing = bytesOf(0, 1, 2, 3, 4, 5);
    const view = backing.subarray(2, 5);
    const bitmap = createBitmap({ width: 2, height: 2 });
    const canvas = createFakeCanvas({ outputBytes: bytesOf(0xff, 0xd8, 0xff) });
    const decode = vi.fn(async () => bitmap);
    const result = await convertImageBytes(view, {
      mode: 'jpeg',
      fileName: '0003.webp',
      contentType: 'image/webp',
      createImageBitmap: decode,
      createCanvas: () => canvas,
      log: vi.fn(),
    });
    expect(result.converted).toBe(true);
    expect(Array.from(new Uint8Array(await decode.mock.calls[0][0].arrayBuffer()))).toEqual([2, 3, 4]);
    expect(result.data).toBeInstanceOf(ArrayBuffer);
    expect(result.data.byteLength).toBe(3);

    const blobBitmap = createBitmap({ width: 2, height: 2 });
    const blobCanvas = createFakeCanvas({ outputBytes: bytesOf(0xff, 0xd8, 0xff) });
    const blobResult = await convertImageBytes(new Blob([bytesOf(6, 7)]), {
      mode: 'jpeg',
      fileName: '0004.webp',
      contentType: 'image/webp',
      createImageBitmap: vi.fn(async () => blobBitmap),
      createCanvas: () => blobCanvas,
      log: vi.fn(),
    });
    expect(blobResult.converted).toBe(true);
    expect(blobResult.fileName).toBe('0004.jpg');
  });
});
