# Offbell

**Solana's weekend price for US stocks, and how far it has missed Monday's open.**

[![ci](https://github.com/emmanuelist/offbell/actions/workflows/ci.yml/badge.svg)](https://github.com/emmanuelist/offbell/actions/workflows/ci.yml)

[Live app](https://offbell.vercel.app) · [Demo video (2:23)](https://youtu.be/1Iho-q6y5-M) · [Method](https://offbell.vercel.app/method) · [Public feed](https://offbell.vercel.app/weekends.json) · [Verify it yourself](#verify-without-trusting-this-readme) · [Run it](#run-it)

[![Demo video, 2:23: on 7 Dec 2026 TSLA's Sunday price missed Monday's open by 1,192 bps and Friday's close by 1,080](docs/images/video-thumbnail.png)](https://youtu.be/1Iho-q6y5-M)

![The Offbell homepage on 7 Dec 2026: the record's verdict under the headline, and the first live weekend on the instrument. TSLA closed at $410.65 on Friday, read +1.01% on Solana on Sunday, and opened −9.75% on Monday: Sunday missed by 1,192 bps, Friday by 1,080](docs/images/home-desktop.png)

The US stock market closes at 4 pm New York on Friday and opens again at 9:30 on Monday. Tokenised
versions of five US stocks and ETFs (xStocks: TSLA, NVDA, QQQ, SPY, AAPL) trade on Solana all
weekend, so there is a price on Sunday night. The question is how far that price ends up from
Monday's open. A chart of weekend trading can't answer that, because it can be reread after the
fact. Offbell reads each stock once, at Sunday 22:00 UTC, from one named pool. It fingerprints the
reading on Solana devnet before the market opens, then grades it against the official open and
keeps every result, refused weekends included.

The record is measured, not promised. As of 7 Dec 2026, across 186 graded weekends (14 Jul 2025
to 7 Dec 2026), Sunday's price was nearer Monday's open than Friday's close on 89 of them (48%).
A new weekend is added every Monday, so the [live page](https://offbell.vercel.app) carries the
current count. The site shows how far each Sunday price missed, with its sample size and dates.
It does not forecast anything.

Built for the Long Tail hackathon (CoinGecko API × Superteam), Analytics, Data & Media track. It is a
new project: the first commit is 3 Dec 2026, and everything in this repository was written from then on.

## Proof: nothing here is a mockup

Everything below is live now, and every value on it comes from CoinGecko, Jupiter, Solana, or Yahoo
Finance's daily bars for Friday's close and Monday's open. There is no sample data and no demo mode.

| What | Where |
|---|---|
| The latest weekend on the instrument, all five stocks, and the record of every graded weekend | [offbell.vercel.app](https://offbell.vercel.app) |
| A permanent page for every stored weekend, each with its own link preview | e.g. [/weekend/2026-12-07](https://offbell.vercel.app/weekend/2026-12-07), the first captured live |
| A page per stock: every weekend, graded or refused, and the pool's depth read live from CoinGecko | e.g. [/stock/aapl](https://offbell.vercel.app/stock/aapl) |
| The method: 13 rules, with a worked example recomputed from the latest graded weekend | [/method](https://offbell.vercel.app/method) |
| Every stored weekend as JSON, with credits and the fingerprint recipe, CORS open | [/weekends.json](https://offbell.vercel.app/weekends.json) · `/weekend/{monday}/data.json` |
| The weekend to 7 Dec, fingerprinted on Solana devnet at 22:14 UTC on Sunday, before Monday's open | [devnet transaction](https://explorer.solana.com/tx/4QtoCgadwWkwAxnqcVKGYBywHPjxw762Ed8htDYx1kkCfZ11LCrquPQ9a1eoSt4o3uWXGReLm9wFiqgvTi6FNvEY?cluster=devnet) (raw response and the weekend as stored, saved in [docs/evidence](docs/evidence/E-018-memo-tx.json)) |
| Lint, typecheck, tests, build and a secrets scan of the whole history, on every push | [CI](https://github.com/emmanuelist/offbell/actions/workflows/ci.yml) |

<p>
  <img src="docs/images/home-phone.png" width="260" alt="The homepage on a phone">
  <img src="docs/images/stock-aapl.png" width="560" alt="The AAPL page on 7 Dec 2026: Sunday nearer than Friday on 26 of 59 graded weekends, every weekend charted">
</p>

### Verify without trusting this README

No wallet, no keys. Each check reads public data.

All four use the weekend to 7 Dec 2026, the first one captured live.

**1. Sunday's price is CoinGecko's candle, unchanged.** Offbell's TSLA reading, then the same hour
from GeckoTerminal, CoinGecko's public onchain API:

```bash
curl -s https://offbell.vercel.app/weekend/2026-12-07/data.json \
  | jq '.weekend.readings[] | select(.ticker=="TSLA") | .price'
curl -s "https://api.geckoterminal.com/api/v2/networks/solana/pools/8aDaBQkTrS6HVMjyc6EZebgdiaXhLYGriDWKWWp1NpFF/ohlcv/hour?aggregate=1&currency=usd&limit=1&before_timestamp=1796594399" \
  | jq '.data.attributes.ohlcv_list[0][4]'
# both print 414.7912429746557
```

**2. The fingerprint recomputes without Offbell's code.** An 11-line script hashes the public JSON
and compares it with the stored fingerprint:

```bash
node scripts/recompute-fingerprint.mjs https://offbell.vercel.app/weekend/2026-12-07/data.json
# 2026-12-07 MATCH abeadc343f6efb7a
```

**3. That fingerprint was on Solana before Monday's open.** Read the memo straight from the public
devnet RPC:

```bash
curl -s https://api.devnet.solana.com -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"getTransaction","params":["4QtoCgadwWkwAxnqcVKGYBywHPjxw762Ed8htDYx1kkCfZ11LCrquPQ9a1eoSt4o3uWXGReLm9wFiqgvTi6FNvEY",{"encoding":"jsonParsed","maxSupportedTransactionVersion":0}]}' \
  | jq '{at: (.result.blockTime|todate), memo: [.result.transaction.message.instructions[] | select(.program=="spl-memo") | .parsed][0]}'
# { "at": "2026-12-06T22:14:46Z",
#   "memo": "offbell:v1:2026-12-07:abeadc343f6efb7abb665ce5c2e6fd7337e1cf62240eea2a94f1a23fef6ae8fc" }
```

The weekend page runs the same check in your browser, with a button that changes one price by a
cent and shows the check failing.

**4. The tests run from a clean clone with no configuration.**

```bash
git clone https://github.com/emmanuelist/offbell && cd offbell
npm ci
npm test        # tests run on captured real responses, no keys
```

The full feed of every stored weekend is at [/weekends.json](https://offbell.vercel.app/weekends.json).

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
  A tamper button shows a one-cent change failing. The check appears on every weekend captured
  live, starting with the weekend to 7 Dec 2026, where all four checks pass.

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

- **Most of the history is recomputed.** The weekend to 7 Dec 2026 was the first captured live and
  fingerprinted before the open. Every earlier weekend was worked out after the fact from CoinGecko
  candles, with the same rule, and nothing was published before those opens. Each page says which
  kind a weekend is.
- **Sunday is not usually closer.** As of 7 Dec 2026 it beat Friday's close on 48% of graded
  weekends. Samples are small: NVDA and QQQ start in May 2026, when their pools were created.
- **A live refusal hasn't happened yet.** The stale rule refuses readings in the recomputed history,
  and both the stale and the thin rule are tested on captured responses, but as of 7 Dec 2026 no live
  Sunday capture has refused a stock.
- **One pool, hourly.** Each stock is read from one pool at an hourly close, and one candle can hold
  a single trade. The thin-pool check needs live depth, so recomputed weekends were never checked for it.
- **Reference prices come from an unofficial interface.** Friday closes and Monday opens come from
  Yahoo's chart data, which has no published terms or limits.
- **The proof lives on devnet,** signed by Offbell's own key. It shows when a reading was published,
  for as long as devnet keeps it. Devnet can be reset.
- **Quotes are a moment.** Jupiter's v1 quote interface is no longer maintained, and a quote is not a fill.
- **Friday close to Monday open only.** Weekends with a market holiday on the Friday or the Monday are
  skipped, and overnight sessions aren't read.
- No security audit. Unknown stocks and out-of-range dates answer 404; a Monday in range with no
  stored weekend (a market holiday) shows the not-found page with status 200.

## Credits

Data by [CoinGecko API](https://www.coingecko.com/en/api). Friday closes and Monday opens: Yahoo
Finance chart data. Quotes powered by [Jupiter (Metis)](https://jup.ag). Readings, misses, bands,
counts, buying costs and refusals are Offbell's own measurement.
