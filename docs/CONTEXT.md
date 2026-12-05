# Context
Verified facts about everything this project depends on. Each entry says how it was
verified, so no session has to re-derive it or trust training data. Read before
touching an integration.

## Platforms and environments
| Name | Kind | ID | Endpoint (env var) | Console / explorer | Verified |
|---|---|---|---|---|---|
| Solana mainnet | chain (read-only, D-001: no real funds) | network id `solana` in Coingecko onchain paths | public RPC (TBD, `SOLANA_RPC_URL`) | https://solscan.io | network id from the Long Tail kit KIT.md, 2026-12-03 |
| Solana devnet | chain (anything that signs) | memo signer `H1B8unYdAiE4umhQzWJ4uR5gB3j6xGBauiE1D375DBs` | `https://api.devnet.solana.com` (`SOLANA_DEVNET_RPC_URL` optional), seed in `DEVNET_SIGNER_SEED` | https://explorer.solana.com/?cluster=devnet | funded with 5 devnet SOL from https://faucet.solana.com (GitHub-connected, 2 requests per 8 h); first memo E-005, 2026-12-03 |
| Upstash Redis (Vercel Marketplace, free) | weekend store (D-014); Blob store `offbell-weekends` paused 2026-12-04 and no longer used | `weekends:{monday}` JSON strings, Mondays in set `weekends:mondays`; rehearsals under `rehearsal:` | `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` or `KV_REST_API_URL`/`KV_REST_API_TOKEN` (set by connecting the database) | Vercel dashboard → Storage (resource `offbell`, iad1, free plan, eviction off; connected to Production, Preview, Development, not sensitive) | provisioned 2026-12-04; 65 weekends rebuilt by backfill and read back; rehearsal write/read-back passed |
| Vercel | hosting | project `offbell` (prj_Ch23IdZoqg4NxWc4mBQW3tkD4I3Y), Hobby plan, git-connected to emmanuelist/offbell | `COINGECKO_API_KEY` (sensitive, production + preview) | https://vercel.com/emmanuel-pauls-projects/offbell | deployed 2026-12-03 (E-003) |

