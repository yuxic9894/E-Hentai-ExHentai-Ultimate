import { describe, it, expect } from 'vitest';
import { createDownloadLog, DEFAULT_LOG_LIMIT } from '../src/core/download-log.js';

describe('download log ring buffer', () => {
  it('stores timestamped entries with default level and params', () => {
    let now = 1000;
    const log = createDownloadLog({ now: () => now });
    const entry = log.add('log.gallery.start', { title: 'Sample' });
    expect(entry).toMatchObject({
      id: 1,
      timestamp: 1000,
      key: 'log.gallery.start',
      params: { title: 'Sample' },
      level: 'info',
    });
    now = 2500;
    log.add('log.page.failed', { page: 2, reason: 'network' }, 'error');
    expect(log.list()).toEqual([
      { id: 1, timestamp: 1000, key: 'log.gallery.start', params: { title: 'Sample' }, level: 'info' },
      { id: 2, timestamp: 2500, key: 'log.page.failed', params: { page: 2, reason: 'network' }, level: 'error' },
    ]);
    expect(log.size()).toBe(2);
    expect(log.limit).toBe(DEFAULT_LOG_LIMIT);
  });

  it('ignores entries without a key and normalizes non-object params', () => {
    const log = createDownloadLog();
    expect(log.add('')).toBeNull();
    expect(log.add(null)).toBeNull();
    const entry = log.add('log.quota', 'bad', 'warn');
    expect(entry.params).toEqual({});
    expect(entry.level).toBe('warn');
    expect(log.size()).toBe(1);
  });

  it('keeps only the newest entries up to the configured limit', () => {
    const log = createDownloadLog({ limit: 3 });
    for (let i = 1; i <= 5; i++) log.add('log.page.start', { page: i });
    expect(log.size()).toBe(3);
    expect(log.list().map((entry) => entry.id)).toEqual([3, 4, 5]);
    expect(log.list().map((entry) => entry.params.page)).toEqual([3, 4, 5]);
  });

  it('defaults to a 200-entry ring buffer', () => {
    const log = createDownloadLog();
    for (let i = 0; i < 205; i++) log.add('log.page.done', { page: i + 1 });
    expect(log.size()).toBe(200);
    expect(log.list()[0].id).toBe(6);
    expect(log.list()[199].id).toBe(205);
  });

  it('clears entries and returns a copy from list()', () => {
    const log = createDownloadLog();
    log.add('log.gallery.start', { title: 'A' });
    const snapshot = log.list();
    snapshot.push({ id: 99 });
    expect(log.size()).toBe(1);
    log.clear();
    expect(log.size()).toBe(0);
    expect(log.list()).toEqual([]);
  });
});
