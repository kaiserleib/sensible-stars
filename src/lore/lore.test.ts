import { describe, expect, it } from 'vitest';
import { chartFromLongitudes, signIndex, skyOf, synastry, transits } from '../astro';
import {
  ASPECTS,
  BODIES,
  SIGNS,
  SYNASTRY_BODIES,
  type Aspect,
  type BodyId,
  type Sky,
  type SynAspect,
} from '../astro/types';
import { AFFIRMATIONS } from '../content/affirmations';
import { DAILY } from '../content/daily';
import { JOURNAL_TEXT } from '../content/journal';
import { LIMITS, NAME_PROBE } from '../content/limits';
import { ASPECT_TEXT } from '../content/readings/aspects';
import { HOUSES } from '../content/readings/houses';
import { INNER } from '../content/readings/inner';
import { OUTER } from '../content/readings/outer';
import { SCENARIOS } from '../content/scenarios';
import { SMALL_THINGS } from '../content/smallThings';
import { SYNASTRY } from '../content/synastry';
import { TEACH } from '../content/teach';
import { INNER_BODIES, OUTER_BODIES, synKey } from '../content/types';
import { ASPECT_FACTS, HOUSE_THEMES } from '../content/zodiac';
import { createRng } from '../engine/rng';
import { fill, wrapText } from '../gfx/wrap';
import { fixturePeople, fixtureSky } from '../sim/fixtures';
import type { PersonChart } from '../sim/types';
import {
  aspectLine,
  fitSentences,
  journalPrompt,
  journalPromptText,
  nextJournalPrompt,
  placementLine,
  readAspect,
  readElement,
  readHouse,
  readPlacement,
  readRuler,
  readSynastry,
  smallThingText,
  themeProse,
  tonightReading,
  unhelpful,
  type Reading,
} from './index';

// These assert which table rows a reading is made of and how it is put together, never
// the wording, so they hold when the words are edited.

const [you, sol] = fixturePeople() as [PersonChart, PersonChart];
const DAY = 20800;

/** Every body at the middle of sign `i`, the rising sign too. */
function allIn(i: number): PersonChart {
  const lons: Partial<Record<BodyId, number>> = {};
  for (const b of BODIES) lons[b] = i * 30 + 15;
  return { ...you, chart: chartFromLongitudes(lons) };
}

const named = (p: PersonChart, name: string): PersonChart => ({ ...p, name });
const timeless: PersonChart = {
  ...you,
  chart: chartFromLongitudes({ sun: 95, mars: 185 }, { timeKnown: false }),
};

const oneLine = (title: string): boolean => wrapText(title, LIMITS.title.width).length === 1;

function clean(r: Reading): void {
  for (const text of Object.values(r)) expect(text).not.toMatch(/\{\w+\}/);
}

function aspect(a: BodyId, b: BodyId, kind: Aspect['kind'], tone: Aspect['tone']): Aspect {
  return { a, b, kind, tone, orb: 2.13 };
}

