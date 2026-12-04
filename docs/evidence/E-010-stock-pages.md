# E-010 · Stock pages

Captured 2026-12-04, production https://offbell.vercel.app at 259e063.

## All five, HTTP and the record they show

Each lede is computed from the weekend store (Offbell's own measurement); medians are of absolute bps.

| Page | HTTP | Sunday nearer the open than Friday's close | Graded range | Median miss, Sunday / Friday | Refused |
|---|---|---|---|---|---|
| /stock/tsla | 200 | 18 of 36 | 23 Feb → 30 Nov 2026 | 122 / 110 bps | 0 |
| /stock/nvda | 200 | 16 of 26 | 11 May → 30 Nov 2026 | 120 / 144 bps | 0 |
| /stock/qqq | 200 | 13 of 26 | 11 May → 30 Nov 2026 | 59 / 71 bps | 0 |
| /stock/spy | 200 | 16 of 35 | 23 Feb → 30 Nov 2026 | 62 / 48 bps | 1 (13 Jul 2026, stale) |
| /stock/aapl | 200 | 25 of 58 | 14 Jul 2025 → 30 Nov 2026 | 52 / 46 bps | 7 (all stale) |

36 + 26 + 26 + 35 + 58 = 181 graded weekends, the same total as the homepage record (E-006, E-008).
Sunday's price is nearer than Friday's close on 88 of 181; for TSLA, SPY and AAPL its median miss is wider
than Friday's. The pages say so as measured; nothing on them claims more.

Each page also shows the pool's depth and 24-hour volume read from CoinGecko at render time (kept for
minutes), e.g. TSLA "$2.04M, with $2.23M traded in the last 24 hours … Read from CoinGecko 4 Dec, 17:00 UTC",
AAPL "$306.91K … 16:58 UTC" (local production build). Each has its own share card
(`/stock/{t}/opengraph-image`, 200 image/png, led by that stock's latest weekend).

## Rendered checks

- 375 and 1440 px screenshots of AAPL (65 weekends, 7 refused) and TSLA: chart, readouts, table, pool panel,
  sticky pool column on desktop. No sideways scroll at 375; smallest chart and table text 12 px; table rows
  49 px and keys 52 px tall.
- `ui-audit.mjs` on production after the fixes in f23a344 (address links 44 px) and 259e063 (refusal text at
  body size):

```
== tsla   49 PASS, 5 WARN, 0 FAIL
WARN  tablet: signature component visible               3237 ms after navigation, unthrottled
WARN  tablet: largest paint                             3152 ms, unthrottled
WARN  phone: signature component visible                2817 ms after navigation, unthrottled
== aapl   51 PASS, 3 WARN, 0 FAIL
WARN  tablet: signature component visible               2610 ms after navigation, unthrottled
WARN  small-phone: signature component visible          2663 ms after navigation, unthrottled
```

(Counts and WARN lines come from separate audit runs of the same page; the timing WARNs vary run to run.)

## Tests

`test/stock.test.ts`, 9 tests on readings taken by the real reading rule from captured CoinGecko responses:
graded / refused / pending states, closer counted over graded only, medians, the summary's sample size and
range, a holiday gap in the calendar, the chart scale and its outlier, an empty stock, slug parsing.
