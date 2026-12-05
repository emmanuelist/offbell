// The instrument's states, server-rendered from real readings (captured responses): graded, taken but not yet
// graded (Sunday night), and refused.
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Instrument } from '../src/components/instrument';
import { TickerProvider } from '../src/components/ticker-context';
import { COVERAGE } from '../src/lib/coverage';
import { grade } from '../src/lib/maths';
import { takeReading } from '../src/lib/reading';
import { buildRecord } from '../src/lib/record';
import { takeSize } from '../src/lib/size';
import type { OhlcvBody, TradesBody, WeekendDoc } from '../src/lib/types';
import { featuredFrom } from '../src/lib/view';
import { jupSources } from './jupiter-sources';
import { fixture } from './load';

const ohlcv = (n: string) => fixture<OhlcvBody>(`coingecko/${n}`).body.data.attributes.ohlcv_list;
const tsla = takeReading({ ticker: 'TSLA', poolRef: COVERAGE.TSLA, friClose: { price: 400, at: '2026-11-27T18:00:00Z', source: 'yahoo' }, readingAt: '2026-11-29T22:00:00Z', candles: ohlcv('ohlcv-tsla-2026-11-29'), trades: fixture<TradesBody>('coingecko/trades-tsla-2026-11-29').body, pool: null });
const aapl = takeReading({ ticker: 'AAPL', poolRef: COVERAGE.AAPL, friClose: { price: 283.78, at: '2026-06-26T20:00:00Z', source: 'yahoo' }, readingAt: '2026-06-28T22:00:00Z', candles: ohlcv('ohlcv-aapl-2026-06-28'), trades: null, pool: null });

function render(doc: WeekendDoc, now: string) {
  const f = featuredFrom(doc, buildRecord([doc]), {});
  // React marks text boundaries with <!-- -->; strip them so assertions read the visible text.
  return renderToString(<TickerProvider initial={f.rows[0].ticker}><Instrument f={f} renderedAt={now} /></TickerProvider>).replaceAll('<!-- -->', '');
}
const base = { version: 1 as const, readAt: '2026-11-29T22:10:00Z', fingerprint: null, proof: null };

describe('Instrument states', () => {
  it('graded: shows the miss in basis points and the record', () => {
    const doc: WeekendDoc = { ...base, monday: '2026-11-30', capture: 'recomputed', readingAt: '2026-11-29T22:00:00Z', readings: [tsla], grades: [{ ticker: 'TSLA', monOpen: { price: 415.02, at: '2026-11-30T14:30:00Z', source: 'yahoo' }, ...grade(400, 415.02, tsla.price!) }], gradedAt: '2026-11-30T15:00:00Z' };
    const html = render(doc, '2026-12-03T22:00:00Z');
    expect(html).toContain('Sunday missed</a>');
    expect(html).toContain('Sunday read low');
    expect(html).toContain('Recomputed, so no memo');
    expect(html).toContain('Sunday closer than Friday</dt><dd><b><a href="/stock/tsla">1 of 1, 30 Nov 2026</a>');
    expect(html).toContain('271');
    // Friday's miss beside Sunday's, and the verdict from the numbers shown: |−362| vs |−271|
    expect(html).toContain('Friday missed</a>');
    expect(html).toContain('Sunday closer</a> by 91 bps');
  });

  it('taken, not graded: says it is graded at the open, never shows a miss', () => {
    const doc: WeekendDoc = { ...base, monday: '2026-11-30', capture: 'live', readingAt: '2026-11-29T22:00:00Z', readings: [tsla], grades: null, gradedAt: null };
    const html = render(doc, '2026-11-29T23:00:00Z');
    expect(html).toContain('Graded at the open');
    expect(html).toContain('This weekend');
    expect(html).toContain('Memo pending');
    expect(html).not.toContain('Sunday missed</a>');
  });

  it('taken with tradable size: shows the three costs, the quote time and the Jupiter credit, never the raw quote', async () => {
    const size = await takeSize(COVERAGE.TSLA.mint, 420.83486794, { fetch: jupSources, sleep: async () => {}, at: () => '2026-11-29T22:04:00Z' });
    const doc: WeekendDoc = { ...base, monday: '2026-11-30', capture: 'live', readingAt: '2026-11-29T22:00:00Z', readings: [{ ...tsla, size }], grades: null, gradedAt: null };
    const html = render(doc, '2026-11-29T23:00:00Z');
    expect(html).toContain('Buying, against the pool price');
    expect(html.replace(/<[^>]+>/g, '')).toContain('$1K +33 bps · $10K +37 bps · $100K +112 bps');
    expect(html).toContain('Quotes powered by Jupiter (Metis)');
    expect(html).toContain('22:04 UTC');
    expect(html).not.toContain('236853084');
  });

  it('recomputed weekends carry no size row', () => {
    const doc: WeekendDoc = { ...base, monday: '2026-11-30', capture: 'recomputed', readingAt: '2026-11-29T22:00:00Z', readings: [tsla], grades: null, gradedAt: null };
    expect(render(doc, '2026-11-29T23:00:00Z')).not.toContain('Jupiter');
  });

  it('refused: says REFUSED with the reason, never a price', () => {
    const doc: WeekendDoc = { ...base, monday: '2026-06-29', capture: 'recomputed', readingAt: '2026-06-28T22:00:00Z', readings: [aapl], grades: [{ ticker: 'AAPL', monOpen: { price: 286.73, at: '2026-06-29T13:30:00Z', source: 'yahoo' }, ...grade(283.78, 286.73, null) }], gradedAt: '2026-06-29T15:00:00Z' };
    const html = render(doc, '2026-12-03T22:00:00Z');
    expect(html).toContain('REFUSED');
    expect(html).toContain('No reading');
    expect(html).toContain('href="/method#refusals"');
    expect(html).toContain('href="/method#friday-close"');
    expect(html.replace(/<[^>]+>/g, '')).toContain('A refused weekend is never graded or counted');
    expect(html).not.toContain('Sunday missed</a>');
    expect(html).not.toMatch(/Sunday read (low|high)/);
  });
});
