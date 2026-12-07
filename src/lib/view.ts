// What the homepage hands its client components: one weekend, five rows, all plain data.
import { COVERAGE, DISPLAY_ORDER, NAMES, type Ticker } from './coverage';
import { MIN_CANDLE_VOLUME_USD, MIN_DEPTH_USD } from './reading';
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
  record: { closer: number; graded: number; medianMissBps: number | null; first: string | null; last: string | null };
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
      record: { closer: R.closer, graded: R.graded.length, medianMissBps: R.medianMissBps, first: R.first, last: R.last },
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

/** One sentence on how a weekend went, from its own readings and grades: Offbell's measurement. */
export function summaryOf(f: Featured, fmtBps: (b: number) => string): string {
  const refused = f.rows.filter((r) => r.reading.status === 'refused').map((r) => r.ticker);
  const all = refused.length === f.rows.length;
  const ref = !refused.length ? '' : all ? ' Every reading was refused.' : ` ${list(refused)} ${refused.length === 1 ? 'was' : 'were'} refused.`;
  if (all) return 'No reading was printed: every stock was refused, so nothing was graded.';
  if (!f.graded) return `Read Sunday at 22:00 UTC, and graded at Monday’s open, 9:30 New York.${ref}`;
  const g = f.rows.filter((r) => r.grade?.missBps != null);
  if (!g.length) return `No stock was graded.${ref}`;
  const closer = g.filter((r) => r.grade!.closer).length;
  const widest = [...g].sort((a, b) => Math.abs(b.grade!.missBps!) - Math.abs(a.grade!.missBps!))[0];
  return `Sunday’s price was nearer Monday’s open than Friday’s close for ${closer} of ${g.length} stocks. The widest miss was ${widest.ticker}, ${fmtBps(widest.grade!.missBps!)}.${ref}`;
}

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** The weekends either side of `monday` among the stored ones, oldest first. */
export function neighbours(mondays: string[], monday: string): { earlier: string | null; later: string | null } {
  const sorted = [...mondays].sort();
  const i = sorted.indexOf(monday);
  return { earlier: i > 0 ? sorted[i - 1] : null, later: i >= 0 && i < sorted.length - 1 ? sorted[i + 1] : null };
}

/** Why a reading is refused, in the words every page uses. */
export const REASON_TEXT = {
  stale: `The pool had under $${MIN_CANDLE_VOLUME_USD} of trades in every hour of the eight before 22:00 UTC: too quiet to read.`,
  thin: `The pool held under $${MIN_DEPTH_USD.toLocaleString('en-US')} of liquidity when read.`,
  unavailable: 'A source failed when the reading was due.',
} as const;

/** The same reasons as rules, for a stock none of them has happened to yet. */
export const REASON_RULE = {
  stale: `A reading is refused when the pool has under $${MIN_CANDLE_VOLUME_USD} of trades in every hour of the eight before 22:00 UTC: too quiet to read.`,
  thin: `It is refused when the pool holds under $${MIN_DEPTH_USD.toLocaleString('en-US')} of liquidity when read.`,
  unavailable: 'It is refused when a source still fails after retries.',
} as const;

/** The same reasons in a few words, for a table cell. */
export const REASON_SHORT = { stale: 'pool too quiet', thin: 'pool too thin', unavailable: 'source failed' } as const;
