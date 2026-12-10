// Question cards (docs/design.md → "Items": the three tables). One builder per item kind;
// every option list is shuffled with the rng passed in, so a seed replays the same card.
import { signIndex } from '../../astro';
import {
  ASPECTS,
  ELEMENTS,
  MODES,
  PLANETS,
  SIGNS,
  SYNASTRY_BODIES,
  type Aspect,
  type AspectId,
  type BodyId,
  type SignId,
  type SynBodyId,
} from '../../astro/types';
import { LIMITS, type Limit } from '../../content/limits';
import { INNER } from '../../content/readings/inner';
import { OUTER } from '../../content/readings/outer';
import { SCENARIOS } from '../../content/scenarios';
import { SKY_FACTS } from '../../content/skyfacts';
import { SYNASTRY } from '../../content/synastry';
import { INNER_BODIES, OUTER_BODIES, SCENARIO_BODIES, synKey } from '../../content/types';
import {
  ASPECT_FACTS,
  BODY_FACTS,
  ELEMENT_NAMES,
  HOUSE_THEMES,
  MODE_NAMES,
  ORDINALS,
  SIGN_FACTS,
} from '../../content/zodiac';
import type { Rng } from '../../engine/rng';
import { fill, wrapText } from '../../gfx/wrap';
import {
  aspectLine,
  fitSentences,
  readElement,
  readPlacement,
  readRuler,
  readSynastry,
  unhelpful,
} from '../../lore';
import type { Card, CardFocus, PersonChart } from '../../sim/types';
import {
  idNumber,
  isAspectKind,
  isBody,
  isPlanet,
  isSign,
  itemExists,
  pairAspects,
  pairOf,
  personOf,
  PLANET_CARD_BODIES,
  playerOf,
} from './items';

export const NO_FOCUS: CardFocus = { person: -1, other: -1, bodies: [], sign: null, aspect: null };

const isIn = <T extends string>(list: readonly T[], s: string): s is T =>
  (list as readonly string[]).includes(s);

export function fits(text: string, limit: Limit): boolean {
  return wrapText(text, limit.width).length <= limit.lines;
}

/** The first candidate that fits; the last one whatever its length. */
export function firstFit(limit: Limit, ...candidates: string[]): string {
  return candidates.find((c) => fits(c, limit)) ?? (candidates[candidates.length - 1] as string);
}

/** A title: capitals, the first candidate within the title limits. */
export function fitTitle(...candidates: string[]): string {
  const caps = candidates.map((c) => c.toUpperCase());
  return caps.find((c) => c.length <= 30 && fits(c, LIMITS.title)) ?? (caps.pop() as string);
}

/** A body mid-sentence: "Moon", "rising sign". */
export function bodyWord(b: BodyId): string {
  return b === 'asc' || b === 'node' ? BODY_FACTS[b].name.toLowerCase() : BODY_FACTS[b].name;
}

/** With its article: "the Sun", "the rising sign", "Venus". */
function theBody(b: BodyId): string {
  return isPlanet(b) && b !== 'sun' && b !== 'moon' ? BODY_FACTS[b].name : `the ${bodyWord(b)}`;
}

function capital(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function article(word: string): string {
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

function kindWord(kind: AspectId): string {
  return ASPECT_FACTS[kind].name.toLowerCase();
}

function apart(kind: AspectId): string {
  return kind === 'conjunction'
    ? 'side by side'
    : `about ${ASPECT_FACTS[kind].angle} degrees apart`;
}

function signKind(sign: SignId): string {
  const f = SIGN_FACTS[sign];
  return `${article(MODE_NAMES[f.mode])} ${f.mode} ${f.element} sign`;
}

/**
 * A written move as an option. The unhelpful pools end without a full stop and the
 * written right answers with one, which would mark the answer: all go without.
 */
function asMove(text: string, name: string): string {
  return fill(text, { name }).replace(/\.$/, '');
}

function shuffle<T>(list: T[], rng: Rng): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    const t = list[i] as T;
    list[i] = list[j] as T;
    list[j] = t;
  }
  return list;
}

/** `n` of `pool` at random, never `not`. */
function others<T>(pool: readonly T[], not: T, n: number, rng: Rng): T[] {
  return shuffle(
    pool.filter((x) => x !== not),
    rng,
  ).slice(0, n);
}

