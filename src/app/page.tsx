import Link from 'next/link';
import { Fragment } from 'react';
import { Instrument } from '@/components/instrument';
import { RecordSwarm } from '@/components/record-swarm';
import { SiteFoot, SiteNav } from '@/components/site-chrome';
import { RuleLink } from '@/components/rule-link';
import { StockKeys } from '@/components/stock-keys';
import { TickerProvider } from '@/components/ticker-context';
import { WeekBar, WeekStatus } from '@/components/week-bar';
import { BandNote, WeekendTable } from '@/components/weekend-table';
import { DISPLAY_ORDER, type Ticker } from '@/lib/coverage';
import { bps, fmtDate, fmtDateIn, fmtDayMonth, fmtNy, fmtUtc, mondayIso, usd } from '@/lib/format';
import { loadTrace, loadWeekends } from '@/lib/page-data';
import { buildRecord } from '@/lib/record';
import site from '@/lib/site.json';
import { featuredFrom, REASON_TEXT, type Trace } from '@/lib/view';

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
  // Every weekend drawn off the record's scale, widest first, each with what its own pool traded at as Friday closed: the
  // check on a reference close that looks wrong.
  const offScale = await Promise.all(
    graded
      .filter((g) => Math.abs(g.missBps) > 500)
      .sort((a, b) => Math.abs(b.missBps) - Math.abs(a.missBps))
      .map(async (g) => {
        const pool = docs.find((d) => d.monday === g.monday)?.readings.find((r) => r.ticker === g.t)?.poolRef.pool;
        const trace = pool ? await loadTrace(pool, g.monday) : null;
        return { ...g, poolAtClose: trace?.[0]?.[1] ?? null };
      }),
  );
  const refusals = DISPLAY_ORDER.flatMap((t) => record[t].refused.map((r) => ({ t, ...r })));
  const closer = DISPLAY_ORDER.reduce((n, t) => n + record[t].closer, 0);
  const friNearer = graded.filter((g) => Math.abs(g.fridayMissBps) < Math.abs(g.missBps)).length;
  const level = graded.length - closer - friNearer;
  const year = latest ? new Date(mondayIso(latest.monday)).getUTCFullYear() : new Date(readAt).getUTCFullYear();

  return (
    <TickerProvider initial={f?.rows[0]?.ticker ?? 'TSLA'}>
      <div className="wrap">
        <SiteNav />

        <main id="main">
        <div className="lead">
          <header className="intro">
            <h1>{site.thesis}</h1>
            {graded.length > 0 && (
              <p className="verdict">
                Across {graded.length} graded weekends ({fmtDate(mondayIso(firsts[0]))} to {fmtDate(mondayIso(lasts.at(-1)!))}), Sunday&rsquo;s price was{' '}
                <RuleLink to="closer">nearer Monday&rsquo;s open than Friday&rsquo;s close</RuleLink>{' '}
                <b className="sunwin">{closer} times</b> ({Math.round((closer / graded.length) * 100)}%); Friday&rsquo;s close was nearer <b>{friNearer} times</b>
                {level ? `, and they were level ${level === 1 ? 'once' : `${level} times`}` : ''}.
              </p>
            )}
            <WeekStatus renderedAt={readAt} />
          </header>
          <div className="about">
            <p className="lede">{site.lede}</p>
            <WeekBar renderedAt={readAt} />
          </div>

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
        </div>

        <div className="two">
          {f && (
            <section className="block" aria-labelledby="lw">
              <div className="bhead">
                <h2 id="lw">{f.graded ? 'Last weekend, all five' : 'This weekend, all five'}</h2>
                <p>
                  Read {fmtDayMonth(f.readingAt)}, {fmtUtc(f.readingAt)}
                  {f.graded ? ` · graded ${fmtNy(f.monOpenAt)}` : ` · graded ${fmtNy(f.monOpenAt)}, at the open`}. Tap a row to put it on the instrument, or{' '}
                  <Link href={`/weekend/${f.monday}`}>open this weekend&rsquo;s page</Link>.
                </p>
              </div>
              <WeekendTable f={f} />
              <BandNote />
            </section>
          )}

          <section className="block" aria-labelledby="cx" id="method">
            <div className="corr">
              <h2 id="cx">Refused weekends</h2>
              {refusals.length ? (
                <>
                  <p>No reading was printed for these weekends, and none of them counts in the record (<RuleLink to="refusals">the refusal rule</RuleLink>).</p>
                  {(['stale', 'thin', 'unavailable'] as const).map((reason) => {
                    const rs = refusals.filter((r) => r.reason === reason);
                    if (!rs.length) return null;
                    return (
                      <p key={reason}>
                        {REASON_TEXT[reason]}{' '}
                        {DISPLAY_ORDER.filter((t) => rs.some((r) => r.t === t)).map((t, i) => (
                          <Fragment key={t}>
                            {i ? '; ' : ''}
                            <b>{t}</b>{' '}
                            {rs.filter((r) => r.t === t).map((r, j) => (
                              <Fragment key={r.monday}>
                                {j ? ', ' : ''}
                                <Link href={`/weekend/${r.monday}`}>{fmtDateIn(mondayIso(r.monday), year)}</Link>
                              </Fragment>
                            ))}
                          </Fragment>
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
              <h2>How each reading is made</h2>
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
              <p className="mfull">
                <Link href="/method">The whole method</Link>: the reading rule, the maths, refusals, sources and their limits, with a worked example.
              </p>
            </div>
          </section>
        </div>

        {graded.length > 0 && (
          <section className="block" id="record" aria-labelledby="rec">
            <div className="bhead">
              <h2 id="rec">The record</h2>
              <p>
                {graded.length} graded weekends across five stocks, {fmtDate(mondayIso(firsts[0]))} to {fmtDate(mondayIso(lasts.at(-1)!))}. Each dot is one
                weekend, placed by <RuleLink to="miss">how far Sunday&rsquo;s price missed the open</RuleLink>, and filled amber when Sunday&rsquo;s price was{' '}
                <RuleLink to="closer">nearer the open than Friday&rsquo;s close</RuleLink>. The median miss ignores direction.
              </p>
            </div>
            <div className="screen">
              <RecordSwarm record={record} latest={latest?.monday ?? null} />
              <p className="mc-key">
                <span><i className="k-sd" />Sunday nearer the open than Friday&rsquo;s close</span>
                <span><i className="k-sd hollow" />Friday&rsquo;s close nearer</span>
                <span><i className="k-last" />The latest weekend</span>
              </p>
              {offScale.map((w) => (
                <p className="rnote" key={`${w.t}${w.monday}`}>
                  Off the scale:{' '}
                  <b>
                    {w.t}, <Link href={`/weekend/${w.monday}`}>weekend to {fmtDateIn(mondayIso(w.monday), year)}</Link>, {bps(w.missBps)}.
                  </b>{' '}
                  Friday closed at {usd(w.friClose)}, Monday opened at {usd(w.monOpen)}, and Sunday&rsquo;s price was {usd(w.sunday)}.
                  {w.poolAtClose != null &&
                    ` ${w.t}x's own pool traded at ${usd(w.poolAtClose)} as Friday closed${Math.abs(w.poolAtClose / w.friClose - 1) < 0.01 ? ', which agrees with the close' : ''}.`}
                </p>
              ))}
              {offScale.length > 0 && (
                <p className="rnote">
                  A weekend price only carries what was known by Sunday night. How a miss this wide is checked:{' '}
                  <RuleLink to="limits">the limits of the reference prices</RuleLink>.
                </p>
              )}
              <p className="rnote">
                {live
                  ? `${live} weekend${live === 1 ? '' : 's'} captured live with a devnet fingerprint; the rest are recomputed from the same CoinGecko candles and labelled so.`
                  : 'All of these are recomputed from CoinGecko candles. Live capture, with a devnet fingerprint published before the open, starts with the next Sunday reading.'}{' '}
                <RuleLink to="proof">Live and recomputed</RuleLink>.
              </p>
            </div>
            <div className="stocknav">
              <p className="lbl">Every weekend, one stock at a time</p>
              <StockKeys label="Every weekend, by stock" />
            </div>
          </section>
        )}

        </main>

        <SiteFoot readAt={readAt} jupiter={latest?.readings.some((r) => r.size) ?? false} />
      </div>
    </TickerProvider>
  );
}
