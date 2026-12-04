'use client';
// The featured weekend, all five stocks. A row puts that stock on the instrument.
import { BAND_WORD, bps, pctFromBps } from '@/lib/format';
import type { Featured } from '@/lib/view';
import { RuleLink } from './rule-link';
import { useTicker } from './ticker-context';

export function WeekendTable({ f }: { f: Featured }) {
  const { ticker, setTicker } = useTicker();
  const pick = (t: (typeof f.rows)[number]['ticker']) => {
    setTicker(t);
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
            aria-label={`${t}: Sunday ${r.status === 'taken' ? pctFromBps(r.impliedBps!) : 'refused'}, open ${g ? pctFromBps(g.actualBps) : 'pending'}, missed by ${g?.missBps != null ? bps(g.missBps) : 'not graded'}. Show on the instrument.`}
            onClick={() => pick(t)}
          >
            <span className="s">{t}</span>
            <span className={`n${r.status === 'refused' ? ' muted' : ''}`}>{r.status === 'taken' ? pctFromBps(r.impliedBps!) : 'Refused'}</span>
            <span className={`n${g ? '' : ' muted'}`}>{g ? pctFromBps(g.actualBps) : '9:30 NY'}</span>
            <span className={`n${g?.missBps != null ? ' miss' : ' muted'}`}>{g?.missBps != null ? bps(g.missBps) : '—'}</span>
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
      <RuleLink to="miss">Sunday&rsquo;s price against Monday&rsquo;s open</RuleLink>, graded in <RuleLink to="bands">bands</RuleLink>: on the mark under
      25 bps, near 25&ndash;100, wide over 100.
    </p>
  );
}
