// The stock page's numbers: one stock across weekends, from readings the real reading rule took on captured
// CoinGecko responses (see test/record.test.ts). Covers graded, refused, pending, holidays and the empty stock.
import { describe, expect, it } from 'vitest';
import { COVERAGE } from '../src/lib/coverage';
import { fmtDate, mondayIso } from '../src/lib/format';
import { grade } from '../src/lib/maths';
import { takeReading } from '../src/lib/reading';
import { calendar, chartScale, sortWeeks, stockSummary, stockView, tickerFromSlug } from '../src/lib/stock';
import type { OhlcvBody, TradesBody, WeekendDoc } from '../src/lib/types';
import { fixture } from './load';

const ohlcv = (n: string) => fixture<OhlcvBody>(`coingecko/${n}`).body.data.attributes.ohlcv_list;
const tsla = takeReading({ ticker: 'TSLA', poolRef: COVERAGE.TSLA, friClose: { price: 400, at: '2026-11-27T18:00:00Z', source: 'yahoo' }, readingAt: '2026-11-29T22:00:00Z', candles: ohlcv('ohlcv-tsla-2026-11-29'), trades: fixture<TradesBody>('coingecko/trades-tsla-2026-11-29').body, pool: null });
// A quiet AAPL Sunday: the real rule refuses it as stale.
const aaplRefused = takeReading({ ticker: 'AAPL', poolRef: COVERAGE.AAPL, friClose: { price: 283.78, at: '2026-06-26T20:00:00Z', source: 'yahoo' }, readingAt: '2026-06-28T22:00:00Z', candles: ohlcv('ohlcv-aapl-2026-06-28'), trades: null, pool: null });

function doc(monday: string, readings: WeekendDoc['readings'], grades: WeekendDoc['grades'], capture: WeekendDoc['capture'] = 'recomputed'): WeekendDoc {
  return { version: 1, monday, capture, readAt: '2026-12-03T22:00:00Z', readingAt: `${monday}T00:00:00Z`, readings, fingerprint: null, proof: null, grades, gradedAt: grades ? '2026-12-03T22:00:00Z' : null };
}
const g = (monOpen: number, sunday: number | null, fri = 400) => ({ ticker: 'TSLA' as const, monOpen: { price: monOpen, at: '2026-11-30T14:30:00Z', source: 'yahoo' as const }, ...grade(fri, monOpen, sunday) });
const day = (m: string) => fmtDate(mondayIso(m));

