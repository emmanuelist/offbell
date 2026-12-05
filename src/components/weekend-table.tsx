'use client';
// The featured weekend, all five stocks. A row puts that stock on the instrument.
import { BAND_WORD, bps, pctFromBps } from '@/lib/format';
import { REASON_SHORT, type Featured } from '@/lib/view';
import { RuleLink } from './rule-link';
import { useTicker } from './ticker-context';

export function WeekendTable({ f }: { f: Featured }) {
  const { ticker, setTicker } = useTicker();
  const pick = (t: (typeof f.rows)[number]['ticker']) => {
    setTicker(t);
    const screen = document.querySelector('#instrument .screen')?.getBoundingClientRect();
    if (screen && screen.top >= 0 && screen.bottom <= window.innerHeight) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('instrument')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <div className="wtable">
      <div className="thead" aria-hidden="true">
        <span className="lbl">Stock</span>
        <span className="lbl">Sunday</span>
        <span className="lbl">Open</span>
        <span className="lbl">Missed by</span>
        <span className="lbl bandcol">Band</span>
      </div>
      {f.rows.map(({ ticker: t, reading: r, grade: g }) => {
        const band = r.status === 'refused' ? 'refused' : g?.band ?? 'pending';
        const word = band === 'refused' ? 'Refused' : band === 'pending' ? 'Pending' : BAND_WORD[band];
        return (
          <button
            key={t}
            type="button"
            className="trow"
            aria-current={t === ticker}
            aria-label={`${t}: Sunday ${r.status === 'taken' ? pctFromBps(r.impliedBps!) : 'refused'}, open ${g ? pctFromBps(g.actualBps) : 'pending'}, missed by ${g?.missBps != null ? bps(g.missBps) : 'not graded'}${g?.closer == null ? '' : g.closer ? ', nearer than Friday’s close' : ', Friday’s close was nearer'}. Show on the instrument.`}
            onClick={() => pick(t)}
          >
            <span className="s">{t}</span>
            <span className={`n${r.status === 'refused' ? ' muted' : ''}`}>{r.status === 'taken' ? pctFromBps(r.impliedBps!) : 'Refused'}</span>
            <span className={`n${g ? '' : ' muted'}`}>{g ? pctFromBps(g.actualBps) : '9:30 NY'}</span>
            {/* On a phone the band column is gone: its word, or the refusal's reason, goes under the miss */}
            <span className={`n${g?.missBps != null ? ' miss' : ' muted'}`}>
              {g?.missBps != null && g.closer != null && <i className="vd" data-won={g.closer ? 'sun' : 'fri'} aria-hidden="true" />}
              {g?.missBps != null ? bps(g.missBps) : '—'}
              {band === 'refused' ? <small className="bw why">{r.refusal ? REASON_SHORT[r.refusal.reason] : REASON_SHORT.unavailable}</small> : band !== 'pending' && <small className="bw">{word}</small>}
            </span>
            <span className="chip" data-band={band}>{word}</span>
          </button>
        );
      })}
    </div>
  );
}

export function BandNote() {
  return (
    <p className="tnote">
      Sunday and Open are <RuleLink to="miss">moves against Friday&rsquo;s close</RuleLink>. Missed by is{' '}
      <RuleLink to="miss">Sunday&rsquo;s price against Monday&rsquo;s open</RuleLink>; minus means Sunday read below the open. It is graded in <RuleLink to="bands">bands</RuleLink>: on the mark under
      25 bps, near 25&ndash;100, wide over 100. A filled amber dot means Sunday&rsquo;s price was{' '}
      <RuleLink to="closer">nearer the open than Friday&rsquo;s close</RuleLink>; a hollow one, Friday&rsquo;s close was nearer.
    </p>
  );
}
