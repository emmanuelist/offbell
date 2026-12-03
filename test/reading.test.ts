// The reading rule on captured CoinGecko responses (test/fixtures/coingecko, source URL and date inside each file).
import { describe, expect, it } from 'vitest';
import { COVERAGE } from '../src/lib/coverage';
import { takeReading } from '../src/lib/reading';
import type { OhlcvBody, PoolBody, TradesBody } from '../src/lib/types';
import { fixture } from './load';

const ohlcv = (name: string) => fixture<OhlcvBody>(`coingecko/${name}`).body.data.attributes.ohlcv_list;
const friClose = (price: number, at: string) => ({ price, at, source: 'yahoo' as const });

describe('takeReading', () => {
  it('takes TSLAx on Sun 29 Nov at the close of the 21:00 UTC candle, with its last trade', () => {
    const trades = fixture<TradesBody>('coingecko/trades-tsla-2026-11-29').body;
    const r = takeReading({
      ticker: 'TSLA',
      poolRef: COVERAGE.TSLA,
      friClose: friClose(400, '2026-11-27T18:00:00Z'),
      readingAt: '2026-11-29T22:00:00Z',
      candles: ohlcv('ohlcv-tsla-2026-11-29'),
      trades,
      pool: fixture<PoolBody>('coingecko/pool-tsla').body,
    });
    expect(r.status).toBe('taken');
    expect(r.price).toBeCloseTo(403.77, 2);
    expect(r.candleAt).toBe('2026-11-29T21:00:00Z');
    expect(r.impliedBps).toBeCloseTo(94.2, 0);
    expect(r.lastTrade?.at).toBe('2026-11-29T21:59:27Z');
    expect(r.lastTrade?.txHash).toBe(trades.data[0].attributes.tx_hash);
    // The candle close is the last trade's price: the two sources agree to the cent.
    expect(Math.abs(r.lastTrade!.priceUsd - r.price!)).toBeLessThan(0.01);
    expect(r.depthUsd).toBeGreaterThan(100_000);
  });

  it('refuses AAPLx on Sun 28 Jun: no hour reached $200 of trades in the 8 hours before 22:00 UTC', () => {
    const candles = ohlcv('ohlcv-aapl-2026-06-28');
    // The real window: the biggest hour was $144.
    expect(Math.max(...candles.filter(([t]) => t >= Date.parse('2026-06-28T14:00:00Z') / 1000).map((c) => Number(c[5])))).toBeLessThan(200);
    const r = takeReading({
      ticker: 'AAPL',
      poolRef: COVERAGE.AAPL,
      friClose: friClose(283.78, '2026-06-26T20:00:00Z'),
      readingAt: '2026-06-28T22:00:00Z',
      candles,
      trades: fixture<TradesBody>('coingecko/trades-aapl-2026-06-28').body,
      pool: null,
    });
    expect(r.status).toBe('refused');
    expect(r.refusal?.reason).toBe('stale');
    expect(r.price).toBeUndefined();
  });

  it('refuses a weekend with no candles at all (before the pool existed)', () => {
    const candles = ohlcv('ohlcv-tsla-2026-02-01');
    expect(candles).toHaveLength(0);
    const r = takeReading({
      ticker: 'TSLA',
      poolRef: COVERAGE.TSLA,
      friClose: friClose(1, '2026-01-30T21:00:00Z'),
      readingAt: '2026-02-01T22:00:00Z',
      candles,
      trades: null,
      pool: null,
    });
    expect(r.refusal?.reason).toBe('stale');
  });

  it('refuses a thin pool even when it traded: Orca AAPLx/USDC held about $11.7k', () => {
    const pools = fixture<{ data: PoolBody['data'][] }>('coingecko/token-pools-aapl').body.data;
    const thin = pools.find((p) => (p as unknown as { attributes: { address: string } }).attributes.address === 'Djdm88bGU5NLHvMEWCZqsbLGd28vL8KeS2mxejTnPzoW');
    expect(thin).toBeDefined();
    const r = takeReading({
      ticker: 'TSLA',
      poolRef: COVERAGE.TSLA,
      friClose: friClose(400, '2026-11-27T18:00:00Z'),
      readingAt: '2026-11-29T22:00:00Z',
      candles: ohlcv('ohlcv-tsla-2026-11-29'),
      trades: null,
      pool: { data: thin! },
    });
    expect(r.status).toBe('refused');
    expect(r.refusal?.reason).toBe('thin');
    expect(r.refusal?.detail).toMatch(/under \$100,000/);
  });
});
