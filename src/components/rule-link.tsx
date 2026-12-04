// A label or phrase that opens the rule behind it on the method page.
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ruleHref, type RuleId } from '@/lib/rules';

export function RuleLink({ to, className = '', children }: { to: RuleId; className?: string; children: ReactNode }) {
  return (
    <Link href={ruleHref(to)} className={`rule ${className}`.trim()}>
      {children}
    </Link>
  );
}
