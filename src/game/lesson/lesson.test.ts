import { describe, expect, it } from 'vitest';
import { quizBot, SKILLS, type SkillId } from '../../../tests/sim/bots';
import { runSim } from '../../../tests/sim/harness';
import { SIGNS } from '../../astro/types';
import { SRS } from '../../content/srs';
import { LESSON, TIMING, TONIGHT } from '../../content/timing';
import { VESPER } from '../../content/vesper';
import { XP, xpForRight } from '../../content/xp';
import type { GameEvents } from '../../engine/events';
import { createRng } from '../../engine/rng';
import { fixtureCheckpoint, fixturePeople, fixtureSpec } from '../../sim/fixtures';
import { CHOICES, type Card, type LessonSpec, type Memory } from '../../sim/types';
import { DEFAULT_TODAY, type World, type WorldOptions } from '../../sim/world';
import { createHeadlessGame, type Game } from '../game';
import { groupOf, lessonSpec, stargazingSpec, tonightSpec, unitLessons } from '../quiz';
import { POPUP_X, POPUP_Y, PRAISE_CHANCE, startRun, STREAK_AT, summarize } from './index';

const DT = 1 / 60;
const TODAY = DEFAULT_TODAY;

const LOGGED: readonly (keyof GameEvents)[] = [
  'runStarted',
  'scoreChanged',
  'lifeLost',
  'runOver',
  'cardShown',
  'cardGraded',
  'cardOver',
  'itemGraded',
  'lessonProgress',
  'vesperSays',
  'bookClosed',
  'songRequested',
  'sfx',
];

interface Logged {
  tick: number;
  type: keyof GameEvents;
  data: Record<string, unknown>;
}

/** One card as the player met it. */
interface Seen {
  kind: Card['kind'];
  id: string;
  right: boolean;
  /** `lesson.pending.length` while the card was up. */
  pending: number;
}

interface Run {
  g: Game;
  w: World;
  log: Logged[];
  seen: Seen[];
}

const ELEMENTS = SIGNS.map((s) => `z.element.${s}`);
const MODES = SIGNS.map((s) => `z.mode.${s}`);
const FIRE = ['z.element.aries', 'z.element.leo', 'z.element.sagittarius'];

/** A memory with `items` at strength `s`, due `dueIn` days from today. */
function known(items: readonly string[], s = 2, dueIn = 0): Memory {
  const m: Memory = {};
  for (const it of items) m[it] = { s, due: TODAY + dueIn, seen: 1, wrong: 0 };
  return m;
}

function spec(over: Partial<LessonSpec>): LessonSpec {
  return { ...fixtureSpec(), ...over };
}

/** A headless game with the log on before the reading starts. `skip` null: not started. */
function setup(opts: WorldOptions = {}, skip: number | null = 0): Run {
  const g = createHeadlessGame({ seed: 'lesson', ...opts });
  const w = g.world;
  const log: Logged[] = [];
  for (const type of LOGGED) {
    w.events.on(type, (p: unknown) => {
      log.push({ tick: w.tick, type, data: JSON.parse(JSON.stringify(p)) });
    });
  }
  if (skip !== null) startRun(w, skip);
  return { g, w, log, seen: [] };
}

function tick(r: Run, n = 1): void {
  for (let i = 0; i < n; i++) r.g.step(DT);
}

/** Steps until a card is up; null if the reading ended (or nothing came in ten seconds). */
function nextCard(r: Run): Card | null {
  for (let i = 0; i < 600 && r.w.card.phase === 'idle' && r.w.phase === 'play'; i++) tick(r);
  return r.w.phase === 'play' && r.w.card.phase !== 'idle' ? r.w.card.card : null;
}

/** Presses until the card takes it (it ignores presses during its lock). */
function press(r: Run, choice: (typeof CHOICES)[number]): void {
  const phase = r.w.card.phase;
  for (let i = 0; i < 120 && r.w.card.phase === phase; i++) {
    r.w.input.choice = choice;
    tick(r);
  }
}

/** Sees the card on show through: a teach card is sent on, a question answered and sent on. */
function through(r: Run, card: Card, right: boolean): void {
  const pending = r.w.lesson.pending.length;
  if (card.kind === 'ask') {
    const pick = right ? card.correct : (card.correct + 1) % card.options.length;
    press(r, CHOICES[pick]!);
  }
  r.seen.push({ kind: card.kind, id: card.id, right, pending });
  // A closed book takes no more presses.
  if (!r.w.lesson.closed) press(r, 'next');
}

