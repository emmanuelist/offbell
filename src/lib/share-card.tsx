// The share card: the instrument in miniature, drawn for next/og (Satori). Pure: it takes the featured weekend
// and the record's totals, so every state (graded, taken and awaiting the open, refused, nothing yet) renders
// from data and can be tested without the store.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { bps, fmtShortDate, int, mondayIso, pctFromBps, usd } from "@/lib/format";
import site from "@/lib/site.json";
import type { Featured, InstrumentRow } from "@/lib/view";

export const CARD_SIZE = { width: 1200, height: 630 };

// The design tokens as hex (an image can't read CSS variables). Source: src/app/globals.css.
const C = {
  surface: "#dad9d5",
  text: "#171611",
  muted: "#4f4d47",
  screen: "#100f0c",
  grid: "#393834",
  glow: "#f2efe0",
  glowDim: "#a09e98",
  reading: "#fcb442",
  miss: "#f44a37",
};


/** Numerals in the dot-matrix face; signs and punctuation in the text face, as on the page. */
function Dot({ children, size: fs, color, weight = 900 }: { children: string; size: number; color: string; weight?: number }) {
  const parts = children.split(/([.,%+−$])/).filter(Boolean);
  return (
    <div style={{ display: "flex", alignItems: "baseline", fontSize: fs, color, lineHeight: 1 }}>
      {parts.map((p, i) =>
        /^[.,%+−$]$/.test(p) ? (
          <span key={i} style={{ fontFamily: "Instrument", fontWeight: 600, fontSize: fs * 0.8 }}>{p}</span>
        ) : (
          <span key={i} style={{ fontFamily: "Doto", fontWeight: weight }}>{p}</span>
        ),
      )}
    </div>
  );
}

function Label({ children, color = C.glowDim }: { children: string; color?: string }) {
  return <div style={{ fontFamily: "Condensed", fontWeight: 600, fontSize: 17, letterSpacing: 2, textTransform: "uppercase", color }}>{children}</div>;
}

function Mark({ px }: { px: number }) {
  return (
    <svg width={px} height={px} viewBox="0 0 32 32">
      <rect width="32" height="32" rx="7" fill={C.screen} />
      <rect x="6" y="8" width="3" height="16" rx="1.5" fill={C.glow} />
      <rect x="23" y="8" width="3" height="16" rx="1.5" fill={C.glow} />
      <circle cx="16" cy="13.5" r="4" fill={C.reading} />
    </svg>
  );
}

/** The hourly trace against Friday's close, the reading, and the red gap to the open. */
function Trace({ f, row, W, H }: { f: Featured; row: InstrumentRow; W: number; H: number }) {
  const r = row.reading, g = row.grade;
  const t0 = Date.parse(f.friCloseAt) / 1000, t1 = Date.parse(f.monOpenAt) / 1000, tr = Date.parse(f.readingAt) / 1000;
  const pts = (row.trace ?? []).filter(([t]) => t >= t0 && t <= t1).map(([t, px]) => [t, (px / r.friClose.price - 1) * 1e4] as const);
  const implied = r.status === "taken" ? r.impliedBps! : null;
  const actual = g ? g.actualBps : null;
  const ys = [0, ...pts.map((p) => p[1]), ...(implied != null ? [implied] : []), ...(actual != null ? [actual] : [])];
  let lo = Math.min(...ys), hi = Math.max(...ys);
  const pad = Math.max(30, (hi - lo) * 0.15);
  lo -= pad; hi += pad;
  const pr = 14;
  const X = (t: number) => ((t - t0) / (t1 - t0)) * (W - pr);
  const Y = (b: number) => (1 - (b - lo) / (hi - lo)) * H;
  const path = (arr: readonly (readonly [number, number])[]) => arr.map(([t, b], i) => `${i ? "L" : "M"}${X(t).toFixed(1)} ${Y(b).toFixed(1)}`).join(" ");
  const before = pts.filter(([t]) => t <= tr), after = pts.filter(([t]) => t >= tr);
  const xe = W - pr;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <line x1={0} x2={xe} y1={Y(0)} y2={Y(0)} stroke={C.glowDim} strokeOpacity={0.45} strokeWidth={1.5} />
      {before.length > 1 && <path d={path(before)} fill="none" stroke={C.glow} strokeWidth={3} strokeLinejoin="round" />}
      {after.length > 1 && <path d={path(after)} fill="none" stroke={C.glowDim} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="6 6" />}
      {implied != null && (
        <>
          <line x1={X(tr)} x2={X(tr)} y1={0} y2={H} stroke={C.reading} strokeOpacity={0.6} strokeWidth={1.5} />
          {actual != null && <line x1={X(tr)} x2={xe} y1={Y(implied)} y2={Y(implied)} stroke={C.reading} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="2 6" />}
          {actual != null && <line x1={xe} x2={xe} y1={Y(implied)} y2={Y(actual)} stroke={C.miss} strokeWidth={8} strokeLinecap="round" />}
          <circle cx={X(tr)} cy={Y(implied)} r={9} fill={C.reading} />
        </>
      )}
      {actual != null && <circle cx={xe} cy={Y(actual)} r={9} fill={C.screen} stroke={C.glow} strokeWidth={3.5} />}
    </svg>
  );
}

