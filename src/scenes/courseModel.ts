// The course path as the Course screen draws it (docs/design.md → "The course"): units,
// their lessons and Checkpoints with a state each, the people's branches, Stargazing.
// Pure: people and progress in, a model out.
import { BRANCH, parseLessonId, STARGAZING_ID, UNITS, type UnitDef } from '../content/course';
import { unitLessons } from '../game/quiz';
import { fill } from '../gfx/wrap';
import type { Progress } from '../meta';
import type { PersonChart } from '../sim/types';

export type NodeState = 'done' | 'open' | 'locked';

/** One lesson or Checkpoint on the path. */
export interface LessonNode {
  id: string;
  /** 1-based lesson number; 0 for a Checkpoint. */
  n: number;
  checkpoint: boolean;
  /** `done`: finished (a lesson) or passed (a Checkpoint). It can still be read again. */
  state: NodeState;
  /** The most right answers in one go; 0 if never finished. */
  best: number;
}

export interface UnitNode {
  /** The branch's person id, or null on the main path. */
  person: number | null;
  /** 1-based. */
  unit: number;
  title: string;
  lessons: LessonNode[];
  checkpoint: LessonNode;
  /** The constellation's sprite and name; `earned` once the Checkpoint is passed. */
  sprite: string;
  constellation: string;
  earned: boolean;
  /** False while an earlier unit's Checkpoint stands in the way. */
  open: boolean;
  /** The title of the unit that opens this one; empty when it is open from the start. */
  opener: string;
}

export interface BranchNode {
  person: number;
  name: string;
  /** The person's color slot. */
  slot: number;
  units: UnitNode[];
}

export interface CourseModel {
  units: UnitNode[];
  branches: BranchNode[];
  stargazing: { open: boolean; best: number; opener: string };
}

function buildUnits(
  ids: readonly string[],
  defs: readonly UnitDef[],
  name: string,
  progress: Readonly<Progress>,
  /** Whether the first unit is open, and what opens it. */
  firstOpen: boolean,
  firstOpener: string,
): UnitNode[] {
  const finished = new Set(progress.finished);
  const passed = new Set(progress.passed);
  const out: UnitNode[] = [];
  let open = firstOpen;
  let opener = firstOpener;
  for (let u = 1; u <= defs.length; u++) {
    const def = defs[u - 1] as UnitDef;
    const mine = ids.filter((id) => parseLessonId(id)?.unit === u);
    const cpId = mine.find((id) => parseLessonId(id)?.lesson === 'cp');
    // A unit this chart has nothing for (no lessons) is not on the path.
    if (cpId === undefined) continue;
    const title = fill(def.title, { name });
    const lessons: LessonNode[] = [];
    let prevDone = true;
    for (const id of mine) {
      const ref = parseLessonId(id);
      if (!ref || ref.lesson === 'cp') continue;
      const done = finished.has(id);
      lessons.push({
        id,
        n: ref.lesson,
        checkpoint: false,
        state: done ? 'done' : open && prevDone ? 'open' : 'locked',
        best: progress.best[id] ?? 0,
      });
      prevDone = prevDone && done;
    }
    const earned = passed.has(cpId);
    const person = parseLessonId(cpId)?.person ?? null;
    out.push({
      person,
      unit: u,
      title,
      lessons,
      checkpoint: {
        id: cpId,
        n: 0,
        checkpoint: true,
        state: earned ? 'done' : open && prevDone ? 'open' : 'locked',
        best: progress.best[cpId] ?? 0,
      },
      sprite: def.sprite,
      constellation: def.constellation,
      earned,
      open,
      opener: open ? '' : opener,
    });
    open = open && earned;
    opener = title;
  }
  return out;
}

/**
 * The whole path. Unit n + 1 opens when unit n's Checkpoint is passed; a unit's lessons
 * open in order and its Checkpoint after them; a person's branch opens once unit 1 is
 * passed, its second unit when its first is; Stargazing opens after the last unit.
 */
export function courseModel(
  people: readonly PersonChart[],
  progress: Readonly<Progress>,
  stargazingBest = 0,
): CourseModel {
  // Without a player there is no chart to teach, so there is no path yet.
  const ids = people.some((p) => p.id === 0) ? unitLessons(people) : [];
  const units = buildUnits(ids, UNITS, '', progress, true, '');
  const first = units[0];
  const last = units[units.length - 1];
  const branchOpen = first?.earned ?? false;
  const branches: BranchNode[] = [];
  for (const p of people) {
    if (p.id === 0) continue;
    const mine = unitLessons(people, p.id);
    if (mine.length === 0) continue;
    branches.push({
      person: p.id,
      name: p.name,
      slot: p.slot,
      units: buildUnits(mine, BRANCH, p.name, progress, branchOpen, first?.title ?? ''),
    });
  }
  return {
    units,
    branches,
    stargazing: {
      open: last?.earned ?? false,
      best: stargazingBest,
      opener: last?.title ?? '',
    },
  };
}

