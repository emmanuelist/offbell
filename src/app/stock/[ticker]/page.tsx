// One stock, every weekend: the miss over time against Friday's close, every graded and refused weekend, and the
// pool the readings come from, with its depth read from CoinGecko now.
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { DotNum } from '@/components/dot-num';
import { MissChart } from '@/components/miss-chart';
import { SiteFoot, SiteNav } from '@/components/site-chrome';
import { RuleLink } from '@/components/rule-link';
import { StockKeys } from '@/components/stock-keys';
import { StockTable } from '@/components/stock-table';
import { compactUsd, fmtDate, fmtShortDate, fmtUtc, geckoPool, int, mondayIso, solscanToken } from '@/lib/format';
import { loadPoolNow, loadWeekends } from '@/lib/page-data';
import { MIN_DEPTH_USD } from '@/lib/reading';
import site from '@/lib/site.json';
import { stockSlug, stockSummary, stockView, tickerFromSlug } from '@/lib/stock';
import { REASON_RULE, REASON_TEXT } from '@/lib/view';

const day = (monday: string) => fmtDate(mondayIso(monday));

export async function generateMetadata({ params }: PageProps<'/stock/[ticker]'>): Promise<Metadata> {
  const t = tickerFromSlug((await params).ticker);
  if (!t) return { title: `Not found · ${site.name}` };
  const v = stockView((await loadWeekends()).docs, t);
  const title = `${v.name} (${t}) on Solana, every weekend · ${site.name}`;
  const description = stockSummary(v, day);
  return {
    title,
    description,
    alternates: { canonical: `/stock/${stockSlug(t)}` },
    openGraph: { title, description },
    twitter: { card: 'summary_large_image', title, description },
  };
}

// As on the weekend pages: the nav is the shell, and the stock streams in behind a placeholder of its shape.
export default function StockPage({ params }: PageProps<'/stock/[ticker]'>) {
  return (
    <div className="wrap">
      <SiteNav />
      <Suspense fallback={<StockPlaceholder />}>
        <Stock params={params} />
      </Suspense>
    </div>
  );
}

function StockPlaceholder() {
  return (
    <div aria-busy="true">
      <header className="intro">
        <div>
          <div className="ph ph-h1" />
          <div className="ph ph-lede" />
        </div>
        <div className="ph" style={{ height: '3.25rem' }} />
      </header>
      <section className="device" aria-label="Loading the stock"><div className="screen ph-screen" /></section>
    </div>
  );
}

