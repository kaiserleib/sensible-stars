// The facts of the zodiac (docs/design.md → "Zodiac facts"). Everything here is asked in
// lessons, so every string is also an option: keep each within `LIMITS.short`.
import type { AspectId, BodyId, ElementId, ModeId, PlanetId, SignId } from '../astro/types';

export interface SignFacts {
  name: string;
  element: ElementId;
  mode: ModeId;
  ruler: PlanetId;
  /** "Mar 21 - Apr 19" */
  season: string;
  opposite: SignId;
  glyph: string;
}

export const SIGN_FACTS: Readonly<Record<SignId, SignFacts>> = {
  aries: {
    name: 'Aries',
    element: 'fire',
    mode: 'cardinal',
    ruler: 'mars',
    season: 'Mar 21 - Apr 19',
    opposite: 'libra',
    glyph: 'gl_aries',
  },
  taurus: {
    name: 'Taurus',
    element: 'earth',
    mode: 'fixed',
    ruler: 'venus',
    season: 'Apr 20 - May 20',
    opposite: 'scorpio',
    glyph: 'gl_taurus',
  },
  gemini: {
    name: 'Gemini',
    element: 'air',
    mode: 'mutable',
    ruler: 'mercury',
    season: 'May 21 - Jun 20',
    opposite: 'sagittarius',
    glyph: 'gl_gemini',
  },
  cancer: {
    name: 'Cancer',
    element: 'water',
    mode: 'cardinal',
    ruler: 'moon',
    season: 'Jun 21 - Jul 22',
    opposite: 'capricorn',
    glyph: 'gl_cancer',
  },
  leo: {
    name: 'Leo',
    element: 'fire',
    mode: 'fixed',
    ruler: 'sun',
    season: 'Jul 23 - Aug 22',
    opposite: 'aquarius',
    glyph: 'gl_leo',
  },
  virgo: {
    name: 'Virgo',
    element: 'earth',
    mode: 'mutable',
    ruler: 'mercury',
    season: 'Aug 23 - Sep 22',
    opposite: 'pisces',
    glyph: 'gl_virgo',
  },
  libra: {
    name: 'Libra',
    element: 'air',
    mode: 'cardinal',
    ruler: 'venus',
    season: 'Sep 23 - Oct 22',
    opposite: 'aries',
    glyph: 'gl_libra',
  },
  scorpio: {
    name: 'Scorpio',
    element: 'water',
    mode: 'fixed',
    ruler: 'pluto',
    season: 'Oct 23 - Nov 21',
    opposite: 'taurus',
    glyph: 'gl_scorpio',
  },
  sagittarius: {
    name: 'Sagittarius',
    element: 'fire',
    mode: 'mutable',
    ruler: 'jupiter',
    season: 'Nov 22 - Dec 21',
    opposite: 'gemini',
    glyph: 'gl_sagittarius',
  },
  capricorn: {
    name: 'Capricorn',
    element: 'earth',
    mode: 'cardinal',
    ruler: 'saturn',
    season: 'Dec 22 - Jan 19',
    opposite: 'cancer',
    glyph: 'gl_capricorn',
  },
  aquarius: {
    name: 'Aquarius',
    element: 'air',
    mode: 'fixed',
    ruler: 'uranus',
    season: 'Jan 20 - Feb 18',
    opposite: 'leo',
    glyph: 'gl_aquarius',
  },
  pisces: {
    name: 'Pisces',
    element: 'water',
    mode: 'mutable',
    ruler: 'neptune',
    season: 'Feb 19 - Mar 20',
    opposite: 'virgo',
    glyph: 'gl_pisces',
  },
};

export interface BodyFacts {
  /** "Moon", "Rising sign", "Midheaven", "North node". */
  name: string;
  /** As an option after "… stands for": "what you need to feel safe". */
  stands: string;
  glyph: string;
}

