import { describe, expect, it } from 'vitest';
import { TIMING } from '../../content/timing';
import type { Card, Choice } from '../../sim/types';
import type { System, World } from '../../sim/world';
import { createGame, createHeadlessGame, type Game } from '../game';
import type { GameModule } from '../module';
import { SIM_MODULES } from '../modules';
import { cardModule, clearCard, RUN_PITCH_STEPS, runPitch, showCard } from './index';

const DT = 1 / 60;
const TEACH_TICKS = Math.round(TIMING.teachLock / DT);
const ASK_TICKS = Math.round(TIMING.askLock / DT);
const FEEDBACK_TICKS = Math.round(TIMING.feedbackLock / DT);

function card(kind: Card['kind'], id: string, options = 4, correct = 1): Card {
  return {
    kind,
    id,
    covers: [id],
    title: 'A CARD',
    focus: { person: -1, other: -1, bodies: [], sign: null, aspect: null },
    sprite: null,
    body: kind === 'teach' ? 'Body.' : '',
    affirmation: '',
    smallThing: '',
    ask: kind === 'ask' ? 'Which?' : '',
    options: kind === 'ask' ? ['a', 'b', 'c', 'd'].slice(0, options) : [],
    correct,
    why: 'Because.',
  };
}

interface Rig {
  g: Game;
  w: World;
  log: string[];
  /** Cards the test director shows, one each time the card is idle. */
  queue: Card[];
  /** Steps `n` ticks with no press. */
  wait(n: number): void;
  /** Steps one tick with this press. */
  press(choice: Choice): void;
}

/** A game of a tiny director (shows the next queued card when none is up) and the card module. */
function rig(seed = 'card'): Rig {
  const queue: Card[] = [];
  const director: System = {
    name: 'lesson',
    update(w) {
      if (w.card.phase !== 'idle' || w.phase !== 'play') return;
      const next = queue.shift();
      if (next) showCard(w, next);
    },
  };
  const testDirector: GameModule = { name: 'lesson', systems: [director] };
  const g = createGame({ seed, modules: [testDirector, cardModule] });
  const w = g.world;
  const log: string[] = [];
  w.events.on('cardShown', (e) => log.push(`shown ${e.kind} ${e.id}`));
  w.events.on('cardGraded', (e) =>
    log.push(`graded ${e.item} ${e.right} ${e.picked} ${e.correct}`),
  );
  w.events.on('cardOver', (e) => log.push(`over ${e.kind} ${e.id}`));
  w.events.on('sfx', (e) =>
    log.push(e.pitch === undefined ? `sfx ${e.id}` : `sfx ${e.id} ${e.pitch.toFixed(2)}`),
  );
  w.events.on('haptic', (e) => log.push(`haptic ${e.kind}`));
  w.events.on('shake', () => log.push('shake'));
  w.events.on('hitstop', () => log.push('hitstop'));
  return {
    g,
    w,
    log,
    queue,
    wait(n) {
      for (let i = 0; i < n; i++) g.step(DT);
    },
    press(choice) {
      w.input.choice = choice;
      g.step(DT);
    },
  };
}

describe('the module', () => {
  it('is the one in the module list, after the director', () => {
    expect(SIM_MODULES[SIM_MODULES.length - 1]).toBe(cardModule);
    expect(cardModule.name).toBe('card');
  });
});

