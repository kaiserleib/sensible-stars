import type { Place } from '../astro/types';
import { SRS } from '../content/srs';
import { LESSON } from '../content/timing';
import type { DebugSaveId } from '../debug/flags';
import { createRng, type Rng } from '../engine/rng';
import { allItems, lessonSpec, unitLessons } from '../game/quiz';
import { castPeople, createDefaultSave, today, type FirstRunStep, type SaveData } from '../meta';
import type { JournalPage } from '../meta/journal';
import type { Memory, Person, PersonChart } from '../sim/types';

// Crafted saves for `?save=` (docs/design.md → "Dev moments"): store screenshots, ad
// capture and e2e reach any screen through them. Everyone here is made up. The places are
// rows of the city table, written out so this file doesn't load the table itself
// (`debugSaves.test.ts` checks them against it).

const PORTLAND: Place = {
  name: 'Portland, OR',
  lat: 45.52,
  lon: -122.68,
  tz: 'America/Los_Angeles',
  offsetMin: 0,
};
const LISBON: Place = {
  name: 'Lisbon, PT',
  lat: 38.73,
  lon: -9.15,
  tz: 'Europe/Lisbon',
  offsetMin: 0,
};
const GALWAY: Place = {
  name: 'Galway, IE',
  lat: 53.27,
  lon: -9.05,
  tz: 'Europe/Dublin',
  offsetMin: 0,
};

/** The sample people: the player, a partner, and a friend whose birth time nobody knows. */
export const DEBUG_PEOPLE: readonly Person[] = [
  {
    id: 0,
    name: 'Juniper',
    kind: 'friend',
    birth: { year: 1990, month: 7, day: 2, minute: 845, place: PORTLAND },
  },
  {
    id: 1,
    name: 'Sol',
    kind: 'partner',
    birth: { year: 1988, month: 11, day: 7, minute: 380, place: LISBON },
  },
  {
    id: 2,
    name: 'Wren',
    kind: 'friend',
    birth: { year: 2001, month: 9, day: 30, minute: null, place: GALWAY },
  },
];

function person(i: number): Person {
  const p = DEBUG_PEOPLE[i] as Person;
  return { ...p, birth: { ...p.birth, place: { ...p.birth.place } } };
}

/** Remembers `item` at strength `s`; `dueToday` puts it in tonight's review. */
function remember(
  m: Memory,
  item: string,
  s: number,
  day: number,
  dueToday: boolean,
  rng: Rng,
): void {
  const gap = SRS.intervalDays[s] ?? 0;
  m[item] = {
    s,
    due: dueToday || gap === 0 ? day - rng.int(0, 1) : day + rng.int(1, gap),
    seen: s + rng.int(0, 2),
    wrong: s <= 2 ? rng.int(0, 2) : rng.int(0, 1),
  };
}

/** Marks a lesson finished or a Checkpoint passed, with a believable best. */
function done(s: SaveData, id: string, rng: Rng): void {
  const cp = id.endsWith('.cp');
  (cp ? s.progress.passed : s.progress.finished).push(id);
  const of = cp ? LESSON.checkpointQuestions : LESSON.questions;
  s.progress.best[id] = of - rng.int(0, 2);
}

/** Everything the lessons in `ids` taught, at a strength from `lo` to `hi`. */
function learn(
  s: SaveData,
  charts: readonly PersonChart[],
  ids: readonly string[],
  lo: number,
  hi: number,
  day: number,
  rng: Rng,
): void {
  for (const id of ids) {
    done(s, id, rng);
    for (const item of lessonSpec(id, charts)?.pool ?? []) {
      if (s.memory[item]) continue;
      remember(s.memory, item, rng.int(lo, hi), day, rng.chance(0.2), rng);
    }
  }
}

/** A player in unit 3 with one person, a streak of 4 and yesterday's small thing still open. */
function mid(day: number): SaveData {
  const s = createDefaultSave();
  const rng = createRng('debug-mid');
  s.people = [person(0), person(1)];
  s.nextPersonId = 2;
  const charts = castPeople(s.people);
  const main = unitLessons(charts);
  const unit = (n: number): string[] => main.filter((id) => id.startsWith(`u${n}.`));
  learn(s, charts, unit(1), 3, 5, day, rng);
  learn(s, charts, unit(2), 2, 4, day, rng);
  learn(s, charts, ['u3.1'], 1, 2, day, rng);
  learn(s, charts, ['p1.1.1'], 1, 3, day, rng);
  s.xp = 840;
  s.streak = { day: day - 1, length: 4, best: 6 };
  s.tonight = { day: day - 1 };
  s.small = { day: day - 1, id: 'connect.4', state: 'open' };
  s.kept = 3;
  s.seen = { onboarded: true, 'aboutPerson.1': true };
  s.stats = { readings: 9, questions: 94, right: 77, journalNights: 3 };
  s.journalDay = day - 2;
  s.firstRun = { step: 'done', day: day - 9, later: -1 };
  return s;
}