export const BODY_FACTS: Readonly<Record<BodyId, BodyFacts>> = {
  sun: { name: 'Sun', stands: 'who you are at the centre', glyph: 'gp_sun' },
  moon: { name: 'Moon', stands: 'what you need to feel safe', glyph: 'gp_moon' },
  mercury: { name: 'Mercury', stands: 'how you think and talk', glyph: 'gp_mercury' },
  venus: { name: 'Venus', stands: 'how you love and what you enjoy', glyph: 'gp_venus' },
  mars: { name: 'Mars', stands: 'how you act and argue', glyph: 'gp_mars' },
  jupiter: { name: 'Jupiter', stands: 'where you grow', glyph: 'gp_jupiter' },
  saturn: { name: 'Saturn', stands: 'where you build discipline', glyph: 'gp_saturn' },
  uranus: { name: 'Uranus', stands: 'where you break the mould', glyph: 'gp_uranus' },
  neptune: { name: 'Neptune', stands: 'where you dream', glyph: 'gp_neptune' },
  pluto: { name: 'Pluto', stands: 'where you change deeply', glyph: 'gp_pluto' },
  asc: { name: 'Rising sign', stands: 'how you meet the world', glyph: 'gp_asc' },
  mc: { name: 'Midheaven', stands: 'what you are known for', glyph: 'gp_mc' },
  node: { name: 'North node', stands: 'what you are growing toward', glyph: 'gp_node' },
};

/** Index 0 = the 1st house. */
export const HOUSE_THEMES: readonly string[] = [
  'self and first impressions',
  'money and what you value',
  'talk, siblings, short trips',
  'home and family',
  'play, romance, making things',
  'work, health, daily routine',
  'partners and close one-to-ones',
  'shared resources and trust',
  'travel, study, beliefs',
  'career and reputation',
  'friends and groups',
  'rest, solitude, the unseen',
];

export const ORDINALS: readonly string[] = [
  '1st',
  '2nd',
  '3rd',
  '4th',
  '5th',
  '6th',
  '7th',
  '8th',
  '9th',
  '10th',
  '11th',
  '12th',
];

export interface AspectFacts {
  name: string;
  angle: number;
  /** As an option after "… feels like": "friction". */
  feel: string;
  glyph: string;
}

export const ASPECT_FACTS: Readonly<Record<AspectId, AspectFacts>> = {
  conjunction: { name: 'Conjunction', angle: 0, feel: 'merged', glyph: 'ga_conjunction' },
  sextile: { name: 'Sextile', angle: 60, feel: 'helpful', glyph: 'ga_sextile' },
  square: { name: 'Square', angle: 90, feel: 'friction', glyph: 'ga_square' },
  trine: { name: 'Trine', angle: 120, feel: 'flowing', glyph: 'ga_trine' },
  opposition: { name: 'Opposition', angle: 180, feel: 'a tug of war', glyph: 'ga_opposition' },
};

export const ELEMENT_NAMES: Readonly<Record<ElementId, string>> = {
  fire: 'Fire',
  earth: 'Earth',
  air: 'Air',
  water: 'Water',
};

export const MODE_NAMES: Readonly<Record<ModeId, string>> = {
  cardinal: 'Cardinal',
  fixed: 'Fixed',
  mutable: 'Mutable',
};

/** Orbs and weights (docs/design.md → "The chart calculator"). */
export const ORBS = {
  natal: { conjunction: 8, opposition: 8, trine: 7, square: 7, sextile: 5 },
  /** Added to a natal orb when the Sun or Moon is one of the pair. */
  luminaryBonus: 2,
  synastry: { conjunction: 6, opposition: 6, trine: 5, square: 5, sextile: 3 },
  /** Added once to every synastry orb when a pair has fewer than `synastryMin` aspects. */
  synastryWiden: 2,
  synastryMin: 3,
  synastryTop: 5,
  transit: 3,
} as const;

export const SYNASTRY_WEIGHT: Readonly<Record<string, number>> = {
  sun: 1,
  moon: 1,
  venus: 0.9,
  mars: 0.9,
  mercury: 0.8,
  asc: 0.8,
  saturn: 0.7,
  jupiter: 0.6,
};

export const TRANSIT_WEIGHT: Readonly<Record<string, number>> = {
  sun: 1,
  mars: 0.9,
  venus: 0.8,
  mercury: 0.7,
  jupiter: 0.6,
  saturn: 0.6,
};

export const BIRTH_YEAR_MIN = 1900;
export const BIRTH_YEAR_MAX = 2100;