type Decide = (card: Card, asked: number) => boolean;
const RIGHT: Decide = () => true;
const WRONG: Decide = () => false;

/** Plays until the reading ends or `maxAsks` questions have been answered. */
function play(r: Run, decide: Decide = RIGHT, maxAsks = Infinity): Run {
  let asks = 0;
  while (asks < maxAsks) {
    const card = nextCard(r);
    if (!card) break;
    through(r, card, card.kind === 'teach' || decide(card, asks));
    if (card.kind === 'ask') asks++;
  }
  // Out the far side of the pause before `runOver`.
  if (asks < maxAsks) tick(r, 120);
  return r;
}

/** A player who is right with chance `p`, from a stream of its own. */
function sometimes(seed: string, p: number): Decide {
  const rng = createRng(`${seed}#player`);
  return () => rng.chance(p);
}

const asks = (r: Run): Seen[] => r.seen.filter((c) => c.kind === 'ask');
const types = (r: Run): string[] => r.log.map((e) => e.type);
const of = (r: Run, type: keyof GameEvents): Logged[] => r.log.filter((e) => e.type === type);
const seeds = (n: number): string[] => Array.from({ length: n }, (_, i) => `s${i}`);

describe('starting a reading', () => {
  it('resets the lesson and the run, then says so', () => {
    const r = setup({ spec: fixtureCheckpoint() }, null);
    r.w.lesson.asked = 7;
    r.w.run.score = 99;
    r.w.run.lives = 0;
    startRun(r.w);
    expect(r.w.lesson).toMatchObject({ asked: 0, right: 0, misses: 0, cards: 0, closed: false });
    expect(r.w.run).toMatchObject({ score: 0, lives: LESSON.checkpointStrikes, time: 0 });
    expect(types(r)).toEqual(['runStarted', 'lessonProgress', 'vesperSays', 'songRequested']);
    expect(r.log[0]!.data).toEqual({ time: 0 });
    expect(r.log[1]!.data).toEqual({ done: 0, total: LESSON.checkpointQuestions });
    expect(VESPER.checkpointStart).toContain(r.log[2]!.data.text);
    expect(r.log[2]!.data.mood).toBe('calm');
    expect(r.log[3]!.data).toEqual({ id: 'reading' });
  });

  it('opens with a line from the right set, and none for the review', () => {
    const lesson = setup();
    expect(VESPER.lessonStart).toContain(of(lesson, 'vesperSays')[0]!.data.text);
    const memory = known(ELEMENTS);
    const stars = setup({ spec: stargazingSpec(fixturePeople(), memory), memory });
    expect(VESPER.stargazing).toContain(of(stars, 'vesperSays')[0]!.data.text);
    const tonight = setup({ spec: tonightSpec(fixturePeople(), memory, TODAY)!, memory });
    expect(of(tonight, 'vesperSays')).toEqual([]);
  });

  it('her line comes before the first card', () => {
    const r = setup();
    tick(r);
    const t = types(r);
    expect(t.indexOf('vesperSays')).toBeLessThan(t.indexOf('cardShown'));
  });
});

