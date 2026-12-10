// The Stats screen's numbers (docs/design.md → "Screens and flow" → Stats). Pure.
import { STRENGTH_NAMES } from '../content/srs';
import { RANKS } from '../content/xp';
import { formatScore } from '../ui/results';
import type { CourseModel } from './courseModel';

export interface RankBar {
  name: string;
  /** "1,240 XP" */
  xp: string;
  /** XP into this rank and the rank's width; both 0 at the top rank (the bar is full). */
  into: number;
  span: number;
  /** "760 to Chart Keeper", or a word for the top rank. */
  next: string;
}

export function rankBar(xp: number, rank: number): RankBar {
  const cur = RANKS[rank];
  const next = RANKS[rank + 1];
  const floor = cur?.xp ?? 0;
  return {
    name: cur?.name ?? '',
    xp: `${formatScore(xp)} XP`,
    into: next ? xp - floor : 0,
    span: next ? next.xp - floor : 0,
    next: next ? `${formatScore(next.xp - xp)} to ${next.name}` : 'The last rank',
  };
}

/** "4 nights", "1 night", "0 nights". */
export function nights(n: number): string {
  return n === 1 ? '1 night' : `${n} nights`;
}

export interface Earned {
  sprite: string;
  earned: boolean;
}

/** Every constellation on the path, the main units first, then each person's two. */
export function constellations(m: Readonly<CourseModel>): { main: Earned[]; people: Earned[] } {
  const of = (u: { sprite: string; earned: boolean }): Earned => ({
    sprite: u.sprite,
    earned: u.earned,
  });
  return {
    main: m.units.map(of),
    people: m.branches.flatMap((b) => b.units.map(of)),
  };
}

/** Six bars, NEW to MASTERED: each bar's height in px for a `max`-px column. */
export function histogramBars(counts: readonly number[], max: number): number[] {
  const top = Math.max(1, ...counts);
  return STRENGTH_NAMES.map((_, i) => {
    const n = counts[i] ?? 0;
    // Anything above zero shows at least a sliver.
    return n > 0 ? Math.max(2, Math.round((n / top) * max)) : 0;
  });
}