describe('stockView', () => {
  // Three graded TSLA weekends (one closer, two not), a holiday gap on 16 Nov, and this weekend still pending.
  const docs = [
    doc('2026-11-30', [tsla], null, 'live'),
    doc('2026-11-23', [tsla], [g(415.02, tsla.price!)]),
    doc('2026-11-09', [tsla], [g(tsla.price! + 1, tsla.price!)]),
    doc('2026-11-02', [tsla], [g(400.5, tsla.price!)]),
  ];
  const v = stockView(docs, 'TSLA');

  it('lists every weekend with a reading, oldest first, each in its state', () => {
    expect(v.weeks.map((w) => [w.monday, w.kind])).toEqual([
      ['2026-11-02', 'graded'],
      ['2026-11-09', 'graded'],
      ['2026-11-23', 'graded'],
      ['2026-11-30', 'pending'],
    ]);
  });
  it('counts closer-than-Friday over graded weekends only, and gives the graded range', () => {
    expect(v.graded).toBe(3);
    expect(v.closer).toBe(2); // 9 Nov (open a dollar above Sunday) and 23 Nov; 2 Nov the open sat on Friday's close
    expect([v.first, v.last]).toEqual(['2026-11-02', '2026-11-23']);
    expect(v.live).toBe(0); // the live weekend is not graded yet
  });
  it('takes medians of the absolute misses, Sunday and Friday', () => {
    const miss = v.weeks.flatMap((w) => (w.kind === 'graded' ? [Math.abs(w.missBps)] : [])).sort((a, b) => a - b);
    expect(v.medianMissBps).toBe(miss[1]);
    expect(v.medianFridayBps).toBeGreaterThan(0);
  });
  it('the summary carries the sample size and the date range, never a claim beyond them', () => {
    const s = stockSummary(v, day);
    expect(s).toContain('on 2 of 3 graded weekends, 2 Nov 2026 to 23 Nov 2026');
    expect(s).toMatch(/median miss was \d+ bps/);
    expect(s).not.toMatch(/predict|accurate/i);
  });
  it('sorts the table by date, by either miss, or by who was nearer, with the ungraded weekend always last', () => {
    const order = (k: Parameters<typeof sortWeeks>[1], flip = false) => sortWeeks(v.weeks, k, flip).map((w) => w.monday);
    expect(order('date')).toEqual(['2026-11-30', '2026-11-23', '2026-11-09', '2026-11-02']);
    expect(order('date', true)).toEqual(['2026-11-02', '2026-11-09', '2026-11-23', '2026-11-30']);
    const graded = v.weeks.filter((w) => w.kind === 'graded');
    const bySize = (f: (w: (typeof graded)[number]) => number) => [...graded].sort((a, b) => f(a) - f(b)).map((w) => w.monday);
    expect(order('sun')).toEqual([...bySize((w) => Math.abs(w.missBps)), '2026-11-30']);
    expect(order('sun', true)).toEqual([...bySize((w) => Math.abs(w.missBps)).reverse(), '2026-11-30']);
    expect(order('fri')).toEqual([...bySize((w) => Math.abs(w.fridayMissBps!)), '2026-11-30']);
    const nearer = sortWeeks(v.weeks, 'nearer', false).map((w) => (w.kind === 'graded' ? w.closer : null));
    expect(nearer).toEqual([true, true, false, null]);
    expect(sortWeeks(v.weeks, 'nearer', true).map((w) => (w.kind === 'graded' ? w.closer : null))).toEqual([false, true, true, null]);
  });
  it('the calendar leaves a gap where no weekend was read', () => {
    const c = calendar(v.weeks);
    expect(c.map((x) => x.monday)).toEqual(['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30']);
    expect(c[2].week).toBeNull();
  });
});

describe('refused weekends', () => {
  it('are listed with their reason, kept out of the count, and named in the summary', () => {
    expect(aaplRefused.status).toBe('refused');
    const v = stockView([doc('2026-06-29', [aaplRefused], [{ ...g(286.73, null, 283.78), ticker: 'AAPL' }])], 'AAPL');
    expect(v.weeks[0]).toMatchObject({ kind: 'refused', reason: 'stale' });
    expect(v.weeks[0].fridayMissBps).toBeCloseTo((283.78 / 286.73 - 1) * 1e4, 6);
    expect([v.graded, v.refused, v.medianMissBps]).toEqual([0, 1, null]);
    expect(stockSummary(v, day)).toBe('No weekend has been graded yet. One weekend was refused and isn’t counted.');
  });
});

describe('a stock with nothing stored', () => {
  it('says so, and the chart helpers stay empty', () => {
    const v = stockView([doc('2026-11-23', [tsla], null)], 'NVDA');
    expect(v.weeks).toEqual([]);
    expect(stockSummary(v, day)).toBe('No weekend has been read for this stock yet.');
    expect(calendar(v.weeks)).toEqual([]);
    expect(chartScale(v.weeks)).toBe(100);
  });
});

describe('chartScale', () => {
  it('fits the 90th percentile with room, and leaves a lone outlier off the scale', () => {
    const weeks = Array.from({ length: 20 }, (_, i) => ({ monday: `2026-01-${String(i + 1).padStart(2, '0')}`, capture: 'recomputed' as const, depthUsd: null, kind: 'graded' as const, missBps: 50, fridayMissBps: i === 19 ? -2400 : 100, closer: true, band: 'near' as const }));
    expect(chartScale(weeks)).toBe(150); // p90 = 100, ×1.2 → the next step
  });
});

describe('tickerFromSlug', () => {
  it('reads either case and refuses anything else', () => {
    expect(tickerFromSlug('tsla')).toBe('TSLA');
    expect(tickerFromSlug('QQQ')).toBe('QQQ');
    expect(tickerFromSlug('msft')).toBeNull();
    expect(tickerFromSlug('')).toBeNull();
  });
});
