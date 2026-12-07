import { MIN_CANDLE_VOLUME_USD } from './reading';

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

/** Each rule in one sentence, for the hint a link shows on hover or focus. Worded from the method page; the link
 * still opens the whole rule. */
export const RULE_SUMMARY: Record<RuleId, string> = {
  weekend: 'From Friday’s close on the US exchanges to Monday’s open, named by that Monday. Holiday weekends are skipped.',
  'friday-close': 'The stock’s official close on Friday. Every percentage on the site is a move against it.',
  'sunday-reading': `The xStock’s price on Solana at 22:00 UTC on Sunday: the close of the newest hourly candle with $${MIN_CANDLE_VOLUME_USD} traded, from its deepest pool.`,
  refusals: 'A reading is refused, never printed, when the pool is too quiet or too thin, or a source fails. A refused weekend counts nowhere.',
  'monday-open': 'The stock’s official open at 9:30 New York on Monday. It grades the Sunday reading.',
  miss: 'How far Sunday’s price sat from Monday’s open, in basis points: 100 bps is 1%. Minus means Sunday read low.',
  bands: 'On the mark under 25 bps, near 25 to 100, wide 100 or more, whichever way the miss went.',
  closer: 'Was Sunday’s price nearer Monday’s open than Friday’s close was? Friday’s close is what you would use with no weekend market.',
  provenance: 'Every field on the plate comes from CoinGecko’s onchain data: the pool, its depth, the reading hour’s trades, the last trade.',
  size: 'What buying $1k, $10k and $100k cost against the pool price at the reading, from Jupiter quotes.',
  proof: 'Live readings are fingerprinted and written to Solana devnet before the open, so they can’t be changed after it.',
  sources: 'CoinGecko onchain data for the Solana prices, Yahoo Finance for Friday’s close and Monday’s open, Jupiter for buying costs.',
  limits: 'What the sources can and can’t tell you, and how a miss that looks wrong is checked.',
};
