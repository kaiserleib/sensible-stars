import { describe, expect, it } from 'vitest';
import { STARGAZING_ID, TONIGHT_ID } from '../../src/content/course';
import { LESSON, TONIGHT } from '../../src/content/timing';
import { allItems, lessonSpec, tonightSpec, unitLessons } from '../../src/game/quiz';
import { castPeople } from '../../src/meta';
import { debugSave } from '../../src/ui/debugSaves';
import { godBot, quizBot, SKILLS, type SkillId } from './bots';
import { CHARTS, type ChartKind } from './charts';
import { createStudent, playReading, takeCourse, type CourseResult, type Played } from './course';
import { runSim, type SimRun } from './harness';

// The whole app's worth of readings, played headless: the main path and one person's
// branch for three skills on a chart with a birth time and one without, tonight's review
// each evening, and Stargazing at the end. Nothing may crash, stall or ask what it can't.

const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
const CHART_KINDS = Object.keys(CHARTS) as ChartKind[];
const DAY = 20_800;

interface Answer {
  item: string;
  right: boolean;
}

/** A run's questions and how each was answered, in order. */
function answers(run: SimRun): Answer[] {
  return run.events.filter((e) => e.type === 'cardGraded').map((e) => JSON.parse(e.data) as Answer);
}

/** What must hold for any reading that was played, whoever played it. */
function expectSound(label: string, p: Played): void {
  const { run, summary } = p;
  const spec = run.world.lesson.spec;
  const given = answers(run);
  const items = given.map((a) => a.item);
  expect(items.length, label).toBe(summary.asked);
  expect(summary.right + summary.misses, label).toBe(summary.asked);
  // Nothing is asked that doesn't exist for these people, and never the same thing twice running.
  const all = new Set(allItems(run.world.people));
  // Tonight's review drops what is answered right: its last item may have to come round alone.
  const left = new Set(spec.kind === 'tonight' ? spec.pool.slice(0, TONIGHT.reviewMax) : []);
  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    expect(all.has(item), `${label}: ${item}`).toBe(true);
    const alone = spec.kind === 'tonight' ? left.size === 1 : spec.pool.length === 1;
    if (i > 0 && !alone) expect(item, `${label} #${i}`).not.toBe(items[i - 1]);
    if (given[i]!.right) left.delete(item);
  }
  // Every card had something on it, with no placeholder left unfilled.
  for (const e of run.events) {
    if (e.type === 'vesperSays') expect(e.data, label).not.toMatch(/\{[a-z]+\}/);
  }
  if (spec.kind === 'lesson') {
    expect(run.result.outcome, label).toBe('victory');
    expect(summary.asked, label).toBe(LESSON.questions);
  } else if (spec.kind === 'checkpoint') {
    expect(run.result.outcome, label).not.toBe('timeout');
    if (summary.passed) expect(summary.asked, label).toBe(LESSON.checkpointQuestions);
    else expect(summary.misses, label).toBe(LESSON.checkpointStrikes);
  } else if (spec.kind === 'tonight') {
    expect(run.result.outcome, label).toBe('victory');
    expect(summary.asked, label).toBeLessThanOrEqual(TONIGHT.reviewMax);
    expect(summary.asked, label).toBeGreaterThan(0);
  } else {
    // Stargazing ends on its third miss, or the simulated player walks away.
    if (run.result.outcome !== 'timeout') {
      expect(summary.misses, label).toBe(LESSON.stargazingStrikes);
    }
  }
}

function course(
  skill: SkillId,
  chart: ChartKind,
  seed = 'through',
): CourseResult & { hash: string } {
  const hashes: string[] = [];
  const result = takeCourse(CHARTS[chart](), quizBot(skill, 0), {
    seed: `${seed}:${skill}:${chart}`,
    person: 1,
    review: true,
    days: 600,
    onReading: (log, played) => {
      hashes.push(played.run.hash);
      expectSound(`${skill} ${chart} day ${log.day} ${log.lessonId}`, played);
    },
  });
  return { ...result, hash: hashes.join('') };
}

