// The source credits every public JSON response carries, alongside the page footer (D-013 for Jupiter).
import type { WeekendDoc } from './types';

export function attributionFor(docs: WeekendDoc[]) {
  const jupiter = docs.some((d) => d.readings.some((r) => r.size));
  return {
    data: 'Data by CoinGecko API (https://www.coingecko.com/en/api): onchain prices, candles, trades and pool depth for xStocks pools on Solana.',
    reference: 'Friday closes and Monday opens: Yahoo Finance chart data.',
    ...(jupiter ? { quotes: 'Quotes powered by Jupiter (Metis) (https://jup.ag); only Offbell’s computed cost in bps is published.' } : {}),
    measurement: 'Readings, misses, bands, counts, buying costs and refusals are Offbell’s own measurement, not CoinGecko’s.',
  };
}
