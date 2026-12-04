// A runtime check of DATA_CONTRACTS.md "Shapes": every field, its type, and the rules between fields (a taken
// reading has a price, a refused one a reason; size carries only costBps). Returns the problems found, empty when
// the value matches. Used by the tests on the public feed; change the contract first, then this file.
import { TICKERS } from './coverage';

type Problems = string[];
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const HEX64 = /^[0-9a-f]{64}$/;
const SIZES = [1_000, 10_000, 100_000];

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

function keys(o: Record<string, unknown>, at: string, allowed: string[], out: Problems) {
  for (const k of Object.keys(o)) if (!allowed.includes(k)) out.push(`${at}.${k}: not in the contract`);
}
function need(cond: boolean, msg: string, out: Problems) {
  if (!cond) out.push(msg);
}
const iso = (x: unknown) => typeof x === 'string' && ISO.test(x);
const numOrNull = (x: unknown) => x === null || isNum(x);

function checkReading(r: unknown, at: string, out: Problems) {
  if (!isObj(r)) return void out.push(`${at}: not an object`);
  keys(r, at, ['ticker', 'poolRef', 'friClose', 'status', 'price', 'candleAt', 'candleVolumeUsd', 'impliedBps', 'refusal', 'lastTrade', 'depthUsd', 'volume24hUsd', 'size'], out);
  need(TICKERS.includes(r.ticker as never), `${at}.ticker: not one of ${TICKERS.join(', ')}`, out);
  const p = r.poolRef;
  need(isObj(p) && ['pool', 'mint', 'dex', 'name'].every((k) => typeof p[k] === 'string'), `${at}.poolRef: needs pool, mint, dex, name`, out);
  const f = r.friClose;
  need(isObj(f) && isNum(f.price) && f.price > 0 && iso(f.at) && f.source === 'yahoo', `${at}.friClose: needs price > 0, at (ISO), source 'yahoo'`, out);
  if (r.status === 'taken') {
    need(isNum(r.price) && r.price > 0, `${at}.price: a taken reading needs a price > 0`, out);
    need(iso(r.candleAt), `${at}.candleAt: a taken reading needs the candle's open (ISO)`, out);
    need(isNum(r.candleVolumeUsd), `${at}.candleVolumeUsd: a taken reading needs the candle volume`, out);
    need(isNum(r.impliedBps), `${at}.impliedBps: a taken reading needs it`, out);
    need(r.refusal === undefined, `${at}.refusal: a taken reading has none`, out);
  } else if (r.status === 'refused') {
    const rf = r.refusal;
    need(isObj(rf) && ['stale', 'thin', 'unavailable'].includes(rf.reason as string) && typeof rf.detail === 'string', `${at}.refusal: needs reason and detail`, out);
    need(r.price === undefined && r.impliedBps === undefined, `${at}: a refused reading never carries a price`, out);
    need(r.size === undefined, `${at}.size: only taken readings carry size`, out);
  } else out.push(`${at}.status: must be 'taken' or 'refused'`);
  const lt = r.lastTrade;
  need(lt === null || (isObj(lt) && iso(lt.at) && isNum(lt.priceUsd) && isNum(lt.volumeUsd) && typeof lt.txHash === 'string'), `${at}.lastTrade: null or { at, priceUsd, volumeUsd, txHash }`, out);
  need(numOrNull(r.depthUsd), `${at}.depthUsd: number or null`, out);
  need(numOrNull(r.volume24hUsd), `${at}.volume24hUsd: number or null`, out);
  if (r.size !== undefined) {
    const s = r.size;
    if (!isObj(s)) return void out.push(`${at}.size: not an object`);
    keys(s, `${at}.size`, ['at', 'via', 'spotUsd', 'costs'], out);
    need(iso(s.at) && s.via === 'jupiter' && numOrNull(s.spotUsd), `${at}.size: needs at (ISO), via 'jupiter', spotUsd`, out);
    const costs = Array.isArray(s.costs) ? s.costs : [];
    need(costs.length === SIZES.length, `${at}.size.costs: one entry per size (${SIZES.join(', ')})`, out);
    costs.forEach((c: unknown, i: number) => {
      if (!isObj(c)) return void out.push(`${at}.size.costs[${i}]: not an object`);
      keys(c, `${at}.size.costs[${i}]`, ['usd', 'costBps'], out); // only the computed cost: never the raw quote (D-013)
      need(c.usd === SIZES[i] && numOrNull(c.costBps), `${at}.size.costs[${i}]: usd ${SIZES[i]} and costBps (number or null)`, out);
    });
  }
}

