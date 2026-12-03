"""Variant: xStock price at Sunday 21:00 UTC (before CME equity futures reopen at 18:00 ET = 22:00/23:00 UTC,
and long before US pre-market). Monday sessions only. Uses cached GT candles + Yahoo daily."""
import json, sys, time, statistics, os
OUT = sys.argv[1] if len(sys.argv) > 1 else 'spike-sunday-tape.json'
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'weekend_spike.py')).read().split('results = {}')[0]
exec(src)
out = {}
for sym, pool in POOLS.items():
    hrs = hourly(pool); bars = daily(sym); rows = []
    for (t0, o0, c0), (t1, o1, c1) in zip(bars, bars[1:]):
        if time.gmtime(t1).tm_wday != 0 or time.gmtime(t0).tm_wday != 4:
            continue  # plain Fri -> Mon weekends only
        sun = (t1 // 86400) * 86400 - 3 * 3600  # Sunday 21:00 UTC
        pre = next((hrs[sun - k*3600] for k in range(0, 8) if sun - k*3600 in hrs and hrs[sun - k*3600][1] >= 200), None)
        if not pre: continue
        rows.append((pre[0] / c0 - 1, o1 / c0 - 1))
    if len(rows) < 5: out[sym] = {'n': len(rows)}; continue
    out[sym] = {'n': len(rows),
        'direction_hit_when_gap_gt_25bps': round(sum((p>0)==(a>0) for p,a in rows if abs(a)>0.0025)/max(1,sum(abs(a)>0.0025 for p,a in rows)),2),
        'corr': round(statistics.correlation([p for p,a in rows],[a for p,a in rows]),2),
        'mae_bps_sunday_tape': round(statistics.mean(abs(p-a) for p,a in rows)*1e4),
        'mae_bps_naive_zero_gap': round(statistics.mean(abs(a) for p,a in rows)*1e4)}
    print(sym, out[sym], flush=True)
json.dump(out, open(OUT, 'w'), indent=1)
