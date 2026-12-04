// One stored weekend by its Monday, with everything around it the weekend page needs.
import 'server-only';
import { loadWeekends } from './page-data';

const MONDAY = /^\d{4}-\d{2}-\d{2}$/;

export async function loadWeekend(monday: string) {
  const loaded = await loadWeekends();
  const doc = MONDAY.test(monday) ? loaded.docs.find((d) => d.monday === monday) ?? null : null;
  return { ...loaded, doc };
}

const PRERENDER = 12;

/** The weekends prerendered at build time: the most recent ones. Any other stored weekend renders on its first
 * visit and is kept. Cache Components needs at least one param to validate the route; an unknown one is a 404. */
export async function weekendParams(): Promise<{ monday: string }[]> {
  const { docs } = await loadWeekends();
  const mondays = docs.map((d) => d.monday).sort().reverse().slice(0, PRERENDER);
  return mondays.length ? mondays.map((monday) => ({ monday })) : [{ monday: 'none' }];
}
