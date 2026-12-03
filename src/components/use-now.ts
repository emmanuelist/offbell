'use client';
// The current time, starting from the server's render time so the first client render matches the HTML.
import { useEffect, useState } from 'react';

export function useNow(initialIso: string, everyMs = 60_000): string {
  const [now, setNow] = useState(initialIso);
  useEffect(() => {
    const tick = () => setNow(new Date().toISOString());
    tick();
    const id = setInterval(tick, everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}