describe('readPlacement', () => {
  it('reads the inner bodies from INNER, for oneself and for someone else', () => {
    for (const body of INNER_BODIES) {
      const row = INNER[body][you.chart.placements[body].sign];
      const mine = readPlacement(you, body, 'self')!;
      expect(mine.tradition).toBe(row.tradition);
      expect(mine.affirmation).toBe(row.affirmation);
      expect(mine.smallThing).toBe(row.smallThing);
      const solRow = INNER[body][sol.chart.placements[body].sign];
      const theirs = readPlacement(sol, body, 'other')!;
      expect(theirs.tradition).toBe(fill(solRow.traditionOther, { name: 'Sol' }));
      expect(theirs.smallThing).toBe(fill(solRow.care, { name: 'Sol' }));
      expect(theirs.affirmation).toBe(solRow.affirmation);
      clean(mine);
      clean(theirs);
    }
  });

  it('reads the outer bodies from OUTER', () => {
    for (const body of OUTER_BODIES) {
      const row = OUTER[body][you.chart.placements[body].sign];
      expect(readPlacement(you, body, 'self')).toMatchObject({
        tradition: row.tradition,
        affirmation: row.affirmation,
        smallThing: row.smallThing,
      });
    }
  });

  it('lends the Midheaven Saturn’s advice and the node Jupiter’s', () => {
    const mc = readPlacement(you, 'mc', 'self')!;
    const mcSign = you.chart.placements.mc.sign;
    expect(mcSign).toBe('gemini');
    expect(mc.affirmation).toBe(OUTER.saturn[mcSign].affirmation);
    expect(mc.smallThing).toBe(OUTER.saturn[mcSign].smallThing);
    expect(mc.tradition).toContain('what you are known for');
    expect(mc.tradition).toContain('Gemini');
    const node = readPlacement(you, 'node', 'self')!;
    expect(node.affirmation).toBe(OUTER.jupiter.aries.affirmation);
    expect(node.smallThing).toBe(OUTER.jupiter.aries.smallThing);
    expect(node.tradition).toContain('what you are growing toward');
    expect(node.tradition).toContain('Aries');
    expect(readPlacement(sol, 'mc', 'other')!.tradition).toContain("Sol's is in Taurus");
    for (let i = 0; i < 12; i++) {
      for (const body of ['mc', 'node'] as const) {
        const r = readPlacement(named(allIn(i), NAME_PROBE), body, 'other')!;
        expect(wrapText(r.tradition, LIMITS.tradition.width).length).toBeLessThanOrEqual(
          LIMITS.tradition.lines,
        );
      }
    }
  });

  it('is null for a placement that is not known', () => {
    expect(readPlacement(timeless, 'moon', 'self')).toBeNull();
    expect(readPlacement(timeless, 'asc', 'self')).toBeNull();
    expect(readPlacement(timeless, 'mc', 'other')).toBeNull();
    expect(readPlacement(timeless, 'sun', 'self')).not.toBeNull();
  });

  it('titles name the body, and fit one line for every body, sign and a 12-M name', () => {
    expect(readPlacement(you, 'moon', 'self')!.title).toBe('YOUR MOON IN CAPRICORN');
    expect(readPlacement(sol, 'moon', 'other')!.title).toBe("SOL'S MOON");
    for (let i = 0; i < 12; i++) {
      const p = named(allIn(i), NAME_PROBE);
      for (const body of BODIES) {
        expect(oneLine(readPlacement(p, body, 'self')!.title)).toBe(true);
        const other = readPlacement(p, body, 'other')!;
        expect(other.title.startsWith(`${NAME_PROBE}'S `)).toBe(true);
        expect(oneLine(other.title)).toBe(true);
      }
    }
  });
});

