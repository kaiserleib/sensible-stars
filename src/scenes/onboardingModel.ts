// Onboarding and the cast, without a canvas: Vesper's two pages and how they type in, the
// cast's timeline (when each planet lands, when a tap counts), and the steps that follow.
import { BODIES, type BodyId, type Chart } from '../astro/types';
import { VESPER } from '../content/vesper';
import { fill } from '../gfx/wrap';

// --- Vesper's two pages ---

/** Each page is up to three bubbles of up to three lines (at the width Vesper's lines are measured at). */
export const ONBOARDING_PAGES: readonly (readonly string[])[] = [
  [
    'Good evening. I am Vesper. I read birth charts, and I would like to read yours.',
    'The sky part is real astronomy. The meanings are old tradition, and I will say which is which.',
    'My advice is the plain kind that is good for anyone. Rest. Water. One kind word.',
  ],
  [
    'To draw your chart I need three things: the day, the hour and the place you were born.',
    'If you do not know the hour, say so. Most of the chart does not need it.',
    'All of it stays on this device. I do not send it anywhere.',
  ],
];

/** Seconds between one bubble finishing and the next starting to type. */
export const BUBBLE_PAUSE = 0.35;
/** A page ignores taps for this long, so the tap that opened it cannot also close it. */
export const PAGE_LOCK = 0.25;

/** Where onboarding starts: a player saved before the app was closed goes straight to the cast. */
export function entryStep(hasPlayer: boolean): 'pages' | 'cast' {
  return hasPlayer ? 'cast' : 'pages';
}

/** When bubble `i` of a page starts typing, given every bubble's length in characters. */
export function bubbleStart(chars: readonly number[], i: number, rate: number): number {
  let t = 0;
  for (let k = 0; k < i && k < chars.length; k++) t += (chars[k] as number) / rate + BUBBLE_PAUSE;
  return t;
}

/** Seconds a whole page takes to type in. */
export function pageTime(chars: readonly number[], rate: number): number {
  const n = chars.length;
  return n === 0 ? 0 : bubbleStart(chars, n - 1, rate) + (chars[n - 1] as number) / rate;
}

export interface PagesState {
  page: number;
  /** Seconds on this page. */
  t: number;
}

export type PagesTap = 'ignored' | 'filled' | 'turned' | 'form';

/**
 * A tap on a page: the first finishes the typing, the next turns the page, and after the
 * last page comes the birth form. `typeTime` is `pageTime` of the page on screen.
 */
export function pagesTap(
  s: PagesState,
  typeTime: number,
  pages = ONBOARDING_PAGES.length,
): PagesTap {
  if (s.t < PAGE_LOCK) return 'ignored';
  if (s.t < typeTime) {
    s.t = typeTime;
    return 'filled';
  }
  if (s.page >= pages - 1) return 'form';
  s.page++;
  s.t = 0;
  return 'turned';
}

/** BACK on a page: to the page before, already typed in. False on the first page. */
export function pagesBack(s: PagesState): boolean {
  if (s.page <= 0) return false;
  s.page--;
  s.t = Infinity;
  return true;
}

// --- The cast ---

export const CAST = {
  /** The rings sweep in for this long (`sfx cast` is as long). */
  rings: 2.4,
  /** Then a planet lands every this many seconds. */
  perPlanet: 0.15,
  /** After a step arrives, taps are ignored this long, so a double tap skips nothing. */
  lock: 0.4,
  /** A card rises this far, over this long (under the 120 px/s limit). */
  cardRise: 24,
  cardTime: 0.3,
} as const;

/** Vesper's row between the wheel and the card, and the strip under a card's words. */
export const CAST_ROW_H = 40;
export const CAST_STRIP_H = 10;

export interface CastLayout {
  radius: number;
  /** The wheel's centre. */
  cy: number;
  /** Top of Vesper's row. */
  rowY: number;
  /** Top of the card, and how tall a card (strip included) the screen has room for. */
  cardY: number;
  cardRoom: number;
}

/** The tallest card the big three can make, strip included (a test holds every sign under it). */
export const CAST_CARD_MAX = 166;

/**
 * Where things sit on a screen `h` tall (400..520): the wheel as large as leaves the
 * tallest card room, and on a taller screen the whole block a third of the way down the spare.
 */
