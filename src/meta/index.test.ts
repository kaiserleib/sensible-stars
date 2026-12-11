import { afterEach, describe, expect, it } from 'vitest';
import type { Birth } from '../astro';
import { XP } from '../content/xp';
import type { LessonSummary } from '../sim/types';
import * as meta from './index';
import {
  addPerson,
  bestRight,
  bestStreak,
  canAddPerson,
  checkInSmall,
  createDefaultSave,
  daysAway,
  deletePerson,
  flushSave,
  getMemory,
  getSave,
  getSettings,
  hasSeen,
  isFinished,
  isOnboarded,
  isPassed,
  journalNights,
  keptTotal,
  markSeen,
  onSaveChange,
  people,
  peopleCharts,
  player,
  rank,
  recordJournal,
  recordLesson,
  recordTonight,
  resetProgress,
  resetSave,
  resetSaveForTests,
  smallOpen,
  stargazingBest,
  stats,
  streak,
  tonightRead,
  totalXp,
  updatePerson,
  updateSettings,
  useMemorySave,
} from './index';

const DAY = 20000;
const PLACE = { name: 'Helena, MT', lat: 46.59, lon: -112.04, tz: 'America/Denver', offsetMin: 0 };

function birth(over: Partial<Birth> = {}): Birth {
  return { year: 1990, month: 7, day: 4, minute: 615, place: { ...PLACE }, ...over };
}

function summary(over: Partial<LessonSummary> = {}): LessonSummary {
  return {
    lessonId: 'u1.1',
    kind: 'lesson',
    completed: true,
    passed: true,
    asked: 10,
    right: 8,
    misses: 2,
    bestStreak: 5,
    xp: 120,
    bonuses: [],
    moved: [],
    ...over,
  };
}

afterEach(() => resetSaveForTests());

describe('save API', () => {
  it('starts on defaults and never throws before boot', () => {
    expect(getSave()).toEqual(createDefaultSave());
    expect(people()).toEqual([]);
    expect(player()).toBeNull();
    expect(peopleCharts()).toEqual([]);
    expect(isOnboarded()).toBe(false);
    expect(streak(DAY)).toBe(0);
    expect(smallOpen(DAY)).toBeNull();
  });

  it('exports every wrapper the ticket lists', () => {
    const names = [
      'loadSave',
      'getSave',
      'getSettings',
      'updateSettings',
      'useMemorySave',
      'flushSave',
      'resetSave',
      'onSaveChange',
      'resetSaveForTests',
      'people',
      'player',
      'canAddPerson',
      'addPerson',
      'updatePerson',
      'deletePerson',
      'getMemory',
      'recordLesson',
      'isFinished',
      'isPassed',
      'bestRight',
      'streak',
      'bestStreak',
      'daysAway',
      'totalXp',
      'rank',
      'tonightRead',
      'smallOpen',
      'checkInSmall',
      'recordTonight',
      'keptTotal',
      'stargazingBest',
      'hasSeen',
      'markSeen',
      'isOnboarded',
      'stats',
      'resetProgress',
      'recordJournal',
      'journalNights',
      'peopleCharts',
      'dayNumber',
      'noonMs',
      'today',
      'setDayOverride',
    ];
    const api = meta as unknown as Record<string, unknown>;
    for (const n of names) expect(typeof api[n], n).toBe('function');
    // The journal's pages are T37's, imported from their own files.
    for (const n of ['savePage', 'loadJournal', 'exportText']) expect(api[n], n).toBeUndefined();
  });

  it('updateSettings merges and repairs', () => {
    updateSettings({ music: 5, haptics: false, clock24: true });
    expect(getSettings()).toEqual({ music: 1, sfx: 0.8, haptics: false, clock24: true });
  });

  it('notifies listeners across a memory-save swap', () => {
    const seen: number[] = [];
    onSaveChange((s) => seen.push(s.xp));
    const crafted = createDefaultSave();
    crafted.xp = 999;
    useMemorySave(crafted);
    recordLesson(summary({ xp: 1 }), {}, DAY);
    expect(seen).toEqual([999, 1000]);
  });

  it('useMemorySave normalizes what it is given', () => {
    useMemorySave({ ...createDefaultSave(), xp: -4, people: 'nobody' } as never);
    expect(getSave()).toEqual(createDefaultSave());
  });
});