describe('the whole course, by bot', { timeout: 300_000 }, () => {
  for (const chart of CHART_KINDS) {
    for (const skill of SKILL_IDS) {
      it(`${skill}, ${chart} chart: the main path and a branch, with tonight's review`, () => {
        const c = course(skill, chart);
        expect(c.finished).toBe(true);
        const people = CHARTS[chart]();
        const ids = [...unitLessons(people), ...unitLessons(people, 1)];
        // Every reading the chart has was played to its end, in the course's order.
        const firstDone = ids.map((id) =>
          c.readings.findIndex((l) => l.lessonId === id && l.passed),
        );
        expect(firstDone.every((i) => i >= 0)).toBe(true);
        expect([...firstDone].sort((a, b) => a - b)).toEqual(firstDone);
        const p = c.student.save.progress;
        expect([...p.finished, ...p.passed].sort()).toEqual([...ids].sort());
        // The evenings had reviews, and the reviews cleared what they asked.
        const reviews = c.readings.filter((l) => l.kind === 'tonight');
        expect(reviews.length).toBeGreaterThan(2);
        // Stargazing, on what the course left in memory.
        const star = playReading(c.student, quizBot(skill, 0), 'star', DAY + c.days, STARGAZING_ID);
        expect(star).not.toBeNull();
        expectSound(`${skill} ${chart} stargazing`, star!);
        expect(star!.summary.asked).toBeGreaterThan(2);
      });
    }
  }

  it('a chart with no birth time has no rising, house or ruler readings', () => {
    const timed = unitLessons(CHARTS.timed());
    const untimed = unitLessons(CHARTS.untimed());
    expect(timed).toContain('u5.3');
    expect(untimed).not.toContain('u5.3');
    const items = allItems(CHARTS.untimed());
    expect(items.filter((it) => /^c\.0\.(house|ruler)|^c\..*\.asc$/.test(it))).toEqual([]);
    // The player's Moon changed sign that day: nothing is asked about it.
    expect(items.filter((it) => it.startsWith('c.0.') && it.endsWith('.moon'))).toEqual([]);
  });

  it('is repeatable: the same seed gives the same course, another seed another', () => {
    const a = course('typical', 'timed', 'same');
    const b = course('typical', 'timed', 'same');
    expect(b.hash).toBe(a.hash);
    expect(b.student.save).toEqual(a.student.save);
    expect(course('typical', 'timed', 'other').hash).not.toBe(a.hash);
  });
});

describe('every reading, cold', () => {
  // Each lesson and Checkpoint on its own, from an empty memory (the `?lesson=` jump on a
  // new save): the director teaches what was never taught and still reaches the end.
  for (const chart of CHART_KINDS) {
    it(`${chart} chart: every lesson id plays to its end with no misses`, () => {
      const people = CHARTS[chart]();
      const ids = [...unitLessons(people), ...unitLessons(people, 1)];
      expect(ids.length).toBeGreaterThan(chart === 'timed' ? 26 : 23);
      for (const id of ids) {
        const spec = lessonSpec(id, people);
        expect(spec, id).not.toBeNull();
        const run = runSim(`cold:${id}`, godBot(0), 3000, { spec: spec!, people, today: DAY });
        expect(run.result.outcome, id).toBe('victory');
        expect(run.stats.asked, id).toBe(spec!.questions);
        expect(run.stats.right, id).toBe(spec!.questions);
      }
    });
  }

  it("the dev saves: tonight's review and Stargazing run on each", () => {
    for (const id of ['mid', 'all'] as const) {
      const save = debugSave(id, DAY);
      const st = createStudent(castPeople(save.people));
      st.save = save;
      const spec = tonightSpec(st.people, save.memory, DAY);
      expect(spec, id).not.toBeNull();
      const tonight = playReading(st, quizBot('typical', 0), `dev:${id}`, DAY, TONIGHT_ID);
      expectSound(`${id} tonight`, tonight!);
      // Whatever was answered right is no longer due today.
      expect(tonight!.run.world.lesson.cleared.length).toBeGreaterThan(0);
      const star = playReading(st, quizBot('novice', 0), `dev:${id}`, DAY, STARGAZING_ID);
      expectSound(`${id} stargazing`, star!);
      expect(star!.run.result.outcome, id).toBe('death');
    }
  });
});
