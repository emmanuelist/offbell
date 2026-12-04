// The link preview on X, Discord and Telegram, and the gallery thumbnail: the share card for the weekend and
// stock the homepage leads with. Rendered from the weekend store, so it changes when a reading is taken or
// graded (the jobs revalidate the `weekends` tag).
import { ImageResponse } from "next/og";
import { cardFor } from "@/lib/card-data";
import { loadWeekends } from "@/lib/page-data";
import { CARD_SIZE, cardFonts, ShareCard } from "@/lib/share-card";
import site from "@/lib/site.json";

export const alt = `${site.name}: ${site.thesis}`;
export const size = CARD_SIZE;
export const contentType = "image/png";

const fonts = await cardFonts();

export default async function Image() {
  const { docs } = await loadWeekends();
  const latest = [...docs].sort((a, b) => b.monday.localeCompare(a.monday))[0] ?? null;
  const card = await cardFor(latest, docs);
  return new ImageResponse(<ShareCard {...card} />, { ...size, fonts });
}