interface Parts {
  title: string;
  ask: string;
  right: string;
  wrong: readonly string[];
  why: string;
  focus?: CardFocus;
  sprite?: string;
}

function card(item: string, p: Parts, rng: Rng): Card | null {
  // No option may equal another: a wrong one that repeats is dropped, not shown twice.
  const options = [...new Set([p.right, ...p.wrong])];
  if (options.length < 2) return null;
  shuffle(options, rng);
  return {
    kind: 'ask',
    id: item,
    covers: [item],
    title: p.title,
    focus: p.focus ?? NO_FOCUS,
    sprite: p.sprite ?? null,
    body: '',
    affirmation: '',
    smallThing: '',
    ask: p.ask,
    options,
    correct: options.indexOf(p.right),
    why: p.why,
  };
}

// --- The zodiac ---

function houseOption(n: number): string {
  return `${ORDINALS[n - 1]}: ${HOUSE_THEMES[n - 1]}`;
}

function degrees(kind: AspectId): string {
  return `${ASPECT_FACTS[kind].angle} degrees`;
}

function askSign(kind: string, sign: SignId, rng: Rng): Parts | null {
  const f = SIGN_FACTS[sign];
  const focus: CardFocus = { ...NO_FOCUS, sign };
  const signs = (n: number, not: SignId): SignId[] => others(SIGNS, not, n, rng);
  switch (kind) {
    case 'element':
      return {
        title: 'THE ELEMENTS',
        focus,
        ask: `What element is ${f.name}?`,
        right: ELEMENT_NAMES[f.element],
        wrong: ELEMENTS.map((e) => ELEMENT_NAMES[e]),
        why: `${f.name} is one of the three ${f.element} signs.`,
      };
    case 'mode':
      return {
        title: 'THE MODES',
        focus,
        ask: `${f.name} is which mode?`,
        right: MODE_NAMES[f.mode],
        wrong: MODES.map((m) => MODE_NAMES[m]),
        why: `${f.name} is one of the four ${f.mode} signs.`,
      };
    case 'ruler':
      return {
        title: 'RULERS',
        focus,
        ask: `Which planet rules ${f.name}?`,
        right: BODY_FACTS[f.ruler].name,
        wrong: others(PLANETS, f.ruler, 3, rng).map((p) => BODY_FACTS[p].name),
        why: `${capital(theBody(f.ruler))} rules ${f.name}.`,
      };
    case 'glyph':
      return {
        title: 'THE SIGNS',
        sprite: f.glyph,
        ask: 'Whose glyph is this?',
        right: f.name,
        wrong: signs(3, sign).map((s) => SIGN_FACTS[s].name),
        why: `This is the glyph for ${f.name}.`,
      };
    case 'season':
      return {
        title: 'SEASONS',
        focus,
        ask: `When is the Sun in ${f.name}?`,
        right: f.season,
        wrong: signs(3, sign).map((s) => SIGN_FACTS[s].season),
        why: `The Sun is in ${f.name} from ${f.season.replace(' - ', ' to ')}, give or take a day.`,
      };
    case 'opposite':
      return {
        title: 'OPPOSITES',
        focus,
        ask: `Which sign sits opposite ${f.name}?`,
        right: SIGN_FACTS[f.opposite].name,
        // Never the sign itself: it would be a silly option.
        wrong: others(
          SIGNS.filter((s) => s !== sign),
          f.opposite,
          3,
          rng,
        ).map((s) => SIGN_FACTS[s].name),
        why: `${SIGN_FACTS[f.opposite].name} sits opposite ${f.name}, six signs away.`,
      };
    default:
      return null;
  }
}

