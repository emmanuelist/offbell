'use client';
// Which stock is on the instrument: shared by the keys and the table rows. `moved` turns true at the first switch
// and stays true, so the instrument's intro motion plays once, on the first view, and never on a switch.
// The stock is kept in the address (?stock=nvda) with replaceState, so a shared or reloaded link shows the same stock
// without adding a history entry per switch. `back` is the table row a tap came from, when the tap scrolled the page
// up to the instrument: the instrument then offers the way back down.
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import { TICKERS, type Ticker } from '@/lib/coverage';

interface TickerState {
  ticker: Ticker;
  moved: boolean;
  setTicker: (t: Ticker) => void;
  back: string | null;
  setBack: (id: string | null) => void;
}

const Ctx = createContext<TickerState | null>(null);

const parse = (search: string): Ticker | null => {
  const s = new URLSearchParams(search).get('stock');
  return s ? (TICKERS.find((t) => t.toLowerCase() === s.toLowerCase()) ?? null) : null;
};
const still = () => () => {};

export function TickerProvider({ initial, available, children }: { initial: Ticker; available?: Ticker[]; children: ReactNode }) {
  // A link with ?stock= opens on that stock. The page is prerendered, so the server has no address to read: it renders
  // the default, and the browser's address takes over as the page hydrates.
  const search = useSyncExternalStore(still, () => window.location.search, () => '');
  const linked = parse(search);
  const fromLink = linked && linked !== initial && (available ?? TICKERS).includes(linked) ? linked : null;
  const [chosen, setChosen] = useState<Ticker | null>(null);
  const [back, setBack] = useState<string | null>(null);
  const ticker = chosen ?? fromLink ?? initial;
  const moved = chosen != null || fromLink != null;

  const setTicker = (t: Ticker) => {
    setChosen(t);
    const url = new URL(window.location.href);
    if (t === initial) url.searchParams.delete('stock');
    else url.searchParams.set('stock', t.toLowerCase());
    window.history.replaceState(window.history.state, '', url);
  };
  return <Ctx.Provider value={{ ticker, moved, setTicker, back, setBack }}>{children}</Ctx.Provider>;
}

export function useTicker() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTicker outside TickerProvider');
  return c;
}