describe('readHouse', () => {
  it('gives a sentence for each planet in the house', () => {
    // Juniper rises in Virgo: the Sun and Mercury are in Cancer, her 11th house.
    const r = readHouse(you, 11)!;
    expect(r.title).toBe('YOUR 11TH HOUSE');
    // The theme is said once: the second planet's sentence points back at it.
    expect(r.tradition).toBe(
      `${HOUSES.inHouse.sun} ${HOUSE_THEMES[10]}. ${HOUSES.inHouse.mercury} the same things.`,
    );
    expect(r.affirmation).toBe(HOUSES.houses[10]!.affirmation);
    expect(r.smallThing).toBe(HOUSES.houses[10]!.smallThing);
    const mars = readHouse(you, 2)!;
    expect(mars.tradition).toBe(`${HOUSES.inHouse.mars} ${HOUSE_THEMES[1]}.`);
  });

  it('gives a list of a theme its last "and" inside a sentence', () => {
    expect(themeProse('talk, siblings, short trips')).toBe('talk, siblings and short trips');
    expect(themeProse('home and family')).toBe('home and family');
    expect(themeProse('money and what you value')).toBe('money and what you value');
    // Juniper's Saturn is in her 3rd house.
    expect(readHouse(you, 3)!.tradition).toBe(
      `${HOUSES.inHouse.saturn} talk, siblings and short trips.`,
    );
    for (const theme of HOUSE_THEMES) expect(themeProse(theme)).toContain(' and ');
  });

  it('names three or more planets in one sentence', () => {
    const p: PersonChart = {
      ...you,
      chart: chartFromLongitudes({ asc: 5, sun: 100, moon: 105, venus: 110, mars: 200 }),
    };
    const r = readHouse(p, 4)!;
    expect(r.tradition).toContain('Sun, Moon and Venus');
    expect(r.tradition).toContain('4th house');
    expect(r.tradition).toContain(HOUSE_THEMES[3]);
    expect(r.tradition).not.toContain(HOUSES.inHouse.sun);
    expect(r.tradition.match(/\./g)).toHaveLength(1);
    // Ten planets in one house is the longest this sentence gets.
    for (let i = 0; i < 12; i++) {
      const full = readHouse(allIn(i), 1)!;
      expect(wrapText(full.tradition, LIMITS.tradition.width).length).toBeLessThanOrEqual(
        LIMITS.tradition.lines,
      );
    }
  });

  it('is null for an empty house, an unknown time or a house that does not exist', () => {
    expect(readHouse(you, 1)).toBeNull();
    for (let h = 1; h <= 12; h++) expect(readHouse(timeless, h)).toBeNull();
    expect(readHouse(you, 0)).toBeNull();
    expect(readHouse(you, 13)).toBeNull();
  });

  it('does not count the points as planets', () => {
    // Juniper's node is in Aries, her 8th house, and no planet is.
    expect(you.chart.placements.node.house).toBe(8);
    expect(readHouse(you, 8)).toBeNull();
  });
});

describe('readAspect', () => {
  it('composes the two sentences and takes the small thing from the second body', () => {
    const r = readAspect(you, aspect('sun', 'saturn', 'square', 'hard'));
    expect(r.title).toBe('SUN SQUARE SATURN');
    const [first, second] = r.tradition.split('. ');
    expect(first!.startsWith('Your identity and your discipline ')).toBe(true);
    expect(
      ASPECT_TEXT.phrase.square.some((ph) => first === `Your identity and your discipline ${ph}`),
    ).toBe(true);
    expect(second).toBe('Tradition calls this a square: friction.');
    expect(ASPECT_TEXT.affirmation.square).toContain(r.affirmation);
    expect(r.smallThing).toBe(ASPECT_TEXT.smallThing.saturn.hard);
    expect(readAspect(you, aspect('sun', 'saturn', 'trine', 'easy')).smallThing).toBe(
      ASPECT_TEXT.smallThing.saturn.easy,
    );
  });

  it('says "an opposition"', () => {
    const r = readAspect(you, aspect('moon', 'venus', 'opposition', 'hard'));
    expect(r.tradition).toContain(
      `Tradition calls this an opposition: ${ASPECT_FACTS.opposition.feel}.`,
    );
  });

  it('picks its variants by the pair, the same every time, and uses them all', () => {
    const phrases = new Set<string>();
    const affirmations = new Set<string>();
    for (const a of BODIES) {
      for (const b of BODIES) {
        if (a === b) continue;
        const one = readAspect(you, aspect(a, b, 'trine', 'easy'));
        expect(readAspect(sol, aspect(a, b, 'trine', 'easy'))).toEqual(one);
        const flipped = readAspect(you, aspect(b, a, 'trine', 'easy'));
        expect(flipped.affirmation).toBe(one.affirmation);
        affirmations.add(one.affirmation);
        phrases.add(
          ASPECT_TEXT.phrase.trine.find((ph) => one.tradition.includes(` ${ph}. `)) ?? '',
        );
      }
    }
    expect(phrases.size).toBe(ASPECT_TEXT.phrase.trine.length);
    expect(affirmations.size).toBe(ASPECT_TEXT.affirmation.trine.length);
  });

  it('titles fit for every pair and kind', () => {
    for (const a of BODIES) {
      for (const b of BODIES) {
        for (const kind of ASPECTS) {
          expect(oneLine(readAspect(you, aspect(a, b, kind, 'easy')).title)).toBe(true);
        }
      }
    }
  });
});

