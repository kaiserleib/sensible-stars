import { describe, expect, it } from 'vitest';
import type { LessonResult } from '../meta';
import { fixturePeople } from '../sim/fixtures';
import type { LessonSummary } from '../sim/types';
import {
  closingSet,
  constellationReveal,
  LINE_STEP,
  movedUp,
  MOVED_MAX,
  outcomeOf,
  resultsModel,
  STAR_STEP,
} from './results';

const people = fixturePeople();

function summary(over: Partial<LessonSummary> = {}): LessonSummary {
  return {
    lessonId: 'u2.1',
    kind: 'lesson',
    completed: true,
    passed: true,
    asked: 10,
    right: 8,
    misses: 2,
    bestStreak: 4,
    xp: 132,
    bonuses: [{ id: 'lesson', xp: 20 }],
    moved: [],
    ...over,
  };
}

function result(over: Partial<LessonResult> = {}): LessonResult {
  return {
    xp: 132,
    rankBefore: 0,
    rankAfter: 0,
    streak: 1,
    streakExtended: true,
    firstPass: false,
    ...over,
  };
}

const checkpoint = (over: Partial<LessonSummary> = {}): LessonSummary =>
  summary({
    lessonId: 'u2.cp',
    kind: 'checkpoint',
    asked: 12,
    right: 11,
    misses: 1,
    xp: 200,
    bonuses: [{ id: 'checkpoint', xp: 50 }],
    ...over,
  });

const model = (s: LessonSummary, r: LessonResult = result()) =>
  resultsModel({ summary: s, result: r, people });

