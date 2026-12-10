import { describe, expect, it } from 'vitest';
import {
  aspectBetween,
  castChart,
  chartFromLongitudes,
  signIndex,
  signOf,
  skyAt,
  synastry,
  toneOf,
  transits,
  utcOf,
  type Birth,
} from '../src/astro';
import { ORBS } from '../src/content';
import { createRng } from '../src/engine/rng';
import { clearCard, showCard } from '../src/game/card';
import { choiceAt, choiceForKey, optionY } from '../src/game/cardview';
import { createHeadlessGame } from '../src/game/game';
import { startRun, summarize } from '../src/game/lesson';
import {
  lessonSpec,
  makeAsk,
  makeTeach,
  stargazingSpec,
  tonightSpec,
  unitLessons,
  zodiacItems,
} from '../src/game/quiz';
import {
  applyGrade,
  applyTeach,
  createAsked,
  createQueue,
  drawItem,
  dueItems,
  dueRequeue,
  histogram,
  isNew,
  memOf,
  noteAsked,
  requeue,
} from '../src/game/srs';
import {
  journalPrompt,
  journalPromptText,
  nextJournalPrompt,
  placementLine,
  readHouse,
  readPlacement,
  readRuler,
  readSynastry,
  smallThingText,
  tonightReading,
  unhelpful,
} from '../src/lore';
import { CITY_COUNT, manualPlace, placeOf, searchCities } from '../src/places';
import { fixturePeople, fixtureSky } from '../src/sim/fixtures';
import { CHOICES, type Memory } from '../src/sim/types';

// One pass over every wave-0 stub: the exported signatures exist and do the least they
// promise. Each ticket that fills a stub writes real tests beside its source; the
// integration ticket deletes this file.

const DT = 1 / 60;

describe('astro (STUB T01)', () => {
  it('signs, aspects and tones', () => {
    expect(signOf(0)).toBe('aries');
    expect(signOf(359.9)).toBe('pisces');
    expect(signOf(-1)).toBe('pisces');
    expect(signIndex('leo')).toBe(4);
    expect(aspectBetween(10, 102, ORBS.natal)).toEqual({ kind: 'square', orb: 2 });
    expect(aspectBetween(356, 2, ORBS.natal)?.kind).toBe('conjunction');
    expect(aspectBetween(0, 40, ORBS.natal)).toBeNull();
    expect(toneOf('trine', 'mars', 'saturn', true)).toBe('easy');
    expect(toneOf('conjunction', 'sun', 'pluto', true)).toBe('hard');
    expect(toneOf('conjunction', 'sun', 'pluto', false)).toBe('easy');
    expect(toneOf('conjunction', 'venus', 'mars', false)).toBe('hard');
  });

  it('a chart from longitudes: whole-sign houses, balance, ruler, aspects tightest first', () => {
    const c = chartFromLongitudes({ sun: 95, moon: 275, mars: 185, asc: 155 });
    expect(c.timeKnown).toBe(true);
    expect(c.placements.asc.house).toBe(1);
    expect(c.placements.sun).toMatchObject({ sign: 'cancer', degree: 5, house: 11, known: true });
    expect(c.placements.venus.known).toBe(false);
    expect(c.ruler).toBe('mercury');
    expect(c.elements).toEqual({ fire: 0, earth: 1, air: 1, water: 1 });
    expect(c.dominant).toBe('water');
    expect(c.aspects.map((a) => a.orb)).toEqual([...c.aspects.map((a) => a.orb)].sort());
    expect(c.aspects.some((a) => a.a === 'sun' && a.b === 'moon' && a.kind === 'opposition')).toBe(
      true,
    );
  });

  const birth: Birth = {
    year: 1990,
    month: 7,
    day: 4,
    minute: 8 * 60 + 30,
    place: manualPlace(46.59, -112.04, -360),
  };

  it('castChart and skyAt are deterministic and whole', () => {
    expect(utcOf(birth)).toBe(Date.UTC(1990, 6, 4, 14, 30));
    const a = castChart(birth);
    expect(castChart(birth)).toEqual(a);
    expect(a.placements.sun.sign).toBe('cancer');
    expect(a.placements.asc.known).toBe(true);
    const sky = skyAt(utcOf(birth));
    expect(sky.phase).toBeGreaterThanOrEqual(0);
    expect(sky.phase).toBeLessThan(8);
    expect(sky.placements.sun.retro || sky.placements.moon.retro).toBe(false);
    expect(Array.isArray(transits(sky, a))).toBe(true);
  });

  it('no birth time: no angles, no houses, no ruler', () => {
    const c = castChart({ ...birth, minute: null });
    expect(c.timeKnown).toBe(false);
    expect(c.placements.asc.known).toBe(false);
    expect(c.placements.sun.house).toBe(0);
    expect(c.ruler).toBeNull();
  });

  it('synastry always finds at least two aspects', () => {
    const lonely = chartFromLongitudes({ sun: 0 });
    const other = chartFromLongitudes({ sun: 40, moon: 200 });
    expect(synastry(lonely, other)).toHaveLength(2);
  });
});