describe('showCard and clearCard', () => {
  it('shows a teach card or a question from zero and says so', () => {
    const { w, log } = rig();
    const teach = card('teach', 'g.fire');
    showCard(w, teach);
    expect(w.card).toEqual({ phase: 'teach', card: teach, picked: -1, right: false, t: 0 });
    const ask = card('ask', 'z.element.leo');
    showCard(w, ask);
    expect(w.card).toEqual({ phase: 'ask', card: ask, picked: -1, right: false, t: 0 });
    expect(log).toEqual(['shown teach g.fire', 'sfx page', 'shown ask z.element.leo', 'sfx page']);
  });

  it('replaces a card that is up without a cardOver, feedback included', () => {
    const r = rig();
    showCard(r.w, card('ask', 'a'));
    r.wait(ASK_TICKS);
    r.press('opt1');
    r.wait(5);
    expect(r.w.card).toMatchObject({ phase: 'feedback', picked: 1, right: true });
    r.log.length = 0;
    const b = card('ask', 'b');
    showCard(r.w, b);
    expect(r.w.card).toEqual({ phase: 'ask', card: b, picked: -1, right: false, t: 0 });
    expect(r.log).toEqual(['shown ask b', 'sfx page']);
    // The new card has its own lock.
    r.press('opt0');
    expect(r.w.card.phase).toBe('ask');
  });

  it('clearCard goes idle with no events', () => {
    const r = rig();
    showCard(r.w, card('ask', 'a'));
    r.wait(ASK_TICKS);
    r.press('opt0');
    r.log.length = 0;
    clearCard(r.w);
    expect(r.w.card).toEqual({ phase: 'idle', card: null, picked: -1, right: false, t: 0 });
    expect(r.log).toEqual([]);
    r.press('next');
    r.press('opt0');
    expect(r.w.card.phase).toBe('idle');
    expect(r.log).toEqual([]);
  });
});

describe('time in a phase', () => {
  it('counts seconds in every phase and starts again on each change', () => {
    const r = rig();
    r.wait(6);
    expect(r.w.card.phase).toBe('idle');
    expect(r.w.card.t).toBeCloseTo(6 * DT);
    showCard(r.w, card('ask', 'a'));
    r.wait(ASK_TICKS + 3);
    expect(r.w.card.t).toBeCloseTo((ASK_TICKS + 3) * DT);
    r.press('opt0');
    expect(r.w.card.t).toBe(0);
    r.wait(FEEDBACK_TICKS);
    expect(r.w.card.t).toBeCloseTo(TIMING.feedbackLock);
    r.press('next');
    expect(r.w.card.t).toBe(0);
    r.wait(2);
    expect(r.w.card.t).toBeCloseTo(2 * DT);
  });
});

describe('a teach card', () => {
  it('ignores next until the lock has run, then goes', () => {
    const r = rig();
    showCard(r.w, card('teach', 'g.fire'));
    r.log.length = 0;
    // Each of the ticks before the lock ends takes a press and ignores it.
    for (let i = 0; i < TEACH_TICKS - 1; i++) r.press('next');
    expect(r.w.card.phase).toBe('teach');
    expect(r.log).toEqual([]);
    r.press('next');
    expect(r.w.card).toEqual({ phase: 'idle', card: null, picked: -1, right: false, t: 0 });
    expect(r.log).toEqual(['over teach g.fire']);
  });

  it('ignores options', () => {
    const r = rig();
    showCard(r.w, card('teach', 'g.fire'));
    r.wait(TEACH_TICKS + 5);
    r.log.length = 0;
    for (const c of ['opt0', 'opt1', 'opt2', 'opt3'] as const) r.press(c);
    expect(r.w.card.phase).toBe('teach');
    expect(r.log).toEqual([]);
  });
});

describe('a question', () => {
  it('ignores an option until the lock has run, then grades it', () => {
    const r = rig();
    showCard(r.w, card('ask', 'z.a', 4, 2));
    r.log.length = 0;
    for (let i = 0; i < ASK_TICKS - 1; i++) r.press('opt2');
    expect(r.w.card).toMatchObject({ phase: 'ask', picked: -1, right: false });
    expect(r.log).toEqual([]);
    r.press('opt2');
    expect(r.w.card).toMatchObject({ phase: 'feedback', picked: 2, right: true, t: 0 });
    expect(r.w.card.card?.id).toBe('z.a');
    expect(r.log).toEqual(['graded z.a true 2 2', 'sfx chime', 'haptic light']);
  });

  it('grades a wrong option with a soft sound and no haptic', () => {
    const r = rig();
    showCard(r.w, card('ask', 'z.a', 4, 2));
    r.wait(ASK_TICKS);
    r.log.length = 0;
    r.press('opt0');
    expect(r.w.card).toMatchObject({ phase: 'feedback', picked: 0, right: false });
    expect(r.log).toEqual(['graded z.a false 0 2', 'sfx hm']);
  });

  it('ignores next and options the card does not have', () => {
    const r = rig();
    showCard(r.w, card('ask', 'z.two', 2, 0));
    r.wait(ASK_TICKS + 5);
    r.log.length = 0;
    r.press('next');
    r.press('opt2');
    r.press('opt3');
    expect(r.w.card).toMatchObject({ phase: 'ask', picked: -1 });
    expect(r.log).toEqual([]);
    r.press('opt1');
    expect(r.w.card).toMatchObject({ phase: 'feedback', picked: 1, right: false });

    const three = rig();
    showCard(three.w, card('ask', 'z.three', 3, 2));
    three.wait(ASK_TICKS + 5);
    three.press('opt3');
    expect(three.w.card.phase).toBe('ask');
    three.press('opt2');
    expect(three.w.card).toMatchObject({ phase: 'feedback', picked: 2, right: true });
  });
});

