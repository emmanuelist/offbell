import { describe, expect, it } from 'vitest';
import { fridayCloseAt, isMonday, latestMonday, mondayOpenAt, readingAt, upcomingMonday } from '../src/lib/time';

describe('weekend instants', () => {
  it('uses the 13:00 New York early close on the day after Thanksgiving', () => {
    expect(fridayCloseAt('2026-11-30')).toBe('2026-11-27T18:00:00Z');
    expect(mondayOpenAt('2026-11-30')).toBe('2026-11-30T14:30:00Z');
  });

  it('follows US daylight saving: summer close 20:00 UTC, open 13:30 UTC', () => {
    expect(fridayCloseAt('2026-06-29')).toBe('2026-06-26T20:00:00Z');
    expect(mondayOpenAt('2026-06-29')).toBe('2026-06-29T13:30:00Z');
  });

  it('handles the weekend the clocks change (Sun 1 Nov 2026)', () => {
    expect(fridayCloseAt('2026-11-02')).toBe('2026-10-30T20:00:00Z');
    expect(mondayOpenAt('2026-11-02')).toBe('2026-11-02T14:30:00Z');
  });

  it('reads at Sunday 22:00 UTC', () => {
    expect(readingAt('2026-12-07')).toBe('2026-12-06T22:00:00Z');
  });

  it('finds the Monday a job is working on', () => {
    expect(upcomingMonday(new Date('2026-12-06T22:14:00Z'))).toBe('2026-12-07');
    expect(upcomingMonday(new Date('2026-12-07T15:00:00Z'))).toBe('2026-12-07');
    expect(latestMonday(new Date('2026-12-07T15:00:00Z'))).toBe('2026-12-07');
    expect(latestMonday(new Date('2026-12-06T22:14:00Z'))).toBe('2026-11-30');
  });

  it('accepts only Mondays as weekend keys', () => {
    expect(isMonday('2026-12-07')).toBe(true);
    expect(isMonday('2026-12-06')).toBe(false);
    expect(isMonday('7 Dec')).toBe(false);
  });
});
