# Offbell — build rules and pinned context

Solana's weekend price for US stocks, and how far it has missed Monday's open.

**Read `docs/STATE.md` first.** It is the current truth: what works, what's deployed, what's next.
Research and strategy live in `internal/research/DOSSIER.md` (gitignored). The data seam is
documented in `DATA_CONTRACTS.md` once it exists; write it before any route returns data.

Entry for the Long Tail hackathon (Coingecko API × Superteam, Solana), Analytics, Data & Media track.
Deadline 2026-12-15 23:59 UTC. Rules that shape the code: Coingecko API data is the core of the
product; the project uses Solana; Coingecko data is attributed wherever it is shown; API keys are
never committed; a judge can run it from the README.

## Repo layout

```
src/app            Next.js App Router pages and routes
src/components     UI, including the signature component
src/lib            data access (Coingecko), the weekend-reading maths, site.json
scripts/           ui-audit.mjs and one-off measurement scripts
docs/              STATE, PLAN, DECISIONS, EVIDENCE, CONTEXT (see the protocol below)
internal/          research, strategy, film, audits: gitignored, never commit
```

One command per job, from the root: `npm run dev` · `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` · `npm run gate` (all four).

## Pinned versions

Looked up on 2026-12-03, never from memory. Re-check before any upgrade.

| | Pinned |
|---|---|
| Node | 26 (LTS since 2026-10-28; local 26.7.0, CI `node-version: 26`). **Node 20 and older must never appear.** |
| Next.js | 16.5.0 (Cache Components on). **Next 14/15 patterns (pages router, `getServerSideProps`, `export const runtime = 'edge'`) must never appear.** |
| React / React DOM | 19.3.1 |
| TypeScript | 6.0.3. Not 7.x: typescript-eslint 8.74 accepts `>=4.8.4 <6.1.0`. |
| ESLint / eslint-config-next | 10.16.0 / 16.5.0 |
| Tailwind | 4.3.3 |
| Vitest | 5.1.2 |
| Coingecko / Solana SDKs | not installed yet. Pin the exact version on install and record it in docs/CONTEXT.md. |

## Rules

1. **No mocks, no fake data, no demo mode.** Every rendered value comes from a real source:
   Coingecko onchain data (pool OHLCV, token info, RWA endpoints), Solana mainnet reads, or the
   reference stock prices. Test fixtures are allowed only when they are captured real responses,
   saved with their source URL and capture date.
2. **Verify every SDK and API call before writing it.** For TypeScript, check the installed
   types (`node_modules/<pkg>/**/*.d.ts`). For an HTTP API, check the provider's current
   reference (Coingecko: https://docs.coingecko.com/reference/endpoint-overview). If a call
   cannot be verified, stop and say so.
3. **Phase-gated.** Build the current milestone only, then stop for confirmation. Milestones and
   exit criteria are in `docs/PLAN.md`; the current one is in `docs/STATE.md`.
4. **Every reading carries its provenance:** the pool address, when its last trade happened, the
   depth behind it, and when it was read. A reading whose last trade is too old, or whose pool is
   too thin, is **refused on screen with the reason**, never shown as a price.
5. **The claim is measured, not promised.** Never write "predicts", "accurate" or "only market
   open" anywhere. Every accuracy figure shows its sample size and date range.
6. **Tests cover failure paths**: stale candles, missing weekends, holidays, thin pools, API 429s.
7. **No secrets in the repo.** `COINGECKO_API_KEY` stays server-side, read from env; blank-valued
   keys in `.env.example`. Never call the pro API from client code.
8. **Never cut scope silently.** Cuts are the user's decision. Present the tradeoff on technical
   merit and record an accepted cut in `docs/DECISIONS.md`.
9. **No real funds.** Mainnet is read-only. Anything that signs a transaction runs on devnet.

## Frontend conventions

- **`DESIGN-RULES.md` is the authority for every interface**, above any skill or tool. Build
  mobile-first at 375 px; screenshot 375 and 1440 before committing a UI change.
- Tokens live in `src/app/globals.css`. Type sizes are `clamp()` with rem floors and ceilings.
- Fonts through `next/font` only. Never `<link>` tags to font CDNs.
- Every animation checks `prefers-reduced-motion`.
- Async calls wrap in `try/catch` with a shared error state; a failure never strands a view loading.
- **Coingecko attribution** ("Data by Coingecko API", per https://brand.coingecko.com/resources/attribution-guide)
  wherever Coingecko data appears. Figures we compute (misses, hit rates, refusals) are labelled as ours.
- Prices are USD `number`s at the UI boundary, formatted once; percentages are computed from raw
  values, never from formatted strings. All times are stored in UTC and shown with their zone.

## Verification before any gate

`npm run lint` (zero warnings) · `npm run typecheck` · `npm test` · `npm run build`, all green
before any milestone closes. CI runs the same commands plus a gitleaks scan on every push.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Design rules

Read `DESIGN-RULES.md` before any UI work. It's the authority for layout, type, spacing, colour, touch and states: skills and tools, impeccable included, work inside it, and it wins any conflict. Build mobile-first at 375 px, with sizes and colours from the tokens in `src/app/globals.css`, and screenshot 375 and 1440 before committing a UI change.

## Where things live
| Concern | File |
|---|---|
| Current truth: what works, what's deployed, what's next | docs/STATE.md (read it first) |
| Time left and current phase | the clock line printed at session start (.claude/hooks/clock.mjs) |
| Milestones, the build window and its checkpoints | docs/PLAN.md |
| Work items | the checklist in docs/PLAN.md (sprint profile) |
| Why we chose what we chose | docs/DECISIONS.md (append-only) |
| Proof that things work, and every public claim it backs | docs/EVIDENCE.md (raw captures in docs/evidence/) |
| Demo script, video script, submission draft | docs/RUNOFSHOW.md, docs/VIDEO.md, internal/SUBMISSION.md |
| Verified facts about dependencies, and traps | docs/CONTEXT.md. Read it before touching any integration. |
| Research, strategy | internal/ (gitignored) |

## Operating protocol
- **Start:** read docs/STATE.md and the clock line, then the open work items for the current milestone and the last 3 entries of docs/DECISIONS.md. Say the next action back before starting.
- **Work:** one item at a time: a small commit to main that passes the gate, with the evidence in the message.
- **Commit messages are public from the first commit.** Say what changed and why, plainly. No competitor names or strategy, no remarks about judges, sponsors or other teams, no keys or private URLs, no unverified claims ("works", "accurate").
- **Parallel agents** only on independent items with their own acceptance criteria, each in its own git worktree, each merged only when its gate is green. Never two agents on the demo path at once.
- **Before publishing** a post, README change, submission or video: every factual sentence in it has a `verified` row in the claims table in docs/EVIDENCE.md, re-checked against live state today.
- **Finish** (or `/foundation handoff`): append EVIDENCE and DECISIONS, update CONTEXT and the claims table, close work items with evidence, rewrite docs/STATE.md, commit.
- **Truth rule:** never write a claim into STATE, README, an issue or a commit that wasn't verified this session. Write "unverified" instead.
- **Decisions:** never relitigate an accepted decision without new evidence; supersede it with a new entry.