export function castLayout(h: number, out: CastLayout): CastLayout {
  out.radius = Math.max(88, Math.min(100, Math.floor((h - 224) / 2)));
  const used = 8 + out.radius * 2 + 2 + CAST_ROW_H + 2 + CAST_CARD_MAX + 4;
  const top = 8 + Math.max(0, Math.floor((h - used) / 3));
  out.cy = top + out.radius;
  out.rowY = out.cy + out.radius + 2;
  out.cardY = out.rowY + CAST_ROW_H + 2;
  out.cardRoom = h - 4 - out.cardY;
  return out;
}

/**
 * `sfx drop` pitches, one per planet: G major pentatonic from G4, where `cast` ends, to
 * B6. `drop` is C5 at pitch 1, so these are semitones from C5.
 */
const DROP_SEMITONES: readonly number[] = [-5, -3, -1, 2, 4, 7, 9, 11, 14, 16, 19, 21, 23];
export const DROP_PITCHES: readonly number[] = DROP_SEMITONES.map((s) => 2 ** (s / 12));

/** The pitch of the `k`th planet to land (0-based). */
export function dropPitch(k: number): number {
  const i = Math.max(0, Math.min(DROP_PITCHES.length - 1, k));
  return DROP_PITCHES[i] as number;
}

/** The bodies the cast brings in, in the order they land: the known ones, in `BODIES` order. */
export function castBodies(chart: Chart): BodyId[] {
  return BODIES.filter((b) => chart.placements[b].known);
}

/** When the `k`th of the bodies lands (0-based), seconds from the start of the cast. */
export function landTime(k: number): number {
  return CAST.rings + (k + 1) * CAST.perPlanet;
}

/** How many of `bodies` planets have landed `t` seconds in. */
export function landedAt(t: number, bodies: number): number {
  if (t < CAST.rings) return 0;
  return Math.max(0, Math.min(bodies, Math.floor((t - CAST.rings) / CAST.perPlanet + 1e-6)));
}

/** The whole animation: the rings, then every planet. */
export function castDuration(bodies: number): number {
  return CAST.rings + bodies * CAST.perPlanet;
}

/**
 * The wheel's `progress` at `t` (src/ui/wheel.ts counts planets out of all thirteen, so a
 * chart with fewer known bodies is finished, and jumps to 1, when its last one lands).
 */
export function castProgress(t: number, bodies: number): number {
  if (t >= castDuration(bodies)) return 1;
  if (t <= 0) return 0;
  if (t < CAST.rings) return t / (CAST.rings * 2);
  return 0.5 + (t - CAST.rings) / (BODIES.length * CAST.perPlanet) / 2;
}

/**
 * `cast`: the animation. `ready`: the finished wheel, until a tap. `sun`, `moon`, `rising`:
 * one card each. `noTime`: what a birth time would add. `outro`: the last line and the
 * button on to today's reading (item `begin`).
 * `done`: the short cast's CONTINUE.
 */
export type CastStep = 'cast' | 'ready' | 'sun' | 'moon' | 'rising' | 'noTime' | 'outro' | 'done';

const CARD_BODY: Partial<Record<CastStep, BodyId>> = { sun: 'sun', moon: 'moon', rising: 'asc' };

/** The body a step's card is about, or null. */
export function stepBody(step: CastStep): BodyId | null {
  return CARD_BODY[step] ?? null;
}

/**
 * The steps for a chart. The full walk names the big three, leaving out any the chart does
 * not know, and a chart without a birth time gets one card saying what the time would add.
 * The short cast (someone added from People) is the animation and CONTINUE.
 */
export function castSteps(chart: Chart, full: boolean): CastStep[] {
  if (!full) return ['cast', 'done'];
  const steps: CastStep[] = ['cast', 'ready'];
  if (chart.placements.sun.known) steps.push('sun');
  if (chart.placements.moon.known) steps.push('moon');
  if (chart.placements.asc.known) steps.push('rising');
  if (!chart.timeKnown) steps.push('noTime');
  steps.push('outro');
  return steps;
}

export interface CastState {
  steps: readonly CastStep[];
  index: number;
  /** Seconds in the current step. */
  t: number;
  /** How many bodies the cast brings in. */
  bodies: number;
  /** How many have landed and been heard. */
  landed: number;
}

export function createCast(chart: Chart, full: boolean): CastState {
  return {
    steps: castSteps(chart, full),
    index: 0,
    t: 0,
    bodies: castBodies(chart).length,
    landed: 0,
  };
}

export function currentStep(s: CastState): CastStep {
  return s.steps[s.index] as CastStep;
}