describe('how a lesson orders its cards', () => {
  it('teaches before it asks, two groups at most pending', () => {
    const r = play(setup());
    const head = r.seen.slice(0, 8).map((c) => (c.kind === 'teach' ? c.id : groupOf(c.id)));
    expect(head).toEqual([
      'g.element.fire',
      'g.element.earth',
      // The oldest pending group is asked, which makes room for the next card.
      'g.element.fire',
      'g.element.air',
      'g.element.earth',
      'g.element.water',
      'g.element.air',
      'g.element.water',
    ]);
    expect(
      r.seen
        .slice(0, 8)
        .map((c) => c.kind)
        .join(' '),
    ).toBe('teach teach ask teach ask teach ask ask');
    expect(Math.max(...r.seen.map((c) => c.pending))).toBe(SRS.pendingMax);
    expect(asks(r)).toHaveLength(LESSON.questions);
    expect(r.w.lesson.cards).toBe(LESSON.questions + 4);
  });

  it('never asks an item before its teach card, whatever the player does', () => {
    for (const seed of seeds(20)) {
      const r = play(setup({ seed }), sometimes(seed, 0.6));
      const taught = new Set<string>();
      for (const c of r.seen) {
        if (c.kind === 'teach') taught.add(c.id);
        else expect(taught.has(groupOf(c.id)!)).toBe(true);
        expect(c.pending).toBeLessThanOrEqual(SRS.pendingMax);
      }
    }
  });

  it('a teach card makes its new items seen and says so', () => {
    const r = setup();
    nextCard(r);
    expect(of(r, 'itemGraded').map((e) => e.data)).toEqual(
      FIRE.map((item) => ({ item, right: true, from: 0, to: 1 })),
    );
    expect(FIRE.map((it) => r.w.memory[it])).toEqual(
      FIRE.map(() => ({ s: 1, due: TODAY, seen: 0, wrong: 0 })),
    );
    expect(r.w.lesson.moved).toHaveLength(3);
  });

  it('skips a group the player already knows', () => {
    const r = play(setup({ memory: known(FIRE, 1) }));
    const taught = r.seen.filter((c) => c.kind === 'teach').map((c) => c.id);
    expect(taught).toEqual(['g.element.earth', 'g.element.air', 'g.element.water']);
  });

  it('skips a group with no card, and one that does not exist', () => {
    const r = play(setup({ spec: spec({ groups: ['g.nothing.here', 'g.element.fire'] }) }));
    expect(r.seen[0]).toMatchObject({ kind: 'teach', id: 'g.element.fire' });
    expect(asks(r)).toHaveLength(LESSON.questions);
  });

  it('teaches a new item nobody taught before asking it, in any kind of reading', () => {
    const r = play(setup({ spec: fixtureCheckpoint() }));
    const taught = new Set<string>();
    for (let i = 0; i < r.seen.length; i++) {
      const c = r.seen[i]!;
      if (c.kind === 'teach') {
        taught.add(c.id);
        // The item that brought the card up is the next question.
        expect(groupOf(r.seen[i + 1]!.id)).toBe(c.id);
      } else {
        expect(taught.has(groupOf(c.id)!)).toBe(true);
      }
    }
    expect(taught.size).toBeGreaterThan(0);
    expect(asks(r)).toHaveLength(LESSON.checkpointQuestions);
  });

  it("a fresh player's first lesson: a teach card first, and everything taught gets asked", () => {
    const people = fixturePeople();
    const first = lessonSpec('u1.1', people)!;
    for (const seed of seeds(25)) {
      const r = play(setup({ seed, spec: first, people }));
      expect(r.seen[0]!.kind).toBe('teach');
      const taught = r.w.lesson.moved.filter((m) => m.from === 0 && m.to === 1).map((m) => m.item);
      expect(taught.length).toBeLessThanOrEqual(LESSON.questions);
      const asked = new Set(asks(r).map((c) => c.id));
      for (const item of taught) expect(asked.has(item), `${seed} ${item}`).toBe(true);
    }
  });
});

describe('misses come back', () => {
  it('3 to 6 cards later, and not sooner by a lucky draw', () => {
    const gaps = new Set<number>();
    for (const seed of seeds(40)) {
      const r = setup({ seed, spec: fixtureCheckpoint(), memory: known(ELEMENTS), god: true });
      play(r, (_, n) => n !== 0);
      const missed = r.seen[0]!.id;
      const back = r.seen.findIndex((c, i) => i > 0 && c.id === missed);
      expect(back).toBeGreaterThanOrEqual(SRS.requeueMin);
      expect(back).toBeLessThanOrEqual(SRS.requeueMax);
      gaps.add(back);
    }
    expect([...gaps].sort()).toEqual([3, 4, 5, 6]);
  });

  it('a miss sets the item back to seen, due today', () => {
    const r = setup({ spec: fixtureCheckpoint(), memory: known(ELEMENTS, 4, 5) });
    const card = nextCard(r)!;
    through(r, card, false);
    expect(r.w.memory[card.id]).toEqual({ s: 1, due: TODAY, seen: 2, wrong: 1 });
    expect(r.w.lesson.moved).toEqual([{ item: card.id, from: 4, to: 1 }]);
  });

  it('never asks the same item twice in a row', () => {
    for (const seed of seeds(30)) {
      for (const s of [fixtureSpec(), fixtureCheckpoint()]) {
        const r = play(setup({ seed, spec: s, god: true }), sometimes(seed, 0.5));
        const ids = asks(r).map((c) => c.id);
        for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1]);
      }
    }
  });
});

