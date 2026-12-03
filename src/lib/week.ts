// Where we are in the trading week: market open (Mon open → Fri close), market closed (→ Sun reading),
// reading taken (→ Mon open). Holidays are ignored here; the jobs and the record handle them.
import { fridayCloseAt, latestMonday, mondayOpenAt, readingAt } from './time';

export type WeekState = 'open' | 'closed' | 'taken';

export interface Week {
  state: WeekState;
  weekMonday: string; // the Monday that opened this trading week
  nextMonday: string; // the Monday this week's reading is graded against
  lastOpenAt: string;
  fridayCloseAt: string;
  readingAt: string;
  nextOpenAt: string;
}

const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export function weekAt(now: Date): Week {
  let m = latestMonday(now);
  if (now.getTime() < Date.parse(mondayOpenAt(m))) m = addDays(m, -7); // Monday before the open still belongs to last week
  const next = addDays(m, 7);
  const w = { weekMonday: m, nextMonday: next, lastOpenAt: mondayOpenAt(m), fridayCloseAt: fridayCloseAt(next), readingAt: readingAt(next), nextOpenAt: mondayOpenAt(next) };
  const t = now.getTime();
  const state: WeekState = t < Date.parse(w.fridayCloseAt) ? 'open' : t < Date.parse(w.readingAt) ? 'closed' : 'taken';
  return { state, ...w };
}
