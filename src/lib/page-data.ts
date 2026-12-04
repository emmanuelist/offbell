// What the pages read: every weekend document from Blob, and each weekend's hourly trace from
// CoinGecko. Cached so the first screen is prerendered; the jobs revalidate the `weekends` tag.
import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { getHourlyCandles, getPool } from './coingecko';
import { weekendStore } from './store';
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
    const docs = await weekendStore.readAll();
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
  try {
    const body = await getHourlyCandles(pool, end, 80);
    const start = Date.parse(fridayCloseAt(monday)) / 1000;
    const stop = Date.parse(end) / 1000;
    // A finished weekend's candles never change, so they are kept; a weekend in progress is re-read often.
    if (finished) cacheLife('max');
    else cacheLife('minutes');
    return body.data.attributes.ohlcv_list
      .map(([t, , , , c]) => [t + 3600, Number(c)] as [number, number]) // a candle's close is the price as of its end
      .filter(([t]) => t >= start && t <= stop)
      .sort((a, b) => a[0] - b[0]);
  } catch {
    // A failed read is kept only briefly, never for the life of the weekend.
    cacheLife('minutes');
    return null;
  }
}

/** The hourly traces for a weekend's stocks (all of them, or only the ones named). */
export async function loadTraces(doc: WeekendDoc, only?: string[]): Promise<Record<string, Trace | null>> {
  const rs = doc.readings.filter((r) => !only || only.includes(r.ticker));
  return Object.fromEntries(await Promise.all(rs.map(async (r) => [r.ticker, await loadTrace(r.poolRef.pool, doc.monday)] as const)));
}

export interface PoolNow {
  depthUsd: number | null;
  volume24hUsd: number | null;
  readAt: string;
  error: string | null;
}

const num = (s: string | null | undefined) => (s == null || s === '' || !Number.isFinite(Number(s)) ? null : Number(s));

/** The pool's depth and 24-hour volume now, from CoinGecko, with when it was read. Kept for minutes, not hours. */
export async function loadPoolNow(pool: string): Promise<PoolNow> {
  'use cache';
  cacheLife('minutes');
  const readAt = new Date().toISOString();
  try {
    const a = (await getPool(pool)).data.attributes;
    return { depthUsd: num(a.reserve_in_usd), volume24hUsd: num(a.volume_usd.h24), readAt, error: null };
  } catch (e) {
    return { depthUsd: null, volume24hUsd: null, readAt, error: e instanceof Error ? e.message : String(e) };
  }
}
