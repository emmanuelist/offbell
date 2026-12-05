// Every weekend for one stock, newest first. Each row opens its weekend page, where the full provenance is.
import Link from 'next/link';
import { BAND_WORD, bpsNum, compactUsd, fmtDate, mondayIso } from '@/lib/format';
import type { StockView, StockWeek } from '@/lib/stock';
import { REASON_SHORT } from '@/lib/view';

function describe(w: StockWeek): string {
  const d = `Weekend to ${fmtDate(mondayIso(w.monday))}`;
  if (w.kind === 'refused') return `${d}: refused, ${w.detail}. Open the weekend.`;
  if (w.kind === 'pending') return `${d}: taken, graded at Monday’s open. Open the weekend.`;
  return `${d}: Sunday ${bpsNum(w.missBps)} bps from the open, Friday ${bpsNum(w.fridayMissBps!)} bps; Sunday ${w.closer ? 'closer' : 'not closer'}. Open the weekend.`;
}

export function StockTable({ v }: { v: StockView }) {
  const depth = v.weeks.some((w) => w.depthUsd != null);
  return (
    <div className={`stable${depth ? ' depth' : ''}`}>
      <div className="shead" aria-hidden="true">
        <span className="lbl">Weekend to</span>
        <span className="lbl">Sunday</span>
        <span className="lbl">Friday</span>
        <span className="lbl">Nearer</span>
        <span className="lbl wide">Band</span>
        {depth && <span className="lbl wide">Depth</span>}
      </div>
      {[...v.weeks].reverse().map((w) => {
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
