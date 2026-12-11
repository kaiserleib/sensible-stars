// What changes the save, as pure functions: each takes a save and returns a new one, and
// none reads a clock (the caller passes `today`). The store in `index.ts` wraps them.
import type { Birth } from '../astro';
import { TONIGHT } from '../content/timing';
import { rankFor, XP } from '../content/xp';
import {
  MAX_PEOPLE,
  type LessonSummary,
  type Memory,
  type Person,
  type PersonKind,
} from '../sim/types';
import {
  birthKey,
  cleanName,
  createDefaultSave,
  isPersonKind,
  NEVER,
  normalizeBirth,
  normalizeMemory,
  PLAYER_ID,
  type FirstRun,
  type FirstRunStep,
  type Progress,
  type SaveData,
  type Small,
  type Streak,
} from './schema';

// --- The streak ---

/** The streak after something that counts happened on `today`. */
function touched(s: Streak, today: number): Streak {
  // The same day again changes nothing; neither does a clock that has gone backwards.
  if (s.day !== NEVER && today <= s.day) return s;
  const length = s.day !== NEVER && today === s.day + 1 ? s.length + 1 : 1;
  return { day: today, length, best: Math.max(s.best, length) };
}

/** The streak to show on `today`: 0 once a whole day has been missed. */
export function streakOn(s: Streak, today: number): number {
  return s.day !== NEVER && s.day >= today - 1 ? s.length : 0;
}

/** Whole days since anything last counted for the streak; 0 for a new player. */
export function daysAwayOn(s: Streak, today: number): number {
  return s.day === NEVER ? 0 : Math.max(0, today - s.day);
}

/** What a once-a-day reward did. `xp` is 0 when today's was already given. */
export interface DayResult {
  xp: number;
  /** Indices into `RANKS`. */
  rankBefore: number;
  rankAfter: number;
  /** The streak's length afterwards. */
  streak: number;
  /** This was the first thing today that counted. */
  streakExtended: boolean;
}

function dayResult(before: SaveData, after: SaveData, today: number): DayResult {
  return {
    xp: after.xp - before.xp,
    rankBefore: rankFor(before.xp),
    rankAfter: rankFor(after.xp),
    streak: streakOn(after.streak, today),
    streakExtended: after.streak !== before.streak,
  };
}

// --- Readings ---

export interface LessonResult extends DayResult {
  /** The first time this lesson was finished or this Checkpoint passed. */
  firstPass: boolean;
}

function whole(v: number): number {
  return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
}

/**
 * Records a reading. `memory` is the world's when it ended and replaces the saved one. An
 * abandoned reading (`completed: false`) keeps its memory and XP and nothing else.
 */
export function applyLesson(
  save: SaveData,
  summary: LessonSummary,
  memory: Memory,
  today: number,
): { save: SaveData; result: LessonResult } {
  const next: SaveData = {
    ...save,
    memory: normalizeMemory(memory),
    xp: save.xp + whole(summary.xp),
  };
  let firstPass = false;
  if (summary.completed) {
    const id = summary.lessonId;
    const right = whole(summary.right);
    const p = save.progress;
    if (summary.kind === 'lesson' || summary.kind === 'checkpoint') {
      const done = summary.kind === 'lesson' || summary.passed;
      const list = summary.kind === 'lesson' ? p.finished : p.passed;
      firstPass = done && !list.includes(id);
      const best = right > (p.best[id] ?? 0) ? { ...p.best, [id]: right } : p.best;
      next.progress = {
        finished: firstPass && summary.kind === 'lesson' ? [...p.finished, id] : p.finished,
        passed: firstPass && summary.kind === 'checkpoint' ? [...p.passed, id] : p.passed,
        best,
      };
    } else if (summary.kind === 'stargazing') {
      next.stargazingBest = Math.max(save.stargazingBest, right);
    }
    next.streak = touched(save.streak, today);
    next.stats = {
      ...save.stats,
      readings: save.stats.readings + 1,
      questions: save.stats.questions + whole(summary.asked),
      right: save.stats.right + right,
    };
  }
  return { save: next, result: { ...dayResult(save, next, today), firstPass } };
}

// --- People ---

export interface NewPerson {
  name: string;
  kind: PersonKind;
  birth: Birth;
}

/** True while another person fits. */
export function hasRoom(save: SaveData): boolean {
  return save.people.length < MAX_PEOPLE;
}

/**
 * Adds a person. The first one is the player (id 0, kept at the front); the rest take
 * `nextPersonId`. `id` is -1, and the save unchanged, when the list is full or the name,
 * kind or birth is not valid.
 */
export function withPerson(save: SaveData, input: NewPerson): { save: SaveData; id: number } {
  const name = cleanName(input.name);
  const birth = normalizeBirth(input.birth);
  if (!hasRoom(save) || name === '' || !birth || !isPersonKind(input.kind)) return { save, id: -1 };
  const isPlayer = !save.people.some((p) => p.id === PLAYER_ID);
  const id = isPlayer ? PLAYER_ID : Math.max(save.nextPersonId, PLAYER_ID + 1);
  const person: Person = { id, name, kind: input.kind, birth };
  return {
    save: {
      ...save,
      people: isPlayer ? [person, ...save.people] : [...save.people, person],
      nextPersonId: Math.max(save.nextPersonId, id + 1),
    },
    id,
  };
}

