// A label or phrase that opens the rule behind it on the method page. With a mouse or the keyboard it also shows the
// rule in one sentence first (tips.tsx).
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ruleHref, type RuleId } from '@/lib/rules';

export function RuleLink({ to, className = '', children }: { to: RuleId; className?: string; children: ReactNode }) {
  return (
    <Link href={ruleHref(to)} className={`rule ${className}`.trim()} data-rule={to}>
      {children}
    </Link>
  );
}
