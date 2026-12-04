# E-014: the README's checks, run against production

Run 2026-12-04 18:09 UTC from a clean shell. Every command below is copied from README.md; the output is verbatim.

## 1. Sunday price = CoinGecko candle
```
403.7671274228333
[
  1795986000,
  404.0346827249116,
  404.3609801338754,
  399.358418515427,
  403.7671274228333,
  29221.162620747484
]
```
`before_timestamp` 1795989599 = 2026-11-29 21:59:59 UTC, one second before the reading. The pro endpoint (`pro-api.coingecko.com/.../onchain/...`) answers 401 without a key, so the README uses GeckoTerminal, CoinGecko's public onchain API.

## 2. Fingerprint recompute
```
2026-11-30 MATCH b0156505b96bf9bf
```

## 3. Feed
```
{"count":65,"first":"2025-07-14","last":"2026-11-30","captures":{"recomputed":65}}
```

## 4. Tests with an empty environment
```
 Test Files  15 passed (15)
      Tests  111 passed (111)
```

## Figures quoted in the README, read from production
```
181 graded weekends across five stocks, 14 Jul 2025 to 30 Nov 2026.
88 of 181 graded weekends (49%), 14 Jul 2025 to 30 Nov 2026
Data by CoinGecko API
```
