'use client';
// The signature component (D-006): one weekend on a dark screen set into a grey casing. Friday's close,
// Sunday's reading and Monday's open as readouts; the trace between them; the miss in red; five keys to
// change stock; and a plate saying where every number came from.
import { Fragment } from 'react';
import { DISPLAY_ORDER } from '@/lib/coverage';
import {
  bps, compactUsd, devnetTx, direction, fmtDayMonth, fmtNy, fmtShortDate, fmtUtc, geckoPool, int, pctFromBps, shortAddr, solscanTx, usd,
} from '@/lib/format';
import type { Featured } from '@/lib/view';
import { DotNum } from './dot-num';
import { RuleLink } from './rule-link';
import { useTicker } from './ticker-context';
import { TraceSvg } from './trace-svg';
import { useNow } from './use-now';

const nyHour = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hour12: false });

export function Instrument({ f, renderedAt }: { f: Featured; renderedAt: string }) {
  const { ticker, setTicker } = useTicker();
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
      <div className="screen">
        <div className="sbar">
          <span>
            {f.graded ? 'Weekend' : 'This weekend'} · <RuleLink to="weekend">closed {closedHours.toFixed(1)} h</RuleLink> · {fmtDayMonth(f.friCloseAt)} → {fmtDayMonth(f.monOpenAt)}
          </span>
          <span className="live">{row.ticker}x · {row.name}</span>
        </div>

        <div className="reads">
          <div className="r fri">
            <RuleLink to="friday-close" className="lbl">Friday close</RuleLink>
            <b><DotNum>{usd(r.friClose.price)}</DotNum></b>
            <small>{fmtNy(f.friCloseAt)}{early ? ' (early close)' : ''}</small>
          </div>
          <div className="r sun">
            <RuleLink to="sunday-reading" className="lbl">Sunday reading</RuleLink>
            {taken ? (
              <>
                <b><DotNum>{pctFromBps(r.impliedBps!)}</DotNum></b>
                <small>{usd(r.price!)} · Sun {fmtUtc(f.readingAt)}</small>
              </>
            ) : (
              <>
                <b className="refused">REFUSED</b>
                <small>{r.refusal?.reason === 'stale' ? 'Too few trades before 22:00 UTC' : r.refusal?.reason === 'thin' ? 'Pool too thin' : 'Source unavailable'}</small>
              </>
            )}
          </div>
          <div className={`r${g ? '' : ' pending'}`}>
            <RuleLink to="monday-open" className="lbl">Monday open</RuleLink>
            {g ? (
              <>
                <b><DotNum>{pctFromBps(g.actualBps)}</DotNum></b>
                <small>{usd(g.monOpen.price)} · {fmtNy(f.monOpenAt)}</small>
              </>
            ) : (
              <>
                <b><DotNum>9:30</DotNum></b>
                <small>Opens {fmtNy(f.monOpenAt)}</small>
              </>
            )}
          </div>
        </div>

        <div className="trace">
          <TraceSvg
            trace={row.trace}
            friClose={r.friClose.price}
            friCloseAt={f.friCloseAt}
            monOpenAt={f.monOpenAt}
            readingAt={f.readingAt}
            impliedBps={taken ? r.impliedBps! : null}
            actualBps={g ? g.actualBps : null}
            nowIso={now}
            label={`${row.name} on Solana from Friday's close to Monday's open, against Friday's close, with the Sunday reading${g ? ' and the gap to the open' : ''}`}
          />
        </div>

        <div className="missrow" aria-live="polite">
          {g && g.missBps != null ? (
            <>
              <div className="big"><DotNum>{int(Math.abs(g.missBps))}</DotNum><small><RuleLink to="miss" className="pad">bps missed</RuleLink></small></div>
              <p>
                Sunday {direction(g.missBps)} ({bps(g.missBps)}). Friday&rsquo;s close missed by {int(Math.abs(g.fridayMissBps))} bps, so Sunday was{' '}
                <RuleLink to="closer">{g.closer ? 'closer' : 'further off'}</RuleLink>. After the reading the trace dims: it shows what traded later, which the reading couldn&rsquo;t know.
              </p>
            </>
          ) : !taken ? (
            <>
              <div className="big wait">No reading</div>
              <p>{r.refusal?.detail} A <RuleLink to="refusals">refused</RuleLink> weekend is never graded or counted.</p>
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

      <dl className="plate">
        <div>
          <dt><RuleLink to="provenance" className="lbl">Pool</RuleLink></dt>
          <dd><b><a href={geckoPool(row.pool)} target="_blank" rel="noreferrer">{shortAddr(row.pool)}</a> · {row.dex}</b></dd>
        </div>
        <div>
          <dt><RuleLink to="provenance" className="lbl">Depth when read</RuleLink></dt>
          <dd><b>{r.depthUsd != null ? compactUsd(r.depthUsd) : f.capture === 'recomputed' ? 'Not recorded (recomputed)' : 'Unknown'}</b></dd>
        </div>
        <div>
          <dt><RuleLink to="provenance" className="lbl">Traded in the reading hour</RuleLink></dt>
          <dd><b>{taken && candleEnd ? `${compactUsd(r.candleVolumeUsd!)}, to ${fmtUtc(candleEnd)}` : 'Under $200'}</b></dd>
        </div>
        <div>
          <dt><RuleLink to="provenance" className="lbl">Last trade before the reading</RuleLink></dt>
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
          <dt><RuleLink to="proof" className="lbl">Published before the open</RuleLink></dt>
          <dd>
            <b>
              {f.proof ? (
                <a href={devnetTx(f.proof.signature)} target="_blank" rel="noreferrer">
                  Devnet memo, {fmtShortDate(f.proof.blockTime)} {fmtUtc(f.proof.blockTime)}
                </a>
              ) : f.capture === 'recomputed' ? (
                'No: recomputed from candles'
              ) : (
                'Memo pending'
              )}
            </b>
          </dd>
        </div>
        <div>
          <dt><RuleLink to="closer" className="lbl">Record</RuleLink></dt>
          <dd><b>Closer than Friday&rsquo;s close {row.record.closer} of {row.record.graded}</b></dd>
        </div>
        {taken && r.size && (
          <div className="sizerow">
            <dt><RuleLink to="size" className="lbl">Buying, against the pool price</RuleLink></dt>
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
    </section>
  );
}
