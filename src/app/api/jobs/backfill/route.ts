// Backfill (DATA_CONTRACTS "Jobs"): recomputes past weekends, labelled `recomputed`. Manual, behind CRON_SECRET.
// POST /api/jobs/backfill?from=YYYY-MM-DD&to=YYYY-MM-DD (Mondays, at most 26 weekends per call).
import { revalidateTag } from 'next/cache';
import { backfillWeekends, mondaysBetween } from '@/lib/jobs';
import { authorized } from '@/lib/job-route';
import { weekendStore } from '@/lib/store';
import { isMonday, latestMonday } from '@/lib/time';

export const maxDuration = 300;

export async function POST(request: Request) {
  if (!authorized(request)) return new Response('Unauthorized', { status: 401 });
  const q = new URL(request.url).searchParams;
  const from = q.get('from') ?? '';
  const to = q.get('to') ?? '';
  if (!isMonday(from) || !isMonday(to) || from > to) return Response.json({ error: 'from and to must be Mondays, from ≤ to' }, { status: 400 });
  // Only weekends already graded by the open: never the one in progress.
  const mondays = mondaysBetween(from, to).filter((m) => m <= latestMonday(new Date()) && Date.parse(`${m}T16:00:00Z`) < Date.now());
  if (mondays.length > 26) return Response.json({ error: 'at most 26 weekends per call' }, { status: 400 });
  const results = await backfillWeekends(mondays, weekendStore);
  revalidateTag('weekends', { expire: 0 });
  console.log(JSON.stringify({ job: 'backfill', from, to, results }));
  return Response.json({ job: 'backfill', from, to, results });
}
