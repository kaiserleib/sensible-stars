// Turning a chart into words: every reading the app shows is composed here from the text
// tables (docs/design.md → "Readings: the three-part card", "Tonight's Sky", "The journal").
// Pure: no DOM, no clock, no randomness but the rng passed in.
import { signIndex, transits } from '../astro';
import {
  ELEMENTS,
  PLANETS,
  SIGNS,
  SYNASTRY_BODIES,
  type Aspect,
  type AspectId,
  type BodyId,
  type Placement,
  type SignId,
  type Sky,
  type SynAspect,
  type SynBodyId,
  type Transit,
  type TransitPlanetId,
} from '../astro/types';
import { AFFIRMATIONS } from '../content/affirmations';
import { DAILY } from '../content/daily';
import { JOURNAL_TEXT, PHASE_GROUPS, phaseGroup, type PhaseGroup } from '../content/journal';
import { ASPECT_TEXT } from '../content/readings/aspects';
import { HOUSES } from '../content/readings/houses';
import { INNER } from '../content/readings/inner';
import { OUTER } from '../content/readings/outer';
import { LIMITS, type Limit } from '../content/limits';
import { SCENARIOS } from '../content/scenarios';
import { SMALL_THINGS } from '../content/smallThings';
import { SYNASTRY } from '../content/synastry';
import { TEACH } from '../content/teach';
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
  MODE_NAMES,
  ORDINALS,
  SIGN_FACTS,
} from '../content/zodiac';
import { hashSeed, type Rng } from '../engine/rng';
import { fill, wrapText } from '../gfx/wrap';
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

/** A remainder that is never negative, so a day before the epoch still picks a row. */
function mod(n: number, m: number): number {
  return m > 0 ? ((Math.trunc(n) % m) + m) % m : 0;
}

function possessive(p: PersonChart, viewer: Viewer): string {
  return viewer === 'self' ? 'your' : `${p.name}'s`;
}

/** In titles the rising sign is "RISING": the full name does not fit beside another body's. */
function shortName(b: BodyId): string {
  return b === 'asc' ? 'Rising' : BODY_FACTS[b].name;
}

