import { describe, expect, it } from 'vitest';
import { problems, type TextEntry } from '../../../tests/contentRules';
import { chartFromLongitudes } from '../../astro';
import { PLANETS, SIGNS, type BodyId } from '../../astro/types';
import { BRANCH, UNITS } from '../../content/course';
import { NAME_PROBE } from '../../content/limits';
import { INNER } from '../../content/readings/inner';
import { OUTER } from '../../content/readings/outer';
import { TONIGHT } from '../../content/timing';
import { SIGN_FACTS } from '../../content/zodiac';
import { createRng } from '../../engine/rng';
import { fixturePeople } from '../../sim/fixtures';
import type { Card, Memory, PersonChart } from '../../sim/types';
import {
  allItems,
  groupItems,
  groupOf,
  itemBody,
  lessonSpec,
  makeAsk,
  makeTeach,
  pairItems,
  personItems,
  stargazingSpec,
  tonightSpec,
  unitLessons,
  zodiacItems,
} from './index';

const SPREAD: Record<BodyId, number> = {
  sun: 12,
  moon: 133,
  mercury: 28,
  venus: 341,
  mars: 200,
  jupiter: 77,
  saturn: 255,
  uranus: 301,
  neptune: 318,
  pluto: 222,
  asc: 95,
  mc: 5,
  node: 160,
};

function person(
  id: number,
  name: string,
  lons: Partial<Record<BodyId, number>>,
  kind: PersonChart['kind'] = 'friend',
): PersonChart {
  return { id, name, kind, slot: id, chart: chartFromLongitudes(lons) };
}

function without(lons: Record<BodyId, number>, ...drop: BodyId[]): Partial<Record<BodyId, number>> {
  const out: Partial<Record<BodyId, number>> = { ...lons };
  for (const b of drop) delete out[b];
  return out;
}

function shifted(by: number): Record<BodyId, number> {
  const out = { ...SPREAD };
  for (const b of Object.keys(out) as BodyId[]) out[b] = (out[b] + by) % 360;
  return out;
}

function all(lon: number): Record<BodyId, number> {
  const out = { ...SPREAD };
  for (const b of Object.keys(out) as BodyId[]) out[b] = lon;
  return out;
}

/** Juniper and Sol: both timed, more than five aspects between them. */
const FIXTURE = fixturePeople();
/** No birth time and no Moon for the player; a timed friend with the widest name; an untimed relative. */
const UNTIMED: PersonChart[] = [
  person(0, 'Wren', without(SPREAD, 'asc', 'mc', 'moon')),
  person(3, NAME_PROBE, shifted(47), 'partner'),
  person(5, "Mary-Jo O'Dea", without(shifted(101), 'asc', 'mc'), 'family'),
];
/** Everything of the player's at 0 and of the other's at 15: no aspect between them in any orb. */
const APART: PersonChart[] = [
  person(0, 'Ash', all(0)),
  person(2, NAME_PROBE, all(15), 'colleague'),
];
const SETS: readonly (readonly [string, PersonChart[]])[] = [
  ['the fixtures', FIXTURE],
  ['no birth time', UNTIMED],
  ['nothing in orb', APART],
];
const SEEDS = ['a', 'b', 'c', 'd', 'e'];

function cardProblems(card: Card): string[] {
  const at = (field: string): string => `${card.id}.${field}`;
  const entries: TextEntry[] = [{ path: at('title'), text: card.title, limit: 'title' }];
  if (card.kind === 'ask') {
    entries.push({ path: at('ask'), text: card.ask, limit: 'ask' });
    entries.push({ path: at('why'), text: card.why, limit: 'why' });
    card.options.forEach((text, i) =>
      entries.push({ path: at(`options[${i}]`), text, limit: 'option', unhelpful: true }),
    );
  } else {
    entries.push({ path: at('body'), text: card.body, limit: 'teachBody' });
    if (card.affirmation) {
      entries.push({ path: at('affirmation'), text: card.affirmation, limit: 'affirmation' });
    }
    if (card.smallThing) {
      entries.push({ path: at('smallThing'), text: card.smallThing, limit: 'smallThing' });
    }
  }
  const out = entries.flatMap((e) => problems(e));
  if (card.title !== card.title.toUpperCase()) out.push(`${at('title')}: not capitals`);
  if (card.title.length > 30) out.push(`${at('title')}: ${card.title.length} characters`);
  for (const e of entries) if (/\{\w+\}/.test(e.text)) out.push(`${e.path}: unfilled "${e.text}"`);
  return out;
}