async function Stock({ params }: { params: PageProps<'/stock/[ticker]'>['params'] }) {
  const t = tickerFromSlug((await params).ticker);
  if (!t) notFound();
  const { docs, readAt, error } = await loadWeekends();
  const v = stockView(docs, t);
  const now = await loadPoolNow(v.pool.pool);
  const latestDepth = [...v.weeks].reverse().find((w) => w.depthUsd != null) ?? null;
  const sized = docs.some((d) => d.readings.some((r) => r.ticker === t && r.size));
  const reasons = (['stale', 'thin', 'unavailable'] as const).filter((r) => v.weeks.some((w) => w.kind === 'refused' && w.reason === r));

  return (
    <>
      <main id="main">
      <header className="intro">
        <div>
          <h1>{v.name}, {t}</h1>
          <p className="hmeta">{v.pool.name} · {v.pool.dex}</p>
          <p className="lede">{stockSummary(v, day)}</p>
        </div>
        <StockKeys current={t} label="Other stocks" />
      </header>

      <section className="device" aria-label={`${t}, every weekend`}>
        <div className="screen">
          {v.weeks.length ? (
            <>
              <div className="sbar">
                <span>Every weekend · {day(v.weeks[0].monday)} → {day(v.weeks.at(-1)!.monday)}</span>
                <span>{t}x · {v.name}</span>
              </div>
              {v.graded > 0 && (
                <div className="sreads">
                  <div className="r sun">
                    <RuleLink to="closer" className="lbl">Sunday nearer than Friday</RuleLink>
                    <b><DotNum>{`${v.closer}`}</DotNum><span className="of"> of {v.graded}</span></b>
                    <small>graded weekends, {fmtShortDate(mondayIso(v.first!))} → {day(v.last!)}</small>
                  </div>
                  <div className="r">
                    <RuleLink to="miss" className="lbl">Median miss, Sunday</RuleLink>
                    <b><DotNum>{int(v.medianMissBps!)}</DotNum><span className="of"> bps</span></b>
                    <small>Sunday&rsquo;s price against Monday&rsquo;s open</small>
                  </div>
                  <div className="r">
                    <RuleLink to="closer" className="lbl">Median miss, Friday</RuleLink>
                    <b><DotNum>{int(v.medianFridayBps!)}</DotNum><span className="of"> bps</span></b>
                    <small>Friday&rsquo;s close against Monday&rsquo;s open</small>
                  </div>
                </div>
              )}
              <MissChart v={v} />
              <p className="rnote">
                {v.live
                  ? `${v.live} of these weekends ${v.live === 1 ? 'was' : 'were'} captured live with a devnet fingerprint; the rest are recomputed from the same CoinGecko candles.`
                  : 'Every weekend here is recomputed from CoinGecko candles and trades. Live capture, fingerprinted on Solana devnet before the open, starts with the next Sunday reading.'}
              </p>
            </>
          ) : (
            <p className="nodata">
              {error
                ? `The weekend store couldn't be read at ${fmtUtc(readAt)}. Nothing is lost; this page tries again within minutes.`
                : 'No weekend has been read for this stock yet. The next reading is taken Sunday at 22:00 UTC.'}
            </p>
          )}
        </div>
      </section>

      <div className="two">
        <section className="block" aria-labelledby="every">
          <div className="bhead">
            <h2 id="every">Every weekend</h2>
            <p>Newest first. Each row opens its weekend, with the reading&rsquo;s pool, last trade and fingerprint.</p>
          </div>
          {v.weeks.length ? <StockTable v={v} /> : <p className="tnote">Nothing to list yet.</p>}
          <p className="tnote">
            Sunday and Friday: how far Sunday&rsquo;s price and Friday&rsquo;s close each sat from Monday&rsquo;s open, in bps; minus is below the open.
            Nearer: whose price sat closer to the open, Sunday&rsquo;s (amber) or Friday&rsquo;s close (grey). Bands grade the Sunday miss: on the mark under 25 bps, near 25&ndash;100, wide over 100.
          </p>
        </section>

        <section className="block stock-side" aria-labelledby="pool">
          <div className="corr kept">
            <h3 id="pool">The pool</h3>
            <dl>
              <div>
                <dt className="lbl">Pair</dt>
                <dd>
                  {v.pool.name} on {v.pool.dex}, the deepest USDC pool for {t}x on Solana when coverage was set.
                  <a className="hash" href={geckoPool(v.pool.pool)} target="_blank" rel="noreferrer">{v.pool.pool}</a>
                </dd>
              </div>
              <div>
                <dt className="lbl">Token</dt>
                <dd>
                  {t}x, the tokenised share.
                  <a className="hash" href={solscanToken(v.pool.mint)} target="_blank" rel="noreferrer">{v.pool.mint}</a>
                </dd>
              </div>
              <div>
                <dt className="lbl">Depth now</dt>
                <dd>
                  {now.depthUsd != null ? (
                    <>
                      <b>{compactUsd(now.depthUsd)}</b>
                      {now.volume24hUsd != null && <>, with {compactUsd(now.volume24hUsd)} traded in the last 24 hours</>}.{' '}
                      {now.depthUsd < MIN_DEPTH_USD ? `Under the $${int(MIN_DEPTH_USD)} a reading needs: a reading now would be refused.` : `A reading needs $${int(MIN_DEPTH_USD)}.`}
                      <small>Read from CoinGecko {fmtShortDate(now.readAt)}, {fmtUtc(now.readAt)}.</small>
                    </>
                  ) : (
                    <>CoinGecko couldn&rsquo;t be read at {fmtUtc(now.readAt)}; this tries again within minutes.</>
                  )}
                </dd>
              </div>
              <div>
                <dt className="lbl">Depth when read</dt>
                <dd>
                  {latestDepth
                    ? <>{compactUsd(latestDepth.depthUsd!)} on the weekend to {day(latestDepth.monday)}; every live reading records it.</>
                    : 'Recorded on live readings only; every weekend so far was recomputed after the fact, so none has it.'}
                </dd>
              </div>
              <div>
                <dt className="lbl">Since</dt>
                <dd>Pool created {fmtDate(v.poolCreated)}. {v.weeks.length ? `Its first weekend here is the one to ${day(v.weeks[0].monday)}.` : ''}</dd>
              </div>
            </dl>
          </div>
          <div className="method">
            <h3>When a reading is refused</h3>
            {reasons.length ? (
              reasons.map((r) => <p key={r}>{REASON_TEXT[r]}</p>)
            ) : (
              <p>No {t} reading has been refused yet. {REASON_RULE.stale} {REASON_RULE.thin} {REASON_RULE.unavailable}</p>
            )}
          </div>
        </section>
      </div>
      </main>

      <SiteFoot readAt={readAt} jupiter={sized} />
    </>
  );
}
