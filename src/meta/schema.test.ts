import { describe, expect, it, vi } from 'vitest';
import type { Birth } from '../astro';
import { MAX_PEOPLE, NAME_MAX } from '../sim/types';
import {
  birthKey,
  cleanName,
  createDefaultSave,
  DEFAULT_SETTINGS,
  NEVER,
  normalize,
  normalizeBirth,
  parseSave,
  SAVE_VERSION,
  SaveFormatError,
  serializeSave,
  type SaveData,
} from './schema';

const HELENA = { name: 'Helena, MT', lat: 46.59, lon: -112.04, tz: 'America/Denver', offsetMin: 0 };

function birth(over: Partial<Birth> = {}): Birth {
  return { year: 1990, month: 7, day: 4, minute: 615, place: { ...HELENA }, ...over };
}

function person(id: number, name = `P${id}`, b: unknown = birth()): unknown {
  return { id, name, kind: 'friend', birth: b };
}

/** A save with something in every field. */
function fullSave(): SaveData {
  const s = createDefaultSave();
  s.settings = { music: 0.2, sfx: 1, haptics: false, clock24: true };
  s.people = [
    { id: 0, name: 'Juniper', kind: 'friend', birth: birth() },
    {
      id: 3,
      name: "O'Neil-2",
      kind: 'partner',
      birth: birth({
        minute: null,
        place: { name: '10, 20', lat: 10, lon: 20, tz: null, offsetMin: -210 },
      }),
    },
  ];
  s.nextPersonId = 4;
  s.memory = {
    'z.element.leo': { s: 3, due: 20500, seen: 4, wrong: 1 },
    'c.3.sign.moon': { s: 1, due: 20498, seen: 1, wrong: 0 },
    's.3.do.mars-moon': { s: 5, due: 20520, seen: 9, wrong: 2 },
  };
  s.progress = {
    finished: ['u1.1', 'p3.1.1'],
    passed: ['u1.cp'],
    best: { 'u1.1': 9, 'u1.cp': 12 },
  };
  s.xp = 1234;
  s.streak = { day: 20499, length: 3, best: 8 };
  s.tonight = { day: 20499 };
  s.small = { day: 20499, id: 'rest.4', state: 'open' };
  s.kept = 5;
  s.stargazingBest = 17;
  s.seen = { onboarded: true, 'aboutPerson.3': true };
  s.stats = { readings: 12, questions: 130, right: 101, journalNights: 4 };
  s.journalDay = 20498;
  return s;
}

describe('defaults', () => {
  it('start with default settings, no people and no progress', () => {
    const s = createDefaultSave();
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.settings).toEqual(DEFAULT_SETTINGS);
    expect(s.settings).toEqual({ music: 0.5, sfx: 0.8, haptics: true, clock24: false });
    expect(s.people).toEqual([]);
    expect(s.nextPersonId).toBe(0);
    expect(s.memory).toEqual({});
    expect(s.progress).toEqual({ finished: [], passed: [], best: {} });
    expect(s.xp).toBe(0);
    expect(s.streak).toEqual({ day: NEVER, length: 0, best: 0 });
    expect(s.tonight).toEqual({ day: NEVER });
    expect(s.small).toBeNull();
    expect(s.journalDay).toBe(NEVER);
    expect(s.firstRun).toEqual({ step: 'reading', day: NEVER, later: NEVER });
  });

  it('has exactly the fields the design lists', () => {
    expect(Object.keys(createDefaultSave()).sort()).toEqual(
      [
        'version',
        'settings',
        'people',
        'nextPersonId',
        'memory',
        'progress',
        'xp',
        'streak',
        'tonight',
        'small',
        'kept',
        'stargazingBest',
        'seen',
        'stats',
        'journalDay',
        'firstRun',
      ].sort(),
    );
  });

  it('hands out independent objects', () => {
    const a = createDefaultSave();
    a.settings.music = 0;
    a.progress.finished.push('u1.1');
    expect(createDefaultSave().settings.music).toBe(DEFAULT_SETTINGS.music);
    expect(createDefaultSave().progress.finished).toEqual([]);
  });

  it('are already normal', () => {
    expect(normalize(createDefaultSave())).toEqual(createDefaultSave());
  });
});

