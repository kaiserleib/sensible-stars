// Which items and teach groups exist for a set of people (docs/design.md → "Items: what
// the scheduler tracks"). Pure. The player is the person with id 0.
import { synastry } from '../../astro';
import {
  ASPECTS,
  BODIES,
  PLANETS,
  SIGNS,
  type Aspect,
  type AspectId,
  type BodyId,
  type PlanetId,
  type SignId,
  type SynAspect,
} from '../../astro/types';
import { SKY_FACTS } from '../../content/skyfacts';
import { INNER_BODIES, OUTER_BODIES, SCENARIO_BODIES } from '../../content/types';
import { SIGN_FACTS } from '../../content/zodiac';
import type { PersonChart } from '../../sim/types';

/** The bodies whose sign and meaning the player learns: the ten planets and the rising sign. */
export const SIGN_BODIES: readonly BodyId[] = [...INNER_BODIES, ...OUTER_BODIES];
/** The bodies with a `z.planet` item. */
export const PLANET_CARD_BODIES: readonly BodyId[] = [...PLANETS, 'asc'];
/** How many natal aspects the player is asked about. */
export const ASPECT_ITEMS = 4;
/** The first house of each of the four house teach cards. */
export const HOUSE_CARDS = [1, 4, 7, 10] as const;

const SIGN_KINDS = ['ruler', 'glyph', 'season', 'opposite'] as const;

const isIn = <T extends string>(list: readonly T[], s: string | undefined): s is T =>
  s !== undefined && (list as readonly string[]).includes(s);

export const isSign = (s: string | undefined): s is SignId => isIn(SIGNS, s);
export const isBody = (s: string | undefined): s is BodyId => isIn(BODIES, s);
export const isPlanet = (s: string | undefined): s is PlanetId => isIn(PLANETS, s);
export const isAspectKind = (s: string | undefined): s is AspectId => isIn(ASPECTS, s);

/** A whole, plain number ("07" and "1e1" are not ids). */
export function idNumber(s: string | undefined): number {
  return s !== undefined && /^(0|[1-9]\d*)$/.test(s) ? Number(s) : -1;
}

export function playerOf(people: readonly PersonChart[]): PersonChart | null {
  return people.find((p) => p.id === 0) ?? null;
}

export function personOf(people: readonly PersonChart[], id: number): PersonChart | null {
  return people.find((p) => p.id === id) ?? null;
}

function buildZodiac(): string[] {
  const out: string[] = [];
  for (const kind of ['element', 'mode', ...SIGN_KINDS]) {
    for (const s of SIGNS) out.push(`z.${kind}.${s}`);
  }
  // Grouped as the design's table: z.element, z.mode, z.ruler, z.glyph, z.season, z.opposite.
  for (const b of PLANET_CARD_BODIES) out.push(`z.planet.${b}`);
  for (const p of PLANETS) out.push(`z.pglyph.${p}`);
  for (let n = 1; n <= 12; n++) out.push(`z.house.${n}`);
  for (const k of ASPECTS) out.push(`z.angle.${k}`);
  for (const k of ASPECTS) out.push(`z.feel.${k}`);
  SKY_FACTS.forEach((_, n) => out.push(`z.sky.${n}`));
  return out;
}

const ZODIAC: readonly string[] = buildZodiac();
const ZODIAC_SET: ReadonlySet<string> = new Set(ZODIAC);

/** The zodiac items, the same for everyone. */
export function zodiacItems(): string[] {
  return [...ZODIAC];
}

export function isZodiacItem(item: string): boolean {
  return ZODIAC_SET.has(item);
}

/** The natal aspects the player is asked about: the tightest among the ten planets. */
export function askedAspects(p: PersonChart): Aspect[] {
  return p.chart.aspects.filter((a) => isPlanet(a.a) && isPlanet(a.b)).slice(0, ASPECT_ITEMS);
}

/** The chart items (`c.<P>.…`) of one person: only for placements that are known. */
export function personItems(p: PersonChart): string[] {
  const self = p.id === 0;
  const pre = `c.${p.id}`;
  const pl = p.chart.placements;
  const bodies = (self ? SIGN_BODIES : INNER_BODIES).filter((b) => pl[b].known);
  const out: string[] = [];
  for (const b of bodies) out.push(`${pre}.sign.${b}`);
  for (const b of bodies) out.push(`${pre}.means.${b}`);
  for (const b of SCENARIO_BODIES) if (pl[b].known) out.push(`${pre}.do.${b}`);
  if (self) {
    for (const b of PLANETS) if (pl[b].known && pl[b].house > 0) out.push(`${pre}.house.${b}`);
    for (const a of askedAspects(p)) out.push(`${pre}.aspect.${a.a}-${a.b}`);
  }
  out.push(`${pre}.element`);
  if (self && p.chart.ruler && pl.asc.known) out.push(`${pre}.ruler`);
  return out;
}

