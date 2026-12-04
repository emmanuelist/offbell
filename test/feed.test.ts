// The public feed against DATA_CONTRACTS.md "Shapes": real documents pass the contract check, and each kind of
// break is caught. Real documents: the live rehearsal weekend (with tradable size and a devnet proof, captured from the
// store) and readings the real rule took on captured CoinGecko responses (taken and graded, refused).
import { describe, expect, it } from 'vitest';
import { checkFeed, checkWeekendDoc } from '../src/lib/contract';
import { COVERAGE } from '../src/lib/coverage';
import { feedFrom } from '../src/lib/feed';
import { grade } from '../src/lib/maths';
import { takeReading } from '../src/lib/reading';
import type { OhlcvBody, TradesBody, WeekendDoc } from '../src/lib/types';
import { fixture } from './load';

const live = fixture<WeekendDoc>('proof/rehearsal-doc-2026-11-30').body;
const ohlcv = (n: string) => fixture<OhlcvBody>(`coingecko/${n}`).body.data.attributes.ohlcv_list;
const tsla = takeReading({ ticker: 'TSLA', poolRef: COVERAGE.TSLA, friClose: { price: 400, at: '2026-11-27T18:00:00Z', source: 'yahoo' }, readingAt: '2026-11-29T22:00:00Z', candles: ohlcv('ohlcv-tsla-2026-11-29'), trades: fixture<TradesBody>('coingecko/trades-tsla-2026-11-29').body, pool: null });
const aapl = takeReading({ ticker: 'AAPL', poolRef: COVERAGE.AAPL, friClose: { price: 283.78, at: '2026-06-26T20:00:00Z', source: 'yahoo' }, readingAt: '2026-06-28T22:00:00Z', candles: ohlcv('ohlcv-aapl-2026-06-28'), trades: null, pool: null });
const recomputed: WeekendDoc = {
  version: 1, monday: '2026-06-29', capture: 'recomputed', readAt: '2026-12-04T10:00:00Z', readingAt: '2026-06-28T22:00:00Z',
  readings: [tsla, aapl], fingerprint: null, proof: null, gradedAt: '2026-12-04T10:00:00Z',
  grades: [
    { ticker: 'TSLA', monOpen: { price: 415.02, at: '2026-06-29T13:30:00Z', source: 'yahoo' }, ...grade(400, 415.02, tsla.price!) },
    { ticker: 'AAPL', monOpen: { price: 286.73, at: '2026-06-29T13:30:00Z', source: 'yahoo' }, ...grade(283.78, 286.73, null) },
  ],
};
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

describe('real documents meet the contract', () => {
  it('the live rehearsal weekend, with size and a devnet proof', () => {
    expect(live.readings.some((r) => r.size)).toBe(true);
    expect(live.proof).not.toBeNull();
    expect(checkWeekendDoc(live)).toEqual([]);
  });
  it('a recomputed weekend with a graded and a refused reading', () => {
    expect(aapl.status).toBe('refused');
    expect(checkWeekendDoc(recomputed)).toEqual([]);
  });
  it('the feed built from them: oldest first, counted, credited, including Jupiter because size is present', () => {
    const feed = JSON.parse(JSON.stringify(feedFrom([live, recomputed])));
    expect(checkFeed(feed)).toEqual([]);
    expect(feed.weekends.map((w: WeekendDoc) => w.monday)).toEqual(['2026-06-29', '2026-11-30']);
    expect([feed.count, feed.first, feed.last]).toEqual([2, '2026-06-29', '2026-11-30']);
    expect(feed.attribution.quotes).toContain('Jupiter (Metis)');
  });
  it('no Jupiter credit when no reading carries size, and an empty store is a valid, empty feed', () => {
    expect(feedFrom([recomputed]).attribution).not.toHaveProperty('quotes');
    expect(checkFeed(JSON.parse(JSON.stringify(feedFrom([]))))).toEqual([]);
  });
});

describe('breaks are caught', () => {
  const sized = live.readings.findIndex((r) => r.size);
  const cases: [string, (d: WeekendDoc) => void, RegExp][] = [
    ['a raw quote field in size', (d) => Object.assign(d.readings[sized].size!.costs[0], { outAmount: '123' }), /costs\[0\]\.outAmount: not in the contract/],
    ['a taken reading with no price', (d) => delete d.readings[0].price, /price: a taken reading needs a price/],
    ['a refused reading carrying a price', (d) => Object.assign(d.readings[1], { price: 1 }), /never carries a price/],
    ['a grade with a miss but no band', (d) => { d.grades![0].band = null; }, /all set, or all null/],
    ['a weekend keyed by a Sunday', (d) => { d.monday = '2026-06-28'; }, /monday: a Monday/],
    ['a time without its zone', (d) => { d.readAt = '2026-12-04T10:00:00'; }, /ISO instants in UTC/],
    ['a field the contract doesn’t have', (d) => Object.assign(d, { note: 'x' }), /weekend\.note: not in the contract/],
  ];
  for (const [name, mutate, problem] of cases) {
    it(name, () => {
      const d = clone(name.includes('size') ? live : recomputed);
      mutate(d);
      expect(checkWeekendDoc(d).join('\n')).toMatch(problem);
    });
  }
  it('a proof whose memo carries another fingerprint', () => {
    const d = clone(live);
    d.proof!.memo = d.proof!.memo.replace(/.$/, (c) => (c === '0' ? '1' : '0'));
    expect(checkWeekendDoc(d).join('\n')).toMatch(/memo: must carry this weekend's fingerprint/);
  });
  it('a feed out of order, miscounted, or without the CoinGecko credit', () => {
    const f = JSON.parse(JSON.stringify(feedFrom([live, recomputed])));
    f.weekends.reverse();
    f.count = 3;
    f.attribution.data = 'Data from somewhere';
    const p = checkFeed(f).join('\n');
    expect(p).toMatch(/oldest first/);
    expect(p).toMatch(/count: must equal/);
    expect(p).toMatch(/crediting CoinGecko API/);
  });
});
