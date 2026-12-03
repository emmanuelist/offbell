# Evidence
Every public claim, and the proof behind it. Proofs are append-only. Claims are re-checked
against live state before anything is published.

## Claims
| # | Claim (verbatim) | Appears in | Proof | Status | Checked |
|---|---|---|---|---|---|
| C-1 | Solana's weekend price for US stocks, and how far it has missed Monday's open. | src/lib/site.json (h1, title, link preview); later README, repo description, form, video close | — (needs the live page showing both, from real data) | unverified | 2026-12-03 |

## Proofs
| # | Date | Claim | Proof | Commit |
|---|---|---|---|---|
| E-001 | 2026-12-03 | Spike: the onchain xStock price over a weekend carries a measurable but modest signal about Monday's open | `docs/evidence/E-001-weekend-spike.md` (results + method + re-run command) | (this commit) |
| E-002 | 2026-12-03 | CI gate green on the first push: lint (0 warnings), typecheck, test, build, gitleaks over full history | [CI run 47126462659](https://github.com/emmanuelist/offbell/actions/runs/47126462659) (private repo until submission) | d2f6c8d |
| E-003 | 2026-12-03 | Hello-world live on Vercel production: HTTP 200 logged out, thesis in the server-rendered h1, link-preview image 200 (image/png), first-screen audit with no FAIL lines (one WARN: default typeface), 0 runtime errors in the first 30 min | https://offbell.vercel.app · deployment dpl_HYhV7Qgsa47vgmDZq8R2TwzuuAmi · audit screenshots in internal/design/audit/m0-prod/ (gitignored) | db7aaea |
| E-004 | 2026-12-03 | Capture and grade jobs deployed: schedules `sunday-capture` (5,35 22-23 * * 0) and `monday-grade` (0,30 15-16 * * 1) active as path targets; POST without or with a wrong bearer → 401, GET → 405; authorized capture and grade for 2026-12-07 → `too-early`, nothing written. Live run of all five readings for the weekend of 30 Nov from CoinGecko + Yahoo (TSLA $403.77, NVDA $150.25, each with its last trade tx hash), and a write/read-back of one reading in the private Blob store under `rehearsal/` | `vercel schedules list`, curl against https://offbell.vercel.app (deployment offbell-3swnk60ez), `npm run test:live`; CI run 47213713826 green | d470c60 |
| E-005 | 2026-12-03 | First real devnet memo, end to end: live readings for the weekend of 30 Nov stored in private Blob (`rehearsal/2026-11-30.json`), fingerprint `7d0f8900…3c99` written as memo `rehearsal:offbell:v1:2026-11-30:<fingerprint>` by signer H1B8…DBs (fee 5000 lamports, finalized, block time 2026-12-03 22:30:13 UTC). An independent recompute of SHA-256 over the downloaded document equals the stored fingerprint and the memo on chain | [devnet tx](https://explorer.solana.com/tx/65nzYy9TExYCJimhLCZRakAWBS86XW1sgDFTLpXiuxTpKqT1xzxHcLqzvWHjp8DTGo1iKhhCWHKHsQrxrBDktyP4?cluster=devnet) · raw `getTransaction` response in `docs/evidence/E-005-devnet-memo-tx.json` | (this commit) |