function withoutItems(memory: Memory, prefixes: readonly string[]): Memory {
  const out: Memory = {};
  for (const id of Object.keys(memory)) {
    if (prefixes.some((p) => id.startsWith(p))) continue;
    out[id] = memory[id] as Memory[string];
  }
  return out;
}

/** Progress without a person's branch (`p<id>.…`). */
function withoutBranch(p: Progress, id: number): Progress {
  const mine = `p${id}.`;
  const best: Record<string, number> = {};
  for (const k of Object.keys(p.best)) if (!k.startsWith(mine)) best[k] = p.best[k] as number;
  return {
    finished: p.finished.filter((k) => !k.startsWith(mine)),
    passed: p.passed.filter((k) => !k.startsWith(mine)),
    best,
  };
}

/**
 * Edits a person. A changed birth is a different chart, so what was learned about the old
 * one goes: their chart items and the pair's synastry items (for the player, every chart
 * and synastry item, since every pair has the player in it) and their branch's progress.
 * A new name or kind deletes nothing. An invalid patch, or an unknown id, changes nothing.
 */
export function withPersonEdited(save: SaveData, id: number, patch: Partial<NewPerson>): SaveData {
  const old = save.people.find((p) => p.id === id);
  if (!old) return save;
  const name = patch.name === undefined ? old.name : cleanName(patch.name);
  const kind = patch.kind === undefined ? old.kind : patch.kind;
  const birth = patch.birth === undefined ? old.birth : normalizeBirth(patch.birth);
  if (name === '' || !isPersonKind(kind) || !birth) return save;
  const person: Person = { id, name, kind, birth };
  const next: SaveData = { ...save, people: save.people.map((p) => (p.id === id ? person : p)) };
  if (birthKey(birth) !== birthKey(old.birth)) {
    next.memory = withoutItems(
      save.memory,
      id === PLAYER_ID ? ['c.', 's.'] : [`c.${id}.`, `s.${id}.`],
    );
    next.progress = withoutBranch(save.progress, id);
  }
  return next;
}

/** Removes a person with their items, their branch and their one-time flags. Never the player. */
export function withoutPerson(save: SaveData, id: number): SaveData {
  if (id === PLAYER_ID || !save.people.some((p) => p.id === id)) return save;
  const seen: Record<string, true> = {};
  for (const k of Object.keys(save.seen)) if (!k.endsWith(`.${id}`)) seen[k] = true;
  return {
    ...save,
    people: save.people.filter((p) => p.id !== id),
    memory: withoutItems(save.memory, [`c.${id}.`, `s.${id}.`]),
    progress: withoutBranch(save.progress, id),
    seen,
  };
}

// --- Tonight's Sky ---

/**
 * The small thing to check in on: one given on an earlier day, still open, and no more
 * than `TONIGHT.smallExpiryDays` old. null otherwise (an older one is never asked about).
 */
export function openSmall(save: SaveData, today: number): Small | null {
  const s = save.small;
  if (!s || s.state !== 'open' || s.day >= today) return null;
  return today - s.day > TONIGHT.smallExpiryDays ? null : s;
}

/** Closes a small thing that has gone unasked for too long. */
function withSmallSettled(save: SaveData, today: number): SaveData {
  const s = save.small;
  if (!s || s.state !== 'open' || today - s.day <= TONIGHT.smallExpiryDays) return save;
  return { ...save, small: { ...s, state: 'expired' } };
}

/** Answers the check-in: DID IT (`kept`) or NOT THIS TIME. Nothing happens without an open small thing. */
export function withCheckIn(
  save: SaveData,
  kept: boolean,
  today: number,
): { save: SaveData; xp: number } {
  const s = openSmall(save, today);
  if (!s) return { save: withSmallSettled(save, today), xp: 0 };
  if (!kept) return { save: { ...save, small: { ...s, state: 'skipped' } }, xp: 0 };
  return {
    save: { ...save, small: { ...s, state: 'kept' }, kept: save.kept + 1, xp: save.xp + XP.kept },
    xp: XP.kept,
  };
}

/**
 * Tonight's Sky reached its small thing: once a day, its XP, the streak, and `smallId`
 * becomes the open small thing. A second call on the same day changes nothing.
 */
export function withTonight(
  save: SaveData,
  today: number,
  smallId: string,
): { save: SaveData; result: DayResult } {
  let next = save;
  if (save.tonight.day !== today) {
    next = {
      ...save,
      xp: save.xp + XP.tonight,
      streak: touched(save.streak, today),
      tonight: { day: today },
      small: smallId === '' ? null : { day: today, id: smallId, state: 'open' },
    };
  }
  return { save: next, result: dayResult(save, next, today) };
}