function next(s: CastState): void {
  if (s.index < s.steps.length - 1) {
    s.index++;
    s.t = 0;
  }
}

/**
 * Moves the clock on. Returns how many planets landed in this tick (each is one `sfx
 * drop`); the animation hands over to the next step by itself when the last one is down.
 */
export function castAdvance(s: CastState, dt: number): number {
  s.t += dt;
  if (currentStep(s) !== 'cast') return 0;
  const now = landedAt(s.t, s.bodies);
  const fresh = now - s.landed;
  s.landed = now;
  if (s.t >= castDuration(s.bodies)) next(s);
  return fresh;
}

/** A step that ends with a button (BEGIN, CONTINUE) and not with a tap anywhere. */
export function hasButton(step: CastStep): boolean {
  return step === 'outro' || step === 'done';
}

/** True once the step on screen takes a tap (or its button). The animation always does. */
export function acceptsTap(s: CastState): boolean {
  return currentStep(s) === 'cast' || s.t >= CAST.lock;
}

export type CastTap = 'ignored' | 'skipped' | 'advanced';

/**
 * A tap anywhere. During the animation it jumps to the finished wheel; on a card it goes to
 * the next one once the lock has passed; on a step with a button it does nothing.
 */
export function castTap(s: CastState): CastTap {
  const step = currentStep(s);
  if (step === 'cast') {
    s.landed = s.bodies;
    next(s);
    return 'skipped';
  }
  if (hasButton(step) || !acceptsTap(s)) return 'ignored';
  next(s);
  return 'advanced';
}

/** The button of the last step: true when it counts (the caller then leaves). */
export function castFinish(s: CastState): boolean {
  return hasButton(currentStep(s)) && acceptsTap(s);
}

/** Which of the big-three cards this is and how many there are: "2 OF 3". Empty off a card. */
export function stepCount(s: CastState): string {
  const cards = s.steps.filter((x) => stepBody(x) !== null || x === 'noTime');
  const i = cards.indexOf(currentStep(s));
  return i < 0 ? '' : `${i + 1} OF ${cards.length}`;
}

// --- What Vesper says while it happens ---

export const OUTRO_LINE = "That's the start of it. Now, what the sky is doing for you today.";
/** The cast's last button, at the end of the player's own: on to the first run's reading. */
export const BEGIN_LABEL = "TODAY'S READING";

/** The noTime card. */
export const NO_TIME_TITLE = 'WITH A BIRTH TIME';
export const NO_TIME_BODY =
  'The hour sets your rising sign, the twelve houses and the Midheaven. Everything else here is already yours to read.';
export const NO_TIME_MOON =
  'The Moon changed sign on the day you were born, so it is waiting for the hour as well.';
export const NO_TIME_LATER =
  'If the time turns up, open PEOPLE, choose your name and EDIT. I will cast the chart again.';

/** The noTime card's body for a chart: the Moon's sentence only when the Moon is unknown. */
export function noTimeBody(chart: Chart): string {
  return chart.placements.moon.known ? NO_TIME_BODY : `${NO_TIME_BODY} ${NO_TIME_MOON}`;
}

export type CastMood = 'calm' | 'pleased' | 'thinking';

export interface CastLine {
  /** Empty when she says nothing. */
  text: string;
  mood: CastMood;
}

const C = VESPER.cast;
const QUIET = '';

/**
 * Her line for a moment of the cast. `self` is the player's own chart: the `cast` lines
 * all say "you", so someone else's cast uses only the one that does not, and ends on an
 * `aboutPerson` line.
 */
export function castLine(step: CastStep, t: number, self: boolean, name: string): CastLine {
  switch (step) {
    case 'cast':
      if (t < CAST.rings) return { text: self ? (C[2] as string) : QUIET, mood: 'thinking' };
      return { text: C[3] as string, mood: 'thinking' };
    case 'ready':
      return { text: C[6] as string, mood: 'pleased' };
    case 'sun':
      return { text: C[5] as string, mood: 'calm' };
    case 'noTime':
      return { text: VESPER.unknownTime[0] as string, mood: 'calm' };
    case 'outro':
      return { text: OUTRO_LINE, mood: 'pleased' };
    case 'done':
      return { text: fill(VESPER.aboutPerson[0] as string, { name }), mood: 'pleased' };
    default:
      return { text: QUIET, mood: 'calm' };
  }
}
