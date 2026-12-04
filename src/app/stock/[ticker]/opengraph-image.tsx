// A stock page's link preview: the share card for the latest weekend, led by this stock.
import { ImageResponse } from 'next/og';
import { cardFor } from '@/lib/card-data';
import { TICKERS } from '@/lib/coverage';
import { loadWeekends } from '@/lib/page-data';
import { CARD_SIZE, cardFonts, ShareCard } from '@/lib/share-card';
import site from '@/lib/site.json';
import { stockSlug, tickerFromSlug } from '@/lib/stock';

export const alt = `${site.name}: ${site.thesis}`;
export const size = CARD_SIZE;
export const contentType = 'image/png';
export const generateStaticParams = () => TICKERS.map((t) => ({ ticker: stockSlug(t) }));

const fonts = await cardFonts();

export default async function Image({ params }: { params: Promise<{ ticker: string }> }) {
  const t = tickerFromSlug((await params).ticker) ?? undefined;
  const { docs } = await loadWeekends();
  const latest = [...docs].sort((a, b) => b.monday.localeCompare(a.monday))[0] ?? null;
  return new ImageResponse(<ShareCard {...await cardFor(latest, docs, t)} />, { ...size, fonts });
}
