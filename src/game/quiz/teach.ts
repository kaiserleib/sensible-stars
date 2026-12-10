// Teach cards (docs/design.md → "Teach groups"). Zodiac groups come from the teach table;
// chart groups are readings, and every reading comes from `src/lore`.
import { PLANETS, type BodyId } from '../../astro/types';
import { SKY_FACTS } from '../../content/skyfacts';
import { TEACH } from '../../content/teach';
import type { TeachText } from '../../content/types';
import {
  ASPECT_FACTS,
  BODY_FACTS,
  MODE_NAMES,
  ELEMENT_NAMES,
  SIGN_FACTS,
} from '../../content/zodiac';
import {
  readAspect,
  readElement,
  readHouse,
  readPlacement,
  readRuler,
  readSynastry,
  type Reading,
} from '../../lore';
import type { Card, CardFocus, PersonChart } from '../../sim/types';
import { bodyWord, fitTitle, NO_FOCUS } from './ask';
import {
  groupItems,
  HOUSE_CARDS,
  idNumber,
  isAspectKind,
  isBody,
  pairAspects,
  pairOf,
  personOf,
  playerOf,
} from './items';

interface Parts {
  title: string;
  body: string;
  affirmation?: string;
  smallThing?: string;
  focus?: CardFocus;
  sprite?: string;
}

function facts(title: string, t: TeachText | undefined, more: Partial<Parts> = {}): Parts | null {
  return t ? { title, body: t.body, smallThing: t.smallThing ?? '', ...more } : null;
}

function reading(r: Reading | null, focus: CardFocus, ...shorter: string[]): Parts | null {
  if (!r || r.tradition.length === 0) return null;
  return {
    title: fitTitle(r.title, ...shorter),
    body: r.tradition,
    affirmation: r.affirmation,
    smallThing: r.smallThing,
    focus,
  };
}

function teachZodiac(kind: string, key: string): Parts | null {
  const has = <T extends object>(table: T, k: string): k is Extract<keyof T, string> =>
    Object.hasOwn(table, k);
  if (kind === 'sign' && has(TEACH.sign, key)) {
    const f = SIGN_FACTS[key];
    return facts(f.name, TEACH.sign[key], { sprite: f.glyph, focus: { ...NO_FOCUS, sign: key } });
  }
  if (kind === 'element' && has(TEACH.element, key)) {
    return facts(`The ${ELEMENT_NAMES[key]} signs`, TEACH.element[key]);
  }
  if (kind === 'mode' && has(TEACH.mode, key)) {
    return facts(`The ${MODE_NAMES[key]} signs`, TEACH.mode[key]);
  }
  if (kind === 'planet' && has(TEACH.planet, key)) {
    const name =
      key === 'sun' || key === 'moon' || key === 'asc' ? `The ${bodyWord(key)}` : bodyWord(key);
    return facts(name, TEACH.planet[key], { sprite: BODY_FACTS[key].glyph });
  }
  if (kind === 'houses') {
    const at = (HOUSE_CARDS as readonly number[]).indexOf(Number(key));
    return facts(`Houses ${key} to ${Number(key) + 2}`, TEACH.houses[at]);
  }
  if (kind === 'aspect' && isAspectKind(key)) {
    const f = ASPECT_FACTS[key];
    return facts(`The ${f.name}`, TEACH.aspect[key], {
      sprite: f.glyph,
      focus: { ...NO_FOCUS, aspect: key },
    });
  }
  const fact = kind === 'sky' ? SKY_FACTS[idNumber(key)] : undefined;
  return fact ? { title: fitTitle(fact.title, 'The sky today'), body: fact.body } : null;
}

function teachChart(p: PersonChart, parts: readonly string[]): Parts | null {
  const [, , , kind = '', key = ''] = parts;
  const self = p.id === 0;
  const viewer = self ? 'self' : 'other';
  const focus: CardFocus = { ...NO_FOCUS, person: p.id };
  const pl = p.chart.placements;
  if (parts.length === 4) {
    if (kind === 'element') {
      const el = p.chart.dominant;
      const bodies = PLANETS.filter((b) => pl[b].known && SIGN_FACTS[pl[b].sign].element === el);
      return reading(readElement(p, viewer), { ...focus, bodies }, `Mostly ${el}`);
    }
    if (kind === 'ruler') {
      const bodies: BodyId[] = p.chart.ruler ? [p.chart.ruler] : [];
      return reading(readRuler(p), { ...focus, bodies });
    }
    if (!isBody(kind)) return null;
    return reading(
      readPlacement(p, kind, viewer),
      { ...focus, bodies: [kind], sign: pl[kind].sign },
      self ? `Your ${bodyWord(kind)}` : `${p.name}'s ${bodyWord(kind).split(' ')[0]}`,
      `Their ${bodyWord(kind)}`,
    );
  }
  if (parts.length !== 5) return null;
  if (kind === 'house') {
    const house = idNumber(key);
    const bodies = PLANETS.filter((b) => pl[b].known && pl[b].house === house);
    return reading(readHouse(p, house), { ...focus, bodies });
  }
  if (kind === 'aspect') {
    const pair = pairOf(key);
    const aspect = pair && p.chart.aspects.find((a) => a.a === pair[0] && a.b === pair[1]);
    if (!aspect) return null;
    return reading(readAspect(p, aspect), {
      ...focus,
      bodies: [aspect.a, aspect.b],
      aspect: aspect.kind,
    });
  }
  return null;
}

function teachPair(you: PersonChart, other: PersonChart, key: string): Parts | null {
  const pair = pairOf(key);
  const aspect = pair && pairAspects(you, other).find((a) => a.a === pair[0] && a.b === pair[1]);
  if (!aspect) return null;
  const short = (b: BodyId): string => bodyWord(b).split(' ')[0] as string;
  return reading(
    // The small thing the question will ask for, whatever kind of person this is.
    readSynastry(you, other, aspect, true),
    {
      person: you.id,
      other: other.id,
      bodies: [aspect.a, aspect.b],
      sign: null,
      aspect: aspect.kind,
    },
    // The pair screen's title names the aspect too, and is often too long for a card.
    `Your ${short(aspect.a)}, their ${short(aspect.b)}`,
  );
}

/** The teach card for a group, or null if the group doesn't exist for these people. */
export function makeTeach(group: string, people: readonly PersonChart[]): Card | null {
  const covers = groupItems(group, people);
  if (covers.length === 0) return null;
  const parts = group.split('.');
  let made: Parts | null = null;
  if (parts[1] === 'c' || parts[1] === 's') {
    const who = personOf(people, idNumber(parts[2]));
    const you = playerOf(people);
    if (who && parts[1] === 'c') made = teachChart(who, parts);
    else if (who && you && parts.length === 4) made = teachPair(you, who, parts[3] ?? '');
  } else if (parts.length === 3) {
    made = teachZodiac(parts[1] ?? '', parts[2] ?? '');
  }
  if (!made) return null;
  return {
    kind: 'teach',
    id: group,
    covers,
    title: made.title.toUpperCase(),
    focus: made.focus ?? NO_FOCUS,
    sprite: made.sprite ?? null,
    body: made.body,
    affirmation: made.affirmation ?? '',
    smallThing: made.smallThing ?? '',
    ask: '',
    options: [],
    correct: -1,
    why: '',
  };
}