function Screen({ f, row }: { f: Featured; row: InstrumentRow }) {
  const r = row.reading, g = row.grade;
  const taken = r.status === "taken";
  return (
    <div style={{ display: "flex", flexDirection: "column", width: 528, height: 502, padding: "30px 32px", borderRadius: 26, background: C.screen, color: C.glow }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <Label>{`Weekend to Mon ${fmtShortDate(mondayIso(f.monday))}`}</Label>
        <Label color={C.glow}>{`${row.ticker}x · ${row.name}`}</Label>
      </div>
      <div style={{ display: "flex", gap: 40, marginTop: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Label>Sunday reading</Label>
          {taken ? <Dot size={46} color={C.reading}>{pctFromBps(r.impliedBps!)}</Dot> : <div style={{ fontFamily: "Instrument", fontWeight: 600, fontSize: 32, letterSpacing: 3, color: C.reading }}>REFUSED</div>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Label>Monday open</Label>
          {g ? <Dot size={46} color={C.glow}>{pctFromBps(g.actualBps)}</Dot> : <Dot size={46} color={C.glowDim}>9:30</Dot>}
        </div>
      </div>
      <div style={{ display: "flex", marginTop: 12, fontFamily: "Instrument", fontSize: 18, color: C.glowDim }}>
        {`Against Friday’s close, ${usd(r.friClose.price)}`}
      </div>
      <div style={{ display: "flex", marginTop: 20 }}>
        <Trace f={f} row={row} W={464} H={134} />
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginTop: "auto" }}>
        {g && g.missBps != null ? (
          <>
            <Dot size={96} color={C.miss}>{int(Math.abs(g.missBps))}</Dot>
            <div style={{ display: "flex", flexDirection: "column", paddingBottom: 8 }}>
              <div style={{ fontFamily: "Condensed", fontWeight: 600, fontSize: 26, letterSpacing: 2, color: C.miss }}>BPS MISSED</div>
              <div style={{ fontFamily: "Instrument", fontSize: 19, color: C.glowDim }}>{`Sunday read ${g.missBps < 0 ? "low" : "high"} (${bps(g.missBps)})`}</div>
              <div style={{ fontFamily: "Instrument", fontSize: 19, color: C.glowDim }}>{g.closer ? "Closer than Friday’s close" : "Further off than Friday’s close"}</div>
            </div>
          </>
        ) : !taken ? (
          <div style={{ fontFamily: "Instrument", fontSize: 24, color: C.glowDim }}>{`No reading: ${r.refusal?.reason === "stale" ? "too few trades before 22:00 UTC" : r.refusal?.reason === "thin" ? "the pool was too thin" : "a source was unavailable"}. A refused weekend is never graded.`}</div>
        ) : (
          <div style={{ fontFamily: "Instrument", fontSize: 24, color: C.glowDim }}>{`Read Sunday ${usd(r.price!)}. Graded at 9:30 New York.`}</div>
        )}
      </div>
    </div>
  );
}

/** The static font instances the card needs (Satori ignores variable-font axes). OFL; licences beside them. */
// Read once, when the module loads: a file read inside the image handler would stop it being prerendered.
const font = (file: string) => readFile(join(process.cwd(), "src/assets/fonts", file));
const files = Promise.all([
  font("InstrumentSans-Regular.ttf"),
  font("InstrumentSans-SemiBold.ttf"),
  font("InstrumentSans-SemiCondensedSemiBold.ttf"),
  font("Doto-Black.ttf"),
]);

export async function cardFonts() {
  const [regular, semibold, condensed, doto] = await files;
  return [
    { name: "Instrument", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Instrument", data: semibold, weight: 600 as const, style: "normal" as const },
    { name: "Condensed", data: condensed, weight: 600 as const, style: "normal" as const },
    { name: "Doto", data: doto, weight: 900 as const, style: "normal" as const },
  ];
}

export function ShareCard({ f, graded, since }: { f: Featured | null; graded: number; since: string | null }) {
  const row = f?.rows[0] ?? null;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", gap: 40, padding: 64, background: C.surface, color: C.text, fontFamily: "Instrument" }}>
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Mark px={46} />
          <div style={{ fontFamily: "Instrument", fontWeight: 600, fontSize: 36, letterSpacing: -0.5 }}>offbell</div>
        </div>
        <div style={{ display: "flex", marginTop: 40, fontFamily: "Condensed", fontWeight: 600, fontSize: 52, lineHeight: 1.05, letterSpacing: -1 }}>{site.thesis}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: "auto", fontSize: 20, color: C.muted }}>
          {graded > 0 && since && <div style={{ display: "flex" }}>{`${int(graded)} weekends graded by Offbell since ${fmtShortDate(mondayIso(since))} ${since.slice(0, 4)}`}</div>}
          <div style={{ display: "flex", fontWeight: 600, color: C.text }}>Data by CoinGecko API</div>
        </div>
      </div>
      {f && row ? (
        <Screen f={f} row={row} />
      ) : (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 528, height: 502, padding: 40, borderRadius: 26, background: C.screen, color: C.glowDim, fontSize: 28, textAlign: "center" }}>
          The first reading is taken Sunday at 22:00 UTC.
        </div>
      )}
    </div>
  );
}
