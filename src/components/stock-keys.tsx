// The five stocks as links to their pages, set like an index: a rule above each, the current one ruled heavy.
// Links, not keys: the keys on the instrument change what it shows; these go somewhere.
import Link from 'next/link';
import { DISPLAY_ORDER, NAMES, type Ticker } from '@/lib/coverage';
import { stockSlug } from '@/lib/stock';

export function StockKeys({ current, label }: { current?: Ticker; label: string }) {
  return (
    <nav className="skeys" aria-label={label}>
      <ul>
        {DISPLAY_ORDER.map((t) => (
          <li key={t}>
            <Link className="skey" href={`/stock/${stockSlug(t)}`} aria-current={t === current ? 'page' : undefined} aria-label={`${t}, ${NAMES[t]}`}>
              <b>{t}</b>
              <span aria-hidden="true">{NAMES[t]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
