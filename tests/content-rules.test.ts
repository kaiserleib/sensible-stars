import { describe, expect, it } from 'vitest';
import { SYNASTRY_BODIES } from '../src/astro/types';
import {
  AFFIRMATIONS,
  ASPECT_FACTS,
  ASPECT_TEXT,
  BODY_FACTS,
  DAILY,
  ELEMENT_NAMES,
  HOUSE_THEMES,
  HOUSES,
  INNER,
  MODE_NAMES,
  NATAL_PROBE,
  ORDINALS,
  OUTER,
  SCENARIOS,
  SIGN_FACTS,
  SKY_FACTS,
  SMALL_KINDS,
  SMALL_THINGS,
  SYNASTRY,
  synKey,
  TEACH,
  VESPER,
  VESPER_SETS,
  type LimitId,
} from '../src/content';
import { BUILDING, check, each, fields, isStub, problems, type TextEntry } from './contentRules';

// Walks every text table in src/content. One `describe` per table, so a content ticket
// sees exactly which of its strings break which rule. The rules are in ./contentRules.ts.

const READING = {
  tradition: 'tradition',
  affirmation: 'affirmation',
  smallThing: 'smallThing',
} as const;

function nested(
  name: string,
  table: Readonly<Record<string, Readonly<Record<string, object>>>>,
  limits: Readonly<Record<string, LimitId>>,
): TextEntry[] {
  return Object.entries(table).flatMap(([a, row]) =>
    Object.entries(row).flatMap(([b, obj]) => fields(`${name}.${a}.${b}`, obj, limits)),
  );
}

function expectClean(entries: readonly TextEntry[]): void {
  expect(entries.length).toBeGreaterThan(0);
  expect(check(entries)).toEqual([]);
}

describe('the rules themselves', () => {
  const e = (text: string, extra: Partial<TextEntry> = {}): TextEntry => ({
    path: 'x',
    text,
    limit: 'short',
    ...extra,
  });

  it('pass a plain line', () => {
    expect(problems(e('Safe when things are in order'))).toEqual([]);
  });

  it('catch non-ASCII, length, banned words and big moves', () => {
    expect(problems(e('A long — dash'))[0]).toContain('not printable ASCII');
    expect(problems(e('word '.repeat(20)))[0]).toContain('lines');
    expect(problems(e('You SHOULD rest'))[0]).toContain('banned "should"');
    expect(problems(e('It is your Destiny'))[0]).toContain('banned "destiny"');
    expect(problems(e('Quit your job today'))[0]).toContain('big move "quit your"');
    expect(problems(e('Quit your job today', { unhelpful: true }))).toEqual([]);
    expect(problems(e('Healthy and secure'))).toEqual([]);
    expect(problems(e('Time heals'))[0]).toContain('banned "heal"');
    expect(problems(e('{name} is here'))).toEqual([]);
    expect(problems(e('{name} likes a long and settled routine'))[0]).toContain('lines');
  });

  it('skip a STUB while building and fail it afterwards', () => {
    expect(problems(e('STUB should!'), true)).toEqual([]);
    expect(problems(e('STUB anything'), false)).toEqual(['x: still a STUB']);
  });
});

describe('zodiac.ts', () => {
  it('every fact fits one option line', () => {
    const entries: TextEntry[] = [
      ...Object.entries(SIGN_FACTS).flatMap(([k, f]) =>
        fields(`SIGN_FACTS.${k}`, f, { name: 'short', season: 'short' }),
      ),
      ...Object.entries(BODY_FACTS).flatMap(([k, f]) =>
        fields(`BODY_FACTS.${k}`, f, { name: 'short', stands: 'short' }),
      ),
      ...Object.entries(ASPECT_FACTS).flatMap(([k, f]) =>
        fields(`ASPECT_FACTS.${k}`, f, { name: 'short', feel: 'short' }),
      ),
      ...each('HOUSE_THEMES', HOUSE_THEMES, 'short'),
      // As an option: "6th: work, health, daily routine".
      ...each(
        'house option',
        HOUSE_THEMES.map((t, i) => `${ORDINALS[i]}: ${t}`),
        'short',
      ),
      ...each('ELEMENT_NAMES', Object.values(ELEMENT_NAMES), 'short'),
      ...each('MODE_NAMES', Object.values(MODE_NAMES), 'short'),
    ];
    expect(entries.length).toBeGreaterThan(80);
    // Facts are never stubs, whatever BUILDING says.
    expect(check(entries, false)).toEqual([]);
  });
});

describe('readings/inner.ts', () => {
  it('INNER', () => {
    expectClean(
      nested('INNER', INNER, {
        ...READING,
        short: 'short',
        traditionOther: 'tradition',
        care: 'smallThing',
      }),
    );
  });
});

describe('readings/outer.ts', () => {
  it('OUTER', () => {
    expectClean(nested('OUTER', OUTER, { ...READING, short: 'short' }));
  });
});

describe('readings/houses.ts', () => {
  it('HOUSES', () => {
    expect(HOUSES.houses).toHaveLength(12);
    expectClean([
      ...HOUSES.houses.flatMap((h, i) =>
        fields(`HOUSES.houses[${i}]`, h, {
          affirmation: 'affirmation',
          smallThing: 'smallThing',
        }),
      ),
      ...each('HOUSES.inHouse', Object.values(HOUSES.inHouse), 'short'),
    ]);
  });

  it('a planet phrase and a house theme make a sentence that fits a tradition', () => {
    const lines = Object.values(HOUSES.inHouse)
      .filter((p) => !isStub(p))
      .flatMap((p) => HOUSE_THEMES.map((t) => `${p} ${t}.`));
    expect(check(each('inHouse + theme', lines, 'tradition'))).toEqual([]);
  });
});

