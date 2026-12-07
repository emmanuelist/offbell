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

## D-009 · The reading is the price as of Sunday 22:00 UTC · 2026-12-03 · accepted · supersedes D-002's "21:00 UTC" wording
**Context:** D-002 says the reading is taken at Sunday 21:00 UTC, but the spike (`scripts/spike/sunday_variant.py`) reads the close of the hourly candle that *opens* at 21:00 UTC, which is the last trade before 22:00 UTC. The concept pages already said 22:00.
**Decision:** The reading is the close of the newest hourly candle with at least $200 of volume among those opening Sunday 14:00–21:00 UTC; with the 21:00 candle, that is the price as of 22:00 UTC. That is never after US equity futures reopen (18:00 New York: 22:00 UTC in US summer, 23:00 UTC in winter), so D-002's intent holds. Live captures also refuse a pool under $100,000 of depth. DATA_CONTRACTS.md "The reading rule" is the definition.
**Alternatives:** Move the reading to the 20:00 candle so it matches the old wording (changes every number in the record for no gain).
**Evidence:** test/reading.test.ts on captured responses: TSLAx 29 Nov candle close $403.77 equals the last trade at 21:59:27 UTC; AAPLx 28 Jun refused (largest hour $144).

## D-010 · Scheduled jobs use path targets checked against CRON_SECRET · 2026-12-03 · accepted
**Context:** Vercel Schedules prefers private `function` targets, but its docs don't cover Next.js App Router route handlers as function targets, and a Next.js route is publicly routable anyway.
**Decision:** `vercel.json` schedules call `POST /api/jobs/capture` (Sun 22:05, 22:35, 23:05, 23:35 UTC) and `POST /api/jobs/grade` (Mon 15:00, 15:30, 16:00, 16:30 UTC). Vercel sends `Authorization: Bearer $CRON_SECRET`; anything else gets 401. Extra slots are the retries (path targets are never retried); the jobs are idempotent and refuse to capture after Monday's open. Hobby adds up to 15 minutes of jitter, which can't move the price: it comes from candles before 22:00.
**Alternatives:** A function target (undocumented for Next.js; revisit if the docs add it); Vercel Queues for retries (more moving parts than four slots).
**Evidence:** test/jobs.test.ts (idempotency, retry of a failed memo, too-early and too-late guards).

## D-011 · The mark: two bells and the reading between them · 2026-12-04 · accepted
**Context:** The site still used Next.js's default favicon, and the nav's mark was a red dot, which spent miss red on decoration (D-006 gives red one job: the gap to the open).
**Decision:** The mark is the instrument's screen with Friday's close and Monday's open as two light bells and the Sunday reading as an amber dot between them, raised off centre. It is `src/app/icon.svg` (favicon), `favicon.ico` (16 px hand-hinted, 32, 48), `apple-icon.png` (180, full bleed), and `src/components/logo.tsx` (mark + wordmark, coloured from tokens) in the nav and on the 404 page. Red stays reserved for the miss.
**Alternatives:** "Reading and miss" (amber dot, red bar: reads as a generic bar chart at large sizes); "Trace" (a zigzag ending in the reading: a stock-ticker cliché that smears at 16 px). Compared at 16, 24, 32, 64 and 180 px on light and dark tab bars.
**Evidence:** `internal/design/brand/marks.png`, `nav-375.png`, `nav-1440.png`, `404-375.png` (gitignored).

## D-012 · M2 scope: tradable size and the proof check on Solana, and the four D-007 pages · 2026-12-04 · accepted
**Context:** M2 needs Solana integration beyond reading pool prices (a scored criterion) and the D-007 product pages. D-007 left the Solana piece to be decided by M1. A Jupiter quote test on 2026-12-04 (lite-api.jup.ag/swap/v1/quote, no key) priced buying $1k, $10k and $100k of TSLAx, routed through Raydium CLMM, Whirlpool and Meteora DLMM pools.
**Decision:** The user chose: (1) **tradable size**: each Sunday capture records Jupiter quotes for buying $1k, $10k and $100k at the reading, shown on the instrument; read-only, no signing; (2) **proof check**: each weekend page recomputes the reading's fingerprint in the browser and compares it with the memo read from Solana devnet; (3) all four D-007 pages: weekend pages, stock pages, a Method page, a public JSON feed.
**Alternatives:** A devnet Blink per Sunday reading: cut, because Blinks need registry approval to unfurl on X and only devnet wallets could sign, so judges likely couldn't use it.
**Consequences:** Tradable size changes the capture job and must ship before Sun 6 Dec 22:05 UTC, or the first live capture goes without it. The quotes join the fingerprinted reading. Jupiter's terms, rate limits and the unit of `priceImpactPct` are verified before the job uses them.

