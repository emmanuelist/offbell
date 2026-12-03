# State
_Last verified: 2026-12-03 14:25 UTC at the foundation commit_

**Thesis:** Solana's weekend price for US stocks, and how far it has missed Monday's open.
**Milestone:** M0 · Rigged (checkpoint 2026-12-04 19:47 UTC) · **Deadline:** 2026-12-15 23:59 UTC (internal submit 2026-12-14 23:59 UTC)
**Next action:** create the GitHub repo (visibility is the user's call), push, get CI green, then deploy the hello-world to Vercel production (M0 work items in docs/PLAN.md)
**Blocked on:** Coingecko Analyst key (form submitted 2026-12-03, email not yet received; the free GeckoTerminal API covers M0–M1 meanwhile)

## Works (verified this session)
| Capability | Verified by | Evidence |
|---|---|---|
| Starter app builds, serves, and passes the first-screen audit with no FAIL lines (one WARN: default typeface) | start.sh self-test, 2026-12-03 | internal/design/audit/rig/ (gitignored) |
| Weekend spike reproduces from `scripts/spike/` | re-ran both variants from cached candles | E-001 |
| Gate: lint, typecheck, test, build | `npm run gate`, 2026-12-03 | this commit |

## Deployed
| What | Network or environment | Address / URL | Last checked |
|---|---|---|---|
| nothing yet | — | — | — |

## Broken or unverified
- The page still shows the starter's placeholder signature component (`readLastState()` returns null, "not wired to a source yet")
- Typeface is the system default (audit WARN); design direction not chosen yet
- Reference prices come from Yahoo's unofficial chart API: terms and rate limits unverified
- Nigeria eligibility under Coingecko's regional rules: unverified (user to ask in Telegram)

## Claims not yet verified
- C-1 the thesis: needs the live page showing a weekend price and the measured miss from real data

## Open questions
- Repo visibility: public now or private until submission? (user)
- Solana integration beyond reads: devnet Blink card, devnet memo of each Sunday reading, or depth via Jupiter quotes? Decide by M1 (user + Claude)
