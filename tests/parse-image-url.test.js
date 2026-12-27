import { describe, it, expect } from 'vitest';
import { parseImageUrl } from '../src/core/parse/image-url.js';

describe('parseImageUrl', () => {
  it('parses H@H URLs', () => {
    const result = parseImageUrl(
      'https://lwhzxzy.nxgbghauhksz.hath.network:34587/h/f867d249d46a297334a8b1afb54d81653bf130b6-107516-1017-1430-wbp/keystamp=1751874600-6639b6b877;fileindex=191805969;xres=org/000.webp'
    );
    expect(result).toEqual({
      serverType: 'h',
      sha1: 'f867d249d46a297334a8b1afb54d81653bf130b6',
      fileSize: '107516',
      width: '1017',
      height: '1430',
      fileType: 'wbp',
      fileIndex: '191805969',
      xres: '0',
      fileName: '000.webp',
    });
  });

  it('keeps numeric xres for H@H URLs', () => {
    const result = parseImageUrl(
      'https://x.hath.network/h/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-100-200-300-jpg/keystamp=1-2;fileindex=42;xres=1280/001.jpg'
    );
    expect(result.serverType).toBe('h');
    expect(result.xres).toBe('1280');
    expect(result.fileIndex).toBe('42');
    expect(result.fileName).toBe('001.jpg');
  });

  it('parses origin server URLs with signature x', () => {
    const result = parseImageUrl(
      'https://e-hentai.org/om/186543244/5b344bde0f91be5d1863bbc5678efad62def7d2f-3194545-1756-2479-jpg/x/0/o2kdsmedq42cpx1pd8c/001.jpg'
    );
    expect(result).toEqual({
      serverType: 'om',
      sha1: '5b344bde0f91be5d1863bbc5678efad62def7d2f',
      fileSize: '3194545',
      width: '1756',
      height: '2479',
      fileType: 'jpg',
      originalSha1: '5b344bde0f91be5d1863bbc5678efad62def7d2f',
      originalFileSize: '3194545',
      originalWidth: '1756',
      originalHeight: '2479',
      originalFileType: 'jpg',
      fileIndex: '186543244',
      xres: '0',
      fileName: '001.jpg',
    });
  });

  it('parses origin server URLs with an explicit signature', () => {
    const result = parseImageUrl(
      'https://e-hentai.org/om/191807275/82e263d92cf4b4773b35f5dc62ea8ae0c0942c66-1603232-1200-1600-png/0134c7a0b0defdd71818700e0e7556c01e610fa2-165032-1200-1600-wbp/1280/vctr3olsxn93i81pebm/33_a1.webp'
    );
    expect(result.serverType).toBe('om');
    expect(result.fileIndex).toBe('191807275');
    expect(result.sha1).toBe('0134c7a0b0defdd71818700e0e7556c01e610fa2');
    expect(result.fileSize).toBe('165032');
    expect(result.width).toBe('1200');
    expect(result.height).toBe('1600');
    expect(result.fileType).toBe('wbp');
    expect(result.originalSha1).toBe('82e263d92cf4b4773b35f5dc62ea8ae0c0942c66');
    expect(result.originalFileSize).toBe('1603232');
    expect(result.originalWidth).toBe('1200');
    expect(result.originalHeight).toBe('1600');
    expect(result.originalFileType).toBe('png');
    expect(result.xres).toBe('1280');
    expect(result.fileName).toBe('33_a1.webp');
  });

  it('returns an empty object for unknown URLs', () => {
    expect(parseImageUrl('https://example.com/not-an-image')).toEqual({});
  });

  it('returns only serverType for malformed H@H URLs', () => {
    expect(parseImageUrl('https://example.com/h/bad')).toEqual({ serverType: 'h' });
  });

  it('returns only serverType for malformed origin URLs', () => {
    expect(parseImageUrl('https://example.com/om/bad')).toEqual({ serverType: 'om' });
  });
});
