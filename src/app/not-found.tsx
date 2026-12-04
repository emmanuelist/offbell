// Unknown weekend, stock or path. Says how the addresses work and gives the ways back in. Next renders this with
// HTTP 200 inside a streamed page (soft 404, CONTEXT); Next adds a noindex meta.
import Link from "next/link";
import { SiteNav } from "@/components/site-chrome";
import { StockKeys } from "@/components/stock-keys";

export default function NotFound() {
  return (
    <div className="wrap">
      <SiteNav />
      <main id="main" className="lost">
        <header className="intro">
          <h1>No weekend or stock at this address.</h1>
          <p className="lede">
            A weekend lives at the date of its Monday, like <Link href="/weekend/2026-11-30">/weekend/2026-11-30</Link>, and only weekends that were read
            have a page; holiday weekends are skipped. A stock lives at its ticker, like <Link href="/stock/tsla">/stock/tsla</Link>.
          </p>
        </header>
        <p className="lostlinks">
          <Link href="/">The latest weekend</Link> · <Link href="/#record">The record</Link> · <Link href="/method">The method</Link>
        </p>
        <StockKeys label="The five stocks" />
      </main>
    </div>
  );
}
