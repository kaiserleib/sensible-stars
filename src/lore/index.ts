// STUB (T03): turning a chart into words. Every function has its final signature and
// pulls its text straight from the content tables, with no composition finesse: T03
// writes the real sentences. Pure: no DOM, no clock, no randomness but the rng passed in.
import { signIndex, transits } from '../astro';
import {
  SIGNS,
  SYNASTRY_BODIES,
  type Aspect,
  type BodyId,
  type Placement,
  type PlanetId,
  type SignId,
  type Sky,
  type SynAspect,
  type SynBodyId,
  type Transit,
} from '../astro/types';
import { AFFIRMATIONS } from '../content/affirmations';
import { DAILY } from '../content/daily';
import { JOURNAL_TEXT, PHASE_GROUPS, phaseGroup, type PhaseGroup } from '../content/journal';
import { ASPECT_TEXT } from '../content/readings/aspects';
import { HOUSES } from '../content/readings/houses';
import { INNER } from '../content/readings/inner';
import { OUTER } from '../content/readings/outer';
import { SCENARIOS } from '../content/scenarios';
import { SMALL_THINGS } from '../content/smallThings';
import { SYNASTRY } from '../content/synastry';
import {
  INNER_BODIES,
  OUTER_BODIES,
  SMALL_KINDS,
  synKey,
  type InnerBodyId,
  type OuterBodyId,
  type SmallKind,
} from '../content/types';
import {
  ASPECT_FACTS,
  BODY_FACTS,
  ELEMENT_NAMES,
  HOUSE_THEMES,
  ORDINALS,
  SIGN_FACTS,
} from '../content/zodiac';
import type { Rng } from '../engine/rng';
import { fill } from '../gfx/wrap';
import type { PersonChart } from '../sim/types';

/** The three-part card (docs/design.md → "Readings"). Any part may be empty. */
export interface Reading {
  /** Capitals: "YOUR MOON IN CAPRICORN". */
  title: string;
  tradition: string;
  affirmation: string;
  smallThing: string;
}

/** Who is reading: `self` when the chart is the player's own, `other` when it is someone else's. */
export type Viewer = 'self' | 'other';

export type RetroPlanet = 'mercury' | 'venus' | 'mars';

/** Everything the Tonight's Sky screen shows (docs/design.md → "Tonight's Sky"). */
export interface TonightReading {
  moonSign: SignId;
  /** 0..7. */
  phase: number;
  phaseName: string;
  /** The Moon sign's mood. */
  moonLine: string;
  phaseNote: string;
  /** The heaviest transit to the player's chart, or null on a quiet sky. */
  transit: Transit | null;
  /** "Mars squares your drive"; empty on a quiet sky. */
  transitLine: string;
  /** The transit's tradition, or a quiet-sky line. */
  transitText: string;
  /** The first of Mercury, Venus and Mars that is retrograde, with its note. */
  retro: { planet: RetroPlanet; text: string } | null;
  affirmation: string;
  small: { id: string; kind: SmallKind; text: string };
}

const EMPTY: Reading = { title: '', tradition: '', affirmation: '', smallThing: '' };

const isInner = (b: BodyId): b is InnerBodyId => (INNER_BODIES as readonly string[]).includes(b);
const isOuter = (b: BodyId): b is OuterBodyId => (OUTER_BODIES as readonly string[]).includes(b);

function owner(p: PersonChart, viewer: Viewer): string {
  return viewer === 'self' ? 'YOUR' : `${p.name.toUpperCase()}'S`;
}

/**
 * A body's sign reading; null when the placement is not known. `other` gives the text
 * about `{name}` and the `care` as the small thing.
 */
export function readPlacement(p: PersonChart, body: BodyId, viewer: Viewer): Reading | null {
  const pl = p.chart.placements[body];
  if (!pl.known) return null;
  const title = `${owner(p, viewer)} ${BODY_FACTS[body].name.toUpperCase()}`;
  if (isInner(body)) {
    const t = INNER[body][pl.sign];
    if (viewer === 'self') {
      return {
        title,
        tradition: t.tradition,
        affirmation: t.affirmation,
        smallThing: t.smallThing,
      };
    }
    const vars = { name: p.name };
    return {
      title,
      tradition: fill(t.traditionOther, vars),
      affirmation: t.affirmation,
      smallThing: fill(t.care, vars),
    };
  }
  if (isOuter(body)) {
    const t = OUTER[body][pl.sign];
    return { title, tradition: t.tradition, affirmation: t.affirmation, smallThing: t.smallThing };
  }
  return { ...EMPTY, title };
}