describe('feedback', () => {
  it('ignores next until the lock has run, then goes', () => {
    const r = rig();
    showCard(r.w, card('ask', 'z.a'));
    r.wait(ASK_TICKS);
    r.press('opt1');
    r.log.length = 0;
    for (let i = 0; i < FEEDBACK_TICKS - 1; i++) r.press('next');
    expect(r.w.card).toMatchObject({ phase: 'feedback', picked: 1, right: true });
    expect(r.log).toEqual([]);
    r.press('next');
    expect(r.w.card).toEqual({ phase: 'idle', card: null, picked: -1, right: false, t: 0 });
    expect(r.log).toEqual(['over ask z.a']);
  });

  it('ignores options: an answer cannot be changed', () => {
    const r = rig();
    showCard(r.w, card('ask', 'z.a'));
    r.wait(ASK_TICKS);
    r.press('opt0');
    r.wait(FEEDBACK_TICKS + 5);
    r.log.length = 0;
    for (const c of ['opt0', 'opt1', 'opt2', 'opt3'] as const) r.press(c);
    expect(r.w.card).toMatchObject({ phase: 'feedback', picked: 0, right: false });
    expect(r.log).toEqual([]);
  });
});

describe('the sound of a right answer', () => {
  function answer(streak: number): string[] {
    const r = rig();
    r.w.lesson.streak = streak;
    // A director that counts the run when it hears the grade, as the real one does.
    r.w.events.on('cardGraded', (e) => {
      r.w.lesson.streak = e.right ? r.w.lesson.streak + 1 : 0;
    });
    showCard(r.w, card('ask', 'z.a'));
    r.wait(ASK_TICKS);
    r.log.length = 0;
    r.press('opt1');
    return r.log.slice(1);
  }

  it('is chime for the first three in a row', () => {
    for (const streak of [0, 1, 2]) {
      expect(answer(streak)).toEqual(['sfx chime', 'haptic light']);
    }
  });

  it('is chime_hi from the fourth, 3% higher each time, up to a ceiling', () => {
    expect(answer(3)).toEqual(['sfx chime_hi 1.00', 'haptic light']);
    expect(answer(4)).toEqual(['sfx chime_hi 1.03', 'haptic light']);
    expect(answer(5)).toEqual(['sfx chime_hi 1.06', 'haptic light']);
    expect(runPitch(3 + RUN_PITCH_STEPS)).toBeCloseTo(1.3);
    expect(runPitch(500)).toBe(runPitch(3 + RUN_PITCH_STEPS));
    expect(runPitch(0)).toBe(1);
  });

  it('a wrong answer on a long run is still only hm', () => {
    const r = rig();
    r.w.lesson.streak = 9;
    showCard(r.w, card('ask', 'z.a'));
    r.wait(ASK_TICKS);
    r.log.length = 0;
    r.press('opt3');
    expect(r.log).toEqual(['graded z.a false 3 1', 'sfx hm']);
  });
});

