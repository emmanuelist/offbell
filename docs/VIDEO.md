# Video

**Built 2026-12-07 (v3, the cut to submit):** rendered at 2:23 (1920×1080, H.264, −14.0 LUFS, −1.6 dBTP) from real captures of the live site taken that evening, with a synthesised narrator and an ffmpeg-synthesised score (bell motif, nothing licensed). The sources are in `internal/film/` (gitignored). Two review passes reshaped it: v1 (2:40) was scored 6.5/10, and v2 7.5/10 by a cold judge working from stills only. v3 applies four of that judge's five fixes. The order is now answer first:

| Beat | What the screen shows |
|---|---|
| Hook | Friday close, Sunday on Solana, Monday open, for TSLA |
| Answer | Sunday missed the 7 Dec open by 1,192 bps, Friday by 1,080; Friday nearer for 4 of 5 |
| Who | Trading xStocks on a Sunday: TSLA's median Sunday miss, 123 bps over 37 weekends (/stock/tsla) |
| Thesis | The homepage headline |
| 01 · CoinGecko API | The capture flow, the plate's three endpoints, and README check 1 against CoinGecko's onchain API (GeckoTerminal) |
| 02 · Before the bell | The devnet memo at 22:14:46 UTC, the browser check passing, a one-cent tamper failing |
| Refused | AAPL in August: too quiet to read, refused on screen, never counted |
| 03 · The record | 89 of 186 graded weekends Sunday nearer, against 97 for Friday; 7 Dec the only live one |
| Feed, end | /weekends.json, then offbell.vercel.app |

Captions sit in a docked band below the page, so they never cover it. Differences from the plan below:
- Solana Explorer blocks automated browsers ("Vercel Security Checkpoint"), so the memo beat shows README check 3 run in a real terminal: the memo read from devnet RPC at 2026-12-06T22:14:46Z.
- The end card shows only offbell.vercel.app, with no repository link.
- The trade-size (Jupiter) beat, the gap bar and the opening match cut were dropped for length; size stays on the site.
- The shot list below is the original 2:50 plan, kept for the record. The table above is the cut.
- The X cut is not built yet.

Written 2026-12-07 from a judge-style review of the live site (subagent "Motion Creative Director"), checked against E-018 and the live pages the same day. Limit: 3 minutes, judged from the submission. Recorded from the weekend to 7 Dec (D-018).

Every figure below is in E-018 or on the live pages read 2026-12-07. Words that never appear: predicts, prediction, accurate, alpha, immutable, tamper-proof, only market open.

## Judge audit

**What stands out.** The latest weekend went against the idea, and the site kept it. TSLA closed Friday at $410.65, read +1.01% ($414.79) on Solana on Sunday, and opened −9.75% ($370.61) on Monday. Friday's close was nearer for 4 of 5 stocks. Offbell wrote its number down before the open, lost, and kept the result. The film has to land that in the first minute.

- **Hook.** The H1 is a definition, not a hook. Open on the three TSLA prices in dot-matrix numerals, with one question: "Wall Street shut Friday. Solana kept trading. Whose price was nearer Monday's open?" Keep the thesis for 0:10 and the end card. 48% is the pay-off of the record chapter, not the opener. "Solana never sleeps" is a cliché; drop it.
- **CoinGecko has to be visible.** The plate shows values but never names an endpoint. Attach each value to its endpoint:
  - `ohlcv/hour` gives the reading and the reading-hour volume.
  - `trades/range` gives the time of the last trade.
  - `pools/{pool}` gives the depth.

  Then run README check 1 in a real terminal; both commands print `414.7912429746557`. Keep a "Data by CoinGecko API" chip on screen whenever CoinGecko data is.
- **Demo killers to avoid:**
  1. Scrolling a dense page. Cut and zoom instead.
  2. Jargon. Explain bps once: 100 bps = 1%.
  3. Mixed time zones. Write the open as "Mon 9:30 AM New York (14:30 UTC)".
  4. Blurring live and recomputed. 7 Dec is the first live weekend, and its five stocks are 5 of the 186 graded stock-weekends; the other 181 are recomputed and labelled. Say it once, plainly.
  5. Counts that age. Date every count "as of 7 Dec 2026", and say "a new weekend every Monday".
  6. Overselling devnet. Say "a public, timestamped fingerprint, published before the open", never "immutable".
  7. A refusal badge on 7 Dec. That would be invented, because no stock was refused that weekend. Use AAPL on the weekend to 10 Aug 2026 instead: recomputed, "Refused · pool too quiet" (stale). Add the crosses on /stock/aapl (7 refused).
