import { describe, expect, it } from 'vitest';
import { preflight, type PreflightDeps } from '../src/lib/preflight';
import { PROOF_SIGNER } from '../src/lib/verify';

const good: PreflightDeps = {
  signerAddress: async () => PROOF_SIGNER,
  balanceLamports: async () => BigInt(4_999_990_000),
  storedMondays: async () => ['2026-11-23', '2026-11-30', '2025-07-14'],
  poolDepthUsd: async () => 2_002_004.21,
};

describe('preflight', () => {
  it('passes when production signs with the expected key, is funded, and reads both sources', async () => {
    const out = await preflight(good);
    expect(out.ok).toBe(true);
    expect(out.checks.store.detail).toBe('3 weekends, latest 2026-11-30');
    expect(out.checks.balance.detail).toBe('4.99999 devnet SOL');
  });

  it('fails on a different signer, naming both addresses', async () => {
    const out = await preflight({ ...good, signerAddress: async () => '11111111111111111111111111111111' });
    expect(out.ok).toBe(false);
    expect(out.checks.signer.detail).toContain(PROOF_SIGNER);
  });

  it('fails when the seed is missing, and the balance check says why', async () => {
    const out = await preflight({ ...good, signerAddress: async () => { throw new Error('DEVNET_SIGNER_SEED must be 32 bytes of hex'); } });
    expect(out.checks.signer).toEqual({ ok: false, detail: 'DEVNET_SIGNER_SEED must be 32 bytes of hex' });
    expect(out.checks.balance).toEqual({ ok: false, detail: 'no signer' });
  });

  it('fails below 0.01 devnet SOL and on an empty store', async () => {
    const out = await preflight({ ...good, balanceLamports: async () => BigInt(4_000), storedMondays: async () => [] });
    expect(out.checks.balance.ok).toBe(false);
    expect(out.checks.store).toEqual({ ok: false, detail: 'store is empty' });
  });

  it('a CoinGecko 429 fails its own check without hiding the others', async () => {
    const out = await preflight({ ...good, poolDepthUsd: async () => { throw new Error('CoinGecko 429 for /onchain/networks/solana/pools/x'); } });
    expect(out.ok).toBe(false);
    expect(out.checks.coingecko.detail).toContain('429');
    expect(out.checks.signer.ok && out.checks.balance.ok && out.checks.store.ok).toBe(true);
  });
});
