// One stock across every stored weekend: what the stock page shows. Pure: weekend documents in, plain data out.
// Every figure here is Offbell's own measurement, computed from the stored readings and grades.
import { COVERAGE, NAMES, POOL_CREATED, TICKERS, type PoolRef, type Ticker } from './coverage';
import { readable } from './format';
import { median, type Band } from './maths';
import type { RefusalReason, WeekendDoc } from './types';

interface WeekBase {
  monday: string;
  capture: WeekendDoc['capture'];
  /** Pool depth when the reading was taken: live captures only, null on recomputed weekends. */
  depthUsd: number | null;
  /** Friday's close against Monday's open, in bps; null until graded. */
  fridayMissBps: number | null;
}

export type StockWeek =
  | (WeekBase & { kind: 'graded'; missBps: number; closer: boolean; band: Band })
  | (WeekBase & { kind: 'refused'; reason: RefusalReason; detail: string })
  | (WeekBase & { kind: 'pending'; impliedBps: number });

export interface StockView {
  ticker: Ticker;
  name: string;
  pool: PoolRef;
  poolCreated: string;
  /** Every weekend with a reading for this stock, oldest first. */
  weeks: StockWeek[];
  graded: number;
  closer: number;
  refused: number;
  live: number;
  medianMissBps: number | null;
  medianFridayBps: number | null;
  /** The graded range: the sample every figure above is computed over. */
  first: string | null;
  last: string | null;
}

export const stockSlug = (t: Ticker) => t.toLowerCase();

/** The ticker a URL segment names, in either case; null for anything else. */
export function tickerFromSlug(slug: string): Ticker | null {
  return TICKERS.find((t) => t.toLowerCase() === slug.toLowerCase()) ?? null;
}

export function stockView(docs: WeekendDoc[], ticker: Ticker): StockView {
  const weeks: StockWeek[] = [];
  for (const doc of [...docs].sort((a, b) => a.monday.localeCompare(b.monday))) {
    const r = doc.readings.find((x) => x.ticker === ticker);
    if (!r) continue;
    const g = doc.grades?.find((x) => x.ticker === ticker) ?? null;
    const base: WeekBase = { monday: doc.monday, capture: doc.capture, depthUsd: r.depthUsd, fridayMissBps: g?.fridayMissBps ?? null };
    if (r.status === 'refused') weeks.push({ ...base, kind: 'refused', reason: r.refusal!.reason, detail: readable(r.refusal!.detail) });
    else if (g?.missBps != null && g.closer != null && g.band != null) weeks.push({ ...base, kind: 'graded', missBps: g.missBps, closer: g.closer, band: g.band });
    else weeks.push({ ...base, kind: 'pending', impliedBps: r.impliedBps! });
  }
  const graded = weeks.filter((w) => w.kind === 'graded');
  return {
    ticker,
    name: NAMES[ticker],
    pool: COVERAGE[ticker],
    poolCreated: POOL_CREATED[ticker],
    weeks,
    graded: graded.length,
    closer: graded.filter((w) => w.closer).length,
    refused: weeks.filter((w) => w.kind === 'refused').length,
    live: graded.filter((w) => w.capture === 'live').length,
    medianMissBps: median(graded.map((w) => Math.abs(w.missBps))),
    medianFridayBps: median(graded.map((w) => Math.abs(w.fridayMissBps!))),
    first: graded[0]?.monday ?? null,
    last: graded.at(-1)?.monday ?? null,
  };
}

/** One sentence on the stock's record, with its sample size and date range (AGENTS rule 5). */
export function stockSummary(v: StockView, fmtDate: (monday: string) => string): string {
  const ref = !v.refused ? '' : ` ${v.refused === 1 ? 'One weekend was' : `${v.refused} weekends were`} refused and ${v.refused === 1 ? 'isn’t' : 'aren’t'} counted.`;
  if (!v.graded) return v.weeks.length ? `No weekend has been graded yet.${ref}` : 'No weekend has been read for this stock yet.';
  const n = v.graded === 1 ? 'graded weekend' : 'graded weekends';
  const range = v.first === v.last ? fmtDate(v.first!) : `${fmtDate(v.first!)} to ${fmtDate(v.last!)}`;
  return (
    `Sunday’s price was nearer Monday’s open than Friday’s close on ${v.closer} of ${v.graded} ${n}, ${range}. ` +
    `The median miss was ${Math.round(v.medianMissBps!)} bps; Friday’s close missed the open by a median ${Math.round(v.medianFridayBps!)} bps.${ref}`
  );
}

const DAY = 86_400_000;

/** Every calendar week from the first reading to the last, with null where nothing was read (market holidays). */
export function calendar(weeks: StockWeek[]): { monday: string; week: StockWeek | null }[] {
  if (!weeks.length) return [];
  const by = new Map(weeks.map((w) => [w.monday, w]));
  const out: { monday: string; week: StockWeek | null }[] = [];
  for (let t = Date.parse(weeks[0].monday); t <= Date.parse(weeks.at(-1)!.monday); t += 7 * DAY) {
    const monday = new Date(t).toISOString().slice(0, 10);
    out.push({ monday, week: by.get(monday) ?? null });
  }
  return out;
}

const STEPS = [100, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000];

/**
 * The chart's half-height in bps: the 90th percentile of every plotted distance, plus a fifth, rounded up to a
 * step. Wider weekends sit at the edge, marked off the scale, so one outlier never flattens the rest.
 */
export function chartScale(weeks: StockWeek[]): number {
  const xs = weeks.flatMap((w) => [w.fridayMissBps, w.kind === 'graded' ? w.missBps : null]).filter((x): x is number => x != null).map(Math.abs);
  if (!xs.length) return STEPS[0];
  const s = [...xs].sort((a, b) => a - b);
  const p90 = s[Math.floor((s.length - 1) * 0.9)] * 1.2;
  return STEPS.find((x) => x >= p90) ?? STEPS.at(-1)!;
}

export type SortKey = 'date' | 'sun' | 'fri' | 'nearer';

// The value a column sorts on; null sorts last whichever way the column runs.
function value(w: StockWeek, k: SortKey): number | null {
  if (k === 'date') return Date.parse(`${w.monday}T00:00:00Z`);
  if (w.kind !== 'graded') return null;
  if (k === 'sun') return Math.abs(w.missBps);
  if (k === 'fri') return Math.abs(w.fridayMissBps!);
  return (w.closer ? 0 : 1e6) + Math.abs(w.missBps);
}

/** The stock table's sorts: by date (newest first), by either miss's size (smallest first), or Sunday nearer first.
 * flip reverses it. Refused and pending weekends sort last either way. */
export function sortWeeks(weeks: StockWeek[], k: SortKey, flip: boolean): StockWeek[] {
  const dir = (k === 'date' ? -1 : 1) * (flip ? -1 : 1);
  return [...weeks].sort((a, b) => {
    const x = value(a, k), y = value(b, k);
    if (x == null || y == null) return x == null && y == null ? b.monday.localeCompare(a.monday) : x == null ? 1 : -1;
    if (k === 'nearer' && flip) return (x >= 1e6 ? 0 : 1) - (y >= 1e6 ? 0 : 1) || (x % 1e6) - (y % 1e6);
    return (x - y) * dir || b.monday.localeCompare(a.monday);
  });
}

