'use client';
// The signature component (D-006): one weekend on a dark screen set into a grey casing. Friday's close,
// Sunday's reading and Monday's open as readouts; the trace between them; Sunday's miss beside Friday's; five keys to
// change stock; and a plate saying where every number came from.
import Link from 'next/link';
import { Fragment, useState } from 'react';
import { DISPLAY_ORDER } from '@/lib/coverage';
import {
  bps, compactUsd, readable, devnetTx, direction, fmtDate, fmtDayMonth, fmtNy, fmtShortDate, fmtUtc, geckoPool, int, mondayIso, pctFromBps, shortAddr, solscanTx, usd,
} from '@/lib/format';
import { stockSlug } from '@/lib/stock';
import { REASON_SHORT, type Featured } from '@/lib/view';
import { DotNum } from './dot-num';
import { RuleLink } from './rule-link';
import { useTicker } from './ticker-context';
import { TraceSvg } from './trace-svg';
import { useNow } from './use-now';

const nyHour = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hour12: false });
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Sunday's miss beside Friday's, equal in size, with the nearer one marked (closer is strict: grade()). The question the
 * product asks is the comparison, so the comparison is the hero, not Sunday's miss alone. */
function Misses({ sunBps, friBps }: { sunBps: number; friBps: number }) {
  const sun = Math.round(Math.abs(sunBps)), fri = Math.round(Math.abs(friBps));
  const won = Math.abs(sunBps) < Math.abs(friBps) ? 'sun' : Math.abs(friBps) < Math.abs(sunBps) ? 'fri' : null;
  const mark = (who: 'sun' | 'fri') =>
    won === who ? (
      <span className="mw"><i className="vd" data-won={who} aria-hidden="true" />Nearer the open</span>
    ) : (
      <span className="mw" aria-hidden="true" />
    );
  return (
    <>
      <div className="pair">
        <div className="mx sun" data-won={won === 'sun' || undefined}>
          <RuleLink to="miss" className="lbl">Sunday missed</RuleLink>
          <b><DotNum>{int(sun)}</DotNum><small>bps</small></b>
          {mark('sun')}
        </div>
        <div className="mx fri" data-won={won === 'fri' || undefined}>
          <RuleLink to="closer" className="lbl">Friday missed</RuleLink>
          <b><DotNum>{int(fri)}</DotNum><small>bps</small></b>
          {mark('fri')}
        </div>
      </div>
      <span className="vword" data-won={won ?? undefined}>
        <RuleLink to="closer">{won === 'sun' ? 'Sunday closer' : won === 'fri' ? 'Friday closer' : 'Level with Friday'}</RuleLink>
        {won ? (fri === sun ? ' by under 1 bps' : ` by ${int(Math.abs(fri - sun))} bps`) : ''}
      </span>
    </>
  );
}