## D-013 · Tradable size uses Jupiter's keyless v1 quote, shown only as Offbell's computed cost · 2026-12-04 · accepted
**Context:** Jupiter's docs (developers.jup.ag, read 2026-12-04): `lite-api.jup.ag` is being phased out; `api.jup.ag/swap/v1/quote` takes keyless requests at 0.5 req/s; Swap v1 (Metis) "is no longer actively maintained and has been superseded by Swap V2"; `priceImpactPct` has no documented unit. The SDK & API licence grants use "for any informational, comparison, or testing purpose" (2.1), forbids passing "any content obtained through the API" to third parties (3.2(d)), and requires "Powered by Jupiter" (8.4) and naming Metis when it is used (2.3).
**Decision:** The user chose to build it with credit. The capture keeps only `inAmount`/`outAmount` in memory and stores Offbell's computed cost over the pool price per size; the raw quote is never stored or published (page, card or JSON feed). Every surface showing it says "Quotes powered by Jupiter (Metis)". Jupiter's `priceImpactPct` is not used.
**Alternatives:** Ask Jupiter first (answer unlikely before the 6 Dec capture); drop tradable size.
**Consequences:** If v1 stops answering, the costs are null and the reading stands; move to Swap v2 `/order` then (a new entry). The licence reading is ours, not legal advice; revisit if Jupiter objects.

