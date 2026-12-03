// The reading rule (DATA_CONTRACTS "The reading rule"). Pure: response bodies in, a Reading out.
import type { PoolRef, Ticker } from './coverage';
import { bps } from './maths';
import { fromUnix, toUnix } from './time';
import type { Candle, PoolBody, Reading, TradesBody } from './types';

export const MIN_CANDLE_VOLUME_USD = 200;
export const LOOKBACK_HOURS = 8;
export const MIN_DEPTH_USD = 100_000;

const num = (s: string | null | undefined) => (s == null || s === '' ? null : Number(s));

/** The newest candle with enough volume among those opening in the 8 hours before the reading. */
export function pickCandle(candles: Candle[], readingAtIso: string): Candle | null {
  const end = toUnix(readingAtIso); // candles must open before this
  const start = end - LOOKBACK_HOURS * 3600;
  return (
    [...candles]
      .filter(([t]) => t >= start && t < end)
      .sort((a, b) => b[0] - a[0])
      .find((c) => Number(c[5]) >= MIN_CANDLE_VOLUME_USD) ?? null
  );
}

/** The xStock's USD price in a trade: whichever side of the swap is the stock token. */
export function lastTradeOf(trades: TradesBody | null, mint: string): Reading['lastTrade'] {
  const t = trades?.data[0]?.attributes;
  if (!t) return null;
  const priceUsd = Number(t.from_token_address === mint ? t.price_from_in_usd : t.price_to_in_usd);
  return { at: t.block_timestamp, priceUsd, volumeUsd: Number(t.volume_in_usd), txHash: t.tx_hash };
}

export interface ReadingInput {
  ticker: Ticker;
  poolRef: PoolRef;
  friClose: Reading['friClose'];
  readingAt: string;
  candles: Candle[];
  trades: TradesBody | null; // null for recomputed weekends
  pool: PoolBody | null; // null for recomputed weekends
}

export function takeReading(input: ReadingInput): Reading {
  const { ticker, poolRef, friClose, readingAt, candles, trades, pool } = input;
  const depthUsd = num(pool?.data.attributes.reserve_in_usd);
  const base = {
    ticker,
    poolRef,
    friClose,
    lastTrade: lastTradeOf(trades, poolRef.mint),
    depthUsd,
    volume24hUsd: num(pool?.data.attributes.volume_usd.h24),
  };

  if (pool && (depthUsd == null || depthUsd < MIN_DEPTH_USD)) {
    const depth = depthUsd == null ? 'unknown' : `$${Math.round(depthUsd).toLocaleString('en-US')}`;
    return { ...base, status: 'refused', refusal: { reason: 'thin', detail: `Pool depth ${depth} is under $${MIN_DEPTH_USD.toLocaleString('en-US')}.` } };
  }

  const c = pickCandle(candles, readingAt);
  if (!c) {
    return {
      ...base,
      status: 'refused',
      refusal: { reason: 'stale', detail: `No hour with $${MIN_CANDLE_VOLUME_USD} of trades in the ${LOOKBACK_HOURS} hours before ${readingAt}.` },
    };
  }

  const price = Number(c[4]);
  return {
    ...base,
    status: 'taken',
    price,
    candleAt: fromUnix(c[0]),
    candleVolumeUsd: Number(c[5]),
    impliedBps: bps(price, friClose.price),
  };
}

export function unavailable(input: Pick<ReadingInput, 'ticker' | 'poolRef' | 'friClose'>, detail: string): Reading {
  return {
    ...input,
    status: 'refused',
    refusal: { reason: 'unavailable', detail },
    lastTrade: null,
    depthUsd: null,
    volume24hUsd: null,
  };
}
