import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { classifyImageResponse } from '../src/core/parse/response.js';

const fixture = (name) => readFileSync(resolve(process.cwd(), 'tests/fixtures', name), 'utf8');
const bufferOf = (length) => new ArrayBuffer(length);

describe('classifyImageResponse', () => {
  it('classifies empty responses', () => {
    expect(classifyImageResponse({ response: null, status: 200 }, undefined, ['image', 'jpeg'])).toEqual({
      kind: 'empty',
    });
    expect(classifyImageResponse({ response: undefined, status: 200 }, undefined, ['image', 'jpeg'])).toEqual({
      kind: 'empty',
    });
  });

  it('classifies 403 forbidden byte sizes', () => {
    expect(classifyImageResponse({ response: bufferOf(925), status: 200 }, undefined, ['text', 'html'])).toEqual({
      kind: 'forbidden',
      reason: 'access-denied',
    });
    expect(classifyImageResponse({ response: bufferOf(28), status: 200 }, undefined, ['text', 'html'])).toEqual({
      kind: 'forbidden',
      reason: 'error-403',
    });
  });

  it('classifies quota byte sizes', () => {
    for (const length of [142, 144, 28658, 102, 93]) {
      expect(
        classifyImageResponse({ response: bufferOf(length), status: 200 }, undefined, ['image', 'jpeg'])
      ).toEqual({ kind: 'quota' });
    }
  });

  it('classifies quota text responses', () => {
    const quotaText = fixture('response-quota.txt');
    expect(
      classifyImageResponse({ response: bufferOf(100), status: 200 }, quotaText, ['text', 'html'])
    ).toEqual({ kind: 'quota' });
    expect(
      classifyImageResponse(
        { response: bufferOf(100), status: 200 },
        'Sorry, you do not have sufficient GP to buy this.',
        ['text', 'html']
      )
    ).toEqual({ kind: 'quota' });
    expect(
      classifyImageResponse(
        { response: bufferOf(100), status: 200 },
        'This requires GP, and you do not have enough.',
        ['text', 'html']
      )
    ).toEqual({ kind: 'quota' });
  });

  it('does not treat quota text as quota when MIME is not text', () => {
    const quotaText = fixture('response-quota.txt');
    expect(
      classifyImageResponse({ response: bufferOf(100), status: 200 }, quotaText, ['image', 'jpeg'])
    ).toEqual({ kind: 'ok' });
  });

  it('classifies IP ban responses with expiry', () => {
    const text = fixture('response-ip-ban.txt');
    const result = classifyImageResponse({ response: bufferOf(100), status: 200 }, text, ['text', 'html']);
    expect(result.kind).toBe('ip-banned');
    expect(result.expires[0]).toBe('The ban expires in 3 hours and 15 minutes');
  });

  it('classifies suspended account responses', () => {
    const text = fixture('response-suspended.txt');
    expect(
      classifyImageResponse({ response: bufferOf(100), status: 200 }, text, ['text', 'html'])
    ).toEqual({ kind: 'suspended' });
  });

  it('classifies non-200 statuses', () => {
    expect(
      classifyImageResponse({ response: bufferOf(100), status: 404 }, undefined, ['image', 'jpeg'])
    ).toEqual({ kind: 'bad-status', status: 404 });
    expect(
      classifyImageResponse({ response: bufferOf(100), status: 500 }, undefined, ['image', 'jpeg'])
    ).toEqual({ kind: 'bad-status', status: 500 });
  });

  it('classifies invalid MIME types', () => {
    expect(
      classifyImageResponse({ response: bufferOf(100), status: 200 }, undefined, ['application', 'octet-stream'])
    ).toEqual({ kind: 'bad-mime' });
    expect(
      classifyImageResponse({ response: bufferOf(100), status: 200 }, undefined, ['', ''])
    ).toEqual({ kind: 'bad-mime' });
  });

  it('accepts known image MIME prefixes', () => {
    for (const mime of ['image', 'jpg', 'jpeg', 'gif', 'png', 'bmp', 'tif', 'tiff', 'webp', 'apng']) {
      expect(
        classifyImageResponse({ response: bufferOf(100), status: 200 }, undefined, [mime, 'x'])
      ).toEqual({ kind: 'ok' });
    }
  });

  it('checks quota and bans before status', () => {
    expect(
      classifyImageResponse({ response: bufferOf(142), status: 404 }, undefined, ['image', 'jpeg'])
    ).toEqual({ kind: 'quota' });
    const ipBan = fixture('response-ip-ban.txt');
    expect(
      classifyImageResponse({ response: bufferOf(100), status: 404 }, ipBan, ['text', 'html']).kind
    ).toBe('ip-banned');
  });

  it('checks forbidden byte sizes before quota and status', () => {
    expect(
      classifyImageResponse({ response: bufferOf(925), status: 404 }, undefined, ['text', 'html'])
    ).toEqual({ kind: 'forbidden', reason: 'access-denied' });
  });

  it('handles missing responseText when MIME is text', () => {
    expect(
      classifyImageResponse({ response: bufferOf(100), status: 200 }, undefined, ['text', 'html'])
    ).toEqual({ kind: 'bad-mime' });
  });

  it('handles zero-length ArrayBuffer as ok', () => {
    expect(
      classifyImageResponse({ response: new ArrayBuffer(0), status: 200 }, undefined, ['image', 'jpeg'])
    ).toEqual({ kind: 'ok' });
  });
});
