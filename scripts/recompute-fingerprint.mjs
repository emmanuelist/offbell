// Recompute a weekend's fingerprint from its public JSON, using no Offbell code. Usage:
//   node scripts/recompute-fingerprint.mjs https://offbell.vercel.app/weekend/2026-11-30/data.json
// Compare the result with the memo on Solana devnet (the JSON's fingerprint.memo names the transaction).
import { createHash } from 'node:crypto';
const canon = (v) => v === null || typeof v !== 'object' ? JSON.stringify(v)
  : Array.isArray(v) ? `[${v.map((x) => (x === undefined ? 'null' : canon(x))).join(',')}]`
  : `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`;
const res = await fetch(process.argv[2]); const { weekend: w } = await res.json();
const { version, monday, capture, readAt, readingAt, readings } = w;
const fp = createHash('sha256').update(canon({ version, monday, capture, readAt, readingAt, readings })).digest('hex');
console.log(monday, fp === w.fingerprint ? 'MATCH' : 'MISMATCH', fp.slice(0, 16));
