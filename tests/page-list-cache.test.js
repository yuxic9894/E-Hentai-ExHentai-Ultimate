import { describe, it, expect } from 'vitest';
import { createPageListCache } from '../src/core/page-list-cache.js';
import { PAGE_LIST_CACHE_MAX_ENTRIES } from '../src/core/constants.js';

describe('createPageListCache', () => {
  it('defaults to a 40-entry cap', () => {
    expect(PAGE_LIST_CACHE_MAX_ENTRIES).toBe(40);
    const cache = createPageListCache(PAGE_LIST_CACHE_MAX_ENTRIES);
    for (let i = 0; i < 45; i++) cache.set(`key-${i}`, { pages: [i] });
    expect(cache.size).toBe(40);
    expect(cache.has('key-0')).toBe(false);
    expect(cache.has('key-4')).toBe(false);
    expect(cache.has('key-5')).toBe(true);
    expect(cache.has('key-44')).toBe(true);
  });

  it('evicts the oldest entry when full and refreshes recency on get/set', () => {
    const cache = createPageListCache(3);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    expect(cache.get('a')).toBe(1);
    cache.set('d', 4);
    expect(cache.has('b')).toBe(false);
    expect(cache.has('a')).toBe(true);
    expect(cache.has('c')).toBe(true);
    expect(cache.has('d')).toBe(true);

    cache.set('a', 10);
    cache.set('e', 5);
    expect(cache.has('c')).toBe(false);
    expect(cache.get('a')).toBe(10);
    expect(cache.size).toBe(3);
  });

  it('supports has, delete, clear, keys and size', () => {
    const cache = createPageListCache(2);
    cache.set('a', 1).set('b', 2);
    expect(Array.from(cache.keys())).toEqual(['a', 'b']);
    expect(cache.delete('a')).toBe(true);
    expect(cache.delete('missing')).toBe(false);
    expect(cache.has('a')).toBe(false);
    expect(cache.size).toBe(1);
    cache.clear();
    expect(cache.size).toBe(0);
    expect(cache.get('b')).toBeUndefined();
  });

  it('clamps invalid limits to at least one entry', () => {
    const cache = createPageListCache(0);
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.size).toBe(1);
    expect(cache.has('b')).toBe(true);
  });
});
