# E-001 · Weekend spike · 2026-12-03

**Question:** does the price of tokenized US stocks (xStocks) in Solana pools, while NYSE is closed, carry information about Monday's official open?

**Data (read-only, no keys):**
- Hourly candles from GeckoTerminal's public API (Coingecko's onchain data), deepest USDC pool per ticker (liquidity on 2026-12-03): TSLAx `8aDaBQkTrS6HVMjyc6EZebgdiaXhLYGriDWKWWp1NpFF` ($2.17M), NVDAx `49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6` ($2.51M), SPYx `6truu3rZuiB9rKQg4VYC3Dt3QwV7DgwGqXrYUcrvnDDE` ($1.96M), QQQx `GMjGLWzvK75LPetrgAmdeXnvxc4fUuQPwJxeQqTDU1aG` ($2.30M), AAPLx `CKwJZwm7oj3nu4653N1EpDrqXbXAYXoPFiPeEnLouF8y` ($0.31M). The free endpoint returned 4,996 hourly candles per pool (back to April/May 2026).
- Official daily open/close from Yahoo's chart API (unofficial source; to be replaced or cross-checked).

**Method:** the miss is `xStock price / Friday close − 1` against `Monday open / Friday close − 1`. The baseline ("no gap") assumes Monday opens at Friday's close. Error is mean absolute error in basis points.

## Variant B: Sunday 21:00 UTC, Friday → Monday weekends only (the reading Offbell uses, D-002)
~~~text
TSLA {'n': 26, 'direction_hit_when_gap_gt_25bps': 0.57, 'corr': 0.63, 'mae_bps_sunday_tape': 132, 'mae_bps_naive_zero_gap': 136}
NVDA {'n': 26, 'direction_hit_when_gap_gt_25bps': 0.68, 'corr': 0.86, 'mae_bps_sunday_tape': 235, 'mae_bps_naive_zero_gap': 277}
SPY {'n': 27, 'direction_hit_when_gap_gt_25bps': 0.76, 'corr': 0.79, 'mae_bps_sunday_tape': 65, 'mae_bps_naive_zero_gap': 59}
QQQ {'n': 26, 'direction_hit_when_gap_gt_25bps': 0.74, 'corr': 0.75, 'mae_bps_sunday_tape': 88, 'mae_bps_naive_zero_gap': 103}
AAPL {'n': 25, 'direction_hit_when_gap_gt_25bps': 0.62, 'corr': 0.27, 'mae_bps_sunday_tape': 61, 'mae_bps_naive_zero_gap': 54}
~~~

## Variant A: last hourly candle before the open, any closure (not used: overlaps US pre-market)
~~~text
TSLA {'n': 30, 'direction_hit': 0.9, 'corr': 0.94, 'mae_bps_xstock': 45, 'mae_bps_naive_zero_gap': 132, 'first': '2026-05-11', 'last': '2026-11-30'}
NVDA {'n': 30, 'direction_hit': 0.9, 'corr': 1.0, 'mae_bps_xstock': 54, 'mae_bps_naive_zero_gap': 248, 'first': '2026-05-11', 'last': '2026-11-30'}
SPY {'n': 26, 'direction_hit': 0.54, 'corr': 0.95, 'mae_bps_xstock': 61, 'mae_bps_naive_zero_gap': 53, 'first': '2026-04-27', 'last': '2026-11-30'}
QQQ {'n': 30, 'direction_hit': 0.8, 'corr': 0.99, 'mae_bps_xstock': 36, 'mae_bps_naive_zero_gap': 98, 'first': '2026-05-11', 'last': '2026-11-30'}
AAPL {'n': 12, 'direction_hit': 0.75, 'corr': 0.65, 'mae_bps_xstock': 57, 'mae_bps_naive_zero_gap': 63, 'first': '2026-05-18', 'last': '2026-11-30'}
~~~

**Reading:** on Sunday the signal is real but modest. It correlates 0.63–0.86 with the gap on TSLA, NVDA, SPY and QQQ, and its error is below the no-gap baseline on TSLA, NVDA and QQQ. On SPY and AAPL its error is above the baseline. n ≈ 26 weekends, no confidence intervals yet.

**Re-run** (from the repo root; the first run fetches about 25 pages at the free rate limit, then caches):
~~~bash
python3 -I scripts/spike/weekend_spike.py out-preopen.json
python3 -I scripts/spike/sunday_variant.py out-sunday.json
~~~
Both runs reproduced these numbers exactly on 2026-12-03 from cached candles.