describe('the review pool', () => {
  const known12 = known(ELEMENTS, 2, 1);

  function reviewShare(review: readonly string[], memory: Memory): number {
    let from = 0;
    let all = 0;
    for (const seed of seeds(40)) {
      const r = play(setup({ seed, spec: spec({ review }), memory }));
      all += asks(r).length;
      from += asks(r).filter((c) => review.includes(c.id)).length;
    }
    return from / all;
  }

  it('about one question in four comes from due items of earlier units', () => {
    const share = reviewShare(MODES, { ...known12, ...known(MODES) });
    expect(share).toBeGreaterThan(SRS.reviewChance - 0.08);
    expect(share).toBeLessThan(SRS.reviewChance + 0.08);
  });

  it('nothing comes from it when nothing in it is due, or when it is empty (unit 1)', () => {
    expect(reviewShare(MODES, { ...known12, ...known(MODES, 3, 4) })).toBe(0);
    expect(reviewShare(MODES, known12)).toBe(0);
    expect(reviewShare([], known12)).toBe(0);
  });

  it('a pool under four items is filled from it', () => {
    const pool = FIRE.slice(0, 2);
    const memory = { ...known(pool), ...known(MODES) };
    const r = play(setup({ spec: spec({ groups: [], pool, review: MODES }), memory }));
    expect(asks(r)).toHaveLength(LESSON.questions);
    expect(asks(r).every((c) => MODES.includes(c.id))).toBe(true);
  });

  it('a small pool still asks what it has just taught, then turns to review', () => {
    const memory = known(MODES, 3, 4);
    const small = spec({ groups: ['g.element.fire'], pool: FIRE, review: MODES });
    for (const seed of seeds(10)) {
      const r = play(setup({ seed, spec: small, memory }));
      const ids = asks(r).map((c) => c.id);
      expect(ids.slice(0, 3).sort()).toEqual([...FIRE].sort());
      // Nothing was due, so the fill is whatever the player has met.
      expect(ids.slice(3).every((id) => MODES.includes(id))).toBe(true);
    }
  });
});

describe('scoring', () => {
  it('pays more for a run of right answers, up to the cap, and starts over after a miss', () => {
    const r = play(setup({ memory: known(ELEMENTS) }), (_, n) => n !== 7);
    const deltas = of(r, 'scoreChanged').map((e) => e.data.delta);
    expect(deltas).toEqual([10, 12, 14, 16, 18, 20, 20, 10, 12, XP.lesson]);
    expect(of(r, 'scoreChanged')[0]!.data).toEqual({
      score: 10,
      delta: 10,
      x: POPUP_X,
      y: POPUP_Y,
    });
    expect(r.w.lesson).toMatchObject({ right: 9, misses: 1, streak: 2, bestStreak: 7 });
  });

  it('a finished lesson earns its bonus just before `runOver`', () => {
    const r = play(setup());
    let answers = 0;
    for (let i = 1; i <= LESSON.questions; i++) answers += xpForRight(i);
    expect(r.w.run.score).toBe(answers + XP.lesson);
    expect(types(r).slice(-2)).toEqual(['scoreChanged', 'runOver']);
    expect(r.log.at(-1)!.data).toEqual({ victory: true });
    expect(r.w.phase).toBe('over');
    expect(summarize(r.w, true)).toMatchObject({
      lessonId: 'u2.1',
      kind: 'lesson',
      completed: true,
      passed: true,
      asked: 10,
      right: 10,
      misses: 0,
      bestStreak: 10,
      xp: answers + XP.lesson,
      bonuses: [{ id: 'lesson', xp: XP.lesson }],
    });
  });

  it('a Checkpoint passed without a miss earns both bonuses', () => {
    const r = play(setup({ spec: fixtureCheckpoint(), memory: known(ELEMENTS) }));
    let answers = 0;
    for (let i = 1; i <= LESSON.checkpointQuestions; i++) answers += xpForRight(i);
    const sum = summarize(r.w, true);
    expect(sum.bonuses).toEqual([
      { id: 'checkpoint', xp: XP.checkpoint },
      { id: 'flawless', xp: XP.flawless },
    ]);
    expect(sum.xp).toBe(answers + XP.checkpoint + XP.flawless);
    expect(sum.passed).toBe(true);
    expect(of(r, 'scoreChanged').at(-1)!.data.delta).toBe(XP.checkpoint + XP.flawless);
  });

  it('a Checkpoint passed with a miss earns the one', () => {
    const memory = known(ELEMENTS);
    const r = play(setup({ spec: fixtureCheckpoint(), memory }), (_, n) => n !== 3);
    expect(summarize(r.w, true).bonuses).toEqual([{ id: 'checkpoint', xp: XP.checkpoint }]);
    expect(r.w.run.lives).toBe(LESSON.checkpointStrikes - 1);
    expect(of(r, 'lifeLost').map((e) => e.data)).toEqual([{ livesLeft: 2 }]);
  });

  it('an abandoned reading keeps its XP and passes nothing', () => {
    const r = play(setup({ memory: known(ELEMENTS) }), RIGHT, 3);
    const sum = summarize(r.w, false);
    expect(sum).toMatchObject({ completed: false, passed: false, asked: 3, right: 3, bonuses: [] });
    expect(sum.xp).toBe(10 + 12 + 14);
    expect(sum.moved).toHaveLength(3);
    expect(sum.moved).not.toBe(r.w.lesson.moved);
  });
});

