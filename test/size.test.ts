// Tradable size on captured Jupiter quotes (test/fixtures/jupiter, api.jup.ag/swap/v1/quote, 2026-12-04):
// the cost maths, spacing for the keyless limit, a 429, and a failed quote that must not sink the others.
import { describe, expect, it } from 'vitest';
import { COVERAGE } from '../src/lib/coverage';
import { JupiterError, QUOTE_SPACING_MS, quoteBuy } from '../src/lib/jupiter';
import { costBps, SIZES_USD, takeSize } from '../src/lib/size';
import { jupQuote as q, jupSources } from './jupiter-sources';
const MINT = COVERAGE.TSLA.mint;
const SPOT = 420.83486794; // TSLAx pool base_token_price_usd from CoinGecko, read in the same minute as the quotes

describe('costBps', () => {
  it('is the effective price over spot, in bps', () => {
    // $1,000 bought 2.36853084 TSLAx: $422.20 a share, 32.5 bps over $420.83
    expect(costBps(1_000_000_000, 236_853_084, SPOT)).toBeCloseTo((1000 / 2.36853084 / SPOT - 1) * 1e4, 9);
    expect(costBps(1_000_000_000, 236_853_084, SPOT)).toBeCloseTo(32.5, 0);
  });
});

describe('quoteBuy', () => {
  it('reads raw in and out amounts from a captured quote', async () => {
    expect(await quoteBuy(MINT, 10_000, { fetch: jupSources })).toEqual({ inRaw: 10_000_000_000, outRaw: Number(q(10000).body.outAmount) });
  });

  it('waits for the rate-limit window once on a 429, then succeeds', async () => {
    const waits: number[] = [];
    let calls = 0;
    const flaky = (async (url: RequestInfo | URL) => {
      calls++;
      if (calls === 1) return new Response('{}', { status: 429, headers: { 'x-ratelimit-reset': '1000' } });
      return jupSources(url);
    }) as typeof fetch;
    await expect(quoteBuy(MINT, 1000, { fetch: flaky, sleep: async (ms) => { waits.push(ms); }, now: () => 996_500 })).resolves.toMatchObject({ inRaw: 1_000_000_000 });
    expect(waits).toEqual([3500]);
  });

  it('fails on a second 429 and on any other error status', async () => {
    const always = (s: number) => (async () => new Response('{}', { status: s })) as typeof fetch;
    await expect(quoteBuy(MINT, 1000, { fetch: always(429), sleep: async () => {} })).rejects.toEqual(new JupiterError(429));
    await expect(quoteBuy(MINT, 1000, { fetch: always(500), sleep: async () => {} })).rejects.toEqual(new JupiterError(500));
  });
});

describe('takeSize', () => {
  it('quotes $1k, $10k and $100k, spaced for the keyless limit; larger sizes cost more', async () => {
    const waits: number[] = [];
    const size = await takeSize(MINT, SPOT, { fetch: jupSources, sleep: async (ms) => { waits.push(ms); }, at: () => '2026-12-06T22:07:00Z' });
    expect(size.via).toBe('jupiter');
    expect(size.at).toBe('2026-12-06T22:07:00Z');
    expect(size.costs.map((c) => c.usd)).toEqual([...SIZES_USD]);
    const [a, b, c] = size.costs.map((x) => x.costBps!);
    expect(a).toBeLessThan(b);
    expect(b).toBeLessThan(c);
    expect(waits).toEqual([QUOTE_SPACING_MS, QUOTE_SPACING_MS]);
  });

  it('leaves a failed quote null and keeps the others', async () => {
    const no100k = (async (url: RequestInfo | URL) => (String(url).includes('amount=100000000000&') ? new Response('{}', { status: 500 }) : jupSources(url))) as typeof fetch;
    const size = await takeSize(MINT, SPOT, { fetch: no100k, sleep: async () => {} });
    expect(size.costs[0].costBps).not.toBeNull();
    expect(size.costs[2].costBps).toBeNull();
  });

  it('records no costs without a spot price', async () => {
    const size = await takeSize(MINT, null, { fetch: jupSources, sleep: async () => {} });
    expect(size.costs.every((c) => c.costBps === null)).toBe(true);
  });
});
