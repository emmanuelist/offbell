// The link preview on X, Discord and Telegram, and the gallery thumbnail: the share card for the weekend and
// stock the homepage leads with. Rendered from the weekend store, so it changes when a reading is taken or
// graded (the jobs revalidate the `weekends` tag).
import { ImageResponse } from "next/og";
import { DISPLAY_ORDER, type Ticker } from "@/lib/coverage";
import { loadTrace, loadWeekends } from "@/lib/page-data";
import { buildRecord } from "@/lib/record";
import { CARD_SIZE, cardFonts, ShareCard } from "@/lib/share-card";
import site from "@/lib/site.json";
import { featuredFrom, type Featured } from "@/lib/view";

export const alt = `${site.name}: ${site.thesis}`;
export const size = CARD_SIZE;
export const contentType = "image/png";

const fonts = await cardFonts();

export default async function Image() {
  const { docs } = await loadWeekends();
  const record = buildRecord(docs);
  const latest = [...docs].sort((a, b) => b.monday.localeCompare(a.monday))[0] ?? null;
  let f: Featured | null = null;
  if (latest) {
    const lead = DISPLAY_ORDER.find((t) => latest.readings.some((r) => r.ticker === t)) as Ticker | undefined;
    const pool = lead ? latest.readings.find((r) => r.ticker === lead)!.poolRef.pool : null;
    const trace = pool ? await loadTrace(pool, latest.monday) : null;
    f = featuredFrom(latest, record, lead ? { [lead]: trace } : {});
  }
  const graded = DISPLAY_ORDER.reduce((n, t) => n + record[t].graded.length, 0);
  const since = DISPLAY_ORDER.map((t) => record[t].first).filter((m): m is string => m != null).sort()[0] ?? null;
  return new ImageResponse(<ShareCard f={f} graded={graded} since={since} />, { ...size, fonts });
}
