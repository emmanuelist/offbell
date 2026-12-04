// The capture and grade jobs on captured responses. Only TSLA has fixtures for the weekend of 30 Nov,
// so the other four tickers exercise the "unavailable" path: their calls fail and they are refused, not dropped.
import { describe, expect, it } from 'vitest';
import { BACKOFF_MS, cgGet, CoinGeckoError } from '../src/lib/coingecko';
import { COVERAGE } from '../src/lib/coverage';
import { backfillWeekends, fingerprintOf, mondaysBetween, poolExisted, runCapture, runGrade, takeLiveReadings } from '../src/lib/jobs';
import type { WeekendStore } from '../src/lib/store';
import type { Proof, WeekendDoc } from '../src/lib/types';
import { fixture, fixtureFetch } from './load';
import { jupSources } from './jupiter-sources';

const MONDAY = '2026-11-30';
const TSLA = COVERAGE.TSLA.pool;
const sources = fixtureFetch({
  [`${TSLA}/ohlcv`]: fixture('coingecko/ohlcv-tsla-2026-11-29'),
  [`${TSLA}/trades`]: fixture('coingecko/trades-tsla-2026-11-29'),
  [`pools/${TSLA}`]: fixture('coingecko/pool-tsla'),
  'chart/TSLA': fixture('yahoo/yahoo-tsla-2026-11-30'),
});
const deps = (nowIso: string) => ({ cg: { fetch: sources, apiKey: 'test', sleep: async () => {} }, fetch: sources, jup: { fetch: jupSources, sleep: async () => {} }, now: () => new Date(nowIso) });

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

  it('records tradable size for a taken reading, inside the fingerprint, and none for a refused one', async () => {
    const doc = await takeLiveReadings(MONDAY, deps('2026-11-29T22:15:00Z'));
    const tsla = doc.readings.find((r) => r.ticker === 'TSLA')!;
    expect(tsla.size?.at).toBe('2026-11-29T22:15:00Z');
    expect(tsla.size?.costs.map((c) => c.usd)).toEqual([1000, 10000, 100000]);
    expect(tsla.size?.costs.every((c) => typeof c.costBps === 'number')).toBe(true);
    expect(doc.readings.filter((r) => r.status === 'refused').every((r) => r.size === undefined)).toBe(true);
    const tampered = structuredClone(doc);
    tampered.readings.find((r) => r.ticker === 'TSLA')!.size!.costs[0].costBps = 0;
    expect(fingerprintOf(tampered)).not.toBe(doc.fingerprint);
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

describe('backfillWeekends', () => {
  const allYahoo = fixtureFetch({
    [`${TSLA}/ohlcv`]: fixture('coingecko/ohlcv-tsla-2026-11-29'),
    [`${TSLA}/trades`]: fixture('coingecko/trades-tsla-2026-11-29'),
    'chart/TSLA': fixture('yahoo/yahoo-tsla-2026-11-30'),
    'chart/NVDA': fixture('yahoo/yahoo-nvda-2026-11-30'),
    'chart/SPY': fixture('yahoo/yahoo-spy-2026-11-30'),
    'chart/QQQ': fixture('yahoo/yahoo-qqq-2026-11-30'),
    'chart/AAPL': fixture('yahoo/yahoo-aapl-2026-06-29'),
  });
  const bdeps = { cg: { fetch: allYahoo, apiKey: 'test', sleep: async () => {} }, fetch: allYahoo, now: () => new Date('2026-12-03T22:00:00Z') };

  it('recomputes and grades a past weekend, labelled recomputed, with no proof', async () => {
    const store = memoryStore();
    const [out] = await backfillWeekends([MONDAY], store, bdeps);
    expect(out.status).toBe('written');
    const doc = store.docs.get(MONDAY)!;
    expect(doc.capture).toBe('recomputed');
    expect(doc.proof).toBeNull();
    const t = doc.readings.find((r) => r.ticker === 'TSLA')!;
    expect(t.price).toBeCloseTo(403.77, 2);
    expect(t.depthUsd).toBeNull(); // depth has no history
    expect(t.lastTrade?.at).toBe('2026-11-29T21:59:27Z');
    expect(doc.grades!.find((g) => g.ticker === 'TSLA')!.missBps!).toBeCloseTo(-271.1, 1);
    // NVDA, SPY, QQQ have Yahoo bars but no CoinGecko fixtures: refused as unavailable, never dropped.
    expect(doc.readings.find((r) => r.ticker === 'NVDA')!.refusal?.reason).toBe('unavailable');
    // AAPL's captured bars don't cover 27–30 Nov, so it has no reading that weekend.
    expect(doc.readings.find((r) => r.ticker === 'AAPL')).toBeUndefined();
  });

  it('skips a holiday weekend: SPY has no session on Memorial Day, Mon 25 May 2026', async () => {
    const store = memoryStore();
    const f = fixtureFetch({ 'chart/SPY': fixture('yahoo/yahoo-spy-2026-05-25'), 'chart/': fixture('yahoo/yahoo-tsla-2026-11-30') });
    const [out] = await backfillWeekends(['2026-05-25'], store, { ...bdeps, fetch: f });
    expect(out.status).toBe('holiday');
    expect(store.writes).toBe(0);
  });

  it('never overwrites a live capture', async () => {
    const store = memoryStore();
    await runCapture(MONDAY, store, recordingProve([]), deps('2026-11-29T22:15:00Z'));
    const before = store.docs.get(MONDAY);
    const [out] = await backfillWeekends([MONDAY], store, bdeps);
    expect(out.status).toBe('live-kept');
    expect(store.docs.get(MONDAY)).toEqual(before);
  });

  it('counts a ticker only from the first weekend after its pool was created', () => {
    expect(poolExisted('NVDA', '2026-04-27')).toBe(false); // pool created Fri 1 May 00:00 UTC
    expect(poolExisted('NVDA', '2026-05-04')).toBe(false); // only 20 h before that Friday's close
    expect(poolExisted('NVDA', '2026-05-11')).toBe(true);
    expect(poolExisted('TSLA', '2026-02-16')).toBe(true); // created Wed 11 Feb
    expect(poolExisted('AAPL', '2025-06-30')).toBe(false); // created Fri 27 Jun 2025, 14:22 UTC
    expect(poolExisted('AAPL', '2025-07-07')).toBe(true);
  });

  it('lists the Mondays in a range', () => {
    expect(mondaysBetween('2026-11-02', '2026-11-30')).toEqual(['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30']);
  });
});
