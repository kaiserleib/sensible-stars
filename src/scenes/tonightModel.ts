// Tonight's Sky as data: which pages tonight has, in order, and the words the screen
// itself adds (docs/design.md → "Tonight's Sky"). Pure: the scene supplies the save's view.
import { BODY_FACTS } from '../content/zodiac';
import type { TonightReading } from '../lore';
import type { Small } from '../meta';

export const TONIGHT_PAGES = [
  'checkin',
  'moon',
  'transit',
  'quiet',
  'retro',
  'affirmation',
  'small',
  'learn',
  'page',
  'review',
  'done',
] as const;

export type TonightPage = (typeof TONIGHT_PAGES)[number];

/** What the save and the journal say about tonight. */
export interface TonightView {
  /** The small thing waiting for its check-in (`smallOpen(today)`), or null. */
  open: Readonly<Small> | null;
  /** Tonight's Sky has already counted today (`tonightRead(today)`). */
  read: boolean;
  /** Tonight already has a journal page. */
  hasPage: boolean;
  /** How many items the review would ask; 0 when nothing is due. */
  due: number;
  /** The first run's reading: the sky, the affirmation and the small thing, and nothing else. */
  firstRun?: boolean;
  /** Tonight has the one Learn offer to make (`learnOffer(today)`). */
  learn?: boolean;
}

/**
 * Tonight's pages in order. The last is `review` when something is due and `done`
 * otherwise. A night already read has no check-in: it opens on the Moon. The Learn offer,
 * when it is due, comes after the small thing and before the journal's page. The first
 * run's reading ends on the small thing: no check-in, no offers, no review.
 */
export function tonightPages(
  view: TonightView,
  reading: Pick<TonightReading, 'transit' | 'retro'>,
): TonightPage[] {
  const pages: TonightPage[] = [];
  const first = view.firstRun === true;
  if (view.open && !view.read && !first) pages.push('checkin');
  pages.push('moon', reading.transit ? 'transit' : 'quiet');
  if (reading.retro) pages.push('retro');
  pages.push('affirmation', 'small');
  if (first) return pages;
  if (view.learn) pages.push('learn');
  if (!view.hasPage) pages.push('page');
  pages.push(view.due > 0 ? 'review' : 'done');
  return pages;
}

/** Where the scene picks up after the journal page was written or left: the last page. */
export function resumeIndex(pages: readonly TonightPage[]): number {
  return Math.max(0, pages.length - 1);
}

/** Every word the screen adds around the daily text. Vesper's rules bind these too. */
export const TONIGHT_TEXT = {
  heading: "TONIGHT'S SKY",
  firstHeading: "TODAY'S READING",
  toTour: 'A QUICK TOUR',
  learnHeading: 'LEARN',
  learnVesper: 'There are short lessons on your own chart, whenever you want them.',
  learnLine: 'A few minutes each. The first is about your Sun and your Moon.',
  startLesson: 'START A LESSON',
  notNow: 'NOT NOW',
  back: 'BACK',
  next: 'NEXT',
  didIt: 'DID IT',
  notThisTime: 'NOT THIS TIME',
  checkinLabel: 'YOUR SMALL THING',
  checkinAsk: 'How did it go?',
  moonLabel: 'THE MOON TONIGHT',
  transitLabel: 'THE TRADITION',
  quietHeading: 'A QUIET SKY',
  retroLabel: 'THE SENSIBLE VERSION',
  sayIt: 'SAY IT',
  smallLabel: 'THE SMALL THING',
  smallAfter: "I'll ask you about it tomorrow.",
  pageOffer: "Tonight's page is ready when you are.",
  promptLabel: "TONIGHT'S PROMPT",
  write: 'WRITE',
  notTonight: 'NOT TONIGHT',
  reviewLine: 'A short review is ready, if you like.',
  doneLine: "Nothing is due for review. That's tonight.",
  done: 'DONE',
  needsChart: "Tonight's Sky is read against your chart. Add yours first.",
} as const;

/** "+30 XP". */
export function xpLabel(xp: number): string {
  return `+${xp} XP`;
}

export function streakLabel(nights: number): string {
  return nights === 1 ? '1 night in your streak' : `${nights} nights in a row`;
}

export function reviewLabel(due: number): string {
  return `REVIEW (${due})`;
}

/** When the small thing being checked in was given: "FROM YESTERDAY", "FROM 3 DAYS AGO". */
export function checkinWhen(daysAgo: number): string {
  return daysAgo <= 1 ? 'FROM YESTERDAY' : `FROM ${daysAgo} DAYS AGO`;
}

/** "MERCURY RETROGRADE". */
export function retroHeading(planet: 'mercury' | 'venus' | 'mars'): string {
  return `${BODY_FACTS[planet].name.toUpperCase()} RETROGRADE`;
}
