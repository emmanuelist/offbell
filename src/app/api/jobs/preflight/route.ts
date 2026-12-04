// Preflight before a Sunday capture: signer, its devnet balance, the store, the CoinGecko key. Reads only, behind
// CRON_SECRET. POST /api/jobs/preflight → 200 when every check passes, 500 otherwise, with each check's detail.
import { address, createSolanaRpc, devnet } from '@solana/kit';
import { getPool } from '@/lib/coingecko';
import { COVERAGE } from '@/lib/coverage';
import { authorized } from '@/lib/job-route';
import { preflight } from '@/lib/preflight';
import { DEVNET_RPC, devnetSigner } from '@/lib/proof';
import { weekendStore } from '@/lib/store';

export async function POST(request: Request) {
  if (!authorized(request)) return new Response('Unauthorized', { status: 401 });
  const rpc = createSolanaRpc(devnet(process.env.SOLANA_DEVNET_RPC_URL || DEVNET_RPC));
  const out = await preflight({
    signerAddress: async () => (await devnetSigner()).address,
    balanceLamports: async (a) => (await rpc.getBalance(address(a)).send()).value,
    storedMondays: async () => (await weekendStore.readAll()).map((d) => d.monday),
    poolDepthUsd: async () => {
      const r = (await getPool(COVERAGE.TSLA.pool)).data.attributes.reserve_in_usd;
      return r == null ? null : Number(r);
    },
  });
  console.log(JSON.stringify({ job: 'preflight', ...out }));
  return Response.json(out, { status: out.ok ? 200 : 500 });
}
