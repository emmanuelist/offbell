# Context
Verified facts about everything this project depends on. Each entry says how it was
verified, so no session has to re-derive it or trust training data. Read before
touching an integration.

## Platforms and environments
| Name | Kind | ID | Endpoint (env var) | Console / explorer | Verified |
|---|---|---|---|---|---|
| Solana mainnet | chain (read-only, D-001: no real funds) | network id `solana` in Coingecko onchain paths | public RPC (TBD, `SOLANA_RPC_URL`) | https://solscan.io | network id from the Long Tail kit KIT.md, 2026-12-03 |
| Solana devnet | chain (anything that signs) | — | TBD | — | unverified |
| Vercel | hosting | project `offbell` (prj_Ch23IdZoqg4NxWc4mBQW3tkD4I3Y), Hobby plan, git-connected to emmanuelist/offbell | `COINGECKO_API_KEY` (sensitive, production + preview) | https://vercel.com/emmanuel-pauls-projects/offbell | deployed 2026-12-03 (E-003) |

## SDKs and APIs
| Package / API | Pinned version | Calls we use (exact) | Verified in |
|---|---|---|---|
| Coingecko pro API | — (HTTP) | Base `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`. Key arrives by email (Analyst plan, free until 2026-12-31) | key verified 2026-12-03: `/ping` 200, pool `ohlcv/hour` 200, `/rwas/list` 200 (status codes only; the key lives in `.env`, gitignored) |
| GeckoTerminal public API (Coingecko onchain, no key) | — (HTTP) | `GET https://api.geckoterminal.com/api/v2/networks/solana/pools/{pool}/ohlcv/hour?aggregate=1&limit=1000&currency=usd&before_timestamp={unix}` → `data.attributes.ohlcv_list[]` of `[t, o, h, l, c, v]`, newest first; `GET …/search/pools?query={sym}&network=solana`; `GET …/networks/solana/tokens/{mint}/info` | called 2026-12-03 (E-001) |
| Coingecko endpoints that need the key | — | `/rwas/list`, `/rwas/{id}`, `/rwas/{id}/tickers`, `/rwas/{id}/market_chart` (plan: "Varies"); `/onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}` (All plans; Analyst adds history back to 2021) | `/rwas/list` and pool `ohlcv/hour` + `ohlcv/day` returned 200 on 2026-12-03; `/rwas/{id}` reference-price fields not yet read |
| Yahoo chart API (reference prices, unofficial) | — | `GET https://query1.finance.yahoo.com/v8/finance/chart/{SYM}?interval=1d&range=1y` with a browser User-Agent → `chart.result[0].timestamp[]` (session open time, UTC) and `indicators.quote[0].open/close[]` | called 2026-12-03 (E-001). Stooq refused bots (JS challenge) |

## Tokens and pools (Solana mainnet)
| Ticker | Mint | Deepest USDC pool (2026-12-03) | Liquidity |
|---|---|---|---|
| TSLAx | `XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB` | `8aDaBQkTrS6HVMjyc6EZebgdiaXhLYGriDWKWWp1NpFF` | $2.17M |
| NVDAx | `Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh` | `49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6` | $2.51M |
| SPYx | `XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W` | `6truu3rZuiB9rKQg4VYC3Dt3QwV7DgwGqXrYUcrvnDDE` | $1.96M |
| QQQx | `Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ` | `GMjGLWzvK75LPetrgAmdeXnvxc4fUuQPwJxeQqTDU1aG` | $2.30M |
| AAPLx | `XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp` | `CKwJZwm7oj3nu4653N1EpDrqXbXAYXoPFiPeEnLouF8y` | $0.31M |
Pool choice is a snapshot: re-rank by liquidity before relying on it, since new pools appear (the TSLAx leader was created 2026-02-11).

## Traps
- GeckoTerminal's free tier rate-limits at about 30 calls/minute and answers 429; back off and retry (hit during E-001). In a browser, check whether the 429 carries CORS headers before calling it a CORS bug.
- Yahoo daily bars are stamped at the session open (13:30 or 14:30 UTC depending on US daylight saving), while GeckoTerminal hourly candles start on the hour. Align with `floor(open / 3600) * 3600 − 3600` for the last full hour before the open; matching exact timestamps returns zero rows (E-001, first run).
- xStocks trade through US holidays and weekends with real volume: TSLAx did $637k in the 4-hour Sunday bucket starting 2026-11-29 16:00 UTC. Thin names (AAPLx) go hours with little volume, so every reading needs its last-trade age.
- The pre-open hour overlaps US pre-market trading, so it looks far more accurate than the Sunday reading (E-001 variant A vs B). Don't quote variant A numbers as the product's accuracy.
- One pro-api `ohlcv/day?limit=1000` call on the TSLAx pool returned 183 candles, oldest 2026-06-04, though the pool was created 2026-02-11. Unverified whether paging with `before_timestamp` reaches further back on Analyst; check before promising history to the June 2025 xStocks launch. (2026-12-03)
- Coingecko wallet balances return only the top 50 holdings by value (kit KIT.md); not needed for Offbell, noted for any wallet feature.

- Vercel CLI uploads the local folder and ignores .gitignore: `.vercelignore` keeps `.env*`, `internal/` and tool folders out (2026-12-03).
- Vercel Hobby keeps runtime logs only about 30 minutes: `vercel logs --since 1h` fails with 400; omit `--since` (2026-12-03).
- `vercel link` writes a `VERCEL_OIDC_TOKEN` into `.env.local` (gitignored by `.env*`).

## Environment
| Var | Purpose | Where to get it |
|---|---|---|
| `COINGECKO_API_KEY` | Coingecko pro API (Analyst plan) | Emailed after the access form, https://tally.so/r/4arjxO |
| `SOLANA_RPC_URL` | Solana mainnet reads | public RPC or a free provider tier |