describe('places (STUB T02)', () => {
  it('searches by prefix, largest first', () => {
    expect(CITY_COUNT).toBeGreaterThan(1000);
    expect(searchCities('l').length).toBe(0);
    expect(searchCities('LO', 2).map((c) => c.name)).toEqual(['London', 'Los Angeles']);
    expect(searchCities('lo', 1)).toHaveLength(1);
    const helena = searchCities('helena')[0]!;
    expect(placeOf(helena)).toMatchObject({ name: 'Helena, MT', tz: 'America/Denver' });
    expect(manualPlace(1.234, -5.678, 90)).toEqual({
      name: '1.23, -5.68',
      lat: 1.234,
      lon: -5.678,
      tz: null,
      offsetMin: 90,
    });
  });
});

describe('lore (STUB T03)', () => {
  const [you, sol] = fixturePeople() as [
    ReturnType<typeof fixturePeople>[0],
    ReturnType<typeof fixturePeople>[0],
  ];

  it('readings come back in three parts', () => {
    const mine = readPlacement(you, 'moon', 'self')!;
    expect(mine.title).toBe('YOUR MOON IN CAPRICORN');
    expect(mine.tradition.length).toBeGreaterThan(0);
    const theirs = readPlacement(sol, 'moon', 'other')!;
    expect(theirs.title).toBe("SOL'S MOON");
    expect(theirs.tradition).toContain('Sol');
    const pair = readSynastry(you, sol, synastry(you.chart, sol.chart)[0]!);
    expect(pair.tradition.length).toBeGreaterThan(0);
    expect(placementLine(you.chart.placements.sun)).toBe('Cancer 5 deg, 11th house');
    const timeless = { ...you, chart: chartFromLongitudes({ sun: 95 }, { timeKnown: false }) };
    expect(readPlacement(timeless, 'moon', 'self')).toBeNull();
    expect(readRuler(timeless)).toBeNull();
    expect(readHouse(timeless, 1)).toBeNull();
    expect(readHouse(you, 11)?.title).toBe('YOUR 11TH HOUSE');
    expect(readRuler(you)?.title).toBe('YOUR CHART RULER');
  });

  it("tonight's reading is filled in", () => {
    const t = tonightReading(fixtureSky(), you, 20800);
    expect(t.moonSign).toBe('scorpio');
    expect(t.phase).toBe(3);
    expect(t.transit).toMatchObject({ planet: 'sun', natal: 'sun' });
    expect(t.transitLine).toBe('Sun is conjunct your identity');
    expect(t.retro?.planet).toBe('mercury');
    expect(t.small.kind).toBe('outside');
    expect(smallThingText(t.small.id)).toBe(t.small.text);
    expect(t.affirmation.length).toBeGreaterThan(0);
    expect(smallThingText('nope.3')).toBe('');
    const moves = unhelpful('self', createRng('u'), 3);
    expect(new Set(moves).size).toBe(3);
  });

  it('the journal prompt alternates between the phase and the natal Moon', () => {
    const sky = fixtureSky();
    const even = journalPrompt(sky, you, 20800);
    const odd = journalPrompt(sky, you, 20801);
    expect(even.id).toMatch(/^phase\.waxing\.\d+$/);
    expect(odd.id).toMatch(/^moon\.capricorn\.\d+$/);
    expect(journalPromptText(even.id)).toBe(even.text);
    expect(even.text.length).toBeGreaterThan(0);
    expect(nextJournalPrompt('moon.capricorn.2')).toMatchObject({ id: 'moon.capricorn.0' });
    expect(nextJournalPrompt('phase.new.3').id).toBe('phase.new.4');
    expect(journalPromptText('nope.x.1')).toBe('');
    expect(nextJournalPrompt('nope')).toEqual({ id: 'nope', text: '' });
  });
});

