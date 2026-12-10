// Bots for the headless harness. Each writes `world.input.choice` once per tick, the same
// Intent GameScene fills. This file also loads in the browser (tools/autopilot.mjs imports
// it to play the app for screenshots and ad capture), so it must stay free of Node and
// Vitest imports. Keep the exported shape: `Bot`, `idleBot`, `quizBot`, `godBot`, `SKILLS`.
//
// A bot reads `world.card` and, for the named skills, how strong the item on it is in
// `world.memory`: it knows the right answer because the card carries it, and gets it wrong
// on purpose as often as its skill and that strength say.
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

/** The chance of answering right a question about an item at strength 0 or 1. */
export const SKILLS = { novice: 0.6, typical: 0.85, expert: 0.97 } as const;
/** Each strength above 1 adds this to the chance... */
export const SKILL_STEP = 0.05;
/** ...up to this. */
export const SKILL_CAP = 0.99;

/** The chance a player of `base` skill answers right an item remembered at `strength`. */
export function chanceRight(base: number, strength: number): number {
  return Math.min(SKILL_CAP, base + SKILL_STEP * Math.max(0, strength - 1));
}

export type SkillId = keyof typeof SKILLS;

const OPTS: readonly Choice[] = ['opt0', 'opt1', 'opt2', 'opt3'];

function player(
  name: string,
  god: boolean,
  pRight: number,
  reactTicks: number,
  learns = false,
): Bot {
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
          const p = learns ? chanceRight(pRight, w.memory[card.id]?.s ?? 0) : pRight;
          if (!rng.chance(p) && card.options.length > 1) {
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
 * A named skill answers right with the chance `chanceRight(SKILLS[skill], strength)`, so it
 * does better on what it has got right before. A bare number is that chance flat, whatever
 * the item (0 = always wrong). Either presses `next` on teach cards and feedback.
 * `reactTicks`: how long it looks at each card first.
 */
export function quizBot(skill: SkillId | number = 'typical', reactTicks = 12): Bot {
  if (typeof skill === 'number') return player(`quiz-${skill}`, false, skill, reactTicks);
  return player(skill, false, SKILLS[skill], reactTicks, true);
}

/** Always right, and misses wouldn't count anyway: for filming, screenshots and "does the run hold up" tests. */
export function godBot(reactTicks = 24): Bot {
  return player('god', true, 1, reactTicks);
}