describe('readElement and readRuler', () => {
  it('reads the dominant element with its counts', () => {
    // Juniper: 4 water, 3 air, 2 earth, 1 fire... whatever the chart says, the card says.
    const el = you.chart.dominant;
    const r = readElement(you);
    expect(r.title).toBe(`MOSTLY ${el.toUpperCase()}`);
    expect(r.tradition).toContain(`of your ten planets are in ${el} signs.`);
    for (const [other, n] of Object.entries(you.chart.elements)) {
      if (other !== el && n > 0) expect(r.tradition).toContain(`${n} ${other}`);
    }
    expect(AFFIRMATIONS[el]).toContain(r.affirmation);
    expect(r.smallThing).toBe(TEACH.element[el].smallThing ?? '');
    const first = TEACH.element[el].body.split(/(?<=[.?])\s+/)[0]!;
    expect(r.tradition).toContain(first);
    expect(wrapText(r.tradition, LIMITS.tradition.width).length).toBeLessThanOrEqual(
      LIMITS.tradition.lines,
    );
  });

  it('says so when another element has as many, and what settled it', () => {
    // Sol: three water and three earth, and the Sun is in Scorpio.
    expect(sol.chart.elements.water).toBe(sol.chart.elements.earth);
    const r = readElement(sol, 'other');
    expect(r.tradition).toContain("A tie with earth, settled by the Sun's sign.");
    expect(readElement(you).tradition).not.toContain('tie');
    expect(wrapText(r.tradition, LIMITS.tradition.width).length).toBeLessThanOrEqual(
      LIMITS.tradition.lines,
    );
  });

  it('counts with words', () => {
    const r = readElement(allIn(0));
    expect(r.tradition.startsWith('Ten of your ten planets are in fire signs.')).toBe(true);
    expect(r.tradition).not.toContain('The rest');
  });

  it('reads someone else’s by name', () => {
    const r = readElement(named(sol, NAME_PROBE), 'other');
    expect(r.title).toBe(`${NAME_PROBE}: MOSTLY ${sol.chart.dominant.toUpperCase()}`);
    expect(oneLine(r.title)).toBe(true);
    expect(r.tradition).toContain(`of ${NAME_PROBE}'s ten planets`);
    expect(r.tradition).not.toContain('your');
  });

  it('reads the chart ruler with the ruling planet’s own reading', () => {
    // Virgo rising: Mercury rules, and Juniper's Mercury is in Cancer.
    expect(you.chart.ruler).toBe('mercury');
    const r = readRuler(you)!;
    const own = readPlacement(you, 'mercury', 'self')!;
    expect(r.title).toBe('YOUR CHART RULER');
    expect(r.tradition.startsWith('Mercury rules Virgo, your rising sign')).toBe(true);
    expect(r.affirmation).toBe(own.affirmation);
    expect(r.smallThing).toBe(own.smallThing);
    expect(wrapText(r.tradition, LIMITS.tradition.width).length).toBeLessThanOrEqual(
      LIMITS.tradition.lines,
    );
    expect(readRuler(timeless)).toBeNull();
    for (let i = 0; i < 12; i++) expect(readRuler(allIn(i))).not.toBeNull();
  });
});

