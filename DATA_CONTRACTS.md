# Data contracts

The seam between the sources and the screen. Every value Offbell shows is one of the fields below, and
every field names where it comes from. Code in `src/lib` implements these shapes; a change here comes
first, then the code. Endpoint facts were checked against the CoinGecko reference on 2026-12-03 and
against captured responses in `test/fixtures/coingecko/`.

## Sources

| Source | Call (exact) | Fields read | Plan / limit |
|---|---|---|---|
| CoinGecko pool data | `GET /onchain/networks/solana/pools/{pool}` | `data.attributes.reserve_in_usd`, `base_token_price_usd`, `volume_usd.h24`, `name` | all plans |
| CoinGecko pool OHLCV | `GET /onchain/networks/solana/pools/{pool}/ohlcv/hour?aggregate=1&currency=usd&limit=8&before_timestamp={sun 21:59:59}` | `data.attributes.ohlcv_list[]` = `[t, o, h, l, c, v]`, newest first, `t` = candle **open** (unix s); hours with no swaps are skipped | max 6 months per call; Analyst reaches back to 2021 by paging `before_timestamp` |
| CoinGecko pool trades in a range | `GET /onchain/networks/solana/pools/{pool}/trades/range?from={unix}&to={unix}&per_page=10` | `data[].attributes`: `block_timestamp`, `tx_hash`, `from_token_address`, `price_from_in_usd`, `price_to_in_usd`, `volume_in_usd`, `kind`; newest first; anomalous trades excluded by default | **Analyst and above**; window ≤ 30 days, both ends inclusive |
| Reference prices (Yahoo chart, unofficial) | `GET https://query1.finance.yahoo.com/v8/finance/chart/{SYM}?interval=1d&range=1mo` | `timestamp[]` (session open, UTC), `indicators.quote[0].open[]`, `.close[]` | terms and limits unverified (STATE) |
| Jupiter Swap API v1 quote (Metis), mainnet, read-only | `GET https://api.jup.ag/swap/v1/quote?inputMint={USDC}&outputMint={xStock mint}&amount={usd × 10^6}&slippageBps=50&restrictIntermediateTokens=true` | `inAmount`, `outAmount` only (raw units: USDC 6 decimals, xStocks 8, verified on CoinGecko 2026-12-04) | keyless 0.5 req/s per the docs (60 s sliding window), 429 when exceeded; v1 is no longer maintained (superseded by v2); licence requires "Powered by Jupiter" and naming Metis (D-013) |
| Solana devnet | Memo program transaction | signature, slot, block time | free faucet funds only (AGENTS rule 9) |

All CoinGecko calls go to `https://pro-api.coingecko.com/api/v3` with the `x-cg-pro-api-key` header,
server-side only. A 429 is retried with backoff (1 s, 2 s, 4 s, then fail); any other non-200 fails
the call with its status.

## Coverage

| Ticker | xStock mint | Pool (Raydium CLMM, USDC) |
|---|---|---|
| TSLA | `XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB` | `8aDaBQkTrS6HVMjyc6EZebgdiaXhLYGriDWKWWp1NpFF` |
| NVDA | `Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh` | `49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6` |
| SPY | `XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W` | `6truu3rZuiB9rKQg4VYC3Dt3QwV7DgwGqXrYUcrvnDDE` |
| QQQ | `Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ` | `GMjGLWzvK75LPetrgAmdeXnvxc4fUuQPwJxeQqTDU1aG` |
| AAPL | `XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp` | `CKwJZwm7oj3nu4653N1EpDrqXbXAYXoPFiPeEnLouF8y` |

Source of truth in code: `src/lib/coverage.ts`. Pools are the deepest USDC pool on 2026-12-03 (CONTEXT).
Each ticker's history starts with the first weekend after its pool was created (`pool_created_at`):
AAPLx 2025-06-27, TSLAx and SPYx 2026-02-11, NVDAx and QQQx 2026-05-01. A weekend before that has no
reading for the ticker at all, which is not a refusal.

## Time

- A **weekend** is keyed by the Monday whose open it is graded against: `2026-12-07`.
- **Friday close** is 16:00 New York time, or 13:00 on an early-close day: the Fridays after Thanksgiving inside the record, 2025-11-28 and 2026-11-27 (checked against Yahoo hourly bars).
- **Monday open** is 09:30 New York time. A weekend whose Monday or Friday is a market holiday is
  skipped in v1 (D-002). A holiday is detected from the data: SPY has no daily bar on that Friday or
  Monday.
