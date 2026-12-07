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
| M4 | Proof surface | freeze | README proof section (How Coingecko API is used, How Solana is used, 2–4 screenshots, `.env.example`); every claim has a verified row; video recorded from a real live weekend (D-016: the weekend to 7 Dec once graded and proof-checked; 13–14 Dec as the fallback); benchmark run | 2026-12-13 23:59 UTC | |
| M5 | Submitted | deadline − buffer | Earn form submitted with the verbatim thesis; preflight passed from a phone on cellular | 2026-12-14 23:59 UTC | |

## Work items (sprint profile)
### M0 · Rigged
- [x] D-001 build choice recorded — done when docs/DECISIONS.md has it (2026-12-03)
- [x] Riskiest dependency spiked — done when E-001 holds the weekend-gap results and the command to re-run them (2026-12-03)
- [x] GitHub repo created (private until submission, user's call 2026-12-03) and CI green on the first push — E-002
- [x] Hello-world deployed to Vercel production — https://offbell.vercel.app, audit no FAIL lines (E-003). Still to do: open it once on a real phone on cellular
- [x] `.env.example` with `COINGECKO_API_KEY=` and the gitignore exception — `git ls-files .env.example` lists it (d2f6c8d)
- [x] Design direction: references in `internal/design/bar/`, three concepts, one chosen by screenshot — D-006 (2026-12-03)
- [x] Analyst API key received — pro-api `/ping`, pool OHLCV and `/rwas/list` return 200 (docs/CONTEXT.md, 2026-12-03)
- [x] Nigeria eligibility asked in the builders Telegram — done when the answer is recorded in DECISIONS. Owner: the user. **Eligible, user-reported 2026-12-07 (D-020).**

### M1 · Walking skeleton
- [x] `DATA_CONTRACTS.md`: the reading, the grade and the record as typed shapes, with source endpoint per field — done before any route returns data (2026-12-03, D-009)
- [x] Coingecko data layer (server-only, cached, 429-aware) for pool OHLCV, pool info and trades — done when unit tests pass on captured real responses, including 429 and empty-candle paths
  - 2026-12-03: `src/lib/{coingecko,reading,jobs,yahoo,store,proof}.ts`, 26 unit tests on captured responses (stale, empty, thin, 429, failed sources, failed memo) plus a live run of all five readings for 30 Nov.
  - 2026-12-04: render-time caching (`src/lib/page-data.ts`, `'use cache'` + `weekends` tag revalidated by the jobs); 42 tests (9555646)
- [x] Sunday capture job deployed (reading + provenance stored, durable) — done when the job runs in production before Sun 6 Dec 22:00 UTC and the 6 Dec reading is on the live page with its read time. **Critical: only two Sundays left (6 and 13 Dec)** **Done 2026-12-07 (E-018).**
  - 2026-12-03: job, schedules (D-010) and private Blob store built; devnet signer created
  - 2026-12-03: signer funded (5 devnet SOL via faucet.solana.com); first real memo verified end to end (E-005). Left: the scheduled run on Sun 6 Dec 22:05 UTC
- [x] Monday grading — done when Mon 7 Dec's open grades the 6 Dec reading on the live page **Done 2026-12-07 (E-018).**
- [x] Homepage on real data per D-006, server-rendered last state, ≥4 tickers — done when the deployed page shows it at 375 and 1440 (E-006, 2026-12-04)
- [x] Record from real history (≥20 weekends per ticker), refusals shown with reason — done when the record renders on the deployed page (E-006: 26–58 graded weekends per ticker via the backfill job, 2026-12-04)

### Post-hackathon roadmap (D-007, not in the window)
Alerts · all xStocks and other issuers · holidays and overnight sessions · pool confidence score · embeddable widget and paid API

### M2 · Core claim (D-012)
- [x] Tradable size at capture: Jupiter quotes for buying $1k, $10k, $100k at the Sunday reading, stored in the fingerprinted reading and shown on the instrument — done when the 6 Dec live capture carries them and the page shows them. **Ships before Sun 6 Dec 22:05 UTC**. Built and deployed 2026-12-04 (6678902); live quotes for all five stocks verified by `npm run test:live` 2026-12-04. Waiting only on the 6 Dec capture **Done 2026-12-07 (E-018).**
- [ ] Refusal shown live — done when a live capture refuses a stock (stale or thin) and the page shows REFUSED with the reason (observed, not staged)
- [x] Weekend page `/weekend/[monday]`, permanent, all five stocks, share card per weekend — done when every stored weekend has a 200 page and its own preview image. Done 2026-12-04 (66e3011, E-007: 65 of 65)
- [x] Proof check on the weekend page: recompute the fingerprint in the browser and compare with the devnet memo — done when the 6 Dec weekend verifies, and a tampered copy fails, in a test. Built 2026-12-04: four checks in the browser, `/weekend/{monday}/data.json`, tamper button; tampered copies fail in `test/verify.test.ts` on a real rehearsal memo. Waiting only on the 6 Dec memo to verify end to end **Done 2026-12-07 (E-018).**
- [x] Stock page `/stock/[ticker]`: every graded and refused weekend, the miss over time, pool and depth — done for all five at 375 and 1440 (E-010)
- [x] Method page: the reading rule, maths, refusals, sources and their limits — done when every number on the homepage links to its rule (E-011)
- [x] Public JSON feed of all weekends with CoinGecko attribution — done when it validates against DATA_CONTRACTS.md shapes in a test (E-012)

### M3–M5
- [ ] (placeholders)
- [x] M4: README proof section — How the CoinGecko API is used, How Solana is used, 3 screenshots, `.env.example`, four read-only checks a judge can run, limits; every factual sentence has a verified claims row (C-2…C-10, E-014, 2026-12-04)
- [x] M4: README re-checked after the 6 Dec capture and 7 Dec grade — C-10 expires: update Limits, the proof-check sentence, the counts, and add a live weekend to the checks. Done when every claims row is re-verified that day **Done 2026-12-07: counts dated, checks moved to the live weekend, C-2…C-10 re-verified.**
- [x] M4: video recorded from the weekend to 7 Dec (D-016) — done when the grade and the browser proof check on 7 Dec are verified, the script is in docs/VIDEO.md, the cut is under the limit, and every claim in it has a verified row **Done 2026-12-07: 2:23 cut (D-021), https://youtu.be/1Iho-q6y5-M, E-019.**
- [x] M4: demo video embedded in the README once recorded (590a34f)
- [x] M3: critique P1 + P2 fixes (19, user's scope 2026-12-04) — done when each is in production and the audit shows no FAIL on home, weekend, stock and method (E-016, 2026-12-04)
- [x] M3: colour carries the verdict (D-015): amber = Sunday nearer, bands a ramp of the miss red; 2026-12-05
- [x] M3: motion pass (Emil review-animations, 2026-12-05): trace reveal in order (draw 1.1 s, then later trace and miss), no motion on stock switch or the skip link, strong ease-out on key press, hover tints only with a hovering pointer
- [x] M3: `impeccable polish` (c4648e2), critique re-run 2026-12-05: 27/40, 1 P1, 17 P2, 16 P3 (snapshot local, .impeccable/critique)
- [x] M3: critique fixes, user scope "P1 + top 5 P2": twin misses on the instrument (F3), filled amber for wins only (F2), OPEN/FRI labels apart (F7), phone week status and % gloss (F4, F9), every off-scale weekend with its pool price at Friday's close (F1, F8), readable refusal times (F10), Refused weekends (F14), proof cell wording (F27), table note measure (F33)
- [x] M3: remaining critique findings, all of them by the user's call (2026-12-07): F5 units, F6 band ramp starts at ink, F11 way back to the table, F12/F16 trace scale, F13/F21 record row links and instant dot hints, F15/F23 one heading size and a one-line method, F17 nav state, F18 ?stock= in the address, F19 key above the table, F20 sortable stock tables, F22 trace legend, F24 swipeable phone chart, F25 real 404s (proxy), F26 rule hints, F28 heavier dim readouts, F29 the trace draws once, F31 refusal rules, F32 one header baseline. F34 (body font) kept by D-006; F30 was already fixed. Gate 121 tests; local ui-audit home/weekend/stock/method 0 FAIL beyond the localhost preview URL and the inner-page phrase artefact
- [x] M3: labels inside the trace and record SVGs render at 12 px or more at every width — the audit WARNs on phones ("READING", "OPEN" at 9.6 px), because a fixed viewBox scales its text with the container. Done when `ui-audit.mjs` shows no text-size WARN (E-013, 2026-12-04: 12.0–18.3 px from 320 to 1920; no text-size WARN in production)
- [x] Link preview from real data: the starter OG image still shows the old layout; render it from the latest weekend — done when the preview at /opengraph-image shows the current reading and miss (5acc5a2, 2026-12-04: production serves the weekend of 30 Nov from prerender; four states covered by test/share-card.test.tsx)

## Cut list
- Holidays and overnight sessions: v1 covers Fri close → Mon open only — D-002