function askZodiac(kind: string, key: string, rng: Rng): Parts | null {
  if (isSign(key)) return askSign(kind, key, rng);
  if (kind === 'planet' && isBody(key)) {
    return {
      title: 'THE PLANETS',
      ask: `${capital(theBody(key))} stands for...`,
      right: BODY_FACTS[key].stands,
      wrong: others(PLANET_CARD_BODIES, key, 3, rng).map((b) => BODY_FACTS[b].stands),
      why: `${capital(theBody(key))} stands for ${BODY_FACTS[key].stands}.`,
    };
  }
  if (kind === 'pglyph' && isPlanet(key)) {
    return {
      title: 'THE PLANETS',
      sprite: BODY_FACTS[key].glyph,
      ask: 'Which planet is this?',
      right: BODY_FACTS[key].name,
      wrong: others(PLANETS, key, 3, rng).map((p) => BODY_FACTS[p].name),
      why: `This is the glyph for ${theBody(key)}.`,
    };
  }
  if (kind === 'house') {
    const n = Number(key);
    const all = HOUSE_THEMES.map((_, i) => i + 1);
    return {
      title: 'THE HOUSES',
      ask: `The ${ORDINALS[n - 1]} house is about...`,
      right: HOUSE_THEMES[n - 1] as string,
      wrong: others(all, n, 3, rng).map((h) => HOUSE_THEMES[h - 1] as string),
      why: `The ${ORDINALS[n - 1]} house is about ${HOUSE_THEMES[n - 1]}.`,
    };
  }
  if (isAspectKind(key)) {
    const word = kindWord(key);
    const rest = others(ASPECTS, key, 3, rng);
    if (kind === 'angle') {
      return {
        title: 'THE ASPECTS',
        ask: `How far apart are two planets in ${article(word)} ${word}?`,
        right: degrees(key),
        wrong: rest.map(degrees),
        why: `In ${article(word)} ${word} the two planets are ${apart(key)}.`,
      };
    }
    return {
      title: 'THE ASPECTS',
      focus: { ...NO_FOCUS, aspect: key },
      ask: `${capital(article(word))} ${word} feels like...`,
      right: ASPECT_FACTS[key].feel,
      wrong: rest.map((k) => ASPECT_FACTS[k].feel),
      why: `Tradition's word for ${article(word)} ${word} is ${ASPECT_FACTS[key].feel}.`,
    };
  }
  const fact = kind === 'sky' ? SKY_FACTS[Number(key)] : undefined;
  if (!fact) return null;
  return {
    title: fitTitle(fact.title, 'THE SKY TODAY'),
    ask: fact.ask,
    right: fact.right,
    wrong: fact.wrong,
    why: fact.why,
  };
}

// --- A person's chart ---

function shortOf(body: BodyId, sign: SignId): string | null {
  if (isIn(INNER_BODIES, body)) return INNER[body][sign].short;
  if (isIn(OUTER_BODIES, body)) return OUTER[body][sign].short;
  return null;
}

/** "Your Moon" / "Sol's Moon", and "their Moon" for when the name makes a line too long. */
interface Whose {
  self: boolean;
  /** "Your" / "Sol's". */
  cap: string;
  /** "your" / "Sol's". */
  low: string;
  title: string;
}

function whose(p: PersonChart): Whose {
  const self = p.id === 0;
  return self
    ? { self, cap: 'Your', low: 'your', title: 'YOUR' }
    : { self, cap: `${p.name}'s`, low: `${p.name}'s`, title: `${p.name}'s` };
}

/** Shared by everyone born within a few years: their readings open with a line saying so. */
const GENERATIONAL: readonly BodyId[] = ['uranus', 'neptune', 'pluto'];

