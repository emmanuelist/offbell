// One weekend on the instrument: the hourly Solana trace from Friday's close to Monday's open (or to now),
// the Sunday reading in amber, and the red gap to Monday's open. Drawn at a fixed width per variant so
// labels stay legible; the CSS shows the variant that fits the container (chart-widths.ts).
import { MINUS } from '@/lib/format';
import type { Trace } from '@/lib/view';
import { CHART_WIDTHS, chartClass } from './chart-widths';

export interface TraceInput {
  trace: Trace | null;
  friClose: number;
  friCloseAt: string;
  monOpenAt: string;
  readingAt: string;
  impliedBps: number | null; // null when refused
  actualBps: number | null; // null until graded
  nowIso: string;
  label: string;
}

const dayShort = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });
const dayLong = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' });
// The scale: a round step that puts two to four lines across the drawing, so two weekends' swings can be compared.
const STEPS = [25, 50, 100, 200, 250, 500, 1000, 2000];
const pctLabel = (b: number) => `${b > 0 ? '+' : MINUS}${String(+(Math.abs(b) / 100).toFixed(2))}%`;

function Variant({ W, H, small, d, className }: { W: number; H: number; small: boolean; d: TraceInput; className: string }) {
  const t0 = Date.parse(d.friCloseAt) / 1000;
  const t1 = Date.parse(d.monOpenAt) / 1000;
  const tr = Date.parse(d.readingAt) / 1000;
  const tEnd = d.actualBps != null ? t1 : Math.min(t1, Date.parse(d.nowIso) / 1000);
  const pts = (d.trace ?? []).map(([t, px]) => [t, (px / d.friClose - 1) * 1e4] as const).filter(([t]) => t >= t0 && t <= t1);
  const pl = 4, pr = small ? 44 : 64, pt = 18, pb = 28;
  const ys = [0, ...pts.map((p) => p[1]), ...(d.impliedBps != null ? [d.impliedBps] : []), ...(d.actualBps != null ? [d.actualBps] : [])];
  let lo = Math.min(...ys), hi = Math.max(...ys);
  const pad = Math.max(40, (hi - lo) * 0.18);
  lo -= pad; hi += pad;
  const X = (t: number) => pl + ((t - t0) / (t1 - t0)) * (W - pl - pr);
  const Y = (b: number) => pt + (1 - (b - lo) / (hi - lo)) * (H - pt - pb);
  const path = (arr: readonly (readonly [number, number])[]) => arr.map(([t, b], i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(b).toFixed(1)}`).join(' ');
  const before = pts.filter(([t]) => t <= tr);
  const after = pts.filter(([t]) => t >= tr);
  const days: number[] = [];
  for (let t = Math.ceil(t0 / 86400) * 86400; t < t1; t += 86400) days.push(t);
  const xe = W - pr;
  const taken = d.impliedBps != null && Date.parse(d.nowIso) >= Date.parse(d.readingAt);
  const fs = 12;
  const step = STEPS.find((s) => (hi - lo) / s <= 4) ?? STEPS.at(-1)!;
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) if (v !== 0 && Y(v) > pt + 14) ticks.push(v);
  // FRI and OPEN share the right edge. When Monday's open lands near Friday's close (a small move, the good outcome),
  // push the two labels apart around their midpoint so neither covers the other.
  const yFri = Y(0), yOpen = d.actualBps != null ? Y(d.actualBps) : null;
  const near = yOpen != null && Math.abs(yOpen - yFri) < 16;
  const up = yOpen != null && yOpen <= yFri ? 1 : -1; // 1 when the open sits above Friday's line
  const mid = yOpen != null ? (yOpen + yFri) / 2 : yFri;
  const friLabelY = near ? mid + up * 8 + 4 : yFri + 4;
  const openLabelY = near ? mid - up * 8 + 4 : (yOpen ?? 0) + 4;

  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={d.label}>
      {days.map((t) => (
        <g key={t}>
          <line x1={X(t)} x2={X(t)} y1={pt} y2={H - pb} stroke="var(--color-screen-grid)" strokeDasharray="2 5" />
          <text x={X(t) + 5} y={H - 9} fontSize={fs} fill="var(--color-glow-dim)" letterSpacing="1">
            {(small ? dayShort : dayLong).format(new Date(t * 1000)).toUpperCase()}
          </text>
        </g>
      ))}
      {ticks.map((v) => (
        <line key={v} x1={pl} x2={xe} y1={Y(v)} y2={Y(v)} stroke="var(--color-screen-grid)" strokeOpacity={0.8} />
      ))}
      <line x1={pl} x2={xe} y1={Y(0)} y2={Y(0)} stroke="var(--color-glow-dim)" strokeOpacity={0.5} />
      <text x={xe + 8} y={friLabelY} fontSize={fs} fill="var(--color-glow-dim)">FRI</text>
      {pts.length > 1 && (
        <>
          <path className="draw" d={path(before)} fill="none" stroke="var(--color-glow)" strokeWidth={2} strokeLinejoin="round" pathLength={1} />
          {after.length > 1 && <path className="late" d={path(after)} fill="none" stroke="var(--color-glow-dim)" strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="4 4" />}
        </>
      )}
      {/* The scale's labels sit over the trace, so the line never cuts through one */}
      {ticks.map((v) => (
        <text key={v} x={pl + 2} y={Y(v) - 4} fontSize={fs} fill="var(--color-glow-dim)" stroke="var(--color-screen)" strokeWidth={4} paintOrder="stroke">{pctLabel(v)}</text>
      ))}
      {taken && (
        <>
          <line x1={X(tr)} x2={X(tr)} y1={pt} y2={H - pb} stroke="var(--color-reading)" strokeOpacity={0.7} />
          <circle cx={X(tr)} cy={Y(d.impliedBps!)} r={small ? 5 : 6} fill="var(--color-reading)" />
          <text x={X(tr) - 7} y={pt + 11} textAnchor="end" fontSize={fs} fill="var(--color-reading)" letterSpacing="1">READING</text>
        </>
      )}
      {!taken && tEnd < t1 && (
        <line x1={X(tEnd)} x2={X(tEnd)} y1={pt} y2={H - pb} stroke="var(--color-miss)" strokeOpacity={0.8} />
      )}
      {d.actualBps != null && (
        <>
          {/* Friday's miss, in grey: from Friday's close (the FRI line) to the open, just left of Sunday's red one */}
          <line className="late" x1={xe - (small ? 10 : 13)} x2={xe - (small ? 10 : 13)} y1={Y(0)} y2={Y(d.actualBps)} stroke="var(--color-glow-dim)" strokeOpacity={0.6} strokeWidth={small ? 4 : 5} strokeLinecap="round" />
          {taken && (
            <>
              <line className="late" x1={X(tr)} x2={xe} y1={Y(d.impliedBps!)} y2={Y(d.impliedBps!)} stroke="var(--color-reading)" strokeOpacity={0.45} strokeDasharray="1 4" />
              <line className="late" x1={xe} x2={xe} y1={Y(d.impliedBps!)} y2={Y(d.actualBps)} stroke="var(--color-miss)" strokeWidth={small ? 4 : 5} strokeLinecap="round" />
            </>
          )}
          <circle cx={xe} cy={Y(d.actualBps)} r={small ? 6 : 7} fill="none" stroke="var(--color-glow)" strokeWidth={2.5} />
          <text x={xe + 9} y={openLabelY} fontSize={fs} fill="var(--color-glow)">OPEN</text>
        </>
      )}
      {pts.length <= 1 && (
        <text x={(W - pr) / 2} y={H / 2} textAnchor="middle" fontSize={fs + 1} fill="var(--color-glow-dim)">
          {small ? 'Hourly trace unavailable.' : 'Hourly trace unavailable. The readings above are unaffected.'}
        </text>
      )}
    </svg>
  );
}

export function TraceSvg(d: TraceInput) {
  return (
    <>
      {CHART_WIDTHS.map((W, i) => (
        <Variant key={W} W={W} H={W < 576 ? Math.round(110 + W * 0.25) : Math.min(300, Math.round(140 + W * 0.28))} small={W < 576} d={d} className={chartClass(i)} />
      ))}
    </>
  );
}