describe('when the reading is over', () => {
  it('takes no press in any phase, and takes them again in play', () => {
    const r = rig();
    showCard(r.w, card('teach', 'g.fire'));
    r.wait(TEACH_TICKS + 5);
    r.log.length = 0;
    r.w.phase = 'over';
    r.press('next');
    expect(r.w.card.phase).toBe('teach');

    showCard(r.w, card('ask', 'z.a'));
    r.wait(ASK_TICKS + 5);
    r.log.length = 0;
    r.press('opt1');
    expect(r.w.card).toMatchObject({ phase: 'ask', picked: -1 });
    expect(r.log).toEqual([]);

    r.w.phase = 'play';
    r.press('opt1');
    expect(r.w.card.phase).toBe('feedback');
    r.wait(FEEDBACK_TICKS + 5);
    r.log.length = 0;
    r.w.phase = 'over';
    r.press('next');
    expect(r.w.card.phase).toBe('feedback');
    expect(r.log).toEqual([]);
    r.w.phase = 'play';
    r.press('next');
    expect(r.w.card.phase).toBe('idle');
  });
});

describe('a whole run of cards', () => {
  /** Plays the queue with fixed presses and returns everything that was said. */
  function play(seed: string): string[] {
    const r = rig(seed);
    r.queue.push(card('teach', 'g.fire'), card('ask', 'z.a', 4, 1), card('ask', 'z.b', 3, 0));
    r.wait(1);
    r.wait(TEACH_TICKS);
    r.press('next');
    r.wait(ASK_TICKS + 1);
    r.press('opt1');
    r.wait(FEEDBACK_TICKS);
    r.press('next');
    r.wait(ASK_TICKS + 1);
    r.press('opt2');
    r.wait(FEEDBACK_TICKS);
    r.press('next');
    r.wait(10);
    expect(r.w.card.phase).toBe('idle');
    return r.log;
  }

  it('says everything in order', () => {
    expect(play('a')).toEqual([
      'shown teach g.fire',
      'sfx page',
      'over teach g.fire',
      'shown ask z.a',
      'sfx page',
      'graded z.a true 1 1',
      'sfx chime',
      'haptic light',
      'over ask z.a',
      'shown ask z.b',
      'sfx page',
      'graded z.b false 2 0',
      'sfx hm',
      'over ask z.b',
    ]);
  });

  it('is the same every time and spends no randomness', () => {
    expect(play('a')).toEqual(play('a'));
    expect(play('b')).toEqual(play('a'));
    const r = rig('rng');
    const twin = rig('rng');
    r.queue.push(card('ask', 'z.a'));
    r.wait(ASK_TICKS + 1);
    r.press('opt1');
    r.wait(FEEDBACK_TICKS);
    r.press('next');
    expect(r.w.rng.next()).toBe(twin.w.rng.next());
  });

  it('keeps each world to itself', () => {
    const a = rig();
    const b = rig();
    showCard(a.w, card('ask', 'z.a'));
    a.wait(ASK_TICKS);
    a.press('opt1');
    expect(a.w.card.phase).toBe('feedback');
    expect(b.w.card).toEqual({ phase: 'idle', card: null, picked: -1, right: false, t: 0 });
    expect(b.log).toEqual([]);
  });
});

describe('with the game as shipped', () => {
  it('a card the director shows can be answered and sent on', () => {
    const g = createHeadlessGame({ seed: 'card' });
    const w = g.world;
    const log: string[] = [];
    w.events.on('cardShown', (e) => log.push(`shown ${e.kind}`));
    w.events.on('cardGraded', () => log.push('graded'));
    w.events.on('cardOver', (e) => log.push(`over ${e.kind}`));
    for (let i = 0; i < 600 && w.card.phase === 'idle'; i++) g.step(DT);
    const first = w.card.phase;
    expect(first === 'teach' || first === 'ask').toBe(true);
    // The director (T27) may teach two groups before it asks.
    while (w.card.phase === 'teach') {
      for (let i = 0; i < TEACH_TICKS; i++) g.step(DT);
      w.input.choice = 'next';
      g.step(DT);
      for (let i = 0; i < 600 && !w.card.card; i++) g.step(DT);
    }
    for (let i = 0; i < ASK_TICKS; i++) g.step(DT);
    w.input.choice = 'opt0';
    g.step(DT);
    expect(w.card.phase).toBe('feedback');
    for (let i = 0; i < FEEDBACK_TICKS; i++) g.step(DT);
    w.input.choice = 'next';
    g.step(DT);
    expect(log.slice(-2)).toEqual(['graded', 'over ask']);
  });
});