function askBody(p: PersonChart, kind: string, body: BodyId, rng: Rng): Parts | null {
  const pl = p.chart.placements[body];
  const w = whose(p);
  const sign = pl.sign;
  const f = SIGN_FACTS[sign];
  const word = bodyWord(body);
  const viewer = w.self ? 'self' : 'other';
  const title = fitTitle(`${w.title} ${BODY_FACTS[body].name}`, `${w.title} ${word.split(' ')[0]}`);
  const focus: CardFocus = { ...NO_FOCUS, person: p.id, bodies: [body] };
  // The rising sign is a sign, so it "is" one where a planet is "in" one.
  const is = body === 'asc' ? 'is' : 'is in';

  if (kind === 'sign') {
    const at = signIndex(sign);
    const neighbour = SIGNS[(at + (rng.chance(0.5) ? 1 : 11)) % 12] as SignId;
    const taken = [sign, f.opposite, neighbour];
    const random = rng.pick(SIGNS.filter((s) => !taken.includes(s)));
    return {
      title,
      // The bare zodiac: the chart's own wheel would show the answer.
      focus: NO_FOCUS,
      ask: firstFit(LIMITS.ask, `${w.cap} ${word} ${is}...`, `Their ${word} ${is}...`),
      right: f.name,
      wrong: [f.opposite, neighbour, random].map((s) => SIGN_FACTS[s].name),
      why: firstFit(
        LIMITS.why,
        `${w.cap} ${word} ${is} ${f.name}, ${signKind(sign)}.`,
        `Their ${word} ${is} ${f.name}, ${signKind(sign)}.`,
      ),
    };
  }

  if (kind === 'means') {
    const right = shortOf(body, sign);
    const reading = readPlacement(p, body, viewer);
    if (right === null || !reading) return null;
    // Only this body's own lines: the shorts of different bodies read too differently.
    const wrong = others(SIGNS, sign, 3, rng).map((s) => shortOf(body, s) as string);
    const place = body === 'asc' ? `${word} is ${f.name}` : `${word} in ${f.name}`;
    return {
      title,
      focus: { ...focus, sign },
      ask: firstFit(
        LIMITS.ask,
        `${w.cap} ${place}. Tradition says...`,
        `Their ${place}. Tradition says...`,
      ),
      right,
      wrong,
      // A slow planet's reading opens with a line about the whole generation, the same for
      // every sign: the reason for this answer starts after it.
      why:
        fitSentences(
          '',
          GENERATIONAL.includes(body)
            ? reading.tradition.replace(/^[^.]*\.\s*/, '')
            : reading.tradition,
          LIMITS.why,
        ) || `${right}.`,
    };
  }

  if (kind === 'do' && isIn(SCENARIO_BODIES, body)) {
    const s = SCENARIOS[w.self ? 'self' : 'care'][body][sign];
    const vars = { name: p.name };
    const right = asMove(s.right, p.name);
    const wrong = unhelpful(viewer, rng, 4)
      .map((u) => asMove(u, p.name))
      .filter((u) => u !== right)
      .slice(0, 3);
    return {
      title,
      focus: { ...focus, sign },
      ask: fill(s.ask, vars),
      right,
      wrong,
      why: fill(s.why, vars),
    };
  }

  if (kind === 'house' && isPlanet(body) && pl.house > 0) {
    const all = HOUSE_THEMES.map((_, i) => i + 1);
    return {
      title: 'YOUR HOUSES',
      focus,
      ask: `Which house holds ${w.low} ${word}?`,
      right: houseOption(pl.house),
      wrong: others(all, pl.house, 3, rng).map(houseOption),
      why: `${w.cap} ${word} is in ${w.low} ${ORDINALS[pl.house - 1]} house: ${HOUSE_THEMES[pl.house - 1]}.`,
    };
  }
  return null;
}

function kindOptions(kind: AspectId, rng: Rng): Pick<Parts, 'right' | 'wrong'> {
  return {
    right: ASPECT_FACTS[kind].name,
    wrong: others(ASPECTS, kind, 3, rng).map((k) => ASPECT_FACTS[k].name),
  };
}

function askChart(p: PersonChart, parts: readonly string[], rng: Rng): Parts | null {
  const [, , kind = '', key = ''] = parts;
  const w = whose(p);
  if (kind === 'element') {
    const el = p.chart.dominant;
    const option = (e: (typeof ELEMENTS)[number]): string => ELEMENT_NAMES[e];
    return {
      title: fitTitle(`${w.title} element`, 'Their element'),
      focus: { ...NO_FOCUS, person: p.id },
      ask: firstFit(
        LIMITS.ask,
        `${w.cap} strongest element is...`,
        'Their strongest element is...',
      ),
      right: option(el),
      wrong: ELEMENTS.map(option),
      why:
        fitSentences('', readElement(p, w.self ? 'self' : 'other').tradition, LIMITS.why) ||
        `${ELEMENT_NAMES[el]} signs hold the most.`,
    };
  }
  if (kind === 'ruler') {
    const ruler = p.chart.ruler;
    const reading = readRuler(p);
    if (!ruler || !reading) return null;
    return {
      title: 'YOUR CHART RULER',
      focus: { ...NO_FOCUS, person: p.id, bodies: ['asc'] },
      ask: 'Your chart ruler is...',
      right: BODY_FACTS[ruler].name,
      wrong: others(PLANETS, ruler, 3, rng).map((b) => BODY_FACTS[b].name),
      why:
        fitSentences('', reading.tradition, LIMITS.why) ||
        `${capital(theBody(ruler))} rules your rising sign.`,
    };
  }
  if (kind === 'aspect') {
    const pair = pairOf(key);
    const aspect = pair && p.chart.aspects.find((a) => a.a === pair[0] && a.b === pair[1]);
    if (!aspect) return null;
    const both = `Your ${bodyWord(aspect.a)} and ${bodyWord(aspect.b)}`;
    const word = kindWord(aspect.kind);
    return {
      title: 'YOUR ASPECTS',
      // Not `aspect`: the line on the wheel would be the answer.
      focus: { ...NO_FOCUS, person: p.id, bodies: [aspect.a, aspect.b] },
      ask: `${both} make a...`,
      ...kindOptions(aspect.kind, rng),
      why:
        `${both} are ${apart(aspect.kind)}: ${article(word)} ${word}. ` +
        `Tradition's word for it is ${ASPECT_FACTS[aspect.kind].feel}.`,
    };
  }
  return isBody(key) ? askBody(p, kind, key, rng) : null;
}

