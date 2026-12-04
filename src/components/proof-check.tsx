'use client';
// The proof check on a weekend page: the visitor's browser recomputes the fingerprint from the stored readings and
// compares it with the memo Offbell published on Solana devnet before the open. Then it can try a tampered copy
// (one Sunday price moved by a cent) to show the check failing.
import { useState } from 'react';
import { fmtDayMonth, fmtNy, fmtUtc, shortAddr, usd } from '@/lib/format';
import type { WeekendDoc } from '@/lib/types';
import { fetchDevnetTx, PROOF_SIGNER, verifyWeekend, type CheckId, type Verdict } from '@/lib/verify';

type State =
  | { s: 'idle' }
  | { s: 'running' }
  | { s: 'done'; v: Verdict; tampered: null | { ticker: string; from: number; to: number } }
  | { s: 'error'; message: string };

const LABEL: Record<CheckId, string> = {
  weekend: 'The memo names this weekend',
  fingerprint: 'Same fingerprint',
  signer: 'Signed by Offbell’s devnet key',
  time: 'Confirmed before Monday’s open',
};

export function ProofCheck({ monday, signature, prefix = '' }: { monday: string; signature: string; prefix?: string }) {
  const [state, setState] = useState<State>({ s: 'idle' });

  async function run(tamper: boolean) {
    setState({ s: 'running' });
    try {
      const res = await fetch(`/weekend/${monday}/data.json`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`the weekend's data answered ${res.status}`);
      const doc = ((await res.json()) as { weekend: WeekendDoc }).weekend;
      let tampered: { ticker: string; from: number; to: number } | null = null;
      if (tamper) {
        const r = doc.readings.find((x) => x.status === 'taken' && x.price != null);
        if (!r) throw new Error('this weekend has no price to change');
        const to = Math.round((r.price! + 0.01) * 100) / 100;
        tampered = { ticker: r.ticker, from: r.price!, to };
        r.price = to;
      }
      const tx = await fetchDevnetTx(signature);
      setState({ s: 'done', v: await verifyWeekend(doc, tx, { prefix }), tampered });
    } catch (e) {
      setState({ s: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  }

  if (state.s === 'idle' || state.s === 'running') {
    return (
      <div className="pcheck">
        <button type="button" className="btn" onClick={() => run(false)} disabled={state.s === 'running'} aria-busy={state.s === 'running'}>
          {state.s === 'running' ? 'Checking…' : 'Check it in your browser'}
        </button>
        <small>
          Your browser recomputes the fingerprint from this page&rsquo;s readings and reads the memo from Solana devnet itself, not from Offbell.
        </small>
      </div>
    );
  }

  if (state.s === 'error') {
    return (
      <div className="pcheck" role="alert">
        <p className="pverdict fail">The check couldn&rsquo;t finish: {state.message}. Nothing on this page has changed.</p>
        <button type="button" className="btn ghost" onClick={() => run(false)}>Try again</button>
      </div>
    );
  }

  const { v, tampered } = state;
  const detail: Record<CheckId, React.ReactNode> = {
    weekend: v.memoMonday ? `Memo for the weekend to ${fmtDayMonth(`${v.memoMonday}T12:00:00Z`)}` : 'No Offbell memo in that transaction',
    fingerprint: (
      <>
        <span className="hrow"><span>Recomputed in your browser</span><code className="hash">{v.recomputed}</code></span>
        <span className="hrow"><span>Published on devnet</span><code className="hash">{v.published ?? 'none'}</code></span>
      </>
    ),
    signer: <>Fee payer and signer {shortAddr(PROOF_SIGNER)}</>,
    time: v.blockTime ? `${fmtDayMonth(v.blockTime)} ${fmtUtc(v.blockTime)}; the open was ${fmtDayMonth(v.openAt)}, ${fmtNy(v.openAt)}` : 'No block time on that transaction',
  };

  return (
    <div className="pcheck" aria-live="polite">
      {tampered && (
        <p className="ptamper">
          Tampered copy: {tampered.ticker}&rsquo;s Sunday price changed from {usd(tampered.from)} to {usd(tampered.to)}, in your browser only.
        </p>
      )}
      <ol className="pchecks">
        {v.checks.map((c) => (
          <li key={c.id} data-ok={c.ok}>
            <span className="pmark" aria-hidden="true">{c.ok ? '✓' : '✕'}</span>
            <span>
              <b>{LABEL[c.id]}: {c.ok ? 'yes' : 'no'}</b>
              <span className="pdetail">{detail[c.id]}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className={`pverdict ${v.ok ? 'pass' : 'fail'}`}>{verdictText(v, tampered != null)}</p>
      <div className="pactions">
        {tampered ? (
          <button type="button" className="btn ghost" onClick={() => run(false)}>Check the stored copy again</button>
        ) : (
          <button type="button" className="btn ghost" onClick={() => run(true)}>Try a tampered copy</button>
        )}
      </div>
    </div>
  );
}

/** One sentence naming the first check that failed, so the verdict never claims more than the checks show. */
function verdictText(v: Verdict, tampered: boolean): string {
  if (v.ok) return 'Verified: the readings on this page are the ones Offbell published on Solana devnet before Monday’s open.';
  const failed = (id: CheckId) => !v.checks.find((c) => c.id === id)!.ok;
  if (failed('weekend') || failed('signer')) return 'Not verified: that transaction is not an Offbell memo for this weekend.';
  if (failed('fingerprint'))
    return tampered
      ? 'Not verified: change one number by a cent and the fingerprint no longer matches the memo.'
      : 'Not verified: the readings stored here do not match the fingerprint that was published.';
  return 'Not verified as published before the open: the fingerprint matches, but the memo was confirmed after Monday’s open.';
}