- **The "aha" moment, in two parts.** First, the memo confirmed at Sun 6 Dec 22:14:46 UTC (slot 530,249,173) beside the open at Mon 7 Dec 9:30 AM New York, then the miss: Sunday 1,192 bps, Friday 1,080. Second, the proof check passes all four, and the one-cent tampered copy fails (`abeadc34…` → `1c10146d…`) with "Not verified".
- **Solana.** Frame Solana as the market itself, where these stocks have a price on Sunday night. A $100K buy cost +122 bps (Jupiter), which shows the price is tradable. Spend 3 seconds on it.
- **Usefulness.** Show the site's line "Market open. Next reading Sun 13 Dec, 22:00 UTC", labelled "captured 7 Dec", plus the /weekends.json feed.

## Direction

- **Stack.** A Remotion composition over real Playwright captures of the live site: 1920×1080 CSS at device scale 2, one real terminal recording, and one Solana Explorer capture. Captions are burned in; the voiceover is calm and newsroom-flat. Copy the plumbing only (`shoot.mjs`, `recorder.mjs`, `narration.ts`, `align.ts`, `captions.ts`, `score.ts`, `film-master.sh`) from the earlier film into `internal/film/` (gitignored). Write a new `Film.tsx`; no earlier look carries over.
- **Concept: "65.5 hours."** The week bar (MON OPEN · FRI CLOSE · SUN READING · MON OPEN) runs along the bottom of the frame as the chapter rail. A playhead moves through the real times:

  `FRI 4:00 PM NY` → `SUN 22:00 UTC` → `SUN 22:14 UTC` → `MON 9:30 AM NY` → `AFTER THE BELL`
- **Transitions:**
  - the hook numerals match-cut into the instrument readouts;
  - chapters open like the instrument screen powering up;
  - the amber reading line sweeps across as a wipe.
- **Type.** Instrument Sans condensed for captions and labels, with labels in uppercase at 0.1em tracking. Doto 700 only for numerals and hashes.
- **Colour.** Site tokens, with the same meanings as on the site:

  | Role | Value |
  |---|---|
  | Casing | `oklch(0.885 0.005 95)` |
  | Screen | `oklch(0.17 0.006 95)` |
  | Glow | `oklch(0.95 0.02 95)` |
  | Reading amber, only for Sunday | `oklch(0.82 0.15 75)` |
  | Miss red, only for misses and failures | `oklch(0.65 0.21 30)` |
  | Pass | `oklch(0.45 0.12 150)` |

  No gradients or glows.
- **Pacing.** 30 fps on a 60 BPM grid, so cuts land on beats. Something changes on screen at least every 3 seconds.
- **Music.** Synthesised, so nothing to license:
  - a sparse pulse under everything, ducked about 12 dB under the voice;
  - a bell (partials 1 : 2.76 : 5.4) only at Friday's close and Monday's open;
  - a minor chord on the 1,192 reveal and on the tamper failure, resolving to major on "Verified" and on the end card.

## YouTube film: 16:9, 2:50

- **CG** = the "Data by CoinGecko API" chip, bottom left. Every capture carries the tag `offbell.vercel.app/… · captured 7 Dec 2026`.
- **Over time:** if the cut runs long, trim the Jupiter beat first, then the feed beat.

