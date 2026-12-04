// The method page's sections, in order. Every "how is this made" link on the site points at one of these ids,
// and the method page renders exactly this list, so a link can't point at a rule that isn't there.
export const RULES = [
  'weekend',
  'friday-close',
  'sunday-reading',
  'refusals',
  'monday-open',
  'miss',
  'bands',
  'closer',
  'provenance',
  'size',
  'proof',
  'sources',
  'limits',
] as const;

export type RuleId = (typeof RULES)[number];

export const ruleHref = (id: RuleId) => `/method#${id}`;
