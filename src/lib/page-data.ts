// What the pages read: every weekend document from Blob, and each weekend's hourly trace from
// CoinGecko. Cached so the first screen is prerendered; the jobs revalidate the `weekends` tag.
import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { getHourlyCandles } from './coingecko';
import { listMondays, readMany } from './store';
import { fridayCloseAt, mondayOpenAt } from './time';
import type { WeekendDoc } from './types';

export interface Loaded {
  docs: WeekendDoc[];
  readAt: string;
  error: string | null;
}

export async function loadWeekends(): Promise<Loaded> {
  'use cache';
  cacheTag('weekends');
  const readAt = new Date().toISOString();
  try {
    const mondays = await listMondays();
    const docs = await readMany(mondays);
    cacheLife('hours');
    return { docs, readAt, error: null };
  } catch (e) {
    // A failed read is cached briefly, so the page recovers within minutes rather than an hour.
    cacheLife('minutes');
    return { docs: [], readAt, error: e instanceof Error ? e.message : String(e) };
  }
}

export type Trace = [number, number][]; // [price-as-of instant (unix s), close USD]

/** Hourly closes from Friday's close to Monday's open (or to now, mid-weekend). Null when unavailable. */
export async function loadTrace(pool: string, monday: string): Promise<Trace | null> {
  'use cache';
  const end = mondayOpenAt(monday);
  const finished = Date.now() > Date.parse(end) + 3_600_000;
  if (finished) cacheLife('max');
  else cacheLife('minutes');
  try {
    const body = await getHourlyCandles(pool, end, 80);
    const start = Date.parse(fridayCloseAt(monday)) / 1000;
    const stop = Date.parse(end) / 1000;
    return body.data.attributes.ohlcv_list
      .map(([t, , , , c]) => [t + 3600, Number(c)] as [number, number]) // a candle's close is the price as of its end
      .filter(([t]) => t >= start && t <= stop)
      .sort((a, b) => a[0] - b[0]);
  } catch {
    return null;
  }
}
