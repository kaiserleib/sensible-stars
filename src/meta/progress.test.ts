import { describe, expect, it } from 'vitest';
import type { Birth } from '../astro';
import { TONIGHT } from '../content/timing';
import { RANKS, XP } from '../content/xp';
import { MAX_PEOPLE, type LessonKind, type LessonSummary, type Memory } from '../sim/types';
import {
  applyLesson,
  daysAwayOn,
  firstRunActive,
  firstRunAfter,
  firstRunShown,
  hasRoom,
  journalDotOn,
  LEARN_OFFER_AFTER_DAYS,
  learnDotOn,
  learnOfferDue,
  openSmall,
  SEEN_LEARN_OFFER,
  SEEN_LEARN_OPENED,
  streakOn,
  withCheckIn,
  withFirstRunBegun,
  withFirstRunStep,
  withJournal,
  withPageLeftForLater,
  withoutPerson,
  withPerson,
  withPersonEdited,
  withProgressReset,
  withSeen,
  withTonight,
  type NewPerson,
} from './progress';
import {
  createDefaultSave,
  FIRST_RUN_STEPS,
  NEVER,
  normalize,
  type FirstRunStep,
  type SaveData,
} from './schema';

const DAY = 20000;
const PLACE = { name: 'Helena, MT', lat: 46.59, lon: -112.04, tz: 'America/Denver', offsetMin: 0 };

function birth(over: Partial<Birth> = {}): Birth {
  return { year: 1990, month: 7, day: 4, minute: 615, place: { ...PLACE }, ...over };
}

