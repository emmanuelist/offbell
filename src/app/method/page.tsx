// The method: how every number on the site is made, one section per rule, in the order a weekend happens.
// The worked example and the totals are computed from the weekend store, so the formulas run on real numbers.
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DotNum } from '@/components/dot-num';
import { SiteFoot, SiteNav } from '@/components/site-chrome';
import { StockKeys } from '@/components/stock-keys';
import { MIN_CANDLE_VOLUME_USD, MIN_DEPTH_USD, LOOKBACK_HOURS } from '@/lib/reading';
import { BAND_WORD, bpsNum, compactUsd, fmtDate, fmtNy, fmtUtc, int, mondayIso, shortAddr, usd } from '@/lib/format';
import { totals, workedExample, type Worked } from '@/lib/method';
import { loadWeekends } from '@/lib/page-data';
import { RULES, type RuleId } from '@/lib/rules';
import site from '@/lib/site.json';
import { PROOF_SIGNER } from '@/lib/verify';

export const metadata: Metadata = {
  title: `Method: how every number is made · ${site.name}`,
  description:
    'The reading rule, the maths, refusals, sources and their limits: how Offbell reads each xStock on Solana at Sunday 22:00 UTC and grades it against Monday’s open.',
  alternates: { canonical: '/method' },
};

const day = (monday: string) => fmtDate(mondayIso(monday));
const pct = (n: number, d: number) => `${Math.round((n / d) * 100)}%`;
const nyHour = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hour12: false });

function Fx({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="fx">
      {rows.map(([name, formula]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd><code>{formula}</code></dd>
        </div>
      ))}
    </dl>
  );
}

/** The four formulas worked through on one real weekend, on the instrument's screen. */
function WorkedExample({ w }: { w: Worked }) {
  const early = nyHour.format(new Date(w.friCloseAt)) === '13';
  const candleEnd = new Date(Date.parse(w.candleAt) + 3_600_000).toISOString();
  const line = (label: string, sum: string, result: ReactNode, tone = '') => (
    <div className={`wx-row ${tone}`}>
      <span className="lbl">{label}</span>
      <code>{sum}</code>
      <b>{result}</b>
    </div>
  );
  return (
    <figure className="device worked" aria-labelledby="wx-cap">
      <div className="screen">
        <div className="sbar">
          <span id="wx-cap">Worked example · {w.ticker}x, weekend to {day(w.monday)}</span>
          <span>{w.capture === 'live' ? 'Captured live' : 'Recomputed'}</span>
        </div>
        <div className="wx-in">
          <div className="r">
            <span className="lbl">Friday close</span>
            <b><DotNum>{usd(w.friClose)}</DotNum></b>
            <small>{fmtNy(w.friCloseAt)}{early ? ' (early close)' : ''}</small>
          </div>
          <div className="r sun">
            <span className="lbl">Sunday reading</span>
            <b><DotNum>{usd(w.sunday)}</DotNum></b>
            <small>Candle to {fmtUtc(candleEnd)}, {compactUsd(w.candleVolumeUsd)} traded</small>
          </div>
          <div className="r">
            <span className="lbl">Monday open</span>
            <b><DotNum>{usd(w.monOpen)}</DotNum></b>
            <small>{fmtNy(w.monOpenAt)}</small>
          </div>
        </div>
        <div className="wx">
          {line('Sunday’s move', `(${usd(w.sunday)} ÷ ${usd(w.friClose)} − 1) × 10,000`, `${bpsNum(w.impliedBps)} bps`, 'sun')}
          {line('Monday’s move', `(${usd(w.monOpen)} ÷ ${usd(w.friClose)} − 1) × 10,000`, `${bpsNum(w.actualBps)} bps`)}
          {line('The miss', `(${usd(w.sunday)} ÷ ${usd(w.monOpen)} − 1) × 10,000`, `${bpsNum(w.missBps)} bps`, 'miss')}
          {line('Friday’s miss', `(${usd(w.friClose)} ÷ ${usd(w.monOpen)} − 1) × 10,000`, `${bpsNum(w.fridayMissBps)} bps`)}
          {line(
            'Closer?',
            `|${bpsNum(w.missBps)}| ${w.closer ? '<' : '≥'} |${bpsNum(w.fridayMissBps)}|`,
            w.closer ? 'Yes, Sunday was closer' : 'No, Friday’s close was closer',
          )}
          {line('Band', `|${bpsNum(w.missBps)}| ${w.band === 'mark' ? '< 25' : w.band === 'near' ? 'from 25 to 100' : '≥ 100'}`, BAND_WORD[w.band])}
        </div>
        <p className="rnote">
          Computed here from the stored prices with the same maths the jobs use.{' '}
          <Link href={`/weekend/${w.monday}`}>Open this weekend</Link> to see it on the instrument.
        </p>
      </div>
    </figure>
  );
}

