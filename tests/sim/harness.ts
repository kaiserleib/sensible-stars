// Headless runs: the sim modules only, a bot on the controls, no DOM. Used by the
// smoke, playthrough and balance tests here, through `course.ts`.
import type { GameEvents } from '../../src/engine/events';
import { createHeadlessGame, type Game } from '../../src/game/game';
import { startRun } from '../../src/game/lesson';
import type { Sky } from '../../src/astro/types';
import type { LessonSpec, Memory, PersonChart } from '../../src/sim/types';
import type { World, WorldOptions } from '../../src/sim/world';
import type { Bot } from './bots';

export const DT = 1 / 60;

/** Every event type, so a run's log and hash cover all of them. Append with GameEvents. */
export const EVENT_TYPES: readonly (keyof GameEvents)[] = [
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
  'shake',
  'hitstop',
  'haptic',
  'toast',
  'pauseRequested',
];

/** Too frequent to be worth reading in a log (still hashed). */
const NOISY = new Set<keyof GameEvents>(['sfx', 'shake', 'hitstop', 'haptic']);

export interface LoggedEvent {
  tick: number;
  type: keyof GameEvents;
  /** Payload snapshot, serialized at emit time. */
  data: string;
}

/** victory: the reading ran to its end. death: the book was closed. timeout: still going when time ran out. */
export type Outcome = 'victory' | 'death' | 'timeout';

export interface SimResult {
  outcome: Outcome;
  /** Run time at the end, seconds. */
  endT: number;
  ticks: number;
}

export interface RunStats {
  seed: string;
  bot: string;
  /** XP earned. */
  score: number;
  /** Misses that counted. */
  livesLost: number;
  asked: number;
  right: number;
  misses: number;
  /** Cards shown, teach cards included. */
  cards: number;
}

export interface SimRun {
  /** Readable log (noisy events left out). */
  events: LoggedEvent[];
  /** FNV-1a over every event plus the final world state: equal for equal seed and bot. */
  hash: string;
  /** The player's memory at the end of the reading. */
  memory: Memory;
  /** The world as the reading left it (for `summarize`). */
  world: World;
  result: SimResult;
  stats: RunStats;
}

export interface SimOptions {
  /** Start this many questions in (the `?t=` hook). */
  startT?: number;
  /** The reading; default `fixtureSpec()`. */
  spec?: LessonSpec;
  /** The player's memory going in; default a new player's. */
  memory?: Memory;
  today?: number;
  people?: readonly PersonChart[];
  sky?: Sky;
  /** Called after every tick (for test probes). */
  onTick?: (w: World) => void;
}

/** Builds a game exactly as GameScene.enter does, minus input, fx, HUD and audio. */
export function createSimGame(seed: string, opts: SimOptions = {}): Game {
  const game = createHeadlessGame(worldOptions(seed, opts));
  startRun(game.world, opts.startT ?? 0);
  return game;
}

/** The world of a fresh sim game, for tests that only inspect the starting state. */
export function createSimWorld(seed: string, opts: SimOptions = {}): World {
  return createSimGame(seed, opts).world;
}

function worldOptions(seed: string, o: SimOptions): WorldOptions {
  return {
    seed,
    spec: o.spec,
    memory: o.memory,
    today: o.today,
    people: o.people,
    sky: o.sky,
  };
}

const FNV_OFFSET = 0x811c9dc5;
function fnv(h: number, s: string): number {
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Plays one reading until `runOver`, or for `seconds` of sim time, whichever is first. */
export function runSim(seed: string, bot: Bot, seconds: number, opts: SimOptions = {}): SimRun {
  // Listeners go on before the run starts, so the log opens with `runStarted`.
  const game = createHeadlessGame(worldOptions(seed, opts));
  const w = game.world;
  const events: LoggedEvent[] = [];
  const stats: RunStats = {
    seed,
    bot: bot.name,
    score: 0,
    livesLost: 0,
    asked: 0,
    right: 0,
    misses: 0,
    cards: 0,
  };
  let hash = FNV_OFFSET;
  let over: boolean | null = null;
  for (const type of EVENT_TYPES) {
    w.events.on(type, (payload: unknown) => {
      const data = JSON.stringify(payload);
      hash = fnv(hash, `${w.tick}|${type}|${data}`);
      if (!NOISY.has(type)) events.push({ tick: w.tick, type, data });
    });
  }
  w.events.on('lifeLost', () => stats.livesLost++);
  w.events.on('runOver', (e) => {
    over = e.victory;
  });

  startRun(w, opts.startT ?? 0);
  w.god = bot.god;
  bot.start(w);
  const limit = Math.round(seconds / DT);
  let ticks = 0;
  while (ticks < limit && over === null) {
    bot.decide(w);
    game.step(DT);
    ticks++;
    opts.onTick?.(w);
  }
  stats.score = w.run.score;
  const l = w.lesson;
  stats.asked = l.asked;
  stats.right = l.right;
  stats.misses = l.misses;
  stats.cards = l.cards;
  hash = fnv(hash, `${w.tick}|${w.run.score}|${w.run.lives}|${l.asked}|${l.right}|${l.misses}`);
  return {
    events,
    hash: hash.toString(16).padStart(8, '0'),
    memory: w.memory,
    world: w,
    result: {
      outcome: over === null ? 'timeout' : over ? 'victory' : 'death',
      endT: w.run.time,
      ticks,
    },
    stats,
  };
}
