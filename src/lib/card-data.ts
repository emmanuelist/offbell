// What a share card needs for one weekend: the weekend with its lead stock's trace, and the record's totals.
// The homepage card uses the latest weekend; each weekend page uses its own.
import 'server-only';
import { DISPLAY_ORDER, type Ticker } from './coverage';
import { loadTraces } from './page-data';
import { buildRecord } from './record';
import type { WeekendDoc } from './types';
import { featuredFrom, type Featured } from './view';

export async function cardFor(doc: WeekendDoc | null, docs: WeekendDoc[]): Promise<{ f: Featured | null; graded: number; since: string | null }> {
  const record = buildRecord(docs);
  const graded = DISPLAY_ORDER.reduce((n, t) => n + record[t].graded.length, 0);
  const since = DISPLAY_ORDER.map((t) => record[t].first).filter((m): m is string => m != null).sort()[0] ?? null;
  if (!doc) return { f: null, graded, since };
  const lead = DISPLAY_ORDER.find((t) => doc.readings.some((r) => r.ticker === t)) as Ticker | undefined;
  const traces = lead ? await loadTraces(doc, [lead]) : {};
  return { f: featuredFrom(doc, record, traces), graded, since };
}
