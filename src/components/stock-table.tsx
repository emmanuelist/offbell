'use client';
// Every weekend for one stock, newest first, or sorted by the size of either miss or by who was nearer. Each row
// opens its weekend page, where the full provenance is. Refused and pending weekends always sort after graded ones.
import Link from 'next/link';
import { useState } from 'react';
import { BAND_WORD, bpsNum, compactUsd, fmtDate, mondayIso } from '@/lib/format';
import { sortWeeks as sorted, type SortKey, type StockView, type StockWeek } from '@/lib/stock';
import { REASON_SHORT } from '@/lib/view';

function describe(w: StockWeek): string {
  const d = `Weekend to ${fmtDate(mondayIso(w.monday))}`;
  if (w.kind === 'refused') return `${d}: refused, ${w.detail}. Open the weekend.`;
  if (w.kind === 'pending') return `${d}: taken, graded at Monday’s open. Open the weekend.`;
  return `${d}: Sunday ${bpsNum(w.missBps)} bps from the open, Friday ${bpsNum(w.fridayMissBps!)} bps; Sunday ${w.closer ? 'closer' : 'not closer'}. Open the weekend.`;
}

type Key = SortKey;
const SAY: Record<Key, [string, string]> = {
  date: ['newest first', 'oldest first'],
  sun: ['Sunday’s smallest miss first', 'Sunday’s widest miss first'],
  fri: ['Friday’s smallest miss first', 'Friday’s widest miss first'],
  nearer: ['Sunday nearer first', 'Friday nearer first'],
};

export function StockTable({ v }: { v: StockView }) {
  const [sort, setSort] = useState<{ k: Key; flip: boolean }>({ k: 'date', flip: false });
  const depth = v.weeks.some((w) => w.depthUsd != null);
  const head = (k: Key, text: string, className = 'lbl') => {
    const on = sort.k === k;
    const next = on ? !sort.flip : false;
    return (
      <button
        type="button"
        className={`${className} sortby`}
        aria-pressed={on}
        aria-label={`${text}: sort ${SAY[k][next ? 1 : 0]}`}
        onClick={() => setSort({ k, flip: next })}
      >
        {text}
        <i aria-hidden="true">{on ? (sort.flip ? '↑' : '↓') : ''}</i>
      </button>
    );
  };
  return (
    <div className={`stable${depth ? ' depth' : ''}`}>
      <div className="shead">
        {head('date', 'Weekend to')}
        {head('sun', 'Sunday')}
        {head('fri', 'Friday')}
        {head('nearer', 'Nearer')}
        <span className="lbl wide" aria-hidden="true">Band</span>
        {depth && <span className="lbl wide" aria-hidden="true">Depth</span>}
      </div>
      <p className="sr" aria-live="polite">Sorted {SAY[sort.k][sort.flip ? 1 : 0]}.</p>
      {sorted(v.weeks, sort.k, sort.flip).map((w) => {
        const band = w.kind === 'graded' ? w.band : w.kind;
        return (
          <Link key={w.monday} className="srow" href={`/weekend/${w.monday}`} aria-label={describe(w)}>
            <span className="s">
              {fmtDate(mondayIso(w.monday))}
              {w.capture === 'live' && <small>live</small>}
            </span>
            {w.kind === 'graded' ? (
              <span className={`n${w.closer ? ' won' : ''}`}>{bpsNum(w.missBps)}</span>
            ) : (
              <span className="n muted">
                {w.kind === 'refused' ? 'Refused' : 'Pending'}
                {w.kind === 'refused' && <small className="bw">{REASON_SHORT[w.reason]}</small>}
              </span>
            )}
            <span className={`n fri${w.kind === 'graded' && !w.closer ? ' won' : ''}`}>{w.fridayMissBps != null ? bpsNum(w.fridayMissBps) : '—'}</span>
            {w.kind === 'graded' ? (
              <span className="n vcell" data-won={w.closer ? 'sun' : 'fri'}>
                <i className="vd" data-won={w.closer ? 'sun' : 'fri'} aria-hidden="true" />
                {w.closer ? 'Sunday' : 'Friday'}
              </span>
            ) : (
              <span className="n muted">—</span>
            )}
            <span className="chip wide" data-band={band}>
              {w.kind === 'graded' ? BAND_WORD[w.band] : w.kind === 'refused' ? REASON_SHORT[w.reason] : 'Pending'}
            </span>
            {depth && <span className="n wide">{w.depthUsd != null ? compactUsd(w.depthUsd) : '—'}</span>}
          </Link>
        );
      })}
    </div>
  );
}
