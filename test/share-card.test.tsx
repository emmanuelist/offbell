// The share card renders in every state from real readings (captured responses): graded, taken and awaiting
// the open (Sunday night), refused, and nothing stored yet. Set CARD_OUT=<dir> to write the PNGs and look.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { describe, expect, it } from 'vitest';
import { COVERAGE } from '../src/lib/coverage';
import { grade } from '../src/lib/maths';
import { takeReading } from '../src/lib/reading';
import { buildRecord } from '../src/lib/record';
import { CARD_SIZE, cardFonts, ShareCard } from '../src/lib/share-card';
import type { OhlcvBody, TradesBody, WeekendDoc } from '../src/lib/types';
import { featuredFrom, type Trace } from '../src/lib/view';
import { fixture } from './load';

const ohlcv = (n: string) => fixture<OhlcvBody>(`coingecko/${n}`).body.data.attributes.ohlcv_list;
const tslaCandles = ohlcv('ohlcv-tsla-2026-11-29');
const tsla = takeReading({ ticker: 'TSLA', poolRef: COVERAGE.TSLA, friClose: { price: 400, at: '2026-11-27T18:00:00Z', source: 'yahoo' }, readingAt: '2026-11-29T22:00:00Z', candles: tslaCandles, trades: fixture<TradesBody>('coingecko/trades-tsla-2026-11-29').body, pool: null });
const aapl = takeReading({ ticker: 'AAPL', poolRef: COVERAGE.AAPL, friClose: { price: 283.78, at: '2026-06-26T20:00:00Z', source: 'yahoo' }, readingAt: '2026-06-28T22:00:00Z', candles: ohlcv('ohlcv-aapl-2026-06-28'), trades: null, pool: null });
const tslaTrace: Trace = tslaCandles.map(([t, , , , c]) => [t + 3600, Number(c)] as [number, number]).sort((a, b) => a[0] - b[0]);
const base = { version: 1 as const, readAt: '2026-11-29T22:10:00Z', fingerprint: null, proof: null };

const docs: Record<string, WeekendDoc> = {
  graded: { ...base, monday: '2026-11-30', capture: 'recomputed', readingAt: '2026-11-29T22:00:00Z', readings: [tsla], grades: [{ ticker: 'TSLA', monOpen: { price: 415.02, at: '2026-11-30T14:30:00Z', source: 'yahoo' }, ...grade(400, 415.02, tsla.price!) }], gradedAt: '2026-11-30T15:00:00Z' },
  taken: { ...base, monday: '2026-11-30', capture: 'live', readingAt: '2026-11-29T22:00:00Z', readings: [tsla], grades: null, gradedAt: null },
  refused: { ...base, monday: '2026-06-29', capture: 'recomputed', readingAt: '2026-06-28T22:00:00Z', readings: [aapl], grades: [{ ticker: 'AAPL', monOpen: { price: 286.73, at: '2026-06-29T13:30:00Z', source: 'yahoo' }, ...grade(283.78, 286.73, null) }], gradedAt: '2026-06-29T15:00:00Z' },
};

async function render(name: string, doc: WeekendDoc | null) {
  const f = doc ? featuredFrom(doc, buildRecord([doc]), doc.readings[0].ticker === 'TSLA' ? { TSLA: tslaTrace } : {}) : null;
  const res = new ImageResponse(<ShareCard f={f} graded={doc ? 181 : 0} since={doc ? '2025-07-14' : null} />, { ...CARD_SIZE, fonts: await cardFonts() });
  const png = Buffer.from(await res.arrayBuffer());
  if (process.env.CARD_OUT) {
    await mkdir(process.env.CARD_OUT, { recursive: true });
    await writeFile(join(process.env.CARD_OUT, `card-${name}.png`), png);
  }
  return png;
}

describe('Share card', () => {
  for (const name of ['graded', 'taken', 'refused', 'empty'] as const) {
    it(`renders a ${CARD_SIZE.width}×${CARD_SIZE.height} PNG when ${name}`, async () => {
      const png = await render(name, name === 'empty' ? null : docs[name]);
      expect(png.subarray(1, 4).toString()).toBe('PNG');
      expect(png.readUInt32BE(16)).toBe(CARD_SIZE.width);
      expect(png.readUInt32BE(20)).toBe(CARD_SIZE.height);
    }, 30_000);
  }
});
