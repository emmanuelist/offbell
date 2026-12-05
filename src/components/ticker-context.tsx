'use client';
// Which stock is on the instrument: shared by the keys and the table rows. `moved` turns true at the first switch
// and stays true, so the instrument's intro motion plays once, on the first view, and never on a switch.
import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Ticker } from '@/lib/coverage';

const Ctx = createContext<{ ticker: Ticker; moved: boolean; setTicker: (t: Ticker) => void } | null>(null);

export function TickerProvider({ initial, children }: { initial: Ticker; children: ReactNode }) {
  const [ticker, set] = useState<Ticker>(initial);
  const [moved, setMoved] = useState(false);
  const setTicker = (t: Ticker) => {
    set(t);
    setMoved(true);
  };
  return <Ctx.Provider value={{ ticker, moved, setTicker }}>{children}</Ctx.Provider>;
}

export function useTicker() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTicker outside TickerProvider');
  return c;
}