describe('a Checkpoint', () => {
  it('closes the book on the third miss, in this order', () => {
    const r = setup({ spec: fixtureCheckpoint(), memory: known(ELEMENTS) });
    play(r, (_, n) => n < 2, 4);
    const card = nextCard(r)!;
    const from = r.log.length;
    through(r, card, false);
    const after = r.log.slice(from).filter((e) => e.type !== 'sfx');
    // The director subscribed first, so the log hears its events before the grade itself.
    expect(after.map((e) => e.type)).toEqual([
      'itemGraded',
      'lifeLost',
      'lessonProgress',
      'bookClosed',
      'vesperSays',
      'cardGraded',
    ]);
    expect(after[1]!.data).toEqual({ livesLeft: 0 });
    expect(after[4]!.data.mood).toBe('sleepy');
    expect(VESPER.closeBook).toContain(after[4]!.data.text);
    expect(r.w.lesson.closed).toBe(true);
    expect(r.w.phase).toBe('play');

    // The results wait for the close to be seen.
    const closedAt = after[3]!.tick;
    tick(r, 200);
    const over = r.log.at(-1)!;
    expect(over).toMatchObject({ type: 'runOver', data: { victory: false } });
    expect(over.tick - closedAt).toBe(Math.round(TIMING.closePause / DT));
    expect(r.w.phase).toBe('over');
    expect(of(r, 'runOver')).toHaveLength(1);

    // XP earned is kept; nothing is passed and no bonus is paid.
    const sum = summarize(r.w, true);
    expect(sum).toMatchObject({ passed: false, misses: 3, right: 2, bonuses: [], xp: 22 });
  });

  it('ignores a press on the closed book', () => {
    const r = setup({ spec: fixtureCheckpoint(), memory: known(ELEMENTS) });
    play(r, WRONG, 2);
    through(r, nextCard(r)!, false);
    for (let i = 0; i < 60; i++) {
      r.w.input.choice = 'next';
      tick(r);
    }
    expect(of(r, 'cardShown')).toHaveLength(3);
    tick(r, 120);
    expect(of(r, 'runOver')).toHaveLength(1);
    expect(of(r, 'cardShown')).toHaveLength(3);
  });

  it('does not close under `god`: misses are counted and nothing is lost', () => {
    const r = play(setup({ spec: fixtureCheckpoint(), memory: known(ELEMENTS), god: true }), WRONG);
    expect(r.w.lesson).toMatchObject({ asked: 12, misses: 12, closed: false });
    expect(r.w.run.lives).toBe(LESSON.checkpointStrikes);
    expect(of(r, 'lifeLost')).toEqual([]);
    expect(of(r, 'bookClosed')).toEqual([]);
    expect(r.log.at(-1)).toMatchObject({ type: 'runOver', data: { victory: true } });
    expect(summarize(r.w, true).bonuses).toEqual([{ id: 'checkpoint', xp: XP.checkpoint }]);
  });

  it('a lesson has no misses to lose', () => {
    const r = play(setup({ memory: known(ELEMENTS) }), WRONG);
    expect(r.w.lesson).toMatchObject({ asked: 10, misses: 10, closed: false, helpLeft: 0 });
    expect(of(r, 'lifeLost')).toEqual([]);
    expect(summarize(r.w, true).passed).toBe(true);
  });
});

