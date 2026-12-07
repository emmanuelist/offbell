// One weekend, permanently: all five stocks on the instrument, the table, and how the weekend was recorded
// (live or recomputed, its fingerprint, and the devnet memo published before the open).
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Instrument } from '@/components/instrument';
import { ProofCheck } from '@/components/proof-check';
import { SiteFoot, SiteNav } from '@/components/site-chrome';
import { TickerProvider } from '@/components/ticker-context';
import { BandNote, WeekendTable } from '@/components/weekend-table';
import { bps, devnetTx, fmtDate, fmtDayMonth, fmtNy, fmtShortDate, fmtUtc, fmtWeekend, int, mondayIso } from '@/lib/format';
import { loadTraces } from '@/lib/page-data';
import { buildRecord } from '@/lib/record';
import { MEMO_PREFIX, WEEKEND_NS } from '@/lib/store';
import site from '@/lib/site.json';
import { fridayOf } from '@/lib/time';
import { featuredFrom, neighbours, summaryOf } from '@/lib/view';
import { loadWeekend } from '@/lib/weekend-page';

export async function generateMetadata({ params }: PageProps<'/weekend/[monday]'>): Promise<Metadata> {
  const { monday } = await params;
  const { doc, docs } = await loadWeekend(monday);
  if (!doc) return { title: `Not found · ${site.name}` };
  const title = `${fmtWeekend(monday, fridayOf(monday))} · ${site.name}`;
  const description = summaryOf(featuredFrom(doc, buildRecord(docs), {}), bps);
  return {
    title,
    description,
    alternates: { canonical: `/weekend/${monday}` },
    openGraph: { title, description, type: 'article' },
    twitter: { card: 'summary_large_image', title, description },
  };
}

// The nav is the shell every weekend link shares; the weekend itself reads the URL, so it streams in
// behind a placeholder shaped like the page (instant navigations, Next 16.3+).
export default function WeekendPage({ params }: PageProps<'/weekend/[monday]'>) {
  return (
    <div className="wrap">
      <SiteNav />
      <Suspense fallback={<WeekendPlaceholder />}>
        <Weekend params={params} />
      </Suspense>
    </div>
  );
}

function WeekendPlaceholder() {
  return (
    <div aria-busy="true">
      <header className="intro">
        <div>
          <div className="ph ph-h1" />
          <div className="ph ph-lede" />
        </div>
        <div className="pager"><div className="pg none" /><div className="pg none" /></div>
      </header>
      <section className="device" aria-label="Loading the weekend"><div className="screen ph-screen" /></section>
    </div>
  );
}

async function Weekend({ params }: { params: PageProps<'/weekend/[monday]'>['params'] }) {
  const { monday } = await params;
  const { doc, docs, readAt } = await loadWeekend(monday);
  if (!doc) notFound();
  const f = featuredFrom(doc, buildRecord(docs), await loadTraces(doc));
  const { earlier, later } = neighbours(docs.map((d) => d.monday), monday);
  const live = doc.capture === 'live';
  const sized = doc.readings.some((r) => r.size);

  return (
    <TickerProvider initial={f.rows[0]?.ticker ?? 'TSLA'} available={f.rows.map((r) => r.ticker)}>
      <main id="main">
        <header className="intro">
          <div>
            <h1>{fmtWeekend(monday, fridayOf(monday))}</h1>
            <p className="hmeta">{WEEKEND_NS === 'rehearsal' ? 'Rehearsal store, local only · ' : ''}{live ? 'Captured live' : 'Recomputed from candles'}</p>
            <p className="lede">{summaryOf(f, bps)}</p>
          </div>
          <nav className="pager" aria-label="Other weekends">
            {earlier ? (
              <Link className="pg" href={`/weekend/${earlier}`} rel="prev">
                <span className="lbl">&larr; Earlier</span>
                <b>Weekend to {fmtShortDate(mondayIso(earlier))}</b>
              </Link>
            ) : (
              <span className="pg none"><span className="lbl">Earlier</span><b>The first weekend kept</b></span>
            )}
            {later ? (
              <Link className="pg next" href={`/weekend/${later}`} rel="next">
                <span className="lbl">Later &rarr;</span>
                <b>Weekend to {fmtShortDate(mondayIso(later))}</b>
              </Link>
            ) : (
              <Link className="pg next" href="/">
                <span className="lbl">No later weekend yet</span>
                <b>The front page</b>
              </Link>
            )}
          </nav>
        </header>

        {f.rows.length ? (
          <Instrument f={f} renderedAt={readAt} />
        ) : (
          <section className="device" id="instrument" aria-label="Weekend instrument">
            <div className="screen"><p className="nodata">This weekend was stored with no readings.</p></div>
          </section>
        )}

        <div className="two">
          <section className="block" aria-labelledby="all">
            <div className="bhead">
              <h2 id="all">All five</h2>
              <p>
                Read {fmtDayMonth(f.readingAt)}, {fmtUtc(f.readingAt)} · {f.graded ? 'graded' : 'graded at the open,'} {fmtNy(f.monOpenAt)}. Tap a row to put it on the instrument.
              </p>
            </div>
            <WeekendTable f={f} />
            <BandNote />
          </section>

          <section className="block" aria-labelledby="kept">
            <div className="corr kept">
              <h3 id="kept">How this weekend was recorded</h3>
              <dl>
                <div>
                  <dt className="lbl">Reading</dt>
                  <dd>
                    {live
                      ? `Taken live at ${fmtUtc(doc.readingAt)} on ${fmtDayMonth(doc.readingAt)}, from CoinGecko onchain data.`
                      : `Recomputed on ${fmtDate(doc.readAt)} from CoinGecko candles and trades, after the weekend. Nothing was published before the open.`}
                  </dd>
                </div>
                <div>
                  <dt className="lbl">Grade</dt>
                  <dd>
                    {doc.gradedAt
                      ? `Against the official open, ${fmtNy(f.monOpenAt)}; graded ${fmtDayMonth(doc.gradedAt)}, ${fmtUtc(doc.gradedAt)}.`
                      : `Due at the official open, ${fmtNy(f.monOpenAt)}.`}
                  </dd>
                </div>
                <div>
                  <dt className="lbl">Fingerprint</dt>
                  <dd>
                    {doc.fingerprint ? (
                      <>
                        <code className="hash">{doc.fingerprint}</code>
                        <small>SHA-256 of the readings, before any grade was added.</small>
                      </>
                    ) : (
                      'Not yet taken.'
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="lbl">Published before the open</dt>
                  <dd>
                    {doc.proof ? (
                      <>
                        <a href={devnetTx(doc.proof.signature)} target="_blank" rel="noreferrer">
                          Solana devnet memo, slot {int(doc.proof.slot)}
                        </a>
                        , {fmtDayMonth(doc.proof.blockTime)} {fmtUtc(doc.proof.blockTime)}.
                        <ProofCheck monday={doc.monday} signature={doc.proof.signature} prefix={MEMO_PREFIX} />
                      </>
                    ) : live ? (
                      'Memo pending.'
                    ) : (
                      'No: a recomputed weekend has no memo.'
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        </div>
      </main>

      <SiteFoot readAt={readAt} jupiter={sized} />
    </TickerProvider>
  );
}
