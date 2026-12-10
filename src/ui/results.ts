// The results screen's numbers and words. Pure: a summary and what the save made of it
// in, rows out.
import { BRANCH, parseLessonId, UNITS, type UnitDef } from '../content/course';
import { STRENGTH_NAMES } from '../content/srs';
import type { VesperSet } from '../content/types';
import { RANKS } from '../content/xp';
import type { VesperMood } from '../engine/events';
import { itemLabel } from '../game/quiz';
import type { LessonResult } from '../meta';
import type { ItemMove, LessonSummary, PersonChart } from '../sim/types';

/** The value a counter shows `t` seconds into a `dur`-second count-up (ease-out). */
export function countUp(target: number, t: number, dur: number): number {
  if (t >= dur || dur <= 0) return target;
  if (t <= 0) return 0;
  const k = 1 - (1 - t / dur) ** 3;
  return Math.floor(target * k);
}

/** 12345 → "12,345". */
export function formatScore(n: number): string {
  const s = String(Math.max(0, Math.floor(n)));
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 === 0) out += ',';
    out += s[i];
  }
  return out;
}

/**
 * How a reading ended: a lesson finished, a Checkpoint passed, the book closed on a
 * Checkpoint, tonight's review done, Stargazing over, or left from the pause menu.
 */
export type Outcome = 'lesson' | 'passed' | 'closed' | 'tonight' | 'stargazing' | 'left';

export interface ResultsInput {
  summary: Readonly<LessonSummary>;
  result: Readonly<LessonResult>;
  /** Everyone in the reading, for the items' names. */
  people: readonly PersonChart[];
}

export interface BonusRow {
  label: string;
  xp: number;
}

export interface MoveRow {
  item: string;
  label: string;
  /** The strength it reached, 1..5, its name and its icon. */
  strength: number;
  name: string;
  icon: string;
  /** It reached the top: the row gets the slow gold sweep. */
  sweep: boolean;
}

export interface ResultsModel {
  outcome: Outcome;
  title: string;
  /** "8 of 10" */
  score: string;
  /** Everything the reading added to the save; the screen counts it up. */
  xp: number;
  /** Parts of `xp`, never on top of it. */
  bonuses: BonusRow[];
  moved: MoveRow[];
  /** Items that moved up and did not fit in `moved`. */
  moreMoved: number;
  /** The constellation this reading earned: its sprite id and name. Null for none. */
  constellation: { sprite: string; name: string } | null;
  /** "New rank: Sky Reader", or null. */
  rankUp: string | null;
  /** The set Vesper's closing line comes from; null when she says nothing. */
  vesperSet: VesperSet | null;
  mood: VesperMood;
  /** AGAIN is offered: the book closed, or Stargazing ended. */
  again: boolean;
}

/** At most this many items are listed. */
export const MOVED_MAX = 6;

const TITLES: Readonly<Record<Outcome, string>> = {
  lesson: 'LESSON DONE',
  passed: 'PASSED',
  closed: 'BOOK CLOSED',
  tonight: 'REVIEW DONE',
  stargazing: 'STARGAZING',
  left: 'KEPT SO FAR',
};

const BONUS_LABELS: Readonly<Record<string, string>> = {
  lesson: 'Lesson finished',
  checkpoint: 'Checkpoint passed',
  flawless: 'No misses',
};

export function outcomeOf(s: Readonly<LessonSummary>): Outcome {
  if (!s.completed) return 'left';
  if (s.kind === 'tonight') return 'tonight';
  if (s.kind === 'stargazing') return 'stargazing';
  if (s.kind === 'checkpoint') return s.passed ? 'passed' : 'closed';
  return 'lesson';
}

/** The unit a course lesson belongs to, and whether it is the last of its path. */
function unitOf(lessonId: string): { def: UnitDef; last: boolean } | null {
  const ref = parseLessonId(lessonId);
  if (!ref) return null;
  const defs = ref.person === null ? UNITS : BRANCH;
  const def = defs[ref.unit - 1];
  return def ? { def, last: ref.unit === defs.length } : null;
}