## D-014 · The weekend store moves from Vercel Blob to Upstash Redis · 2026-12-04 · accepted · supersedes D-008's storage choice
**Context:** On 2026-12-04 Vercel paused the `offbell-weekends` Blob store: the Hobby free tier's 10,000 simple operations a month were used up, and reads answer 403 for 30 days, past the deadline (`list` still works). Every uncached page render read all 65 weekends as 65 separate `get` calls, and builds, dev renders, tests and on-demand weekend pages multiplied that. Every stored weekend was recomputed, so nothing that can't be rebuilt was lost.
**Decision:** The user chose Upstash Redis through the Vercel Marketplace (free tier: 500K commands a month, 256 MB, one database per account; pricing read 2026-12-04, https://upstash.com/pricing/redis). Each weekend is one JSON string at `weekends:{monday}`, with the set of Mondays at `weekends:mondays`; reading every weekend is two commands (SMEMBERS, MGET), whatever the count. Rehearsals use the `rehearsal` namespace. The 65 weekends are rebuilt with the backfill job. `@vercel/blob` is removed. The devnet memo half of D-008 stands.
**Alternatives:** Vercel Pro at $20/month, keeping Blob; the user's free Supabase project (Postgres, more code, pauses after a week idle).
**Consequences:** At two commands per uncached load, the free tier covers about 250K uncached page loads a month. Rebuilt weekends get new `readAt` stamps and therefore new fingerprints; none had a memo, so no published proof changes. Reads now depend on Upstash's REST endpoint (`UPSTASH_REDIS_REST_URL`/`TOKEN` or `KV_REST_API_URL`/`TOKEN`).

## D-015 · Colour answers "did Sunday beat Friday?"; bands become a ramp of the miss red · 2026-12-05 · accepted · supersedes D-006's band colours
**Context:** The user found colour wasn't communicating. Every weekend is a miss, so every miss number was red and red told the reader nothing. The comparison the product exists for, whether Sunday's price sat nearer Monday's open than Friday's close, had no colour: a Yes/No column and 181 identical grey record dots. The "near" band's yellow read as the reading amber, and "wide" reused the miss red.
**Decision:** The user chose "Amber = Sunday won". Amber keeps its D-006 job (Sunday's price) and also marks a Sunday win: filled amber where Sunday's price was nearer, hollow grey where Friday's close was. This applies to the record dots, the stock chart's Sunday dots (Friday's bar brightens when it won), the stock table's Nearer column ("Sunday"/"Friday" in words), a dot before each miss in the homepage table, the instrument's verdict line, and each closer count. Red stays on the instrument's miss. The bands become a ramp of that red: on the mark is an outline, near a tint, wide solid. Miss numbers in tables go back to ink.
**Consequences:** Fill and words carry the verdict as well as hue (DESIGN-RULES: colour is never the only signal). Every chart and table that shows a verdict has a key or a word. Green remains only for a proof check that passed.
**Evidence:** Screenshots before and after at 390 and 1440 px of the homepage and /stock/tsla, local (scratchpad); `npm run gate` green.

## D-016 · The video is recorded from the weekend to 7 Dec, not on 14 Dec · 2026-12-07 · proposed until the 7 Dec grade and proof check pass, then accepted
**Context:** M4 planned the video "with a real Sunday reading from 13–14 Dec", written when no weekend had been captured live; it left recording to Mon 14 Dec, the internal submit day, with about 9 hours after the 15:00 UTC grade. On 6 Dec the first live capture ran: reading 22:14 UTC, devnet memo confirmed 22:14:46 UTC before the open, all five stocks with tradable size. Once it is graded on 7 Dec and its proof check passes, it carries every beat the video needs.
**Decision:** The user chose to record the video from the weekend to 7 Dec, as soon as its grade and its browser proof check are verified (7 Dec after 16:30 UTC). If either fails, this falls back to the D-pending 13–14 Dec plan.
**Alternatives:** Record on 14 Dec after the last grade (the freshest weekend, but on submission day with no slack).
**Consequences:** The video is finished days before the freeze, and fixes to it don't compete with submission. It shows the 7 Dec weekend rather than the latest; the live site shows 13–14 Dec when judged. If the video is composed in code, screen captures from 14 Dec can be swapped in if time allows. The video's claims still need verified rows in EVIDENCE before publishing.

## D-017 · The band ramp starts at ink · 2026-12-07 · accepted · supersedes D-015's "on the mark is an outline" of the miss red
**Context:** The critique re-run (F6) found the best band, on the mark, drawn with a red outline: red reads as failure, on the best result.
**Decision:** On the mark is an ink outline; near stays a red tint and wide solid red. Applied by the user's "do the remaining critique findings" (2026-12-07), f377976.
**Consequences:** Red appears only from the near band up, so it always means a miss worth noticing. The method page's band key follows the same token.

## D-018 · D-016 accepted: the video comes from the weekend to 7 Dec · 2026-12-07 · accepted · makes D-016 accepted
**Context:** D-016's two conditions are met: the 7 Dec weekend was graded by the schedule at 15:08:37 UTC, and its browser proof check passes in production, with a tampered copy failing (E-018).
**Decision:** Record the video from the weekend to 7 Dec. The weekend is honest material, not a flattering one: Sunday's price was nearer the open for 1 of 5 stocks, on a Monday when TSLA opened −9.75%. The video shows it as it is.
**Consequences:** The 13–14 Dec fallback in D-016 is dropped.

## D-019 · Submit on 7 Dec; nobody returns on 13–14 Dec · 2026-12-07 · accepted · moves D-005's public-repo timing
**Context:** The user will submit once the 7 Dec weekend is verified, not on the internal submit day (14 Dec), and won't come back before judging. Whether Superteam Earn lets an entry be edited after sending is unverified (FAQ read 2026-12-07; contact hello@superteamearn.com).
**Decision:** Submit on 7 Dec. Everything public must stay true without edits through judging: no counts that the 13 Dec capture will change unless dated ("as of 7 Dec"), and links to live figures instead. The repo goes public on 7 Dec, before submitting, which moves D-005's timing (the user's call at the moment of publishing).
**Alternatives:** Submit on 14 Dec with the 13 Dec weekend (one more live weekend, no slack on deadline day).
**Consequences:** The 13 Dec weekend is captured and graded by the schedules with nobody watching; free tiers and the key must last to 15 Dec, checked before submitting. The live refusal (PLAN M2) stays unobserved and is stated as a limit.

## D-020 · Nigeria is eligible · 2026-12-07 · accepted
**Context:** Eligibility under CoinGecko's regional rules was the one open question that could disqualify the entry (PLAN M0).
**Decision:** The user reports Nigeria is eligible, from asking in the builders Telegram, 2026-12-07. No written answer is saved in the repo.
**Consequences:** Nothing blocks submitting.

## D-021 · The film is answer first, and CoinGecko comes before the proof · 2026-12-07 · accepted
**Context:** Two reviews of the first cut (2:40) scored it 6.5/10: captions covered the payoffs, the answer came late and nobody was named as the user. A cold judge scored the re-cut 7.5 and asked for CoinGecko before the Solana proof, a stated takeaway and uncovered payoffs.
**Decision:** The submitted film (2:23) runs hook, the 7 Dec answer, who it is for (TSLA's median miss), thesis, the CoinGecko flow, the devnet proof and tamper, a refusal, the record with its takeaway (89 to 97), the feed and the end card. Captions sit in a band below the page. The Jupiter size beat, the gap bar and the opening match cut were dropped for length; size stays on the site. The end card credits CoinGecko, Jupiter and Yahoo only; no voice credit, no repository link (the user's call).
**Consequences:** The X post uses a 57 s cut of the same film. About 55 s still go to proof and 25 s to what the data tells a trader, which the judge named as the remaining weakness.

