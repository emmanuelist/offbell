// Tradable size (D-012): what buying $1k, $10k and $100k of the xStock cost over the pool price, in basis
// points, fees and price impact included. Offbell's computation from Jupiter quotes (D-013).
import { QUOTE_SPACING_MS, quoteBuy, USDC_DECIMALS, XSTOCK_DECIMALS, type JupDeps } from './jupiter';
import type { Reading } from './types';

export const SIZES_USD = [1_000, 10_000, 100_000] as const;

/** Cost over spot of buying with `inRaw` USDC units and receiving `outRaw` xStock units, in bps. */
export function costBps(inRaw: number, outRaw: number, spotUsd: number): number {
  const usd = inRaw / 10 ** USDC_DECIMALS;
  const shares = outRaw / 10 ** XSTOCK_DECIMALS;
  return (usd / shares / spotUsd - 1) * 1e4;
}

/** Quotes each size in turn, spaced for the keyless limit. A failed quote leaves its cost null. */
export async function takeSize(mint: string, spotUsd: number | null, deps: JupDeps & { at?: () => string } = {}): Promise<NonNullable<Reading['size']>> {
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const at = (deps.at ?? (() => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')))();
  const costs: NonNullable<Reading['size']>['costs'] = [];
  for (const [i, usd] of SIZES_USD.entries()) {
    if (i) await sleep(QUOTE_SPACING_MS);
    try {
      if (spotUsd == null || !(spotUsd > 0)) throw new Error('no spot price');
      const q = await quoteBuy(mint, usd, deps);
      costs.push({ usd, costBps: costBps(q.inRaw, q.outRaw, spotUsd) });
    } catch {
      costs.push({ usd, costBps: null });
    }
  }
  return { at, via: 'jupiter', spotUsd, costs };
}
