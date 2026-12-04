// Captured Jupiter quotes (api.jup.ag/swap/v1/quote, TSLAx, 2026-12-04), answered by URL amount.
import { fixture, fixtureFetch } from './load';

export const jupQuote = (usd: number) => fixture<{ inAmount: string; outAmount: string }>(`jupiter/quote-tsla-${usd}`);
export const jupSources = fixtureFetch({
  'amount=1000000000&': jupQuote(1000),
  'amount=10000000000&': jupQuote(10000),
  'amount=100000000000&': jupQuote(100000),
});