describe('items', () => {
  it('has the 125 zodiac items, each once', () => {
    const z = zodiacItems();
    expect(z).toHaveLength(125);
    expect(new Set(z).size).toBe(125);
    const count = (kind: string): number => z.filter((it) => it.startsWith(`z.${kind}.`)).length;
    expect(
      ['element', 'mode', 'ruler', 'glyph', 'season', 'opposite', 'planet', 'pglyph'].map(count),
    ).toEqual([12, 12, 12, 12, 12, 12, 11, 10]);
    expect(['house', 'angle', 'feel', 'sky'].map(count)).toEqual([12, 5, 5, 10]);
  });

  it('counts a timed player at 42, another person at 17 and a pair at 10', () => {
    const [juniper, sol] = FIXTURE as [PersonChart, PersonChart];
    expect(personItems(juniper)).toHaveLength(42);
    expect(personItems(sol)).toHaveLength(17);
    expect(pairItems(juniper, sol)).toHaveLength(10);
    const everything = allItems(FIXTURE);
    expect(everything).toHaveLength(125 + 42 + 17 + 10);
    expect(new Set(everything).size).toBe(everything.length);
  });

  it('gives another person nothing about the slow planets, houses, aspects or a ruler', () => {
    const items = personItems(FIXTURE[1] as PersonChart);
    expect(items.filter((it) => /jupiter|saturn|uranus|neptune|pluto/.test(it))).toEqual([]);
    expect(items.filter((it) => /\.(house|aspect|ruler)/.test(it))).toEqual([]);
    expect(items).toContain('c.1.do.mars');
    expect(items).toContain('c.1.means.asc');
  });

  it('drops exactly the rising sign, the houses and the ruler without a birth time', () => {
    const timed = personItems(person(0, 'Wren', SPREAD));
    const untimed = personItems(person(0, 'Wren', without(SPREAD, 'asc', 'mc')));
    const gone = timed.filter((it) => !untimed.includes(it));
    expect(gone).toEqual([
      'c.0.sign.asc',
      'c.0.means.asc',
      ...PLANETS.map((p) => `c.0.house.${p}`),
      'c.0.ruler',
    ]);
    expect(untimed.filter((it) => !timed.includes(it))).toEqual([]);
  });

  it('drops an unknown Moon from the sign, meaning and scenario items', () => {
    const items = personItems(UNTIMED[0] as PersonChart);
    expect(items.filter((it) => it.endsWith('.moon'))).toEqual([]);
    expect(items.filter((it) => it.includes('moon-') || it.includes('-moon'))).toEqual([]);
    // 9 signs, 9 meanings, 3 scenarios, 4 aspects, the element.
    expect(items).toHaveLength(9 + 9 + 3 + 4 + 1);
    // Someone else without a time: five bodies' signs and meanings, four scenarios, the element.
    expect(personItems(UNTIMED[2] as PersonChart)).toHaveLength(5 + 5 + 4 + 1);
  });

  it('always finds a pair at least two aspects, and none between a person and themselves', () => {
    const [ash, other] = APART as [PersonChart, PersonChart];
    expect(pairItems(ash, other)).toHaveLength(4);
    expect(pairItems(ash, ash)).toEqual([]);
    expect(allItems([other]).some((it) => it.startsWith('s.'))).toBe(false);
  });

  it.each(SETS)('groupOf round-trips for %s', (_, people) => {
    for (const item of allItems(people)) {
      const group = groupOf(item, people);
      expect(group, item).not.toBeNull();
      expect(groupItems(group as string, people), item).toContain(item);
    }
  });

  it('groups the zodiac as the design says', () => {
    expect(groupItems('g.sign.leo', FIXTURE)).toEqual([
      'z.ruler.leo',
      'z.glyph.leo',
      'z.season.leo',
      'z.opposite.leo',
    ]);
    expect(groupItems('g.element.fire', FIXTURE)).toEqual([
      'z.element.aries',
      'z.element.leo',
      'z.element.sagittarius',
    ]);
    expect(groupItems('g.mode.fixed', FIXTURE)).toHaveLength(4);
    expect(groupItems('g.planet.venus', FIXTURE)).toEqual(['z.planet.venus', 'z.pglyph.venus']);
    expect(groupItems('g.planet.asc', FIXTURE)).toEqual(['z.planet.asc']);
    expect(groupItems('g.houses.4', FIXTURE)).toEqual(['z.house.4', 'z.house.5', 'z.house.6']);
    expect(groupItems('g.aspect.square', FIXTURE)).toEqual(['z.angle.square', 'z.feel.square']);
    expect(groupItems('g.sky.3', FIXTURE)).toEqual(['z.sky.3']);
    expect(groupItems('g.c.0.moon', FIXTURE)).toEqual([
      'c.0.sign.moon',
      'c.0.means.moon',
      'c.0.do.moon',
    ]);
    expect(groupItems('g.c.0.sun', FIXTURE)).toEqual(['c.0.sign.sun', 'c.0.means.sun']);
    expect(groupItems('g.c.0.element', FIXTURE)).toEqual(['c.0.element']);
    expect(groupItems('g.c.0.ruler', FIXTURE)).toEqual(['c.0.ruler']);
    expect(groupOf('c.0.house.sun')).toBeNull();
    // Juniper's rising sign is Virgo, so her Cancer Sun and Mercury share the 11th house.
    expect(groupOf('c.0.house.sun', FIXTURE)).toBe('g.c.0.house.11');
    expect(groupItems('g.c.0.house.11', FIXTURE)).toEqual(['c.0.house.sun', 'c.0.house.mercury']);
  });

  it('has no group for what does not exist', () => {
    for (const g of ['g.c.1.jupiter', 'g.c.1.ruler', 'g.c.7.sun', 'g.s.0.sun-sun', 'g.sign.nope']) {
      expect(groupItems(g, FIXTURE), g).toEqual([]);
      expect(makeTeach(g, FIXTURE), g).toBeNull();
    }
    for (const it of ['z.element.nope', 'z.sky.10', 'z.house.13', 'c.x.element', 'nonsense', '']) {
      expect(groupOf(it, FIXTURE), it).toBeNull();
    }
  });

  it('names the body an item is about', () => {
    expect(itemBody('c.0.sign.moon')).toBe('moon');
    expect(itemBody('c.0.house.mars')).toBe('mars');
    expect(itemBody('z.pglyph.venus')).toBe('venus');
    expect(itemBody('g.c.2.asc')).toBe('asc');
    expect(itemBody('c.0.element')).toBeNull();
    expect(itemBody('z.element.leo')).toBeNull();
    expect(itemBody('s.1.is.mars-moon')).toBeNull();
  });
});

