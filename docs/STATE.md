# State
_Last verified: 2026-12-14 16:00 UTC (this commit)_

**Thesis:** Solana's weekend price for US stocks, and how far it has missed Monday's open.
**Milestone:** submitted 2026-12-07 (M4 done; M5 judging) · **Deadline:** 2026-12-15 23:59 UTC · winners 22 Dec
**Next action:** none required: submitted 2026-12-07 (E-019, D-019). The second live weekend (14 Dec) captured and graded unattended (E-020); nothing public needs an edit through judging (counts are dated). Winners announced 22 Dec
**Blocked on:** nothing. Nigeria eligible (user-reported, D-020)

## Works (verified this session)
| Capability | Verified by | Evidence |
|---|---|---|
| Submitted to Superteam Earn (Long Tail, Analytics track): repo public with CI green, demo film 2:23 unlisted on YouTube and in the README, X post with a 57 s cut | gh, oEmbed for the video and the post, link check unauthenticated, 2026-12-07 | E-019 |
| First live weekend, untouched: scheduled capture Sun 6 Dec (all five, with size), devnet memo before the open, scheduled grade Mon 7 Dec 15:08 UTC, shown on first visit; browser proof check passes and a tampered copy fails; independent recompute MATCH; opens match Yahoo | production page, devnet tx, script, 2026-12-07 | E-018 |
| Homepage on real data in production: D-006 instrument for the weekend to 30 Nov, provenance plate, all five stocks, corrections, method, record of 181 graded weekends (14 Jul 2025 → 30 Nov 2026), CoinGecko attribution | live HTML + ui-audit (52 PASS, 0 FAIL), 2026-12-04 | E-006 |
| M3 colour (D-015), motion pass, polish, critique re-run (27/40) and its fixes in production: twin misses on the instrument, amber only for Sunday wins, labels apart on small misses, phone week status, off-scale weekends checked against their pools | ui-audit at 3e9f523 home 0 FAIL 0 WARN; 390/1024/1440 screenshots, 2026-12-05 | E-017 |
| M3 critique P1 + P2 (19 fixes) in production: verdict under the H1, Friday's miss beside Sunday's with the verdict, miss inside the first phone screen, red only for misses, record dots link to weekends (widest drawing), stock links as an index, phone tables show band/reason, skip link + main on every page, new not-found page | ui-audit at 337e60f: home 49/0, weekend 51/0, method 50/0, NVDA 0 FAIL (PASS/FAIL); 375–1440 screenshots, 2026-12-04 | E-016 |
| Backfill job `POST /api/jobs/backfill` (bearer, ≤26 weekends/call, holidays skipped, live docs kept); 65 weekends in the store | rebuilt into Redis 2026-12-04 (3 calls, 65 written, 8 holidays) | E-008 |
| Instrument states server-render correctly: graded, taken-not-graded (Sunday night), refused | `test/instrument.test.tsx` on real fixture readings | 9555646 |
| No reflow on font swap: CLS ≤ 0.0033 at 320–1440 with fonts delayed 1.5 s (was 0.31 on tablet) | cold-load measurement on a production build | E-006 |
| Link preview drawn from the latest weekend (instrument in miniature, attribution), prerendered and revalidated with the `weekends` tag; graded, taken, refused and empty states render | production og:image fetched and inspected; test/share-card.test.tsx, 2026-12-04 | 5acc5a2 |
| Offbell's own mark (D-011): icon.svg, favicon.ico, apple-icon in production; logo in the nav and on the 404 page | curl of the three icon URLs + head links, 2026-12-04 | f418b87 |
| Stock pages `/stock/{tsla,nvda,qqq,spy,aapl}`: closer-than-Friday count with n and range, median Sunday vs Friday miss, chart and table of every weekend incl. refusals, pool with depth read live from CoinGecko, own share card; homepage record links to all five | all five 200 in production, 375/1440 screenshots, ui-audit 0 FAIL on TSLA and AAPL, `test/stock.test.ts`, 2026-12-04 | E-010 |
| Method page `/method`: 13 rules, worked example recomputed from the latest graded weekend, totals from the record; every homepage figure links to its rule; nav Method opens it | production HTML + audit (method 52 PASS 0 FAIL, homepage 0 FAIL), 375/1440 screenshots, `test/method.test.ts`, 2026-12-04 | E-011 |
| Public feed `/weekends.json`: all 65 weekends as stored, credits, fingerprint recipe, CORS open; checked field by field against DATA_CONTRACTS | production feed passes `test/live/feed.live.test.ts`; `test/feed.test.ts`, 2026-12-04 | E-012 |
| Chart labels ≥ 12 px at every width: trace and record drawn at six widths, one shown per container range; 12.0–18.3 px from 320 to 1920 in production, no text-size WARN in the audit (home, weekend, TSLA all 0 FAIL) | production measurement + ui-audit, 2026-12-04 | E-013 |
| README proof section: thesis, live links, proof table, four read-only checks (CoinGecko candle match, fingerprint recompute, feed, tests with no keys), CoinGecko and Solana use, architecture, run steps, limits; `.env.example` matches the code | every check run against production with verbatim output; claims C-2…C-10 verified | E-014 |
| Gate: lint (0 warnings), typecheck, 116 tests, build; gitleaks clean on every commit | `npm run gate`, 2026-12-04 | 337e60f |
| Proof check in the browser on weekends with a memo (four checks, tamper button) and public `/weekend/{monday}/data.json`; fingerprints recompute independently from it | E-009, 2026-12-04; 84 tests | b3601f7 |
| Weekend store on Upstash Redis (D-014): every weekend read in two commands; 65 weekends rebuilt, record identical to E-006; production reads from it; rehearsal write/read-back on the real database | E-008, 2026-12-04 | 10741a9 |
| Weekend pages `/weekend/{monday}`: all 65 stored weekends 200 in production, each with its own share card; summary, pager, instrument, table, how-it-was-recorded block; homepage links in | 65-of-65 production check, ui-audit 53 PASS 0 FAIL, `test/weekend-page.test.ts`, 2026-12-04 | E-007 |
| Tradable size at capture (D-012/D-013): $1k/$10k/$100k Jupiter quotes as bps against the pool price, inside the fingerprinted reading; plate row with "Quotes powered by Jupiter (Metis)"; only costBps stored | `test/size.test.ts`, `test/instrument.test.tsx` on captured quotes; live quotes for all five via `npm run test:live`, 2026-12-04; deployed (6678902 Ready, capture answers 401 unauthenticated) | fa5c71a |
| Sunday readiness: schedules active; capture/grade 401 without bearer, `too-early` with it, scheduler header resolves to 2026-12-07; preflight in production passes (signer = expected H1B8…DBs, 4.999985 devnet SOL, store 65, CoinGecko key); full rehearsal on the deployed commit incl. a finalized devnet memo | production calls + `LIVE=1 REHEARSE_MEMO=1` live suite, 2026-12-04 | E-015 |
| Devnet memo of a stored reading's fingerprint matches an independent recompute (2026-12-03) | E-005 | E-005 |

