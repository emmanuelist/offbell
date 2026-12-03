// The capture and grade jobs on captured responses. Only TSLA has fixtures for the weekend of 30 Nov,
// so the other four tickers exercise the "unavailable" path: their calls fail and they are refused, not dropped.
import { describe, expect, it } from 'vitest';
import { BACKOFF_MS, cgGet, CoinGeckoError } from '../src/lib/coingecko';
import { COVERAGE } from '../src/lib/coverage';
import { fingerprintOf, runCapture, runGrade, takeLiveReadings } from '../src/lib/jobs';
import type { WeekendStore } from '../src/lib/store';
import type { Proof, WeekendDoc } from '../src/lib/types';
import { fixture, fixtureFetch } from './load';

const MONDAY = '2026-11-30';
const TSLA = COVERAGE.TSLA.pool;
const sources = fixtureFetch({
  [`${TSLA}/ohlcv`]: fixture('coingecko/ohlcv-tsla-2026-11-29'),
  [`${TSLA}/trades`]: fixture('coingecko/trades-tsla-2026-11-29'),
  [`pools/${TSLA}`]: fixture('coingecko/pool-tsla'),
  'chart/TSLA': fixture('yahoo/yahoo-tsla-2026-11-30'),
});
const deps = (nowIso: string) => ({ cg: { fetch: sources, apiKey: 'test', sleep: async () => {} }, fetch: sources, now: () => new Date(nowIso) });

function memoryStore(): WeekendStore & { docs: Map<string, WeekendDoc>; writes: number } {
  const docs = new Map<string, WeekendDoc>();
  return {
    docs,
    writes: 0,
    async read(m) { return docs.get(m) ?? null; },
    async write(d) { this.writes++; docs.set(d.monday, structuredClone(d)); },
  };
}
// Stands in for devnet: records the memo it was asked to send. Never shown on screen.
const recordingProve = (sent: string[]) => async (memo: string): Promise<Proof> => {
  sent.push(memo);
  return { network: 'devnet', signature: `test-${sent.length}`, memo, slot: 1, blockTime: '2026-11-29T22:16:00Z' };
};

describe('takeLiveReadings', () => {
  it('reads TSLA and refuses the four tickers whose sources failed, with the reason', async () => {
    const doc = await takeLiveReadings(MONDAY, deps('2026-11-29T22:15:00Z'));
    expect(doc.readings).toHaveLength(5);
    const tsla = doc.readings.find((r) => r.ticker === 'TSLA')!;
    expect(tsla.status).toBe('taken');
    expect(tsla.price).toBeCloseTo(403.77, 2);
    expect(tsla.friClose).toEqual({ price: 400, at: '2026-11-27T18:00:00Z', source: 'yahoo' });
    for (const r of doc.readings.filter((x) => x.ticker !== 'TSLA')) {
      expect(r.status).toBe('refused');
      expect(r.refusal?.reason).toBe('unavailable');
      expect(r.refusal?.detail).toMatch(/No fixture/);
    }
    expect(doc.fingerprint).toBe(fingerprintOf(doc));
  });
});

describe('runCapture', () => {
  it('stores the reading, then the devnet proof of its fingerprint', async () => {
    const store = memoryStore();
    const sent: string[] = [];
    const out = await runCapture(MONDAY, store, recordingProve(sent), deps('2026-11-29T22:15:00Z'));
    expect(out.status).toBe('captured');
    const doc = store.docs.get(MONDAY)!;
    expect(sent).toEqual([`offbell:v1:${MONDAY}:${doc.fingerprint}`]);
    expect(doc.proof?.memo).toBe(sent[0]);
    expect(store.writes).toBe(2); // durable before the memo, then with the proof
  });

  it('is idempotent: a retry run after a proof does nothing', async () => {
    const store = memoryStore();
    const sent: string[] = [];
    await runCapture(MONDAY, store, recordingProve(sent), deps('2026-11-29T22:15:00Z'));
    const again = await runCapture(MONDAY, store, recordingProve(sent), deps('2026-11-29T22:45:00Z'));
    expect(again.status).toBe('skipped');
    expect(sent).toHaveLength(1);
  });

  it('keeps the stored reading when devnet fails, and a retry only resends the memo', async () => {
    const store = memoryStore();
    const failing = async () => { throw new Error('devnet down'); };
    const first = await runCapture(MONDAY, store, failing, deps('2026-11-29T22:15:00Z'));
    expect(first.status).toBe('stored-without-proof');
    const stored = store.docs.get(MONDAY)!;
    expect(stored.proof).toBeNull();

    const sent: string[] = [];
    const retry = await runCapture(MONDAY, store, recordingProve(sent), deps('2026-11-29T22:45:00Z'));
    expect(retry.status).toBe('captured');
    const after = store.docs.get(MONDAY)!;
    expect(after.readAt).toBe(stored.readAt); // not re-read
    expect(after.fingerprint).toBe(stored.fingerprint);
  });

  it('refuses to run before the reading or after Monday’s open', async () => {
    const store = memoryStore();
    const prove = recordingProve([]);
    expect((await runCapture(MONDAY, store, prove, deps('2026-11-29T21:59:00Z'))).status).toBe('too-early');
    expect((await runCapture(MONDAY, store, prove, deps('2026-11-30T14:30:00Z'))).status).toBe('too-late');
    expect(store.writes).toBe(0);
  });
});

describe('runGrade', () => {
  it('grades TSLA against Monday’s open and leaves the proof untouched', async () => {
    const store = memoryStore();
    await runCapture(MONDAY, store, recordingProve([]), deps('2026-11-29T22:15:00Z'));
    const proofBefore = store.docs.get(MONDAY)!.proof;
    const out = await runGrade(MONDAY, store, deps('2026-11-30T15:05:00Z'));
    expect(out.status).toBe('graded');
    const doc = store.docs.get(MONDAY)!;
    const g = doc.grades!.find((x) => x.ticker === 'TSLA')!;
    expect(g.monOpen.price).toBeCloseTo(415.02, 2);
    expect(g.missBps!).toBeCloseTo(-271.1, 1); // unrounded close, not the $403.77 shown
    expect(doc.proof).toEqual(proofBefore);
    expect(fingerprintOf(doc)).toBe(doc.fingerprint); // grades are outside the fingerprint
  });

  it('waits until 15 minutes after the open, and needs a stored reading', async () => {
    const store = memoryStore();
    expect((await runGrade(MONDAY, store, deps('2026-11-30T14:40:00Z'))).status).toBe('too-early');
    expect((await runGrade(MONDAY, store, deps('2026-11-30T15:05:00Z'))).status).toBe('no-reading');
  });
});

describe('cgGet', () => {
  it('retries a 429 with backoff, then succeeds', async () => {
    let calls = 0;
    const waits: number[] = [];
    const flaky = (async () => (++calls < 3 ? new Response('', { status: 429 }) : new Response('{"ok":1}', { status: 200 }))) as typeof fetch;
    await expect(cgGet('/x', { fetch: flaky, apiKey: 'k', sleep: async (ms) => { waits.push(ms); } })).resolves.toEqual({ ok: 1 });
    expect(waits).toEqual(BACKOFF_MS.slice(0, 2));
  });

  it('gives up after three retries with the status', async () => {
    const always429 = (async () => new Response('', { status: 429 })) as typeof fetch;
    await expect(cgGet('/x', { fetch: always429, apiKey: 'k', sleep: async () => {} })).rejects.toEqual(new CoinGeckoError(429, '/x'));
  });
});