/** Every lesson and Checkpoint, in path order: the main path, then each person's branch. */
export function courseNodes(m: Readonly<CourseModel>): LessonNode[] {
  const out: LessonNode[] = [];
  const add = (u: UnitNode): void => {
    out.push(...u.lessons, u.checkpoint);
  };
  m.units.forEach(add);
  for (const b of m.branches) b.units.forEach(add);
  return out;
}

/** The unit a lesson id belongs to, or null. */
export function unitOfLesson(m: Readonly<CourseModel>, id: string): UnitNode | null {
  const all = [...m.units, ...m.branches.flatMap((b) => b.units)];
  return all.find((u) => u.checkpoint.id === id || u.lessons.some((l) => l.id === id)) ?? null;
}

export function findNode(m: Readonly<CourseModel>, id: string): LessonNode | null {
  return courseNodes(m).find((n) => n.id === id) ?? null;
}

/**
 * The reading the big button starts: the first one that is open and not done, along the
 * main path and then the branches; Stargazing once everything is done; null when nothing
 * is open (there is no player yet).
 */
export function nextUp(m: Readonly<CourseModel>): string | null {
  const next = courseNodes(m).find((n) => n.state === 'open');
  if (next) return next.id;
  return m.stargazing.open ? STARGAZING_ID : null;
}

/** "Your big three: Lesson 1", "Sol's chart: Checkpoint", "Stargazing". */
export function nodeTitle(m: Readonly<CourseModel>, id: string): string {
  if (id === STARGAZING_ID) return 'Stargazing';
  const unit = unitOfLesson(m, id);
  const node = findNode(m, id);
  if (!unit || !node) return '';
  return node.checkpoint ? `${unit.title}: Checkpoint` : `${unit.title}: Lesson ${node.n}`;
}

/** What opens a locked reading, as a line for the player; empty when it is not locked. */
export function lockReason(m: Readonly<CourseModel>, id: string): string {
  if (id === STARGAZING_ID) {
    return m.stargazing.open ? '' : `Finish ${m.stargazing.opener} first`;
  }
  const unit = unitOfLesson(m, id);
  const node = findNode(m, id);
  if (!unit || !node || node.state !== 'locked') return '';
  if (!unit.open) return `Finish ${unit.opener} first`;
  if (node.checkpoint) return "Finish this unit's lessons first";
  return `Finish lesson ${node.n - 1} first`;
}

/** "1 of 2 lessons", for a unit's row. */
export function unitProgress(u: Readonly<UnitNode>): string {
  const done = u.lessons.filter((l) => l.state === 'done').length;
  return `${done} of ${u.lessons.length} lessons`;
}

// --- The screen's rows ---

export const PEOPLE_HEADING = 'THE PEOPLE IN YOUR SKY';
export const NO_PEOPLE = 'Add someone on the People screen';

export type CourseRow =
  | { kind: 'unit'; unit: UnitNode }
  | { kind: 'header'; text: string }
  | { kind: 'branch'; branch: BranchNode }
  | { kind: 'note'; text: string }
  | { kind: 'stargazing' };

/**
 * Top to bottom: the units, then "the people in your sky" with a row per person (or a
 * word about where to add one), then Stargazing once it is open.
 */
export function courseRows(m: Readonly<CourseModel>): CourseRow[] {
  const out: CourseRow[] = m.units.map((unit) => ({ kind: 'unit', unit }));
  out.push({ kind: 'header', text: PEOPLE_HEADING });
  if (m.branches.length === 0) out.push({ kind: 'note', text: NO_PEOPLE });
  for (const branch of m.branches) out.push({ kind: 'branch', branch });
  if (m.stargazing.open) out.push({ kind: 'stargazing' });
  return out;
}

/** The readings a row holds, left to right. */
export function rowNodes(row: Readonly<CourseRow>): string[] {
  const of = (u: UnitNode): string[] => [...u.lessons.map((l) => l.id), u.checkpoint.id];
  if (row.kind === 'unit') return of(row.unit);
  if (row.kind === 'branch') return row.branch.units.flatMap(of);
  return row.kind === 'stargazing' ? [STARGAZING_ID] : [];
}

/** What the footer says under a reading's title: where it stands, or what opens it. */
export function nodeStatus(m: Readonly<CourseModel>, id: string, questions: number): string {
  if (id === STARGAZING_ID) {
    if (!m.stargazing.open) return lockReason(m, id);
    return m.stargazing.best > 0 ? `Best run: ${m.stargazing.best} right` : 'Open';
  }
  const node = findNode(m, id);
  if (!node) return '';
  if (node.state === 'locked') return lockReason(m, id);
  if (node.state === 'open') return 'Ready when you are';
  return node.best > 0 ? `Done. Best: ${node.best} of ${questions}` : 'Done';
}
