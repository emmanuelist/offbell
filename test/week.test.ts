import { describe, expect, it } from 'vitest';
import { weekAt } from '../src/lib/week';

describe('weekAt', () => {
  it('is "open" from Monday 9:30 New York to Friday close', () => {
    const w = weekAt(new Date('2026-12-03T23:00:00Z'));
    expect(w.state).toBe('open');
    expect(w.weekMonday).toBe('2026-11-30');
    expect(w.nextMonday).toBe('2026-12-07');
    expect(w.fridayCloseAt).toBe('2026-12-04T21:00:00Z');
    expect(w.readingAt).toBe('2026-12-06T22:00:00Z');
    expect(w.nextOpenAt).toBe('2026-12-07T14:30:00Z');
  });

  it('is "closed" from Friday close until the Sunday reading', () => {
    expect(weekAt(new Date('2026-12-05T10:00:00Z')).state).toBe('closed');
    expect(weekAt(new Date('2026-12-06T21:59:00Z')).state).toBe('closed');
  });

  it('is "taken" from Sunday 22:00 UTC until Monday open, Monday morning included', () => {
    expect(weekAt(new Date('2026-12-06T22:00:00Z')).state).toBe('taken');
    const mon = weekAt(new Date('2026-12-07T13:00:00Z'));
    expect(mon.state).toBe('taken');
    expect(mon.nextMonday).toBe('2026-12-07');
  });

  it('starts a new week at Monday open', () => {
    const w = weekAt(new Date('2026-12-07T14:30:00Z'));
    expect(w.state).toBe('open');
    expect(w.weekMonday).toBe('2026-12-07');
  });
});
