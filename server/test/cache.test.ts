import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TtlCache } from '../src/steam/cache.js';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it('loads once within the TTL and again after it', async () => {
  const cache = new TtlCache<number>(1000, 10, () => false);
  const load = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2);
  expect(await cache.get('a', load)).toBe(1);
  expect(await cache.get('a', load)).toBe(1);
  vi.advanceTimersByTime(1001);
  expect(await cache.get('a', load)).toBe(2);
  expect(load).toHaveBeenCalledTimes(2);
});

it('shares one request between concurrent callers', async () => {
  const cache = new TtlCache<number>(1000, 10, () => false);
  const load = vi.fn().mockResolvedValue(1);
  await Promise.all([cache.get('a', load), cache.get('a', load)]);
  expect(load).toHaveBeenCalledTimes(1);
});

it('serves an expired value when the refresh fails, and never caches failures', async () => {
  const cache = new TtlCache<number>(1000, 10, () => true);
  const fail = () => Promise.reject(new Error('down'));
  await expect(cache.get('a', fail)).rejects.toThrow('down');
  await cache.get('a', async () => 1);
  vi.advanceTimersByTime(1001);
  expect(await cache.get('a', fail)).toBe(1);
});

it('evicts the oldest entry when full', async () => {
  const cache = new TtlCache<string>(1000, 2, () => false);
  for (const key of ['a', 'b', 'c']) await cache.get(key, async () => key);
  const reload = vi.fn().mockResolvedValue('a2');
  expect(await cache.get('a', reload)).toBe('a2');
});
