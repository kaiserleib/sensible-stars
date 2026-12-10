// STUB (T18): the question maker. Which items and groups exist for these people, and the
// cards for them. Real for `z.element.<sign>` (so a reading can be played end to end);
// everything else is a generic card with `STUB` text. T18 writes the rest.
import { BODIES, ELEMENTS, SIGNS, type BodyId, type SignId } from '../../astro/types';
import { BRANCH, parseLessonId, UNITS } from '../../content/course';
import { LESSON, TONIGHT } from '../../content/timing';
import { ELEMENT_NAMES, SIGN_FACTS } from '../../content/zodiac';
import type { Rng } from '../../engine/rng';
import type { Card, CardFocus, LessonSpec, Memory, PersonChart } from '../../sim/types';
import { dueItems } from '../srs';

const ELEMENT_ITEMS: readonly string[] = SIGNS.map((s) => `z.element.${s}`);
const NO_FOCUS: CardFocus = { person: -1, other: -1, bodies: [], sign: null, aspect: null };

function elementSign(item: string): SignId | null {
  const m = /^z\.element\.([a-z]+)$/.exec(item);
  return m && (SIGNS as readonly string[]).includes(m[1] as string) ? (m[1] as SignId) : null;
}

/** The zodiac items, the same for everyone. STUB: the twelve element items of the 125. */
export function zodiacItems(): string[] {
  return [...ELEMENT_ITEMS];
}

/** Every item that exists for these people. STUB: the zodiac items. */
export function allItems(_people: readonly PersonChart[]): string[] {
  return zodiacItems();
}

/** The chart items (`c.<P>.…`) of one person. STUB: none. */
export function personItems(_p: PersonChart): string[] {
  return [];
}

/** The synastry items (`s.<P>.…`) of the player and one other person. STUB: none. */
export function pairItems(_you: PersonChart, _other: PersonChart): string[] {
  return [];
}

/** The teach group that introduces an item, or null. */
export function groupOf(item: string): string | null {
  const sign = elementSign(item);
  return sign ? `g.element.${SIGN_FACTS[sign].element}` : null;
}

/** The items a teach group introduces. */
export function groupItems(group: string, _people: readonly PersonChart[]): string[] {
  const m = /^g\.element\.([a-z]+)$/.exec(group);
  if (!m) return [];
  return ELEMENT_ITEMS.filter((it) => groupOf(it) === group);
}

/** The body an item or group is about (`c.0.sign.moon` → moon), or null. */
export function itemBody(item: string): BodyId | null {
  const last = item.split('.').pop() ?? '';
  return (BODIES as readonly string[]).includes(last) ? (last as BodyId) : null;
}

function shuffled<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    const t = out[i] as T;
    out[i] = out[j] as T;
    out[j] = t;
  }
  return out;
}

/** The teach card for a group, or null if the group doesn't exist for these people. */
export function makeTeach(group: string, people: readonly PersonChart[]): Card | null {
  if (!group.startsWith('g.')) return null;
  return {
    kind: 'teach',
    id: group,
    covers: groupItems(group, people),
    title: 'STUB TEACH CARD',
    focus: NO_FOCUS,
    sprite: null,
    body: `STUB teach card for ${group}`,
    affirmation: '',
    smallThing: '',
    ask: '',
    options: [],
    correct: -1,
    why: '',
  };
}

/** The question for an item, its options shuffled with `rng`; null if the item doesn't exist. */
export function makeAsk(item: string, _people: readonly PersonChart[], rng: Rng): Card | null {
  const sign = elementSign(item);
  const base = {
    kind: 'ask' as const,
    id: item,
    covers: [item],
    sprite: null,
    body: '',
    affirmation: '',
    smallThing: '',
  };
  if (sign) {
    const facts = SIGN_FACTS[sign];
    const order = shuffled(ELEMENTS, rng);
    return {
      ...base,
      title: 'THE ELEMENTS',
      focus: { ...NO_FOCUS, sign },
      ask: `What element is ${facts.name}?`,
      options: order.map((el) => ELEMENT_NAMES[el]),
      correct: order.indexOf(facts.element),
      why: `${facts.name} is one of the three ${facts.element} signs.`,
    };
  }
  const order = shuffled(['STUB right', 'STUB wrong'], rng);
  return {
    ...base,
    title: 'STUB QUESTION',
    focus: NO_FOCUS,
    ask: `STUB question for ${item}`,
    options: order,
    correct: order.indexOf('STUB right'),
    why: `STUB why for ${item}`,
  };
}

/**
 * The spec of a course lesson (`u3.2`, `u3.cp`, `p2.1.1`), or null for anything else.
 * STUB: any well-formed id gets the element pool; T18 resolves `content/course.ts`.
 */
export function lessonSpec(id: string, people: readonly PersonChart[]): LessonSpec | null {
  const ref = parseLessonId(id);
  if (!ref) return null;
  const unit = (ref.person === null ? UNITS : BRANCH)[ref.unit - 1];
  const name = people.find((p) => p.id === ref.person)?.name ?? '';
  const title = (unit?.title ?? `Unit ${ref.unit}`).replace('{name}', name);
  const cp = ref.lesson === 'cp';
  return {
    id,
    kind: cp ? 'checkpoint' : 'lesson',
    unit: ref.unit,
    person: ref.person ?? 0,
    title: cp ? `${title}: Checkpoint` : title,
    groups: cp ? [] : ['g.element.fire', 'g.element.earth', 'g.element.air', 'g.element.water'],
    pool: ELEMENT_ITEMS,
    review: [],
    questions: cp ? LESSON.checkpointQuestions : LESSON.questions,
    strikes: cp ? LESSON.checkpointStrikes : 0,
  };
}

/** Tonight's review: the due items, at most `TONIGHT.reviewMax`; null when nothing is due. */
export function tonightSpec(
  people: readonly PersonChart[],
  memory: Memory,
  today: number,
): LessonSpec | null {
  const pool = dueItems(memory, allItems(people), today).slice(0, TONIGHT.reviewMax);
  if (pool.length === 0) return null;
  return {
    id: 'tonight',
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
  const met = all.filter((it) => (memory[it]?.s ?? 0) > 0);
  return {
    id: 'stargazing',
    kind: 'stargazing',
    unit: 0,
    person: 0,
    title: 'Stargazing',
    groups: [],
    pool: met.length > 0 ? met : all,
    review: [],
    questions: 0,
    strikes: LESSON.stargazingStrikes,
  };
}

/**
 * The lesson ids that exist for this chart, in order: the main path, or with `person`
 * that person's branch. STUB: every lesson in `content/course.ts`, whatever the chart.
 */
export function unitLessons(_people: readonly PersonChart[], person?: number): string[] {
  const out: string[] = [];
  const units = person === undefined ? UNITS : BRANCH;
  units.forEach((u, i) => {
    const prefix = person === undefined ? `u${i + 1}` : `p${person}.${i + 1}`;
    u.lessons.forEach((_, n) => out.push(`${prefix}.${n + 1}`));
    out.push(`${prefix}.cp`);
  });
  return out;
}
