// The proof check on a real weekend document and the real devnet memo transaction that carries its fingerprint
// (rehearsal, 2026-12-04: test/fixtures/proof). A tampered copy must fail, and the browser's hash must equal the server's.
import { describe, expect, it } from 'vitest';
import { fingerprintText, sha256Hex } from '../src/lib/fingerprint';
import { fingerprintOf } from '../src/lib/jobs';
import type { WeekendDoc } from '../src/lib/types';
import { fetchDevnetTx, offbellMemo, PROOF_SIGNER, sha256HexWeb, verifyWeekend, type ParsedTx } from '../src/lib/verify';
import { fixture, fixtureFetch } from './load';

const docFx = fixture<WeekendDoc>('proof/rehearsal-doc-2026-11-30');
const txFx = fixture<{ result: ParsedTx }>('proof/memo-tx-rehearsal-2026-11-30');
const doc = docFx.body;
const tx = txFx.body.result;
const REHEARSAL = 'rehearsal:';
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const ids = (v: { checks: { id: string; ok: boolean }[] }) => Object.fromEntries(v.checks.map((c) => [c.id, c.ok]));

describe('proof check, real rehearsal memo', () => {
  it('the browser hash (WebCrypto) equals the server hash (node:crypto) for the same canonical text', async () => {
    expect(await sha256HexWeb(fingerprintText(doc))).toBe(sha256Hex(fingerprintText(doc)));
    expect(await sha256HexWeb(fingerprintText(doc))).toBe(fingerprintOf(doc));
  });

  it('reads the memo from the transaction, and ignores a rehearsal memo when checking for a live one', () => {
    expect(offbellMemo(tx, REHEARSAL)).toEqual({ monday: '2026-11-30', fingerprint: doc.fingerprint });
    expect(offbellMemo(tx)).toBeNull();
  });

  it('the untouched copy matches: this weekend, same fingerprint, signed by Offbell', async () => {
    const v = await verifyWeekend(doc, tx, { prefix: REHEARSAL });
    expect(v.recomputed).toBe(doc.fingerprint);
    expect(v.published).toBe(doc.fingerprint);
    expect(ids(v)).toMatchObject({ weekend: true, fingerprint: true, signer: true });
  });

  it('and it is honest about time: a memo written after the open fails the time check', async () => {
    // The rehearsal memo was confirmed on 4 Dec, after the 30 Nov open it would have had to precede.
    const v = await verifyWeekend(doc, tx, { prefix: REHEARSAL });
    expect(v.blockTime).toBe('2026-12-04T12:41:32Z');
    expect(ids(v).time).toBe(false);
    expect(v.ok).toBe(false);
  });

  it('a tampered copy fails: one cent on one Sunday price', async () => {
    const bad = clone(doc);
    const r = bad.readings.find((x) => x.status === 'taken')!;
    r.price = Math.round((r.price! + 0.01) * 100) / 100;
    const v = await verifyWeekend(bad, tx, { prefix: REHEARSAL });
    expect(v.recomputed).not.toBe(doc.fingerprint);
    expect(ids(v).fingerprint).toBe(false);
  });

  it('a tampered copy fails: the buying cost is inside the fingerprint too', async () => {
    const bad = clone(doc);
    const size = bad.readings.find((x) => x.size)!.size!;
    size.costs[0].costBps = (size.costs[0].costBps ?? 0) - 10;
    expect(ids(await verifyWeekend(bad, tx, { prefix: REHEARSAL })).fingerprint).toBe(false);
  });

  it('grades and the proof itself are outside the fingerprint, so grading after the open does not break it', async () => {
    const graded = { ...clone(doc), grades: [], gradedAt: '2026-11-30T15:00:00Z', proof: null };
    expect(ids(await verifyWeekend(graded, tx, { prefix: REHEARSAL })).fingerprint).toBe(true);
  });

  it('a memo signed by another key fails the signer check', async () => {
    const forged = clone(tx);
    forged.transaction.message.accountKeys = forged.transaction.message.accountKeys.map((k) => (k.signer ? { ...k, pubkey: 'Fake1111111111111111111111111111111111111111' } : k));
    expect(ids(await verifyWeekend(doc, forged, { prefix: REHEARSAL })).signer).toBe(false);
    expect(tx.transaction.message.accountKeys.find((k) => k.signer)!.pubkey).toBe(PROOF_SIGNER);
  });

  it('a failed transaction fails the signer check', async () => {
    const failed = clone(tx);
    failed.meta = { err: { InstructionError: [0, 'Custom'] } };
    expect(ids(await verifyWeekend(doc, failed, { prefix: REHEARSAL })).signer).toBe(false);
  });

  it('a memo for another weekend fails the weekend check', async () => {
    const other = { ...clone(doc), monday: '2026-11-23' };
    const v = await verifyWeekend(other, tx, { prefix: REHEARSAL });
    expect(ids(v).weekend).toBe(false);
    expect(v.memoMonday).toBe('2026-11-30');
  });

  it('fetches the transaction from devnet RPC, and says so when there is none', async () => {
    const f = fixtureFetch({ 'api.devnet.solana.com': txFx });
    expect((await fetchDevnetTx(doc.proof!.signature, f)).slot).toBe(529387082);
    const none = fixtureFetch({ 'api.devnet.solana.com': { ...txFx, body: { jsonrpc: '2.0', id: 1, result: null } } });
    await expect(fetchDevnetTx('x', none)).rejects.toThrow('no transaction');
  });
});
