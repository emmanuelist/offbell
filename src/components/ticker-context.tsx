'use client';
// Which stock is on the instrument: shared by the keys and the table rows.
import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Ticker } from '@/lib/coverage';

const Ctx = createContext<{ ticker: Ticker; setTicker: (t: Ticker) => void } | null>(null);

export function TickerProvider({ initial, children }: { initial: Ticker; children: ReactNode }) {
  const [ticker, setTicker] = useState<Ticker>(initial);
  return <Ctx.Provider value={{ ticker, setTicker }}>{children}</Ctx.Provider>;
}

export function useTicker() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTicker outside TickerProvider');
  return c;
}