describe('people', () => {
  it('adds, edits and deletes through the store', () => {
    expect(canAddPerson()).toBe(true);
    expect(addPerson({ name: 'Juniper', kind: 'friend', birth: birth() })).toBe(0);
    expect(addPerson({ name: 'Sol', kind: 'partner', birth: birth({ year: 1988 }) })).toBe(1);
    expect(addPerson({ name: '', kind: 'friend', birth: birth() })).toBe(-1);
    expect(player()?.name).toBe('Juniper');
    expect(people().map((p) => p.name)).toEqual(['Juniper', 'Sol']);

    expect(updatePerson(1, { name: 'Solana' })).toBe(true);
    expect(updatePerson(1, { name: ' ' })).toBe(false);
    expect(updatePerson(8, { name: 'Ghost' })).toBe(false);
    expect(people()[1]?.name).toBe('Solana');

    expect(deletePerson(0)).toBe(false);
    expect(deletePerson(1)).toBe(true);
    expect(deletePerson(1)).toBe(false);
    expect(people().map((p) => p.id)).toEqual([0]);
    expect(addPerson({ name: 'Wren', kind: 'family', birth: birth() })).toBe(2);
  });

  it('fills up', () => {
    for (let i = 0; i < 6; i++) addPerson({ name: `P${i}`, kind: 'friend', birth: birth() });
    expect(canAddPerson()).toBe(false);
    expect(addPerson({ name: 'Extra', kind: 'friend', birth: birth() })).toBe(-1);
    expect(people().length).toBe(6);
  });

  it('is onboarded once there is a player and the flag', () => {
    markSeen('onboarded');
    expect(isOnboarded()).toBe(false);
    addPerson({ name: 'Juniper', kind: 'friend', birth: birth() });
    expect(isOnboarded()).toBe(true);
    expect(hasSeen('onboarded')).toBe(true);
    expect(hasSeen('aboutPerson.1')).toBe(false);
  });

  it('casts charts once, and again for a person whose birth changes', () => {
    addPerson({ name: 'Juniper', kind: 'friend', birth: birth() });
    addPerson({ name: 'Sol', kind: 'partner', birth: birth({ year: 1988 }) });
    const a = peopleCharts();
    expect(a.map((p) => [p.id, p.slot, p.name])).toEqual([
      [0, 0, 'Juniper'],
      [1, 1, 'Sol'],
    ]);
    expect(peopleCharts()).toBe(a);
    // Unrelated changes to the save don't cast anything again.
    recordTonight(DAY, 'rest.1');
    expect(peopleCharts()).toBe(a);

    updatePerson(1, { name: 'Solana' });
    const b = peopleCharts();
    expect(b[1]?.name).toBe('Solana');
    expect(b[1]?.chart).toBe(a[1]?.chart);

    updatePerson(1, { birth: birth({ year: 1988, day: 5 }) });
    const c = peopleCharts();
    expect(c[0]?.chart).toBe(a[0]?.chart);
    expect(c[1]?.chart).not.toBe(a[1]?.chart);
    expect(c[1]?.chart.utcMs).not.toBe(a[1]?.chart.utcMs);

    deletePerson(1);
    expect(peopleCharts().map((p) => p.id)).toEqual([0]);
  });

  it('a new birth clears that memory through the store', () => {
    addPerson({ name: 'Juniper', kind: 'friend', birth: birth() });
    addPerson({ name: 'Sol', kind: 'partner', birth: birth() });
    const m = { s: 2, due: DAY, seen: 2, wrong: 0 };
    recordLesson(summary(), { 'z.mode.leo': m, 'c.1.sign.sun': m, 's.1.is.sun-moon': m }, DAY);
    updatePerson(1, { birth: birth({ month: 8 }) });
    expect(Object.keys(getMemory())).toEqual(['z.mode.leo']);
  });
});

