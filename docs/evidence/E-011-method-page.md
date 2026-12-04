# E-011 · Method page, and every homepage number linked to its rule

Captured 2026-12-04, production https://offbell.vercel.app (f866ac5, 0ea9878, 70eeff9).

## The page

`/method`: 13 sections in the order a weekend happens (`src/lib/rules.ts`): weekend, friday-close, sunday-reading,
refusals, monday-open, miss, bands, closer, provenance, size, proof, sources, limits. Its wording follows
DATA_CONTRACTS.md (reading rule, maths, time, jobs) and the code it describes (`reading.ts` thresholds  / 8 h /
$100,000, depth checked before volume; holidays from SPY daily bars; schedules in `vercel.json`).

Live parts, computed from the store at render:
- Worked example: TSLAx, weekend to 30 Nov 2026 (recomputed). Friday close $400.00 (Fri 1:00 PM New York, early
  close), Sunday reading $403.77 (candle to 22:00 UTC, $29.22K traded), Monday open $415.02. Sunday's move +94 bps,
  Monday's move +375 bps, the miss −271 bps, Friday's miss −362 bps, closer yes, band wide. Matches the stored grade
  (`test/method.test.ts` asserts the recompute equals the stored grade) and E-006's −271.1 bps.
- Totals: "Sunday was closer on 88 of 181 graded weekends (49%), 14 Jul 2025 to 30 Nov 2026"; 8 refusals, all stale.

## Homepage links to rules (production HTML, count per anchor)

```
   2 href="/method"
   1 href="/method#bands"
   3 href="/method#closer"
   1 href="/method#friday-close"
   4 href="/method#miss"
   1 href="/method#monday-open"
   2 href="/method#proof"
   4 href="/method#provenance"
   1 href="/method#refusals"
   1 href="/method#sources"
   2 href="/method#sunday-reading"
   1 href="/method#weekend"
```

Every figure on the homepage has a rule link on its label or its explanatory sentence: the instrument's three
readouts, the missed-by figure, closer, the weekend length, the plate's six fields, the table note (moves, missed by,
bands), the record (miss, closer, median, live/recomputed), corrections (refusals), the week bar (reading, open) and the
footer (sources). The size row links to #size and appears with the first live capture. The nav's Method opens /method.

## Audit, production (after 0ea9878)

```
== /method     52 PASS    2 WARN 
WARN  phone: signature component visible                2752 ms after navigation, unthrottled
WARN  small-phone: signature component visible          2526 ms after navigation, unthrottled
== /     48 PASS    6 WARN 
WARN  desktop: signature component visible              2572 ms after navigation, unthrottled
WARN  phone: text under 12px on the first screen        2
WARN  phone: tap targets                                0 under 24px and crowded, 1 under 44px, of 30 controls
WARN  small-phone: signature component visible          3828 ms after navigation, unthrottled
WARN  small-phone: largest paint                        3084 ms, unthrottled
WARN  small-phone: tap targets                          0 under 24px and crowded, 1 under 44px, of 30 controls
```

The remaining homepage tap WARN was "bps missed" at 43 px, fixed in 70eeff9 (44 px minimum). The 12 px WARN is the
trace's SVG labels (M3 item). Signature timing WARNs are cold, unthrottled loads and vary run to run.
Before 0ea9878 the homepage failed phone tap targets (6 under 24 px and crowded): correction-date links wrapped in
their own spans, "bps missed", and the footer link. 375 px: no sideways scroll on /method (it was 2,060 px before the
grid column was pinned), contents chips 44 px, worked example text ≥ 12 px.

## After 70eeff9

Homepage tap targets: 0 under 24 px, 0 under 44 px, of 30 controls, at tablet, phone and small phone. The first audit
straight after that deploy reported the instrument visible after 5,843 ms on tablet (FAIL, caches cold); two re-runs
minutes later: 2,106–3,701 ms (PASS or WARN), no FAIL. Cold-start time after a deploy is a known weak spot (STATE).
