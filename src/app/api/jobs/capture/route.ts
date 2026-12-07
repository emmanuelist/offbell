// Sunday capture (DATA_CONTRACTS "Jobs"): runs from Sun 22:05 UTC, retried by later schedule slots.
import { revalidateTag } from 'next/cache';
import { runCapture } from '@/lib/jobs';
import { authorized, mondayParam, scheduledAt } from '@/lib/job-route';
import { writeMemo } from '@/lib/proof';
import { weekendStore } from '@/lib/store';
import { upcomingMonday } from '@/lib/time';

export const maxDuration = 300;

export async function POST(request: Request) {
  if (!authorized(request)) return new Response('Unauthorized', { status: 401 });
  const monday = mondayParam(request) ?? upcomingMonday(scheduledAt(request));
  const out = await runCapture(monday, weekendStore, writeMemo);
  const summary = {
    job: 'capture',
    monday,
    status: out.status,
    fingerprint: 'doc' in out ? out.doc.fingerprint : null,
    signature: 'doc' in out ? (out.doc.proof?.signature ?? null) : null,
    readings: 'doc' in out ? out.doc.readings.map((r) => ({ ticker: r.ticker, status: r.status, price: r.price ?? null, refusal: r.refusal?.reason ?? null })) : [],
    error: 'error' in out ? out.error : null,
  };
  if ('doc' in out) revalidateTag('weekends', { expire: 0 });
  console.log(JSON.stringify(summary));
  return Response.json(summary, { status: out.status === 'stored-without-proof' ? 500 : 200 });
}
