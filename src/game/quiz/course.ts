// Lesson specs: the course table (`content/course.ts`) resolved for a particular set of
// people (docs/design.md → "The course"), plus tonight's review and Stargazing.
import { PLANETS } from '../../astro/types';
import {
  BRANCH,
  branchLessonId,
  parseLessonId,
  STARGAZING_ID,
  TONIGHT_ID,
  unitLessonId,
  UNITS,
  type UnitDef,
} from '../../content/course';
import { LESSON, TONIGHT } from '../../content/timing';
import { fill } from '../../gfx/wrap';
import type { LessonSpec, Memory, PersonChart } from '../../sim/types';
import { dueItems, memOf } from '../srs';
import { allItems, groupItems, groupOf, pairItems, personItems, personOf, playerOf } from './items';

/** At most this many of the player's houses get a card (unit 5, lesson 3). */
const HOUSE_CARDS_MAX = 6;

function unique(list: readonly string[]): string[] {
  return [...new Set(list)];
}

/** The player's occupied houses, fullest first, as teach groups. */
function houseGroups(you: PersonChart): string[] {
  const count = new Map<number, number>();
  for (const b of PLANETS) {
    const pl = you.chart.placements[b];
    if (pl.known && pl.house > 0) count.set(pl.house, (count.get(pl.house) ?? 0) + 1);
  }
  return [...count.entries()]
    .sort((p, q) => q[1] - p[1] || p[0] - q[0])
    .slice(0, HOUSE_CARDS_MAX)
    .map(([house]) => `g.c.0.house.${house}`);
}

/** One group pattern → the groups it names that exist for these people. */
function expandGroup(
  pattern: string,
  people: readonly PersonChart[],
  person: number,
  all: ReadonlySet<string>,
): string[] {
  const g = pattern.replace('{P}', String(person));
  const you = playerOf(people);
  let out: string[];
  const nth = /^g\.s\.(\d+)\.(\d)$/.exec(g);
  if (g === 'g.c.0.houses') {
    out = you ? houseGroups(you) : [];
  } else if (g === 'g.c.0.aspects') {
    const items = you ? personItems(you).filter((it) => it.startsWith('c.0.aspect.')) : [];
    out = items.map((it) => groupOf(it, people) ?? '');
  } else if (nth) {
    const other = personOf(people, Number(nth[1]));
    const groups =
      you && other ? unique(pairItems(you, other).map((it) => groupOf(it, people) ?? '')) : [];
    out = groups.slice(Number(nth[2]) - 1, Number(nth[2]));
  } else if (g.endsWith('*')) {
    const groups = unique([...all].map((it) => groupOf(it, people) ?? ''));
    out = groups.filter((x) => x.startsWith(g.slice(0, -1)));
  } else {
    out = [g];
  }
  return out.filter((x) => x.length > 0 && groupItems(x, people).some((it) => all.has(it)));
}

function expandItems(
  patterns: readonly string[],
  all: readonly string[],
  person: number,
): string[] {
  const out: string[] = [];
  for (const pattern of patterns) {
    const p = pattern.replace('{P}', String(person));
    if (p.endsWith('*')) out.push(...all.filter((it) => it.startsWith(p.slice(0, -1))));
    else if (all.includes(p)) out.push(p);
  }
  return unique(out);
}

interface Path {
  units: readonly UnitDef[];
  /** The branch's person id, or 0 on the main path. */
  person: number;
  /** Every item the course may teach or ask these people. */
  all: readonly string[];
  has: ReadonlySet<string>;
}

/**
 * The items the course uses. Without a birth time the rising sign is left out altogether
 * ("unit 1's lesson 2 teaches the element only"), its zodiac fact included: there is no
 * use explaining a point the player's chart can't show.
 */
function courseItems(people: readonly PersonChart[]): string[] {
  const rising = playerOf(people)?.chart.placements.asc.known ?? false;
  const all = allItems(people);
  return rising ? all : all.filter((it) => it !== 'z.planet.asc');
}

function pathOf(people: readonly PersonChart[], person: number | null): Path | null {
  // A branch is someone else's: the player has no branch, nor has anyone not on the list.
  if (person !== null && (person === 0 || !personOf(people, person))) return null;
  const all = courseItems(people);
  return {
    units: person === null ? UNITS : BRANCH,
    person: person ?? 0,
    all,
    has: new Set(all),
  };
}

