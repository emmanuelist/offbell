// Monday grade (DATA_CONTRACTS "Jobs"): runs from Mon 15:00 UTC, retried by later schedule slots.
import { revalidateTag } from 'next/cache';
import { runGrade } from '@/lib/jobs';
import { authorized, mondayParam, scheduledAt } from '@/lib/job-route';
import { weekendStore } from '@/lib/store';
import { latestMonday } from '@/lib/time';

export const maxDuration = 60;

export async function POST(request: Request) {
  if (!authorized(request)) return new Response('Unauthorized', { status: 401 });
  const monday = mondayParam(request) ?? latestMonday(scheduledAt(request));
  const out = await runGrade(monday, weekendStore);
  const summary = {
    job: 'grade',
    monday,
    status: out.status,
    grades: 'doc' in out ? (out.doc.grades ?? []).map((g) => ({ ticker: g.ticker, missBps: g.missBps, band: g.band })) : [],
    missing: 'missing' in out ? out.missing : [],
  };
  if ('doc' in out) revalidateTag('weekends', { expire: 0 });
  console.log(JSON.stringify(summary));
  return Response.json(summary, { status: out.status === 'not-yet' ? 503 : 200 });
}
