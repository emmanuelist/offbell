// Formatting, once, at the UI boundary (AGENTS "Frontend conventions"). Inputs are raw numbers.
export const MINUS = '−';

const usdFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compactFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 2 });
const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const pctFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const signed = (s: string, v: number) => (v > 0 ? `+${s}` : v < 0 ? `${MINUS}${s}` : s);

export const usd = (v: number) => usdFmt.format(v);
export const compactUsd = (v: number) => compactFmt.format(v);
export const int = (v: number) => intFmt.format(v);
/** Basis points as a signed percentage: 94.2 → "+0.94%". */
export const pctFromBps = (b: number) => signed(`${pctFmt.format(Math.abs(b) / 100)}%`, Math.round(Math.abs(b)) === 0 ? 0 : b);
/** Signed basis points: −271.1 → "−271 bps". */
export const bps = (b: number) => signed(`${intFmt.format(Math.abs(b))} bps`, Math.round(b));

/** Signed basis points without the unit, for columns headed in bps: −1975.4 → "−1,975". */
export const bpsNum = (b: number) => signed(intFmt.format(Math.abs(b)), Math.round(b));

export const direction = (missBps: number) => (missBps < 0 ? 'read low' : missBps > 0 ? 'read high' : 'on the open');
export const BAND_WORD = { mark: 'On the mark', near: 'Near', wide: 'Wide' } as const;

const utc = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...opts });
const ny = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', ...opts });
const dayMonth = utc({ weekday: 'short', day: 'numeric', month: 'short' });
const date = utc({ day: 'numeric', month: 'short', year: 'numeric' });
const shortDate = utc({ day: 'numeric', month: 'short' });
const hm = utc({ hour: '2-digit', minute: '2-digit', hour12: false });
const month = utc({ month: 'short' });
const nyHm = ny({ hour: 'numeric', minute: '2-digit' });
const nyDay = ny({ weekday: 'short' });

export const fmtDayMonth = (iso: string) => dayMonth.format(new Date(iso)); // "Sun 29 Nov"
export const fmtDate = (iso: string) => date.format(new Date(iso)); // "29 Nov 2026"
export const fmtShortDate = (iso: string) => shortDate.format(new Date(iso)); // "29 Nov"
/** "29 Nov" when the date falls in `year`, "29 Nov 2025" when it doesn't. */
export const fmtDateIn = (iso: string, year: number) => (new Date(iso).getUTCFullYear() === year ? fmtShortDate(iso) : fmtDate(iso));
export const fmtUtc = (iso: string) => `${hm.format(new Date(iso))} UTC`; // "22:00 UTC"
export const fmtNy = (iso: string) => `${nyDay.format(new Date(iso))} ${nyHm.format(new Date(iso))} New York`; // "Mon 9:30 AM New York"
/** Stored refusal details carry ISO times; shown, they read "Sun 21 Dec, 22:00 UTC". */
export const readable = (s: string) => s.replace(/\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?Z/g, (iso) => `${fmtDayMonth(iso)}, ${fmtUtc(iso)}`);
export const fmtMonth = (iso: string) => month.format(new Date(iso)); // "Nov"
export const mondayIso = (monday: string) => `${monday}T12:00:00Z`;

export const shortAddr = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
export const solscanTx = (sig: string) => `https://solscan.io/tx/${sig}`;
export const geckoPool = (pool: string) => `https://www.geckoterminal.com/solana/pools/${pool}`;
export const solscanToken = (mint: string) => `https://solscan.io/token/${mint}`;
export const devnetTx = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`;

/** "Fri 27 → Mon 30 Nov 2026", "Fri 30 Oct → Mon 2 Nov 2026", "Fri 31 Dec 2027 → Mon 3 Jan 2028". */
export function fmtWeekend(monday: string, friday: string): string {
  const [fd, fm, fy] = shortDateYear(friday);
  const [md, mm, my] = shortDateYear(monday);
  if (fy !== my) return `Fri ${fd} ${fm} ${fy} → Mon ${md} ${mm} ${my}`;
  if (fm !== mm) return `Fri ${fd} ${fm} → Mon ${md} ${mm} ${my}`;
  return `Fri ${fd} → Mon ${md} ${mm} ${my}`;
}
const shortDateYear = (ymd: string) => date.format(new Date(mondayIso(ymd))).split(' ');