describe('normalize', () => {
  it('round-trips a full save', () => {
    const s = fullSave();
    expect(normalize(JSON.parse(serializeSave(s)))).toEqual(s);
  });

  it('turns anything that is not an object into defaults', () => {
    for (const v of [null, 5, 'x', [], undefined])
      expect(normalize(v)).toEqual(createDefaultSave());
  });

  it('drops unknown fields and pins the version', () => {
    const out = normalize({ ...fullSave(), version: 99, junk: 1 }) as unknown as Record<
      string,
      unknown
    >;
    expect(out.junk).toBeUndefined();
    expect(out.version).toBe(SAVE_VERSION);
  });

  it('repairs settings field by field', () => {
    const s = normalize({
      settings: { music: 5, sfx: 'loud', haptics: 0, clock24: true, stickOpacity: 0.3 },
    }).settings;
    expect(s).toEqual({ music: 1, sfx: DEFAULT_SETTINGS.sfx, haptics: true, clock24: true });
    expect(normalize({ settings: { music: -1, sfx: NaN } }).settings.music).toBe(0);
    expect(normalize({ settings: 7 }).settings).toEqual(DEFAULT_SETTINGS);
  });

  it('survives a hostile save without losing the good people', () => {
    const raw = {
      version: 'one',
      settings: [],
      people: [
        person(0, '  Juniper   Moonflower of the West  '),
        null,
        'bob',
        person(1, '<b>Sol!</b>'),
        person(1, 'Twin'),
        person(2, '   '),
        person(3, 'Feb', birth({ month: 2, day: 31 })),
        person(-4, 'Neg'),
        person(1.5, 'Half'),
        { id: 5, name: 'NoBirth', kind: 'friend' },
        { ...(person(6, 'Odd') as object), kind: 'nemesis' },
      ],
      nextPersonId: 'seven',
      memory: [1, 2],
      progress: 'lots',
      xp: -50,
      streak: { day: 'yesterday', length: 9, best: 2 },
      tonight: 4,
      small: { day: 3 },
      kept: null,
      stargazingBest: Infinity,
      seen: ['onboarded'],
      stats: { readings: -1, questions: 2.9, right: '3' },
      journalDay: {},
    };
    let out = createDefaultSave();
    expect(() => (out = normalize(raw))).not.toThrow();
    expect(out.people.map((p) => [p.id, p.name, p.kind])).toEqual([
      [0, 'Juniper Moon', 'friend'],
      [1, 'bSolb', 'friend'],
      [6, 'Odd', 'friend'],
    ]);
    expect(out.nextPersonId).toBe(7);
    expect({ ...out, people: [], nextPersonId: 0 }).toEqual({
      ...createDefaultSave(),
      // The best streak is believable on its own; the broken day only ends the current one.
      streak: { day: NEVER, length: 0, best: 2 },
      stats: { readings: 0, questions: 2, right: 0, journalNights: 0 },
    });
  });

  it('keeps the people when everything else is rubbish', () => {
    const out = normalize({
      people: [person(0, 'Juniper'), person(2, 'Sol')],
      memory: 'x',
      xp: [],
    });
    expect(out.people.map((p) => p.name)).toEqual(['Juniper', 'Sol']);
    expect(out.memory).toEqual({});
  });

  it('puts the player first and keeps at most the maximum', () => {
    const list = [];
    for (let id = 9; id >= 0; id--) list.push(person(id));
    const out = normalize({ people: list });
    expect(out.people.length).toBe(MAX_PEOPLE);
    expect(out.people.map((p) => p.id)).toEqual([0, 9, 8, 7, 6, 5]);
    expect(out.nextPersonId).toBe(10);
  });

  it('never lowers the id counter below an id in use, and keeps a higher one', () => {
    expect(normalize({ people: [person(0), person(4)], nextPersonId: 2 }).nextPersonId).toBe(5);
    expect(normalize({ people: [person(0)], nextPersonId: 9 }).nextPersonId).toBe(9);
  });

  it('drops malformed memory entries and clamps the rest', () => {
    const m = normalize({
      memory: {
        'z.element.leo': { s: 9, due: 20000.7, seen: 3, wrong: -1 },
        'c.0.sign.moon': { s: -2, due: -5 },
        'z.mode.leo': { s: 'strong', due: 1 },
        'z.ruler.leo': null,
        'g.sign.leo': { s: 1, due: 1, seen: 1, wrong: 0 },
        '': { s: 1, due: 1, seen: 1, wrong: 0 },
        [`z.${'x'.repeat(80)}`]: { s: 1, due: 1, seen: 1, wrong: 0 },
      },
    }).memory;
    expect(m).toEqual({
      'z.element.leo': { s: 5, due: 20000, seen: 3, wrong: 0 },
      'c.0.sign.moon': { s: 0, due: 0, seen: 0, wrong: 0 },
    });
  });

  it('is not fooled by a __proto__ key', () => {
    const raw = JSON.parse(
      '{"memory":{"__proto__":{"s":1,"due":1}},"seen":{"__proto__":true},"progress":{"best":{"__proto__":5}}}',
    );
    const out = normalize(raw);
    expect(Object.keys(out.memory)).toEqual([]);
    expect(Object.getPrototypeOf(out.memory)).toBe(Object.prototype);
    expect(Object.keys(out.progress.best)).toEqual([]);
  });

  it('keeps only lesson ids in finished, Checkpoint ids in passed, without repeats', () => {
    const p = normalize({
      progress: {
        finished: ['u1.1', 'u1.1', 'u1.cp', 'p2.1.2', 'tonight', 7, 'x'],
        passed: ['u1.cp', 'u1.1', 'p2.2.cp', 'p2.3.cp', null],
        best: { 'u1.1': 9.8, 'u1.cp': -1, 'p2.1.cp': 12, stargazing: 40, 'u2.1': 'ten' },
      },
    }).progress;
    expect(p.finished).toEqual(['u1.1', 'p2.1.2']);
    expect(p.passed).toEqual(['u1.cp', 'p2.2.cp']);
    expect(p.best).toEqual({ 'u1.1': 9, 'p2.1.cp': 12 });
  });

  it('repairs the streak', () => {
    expect(normalize({ streak: { day: 100, length: 4, best: 2 } }).streak).toEqual({
      day: 100,
      length: 4,
      best: 4,
    });
    expect(normalize({ streak: { day: 100, length: 0, best: 0 } }).streak).toEqual({
      day: 100,
      length: 1,
      best: 1,
    });
    expect(normalize({ streak: { day: -3, length: 4, best: 6 } }).streak).toEqual({
      day: NEVER,
      length: 0,
      best: 6,
    });
  });

  it('repairs the small thing and tonight', () => {
    expect(normalize({ small: { day: 5, id: 'rest.1', state: 'kept' } }).small).toEqual({
      day: 5,
      id: 'rest.1',
      state: 'kept',
    });
    expect(normalize({ small: { day: 5, id: 'rest.1', state: 'lost' } }).small?.state).toBe('open');
    expect(normalize({ small: { day: 5, id: 3 } }).small).toBeNull();
    expect(normalize({ small: { day: 'x', id: 'rest.1' } }).small).toBeNull();
    expect(normalize({ small: 'tidy' }).small).toBeNull();
    expect(normalize({ tonight: { day: 12.6 } }).tonight).toEqual({ day: 12 });
    expect(normalize({ tonight: { day: null } }).tonight).toEqual({ day: NEVER });
    expect(normalize({ journalDay: 0 }).journalDay).toBe(0);
  });

  it('keeps only true flags', () => {
    expect(normalize({ seen: { onboarded: true, later: false, n: 1, '': true } }).seen).toEqual({
      onboarded: true,
    });
  });
});

