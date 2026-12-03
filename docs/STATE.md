# State
_Last verified: 2026-12-03 14:25 UTC at the foundation commit_

**Thesis:** Solana's weekend price for US stocks, and how far it has missed Monday's open.
**Milestone:** M0 · Rigged (checkpoint 2026-12-04 19:47 UTC) · **Deadline:** 2026-12-15 23:59 UTC (internal submit 2026-12-14 23:59 UTC)
**Next action:** design direction: capture references into internal/design/bar/, three concepts from the product's world, choose by screenshot (M0, due 2026-12-04 19:47 UTC)
**Blocked on:** nothing (Coingecko Analyst key verified 2026-12-03)

## Works (verified this session)
| Capability | Verified by | Evidence |
|---|---|---|
| Starter app builds, serves, and passes the first-screen audit with no FAIL lines (one WARN: default typeface) | start.sh self-test, 2026-12-03 | internal/design/audit/rig/ (gitignored) |
| Weekend spike reproduces from `scripts/spike/` | re-ran both variants from cached candles | E-001 |
| Production deploy: 200, thesis in HTML, preview image, audit no FAIL | curl + ui-audit.mjs + vercel logs, 2026-12-03 | E-003 |
| Gate: lint, typecheck, test, build | `npm run gate` locally and in CI, 2026-12-03 | E-002 |

## Deployed
| What | Network or environment | Address / URL | Last checked |
|---|---|---|---|
| Source (private) | GitHub | https://github.com/emmanuelist/offbell | 2026-12-03 |
| Hello-world | Vercel production (project `offbell`, git-connected: pushes to main deploy) | https://offbell.vercel.app | 2026-12-03 (E-003) |

## Broken or unverified
- The page still shows the starter's placeholder signature component (`readLastState()` returns null, "not wired to a source yet")
- Typeface is the system default (audit WARN); design direction not chosen yet
- Reference prices come from Yahoo's unofficial chart API: terms and rate limits unverified
- Nigeria eligibility under Coingecko's regional rules: unverified (user to ask in Telegram)

## Claims not yet verified
- C-1 the thesis: needs the live page showing a weekend price and the measured miss from real data

## Open questions
- Repo goes public around 13–14 Dec, before submitting (D-005)
- Solana integration beyond reads: devnet Blink card, devnet memo of each Sunday reading, or depth via Jupiter quotes? Decide by M1 (user + Claude)