- **Reading time** is Sunday 22:00 UTC: the price is the close of the hourly candle that opens at
  21:00 UTC. That is never after US equity futures reopen (22:00 UTC in US summer, 23:00 UTC in
  winter). D-009 records this.
- All instants are ISO 8601 strings in UTC (`2026-12-06T22:00:00Z`). Display converts, and always
  names the zone.

## The reading rule

1. Take the hourly candles that open from Sunday 14:00 to 21:00 UTC (8 hours).
2. The reading is the close of the **newest candle with at least $200 of volume**.
3. Refuse when there is none: `reason: "stale"`.
4. Refuse when the pool's depth at read time is under $100,000: `reason: "thin"` (live captures only;
   depth was not recorded for past weekends).
5. Refuse when the calls fail after retries: `reason: "unavailable"`, with the HTTP status.

A refusal is shown on screen with its reason, never as a price (AGENTS rule 4).

## The maths

Inputs are raw USD numbers. Nothing is computed from a formatted string.

| Field | Formula |
|---|---|
| `impliedBps` | `(sunday / friClose − 1) × 10 000` |
| `actualBps` | `(monOpen / friClose − 1) × 10 000` |
| `missBps` | `(sunday / monOpen − 1) × 10 000` (signed; negative = read low) |
| `fridayMissBps` | `(friClose / monOpen − 1) × 10 000` |
| `closer` | `abs(missBps) < abs(fridayMissBps)` |
| `band` | `mark` if `abs(missBps) < 25`, `near` if `< 100`, else `wide` |

Store unrounded numbers; round once, at display.

## Shapes

```ts
type Iso = string;           // UTC instant
type Ticker = 'TSLA' | 'NVDA' | 'SPY' | 'QQQ' | 'AAPL';

interface PoolRef { pool: string; mint: string; dex: string; name: string }

interface Reading {
  ticker: Ticker;
  poolRef: PoolRef;
  friClose: { price: number; at: Iso; source: 'yahoo' };
  status: 'taken' | 'refused';
  // when status = 'taken'
  price?: number;              // candle close, USD
  candleAt?: Iso;              // candle open; the price is as of candleAt + 1 h
  candleVolumeUsd?: number;
  impliedBps?: number;
  // when status = 'refused'
  refusal?: { reason: 'stale' | 'thin' | 'unavailable'; detail: string };
  // provenance at read time (live captures only; null on recomputed weekends)
  lastTrade: { at: Iso; priceUsd: number; volumeUsd: number; txHash: string } | null;
  depthUsd: number | null;     // reserve_in_usd when read
  volume24hUsd: number | null;
  // tradable size (live captures from 6 Dec 2026, taken readings only; absent otherwise; D-012, D-013)
  size?: {
    at: Iso;                   // when the quotes were taken (after 22:00 UTC, in the capture run)
    via: 'jupiter';
    spotUsd: number | null;    // the pool's base_token_price_usd fetched in the same run
    costs: { usd: number; costBps: number | null }[]; // usd ∈ 1000, 10000, 100000; null = that quote failed
  };
}

// costBps = (usd / (outAmount / 10^8)) / spotUsd − 1, × 10^4: what buying that many dollars of the xStock
// cost over the pool price, fees and price impact included. Offbell's computation; the raw quote isn't kept.

interface Grade {
  ticker: Ticker;
  monOpen: { price: number; at: Iso; source: 'yahoo' };
  actualBps: number;
  missBps: number | null;      // null when the reading was refused
  fridayMissBps: number;
  closer: boolean | null;
  band: 'mark' | 'near' | 'wide' | null;
}

interface WeekendDoc {         // one per weekend: Redis `weekends:{monday}` (JSON string), Mondays in set `weekends:mondays` (D-014)
  version: 1;
  monday: string;              // YYYY-MM-DD
  capture: 'live' | 'recomputed';
  readAt: Iso;                 // when the job ran (live), or when it was recomputed
  readingAt: Iso;              // Sunday 22:00 UTC
  readings: Reading[];
  fingerprint: string | null;  // sha256 hex of canonical({version, monday, capture, readAt, readingAt, readings})
  proof: { network: 'devnet'; signature: string; memo: string; slot: number; blockTime: Iso } | null;
  grades: Grade[] | null;      // added Monday after the open
  gradedAt: Iso | null;
}
```