describe('readings', () => {
  it('records a lesson and answers the questions screens ask', () => {
    const memory = { 'z.element.leo': { s: 2, due: DAY + 1, seen: 2, wrong: 0 } };
    const result = recordLesson(summary(), memory, DAY);
    expect(result).toMatchObject({ xp: 120, firstPass: true, streak: 1, streakExtended: true });
    expect(isFinished('u1.1')).toBe(true);
    expect(isFinished('u1.2')).toBe(false);
    expect(isPassed('u1.cp')).toBe(false);
    expect(bestRight('u1.1')).toBe(8);
    expect(bestRight('u9.9')).toBe(0);
    expect(totalXp()).toBe(120);
    expect(rank()).toBe(0);
    expect(streak(DAY)).toBe(1);
    expect(streak(DAY + 2)).toBe(0);
    expect(bestStreak()).toBe(1);
    expect(daysAway(DAY + 4)).toBe(4);
    expect(stats()).toEqual({ readings: 1, questions: 10, right: 8, journalNights: 0 });

    recordLesson(summary({ lessonId: 'u1.cp', kind: 'checkpoint', xp: 400 }), memory, DAY + 1);
    expect(isPassed('u1.cp')).toBe(true);
    expect(rank()).toBe(1);
    expect(streak(DAY + 1)).toBe(2);

    recordLesson(
      summary({ lessonId: 'stargazing', kind: 'stargazing', right: 31 }),
      memory,
      DAY + 1,
    );
    expect(stargazingBest()).toBe(31);
  });

  it('getMemory is a copy all the way down', () => {
    recordLesson(summary(), { 'z.element.leo': { s: 2, due: DAY, seen: 2, wrong: 0 } }, DAY);
    const m = getMemory();
    (m['z.element.leo'] as { s: number }).s = 5;
    m['z.mode.leo'] = { s: 1, due: 0, seen: 1, wrong: 0 };
    expect(getMemory()).toEqual({ 'z.element.leo': { s: 2, due: DAY, seen: 2, wrong: 0 } });
  });
});

describe('tonight, the small thing and the journal', () => {
  it('walks through three nights', () => {
    expect(tonightRead(DAY)).toBe(false);
    expect(recordTonight(DAY, 'rest.3')).toMatchObject({ xp: XP.tonight, streak: 1 });
    expect(tonightRead(DAY)).toBe(true);
    expect(recordTonight(DAY, 'rest.4').xp).toBe(0);
    expect(smallOpen(DAY)).toBeNull();

    expect(tonightRead(DAY + 1)).toBe(false);
    expect(smallOpen(DAY + 1)?.id).toBe('rest.3');
    expect(checkInSmall(true, DAY + 1)).toBe(XP.kept);
    expect(checkInSmall(true, DAY + 1)).toBe(0);
    expect(keptTotal()).toBe(1);
    expect(recordTonight(DAY + 1, 'say.1').streak).toBe(2);

    expect(checkInSmall(false, DAY + 2)).toBe(0);
    expect(keptTotal()).toBe(1);
    expect(getSave().small?.state).toBe('skipped');
    expect(totalXp()).toBe(XP.tonight * 2 + XP.kept);
  });

  it('the journal rewards the first page of the day', () => {
    expect(recordJournal(DAY)).toMatchObject({ xp: XP.journal, streak: 1 });
    expect(recordJournal(DAY)).toMatchObject({ xp: 0, streak: 1 });
    expect(journalNights()).toBe(1);
    expect(recordJournal(DAY + 1).streak).toBe(2);
    expect(journalNights()).toBe(2);
  });
});

