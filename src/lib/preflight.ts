// Before a Sunday: can production capture and prove? Reads only, writes nothing. Each check runs on its own, so one
// failure doesn't hide the others. The signer check matters most: the proof check on the page expects PROOF_SIGNER,
// and production's seed is a secret nobody can read back, so this is the only way to see which key it signs with.
import { PROOF_SIGNER } from './verify';

export interface PreflightDeps {
  signerAddress: () => Promise<string>;
  balanceLamports: (address: string) => Promise<bigint>;
  storedMondays: () => Promise<string[]>;
  poolDepthUsd: () => Promise<number | null>;
}

type Check = { ok: boolean; detail: string };

/** A memo costs 5,000 lamports; ten Sundays of retries stay far under this. */
export const MIN_BALANCE_LAMPORTS = BigInt(10_000_000); // 0.01 SOL

async function check(fn: () => Promise<Check>): Promise<Check> {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : String(e) };
  }
}

export async function preflight(deps: PreflightDeps) {
  let address: string | null = null;
  const signer = await check(async () => {
    address = await deps.signerAddress();
    return address === PROOF_SIGNER
      ? { ok: true, detail: address }
      : { ok: false, detail: `${address} is not the signer the proof check expects (${PROOF_SIGNER})` };
  });
  const balance = await check(async () => {
    if (!address) return { ok: false, detail: 'no signer' };
    const l = await deps.balanceLamports(address);
    return { ok: l >= MIN_BALANCE_LAMPORTS, detail: `${Number(l) / 1e9} devnet SOL` };
  });
  const store = await check(async () => {
    const ms = (await deps.storedMondays()).sort();
    return { ok: ms.length > 0, detail: ms.length ? `${ms.length} weekends, latest ${ms.at(-1)}` : 'store is empty' };
  });
  const coingecko = await check(async () => {
    const d = await deps.poolDepthUsd();
    return { ok: d != null, detail: d != null ? `TSLAx pool depth $${Math.round(d)}` : 'no depth in the answer' };
  });
  const checks = { signer, balance, store, coingecko };
  return { ok: Object.values(checks).every((c) => c.ok), checks };
}