describe('makeAsk', () => {
  it.each(SETS)('makes a sound card for every item of %s', (_, people) => {
    const bad: string[] = [];
    for (const seed of SEEDS) {
      const rng = createRng(seed);
      for (const item of allItems(people)) {
        const card = makeAsk(item, people, rng);
        if (!card) {
          bad.push(`${item}: no card`);
          continue;
        }
        expect(card).toMatchObject({ kind: 'ask', id: item, covers: [item] });
        const n = card.options.length;
        if (n < 2 || n > 4) bad.push(`${item}: ${n} options`);
        if (new Set(card.options).size !== n) bad.push(`${item}: repeated option`);
        if (!(card.correct >= 0 && card.correct < n)) bad.push(`${item}: correct ${card.correct}`);
        bad.push(...cardProblems(card));
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });

  it('gives four options wherever the design lists four', () => {
    const rng = createRng('four');
    for (const [, people] of SETS) {
      for (const item of allItems(people)) {
        const want = item.startsWith('z.mode.') ? 3 : 4;
        expect(makeAsk(item, people, rng)?.options, item).toHaveLength(want);
      }
    }
  });

  it('is the same card for the same seed, and shuffles between seeds', () => {
    const places = new Set<number>();
    for (const item of allItems(FIXTURE)) {
      const a = makeAsk(item, FIXTURE, createRng(`s${item}`));
      expect(makeAsk(item, FIXTURE, createRng(`s${item}`))).toEqual(a);
    }
    for (const seed of SEEDS) {
      places.add(makeAsk('z.element.leo', FIXTURE, createRng(seed))?.correct ?? -1);
    }
    expect(places.size).toBeGreaterThan(1);
  });

  it('asks the facts as the design words them', () => {
    const ask = (item: string): Card => makeAsk(item, FIXTURE, createRng('q')) as Card;
    const right = (item: string): string => {
      const c = ask(item);
      return c.options[c.correct] as string;
    };
    expect(ask('z.element.leo').ask).toBe('What element is Leo?');
    expect([...ask('z.element.leo').options].sort()).toEqual(['Air', 'Earth', 'Fire', 'Water']);
    expect(right('z.element.leo')).toBe('Fire');
    expect(ask('z.element.leo').focus.sign).toBe('leo');
    expect(right('z.mode.leo')).toBe('Fixed');
    expect(right('z.ruler.leo')).toBe('Sun');
    expect(ask('z.ruler.leo').why).toBe('The Sun rules Leo.');
    expect(ask('z.glyph.leo')).toMatchObject({ sprite: 'gl_leo', ask: 'Whose glyph is this?' });
    expect(ask('z.glyph.leo').focus.sign).toBeNull();
    expect(right('z.season.leo')).toBe('Jul 23 - Aug 22');
    expect(right('z.opposite.leo')).toBe('Aquarius');
    expect(ask('z.opposite.leo').options).not.toContain('Leo');
    expect(ask('z.planet.venus').ask).toBe('Venus stands for...');
    expect(ask('z.planet.sun').ask).toBe('The Sun stands for...');
    expect(ask('z.planet.asc').ask).toBe('The rising sign stands for...');
    expect(right('z.planet.venus')).toBe('how you love and what you enjoy');
    expect(ask('z.pglyph.mars')).toMatchObject({ sprite: 'gp_mars', ask: 'Which planet is this?' });
    expect(ask('z.house.4').ask).toBe('The 4th house is about...');
    expect(right('z.house.4')).toBe('home and family');
    expect(ask('z.angle.square').ask).toBe('How far apart are two planets in a square?');
    expect(right('z.angle.square')).toBe('90 degrees');
    expect(ask('z.angle.opposition').ask).toContain('an opposition');
    expect(ask('z.feel.square').ask).toBe('A square feels like...');
    expect(right('z.feel.square')).toBe('friction');
    expect(right('z.sky.0')).toBe('As weather: a mood that passes');
  });

  it('asks about a chart by "Your" and by name', () => {
    const ask = (item: string): Card => makeAsk(item, FIXTURE, createRng('q')) as Card;
    const right = (c: Card): string => c.options[c.correct] as string;
    // Juniper: Sun 95 (Cancer), Moon 275 (Capricorn), rising 155 (Virgo), Mars 185 (Libra).
    const moon = ask('c.0.sign.moon');
    expect(moon).toMatchObject({ ask: 'Your Moon is in...', title: 'YOUR MOON' });
    expect(right(moon)).toBe('Capricorn');
    expect(moon.focus).toMatchObject({ person: -1, bodies: [] });
    expect(ask('c.0.sign.asc').ask).toBe('Your rising sign is...');
    expect(ask('c.1.sign.moon')).toMatchObject({ ask: "Sol's Moon is in...", title: "SOL'S MOON" });
    expect(ask('c.0.means.moon').ask).toBe('Your Moon in Capricorn. Tradition says...');
    expect(right(ask('c.0.means.moon'))).toBe(INNER.moon.capricorn.short);
    expect(right(ask('c.0.means.pluto'))).toBe(OUTER.pluto.sagittarius.short);
    expect(ask('c.1.means.sun').ask).toBe("Sol's Sun in Scorpio. Tradition says...");
    expect(ask('c.0.do.moon').ask).toMatch(/^Your Moon is in Capricorn and /);
    expect(ask('c.1.do.moon').ask).toMatch(/^Sol's Moon is in Aries and /);
    expect(ask('c.0.house.mars').ask).toBe('Which house holds your Mars?');
    expect(right(ask('c.0.house.mars'))).toBe('2nd: money and what you value');
    expect(ask('c.0.element').ask).toBe('Your strongest element is...');
    expect(ask('c.1.element').ask).toBe("Sol's strongest element is...");
    expect(right(ask('c.0.ruler'))).toBe('Mercury');
    expect(ask('c.0.ruler').why).toMatch(/^Mercury rules Virgo, your rising sign/);
    const aspect = personItems(FIXTURE[0] as PersonChart).find((it) => it.includes('.aspect.'));
    expect(ask(aspect as string).ask).toMatch(/^Your \w+ and \w+ make a\.\.\.$/);
    const pair = pairItems(FIXTURE[0] as PersonChart, FIXTURE[1] as PersonChart);
    expect(ask(pair[0] as string).ask).toMatch(/^Your [\w ]+ and Sol's [\w ]+ make a\.\.\.$/);
    expect(ask(pair[0] as string).focus).toMatchObject({ person: 0, other: 1 });
    expect(ask(pair[1] as string).ask).toMatch(/^Your .* Sol's .*\. Vesper suggests\.\.\.$/);
    expect(ask(pair[1] as string).title).toBe('YOU AND SOL');
  });

  it("offers a sign's opposite and a neighbour among the wrong signs", () => {
    const name = (i: number): string =>
      SIGN_FACTS[SIGNS[(i + 12) % 12] as (typeof SIGNS)[number]].name;
    for (const seed of SEEDS) {
      const card = makeAsk('c.0.sign.moon', FIXTURE, createRng(seed)) as Card;
      expect(card.options).toContain('Cancer');
      const at = SIGNS.indexOf('capricorn');
      expect(card.options.includes(name(at - 1)) || card.options.includes(name(at + 1))).toBe(true);
    }
  });

  it("draws a meaning's wrong options from the same body", () => {
    const rising = Object.values(INNER.asc).map((r) => r.short);
    const saturn = Object.values(OUTER.saturn).map((r) => r.short);
    for (const seed of SEEDS) {
      const rng = createRng(seed);
      for (const o of (makeAsk('c.0.means.asc', FIXTURE, rng) as Card).options) {
        expect(rising).toContain(o);
      }
      for (const o of (makeAsk('c.0.means.saturn', FIXTURE, rng) as Card).options) {
        expect(saturn).toContain(o);
      }
    }
  });

  it('teaches, asks and explains the same small thing for a partner as for anyone', () => {
    // Sol is a partner, and Venus sextile Moon has a partner's small thing of its own: the
    // lesson's card, the right option and the `why` must still all be the plain one.
    const item = allItems(FIXTURE).find((it) => it === 's.1.do.venus-moon');
    expect(item).toBeDefined();
    const card = makeAsk(item!, FIXTURE, createRng('pair')) as Card;
    const taught = makeTeach(groupOf(item!, FIXTURE)!, FIXTURE) as Card;
    expect(card.why).toBe(taught.smallThing);
    expect(card.why).toContain('one small comfort');
    expect(card.options[card.correct]).toContain('one small comfort');
  });

  it('names the element itself in an element question, as the question asks', () => {
    const card = makeAsk('c.0.element', FIXTURE, createRng('el')) as Card;
    expect([...card.options].sort()).toEqual(['Air', 'Earth', 'Fire', 'Water']);
  });

  it('explains a slow planet by its sign, not by the line every sign shares', () => {
    for (const body of ['uranus', 'neptune', 'pluto']) {
      const card = makeAsk(`c.0.means.${body}`, FIXTURE, createRng('gen')) as Card;
      expect(card.why, body).not.toMatch(/^You share this/);
      expect(card.why.length, body).toBeGreaterThan(20);
    }
  });

  it('does not mark the right move by its full stop', () => {
    const rng = createRng('stop');
    for (const [, people] of SETS) {
      for (const item of allItems(people).filter((it) => /^[cs]\.\d+\.do\./.test(it))) {
        for (const o of (makeAsk(item, people, rng) as Card).options) {
          expect(o.endsWith('.'), `${item}: ${o}`).toBe(false);
        }
      }
    }
  });

  it('falls back to "their" when a long name would not fit', () => {
    const items = allItems(UNTIMED).filter((it) => it.startsWith('s.3.do.'));
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      const card = makeAsk(item, UNTIMED, createRng('n')) as Card;
      expect(card.ask).toMatch(/^Your .* (MMMMMMMMMMMM's|their) .*\. Vesper suggests\.\.\.$/);
    }
  });

  it('makes nothing for an item that does not exist for these people', () => {
    const rng = createRng('none');
    for (const item of [
      'c.1.sign.jupiter',
      'c.1.ruler',
      'c.1.house.sun',
      'c.7.element',
      'c.0.sign.node',
      'c.0.aspect.sun-sun',
      's.1.is.sun-node',
      's.0.is.sun-sun',
      'z.element.nope',
      'g.element.fire',
      '',
    ]) {
      expect(makeAsk(item, FIXTURE, rng), item).toBeNull();
    }
    expect(makeAsk('c.0.sign.asc', UNTIMED, rng)).toBeNull();
    expect(makeAsk('c.0.sign.moon', UNTIMED, rng)).toBeNull();
    expect(makeAsk('c.0.house.sun', UNTIMED, rng)).toBeNull();
    expect(makeAsk('c.0.ruler', UNTIMED, rng)).toBeNull();
    expect(makeAsk('c.0.element', [], rng)).toBeNull();
  });
});

function paths(people: readonly PersonChart[]): string[] {
  const out = unitLessons(people);
  for (const p of people) if (p.id !== 0) out.push(...unitLessons(people, p.id));
  return out;
}

describe('makeTeach', () => {
  it.each(SETS)('makes a sound card for every group of every lesson of %s', (_, people) => {
    const everything = new Set(allItems(people));
    const bad: string[] = [];
    let cards = 0;
    for (const id of paths(people)) {
      for (const group of lessonSpec(id, people)?.groups ?? []) {
        const card = makeTeach(group, people);
        if (!card) {
          bad.push(`${id} ${group}: no card`);
          continue;
        }
        cards++;
        expect(card).toMatchObject({ kind: 'teach', id: group, options: [], correct: -1 });
        expect(card.covers.length, group).toBeGreaterThan(0);
        for (const it of card.covers) if (!everything.has(it)) bad.push(`${group} covers ${it}`);
        expect(card.covers).toEqual(groupItems(group, people));
        bad.push(...cardProblems(card));
      }
    }
    expect(bad).toEqual([]);
    expect(cards).toBeGreaterThan(40);
  });

  it.each(SETS)('makes a card for the group of every item of %s', (_, people) => {
    for (const item of allItems(people)) {
      const card = makeTeach(groupOf(item, people) as string, people);
      expect(card?.covers, item).toContain(item);
      expect(cardProblems(card as Card), item).toEqual([]);
    }
  });

  it('carries the glyph, the title and the focus', () => {
    const teach = (g: string): Card => makeTeach(g, FIXTURE) as Card;
    expect(teach('g.sign.leo')).toMatchObject({ title: 'LEO', sprite: 'gl_leo' });
    expect(teach('g.sign.leo').focus.sign).toBe('leo');
    expect(teach('g.element.fire')).toMatchObject({ title: 'THE FIRE SIGNS', sprite: null });
    expect(teach('g.mode.fixed').title).toBe('THE FIXED SIGNS');
    expect(teach('g.planet.sun')).toMatchObject({ title: 'THE SUN', sprite: 'gp_sun' });
    expect(teach('g.planet.venus').title).toBe('VENUS');
    expect(teach('g.planet.asc').title).toBe('THE RISING SIGN');
    expect(teach('g.houses.7').title).toBe('HOUSES 7 TO 9');
    expect(teach('g.aspect.square')).toMatchObject({ title: 'THE SQUARE', sprite: 'ga_square' });
    expect(teach('g.sky.0').title).toBe('WHAT A TRANSIT IS');
    expect(teach('g.c.0.moon')).toMatchObject({
      title: 'YOUR MOON IN CAPRICORN',
      body: INNER.moon.capricorn.tradition,
      affirmation: INNER.moon.capricorn.affirmation,
      smallThing: INNER.moon.capricorn.smallThing,
      focus: { person: 0, other: -1, bodies: ['moon'], sign: 'capricorn', aspect: null },
    });
    expect(teach('g.c.1.moon')).toMatchObject({
      title: "SOL'S MOON",
      smallThing: INNER.moon.aries.care.replace('{name}', 'Sol'),
    });
    expect(teach('g.c.0.house.11')).toMatchObject({ title: 'YOUR 11TH HOUSE' });
    expect(teach('g.c.0.house.11').focus.bodies).toEqual(['sun', 'mercury']);
    expect(teach('g.c.0.ruler').focus.bodies).toEqual(['mercury']);
    expect(teach('g.c.0.element').title).toMatch(/^MOSTLY /);
    const pair = groupOf(
      pairItems(FIXTURE[0] as PersonChart, FIXTURE[1] as PersonChart)[0] as string,
    ) as string;
    expect(teach(pair).focus).toMatchObject({ person: 0, other: 1 });
    expect(teach(pair).focus.bodies).toHaveLength(2);
    expect(teach(pair).focus.aspect).not.toBeNull();
  });
});

describe('lessonSpec and unitLessons', () => {
  it('lists every lesson of a timed chart, each unit ending with its Checkpoint', () => {
    const want: string[] = [];
    UNITS.forEach((u, i) => {
      u.lessons.forEach((_, n) => want.push(`u${i + 1}.${n + 1}`));
      want.push(`u${i + 1}.cp`);
    });
    expect(unitLessons(FIXTURE)).toEqual(want);
    expect(unitLessons(FIXTURE, 1)).toEqual([
      'p1.1.1',
      'p1.1.2',
      'p1.1.cp',
      'p1.2.1',
      'p1.2.2',
      'p1.2.cp',
    ]);
    expect(BRANCH).toHaveLength(2);
  });

  it.each(SETS)('gives every lesson of %s a pool of real items', (_, people) => {
    const everything = new Set(allItems(people));
    const ids = paths(people);
    expect(ids.length).toBeGreaterThan(20);
    for (const id of ids) {
      const spec = lessonSpec(id, people);
      expect(spec, id).not.toBeNull();
      if (!spec) continue;
      expect(spec.id).toBe(id);
      expect(spec.pool.length, id).toBeGreaterThan(0);
      expect(new Set(spec.pool).size, id).toBe(spec.pool.length);
      for (const it of [...spec.pool, ...spec.review]) expect(everything.has(it), it).toBe(true);
      for (const it of spec.review) expect(spec.pool, id).not.toContain(it);
      if (id.endsWith('.cp')) {
        expect(spec).toMatchObject({ kind: 'checkpoint', groups: [], questions: 12, strikes: 3 });
      } else {
        expect(spec).toMatchObject({ kind: 'lesson', questions: 10, strikes: 0 });
        expect(spec.groups.length, id).toBeGreaterThan(0);
        // Everything a lesson teaches can be asked in it.
        for (const g of spec.groups) {
          for (const it of groupItems(g, people)) expect(spec.pool, `${id} ${g}`).toContain(it);
        }
      }
    }
  });

  it('resolves the main path for the fixtures', () => {
    const spec = (id: string) => lessonSpec(id, FIXTURE)!;
    expect(spec('u1.1')).toMatchObject({
      unit: 1,
      person: 0,
      title: 'Your big three',
      groups: ['g.planet.sun', 'g.c.0.sun', 'g.planet.moon', 'g.c.0.moon'],
      review: [],
    });
    expect(spec('u1.1').pool).toEqual([
      'z.planet.sun',
      'z.pglyph.sun',
      'c.0.sign.sun',
      'c.0.means.sun',
      'z.planet.moon',
      'z.pglyph.moon',
      'c.0.sign.moon',
      'c.0.means.moon',
      'c.0.do.moon',
    ]);
    expect(spec('u1.2').groups).toEqual(['g.planet.asc', 'g.c.0.asc', 'g.c.0.element']);
    // A later lesson keeps the earlier lessons' items.
    expect(spec('u1.2').pool).toHaveLength(13);
    expect([...spec('u1.cp').pool].sort()).toEqual([...spec('u1.2').pool].sort());
    expect(spec('u1.cp').title).toBe('Your big three: Checkpoint');
    expect(spec('u2.1').pool).toHaveLength(12);
    expect(spec('u2.2').pool).toHaveLength(24);
    expect(spec('u2.1').review).toEqual(spec('u1.cp').pool);
    expect(spec('u3.cp').pool).toHaveLength(48);
    expect(spec('u3.1').pool).toHaveLength(12);
    expect(spec('u3.4').pool).toHaveLength(48);
    expect(spec('u4.cp').pool).toHaveLength(15);
    // Juniper's ten planets sit in nine houses: the six fullest get a card, then the ruler.
    expect(spec('u5.3').groups).toEqual([
      'g.c.0.house.11',
      'g.c.0.house.2',
      'g.c.0.house.3',
      'g.c.0.house.4',
      'g.c.0.house.5',
      'g.c.0.house.6',
      'g.c.0.ruler',
    ]);
    expect(spec('u5.cp').pool).toHaveLength(12 + 10 + 1);
    expect(spec('u6.2').groups).toHaveLength(2 + 4);
    expect(spec('u6.cp').pool).toHaveLength(5 + 5 + 4);
    expect(spec('u7.cp').pool).toHaveLength(20);
    expect(spec('u8.1').groups).toHaveLength(5);
    expect(spec('u8.cp').pool).toHaveLength(10);
    // Every earlier unit's pool, and nothing from this one.
    expect(spec('u8.cp').review).toHaveLength(13 + 24 + 48 + 15 + 23 + 14 + 20);
  });

  it("resolves a person's branch", () => {
    const spec = (id: string) => lessonSpec(id, FIXTURE)!;
    expect(spec('p1.1.1')).toMatchObject({
      unit: 1,
      person: 1,
      title: "Sol's chart",
      groups: ['g.c.1.sun', 'g.c.1.moon'],
    });
    expect(spec('p1.1.2').groups).toEqual([
      'g.c.1.asc',
      'g.c.1.mercury',
      'g.c.1.venus',
      'g.c.1.mars',
      'g.c.1.element',
    ]);
    expect(spec('p1.1.cp').pool).toHaveLength(17);
    expect(spec('p1.1.1').review).toEqual(personItems(FIXTURE[0] as PersonChart));
    expect(spec('p1.2.1').groups).toHaveLength(3);
    expect(spec('p1.2.2').groups).toHaveLength(2);
    expect(spec('p1.2.1').pool).toHaveLength(6);
    expect(spec('p1.2.cp').pool).toHaveLength(10);
    expect(spec('p1.2.cp').title).toBe('The two of you: Checkpoint');
    expect(spec('p1.2.1').review).toHaveLength(17 + 42);
  });

  it('drops what a chart without a birth time cannot have', () => {
    expect(lessonSpec('u1.2', UNTIMED)?.groups).toEqual(['g.c.0.element']);
    // The Moon's sign is not known either, so only its planet card is left.
    expect(lessonSpec('u1.1', UNTIMED)?.groups).toEqual([
      'g.planet.sun',
      'g.c.0.sun',
      'g.planet.moon',
    ]);
    expect(lessonSpec('u5.3', UNTIMED)).toBeNull();
    expect(unitLessons(UNTIMED).filter((id) => id.startsWith('u5'))).toEqual([
      'u5.1',
      'u5.2',
      'u5.cp',
    ]);
    expect(lessonSpec('u5.cp', UNTIMED)?.pool).toHaveLength(12);
    // The rising sign's own fact goes with it, from the pools and from review.
    expect(lessonSpec('u1.cp', UNTIMED)?.pool).not.toContain('z.planet.asc');
    expect(lessonSpec('u8.cp', UNTIMED)?.review).not.toContain('z.planet.asc');
    expect(lessonSpec('u8.cp', FIXTURE)?.review).toContain('z.planet.asc');
    expect(unitLessons(UNTIMED)).toHaveLength(unitLessons(FIXTURE).length - 1);
    // An untimed relative has no rising sign to teach.
    expect(lessonSpec('p5.1.2', UNTIMED)?.groups).toEqual([
      'g.c.5.mercury',
      'g.c.5.venus',
      'g.c.5.mars',
      'g.c.5.element',
    ]);
  });

  it('gives a pair with nothing in orb one lesson on its two closest aspects', () => {
    expect(unitLessons(APART, 2)).toEqual(['p2.1.1', 'p2.1.2', 'p2.1.cp', 'p2.2.1', 'p2.2.cp']);
    expect(lessonSpec('p2.2.1', APART)?.groups).toHaveLength(2);
    expect(lessonSpec('p2.2.2', APART)).toBeNull();
    expect(lessonSpec('p2.2.cp', APART)?.pool).toHaveLength(4);
  });

  it('has no spec for anything that is not a lesson of these people', () => {
    for (const id of [
      'tonight',
      'stargazing',
      'nonsense',
      'u0.1',
      'u9.1',
      'u1.3',
      'u1.0',
      'p0.1.1',
    ]) {
      expect(lessonSpec(id, FIXTURE), id).toBeNull();
    }
    for (const id of ['p2.1.1', 'p1.3.1', 'p1.1.3']) expect(lessonSpec(id, FIXTURE), id).toBeNull();
    expect(unitLessons(FIXTURE, 9)).toEqual([]);
    expect(unitLessons(FIXTURE, 0)).toEqual([]);
  });
});

describe('tonightSpec and stargazingSpec', () => {
  const today = 20800;

  it('is null when nothing is due', () => {
    expect(tonightSpec(FIXTURE, {}, today)).toBeNull();
    const later: Memory = { 'z.element.leo': { s: 2, due: today + 1, seen: 1, wrong: 0 } };
    expect(tonightSpec(FIXTURE, later, today)).toBeNull();
    // An item of someone who is no longer on the list is not asked.
    const gone: Memory = { 'c.4.element': { s: 2, due: today - 1, seen: 1, wrong: 0 } };
    expect(tonightSpec(FIXTURE, gone, today)).toBeNull();
  });

  it('takes the most overdue first and stops at the cap', () => {
    const items = allItems(FIXTURE);
    const memory: Memory = {};
    // Twenty due items, the later in the list the longer overdue; one not yet due.
    items.slice(0, 20).forEach((it, i) => {
      memory[it] = { s: 2, due: today - i, seen: 1, wrong: 0 };
    });
    memory[items[30] as string] = { s: 3, due: today + 2, seen: 1, wrong: 0 };
    const spec = tonightSpec(FIXTURE, memory, today)!;
    expect(spec).toMatchObject({ id: 'tonight', kind: 'tonight', groups: [], strikes: 0 });
    expect(spec.pool).toHaveLength(TONIGHT.reviewMax);
    expect(spec.pool).toEqual(items.slice(5, 20).reverse());
    expect(spec.questions).toBe(TONIGHT.reviewMax);

    const two: Memory = {
      'c.0.sign.moon': { s: 1, due: today, seen: 1, wrong: 1 },
      'z.sky.3': { s: 4, due: today - 9, seen: 5, wrong: 0 },
    };
    expect(tonightSpec(FIXTURE, two, today)).toMatchObject({
      pool: ['z.sky.3', 'c.0.sign.moon'],
      questions: 2,
    });
  });

  it('goes stargazing over everything already met', () => {
    const memory: Memory = {
      'z.sky.3': { s: 4, due: today + 9, seen: 5, wrong: 0 },
      'c.0.sign.moon': { s: 1, due: today, seen: 1, wrong: 1 },
      'z.sky.4': { s: 0, due: 0, seen: 0, wrong: 0 },
      'c.4.element': { s: 3, due: today, seen: 2, wrong: 0 },
    };
    expect(stargazingSpec(FIXTURE, memory)).toMatchObject({
      id: 'stargazing',
      kind: 'stargazing',
      pool: ['z.sky.3', 'c.0.sign.moon'],
      questions: 0,
      strikes: 3,
    });
    expect(stargazingSpec(FIXTURE, {}).pool).toHaveLength(allItems(FIXTURE).length);
  });
});
