// The weekend maths (DATA_CONTRACTS "The maths"). Raw USD numbers in, unrounded basis points out.

export type Band = 'mark' | 'near' | 'wide';

export const bps = (a: number, b: number) => (a / b - 1) * 10_000;

export function band(missBps: number): Band {
  const m = Math.abs(missBps);
  return m < 25 ? 'mark' : m < 100 ? 'near' : 'wide';
}

export interface Graded {
  actualBps: number;
  missBps: number | null;
  fridayMissBps: number;
  closer: boolean | null;
  band: Band | null;
}

/** Grades one reading against Monday's open. `sunday` is null when the reading was refused. */
export function grade(friClose: number, monOpen: number, sunday: number | null): Graded {
  const actualBps = bps(monOpen, friClose);
  const fridayMissBps = bps(friClose, monOpen);
  if (sunday == null) return { actualBps, missBps: null, fridayMissBps, closer: null, band: null };
  const missBps = bps(sunday, monOpen);
  return { actualBps, missBps, fridayMissBps, closer: Math.abs(missBps) < Math.abs(fridayMissBps), band: band(missBps) };
}

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