describe('starting over', () => {
  function played(): void {
    updateSettings({ sfx: 0, clock24: true });
    addPerson({ name: 'Juniper', kind: 'friend', birth: birth() });
    addPerson({ name: 'Sol', kind: 'partner', birth: birth() });
    markSeen('onboarded');
    markSeen('aboutPerson.1');
    recordLesson(summary(), { 'z.element.leo': { s: 2, due: DAY, seen: 2, wrong: 0 } }, DAY);
    recordTonight(DAY, 'rest.1');
    recordJournal(DAY);
  }

  it('resetProgress keeps the people and the settings', async () => {
    played();
    const before = getSave();
    await resetProgress();
    expect(getSave()).toEqual({
      ...createDefaultSave(),
      settings: before.settings,
      people: before.people,
      nextPersonId: 2,
      seen: { onboarded: true },
    });
    expect(isOnboarded()).toBe(true);
    expect(peopleCharts().length).toBe(2);
  });

  it('resetSave wipes everything', async () => {
    played();
    await resetSave();
    expect(getSave()).toEqual(createDefaultSave());
    expect(peopleCharts()).toEqual([]);
  });

  it('every mutation reaches storage', async () => {
    played();
    await flushSave();
    const stored = getSave();
    // A fresh in-memory store fed the same data reads back the same save.
    useMemorySave(JSON.parse(JSON.stringify(stored)));
    expect(getSave()).toEqual(stored);
  });
});

describe('the first run and Learn, through the store', () => {
  afterEach(() => resetSaveForTests());

  function chart(): void {
    useMemorySave();
    addPerson({
      name: 'Juniper',
      kind: 'friend',
      birth: {
        year: 1990,
        month: 7,
        day: 4,
        minute: 615,
        place: { name: 'Helena, MT', lat: 46.59, lon: -112.04, tz: 'America/Denver', offsetMin: 0 },
      },
    });
  }

  it('begins with the chart, is saved step by step, and ends', () => {
    chart();
    expect(meta.inFirstRun()).toBe(false);
    meta.beginFirstRun(DAY);
    expect(isOnboarded()).toBe(true);
    expect(meta.firstRun()).toEqual({ step: 'reading', day: DAY, later: -1 });
    expect(meta.inFirstRun()).toBe(true);
    meta.setFirstRunStep('tour.people');
    expect(getSave().firstRun.step).toBe('tour.people');
    meta.setFirstRunStep('done');
    expect(meta.inFirstRun()).toBe(false);
  });

  it('LATER TONIGHT dots JOURNAL today, until the page exists', () => {
    chart();
    meta.beginFirstRun(DAY);
    meta.leavePageForLater(DAY);
    expect(meta.firstRun()).toEqual({ step: 'done', day: DAY, later: DAY });
    expect(meta.journalDot(DAY, false)).toBe(true);
    expect(meta.journalDot(DAY, true)).toBe(false);
    expect(meta.journalDot(DAY + 1, false)).toBe(false);
  });

  it('the Learn offer: day 3, once, and the dot until Learn is opened', () => {
    chart();
    meta.beginFirstRun(DAY);
    meta.setFirstRunStep('done');
    expect(meta.learnOffer(DAY + 2)).toBe(false);
    expect(meta.learnDot(DAY + 2)).toBe(false);
    expect(meta.learnOffer(DAY + 3)).toBe(true);
    expect(meta.learnDot(DAY + 3)).toBe(true);
    markSeen(meta.SEEN_LEARN_OFFER);
    expect(meta.learnOffer(DAY + 3)).toBe(false);
    expect(meta.learnDot(DAY + 3)).toBe(true);
    markSeen(meta.SEEN_LEARN_OPENED);
    expect(meta.learnDot(DAY + 3)).toBe(false);
  });

  it('a stored save from before the first run loads as done', async () => {
    chart();
    const old = { ...getSave(), version: 1 } as Record<string, unknown>;
    delete old.firstRun;
    old.seen = { onboarded: true };
    old.streak = { day: DAY - 2, length: 1, best: 1 };
    const { MemoryStorage } = await import('../platform/web/storage');
    const mem = new MemoryStorage();
    await mem.set(meta.SAVE_KEY, JSON.stringify(old));
    const loaded = await new meta.SaveStore(mem).load();
    expect(loaded.version).toBe(2);
    expect(loaded.people.map((p) => p.name)).toEqual(['Juniper']);
    expect(loaded.firstRun).toEqual({ step: 'done', day: DAY - 2, later: -1 });
  });
});