describe('names', () => {
  it('are trimmed, collapsed and cut', () => {
    expect(cleanName('  Sol  ')).toBe('Sol');
    expect(cleanName('Mary   Ann')).toBe('Mary Ann');
    expect(cleanName('A'.repeat(40))).toBe('A'.repeat(NAME_MAX));
    expect(cleanName('Juniper Moon Flower')).toBe('Juniper Moon');
    // Cut at a space: no trailing blank is stored.
    expect(cleanName('Elevenchars X')).toBe('Elevenchars');
  });

  it("keep letters, digits, spaces, ' and - only", () => {
    expect(cleanName("O'Neil-2")).toBe("O'Neil-2");
    expect(cleanName('Zoë')).toBe('Zoë');
    expect(cleanName('S@l!')).toBe('Sl');
    expect(cleanName('!!!')).toBe('');
    expect(cleanName(42)).toBe('');
  });
});

describe('births', () => {
  it('accept a real date, with or without a time', () => {
    expect(normalizeBirth(birth())).toEqual(birth());
    expect(normalizeBirth(birth({ minute: null }))?.minute).toBeNull();
    expect(normalizeBirth({ ...birth(), minute: undefined })?.minute).toBeNull();
    expect(normalizeBirth(birth({ year: 2000, month: 2, day: 29 }))).not.toBeNull();
    expect(normalizeBirth(birth({ minute: 0 }))?.minute).toBe(0);
    expect(normalizeBirth(birth({ minute: 1439 }))?.minute).toBe(1439);
  });

  it('refuse dates that do not exist and years out of range', () => {
    expect(normalizeBirth(birth({ month: 2, day: 31 }))).toBeNull();
    expect(normalizeBirth(birth({ year: 1900, month: 2, day: 29 }))).toBeNull();
    expect(normalizeBirth(birth({ month: 4, day: 31 }))).toBeNull();
    expect(normalizeBirth(birth({ month: 13 }))).toBeNull();
    expect(normalizeBirth(birth({ month: 0 }))).toBeNull();
    expect(normalizeBirth(birth({ day: 0 }))).toBeNull();
    expect(normalizeBirth(birth({ day: 1.5 }))).toBeNull();
    expect(normalizeBirth(birth({ year: 1899 }))).toBeNull();
    expect(normalizeBirth(birth({ year: 2101 }))).toBeNull();
    expect(normalizeBirth(birth({ year: 1900 }))).not.toBeNull();
    expect(normalizeBirth(birth({ year: 2100 }))).not.toBeNull();
  });

  it('refuse a time outside the day', () => {
    expect(normalizeBirth(birth({ minute: 1440 }))).toBeNull();
    expect(normalizeBirth(birth({ minute: -1 }))).toBeNull();
    expect(normalizeBirth(birth({ minute: 10.5 }))).toBeNull();
    expect(normalizeBirth({ ...birth(), minute: '615' })).toBeNull();
  });

  it('refuse a place that is off the map or has no usable zone', () => {
    const at = (place: object): unknown => ({ ...birth(), place: { ...HELENA, ...place } });
    expect(normalizeBirth(at({ lat: 91 }))).toBeNull();
    expect(normalizeBirth(at({ lat: -90.01 }))).toBeNull();
    expect(normalizeBirth(at({ lon: 181 }))).toBeNull();
    expect(normalizeBirth(at({ lon: 'west' }))).toBeNull();
    expect(normalizeBirth(at({ tz: 'Mars/Olympus_Mons' }))).toBeNull();
    expect(normalizeBirth(at({ tz: '' }))).toBeNull();
    expect(normalizeBirth(at({ tz: null, offsetMin: 900 }))).toBeNull();
    expect(normalizeBirth(at({ tz: null, offsetMin: undefined }))).toBeNull();
    expect(normalizeBirth({ ...birth(), place: null })).toBeNull();
    expect(normalizeBirth(at({ lat: 90, lon: -180 }))).not.toBeNull();
    expect(normalizeBirth(at({ tz: null, offsetMin: 840 }))?.place.offsetMin).toBe(840);
    // With a zone the fixed offset is never read, so a bad one is only zeroed.
    expect(normalizeBirth(at({ offsetMin: 'x' }))?.place.offsetMin).toBe(0);
    expect(normalizeBirth(at({ name: 7 }))?.place.name).toBe('');
  });

  it('have a key that changes with anything a chart depends on, and not with the label', () => {
    const k = birthKey(birth());
    expect(birthKey(birth())).toBe(k);
    expect(birthKey(birth({ place: { ...HELENA, name: 'Home' } }))).toBe(k);
    expect(birthKey(birth({ day: 5 }))).not.toBe(k);
    expect(birthKey(birth({ minute: null }))).not.toBe(k);
    expect(birthKey(birth({ minute: 616 }))).not.toBe(k);
    expect(birthKey(birth({ place: { ...HELENA, lat: 46.6 } }))).not.toBe(k);
    expect(birthKey(birth({ place: { ...HELENA, tz: 'America/Boise' } }))).not.toBe(k);
  });
});