## SDKs and APIs
| Package / API | Pinned version | Calls we use (exact) | Verified in |
|---|---|---|---|
| Coingecko pro API | — (HTTP) | Base `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`. Key arrives by email (Analyst plan, free until 2026-12-31) | key verified 2026-12-03: `/ping` 200, pool `ohlcv/hour` 200, `/rwas/list` 200 (status codes only; the key lives in `.env`, gitignored) |
| GeckoTerminal public API (Coingecko onchain, no key) | — (HTTP) | `GET https://api.geckoterminal.com/api/v2/networks/solana/pools/{pool}/ohlcv/hour?aggregate=1&limit=1000&currency=usd&before_timestamp={unix}` → `data.attributes.ohlcv_list[]` of `[t, o, h, l, c, v]`, newest first; `GET …/search/pools?query={sym}&network=solana`; `GET …/networks/solana/tokens/{mint}/info` | called 2026-12-03 (E-001) |
| Coingecko endpoints that need the key | — | `/rwas/list`, `/rwas/{id}`, `/rwas/{id}/tickers`, `/rwas/{id}/market_chart` (plan: "Varies"); `/onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}` (All plans; Analyst adds history back to 2021) | `/rwas/list` and pool `ohlcv/hour` + `ohlcv/day` returned 200 on 2026-12-03; `/rwas/{id}` reference-price fields not yet read |
| Coingecko onchain calls the jobs make | — | `GET /onchain/networks/solana/pools/{pool}` (`reserve_in_usd`, `volume_usd.h24`); `GET …/pools/{pool}/ohlcv/hour?aggregate=1&currency=usd&limit=8&before_timestamp={unix}` (returns candles up to and including the one containing the timestamp); `GET …/pools/{pool}/trades/range?from={unix}&to={unix}&per_page=10` (newest first, anomalous trades excluded by default, **Analyst and above**, window ≤ 30 days, both ends inclusive) | reference read 2026-12-03 (docs.coingecko.com/reference/pool-address, pool-ohlcv-contract-address, pool-trades-contract-address-range); captured responses in test/fixtures/coingecko |
| `@upstash/redis` | 1.41.1 | `Redis.fromEnv({ automaticDeserialization: false, enableTelemetry: false })`; `get<string>(k)`, `set(k, v)`, `sadd(k, m)`, `smembers<string[]>(k)`, `mget<(string\|null)[]>(keys[])`. `fromEnv` reads `UPSTASH_REDIS_REST_*`, falling back to `KV_REST_API_*` | installed types (nodejs.d.ts, error-*.d.ts), 2026-12-04 |
| `@solana/kit` + `@solana-program/memo` | 8.6.0 + 0.16.0 | `createKeyPairSignerFromPrivateKeyBytes`, `createSolanaRpc(devnet(url))`, `pipe(createTransactionMessage({version:0}), setTransactionMessageFeePayerSigner, setTransactionMessageLifetimeUsingBlockhash, appendTransactionMessageInstruction(getAddMemoInstruction({ memo })))`, `signTransactionMessageWithSigners`, `getBase64EncodedWireTransaction`, `rpc.sendTransaction`, `getSignatureStatuses`, `getBlockTime` | installed types + typecheck; first real memo confirmed 2026-12-03 (E-005). A memo costs 5000 lamports |
| Solana devnet RPC, read from the browser | — (HTTP JSON-RPC) | `POST https://api.devnet.solana.com` `getTransaction(sig, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'confirmed' })` → `result.blockTime` (unix s), `meta.err`, `transaction.message.accountKeys[] { pubkey, signer }`, `instructions[] { programId, program: 'spl-memo', parsed: '<memo text>' }`. Answers CORS for our origin (`access-control-allow-origin: https://offbell.vercel.app`). `@solana-program/memo` 0.16 writes to `Memo4c2pN8afCj432Lb7RMVKi9PbQnnW7ewFFaV3oAH`, and lists `MemoSq4g…` and `Memo1Uhk…` as legacy | rehearsal memo `3tt3wJux…bFAK4` read 2026-12-04; fixture test/fixtures/proof |
| `@vercel/schedules` | 0.0.3 | installed for types only; jobs use path targets (D-010) | installed types, 2026-12-03 |
| Yahoo chart API (reference prices, unofficial) | — | `GET https://query1.finance.yahoo.com/v8/finance/chart/{SYM}?interval=1d&range=1y` with a browser User-Agent → `chart.result[0].timestamp[]` (session open time, UTC) and `indicators.quote[0].open/close[]` | called 2026-12-03 (E-001). Stooq refused bots (JS challenge) |
| Jupiter swap quote (Metis v1, keyless) | — (HTTP) | `GET https://api.jup.ag/swap/v1/quote?inputMint={USDC}&outputMint={xStock mint}&amount={usd×1e6}&slippageBps=50` → `inAmount`, `outAmount` (raw strings). USDC has 6 decimals, xStocks 8. Keyless limit 0.5 RPS on a 60 s sliding window, 429 when exceeded, `x-ratelimit-*` headers; quotes spaced 2.1 s. `priceImpactPct` has no documented unit, so it is unused. `lite-api.jup.ag` is being retired; v1 is superseded by v2 (D-013). Terms: credit "Quotes powered by Jupiter (Metis)"; only our computed `costBps` is stored or shown, never the raw quote | called 2026-12-04, fixtures test/fixtures/jupiter (TSLAx $1k/$10k/$100k: +33/+37/+112 bps over the pool price) |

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
- From the developer's network, Vercel's edge addresses 76.76.21.21 (api.vercel.com, upstash.com) and 216.198.79.x (offbell.vercel.app) timed out on 2026-12-04 while vercel.com, GitHub and CoinGecko answered; the Vercel CLI hung silently. A VPN fixed it. If `vercel` commands hang, test `curl https://api.vercel.com/` first.
- Tailwind generates its `display: table` utility for any class named `table`, so a grid with that class shrinks to its content. The weekend table's class is `wtable` (fixed 2026-12-04; the homepage table was affected too).
- Next 16.3+ instant navigations: a page that awaits `params` outside `<Suspense>` logs "URL data during prerendering". The weekend page keeps only the nav in the shell and streams the weekend behind a placeholder. Because of that, an unknown weekend returns HTTP 200 with the not-found page, `noindex` and a "Not found" title (a soft 404). On Vercel it stays 200 on every request; `next start` locally serves 404 from the second request.
- A metadata image route (`opengraph-image`, `twitter-image`) in a dynamic segment does not inherit the layout's `generateStaticParams`; export it from the image file too, or the image renders on every request.
- A page whose `generateMetadata` sets `openGraph` replaces the parent's whole `openGraph`, so the root `opengraph-image` no longer reaches it and the page ships with no `og:image` (found on the stock pages, 2026-12-04). Give the segment its own image file. Unknown `/stock/{slug}` values get the same soft 404 as unknown weekends.
- `ui-audit.mjs` exempts a link from the tap-target rule only when it is `display: inline` and its parent element has more text than it does. A link wrapped in its own `<span>` (or `<b>`, or `<small>`) is measured as a standalone target, so keep in-sentence links direct children of the sentence (found on the homepage corrections, 2026-12-04).
- The stock page's pool depth is a `'use cache'` read with `cacheLife('minutes')`, so the five stock pages prerender with a 1-minute revalidate (build output `1m 1h`), not the hour the weekend pages keep.
- Jupiter's keyless tier allows one quote per ~2 s. The capture takes 15 quotes (five stocks × three sizes) spaced 2.1 s, about 32 s, so the capture route's `maxDuration` is 300. A failed quote leaves that size's cost null; it never fails the reading.
- Tradable-size costs can be negative. Jupiter routes across every pool, while the reference is the deepest pool's last price, so a small buy can fill below it. Live run 2026-12-04 ~01:15 UTC (after US hours, Thursday): $1k SPY −34.1, NVDA −17.6, QQQ −7.4, TSLA +26.0, AAPL +14.2 bps; $100k all positive (+31 to +235). The plate says "against" the pool price, not "over".
- GeckoTerminal's free tier rate-limits at about 30 calls/minute and answers 429; back off and retry (hit during E-001). In a browser, check whether the 429 carries CORS headers before calling it a CORS bug.
- Yahoo daily bars are stamped at the session open (13:30 or 14:30 UTC depending on US daylight saving), while GeckoTerminal hourly candles start on the hour. Align with `floor(open / 3600) * 3600 − 3600` for the last full hour before the open; matching exact timestamps returns zero rows (E-001, first run).
- xStocks trade through US holidays and weekends with real volume: TSLAx did $637k in the 4-hour Sunday bucket starting 2026-11-29 16:00 UTC. Thin names (AAPLx) go hours with little volume, so every reading needs its last-trade age.
- The pre-open hour overlaps US pre-market trading, so it looks far more accurate than the Sunday reading (E-001 variant A vs B). Don't quote variant A numbers as the product's accuracy.
- Pool OHLCV returns at most a 6-month range per call (reference, 2026-12-03): that's why one `ohlcv/day?limit=1000` call returned 183 candles. Page back with `before_timestamp` = oldest timestamp − 1; Analyst reaches back to Sept 2021, limited by when the pool was first tracked.
- Trades in a range come newest first and one busy Sunday hour has more than 300 tiny trades (TSLAx 21:18–21:59 filled a 300-trade page), so ask for `per_page=10` to get the last trade.
- The candle close and the last trade's price agree to the cent (TSLAx 29 Nov: $403.767 vs $403.767), so the reading cites a real Solana transaction hash.
- Coingecko wallet balances return only the top 50 holdings by value (kit KIT.md); not needed for Offbell, noted for any wallet feature.

