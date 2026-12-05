'use client';
// Where we are in the trading week, with a live dot: market open, market closed, or reading taken.
import { fmtDayMonth, fmtNy, fmtUtc } from '@/lib/format';
import { weekAt } from '@/lib/week';
import { RuleLink } from './rule-link';
import { useNow } from './use-now';

function until(iso: string, nowIso: string) {
  const ms = Date.parse(iso) - Date.parse(nowIso);
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3.6e6), d = Math.floor(h / 24);
  return d ? `${d}d ${h % 24}h` : `${h}h ${Math.floor((ms % 3.6e6) / 6e4)}m`;
}

/** The week's state in one line, for phones, where the full bar sits below the instrument. */
export function WeekStatus({ renderedAt }: { renderedAt: string }) {
  const now = useNow(renderedAt);
  const w = weekAt(new Date(now));
  const inReading = until(w.readingAt, now);
  const inOpen = until(w.nextOpenAt, now);
  return (
    <p className="wstat">
      {w.state === 'open' && <><b>Market open.</b> Next reading {fmtDayMonth(w.readingAt)}, {fmtUtc(w.readingAt)}{inReading ? `, in ${inReading}` : ''}.</>}
      {w.state === 'closed' && <><b>Market closed.</b> Reading Sunday {fmtUtc(w.readingAt)}{inReading ? `, in ${inReading}` : ''}.</>}
      {w.state === 'taken' && <><b>Reading taken.</b> Graded {fmtNy(w.nextOpenAt)}{inOpen ? `, in ${inOpen}` : ''}.</>}
    </p>
  );
}

export function WeekBar({ renderedAt }: { renderedAt: string }) {
  const now = useNow(renderedAt);
  const w = weekAt(new Date(now));
  const a = Date.parse(w.lastOpenAt), z = Date.parse(w.nextOpenAt);
  const at = (iso: string) => `${Math.max(0, Math.min(100, ((Date.parse(iso) - a) / (z - a)) * 100))}%`;
  const inReading = until(w.readingAt, now);
  const inOpen = until(w.nextOpenAt, now);
  return (
    <div className="week" aria-label="Where we are in the trading week">
      <p>
        {w.state === 'open' && (
          <><b>Market open.</b> The next <RuleLink to="sunday-reading">reading</RuleLink> is {fmtDayMonth(w.readingAt)}, {fmtUtc(w.readingAt)}{inReading ? `, in ${inReading}` : ''}.</>
        )}
        {w.state === 'closed' && (
          <><b>Market closed.</b> The five stocks keep trading on Solana as xStocks. The <RuleLink to="sunday-reading">reading</RuleLink> is Sunday {fmtUtc(w.readingAt)}{inReading ? `, in ${inReading}` : ''}.</>
        )}
        {w.state === 'taken' && (
          <><b>Reading taken.</b> <RuleLink to="monday-open">Graded at the open</RuleLink>, {fmtNy(w.nextOpenAt)}{inOpen ? `, in ${inOpen}` : ''}.</>
        )}
      </p>
      <div className="wbar" style={{ ['--open' as string]: at(w.fridayCloseAt) }} aria-hidden="true">
        <div className="track" />
        <span className="m start" style={{ left: 0 }}>Mon open</span>
        <span className="m" style={{ left: at(w.fridayCloseAt) }}>Fri close</span>
        <span className="m read" style={{ left: at(w.readingAt) }}>Sun reading</span>
        <span className="m end" style={{ left: '100%' }}>Mon open</span>
        <span className="now" style={{ left: at(now) }} />
      </div>
    </div>
  );
}