export function Instrument({ f, renderedAt }: { f: Featured; renderedAt: string }) {
  const { ticker, moved, setTicker, back, setBack } = useTicker();
  // The trace draws once. Its drawings swap by container width, and a newly shown one would replay the draw on a
  // resize or a rotation, so the motion stops for good once the first draw ends.
  const [drawn, setDrawn] = useState(false);
  const now = useNow(renderedAt);
  const row = f.rows.find((r) => r.ticker === ticker) ?? f.rows[0];
  const r = row.reading;
  const g = row.grade;
  const taken = r.status === 'taken';
  const closedHours = (Date.parse(f.monOpenAt) - Date.parse(f.friCloseAt)) / 3.6e6;
  const early = nyHour.format(new Date(f.friCloseAt)) === '13';
  const candleEnd = r.candleAt ? new Date(Date.parse(r.candleAt) + 3_600_000).toISOString() : null;

  return (
    <section className="device" id="instrument" aria-label="Weekend instrument">
      <div className="screen inst" data-moved={moved || drawn || undefined}>
        <div className="sbar">
          <span>
            {f.graded ? '' : 'This weekend · '}{fmtDayMonth(f.friCloseAt)} → {fmtDayMonth(f.monOpenAt)} · closed {closedHours.toFixed(1)} h
          </span>
          <span>
            <span className={f.capture === 'live' ? 'cap live' : 'cap'}>
              {f.capture === 'live' ? (f.proof ? 'Live · memo on devnet' : 'Live capture') : 'Recomputed'}
            </span>
            {' · '}{row.ticker}x · {row.name}
          </span>
        </div>

        <div className="reads">
          <div className="r fri">
            <RuleLink to="friday-close" className="lbl">Friday close</RuleLink>
            <b><DotNum>{usd(r.friClose.price)}</DotNum></b>
            <small>{fmtNy(f.friCloseAt)}{early ? ' (early close)' : ''} · the baseline</small>
          </div>
          <div className="r sun">
            <RuleLink to="sunday-reading" className="lbl">Sunday reading</RuleLink>
            {taken ? (
              <>
                <b><DotNum>{pctFromBps(r.impliedBps!)}</DotNum></b>
                <small>vs Friday&rsquo;s close · {usd(r.price!)} · Sun {fmtUtc(f.readingAt)}</small>
              </>
            ) : (
              <>
                <b className="refused">REFUSED</b>
                <small>{r.refusal ? sentence(REASON_SHORT[r.refusal.reason]) : 'Source failed'}</small>
              </>
            )}
          </div>
          <div className={`r${g ? '' : ' pending'}`}>
            <RuleLink to="monday-open" className="lbl">Monday open</RuleLink>
            {g ? (
              <>
                <b><DotNum>{pctFromBps(g.actualBps)}</DotNum></b>
                <small>vs Friday&rsquo;s close · {usd(g.monOpen.price)} · {fmtNy(f.monOpenAt)}</small>
              </>
            ) : (
              <>
                <b><DotNum>9:30</DotNum></b>
                <small>Opens {fmtNy(f.monOpenAt)}</small>
              </>
            )}
          </div>
        </div>

        <div className="trace" onAnimationEnd={() => setDrawn(true)}>
          <TraceSvg
            trace={row.trace}
            friClose={r.friClose.price}
            friCloseAt={f.friCloseAt}
            monOpenAt={f.monOpenAt}
            readingAt={f.readingAt}
            impliedBps={taken ? r.impliedBps! : null}
            actualBps={g ? g.actualBps : null}
            nowIso={now}
            label={`${row.name} on Solana from Friday's close to Monday's open, against Friday's close, with the Sunday reading${g ? ", the gap to the open in red, and Friday's gap in grey" : ''}`}
          />
        </div>

        <div className="missrow" aria-live="polite">
          {g && g.missBps != null ? (
            <>
              <Misses sunBps={g.missBps} friBps={g.fridayMissBps} />
              <p className="tleg">
                <span>Sunday {direction(g.missBps)}, {pctFromBps(g.missBps)}</span>
                <span><i className="lg-miss" aria-hidden="true" />Sunday&rsquo;s miss</span>
                <span><i className="lg-fri" aria-hidden="true" />Friday&rsquo;s</span>
                <span><i className="lg-late" aria-hidden="true" />Traded after the reading</span>
              </p>
            </>
          ) : !taken ? (
            <>
              <div className="big wait">No reading</div>
              <p>{r.refusal ? readable(r.refusal.detail) : ''} A <RuleLink to="refusals">refused</RuleLink> weekend is never graded or counted.</p>
            </>
          ) : (
            <>
              <div className="big wait">Graded at the open</div>
              <p>The reading is in. At 9:30 New York on Monday, the official open grades it, and the miss appears here.</p>
            </>
          )}
        </div>
      </div>

      <div className="keys" role="group" aria-label="Choose a stock">
        {DISPLAY_ORDER.filter((t) => f.rows.some((x) => x.ticker === t)).map((t) => (
          <button key={t} type="button" className="key" aria-pressed={t === row.ticker} onClick={() => setTicker(t)}>
            <i aria-hidden="true" />
            {t}
          </button>
        ))}
      </div>
      {back && (
        <button
          type="button"
          className="btn ghost backto"
          onClick={() => {
            const row = document.getElementById(back);
            setBack(null);
            if (!row) return;
            const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            row.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
            row.focus({ preventScroll: true });
          }}
        >
          Back to all five{' '}<span aria-hidden="true">↓</span>
        </button>
      )}

      <dl className="plate">
        <div>
          <dt className="lbl">Pool</dt>
          <dd><b><a href={geckoPool(row.pool)} target="_blank" rel="noreferrer">{shortAddr(row.pool)}</a> · {row.dex}</b></dd>
        </div>
        <div>
          <dt className="lbl">Depth when read</dt>
          <dd><b>{r.depthUsd != null ? compactUsd(r.depthUsd) : f.capture === 'recomputed' ? 'Not recorded (recomputed)' : 'Unknown'}</b></dd>
        </div>
        <div>
          <dt className="lbl">Traded in the reading hour</dt>
          <dd><b>{taken && candleEnd ? `${compactUsd(r.candleVolumeUsd!)}, to ${fmtUtc(candleEnd)}` : 'Under $200'}</b></dd>
        </div>
        <div>
          <dt className="lbl">Last trade before the reading</dt>
          <dd>
            <b>
              {r.lastTrade ? (
                <a href={solscanTx(r.lastTrade.txHash)} target="_blank" rel="noreferrer">
                  {fmtUtc(r.lastTrade.at)}, {fmtShortDate(r.lastTrade.at)}
                </a>
              ) : (
                'None in the 8 hours before'
              )}
            </b>
          </dd>
        </div>
        <div className="proof">
          <dt className="lbl">Published before the open</dt>
          <dd>
            <b>
              {f.proof ? (
                <a href={devnetTx(f.proof.signature)} target="_blank" rel="noreferrer">
                  Devnet memo, {fmtShortDate(f.proof.blockTime)} {fmtUtc(f.proof.blockTime)}
                </a>
              ) : f.capture === 'recomputed' ? (
                'Recomputed, so no memo. Live readings get one before the open'
              ) : (
                'Memo pending'
              )}
            </b>
          </dd>
        </div>
        <div>
          <dt className="lbl">Sunday closer than Friday</dt>
          <dd>
            <b>
              {row.record.first && row.record.last ? (
                <Link href={`/stock/${stockSlug(row.ticker)}`}>
                  {row.record.closer} of {row.record.graded}, {row.record.first === row.record.last
                    ? fmtDate(mondayIso(row.record.first))
                    : `${fmtDate(mondayIso(row.record.first))} – ${fmtDate(mondayIso(row.record.last))}`}
                </Link>
              ) : (
                'No graded weekend yet'
              )}
            </b>
          </dd>
        </div>
        {taken && r.size && (
          <div className="sizerow">
            <dt className="lbl">Buying, against the pool price</dt>
            <dd>
              <b>
                {r.size.costs.map((c, i) => (
                  <Fragment key={c.usd}>
                    {i ? ' · ' : ''}
                    <span>{compactUsd(c.usd)} {c.costBps == null ? 'no quote' : bps(c.costBps)}</span>
                  </Fragment>
                ))}
              </b>
              <small>
                Quoted {fmtUtc(r.size.at)}. Quotes powered by Jupiter (Metis); the costs are Offbell&rsquo;s computation.
              </small>
            </dd>
          </div>
        )}
      </dl>
      <p className="platenote">
        <RuleLink to="provenance">Where each number on the plate comes from</RuleLink>, and <RuleLink to="proof">what the devnet memo proves</RuleLink>.
      </p>
    </section>
  );
}