describe('srs (STUB T04)', () => {
  it('teaches, grades and schedules', () => {
    const m: Memory = {};
    expect(memOf(m, 'a')).toEqual({ s: 0, due: 0, seen: 0, wrong: 0 });
    expect(m.a).toBeUndefined();
    expect(isNew(m, 'a')).toBe(true);
    expect(applyTeach(m, 'a', 100)).toEqual({ item: 'a', from: 0, to: 1 });
    expect(applyTeach(m, 'a', 100)).toBeNull();
    expect(isNew(m, 'a')).toBe(false);
    expect(applyGrade(m, 'a', true, 100)).toEqual({ item: 'a', from: 1, to: 2 });
    expect(m.a).toEqual({ s: 2, due: 101, seen: 1, wrong: 0 });
    expect(dueItems(m, ['a', 'b'], 100)).toEqual([]);
    expect(dueItems(m, ['a', 'b'], 101)).toEqual(['a']);
    expect(applyGrade(m, 'a', false, 101)).toEqual({ item: 'a', from: 2, to: 1 });
    expect(m.a).toMatchObject({ due: 101, wrong: 1 });
    expect(histogram(m, ['a', 'b'])).toEqual([1, 1, 0, 0, 0, 0]);
    const q = createQueue();
    requeue(q, 'a', 4, createRng('q'));
    expect(dueRequeue(q, 6)).toBeNull();
    expect(dueRequeue(q, 10)).toBe('a');
    expect(dueRequeue(q, 99)).toBeNull();
    const asked = createAsked();
    noteAsked(asked, 'a', true);
    noteAsked(asked, 'a', false);
    expect([asked.counts.get('a'), asked.right.has('a')]).toEqual([2, true]);
    const rng = createRng('d');
    for (let i = 0; i < 20; i++) {
      expect(drawItem(m, ['a', 'b'], asked, 101, rng, { exclude: 'a' })).toBe('b');
    }
    expect(drawItem(m, ['a'], asked, 101, rng, { exclude: 'a' })).toBe('a');
    expect(drawItem(m, [], asked, 101, rng)).toBeNull();
  });
});

describe('quiz (T18)', () => {
  const people = fixturePeople();

  it('makes a spec for any well-formed lesson id', () => {
    expect(lessonSpec('u1.1', people)).toMatchObject({ kind: 'lesson', questions: 10, strikes: 0 });
    expect(lessonSpec('u3.cp', people)).toMatchObject({
      kind: 'checkpoint',
      unit: 3,
      questions: 12,
      strikes: 3,
    });
    expect(lessonSpec('p1.2.1', people)).toMatchObject({ person: 1, unit: 2 });
    expect(lessonSpec('tonight', people)).toBeNull();
    expect(lessonSpec('nonsense', people)).toBeNull();
    expect(tonightSpec(people, {}, 20800)).toBeNull();
    const due = { 'z.element.leo': { s: 2, due: 20799, seen: 1, wrong: 0 } };
    expect(tonightSpec(people, due, 20800)).toMatchObject({ kind: 'tonight', questions: 1 });
    expect(stargazingSpec(people, due)).toMatchObject({ questions: 0, strikes: 3 });
    expect(zodiacItems()).toHaveLength(125);
    expect(unitLessons(people).slice(0, 3)).toEqual(['u1.1', 'u1.2', 'u1.cp']);
    expect(unitLessons(people, 1)[0]).toBe('p1.1.1');
  });

  it("asks a real question about a sign's element", () => {
    const card = makeAsk('z.element.leo', people, createRng('q'))!;
    expect(card.ask).toBe('What element is Leo?');
    expect([...card.options].sort()).toEqual(['Air', 'Earth', 'Fire', 'Water']);
    expect(card.options[card.correct]).toBe('Fire');
    expect(card.focus.sign).toBe('leo');
    expect(makeAsk('c.0.sign.moon', people, createRng('q'))?.options).toHaveLength(4);
    expect(makeTeach('g.element.fire', people)?.covers).toEqual([
      'z.element.aries',
      'z.element.leo',
      'z.element.sagittarius',
    ]);
  });
});

