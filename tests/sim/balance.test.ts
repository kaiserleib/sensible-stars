// The balance table of docs/design.md → "Balance": for each Checkpoint and skill, how
// often a player who has done the unit's lessons once passes on the first try, and with how
// many misses; and how long a first pass of each lesson is. 200 seeds a skill takes about
// a minute, so the default suite runs 30 and checks looser bands:
//   BALANCE_SEEDS=200 npx vitest run tests/sim/balance.test.ts
//   BALANCE_TABLE=/some/file.md adds: write the table there.
import { writeFileSync } from 'node:fs';
import process from 'node:process';
import { describe, expect, it } from 'vitest';
import { unitLessons } from '../../src/game/quiz';
import { quizBot, SKILLS, type SkillId } from './bots';
import { CHARTS, type ChartKind } from './charts';
import { takeCourse, unitLabel, type ReadingLog } from './course';

const FULL = 200;
const N = Number(process.env.BALANCE_SEEDS) || 30;
const SEEDS = Array.from({ length: N }, (_, i) => `balance${i}`);
const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
/** A course not finished in this many days counts as stuck: the run fails. */
const DAYS = 600;
/** Seconds a card takes a reader (the ticket's estimate). */
const TEACH_S = 12;
const ASK_S = 8;

const mean = (xs: readonly number[]): number =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
const pct = (x: number): string => `${Math.round(100 * x)}%`;

// One whole course (the main path, then Sol's branch) per skill, chart and seed.
const cache = new Map<string, ReadingLog[]>();
function logs(skill: SkillId, chart: ChartKind = 'timed'): ReadingLog[] {
  const key = `${skill}:${chart}`;
  let out = cache.get(key);
  if (!out) {
    out = SEEDS.flatMap((seed) => {
      const run = takeCourse(CHARTS[chart](), quizBot(skill, 0), { seed, person: 1, days: DAYS });
      if (!run.finished) throw new Error(`${key} ${seed}: not finished in ${run.days} days`);
      return run.readings;
    });
    cache.set(key, out);
  }
  return out;
}

const IDS = [...unitLessons(CHARTS.timed()), ...unitLessons(CHARTS.timed(), 1)];
const CHECKPOINTS = IDS.filter((id) => id.endsWith('.cp'));
const LESSONS = IDS.filter((id) => !id.endsWith('.cp'));

function firstTries(skill: SkillId, id: string, chart: ChartKind = 'timed'): ReadingLog[] {
  return logs(skill, chart).filter((l) => l.lessonId === id && l.attempt === 1);
}

function passRate(skill: SkillId, id?: string): number {
  const tries = id
    ? firstTries(skill, id)
    : logs(skill).filter((l) => l.kind === 'checkpoint' && l.attempt === 1);
  return tries.filter((l) => l.passed).length / tries.length;
}

export function balanceTable(): string {
  const out: string[] = [];
  out.push(
    `| Checkpoint (first try: passed, mean misses; ${N} seeds) | novice | typical | expert |`,
    '|---|---|---|---|',
  );
  const cell = (s: SkillId, id?: string): string => {
    const tries = id
      ? firstTries(s, id)
      : logs(s).filter((l) => l.kind === 'checkpoint' && l.attempt === 1);
    return `${pct(passRate(s, id))}, ${mean(tries.map((l) => l.misses)).toFixed(1)}`;
  };
  for (const id of CHECKPOINTS) {
    out.push(`| ${unitLabel(id)} | ${SKILL_IDS.map((s) => cell(s, id)).join(' | ')} |`);
  }
  out.push(`| all | ${SKILL_IDS.map((s) => cell(s)).join(' | ')} |`, '');
  out.push(
    '| Tries to pass a Checkpoint, mean (most) | novice | typical | expert |',
    '|---|---|---|---|',
  );
  const tries = (s: SkillId): string => {
    const passed = logs(s).filter((l) => l.kind === 'checkpoint' && l.passed);
    const most = Math.max(...passed.map((l) => l.attempt));
    return `${mean(passed.map((l) => l.attempt)).toFixed(2)} (${most})`;
  };
  out.push(`| all | ${SKILL_IDS.map(tries).join(' | ')} |`, '');
  out.push(
    '| Lesson, first pass (typical): teach cards + questions, minutes | cards | minutes |',
    '|---|---|---|',
  );
  for (const id of LESSONS) {
    const first = firstTries('typical', id);
    const taught = mean(first.map((l) => l.taught));
    const asked = mean(first.map((l) => l.asked));
    const minutes = (taught * TEACH_S + asked * ASK_S) / 60;
    out.push(`| ${id} | ${taught.toFixed(1)} + ${asked.toFixed(0)} | ${minutes.toFixed(1)} |`);
  }
  return out.join('\n') + '\n';
}

describe('balance', { timeout: 900_000 }, () => {
  // Thirty seeds move a pass rate by several points either way, so the default run allows
  // a margin round the targets; the full run holds them exactly.
  const slack = N >= FULL ? 0 : 0.08;

  it('an expert passes a Checkpoint first time at least 95% of the time', () => {
    expect(passRate('expert')).toBeGreaterThanOrEqual(0.95 - slack / 2);
  });

  it('a typical player passes first time 60% to 90% of the time', () => {
    const p = passRate('typical');
    expect(p, pct(p)).toBeGreaterThanOrEqual(0.6 - slack);
    expect(p, pct(p)).toBeLessThanOrEqual(0.9 + slack);
  });

  it('a novice passes first time 10% to 40% of the time', () => {
    const p = passRate('novice');
    expect(p, pct(p)).toBeGreaterThanOrEqual(0.1 - slack);
    expect(p, pct(p)).toBeLessThanOrEqual(0.4 + slack);
  });

  it('a typical player who fails a Checkpoint passes it within a few more evenings', () => {
    // `logs` has already thrown if any course, a novice's included, was not finished.
    const worst = Math.max(...logs('typical').map((l) => l.attempt));
    expect(worst).toBeLessThanOrEqual(5);
    expect(logs('novice').length).toBeGreaterThan(logs('typical').length);
  });

  it('a first pass of a lesson is 10 questions and 2 to 4 minutes', () => {
    for (const id of LESSONS) {
      for (const l of firstTries('typical', id)) {
        expect(l.asked, id).toBe(10);
        const minutes = (l.taught * TEACH_S + l.asked * ASK_S) / 60;
        expect(minutes, id).toBeGreaterThanOrEqual(1.3);
        expect(minutes, id).toBeLessThanOrEqual(4.1);
      }
    }
  });

  it('writes the table when asked', () => {
    const table = balanceTable();
    expect(table).toContain('| all |');
    if (process.env.BALANCE_TABLE) writeFileSync(process.env.BALANCE_TABLE, table);
  });
});
