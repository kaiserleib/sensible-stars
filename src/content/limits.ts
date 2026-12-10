// Length limits for every kind of text, in wrapped lines of the `ui` font at a pixel
// width (docs/design.md → "Readings: the three-part card"). `tests/content-rules.test.ts`
// measures against these; the screens lay out for them.

export interface Limit {
  lines: number;
  width: number;
}

export const LIMITS = {
  short: { lines: 1, width: 196 },
  title: { lines: 1, width: 196 },
  tradition: { lines: 4, width: 204 },
  affirmation: { lines: 2, width: 204 },
  smallThing: { lines: 3, width: 204 },
  ask: { lines: 3, width: 204 },
  option: { lines: 2, width: 196 },
  why: { lines: 3, width: 204 },
  teachBody: { lines: 6, width: 204 },
  vesper: { lines: 3, width: 150 },
  /** One line of the daily sky (a mood, a note, a quiet line, a retrograde note). */
  daily: { lines: 3, width: 204 },
  journalPrompt: { lines: 3, width: 204 },
} as const satisfies Record<string, Limit>;

export type LimitId = keyof typeof LIMITS;

/** What `{name}` is replaced by when a limit is measured: the widest name allowed. */
export const NAME_PROBE = 'MMMMMMMMMMMM';
/** What `{natal}` is replaced by when measured: the longest body noun allowed (12 characters). */
export const NATAL_PROBE = 'mmmmmmmmmmmm';

/** Banned in every player-facing string, case-insensitively (docs/design.md → "Vesper's rules"). */
export const BANNED: readonly string[] = [
  'will happen',
  'destined',
  'destiny',
  'fate',
  'doomed',
  'incompatible',
  'soulmate',
  'soul mate',
  'twin flame',
  'meant to be',
  'toxic',
  'narcissist',
  'cure',
  'heal',
  'diagnos',
  'disorder',
  'trauma',
  'manifest',
  'should',
  '!',
];

/**
 * Ordinary words that contain a banned one ("heal" in "health"). They are taken out of a
 * string before the banned words are looked for, so they are safe to use.
 */
export const NOT_BANNED: readonly string[] = [
  'health',
  'secure',
  'obscure',
  'investigat',
  'shoulder',
];

/** Banned as well, except in the unhelpful pools, whose job is to name the bad idea. */
export const BANNED_MOVES: readonly string[] = [
  'quit your',
  'break up',
  'leave them',
  'leave him',
  'leave her',
  'move to',
  'invest',
];