| Time | On screen | Caption | Voiceover |
|---|---|---|---|
| 0:00–0:05 | Black. Doto numerals build: **$410.65** FRI CLOSE · **$414.79** (amber) SUN · SOLANA · **$370.61** MON OPEN. "TSLA · Fri 4 → Mon 7 Dec 2026" | Wall Street shut Friday. Solana kept trading. Whose price was nearer Monday's open? | "Friday, Tesla closed at four-ten sixty-five. Sunday night, on Solana, it traded at four-fourteen seventy-nine. Monday, it opened at three-seventy." |
| 0:05–0:10 | Match cut into the live instrument readouts; the trace draws to READING, and the dashed line falls to OPEN. CG | We wrote Sunday's price down before the bell. Then we graded it. | "Offbell writes Sunday's price down before the bell, then grades it." |
| 0:10–0:16 | `/` H1 and verdict line. The rail fades in. Bell | Solana's weekend price for US stocks, and how far it has missed Monday's open. | The thesis, verbatim |
| 0:16–0:26 | 01 · The gap: the week bar zoomed, then "FRI 4 DEC → MON 7 DEC · CLOSED 65.5 H" | For 65.5 hours the US market is closed. xStocks (TSLA, NVDA, QQQ, SPY, AAPL) keep trading on Solana. | "The market closes for sixty-five and a half hours. Tokenised versions of five US stocks keep trading on Solana." |
| 0:26–0:36 | 02 · The reading: the README "How it works" flow drawn node by node, with three CoinGecko endpoint pills. CG | One named pool per stock. Read once, at Sunday 22:00 UTC, through the CoinGecko API. | "Every Sunday at twenty-two hundred UTC, Offbell reads each stock once, from one named pool, through the CoinGecko API." |
| 0:36–0:50 | Plate, TSLA, at 2×. Each value gets a callout to its endpoint: pool `8aDa…NpFF` and depth $2.04M ← `pools/{pool}`; $15.18K traded in the reading hour and $414.79 ← `ohlcv/hour`; last trade 21:59 UTC ← `trades/range`. CG | Candles for the price. Trades for the last trade. Pool info for the depth. | "Hourly candles give the price. The trades endpoint gives the last trade before it. Pool data gives the depth behind it." |
| 0:50–0:58 | Real terminal, README check 1: both lines print `414.7912429746557`. CG | Same number as CoinGecko's own candle. README, check 1. | "And it's CoinGecko's candle, unchanged. Check it from the README." |
| 0:58–1:02 | Plate, Buying row: $1K +56 · $10K +59 · $100K +122 bps. "Quotes powered by Jupiter (Metis)" | Tradable, not just quoted: $100K would have cost +122 bps (100 bps = 1%). | "At size, a hundred thousand dollars would have cost one point two two percent over the pool price." |
| 1:02–1:16 | `/weekend/2026-08-10`, "Recomputed from candles". Click the AAPL row; the instrument shows **REFUSED · pool too quiet**. Cut to the /stock/aapl crosses, "Refused, not counted". CG | Too quiet to read: no hour with $200 of trades in the 8 hours before 22:00 UTC. Refused, never counted. | "If the pool is too quiet, there is no price. The reading is refused on screen and never counted. This is AAPL in August, from the recomputed history." |
| 1:16–1:36 | 03 · Published before the bell: `#kept`, fingerprint `abeadc34…`, slot 530,249,173. Cut to the Explorer tx with the memo and block time. Split card: **SUN 6 DEC · 22:14:46 UTC** beside **MON 7 DEC · 9:30 AM NY (14:30 UTC)** | The reading's fingerprint, written to Solana devnet at 22:14:46 UTC on Sunday, before Monday's open. | "The reading is hashed, and the fingerprint goes on Solana devnet as a memo: Sunday, twenty-two fourteen UTC, long before the opening bell. Anyone can see when it was published." |
| 1:36–1:52 | 04 · The grade. Bell. Twin misses: Sunday **1,192 bps** (red), Friday **1,080** (grey), "Friday closer by 112 bps". Then the All five table: only AAPL Sunday-nearer, −49 bps. CG | Sunday missed by 1,192 bps. Friday's close missed by 1,080. Friday was nearer for 4 of 5. | "Monday's open grades it. This time Sunday missed by eleven point nine percent, Friday by ten point eight. Friday was nearer, for four stocks out of five. We keep that too." |
| 1:52–2:08 | 05 · Check it yourself. Click "Check it in your browser"; four rows turn to yes; "Verified: the readings on this page are the ones Offbell published on Solana devnet before Monday's open." | Your browser recomputes the fingerprint and reads devnet itself. Not Offbell's server. | "Your browser recomputes the fingerprint and reads the memo straight from Solana. All four checks pass." |
| 2:08–2:20 | The reversal. Hold 0.5 s, then click "Try a tampered copy": "TSLA's Sunday price changed from $414.79 to $414.80, in your browser only"; Same fingerprint: no, `1c10146d…` against `abeadc34…`; "Not verified…". **NOT VERIFIED** stamp in miss red | Change one price by one cent. It fails. | "Now change one price by one cent. The check fails." |
| 2:20–2:36 | 06 · The record. Swarm, then the verdict line: 186 graded weekends (14 Jul 2025 to 7 Dec 2026), Sunday nearer 89 times (48%), Friday 97. Then the per-stock rows (AAPL 26 of 59). CG | Sunday nearer on 89 of 186, 14 Jul 2025 – 7 Dec 2026, as of 7 Dec 2026. 7 Dec is the first live weekend; earlier ones are recomputed and labelled. | "Across a hundred and eighty-six graded weekends, Sunday was nearer just under half the time: eighty-nine. The weekend of seven December was the first captured live. Everything before it is recomputed from the same candles, and labelled that way." |
| 2:36–2:42 | "Market open. Next reading Sun 13 Dec, 22:00 UTC", then `/weekends.json` | A new weekend every Monday. Every weekend as JSON: /weekends.json | "A new weekend every Monday. Every one of them in a public feed." |
| 2:42–2:50 | End card on the casing: the mark, the thesis verbatim, `offbell.vercel.app` · `github.com/emmanuelist/offbell` · the fingerprint MATCH line. Credits: Data by CoinGecko API · Quotes powered by Jupiter (Metis) · Opens: Yahoo Finance | none | "Offbell. Solana's weekend price for US stocks, and how far it has missed Monday's open." |