describe('readSynastry', () => {
  const syn = (
    a: BodyId,
    b: BodyId,
    tone: Aspect['tone'],
    kind: Aspect['kind'] = 'square',
  ): SynAspect => ({
    ...aspect(a, b, kind, tone),
    weight: 1,
  });

  it('reads the pair’s row for the tone, with the name filled in', () => {
    for (const asp of synastry(you.chart, sol.chart)) {
      const row = SYNASTRY[synKey(asp.a as 'sun', asp.b as 'sun', SYNASTRY_BODIES)]![asp.tone];
      const r = readSynastry(you, sol, asp);
      expect(r.tradition).toBe(fill(row.tradition, { name: 'Sol' }));
      expect(r.affirmation).toBe(fill(row.affirmation, { name: 'Sol' }));
      clean(r);
    }
    expect(readSynastry(you, sol, syn('mars', 'moon', 'hard')).tradition).toBe(
      readSynastry(you, sol, syn('moon', 'mars', 'hard')).tradition,
    );
    expect(readSynastry(you, sol, syn('mars', 'moon', 'hard')).tradition).toBe(
      fill(SYNASTRY['moon-mars']!.hard.tradition, { name: 'Sol' }),
    );
  });

  it('titles say whose body is whose, and fit', () => {
    expect(readSynastry(you, sol, syn('mars', 'moon', 'hard')).title).toBe(
      'SQUARE: YOUR MARS, THEIR MOON',
    );
    for (const a of SYNASTRY_BODIES) {
      for (const b of SYNASTRY_BODIES) {
        for (const kind of ASPECTS) {
          expect(oneLine(readSynastry(you, sol, syn(a, b, 'easy', kind)).title)).toBe(true);
        }
      }
    }
  });

  it('gives a partner the partner’s small thing when the row has one', () => {
    const asp = syn('venus', 'mars', 'easy', 'trine');
    const row = SYNASTRY['venus-mars']!.easy;
    const friend: PersonChart = { ...sol, kind: 'friend' };
    expect(sol.kind).toBe('partner');
    // The row may or may not carry the override; both people get the plain one without it.
    expect(readSynastry(you, sol, asp).smallThing).toBe(
      fill(row.smallThingPartner ?? row.smallThing, { name: 'Sol' }),
    );
    expect(readSynastry(you, friend, asp).smallThing).toBe(fill(row.smallThing, { name: 'Sol' }));
    // A lesson asks for the plain one whoever it is: its question offers that one's `move`.
    expect(row.smallThingPartner).toBeDefined();
    expect(readSynastry(you, sol, asp, true).smallThing).toBe(
      fill(row.smallThing, { name: 'Sol' }),
    );
  });

  it('is empty for a body synastry does not read', () => {
    expect(readSynastry(you, sol, syn('pluto', 'moon', 'hard')).tradition).toBe('');
  });
});

/** A sky with one planet a degree from Juniper's Sun and the rest out of the way. */
function skyWith(planet: string, moon = 220): Sky {
  // Juniper's natal bodies that transits look at: 65, 95, 100, 155, 185, 275. 20 and
  // 50 are more than 3 degrees from any aspect to all of them (checked below).
  const lons: Partial<Record<BodyId, number>> = {
    sun: 20,
    moon,
    mercury: 20,
    venus: 20,
    mars: 20,
    jupiter: 20,
    saturn: 20,
    uranus: 50,
    neptune: 50,
    pluto: 50,
  };
  if (planet !== 'none') lons[planet as BodyId] = 96;
  return skyOf(chartFromLongitudes(lons, { timeKnown: false }));
}

