// Fixtures: what a world holds when a test or a tool doesn't say. Two fictional people
// with hand-made charts (no astronomy involved), a fixed sky, and a short zodiac lesson.
import { chartFromLongitudes, skyOf } from '../astro';
import { SIGNS, type Sky } from '../astro/types';
import type { LessonSpec, PersonChart } from './types';

/** Noon UTC on day 20800 (`DEFAULT_TODAY` in world.ts). */
const FIXTURE_UTC = 20800 * 86_400_000 + 43_200_000;

/**
 * Juniper (the player, id 0) and Sol (id 1). The longitudes are chosen so each chart
 * has several natal aspects and the pair has more than five synastry aspects in orb
 * (src/sim/fixtures.test.ts counts them).
 */
export function fixturePeople(): PersonChart[] {
  const juniper = chartFromLongitudes(
    {
      sun: 95,
      moon: 275,
      mercury: 100,
      venus: 65,
      mars: 185,
      jupiter: 35,
      saturn: 215,
      uranus: 300,
      neptune: 330,
      pluto: 245,
      asc: 155,
      mc: 65,
      node: 20,
    },
    { utcMs: 646_920_000_000, retro: ['saturn'] },
  );
  const sol = chartFromLongitudes(
    {
      sun: 215,
      moon: 5,
      mercury: 230,
      venus: 187,
      mars: 97,
      jupiter: 150,
      saturn: 280,
      uranus: 290,
      neptune: 318,
      pluto: 240,
      asc: 125,
      mc: 35,
      node: 80,
    },
    { utcMs: 594_216_000_000, retro: ['mercury'] },
  );
  return [
    { id: 0, name: 'Juniper', kind: 'friend', slot: 0, chart: juniper },
    { id: 1, name: 'Sol', kind: 'partner', slot: 1, chart: sol },
  ];
}

/** A sky with a transit to Juniper's Sun, a waxing gibbous Moon and Mercury retrograde. */
export function fixtureSky(): Sky {
  return skyOf(
    chartFromLongitudes(
      {
        sun: 97,
        moon: 220,
        mercury: 110,
        venus: 140,
        mars: 30,
        jupiter: 80,
        saturn: 350,
        uranus: 60,
        neptune: 2,
        pluto: 303,
      },
      { timeKnown: false, utcMs: FIXTURE_UTC, retro: ['mercury'] },
    ),
  );
}

const ELEMENT_ITEMS: readonly string[] = SIGNS.map((s) => `z.element.${s}`);

/** A lesson: ten questions on the signs' elements, no strikes. */
export function fixtureSpec(): LessonSpec {
  return {
    id: 'u2.1',
    kind: 'lesson',
    unit: 2,
    person: 0,
    title: 'Fire, earth, air, water',
    groups: ['g.element.fire', 'g.element.earth', 'g.element.air', 'g.element.water'],
    pool: ELEMENT_ITEMS,
    review: [],
    questions: 10,
    strikes: 0,
  };
}

/** A Checkpoint over the same pool: twelve questions, the third miss closes the book. */
export function fixtureCheckpoint(): LessonSpec {
  return {
    id: 'u2.cp',
    kind: 'checkpoint',
    unit: 2,
    person: 0,
    title: 'Checkpoint',
    groups: [],
    pool: ELEMENT_ITEMS,
    review: [],
    questions: 12,
    strikes: 3,
  };
}
