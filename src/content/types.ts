// CONTRACT: the shape of every text table. The tables themselves are filled by content
// tickets; code reads them only through these shapes. docs/design.md → "The tables".
import type {
  AspectId,
  BodyId,
  ElementId,
  ModeId,
  PlanetId,
  SignId,
  SynBodyId,
  Tone,
  TransitPlanetId,
} from '../astro/types';

/** The six bodies with a full reading, a `traditionOther` and a `care`. */
export const INNER_BODIES = ['sun', 'moon', 'asc', 'mercury', 'venus', 'mars'] as const;
export type InnerBodyId = (typeof INNER_BODIES)[number];

export const OUTER_BODIES = ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const;
export type OuterBodyId = (typeof OUTER_BODIES)[number];

/** The four bodies with scenario questions. */
export const SCENARIO_BODIES = ['moon', 'mercury', 'venus', 'mars'] as const;
export type ScenarioBodyId = (typeof SCENARIO_BODIES)[number];

/** Tradition, affirmation, small thing: what every reading comes down to. */
export interface Reading3 {
  tradition: string;
  affirmation: string;
  smallThing: string;
}

export interface InnerReading extends Reading3 {
  /** One line, as an option or a tooltip: "Safe when things are in order". */
  short: string;
  /** The tradition, about `{name}`. */
  traditionOther: string;
  /** Something kind the player can do for `{name}`. */
  care: string;
}

export interface OuterReading extends Reading3 {
  short: string;
}

export type InnerReadings = Readonly<Record<InnerBodyId, Readonly<Record<SignId, InnerReading>>>>;
export type OuterReadings = Readonly<Record<OuterBodyId, Readonly<Record<SignId, OuterReading>>>>;

export interface HouseText {
  affirmation: string;
  smallThing: string;
}

export interface HouseReadings {
  /** Index 0 = the 1st house. */
  houses: readonly HouseText[];
  /** "Your drive goes into": followed by the house's theme and a full stop. */
  inHouse: Readonly<Record<PlanetId, string>>;
}

export interface AspectReadings {
  /** "drive", "feelings": used as "Your {noun}". */
  noun: Readonly<Record<BodyId, string>>;
  /** Two phrasings each: "pull against each other", so "Your A and your B {phrase}." */
  phrase: Readonly<Record<AspectId, readonly string[]>>;
  /** Transit and synastry verbs: "squares", "is conjunct". */
  verb: Readonly<Record<AspectId, string>>;
  affirmation: Readonly<Record<AspectId, readonly string[]>>;
  /** Picked by the pair's second body and the aspect's tone. */
  smallThing: Readonly<Record<BodyId, Readonly<Record<Tone, string>>>>;
}

export interface Scenario {
  ask: string;
  right: string;
  why: string;
}

export interface Scenarios {
  /** About the player. */
  self: Readonly<Record<ScenarioBodyId, Readonly<Record<SignId, Scenario>>>>;
  /** About `{name}`. */
  care: Readonly<Record<ScenarioBodyId, Readonly<Record<SignId, Scenario>>>>;
  /** Tempting and unhelpful: the wrong options. */
  unhelpfulSelf: readonly string[];
  unhelpfulOther: readonly string[];
  /** The wrong options beside a synastry `move`: toward `{name}`, and naming them. */
  unhelpfulPair: readonly string[];
}

export interface SynastryReading extends Reading3 {
  /** The small thing as an option, at most two lines. */
  move: string;
  /** Replaces `smallThing` when the person is a partner. */
  smallThingPartner?: string;
}

/** Key: the two bodies in `SYNASTRY_BODIES` order, joined by `-` ("moon-mars", "sun-sun"). */
export type SynastryReadings = Readonly<Record<string, Readonly<Record<Tone, SynastryReading>>>>;

export interface DailyText {
  moon: Readonly<Record<SignId, { mood: string }>>;
  /** Index = phase 0..7. */
  phases: readonly { name: string; note: string }[];
  /** `tradition` may use `{natal}`, the natal body's noun. */
  transit: Readonly<Record<TransitPlanetId, Readonly<Record<Tone, { tradition: string }>>>>;
  quiet: readonly string[];
  retro: Readonly<Record<'mercury' | 'venus' | 'mars', string>>;
}

export type Affirmations = Readonly<Record<ElementId, readonly string[]>>;

export const SMALL_KINDS = [
  'sleep',
  'move',
  'outside',
  'tidy',
  'connect',
  'say',
  'notice',
  'rest',
] as const;
export type SmallKind = (typeof SMALL_KINDS)[number];

/** Fifteen each. A small thing's id is `<kind>.<index>`. */
export type SmallThings = Readonly<Record<SmallKind, readonly string[]>>;

export interface SkyFact {
  title: string;
  body: string;
  ask: string;
  right: string;
  wrong: readonly [string, string, string];
  why: string;
}

export interface TeachText {
  body: string;
  smallThing?: string;
}

export interface TeachCards {
  sign: Readonly<Record<SignId, TeachText>>;
  element: Readonly<Record<ElementId, TeachText>>;
  mode: Readonly<Record<ModeId, TeachText>>;
  /** The ten planets and `asc`. */
  planet: Readonly<Record<PlanetId | 'asc', TeachText>>;
  /** Four cards: houses 1–3, 4–6, 7–9, 10–12. */
  houses: readonly TeachText[];
  aspect: Readonly<Record<AspectId, TeachText>>;
}

export const VESPER_SETS = [
  'greet',
  'back1',
  'back3',
  'back7',
  'lessonStart',
  'checkpointStart',
  'right',
  'rightStreak',
  'wrong',
  'closeBook',
  'lessonEnd',
  'checkpointPass',
  'flawless',
  'kept',
  'skipped',
  'quiet',
  'cast',
  'unknownTime',
  'aboutPerson',
  'stargazing',
] as const;
export type VesperSet = (typeof VESPER_SETS)[number];
export type VesperLines = Readonly<Record<VesperSet, readonly string[]>>;

/** The key of a synastry reading for two bodies, in either order. */
export function synKey(a: SynBodyId, b: SynBodyId, order: readonly SynBodyId[]): string {
  return order.indexOf(a) <= order.indexOf(b) ? `${a}-${b}` : `${b}-${a}`;
}