- Vercel CLI uploads the local folder and ignores .gitignore: `.vercelignore` keeps `.env*`, `internal/` and tool folders out (2026-12-03).
- Vercel Hobby keeps runtime logs only about 30 minutes: `vercel logs --since 1h` fails with 400; omit `--since` (2026-12-03).
- `vercel link` writes a `VERCEL_OIDC_TOKEN` into `.env.local` (gitignored by `.env*`).
- `vercel env pull` (and `vercel blob create-store`) **overwrite `.env.local`** and never pull back Secret-type values. Keep `DEVNET_SIGNER_SEED` and `CRON_SECRET` in `.env`, not `.env.local` (2026-12-03).
- The devnet RPC faucet is closed: `requestAirdrop` answers 410 "Request test SOL at https://faucet.solana.com" (2026-12-03). Funding the signer needs a person at that page.
- Vercel Schedules on Hobby: jitter is always 15 minutes, at most one run per 15 minutes per schedule, 5,000 runs per billing period. Path targets get `Authorization: Bearer $CRON_SECRET` and `ce-vssscheduledat`; they're never retried (docs, 2026-12-03).
- `server-only` throws when imported outside a React Server build, so `vitest.config.mts` aliases it to its empty module.
- Vercel Blob's Hobby tier allows 10,000 simple operations (reads) a month; past it the store answers 403 to `get` for 30 days while `list` still works. Reading one document per weekend on every uncached render used it up in a day (2026-12-04, D-014). Read everything in one or two requests.
- `vercel ls` prints its table on **stderr**, and under Claude Code its first line is a hint, not the header: match the first row containing `vercel.app` (`vercel ls offbell 2>&1 | grep -m1 vercel.app`), never a fixed line number (2026-12-04).
- next/font's automatic fallback (`adjustFontFallback`) is tuned for regular text only. With Instrument Sans' bold and condensed styles it reflowed the page on swap (CLS 0.31 on tablet), so the app sets `adjustFontFallback: false` and its own `InstrumentFallback` faces in `globals.css`, measured per weight and width (2026-12-04).
- `ch` is the width of the current font's 0: Instrument Sans' is 0.666 em, the Arial fallback's 0.562 em. A `max-width` in `ch` changes when the font swaps, so widths are in `em` (2026-12-04).
- `renderToString` puts `<!-- -->` between interpolated text nodes; strip them before asserting on visible text (test/instrument.test.tsx).
- Yahoo's daily bars can show real, extreme gaps: NVDA closed at $125.53 on Fri 20 Nov 2026 and opened at $167.04 on Mon 23 Nov; NVDAx onchain agrees (≈$125.60 at Friday's close, $168 in the hour of Monday's open). Cross-check an outlier against the pool before calling it a data error (E-006).
- Production's `DEVNET_SIGNER_SEED` is a Vercel Secret and can't be read back, so a local rehearsal proves nothing about which key production signs with. `POST /api/jobs/preflight` (bearer) reports production's signer against `PROOF_SIGNER`, its balance, the store and the CoinGecko key, writing nothing. Run it before every Sunday (E-015).
- The rehearsal's devnet memo is skipped unless `REHEARSE_MEMO=1`, and the live suite only runs with `LIVE=1`: `LIVE=1 REHEARSE_MEMO=1 node node_modules/.bin/vitest run test/live/rehearsal.live.test.ts` (2026-12-04).
- SVG text scales with its viewBox: a chart with one fixed viewBox drew its labels at 7.7 px on a 320 px phone. The trace and record charts are drawn once per range in `src/components/chart-widths.ts`, each at its range's narrowest width, and the CSS container queries in `globals.css` show one, so text drawn at 12 never renders under 12 px. Change the widths and the container queries together. Anything else drawn in the SVG (dots, strokes) scales with the drawing, so the record chart sizes its dots relative to a reference width (E-013).
- Measure SVG label sizes as `font-size × (rendered width ÷ viewBox width)` on the drawing that is visible (`display` not `none`). The hidden drawings are still in the DOM, and the audit's `waitForSelector` picks the first of them (2026-12-04).
- SVG `<a>` elements have no `innerText`: the hackathon skill's `ui-audit.mjs` crashed on the record's dot links until its unnamed-control check fell back to `textContent` (patched in the skill, 2026-12-04). The audit also counts every visible SVG link as a tap target, so the record links its dots only on the widest drawing (E-016).
- A class named `.lost` already styles the not-found page (padding, grid, max-width); reusing the name on chart dots stretched them into ovals. Grep globals.css before naming a new class (2026-12-05).
- `container-type: inline-size` on an element that shrinks to its content (a flex column with `align-items: flex-start`) collapses it, so `cqi` sizes inside go tiny: the instrument's miss pair needs `align-self: stretch` on wide screens (2026-12-05).
- Full-page Playwright screenshots resize the viewport, which switches the visible chart drawing and replays its draw animation; an undrawn trace in such a capture is an artefact. Check `getAnimations()` or a viewport screenshot (2026-12-05).
- The dev server's CSS hot reload can miss an edit to `globals.css`; if a rule isn't in the served CSS, restart `next dev` (2026-12-04).

## Environment
| Var | Purpose | Where to get it |
|---|---|---|
| `COINGECKO_API_KEY` | Coingecko pro API (Analyst plan) | Emailed after the access form, https://tally.so/r/4arjxO |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL`, `KV_REST_API_TOKEN`) | weekend store (D-014) | set by connecting the Upstash database to the project; `vercel env pull` brings them to `.env.local` |
| `DEVNET_SIGNER_SEED` | 32-byte hex seed of the devnet memo signer (Secret in Vercel production) | generated locally; never committed |
| `CRON_SECRET` | schedules' bearer token (Secret in Vercel production) | random, ≥16 chars |
| `SOLANA_DEVNET_RPC_URL` | optional devnet RPC override | defaults to `https://api.devnet.solana.com` |

Mainnet is read through CoinGecko and Jupiter only; no mainnet RPC variable is used (removed from `.env.example` 2026-12-04, with the unused Blob token).
