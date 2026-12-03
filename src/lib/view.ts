// What the homepage hands its client components: one weekend, five rows, all plain data.
import { COVERAGE, DISPLAY_ORDER, NAMES, type Ticker } from './coverage';
import type { TickerRecord } from './record';
import { fridayCloseAt, mondayOpenAt } from './time';
import type { Grade, Proof, Reading, WeekendDoc } from './types';

export type Trace = [number, number][];

export interface InstrumentRow {
  ticker: Ticker;
  name: string;
  pool: string;
  dex: string;
  reading: Reading;
  grade: Grade | null;
  trace: Trace | null;
  record: { closer: number; graded: number; medianMissBps: number | null };
}

export interface Featured {
  monday: string;
  capture: WeekendDoc['capture'];
  readAt: string;
  readingAt: string;
  friCloseAt: string;
  monOpenAt: string;
  graded: boolean;
  proof: Proof | null;
  fingerprint: string | null;
  rows: InstrumentRow[];
}

export function featuredFrom(doc: WeekendDoc, record: Record<Ticker, TickerRecord>, traces: Partial<Record<Ticker, Trace | null>>): Featured {
  const rows = DISPLAY_ORDER.flatMap((t): InstrumentRow[] => {
    const reading = doc.readings.find((r) => r.ticker === t);
    if (!reading) return [];
    const R = record[t];
    return [{
      ticker: t,
      name: NAMES[t],
      pool: COVERAGE[t].pool,
      dex: COVERAGE[t].dex,
      reading,
      grade: doc.grades?.find((g) => g.ticker === t) ?? null,
      trace: traces[t] ?? null,
      record: { closer: R.closer, graded: R.graded.length, medianMissBps: R.medianMissBps },
    }];
  });
  return {
    monday: doc.monday,
    capture: doc.capture,
    readAt: doc.readAt,
    readingAt: doc.readingAt,
    friCloseAt: fridayCloseAt(doc.monday),
    monOpenAt: mondayOpenAt(doc.monday),
    graded: doc.grades != null,
    proof: doc.proof,
    fingerprint: doc.fingerprint,
    rows,
  };
}