**Labels.**
- "captured 7 Dec 2026" goes on every capture.
- The site prints "Recomputed from candles" on the 10 Aug weekend and "Live · memo on devnet" on 7 Dec; keep both readable.
- If the "Checking…" wait is cut, tag it "trimmed: Checking… took N s".

## X launch video: 40 s, 16:9, plus 1:1

| Time | On screen | Caption |
|---|---|---|
| 0:00–0:04 | Hook numerals | TSLA. Friday close, Sunday on Solana, Monday open. |
| 0:04–0:10 | Twin misses 1,192 / 1,080. CG | Friday was nearer. Sunday missed by 1,192 bps. |
| 0:10–0:17 | Plate callouts, one beat each. CG | Read Sunday 22:00 UTC through the CoinGecko API. |
| 0:17–0:23 | Split card: memo against the open | Fingerprinted on Solana devnet before the bell. |
| 0:23–0:32 | Proof check: 4 × yes, then the tampered copy and NOT VERIFIED | Change one price by a cent. It fails. |
| 0:32–0:37 | Record verdict line. CG | Sunday nearer 89 of 186 weekends (14 Jul 2025 – 7 Dec 2026). |
| 0:37–0:40 | Thesis + offbell.vercel.app | Solana's weekend price for US stocks, and how far it has missed Monday's open. |

- **Sound:** music and bell only, because X autoplays muted.
- **1:1 version:** recapture at a 1080×1080 viewport rather than cropping the 16:9 film.

**Tweet** (268 characters with the link counted as 23):

> Friday: TSLA closed $410.65. Sunday on Solana: $414.79. Monday's open: $370.61.
>
> Offbell writes Solana's weekend price for US stocks on devnet before the bell, then grades it. Sunday was nearer on 89 of 186 weekends (14 Jul 2025 – 7 Dec 2026).
>
> https://offbell.vercel.app

Add any @-handles only after checking the real logins.

## AI footage and motion

**AI footage.** Use at most one AI beat, preferably none. If one is used, label it "AI-generated · atmosphere" and keep it free of screens, numbers, logos and people.
- **Option 1, hook ground, 5 s:** "Static locked-off shot, an empty stock exchange trading floor at night, no people, rows of dark unlabelled desks, overhead lights switching off in sequence from far to near, warm grey tones, shallow depth of field, slow 2% push-in, film grain, no text, no screens with content, no logos, 24 fps, 5 seconds."
- **Option 2, under chapter 01, 3 s:** "Extreme close-up of a brass hand-bell at rest on a warm grey stone surface, single soft key light, dust motes drifting, the bell does not move, very slow rack focus, muted amber highlights, no text, no people, 3 seconds."

