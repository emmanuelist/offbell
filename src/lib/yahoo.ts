// Reference prices from Yahoo's chart API (unofficial; terms unverified, see STATE). Daily bars only.
import 'server-only';
import { toUnix } from './time';

export interface DailyBar {
  date: string; // YYYY-MM-DD (UTC date of the session open)
  openAt: string; // session open, UTC
  open: number | null;
  close: number | null;
}

interface ChartBody {
  chart: {
    result: { timestamp?: number[]; indicators: { quote: { open: (number | null)[]; close: (number | null)[] }[] } }[] | null;
    error: unknown;
  };
}

export class YahooError extends Error {}

export function parseDailyBars(body: ChartBody): DailyBar[] {
  const r = body.chart.result?.[0];
  if (!r?.timestamp) return [];
  const q = r.indicators.quote[0];
  return r.timestamp.map((t, i) => {
    const openAt = new Date(t * 1000).toISOString().replace('.000Z', 'Z');
    return { date: openAt.slice(0, 10), openAt, open: q.open[i] ?? null, close: q.close[i] ?? null };
  });
}

/** Daily bars for a US ticker whose sessions open between two instants. */
export async function getDailyBars(symbol: string, fromIso: string, toIso: string, doFetch: typeof fetch = fetch): Promise<DailyBar[]> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&period1=${toUnix(fromIso)}&period2=${toUnix(toIso)}`;
  const res = await doFetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh) offbell/0.1', accept: 'application/json' }, cache: 'no-store' });
  if (!res.ok) throw new YahooError(`Yahoo ${res.status} for ${symbol}`);
  return parseDailyBars((await res.json()) as ChartBody);
}

export const barOn = (bars: DailyBar[], date: string) => bars.find((b) => b.date === date) ?? null;