describe('silent help', () => {
  const strong = ELEMENTS.slice(0, 6);
  const memory = { ...known(strong, 4, 5), ...known(ELEMENTS.slice(6), 1, 0) };

  /** The share of strong items among questions 3 to 6, over many seeds. */
  function strongShare(firstTwo: boolean): number {
    let n = 0;
    let all = 0;
    for (const seed of seeds(80)) {
      const r = setup({ seed, spec: fixtureCheckpoint(), memory });
      play(r, (_, i) => i >= 2 || firstTwo, 6);
      const window = asks(r).slice(2, 2 + SRS.helpQuestions);
      all += window.length;
      n += window.filter((c) => strong.includes(c.id)).length;
    }
    return n / all;
  }

  it('after two misses the next four questions lean on what the player knows', () => {
    const helped = strongShare(false);
    const plain = strongShare(true);
    expect(helped).toBeGreaterThan(plain * 2);
    expect(helped).toBeGreaterThan(0.3);
  });

  it('lasts four questions and is not given twice', () => {
    const r = setup({ spec: fixtureCheckpoint(), memory, god: true });
    const left: number[] = [];
    play(r, (_, i) => {
      left.push(r.w.lesson.helpLeft);
      return i >= 3;
    });
    // Two misses turn it on; the third (under `god`) does not top it up.
    expect(left).toEqual([0, 0, 3, 2, 1, 0, 0, 0, 0, 0, 0, 0]);
  });
});

describe("tonight's review", () => {
  const people = fixturePeople();

  function tonight(count: number, seed = 'tonight'): Run {
    const memory = known(ELEMENTS.slice(0, count));
    return setup({ seed, people, memory, spec: tonightSpec(people, memory, TODAY)! });
  }

  it('ends when everything has been answered right once', () => {
    const r = play(tonight(5));
    expect(asks(r)).toHaveLength(5);
    expect(new Set(asks(r).map((c) => c.id)).size).toBe(5);
    expect(r.w.lesson.cleared).toHaveLength(5);
    expect(of(r, 'lessonProgress').at(-1)!.data).toEqual({ done: 5, total: 5 });
    expect(r.log.at(-1)).toMatchObject({ type: 'runOver', data: { victory: true } });
    // The Tonight scene pays its own bonus.
    expect(summarize(r.w, true)).toMatchObject({ kind: 'tonight', passed: true, bonuses: [] });
    expect(r.w.run.score).toBe(10 + 12 + 14 + 16 + 18);
  });

  it('a missed item stays until it is answered right', () => {
    for (const seed of seeds(10)) {
      const r = play(tonight(5, seed), (_, n) => n !== 1);
      const missed = asks(r)[1]!.id;
      expect(asks(r)).toHaveLength(6);
      expect(asks(r).filter((c) => c.id === missed)).toHaveLength(2);
      expect(r.w.lesson.cleared).toHaveLength(5);
      expect(r.w.lesson.misses).toBe(1);
    }
  });

  it('stops after fifteen questions whatever is left', () => {
    const r = play(tonight(5), WRONG);
    expect(asks(r)).toHaveLength(TONIGHT.reviewMax);
    expect(r.w.lesson.cleared).toEqual([]);
    expect(r.log.at(-1)).toMatchObject({ type: 'runOver', data: { victory: true } });
  });

  it('takes at most fifteen items from a longer list', () => {
    const memory = known([...ELEMENTS, ...MODES]);
    const long: LessonSpec = {
      ...tonightSpec(people, memory, TODAY)!,
      pool: [...ELEMENTS, ...MODES],
    };
    const r = play(setup({ people, memory, spec: long }));
    expect(asks(r)).toHaveLength(TONIGHT.reviewMax);
    expect(of(r, 'lessonProgress')[0]!.data).toEqual({ done: 0, total: TONIGHT.reviewMax });
  });
});

describe('Stargazing', () => {
  const people = fixturePeople();
  const memory = known(ELEMENTS, 3, 2);
  const stars = stargazingSpec(people, memory);

  it('goes on until the third miss', () => {
    const r = setup({ people, memory, spec: stars });
    play(r, RIGHT, 40);
    expect(r.w.phase).toBe('play');
    expect(r.w.lesson.asked).toBe(40);
    expect(of(r, 'lessonProgress').at(-1)!.data).toEqual({ done: 40, total: 0 });
    play(r, WRONG, 2);
    expect(r.w.phase).toBe('play');
    expect(r.w.run.lives).toBe(1);
    play(r, WRONG);
    expect(r.w.lesson.closed).toBe(true);
    expect(types(r)).toContain('bookClosed');
    expect(r.log.at(-1)).toMatchObject({ type: 'runOver', data: { victory: false } });
    // XP for the answers only; ending on the last miss is how Stargazing completes.
    expect(summarize(r.w, true)).toMatchObject({ kind: 'stargazing', passed: true, bonuses: [] });
  });
});

