import Link from 'next/link';
import { Instrument } from '@/components/instrument';
import { Logo } from '@/components/logo';
import { RecordSwarm } from '@/components/record-swarm';
import { TickerProvider } from '@/components/ticker-context';
import { WeekBar } from '@/components/week-bar';
import { WeekendTable } from '@/components/weekend-table';
import { DISPLAY_ORDER, type Ticker } from '@/lib/coverage';
import { bps, fmtDate, fmtDayMonth, fmtNy, fmtShortDate, fmtUtc, mondayIso, usd } from '@/lib/format';
import { loadTrace, loadWeekends } from '@/lib/page-data';
import { MIN_CANDLE_VOLUME_USD, MIN_DEPTH_USD } from '@/lib/reading';
import { buildRecord } from '@/lib/record';
import site from '@/lib/site.json';
import { featuredFrom, type Trace } from '@/lib/view';

const REASON_TEXT = {
  stale: `The pool had under $${MIN_CANDLE_VOLUME_USD} of trades in every hour of the eight before 22:00 UTC: too thin to trust.`,
  thin: `The pool held under $${MIN_DEPTH_USD.toLocaleString('en-US')} of liquidity when read.`,
  unavailable: 'A source failed when the reading was due.',
} as const;

export default async function Home() {
  const { docs, readAt, error } = await loadWeekends();
  const record = buildRecord(docs);
  const latest = [...docs].sort((a, b) => b.monday.localeCompare(a.monday))[0] ?? null;
  const traces: Partial<Record<Ticker, Trace | null>> = latest
    ? Object.fromEntries(await Promise.all(latest.readings.map(async (r) => [r.ticker, await loadTrace(r.poolRef.pool, latest.monday)] as const)))
    : {};
  const f = latest ? featuredFrom(latest, record, traces) : null;

  const graded = DISPLAY_ORDER.flatMap((t) => record[t].graded.map((g) => ({ t, ...g })));
  const firsts = DISPLAY_ORDER.map((t) => record[t].first).filter((m): m is string => m != null).sort();
  const lasts = DISPLAY_ORDER.map((t) => record[t].last).filter((m): m is string => m != null).sort();
  const live = docs.filter((d) => d.capture === 'live').length;
  const widest = [...graded].sort((a, b) => Math.abs(b.missBps) - Math.abs(a.missBps))[0];
  const refusals = DISPLAY_ORDER.flatMap((t) => record[t].refused.map((r) => ({ t, ...r })));

  return (
    <TickerProvider initial={f?.rows[0]?.ticker ?? 'TSLA'}>
      <div className="wrap">
        <nav className="nav" aria-label="Main">
          <Link className="brand" href="/" aria-label="Offbell, home"><Logo /></Link>
          <ul>
            <li><a href="#record">Record</a></li>
            <li><a href="#method">Method</a></li>
          </ul>
        </nav>

        <header className="intro">
          <div>
            <h1>{site.thesis}</h1>
            <p className="lede">{site.lede}</p>
          </div>
          <WeekBar renderedAt={readAt} />
        </header>

        {f ? (
          <Instrument f={f} renderedAt={readAt} />
        ) : (
          <section className="device" id="instrument" aria-label="Weekend instrument">
            <div className="screen">
              <p className="nodata">
                {error
                  ? `The weekend store couldn't be read at ${fmtUtc(readAt)}. Nothing is lost; this page tries again within minutes.`
                  : 'No weekend has been read yet. The first reading is taken Sunday at 22:00 UTC.'}
              </p>
            </div>
          </section>
        )}

        <div className="two">
          {f && (
            <section className="block" aria-labelledby="lw">
              <div className="bhead">
                <h2 id="lw">{f.graded ? 'Last weekend, all five' : 'This weekend, all five'}</h2>
                <p>
                  Read {fmtDayMonth(f.readingAt)}, {fmtUtc(f.readingAt)}
                  {f.graded ? ` · graded ${fmtNy(f.monOpenAt)}` : ` · graded ${fmtNy(f.monOpenAt)}, at the open`}. Tap a row to put it on the instrument.
                </p>
              </div>
              <WeekendTable f={f} />
              <p className="tnote">
                Sunday and Open are moves against Friday&rsquo;s close. Missed by is Sunday&rsquo;s price against Monday&rsquo;s open: on the mark under 25 bps,
                near 25&ndash;100, wide over 100.
              </p>
            </section>
          )}

          <section className="block" aria-labelledby="cx" id="method">
            <div className="corr">
              <h3 id="cx">Corrections</h3>
              {refusals.length ? (
                <>
                  <p>No reading was printed for these weekends, and none of them counts in the record.</p>
                  {(['stale', 'thin', 'unavailable'] as const).map((reason) => {
                    const rs = refusals.filter((r) => r.reason === reason);
                    if (!rs.length) return null;
                    return (
                      <p key={reason}>
                        {REASON_TEXT[reason]}{' '}
                        {DISPLAY_ORDER.filter((t) => rs.some((r) => r.t === t)).map((t, i) => (
                          <span key={t}>
                            {i ? '; ' : ''}
                            <b>{t}</b> {rs.filter((r) => r.t === t).map((r) => fmtShortDate(mondayIso(r.monday))).join(', ')}
                          </span>
                        ))}
                        .
                      </p>
                    );
                  })}
                </>
              ) : (
                <p>No reading has been refused yet.</p>
              )}
              <p>Weekends with a US market holiday on the Friday or the Monday are skipped, not refused.</p>
            </div>
            <div className="method">
              <h3>How each reading is made</h3>
              <ol>
                <li><span><b>Friday&rsquo;s close</b>The official close, the baseline for every percentage.</span></li>
                <li>
                  <span>
                    <b>Sunday&rsquo;s reading, 22:00 UTC</b>What the xStock last traded at on Solana in the hour to 22:00 UTC, from its deepest pool,
                    before US futures reopen. Refused if the pool is too quiet or too thin. Live readings are fingerprinted on Solana devnet before Monday.
                  </span>
                </li>
                <li><span><b>Monday&rsquo;s open</b>The official open at 9:30 New York. The miss is the gap between the two, in basis points.</span></li>
              </ol>
            </div>
          </section>
        </div>

        {graded.length > 0 && (
          <section className="block" id="record" aria-labelledby="rec">
            <div className="bhead">
              <h2 id="rec">The record</h2>
              <p>
                {graded.length} graded weekends across five stocks, {fmtDate(mondayIso(firsts[0]))} to {fmtDate(mondayIso(lasts.at(-1)!))}. Each dot is one
                weekend, placed by how far Sunday&rsquo;s price missed the open; red is the latest. &ldquo;Closer&rdquo; counts weekends where Sunday&rsquo;s price
                was nearer the open than Friday&rsquo;s close.
              </p>
            </div>
            <div className="screen">
              <RecordSwarm record={record} latest={latest?.monday ?? null} />
              {widest && Math.abs(widest.missBps) > 500 && (
                <p className="rnote">
                  Off the scale: <b>{widest.t}, weekend of {fmtShortDate(mondayIso(widest.monday))}, {bps(widest.missBps)}.</b> Friday closed at {usd(widest.friClose)},
                  Monday opened at {usd(widest.monOpen)}, and Sunday&rsquo;s price was {usd(widest.sunday)}. A weekend price only carries what was known by Sunday night.
                </p>
              )}
              <p className="rnote">
                {live
                  ? `${live} weekend${live === 1 ? '' : 's'} captured live with a devnet fingerprint; the rest are recomputed from the same CoinGecko candles and labelled so.`
                  : 'All of these are recomputed from CoinGecko candles. Live capture, with a devnet fingerprint published before the open, starts with the next Sunday reading.'}
              </p>
            </div>
          </section>
        )}

        <footer className="foot">
          <p>
            <b>
              Data by{' '}
              <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API</a>.
            </b>{' '}
            Onchain prices, candles, trades and pool depth for xStocks pools on Solana. Friday closes and Monday opens: Yahoo Finance chart data.
          </p>
          <p>
            Readings, misses, bands, counts and corrections are <b>Offbell&rsquo;s own measurement</b>, not CoinGecko&rsquo;s. Weekend store read {fmtShortDate(readAt)}, {fmtUtc(readAt)}.
          </p>
        </footer>
      </div>
    </TickerProvider>
  );
}