/** One card for a house (1..12) and the planets in it; null when it is empty or unknown. */
export function readHouse(p: PersonChart, house: number): Reading | null {
  const text = HOUSES.houses[house - 1];
  const theme = HOUSE_THEMES[house - 1];
  if (!text || !theme) return null;
  const inside = Object.values(p.chart.placements).filter(
    (pl) => pl.known && pl.house === house && pl.body in HOUSES.inHouse,
  );
  if (inside.length === 0) return null;
  return {
    title: `YOUR ${ORDINALS[house - 1]?.toUpperCase()} HOUSE`,
    tradition: inside.map((pl) => `${HOUSES.inHouse[pl.body as PlanetId]} ${theme}.`).join(' '),
    affirmation: text.affirmation,
    smallThing: text.smallThing,
  };
}

export function readAspect(_p: PersonChart, aspect: Aspect): Reading {
  const t = ASPECT_TEXT;
  return {
    title:
      `${BODY_FACTS[aspect.a].name} ${ASPECT_FACTS[aspect.kind].name} ${BODY_FACTS[aspect.b].name}`.toUpperCase(),
    tradition: `Your ${t.noun[aspect.a]} and your ${t.noun[aspect.b]} ${t.phrase[aspect.kind][0] ?? ''}.`,
    affirmation: t.affirmation[aspect.kind][0] ?? '',
    smallThing: t.smallThing[aspect.b][aspect.tone],
  };
}

export function readElement(p: PersonChart): Reading {
  const el = p.chart.dominant;
  return {
    title: `MOSTLY ${ELEMENT_NAMES[el].toUpperCase()}`,
    tradition: `Most of your planets are in ${el} signs.`,
    affirmation: AFFIRMATIONS[el][0] ?? '',
    smallThing: '',
  };
}

/** Null without a birth time. */
export function readRuler(p: PersonChart): Reading | null {
  const ruler = p.chart.ruler;
  if (!ruler) return null;
  const asc = p.chart.placements.asc;
  return {
    title: 'YOUR CHART RULER',
    tradition: `${BODY_FACTS[ruler].name} rules ${SIGN_FACTS[asc.sign].name}, your rising sign.`,
    affirmation: '',
    smallThing: '',
  };
}

const isSyn = (b: BodyId): b is SynBodyId => (SYNASTRY_BODIES as readonly string[]).includes(b);

/** `aspect.a` is `you`'s body, `aspect.b` is `other`'s. */
export function readSynastry(you: PersonChart, other: PersonChart, aspect: SynAspect): Reading {
  if (!isSyn(aspect.a) || !isSyn(aspect.b)) return EMPTY;
  const t = SYNASTRY[synKey(aspect.a, aspect.b, SYNASTRY_BODIES)]?.[aspect.tone];
  if (!t) return EMPTY;
  const vars = { name: other.name };
  const small = other.kind === 'partner' ? (t.smallThingPartner ?? t.smallThing) : t.smallThing;
  return {
    title: aspectLine(aspect, ['Your', `${other.name}'s`]).toUpperCase(),
    tradition: fill(t.tradition, vars),
    affirmation: fill(t.affirmation, vars),
    smallThing: fill(small, vars),
  };
}

const TRANSIT_SMALL: Readonly<Record<string, SmallKind>> = {
  sun: 'outside',
  mercury: 'say',
  venus: 'connect',
  mars: 'move',
  jupiter: 'notice',
};
const QUIET_SMALL = { fire: 'move', earth: 'tidy', air: 'connect', water: 'rest' } as const;
const RETRO_ORDER: readonly RetroPlanet[] = ['mercury', 'venus', 'mars'];

/** What tonight's screen says for this sky, this chart and this day number. */
export function tonightReading(sky: Sky, you: PersonChart, day: number): TonightReading {
  const moonSign = sky.placements.moon.sign;
  const phase = DAILY.phases[sky.phase] ?? { name: '', note: '' };
  const transit = transits(sky, you.chart)[0] ?? null;
  const sun = signIndex(you.chart.placements.sun.sign);
  const moonEl = SIGN_FACTS[moonSign].element;
  const set = AFFIRMATIONS[moonEl];
  const kind: SmallKind = !transit
    ? QUIET_SMALL[moonEl]
    : transit.planet === 'saturn'
      ? day % 2 === 0
        ? 'sleep'
        : 'tidy'
      : (TRANSIT_SMALL[transit.planet] ?? 'rest');
  const pool = SMALL_THINGS[kind];
  const n = pool.length > 0 ? (day * 4 + sun) % pool.length : 0;
  const retro = RETRO_ORDER.find((p) => sky.placements[p].retro) ?? null;
  return {
    moonSign,
    phase: sky.phase,
    phaseName: phase.name,
    moonLine: DAILY.moon[moonSign].mood,
    phaseNote: phase.note,
    transit,
    transitLine: transit
      ? `${BODY_FACTS[transit.planet].name} ${ASPECT_TEXT.verb[transit.kind]} your ${ASPECT_TEXT.noun[transit.natal]}`
      : '',
    transitText: transit
      ? fill(DAILY.transit[transit.planet][transit.tone].tradition, {
          natal: ASPECT_TEXT.noun[transit.natal],
        })
      : (DAILY.quiet[day % Math.max(1, DAILY.quiet.length)] ?? ''),
    retro: retro ? { planet: retro, text: DAILY.retro[retro] } : null,
    affirmation: set[(day * 7 + sun) % Math.max(1, set.length)] ?? '',
    small: { id: `${kind}.${n}`, kind, text: pool[n] ?? '' },
  };
}

