// The weekend store over Redis (D-014): documents round-trip unchanged, every weekend is read in two commands
// however many are stored, and rehearsals never mix with live weekends.
import { describe, expect, it } from 'vitest';
import { kvStoreAt, type KvLike } from '../src/lib/store';
import type { WeekendDoc } from '../src/lib/types';

function memoryKv() {
  const strings = new Map<string, string>();
  const sets = new Map<string, Set<string>>();
  const calls: string[] = [];
  const kv: KvLike = {
    async get(k) { calls.push('get'); return strings.get(k) ?? null; },
    async set(k, v) { calls.push('set'); strings.set(k, v); return 'OK'; },
    async sadd(k, m) { calls.push('sadd'); const s = sets.get(k) ?? new Set(); const had = s.has(m); s.add(m); sets.set(k, s); return had ? 0 : 1; },
    async smembers(k) { calls.push('smembers'); return [...(sets.get(k) ?? [])]; },
    async mget(ks) { calls.push('mget'); return ks.map((k) => strings.get(k) ?? null); },
  };
  return { kv, strings, sets, calls };
}

const doc = (monday: string): WeekendDoc => ({
  version: 1, monday, capture: 'recomputed', readAt: `${monday}T00:00:00Z`, readingAt: `${monday}T00:00:00Z`,
  readings: [], fingerprint: 'ab'.repeat(32), proof: null, grades: null, gradedAt: null,
});

describe('weekend store (Redis)', () => {
  it('round-trips a document exactly', async () => {
    const m = memoryKv();
    const store = kvStoreAt('weekends', () => m.kv);
    await store.write(doc('2026-11-30'));
    expect(await store.read('2026-11-30')).toEqual(doc('2026-11-30'));
    expect(await store.read('2026-12-07')).toBeNull();
  });

  it('reads every weekend, oldest first, in two commands', async () => {
    const m = memoryKv();
    const store = kvStoreAt('weekends', () => m.kv);
    for (const d of ['2026-11-30', '2025-07-14', '2026-06-29']) await store.write(doc(d));
    m.calls.length = 0;
    const all = await store.readAll();
    expect(all.map((d) => d.monday)).toEqual(['2025-07-14', '2026-06-29', '2026-11-30']);
    expect(m.calls).toEqual(['smembers', 'mget']);
  });

  it('rewriting a weekend replaces it and lists it once', async () => {
    const m = memoryKv();
    const store = kvStoreAt('weekends', () => m.kv);
    await store.write(doc('2026-11-30'));
    await store.write({ ...doc('2026-11-30'), gradedAt: '2026-11-30T15:00:00Z' });
    const all = await store.readAll();
    expect(all).toHaveLength(1);
    expect(all[0].gradedAt).toBe('2026-11-30T15:00:00Z');
  });

  it('an empty store reads as no weekends, with no MGET', async () => {
    const m = memoryKv();
    expect(await kvStoreAt('weekends', () => m.kv).readAll()).toEqual([]);
    expect(m.calls).toEqual(['smembers']);
  });

  it('a listed weekend whose document is missing is dropped, not thrown', async () => {
    const m = memoryKv();
    const store = kvStoreAt('weekends', () => m.kv);
    await store.write(doc('2026-11-30'));
    m.sets.get('weekends:mondays')!.add('2026-11-23');
    expect((await store.readAll()).map((d) => d.monday)).toEqual(['2026-11-30']);
  });

  it('rehearsals live in their own namespace', async () => {
    const m = memoryKv();
    await kvStoreAt('rehearsal', () => m.kv).write(doc('2026-11-30'));
    expect(await kvStoreAt('weekends', () => m.kv).readAll()).toEqual([]);
  });
});
