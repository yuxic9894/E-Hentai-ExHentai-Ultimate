import { describe, it, expect } from 'vitest';
import { normalizeSetting, migrateSetting } from '../src/core/settings.js';

describe('normalizeSetting', () => {
  it('fills defaults', () => {
    const d = normalizeSetting({});
    expect(d['thread-count']).toBe(5);
    expect(d['retry-count']).toBe(3);
    expect(d['timeout']).toBe(300);
    expect(d['speed-expired']).toBe(30);
    expect(d['speed-min']).toBe(5);
    expect(d['fs-size']).toBe(200);
    expect(d['compression-level']).toBe(0);
    expect(d['save-info']).toBe('file');
    expect(d['save-info-list']).toEqual(['title', 'metas', 'uploader-comment', 'page-links']);
    expect(d['checksum']).toBe(true);
    expect(d['auto-download-cancel']).toBe(true);
    expect(d['number-separator']).toBe('：');
    expect(d['status-in-title']).toBe('never');
  });

  it('clamps numeric settings', () => {
    const n = normalizeSetting({
      'thread-count': 0,
      'retry-count': -2,
      'timeout': -5,
      'speed-expired': 0,
      'speed-min': -1,
      'delay-request': -1,
      'compression-level': 99,
      'fs-size': -10,
    });
    expect(n['thread-count']).toBe(1);
    expect(n['retry-count']).toBe(1);
    expect(n['timeout']).toBe(0);
    expect(n['speed-expired']).toBe(1);
    expect(n['speed-min']).toBe(0);
    expect(n['delay-request']).toBe(0);
    expect(n['compression-level']).toBe(9);
    expect(n['fs-size']).toBe(0);
  });

  it('migrates legacy status-in-title true to blur', () => {
    expect(normalizeSetting({ 'status-in-title': true })['status-in-title']).toBe('blur');
  });

  it('validates enum settings', () => {
    const s = normalizeSetting({
      'status-in-title': 'bogus',
      'save-info': 'bogus',
      'number-separator': '',
      'save-info-list': 'title,tags',
      'thread-count': 'abc',
      'timeout': '',
    });
    expect(s['status-in-title']).toBe('never');
    expect(s['save-info']).toBe('file');
    expect(s['number-separator']).toBe('：');
    expect(s['save-info-list']).toEqual(['title', 'tags']);
    expect(s['thread-count']).toBe(5);
    expect(s['timeout']).toBe(300);
  });

  it('keeps valid enum values', () => {
    expect(normalizeSetting({ 'status-in-title': 'always' })['status-in-title']).toBe('always');
    expect(normalizeSetting({ 'status-in-title': 'blur' })['status-in-title']).toBe('blur');
    expect(normalizeSetting({ 'save-info': 'comment' })['save-info']).toBe('comment');
    expect(normalizeSetting({ 'save-info': 'none' })['save-info']).toBe('none');
  });

  it('copies save-info-list arrays', () => {
    const arr = ['title'];
    const a = normalizeSetting({ 'save-info-list': arr });
    a['save-info-list'].push('tags');
    expect(arr).toEqual(['title']);
    expect(a['save-info-list']).toEqual(['title', 'tags']);
  });

  it('preserves an explicitly empty save-info-list', () => {
    expect(normalizeSetting({ 'save-info-list': [] })['save-info-list']).toEqual([]);
  });

  it('uses default save-info-list when missing or null', () => {
    expect(normalizeSetting({ 'save-info-list': null })['save-info-list']).toEqual([
      'title',
      'metas',
      'uploader-comment',
      'page-links',
    ]);
  });

  it('parses numeric strings', () => {
    expect(normalizeSetting({ 'thread-count': '7' })['thread-count']).toBe(7);
  });

  it('skips prototype-polluting keys', () => {
    const raw = JSON.parse('{"__proto__":{"polluted":true},"constructor":"x","prototype":"y"}');
    const result = normalizeSetting(raw);
    expect(Object.prototype.polluted).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(result, 'constructor')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(result, 'prototype')).toBe(false);
    expect(result.constructor).toBe(Object);
  });

  it('copies unknown keys', () => {
    expect(normalizeSetting({ foo: 'bar' }).foo).toBe('bar');
  });

  it('ignores non-object input', () => {
    expect(normalizeSetting(null)['thread-count']).toBe(5);
    expect(normalizeSetting('bad')['thread-count']).toBe(5);
    expect(normalizeSetting([])['thread-count']).toBe(5);
  });
});

describe('migrateSetting', () => {
  it('returns defaults for empty input', () => {
    const result = migrateSetting({});
    expect(result.changed).toBe(false);
    expect(result.legacy).toEqual({ imageLimitsBoth: false, singleThread: false });
    expect(result.setting['thread-count']).toBe(5);
  });

  it('removes legacy image-limits-both', () => {
    const result = migrateSetting({ 'image-limits-both': true });
    expect(result.changed).toBe(true);
    expect(result.legacy.imageLimitsBoth).toBe(true);
    expect(result.setting['image-limits-both']).toBeUndefined();
  });

  it('keeps falsy image-limits-both', () => {
    const result = migrateSetting({ 'image-limits-both': false });
    expect(result.changed).toBe(false);
    expect(result.legacy.imageLimitsBoth).toBe(false);
    expect(result.setting['image-limits-both']).toBe(false);
  });

  it('removes legacy single-thread setting', () => {
    const result = migrateSetting({ 'enable-multi-threading': false });
    expect(result.changed).toBe(true);
    expect(result.legacy.singleThread).toBe(true);
    expect(result.setting['enable-multi-threading']).toBeUndefined();
  });

  it('keeps truthy enable-multi-threading', () => {
    const result = migrateSetting({ 'enable-multi-threading': true });
    expect(result.changed).toBe(false);
    expect(result.legacy.singleThread).toBe(false);
    expect(result.setting['enable-multi-threading']).toBe(true);
  });

  it('handles both legacy keys', () => {
    const result = migrateSetting({
      'image-limits-both': true,
      'enable-multi-threading': false,
    });
    expect(result.changed).toBe(true);
    expect(result.legacy).toEqual({ imageLimitsBoth: true, singleThread: true });
    expect(result.setting['image-limits-both']).toBeUndefined();
    expect(result.setting['enable-multi-threading']).toBeUndefined();
  });

  it('normalizes values while migrating', () => {
    const result = migrateSetting({
      'thread-count': 0,
      'status-in-title': true,
      'image-limits-both': true,
    });
    expect(result.setting['thread-count']).toBe(1);
    expect(result.setting['status-in-title']).toBe('blur');
  });

  it('handles null and undefined input', () => {
    expect(migrateSetting(null).changed).toBe(false);
    expect(migrateSetting(undefined).setting['thread-count']).toBe(5);
  });
});