**Motion at 30 fps:**

| Element | Spec |
|---|---|
| Entrances and camera moves | `cubic-bezier(0.23, 1, 0.32, 1)` |
| Line and trace draw | `cubic-bezier(0.3, 0.7, 0.2, 1)`, 33 f |
| Camera zoom | 24 f to 1.6–2.5×, on a beat; 8 px blur behind overlays |
| Cuts and whip-pans | Cuts only on the beat; whip-pan 12 f |
| Doto numerals | Columns light over 12 f; count-ups 20 f |
| Chapter title | Label 8 f fade, title 12 px rise over 14 f, hold 2 beats |
| Rail playhead | 24 f, `cubic-bezier(0.65, 0, 0.35, 1)`; the active tick turns amber |
| Stamps | Scale 1.15 → 1 in 6 f, −3°, one 2 px shake, settled by frame 10 |
| Captions | Words go from 0.45 to 1 opacity on their spoken start |
| Cursor | 400 ms travel, press scale 0.92 for 4 f |

## Capture list

**Settings:** Chromium, 1920×1080, `deviceScaleFactor: 2`, light scheme.
- **Before each shot:** pre-warm every URL with curl (one Playwright load timed out at 60 s on 7 Dec). Set `goto` to 90 s with `networkidle` and one retry.
- **After each load:** wait for `document.fonts.ready` and for every animation to finish, then a further 5 s (the trace takes about 4 s to draw), then hold.

| # | URL | Shot | Interaction |
|---|---|---|---|
| C1 | `/` | H1, verdict, week bar | none |
| C2 | `/` | `#instrument` | Reload in view, so the trace draws on camera |
| C3 | `/` | `.plate` (TSLA), and a still of each row | none |
| C4 | `/` | `#record`, verdict, per-stock rows | none |
| C5 | `/` | Refused weekends block (backup) | none |
| C6 | `/weekend/2026-12-07` | Header and instrument | none |
| C7 | `/weekend/2026-12-07` | `#all` table | Hover `#wrow-AAPL` |
| C8 | `/weekend/2026-12-07` | `#kept` fingerprint and memo line | none |
| C9 | `/weekend/2026-12-07` | Proof check | Click "Check it in your browser", wait for the pass verdict (up to 30 s), note the real wait |
| C10 | same page | Tamper | Click "Try a tampered copy", wait for the fail verdict, then "Check the stored copy again" |
| C11 | `/weekend/2026-08-10` | Header and instrument | Click `#wrow-AAPL`; REFUSED · pool too quiet |
| C12 | `/stock/aapl` | Chart crosses, legend, "26 of 59 … 7 weekends were refused" | none |
| C13 | `/weekends.json` | Top of the JSON (used blurred) | none |
| C14 | [Explorer tx](https://explorer.solana.com/tx/4QtoCgadwWkwAxnqcVKGYBywHPjxw762Ed8htDYx1kkCfZ11LCrquPQ9a1eoSt4o3uWXGReLm9wFiqgvTi6FNvEY?cluster=devnet) | Block time and memo | Scroll to the memo |
| C15 | `/weekend/2026-12-07` og:image | Link preview (X end) | none |
| T1 | terminal | README check 1, both print `414.7912429746557` | run live |
| T2 | terminal | `node scripts/recompute-fingerprint.mjs …/weekend/2026-12-07/data.json` prints `2026-12-07 MATCH abeadc343f6efb7a` | run live |
| 1:1 | C2, C3, C9, C10, C4 | Again at 1080×1080 | as above |

**Done when:**
- a 12-tile contact sheet has been checked, with the claim on screen by 0:10;
- `silencedetect` has been run on the render;
- every on-screen figure maps to E-018 or a live page;
- the video has a claims row in docs/EVIDENCE.md;
- `/benchmark judge` has run on the render.