/** The teach groups of each lesson of a unit; a lesson with none doesn't exist. */
function unitGroups(def: UnitDef, people: readonly PersonChart[], path: Path): string[][] {
  return def.lessons.map((groups) =>
    unique(groups.flatMap((g) => expandGroup(g, people, path.person, path.has))),
  );
}

/** The spec of a course lesson (`u3.2`, `u3.cp`, `p2.1.1`); null if it doesn't exist for this chart. */
export function lessonSpec(id: string, people: readonly PersonChart[]): LessonSpec | null {
  const ref = parseLessonId(id);
  const path = ref && pathOf(people, ref.person);
  const def = path?.units[ref ? ref.unit - 1 : -1];
  if (!ref || !path || !def) return null;

  const lessons = unitGroups(def, people, path);
  const whole = expandItems(def.pool, path.all, path.person);
  const cp = ref.lesson === 'cp';
  let groups: readonly string[] = [];
  let pool = whole;
  if (ref.lesson === 'cp') {
    if (!lessons.some((l) => l.length > 0)) return null;
  } else {
    groups = lessons[ref.lesson - 1] ?? [];
    if (groups.length === 0) return null;
    // What this lesson teaches, plus what the unit's earlier lessons taught.
    const taught = lessons.slice(0, ref.lesson).flat();
    pool = unique(taught.flatMap((g) => groupItems(g, people))).filter((it) => path.has.has(it));
  }
  if (pool.length === 0) return null;

  const earlier = path.units
    .slice(0, ref.unit - 1)
    .flatMap((u) => expandItems(u.pool, path.all, path.person));
  const mine = ref.person === null ? [] : path.all.filter((it) => it.startsWith('c.0.'));
  const own = new Set(pool);
  const name = personOf(people, path.person)?.name ?? '';
  const title = fill(def.title, { name });
  return {
    id,
    kind: cp ? 'checkpoint' : 'lesson',
    unit: ref.unit,
    person: path.person,
    title: cp ? `${title}: Checkpoint` : title,
    groups,
    pool,
    review: unique([...earlier, ...mine]).filter((it) => !own.has(it)),
    questions: cp ? LESSON.checkpointQuestions : LESSON.questions,
    strikes: cp ? LESSON.checkpointStrikes : 0,
  };
}

/**
 * The lesson ids that exist for this chart, in order, each unit ending with its
 * Checkpoint: the main path, or with `person` that person's branch.
 */
export function unitLessons(people: readonly PersonChart[], person?: number): string[] {
  const path = pathOf(people, person ?? null);
  if (!path) return [];
  const idOf = (unit: number, lesson: number | 'cp'): string =>
    person === undefined ? unitLessonId(unit, lesson) : branchLessonId(person, unit, lesson);
  const out: string[] = [];
  path.units.forEach((def, i) => {
    const before = out.length;
    unitGroups(def, people, path).forEach((groups, n) => {
      if (groups.length > 0) out.push(idOf(i + 1, n + 1));
    });
    if (out.length > before) out.push(idOf(i + 1, 'cp'));
  });
  return out;
}

/** Tonight's review: the due items, most overdue first, at most `TONIGHT.reviewMax`; null when nothing is due. */
export function tonightSpec(
  people: readonly PersonChart[],
  memory: Memory,
  today: number,
): LessonSpec | null {
  const pool = dueItems(memory, allItems(people), today)
    .sort((a, b) => memOf(memory, a).due - memOf(memory, b).due)
    .slice(0, TONIGHT.reviewMax);
  if (pool.length === 0) return null;
  return {
    id: TONIGHT_ID,
    kind: 'tonight',
    unit: 0,
    person: 0,
    title: "Tonight's review",
    groups: [],
    pool,
    review: [],
    questions: pool.length,
    strikes: 0,
  };
}

/** Stargazing: endless, everything already met, three misses. */
export function stargazingSpec(people: readonly PersonChart[], memory: Memory): LessonSpec {
  const all = allItems(people);
  const met = all.filter((it) => memOf(memory, it).s >= 1);
  return {
    id: STARGAZING_ID,
    kind: 'stargazing',
    unit: 0,
    person: 0,
    title: 'Stargazing',
    groups: [],
    // Stargazing opens after unit 8, so this is never empty in play; a dev link to it
    // on a fresh save still needs something to ask.
    pool: met.length > 0 ? met : all,
    review: [],
    questions: 0,
    strikes: LESSON.stargazingStrikes,
  };
}
