// Weekend instants. A weekend is keyed by the Monday whose open it is graded against (DATA_CONTRACTS "Time").

const DAY = 86_400_000;

// Early closes (13:00 New York) that fall inside the record. Add a date only after checking the exchange calendar.
const EARLY_CLOSE: Record<string, [number, number]> = { '2025-11-28': [13, 0], '2026-11-27': [13, 0] };

const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const dayMs = (date: string) => Date.parse(`${date}T00:00:00Z`);

/** New York's UTC offset in minutes (e.g. -300 in winter) at a given instant. */
function nyOffsetMinutes(atMs: number): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', timeZoneName: 'longOffset' })
    .formatToParts(new Date(atMs))
    .find((p) => p.type === 'timeZoneName')!.value; // "GMT-05:00"
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(name);
  if (!m) return 0;
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
}

/** The UTC instant of a New York wall-clock time on a date. */
export function nyInstant(date: string, hour: number, minute: number): string {
  const naive = dayMs(date) + (hour * 60 + minute) * 60_000;
  // Offset at the naive instant is right except within an hour of a DST switch, which never meets 09:30 or 16:00.
  const utc = naive - nyOffsetMinutes(naive + 5 * 3_600_000) * 60_000;
  return new Date(utc).toISOString().replace('.000Z', 'Z');
}

export function isMonday(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(dayMs(date)).getUTCDay() === 1;
}

export function fridayOf(monday: string): string {
  return ymd(dayMs(monday) - 3 * DAY);
}

export function sundayOf(monday: string): string {
  return ymd(dayMs(monday) - DAY);
}

export function fridayCloseAt(monday: string): string {
  const friday = fridayOf(monday);
  const [h, m] = EARLY_CLOSE[friday] ?? [16, 0];
  return nyInstant(friday, h, m);
}

export function mondayOpenAt(monday: string): string {
  return nyInstant(monday, 9, 30);
}

/** Sunday 22:00 UTC: the reading is the close of the hourly candle that opens at 21:00 UTC (D-009). */
export function readingAt(monday: string): string {
  return `${sundayOf(monday)}T22:00:00Z`;
}

/** The Monday a job running at `now` works on: the next Monday on or after now's UTC date. */
export function upcomingMonday(now: Date): string {
  const start = dayMs(ymd(now.getTime()));
  const ahead = (8 - new Date(start).getUTCDay()) % 7;
  return ymd(start + ahead * DAY);
}

/** The Monday most recently reached at `now` (today if it's Monday). */
export function latestMonday(now: Date): string {
  const start = dayMs(ymd(now.getTime()));
  const back = (new Date(start).getUTCDay() + 6) % 7;
  return ymd(start - back * DAY);
}

export const toUnix = (iso: string) => Math.floor(Date.parse(iso) / 1000);
export const fromUnix = (s: number) => new Date(s * 1000).toISOString().replace('.000Z', 'Z');
