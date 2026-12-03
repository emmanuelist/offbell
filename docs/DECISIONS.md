# Decisions
Append-only. To change a decision, add a new entry that supersedes it.

## D-001 · Build Offbell for the Analytics, Data & Media track · 2026-12-03 · accepted
**Context:** Long Tail hackathon (Coingecko API × Superteam, Solana), 1–15 Dec 2026, four tracks, one project per track. Solo builder, starting 3 Dec, no real funds in any wallet.
**Decision:** Build Offbell: Solana's weekend price for US stocks (tokenized xStocks trading in Solana pools while NYSE is closed), and how far it has missed Monday's open, per ticker. Enter Analytics, Data & Media.
**Alternatives:** A dead-token cleanup app that reclaims account rent (Consumer track): rejected because its demo needs a funded mainnet wallet holding dead tokens, and its loss report depends on an unverified wallet-PnL call. The same weekend data as a paper-trading tool (Trading track): kept as the fallback.
**Consequences:** No database: readings are recomputed from pool candles. Accuracy claims are measured and shown with n and date range, never promised. Fallback to the Trading framing if, by 2026-12-06 23:59 UTC, the live page can't update for ≥4 tickers from real pool data, or history can't cover ≥20 weekends.
**Evidence:** internal/research/DOSSIER.md (sections 5–7, gitignored); E-001.

## D-002 · Scope v1 to Friday close → Monday open · 2026-12-03 · accepted
**Context:** The pre-open window overlaps US pre-market trading, which brokers already show; the reading worth having is the one taken before any other US equity venue reopens.
**Decision:** The weekend reading is taken at Sunday 21:00 UTC, before US equity futures reopen. Holidays and overnight sessions are out of v1.
**Alternatives:** The last candle before the open (stronger-looking numbers, but they mostly echo public pre-market prices).
**Consequences:** Fewer, harder numbers; honest by construction.
**Evidence:** E-001 (both variants).

## D-003 · Name and claim · 2026-12-03 · accepted
**Decision:** Name "Offbell". Claim, verbatim everywhere: "Solana's weekend price for US stocks, and how far it has missed Monday's open."
**Alternatives:** Vigil (heavily used on GitHub), Sundial (collides with a time-series model in the analytics category), Interbell (19 repos), Weekend Tape (two words).
**Evidence:** Name search 2026-12-03: GitHub "offbell" → one unrelated app-locking app's support pages (offbellapp.github.io, created 2026-11-25); npm `offbell` 404; Coingecko search empty; web search found no finance product. Break test in internal/research/DOSSIER.md "Thesis".

## D-004 · Stack: Next.js 16.5 on Vercel, from the hackathon starter · 2026-12-03 · accepted
**Decision:** Next.js 16.5.0 App Router with Cache Components, React 19.3.1, TypeScript 6.0.3, Tailwind 4.3.3, Vitest 5.1.2, Node 26, deployed on Vercel. Coingecko calls are server-side only, cached.
**Alternatives:** A static site calling the API (allowed by the rules) would put the key in the client or need a proxy anyway.
**Consequences:** One deployable; server-rendered first screen for judges, AI screens and link previews.

## D-005 · Repo private until submission · 2026-12-03 · accepted
**Decision:** github.com/emmanuelist/offbell is private now and goes public around 13–14 Dec, before the form is submitted (the rules require a public repo).
**Alternatives:** Public from day one (build in public is encouraged by the organizers), rejected for now so other entrants can't see the idea early.
**Consequences:** Commit messages are written as public from the first commit anyway. Re-check the history (gitleaks, commit text) before flipping visibility.

## D-006 · Design direction: the instrument, as the homepage · 2026-12-03 · accepted
**Context:** M0 requires the direction locked before UI code: references captured, three concepts from the product's world, one chosen by screenshot. References: `internal/design/bar/index.html` (18 curated). Concepts rendered on real data captured 2026-12-03 (GeckoTerminal candles, Yahoo opens) at 320, 375 and 1440 px: `internal/design/concepts/index.html`, screenshots in `internal/design/concepts/shots/`.
**Decision:** "Between the Bells": a measuring instrument that traces the xStock's Solana price hour by hour across the closed span, marks the Sunday reading, and shows the gap to Monday's open in red; plus the beeswarm record and the Corrections box from "The Sunday Edition". The product's root is this homepage, not a marketing landing page: the claim is the h1 and the first screen is the live reading. Type: Instrument Sans (labels, text) with Doto (dot-matrix readouts, numbers only). Colours with jobs: reading amber (the Sunday reading), miss red (the gap to the open, and nothing else), casing grey ground with a near-black screen. Bands with words: on the mark (<25 bps), near (25–100), wide (>100).
**Alternatives:** "Monday Arrivals" (an arrivals board with lateness colours) and "The Sunday Edition" (a newspaper front page). The user chose by screenshot after seeing the homepage render.
**Consequences:** Instrument Sans is a grotesque; Doto is used only for readout numerals, not as a code mono, so the grotesque-plus-mono default does not apply. Both are OFL (Google Fonts), loaded through `next/font`. Fonts load from a CDN only in the throwaway concept files under `internal/`.
**Evidence:** `internal/design/concepts/shots/home-375.png`, `home-1440.png` (gitignored).

## D-007 · Product surface for the hackathon, and what comes after · 2026-12-03 · accepted
**Context:** Judges reward entries that can live past the event; the user wants Offbell built as a product, not a demo page.
**Decision:** In the build window: the homepage (three states through the week: market open, market closed, reading taken), a page per stock, a permanent page per weekend, a Method page, server-rendered share cards per weekend and per stock, and a public JSON feed of readings with CoinGecko attribution. The Solana piece beyond reads is decided by M1 (open question in STATE). After the hackathon (roadmap, not built now): alerts (Telegram or email), coverage of all xStocks and other issuers, holiday weekends and overnight sessions (still cut by D-002), a pool confidence score, an embeddable widget and a paid API.
**Consequences:** M1 and M2 work items follow this list. Anything moved from "after" into the window, or out of it, is a new entry.

## D-008 · Readings are captured at read time: private Blob plus a devnet memo · 2026-12-03 · accepted · supersedes D-001's "No database" consequence
**Context:** D-001 assumed readings could be recomputed from pool candles. The price can, but the provenance at read time (pool depth, last trade's age) cannot, and neither can proof that a reading existed before Monday's open. Only two Sundays remain in the window (6 and 13 Dec).
**Decision:** A scheduled job takes each Sunday reading at 22:00 UTC and stores it as one JSON document per weekend in private Vercel Blob storage. The reading's SHA-256 fingerprint is written to Solana devnet as a memo transaction, a public timestamp showing the reading was published before the open. Monday's grading adds the open to the same document. History before the first live capture stays recomputed from candles and is labelled as such.
**Alternatives:** Blob only (no onchain proof); hosted Postgres via the Marketplace (more setup than the week allows); devnet memo only (reads depend on devnet RPC at render time).
**Consequences:** Settles the "Solana beyond reads" open question for M1: devnet memos, signed by a devnet wallet funded from the free faucet (no real funds, AGENTS rule 9). Needs `BLOB_READ_WRITE_TOKEN` (from the Vercel store connection) and a devnet signer secret in Vercel env, never committed. Every reading on screen links its memo transaction on the devnet explorer, or says "not captured live" for recomputed history.
