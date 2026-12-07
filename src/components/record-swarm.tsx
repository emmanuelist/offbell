// The record: every graded weekend per stock, placed by how far Sunday's price missed the open.
// Server-rendered at fixed widths (chart-widths.ts) so labels never draw under 12 px; the CSS shows the one that fits.
import { DISPLAY_ORDER, NAMES, type Ticker } from '@/lib/coverage';
import { bps, direction, fmtDate, int, MINUS, mondayIso } from '@/lib/format';
import { stockSlug } from '@/lib/stock';
import type { TickerRecord } from '@/lib/record';
import { CHART_WIDTHS, chartClass } from './chart-widths';

const LIM = 500;

function Variant({ W, record, latest, mode, className }: { W: number; record: Record<Ticker, TickerRecord>; latest: string | null; mode: 'n' | 'm' | 'w'; className: string }) {
  const narrow = mode === 'n';
  const left = narrow ? 8 : 64, right = narrow ? 8 : mode === 'm' ? 150 : 200, rowH = narrow ? 80 : 62, top = 26, head = narrow ? 24 : 0;
  const rows = DISPLAY_ORDER.filter((t) => record[t].graded.length > 0);
  const H = top + rows.length * rowH + 30;
  const x = (v: number) => left + ((Math.max(-LIM, Math.min(LIM, v)) + LIM) / (2 * LIM)) * (W - left - right);
  const fs = 12;
  // Dots keep the on-screen size they had at the old reference widths; only the labels grow.
  const ds = W / (narrow ? 340 : mode === 'm' ? 720 : 1140);
  return (
    <div className={className}>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Every graded weekend's miss, by stock. Left of zero, Sunday read low; right, it read high.">
      {[-500, -250, 0, 250, 500].map((v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={top - 6} y2={H - 24} stroke="var(--color-glow)" strokeOpacity={v === 0 ? 0.5 : 0.12} strokeDasharray={v ? '2 4' : undefined} />
          <text x={x(v)} y={H - 6} textAnchor={narrow && v === -500 ? 'start' : narrow && v === 500 ? 'end' : 'middle'} fontSize={fs} fill="var(--color-glow-dim)">
            {v === 0 ? '0 bps' : `${v > 0 ? '+' : MINUS}${Math.abs(v)}`}
          </text>
        </g>
      ))}
      <text x={x(-LIM)} y={12} fontSize={fs} fill="var(--color-glow-dim)">{W < 400 ? '← READ LOW' : '← SUNDAY READ LOW'}</text>
      <text x={x(LIM)} y={12} textAnchor="end" fontSize={fs} fill="var(--color-glow-dim)">{W < 400 ? 'READ HIGH →' : 'SUNDAY READ HIGH →'}</text>
      {rows.map((t, i) => {
        const R = record[t];
        const y0 = top + i * rowH, cy = y0 + head + (rowH - head) / 2;
        const placed: [number, number][] = [];
        const step = (narrow ? 7 : 8) * ds, rad = (narrow ? 3.25 : 4.25) * ds;
        const ordered = [...R.graded.filter((g) => g.monday !== latest), ...R.graded.filter((g) => g.monday === latest)];
        return (
          <g key={t}>
            {narrow ? (
              <>
                <text x={left} y={y0 + 14} fontSize={13} fontWeight={700} fill="var(--color-glow)" stroke="var(--color-screen)" strokeWidth={6} paintOrder="stroke">{t}</text>
                <text x={W - right} y={y0 + 14} textAnchor="end" fontSize={fs} fill="var(--color-glow-dim)" stroke="var(--color-screen)" strokeWidth={6} paintOrder="stroke">
                  {W < 300
                    ? <><tspan fill="var(--color-reading)" fontWeight={700}>{R.closer}/{R.graded.length}</tspan> closer · {int(R.medianMissBps ?? 0)} bps</>
                    : <><tspan fill="var(--color-reading)" fontWeight={700}>{R.closer} of {R.graded.length}</tspan> closer · median {int(R.medianMissBps ?? 0)} bps</>}
                </text>
              </>
            ) : (
              <>
                <text x={0} y={cy + 5} fontSize={15} fontWeight={700} fill="var(--color-glow)">{t}</text>
                <text x={W - right + 18} y={cy - 2} fontSize={13} fill="var(--color-glow)"><tspan fontWeight={700} fill="var(--color-reading)">{R.closer} of {R.graded.length}</tspan> closer</text>
                <text x={W - right + 18} y={cy + 15} fontSize={12} fill="var(--color-glow-dim)">median miss {int(R.medianMissBps ?? 0)} bps</text>
              </>
            )}
            {ordered.map((g) => {
              const cx = x(g.missBps), last = g.monday === latest, off = Math.abs(g.missBps) > LIM;
              let dy = 0, k = 0;
              while (placed.some((p) => Math.hypot(p[0] - cx, p[1] - dy) < rad * 2.2) && k < 6) {
                k++;
                dy = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step;
              }
              placed.push([cx, dy]);
              const tip = `${t}, weekend to ${fmtDate(mondayIso(g.monday))}: ${bps(g.missBps)}, Sunday ${direction(g.missBps)}${g.closer ? ', nearer than Friday’s close' : ', Friday’s close was nearer'}${g.capture === 'live' ? ', captured live' : ''}${off ? ' (off the scale)' : ''}`;
              const s = g.missBps < 0 ? -1 : 1;
              // Colour answers the record's question: filled amber (Sunday's colour) when Sunday's price was nearer the open
              // than Friday's close, hollow grey when Friday's was. The fill difference carries it without colour too.
              // The latest weekend keeps its own mark and gains a halo.
              const won = g.closer;
              const paint = won
                ? { fill: 'var(--color-reading)', fillOpacity: 0.92 }
                : { fill: 'var(--color-screen)', stroke: 'var(--color-glow-dim)', strokeWidth: 1.5 };
              const body = off ? (
                <path d={`M${cx + s * 2 * ds} ${cy + dy - 6 * ds} l${s * 9 * ds} ${6 * ds} l${-s * 9 * ds} ${6 * ds}z`} {...paint} strokeLinejoin="round" />
              ) : (
                <circle cx={cx} cy={cy + dy} r={won ? rad : rad - 0.75} {...paint} />
              );
              const mark = last ? (
                <g>
                  <circle cx={off ? cx + s * 6 * ds : cx} cy={cy + dy} r={rad + 4 * ds} fill="none" stroke="var(--color-glow)" strokeWidth={1.5} />
                  {body}
                </g>
              ) : (
                body
              );
              // On the widest drawing, where the pointer is a mouse, each mark opens its weekend, with a wider target
              // than the dot, and names it at once on hover (data-tip, tips.tsx). Narrower drawings pack dots too close
              // to tap one: there the row links laid over the drawing take the tap. Keyboard users reach every weekend
              // through those row links and the stock pages' tables; the marks stay out of the tab order.
              if (mode !== 'w') return <g key={g.monday}>{mark}</g>;
              return (
                <a key={g.monday} href={`/weekend/${g.monday}`} tabIndex={-1} className={last ? 'dot last' : 'dot'} data-tip={tip} aria-label={tip}>
                  <circle cx={cx} cy={cy + dy} r={Math.max(rad * 1.9, 7)} fill="transparent" />
                  {mark}
                </a>
              );
            })}
          </g>
        );
      })}
    </svg>
    {/* One link per row, over the drawing: to the stock's page, where every weekend is listed. They take taps on the
        narrower drawings and keyboard focus on all of them; on the widest they let the pointer through to the dots. */}
    <ul className={`rlinks${mode === 'w' ? ' through' : ''}`}>
      {rows.map((t, i) => {
        const R = record[t];
        const say = `${t}, ${NAMES[t]}: Sunday nearer the open on ${R.closer} of ${R.graded.length} graded weekends, median miss ${int(R.medianMissBps ?? 0)} bps. Every ${t} weekend`;
        return (
          <li key={t} style={{ top: `${((top + i * rowH) / H) * 100}%`, height: `${(rowH / H) * 100}%` }}>
            <a href={`/stock/${stockSlug(t)}`} aria-label={say} data-tip={mode === 'w' ? undefined : `${say}: open the ${t} page.`} />
          </li>
        );
      })}
    </ul>
    </div>
  );
}

export function RecordSwarm({ record, latest }: { record: Record<Ticker, TickerRecord>; latest: string | null }) {
  return (
    <div className="swarm">
      {CHART_WIDTHS.map((W, i) => (
        <Variant key={W} W={W} record={record} latest={latest} mode={W < 576 ? 'n' : W < 960 ? 'm' : 'w'} className={chartClass(i)} />
      ))}
    </div>
  );
}