/** The first journal page saved on a day: its XP, the streak, one more night. Once a day. */
export function withJournal(save: SaveData, today: number): { save: SaveData; result: DayResult } {
  let next = save;
  if (save.journalDay !== today) {
    next = {
      ...save,
      xp: save.xp + XP.journal,
      streak: touched(save.streak, today),
      stats: { ...save.stats, journalNights: save.stats.journalNights + 1 },
      journalDay: today,
    };
  }
  return { save: next, result: dayResult(save, next, today) };
}

// --- One-time moments, and starting over ---

export function withSeen(save: SaveData, flag: string): SaveData {
  return save.seen[flag] ? save : { ...save, seen: { ...save.seen, [flag]: true } };
}

/**
 * RESET PROGRESS: everything learned and earned goes; the people, the settings and the
 * fact that onboarding is done stay.
 */
export function withProgressReset(save: SaveData): SaveData {
  return {
    ...createDefaultSave(),
    settings: save.settings,
    people: save.people,
    nextPersonId: save.nextPersonId,
    seen: save.seen.onboarded ? { onboarded: true } : {},
    // The first run is about meeting the app, not about progress: it is not replayed.
    firstRun: save.firstRun,
  };
}

// --- The first run, and Learn ---

/** Days after the chart intro before Learn is offered and its menu item gets a dot. */
export const LEARN_OFFER_AFTER_DAYS = 3;

/** One-time flags (`seen`): the Learn offer has been shown; the Learn screen has been opened. */
export const SEEN_LEARN_OFFER = 'learnOffer';
export const SEEN_LEARN_OPENED = 'learnOpened';

/**
 * BEGIN at the end of the chart intro: onboarding is done and the first run starts at
 * today's reading. Someone already onboarded keeps the first run they have.
 */
export function withFirstRunBegun(save: SaveData, today: number): SaveData {
  if (save.seen.onboarded) return save;
  return {
    ...withSeen(save, 'onboarded'),
    firstRun: { step: 'reading', day: today, later: NEVER },
  };
}

export function withFirstRunStep(save: SaveData, step: FirstRunStep): SaveData {
  return save.firstRun.step === step ? save : { ...save, firstRun: { ...save.firstRun, step } };
}

/** LATER TONIGHT: the first run is over, and the title's JOURNAL wears a dot for today. */
export function withPageLeftForLater(save: SaveData, today: number): SaveData {
  return { ...save, firstRun: { ...save.firstRun, step: 'done', later: today } };
}

/** True while an onboarded player still has part of the first run ahead. */
export function firstRunActive(save: SaveData): boolean {
  return save.seen.onboarded === true && save.firstRun.step !== 'done';
}

/** The step after `step` in the saved order; `done` stays `done`. */
export function firstRunAfter(step: FirstRunStep): FirstRunStep {
  switch (step) {
    case 'reading':
      return 'tour.journal';
    case 'tour.journal':
      return 'tour.people';
    case 'tour.people':
      return 'tour.learn';
    case 'tour.learn':
      return 'add';
    case 'add':
      return 'page';
    default:
      return 'done';
  }
}

/** What decides whether a step has anything left to offer. */
export interface FirstRunView {
  /** Someone besides the player is already in the save (added during the tour). */
  hasOthers: boolean;
  /** Tonight already has a journal page. */
  hasPage: boolean;
}

/**
 * The step to show for a saved `step`: "add someone" is passed over once there is someone,
 * and "tonight's page" once tonight has a page.
 */
export function firstRunShown(step: FirstRunStep, view: FirstRunView): FirstRunStep {
  let s = step;
  if (s === 'add' && view.hasOthers) s = 'page';
  if (s === 'page' && view.hasPage) s = 'done';
  return s;
}

/** Whole days since the chart intro; -1 when it has never been finished. */
function daysIn(f: FirstRun, today: number): number {
  return f.day === NEVER ? -1 : today - f.day;
}

/**
 * Tonight's Sky offers a lesson once: from the third day after the chart intro, to someone
 * who has never finished one.
 */
export function learnOfferDue(save: SaveData, today: number): boolean {
  return (
    daysIn(save.firstRun, today) >= LEARN_OFFER_AFTER_DAYS &&
    save.progress.finished.length === 0 &&
    !save.seen[SEEN_LEARN_OFFER]
  );
}

/** The title's LEARN wears a dot from the same day, until a lesson is finished or Learn is opened. */
export function learnDotOn(save: SaveData, today: number): boolean {
  return (
    daysIn(save.firstRun, today) >= LEARN_OFFER_AFTER_DAYS &&
    save.progress.finished.length === 0 &&
    !save.seen[SEEN_LEARN_OPENED]
  );
}

/** The title's JOURNAL wears a dot for the rest of the day the page was left for later. */
export function journalDotOn(save: SaveData, today: number, hasPage: boolean): boolean {
  return save.firstRun.later === today && !hasPage;
}