describe('readings/aspects.ts', () => {
  it('ASPECT_TEXT', () => {
    expectClean([
      ...each('ASPECT_TEXT.noun', Object.values(ASPECT_TEXT.noun), 'short'),
      ...each('ASPECT_TEXT.verb', Object.values(ASPECT_TEXT.verb), 'short'),
      ...Object.entries(ASPECT_TEXT.phrase).flatMap(([k, list]) =>
        each(`ASPECT_TEXT.phrase.${k}`, list, 'short'),
      ),
      ...Object.entries(ASPECT_TEXT.affirmation).flatMap(([k, list]) =>
        each(`ASPECT_TEXT.affirmation.${k}`, list, 'affirmation'),
      ),
      ...Object.entries(ASPECT_TEXT.smallThing).flatMap(([k, tones]) =>
        fields(`ASPECT_TEXT.smallThing.${k}`, tones, { easy: 'smallThing', hard: 'smallThing' }),
      ),
    ]);
  });

  it('a body noun is at most as long as the probe that stands in for it', () => {
    for (const noun of Object.values(ASPECT_TEXT.noun)) {
      expect(noun.length, noun).toBeLessThanOrEqual(NATAL_PROBE.length);
    }
  });
});

describe('scenarios.ts', () => {
  const SCENARIO = { ask: 'ask', right: 'option', why: 'why' } as const;

  it('SCENARIOS.self and .care', () => {
    expectClean([
      ...nested('SCENARIOS.self', SCENARIOS.self, SCENARIO),
      ...nested('SCENARIOS.care', SCENARIOS.care, SCENARIO),
    ]);
  });

  it('the unhelpful pools', () => {
    expect(SCENARIOS.unhelpfulSelf.length).toBeGreaterThanOrEqual(30);
    expect(SCENARIOS.unhelpfulOther.length).toBeGreaterThanOrEqual(30);
    expectClean([
      ...each('SCENARIOS.unhelpfulSelf', SCENARIOS.unhelpfulSelf, 'option', true),
      ...each('SCENARIOS.unhelpfulOther', SCENARIOS.unhelpfulOther, 'option', true),
    ]);
  });
});

describe('synastry.ts', () => {
  it('SYNASTRY has all 36 pairs, in both tones', () => {
    const keys = SYNASTRY_BODIES.flatMap((a, i) =>
      SYNASTRY_BODIES.slice(i).map((b) => synKey(a, b, SYNASTRY_BODIES)),
    );
    expect(keys).toHaveLength(36);
    expect(Object.keys(SYNASTRY).sort()).toEqual([...keys].sort());
    expectClean(
      nested('SYNASTRY', SYNASTRY, {
        ...READING,
        move: 'option',
        smallThingPartner: 'smallThing',
      }),
    );
  });
});

describe('daily.ts', () => {
  it('DAILY', () => {
    expect(DAILY.phases).toHaveLength(8);
    expectClean([
      ...Object.entries(DAILY.moon).flatMap(([k, m]) =>
        fields(`DAILY.moon.${k}`, m, { mood: 'daily' }),
      ),
      ...DAILY.phases.flatMap((p, i) =>
        fields(`DAILY.phases[${i}]`, p, { name: 'short', note: 'daily' }),
      ),
      ...nested('DAILY.transit', DAILY.transit, { tradition: 'daily' }),
      ...each('DAILY.quiet', DAILY.quiet, 'daily'),
      ...each('DAILY.retro', Object.values(DAILY.retro), 'daily'),
    ]);
  });
});

describe('affirmations.ts', () => {
  it('AFFIRMATIONS: 24 for each element', () => {
    for (const list of Object.values(AFFIRMATIONS)) expect(list).toHaveLength(24);
    expectClean(
      Object.entries(AFFIRMATIONS).flatMap(([k, list]) =>
        each(`AFFIRMATIONS.${k}`, list, 'affirmation'),
      ),
    );
  });
});

describe('smallThings.ts', () => {
  it('SMALL_THINGS: 15 of each kind', () => {
    for (const kind of SMALL_KINDS) expect(SMALL_THINGS[kind]).toHaveLength(15);
    expectClean(
      Object.entries(SMALL_THINGS).flatMap(([k, list]) =>
        each(`SMALL_THINGS.${k}`, list, 'smallThing'),
      ),
    );
  });
});

describe('skyfacts.ts', () => {
  it('SKY_FACTS', () => {
    expect(SKY_FACTS).toHaveLength(10);
    expectClean(
      SKY_FACTS.flatMap((f, i) => [
        ...fields(`SKY_FACTS[${i}]`, f, {
          title: 'title',
          body: 'teachBody',
          ask: 'ask',
          right: 'option',
          why: 'why',
        }),
        ...each(`SKY_FACTS[${i}].wrong`, f.wrong, 'option'),
      ]),
    );
  });
});

describe('teach.ts', () => {
  it('TEACH', () => {
    const CARD = { body: 'teachBody', smallThing: 'smallThing' } as const;
    expect(TEACH.houses).toHaveLength(4);
    expectClean([
      ...nested('TEACH', { ...TEACH, houses: {} }, CARD),
      ...TEACH.houses.flatMap((t, i) => fields(`TEACH.houses[${i}]`, t, CARD)),
    ]);
  });
});

describe('vesper.ts', () => {
  it('VESPER has every set', () => {
    for (const set of VESPER_SETS) expect(VESPER[set].length, set).toBeGreaterThan(0);
    expectClean(Object.entries(VESPER).flatMap(([k, list]) => each(`VESPER.${k}`, list, 'vesper')));
  });
});

describe('BUILDING', () => {
  it('is on while stubs remain (the integration ticket turns it off)', () => {
    expect(typeof BUILDING).toBe('boolean');
  });
});
