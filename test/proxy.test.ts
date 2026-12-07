// Unknown weekend and stock addresses answer 404 before the page streams (src/proxy.ts); known ones pass through.
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { proxy } from '../src/proxy';

const rewritten = (path: string) => proxy(new NextRequest(`https://offbell.test${path}`)).headers.get('x-middleware-rewrite');

describe('proxy', () => {
  it('passes the five stocks, in either case', () => {
    for (const p of ['/stock/tsla', '/stock/AAPL', '/stock/qqq']) expect(rewritten(p)).toBeNull();
  });
  it('sends an unknown stock to the not-found page', () => {
    expect(rewritten('/stock/xyz')).toMatch(/\/not-a-page$/);
  });
  it('passes a Monday from the first pool onward', () => {
    expect(rewritten('/weekend/2025-07-14')).toBeNull();
    expect(rewritten('/weekend/2026-11-30')).toBeNull();
  });
  it('sends a non-Monday, an impossible date, a date before any pool, or a far future one to the not-found page', () => {
    for (const p of ['/weekend/2026-12-08', '/weekend/2026-02-30', '/weekend/2020-01-06', '/weekend/2099-01-05', '/weekend/latest']) {
      expect(rewritten(p)).toMatch(/\/not-a-page$/);
    }
  });
});
