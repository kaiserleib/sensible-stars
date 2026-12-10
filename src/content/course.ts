// The course as data (docs/design.md → "The course"). Which items and groups a lesson
// holds depends on the player's chart, so this table names them by pattern and
// `game/quiz` resolves them (`lessonSpec`).
//
// Patterns, resolved against the people in the world:
//   an exact group or item id                    'g.element.fire', 'z.sky.3'
//   a trailing `*`                               'z.house.*', 'c.0.house.*'
//   `{P}` is the branch's person id              'g.c.{P}.sun'
//   'g.c.0.houses'  → one `g.c.0.house.<n>` per house the player has planets in (≤ 6, fullest first)
//   'g.c.0.aspects' → one `g.c.0.aspect.<a>-<b>` per item `c.0.aspect.*`
//   'g.s.{P}.<i>'   → the group of the pair's i-th synastry aspect (1-based), if there is one
// A group or item that does not exist for this chart (no birth time) is dropped.

export interface UnitDef {
  title: string;
  /** The constellation's name and sprite. */
  constellation: string;
  sprite: string;
  /** Teach groups for each lesson, in order. */
  lessons: readonly (readonly string[])[];
  /** Item patterns the unit's questions are drawn from. */
  pool: readonly string[];
}

export const UNITS: readonly UnitDef[] = [
  {
    title: 'Your big three',
    constellation: 'The Lamp',
    sprite: 'con_u1',
    lessons: [
      ['g.planet.sun', 'g.c.0.sun', 'g.planet.moon', 'g.c.0.moon'],
      ['g.planet.asc', 'g.c.0.asc', 'g.c.0.element'],
    ],
    pool: [
      'z.planet.sun',
      'z.pglyph.sun',
      'z.planet.moon',
      'z.pglyph.moon',
      'z.planet.asc',
      'c.0.sign.sun',
      'c.0.means.sun',
      'c.0.sign.moon',
      'c.0.means.moon',
      'c.0.do.moon',
      'c.0.sign.asc',
      'c.0.means.asc',
      'c.0.element',
    ],
  },
  {
    title: 'Fire, earth, air, water',
    constellation: 'The Hearth',
    sprite: 'con_u2',
    lessons: [
      ['g.element.fire', 'g.element.earth', 'g.element.air', 'g.element.water'],
      ['g.mode.cardinal', 'g.mode.fixed', 'g.mode.mutable'],
    ],
    pool: ['z.element.*', 'z.mode.*'],
  },
  {
    title: 'Rulers and seasons',
    constellation: 'The Calendar',
    sprite: 'con_u3',
    // A season a lesson, three signs each: a sign card teaches four facts, and four signs
    // a lesson left close to half the unit never asked before its Checkpoint (T34's Notes).
    lessons: [
      ['g.sign.aries', 'g.sign.taurus', 'g.sign.gemini'],
      ['g.sign.cancer', 'g.sign.leo', 'g.sign.virgo'],
      ['g.sign.libra', 'g.sign.scorpio', 'g.sign.sagittarius'],
      ['g.sign.capricorn', 'g.sign.aquarius', 'g.sign.pisces'],
    ],
    pool: ['z.glyph.*', 'z.season.*', 'z.ruler.*', 'z.opposite.*'],
  },
  {
    title: 'How you talk, love and push',
    constellation: 'The Letter',
    sprite: 'con_u4',
    lessons: [
      ['g.planet.mercury', 'g.c.0.mercury', 'g.planet.venus', 'g.c.0.venus'],
      ['g.planet.mars', 'g.c.0.mars'],
    ],
    pool: [
      'z.planet.mercury',
      'z.pglyph.mercury',
      'z.planet.venus',
      'z.pglyph.venus',
      'z.planet.mars',
      'z.pglyph.mars',
      'c.0.sign.mercury',
      'c.0.means.mercury',
      'c.0.do.mercury',
      'c.0.sign.venus',
      'c.0.means.venus',
      'c.0.do.venus',
      'c.0.sign.mars',
      'c.0.means.mars',
      'c.0.do.mars',
    ],
  },
  {
    title: 'Your houses',
    constellation: 'The House',
    sprite: 'con_u5',
    lessons: [
      ['g.houses.1', 'g.houses.4'],
      ['g.houses.7', 'g.houses.10'],
      ['g.c.0.houses', 'g.c.0.ruler'],
    ],
    pool: ['z.house.*', 'c.0.house.*', 'c.0.ruler'],
  },
  {
    title: 'Your aspects',
    constellation: 'The Bridge',
    sprite: 'con_u6',
    lessons: [
      ['g.aspect.conjunction', 'g.aspect.opposition', 'g.aspect.square'],
      ['g.aspect.trine', 'g.aspect.sextile', 'g.c.0.aspects'],
    ],
    pool: ['z.angle.*', 'z.feel.*', 'c.0.aspect.*'],
  },
  {
    title: 'The slow planets',
    constellation: 'The Mountain',
    sprite: 'con_u7',
    lessons: [
      ['g.planet.jupiter', 'g.c.0.jupiter', 'g.planet.saturn', 'g.c.0.saturn'],
      [
        'g.planet.uranus',
        'g.c.0.uranus',
        'g.planet.neptune',
        'g.c.0.neptune',
        'g.planet.pluto',
        'g.c.0.pluto',
      ],
    ],
    pool: [
      'z.planet.jupiter',
      'z.pglyph.jupiter',
      'z.planet.saturn',
      'z.pglyph.saturn',
      'z.planet.uranus',
      'z.pglyph.uranus',
      'z.planet.neptune',
      'z.pglyph.neptune',
      'z.planet.pluto',
      'z.pglyph.pluto',
      'c.0.sign.jupiter',
      'c.0.means.jupiter',
      'c.0.sign.saturn',
      'c.0.means.saturn',
      'c.0.sign.uranus',
      'c.0.means.uranus',
      'c.0.sign.neptune',
      'c.0.means.neptune',
      'c.0.sign.pluto',
      'c.0.means.pluto',
    ],
  },
  {
    title: 'The sky today',
    constellation: 'The Weathervane',
    sprite: 'con_u8',
    lessons: [
      ['g.sky.0', 'g.sky.1', 'g.sky.2', 'g.sky.3', 'g.sky.4'],
      ['g.sky.5', 'g.sky.6', 'g.sky.7', 'g.sky.8', 'g.sky.9'],
    ],
    pool: ['z.sky.*'],
  },
];

