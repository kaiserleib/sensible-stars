// What the title screen says: which of Vesper's sets she greets from, the streak and
// rank line, the unread dot. Pure.
import type { VesperSet } from '../content/types';
import { RANKS } from '../content/xp';

/** The title's menu, in the design's order (docs/design.md → "Screens and flow"). */
export const TITLE_ITEMS = [
  'tonight',
  'course',
  'journal',
  'chart',
  'people',
  'stats',
  'settings',
  'about',
] as const;
export type TitleItem = (typeof TITLE_ITEMS)[number];

export const TITLE_LABELS: Readonly<Record<TitleItem, string>> = {
  tonight: "TONIGHT'S SKY",
  course: 'LEARN',
  journal: 'JOURNAL',
  chart: 'MY CHART',
  people: 'PEOPLE',
  stats: 'STATS',
  settings: 'SETTINGS',
  about: 'ABOUT',
};

/** Vesper's greeting set after `daysAway` whole days away: 1-2, 3-6, 7 or more. */
export function titleSet(daysAway: number): VesperSet {
  if (daysAway >= 7) return 'back7';
  if (daysAway >= 3) return 'back3';
  if (daysAway >= 1) return 'back1';
  return 'greet';
}

/** "4 nights running"; empty with no streak to show. */
export function streakLine(nights: number): string {
  if (nights <= 0) return '';
  return nights === 1 ? '1 night so far' : `${nights} nights running`;
}

export function rankName(rank: number): string {
  return RANKS[Math.max(0, Math.min(RANKS.length - 1, Math.floor(rank)))]?.name ?? '';
}

/** The line under the logo: "Sky Reader - 4 nights running", or just the rank. */
export function statusLine(rank: number, nights: number): string {
  const s = streakLine(nights);
  return s ? `${rankName(rank)} - ${s}` : rankName(rank);
}

/** TONIGHT'S SKY wears the dot until it has been read today. */
export function tonightUnread(readToday: boolean): boolean {
  return !readToday;
}

/** Where the title (and boot) sends someone: the chart intro, the first run, or nowhere. */
export type TitleRoute = 'onboarding' | 'firstRun' | 'title';

/**
 * No player, or one who never finished the chart intro, goes to onboarding. An onboarded
 * player with part of the first run ahead goes back to it, at its saved step: so BACK from
 * any detour, and any reload, lands there. Everyone else stays.
 */
export function titleRoute(onboarded: boolean, firstRunDone: boolean): TitleRoute {
  if (!onboarded) return 'onboarding';
  return firstRunDone ? 'title' : 'firstRun';
}

/** Which menu items wear the unread dot. */
export interface TitleDots {
  /** Tonight's Sky has been read today. */
  readToday: boolean;
  /** Tonight's page was left for later today and is still unwritten (`journalDot`). */
  journal: boolean;
  /** Learn is on offer and has not been opened (`learnDot`). */
  learn: boolean;
}

export function titleDot(id: TitleItem, dots: Readonly<TitleDots>): boolean {
  if (id === 'tonight') return tonightUnread(dots.readToday);
  if (id === 'journal') return dots.journal;
  if (id === 'course') return dots.learn;
  return false;
}