describe('tonightReading', () => {
  it('fills every part from the fixture sky', () => {
    const sky = fixtureSky();
    const t = tonightReading(sky, you, DAY);
    expect(t.moonSign).toBe('scorpio');
    expect(t.phase).toBe(3);
    expect(t.phaseName).toBe(DAILY.phases[3]!.name);
    expect(t.phaseNote).toBe(DAILY.phases[3]!.note);
    expect(t.moonLine).toBe(DAILY.moon.scorpio.mood);
    expect(t.transit).toEqual(transits(sky, you.chart)[0]);
    expect(t.transit).toMatchObject({ planet: 'sun', natal: 'sun', kind: 'conjunction' });
    expect(t.transitLine).toBe('Sun is conjunct your identity');
    expect(t.transitText).toBe(fill(DAILY.transit.sun.easy.tradition, { natal: 'identity' }));
    expect(t.transitText).not.toMatch(/\{\w+\}/);
    expect(t.retro).toEqual({ planet: 'mercury', text: DAILY.retro.mercury });
  });

  it('is the same for the same day and chart, and differs across days', () => {
    const sky = fixtureSky();
    expect(tonightReading(sky, you, DAY)).toEqual(tonightReading(sky, you, DAY));
    const a = tonightReading(sky, you, DAY);
    const b = tonightReading(sky, you, DAY + 1);
    expect(b.affirmation).not.toBe(a.affirmation);
    expect(b.small.id).not.toBe(a.small.id);
  });

  it('takes the affirmation from the Moon’s element by the formula', () => {
    const sun = signIndex(you.chart.placements.sun.sign);
    expect(sun).toBe(3);
    for (const day of [0, 1, 5, DAY, DAY + 1, DAY + 23, DAY + 24]) {
      // The fixture Moon is in Scorpio: water.
      expect(tonightReading(fixtureSky(), you, day).affirmation).toBe(
        AFFIRMATIONS.water[(day * 7 + sun) % 24],
      );
    }
    expect(tonightReading(skyWith('none', 130), you, DAY).affirmation).toBe(
      AFFIRMATIONS.fire[(DAY * 7 + sun) % 24],
    );
    // Another Sun sign moves the index.
    expect(tonightReading(fixtureSky(), sol, DAY).affirmation).toBe(
      AFFIRMATIONS.water[(DAY * 7 + signIndex(sol.chart.placements.sun.sign)) % 24],
    );
  });

  it('takes the small thing’s kind from the transit planet', () => {
    const kinds = {
      sun: 'outside',
      mercury: 'say',
      venus: 'connect',
      mars: 'move',
      jupiter: 'notice',
    } as const;
    for (const [planet, kind] of Object.entries(kinds)) {
      const t = tonightReading(skyWith(planet), you, DAY);
      expect(t.transit?.planet).toBe(planet);
      expect(t.small.kind).toBe(kind);
    }
    expect(tonightReading(skyWith('saturn'), you, DAY).small.kind).toBe('sleep');
    expect(tonightReading(skyWith('saturn'), you, DAY + 1).small.kind).toBe('tidy');
  });

  it('on a quiet sky takes it from the Moon’s element, with a quiet line', () => {
    const moons = { 130: 'move', 40: 'tidy', 190: 'connect', 220: 'rest' } as const;
    for (const [lon, kind] of Object.entries(moons)) {
      const t = tonightReading(skyWith('none', Number(lon)), you, DAY);
      expect(t.transit).toBeNull();
      expect(t.transitLine).toBe('');
      expect(DAILY.quiet).toContain(t.transitText);
      expect(t.small.kind).toBe(kind);
      expect(t.retro).toBeNull();
    }
  });

  it('indexes the small thing by the formula, and its id finds it again', () => {
    const sun = signIndex(you.chart.placements.sun.sign);
    for (const day of [0, 7, DAY, DAY + 1, DAY + 14]) {
      const t = tonightReading(fixtureSky(), you, day);
      const n = (day * 4 + sun) % 15;
      expect(t.small).toEqual({
        id: `outside.${n}`,
        kind: 'outside',
        text: SMALL_THINGS.outside[n],
      });
      expect(smallThingText(t.small.id)).toBe(t.small.text);
    }
    expect(smallThingText('nope.3')).toBe('');
    expect(smallThingText('rest.99')).toBe('');
    expect(smallThingText('rest.')).toBe('');
    expect(smallThingText('rest.1.2')).toBe('');
    expect(smallThingText('')).toBe('');
  });

  it('names the first of Mercury, Venus and Mars that is retrograde', () => {
    const retro = (list: BodyId[]): Sky =>
      skyOf(chartFromLongitudes({ sun: 20, moon: 220 }, { timeKnown: false, retro: list }));
    expect(tonightReading(retro(['mars', 'venus']), you, DAY).retro?.planet).toBe('venus');
    expect(tonightReading(retro(['mars']), you, DAY).retro).toEqual({
      planet: 'mars',
      text: DAILY.retro.mars,
    });
    expect(tonightReading(retro(['saturn']), you, DAY).retro).toBeNull();
  });
});

