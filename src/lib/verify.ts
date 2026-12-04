// The proof check (PLAN M2): recompute a weekend's fingerprint from its stored readings and compare it with the memo
// Offbell published on Solana devnet before Monday's open. Runs in the visitor's browser: the hash is WebCrypto's, and
// the memo is read straight from Solana's public devnet RPC, not from Offbell. Pure apart from the two fetches.
import { fingerprintText, type FingerprintFields } from './canonical';
import { mondayOpenAt } from './time';

export const DEVNET_RPC = 'https://api.devnet.solana.com';
/** Offbell's devnet memo signer (public key; the seed never leaves the server). */
export const PROOF_SIGNER = 'H1B8unYdAiE4umhQzWJ4uR5gB3j6xGBauiE1D375DBs';
/** The memo programs @solana-program/memo 0.16 recognises (SUPPORTED_MEMO_PROGRAM_ADDRESSES). */
export const MEMO_PROGRAMS = [
  'Memo4c2pN8afCj432Lb7RMVKi9PbQnnW7ewFFaV3oAH',
  'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr',
  'Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo',
] as const;

/** The parts of a `getTransaction` (encoding jsonParsed) answer the check reads. */
export interface ParsedTx {
  blockTime: number | null;
  slot: number;
  meta: { err: unknown } | null;
  transaction: {
    message: {
      accountKeys: { pubkey: string; signer: boolean }[];
      instructions: { programId: string; parsed?: unknown }[];
    };
  };
}

export type CheckId = 'weekend' | 'fingerprint' | 'signer' | 'time';
export interface Check { id: CheckId; ok: boolean }
export interface Verdict {
  ok: boolean;
  recomputed: string;
  /** The fingerprint the memo carries, or null when no Offbell memo was found in the transaction. */
  published: string | null;
  memoMonday: string | null;
  blockTime: string | null;
  openAt: string;
  checks: Check[];
}

export async function sha256HexWeb(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const MEMO = /^offbell:v1:(\d{4}-\d{2}-\d{2}):([0-9a-f]{64})$/;

/** The Offbell memo in a transaction (with `prefix` stripped first: rehearsals are prefixed `rehearsal:`). */
export function offbellMemo(tx: ParsedTx, prefix = ''): { monday: string; fingerprint: string } | null {
  for (const ix of tx.transaction.message.instructions) {
    if (!(MEMO_PROGRAMS as readonly string[]).includes(ix.programId) || typeof ix.parsed !== 'string') continue;
    if (!ix.parsed.startsWith(prefix)) continue;
    const m = MEMO.exec(ix.parsed.slice(prefix.length));
    if (m) return { monday: m[1], fingerprint: m[2] };
  }
  return null;
}

/**
 * The four checks: the memo names this weekend; the fingerprint recomputed from the readings matches the memo's;
 * the transaction succeeded and Offbell's key signed it; it was confirmed before Monday's open.
 */
export async function verifyWeekend(
  doc: FingerprintFields,
  tx: ParsedTx,
  opts: { prefix?: string; sha256?: (text: string) => Promise<string> } = {},
): Promise<Verdict> {
  const recomputed = await (opts.sha256 ?? sha256HexWeb)(fingerprintText(doc));
  const memo = offbellMemo(tx, opts.prefix);
  const openAt = mondayOpenAt(doc.monday);
  const blockTime = tx.blockTime == null ? null : new Date(tx.blockTime * 1000).toISOString().replace('.000Z', 'Z');
  const signed = tx.meta?.err == null && tx.transaction.message.accountKeys.some((k) => k.signer && k.pubkey === PROOF_SIGNER);
  const checks: Check[] = [
    { id: 'weekend', ok: memo?.monday === doc.monday },
    { id: 'fingerprint', ok: memo != null && memo.fingerprint === recomputed },
    { id: 'signer', ok: signed },
    { id: 'time', ok: blockTime != null && Date.parse(blockTime) < Date.parse(openAt) },
  ];
  return { ok: checks.every((c) => c.ok), recomputed, published: memo?.fingerprint ?? null, memoMonday: memo?.monday ?? null, blockTime, openAt, checks };
}

/** Reads a transaction from Solana devnet's public RPC. */
export async function fetchDevnetTx(signature: string, doFetch: typeof fetch = fetch): Promise<ParsedTx> {
  const res = await doFetch(DEVNET_RPC, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getTransaction',
      params: [signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'confirmed' }],
    }),
  });
  if (!res.ok) throw new Error(`Solana devnet answered ${res.status}`);
  const body = (await res.json()) as { result?: ParsedTx | null; error?: { message: string } };
  if (body.error) throw new Error(`Solana devnet: ${body.error.message}`);
  if (!body.result) throw new Error('Solana devnet has no transaction with that signature');
  return body.result;
}