export default async function MethodPage() {
  const { docs, readAt } = await loadWeekends();
  const w = workedExample(docs);
  const T = totals(docs);
  const refusedTotal = T.refused.stale + T.refused.thin + T.refused.unavailable;

  const sections: Record<RuleId, { title: string; body: ReactNode }> = {
    weekend: {
      title: 'What a weekend is',
      body: (
        <>
          <p>
            A weekend runs from Friday&rsquo;s close on the US exchanges to Monday&rsquo;s open, and is named by that Monday: the weekend to 30 Nov 2026.
            Friday&rsquo;s close is 16:00 New York time, or 13:00 on an early-close day (the record has two, the Fridays after Thanksgiving in 2025 and
            2026). Monday&rsquo;s open is 9:30 New York time. Times on the site are shown in UTC or New York time, and always say which.
          </p>
          <p>
            A weekend whose Friday or Monday is a US market holiday is skipped: there is no ordinary close or open to measure it against, so it is neither
            graded nor refused. A holiday is read from the data itself: SPY has no daily bar that day. {int(T.weekends)} weekends are stored
            {T.first ? `, from ${day(docs.map((d) => d.monday).sort()[0])}` : ''}.
          </p>
        </>
      ),
    },
    'friday-close': {
      title: 'Friday’s close',
      body: (
        <p>
          The official closing price of the stock itself (not the xStock) for Friday&rsquo;s session, from Yahoo Finance&rsquo;s daily chart data. It is the
          baseline: every percentage on the site is a move against it, so a Sunday reading of +0.94% means the xStock last traded 0.94% above Friday&rsquo;s
          close.
        </p>
      ),
    },
    'sunday-reading': {
      title: 'Sunday’s reading, 22:00 UTC',
      body: (
        <>
          <ol className="steps">
            <li>Take the pool&rsquo;s hourly candles from CoinGecko that open between 14:00 and 21:00 UTC on Sunday: the {LOOKBACK_HOURS} hours before the reading.</li>
            <li>
              The reading is the closing price of the newest of those candles with at least ${MIN_CANDLE_VOLUME_USD} traded in it. When that is the 21:00
              candle, the price is as of 22:00 UTC.
            </li>
            <li>If no hour reaches ${MIN_CANDLE_VOLUME_USD}, the reading is <a href="#refusals">refused</a>.</li>
          </ol>
          <p>
            Why 22:00 UTC: it is never after US stock futures reopen (22:00 UTC in US summer, 23:00 in winter). The reading is the weekend&rsquo;s price on
            Solana before any US venue starts pricing Monday.
          </p>
          <p>
            Each stock is read from one pool: the deepest USDC pool for its xStock on Solana when coverage was set, on 3 Dec 2026. All five are Raydium
            CLMM pools. A stock&rsquo;s history starts with the first weekend after its pool was created; before that it has no reading at all, which is
            not a refusal. Each stock&rsquo;s page names its pool:
          </p>
          <StockKeys label="Each stock’s pool and record" />
        </>
      ),
    },
    refusals: {
      title: 'When a reading is refused',
      body: (
        <>
          <p>
            A reading that can&rsquo;t be trusted is refused, and shown with its reason, never as a price. A refused weekend is not graded and counts nowhere
            in the record. The checks run in this order:
          </p>
          <dl className="mdl">
            <div>
              <dt>Pool too thin</dt>
              <dd>
                The pool held under ${int(MIN_DEPTH_USD)} of liquidity (CoinGecko&rsquo;s reserve in USD) when read. Live readings only: depth has no history,
                so a recomputed weekend can&rsquo;t be checked for it.
              </dd>
            </div>
            <div>
              <dt>Pool too quiet</dt>
              <dd>No hour in the {LOOKBACK_HOURS} before 22:00 UTC had ${MIN_CANDLE_VOLUME_USD} of trades, so there is no recent price worth printing.</dd>
            </div>
            <div>
              <dt>Source failed</dt>
              <dd>CoinGecko or Yahoo still failed after retries (1, 2 and 4 seconds apart after a rate limit). The refusal keeps the error.</dd>
            </div>
          </dl>
          <p>
            So far {refusedTotal === 0 ? 'no reading has been refused' : `${refusedTotal} readings ${refusedTotal === 1 ? 'was' : 'were'} refused`}
            {refusedTotal > 0 && `: ${T.refused.stale} too quiet, ${T.refused.thin} too thin, ${T.refused.unavailable} for a failed source`}. The homepage lists
            them under Refused weekends, and each stock&rsquo;s page shows them in place.
          </p>
        </>
      ),
    },
    'monday-open': {
      title: 'Monday’s open',
      body: (
        <p>
          The official opening price of Monday&rsquo;s session at 9:30 New York, from the same Yahoo daily data. The grading job runs from 15:00 UTC on Monday,
          after the open in both summer and winter time, and again every half hour until 16:30 if the open isn&rsquo;t in yet. Until then the weekend shows
          as taken, awaiting the open.
        </p>
      ),
    },
    miss: {
      title: 'The miss',
      body: (
        <>
          <Fx
            rows={[
              ['Sunday’s move', '(Sunday ÷ Friday close − 1) × 10,000'],
              ['Monday’s move', '(Monday open ÷ Friday close − 1) × 10,000'],
              ['The miss', '(Sunday ÷ Monday open − 1) × 10,000'],
              ['Friday’s miss', '(Friday close ÷ Monday open − 1) × 10,000'],
            ]}
          />
          <p>
            All four are in basis points: 100 bps is 1%. A negative miss means Sunday read low, under the open; a positive one, that it read high. Every
            number is stored unrounded and rounded once, for display. Percentages on the instrument are the same moves divided by 100.
          </p>
          {w ? <WorkedExample w={w} /> : <p className="tnote">No weekend has been graded yet, so there is nothing to work through.</p>}
        </>
      ),
    },
    bands: {
      title: 'Bands',
      body: (
        <>
          <ul className="bandkey">
            <li><span className="chip" data-band="mark">{BAND_WORD.mark}</span>a miss under 25 bps</li>
            <li><span className="chip" data-band="near">{BAND_WORD.near}</span>25 to 100 bps</li>
            <li><span className="chip" data-band="wide">{BAND_WORD.wide}</span>100 bps or more</li>
          </ul>
          <p>A band grades the size of the miss, whichever way it went. A refused reading has no band.</p>
        </>
      ),
    },
    closer: {
      title: 'Closer, and the record',
      body: (
        <>
          <Fx rows={[['Closer', '|the miss| < |Friday’s miss|']]} />
          <p>
            Closer asks one question: was Sunday&rsquo;s price on Solana nearer Monday&rsquo;s open than Friday&rsquo;s close was? Friday&rsquo;s close is
            the baseline because it is the price you would use if there were no weekend market at all.
          </p>
          <p>
            The median miss is the middle of the misses&rsquo; sizes, ignoring direction; Friday&rsquo;s median is worked the same way. Every count on the site
            says how many weekends it covers and their dates.
          </p>
          {T.graded > 0 && (
            <p>
              Across all five stocks, Sunday was closer on <b>{T.closer} of {T.graded} graded weekends ({pct(T.closer, T.graded)})</b>, {day(T.first!)} to{' '}
              {day(T.last!)}. Each stock&rsquo;s page shows its own count, its median miss beside Friday&rsquo;s, and every weekend.
            </p>
          )}
        </>
      ),
    },
    provenance: {
      title: 'Where each number came from',
      body: (
        <>
          <p>Under the instrument, a plate says where the reading came from. Every field is read from CoinGecko&rsquo;s onchain data:</p>
          <dl className="mdl">
            <div>
              <dt>Pool</dt>
              <dd>The pool the reading was taken from, linked to its page on GeckoTerminal.</dd>
            </div>
            <div>
              <dt>Depth when read</dt>
              <dd>The pool&rsquo;s liquidity in USD at the moment of a live reading. Recomputed weekends don&rsquo;t have it.</dd>
            </div>
            <div>
              <dt>Traded in the reading hour</dt>
              <dd>The dollar volume of the candle the reading came from, and the hour it ended.</dd>
            </div>
            <div>
              <dt>Last trade before the reading</dt>
              <dd>The newest trade in the pool in the {LOOKBACK_HOURS} hours before 22:00 UTC, linked to its transaction on Solscan.</dd>
            </div>
            <div>
              <dt>The trace</dt>
              <dd>
                The pool&rsquo;s hourly closes from Friday&rsquo;s close to Monday&rsquo;s open, read when the page is drawn. After the reading it dims: it
                shows what traded later, which the reading couldn&rsquo;t know.
              </dd>
            </div>
          </dl>
        </>
      ),
    },
    size: {
      title: 'Buying, against the pool price',
      body: (
        <>
          <p>
            From the first live capture, three quotes are taken right after the reading: buying $1,000, $10,000 and $100,000 of the xStock with USDC. Each is
            shown as what it cost over the pool&rsquo;s price, fees and price impact included:
          </p>
          <Fx rows={[['Cost', '(dollars ÷ shares received ÷ pool price − 1) × 10,000']]} />
          <p>
            Only that figure is kept, not the quote. A small buy can cost less than the pool price, a negative figure, when the pool&rsquo;s quoted price lags
            the market; it is shown as measured. A failed quote shows as &ldquo;no quote&rdquo; and never refuses the reading. Quotes powered by Jupiter
            (Metis); the costs are Offbell&rsquo;s computation.
          </p>
        </>
      ),
    },
    proof: {
      title: 'Live, recomputed, and the proof',
      body: (
        <>
          <p>
            A <b>live</b> weekend is read on Sunday night by a scheduled job, from 22:05 UTC and again every half hour until 23:35. Before Monday&rsquo;s open
            its readings are fingerprinted (SHA-256 over the readings as canonical JSON: keys sorted, no spaces) and the fingerprint is written to Solana
            devnet as a memo, <code>offbell:v1:&#123;monday&#125;:&#123;fingerprint&#125;</code>. Grades are added after the open, outside the fingerprint,
            so a reading can&rsquo;t be changed after the open without its fingerprint no longer matching the memo.
          </p>
          <p>
            On a live weekend&rsquo;s page, &ldquo;Check it in your browser&rdquo; recomputes the fingerprint from that weekend&rsquo;s public JSON
            (<code>/weekend/&#123;monday&#125;/data.json</code>), reads the memo from Solana devnet directly, and checks four things: the memo names the
            weekend, the fingerprints match, Offbell&rsquo;s key ({shortAddr(PROOF_SIGNER)}) signed it, and it was confirmed before the open.
          </p>
          <p>
            A <b>recomputed</b> weekend was worked out after the fact, from CoinGecko candles and trades with the same rule, and has no memo.{' '}
            {T.live === 0
              ? `All ${int(T.weekends)} stored weekends are recomputed; the first live capture is Sunday 6 Dec 2026.`
              : `${T.live} of ${int(T.weekends)} stored weekends were captured live; the rest are recomputed.`}{' '}
            Every weekend says which it is.
          </p>
          <p>
            Every stored weekend, readings, grades, fingerprints and memos exactly as kept, is public as JSON at{' '}
            <a href="/weekends.json">/weekends.json</a>, with the source credits, for anyone to check or build on.
          </p>
        </>
      ),
    },
    sources: {
      title: 'Sources',
      body: (
        <dl className="mdl src">
          <div>
            <dt>CoinGecko API, onchain data</dt>
            <dd>
              Each pool&rsquo;s hourly candles, its trades, and its depth, 24-hour volume and price: the readings, the trace and the plate. Data by CoinGecko
              API, credited wherever it appears.
            </dd>
          </div>
          <div>
            <dt>Yahoo Finance chart data</dt>
            <dd>The five stocks&rsquo; daily opens and closes: Friday&rsquo;s close, Monday&rsquo;s open, and the holiday check. An unofficial interface.</dd>
          </div>
          <div>
            <dt>Jupiter Swap API (Metis)</dt>
            <dd>The three buying quotes, on live captures. Read-only; nothing is traded.</dd>
          </div>
          <div>
            <dt>Solana devnet</dt>
            <dd>The fingerprint memos, signed with free test funds. No real money is used anywhere.</dd>
          </div>
          <div>
            <dt>Offbell</dt>
            <dd>
              Readings, misses, bands, counts, refusals and buying costs are Offbell&rsquo;s own computation from the sources above, not any source&rsquo;s
              figures.
            </dd>
          </div>
        </dl>
      ),
    },
    limits: {
      title: 'Limits',
      body: (
        <ul className="limits">
          <li>
            <b>The history is recomputed.</b> Every weekend before the first live capture was worked out after the fact. The rule is the same, but nothing was
            published before those opens.
          </li>
          <li>
            <b>Samples are small.</b> NVDA and QQQ start in May 2026, when their pools were created, so a few weekends can swing their counts. Every
            figure shows its sample size so it can be read as such.
          </li>
          <li>
            <b>One pool, hourly.</b> Each stock is read from one pool, at an hourly close: one candle can hold a single trade. Trading in other pools or
            elsewhere isn&rsquo;t read.
          </li>
          <li>
            <b>The thin check is live only.</b> Pool depth has no history, so recomputed weekends were never checked for it.
          </li>
          <li>
            <b>Reference prices come from an unofficial interface.</b> Yahoo&rsquo;s chart data has no published terms or limits. A wrong bar would mis-grade
            a weekend; the widest miss in the record (NVDA, weekend to 23 Nov 2026) was checked against the xStock&rsquo;s own candles.
          </li>
          <li>
            <b>The reading stops at 22:00 UTC.</b> Anything that happens between then and Monday&rsquo;s open moves the open and not the reading, by design.
          </li>
          <li>
            <b>The proof lives on devnet.</b> Devnet is a test network and can be reset; a memo proves when a reading was published only while devnet keeps
            it.
          </li>
          <li>
            <b>Buying quotes are a moment.</b> They are taken minutes after the reading from a quote interface that is no longer maintained (Jupiter v1), and
            a quote is not a fill.
          </li>
          <li>
            <b>It measures; it doesn&rsquo;t advise.</b> Offbell shows how far the weekend price sat from the open. It doesn&rsquo;t trade, and nothing here is
            a recommendation.
          </li>
        </ul>
      ),
    },
  };

  return (
    <div className="wrap">
      <SiteNav current="method" />
      <main id="main">
      <header className="intro mhead">
        <div>
          <h1>How every number is made</h1>
          <p className="lede">
            Offbell reads each xStock&rsquo;s price on Solana at Sunday 22:00 UTC and grades it against Monday&rsquo;s open. This page is the whole rule, in
            the order a weekend happens, with its sources and what it can&rsquo;t tell you. The labels on the instrument link here.
          </p>
        </div>
      </header>

      <div className="mlayout">
        <nav className="mtoc" aria-label="On this page">
          <ol>
            {RULES.map((id) => (
              <li key={id}>
                <a href={`#${id}`}>{sections[id].title}</a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="mbody">
          {RULES.map((id, i) => (
            <section key={id} id={id} className="mrule" aria-labelledby={`${id}-h`}>
              <h2 id={`${id}-h`}>
                <span className="mnum" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                {sections[id].title}
              </h2>
              {sections[id].body}
            </section>
          ))}
        </article>
      </div>
      </main>

      <SiteFoot readAt={readAt} jupiter />
    </div>
  );
}
