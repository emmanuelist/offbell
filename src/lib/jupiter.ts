// Jupiter Swap API v1 quote (Metis), mainnet, read-only: what buying a dollar amount of an xStock would get.
// Only inAmount and outAmount are read; the raw quote is never stored or shown (D-013). DATA_CONTRACTS.md.
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const USDC_DECIMALS = 6; // CoinGecko token data, 2026-12-04
export const XSTOCK_DECIMALS = 8; // all five xStocks, CoinGecko token data, 2026-12-04
export const QUOTE_URL = 'https://api.jup.ag/swap/v1/quote';
/** Keyless requests are limited to 0.5 per second (Jupiter docs, 2026-12-04). */
export const QUOTE_SPACING_MS = 2100;

export interface JupDeps {
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

export class JupiterError extends Error {
  constructor(readonly status: number) {
    super(`Jupiter quote answered ${status}`);
  }
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Raw units of the xStock that `usd` dollars of USDC buys. One retry on 429, after the window resets (≤ 10 s). */
export async function quoteBuy(mint: string, usd: number, deps: JupDeps = {}): Promise<{ inRaw: number; outRaw: number }> {
  const doFetch = deps.fetch ?? fetch;
  const sleep = deps.sleep ?? wait;
  const now = deps.now ?? Date.now;
  const url = `${QUOTE_URL}?inputMint=${USDC_MINT}&outputMint=${mint}&amount=${Math.round(usd * 10 ** USDC_DECIMALS)}&slippageBps=50&restrictIntermediateTokens=true`;
  for (let attempt = 0; ; attempt++) {
    const res = await doFetch(url, { headers: { accept: 'application/json' } });
    if (res.status === 429 && attempt === 0) {
      const reset = Number(res.headers.get('x-ratelimit-reset'));
      const ms = Number.isFinite(reset) && reset > 0 ? reset * 1000 - now() : 3000;
      await sleep(Math.min(10_000, Math.max(1000, ms)));
      continue;
    }
    if (!res.ok) throw new JupiterError(res.status);
    const body = (await res.json()) as { inAmount?: string; outAmount?: string };
    const inRaw = Number(body.inAmount), outRaw = Number(body.outAmount);
    if (!(inRaw > 0) || !(outRaw > 0)) throw new Error('Jupiter quote without amounts');
    return { inRaw, outRaw };
  }
}