/** The aspects between the player and someone else: `a` is the player's body. */
export function pairAspects(you: PersonChart, other: PersonChart): SynAspect[] {
  return you.id === other.id ? [] : synastry(you.chart, other.chart);
}

/** The synastry items (`s.<P>.…`) of the player and one other person. */
export function pairItems(you: PersonChart, other: PersonChart): string[] {
  const out: string[] = [];
  for (const a of pairAspects(you, other)) {
    out.push(`s.${other.id}.is.${a.a}-${a.b}`, `s.${other.id}.do.${a.a}-${a.b}`);
  }
  return out;
}

/** Every item that exists for these people. */
export function allItems(people: readonly PersonChart[]): string[] {
  const out = zodiacItems();
  const you = playerOf(people);
  for (const p of people) out.push(...personItems(p));
  if (you) for (const p of people) if (p.id !== 0) out.push(...pairItems(you, p));
  return out;
}

/** Whether an item exists for these people. */
export function itemExists(item: string, people: readonly PersonChart[]): boolean {
  if (item.startsWith('z.')) return isZodiacItem(item);
  const parts = item.split('.');
  const who = personOf(people, idNumber(parts[1]));
  if (!who) return false;
  if (parts[0] === 'c') return personItems(who).includes(item);
  const you = playerOf(people);
  return parts[0] === 's' && you !== null && pairItems(you, who).includes(item);
}

/**
 * The teach group that introduces an item, or null. A `c.<P>.house.<planet>` item's group
 * is the house the planet is in, so it needs `people`; every other id resolves without.
 */
export function groupOf(item: string, people?: readonly PersonChart[]): string | null {
  const parts = item.split('.');
  const [ns, a, b, c] = parts;
  if (ns === 'z' && parts.length === 3) {
    if (!isZodiacItem(item)) return null;
    if (a === 'element' && isSign(b)) return `g.element.${SIGN_FACTS[b].element}`;
    if (a === 'mode' && isSign(b)) return `g.mode.${SIGN_FACTS[b].mode}`;
    if (isSign(b)) return `g.sign.${b}`;
    if (a === 'planet' || a === 'pglyph') return `g.planet.${b}`;
    if (a === 'house') return `g.houses.${Math.floor((Number(b) - 1) / 3) * 3 + 1}`;
    if (a === 'angle' || a === 'feel') return `g.aspect.${b}`;
    return `g.sky.${b}`;
  }
  const id = idNumber(a);
  if (id < 0) return null;
  if (ns === 'c') {
    if (parts.length === 3) return b === 'element' || b === 'ruler' ? `g.c.${id}.${b}` : null;
    if (parts.length !== 4) return null;
    if ((b === 'sign' || b === 'means' || b === 'do') && isBody(c)) return `g.c.${id}.${c}`;
    if (b === 'aspect') return `g.c.${id}.aspect.${c}`;
    if (b === 'house' && isPlanet(c) && people) {
      const pl = personOf(people, id)?.chart.placements[c];
      return pl && pl.known && pl.house > 0 ? `g.c.${id}.house.${pl.house}` : null;
    }
    return null;
  }
  if (ns === 's' && parts.length === 4 && (b === 'is' || b === 'do')) return `g.s.${id}.${c}`;
  return null;
}

/** The items a teach group introduces: empty for a group that doesn't exist for these people. */
export function groupItems(group: string, people: readonly PersonChart[]): string[] {
  const parts = group.split('.');
  let from: readonly string[] = ZODIAC;
  if (parts[1] === 'c' || parts[1] === 's') {
    const who = personOf(people, idNumber(parts[2]));
    const you = playerOf(people);
    if (!who) return [];
    if (parts[1] === 'c') from = personItems(who);
    else from = you ? pairItems(you, who) : [];
  }
  return from.filter((it) => groupOf(it, people) === group);
}

/** The body an item or group is about (`c.0.sign.moon` → moon), or null. */
export function itemBody(item: string): BodyId | null {
  const last = item.split('.').pop();
  return isBody(last) ? last : null;
}

/** The two bodies of an `<a>-<b>` id part, or null. */
export function pairOf(key: string | undefined): readonly [BodyId, BodyId] | null {
  const [a, b, extra] = (key ?? '').split('-');
  return extra === undefined && isBody(a) && isBody(b) ? [a, b] : null;
}
