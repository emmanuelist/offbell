// Captures real CoinGecko responses as test fixtures (AGENTS rule 1: fixtures are captured, never written).
// Run: node --env-file=.env scripts/capture-fixtures.mjs
// The key goes in a header only, so the saved source URLs carry no secret.
import { mkdir, writeFile } from 'node:fs/promises';

const BASE = 'https://pro-api.coingecko.com/api/v3';
const KEY = process.env.COINGECKO_API_KEY;
if (!KEY) throw new Error('COINGECKO_API_KEY is not set (run with --env-file=.env)');

const OUT = new URL('../test/fixtures/coingecko/', import.meta.url);
const POOLS = {
  TSLA: '8aDaBQkTrS6HVMjyc6EZebgdiaXhLYGriDWKWWp1NpFF',
  AAPL: 'CKwJZwm7oj3nu4653N1EpDrqXbXAYXoPFiPeEnLouF8y',
};
const unix = (iso) => Math.floor(Date.parse(iso) / 1000);

// Sunday 29 Nov 2026: a normal weekend. Sunday 28 Jun 2026: AAPLx was refused (no candle with $200 volume in 8 h).
const CALLS = [
  ['pool-tsla', `/onchain/networks/solana/pools/${POOLS.TSLA}`],
  ['pool-aapl', `/onchain/networks/solana/pools/${POOLS.AAPL}`],
  ['ohlcv-tsla-2026-11-29', `/onchain/networks/solana/pools/${POOLS.TSLA}/ohlcv/hour?aggregate=1&limit=12&currency=usd&before_timestamp=${unix('2026-11-29T22:00:00Z') - 1}`],
  ['ohlcv-aapl-2026-06-28', `/onchain/networks/solana/pools/${POOLS.AAPL}/ohlcv/hour?aggregate=1&limit=12&currency=usd&before_timestamp=${unix('2026-06-28T22:00:00Z') - 1}`],
  ['trades-tsla-2026-11-29', `/onchain/networks/solana/pools/${POOLS.TSLA}/trades/range?from=${unix('2026-11-29T14:00:00Z')}&to=${unix('2026-11-29T22:00:00Z') - 1}&per_page=10`],
  // Every pool for AAPLx: the thin ones are the real case for the depth refusal.
  ['token-pools-aapl', `/onchain/networks/solana/tokens/XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp/pools`],
  // Before the TSLAx pool existed (created 2026-02-11): a weekend with no candles at all.
  ['ohlcv-tsla-2026-02-01', `/onchain/networks/solana/pools/${POOLS.TSLA}/ohlcv/hour?aggregate=1&limit=12&currency=usd&before_timestamp=${unix('2026-02-01T22:00:00Z') - 1}`],
  ['trades-aapl-2026-06-28', `/onchain/networks/solana/pools/${POOLS.AAPL}/trades/range?from=${unix('2026-06-28T14:00:00Z')}&to=${unix('2026-06-28T22:00:00Z') - 1}&per_page=10`],
];

await mkdir(OUT, { recursive: true });
for (const [name, path] of CALLS) {
  const url = BASE + path;
  const res = await fetch(url, { headers: { 'x-cg-pro-api-key': KEY, accept: 'application/json' } });
  const text = await res.text();
  let body; try { body = JSON.parse(text); } catch { body = text; }
  const fixture = { source: url, capturedAt: new Date().toISOString(), status: res.status, body };
  await writeFile(new URL(`${name}.json`, OUT), JSON.stringify(fixture, null, 2) + '\n');
  console.log(res.status, name, text.length, 'bytes');
}

// Reference prices (Yahoo chart API, no key): Friday close and Monday open around each captured Sunday.
const YAHOO = [
  ['yahoo-tsla-2026-11-30', 'TSLA', '2026-11-26T00:00:00Z', '2026-12-01T00:00:00Z'],
  ['yahoo-aapl-2026-06-29', 'AAPL', '2026-06-25T00:00:00Z', '2026-06-30T00:00:00Z'],
  ...['NVDA', 'SPY', 'QQQ'].map((s) => [`yahoo-${s.toLowerCase()}-2026-11-30`, s, '2026-11-26T00:00:00Z', '2026-12-01T00:00:00Z']),
  // Memorial Day: Monday 25 May 2026 has no session, so that weekend is skipped as a holiday.
  ['yahoo-spy-2026-05-25', 'SPY', '2026-05-21T00:00:00Z', '2026-05-28T00:00:00Z'],
];
const YOUT = new URL('../test/fixtures/yahoo/', import.meta.url);
await mkdir(YOUT, { recursive: true });
for (const [name, sym, from, to] of YAHOO) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${sym}?interval=1d&period1=${unix(from)}&period2=${unix(to)}`;
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh) offbell/0.1', accept: 'application/json' } });
  const text = await res.text();
  let body; try { body = JSON.parse(text); } catch { body = text; }
  await writeFile(new URL(`${name}.json`, YOUT), JSON.stringify({ source: url, capturedAt: new Date().toISOString(), status: res.status, body }, null, 2) + '\n');
  console.log(res.status, name, text.length, 'bytes');
}
