// XP and ranks (docs/design.md → "Scoring").

export const XP = {
  right: 10,
  /** Added per answer beyond the first in a run of right answers... */
  streakStep: 2,
  /** ...up to this much. */
  streakCap: 10,
  lesson: 20,
  checkpoint: 50,
  flawless: 25,
  tonight: 30,
  kept: 15,
  /** The first journal page saved on a day. */
  journal: 20,
} as const;

export interface Rank {
  name: string;
  xp: number;
}

export const RANKS: readonly Rank[] = [
  { name: 'Stargazer', xp: 0 },
  { name: 'Sky Reader', xp: 300 },
  { name: 'Chart Keeper', xp: 1000 },
  { name: 'Night Scholar', xp: 2500 },
  { name: 'Old Soul', xp: 6000 },
];

/** Index into `RANKS` for a total. */
export function rankFor(xp: number): number {
  let r = 0;
  for (let i = 0; i < RANKS.length; i++) if (xp >= (RANKS[i] as Rank).xp) r = i;
  return r;
}

/** XP for a right answer that makes the run of right answers `streak` long (1 = the first). */
export function xpForRight(streak: number): number {
  return XP.right + Math.min(XP.streakCap, Math.max(0, streak - 1) * XP.streakStep);
}