## Deployed
| What | Network or environment | Address / URL | Last checked |
|---|---|---|---|
| Source (public since 7 Dec, D-019) | GitHub | https://github.com/emmanuelist/offbell · CI green at the typecheck fix (route types generated first) | 2026-12-07 |
| App + job routes | Vercel production (pushes to main deploy) | https://offbell.vercel.app · `/api/jobs/{capture,grade,backfill}` (POST, bearer) · deployment dpl_AKBFAityeCoDPNmy1gzXWM2pB9En | 2026-12-04 |
| Schedules | Vercel production | `sunday-capture`, `monday-grade` (D-010) | 2026-12-03 |
| Weekend store | Upstash Redis via Vercel Marketplace, free (D-014) | resource `offbell` (iad1), 65 weekends under `weekends:`; the old Blob store `offbell-weekends` is paused and unused | 2026-12-04 |
| Memo signer | Solana devnet | `H1B8unYdAiE4umhQzWJ4uR5gB3j6xGBauiE1D375DBs` (5 devnet SOL, faucet) | 2026-12-03 |

## Broken or unverified
- Two live weekends (7 and 14 Dec); the earlier ones are recomputed, and labelled so. Small-buy costs can be negative (NVDA 7 Dec −37 bps at $1k; CONTEXT)
- A refusal has never been seen on a live capture (PLAN M2); state it as a limit
- A Monday in range with no stored weekend (a holiday) still answers 200 with the not-found page (CONTEXT). Unknown stocks and out-of-range dates answer 404 in production since f377976 (curl, 2026-12-07)
- Audit WARNs (timing only): the instrument, and the stock chart, appear ~2.1–3.7 s after navigation on a cold, unthrottled load, largest paint up to 3.7 s; once 5.8 s straight after a deploy (E-011, E-013)
- Reference prices come from Yahoo's unofficial chart API: terms and rate limits unverified
- A real-phone check over cellular was asked of the user before submitting; the result was not reported (unverified)
- The film has no voice credit (user's choice, D-021); the ElevenLabs free tier normally asks for one

## Claims
- C-1 the thesis: verified 2026-12-04 (E-006), on recomputed history; re-check once live captures exist
- C-2…C-10 the README: re-verified 2026-12-07 on the live weekend, worded to stay true through judging (dated counts, no test count)

## Open questions