describe('card and cardview (STUB T19, T21)', () => {
  it('a question locks, grades, shows feedback and goes', () => {
    const g = createHeadlessGame({ seed: 'card' });
    const w = g.world;
    const seen: string[] = [];
    w.events.on('cardShown', (e) => e.kind === 'ask' && seen.push(`shown ${e.kind}`));
    w.events.on('cardGraded', (e) => seen.push(`graded ${e.right}`));
    w.events.on('cardOver', (e) => e.kind === 'ask' && seen.push('over'));
    startRun(w, 0);
    g.step(DT);
    // The director (T27) teaches before it asks: send the teach cards on.
    for (let i = 0; i < 400 && w.card.phase !== 'ask'; i++) {
      w.input.choice = w.card.phase === 'teach' ? 'next' : null;
      g.step(DT);
    }
    expect(w.card.phase).toBe('ask');
    const card = w.card.card!;
    const right = CHOICES[card.correct]!;

    // Too soon: the question ignores the press.
    w.input.choice = right;
    g.step(DT);
    expect(w.card.phase).toBe('ask');
    for (let i = 0; i < 20; i++) g.step(DT);
    w.input.choice = 'next';
    g.step(DT);
    expect(w.card.phase).toBe('ask');
    w.input.choice = right;
    g.step(DT);
    expect(w.card).toMatchObject({ phase: 'feedback', picked: card.correct, right: true });
    expect(w.lesson).toMatchObject({ asked: 1, right: 1, streak: 1 });
    expect(w.run.score).toBe(10);
    // Seen on its teach card, then answered right.
    expect(w.memory[card.id]?.s).toBe(2);

    for (let i = 0; i < 40; i++) g.step(DT);
    w.input.choice = 'next';
    g.step(DT);
    expect(w.card.phase).toBe('idle');
    expect(seen).toEqual(['shown ask', 'graded true', 'over']);
    expect(summarize(w, false)).toMatchObject({ asked: 1, right: 1, xp: 10, passed: false });
  });

  it('taps and keys become choices only when the card is waiting for them', () => {
    const g = createHeadlessGame({ seed: 'view' });
    const w = g.world;
    expect(choiceAt(w, 120, 280)).toBeNull();
    const ask = makeAsk('z.element.leo', w.people, w.rng)!;
    showCard(w, ask);
    expect(choiceAt(w, 120, optionY(0) + 1)).toBe('opt0');
    expect(choiceAt(w, 120, optionY(3) + 29)).toBe('opt3');
    // T21: a gap between two rows belongs to the nearest one.
    expect(choiceAt(w, 120, optionY(1) - 2)).toBe('opt0');
    expect(choiceAt(w, 120, optionY(0) - 2)).toBeNull();
    expect(choiceAt(w, 4, optionY(1) + 5)).toBeNull();
    expect(choiceAt(w, 120, 150)).toBeNull();
    expect(choiceForKey(w, 'Digit2')).toBe('opt1');
    expect(choiceForKey(w, 'Numpad4')).toBe('opt3');
    expect(choiceForKey(w, 'Space')).toBeNull();

    showCard(w, makeTeach('g.element.fire', w.people)!);
    expect(choiceAt(w, 120, 200)).toBe('next');
    expect(choiceAt(w, 120, 5)).toBeNull();
    expect(choiceForKey(w, 'Enter')).toBe('next');
    expect(choiceForKey(w, 'Digit1')).toBeNull();

    clearCard(w);
    expect(choiceForKey(w, 'Enter')).toBeNull();
  });
});