describe('Vesper', () => {
  it('always has a word for the first right answer, then for about one in three', () => {
    let said = 0;
    let answers = 0;
    for (const seed of seeds(40)) {
      const r = play(setup({ seed, memory: known(ELEMENTS) }));
      const lines = of(r, 'vesperSays').slice(1);
      const first = of(r, 'cardGraded')[0]!.tick;
      expect(lines[0]!.tick).toBe(first);
      said += lines.length - 1;
      answers += LESSON.questions - 1;
      for (const l of lines) expect(l.data.mood).toBe('pleased');
    }
    expect(said / answers).toBeGreaterThan(PRAISE_CHANCE - 0.08);
    expect(said / answers).toBeLessThan(PRAISE_CHANCE + 0.08);
  });

  it('draws on `rightStreak` from the fourth right answer in a row', () => {
    for (const seed of seeds(20)) {
      const r = play(setup({ seed, memory: known(ELEMENTS) }));
      const graded = of(r, 'cardGraded').map((e) => e.tick);
      for (const l of of(r, 'vesperSays').slice(1)) {
        const nth = graded.indexOf(l.tick) + 1;
        const set = nth >= STREAK_AT ? VESPER.rightStreak : VESPER.right;
        expect(set).toContain(l.data.text);
      }
    }
  });

  it('says one thing about a miss and never the same line twice running', () => {
    const r = play(setup({ memory: known(ELEMENTS) }), WRONG);
    const lines = of(r, 'vesperSays').slice(1);
    expect(lines).toHaveLength(LESSON.questions);
    for (let i = 0; i < lines.length; i++) {
      expect(VESPER.wrong).toContain(lines[i]!.data.text);
      expect(lines[i]!.data.mood).toBe('thinking');
      if (i > 0) expect(lines[i]!.data.text).not.toBe(lines[i - 1]!.data.text);
    }
  });
});

describe('the clock and the end', () => {
  it('`run.time` runs only while a card is up', () => {
    const r = setup({ memory: known(ELEMENTS) });
    let up = 0;
    for (let i = 0; i < 2000 && r.w.phase === 'play'; i++) {
      // The director runs before the card does, so it sees the phase the tick began in.
      if (r.w.card.phase !== 'idle') up++;
      const card = r.w.card.card;
      r.w.input.choice = r.w.card.phase === 'ask' && card ? CHOICES[card.correct]! : 'next';
      tick(r);
    }
    expect(r.w.phase).toBe('over');
    expect(r.w.run.time).toBeCloseTo(up * DT, 6);
    expect(r.w.run.time).toBeLessThan(r.w.time - LESSON.questions * TIMING.gap + 0.5);
  });

  it('waits a moment after the last card before `runOver`', () => {
    const r = play(setup({ memory: known(ELEMENTS) }));
    const last = of(r, 'cardOver').at(-1)!.tick;
    const over = of(r, 'runOver')[0]!.tick;
    expect(over - last).toBe(Math.round(TIMING.endPause / DT));
    expect(of(r, 'cardShown')).toHaveLength(LESSON.questions);
  });

  it('a pool with nothing that can be asked ends at once, with nothing earned', () => {
    const empty = spec({ groups: [], pool: ['z.nothing.here', 'c.9.sign.sun'] });
    const r = setup({ spec: empty });
    tick(r, 30);
    expect(r.w.phase).toBe('over');
    expect(of(r, 'cardShown')).toEqual([]);
    expect(r.log.at(-1)).toMatchObject({ type: 'runOver', data: { victory: true } });
    expect(summarize(r.w, true)).toMatchObject({ asked: 0, xp: 0, bonuses: [] });
  });

  it('an item with no question is skipped for good, and the reading goes on without it', () => {
    const pool = ['z.nothing.here', ...FIRE];
    for (const seed of seeds(10)) {
      const r = play(setup({ seed, spec: spec({ groups: [], pool }), memory: known(FIRE) }));
      expect(asks(r)).toHaveLength(LESSON.questions);
      expect(asks(r).every((c) => FIRE.includes(c.id))).toBe(true);
    }
  });

  it('with one item left it asks that one again rather than stop', () => {
    const pool = FIRE.slice(0, 1);
    const r = play(setup({ spec: spec({ groups: [], pool }), memory: known(pool) }), WRONG);
    expect(asks(r)).toHaveLength(LESSON.questions);
    expect(r.log.at(-1)).toMatchObject({ type: 'runOver', data: { victory: true } });
  });

  it('a world nobody started still runs its reading', () => {
    const r = setup({ memory: known(ELEMENTS) }, null);
    play(r);
    expect(r.log[0]!.type).toBe('cardShown');
    expect(asks(r)).toHaveLength(LESSON.questions);
  });
});