function someone(name: string, over: Partial<NewPerson> = {}): NewPerson {
  return { name, kind: 'friend', birth: birth(), ...over };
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

function reading(id: string, kind: LessonKind, over: Partial<LessonSummary> = {}): LessonSummary {
  return summary({ lessonId: id, kind, ...over });
}

const mem = (s = 1): Memory[string] => ({ s, due: DAY, seen: 1, wrong: 0 });

/** Juniper (0), Sol (1) and Wren (2), with memory and branch progress for all of them. */
function cast(): SaveData {
  let s = createDefaultSave();
  s = withPerson(s, someone('Juniper')).save;
  s = withPerson(s, someone('Sol', { kind: 'partner' })).save;
  s = withPerson(s, someone('Wren')).save;
  return {
    ...s,
    memory: {
      'z.element.leo': mem(3),
      'c.0.sign.moon': mem(),
      'c.0.element': mem(),
      'c.1.sign.sun': mem(),
      'c.1.do.venus': mem(),
      's.1.is.mars-moon': mem(),
      'c.2.sign.sun': mem(),
      's.2.do.sun-moon': mem(),
      'c.12.sign.sun': mem(),
      's.10.is.sun-sun': mem(),
    },
    progress: {
      finished: ['u1.1', 'u1.2', 'p1.1.1', 'p1.1.2', 'p2.1.1', 'p12.1.1'],
      passed: ['u1.cp', 'p1.1.cp', 'p2.1.cp'],
      best: { 'u1.1': 9, 'p1.1.1': 7, 'p1.1.cp': 11, 'p2.1.1': 10 },
    },
    seen: { onboarded: true, 'aboutPerson.1': true, 'aboutPerson.2': true },
  };
}

describe('applyLesson', () => {
  it('a finished lesson: memory, XP, finished, best, streak, stats', () => {
    const memory: Memory = { 'z.element.leo': mem(2) };
    const { save, result } = applyLesson(createDefaultSave(), summary(), memory, DAY);
    expect(save.memory).toEqual(memory);
    expect(save.memory).not.toBe(memory);
    expect(save.xp).toBe(120);
    expect(save.progress).toEqual({ finished: ['u1.1'], passed: [], best: { 'u1.1': 8 } });
    expect(save.streak).toEqual({ day: DAY, length: 1, best: 1 });
    expect(save.stats).toEqual({ readings: 1, questions: 10, right: 8, journalNights: 0 });
    expect(result).toEqual({
      xp: 120,
      rankBefore: 0,
      rankAfter: 0,
      firstPass: true,
      streak: 1,
      streakExtended: true,
    });
  });

  it('does not change the save it was given', () => {
    const before = createDefaultSave();
    applyLesson(before, summary(), { 'z.element.leo': mem() }, DAY);
    expect(before).toEqual(createDefaultSave());
  });

  it('a replay keeps the best right-count and is not a first pass', () => {
    let s = applyLesson(createDefaultSave(), summary({ right: 8 }), {}, DAY).save;
    const worse = applyLesson(s, summary({ right: 5 }), {}, DAY);
    expect(worse.save.progress.best['u1.1']).toBe(8);
    expect(worse.save.progress.finished).toEqual(['u1.1']);
    expect(worse.result.firstPass).toBe(false);
    expect(worse.result.streakExtended).toBe(false);
    s = applyLesson(worse.save, summary({ right: 10 }), {}, DAY).save;
    expect(s.progress.best['u1.1']).toBe(10);
    expect(s.stats.readings).toBe(3);
    expect(s.xp).toBe(360);
  });

  it('a passed Checkpoint is passed, not finished', () => {
    const cp = reading('u1.cp', 'checkpoint', { asked: 12, right: 12, misses: 0, xp: 300 });
    const { save, result } = applyLesson(createDefaultSave(), cp, {}, DAY);
    expect(save.progress).toEqual({ finished: [], passed: ['u1.cp'], best: { 'u1.cp': 12 } });
    expect(result.firstPass).toBe(true);
    expect(result.rankBefore).toBe(0);
    expect(result.rankAfter).toBe(1);
    expect(RANKS[result.rankAfter]?.name).toBe('Sky Reader');
    expect(applyLesson(save, cp, {}, DAY).result.firstPass).toBe(false);
  });

  it('a closed Checkpoint keeps its XP, its best and the day, and is not passed', () => {
    const closed = reading('u1.cp', 'checkpoint', { passed: false, asked: 7, right: 4, xp: 40 });
    const { save, result } = applyLesson(createDefaultSave(), closed, {}, DAY);
    expect(save.progress).toEqual({ finished: [], passed: [], best: { 'u1.cp': 4 } });
    expect(save.xp).toBe(40);
    expect(save.streak.length).toBe(1);
    expect(save.stats.readings).toBe(1);
    expect(result.firstPass).toBe(false);
  });

  it('an abandoned reading keeps its memory and XP and nothing else', () => {
    const memory: Memory = { 'z.mode.leo': mem() };
    const left = summary({ completed: false, passed: false, asked: 4, right: 3, xp: 34 });
    const { save, result } = applyLesson(createDefaultSave(), left, memory, DAY);
    expect(save).toEqual({ ...createDefaultSave(), memory, xp: 34 });
    expect(result).toEqual({
      xp: 34,
      rankBefore: 0,
      rankAfter: 0,
      firstPass: false,
      streak: 0,
      streakExtended: false,
    });
  });

  it('stargazing keeps the best right-count apart from the lessons', () => {
    let s = applyLesson(
      createDefaultSave(),
      reading('stargazing', 'stargazing', { right: 14 }),
      {},
      DAY,
    ).save;
    expect(s.stargazingBest).toBe(14);
    expect(s.progress).toEqual({ finished: [], passed: [], best: {} });
    expect(s.streak.length).toBe(1);
    s = applyLesson(s, reading('stargazing', 'stargazing', { right: 9 }), {}, DAY).save;
    expect(s.stargazingBest).toBe(14);
    s = applyLesson(s, reading('stargazing', 'stargazing', { right: 20 }), {}, DAY).save;
    expect(s.stargazingBest).toBe(20);
  });

  it("tonight's review counts for the day and the stats, and marks nothing", () => {
    const { save } = applyLesson(
      createDefaultSave(),
      reading('tonight', 'tonight', { asked: 6, right: 6 }),
      {},
      DAY,
    );
    expect(save.progress).toEqual({ finished: [], passed: [], best: {} });
    expect(save.streak.day).toBe(DAY);
    expect(save.stats.questions).toBe(6);
  });

  it('stores only well-formed memory and whole, positive numbers', () => {
    const bad = { 'z.element.leo': mem(), junk: mem(), 'z.mode.leo': null } as unknown as Memory;
    const odd = summary({ xp: NaN, right: -3, asked: 2.7 });
    const { save } = applyLesson(createDefaultSave(), odd, bad, DAY);
    expect(Object.keys(save.memory)).toEqual(['z.element.leo']);
    expect(save.xp).toBe(0);
    expect(save.stats).toEqual({ readings: 1, questions: 2, right: 0, journalNights: 0 });
    expect(save.progress.best).toEqual({});
    expect(normalize(save)).toEqual(save);
  });
});

describe('the streak', () => {
  const play = (s: SaveData, day: number) => applyLesson(s, summary(), {}, day);

  it('grows on consecutive days and once a day', () => {
    let r = play(createDefaultSave(), DAY);
    r = play(r.save, DAY);
    expect(r.save.streak.length).toBe(1);
    r = play(r.save, DAY + 1);
    expect(r.result).toMatchObject({ streak: 2, streakExtended: true });
    r = play(r.save, DAY + 2);
    expect(r.save.streak).toEqual({ day: DAY + 2, length: 3, best: 3 });
  });

  it('a missed day resets it to 1 and keeps the best', () => {
    let s = play(createDefaultSave(), DAY).save;
    s = play(s, DAY + 1).save;
    s = play(s, DAY + 2).save;
    const r = play(s, DAY + 4);
    expect(r.save.streak).toEqual({ day: DAY + 4, length: 1, best: 3 });
    expect(r.result).toMatchObject({ streak: 1, streakExtended: true });
  });

  it('reads 0 once a day has been missed, without being touched', () => {
    const s = play(play(createDefaultSave(), DAY).save, DAY + 1).save.streak;
    expect(streakOn(s, DAY + 1)).toBe(2);
    expect(streakOn(s, DAY + 2)).toBe(2);
    expect(streakOn(s, DAY + 3)).toBe(0);
    expect(streakOn(createDefaultSave().streak, DAY)).toBe(0);
  });

  it('counts the days away', () => {
    const s = play(createDefaultSave(), DAY).save.streak;
    expect(daysAwayOn(s, DAY)).toBe(0);
    expect(daysAwayOn(s, DAY + 5)).toBe(5);
    expect(daysAwayOn(s, DAY - 2)).toBe(0);
    expect(daysAwayOn(createDefaultSave().streak, DAY)).toBe(0);
  });

  it('is not hurt by a clock that goes backwards', () => {
    const s = play(play(createDefaultSave(), DAY).save, DAY + 1).save;
    const r = play(s, DAY - 3);
    expect(r.save.streak).toEqual(s.streak);
    expect(r.result.streakExtended).toBe(false);
  });

  it('is shared by readings, Tonight and the journal', () => {
    let s = play(createDefaultSave(), DAY).save;
    s = withTonight(s, DAY + 1, 'rest.1').save;
    const j = withJournal(s, DAY + 2);
    expect(j.save.streak).toEqual({ day: DAY + 2, length: 3, best: 3 });
    expect(j.result.streak).toBe(3);
    expect(withTonight(j.save, DAY + 2, 'rest.2').result.streakExtended).toBe(false);
  });

  it('works from day 0', () => {
    const r = play(createDefaultSave(), 0);
    expect(r.save.streak).toEqual({ day: 0, length: 1, best: 1 });
    expect(play(r.save, 1).save.streak.length).toBe(2);
  });
});

describe('people', () => {
  it('the first person added is the player, id 0; ids go up from there', () => {
    const a = withPerson(createDefaultSave(), someone('  Juniper  '));
    expect(a.id).toBe(0);
    expect(a.save.people).toEqual([{ id: 0, name: 'Juniper', kind: 'friend', birth: birth() }]);
    const b = withPerson(a.save, someone('Sol', { kind: 'partner' }));
    expect(b.id).toBe(1);
    expect(b.save.people.map((p) => p.id)).toEqual([0, 1]);
    expect(b.save.nextPersonId).toBe(2);
  });

  it('never reuses an id', () => {
    let s = cast();
    s = withoutPerson(s, 2);
    const r = withPerson(s, someone('Ash'));
    expect(r.id).toBe(3);
    expect(r.save.people.map((p) => p.id)).toEqual([0, 1, 3]);
  });

  it('stops at the maximum', () => {
    let s = createDefaultSave();
    for (let i = 0; i < MAX_PEOPLE; i++) {
      expect(hasRoom(s)).toBe(true);
      s = withPerson(s, someone(`P${i}`)).save;
    }
    expect(hasRoom(s)).toBe(false);
    const full = withPerson(s, someone('Extra'));
    expect(full.id).toBe(-1);
    expect(full.save).toBe(s);
  });

  it('refuses a person without a usable name, kind or birth', () => {
    const s = createDefaultSave();
    expect(withPerson(s, someone('   ')).id).toBe(-1);
    expect(withPerson(s, someone('Sol', { birth: birth({ month: 2, day: 31 }) })).id).toBe(-1);
    expect(withPerson(s, someone('Sol', { kind: 'rival' as never })).id).toBe(-1);
    expect(withPerson(s, someone('Sol', { birth: birth({ minute: 2000 }) })).save).toBe(s);
  });

  it('cuts a long name', () => {
    const r = withPerson(createDefaultSave(), someone('A'.repeat(40)));
    expect(r.save.people[0]?.name).toBe('A'.repeat(12));
  });

  it('makes a player again if the list somehow has none', () => {
    const s = { ...cast(), people: cast().people.filter((p) => p.id !== 0) };
    const r = withPerson(s, someone('Juniper'));
    expect(r.id).toBe(0);
    expect(r.save.people.map((p) => p.id)).toEqual([0, 1, 2]);
    expect(r.save.nextPersonId).toBe(3);
  });

  it('a new name or kind deletes nothing', () => {
    const s = cast();
    const out = withPersonEdited(s, 1, { name: ' Solana ', kind: 'friend' });
    expect(out.people[1]).toEqual({ id: 1, name: 'Solana', kind: 'friend', birth: birth() });
    expect(out.memory).toBe(s.memory);
    expect(out.progress).toBe(s.progress);
    // Saving the form with the same birth is not a change either.
    expect(withPersonEdited(s, 1, { birth: birth() }).memory).toBe(s.memory);
    expect(
      withPersonEdited(s, 1, { birth: birth({ place: { ...PLACE, name: 'Home' } }) }).memory,
    ).toBe(s.memory);
  });

  it("a new birth deletes that person's items and the pair's, and their branch", () => {
    const s = cast();
    const out = withPersonEdited(s, 1, { birth: birth({ day: 5 }) });
    expect(out.people[1]?.birth.day).toBe(5);
    expect(Object.keys(out.memory).sort()).toEqual(
      [
        'z.element.leo',
        'c.0.sign.moon',
        'c.0.element',
        'c.2.sign.sun',
        's.2.do.sun-moon',
        'c.12.sign.sun',
        's.10.is.sun-sun',
      ].sort(),
    );
    expect(out.progress).toEqual({
      finished: ['u1.1', 'u1.2', 'p2.1.1', 'p12.1.1'],
      passed: ['u1.cp', 'p2.1.cp'],
      best: { 'u1.1': 9, 'p2.1.1': 10 },
    });
    expect(out.seen).toBe(s.seen);
  });

  it('losing the birth time is a new birth', () => {
    const out = withPersonEdited(cast(), 2, { birth: birth({ minute: null }) });
    expect(out.memory['c.2.sign.sun']).toBeUndefined();
    expect(out.memory['s.2.do.sun-moon']).toBeUndefined();
    expect(out.memory['c.1.sign.sun']).toBeDefined();
    expect(out.progress.passed).toEqual(['u1.cp', 'p1.1.cp']);
  });

  it("the player's new birth deletes every chart and synastry item and keeps the zodiac", () => {
    const s = cast();
    const out = withPersonEdited(s, 0, { birth: birth({ year: 1991 }) });
    expect(Object.keys(out.memory)).toEqual(['z.element.leo']);
    expect(out.progress).toEqual(s.progress);
  });

  it('an invalid edit, or an unknown person, changes nothing', () => {
    const s = cast();
    expect(withPersonEdited(s, 1, { name: '  ' })).toBe(s);
    expect(withPersonEdited(s, 1, { birth: birth({ month: 2, day: 30 }) })).toBe(s);
    expect(withPersonEdited(s, 1, { kind: 'boss' as never })).toBe(s);
    expect(withPersonEdited(s, 7, { name: 'Ghost' })).toBe(s);
  });

  it('deleting a person deletes their items, their branch and their flags', () => {
    const s = cast();
    const out = withoutPerson(s, 1);
    expect(out.people.map((p) => p.name)).toEqual(['Juniper', 'Wren']);
    expect(Object.keys(out.memory).sort()).toEqual(
      [
        'z.element.leo',
        'c.0.sign.moon',
        'c.0.element',
        'c.2.sign.sun',
        's.2.do.sun-moon',
        'c.12.sign.sun',
        's.10.is.sun-sun',
      ].sort(),
    );
    expect(out.progress.finished).toEqual(['u1.1', 'u1.2', 'p2.1.1', 'p12.1.1']);
    expect(out.progress.passed).toEqual(['u1.cp', 'p2.1.cp']);
    expect(out.progress.best).toEqual({ 'u1.1': 9, 'p2.1.1': 10 });
    expect(out.seen).toEqual({ onboarded: true, 'aboutPerson.2': true });
    expect(out.nextPersonId).toBe(3);
  });

  it('never deletes the player, and ignores an unknown id', () => {
    const s = cast();
    expect(withoutPerson(s, 0)).toBe(s);
    expect(withoutPerson(s, 9)).toBe(s);
  });
});

describe('the small thing', () => {
  const given = (): SaveData => withTonight(createDefaultSave(), DAY, 'rest.3').save;

  it('is open from the next day, not the day it was given', () => {
    const s = given();
    expect(s.small).toEqual({ day: DAY, id: 'rest.3', state: 'open' });
    expect(openSmall(s, DAY)).toBeNull();
    expect(openSmall(s, DAY + 1)).toEqual(s.small);
    expect(openSmall(s, DAY + TONIGHT.smallExpiryDays)).toEqual(s.small);
    expect(openSmall(createDefaultSave(), DAY)).toBeNull();
  });

  it('kept: XP, the total, and it is closed', () => {
    const r = withCheckIn(given(), true, DAY + 1);
    expect(r.xp).toBe(XP.kept);
    expect(r.save.xp).toBe(XP.tonight + XP.kept);
    expect(r.save.kept).toBe(1);
    expect(r.save.small?.state).toBe('kept');
    expect(openSmall(r.save, DAY + 1)).toBeNull();
    // A second tap is nothing.
    const again = withCheckIn(r.save, true, DAY + 1);
    expect(again.xp).toBe(0);
    expect(again.save).toBe(r.save);
  });

  it('skipped: nothing given, nothing taken, and it is closed', () => {
    const r = withCheckIn(given(), false, DAY + 2);
    expect(r.xp).toBe(0);
    expect(r.save.xp).toBe(XP.tonight);
    expect(r.save.kept).toBe(0);
    expect(r.save.small?.state).toBe('skipped');
    expect(r.save.streak).toEqual(given().streak);
    expect(openSmall(r.save, DAY + 2)).toBeNull();
  });

  it('expires without being asked about', () => {
    const s = given();
    const late = DAY + TONIGHT.smallExpiryDays + 1;
    expect(openSmall(s, late)).toBeNull();
    const r = withCheckIn(s, true, late);
    expect(r.xp).toBe(0);
    expect(r.save.kept).toBe(0);
    expect(r.save.small).toEqual({ day: DAY, id: 'rest.3', state: 'expired' });
  });

  it("is replaced by the next night's", () => {
    const next = withTonight(given(), DAY + 1, 'tidy.7').save;
    expect(next.small).toEqual({ day: DAY + 1, id: 'tidy.7', state: 'open' });
    expect(openSmall(next, DAY + 1)).toBeNull();
    expect(openSmall(next, DAY + 2)?.id).toBe('tidy.7');
    expect(next.kept).toBe(0);
  });

  it('cannot be checked in on the day it was given', () => {
    const s = given();
    expect(withCheckIn(s, true, DAY)).toEqual({ save: s, xp: 0 });
  });
});

describe("Tonight's Sky", () => {
  it('rewards once a day', () => {
    const first = withTonight(createDefaultSave(), DAY, 'rest.3');
    expect(first.result).toEqual({
      xp: XP.tonight,
      rankBefore: 0,
      rankAfter: 0,
      streak: 1,
      streakExtended: true,
    });
    expect(first.save.tonight).toEqual({ day: DAY });
    const second = withTonight(first.save, DAY, 'move.9');
    expect(second.save).toBe(first.save);
    expect(second.result).toMatchObject({ xp: 0, streak: 1, streakExtended: false });
    expect(second.save.small?.id).toBe('rest.3');
    const tomorrow = withTonight(second.save, DAY + 1, 'move.9');
    expect(tomorrow.save.xp).toBe(XP.tonight * 2);
    expect(tomorrow.result.streak).toBe(2);
  });

  it('after a kept check-in the new small thing takes its place', () => {
    let s = withTonight(createDefaultSave(), DAY, 'rest.3').save;
    s = withCheckIn(s, true, DAY + 1).save;
    s = withTonight(s, DAY + 1, 'say.2').save;
    expect(s.small).toEqual({ day: DAY + 1, id: 'say.2', state: 'open' });
    expect(s.kept).toBe(1);
    expect(s.xp).toBe(XP.tonight * 2 + XP.kept);
  });
});

describe('the journal reward', () => {
  it('is given for the first page of a day only', () => {
    const first = withJournal(createDefaultSave(), DAY);
    expect(first.result).toMatchObject({ xp: XP.journal, streak: 1, streakExtended: true });
    expect(first.save.journalDay).toBe(DAY);
    expect(first.save.stats.journalNights).toBe(1);
    const second = withJournal(first.save, DAY);
    expect(second.save).toBe(first.save);
    expect(second.result.xp).toBe(0);
    const next = withJournal(second.save, DAY + 1);
    expect(next.save.xp).toBe(XP.journal * 2);
    expect(next.save.stats.journalNights).toBe(2);
    expect(next.result.streak).toBe(2);
  });

  it('is separate from Tonight on the same day', () => {
    const s = withJournal(withTonight(createDefaultSave(), DAY, 'rest.1').save, DAY).save;
    expect(s.xp).toBe(XP.tonight + XP.journal);
    expect(s.streak.length).toBe(1);
  });
});

describe('one-time moments and starting over', () => {
  it('marks a flag once', () => {
    const s = withSeen(createDefaultSave(), 'aboutPerson.3');
    expect(s.seen).toEqual({ 'aboutPerson.3': true });
    expect(withSeen(s, 'aboutPerson.3')).toBe(s);
  });

  it('reset keeps the people, the settings and onboarding, and nothing else', () => {
    let s = cast();
    s = { ...s, settings: { music: 0, sfx: 0.4, haptics: false, clock24: true } };
    s = applyLesson(s, summary(), s.memory, DAY).save;
    s = withTonight(s, DAY, 'rest.1').save;
    s = withJournal(s, DAY).save;
    s = withCheckIn(s, true, DAY + 1).save;
    const out = withProgressReset(s);
    expect(out).toEqual({
      ...createDefaultSave(),
      settings: s.settings,
      people: s.people,
      nextPersonId: 3,
      seen: { onboarded: true },
    });
    expect(out.streak.day).toBe(NEVER);
    // The first run is not replayed by a progress reset.
    const toured = withFirstRunStep(withFirstRunBegun(createDefaultSave(), DAY), 'done');
    expect(withProgressReset(toured).firstRun).toEqual({ step: 'done', day: DAY, later: NEVER });
    expect(withProgressReset(createDefaultSave())).toEqual(createDefaultSave());
  });
});

describe('the first run', () => {
  const begun = (): SaveData => withFirstRunBegun(createDefaultSave(), DAY);

  it('begins at the end of the chart intro: onboarded, at the reading, dated today', () => {
    const s = begun();
    expect(s.seen.onboarded).toBe(true);
    expect(s.firstRun).toEqual({ step: 'reading', day: DAY, later: NEVER });
    expect(firstRunActive(s)).toBe(true);
  });

  it('beginning again changes nothing for someone already onboarded', () => {
    const s = withFirstRunStep(begun(), 'done');
    expect(withFirstRunBegun(s, DAY + 9)).toBe(s);
  });

  it('is not active before the chart, nor once it is done', () => {
    expect(firstRunActive(createDefaultSave())).toBe(false);
    expect(firstRunActive(withFirstRunStep(begun(), 'tour.learn'))).toBe(true);
    expect(firstRunActive(withFirstRunStep(begun(), 'done'))).toBe(false);
  });

  it('saves a step, and the same step is the same save', () => {
    const s = withFirstRunStep(begun(), 'tour.people');
    expect(s.firstRun).toEqual({ step: 'tour.people', day: DAY, later: NEVER });
    expect(withFirstRunStep(s, 'tour.people')).toBe(s);
  });

  it('runs in the saved order and ends on done', () => {
    const walked: FirstRunStep[] = ['reading'];
    while (walked.at(-1) !== 'done') walked.push(firstRunAfter(walked.at(-1) as FirstRunStep));
    expect(walked).toEqual([...FIRST_RUN_STEPS]);
    expect(firstRunAfter('done')).toBe('done');
  });

  it('shows every step as saved when nothing has been done on the way', () => {
    const view = { hasOthers: false, hasPage: false };
    for (const step of FIRST_RUN_STEPS) expect(firstRunShown(step, view)).toBe(step);
  });

  it('passes over "add someone" once someone was added during the tour', () => {
    expect(firstRunShown('add', { hasOthers: true, hasPage: false })).toBe('page');
    expect(firstRunShown('tour.learn', { hasOthers: true, hasPage: false })).toBe('tour.learn');
  });

  it("passes over tonight's page once it is written", () => {
    expect(firstRunShown('page', { hasOthers: false, hasPage: true })).toBe('done');
    expect(firstRunShown('add', { hasOthers: false, hasPage: true })).toBe('add');
    // Both: straight to the end.
    expect(firstRunShown('add', { hasOthers: true, hasPage: true })).toBe('done');
  });

  it('LATER TONIGHT ends it and dots JOURNAL for that day, until the page exists', () => {
    const s = withPageLeftForLater(withFirstRunStep(begun(), 'page'), DAY);
    expect(s.firstRun).toEqual({ step: 'done', day: DAY, later: DAY });
    expect(journalDotOn(s, DAY, false)).toBe(true);
    expect(journalDotOn(s, DAY, true)).toBe(false);
    expect(journalDotOn(s, DAY + 1, false)).toBe(false);
    // WRITE NOW, or a page written on the way, never dots it.
    expect(journalDotOn(withFirstRunStep(begun(), 'done'), DAY, false)).toBe(false);
  });
});

describe('the Learn offer', () => {
  const toured = (): SaveData =>
    withFirstRunStep(withFirstRunBegun(createDefaultSave(), DAY), 'done');

  it('waits for the third day after the chart', () => {
    expect(LEARN_OFFER_AFTER_DAYS).toBe(3);
    const s = toured();
    expect([0, 1, 2].map((d) => learnOfferDue(s, DAY + d))).toEqual([false, false, false]);
    expect(learnOfferDue(s, DAY + 3)).toBe(true);
    expect(learnOfferDue(s, DAY + 30)).toBe(true);
  });

  it('is never made to someone who has finished a lesson', () => {
    const s = applyLesson(toured(), summary(), {}, DAY + 1).save;
    expect(learnOfferDue(s, DAY + 3)).toBe(false);
    expect(learnDotOn(s, DAY + 3)).toBe(false);
    // A lesson left partway is not a lesson finished.
    const left = applyLesson(toured(), summary({ completed: false }), {}, DAY + 1).save;
    expect(learnOfferDue(left, DAY + 3)).toBe(true);
  });

  it('is never made twice', () => {
    const s = withSeen(toured(), SEEN_LEARN_OFFER);
    expect(learnOfferDue(s, DAY + 3)).toBe(false);
    expect(learnOfferDue(s, DAY + 4)).toBe(false);
  });

  it('is never made to a save with no first run on record', () => {
    expect(learnOfferDue(createDefaultSave(), DAY)).toBe(false);
    expect(learnDotOn(createDefaultSave(), DAY)).toBe(false);
  });

  it('dots LEARN from the same day until Learn is opened or a lesson is finished', () => {
    const s = toured();
    expect(learnDotOn(s, DAY + 2)).toBe(false);
    expect(learnDotOn(s, DAY + 3)).toBe(true);
    // The offer being declined leaves the dot; opening Learn takes it away.
    expect(learnDotOn(withSeen(s, SEEN_LEARN_OFFER), DAY + 3)).toBe(true);
    expect(learnDotOn(withSeen(s, SEEN_LEARN_OPENED), DAY + 3)).toBe(false);
  });
});
