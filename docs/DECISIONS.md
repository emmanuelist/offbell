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