describe('the `?t=` jump', () => {
  it('leaves the reading as a player who got that many right would have', () => {
    for (const s of [fixtureSpec(), fixtureCheckpoint()]) {
      const live = play(setup({ spec: s }), RIGHT, 5);
      const jump = setup({ spec: s }, 5);
      expect(jump.w.memory).toEqual(live.w.memory);
      expect(jump.w.run.score).toBe(live.w.run.score);
      expect(jump.w.lesson.moved).toEqual(live.w.lesson.moved);
      expect(jump.w.lesson).toMatchObject({
        asked: 5,
        right: 5,
        streak: 5,
        bestStreak: 5,
        cards: 0,
      });
      // Silent: the log holds the start and nothing of the five.
      expect(types(jump)).toEqual(['runStarted', 'lessonProgress', 'vesperSays', 'songRequested']);
      expect(jump.log[0]!.data).toEqual({ time: 5 });
      expect(jump.log[1]!.data).toEqual({ done: 5, total: s.questions });
      // And the same card comes next.
      expect(nextCard(jump)!.id).toBe(nextCard(live)!.id);
      expect(jump.w.card.card).toEqual(live.w.card.card);
    }
  });

  it('always leaves a question to answer', () => {
    const r = setup({}, 99);
    expect(r.w.lesson.asked).toBe(LESSON.questions - 1);
    expect(r.log[0]!.data).toEqual({ time: LESSON.questions - 1 });
    play(r);
    expect(r.w.lesson.cards).toBe(1);
    expect(r.log.at(-1)).toMatchObject({ type: 'runOver', data: { victory: true } });

    const people = fixturePeople();
    const memory = known(ELEMENTS.slice(0, 4));
    const t = setup({ people, memory, spec: tonightSpec(people, memory, TODAY)! }, 99);
    expect(t.w.lesson.cleared).toHaveLength(3);
    play(t);
    expect(t.w.lesson.cleared).toHaveLength(4);
  });
});

describe('whole readings', () => {
  it('the same seed gives the same reading, event for event', () => {
    const a = play(setup({ seed: 'same' }), sometimes('same', 0.7));
    const b = play(setup({ seed: 'same' }), sometimes('same', 0.7));
    const c = play(setup({ seed: 'other' }), sometimes('same', 0.7));
    expect(JSON.stringify(a.log)).toBe(JSON.stringify(b.log));
    expect(JSON.stringify(c.log)).not.toBe(JSON.stringify(a.log));
  });

  it('every kind of reading runs to its end with a bot of each skill', () => {
    const people = fixturePeople();
    const course = [...unitLessons(people), ...unitLessons(people, 1)];
    expect(course.length).toBeGreaterThan(20);
    const met = known([...ELEMENTS, ...MODES], 2, 0);
    const specs: LessonSpec[] = [
      ...course.map((id) => lessonSpec(id, people)!),
      tonightSpec(people, met, TODAY)!,
      stargazingSpec(people, met),
    ];
    for (const skill of Object.keys(SKILLS) as SkillId[]) {
      for (const s of specs) {
        const memory = s.unit === 0 ? met : {};
        const run = runSim(`all-${skill}`, quizBot(skill), 3000, { spec: s, people, memory });
        const label = `${s.id} ${skill}`;
        expect(run.result.outcome, label).not.toBe('timeout');
        if (s.kind === 'lesson' || s.kind === 'tonight') {
          expect(run.result.outcome, label).toBe('victory');
        }
        if (s.kind === 'stargazing') expect(run.result.outcome, label).toBe('death');
        if (s.kind === 'lesson') expect(run.stats.asked, label).toBe(LESSON.questions);
        expect(run.events.at(-1)!.type, label).toBe('runOver');
      }
    }
  });
});
