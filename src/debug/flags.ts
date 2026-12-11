export type DebugSaveId = 'fresh' | 'mid' | 'all';

export const DEBUG_SCENES = [
  'chart',
  'people',
  'pair',
  'tonight',
  'course',
  'stats',
  'about',
  'onboarding',
  'form',
  'journal',
  'page',
  'cast',
  'firstrun',
] as const;
export type DebugSceneId = (typeof DEBUG_SCENES)[number];

export interface DebugFlags {
  /** FPS, tick time, entity counts, hitboxes. */
  readonly debug: boolean;
  /** `window.__perf` without the overlay or hitboxes, so measuring doesn't add drawing. */
  readonly perf: boolean;
  /** Misses don't count. */
  readonly god: boolean;
  /** Boot straight into a reading. */
  readonly sandbox: boolean;
  readonly seed: string | null;
  /**
   * "Jump to moment": start the reading this many questions in (answered right). Store
   * screenshots and ad capture depend on it; `?lesson=` picks the reading.
   */
  readonly t: number | null;
  /** Boot straight into this reading (`u1.1`, `u3.cp`, `p1.1.2`), with the `?save=all` save. */
  readonly lesson: string | null;
  /** Boot straight to this screen. */
  readonly scene: DebugSceneId | null;
  /** Today's day number, instead of the clock's (streaks, due dates, the daily sky). */
  readonly day: number | null;
  /** Force the logical buffer height (400..520), for HUD screenshots. */
  readonly h: number | null;
  /** Boot with a crafted in-memory save; the stored one is untouched. */
  readonly save: DebugSaveId | null;
  /** Start with audio muted, for automated/browser checks. */
  readonly mute: boolean;
}

function num(v: string | null): number | null {
  if (v === null || v.trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Cheat flags work only in dev builds; `?seed=` is allowed everywhere so runs can be shared. */
export function parseFlags(search: string, dev: boolean): DebugFlags {
  const q = new URLSearchParams(search);
  const seed = q.get('seed');
  const save = q.get('save');
  const scene = q.get('scene') as DebugSceneId | null;
  const day = num(q.get('day'));
  return Object.freeze({
    debug: dev && q.has('debug'),
    perf: dev && (q.has('perf') || q.has('debug')),
    god: dev && q.has('god'),
    sandbox: dev && q.has('sandbox'),
    seed: seed ? seed : null,
    t: dev ? num(q.get('t')) : null,
    lesson: dev ? q.get('lesson') || null : null,
    scene: dev && scene !== null && DEBUG_SCENES.includes(scene) ? scene : null,
    day: dev && day !== null ? Math.floor(day) : null,
    h: dev ? num(q.get('h')) : null,
    save: dev && (save === 'fresh' || save === 'mid' || save === 'all') ? save : null,
    mute: dev && q.has('mute'),
  });
}

export const flags: DebugFlags = parseFlags(
  typeof location === 'undefined' ? '' : location.search,
  import.meta.env.DEV,
);
