// The record from weekend documents built by the real jobs on captured responses.
import { describe, expect, it } from 'vitest';
import { COVERAGE } from '../src/lib/coverage';
import { grade } from '../src/lib/maths';
import { takeReading } from '../src/lib/reading';
import { buildRecord } from '../src/lib/record';
import type { OhlcvBody, TradesBody, WeekendDoc } from '../src/lib/types';
import { fixture } from './load';

const ohlcv = (n: string) => fixture<OhlcvBody>(`coingecko/${n}`).body.data.attributes.ohlcv_list;

function doc(monday: string, capture: WeekendDoc['capture'], readings: WeekendDoc['readings'], grades: WeekendDoc['grades']): WeekendDoc {
  return { version: 1, monday, capture, readAt: '2026-12-03T22:00:00Z', readingAt: `${monday}T00:00:00Z`, readings, fingerprint: null, proof: null, grades, gradedAt: grades ? '2026-12-03T22:00:00Z' : null };
}

const tsla = takeReading({ ticker: 'TSLA', poolRef: COVERAGE.TSLA, friClose: { price: 400, at: '2026-11-27T18:00:00Z', source: 'yahoo' }, readingAt: '2026-11-29T22:00:00Z', candles: ohlcv('ohlcv-tsla-2026-11-29'), trades: fixture<TradesBody>('coingecko/trades-tsla-2026-11-29').body, pool: null });
const aapl = takeReading({ ticker: 'AAPL', poolRef: COVERAGE.AAPL, friClose: { price: 283.78, at: '2026-06-26T20:00:00Z', source: 'yahoo' }, readingAt: '2026-06-28T22:00:00Z', candles: ohlcv('ohlcv-aapl-2026-06-28'), trades: null, pool: null });

describe('buildRecord', () => {
  const docs = [
    doc('2026-11-30', 'live', [tsla], [{ ticker: 'TSLA', monOpen: { price: 415.02, at: '2026-11-30T14:30:00Z', source: 'yahoo' }, ...grade(400, 415.02, tsla.price!) }]),
    doc('2026-06-29', 'recomputed', [aapl], [{ ticker: 'AAPL', monOpen: { price: 286.73, at: '2026-06-29T13:30:00Z', source: 'yahoo' }, ...grade(283.78, 286.73, null) }]),
  ];
  const rec = buildRecord(docs);

  it('counts a graded weekend, its miss and whether Sunday was closer than Friday', () => {
    expect(rec.TSLA.graded).toHaveLength(1);
    expect(rec.TSLA.graded[0].missBps).toBeCloseTo(-271.1, 1);
    expect(rec.TSLA.closer).toBe(1);
    expect(rec.TSLA.medianMissBps).toBeCloseTo(271.1, 1);
    expect(rec.TSLA.live).toBe(1);
    expect(rec.TSLA.first).toBe('2026-11-30');
  });

  it('lists a refused weekend with its reason, and never grades it', () => {
    expect(rec.AAPL.graded).toHaveLength(0);
    expect(rec.AAPL.refused).toEqual([{ monday: '2026-06-29', reason: 'stale', detail: expect.stringMatching(/\$200/) }]);
    expect(rec.AAPL.medianMissBps).toBeNull();
  });

  it('leaves a reading taken on Sunday out of the record until Monday grades it', () => {
    const r = buildRecord([doc('2026-11-30', 'live', [tsla], null)]);
    expect(r.TSLA.graded).toHaveLength(0);
    expect(r.TSLA.refused).toHaveLength(0);
  });

  it('is empty for tickers with no weekends', () => {
    expect(rec.NVDA).toMatchObject({ graded: [], refused: [], closer: 0, medianMissBps: null, first: null });
  });
});
