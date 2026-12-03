// Loads a captured fixture: { source, capturedAt, status, body }, saved by scripts/capture-fixtures.mjs.
import { readFileSync } from 'node:fs';

export interface Fixture<T> { source: string; capturedAt: string; status: number; body: T }

export function fixture<T>(path: string): Fixture<T> {
  return JSON.parse(readFileSync(new URL(`./fixtures/${path}.json`, import.meta.url), 'utf8')) as Fixture<T>;
}

/** A fetch that answers each URL from a fixture whose source URL it matches, and fails loudly otherwise. */
export function fixtureFetch(byUrlPart: Record<string, Fixture<unknown>>): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = String(input);
    const hit = Object.entries(byUrlPart).find(([part]) => url.includes(part));
    if (!hit) throw new Error(`No fixture for ${url}`);
    return new Response(JSON.stringify(hit[1].body), { status: hit[1].status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
}
