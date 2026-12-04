// The five stocks as the instrument's keys, each a link to that stock's page. The current one has its light on.
import Link from 'next/link';
import { DISPLAY_ORDER, NAMES, type Ticker } from '@/lib/coverage';
import { stockSlug } from '@/lib/stock';

export function StockKeys({ current, label }: { current?: Ticker; label: string }) {
  return (
    <nav className="skeys" aria-label={label}>
      <ul>
        {DISPLAY_ORDER.map((t) => (
          <li key={t}>
            <Link className="key" href={`/stock/${stockSlug(t)}`} aria-current={t === current ? 'page' : undefined} aria-label={`${t}, ${NAMES[t]}`}>
              <i aria-hidden="true" />
              {t}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
