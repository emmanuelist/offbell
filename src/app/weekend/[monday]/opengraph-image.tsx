// The link preview for one weekend: the share card drawn from that weekend, not the latest.
import { ImageResponse } from 'next/og';
import { cardFor } from '@/lib/card-data';
import { CARD_SIZE, cardFonts, ShareCard } from '@/lib/share-card';
import site from '@/lib/site.json';
import { loadWeekend, weekendParams } from '@/lib/weekend-page';

export const generateStaticParams = weekendParams;

export const alt = `${site.name}: one weekend's Solana price for five US stocks, against Monday's open`;
export const size = CARD_SIZE;
export const contentType = 'image/png';

const fonts = await cardFonts();

export default async function Image({ params }: { params: Promise<{ monday: string }> }) {
  const { monday } = await params;
  const { doc, docs } = await loadWeekend(monday);
  const card = await cardFor(doc, docs);
  return new ImageResponse(<ShareCard {...card} />, { ...size, fonts });
}
