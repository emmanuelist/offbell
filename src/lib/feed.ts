// The public feed: every stored weekend exactly as stored, oldest first, with the credits and the fingerprint recipe.
import { attributionFor } from './attribution';
import type { WeekendDoc } from './types';

export const FINGERPRINT_OF =
  'canonical JSON (keys sorted at every depth, no whitespace) of weekend.{version, monday, capture, readAt, readingAt, readings}';

export function feedFrom(docs: WeekendDoc[]) {
  const weekends = [...docs].sort((a, b) => a.monday.localeCompare(b.monday));
  return {
    attribution: attributionFor(weekends),
    fingerprint: { algorithm: 'sha256' as const, of: FINGERPRINT_OF },
    count: weekends.length,
    first: weekends[0]?.monday ?? null,
    last: weekends.at(-1)?.monday ?? null,
    weekends,
  };
}
