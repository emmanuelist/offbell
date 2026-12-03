# Plan
Build window: 2026-12-01 00:00 UTC → 2026-12-15 23:59 UTC
Started: 2026-12-03 14:00 UTC
Deadline source: https://superteam.fun/earn/hackathon/long-tail (track listing: "submit … by 15 Dec, 23:59 UTC"). Buffer: 10% of the window, at most 24 hours → submit by 2026-12-14 23:59 UTC. Freeze: the later of 80% of the window and 48 hours before the deadline → 2026-12-13 23:59 UTC.

| # | Milestone | When | Exit criteria (a stranger could check these) | Due | Status |
|---|---|---|---|---|---|
| M0 | Rigged | 10% | D-001 recorded; riskiest dependency spiked with evidence (E-001); hello-world deployed to production on Vercel; design direction locked before UI code: references captured into `internal/design/bar/`, three concepts from the product's world, one chosen by screenshot | 2026-12-04 19:47 UTC | in progress |
| M1 | Walking skeleton | 40% | The deployed page shows a live weekend reading for ≥4 tickers from real Coingecko pool data, with last-trade age and depth; the track-record table renders from real history; the signature component renders real data, chosen from three variants | 2026-12-08 13:11 UTC | |
| M2 | Core claim | 65% | The thesis end to end: Sunday reading → Monday open → measured miss, per ticker, with n and date range; the refusal (stale or thin pool) shown live; Solana integration beyond reads (depth/price impact; devnet Blink or memo, D-pending) | 2026-12-11 15:41 UTC | |
| M3 | UI pass | 75% | `impeccable critique` and `polish` findings fixed; motion pass done; `ui-audit.mjs` shows no FAIL lines on the deployed app; first screen scores 3 on benchmark's first-screen dimension | 2026-12-12 21:29 UTC | |
| M4 | Proof surface | freeze | README proof section (How Coingecko API is used, How Solana is used, 2–4 screenshots, `.env.example`); every claim has a verified row; video recorded with a real Sunday reading from 13–14 Dec; benchmark run | 2026-12-13 23:59 UTC | |
| M5 | Submitted | deadline − buffer | Earn form submitted with the verbatim thesis; preflight passed from a phone on cellular | 2026-12-14 23:59 UTC | |

## Work items (sprint profile)
### M0 · Rigged
- [x] D-001 build choice recorded — done when docs/DECISIONS.md has it (2026-12-03)
- [x] Riskiest dependency spiked — done when E-001 holds the weekend-gap results and the command to re-run them (2026-12-03)
- [ ] GitHub repo created (visibility: user's call) and CI green on the first push — done when the CI run link is in EVIDENCE
- [ ] Hello-world deployed to Vercel production — done when the production URL loads on a phone and `ui-audit.mjs` on it shows no FAIL lines
- [ ] `.env.example` with `COINGECKO_API_KEY=` and the gitignore exception — done when `git ls-files .env.example` lists it
- [ ] Design direction: references in `internal/design/bar/`, three concepts, one chosen by screenshot — done when a DECISIONS entry links the screenshots
- [ ] Analyst API key received — done when one pro-api call returns 200 (status code only recorded in CONTEXT). Owner: the user. Chase on 2026-12-05 if not arrived.
- [ ] Nigeria eligibility asked in the builders Telegram — done when the answer is recorded in DECISIONS. Owner: the user.

### M1 · Walking skeleton
- [ ] (placeholder: detailed items written when M0 closes)

### M2–M5
- [ ] (placeholders)

## Cut list
- Holidays and overnight sessions: v1 covers Fri close → Mon open only — D-002
