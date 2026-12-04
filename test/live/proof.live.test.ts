// The proof check against Solana devnet itself: reads the real rehearsal memo transaction (written 2026-12-04) and
// checks the captured rehearsal document against it, as the weekend page does in a browser. Run: npm run test:live
import { describe, expect, it } from 'vitest';
import type { WeekendDoc } from '../../src/lib/types';
import { fetchDevnetTx, verifyWeekend } from '../../src/lib/verify';
import { fixture } from '../load';

describe('proof check, live devnet', () => {
  it('fetches the memo from api.devnet.solana.com and the fingerprint matches', async () => {
    const doc = fixture<WeekendDoc>('proof/rehearsal-doc-2026-11-30').body;
    const v = await verifyWeekend(doc, await fetchDevnetTx(doc.proof!.signature), { prefix: 'rehearsal:' });
    console.log(JSON.stringify(v.checks));
    expect(Object.fromEntries(v.checks.map((c) => [c.id, c.ok]))).toEqual({ weekend: true, fingerprint: true, signer: true, time: false });
  }, 30_000);
});