**Canonical JSON** for the fingerprint: keys sorted at every depth, no whitespace, numbers as
JavaScript prints them. The memo text is `offbell:v1:{monday}:{fingerprint}`. Grades are added after
the memo and are not part of the fingerprint, so a reading cannot be edited after Monday's open
without its fingerprint no longer matching the devnet memo.

**Trace** (not stored): the instrument draws each weekend's hourly closes from Friday's close to
Monday's open, read at render time from the OHLCV call with `before_timestamp` = Monday's open,
`limit=80`, and cached (a finished weekend never changes). If the call fails, the instrument shows
the readings without the trace and says so.

**Record** (computed from all `WeekendDoc`s, not stored): per ticker, the graded count, `closer`
count, median `abs(missBps)`, the refused weekends with reasons, the first and last graded Monday,
and how many weekends were captured live versus recomputed. Every figure on screen shows its sample
size and date range (AGENTS rule 5).

## Public JSON

`GET /weekend/{monday}/data.json` (CORS open) answers one stored weekend:

```ts
{
  attribution: { data: string; reference: string; quotes?: string; measurement: string }; // quotes only when size is present
  fingerprint: { algorithm: 'sha256'; of: string; memo: string | null };                // how to recompute it, and the memo if published
  weekend: WeekendDoc;                                                                   // exactly as stored
}
```

404 with `{ error }` when no weekend is stored for that Monday.

`GET /weekends.json` (CORS open) answers every stored weekend, as stored, oldest first:

```ts
{
  attribution: { data: string; reference: string; quotes?: string; measurement: string }; // quotes when any reading carries size
  fingerprint: { algorithm: 'sha256'; of: string };                                       // the recipe, as above
  count: number;                                                                         // weekends.length
  first: string | null; last: string | null;                                             // first and last Mondays
  weekends: WeekendDoc[];                                                                // one per Monday, oldest first
}
```

503 with `{ error }` when the store can't be read. `src/lib/contract.ts` checks both responses against the shapes
above field by field (`test/feed.test.ts` on real documents; `test/live/feed.live.test.ts` on production). The proof check on the weekend page fetches this,
recomputes `sha256(canonical(weekend.{version, monday, capture, readAt, readingAt, readings}))` with WebCrypto, reads
the memo transaction from `https://api.devnet.solana.com` (`getTransaction`, `jsonParsed`), and passes only when the
memo is `offbell:v1:{monday}:{fingerprint}` for this Monday, the fingerprints are equal, the transaction succeeded with
the signer `H1B8unYdAiE4umhQzWJ4uR5gB3j6xGBauiE1D375DBs`, and its block time is before Monday's open.

## Jobs

| Job | When (UTC) | Does | Idempotent by |
|---|---|---|---|
| Sunday capture | Sun 22:05, 22:35, 23:05, 23:35 (D-010; Hobby schedules add up to 15 min) | Friday closes, then for each ticker: candles, last trade, pool depth, and for a taken reading three Jupiter quotes ($1k, $10k, $100k, ≥2.1 s apart) → `WeekendDoc` → the store → devnet memo → the store again with `proof`. A failed quote leaves its `costBps` null and never refuses the reading | skips when `weekends:{monday}` already has `fingerprint` |
| Monday grade | Mon 15:00, 15:30, 16:00, 16:30 | Monday opens → `grades` → the store | skips when `grades` is set |
| Backfill (manual) | `POST /api/jobs/backfill?from=&to=` | recomputes past weekends from the same calls the live job makes (candles, trades in range; no pool depth, which has no history) plus Yahoo, `capture: 'recomputed'`, graded at once, no memo | never overwrites a `live` doc |
| Preflight (manual) | `POST /api/jobs/preflight` | reads only: the signer's address against `PROOF_SIGNER`, its devnet balance (≥ 0.01 SOL), the store's weekends, CoinGecko pool depth for TSLAx; 200 when all pass, 500 otherwise, each check with its detail | writes nothing |

Jobs authenticate with `CRON_SECRET`; anything else gets 401.

## Attribution

Every surface showing a price, depth, candle or trade carries "Data by CoinGecko API". Readings,
misses, bands, refusals and the record are Offbell's computations and are labelled as ours. Wherever
tradable size is shown: "Quotes powered by Jupiter (Metis)", and the costs are labelled as ours.