function checkGrade(g: unknown, at: string, out: Problems) {
  if (!isObj(g)) return void out.push(`${at}: not an object`);
  keys(g, at, ['ticker', 'monOpen', 'actualBps', 'missBps', 'fridayMissBps', 'closer', 'band'], out);
  need(TICKERS.includes(g.ticker as never), `${at}.ticker: not a covered ticker`, out);
  const m = g.monOpen;
  need(isObj(m) && isNum(m.price) && m.price > 0 && iso(m.at) && m.source === 'yahoo', `${at}.monOpen: needs price > 0, at (ISO), source 'yahoo'`, out);
  need(isNum(g.actualBps) && isNum(g.fridayMissBps), `${at}: needs actualBps and fridayMissBps`, out);
  const graded = g.missBps !== null;
  need(graded ? isNum(g.missBps) && typeof g.closer === 'boolean' && ['mark', 'near', 'wide'].includes(g.band as string) : g.closer === null && g.band === null,
    `${at}: missBps, closer and band are all set, or all null for a refused reading`, out);
}

export function checkWeekendDoc(d: unknown, at = 'weekend'): Problems {
  const out: Problems = [];
  if (!isObj(d)) return [`${at}: not an object`];
  keys(d, at, ['version', 'monday', 'capture', 'readAt', 'readingAt', 'readings', 'fingerprint', 'proof', 'grades', 'gradedAt'], out);
  need(d.version === 1, `${at}.version: must be 1`, out);
  need(typeof d.monday === 'string' && DATE.test(d.monday) && new Date(`${d.monday}T00:00:00Z`).getUTCDay() === 1, `${at}.monday: a Monday, YYYY-MM-DD`, out);
  need(d.capture === 'live' || d.capture === 'recomputed', `${at}.capture: 'live' or 'recomputed'`, out);
  need(iso(d.readAt) && iso(d.readingAt), `${at}: readAt and readingAt are ISO instants in UTC`, out);
  if (Array.isArray(d.readings)) d.readings.forEach((r, i) => checkReading(r, `${at}.readings[${i}]`, out));
  else out.push(`${at}.readings: not an array`);
  need(d.fingerprint === null || (typeof d.fingerprint === 'string' && HEX64.test(d.fingerprint)), `${at}.fingerprint: null or 64 hex characters`, out);
  const p = d.proof;
  need(p === null || (isObj(p) && p.network === 'devnet' && typeof p.signature === 'string' && typeof p.memo === 'string' && isNum(p.slot) && iso(p.blockTime)),
    `${at}.proof: null or { network 'devnet', signature, memo, slot, blockTime }`, out);
  if (isObj(p)) need(d.fingerprint != null && (p.memo as string).endsWith(`offbell:v1:${d.monday}:${d.fingerprint}`), `${at}.proof.memo: must carry this weekend's fingerprint`, out);
  if (d.grades === null) need(d.gradedAt === null, `${at}.gradedAt: null until graded`, out);
  else if (Array.isArray(d.grades)) {
    d.grades.forEach((g, i) => checkGrade(g, `${at}.grades[${i}]`, out));
    need(iso(d.gradedAt), `${at}.gradedAt: set once graded`, out);
  } else out.push(`${at}.grades: an array or null`);
  return out;
}

/** The feed (DATA_CONTRACTS "Public JSON", `/weekends.json`): attribution, the fingerprint recipe, and every weekend. */
export function checkFeed(f: unknown): Problems {
  if (!isObj(f)) return ['feed: not an object'];
  const out: Problems = [];
  keys(f, 'feed', ['attribution', 'fingerprint', 'count', 'first', 'last', 'weekends'], out);
  const a = f.attribution;
  need(isObj(a) && typeof a.data === 'string' && a.data.startsWith('Data by CoinGecko API') && typeof a.reference === 'string' && typeof a.measurement === 'string',
    'feed.attribution: needs data (crediting CoinGecko API), reference and measurement', out);
  const fp = f.fingerprint;
  need(isObj(fp) && fp.algorithm === 'sha256' && typeof fp.of === 'string', 'feed.fingerprint: { algorithm: sha256, of }', out);
  const ws = Array.isArray(f.weekends) ? f.weekends : null;
  if (!ws) return [...out, 'feed.weekends: not an array'];
  need(f.count === ws.length, 'feed.count: must equal the number of weekends', out);
  const mondays = ws.map((w) => (isObj(w) ? w.monday : null));
  need(mondays.every((m, i) => i === 0 || (m as string) > (mondays[i - 1] as string)), 'feed.weekends: oldest first, one per Monday', out);
  need(f.first === (mondays[0] ?? null) && f.last === (mondays.at(-1) ?? null), 'feed.first/last: the first and last Mondays', out);
  const jupiter = ws.some((w) => isObj(w) && Array.isArray(w.readings) && w.readings.some((r) => isObj(r) && r.size !== undefined));
  if (jupiter) need(isObj(a) && typeof a.quotes === 'string' && a.quotes.includes('Jupiter (Metis)'), 'feed.attribution.quotes: required when any reading carries size (D-013)', out);
  ws.forEach((w, i) => out.push(...checkWeekendDoc(w, `feed.weekends[${i}]`)));
  return out;
}
