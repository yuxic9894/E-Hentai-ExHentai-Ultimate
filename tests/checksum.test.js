import { describe, it, expect, vi, afterEach } from 'vitest';
import { webcrypto } from 'node:crypto';
import { getSha1Checksum } from '../src/core/checksum.js';

const encoder = new TextEncoder();

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getSha1Checksum', () => {
  it('computes SHA-1 for a known vector', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const buffer = encoder.encode('abc').buffer;
    await expect(getSha1Checksum(buffer)).resolves.toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
  });

  it('computes SHA-1 for an empty buffer', async () => {
    vi.stubGlobal('crypto', webcrypto);
    await expect(getSha1Checksum(new ArrayBuffer(0))).resolves.toBe(
      'da39a3ee5e6b4b0d3255bfef95601890afd80709'
    );
  });

  it('resolves null when crypto is unavailable', async () => {
    vi.stubGlobal('crypto', undefined);
    await expect(getSha1Checksum(new ArrayBuffer(0))).resolves.toBeNull();
  });

  it('resolves null when crypto.subtle is unavailable', async () => {
    vi.stubGlobal('crypto', {});
    await expect(getSha1Checksum(new ArrayBuffer(0))).resolves.toBeNull();
  });

  it('resolves null when crypto.subtle.digest is unavailable', async () => {
    vi.stubGlobal('crypto', { subtle: {} });
    await expect(getSha1Checksum(new ArrayBuffer(0))).resolves.toBeNull();
  });

  it('rejects when digest fails', async () => {
    vi.stubGlobal('crypto', {
      subtle: {
        digest: () => Promise.reject(new Error('digest failed')),
      },
    });
    await expect(getSha1Checksum(new ArrayBuffer(0))).rejects.toThrow('digest failed');
  });
});
