// Shared guard for the scheduled job routes. Vercel Schedules (path target) sends
// `Authorization: Bearer $CRON_SECRET` and the matched time in `ce-vssscheduledat` (D-010).
import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { isMonday } from './time';

export function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const got = request.headers.get('authorization') ?? '';
  if (!secret || secret.length < 16) return false;
  const want = `Bearer ${secret}`;
  return got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

/** The instant the run is for: the schedule's matched time (without jitter), else now. */
export function scheduledAt(request: Request): Date {
  const h = request.headers.get('ce-vssscheduledat');
  const d = h ? new Date(h) : new Date();
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

/** An explicit `?monday=YYYY-MM-DD` for a manual rerun, if valid. */
export function mondayParam(request: Request): string | null {
  const m = new URL(request.url).searchParams.get('monday');
  return m && isMonday(m) ? m : null;
}
