// The production feed against the contract: every stored weekend, as served. Run: npm run test:live
import { describe, expect, it } from 'vitest';
import { checkFeed } from '../../src/lib/contract';

const BASE = process.env.OFFBELL_URL ?? 'https://offbell.vercel.app';

describe('production /weekends.json', () => {
  it('meets DATA_CONTRACTS.md for every weekend, with CORS open', async () => {
    const res = await fetch(`${BASE}/weekends.json`);
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    const feed = await res.json();
    expect(checkFeed(feed)).toEqual([]);
    expect(feed.count).toBeGreaterThan(0);
  }, 60_000);
});
