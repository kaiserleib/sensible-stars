// Everything a player can read in a reading, for the two fixture people, as one text file:
// every teach card, every question with its options, every reading on the chart and pair
// screens, and a fortnight of Tonight's Sky. `tools/readthrough.mjs` writes it out; a person
// (or the integration ticket) then reads it for Vesper's rules, for sentences that don't
// parse, and for answers given away by the shape of the options.
import { synastry } from '../src/astro';
import { BODIES, type BodyId } from '../src/astro/types';
import { createRng } from '../src/engine/rng';
import { allItems, groupOf, lessonSpec, makeAsk, makeTeach, unitLessons } from '../src/game/quiz';
import {
  journalPrompt,
  readAspect,
  readElement,
  readHouse,
  readPlacement,
  readRuler,
  readSynastry,
  tonightReading,
  type Reading,
} from '../src/lore';
import { fixturePeople, fixtureSky } from '../src/sim/fixtures';
import type { Card, PersonChart } from '../src/sim/types';

const OTHER_BODIES: readonly BodyId[] = ['sun', 'moon', 'asc', 'mercury', 'venus', 'mars'];

function reading(r: Reading | null): string[] {
  if (!r) return [];
  return [
    `  [${r.title}]`,
    `    ${r.tradition}`,
    `    > ${r.affirmation}`,
    `    * ${r.smallThing}`,
    '',
  ];
}

function teach(card: Card): string[] {
  const out = [`  [${card.title}] (${card.id})`, `    ${card.body}`];
  if (card.affirmation) out.push(`    > ${card.affirmation}`);
  if (card.smallThing) out.push(`    * ${card.smallThing}`);
  out.push('');
  return out;
}

function ask(card: Card): string[] {
  return [
    `  [${card.title}] (${card.id})`,
    `    ${card.ask}`,
    ...card.options.map((o, i) => `      ${i === card.correct ? '(x)' : '( )'} ${o}`),
    `    why: ${card.why}`,
    '',
  ];
}

/** The whole read-through, as lines of text. */
export function readthrough(people: readonly PersonChart[] = fixturePeople()): string {
  const [you, ...others] = people as [PersonChart, ...PersonChart[]];
  const out: string[] = [];
  const head = (title: string): void => {
    out.push('', '='.repeat(72), title, '='.repeat(72), '');
  };

  head('TEACH CARDS, in course order');
  const ids = [...unitLessons(people), ...others.flatMap((p) => unitLessons(people, p.id))];
  const taught = new Set<string>();
  for (const id of ids) {
    const spec = lessonSpec(id, people);
    if (!spec || spec.groups.length === 0) continue;
    out.push(`--- ${id}: ${spec.title}`);
    for (const group of spec.groups) {
      taught.add(group);
      const card = makeTeach(group, people);
      out.push(...(card ? teach(card) : [`  (no card for ${group})`, '']));
    }
  }

  head('TEACH CARDS no lesson shows (shown before a first question)');
  const loose = new Set<string>();
  for (const item of allItems(people)) {
    const group = groupOf(item, people);
    if (group && !taught.has(group)) loose.add(group);
  }
  for (const group of loose) {
    const card = makeTeach(group, people);
    out.push(...(card ? teach(card) : [`  (no card for ${group})`, '']));
  }

  head('QUESTIONS, every item once');
  const rng = createRng('readthrough');
  for (const item of allItems(people)) {
    const card = makeAsk(item, people, rng);
    out.push(...(card ? ask(card) : [`  (no question for ${item})`, '']));
  }

  head('MY CHART: every card on your wheel');
  for (const b of BODIES) out.push(...reading(readPlacement(you, b as BodyId, 'self')));
  for (let h = 1; h <= 12; h++) out.push(...reading(readHouse(you, h)));
  for (const a of you.chart.aspects) out.push(...reading(readAspect(you, a)));
  out.push(...reading(readElement(you)), ...reading(readRuler(you)));

  for (const other of others) {
    head(`${other.name.toUpperCase()}'S CHART, and the two of you`);
    // Only the bodies whose text is written about someone else (the screens show no others).
    for (const b of OTHER_BODIES) {
      out.push(...reading(readPlacement(other, b, 'other')));
    }
    out.push(...reading(readElement(other, 'other')));
    for (const a of synastry(you.chart, other.chart))
      out.push(...reading(readSynastry(you, other, a)));
  }

  head("TONIGHT'S SKY, fourteen days on the fixture sky");
  const sky = fixtureSky();
  for (let day = 20800; day < 20814; day++) {
    const t = tonightReading(sky, you, day);
    out.push(
      `--- day ${day}: Moon in ${t.moonSign}, ${t.phaseName}`,
      `    ${t.moonLine}`,
      `    ${t.phaseNote}`,
      `    ${t.transitLine}`,
      `    ${t.transitText}`,
    );
    if (t.retro) out.push(`    retro: ${t.retro.text}`);
    out.push(
      `    > ${t.affirmation}`,
      `    * ${t.small.text}`,
      `    page: ${journalPrompt(sky, you, day).text}`,
      '',
    );
  }
  return out.join('\n') + '\n';
}
