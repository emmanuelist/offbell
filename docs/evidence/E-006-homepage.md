# E-006 · The homepage on real data, live in production

Captured 2026-12-04 (00:35–00:45 UTC) against https://offbell.vercel.app, deployment
`dpl_AKBFAityeCoDPNmy1gzXWM2pB9En` (commit 2473445, which follows 9555646, f0e424d and a87e69b).

## What the live page shows (read from the server-rendered HTML, no JavaScript)

- The thesis as the h1; the weekend instrument for the weekend of 30 Nov (TSLAx first): Friday close
  $400.00 (early close, 13:00 New York), Sunday reading +0.94% ($403.77 at 22:00 UTC), Monday open
  +3.75% ($415.02), **271 bps missed**, Sunday read low, closer than Friday's close (362 bps).
- The provenance plate: pool 8aDa…NpFF on Raydium CLMM, depth "Not recorded (recomputed)", $29.22K
  traded in the reading hour, last trade 21:59 UTC 29 Nov with its Solscan link, "Published before the
  open: No: recomputed from candles".
- The record: **181 graded weekends across five stocks, 14 Jul 2025 to 30 Nov 2026**, all recomputed
  from CoinGecko candles and labelled so.

| Stock | Closer than Friday's close | Median miss |
|---|---|---|
| TSLA | 18 of 36 | 122 bps |
| NVDA | 16 of 26 | 120 bps |
| QQQ | 13 of 26 | 59 bps |
| SPY | 16 of 35 | 62 bps |
| AAPL | 25 of 58 | 52 bps |

- Corrections: SPY 13 Jul; AAPL 22 Dec, 23 Feb, 9 Mar, 29 Jun, 20 Jul, 27 Jul, 10 Aug, all refused as
  stale (under $200 traded in every hour of the eight before 22:00 UTC). Holiday weekends skipped.
- Footer: "Data by CoinGecko API", and readings, misses, bands, counts and corrections labelled as
  Offbell's own measurement.

## The off-scale weekend, cross-checked

NVDA, weekend of 23 Nov 2026, miss −1,975 bps. Two sources agree it's real:

- Yahoo daily bars (query1.finance.yahoo.com/v8/finance/chart/NVDA, interval 1d, no split events):
  Thu 19 Nov close 145.98; **Fri 20 Nov close 125.53**; **Mon 23 Nov open 167.04**, close 165.05.
- CoinGecko hourly OHLCV, NVDAx pool 49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6 (hour starts, UTC):
  Fri 20:00 close 125.60 · Sat 128–131 · Sun 21:00 close **134.04** (the reading) · Mon 12:00 close
  135.26 · **Mon 15:00 close 168.04 on $5.48M volume**.

The weekend price tracked Friday's fall; the move came on Monday morning, after the reading.

## Layout shift

The first production audits of 9555646 failed one line, phone body text at 14 px (fixed in f0e424d).
The audit of f0e424d failed another: CLS 0.308 on tablet. It is intermittent (2 of 4 cold loads) and came
from the web-font swap: the lede, the miss text and the plate each lost a line when Instrument Sans
arrived. After a87e69b (fallback faces measured per weight and width, `ch` widths moved to `em`), with font
files delayed 1.5 s on cold loads of a local production build: CLS 0.0003 (320), 0.0009 (375), 0.0033
(768), 0.0010 (1024), 0.0008 (1440).

## Audit of the live page (verbatim)

```
PASS  Responds                                          200 https://offbell.vercel.app/
PASS  Readable without JavaScript                       635 words, h1 "Solana&#x27;s weekend price for US stocks, and how far it has missed M"
PASS  Thesis in the HTML                                "weekend price for US stocks"
PASS  Title                                             Offbell · Solana&#x27;s weekend price for US stocks, and how far it has missed Monday&#x27;s open.
PASS  Description                                       Every Sunday at 22:00 UTC, Offbell reads what five tokenised US stocks last traded at on S
PASS  Viewport tag                                      width=device-width, initial-scale=1
PASS  Pinch zoom allowed                                yes
PASS  Page language                                     set
PASS  Link preview image                                200 image/png https://offbell.vercel.app/opengraph-image?12e95ccad1544086
PASS  Large card on X                                   summary_large_image
PASS  Favicon                                           present
PASS  desktop: signature component visible              2284 ms after navigation, unthrottled
PASS  desktop: page stays at the top                    yes
PASS  desktop: sideways scroll                          0px
PASS  desktop: layout shift                             CLS 0
PASS  desktop: largest paint                            2208 ms, unthrottled
PASS  desktop: console and network                      clean
PASS  desktop: controls with no name                    0
PASS  desktop: text under 12px on the first screen      0
PASS  desktop: text cut off by its box                  0
WARN  tablet: signature component visible               2781 ms after navigation, unthrottled
PASS  tablet: page stays at the top                     yes
PASS  tablet: sideways scroll                           0px
PASS  tablet: layout shift                              CLS 0
PASS  tablet: largest paint                             1980 ms, unthrottled
PASS  tablet: console and network                       clean
PASS  tablet: controls with no name                     0
PASS  tablet: text under 12px on the first screen       0
PASS  tablet: text cut off by its box                   0
PASS  tablet: tap targets                               0 under 24px and crowded, 0 under 44px, of 15 controls
PASS  phone: signature component visible                2213 ms after navigation, unthrottled
PASS  phone: page stays at the top                      yes
PASS  phone: sideways scroll                            0px
PASS  phone: layout shift                               CLS 0
PASS  phone: largest paint                              1836 ms, unthrottled
PASS  phone: console and network                        clean
PASS  phone: controls with no name                      0
WARN  phone: text under 12px on the first screen        2
PASS  phone: text cut off by its box                    0
PASS  phone: headline fits                              32px over 3 lines (aim for 36-48px, 4 lines or fewer)
PASS  phone: body text size                             16px (16px or more)
PASS  phone: tap targets                                0 under 24px and crowded, 0 under 44px, of 15 controls
PASS  small-phone: signature component visible          2265 ms after navigation, unthrottled
PASS  small-phone: page stays at the top                yes
PASS  small-phone: sideways scroll                      0px
PASS  small-phone: layout shift                         CLS 0
PASS  small-phone: largest paint                        1788 ms, unthrottled
PASS  small-phone: console and network                  clean
PASS  small-phone: controls with no name                0
PASS  small-phone: text under 12px on the first screen  0
PASS  small-phone: text cut off by its box              0
PASS  small-phone: tap targets                          0 under 24px and crowded, 0 under 44px, of 15 controls
PASS  Type scales with clamp(), not the window          headline 32px on phone, 39px on tablet, 52px on desktop (x1.6; a scaled mockup grows x3.8)
PASS  Typefaces chosen, not defaulted                   display "Instrument Sans", text "Instrument Sans"
```

Re-run: `node ~/.claude/skills/hackathon/scripts/ui-audit.mjs https://offbell.vercel.app --phrase "weekend price for US stocks" --signature "#instrument"`