/** A journal prompt: its id (`phase.<group>.<n>` or `moon.<sign>.<n>`) and its text. */
export interface JournalPrompt {
  id: string;
  text: string;
}

function promptSet(kind: string, key: string): readonly string[] | null {
  if (kind === 'phase' && (PHASE_GROUPS as readonly string[]).includes(key)) {
    return JOURNAL_TEXT.phase[key as PhaseGroup];
  }
  if (kind === 'moon' && (SIGNS as readonly string[]).includes(key)) {
    return JOURNAL_TEXT.moon[key as SignId];
  }
  return null;
}

/**
 * Tonight's prompt (docs/design.md → "The journal"): on even days from the Moon's phase,
 * on odd days from the player's natal Moon sign (or the phase, if that sign is unknown).
 */
export function journalPrompt(sky: Sky, you: PersonChart, day: number): JournalPrompt {
  const moon = you.chart.placements.moon;
  const natal = day % 2 !== 0 && moon.known;
  const kind = natal ? 'moon' : 'phase';
  const key = natal ? moon.sign : phaseGroup(sky.phase);
  const set = promptSet(kind, key) ?? [];
  const sun = signIndex(you.chart.placements.sun.sign);
  const n = set.length > 0 ? (((day * 5 + sun) % set.length) + set.length) % set.length : 0;
  return { id: `${kind}.${key}.${n}`, text: set[n] ?? '' };
}

/** The next prompt in the same set, wrapping. An unknown id comes back with no text. */
export function nextJournalPrompt(id: string): JournalPrompt {
  const [kind = '', key = '', n = ''] = id.split('.');
  const set = promptSet(kind, key);
  if (!set || set.length === 0) return { id, text: '' };
  const next = ((((Number(n) || 0) + 1) % set.length) + set.length) % set.length;
  return { id: `${kind}.${key}.${next}`, text: set[next] ?? '' };
}

/** A prompt's text by its id; empty for an unknown id. */
export function journalPromptText(id: string): string {
  const [kind = '', key = '', n = ''] = id.split('.');
  return promptSet(kind, key)?.[Number(n)] ?? '';
}

/** The text of a small thing by its id (`<kind>.<index>`); empty for an unknown id. */
export function smallThingText(id: string): string {
  const [kind, n] = id.split('.');
  if (!(SMALL_KINDS as readonly string[]).includes(kind ?? '')) return '';
  return SMALL_THINGS[kind as SmallKind][Number(n)] ?? '';
}

/** "Moon in Capricorn 14, 6th house" (the house is left out when unknown). */
export function placementLine(pl: Placement): string {
  const base = `${BODY_FACTS[pl.body].name} in ${SIGN_FACTS[pl.sign].name} ${Math.floor(pl.degree)}`;
  return pl.house > 0 ? `${base}, ${ORDINALS[pl.house - 1]} house` : base;
}

/**
 * "Sun square Saturn", or with the two owners' names (a synastry aspect):
 * "Your Mars squares Sol's Moon".
 */
export function aspectLine(a: Aspect, names?: readonly [string, string]): string {
  const an = BODY_FACTS[a.a].name;
  const bn = BODY_FACTS[a.b].name;
  if (!names) return `${an} ${ASPECT_FACTS[a.kind].name.toLowerCase()} ${bn}`;
  return `${names[0]} ${an} ${ASPECT_TEXT.verb[a.kind]} ${names[1]} ${bn}`;
}

/** `n` different unhelpful moves: the wrong options of a `do` question. */
export function unhelpful(kind: Viewer, rng: Rng, n: number): string[] {
  const pool = [...(kind === 'self' ? SCENARIOS.unhelpfulSelf : SCENARIOS.unhelpfulOther)];
  const out: string[] = [];
  while (out.length < n && pool.length > 0) {
    out.push(pool.splice(rng.int(0, pool.length - 1), 1)[0] as string);
  }
  return out;
}
