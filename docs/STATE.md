# State
_Last verified: 2026-12-03 23:15 UTC at the commit after d470c60_

**Thesis:** Solana's weekend price for US stocks, and how far it has missed Monday's open.
**Milestone:** M1 · Walking skeleton (checkpoint 2026-12-08 13:11 UTC) · **Deadline:** 2026-12-15 23:59 UTC (internal submit 2026-12-14 23:59 UTC)
**Next action:** user funds the devnet signer at https://faucet.solana.com, then send the first real memo (`REHEARSE_MEMO=1 npm run test:live`, writes under `rehearsal/` only). Then the homepage on real data (M1). Both before Sun 6 Dec 22:00 UTC
**Blocked on:** devnet SOL for signer `H1B8unYdAiE4umhQzWJ4uR5gB3j6xGBauiE1D375DBs` (the RPC faucet is closed; the web faucet needs a person)

## Works (verified this session)
| Capability | Verified by | Evidence |
|---|---|---|
| Sunday capture and Monday grade jobs deployed, scheduled, behind CRON_SECRET; time guards hold | curl + `vercel schedules list`, 2026-12-03 | E-004 |
| Live readings for all five tickers from CoinGecko pool, OHLCV and trades-in-range, with last-trade tx hash and depth | `npm run test:live` (weekend of 30 Nov), 2026-12-03 | E-004 |
| Private Blob store `offbell-weekends`: write and read-back of a real reading | live rehearsal test, 2026-12-03 | E-004 |
| Reading rule, maths, fingerprint, job idempotency: 26 unit tests on captured responses | `npm test`, CI 47213713826 | E-004 |
| Production homepage 200 | curl, 2026-12-03 | E-004 |
| Gate: lint, typecheck, test, build (+ gitleaks in CI) | `npm run gate` locally and CI on d470c60 | E-004 |

## Deployed
| What | Network or environment | Address / URL | Last checked |
|---|---|---|---|
| Source (private) | GitHub | https://github.com/emmanuelist/offbell | 2026-12-03 |
| App + job routes | Vercel production (git-connected: pushes to main deploy) | https://offbell.vercel.app · `/api/jobs/capture`, `/api/jobs/grade` (POST, bearer) | 2026-12-03 (E-004) |
| Schedules | Vercel production | `sunday-capture`, `monday-grade` (D-010) | 2026-12-03 |
| Weekend store | Vercel Blob, private | `offbell-weekends` (store_ZOTKq4GW74pkkmgo) | 2026-12-03 |
| Memo signer | Solana devnet | `H1B8unYdAiE4umhQzWJ4uR5gB3j6xGBauiE1D375DBs` (balance 0) | 2026-12-03 |

## Broken or unverified
- No devnet memo sent yet: signer unfunded. If still unfunded on Sunday, the reading is stored but the job reports `stored-without-proof`
- The jobs have never run on a real Sunday; first scheduled run Sun 6 Dec 22:05 UTC (+ up to 15 min jitter)
- The page still shows the starter placeholder; nothing reads the Blob store yet (homepage, record, backfill are open M1 items)
- Reference prices come from Yahoo's unofficial chart API: terms and rate limits unverified
- Nigeria eligibility under Coingecko's regional rules: unverified (user to ask in Telegram)

## Claims not yet verified
- C-1 the thesis: needs the live page showing a weekend price and the measured miss from real data

## Open questions
- Repo goes public around 13–14 Dec, before submitting (D-005)
