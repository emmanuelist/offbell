// The Sunday capture and the Monday grade (DATA_CONTRACTS "Jobs"). Both are idempotent: a retry
// run skips work already stored. Sources are injected so tests run on captured responses.
import 'server-only';
import { type CgDeps, getHourlyCandles, getPool, getTradesInRange } from './coingecko';
import { COVERAGE, TICKERS } from './coverage';
import { canonicalJson, memoText, sha256Hex } from './fingerprint';
import { grade } from './maths';
import { LOOKBACK_HOURS, takeReading, unavailable } from './reading';
import type { WeekendStore } from './store';
import { fridayCloseAt, fridayOf, mondayOpenAt, readingAt } from './time';
import type { Grade, Proof, Reading, WeekendDoc } from './types';
import { barOn, getDailyBars } from './yahoo';

export interface JobDeps {
  cg?: CgDeps;
  fetch?: typeof fetch; // Yahoo
  now?: () => Date;
}

const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, 'Z');
const day = (date: string, plusDays: number) => new Date(Date.parse(`${date}T00:00:00Z`) + plusDays * 86_400_000).toISOString();
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** The part of a weekend document the devnet memo commits to. Grades and proof come later. */
export function fingerprintOf(doc: Pick<WeekendDoc, 'version' | 'monday' | 'capture' | 'readAt' | 'readingAt' | 'readings'>): string {
  const { version, monday, capture, readAt, readingAt: at, readings } = doc;
  return sha256Hex(canonicalJson({ version, monday, capture, readAt, readingAt: at, readings }));
}

/** Takes the five readings for a weekend live: Friday closes from Yahoo, then candles, last trade and depth from CoinGecko. */
export async function takeLiveReadings(monday: string, deps: JobDeps = {}): Promise<WeekendDoc> {
  const now = deps.now ?? (() => new Date());
  const at = readingAt(monday);
  const friday = fridayOf(monday);
  const windowStart = new Date(Date.parse(at) - LOOKBACK_HOURS * 3_600_000).toISOString();
  const lastSecond = new Date(Date.parse(at) - 1000).toISOString();

  const readings: Reading[] = [];
  for (const ticker of TICKERS) {
    const poolRef = COVERAGE[ticker];
    let friClose: Reading['friClose'];
    try {
      const bar = barOn(await getDailyBars(ticker, day(friday, 0), day(friday, 1), deps.fetch), friday);
      if (bar?.close == null) throw new Error(`No Friday close for ${ticker} on ${friday}`);
      friClose = { price: bar.close, at: fridayCloseAt(monday), source: 'yahoo' };
    } catch (e) {
      readings.push(unavailable({ ticker, poolRef, friClose: { price: NaN, at: fridayCloseAt(monday), source: 'yahoo' } }, msg(e)));
      continue;
    }
    try {
      const [pool, ohlcv, trades] = await Promise.all([
        getPool(poolRef.pool, deps.cg),
        getHourlyCandles(poolRef.pool, at, LOOKBACK_HOURS, deps.cg),
        getTradesInRange(poolRef.pool, windowStart, lastSecond, 10, deps.cg),
      ]);
      readings.push(takeReading({ ticker, poolRef, friClose, readingAt: at, candles: ohlcv.data.attributes.ohlcv_list, trades, pool }));
    } catch (e) {
      readings.push(unavailable({ ticker, poolRef, friClose }, msg(e)));
    }
  }

  const doc: WeekendDoc = {
    version: 1,
    monday,
    capture: 'live',
    readAt: iso(now()),
    readingAt: at,
    readings,
    fingerprint: null,
    proof: null,
    grades: null,
    gradedAt: null,
  };
  return { ...doc, fingerprint: fingerprintOf(doc) };
}

export type CaptureOutcome =
  | { status: 'too-early' | 'too-late'; monday: string }
  | { status: 'skipped'; monday: string; doc: WeekendDoc }
  | { status: 'captured'; monday: string; doc: WeekendDoc }
  | { status: 'stored-without-proof'; monday: string; doc: WeekendDoc; error: string };

export async function runCapture(
  monday: string,
  store: WeekendStore,
  prove: (memo: string) => Promise<Proof>,
  deps: JobDeps = {},
): Promise<CaptureOutcome> {
  const now = (deps.now ?? (() => new Date()))().getTime();
  if (now < Date.parse(readingAt(monday))) return { status: 'too-early', monday };
  // A memo sent after the open proves nothing about the weekend, so the live capture stops there.
  if (now >= Date.parse(mondayOpenAt(monday))) return { status: 'too-late', monday };

  const existing = await store.read(monday);
  if (existing?.proof) return { status: 'skipped', monday, doc: existing };

  // Keep a stored live reading and only retry its memo; never re-read a weekend that's already stored.
  let doc = existing?.capture === 'live' && existing.fingerprint ? existing : await takeLiveReadings(monday, deps);
  if (doc !== existing) await store.write(doc);

  try {
    const proof = await prove(memoText(monday, doc.fingerprint!));
    doc = { ...doc, proof };
    await store.write(doc);
    return { status: 'captured', monday, doc };
  } catch (e) {
    return { status: 'stored-without-proof', monday, doc, error: msg(e) };
  }
}

export type GradeOutcome =
  | { status: 'too-early' | 'no-reading'; monday: string }
  | { status: 'skipped' | 'graded'; monday: string; doc: WeekendDoc }
  | { status: 'not-yet'; monday: string; missing: string[] };

export async function runGrade(monday: string, store: WeekendStore, deps: JobDeps = {}): Promise<GradeOutcome> {
  const now = (deps.now ?? (() => new Date()))();
  if (now.getTime() < Date.parse(mondayOpenAt(monday)) + 15 * 60_000) return { status: 'too-early', monday };
  const doc = await store.read(monday);
  if (!doc) return { status: 'no-reading', monday };
  if (doc.grades) return { status: 'skipped', monday, doc };

  const grades: Grade[] = [];
  const missing: string[] = [];
  for (const r of doc.readings) {
    if (!Number.isFinite(r.friClose.price)) continue; // no Friday close: nothing to grade against
    try {
      const bar = barOn(await getDailyBars(r.ticker, day(monday, 0), day(monday, 1), deps.fetch), monday);
      if (bar?.open == null) throw new Error('no Monday open yet');
      const g = grade(r.friClose.price, bar.open, r.status === 'taken' ? r.price! : null);
      grades.push({ ticker: r.ticker, monOpen: { price: bar.open, at: mondayOpenAt(monday), source: 'yahoo' }, ...g });
    } catch (e) {
      missing.push(`${r.ticker}: ${msg(e)}`);
    }
  }
  if (missing.length) return { status: 'not-yet', monday, missing };

  const graded = { ...doc, grades, gradedAt: iso(now) };
  await store.write(graded);
  return { status: 'graded', monday, doc: graded };
}
