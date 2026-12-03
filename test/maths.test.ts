import { describe, expect, it } from 'vitest';
import { canonicalJson, memoText, sha256Hex } from '../src/lib/fingerprint';
import { band, grade, median } from '../src/lib/maths';

describe('grade', () => {
  it('grades TSLA, weekend of 30 Nov: Friday $400.00, Sunday $403.77, Monday open $415.02', () => {
    const g = grade(400, 415.02, 403.77);
    expect(g.actualBps).toBeCloseTo(375.5, 1);
    expect(g.missBps!).toBeCloseTo(-271.07, 1); // read low
    expect(g.fridayMissBps).toBeCloseTo(-361.9, 1);
    expect(g.closer).toBe(true);
    expect(g.band).toBe('wide');
  });

  it('keeps the actual move but no miss when the reading was refused', () => {
    const g = grade(283.78, 286.73, null);
    expect(g.missBps).toBeNull();
    expect(g.closer).toBeNull();
    expect(g.band).toBeNull();
    expect(g.actualBps).toBeCloseTo(103.95, 1);
  });

  it('bands by absolute miss at 25 and 100 bps', () => {
    expect(band(24.99)).toBe('mark');
    expect(band(-25)).toBe('near');
    expect(band(99.99)).toBe('near');
    expect(band(-100)).toBe('wide');
  });

  it('takes the median of even and odd samples', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});

describe('fingerprint', () => {
  it('sorts keys at every depth so key order never changes the hash', () => {
    expect(canonicalJson({ b: 1, a: { d: [1, { z: 1, y: 2 }], c: null } })).toBe('{"a":{"c":null,"d":[1,{"y":2,"z":1}]},"b":1}');
    expect(sha256Hex(canonicalJson({ a: 1, b: 2 }))).toBe(sha256Hex(canonicalJson({ b: 2, a: 1 })));
  });

  it('changes when any reading changes', () => {
    expect(sha256Hex(canonicalJson({ price: 403.77 }))).not.toBe(sha256Hex(canonicalJson({ price: 403.78 })));
  });

  it('formats the memo', () => {
    expect(memoText('2026-12-07', 'ab'.repeat(32))).toBe(`offbell:v1:2026-12-07:${'ab'.repeat(32)}`);
  });
});
