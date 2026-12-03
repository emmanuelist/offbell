// CoinGecko pro API, server-side only (AGENTS rule 7). Calls checked against the reference on 2026-12-03.
import 'server-only';
import { toUnix } from './time';
import type { OhlcvBody, PoolBody, TradesBody } from './types';

export const CG_BASE = 'https://pro-api.coingecko.com/api/v3';
export const BACKOFF_MS = [1000, 2000, 4000];

export class CoinGeckoError extends Error {
  constructor(readonly status: number, readonly path: string) {
    super(`CoinGecko ${status} for ${path}`);
  }
}

export interface CgDeps {
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  apiKey?: string;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** GET a pro-API path, retrying 429s with backoff (1 s, 2 s, 4 s), then failing with the status. */
export async function cgGet<T>(path: string, deps: CgDeps = {}): Promise<T> {
  const doFetch = deps.fetch ?? fetch;
  const sleep = deps.sleep ?? wait;
  const key = deps.apiKey ?? process.env.COINGECKO_API_KEY;
  if (!key) throw new Error('COINGECKO_API_KEY is not set');
  for (let attempt = 0; ; attempt++) {
    const res = await doFetch(CG_BASE + path, {
      headers: { 'x-cg-pro-api-key': key, accept: 'application/json' },
      cache: 'no-store',
    });
    if (res.ok) return (await res.json()) as T;
    if (res.status === 429 && attempt < BACKOFF_MS.length) {
      await sleep(BACKOFF_MS[attempt]);
      continue;
    }
    throw new CoinGeckoError(res.status, path);
  }
}

const poolPath = (pool: string) => `/onchain/networks/solana/pools/${pool}`;

export const getPool = (pool: string, deps?: CgDeps) => cgGet<PoolBody>(poolPath(pool), deps);

/** Hourly candles up to and including the one containing `beforeIso − 1 s`, newest first. */
export const getHourlyCandles = (pool: string, beforeIso: string, limit: number, deps?: CgDeps) =>
  cgGet<OhlcvBody>(
    `${poolPath(pool)}/ohlcv/hour?aggregate=1&currency=usd&limit=${limit}&before_timestamp=${toUnix(beforeIso) - 1}`,
    deps,
  );

/** The newest trades between two instants (inclusive), newest first. Analyst plan and above. */
export const getTradesInRange = (pool: string, fromIso: string, toIso: string, perPage: number, deps?: CgDeps) =>
  cgGet<TradesBody>(`${poolPath(pool)}/trades/range?from=${toUnix(fromIso)}&to=${toUnix(toIso)}&per_page=${perPage}`, deps);