function article(word: string): string {
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

/**
 * `lead`, then as many whole sentences of `body` as still fit `limit`: a composed
 * tradition has to fit the same card as a written one.
 */
export function fitSentences(lead: string, body: string, limit: Limit): string {
  let out = lead;
  for (const sentence of body.split(/(?<=[.?])\s+/)) {
    if (sentence.length === 0) continue;
    const next = out.length > 0 ? `${out} ${sentence}` : sentence;
    if (wrapText(next, limit.width).length > limit.lines) break;
    out = next;
  }
  return out;
}

/**
 * A body's sign reading; null when the placement is not known. `other` gives the text
 * about the person by name and, for the six inner bodies, the `care` as the small thing.
 */
export function readPlacement(p: PersonChart, body: BodyId, viewer: Viewer): Reading | null {
  const pl = p.chart.placements[body];
  if (!pl.known) return null;
  const sign = SIGN_FACTS[pl.sign];
  const name = BODY_FACTS[body].name;
  const title =
    viewer === 'self'
      ? `YOUR ${name.toUpperCase()} IN ${sign.name.toUpperCase()}`
      : `${p.name.toUpperCase()}'S ${name.toUpperCase()}`;
  const vars = { name: p.name };
  if (isInner(body)) {
    const t = INNER[body][pl.sign];
    return viewer === 'self'
      ? {
          title,
          tradition: fill(t.tradition, vars),
          affirmation: fill(t.affirmation, vars),
          smallThing: fill(t.smallThing, vars),
        }
      : {
          title,
          tradition: fill(t.traditionOther, vars),
          affirmation: fill(t.affirmation, vars),
          smallThing: fill(t.care, vars),
        };
  }
  if (isOuter(body)) {
    const t = OUTER[body][pl.sign];
    return {
      title,
      tradition: fill(t.tradition, vars),
      affirmation: fill(t.affirmation, vars),
      smallThing: fill(t.smallThing, vars),
    };
  }
  // The two points have no table of their own: the Midheaven borrows Saturn's advice
  // for its sign and the node Jupiter's.
  const lend = OUTER[body === 'mc' ? 'saturn' : 'jupiter'][pl.sign];
  const whose = viewer === 'self' ? 'Yours' : `${p.name}'s`;
  // "The Midheaven", but "the north node": only one of the two is a proper name.
  const inProse = body === 'node' ? name.toLowerCase() : name;
  return {
    title,
    tradition:
      `The ${inProse} stands for ${BODY_FACTS[body].stands}. ${whose} is in ${sign.name}, ` +
      `a ${MODE_NAMES[sign.mode].toLowerCase()} ${sign.element} sign.`,
    affirmation: fill(lend.affirmation, vars),
    smallThing: fill(lend.smallThing, vars),
  };
}

function nameList(names: readonly string[]): string {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * A house theme inside a sentence. The themes are written as labels ("talk, siblings,
 * short trips"), which is how an option shows them; prose wants its last "and".
 */
export function themeProse(theme: string): string {
  const at = theme.lastIndexOf(', ');
  if (at < 0 || theme.includes(' and ')) return theme;
  return `${theme.slice(0, at)} and ${theme.slice(at + 2)}`;
}

/** One card for a house (1..12) and the planets in it; null when it is empty or unknown. */
export function readHouse(p: PersonChart, house: number): Reading | null {
  const text = HOUSES.houses[house - 1];
  const theme = HOUSE_THEMES[house - 1];
  const ordinal = ORDINALS[house - 1];
  if (!text || !theme || !ordinal) return null;
  const inside = PLANETS.filter((b) => {
    const pl = p.chart.placements[b];
    return pl.known && pl.house === house;
  });
  if (inside.length === 0) return null;
  // Two planets say the theme once: the second sentence points back at it.
  const tradition =
    inside.length >= 3
      ? `Your ${nameList(inside.map((b) => BODY_FACTS[b].name))} are all in your ${ordinal} house: ${theme}.`
      : inside
          .map((b, i) => `${HOUSES.inHouse[b]} ${i === 0 ? themeProse(theme) : 'the same things'}.`)
          .join(' ');
  return {
    title: `YOUR ${ordinal.toUpperCase()} HOUSE`,
    tradition,
    affirmation: text.affirmation,
    smallThing: text.smallThing,
  };
}

/** Stable for a pair of bodies in either order, so a card reads the same every time. */
function pairHash(a: BodyId, b: BodyId): number {
  return hashSeed(a < b ? `${a}-${b}` : `${b}-${a}`) >>> 0;
}

function kindName(kind: AspectId): string {
  return ASPECT_FACTS[kind].name.toLowerCase();
}

export function readAspect(_p: PersonChart, aspect: Aspect): Reading {
  const t = ASPECT_TEXT;
  const h = pairHash(aspect.a, aspect.b);
  const phrases = t.phrase[aspect.kind];
  const affirmations = t.affirmation[aspect.kind];
  const kind = kindName(aspect.kind);
  return {
    title: `${shortName(aspect.a)} ${kind} ${shortName(aspect.b)}`.toUpperCase(),
    tradition:
      `Your ${t.noun[aspect.a]} and your ${t.noun[aspect.b]} ${phrases[mod(h, phrases.length)] ?? ''}. ` +
      `Tradition calls this ${article(kind)} ${kind}: ${ASPECT_FACTS[aspect.kind].feel}.`,
    // Other bits than the phrase's, so the two picks are not locked together.
    affirmation: affirmations[mod(h >>> 8, affirmations.length)] ?? '',
    smallThing: t.smallThing[aspect.b][aspect.tone],
  };
}

const COUNT_WORDS = [
  'None',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
] as const;

/** The dominant element: the counts, then what the teach card says about that element. */
export function readElement(p: PersonChart, viewer: Viewer = 'self'): Reading {
  const el = p.chart.dominant;
  const counts = p.chart.elements;
  const n = counts[el];
  const total = ELEMENTS.reduce((sum, e) => sum + counts[e], 0);
  const whose = possessive(p, viewer);
  const of = total === 10 ? `${whose} ten planets` : `${whose} planets`;
  const rest = ELEMENTS.filter((e) => e !== el && counts[e] > 0).map((e) => `${counts[e]} ${e}`);
  // Another element with as many: say so, and say what settled it (the chart's own rule).
  const level = ELEMENTS.filter((e) => e !== el && counts[e] === n);
  const place = p.chart.placements;
  const settled = (['sun', 'moon'] as const).find(
    (b) => place[b].known && SIGN_FACTS[place[b].sign].element === el,
  );
  const tie =
    level.length === 0
      ? ''
      : ` A tie with ${nameList(level)}` +
        (settled ? `, settled by the ${BODY_FACTS[settled].name}'s sign.` : '.');
  const lead =
    `${COUNT_WORDS[n] ?? n} of ${of} ${n === 1 ? `is in ${article(el)} ${el} sign` : `are in ${el} signs`}.` +
    (rest.length > 0 ? ` The rest: ${rest.join(', ')}.` : '') +
    tie;
  const teach = TEACH.element[el];
  const set = AFFIRMATIONS[el];
  const sun = signIndex(p.chart.placements.sun.sign);
  return {
    title:
      viewer === 'self'
        ? `MOSTLY ${ELEMENT_NAMES[el].toUpperCase()}`
        : `${p.name.toUpperCase()}: MOSTLY ${ELEMENT_NAMES[el].toUpperCase()}`,
    tradition: fitSentences(lead, teach.body, LIMITS.tradition),
    affirmation: set[mod(sun, set.length)] ?? '',
    smallThing: teach.smallThing ?? '',
  };
}

/**
 * The planet that rules the rising sign, with that planet's own reading. Null without a
 * birth time.
 */
export function readRuler(p: PersonChart): Reading | null {
  const ruler = p.chart.ruler;
  const asc = p.chart.placements.asc;
  if (!ruler || !asc.known) return null;
  const planet = BODY_FACTS[ruler].name;
  const lead = `${planet} rules ${SIGN_FACTS[asc.sign].name}, your rising sign, so ${planet} leads your chart.`;
  const own = readPlacement(p, ruler, 'self');
  return {
    title: 'YOUR CHART RULER',
    tradition: own ? fitSentences(lead, own.tradition, LIMITS.tradition) : lead,
    affirmation: own?.affirmation ?? '',
    smallThing: own?.smallThing ?? '',
  };
}

const isSyn = (b: BodyId): b is SynBodyId => (SYNASTRY_BODIES as readonly string[]).includes(b);

/**
 * `aspect.a` is `you`'s body, `aspect.b` is `other`'s. A partner gets the partner's small
 * thing where one is written, unless `plain` asks for the one every pair has: a lesson
 * teaches that one, because the question about it offers the `move`, its short form.
 */
export function readSynastry(
  you: PersonChart,
  other: PersonChart,
  aspect: SynAspect,
  plain = false,
): Reading {
  if (!isSyn(aspect.a) || !isSyn(aspect.b)) return EMPTY;
  const t = SYNASTRY[synKey(aspect.a, aspect.b, SYNASTRY_BODIES)]?.[aspect.tone];
  if (!t) return EMPTY;
  const vars = { name: other.name };
  const small =
    !plain && other.kind === 'partner' ? (t.smallThingPartner ?? t.smallThing) : t.smallThing;
  return {
    title:
      `${kindName(aspect.kind)}: your ${shortName(aspect.a)}, their ${shortName(aspect.b)}`.toUpperCase(),
    tradition: fill(t.tradition, vars),
    affirmation: fill(t.affirmation, vars),
    smallThing: fill(small, vars),
  };
}

const TRANSIT_SMALL: Readonly<Record<Exclude<TransitPlanetId, 'saturn'>, SmallKind>> = {
  sun: 'outside',
  mercury: 'say',
  venus: 'connect',
  mars: 'move',
  jupiter: 'notice',
};
const QUIET_SMALL = { fire: 'move', earth: 'tidy', air: 'connect', water: 'rest' } as const;
const RETRO_ORDER: readonly RetroPlanet[] = ['mercury', 'venus', 'mars'];

/** The kind of tonight's small thing: from the transit planet, or the Moon's element on a quiet sky. */
function smallKind(transit: Transit | null, moonSign: SignId, day: number): SmallKind {
  if (!transit) return QUIET_SMALL[SIGN_FACTS[moonSign].element];
  if (transit.planet === 'saturn') return mod(day, 2) === 0 ? 'sleep' : 'tidy';
  return TRANSIT_SMALL[transit.planet];
}

/** What tonight's screen says for this sky, this chart and this day number. */
export function tonightReading(sky: Sky, you: PersonChart, day: number): TonightReading {
  const moonSign = sky.placements.moon.sign;
  const phase = DAILY.phases[mod(sky.phase, 8)] ?? { name: '', note: '' };
  const transit = transits(sky, you.chart)[0] ?? null;
  const sun = signIndex(you.chart.placements.sun.sign);
  const set = AFFIRMATIONS[SIGN_FACTS[moonSign].element];
  const kind = smallKind(transit, moonSign, day);
  const pool = SMALL_THINGS[kind];
  const n = mod(day * 4 + sun, pool.length);
  const retro = RETRO_ORDER.find((p) => sky.placements[p].retro) ?? null;
  const vars = { name: you.name, natal: transit ? ASPECT_TEXT.noun[transit.natal] : '' };
  return {
    moonSign,
    phase: sky.phase,
    phaseName: phase.name,
    moonLine: DAILY.moon[moonSign].mood,
    phaseNote: phase.note,
    transit,
    transitLine: transit
      ? `${BODY_FACTS[transit.planet].name} ${ASPECT_TEXT.verb[transit.kind]} your ${vars.natal}`
      : '',
    transitText: transit
      ? fill(DAILY.transit[transit.planet][transit.tone].tradition, vars)
      : (DAILY.quiet[mod(day, DAILY.quiet.length)] ?? ''),
    retro: retro ? { planet: retro, text: DAILY.retro[retro] } : null,
    affirmation: set[mod(day * 7 + sun, set.length)] ?? '',
    small: { id: `${kind}.${n}`, kind, text: pool[n] ?? '' },
  };
}

/** A journal prompt: its id (`phase.<group>.<n>` or `moon.<sign>.<n>`) and its text. */
export interface JournalPrompt {
  id: string;
  text: string;
}

/** An id's last part: a plain row number, so "1e1" or "" is not mistaken for one. */
const INDEX = /^\d+$/;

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
  const n = mod(Math.floor(day / 2) * 5 + sun, set.length);
  return { id: `${kind}.${key}.${n}`, text: set[n] ?? '' };
}

/** The next prompt in the same set, wrapping. An unknown id comes back with no text. */
export function nextJournalPrompt(id: string): JournalPrompt {
  const [kind = '', key = '', n = ''] = id.split('.');
  const set = promptSet(kind, key);
  if (!set || set.length === 0 || !INDEX.test(n)) return { id, text: '' };
  const next = mod(Number(n) + 1, set.length);
  return { id: `${kind}.${key}.${next}`, text: set[next] ?? '' };
}

/** A prompt's text by its id; empty for an unknown id. */
export function journalPromptText(id: string): string {
  const [kind = '', key = '', n = ''] = id.split('.');
  if (!INDEX.test(n)) return '';
  return promptSet(kind, key)?.[Number(n)] ?? '';
}

/** The text of a small thing by its id (`<kind>.<index>`); empty for an unknown id. */
export function smallThingText(id: string): string {
  const [kind = '', n = '', extra] = id.split('.');
  if (extra !== undefined || !INDEX.test(n)) return '';
  if (!(SMALL_KINDS as readonly string[]).includes(kind)) return '';
  return SMALL_THINGS[kind as SmallKind][Number(n)] ?? '';
}

/**
 * Where a body sits, without its name: "Capricorn 14 deg", then " R" when retrograde and
 * ", 6th house" when the house is known. Empty for a placement that is not known.
 * "deg" because the pixel font has no degree sign.
 */
export function placementLine(pl: Placement): string {
  if (!pl.known) return '';
  const house = ORDINALS[pl.house - 1];
  return (
    `${SIGN_FACTS[pl.sign].name} ${Math.floor(pl.degree)} deg` +
    (pl.retro ? ' R' : '') +
    (house ? `, ${house} house` : '')
  );
}

/**
 * "Sun square Saturn (2.1)": the orb in degrees, to one decimal. With the two owners'
 * names (a synastry aspect): "Your Mars squares Sol's Moon (2.1)".
 */
export function aspectLine(a: Aspect, names?: readonly [string, string]): string {
  const an = BODY_FACTS[a.a].name;
  const bn = BODY_FACTS[a.b].name;
  const orb = `(${a.orb.toFixed(1)})`;
  if (!names) return `${an} ${kindName(a.kind)} ${bn} ${orb}`;
  // After "Your" or a name the rising sign is mid-sentence: no capital.
  const mid = (name: string): string => (name === BODY_FACTS.asc.name ? name.toLowerCase() : name);
  return `${names[0]} ${mid(an)} ${ASPECT_TEXT.verb[a.kind]} ${names[1]} ${mid(bn)} ${orb}`;
}

/**
 * `n` different unhelpful moves: the wrong options of a `do` question. `self` and `other`
 * go beside a scenario's right answer; `pair` goes beside a synastry move and names `{name}`.
 */
export function unhelpful(kind: Viewer | 'pair', rng: Rng, n: number): string[] {
  const from =
    kind === 'self'
      ? SCENARIOS.unhelpfulSelf
      : kind === 'pair'
        ? SCENARIOS.unhelpfulPair
        : SCENARIOS.unhelpfulOther;
  const pool = [...new Set(from)];
  const out: string[] = [];
  while (out.length < n && pool.length > 0) {
    out.push(pool.splice(rng.int(0, pool.length - 1), 1)[0] as string);
  }
  return out;
}
