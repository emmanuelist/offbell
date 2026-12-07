// The nav and the footer every page shares. The footer carries the source credits: CoinGecko wherever its
// data appears, Jupiter wherever tradable size appears (D-013), and which figures are Offbell's own.
import Link from 'next/link';
import { fmtShortDate, fmtUtc } from '@/lib/format';
import { Logo } from './logo';

export function SiteNav({ current }: { current?: 'method' } = {}) {
  return (
    <>
    <a className="skip" href="#main">Skip to content</a>
    <nav className="nav" aria-label="Main">
      <Link className="brand" href="/" aria-label="Offbell, home"><Logo /></Link>
      <ul>
        <li><Link href="/#record">Record</Link></li>
        <li><Link href="/method" aria-current={current === 'method' ? 'page' : undefined}>Method</Link></li>
      </ul>
    </nav>
    </>
  );
}

export function SiteFoot({ readAt, jupiter = false }: { readAt: string; jupiter?: boolean }) {
  return (
    <footer className="foot">
      <p>
        <b>
          Data by{' '}
          <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API</a>.
        </b>{' '}
        Onchain prices, candles, trades and pool depth for xStocks pools on Solana. Friday closes and Monday opens: Yahoo Finance chart data.
        {jupiter && (
          <>
            {' '}
            <b>
              Quotes powered by{' '}
              <a href="https://jup.ag" target="_blank" rel="noreferrer">Jupiter (Metis)</a>.
            </b>
          </>
        )}
      </p>
      <p>
        Readings, misses, bands, counts{jupiter ? ', buying costs' : ''} and refusals are <Link href="/method#sources"><b>Offbell&rsquo;s own measurement</b></Link>, not CoinGecko&rsquo;s. Weekend store read{' '}
        {fmtShortDate(readAt)}, {fmtUtc(readAt)}.
      </p>
    </footer>
  );
}
