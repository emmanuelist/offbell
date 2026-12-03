"""Spike: does the onchain xStock price before the open predict the official open after a market closure?
Data: GeckoTerminal free API (CoinGecko onchain backend) hourly OHLCV; Yahoo daily bars for official open/close.
Read-only, no keys."""
import json, time, urllib.request, statistics, sys

GT = "https://api.geckoterminal.com/api/v2/networks/solana/pools/{}/ohlcv/hour?aggregate=1&limit=1000&currency=usd&before_timestamp={}"
POOLS = {  # deepest USDC pool per ticker, from GT search 2026-12-03
    "TSLA": "8aDaBQkTrS6HVMjyc6EZebgdiaXhLYGriDWKWWp1NpFF",
    "NVDA": "49iMatQtoyabsYAQc8GafVq6aeBFVDxSRH44oiatyyw6",
    "SPY": "6truu3rZuiB9rKQg4VYC3Dt3QwV7DgwGqXrYUcrvnDDE",
    "QQQ": "GMjGLWzvK75LPetrgAmdeXnvxc4fUuQPwJxeQqTDU1aG",
    "AAPL": "CKwJZwm7oj3nu4653N1EpDrqXbXAYXoPFiPeEnLouF8y",
}

def get(url, ua=None):
    req = urllib.request.Request(url, headers={"User-Agent": ua or "research-spike", "Accept": "application/json"})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429:
                print("HTTP", e.code, url[:120], e.read()[:200], file=sys.stderr)
                raise
            time.sleep(20 * (attempt + 1))
    raise RuntimeError("rate limited: " + url)

def hourly(pool, pages=5):
    import os
    cache = os.path.join(os.environ.get('SPIKE_CACHE', '.'), f'cache_{pool}.json')
    if os.path.exists(cache):
        return {int(k): tuple(v) for k, v in json.load(open(cache)).items()}
    out, before = {}, int(time.time())
    for _ in range(pages):
        d = get(GT.format(pool, before))
        rows = d["data"]["attributes"]["ohlcv_list"]
        if not rows:
            break
        for t, o, h, l, c, v in rows:
            out[t] = (c, v)
        before = min(r[0] for r in rows)
        time.sleep(2.5)  # free tier: 30 calls/min
    json.dump(out, open(cache, 'w'))
    print(pool[:6], 'hours', len(out), time.strftime('%Y-%m-%d', time.gmtime(min(out))) if out else '-', flush=True)
    return out

def daily(sym):
    d = get(f"https://query1.finance.yahoo.com/v8/finance/chart/{sym}?interval=1d&range=1y", ua="Mozilla/5.0")["chart"]["result"][0]
    q = d["indicators"]["quote"][0]
    return [(t, o, c) for t, o, c in zip(d["timestamp"], q["open"], q["close"]) if o and c]

results = {}
for sym, pool in POOLS.items():
    hrs = hourly(pool)
    bars = daily(sym)
    rows = []
    for (t0, o0, c0), (t1, o1, c1) in zip(bars, bars[1:]):
        if t1 - t0 < 2.5 * 86400:  # only sessions after a closure (weekend/holiday)
            continue
        pre = hrs.get((t1 // 3600) * 3600 - 3600)  # last full hourly candle that closes before the official open
        if not pre or pre[1] < 1000:  # skip if no candle or under $1k volume in that hour
            continue
        pred, act = pre[0] / c0 - 1, o1 / c0 - 1
        rows.append((t1, pred, act))
    if len(rows) < 5:
        results[sym] = {"n": len(rows)}
        continue
    hit = sum(1 for _, p, a in rows if (p > 0) == (a > 0)) / len(rows)
    mae_model = statistics.mean(abs(p - a) for _, p, a in rows)
    mae_naive = statistics.mean(abs(a) for _, p, a in rows)
    corr = statistics.correlation([p for _, p, a in rows], [a for _, p, a in rows])
    results[sym] = {"n": len(rows), "direction_hit": round(hit, 2), "corr": round(corr, 2),
                    "mae_bps_xstock": round(mae_model * 1e4), "mae_bps_naive_zero_gap": round(mae_naive * 1e4),
                    "first": time.strftime("%Y-%m-%d", time.gmtime(rows[0][0])), "last": time.strftime("%Y-%m-%d", time.gmtime(rows[-1][0]))}
    print(sym, results[sym], flush=True)

json.dump(results, open(sys.argv[1] if len(sys.argv) > 1 else 'spike-weekend-gap.json', "w"), indent=1)
