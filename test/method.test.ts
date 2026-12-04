// The method page's live parts: the worked example recomputes every figure from a weekend's stored raw prices,
// and the totals add up the record. Readings come from the real reading rule on captured CoinGecko responses.
import { describe, expect, it } from 'vitest';
import { COVERAGE } from '../src/lib/coverage';
import { grade } from '../src/lib/maths';
import { totals, workedExample } from '../src/lib/method';
import { takeReading } from '../src/lib/reading';
import { RULES } from '../src/lib/rules';
import type { OhlcvBody, TradesBody, WeekendDoc } from '../src/lib/types';
import { fixture } from './load';

const ohlcv = (n: string) => fixture<OhlcvBody>(`coingecko/${n}`).body.data.attributes.ohlcv_list;
const tsla = takeReading({ ticker: 'TSLA', poolRef: COVERAGE.TSLA, friClose: { price: 400, at: '2026-11-27T18:00:00Z', source: 'yahoo' }, readingAt: '2026-11-29T22:00:00Z', candles: ohlcv('ohlcv-tsla-2026-11-29'), trades: fixture<TradesBody>('coingecko/trades-tsla-2026-11-29').body, pool: null });
const aapl = takeReading({ ticker: 'AAPL', poolRef: COVERAGE.AAPL, friClose: { price: 283.78, at: '2026-06-26T20:00:00Z', source: 'yahoo' }, readingAt: '2026-06-28T22:00:00Z', candles: ohlcv('ohlcv-aapl-2026-06-28'), trades: null, pool: null });

function doc(monday: string, readings: WeekendDoc['readings'], grades: WeekendDoc['grades']): WeekendDoc {
  return { version: 1, monday, capture: 'recomputed', readAt: '2026-12-03T22:00:00Z', readingAt: `${monday}T00:00:00Z`, readings, fingerprint: null, proof: null, grades, gradedAt: grades ? '2026-12-03T22:00:00Z' : null };
}
const tslaGrade = { ticker: 'TSLA' as const, monOpen: { price: 415.02, at: '2026-11-30T14:30:00Z', source: 'yahoo' as const }, ...grade(400, 415.02, tsla.price!) };
const aaplGrade = { ticker: 'AAPL' as const, monOpen: { price: 286.73, at: '2026-06-29T13:30:00Z', source: 'yahoo' as const }, ...grade(283.78, 286.73, null) };

describe('workedExample', () => {
  const docs = [doc('2026-06-29', [aapl], [aaplGrade]), doc('2026-11-30', [tsla], [tslaGrade]), doc('2026-12-07', [tsla], null)];
  const w = workedExample(docs)!;

  it('takes the latest graded weekend, skipping one still awaiting the open', () => {
    expect([w.monday, w.ticker]).toEqual(['2026-11-30', 'TSLA']);
  });
  it('recomputes each figure from the raw prices and agrees with the stored grade', () => {
    expect(w.impliedBps).toBeCloseTo((tsla.price! / 400 - 1) * 1e4, 9);
    expect(w.actualBps).toBeCloseTo(tslaGrade.actualBps, 9);
    expect(w.missBps).toBeCloseTo(tslaGrade.missBps!, 9);
    expect(w.missBps).toBeCloseTo(-271.1, 1);
    expect(w.fridayMissBps).toBeCloseTo(tslaGrade.fridayMissBps, 9);
    expect([w.closer, w.band]).toEqual([tslaGrade.closer, tslaGrade.band]);
  });
  it('is null when nothing has been graded (refused weekends never qualify)', () => {
    expect(workedExample([doc('2026-06-29', [aapl], [aaplGrade])])).toBeNull();
    expect(workedExample([])).toBeNull();
  });
});

describe('totals', () => {
  it('counts graded, closer and refusals by reason, with the range', () => {
    const t = totals([doc('2026-06-29', [aapl], [aaplGrade]), doc('2026-11-30', [tsla], [tslaGrade])]);
    expect(t).toMatchObject({ graded: 1, closer: 1, first: '2026-11-30', last: '2026-11-30', refused: { stale: 1, thin: 0, unavailable: 0 }, live: 0, weekends: 2 });
  });
});

describe('rules', () => {
  it('have unique ids, so every anchor on the method page is unambiguous', () => {
    expect(new Set(RULES).size).toBe(RULES.length);
  });
});
