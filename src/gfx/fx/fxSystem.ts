import type { GameEvents } from '../../engine/events';
import { createRng, type Rng } from '../../engine/rng';
import { platform, type HapticKind } from '../../platform';
import { WORLD_W } from '../../sim/types';
import type { DrawLayer, System, World } from '../../sim/world';
import type { Renderer } from '../renderer';
import { PK, ParticlePool, type RampId } from './particles';
import { Toasts } from './toasts';

export const FX_Z = 70;
/** Above the playfield, below the HUD (100). */
export const FX_OVERLAY_Z = 95;

let hapticsEnabled = true;

/** The settings screen flips this; on by default. */
export function setHapticsEnabled(on: boolean): void {
  hapticsEnabled = on;
}

export function hapticsAreEnabled(): boolean {
  return hapticsEnabled;
}

export interface FxOptions {
  /** Default: `platform.haptics.impact`, when haptics are enabled. */
  haptic?: (kind: HapticKind) => void;
}

function defaultHaptic(kind: HapticKind): void {
  if (hapticsEnabled) platform.haptics.impact(kind);
}

/**
 * The generic effects: a particle pool, toasts and haptics. Never writes world state and
 * never touches `world.rng`: it has its own rng, so having fx attached can't change the sim.
 *
 * This app has no shake, no hitstop and no flashing (docs/art-direction.md → Rules), so
 * the scaffold's reactions to `shake`, `hitstop` and `scoreChanged` are gone: nothing here
 * listens to them. The reading's own effects are in src/game/juice.
 */
export class Fx {
  readonly particles = new ParticlePool();
  readonly toasts = new Toasts();

  private rng: Rng = createRng('fx');
  private offs: (() => void)[] = [];
  private tick = 0;
  private readonly haptic: (kind: HapticKind) => void;

  constructor(opts: FxOptions = {}) {
    this.haptic = opts.haptic ?? defaultHaptic;
  }

  /** Subscribes to `w.events` and resets all effects. Returns an unsubscribe. */
  attach(w: World): () => void {
    this.detach();
    // Seeded from the run so replays look the same, but a separate stream from world.rng.
    this.rng = createRng(`${w.run.seed}#fx`);
    this.clear();
    const ev = w.events;
    this.offs = [ev.on('haptic', this.onHaptic), ev.on('toast', this.onToast)];
    return () => this.detach();
  }

  detach(): void {
    for (const off of this.offs) off();
    this.offs = [];
  }

  clear(): void {
    this.particles.clear();
    this.toasts.clear();
  }

  update(dt: number): void {
    this.tick++;
    this.particles.update(dt);
    this.toasts.update(dt);
  }

  /** Playfield effects. */
  draw(r: Renderer, alpha = 1): void {
    // Seconds behind the latest tick this frame shows (0 at alpha 1).
    this.particles.draw(r, this.tick, (1 - alpha) / 60);
  }

  /** Banners: over everything but the HUD. */
  drawOverlay(r: Renderer): void {
    this.toasts.draw(r, WORLD_W);
  }

  /** An expanding outline circle. */
  ring(x: number, y: number, ramp: RampId, r0: number, grow: number, ttl = 0.22): void {
    this.particles.spawn(PK.ring, x, y, 0, 0, ttl, ramp, r0, 0, 1, grow);
  }

  /** `n` sparks fanned ±`spread` rad around direction `dir`. */
  sparks(
    n: number,
    x: number,
    y: number,
    dir: number,
    spread: number,
    ramp: RampId,
    speed = 90,
  ): void {
    const rng = this.rng;
    for (let i = 0; i < n; i++) {
      const a = dir + rng.range(-spread, spread);
      const s = speed * rng.range(0.6, 1.4);
      this.particles.spawn(
        PK.spark,
        x,
        y,
        Math.cos(a) * s,
        Math.sin(a) * s,
        rng.range(0.12, 0.24),
        ramp,
        1,
        120,
        0.05,
      );
    }
  }

  /** `n` square shards thrown outward and pulled down by gravity. */
  shards(n: number, x: number, y: number, ramp: RampId, gravity = 420): void {
    const rng = this.rng;
    for (let i = 0; i < n; i++) {
      this.particles.spawn(
        PK.shard,
        x + rng.range(-3, 3),
        y + rng.range(-3, 3),
        rng.range(-70, 70),
        rng.range(-110, -20),
        rng.range(0.3, 0.5),
        ramp,
        rng.int(2, 3),
        gravity,
      );
    }
  }

  // Listeners copy what they need off the payload and never keep it.

  private readonly onHaptic = (p: GameEvents['haptic']): void => this.haptic(p.kind);
  private readonly onToast = (p: GameEvents['toast']): void => this.toasts.push(p.text);
}

// One Fx per world: the module is a singleton, but tests and scenes make many worlds.
const instances = new WeakMap<World, Fx>();

/** The Fx attached to a world by `fxModule.init`, if any. */
export function fxFor(w: World): Fx | undefined {
  return instances.get(w);
}

export function initFx(w: World): void {
  const fx = new Fx();
  fx.attach(w);
  instances.set(w, fx);
}

export const fxSystem: System = {
  name: 'fx',
  update(w, dt) {
    instances.get(w)?.update(dt);
  },
};

export const fxLayers: readonly DrawLayer[] = [
  {
    name: 'fx',
    z: FX_Z,
    draw(w, r, alpha) {
      instances.get(w)?.draw(r, alpha);
    },
  },
  {
    name: 'fxOverlay',
    z: FX_OVERLAY_Z,
    draw(w, r) {
      instances.get(w)?.drawOverlay(r);
    },
  },
];
