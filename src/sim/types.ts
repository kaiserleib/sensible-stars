// Core contracts. Change only additively; note changes in your ticket's "Contract changes".
import type { AspectId, Birth, BodyId, Chart, SignId } from '../astro/types';

export type EntityId = number;

/** Playfield, logical px. Origin top-left, +y down. Matches `engine/display.ts`. */
export const WORLD_W = 240;
export const WORLD_H = 400;

/** The one thing a player can do in a reading: pick an option, or go on. */
export const CHOICES = ['opt0', 'opt1', 'opt2', 'opt3', 'next'] as const;
export type Choice = (typeof CHOICES)[number];

/** One tick of player intent. Written before any system runs (GameScene, bots, tests). */
export interface Intent {
  /** The press this tick, or null. `game.step` clears it after the systems have run. */
  choice: Choice | null;
  // The scaffold's movement fields: still on the type, unused by this game.
  x: number;
  y: number;
  targetX: number | null;
  targetY: number | null;
  action: boolean;
}

/** The scaffold's pooled-entity shape. Unused by this game's sim; fx particles keep it. */
export interface Body {
  active: boolean;
  id: EntityId;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  r: number;
}

// --- People ---

export const PERSON_KINDS = ['partner', 'friend', 'family', 'colleague'] as const;
export type PersonKind = (typeof PERSON_KINDS)[number];

export const MAX_PEOPLE = 6;
export const NAME_MAX = 12;

/** A person as saved. Id 0 is the player; ids are never reused. */
export interface Person {
  id: number;
  name: string;
  kind: PersonKind;
  birth: Birth;
}

/** A person with their chart cast, as the sim and the screens see them. */
export interface PersonChart {
  id: number;
  name: string;
  kind: PersonKind;
  /** 0..5: the position in the list, which picks the person's color. */
  slot: number;
  chart: Chart;
}

// --- Memory (spaced repetition) ---

export interface ItemMem {
  /** Strength 0..5. */
  s: number;
  /** Day number it is next due. */
  due: number;
  seen: number;
  wrong: number;
}

/** Item id → what is remembered of it. A missing item is new: `{ s: 0, due: 0, seen: 0, wrong: 0 }`. */
export type Memory = Record<string, ItemMem>;

// --- Cards ---

export type CardKind = 'teach' | 'ask';

/** What the mini wheel should show for a card. */
export interface CardFocus {
  /** Person id whose chart is shown, or -1 for the bare zodiac. */
  person: number;
  /** Second person id for a synastry card, else -1. */
  other: number;
  /** Bodies to ring: of `person`, or for a synastry card [the player's body, the other's]. */
  bodies: readonly BodyId[];
  sign: SignId | null;
  aspect: AspectId | null;
}

export interface Card {
  kind: CardKind;
  /** A teach card: its group id (`g.…`). A question: the item id. */
  id: string;
  /** Items this card introduces (teach) or asks ([id]). */
  covers: readonly string[];
  /** Capitals, at most 30 characters: "YOUR MOON", "THE FIRE SIGNS". */
  title: string;
  focus: CardFocus;
  /** A sprite drawn large above the text (glyph questions, sign cards), or null. */
  sprite: string | null;
  // Teach: the three parts. `affirmation` and `smallThing` may be empty for a facts card.
  body: string;
  affirmation: string;
  smallThing: string;
  // Ask.
  ask: string;
  /** 2 to 4 options, already shuffled. */
  options: readonly string[];
  /** Index of the right option. */
  correct: number;
  /** Shown as feedback, right or wrong. */
  why: string;
}

export type CardPhase = 'idle' | 'teach' | 'ask' | 'feedback';

export interface CardState {
  phase: CardPhase;
  card: Card | null;
  /** The option picked, or -1. */
  picked: number;
  right: boolean;
  /** Seconds in this phase. */
  t: number;
}

// --- Lessons ---

export type LessonKind = 'lesson' | 'checkpoint' | 'tonight' | 'stargazing';

export interface LessonSpec {
  /** `u3.2`, `u3.cp`, `p2.1.1`, `tonight`, `stargazing`. */
  id: string;
  kind: LessonKind;
  /** 1..8 on the main path, 1..2 on a person's branch, 0 for tonight and stargazing. */
  unit: number;
  /** The branch's person id, or 0. */
  person: number;
  title: string;
  /** Teach groups, in order (empty for anything but a lesson). */
  groups: readonly string[];
  /** Items the questions are drawn from. */
  pool: readonly string[];
  /** Items from earlier units that a question may be drawn from instead. */
  review: readonly string[];
  /** How many questions; 0 = endless (stargazing). */
  questions: number;
  /** Misses that end it; 0 = none do. */
  strikes: number;
}

export interface ItemMove {
  item: string;
  from: number;
  to: number;
}

export interface Lesson {
  spec: LessonSpec;
  /** Questions asked and answered so far. */
  asked: number;
  right: number;
  misses: number;
  /** The current run of right answers, and the longest. */
  streak: number;
  bestStreak: number;
  /** Cards shown so far, teach cards included. */
  cards: number;
  /** Index of the next group to teach. */
  nextGroup: number;
  /** Groups taught and not yet asked, oldest first. */
  pending: string[];
  /** Questions of silent help left (docs/design.md → "Spaced repetition"). */
  helpLeft: number;
  /** A Checkpoint or Stargazing ended on its last miss. */
  closed: boolean;
  /** Tonight's review: items answered right once. */
  cleared: string[];
  /** Every strength change this reading, in order. */
  moved: ItemMove[];
}

export interface Bonus {
  /** `lesson`, `checkpoint`, `flawless`. */
  id: string;
  xp: number;
}

/** What a finished (or abandoned) reading hands to the save and the results screen. */
export interface LessonSummary {
  lessonId: string;
  kind: LessonKind;
  /** Ran to its end (not left from the pause menu). */
  completed: boolean;
  /** A lesson that completed, or a Checkpoint that was not closed. */
  passed: boolean;
  asked: number;
  right: number;
  misses: number;
  bestStreak: number;
  /** XP earned, bonuses included. */
  xp: number;
  bonuses: Bonus[];
  moved: ItemMove[];
}