// --- The two of you ---

/** "Your Mars squares Sol's Moon": the pair screen's own wording, without the orb. */
function pairLine(aspect: Aspect, theirs: string): string {
  return aspectLine(aspect, ['Your', theirs])
    .replace(/ \([\d.]+\)$/, '')
    .replace('Rising sign', 'rising sign');
}

function askPair(
  you: PersonChart,
  other: PersonChart,
  parts: readonly string[],
  rng: Rng,
): Parts | null {
  const [, , kind = '', key = ''] = parts;
  const pair = pairOf(key);
  const aspect = pair && pairAspects(you, other).find((a) => a.a === pair[0] && a.b === pair[1]);
  if (!aspect) return null;
  const theirs = `${other.name}'s`;
  const title = fitTitle(`You and ${other.name}`, 'The two of you');
  const bodies: readonly BodyId[] = [aspect.a, aspect.b];
  const base: CardFocus = { ...NO_FOCUS, person: you.id, other: other.id, bodies };
  const word = kindWord(aspect.kind);
  const both = (t: string): string => `Your ${bodyWord(aspect.a)} and ${t} ${bodyWord(aspect.b)}`;

  if (kind === 'is') {
    return {
      title,
      focus: base,
      ask: firstFit(LIMITS.ask, `${both(theirs)} make a...`, `${both('their')} make a...`),
      ...kindOptions(aspect.kind, rng),
      why: firstFit(
        LIMITS.why,
        `${both(theirs)} are ${apart(aspect.kind)}: ${article(word)} ${word}.`,
        `${both('their')} are ${apart(aspect.kind)}: ${article(word)} ${word}.`,
      ),
    };
  }
  if (kind !== 'do' || !isIn(SYNASTRY_BODIES, aspect.a) || !isIn(SYNASTRY_BODIES, aspect.b)) {
    return null;
  }
  const a: SynBodyId = aspect.a;
  const b: SynBodyId = aspect.b;
  const text = SYNASTRY[synKey(a, b, SYNASTRY_BODIES)]?.[aspect.tone];
  if (!text) return null;
  const right = asMove(text.move, other.name);
  return {
    title,
    focus: { ...base, aspect: aspect.kind },
    ask: firstFit(
      LIMITS.ask,
      `${pairLine(aspect, theirs)}. Vesper suggests...`,
      `${pairLine(aspect, 'their')}. Vesper suggests...`,
    ),
    right,
    wrong: unhelpful('pair', rng, 4)
      .map((u) => asMove(u, other.name))
      .filter((u) => u !== right)
      .slice(0, 3),
    // The long form of the right answer, not a partner's variant of it.
    why: readSynastry(you, other, aspect, true).smallThing || right,
  };
}

/** The question for an item, its options shuffled with `rng`; null if the item doesn't exist. */
export function makeAsk(item: string, people: readonly PersonChart[], rng: Rng): Card | null {
  if (!itemExists(item, people)) return null;
  const parts = item.split('.');
  let made: Parts | null = null;
  if (parts[0] === 'z') {
    made = askZodiac(parts[1] ?? '', parts[2] ?? '', rng);
  } else {
    const who = personOf(people, idNumber(parts[1]));
    const you = playerOf(people);
    if (who && parts[0] === 'c') made = askChart(who, parts, rng);
    else if (who && you) made = askPair(you, who, parts, rng);
  }
  return made ? card(item, made, rng) : null;
}
