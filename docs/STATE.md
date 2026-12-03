# State
_Last verified: 2026-12-04 00:45 UTC at 2473445 (this handoff commit follows it)_

**Thesis:** Solana's weekend price for US stocks, and how far it has missed Monday's open.
**Milestone:** M1 · Walking skeleton (checkpoint 2026-12-08 13:11 UTC) · **Deadline:** 2026-12-15 23:59 UTC (internal submit 2026-12-14 23:59 UTC)
**Next action:** link preview from real data (PLAN, M2–M5 list): render /opengraph-image from the latest weekend's reading and miss, so the first thing a judge sees in a shared link is the claim on real numbers
**Blocked on:** nothing. The last two M1 items wait on the clock: Sun 6 Dec 22:05 UTC capture, Mon 7 Dec 15:00 UTC grade

## Works (verified this session)
| Capability | Verified by | Evidence |
|---|---|---|
| Homepage on real data in production: D-006 instrument for the weekend of 30 Nov, provenance plate, all five stocks, corrections, method, record of 181 graded weekends (14 Jul 2025 → 30 Nov 2026), CoinGecko attribution | live HTML + ui-audit (52 PASS, 0 FAIL), 2026-12-04 | E-006 |
| Backfill job `POST /api/jobs/backfill` (bearer, ≤26 weekends/call, holidays skipped, live docs kept); 65 weekends in the store | local run into the production store; record renders from it | E-006 |
| Instrument states server-render correctly: graded, taken-not-graded (Sunday night), refused | `test/instrument.test.tsx` on real fixture readings | 9555646 |
| No reflow on font swap: CLS ≤ 0.0033 at 320–1440 with fonts delayed 1.5 s (was 0.31 on tablet) | cold-load measurement on a production build | E-006 |
| Offbell's own mark (D-011): icon.svg, favicon.ico, apple-icon in production; logo in the nav and on the 404 page | curl of the three icon URLs + head links, 2026-12-04 | f418b87 |
| Gate: lint (0 warnings), typecheck, 42 tests, build; gitleaks clean on every commit | `npm run gate`, 2026-12-04 | 2473445 |
| Sunday capture and Monday grade jobs deployed and scheduled behind CRON_SECRET (verified 2026-12-03, unchanged since) | E-004 | E-004 |
| Devnet memo of a stored reading's fingerprint matches an independent recompute (2026-12-03) | E-005 | E-005 |

## Deployed
| What | Network or environment | Address / URL | Last checked |
|---|---|---|---|
| Source (private) | GitHub | https://github.com/emmanuelist/offbell | 2026-12-04 |
| App + job routes | Vercel production (pushes to main deploy) | https://offbell.vercel.app · `/api/jobs/{capture,grade,backfill}` (POST, bearer) · deployment dpl_AKBFAityeCoDPNmy1gzXWM2pB9En | 2026-12-04 |
| Schedules | Vercel production | `sunday-capture`, `monday-grade` (D-010) | 2026-12-03 |
| Weekend store | Vercel Blob, private | `offbell-weekends`, 65 documents under `weekends/` | 2026-12-04 |
| Memo signer | Solana devnet | `H1B8unYdAiE4umhQzWJ4uR5gB3j6xGBauiE1D375DBs` (5 devnet SOL, faucet) | 2026-12-03 |

## Broken or unverified
- The jobs have never run on a real Sunday; first scheduled run Sun 6 Dec 22:05 UTC (+ up to 15 min jitter). Every weekend on the page is recomputed until then, and labelled so
- The link preview image is still the starter layout, and its light text sits on the light casing grey since the theme colour changed, so it is unreadable from the code (next action)
- Audit WARNs: trace labels render at 9.6 px on phones (M3 item); the instrument appears ~2.8–3.0 s after navigation on a cold, unthrottled load
- Reference prices come from Yahoo's unofficial chart API: terms and rate limits unverified
- Nigeria eligibility under CoinGecko's regional rules: unverified (user to ask in Telegram)
- Not yet opened on a real phone over cellular (user)

## Claims
- C-1 the thesis: verified 2026-12-04 (E-006), on recomputed history; re-check once live captures exist

## Open questions
- Repo goes public around 13–14 Dec, before submitting (D-005)
