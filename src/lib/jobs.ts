// The Sunday capture and the Monday grade (DATA_CONTRACTS "Jobs"). Both are idempotent: a retry
// run skips work already stored. Sources are injected so tests run on captured responses.
import 'server-only';
import { type CgDeps, getHourlyCandles, getPool, getTradesInRange } from './coingecko';
import { COVERAGE, POOL_CREATED, TICKERS } from './coverage';
import { canonicalJson, memoText, sha256Hex } from './fingerprint';
import type { JupDeps } from './jupiter';
import { grade } from './maths';
import { LOOKBACK_HOURS, takeReading, unavailable } from './reading';
import { takeSize } from './size';
import type { WeekendStore } from './store';
import { fridayCloseAt, fridayOf, mondayOpenAt, readingAt } from './time';
import type { Grade, Proof, Reading, WeekendDoc } from './types';
import { barOn, getDailyBars } from './yahoo';

export interface JobDeps {
  cg?: CgDeps;
  fetch?: typeof fetch; // Yahoo
  jup?: JupDeps; // Jupiter quotes for tradable size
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
      const reading = takeReading({ ticker, poolRef, friClose, readingAt: at, candles: ohlcv.data.attributes.ohlcv_list, trades, pool });
      if (reading.status === 'taken') {
        const spot = Number(pool.data.attributes.base_token_price_usd);
        reading.size = await takeSize(poolRef.mint, Number.isFinite(spot) && spot > 0 ? spot : null, { ...deps.jup, at: () => iso(now()) });
      }
      readings.push(reading);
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

export type BackfillOutcome = { monday: string; status: 'written' | 'holiday' | 'live-kept' | 'no-tickers'; readings?: number };

/**
 * Recomputes past weekends from the same calls the live job makes, minus pool depth (which has no
 * history), and grades them at once. Never overwrites a live capture.
 */
export async function backfillWeekends(mondays: string[], store: WeekendStore, deps: JobDeps = {}): Promise<BackfillOutcome[]> {
  if (!mondays.length) return [];
  const now = deps.now ?? (() => new Date());
  const from = day(fridayOf(mondays[0]), 0);
  const to = day(mondays[mondays.length - 1], 1);
  const bars = Object.fromEntries(
    await Promise.all(TICKERS.map(async (t) => [t, await getDailyBars(t, from, to, deps.fetch)] as const)),
  ) as Record<(typeof TICKERS)[number], Awaited<ReturnType<typeof getDailyBars>>>;

  const out: BackfillOutcome[] = [];
  for (const monday of mondays) {
    const friday = fridayOf(monday);
    if (!barOn(bars.SPY, friday) || !barOn(bars.SPY, monday)) {
      out.push({ monday, status: 'holiday' });
      continue;
    }
    const existing = await store.read(monday);
    if (existing?.capture === 'live') {
      out.push({ monday, status: 'live-kept' });
      continue;
    }

    const at = readingAt(monday);
    const windowStart = new Date(Date.parse(at) - LOOKBACK_HOURS * 3_600_000).toISOString();
    const lastSecond = new Date(Date.parse(at) - 1000).toISOString();
    const readings: Reading[] = [];
    const grades: Grade[] = [];
    for (const ticker of TICKERS) {
      if (!poolExisted(ticker, monday)) continue;
      const poolRef = COVERAGE[ticker];
      const fri = barOn(bars[ticker], friday)?.close;
      const mon = barOn(bars[ticker], monday)?.open;
      if (fri == null || mon == null) continue;
      const friClose = { price: fri, at: fridayCloseAt(monday), source: 'yahoo' as const };
      let reading: Reading;
      try {
        const [ohlcv, trades] = await Promise.all([
          getHourlyCandles(poolRef.pool, at, LOOKBACK_HOURS, deps.cg),
          getTradesInRange(poolRef.pool, windowStart, lastSecond, 10, deps.cg),
        ]);
        reading = takeReading({ ticker, poolRef, friClose, readingAt: at, candles: ohlcv.data.attributes.ohlcv_list, trades, pool: null });
      } catch (e) {
        reading = unavailable({ ticker, poolRef, friClose }, msg(e));
      }
      readings.push(reading);
      const g = grade(fri, mon, reading.status === 'taken' ? reading.price! : null);
      grades.push({ ticker, monOpen: { price: mon, at: mondayOpenAt(monday), source: 'yahoo' }, ...g });
    }
    if (!readings.length) {
      out.push({ monday, status: 'no-tickers' });
      continue;
    }
    const stamp = iso(now());
    const doc: WeekendDoc = {
      version: 1, monday, capture: 'recomputed', readAt: stamp, readingAt: at, readings,
      fingerprint: null, proof: null, grades, gradedAt: stamp,
    };
    await store.write({ ...doc, fingerprint: fingerprintOf(doc) });
    out.push({ monday, status: 'written', readings: readings.length });
  }
  return out;
}

/** A weekend counts for a ticker only if its pool existed a full day before Friday's close. */
export function poolExisted(ticker: (typeof TICKERS)[number], monday: string): boolean {
  return Date.parse(fridayCloseAt(monday)) >= Date.parse(POOL_CREATED[ticker]) + 86_400_000;
}

/** Every Monday from `from` to `to`, inclusive. */
export function mondaysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += 7 * 86_400_000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}
