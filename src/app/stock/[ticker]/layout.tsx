import { TICKERS } from '@/lib/coverage';
import { stockSlug } from '@/lib/stock';

// All five stock pages are prerendered; any other segment renders the not-found page.
export function generateStaticParams() {
  return TICKERS.map((t) => ({ ticker: stockSlug(t) }));
}

export default function StockLayout({ children }: LayoutProps<'/stock/[ticker]'>) {
  return children;
}
