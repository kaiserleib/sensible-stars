// A player's whole course, reading by reading and day by day, with the real save rules:
// each reading is a headless run, recorded with `applyLesson` into a save the student
// carries, and the next reading is the one the course screen would lead to. No Vitest
// imports: the balance and playthrough tests and tools use it.
import { parseLessonId, STARGAZING_ID, TONIGHT_ID } from '../../src/content/course';
import { summarize } from '../../src/game/lesson';
import { lessonSpec, stargazingSpec, tonightSpec, unitLessons } from '../../src/game/quiz';
import { applyLesson, createDefaultSave, type LessonResult, type SaveData } from '../../src/meta';
import type { LessonKind, LessonSpec, LessonSummary, PersonChart } from '../../src/sim/types';
import type { Bot } from './bots';
import { runSim, type Outcome, type SimRun } from './harness';

/** Longest a simulated reading may run, in sim seconds: far beyond any real one. */
export const READING_CAP = 3600;
/** Stargazing has no end but its third miss: a simulated one is stopped after this long. */
export const STARGAZING_CAP = 1200;

/** Someone taking the course: who is in their sky, and their save so far. */
export interface Student {
  people: readonly PersonChart[];
  save: SaveData;
}

export function createStudent(people: readonly PersonChart[]): Student {
  return { people, save: createDefaultSave() };
}

export interface ReadingLog {
  /** Day index, 0-based. */
  day: number;
  lessonId: string;
  kind: LessonKind;
  outcome: Outcome;
  /** A lesson that ran to its end, or a Checkpoint the book was not closed on. */
  passed: boolean;
  /** Which try at this reading it was, 1-based. */
  attempt: number;
  asked: number;
  right: number;
  misses: number;
  /** Teach cards shown. */
  taught: number;
  /** Sim seconds a card was on screen. */
  seconds: number;
}

/** The spec of any reading for this student today; null when there is none. */
export function specOf(st: Student, lessonId: string, today: number): LessonSpec | null {
  if (lessonId === TONIGHT_ID) return tonightSpec(st.people, st.save.memory, today);
  if (lessonId === STARGAZING_ID) return stargazingSpec(st.people, st.save.memory);
  return lessonSpec(lessonId, st.people);
}

export interface Played {
  run: SimRun;
  summary: LessonSummary;
  result: LessonResult;
}

/**
 * Plays one reading and records it in the student's save, as GameScene does. Null when the
 * reading does not exist for this student (nothing due tonight, a lesson the chart lacks).
 */
export function playReading(
  st: Student,
  bot: Bot,
  seed: string,
  today: number,
  lessonId: string,
): Played | null {
  const spec = specOf(st, lessonId, today);
  if (!spec) return null;
  const cap = spec.kind === 'stargazing' ? STARGAZING_CAP : READING_CAP;
  const run = runSim(seed, bot, cap, {
    spec,
    memory: st.save.memory,
    today,
    people: st.people,
  });
  // A reading still going at the cap is one the player walked away from.
  const summary = summarize(run.world, run.result.outcome !== 'timeout');
  const { save, result } = applyLesson(st.save, summary, run.world.memory, today);
  st.save = save;
  return { run, summary, result };
}

function done(st: Student, id: string): boolean {
  const p = st.save.progress;
  return id.endsWith('.cp') ? p.passed.includes(id) : p.finished.includes(id);
}

/**
 * The reading the course leads to next, by the unlocking rules (docs/design.md → "The
 * course"): the first lesson or Checkpoint of the path that is not done yet. `person` asks
 * for that person's branch, which opens once unit 1 is passed. Null when the path is done
 * or not open.
 */
export function nextLesson(st: Student, person?: number): string | null {
  if (person !== undefined && !st.save.progress.passed.includes('u1.cp')) return null;
  return unitLessons(st.people, person).find((id) => !done(st, id)) ?? null;
}

export interface CourseOptions {
  seed: string;
  /** Take this person's branch as well, after the main path. */
  person?: number;
  /** Readings of the course a day (default 3). A failed Checkpoint ends the day's course work. */
  perDay?: number;
  /** Give up after this many days (default 150). */
  days?: number;
  /** The first day's number (default 20800). */
  startDay?: number;
  /** Open each day with Tonight's review when anything is due (default false). */
  review?: boolean;
  /** Called after every reading. */
  onReading?: (log: ReadingLog, played: Played) => void;
}

export interface CourseResult {
  student: Student;
  readings: ReadingLog[];
  /** Days it took; the last may be partial. */
  days: number;
  /** Every lesson and Checkpoint of the paths asked for is done. */
  finished: boolean;
}

/**
 * A student takes the main path, then (with `person`) that person's branch: the lessons in
 * order, then the Checkpoint, and a Checkpoint the book closed on is tried again the next
 * day. `makeBot` is called once; the same bot plays every reading.
 */
export function takeCourse(
  people: readonly PersonChart[],
  bot: Bot,
  opts: CourseOptions,
): CourseResult {
  const st = createStudent(people);
  const perDay = opts.perDay ?? 3;
  const maxDays = opts.days ?? 150;
  const first = opts.startDay ?? 20800;
  const readings: ReadingLog[] = [];
  const attempts = new Map<string, number>();
  const next = (): string | null =>
    nextLesson(st) ?? (opts.person === undefined ? null : nextLesson(st, opts.person));

  const play = (day: number, n: string, lessonId: string): ReadingLog | null => {
    const played = playReading(st, bot, `${opts.seed}/d${day}/${n}`, first + day, lessonId);
    if (!played) return null;
    const { run, summary } = played;
    const attempt = (attempts.get(lessonId) ?? 0) + 1;
    attempts.set(lessonId, attempt);
    const log: ReadingLog = {
      day,
      lessonId,
      kind: summary.kind,
      outcome: run.result.outcome,
      passed: summary.passed,
      attempt,
      asked: summary.asked,
      right: summary.right,
      misses: summary.misses,
      taught: run.stats.cards - summary.asked,
      seconds: run.result.endT,
    };
    readings.push(log);
    opts.onReading?.(log, played);
    return log;
  };

  let days = 0;
  for (let d = 0; d < maxDays && next() !== null; d++) {
    days = d + 1;
    if (opts.review) play(d, 'tonight', TONIGHT_ID);
    for (let n = 0; n < perDay; n++) {
      const id = next();
      if (id === null) break;
      const log = play(d, `l${n}`, id);
      // Nothing to play where the course says there is: stop rather than spin.
      if (!log) return { student: st, readings, days, finished: false };
      // "Sleep on it. It will be there tomorrow."
      if (log.kind === 'checkpoint' && !log.passed) break;
    }
  }
  return { student: st, readings, days, finished: next() === null };
}

/** `u3.cp` → "3", `p1.2.cp` → "P.2": a Checkpoint's row in a table. */
export function unitLabel(lessonId: string): string {
  const ref = parseLessonId(lessonId);
  if (!ref) return lessonId;
  return ref.person === null ? String(ref.unit) : `P.${ref.unit}`;
}
