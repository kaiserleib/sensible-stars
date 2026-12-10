import { skyAt } from '../astro';
import { attachAudio, playSong } from '../audio';
import { STARGAZING_ID, TONIGHT_ID } from '../content/course';
import { flags } from '../debug/flags';
import { randomSeedString } from '../engine/rng';
import type { Scene, ScenePointer } from '../engine/scene';
import { choiceAt, choiceForKey } from '../game/cardview';
import { createGame, type Game } from '../game/game';
import { hudTap } from '../game/hud';
import { startRun, summarize } from '../game/lesson';
import { lessonSpec, stargazingSpec, tonightSpec } from '../game/quiz';
import type { Renderer } from '../gfx/renderer';
import { input } from '../input';
import { getMemory, noonMs, peopleCharts, recordLesson, today } from '../meta';
import type { Choice, LessonSpec, Memory, PersonChart } from '../sim/types';
import type { World } from '../sim/world';
import { drawNight } from '../ui';
import { flow, type ResultsData } from './flow';

/** The reading a bare `flow.launch()` starts. */
export const DEFAULT_LESSON = 'u1.1';

export interface GameSceneData {
  /** A lesson id (docs/design.md → "The course"); default `DEFAULT_LESSON`. */
  lessonId?: string;
  /** Default: `?seed=`, else a fresh random seed, so no two readings ask alike. */
  seed?: string;
  /** Start this many questions in ("jump to moment", `?t=`). */
  startT?: number;
  /**
   * Where CONTINUE on the results goes. Default: the course, or the title after
   * tonight's review.
   */
  onDone?: () => void;
}

/** Seconds between the reading ending and the results overlay. */
export const OVER_DELAY = 0.4;

/** The spec of any reading: a course lesson, tonight's review or Stargazing. Null if there is none. */
export function specFor(
  id: string,
  people: readonly PersonChart[],
  memory: Memory,
  day: number,
): LessonSpec | null {
  if (id === TONIGHT_ID) return tonightSpec(people, memory, day);
  if (id === STARGAZING_ID) return stargazingSpec(people, memory);
  return lessonSpec(id, people);
}

/**
 * Owns one reading: a `Game` from launch until it ends or the player leaves. Pause and
 * results are overlays pushed over this scene; it doesn't update while one is up, which
 * is what pauses the sim.
 */
export class GameScene implements Scene {
  /** The reading in progress, also while an overlay is on top of it (dev hooks, lifecycle). */
  static current: GameScene | null = null;
  private game: Game | null = null;
  private data: GameSceneData = {};
  private detachAudio: (() => void) | null = null;
  private detachKeys: (() => void) | null = null;
  // Requests are acted on after the tick's systems, never mid-tick.
  private pauseWanted = false;
  /** Presses waiting for a tick: the sim takes one per tick, in order. */
  private readonly presses: Choice[] = [];
  private day = 0;
  /** The reading has been written to the save, finished or not: it is never written twice. */
  private recorded = false;
  private results: ResultsData | null = null;
  private overT = 0;
  /** Nothing to run (no player, or no such reading): where to go instead, on the next update. */
  private bounce: (() => void) | null = null;

  get world(): World | null {
    return this.game?.world ?? null;
  }

  /** What AGAIN relaunches: the same reading, asked afresh. */
  get relaunch(): GameSceneData {
    return { lessonId: this.data.lessonId, onDone: this.data.onDone };
  }

