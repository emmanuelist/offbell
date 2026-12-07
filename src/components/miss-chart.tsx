// The stock page's chart: every weekend for one stock, left to right in calendar weeks. Monday's open is the
// centre line. The grey bar is how far Friday's close sat from it; the dot is how far Sunday's price did. The dot is
// filled amber (Sunday's colour) when Sunday was closer, and hollow when Friday's close was, whose bar then brightens. Drawn in HTML so its labels stay at
// their set sizes at every width; the table below holds the same numbers for screen readers.
import type { CSSProperties } from 'react';
import { bpsNum, fmtDate, fmtMonth, int, MINUS, mondayIso } from '@/lib/format';
import { calendar, chartScale, type StockView, type StockWeek } from '@/lib/stock';

const pct = (v: number) => `${v.toFixed(2)}%`;

function tip(monday: string, w: StockWeek | null): string {
  const d = fmtDate(mondayIso(monday));
  if (!w) return `${d}: market holiday, not read`;
  if (w.kind === 'refused') return `${d}: refused (${w.detail})`;
  if (w.kind === 'pending') return `${d}: taken, graded at Monday’s open`;
  return `${d}: Sunday ${bpsNum(w.missBps)} bps, Friday ${bpsNum(w.fridayMissBps!)} bps${w.closer ? ', Sunday closer' : ''}`;
}

export function MissChart({ v }: { v: StockView }) {
  const cols = calendar(v.weeks);
  const lim = chartScale(v.weeks);
  const y = (b: number) => 50 - (Math.max(-lim, Math.min(lim, b)) / lim) * 50; // % from the top
  const months = cols.flatMap(({ monday }, i) => {
    const m = monday.slice(0, 7);
    if (i > 0 && cols[i - 1].monday.slice(0, 7) === m) return [];
    const mm = Number(monday.slice(5, 7));
    return [{ i, text: fmtMonth(mondayIso(monday)), year: mm === 1 ? monday.slice(0, 4) : null, q: mm % 3 === 1 }];
  });
  const label =
    `${v.ticker}, every weekend from ${fmtDate(mondayIso(cols[0].monday))} to ${fmtDate(mondayIso(cols.at(-1)!.monday))}: ` +
    `how far Sunday’s price and Friday’s close each sat from Monday’s open. Sunday was closer on ${v.closer} of ${v.graded} graded weekends. ` +
    `The scale runs to ${int(lim)} bps either side; the table below lists every weekend.`;
  const grid = { '--n': cols.length, '--gap': cols.length > 50 ? '1px' : '2px' } as CSSProperties;

  return (
    <figure className="mchart">
      <div className="mc-area">
        {/* On a narrow screen the weekends keep a readable width and the strip scrolls, opening on the newest
            (the scroller runs right to left; its content left to right). The scale stays put beside it. */}
        <div className="mc-scroll" tabIndex={0} role="region" aria-label={`${v.ticker} chart, scrolls sideways on narrow screens`}>
        <div className="mc-inner" style={grid}>
        <div className="mc-plot" style={grid} role="img" aria-label={label}>
          <span className="mc-g" style={{ top: '25%' }} />
          <span className="mc-g" style={{ top: '75%' }} />
          <span className="mc-zero" />
          {cols.map(({ monday, week: w }) => {
            const f = w?.fridayMissBps ?? null;
            return (
              <span key={monday} className="mc-col" title={tip(monday, w)} aria-hidden="true">
                {f != null && <i className={`fb${w?.kind === 'graded' && !w.closer ? ' won' : ''}`} style={{ top: pct(Math.min(50, y(f))), height: pct(Math.max(0.6, Math.abs(y(f) - 50))) }} />}
                {w?.kind === 'graded' &&
                  (Math.abs(w.missBps) > lim ? (
                    <i className={`sd off ${w.missBps > 0 ? 'up' : 'dn'}${w.closer ? '' : ' hollow'}`} />
                  ) : (
                    <i className={`sd${w.closer ? '' : ' hollow'}`} style={{ top: pct(y(w.missBps)) }} />
                  ))}
                {w?.kind === 'refused' && <i className="rf" />}
                {w?.kind === 'pending' && <i className="pd" />}
              </span>
            );
          })}
        </div>
        <div className="mc-x" style={grid} aria-hidden="true">
          {months.map((m) => (
            <span key={m.i} className={m.q ? 'q' : undefined} style={{ gridColumn: `${m.i + 1} / span 1` }}>
              {m.text}
              {m.year && <span className="yr"> {m.year}</span>}
            </span>
          ))}
        </div>
        </div>
        </div>
        <div className="mc-y" aria-hidden="true">
          <span style={{ top: '0%' }}>+{int(lim)}</span>
          <span style={{ top: '25%' }}>+{int(lim / 2)}</span>
          <span style={{ top: '50%' }}>Open</span>
          <span style={{ top: '75%' }}>{MINUS}{int(lim / 2)}</span>
          <span style={{ top: '100%' }}>{MINUS}{int(lim)} bps</span>
        </div>
      </div>
      <p className="mc-hint">Newest on the right; swipe for earlier weekends.</p>
      <figcaption className="mc-key">
        <span><i className="k-sd" />Sunday&rsquo;s price, nearer the open than Friday&rsquo;s</span>
        <span><i className="k-sd hollow" />Sunday&rsquo;s price, Friday&rsquo;s nearer</span>
        <span><i className="k-fb" />Friday&rsquo;s close, against Monday&rsquo;s open</span>
        {v.refused > 0 && <span><i className="k-rf" />Refused, not counted</span>}
        {v.weeks.some((w) => w.kind === 'pending') && <span><i className="k-pd" />Taken, graded at the open</span>}
        {cols.some((c) => !c.week) && <span><i className="k-gap" />Gap: a market holiday</span>}
      </figcaption>
    </figure>
  );
}
