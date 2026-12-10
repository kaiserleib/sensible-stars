import { skyAt } from '../astro';
import { attachAudio } from '../audio';
import { flags } from '../debug/flags';
import { randomSeedString } from '../engine/rng';
import type { Scene, ScenePointer } from '../engine/scene';
import { choiceAt, choiceForKey } from '../game/cardview';
import { createGame, type Game } from '../game/game';
import { hudPauseHit } from '../game/hud';
import { startRun } from '../game/lesson';
import { lessonSpec } from '../game/quiz';
import { NIGHT } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { input } from '../input';
import { noonMs, peopleCharts, recordRun, today, type RunResult } from '../meta';
import { fixturePeople, fixtureSpec } from '../sim/fixtures';
import type { Choice } from '../sim/types';
import type { World } from '../sim/world';
import { flow } from './flow';

/** The reading a bare `flow.launch()` starts. */
export const DEFAULT_LESSON = 'u1.1';

export interface GameSceneData {
  /** A lesson id (docs/design.md → "The course"); default `DEFAULT_LESSON`. */
  lessonId?: string;
  /** Default: `?seed=`, else a fresh random seed, so no two readings ask alike. */
  seed?: string;
  /** Start this many questions in ("jump to moment", `?t=`). */
  startT?: number;
}

/** Seconds between the reading ending and the results overlay. */
export const OVER_DELAY = 0.4;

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
  private result: RunResult | null = null;
  private overT = 0;

  get world(): World | null {
    return this.game?.world ?? null;
  }

  /** What RESTART and RETRY relaunch: the same reading, asked afresh. */
  get relaunch(): GameSceneData {
    return { lessonId: this.data.lessonId };
  }

  enter(data?: unknown): void {
    this.data = (data ?? {}) as GameSceneData;
    // STUB (T32): until onboarding guarantees a player, a save without one reads the fixtures.
    const saved = peopleCharts();
    const people = saved.length > 0 ? saved : fixturePeople();
    const day = today();
    this.game = createGame({
      seed: this.data.seed ?? flags.seed ?? randomSeedString(),
      god: flags.god,
      // STUB (T05): `memory` comes from the save once it holds one.
      spec: lessonSpec(this.data.lessonId ?? DEFAULT_LESSON, people) ?? fixtureSpec(),
      people,
      today: day,
      sky: skyAt(noonMs(day)),
    });
    const w = this.game.world;
    GameScene.current = this;
    this.detachAudio = attachAudio(w.events);
    this.pauseWanted = false;
    this.presses.length = 0;
    this.result = null;
    w.events.on('pauseRequested', () => {
      this.pauseWanted = true;
    });
    w.events.on('runOver', () => {
      if (this.result) return;
      // Saved right away: a closed tab mustn't lose the reading.
      this.result = recordRun(w.run.score);
      this.overT = OVER_DELAY;
    });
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

  /** Opens the pause overlay now (page hidden: no tick will run until it is back). */
  pauseNow(): void {
    this.pauseWanted = false;
    if (!this.game || this.result) return;
    flow.pause(this);
  }

  onPointer(e: ScenePointer): void {
    const w = this.world;
    if (e.type !== 'down' || this.result || !w) return;
    if (hudPauseHit(e.x, e.y)) {
      this.pauseWanted = true;
      return;
    }
    const c = choiceAt(w, e.x, e.y);
    if (c) this.presses.push(c);
  }

  private bindKeys(): () => void {
    const onKey = (e: KeyboardEvent): void => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const w = this.world;
      // Only while this scene is on top: the pause menu has its own keys.
      if (!w || flow.top() !== this) return;
      const c = choiceForKey(w, e.code);
      if (c) this.presses.push(c);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }

  update(dt: number): void {
    const game = this.game;
    if (!game) return;
    // There is no input module in this app: the scene hands the sim one press a tick.
    game.world.input.choice = this.presses.shift() ?? null;
    // Dev tools put a bot on the controls by replacing this method (tools/autopilot.mjs).
    input.writeIntent(game.world.input);
    if (input.consumePause()) this.pauseWanted = true;
    game.step(dt);
    if (this.result) {
      this.pauseWanted = false;
      if (this.overT <= 0) return;
      this.overT -= dt;
      if (this.overT <= 0) flow.results({ launch: this.relaunch, result: this.result });
    } else if (this.pauseWanted) {
      this.pauseNow();
    }
  }

  render(r: Renderer, alpha: number): void {
    const game = this.game;
    if (!game) return;
    r.ctx.fillStyle = NIGHT.outline;
    r.ctx.fillRect(0, 0, r.width, r.height);
    game.render(r, alpha);
  }
}
