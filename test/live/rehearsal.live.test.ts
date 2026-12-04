// End-to-end rehearsal on real services: real readings for last weekend, stored under the `rehearsal` namespace
// (never `weekends`), and a real devnet memo prefixed `rehearsal:`. readAt is the real clock.
// Needs .env (CoinGecko key, devnet seed) and .env.local (Upstash Redis credentials). Run: npm run test:live
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { memoText } from '../../src/lib/fingerprint';
import { fingerprintOf, takeLiveReadings } from '../../src/lib/jobs';
import { writeMemo } from '../../src/lib/proof';
import { kvStoreAt } from '../../src/lib/store';

for (const f of ['.env', '.env.local']) if (existsSync(f)) process.loadEnvFile(f);

describe('rehearsal: read, store, prove', () => {
  it('stores a real reading in Redis and reads it back unchanged', async () => {
    const store = kvStoreAt('rehearsal');
    const doc = await takeLiveReadings('2026-11-30');
    await store.write(doc);
    const back = await store.read('2026-11-30');
    expect(back).toEqual(doc);
    expect(fingerprintOf(back!)).toBe(doc.fingerprint);
  }, 120_000);

  it.skipIf(process.env.REHEARSE_MEMO !== '1')('writes the fingerprint to devnet as a memo', async () => {
    const store = kvStoreAt('rehearsal');
    const doc = (await store.read('2026-11-30'))!;
    const proof = await writeMemo(`rehearsal:${memoText(doc.monday, doc.fingerprint!)}`);
    console.log(JSON.stringify(proof));
    expect(proof.signature).toMatch(/^[1-9A-HJ-NP-Za-km-z]{80,90}$/);
    await store.write({ ...doc, proof });
  }, 90_000);
});