describe('parseSave', () => {
  it('rejects invalid JSON and non-objects', () => {
    expect(() => parseSave('{nope')).toThrow(SaveFormatError);
    expect(() => parseSave('[1,2]')).toThrow(SaveFormatError);
    expect(() => parseSave('null')).toThrow(SaveFormatError);
    expect(() => parseSave('"hi"')).toThrow(SaveFormatError);
  });

  it('repairs a partial save', () => {
    expect(parseSave('{}')).toEqual(createDefaultSave());
  });

  it('reads a save from a newer version with a warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const s = parseSave(JSON.stringify({ ...fullSave(), version: SAVE_VERSION + 1 }));
    expect(s.xp).toBe(1234);
    expect(s.version).toBe(SAVE_VERSION);
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

describe('the first run: migrating a save from before it existed', () => {
  const TODAY = 20510;
  /** A version 1 save: everything but `firstRun`. */
  function v1(over: Partial<SaveData> = {}): Record<string, unknown> {
    const old = { ...fullSave(), ...over, version: 1 } as Record<string, unknown>;
    delete old.firstRun;
    return old;
  }

  it('the version is 2', () => {
    expect(SAVE_VERSION).toBe(2);
    expect(normalize(v1(), TODAY).version).toBe(2);
  });

  it('someone already onboarded has finished it, dated from their streak', () => {
    const out = normalize(v1(), TODAY);
    expect(out.firstRun).toEqual({ step: 'done', day: 20499, later: NEVER });
    // And nothing else about the save moved.
    expect({ ...out, firstRun: null, version: 0 }).toEqual({
      ...fullSave(),
      firstRun: null,
      version: 0,
    });
  });

  it('onboarded with no streak yet is dated from today', () => {
    const out = normalize(v1({ streak: { day: NEVER, length: 0, best: 0 } }), TODAY);
    expect(out.firstRun).toEqual({ step: 'done', day: TODAY, later: NEVER });
  });

  it('a first launch, and a player who never finished the chart intro, have not started', () => {
    const fresh = { ...createDefaultSave(), version: 1 } as Record<string, unknown>;
    delete fresh.firstRun;
    expect(normalize(fresh, TODAY).firstRun).toEqual({ step: 'reading', day: NEVER, later: NEVER });
    expect(normalize(v1({ seen: {} }), TODAY).firstRun.step).toBe('reading');
    // The flag without a player is not an onboarded player.
    expect(normalize(v1({ people: [] }), TODAY).firstRun.step).toBe('reading');
  });

  it('a save that has one keeps it, step and days', () => {
    const mid = { ...fullSave(), firstRun: { step: 'tour.people', day: 20498, later: NEVER } };
    expect(normalize(mid, TODAY).firstRun).toEqual(mid.firstRun);
    const done = { ...fullSave(), firstRun: { step: 'done', day: 20490, later: 20490 } };
    expect(normalize(done, TODAY).firstRun).toEqual(done.firstRun);
  });

  it('a damaged one is repaired like a missing one, and bad days become NEVER', () => {
    expect(normalize({ ...fullSave(), firstRun: { step: 'nowhere' } }, TODAY).firstRun.step).toBe(
      'done',
    );
    expect(normalize({ ...fullSave(), firstRun: 7 }, TODAY).firstRun.step).toBe('done');
    expect(
      normalize({ ...fullSave(), firstRun: { step: 'add', day: 'x', later: -4 } }, TODAY).firstRun,
    ).toEqual({ step: 'add', day: NEVER, later: NEVER });
  });

  it('parseSave migrates a stored version 1 blob', () => {
    expect(parseSave(JSON.stringify(v1()), TODAY).firstRun.step).toBe('done');
  });
});
