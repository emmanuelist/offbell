// Canonical JSON and the SHA-256 fingerprint a devnet memo carries (DATA_CONTRACTS "Shapes").
import { createHash } from 'node:crypto';

/** JSON with keys sorted at every depth and no whitespace. `undefined` fields are dropped, as JSON.stringify does. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => (v === undefined ? 'null' : canonicalJson(v))).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
}

export const sha256Hex = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');

export const memoText = (monday: string, fingerprint: string) => `offbell:v1:${monday}:${fingerprint}`;
