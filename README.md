# Offbell

**Solana's weekend price for US stocks, and how far it has missed Monday's open.**

[![ci](https://github.com/emmanuelist/offbell/actions/workflows/ci.yml/badge.svg)](https://github.com/emmanuelist/offbell/actions/workflows/ci.yml)

[Live app](https://offbell.vercel.app) · [Method](https://offbell.vercel.app/method) · [Public feed](https://offbell.vercel.app/weekends.json) · [Verify it yourself](#verify-without-trusting-this-readme) · [Run it](#run-it)

![The Offbell homepage: the record's verdict under the headline, and the weekend to 30 Nov 2026 on the instrument: Friday's close, Sunday's reading on Solana, Monday's open, and Sunday's miss beside Friday's](docs/images/home-desktop.png)

The US stock market closes at 4 pm New York on Friday and opens again at 9:30 on Monday. Tokenised
versions of five US stocks and ETFs (xStocks: TSLA, NVDA, QQQ, SPY, AAPL) trade on Solana all
weekend, so there is a price on Sunday night. The question is how far that price ends up from
Monday's open. A chart of weekend trading can't answer that, because it can be reread after the
fact. Offbell reads each stock once, at Sunday 22:00 UTC, from one named pool. It fingerprints the
reading on Solana devnet before the market opens, then grades it against the official open and
keeps every result, refused weekends included.

The record is measured, not promised. Across 181 graded weekends (14 Jul 2025 to 30 Nov 2026),
Sunday's price was nearer Monday's open than Friday's close on 88 of them (49%). The site shows
how far each Sunday price missed, with its sample size and dates. It does not forecast anything.

Built for the Long Tail hackathon (CoinGecko API × Superteam), Analytics, Data & Media track.

## Proof: nothing here is a mockup

Everything below is live now, and every value on it comes from CoinGecko, Jupiter, Solana, or Yahoo
Finance's daily bars for Friday's close and Monday's open. There is no sample data and no demo mode.

| What | Where |
|---|---|
| The latest weekend on the instrument, all five stocks, and the record of 181 graded weekends | [offbell.vercel.app](https://offbell.vercel.app) |
| A permanent page for every stored weekend (65), each with its own link preview | e.g. [/weekend/2026-11-30](https://offbell.vercel.app/weekend/2026-11-30) |
| A page per stock: every weekend, graded or refused, and the pool's depth read live from CoinGecko | e.g. [/stock/aapl](https://offbell.vercel.app/stock/aapl) |
| The method: 13 rules, with a worked example recomputed from the latest graded weekend | [/method](https://offbell.vercel.app/method) |
| Every stored weekend as JSON, with credits and the fingerprint recipe, CORS open | [/weekends.json](https://offbell.vercel.app/weekends.json) · `/weekend/{monday}/data.json` |
| A real devnet memo of a reading's fingerprint, recomputed independently | [devnet transaction](https://explorer.solana.com/tx/65nzYy9TExYCJimhLCZRakAWBS86XW1sgDFTLpXiuxTpKqT1xzxHcLqzvWHjp8DTGo1iKhhCWHKHsQrxrBDktyP4?cluster=devnet) (rehearsal, raw response saved in [docs/evidence](docs/evidence/E-005-devnet-memo-tx.json)) |
| Lint, typecheck, tests, build and a secrets scan of the whole history, on every push | [CI](https://github.com/emmanuelist/offbell/actions/workflows/ci.yml) |

<p>
  <img src="docs/images/home-phone.png" width="260" alt="The homepage on a phone">
  <img src="docs/images/stock-aapl.png" width="560" alt="The AAPL page: Sunday nearer than Friday on 25 of 58 graded weekends, every weekend charted">
</p>

### Verify without trusting this README

No wallet, no keys. Each check reads public data.

**1. Sunday's price is CoinGecko's candle, unchanged.** Offbell's TSLA reading for the weekend of
30 Nov, then the same hour from GeckoTerminal, CoinGecko's public onchain API:

```bash
curl -s https://offbell.vercel.app/weekend/2026-11-30/data.json \
  | jq '.weekend.readings[] | select(.ticker=="TSLA") | .price'
curl -s "https://api.geckoterminal.com/api/v2/networks/solana/pools/8aDaBQkTrS6HVMjyc6EZebgdiaXhLYGriDWKWWp1NpFF/ohlcv/hour?aggregate=1&currency=usd&limit=1&before_timestamp=1795989599" \
  | jq '.data.attributes.ohlcv_list[0][4]'
# both print 403.7671274228333
```

**2. The fingerprint recomputes without Offbell's code.** An 11-line script hashes the public JSON
and compares it with the stored fingerprint:

```bash
node scripts/recompute-fingerprint.mjs https://offbell.vercel.app/weekend/2026-11-30/data.json
# 2026-11-30 MATCH b0156505b96bf9bf
```

**3. The feed holds every weekend.**

```bash
curl -s https://offbell.vercel.app/weekends.json | jq '{count, first, last}'
# { "count": 65, "first": "2025-07-14", "last": "2026-11-30" }
```

**4. The tests run from a clean clone with no configuration.**

```bash
git clone https://github.com/emmanuelist/offbell && cd offbell
npm ci
npm test        # 116 tests on captured real responses, no keys
```

## How the CoinGecko API is used

CoinGecko is where every Solana price comes from. Offbell calls the pro API server-side (the key
never reaches the browser), retries 429s with backoff, and keeps the captured responses its tests
run on in [test/fixtures/coingecko](test/fixtures/coingecko).

| Endpoint | What Offbell does with it |
|---|---|
| `GET /onchain/networks/solana/pools/{pool}/ohlcv/hour` | **The Sunday reading:** the close of the newest hourly candle with at least $200 of trades among those opening in the 8 hours before 22:00 UTC. With no such candle, the reading is refused as stale. Also draws the hour-by-hour weekend trace and rebuilds past weekends. |
| `GET /onchain/networks/solana/pools/{pool}/trades/range` | The last trade before the reading: its time goes on the provenance plate, linked to the transaction on Solscan. |
| `GET /onchain/networks/solana/pools/{pool}` | Pool depth (`reserve_in_usd`) and 24-hour volume. At capture, a pool under $100,000 deep is refused as thin; the stock pages show depth now beside depth when read. |

"Data by CoinGecko API" appears in the footer of every page that shows the data, and in every JSON response. Offbell's
own figures (misses, bands, closer counts, refusals) are labelled as Offbell's.

## How Solana is used

- **The market itself.** Each stock is read from its deepest USDC pool on Solana mainnet, all Raydium CLMM:

  | Stock | Pool |
  |---|---|
  | TSLAx / USDC | `8aDaBQkTrS6HVMjyc6EZebgdiaXhLYGriDWKWWp1NpFF` |
  | NVDAx / USDC | `49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6` |
  | SPYx / USDC | `6truu3rZuiB9rKQg4VYC3Dt3QwV7DgwGqXrYUcrvnDDE` |
  | QQQx / USDC | `GMjGLWzvK75LPetrgAmdeXnvxc4fUuQPwJxeQqTDU1aG` |
  | AAPLx / USDC | `CKwJZwm7oj3nu4653N1EpDrqXbXAYXoPFiPeEnLouF8y` |

- **Tradable size.** At capture, Jupiter quotes buying $1,000, $10,000 and $100,000 of each stock
  with USDC (mainnet, read-only). Offbell stores only the cost against the pool price, in basis
  points, inside the fingerprinted reading.
- **Published before the open.** Each live Sunday capture is hashed (SHA-256 over canonical JSON)
  and written to Solana devnet as the memo `offbell:v1:{monday}:{fingerprint}`, signed by
  `H1B8unYdAiE4umhQzWJ4uR5gB3j6xGBauiE1D375DBs`. On the weekend page, a proof check reads that memo
  straight from the public devnet RPC and recomputes the fingerprint in the browser. It runs four
  checks: the weekend, the fingerprint, the signer, and whether the memo landed before Monday's open.
  A tamper button shows a one-cent change failing. The check appears on weekends that have a memo,
  so in production it starts with the first live capture on 6 Dec 2026. Until then it is shown
  working on a rehearsal memo (the devnet transaction linked above), and in `test/verify.test.ts`.

Offbell never sends a mainnet transaction and never asks for a wallet.

## How it works

```text
Sun 22:05 UTC  capture job ─┬─ CoinGecko: candles, last trade, pool depth
                            ├─ Yahoo: Friday's close
                            └─ Jupiter: $1k / $10k / $100k quotes
                               → reading (taken or refused) → SHA-256 → devnet memo → Redis
Mon from 15:00 UTC  grade job ─ Monday's 9:30 New York open → miss, band, closer → Redis
Pages and feed  read every weekend in two store commands, cached until a job writes
```

The jobs run on Vercel Schedules behind a bearer token. The store is Upstash Redis, one JSON
document per weekend. The shapes and the source of every field are in
[DATA_CONTRACTS.md](DATA_CONTRACTS.md), and `src/lib/contract.ts` checks the public feed against them.

Where to look: [`reading.ts`](src/lib/reading.ts) (the reading and refusal rule),
[`jobs.ts`](src/lib/jobs.ts) (capture, grade, backfill), [`coingecko.ts`](src/lib/coingecko.ts),
[`jupiter.ts`](src/lib/jupiter.ts), [`proof.ts`](src/lib/proof.ts) (the devnet memo),
[`verify.ts`](src/lib/verify.ts) (the in-browser proof check).

## Run it

Node 26. The tests need nothing (see check 4 above). To run the full app:

```bash
cp .env.example .env    # fill it in; each variable is explained in the file
npm run dev
# fill an empty store with past weekends (Mondays, at most 26 per call)
curl -X POST -H "Authorization: Bearer $CRON_SECRET" \
  "http://localhost:3000/api/jobs/backfill?from=2026-06-01&to=2026-11-30"
```

It needs a CoinGecko pro API key on the Analyst plan or above (the jobs read trades by time range),
an Upstash Redis database, and a `CRON_SECRET`. Without a store the page says the store couldn't be
read. It never falls back to sample data.

## Limits

- **The history is recomputed.** As of 4 Dec 2026, all 65 stored weekends were worked out after
  the fact from CoinGecko candles, with the same rule. Nothing was published before those opens.
  The first live capture, fingerprinted before the open, is scheduled for Sunday 6 Dec 2026, 22:05 UTC.
- **Sunday is not usually closer.** It beat Friday's close on 49% of graded weekends. Samples are
  small: NVDA and QQQ start in May 2026, when their pools were created.
- **One pool, hourly.** Each stock is read from one pool at an hourly close, and one candle can hold
  a single trade. The thin-pool check needs live depth, so recomputed weekends were never checked for it.
- **Reference prices come from an unofficial interface.** Friday closes and Monday opens come from
  Yahoo's chart data, which has no published terms or limits.
- **The proof lives on devnet,** signed by Offbell's own key. It shows when a reading was published,
  for as long as devnet keeps it. Devnet can be reset.
- **Quotes are a moment.** Jupiter's v1 quote interface is no longer maintained, and a quote is not a fill.
- **Friday close to Monday open only.** Weekends with a market holiday on the Friday or the Monday are
  skipped, and overnight sessions aren't read.
- No security audit. Unknown weekend and stock URLs show the not-found page with status 200.

## Credits

Data by [CoinGecko API](https://www.coingecko.com/en/api). Friday closes and Monday opens: Yahoo
Finance chart data. Quotes powered by [Jupiter (Metis)](https://jup.ag). Readings, misses, bands,
counts, buying costs and refusals are Offbell's own measurement.
