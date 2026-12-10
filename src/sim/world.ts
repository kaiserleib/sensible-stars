import type { Sky } from '../astro/types';
import { EventBus, type GameEvents } from '../engine/events';
import { createRng, type Rng } from '../engine/rng';
import type { Renderer } from '../gfx/renderer';
import { fixturePeople, fixtureSky, fixtureSpec } from './fixtures';
import type { CardState, EntityId, Intent, Lesson, LessonSpec, Memory, PersonChart } from './types';

/** play: the reading is live. over: it has ended and the scene is about to show results. */
export type Phase = 'play' | 'over';

export interface RunState {
  seed: string;
  /** XP earned so far in this reading. */
  score: number;
  /** Misses left in a Checkpoint or Stargazing; 0 in readings that have none. */
  lives: number;
  /** Seconds of play in this reading. Written by the director. */
  time: number;
}

export interface World {
  tick: number;
  /** Seconds since the world was created. */
  time: number;
  /** The ONLY randomness source in the sim. */
  rng: Rng;
  events: EventBus<GameEvents>;
  /** Written before systems run. */
  input: Intent;
  phase: Phase;
  /** Cheat: misses don't count (`?god`, god bots, ad capture). */
  god: boolean;
  run: RunState;
  nextId(): EntityId;
  /** Today's day number (local days since the epoch). Injected, so the sim never reads a clock. */
  today: number;
  /** Everyone with a chart, the player first. Read-only for the whole reading. */
  people: readonly PersonChart[];
  /** The sky today. Read-only. */
  sky: Sky;
  /** The card on screen. Writer: `game/card`. */
  card: CardState;
  /** The reading's progress. Writer: `game/lesson`. */
  lesson: Lesson;
  /** What the player remembers. Writer: `game/lesson`, through `game/srs` functions. */
  memory: Memory;
}

export interface System {
  name: string;
  update(w: World, dt: number): void;
}

export interface DrawLayer {
  name: string;
  /** sky 0, wheel 20, Vesper 50, card 60, options 65, fx 70, juice 75, dim 90, fx overlay 95, hud 100 */
  z: number;
  draw(w: World, r: Renderer, alpha: number): void;
}

export interface WorldOptions {
  seed?: string;
  god?: boolean;
  /** The reading to run. Default: `fixtureSpec()`, a short zodiac lesson. */
  spec?: LessonSpec;
  /** Copied. Default: empty (everything is new). */
  memory?: Memory;
  today?: number;
  /** Default: `fixturePeople()`. */
  people?: readonly PersonChart[];
  /** Default: `fixtureSky()`. */
  sky?: Sky;
}

export const DEFAULT_SEED = 'seed';
/** The day tests run on unless they say otherwise. */
export const DEFAULT_TODAY = 20800;

export function createLesson(spec: LessonSpec): Lesson {
  return {
    spec,
    asked: 0,
    right: 0,
    misses: 0,
    streak: 0,
    bestStreak: 0,
    cards: 0,
    nextGroup: 0,
    pending: [],
    helpLeft: 0,
    closed: false,
    cleared: [],
    moved: [],
  };
}

function copyMemory(m: Memory): Memory {
  const out: Memory = {};
  for (const id of Object.keys(m)) out[id] = { ...(m[id] as Memory[string]) };
  return out;
}

export function createWorld(opts: WorldOptions = {}): World {
  const seed = opts.seed ?? DEFAULT_SEED;
  const spec = opts.spec ?? fixtureSpec();
  let id = 0;
  return {
    tick: 0,
    time: 0,
    rng: createRng(seed),
    events: new EventBus<GameEvents>(),
    input: { choice: null, x: 0, y: 0, targetX: null, targetY: null, action: false },
    phase: 'play',
    god: opts.god ?? false,
    run: { seed, score: 0, lives: spec.strikes, time: 0 },
    nextId: () => ++id,
    today: opts.today ?? DEFAULT_TODAY,
    people: opts.people ?? fixturePeople(),
    sky: opts.sky ?? fixtureSky(),
    card: { phase: 'idle', card: null, picked: -1, right: false, t: 0 },
    lesson: createLesson(spec),
    memory: copyMemory(opts.memory ?? {}),
  };
}