/** A person's branch: two units. `{name}` in a title is the person's name. */
export const BRANCH: readonly UnitDef[] = [
  {
    title: "{name}'s chart",
    constellation: 'The Knot',
    sprite: 'con_p1',
    lessons: [
      ['g.c.{P}.sun', 'g.c.{P}.moon'],
      ['g.c.{P}.asc', 'g.c.{P}.mercury', 'g.c.{P}.venus', 'g.c.{P}.mars', 'g.c.{P}.element'],
    ],
    pool: ['c.{P}.*'],
  },
  {
    title: 'The two of you',
    constellation: 'The Two Lanterns',
    sprite: 'con_p2',
    lessons: [
      ['g.s.{P}.1', 'g.s.{P}.2', 'g.s.{P}.3'],
      ['g.s.{P}.4', 'g.s.{P}.5'],
    ],
    pool: ['s.{P}.*'],
  },
];

export const TONIGHT_ID = 'tonight';
export const STARGAZING_ID = 'stargazing';

/** `u3.2`, or `u3.cp` for the Checkpoint. */
export function unitLessonId(unit: number, lesson: number | 'cp'): string {
  return `u${unit}.${lesson}`;
}

/** `p2.1.2`, or `p2.1.cp`. */
export function branchLessonId(person: number, unit: number, lesson: number | 'cp'): string {
  return `p${person}.${unit}.${lesson}`;
}

export interface LessonRef {
  /** null for the main path. */
  person: number | null;
  /** 1-based. */
  unit: number;
  /** 1-based lesson number, or 'cp'. */
  lesson: number | 'cp';
}

/** Parses a course lesson id; null for `tonight`, `stargazing` or anything malformed. */
export function parseLessonId(id: string): LessonRef | null {
  const m = /^(?:u(\d+)|p(\d+)\.(\d+))\.(\d+|cp)$/.exec(id);
  if (!m) return null;
  const lesson = m[4] === 'cp' ? 'cp' : Number(m[4]);
  if (m[1] !== undefined) return { person: null, unit: Number(m[1]), lesson };
  return { person: Number(m[2]), unit: Number(m[3]), lesson };
}