describe('the journal prompt', () => {
  const sky = fixtureSky();
  const sun = signIndex(you.chart.placements.sun.sign);

  it('alternates: the phase on even days, the natal Moon on odd days', () => {
    const even = journalPrompt(sky, you, DAY);
    const odd = journalPrompt(sky, you, DAY + 1);
    expect(even).toEqual({
      id: `phase.waxing.${(Math.floor(DAY / 2) * 5 + sun) % 12}`,
      text: JOURNAL_TEXT.phase.waxing[(Math.floor(DAY / 2) * 5 + sun) % 12],
    });
    expect(odd).toEqual({
      id: `moon.capricorn.${(Math.floor((DAY + 1) / 2) * 5 + sun) % 3}`,
      text: JOURNAL_TEXT.moon.capricorn[(Math.floor((DAY + 1) / 2) * 5 + sun) % 3],
    });
    expect(journalPromptText(even.id)).toBe(even.text);
    expect(journalPromptText(odd.id)).toBe(odd.text);
    expect(journalPrompt(sky, you, DAY)).toEqual(even);
  });

  it('groups the phases in pairs', () => {
    const groups = ['new', 'new', 'waxing', 'waxing', 'full', 'full', 'waning', 'waning'];
    groups.forEach((group, phase) => {
      // The Moon at the middle of each 45-degree phase.
      const s = skyOf(chartFromLongitudes({ sun: 0, moon: phase * 45 }, { timeKnown: false }));
      expect(s.phase).toBe(phase);
      expect(journalPrompt(s, you, DAY).id.startsWith(`phase.${group}.`)).toBe(true);
    });
  });

  it('falls back to the phase when the natal Moon’s sign is not known', () => {
    expect(timeless.chart.placements.moon.known).toBe(false);
    expect(journalPrompt(sky, timeless, DAY + 1).id).toMatch(/^phase\.waxing\.\d+$/);
  });

  it('steps to the next prompt in the same set, and wraps', () => {
    expect(nextJournalPrompt('phase.new.3')).toEqual({
      id: 'phase.new.4',
      text: JOURNAL_TEXT.phase.new[4],
    });
    expect(nextJournalPrompt('phase.full.11').id).toBe('phase.full.0');
    expect(nextJournalPrompt('moon.capricorn.2')).toEqual({
      id: 'moon.capricorn.0',
      text: JOURNAL_TEXT.moon.capricorn[0],
    });
    let id = journalPrompt(sky, you, DAY + 1).id;
    const seen = new Set<string>();
    for (let i = 0; i < 3; i++) {
      seen.add(id);
      id = nextJournalPrompt(id).id;
    }
    expect(seen.size).toBe(3);
    expect(id).toBe(journalPrompt(sky, you, DAY + 1).id);
  });

  it('answers an unknown id with nothing', () => {
    expect(journalPromptText('nope.x.1')).toBe('');
    expect(journalPromptText('moon.capricorn.9')).toBe('');
    expect(journalPromptText('moon.capricorn.')).toBe('');
    expect(journalPromptText('')).toBe('');
    expect(nextJournalPrompt('nope')).toEqual({ id: 'nope', text: '' });
    expect(nextJournalPrompt('phase.new.x')).toEqual({ id: 'phase.new.x', text: '' });
  });
});

