export type SliderKey = 'music' | 'sfx';

export interface SliderDef {
  key: SliderKey;
  label: string;
  min: number;
  max: number;
  step: number;
}

export const SLIDERS: readonly SliderDef[] = [
  { key: 'music', label: 'MUSIC', min: 0, max: 1, step: 0.2 },
  { key: 'sfx', label: 'SOUND', min: 0, max: 1, step: 0.2 },
];

export function sliderDef(id: string): SliderDef | undefined {
  return SLIDERS.find((d) => d.key === id);
}

/** Snaps to the slider's step grid and clamps; rounding keeps 0.6 + 0.2 from drifting. */
export function snapSetting(def: SliderDef, v: number): number {
  const n = Math.round((v - def.min) / def.step);
  const out = def.min + n * def.step;
  return Math.round(Math.min(def.max, Math.max(def.min, out)) * 100) / 100;
}

/**
 * One step up or down from `v`. A value between grid lines (the 0.5 default on a 0.2
 * grid) moves to the nearest line in that direction rather than jumping past it.
 */
export function stepSetting(def: SliderDef, v: number, dir: number): number {
  const pos = (v - def.min) / def.step;
  const n = dir > 0 ? Math.floor(pos + 1e-6) + 1 : Math.ceil(pos - 1e-6) - 1;
  return snapSetting(def, def.min + n * def.step);
}

/** Pips in a slider (one per step). */
export function pipTotal(def: SliderDef): number {
  return Math.round((def.max - def.min) / def.step);
}

/** Lit pips for a value; anything above the minimum lights at least one. */
export function pipCount(def: SliderDef, v: number): number {
  const n = Math.round((v - def.min) / def.step);
  return Math.min(pipTotal(def), v > def.min ? Math.max(1, n) : 0);
}

// --- The questions the pause menu and the two resets ask ---

export interface ConfirmStep {
  title: string;
  /** Says in plain words what goes and what is kept. */
  body: string;
  /** The safe answer: listed first and focused. */
  keep: string;
  go: string;
}

export type ResetKind = 'progress' | 'everything';

/** Each reset asks twice (docs/design.md → "Settings"). */
export const RESET_STEPS: Readonly<Record<ResetKind, readonly [ConfirmStep, ConfirmStep]>> = {
  progress: [
    {
      title: 'RESET PROGRESS?',
      body: "Your lessons, your XP, your streak and what you've learned go back to the start. Your people and your journal stay.",
      keep: 'KEEP MY PROGRESS',
      go: 'RESET',
    },
    {
      title: 'ARE YOU SURE?',
      body: "This can't be undone. Your progress goes. Your people and your journal stay.",
      keep: 'KEEP MY PROGRESS',
      go: 'YES, RESET PROGRESS',
    },
  ],
  everything: [
    {
      title: 'DELETE EVERYTHING?',
      body: 'This removes your people, your progress and your journal from this device, and puts the settings back as they began.',
      keep: 'KEEP EVERYTHING',
      go: 'DELETE',
    },
    {
      title: 'ARE YOU SURE?',
      body: "This can't be undone. Your people, your progress and your journal are all deleted, and the app starts again from the beginning.",
      keep: 'KEEP EVERYTHING',
      go: 'YES, DELETE EVERYTHING',
    },
  ],
};

/** The line shown in the settings window for a moment after a reset. */
export const RESET_DONE = 'Progress reset. Your people and your journal are still here.';

/** LEAVE in the pause menu asks once. */
export const LEAVE_CONFIRM: ConfirmStep = {
  title: 'LEAVE THIS READING?',
  body: "What you've learned so far is kept.",
  keep: 'STAY',
  go: 'LEAVE',
};
