// The exact text a weekend's fingerprint is the SHA-256 of (DATA_CONTRACTS "Canonical JSON"). Pure, so the server
// that stores a reading and the visitor's browser that checks it build the same bytes.
import type { WeekendDoc } from './types';

/** JSON with keys sorted at every depth and no whitespace. `undefined` fields are dropped, as JSON.stringify does. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => (v === undefined ? 'null' : canonicalJson(v))).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
}

export type FingerprintFields = Pick<WeekendDoc, 'version' | 'monday' | 'capture' | 'readAt' | 'readingAt' | 'readings'>;

/** The part of a weekend document the devnet memo commits to. Grades and proof come later and are left out. */
export function fingerprintText(doc: FingerprintFields): string {
  const { version, monday, capture, readAt, readingAt, readings } = doc;
  return canonicalJson({ version, monday, capture, readAt, readingAt, readings });
}

export const memoText = (monday: string, fingerprint: string) => `offbell:v1:${monday}:${fingerprint}`;
