import { describe, expect, it } from 'vitest';
import { ASPECTS, PLANETS, SIGNS } from '../astro/types';
import { ASPECT_TEXT } from './readings/aspects';
import { HOUSES } from './readings/houses';
import { SKY_FACTS } from './skyfacts';
import { TEACH } from './teach';
import {
  ASPECT_FACTS,
  BODY_FACTS,
  ELEMENT_NAMES,
  HOUSE_THEMES,
  MODE_NAMES,
  ORDINALS,
  SIGN_FACTS,
} from './zodiac';

// Variety and facts for the T16 tables. Length, ASCII and banned words are checked by
// tests/content-rules.test.ts.

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

function repeats(list: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const text = raw.trim().toLowerCase();
    if (seen.has(text)) out.push(raw);
    seen.add(text);
  }
  return out;
}

const teachCards = [
  ...Object.values(TEACH.sign),
  ...Object.values(TEACH.element),
  ...Object.values(TEACH.mode),
  ...Object.values(TEACH.planet),
  ...TEACH.houses,
  ...Object.values(TEACH.aspect),
];

describe('houses, aspects, teach cards, sky facts', () => {
  it('has no STUB left and repeats no string anywhere', () => {
    const all = [HOUSES, ASPECT_TEXT, TEACH, SKY_FACTS].flatMap(strings);
    expect(all.filter((s) => s.startsWith('STUB'))).toEqual([]);
    expect(repeats(all)).toEqual([]);
  });

  it('shares no affirmation and no small thing between entries', () => {
    const affirmations = [
      ...HOUSES.houses.map((h) => h.affirmation),
      ...Object.values(ASPECT_TEXT.affirmation).flat(),
    ];
    expect(affirmations).toHaveLength(12 + 5 * 4);
    expect(repeats(affirmations)).toEqual([]);

    const smallThings = [
      ...HOUSES.houses.map((h) => h.smallThing),
      ...Object.values(ASPECT_TEXT.smallThing).flatMap((t) => [t.easy, t.hard]),
      ...teachCards.flatMap((c) => (c.smallThing ? [c.smallThing] : [])),
    ];
    expect(repeats(smallThings)).toEqual([]);
  });

  it('has two phrases and four affirmations for each kind of aspect', () => {
    for (const kind of ASPECTS) {
      expect(ASPECT_TEXT.phrase[kind], kind).toHaveLength(2);
      expect(ASPECT_TEXT.affirmation[kind], kind).toHaveLength(4);
    }
  });

  it('has a phrase for every planet that ends ready for a house theme', () => {
    for (const planet of PLANETS) {
      expect(HOUSES.inHouse[planet], planet).toMatch(/^You[r]? .* [a-z]+$/);
    }
  });
});

describe('teach cards state the facts the lessons ask', () => {
  it('a sign card names its element, mode, ruler, dates and opposite', () => {
    for (const sign of SIGNS) {
      const f = SIGN_FACTS[sign];
      const body = TEACH.sign[sign].body;
      expect(body, sign).toContain(`${f.name} is ${f.mode} ${f.element}`);
      expect(body, sign).toContain(
        `ruled by ${f.ruler === 'moon' || f.ruler === 'sun' ? 'the ' : ''}${BODY_FACTS[f.ruler].name}`,
      );
      expect(body, sign).toContain(f.season.replace(' - ', ' to '));
      expect(body, sign).toContain(`Its opposite is ${SIGN_FACTS[f.opposite].name}.`);
    }
  });

  it('an element card and a mode card name exactly their signs', () => {
    for (const sign of SIGNS) {
      const f = SIGN_FACTS[sign];
      for (const [el, card] of Object.entries(TEACH.element)) {
        expect(card.body.includes(f.name), `${el} ${sign}`).toBe(el === f.element);
        expect(card.body.toLowerCase()).toContain(
          ELEMENT_NAMES[el as typeof f.element].toLowerCase(),
        );
      }
      for (const [mode, card] of Object.entries(TEACH.mode)) {
        expect(card.body.includes(f.name), `${mode} ${sign}`).toBe(mode === f.mode);
        expect(card.body.toLowerCase()).toContain(MODE_NAMES[mode as typeof f.mode].toLowerCase());
      }
    }
  });

  it('a planet card says what the planet stands for, as the options word it', () => {
    for (const [body, card] of Object.entries(TEACH.planet)) {
      expect(card.body, body).toContain(`stands for ${BODY_FACTS[body as 'sun'].stands}`);
    }
  });

  it('the house cards give each house its theme, three to a card', () => {
    HOUSE_THEMES.forEach((theme, i) => {
      const card = TEACH.houses[Math.floor(i / 3)];
      expect(card?.body, ORDINALS[i]).toContain(
        `${ORDINALS[i]} ${i % 3 === 0 ? 'house ' : ''}is ${theme}`,
      );
    });
  });

  it('an aspect card gives the angle and the feel', () => {
    for (const kind of ASPECTS) {
      const f = ASPECT_FACTS[kind];
      const body = TEACH.aspect[kind].body;
      expect(body, kind).toContain(`${f.angle} degrees apart`);
      expect(body, kind).toMatch(new RegExp(`feels (like )?${f.feel}`));
    }
  });
});

describe('sky facts', () => {
  it('are ten, in the order the course teaches them', () => {
    expect(SKY_FACTS.map((f) => f.title)).toEqual([
      'What a transit is',
      'The Moon moves fast',
      'The new Moon',
      'The full Moon',
      'What retrograde means',
      'Venus or Mars retrograde',
      'The Saturn return',
      'Eclipses',
      "What a chart can't do",
      'Mercury retrograde',
    ]);
  });

  it('never offer the same option twice', () => {
    expect(repeats(SKY_FACTS.flatMap((f) => [f.right, ...f.wrong]))).toEqual([]);
  });
});
