// CONTRACT: the shapes of the chart calculator. Change only additively.
// Longitudes are tropical ecliptic degrees, 0 <= lon < 360, 0 = 0° Aries.

export const SIGNS = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
] as const;
export type SignId = (typeof SIGNS)[number];

export const PLANETS = [
  'sun',
  'moon',
  'mercury',
  'venus',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'pluto',
] as const;
export type PlanetId = (typeof PLANETS)[number];

export const POINTS = ['asc', 'mc', 'node'] as const;
export type PointId = (typeof POINTS)[number];

/** Every body a chart places, planets first. */
export const BODIES = [...PLANETS, ...POINTS] as const;
export type BodyId = PlanetId | PointId;

export const ASPECTS = ['conjunction', 'sextile', 'square', 'trine', 'opposition'] as const;
export type AspectId = (typeof ASPECTS)[number];

export const ELEMENTS = ['fire', 'earth', 'air', 'water'] as const;
export type ElementId = (typeof ELEMENTS)[number];

export const MODES = ['cardinal', 'fixed', 'mutable'] as const;
export type ModeId = (typeof MODES)[number];

export type Tone = 'easy' | 'hard';

/** The bodies synastry and transits look at (docs/design.md → "Synastry"). */
export const SYNASTRY_BODIES = [
  'sun',
  'moon',
  'mercury',
  'venus',
  'mars',
  'jupiter',
  'saturn',
  'asc',
] as const;
export type SynBodyId = (typeof SYNASTRY_BODIES)[number];

export const TRANSIT_PLANETS = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'] as const;
export type TransitPlanetId = (typeof TRANSIT_PLANETS)[number];

export const TRANSIT_NATAL = ['sun', 'moon', 'mercury', 'venus', 'mars', 'asc'] as const;

export interface Place {
  /** As shown: "Helena, MT" or "46.59, -112.04". */
  name: string;
  /** Degrees, + north. */
  lat: number;
  /** Degrees, + east. */
  lon: number;
  /** IANA zone, or null when `offsetMin` is the fixed UTC offset. */
  tz: string | null;
  /** Minutes east of UTC; used only when `tz` is null. */
  offsetMin: number;
}

export interface Birth {
  year: number;
  /** 1..12 */
  month: number;
  /** 1..31 */
  day: number;
  /** Minutes after local midnight, or null when the birth time is unknown. */
  minute: number | null;
  place: Place;
}

export interface Placement {
  body: BodyId;
  lon: number;
  sign: SignId;
  /** 0 <= degree < 30 within the sign. */
  degree: number;
  /** Whole-sign house 1..12, or 0 when the birth time is unknown. */
  house: number;
  retro: boolean;
  /** False when this placement can't be trusted without a birth time (then it is left out of lessons). */
  known: boolean;
}

export interface Aspect {
  a: BodyId;
  b: BodyId;
  kind: AspectId;
  /** Degrees from exact, >= 0. */
  orb: number;
  tone: Tone;
}

export interface Chart {
  /** The instant the chart is cast for, ms since the Unix epoch. */
  utcMs: number;
  timeKnown: boolean;
  placements: Readonly<Record<BodyId, Placement>>;
  /** Natal aspects, tightest first. */
  aspects: readonly Aspect[];
  /** How many of the ten planets are in each element and mode. */
  elements: Readonly<Record<ElementId, number>>;
  modes: Readonly<Record<ModeId, number>>;
  dominant: ElementId;
  /** The planet ruling the rising sign; null without a birth time. */
  ruler: PlanetId | null;
}

/** An aspect between two charts: `a` is a body of the first chart, `b` of the second. */
export interface SynAspect extends Aspect {
  weight: number;
}

export interface Sky {
  utcMs: number;
  /** The ten planets; `house` is 0. */
  placements: Readonly<Record<PlanetId, Placement>>;
  /** 0 new, 1 waxing crescent, 2 first quarter, 3 waxing gibbous, 4 full, 5 waning gibbous, 6 last quarter, 7 waning crescent. */
  phase: number;
  /** Sun–Moon elongation, 0..360. */
  elongation: number;
}

/** A sky planet aspecting a natal body. */
export interface Transit {
  planet: TransitPlanetId;
  natal: BodyId;
  kind: AspectId;
  orb: number;
  tone: Tone;
  weight: number;
}