  enter(data?: unknown): void {
    this.data = (data ?? {}) as GameSceneData;
    this.pauseWanted = false;
    this.presses.length = 0;
    this.recorded = false;
    this.results = null;
    this.bounce = null;
    const people = peopleCharts();
    if (people.length === 0) {
      // No player yet: there is no chart to read.
      this.bounce = () => flow.onboarding();
      return;
    }
    this.day = today();
    const memory = getMemory();
    const id = this.data.lessonId ?? DEFAULT_LESSON;
    const spec = specFor(id, people, memory, this.day);
    if (!spec) {
      // Nothing due tonight, or a lesson this chart doesn't have.
      this.bounce = this.data.onDone ?? (() => flow.course());
      return;
    }
    this.game = createGame({
      seed: this.data.seed ?? flags.seed ?? randomSeedString(),
      god: flags.god,
      spec,
      memory,
      people,
      today: this.day,
      sky: skyAt(noonMs(this.day)),
    });
    const w = this.game.world;
    GameScene.current = this;
    this.detachAudio = attachAudio(w.events);
    w.events.on('pauseRequested', () => {
      this.pauseWanted = true;
    });
    w.events.on('runOver', () => this.record(true));
    playSong('reading');
    startRun(w, this.data.startT ?? 0);
    this.detachKeys = this.bindKeys();
  }

  exit(): void {
    if (GameScene.current === this) GameScene.current = null;
    this.detachKeys?.();
    this.detachKeys = null;
    this.detachAudio?.();
    this.detachAudio = null;
    this.game?.world.events.clear();
    this.game = null;
  }

  /** Writes the reading to the save, once. Saved right away: a closed tab mustn't lose it. */
  private record(completed: boolean): void {
    const w = this.world;
    if (!w || this.recorded) return;
    this.recorded = true;
    const summary = summarize(w, completed);
    this.results = {
      launch: this.relaunch,
      summary,
      result: recordLesson(summary, w.memory, this.day),
      people: w.people,
      onDone: this.data.onDone,
    };
    this.overT = completed ? OVER_DELAY : 0;
  }

  /**
   * LEAVE from the pause menu: what was learned so far is kept, the reading is not
   * counted. The results follow once the pause overlay has closed; with nothing answered
   * yet there is nothing to show, and it goes straight back.
   */
  leave(): void {
    const w = this.world;
    if (!w || this.recorded) return;
    const answered = w.lesson.asked > 0;
    this.record(false);
    if (!answered) {
      this.results = null;
      this.bounce = this.data.onDone ?? (() => flow.course());
    }
  }

  /** Opens the pause overlay now (page hidden: no tick will run until it is back). */
  pauseNow(): void {
    this.pauseWanted = false;
    if (!this.game || this.recorded) return;
    flow.pause(this);
  }

  onPointer(e: ScenePointer): void {
    const w = this.world;
    if (e.type !== 'down' || this.recorded || !w) return;
    // The pause button: the HUD emits `pauseRequested`, and the tap is spent.
    if (hudTap(w, e.x, e.y)) return;
    const c = choiceAt(w, e.x, e.y);
    if (c) this.presses.push(c);
  }

  private bindKeys(): () => void {
    const onKey = (e: KeyboardEvent): void => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const w = this.world;
      // Only while this scene is on top: the pause menu has its own keys.
      if (!w || this.recorded || flow.top() !== this) return;
      const c = choiceForKey(w, e.code);
      if (c) this.presses.push(c);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }

  update(dt: number): void {
    if (this.bounce) {
      const go = this.bounce;
      this.bounce = null;
      go();
      return;
    }
    const game = this.game;
    if (!game) return;
    if (this.recorded) {
      this.pauseWanted = false;
      // The ending plays out under the last card before the overlay opens.
      if (game.world.phase === 'over') game.step(dt);
      if (!this.results) return;
      this.overT -= dt;
      if (this.overT <= 0) {
        const r = this.results;
        this.results = null;
        flow.results(r);
      }
      return;
    }
    // There is no input module in this app: the scene hands the sim one press a tick.
    game.world.input.choice = this.presses.shift() ?? null;
    // Dev tools put a bot on the controls by replacing this method (tools/autopilot.mjs).
    input.writeIntent(game.world.input);
    if (input.consumePause()) this.pauseWanted = true;
    game.step(dt);
    if (!this.recorded && this.pauseWanted) this.pauseNow();
  }

  render(r: Renderer, alpha: number): void {
    const game = this.game;
    // The same sky as every other screen, behind the wheel, Vesper and the card.
    drawNight(r, game?.world.time ?? 0);
    game?.render(r, alpha);
  }
}