/**
 * The items that ended the reading stronger than they began, strongest first (so a new
 * MASTERED leads), otherwise in the order they first moved.
 */
export function movedUp(moved: readonly ItemMove[]): { item: string; to: number }[] {
  const first = new Map<string, number>();
  const last = new Map<string, number>();
  for (const m of moved) {
    if (!first.has(m.item)) first.set(m.item, m.from);
    last.set(m.item, m.to);
  }
  const out: { item: string; to: number }[] = [];
  for (const [item, from] of first) {
    const to = last.get(item) ?? from;
    if (to > from) out.push({ item, to });
  }
  // Array.prototype.sort is stable: ties keep the order they first moved in.
  return out.sort((a, b) => b.to - a.to);
}

/**
 * Which of Vesper's sets closes the reading. `checkpointPass` speaks of a new
 * constellation and of what opens next, so it is kept for a first pass that is not the
 * last unit of its path; a reading left early gets no line.
 */
export function closingSet(
  outcome: Outcome,
  s: Readonly<LessonSummary>,
  firstPass: boolean,
  lastUnit: boolean,
): VesperSet | null {
  switch (outcome) {
    case 'left':
      return null;
    case 'closed':
    case 'stargazing':
      return 'closeBook';
    case 'passed':
      if (s.misses === 0) return 'flawless';
      return firstPass && !lastUnit ? 'checkpointPass' : 'lessonEnd';
    default:
      return 'lessonEnd';
  }
}

export function resultsModel(d: ResultsInput): ResultsModel {
  const s = d.summary;
  const res = d.result;
  const outcome = outcomeOf(s);
  const unit = unitOf(s.lessonId);
  const earned = outcome === 'passed' && res.firstPass && unit !== null;
  const up = movedUp(s.moved);
  const set = closingSet(outcome, s, res.firstPass, unit?.last ?? false);
  return {
    outcome,
    title: TITLES[outcome],
    score: `${s.right} of ${s.asked}`,
    xp: Math.max(0, Math.floor(s.xp)),
    bonuses: s.bonuses
      .filter((b) => b.xp > 0)
      .map((b) => ({ label: BONUS_LABELS[b.id] ?? b.id, xp: b.xp })),
    moved: up.slice(0, MOVED_MAX).map(({ item, to }) => ({
      item,
      label: itemLabel(item, d.people),
      strength: to,
      name: STRENGTH_NAMES[to] ?? '',
      icon: `icon_s${to}`,
      sweep: to >= STRENGTH_NAMES.length - 1,
    })),
    moreMoved: Math.max(0, up.length - MOVED_MAX),
    constellation: earned ? { sprite: unit.def.sprite, name: unit.def.constellation } : null,
    rankUp: res.rankAfter > res.rankBefore ? `New rank: ${RANKS[res.rankAfter]?.name ?? ''}` : null,
    vesperSet: set,
    mood:
      outcome === 'closed' || outcome === 'stargazing'
        ? 'sleepy'
        : set === null || set === 'lessonEnd'
          ? 'calm'
          : 'pleased',
    again: outcome === 'closed' || outcome === 'stargazing',
  };
}

/** A constellation appears star by star, this far apart, then its lines draw one by one. */
export const STAR_STEP = 0.12;
export const LINE_STEP = 0.15;

/**
 * How much of a constellation shows `t` seconds into its reveal: whole stars, then lines
 * (`lines` 2.5 = two whole lines and half of the third).
 */
export function constellationReveal(
  t: number,
  starCount: number,
  lineCount: number,
): { stars: number; lines: number; done: boolean } {
  if (t < 0) return { stars: 0, lines: 0, done: false };
  const stars = Math.min(starCount, Math.floor(t / STAR_STEP + 1e-6) + 1);
  const after = t - starCount * STAR_STEP;
  const lines = after <= 0 ? 0 : Math.min(lineCount, after / LINE_STEP);
  return { stars, lines, done: stars >= starCount && lines >= lineCount };
}
