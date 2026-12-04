// The method page's live parts: a worked example built from a real graded weekend, and the record's totals.
// Pure: weekend documents in. The example recomputes every figure from the stored raw prices with the same maths
// the jobs use, so the page shows the formulas working on real numbers, not illustrations.
import { DISPLAY_ORDER, NAMES, type Ticker } from './coverage';
import { band, bps, type Band } from './maths';
import { buildRecord } from './record';
import { fridayCloseAt, mondayOpenAt } from './time';
import type { RefusalReason, WeekendDoc } from './types';

export interface Worked {
  monday: string;
  capture: WeekendDoc['capture'];
  ticker: Ticker;
  name: string;
  friClose: number;
  friCloseAt: string;
  sunday: number;
  candleAt: string;
  candleVolumeUsd: number;
  monOpen: number;
  monOpenAt: string;
  impliedBps: number;
  actualBps: number;
  missBps: number;
  fridayMissBps: number;
  closer: boolean;
  band: Band;
}

/** The latest graded weekend's first graded stock (in display order), worked through from its raw prices. */
export function workedExample(docs: WeekendDoc[]): Worked | null {
  for (const doc of [...docs].sort((a, b) => b.monday.localeCompare(a.monday))) {
    for (const t of DISPLAY_ORDER) {
      const r = doc.readings.find((x) => x.ticker === t);
      const g = doc.grades?.find((x) => x.ticker === t);
      if (r?.status !== 'taken' || r.price == null || !r.candleAt || !g || g.missBps == null) continue;
      const missBps = bps(r.price, g.monOpen.price);
      const fridayMissBps = bps(r.friClose.price, g.monOpen.price);
      return {
        monday: doc.monday,
        capture: doc.capture,
        ticker: t,
        name: NAMES[t],
        friClose: r.friClose.price,
        friCloseAt: fridayCloseAt(doc.monday),
        sunday: r.price,
        candleAt: r.candleAt,
        candleVolumeUsd: r.candleVolumeUsd ?? 0,
        monOpen: g.monOpen.price,
        monOpenAt: mondayOpenAt(doc.monday),
        impliedBps: bps(r.price, r.friClose.price),
        actualBps: bps(g.monOpen.price, r.friClose.price),
        missBps,
        fridayMissBps,
        closer: Math.abs(missBps) < Math.abs(fridayMissBps),
        band: band(missBps),
      };
    }
  }
  return null;
}

export interface Totals {
  graded: number;
  closer: number;
  first: string | null;
  last: string | null;
  refused: Record<RefusalReason, number>;
  live: number;
  weekends: number;
}

/** Totals across the five stocks, with the range they cover. */
export function totals(docs: WeekendDoc[]): Totals {
  const rec = buildRecord(docs);
  const rs = DISPLAY_ORDER.map((t) => rec[t]);
  const firsts = rs.map((r) => r.first).filter((m): m is string => m != null).sort();
  const lasts = rs.map((r) => r.last).filter((m): m is string => m != null).sort();
  const refused = { stale: 0, thin: 0, unavailable: 0 };
  for (const r of rs) for (const x of r.refused) refused[x.reason]++;
  return {
    graded: rs.reduce((n, r) => n + r.graded.length, 0),
    closer: rs.reduce((n, r) => n + r.closer, 0),
    first: firsts[0] ?? null,
    last: lasts.at(-1) ?? null,
    refused,
    live: docs.filter((d) => d.capture === 'live').length,
    weekends: docs.length,
  };
}
