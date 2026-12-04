// Shapes from DATA_CONTRACTS.md "Shapes". Change the contract first, then this file.
import type { PoolRef, Ticker } from './coverage';
import type { Band } from './maths';

export type Iso = string;

export type RefusalReason = 'stale' | 'thin' | 'unavailable';

export interface Reading {
  ticker: Ticker;
  poolRef: PoolRef;
  friClose: { price: number; at: Iso; source: 'yahoo' };
  status: 'taken' | 'refused';
  price?: number;
  candleAt?: Iso;
  candleVolumeUsd?: number;
  impliedBps?: number;
  refusal?: { reason: RefusalReason; detail: string };
  lastTrade: { at: Iso; priceUsd: number; volumeUsd: number; txHash: string } | null;
  depthUsd: number | null;
  volume24hUsd: number | null;
  /** Tradable size: live captures from 6 Dec 2026, taken readings only (D-012, D-013). */
  size?: { at: Iso; via: 'jupiter'; spotUsd: number | null; costs: { usd: number; costBps: number | null }[] };
}

export interface Grade {
  ticker: Ticker;
  monOpen: { price: number; at: Iso; source: 'yahoo' };
  actualBps: number;
  missBps: number | null;
  fridayMissBps: number;
  closer: boolean | null;
  band: Band | null;
}

export interface Proof {
  network: 'devnet';
  signature: string;
  memo: string;
  slot: number;
  blockTime: Iso;
}

export interface WeekendDoc {
  version: 1;
  monday: string;
  capture: 'live' | 'recomputed';
  readAt: Iso;
  readingAt: Iso;
  readings: Reading[];
  fingerprint: string | null;
  proof: Proof | null;
  grades: Grade[] | null;
  gradedAt: Iso | null;
}

// CoinGecko onchain response bodies, only the fields we read (checked against test/fixtures/coingecko).
export type Candle = [number, number, number, number, number, number]; // [t open, o, h, l, c, v]

export interface OhlcvBody {
  data: { attributes: { ohlcv_list: Candle[] } };
}

export interface PoolBody {
  data: { attributes: { reserve_in_usd: string | null; base_token_price_usd: string | null; volume_usd: { h24: string | null }; name: string } };
}

export interface TradeAttributes {
  block_timestamp: string;
  tx_hash: string;
  from_token_address: string;
  to_token_address: string;
  price_from_in_usd: string;
  price_to_in_usd: string;
  volume_in_usd: string;
  kind: 'buy' | 'sell';
}

export interface TradesBody {
  data: { attributes: TradeAttributes }[];
  meta?: { next_cursor: string | null };
}
