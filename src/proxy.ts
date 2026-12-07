// Unknown weekend and stock addresses answer 404. The pages stream their content behind the nav (instant navigations),
// so a page that finds nothing can no longer change the status it already sent: an unknown address got the not-found
// page with HTTP 200. These checks need no data, so they run here, before the page: a stock must be one of the five,
// and a weekend must be a real Monday from the first pool's first weekend to the coming one. An address that passes
// but has no stored weekend (a holiday Monday) still gets the not-found page from the page itself.
import { NextResponse, type NextRequest } from 'next/server';
import { POOL_CREATED, TICKERS } from '@/lib/coverage';

const DAY = 86_400_000;
const FIRST = Math.min(...Object.values(POOL_CREATED).map(Date.parse));

function knownWeekend(monday: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(monday)) return false;
  const t = Date.parse(`${monday}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== monday) return false;
  return new Date(t).getUTCDay() === 1 && t > FIRST && t <= Date.now() + 7 * DAY;
}

export function proxy(request: NextRequest) {
  const [, kind, slug] = request.nextUrl.pathname.split('/');
  const ok = kind === 'stock' ? TICKERS.some((t) => t.toLowerCase() === slug.toLowerCase()) : knownWeekend(slug);
  // A path no route matches renders the not-found page with a real 404
  return ok ? NextResponse.next() : NextResponse.rewrite(new URL('/not-a-page', request.url));
}

export const config = {
  matcher: ['/weekend/:monday', '/stock/:ticker'],
};
