// Bots for the headless harness. Each writes `world.input.choice` once per tick, the same
// Intent GameScene fills. This file also loads in the browser (tools/autopilot.mjs imports
// it to play the app for screenshots and ad capture), so it must stay free of Node and
// Vitest imports. Keep the exported shape: `Bot`, `idleBot`, `quizBot`, `godBot`, `SKILLS`.
//
// A bot reads `world.card` and nothing else: it knows the right answer because the card
// carries it, and gets it wrong on purpose as often as its skill says. The integration
// ticket adds a learner that remembers.
import { createRng, type Rng } from '../../src/engine/rng';
import type { Choice } from '../../src/sim/types';
import type { World } from '../../src/sim/world';

export interface Bot {
  readonly name: string;
  /** Misses don't count (`world.god`) for the whole run. */
  readonly god: boolean;
  /** Called once per run, after the world is built. Bots seed their own rng from the run seed. */
  start(w: World): void;
  /** Called every tick, before the systems run. */
  decide(w: World): void;
}

/** Never presses anything: proves nothing crashes with no input. */
export function idleBot(): Bot {
  return {
    name: 'idle',
    god: false,
    start() {},
    decide(w) {
      w.input.choice = null;
    },
  };
}

/** The chance of answering a question right. */
export const SKILLS = { novice: 0.6, typical: 0.85, expert: 0.97 } as const;

export type SkillId = keyof typeof SKILLS;

const OPTS: readonly Choice[] = ['opt0', 'opt1', 'opt2', 'opt3'];

function player(name: string, god: boolean, pRight: number, reactTicks: number): Bot {
  let rng: Rng = createRng('bot');
  let seen: unknown = null;
  let wait = 0;
  let answer: Choice = 'next';
  return {
    name,
    god,
    start(w) {
      // Its own stream: a bot must never draw from world.rng.
      rng = createRng(`${w.run.seed}#bot-${name}`);
      seen = null;
      wait = 0;
      w.god = god;
    },
    decide(w) {
      w.input.choice = null;
      const c = w.card;
      const card = c.card;
      if (!card || c.phase === 'idle') {
        seen = null;
        return;
      }
      // A new card, or the same card in a new phase: look at it for a moment, decide once.
      const key = `${w.lesson.cards}|${c.phase}`;
      if (key !== seen) {
        seen = key;
        wait = reactTicks;
        answer = 'next';
        if (c.phase === 'ask') {
          let pick = card.correct;
          if (!rng.chance(pRight) && card.options.length > 1) {
            pick = (card.correct + rng.int(1, card.options.length - 1)) % card.options.length;
          }
          answer = OPTS[pick] ?? 'opt0';
        }
      }
      // Then press until the card takes it (it ignores presses during its lock).
      if (--wait <= 0) w.input.choice = answer;
    },
  };
}

/**
 * Answers right with probability `SKILLS[skill]` (or the number given), and presses
 * `next` on teach cards and feedback. `reactTicks`: how long it looks at each card first.
 */
export function quizBot(skill: SkillId | number = 'typical', reactTicks = 12): Bot {
  const p = typeof skill === 'number' ? skill : SKILLS[skill];
  return player(typeof skill === 'number' ? `quiz-${skill}` : skill, false, p, reactTicks);
}

/** Always right, and misses wouldn't count anyway: for filming, screenshots and "does the run hold up" tests. */
export function godBot(reactTicks = 24): Bot {
  return player('god', true, 1, reactTicks);
}
