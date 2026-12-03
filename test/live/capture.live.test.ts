// Calls the real sources (CoinGecko pro, Yahoo). Run on purpose: `npm run test:live`. Nothing is stored or sent.
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fingerprintOf, takeLiveReadings } from '../../src/lib/jobs';

if (existsSync('.env')) process.loadEnvFile('.env');

describe('live capture, weekend of Mon 30 Nov 2026', () => {
  it('takes all five readings from the real sources and matches the record', async () => {
    const doc = await takeLiveReadings('2026-11-30');
    console.log(JSON.stringify(doc.readings.map((r) => ({ t: r.ticker, s: r.status, p: r.price, fri: r.friClose.price, imp: r.impliedBps?.toFixed(1), depth: r.depthUsd, last: r.lastTrade?.at, tx: r.lastTrade?.txHash.slice(0, 12), why: r.refusal?.detail })), null, 1));
    expect(doc.readings.every((r) => r.status === 'taken')).toBe(true);
    const tsla = doc.readings.find((r) => r.ticker === 'TSLA')!;
    expect(tsla.price).toBeCloseTo(403.77, 1);
    expect(tsla.friClose.price).toBeCloseTo(400, 2);
    expect(doc.fingerprint).toBe(fingerprintOf(doc));
  }, 60_000);
});