describe('resultsModel', () => {
  it('a lesson: right out of asked, its XP and its bonus, and a lessonEnd line', () => {
    const m = model(summary(), result({ firstPass: true }));
    expect(m.outcome).toBe('lesson');
    expect(m.title).toBe('LESSON DONE');
    expect(m.score).toBe('8 of 10');
    expect(m.xp).toBe(132);
    expect(m.bonuses).toEqual([{ label: 'Lesson finished', xp: 20 }]);
    expect(m.constellation).toBeNull();
    expect(m.rankUp).toBeNull();
    expect(m.vesperSet).toBe('lessonEnd');
    expect(m.again).toBe(false);
  });

  it('a Checkpoint passed for the first time: the constellation and checkpointPass', () => {
    const m = model(checkpoint(), result({ firstPass: true }));
    expect(m.outcome).toBe('passed');
    expect(m.constellation).toEqual({ sprite: 'con_u2', name: 'The Hearth' });
    expect(m.bonuses).toEqual([{ label: 'Checkpoint passed', xp: 50 }]);
    expect(m.vesperSet).toBe('checkpointPass');
    expect(m.mood).toBe('pleased');
    expect(m.again).toBe(false);
  });

  it('a Checkpoint passed again: no constellation, and no word of a new one', () => {
    const m = model(checkpoint(), result({ firstPass: false }));
    expect(m.constellation).toBeNull();
    expect(m.vesperSet).toBe('lessonEnd');
  });

  it("the last unit's Checkpoint earns its constellation but not the next-shelf lines", () => {
    const main = model(checkpoint({ lessonId: 'u8.cp' }), result({ firstPass: true }));
    expect(main.constellation).toEqual({ sprite: 'con_u8', name: 'The Weathervane' });
    expect(main.vesperSet).toBe('lessonEnd');
    const branch = model(checkpoint({ lessonId: 'p1.2.cp' }), result({ firstPass: true }));
    expect(branch.constellation).toEqual({ sprite: 'con_p2', name: 'The Two Lanterns' });
    expect(branch.vesperSet).toBe('lessonEnd');
    const first = model(checkpoint({ lessonId: 'p1.1.cp' }), result({ firstPass: true }));
    expect(first.constellation?.sprite).toBe('con_p1');
    expect(first.vesperSet).toBe('checkpointPass');
  });

  it('no misses: both bonuses on their own lines, and a flawless line', () => {
    const m = model(
      checkpoint({
        right: 12,
        misses: 0,
        bonuses: [
          { id: 'checkpoint', xp: 50 },
          { id: 'flawless', xp: 25 },
        ],
      }),
      result({ firstPass: true }),
    );
    expect(m.bonuses.map((b) => b.label)).toEqual(['Checkpoint passed', 'No misses']);
    expect(m.vesperSet).toBe('flawless');
  });

  it('a closed Checkpoint: AGAIN, closeBook, nothing earned', () => {
    const m = model(
      checkpoint({ passed: false, asked: 7, right: 4, misses: 3, bonuses: [], xp: 46 }),
    );
    expect(m.outcome).toBe('closed');
    expect(m.title).toBe('BOOK CLOSED');
    expect(m.score).toBe('4 of 7');
    expect(m.bonuses).toEqual([]);
    expect(m.constellation).toBeNull();
    expect(m.vesperSet).toBe('closeBook');
    expect(m.mood).toBe('sleepy');
    expect(m.again).toBe(true);
  });

  it('Stargazing: XP per answer only, and AGAIN', () => {
    const m = model(
      summary({
        lessonId: 'stargazing',
        kind: 'stargazing',
        passed: false,
        asked: 26,
        right: 23,
        misses: 3,
        bonuses: [],
      }),
    );
    expect(m.outcome).toBe('stargazing');
    expect(m.score).toBe('23 of 26');
    expect(m.bonuses).toEqual([]);
    expect(m.constellation).toBeNull();
    expect(m.vesperSet).toBe('closeBook');
    expect(m.again).toBe(true);
  });

  it("tonight's review and a reading left early", () => {
    const t = model(summary({ lessonId: 'tonight', kind: 'tonight', passed: false, bonuses: [] }));
    expect(t.outcome).toBe('tonight');
    expect(t.vesperSet).toBe('lessonEnd');
    const left = model(summary({ completed: false, passed: false, bonuses: [] }));
    expect(left.outcome).toBe('left');
    expect(left.vesperSet).toBeNull();
    expect(left.again).toBe(false);
  });

  it('names a new rank', () => {
    expect(model(summary(), result({ rankBefore: 0, rankAfter: 1 })).rankUp).toBe(
      'New rank: Sky Reader',
    );
  });

  it('lists up to six items that moved up, a new MASTERED first, with names and icons', () => {
    const moved = [
      { item: 'z.element.aries', from: 0, to: 1 },
      { item: 'z.element.aries', from: 1, to: 2 },
      { item: 'z.element.leo', from: 4, to: 5 },
      // Down and back to where it began: not a move up.
      { item: 'z.mode.leo', from: 3, to: 1 },
      { item: 'z.mode.leo', from: 1, to: 2 },
      { item: 'c.0.sign.moon', from: 2, to: 3 },
    ];
    expect(movedUp(moved)).toEqual([
      { item: 'z.element.leo', to: 5 },
      { item: 'c.0.sign.moon', to: 3 },
      { item: 'z.element.aries', to: 2 },
    ]);
    const m = model(summary({ moved }));
    expect(m.moved[0]).toEqual({
      item: 'z.element.leo',
      label: 'Leo: element',
      strength: 5,
      name: 'MASTERED',
      icon: 'icon_s5',
      sweep: true,
    });
    expect(m.moved[1]).toMatchObject({ label: 'Your Moon: sign', name: 'FAMILIAR', sweep: false });
    expect(m.moreMoved).toBe(0);

    const many = Array.from({ length: 9 }, (_, i) => ({
      item: `z.house.${i + 1}`,
      from: 1,
      to: 2,
    }));
    const big = model(summary({ moved: many }));
    expect(big.moved).toHaveLength(MOVED_MAX);
    expect(big.moreMoved).toBe(3);
  });

  it('outcomeOf and closingSet agree with the rules', () => {
    expect(outcomeOf(summary())).toBe('lesson');
    expect(outcomeOf(checkpoint())).toBe('passed');
    expect(closingSet('passed', checkpoint(), true, false)).toBe('checkpointPass');
    expect(closingSet('passed', checkpoint(), true, true)).toBe('lessonEnd');
    expect(closingSet('passed', checkpoint({ misses: 0 }), false, true)).toBe('flawless');
  });
});

describe('constellationReveal', () => {
  it('shows the stars one by one, then draws the lines', () => {
    expect(constellationReveal(-1, 5, 4)).toEqual({ stars: 0, lines: 0, done: false });
    expect(constellationReveal(0, 5, 4).stars).toBe(1);
    expect(constellationReveal(STAR_STEP * 2, 5, 4).stars).toBe(3);
    expect(constellationReveal(STAR_STEP * 5, 5, 4)).toEqual({ stars: 5, lines: 0, done: false });
    expect(constellationReveal(STAR_STEP * 5 + LINE_STEP * 2.5, 5, 4).lines).toBeCloseTo(2.5);
    expect(constellationReveal(60, 5, 4)).toEqual({ stars: 5, lines: 4, done: true });
  });
});
