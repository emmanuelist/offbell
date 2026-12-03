// The record (DATA_CONTRACTS "Record"): computed from every weekend document, never stored.
import { TICKERS, type Ticker } from './coverage';
import { median, type Band } from './maths';
import type { RefusalReason, WeekendDoc } from './types';

export interface GradedWeekend {
  monday: string;
  capture: WeekendDoc['capture'];
  friClose: number;
  sunday: number;
  monOpen: number;
  impliedBps: number;
  actualBps: number;
  missBps: number;
  fridayMissBps: number;
  closer: boolean;
  band: Band;
}

export interface RefusedWeekend {
  monday: string;
  reason: RefusalReason;
  detail: string;
}

export interface TickerRecord {
  ticker: Ticker;
  graded: GradedWeekend[]; // oldest first
  refused: RefusedWeekend[];
  closer: number;
  medianMissBps: number | null; // median of |miss|
  first: string | null;
  last: string | null;
  live: number;
}

export function buildRecord(docs: WeekendDoc[]): Record<Ticker, TickerRecord> {
  const sorted = [...docs].sort((a, b) => a.monday.localeCompare(b.monday));
  const empty = (ticker: Ticker): TickerRecord => ({ ticker, graded: [], refused: [], closer: 0, medianMissBps: null, first: null, last: null, live: 0 });
  const rec = Object.fromEntries(TICKERS.map((t) => [t, empty(t)])) as unknown as Record<Ticker, TickerRecord>;

  for (const doc of sorted) {
    for (const r of doc.readings) {
      const R = rec[r.ticker];
      if (r.status === 'refused') {
        R.refused.push({ monday: doc.monday, reason: r.refusal!.reason, detail: r.refusal!.detail });
        continue;
      }
      const g = doc.grades?.find((x) => x.ticker === r.ticker);
      if (!g || g.missBps == null || g.band == null || g.closer == null) continue; // taken, not graded yet
      R.graded.push({
        monday: doc.monday,
        capture: doc.capture,
        friClose: r.friClose.price,
        sunday: r.price!,
        monOpen: g.monOpen.price,
        impliedBps: r.impliedBps!,
        actualBps: g.actualBps,
        missBps: g.missBps,
        fridayMissBps: g.fridayMissBps,
        closer: g.closer,
        band: g.band,
      });
      if (doc.capture === 'live') R.live++;
    }
  }
  for (const R of Object.values(rec)) {
    R.closer = R.graded.filter((g) => g.closer).length;
    R.medianMissBps = median(R.graded.map((g) => Math.abs(g.missBps)));
    R.first = R.graded[0]?.monday ?? null;
    R.last = R.graded.at(-1)?.monday ?? null;
  }
  return rec;
}
