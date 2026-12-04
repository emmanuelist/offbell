// The weekend page's words and links: the one-line summary, the weekends either side, and the date range.
// Readings come from captured responses (see test/instrument.test.tsx).
import { describe, expect, it } from 'vitest';
import { COVERAGE } from '../src/lib/coverage';
import { bps, fmtWeekend } from '../src/lib/format';
import { grade } from '../src/lib/maths';
import { takeReading } from '../src/lib/reading';
import { buildRecord } from '../src/lib/record';
import { fridayOf } from '../src/lib/time';
import type { OhlcvBody, TradesBody, WeekendDoc } from '../src/lib/types';
import { featuredFrom, neighbours, summaryOf } from '../src/lib/view';
import { fixture } from './load';

const ohlcv = (n: string) => fixture<OhlcvBody>(`coingecko/${n}`).body.data.attributes.ohlcv_list;
const tsla = takeReading({ ticker: 'TSLA', poolRef: COVERAGE.TSLA, friClose: { price: 400, at: '2026-11-27T18:00:00Z', source: 'yahoo' }, readingAt: '2026-11-29T22:00:00Z', candles: ohlcv('ohlcv-tsla-2026-11-29'), trades: fixture<TradesBody>('coingecko/trades-tsla-2026-11-29').body, pool: null });
const aapl = takeReading({ ticker: 'AAPL', poolRef: COVERAGE.AAPL, friClose: { price: 283.78, at: '2026-06-26T20:00:00Z', source: 'yahoo' }, readingAt: '2026-06-28T22:00:00Z', candles: ohlcv('ohlcv-aapl-2026-06-28'), trades: null, pool: null });
const base = { version: 1 as const, readAt: '2026-11-29T22:10:00Z', fingerprint: null, proof: null, monday: '2026-11-30', capture: 'recomputed' as const, readingAt: '2026-11-29T22:00:00Z' };
const summary = (doc: WeekendDoc) => summaryOf(featuredFrom(doc, buildRecord([doc]), {}), bps);
const tslaGrade = { ticker: 'TSLA' as const, monOpen: { price: 415.02, at: '2026-11-30T14:30:00Z', source: 'yahoo' as const }, ...grade(400, 415.02, tsla.price!) };

describe('weekend summary', () => {
  it('graded: counts closer-than-Friday and names the widest miss', () => {
    expect(summary({ ...base, readings: [tsla], grades: [tslaGrade], gradedAt: '2026-11-30T15:00:00Z' })).toBe(
      'Sunday’s price was nearer Monday’s open than Friday’s close for 1 of 1 stocks. The widest miss was TSLA, −271 bps.',
    );
  });
  it('graded with a refusal: names the refused stock and keeps it out of the count', () => {
    const s = summary({ ...base, readings: [tsla, aapl], grades: [tslaGrade, { ticker: 'AAPL', monOpen: { price: 286.73, at: '2026-11-30T14:30:00Z', source: 'yahoo' }, ...grade(283.78, 286.73, null) }], gradedAt: '2026-11-30T15:00:00Z' });
    expect(s).toContain('for 1 of 1 stocks');
    expect(s).toContain('AAPL was refused.');
  });
  it('taken, not graded: says when it is graded, never a miss', () => {
    const s = summary({ ...base, capture: 'live', readings: [tsla], grades: null, gradedAt: null });
    expect(s).toContain('graded at Monday’s open');
    expect(s).not.toContain('bps');
  });
  it('all refused: says nothing was printed', () => {
    expect(summary({ ...base, readings: [aapl], grades: null, gradedAt: null })).toBe('No reading was printed: every stock was refused, so nothing was graded.');
  });
});

describe('neighbours', () => {
  const ms = ['2026-11-30', '2026-11-16', '2026-11-23'];
  it('finds the weekends either side, in date order', () => expect(neighbours(ms, '2026-11-23')).toEqual({ earlier: '2026-11-16', later: '2026-11-30' }));
  it('has no earlier at the first and no later at the latest', () => {
    expect(neighbours(ms, '2026-11-16').earlier).toBeNull();
    expect(neighbours(ms, '2026-11-30').later).toBeNull();
  });
  it('knows nothing about a weekend that is not stored', () => expect(neighbours(ms, '2026-12-07')).toEqual({ earlier: null, later: null }));
});

describe('weekend date range', () => {
  it('same month', () => expect(fmtWeekend('2026-11-30', fridayOf('2026-11-30'))).toBe('Fri 27 → Mon 30 Nov 2026'));
  it('across months', () => expect(fmtWeekend('2026-11-02', fridayOf('2026-11-02'))).toBe('Fri 30 Oct → Mon 2 Nov 2026'));
  it('across years', () => expect(fmtWeekend('2028-01-03', fridayOf('2028-01-03'))).toBe('Fri 31 Dec 2027 → Mon 3 Jan 2028'));
});

describe('JSON attribution', () => {
  it('credits CoinGecko always, and Jupiter only when buying costs are present', async () => {
    const { attributionFor } = await import('../src/lib/attribution');
    const plain = attributionFor([{ ...base, readings: [tsla], grades: null, gradedAt: null }]);
    expect(plain.data).toContain('Data by CoinGecko API');
    expect(plain).not.toHaveProperty('quotes');
    const sized = attributionFor([{ ...base, readings: [{ ...tsla, size: { at: '2026-11-29T22:04:00Z', via: 'jupiter', spotUsd: 1, costs: [] } }], grades: null, gradedAt: null }]);
    expect(sized.quotes).toContain('Quotes powered by Jupiter (Metis)');
  });
});