describe('lines', () => {
  it('placementLine', () => {
    const p = chartFromLongitudes(
      { asc: 100, moon: 284.9, saturn: 215, sun: 0 },
      { retro: ['saturn'] },
    ).placements;
    expect(placementLine(p.moon)).toBe('Capricorn 14 deg, 7th house');
    expect(placementLine(p.saturn)).toBe('Scorpio 5 deg R, 5th house');
    expect(placementLine(p.sun)).toBe('Aries 0 deg, 10th house');
    expect(placementLine(timeless.chart.placements.sun)).toBe('Cancer 5 deg');
    expect(placementLine(timeless.chart.placements.asc)).toBe('');
    for (const sign of SIGNS) {
      const pl = chartFromLongitudes({ sun: signIndex(sign) * 30 + 29.99 }).placements.sun;
      expect(placementLine(pl)).toMatch(/^[\x20-\x7e]+ 29 deg$/);
    }
  });

  it('aspectLine', () => {
    expect(aspectLine(aspect('sun', 'saturn', 'square', 'hard'))).toBe('Sun square Saturn (2.1)');
    expect(aspectLine({ ...aspect('moon', 'venus', 'trine', 'easy'), orb: 0 })).toBe(
      'Moon trine Venus (0.0)',
    );
    expect(aspectLine(aspect('mars', 'moon', 'square', 'hard'), ['Your', "Sol's"])).toBe(
      "Your Mars squares Sol's Moon (2.1)",
    );
    // Mid-sentence the rising sign loses its capital; at the head of a row it keeps it.
    expect(aspectLine(aspect('asc', 'moon', 'conjunction', 'easy'), ['Your', "Sol's"])).toBe(
      "Your rising sign is conjunct Sol's Moon (2.1)",
    );
    expect(aspectLine(aspect('asc', 'moon', 'trine', 'easy'))).toBe('Rising sign trine Moon (2.1)');
  });
});

describe('unhelpful', () => {
  it('draws distinct moves from the matching pool', () => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const self = unhelpful('self', createRng(seed), 3);
      expect(self).toHaveLength(3);
      expect(new Set(self).size).toBe(3);
      for (const move of self) expect(SCENARIOS.unhelpfulSelf).toContain(move);
      const other = unhelpful('other', createRng(seed), 3);
      for (const move of other) expect(SCENARIOS.unhelpfulOther).toContain(move);
    }
  });

  it('is the same for the same seed and not for every seed', () => {
    expect(unhelpful('self', createRng('seed'), 3)).toEqual(
      unhelpful('self', createRng('seed'), 3),
    );
    const draws = new Set(
      ['a', 'b', 'c', 'd', 'e'].map((s) => unhelpful('self', createRng(s), 3).join('|')),
    );
    expect(draws.size).toBeGreaterThan(1);
  });

  it('stops at the end of the pool', () => {
    const all = unhelpful('other', createRng(1), 999);
    expect(all).toHaveLength(new Set(SCENARIOS.unhelpfulOther).size);
    expect(new Set(all).size).toBe(all.length);
    expect(unhelpful('self', createRng(1), 0)).toEqual([]);
  });
});

describe('fitSentences', () => {
  const limit = { lines: 2, width: 100 };
  const rows = (text: string): number => wrapText(text, limit.width).length;

  it('adds whole sentences while they fit and stops at the first that does not', () => {
    const lead = 'One two three.';
    expect(fitSentences(lead, 'Four five. Six?', limit)).toBe('One two three. Four five. Six?');
    const long = 'Four five. ' + 'Seven eight nine ten eleven twelve. '.repeat(3) + 'End.';
    const out = fitSentences(lead, long, limit);
    expect(out.startsWith('One two three. Four five.')).toBe(true);
    expect(rows(out)).toBeLessThanOrEqual(limit.lines);
    expect(out.endsWith('.')).toBe(true);
    expect(out).not.toContain('End.');
    expect(rows(`${out} Seven eight nine ten eleven twelve.`)).toBeGreaterThan(limit.lines);
  });

  it('keeps the lead when nothing else fits, and takes an empty body', () => {
    const big = 'A sentence that is far too long to sit beside anything else on this card.';
    expect(fitSentences('Lead.', big, limit)).toBe('Lead.');
    expect(fitSentences('Lead.', '', limit)).toBe('Lead.');
    expect(fitSentences('', 'Only this.', limit)).toBe('Only this.');
  });
});
