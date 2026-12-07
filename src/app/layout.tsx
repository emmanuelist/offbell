import type { Metadata, Viewport } from "next";
import { Doto, Instrument_Sans } from "next/font/google";
import site from "@/lib/site.json";
import { Tips } from "@/components/tips";
import "./globals.css";

// Instrument Sans (OFL) for everything read as text, with its width axis for condensed labels.
// Doto (OFL) only for the instrument's numerals: a dot-matrix readout (D-006).
// Its fallback is our own (InstrumentFallback in globals.css): next/font's automatic one is tuned for regular
// text only, so bold and condensed lines rewrapped when the real face arrived (CLS 0.31 on tablet).
const instrument = Instrument_Sans({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-instrument",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["InstrumentFallback"],
});
const doto = Doto({ subsets: ["latin"], weight: ["700", "900"], variable: "--font-doto", display: "swap" });

// Absolute URLs for the link-preview image: production, each Vercel preview, and locally.
const host =
  process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
const origin = host ? `https://${host}` : `http://localhost:${process.env.PORT ?? 3000}`;

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: `${site.name} · ${site.thesis}`,
  description: site.lede,
  openGraph: { title: site.name, description: site.thesis, type: "website" },
  twitter: { card: "summary_large_image", title: site.name, description: site.thesis },
};

export const viewport: Viewport = { themeColor: site.themeColor };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${instrument.variable} ${doto.variable}`}>
      <body className="antialiased">
        {children}
        <Tips />
      </body>
    </html>
  );
}
