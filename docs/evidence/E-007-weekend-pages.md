# E-007 · Weekend pages in production

Captured 2026-12-04 ~01:35 UTC against https://offbell.vercel.app at 66e3011.

## Every stored weekend: page and share card

Mondays listed from the Blob store (`weekends/`, 65 documents). For each: `GET /weekend/{monday}` and `GET /weekend/{monday}/opengraph-image`. Result: **checked 65, failures 0** (all 200).

```
2025-07-14 2025-07-21 2025-07-28 2025-08-04 2025-08-11 2025-08-18 2025-08-25 2025-09-08 2025-09-15 2
025-09-22 2025-09-29 2025-10-06 2025-10-13 2025-10-20 2025-10-27 2025-11-03 2025-11-10 2025-11-17 20
25-11-24 2025-12-01 2025-12-08 2025-12-15 2025-12-22 2025-12-29 2026-01-05 2026-01-12 2026-01-26 202
6-02-02 2026-02-09 2026-02-23 2026-03-02 2026-03-09 2026-03-16 2026-03-23 2026-03-30 2026-04-13 2026
-04-20 2026-04-27 2026-05-04 2026-05-11 2026-05-18 2026-06-01 2026-06-08 2026-06-15 2026-06-29 2026-
07-13 2026-07-20 2026-07-27 2026-08-03 2026-08-10 2026-08-17 2026-08-24 2026-08-31 2026-09-14 2026-0
9-21 2026-09-28 2026-10-05 2026-10-12 2026-10-19 2026-10-26 2026-11-02 2026-11-09 2026-11-16 2026-11
-23 2026-11-30
```

Spot checks: `/weekend/2026-11-23` title "Fri 20 → Mon 23 Nov 2026 · Offbell", canonical `https://offbell.vercel.app/weekend/2026-11-23`, og:image `/weekend/2026-11-23/opengraph-image`. `/weekend/2025-07-14/opengraph-image` draws that weekend (AAPLx, −17 bps missed, closer than Friday's close).

Unknown weekend (`/weekend/2026-12-14`): the not-found page with `noindex`, HTTP 200 on Vercel (streamed shell; see CONTEXT).

## ui-audit, /weekend/2026-11-23 (local production build, 2026-12-04)

```
PASS  Responds                                          200 http://localhost:3000/weekend/2026-11-23
PASS  Readable without JavaScript                       389 words, h1 "Fri 20 → Mon 23 Nov 2026"
PASS  Thesis in the HTML                                "Mon 23 Nov 2026"
PASS  Title                                             Fri 20 → Mon 23 Nov 2026 · Offbell
PASS  Description                                       Sunday’s price was nearer Monday’s open than Friday’s close for 5 of 5 stocks. The widest 
PASS  Viewport tag                                      width=device-width, initial-scale=1
PASS  Pinch zoom allowed                                yes
PASS  Page language                                     set
PASS  Link preview image                                200 image/png http://localhost:3000/weekend/2026-11-23/opengraph-image?dd33fde0e9515650
PASS  Large card on X                                   summary_large_image
PASS  Favicon                                           present
PASS  desktop: signature component visible              257 ms after navigation, unthrottled
PASS  desktop: page stays at the top                    yes
PASS  desktop: sideways scroll                          0px
PASS  desktop: layout shift                             CLS 0
PASS  desktop: largest paint                            180 ms, unthrottled
PASS  desktop: console and network                      clean
PASS  desktop: controls with no name                    0
PASS  desktop: text under 12px on the first screen      0
PASS  desktop: text cut off by its box                  0
PASS  tablet: signature component visible               134 ms after navigation, unthrottled
PASS  tablet: page stays at the top                     yes
PASS  tablet: sideways scroll                           0px
PASS  tablet: layout shift                              CLS 0
PASS  tablet: largest paint                             96 ms, unthrottled
PASS  tablet: console and network                       clean
PASS  tablet: controls with no name                     0
PASS  tablet: text under 12px on the first screen       0
PASS  tablet: text cut off by its box                   0
PASS  tablet: tap targets                               0 under 24px and crowded, 0 under 44px, of 17 controls
PASS  phone: signature component visible                375 ms after navigation, unthrottled
PASS  phone: page stays at the top                      yes
PASS  phone: sideways scroll                            0px
PASS  phone: layout shift                               CLS 0
PASS  phone: largest paint                              352 ms, unthrottled
PASS  phone: console and network                        clean
PASS  phone: controls with no name                      0
WARN  phone: text under 12px on the first screen        6
PASS  phone: text cut off by its box                    0
PASS  phone: headline fits                              32px over 1 lines (aim for 36-48px, 4 lines or fewer)
PASS  phone: body text size                             16px (16px or more)
PASS  phone: tap targets                                0 under 24px and crowded, 0 under 44px, of 17 controls
PASS  small-phone: signature component visible          377 ms after navigation, unthrottled
PASS  small-phone: page stays at the top                yes
PASS  small-phone: sideways scroll                      0px
PASS  small-phone: layout shift                         CLS 0
PASS  small-phone: largest paint                        348 ms, unthrottled
PASS  small-phone: console and network                  clean
PASS  small-phone: controls with no name                0
PASS  small-phone: text under 12px on the first screen  0
PASS  small-phone: text cut off by its box              0
PASS  small-phone: tap targets                          0 under 24px and crowded, 0 under 44px, of 17 controls
PASS  Type scales with clamp(), not the window          headline 32px on phone, 39px on tablet, 52px on desktop (x1.6; a scaled mockup grows x3.8)
PASS  Typefaces chosen, not defaulted                   display "Instrument Sans", text "Instrument Sans"
```