/** A player and two people with everything passed: mostly strong, some of it due today. */
function all(day: number): SaveData {
  const s = createDefaultSave();
  const rng = createRng('debug-all');
  s.people = [person(0), person(1), person(2)];
  s.nextPersonId = 3;
  const charts = castPeople(s.people);
  for (const id of unitLessons(charts)) done(s, id, rng);
  for (const p of charts)
    if (p.id !== 0) for (const id of unitLessons(charts, p.id)) done(s, id, rng);
  for (const item of allItems(charts)) {
    // Mostly KNOWN and MASTERED, a tail of FAMILIAR; about one in ten is due tonight.
    const roll = rng.next();
    const strength = roll < 0.15 ? 3 : roll < 0.55 ? 4 : 5;
    remember(s.memory, item, strength, day, rng.chance(0.1), rng);
  }
  s.xp = 6480;
  s.streak = { day: day - 1, length: 12, best: 21 };
  s.tonight = { day: day - 1 };
  s.small = { day: day - 1, id: 'outside.2', state: 'open' };
  s.kept = 17;
  s.stargazingBest = 23;
  s.seen = { onboarded: true, 'aboutPerson.1': true, 'aboutPerson.2': true };
  s.stats = { readings: 58, questions: 655, right: 588, journalNights: 6 };
  s.journalDay = day - 1;
  s.firstRun = { step: 'done', day: day - 40, later: -1 };
  return s;
}

/** `fresh` is a first launch, with nobody in it; `mid` and `all` are as described above. */
export function debugSave(id: DebugSaveId, day: number = today()): SaveData {
  if (id === 'mid') return mid(day);
  if (id === 'all') return all(day);
  return createDefaultSave();
}

/**
 * `?scene=firstrun`: the sample player with a chart and nothing else, onboarded today and
 * at `step` of the first run.
 */
export function debugFirstRun(step: FirstRunStep, day: number = today()): SaveData {
  const s = createDefaultSave();
  s.people = [person(0)];
  s.nextPersonId = 1;
  s.seen = { onboarded: true };
  s.firstRun = { step, day, later: -1 };
  return s;
}

interface SamplePage {
  /** Nights ago. */
  ago: number;
  weather: JournalPage['weather'];
  promptId: string;
  text: string;
}

// Invented pages, the ordinary kind. None is tonight's, so WRITE is still on offer.
const PAGES: readonly SamplePage[] = [
  {
    ago: 1,
    weather: 1,
    promptId: 'phase.waxing.0',
    text: 'The balcony tomatoes, of all things. Three green ones this morning. Also my patience on the phone with the landlord, which is new.',
  },
  {
    ago: 2,
    weather: 2,
    promptId: 'phase.waning.0',
    text: "The Thursday rota. I have carried it for a month and nobody asked me to. Tomorrow I'll hand it back and see what happens.",
  },
  {
    ago: 5,
    weather: 0,
    promptId: 'phase.new.3',
    text: 'Bird calls. I keep stopping on the path to listen and then feeling silly about it. Ten minutes on Saturday with the window open would do.',
  },
  {
    ago: 9,
    weather: 3,
    promptId: 'phase.waning.5',
    text: 'Tired in my shoulders more than anywhere. Said no to the second meeting and the sky stayed up. Bath, then bed by ten.',
  },
  {
    ago: 14,
    weather: 4,
    promptId: 'phase.full.0',
    text: 'Loud day inside. Three good things anyway: soup, the long way home, a message from Wren with a photo of her dog in a hat.',
  },
  {
    ago: 20,
    weather: 1,
    promptId: 'phase.waxing.1',
    text: 'I did the hard phone call before lunch instead of carrying it around all day. That is worth writing down.',
  },
];

/** The journal that goes with a dev save: a few invented pages for `mid`, more for `all`. */
export function debugJournal(id: DebugSaveId, day: number = today()): JournalPage[] {
  const count = id === 'all' ? PAGES.length : id === 'mid' ? 3 : 0;
  return PAGES.slice(0, count).map((p) => ({
    day: day - p.ago,
    weather: p.weather,
    promptId: p.promptId,
    text: p.text,
    // Late on its own evening.
    updated: (day - p.ago) * 86_400_000 + 79_200_000,
  }));
}
