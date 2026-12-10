import { describe, expect, it } from 'vitest';
import type { Place } from '../astro/types';
import { manualPlace, placeOf, searchCities, type City } from '../places';
import type { Person } from '../sim/types';
import {
  birthOf,
  changed,
  DEFAULT_YEAR,
  formatOffset,
  fromPerson,
  hasLessons,
  joinCoord,
  LAT_MAX,
  LON_MAX,
  manualOf,
  maxYear,
  minuteOfDay,
  newModel,
  placeIn,
  problem,
  PROBLEM_DATE,
  PROBLEM_NAME,
  PROBLEM_PLACE,
  restartQuestion,
  resultLabels,
  setDate,
  splitCoord,
  to12,
  to24,
  toPerson,
  ymdOf,
  type FormModel,
} from './birthFormModel';

const TODAY = { year: 2026, month: 12, day: 10 };
const HELENA: Place = {
  name: 'Helena, MT',
  lat: 46.59,
  lon: -112.04,
  tz: 'America/Denver',
  offsetMin: 0,
};

function filled(over: Partial<FormModel> = {}): FormModel {
  return { ...newModel(), name: 'Juniper', place: HELENA, ...over };
}

function person(over: Partial<Person> = {}): Person {
  return {
    id: 1,
    name: 'Sol',
    kind: 'partner',
    birth: { year: 1988, month: 11, day: 7, minute: 14 * 60 + 5, place: HELENA },
    ...over,
  };
}

describe('a new form', () => {
  it('starts in 1990 with the time known and no place', () => {
    const m = newModel();
    expect(m.year).toBe(DEFAULT_YEAR);
    expect(m.timeKnown).toBe(true);
    expect(m.place).toBeNull();
    expect(problem(m, TODAY)).toBe(PROBLEM_NAME);
  });
});

describe('validation', () => {
  it('names the first problem, in the order of the form', () => {
    expect(problem(filled({ name: '', place: null }), TODAY)).toBe(PROBLEM_NAME);
    expect(problem(filled({ place: null }), TODAY)).toBe(PROBLEM_PLACE);
    expect(problem(filled({ year: 2027, place: null }), TODAY)).toBe(PROBLEM_DATE);
    expect(problem(filled(), TODAY)).toBeNull();
  });

  it('wants a name with something in it', () => {
    expect(problem(filled({ name: '   ' }), TODAY)).toBe(PROBLEM_NAME);
    expect(problem(filled({ name: ' Al ' }), TODAY)).toBeNull();
    expect(toPerson(filled({ name: ' Al ' }), TODAY)?.name).toBe('Al');
  });

  it('wants a real date', () => {
    expect(problem(filled({ month: 2, day: 30 }), TODAY)).toBe(PROBLEM_DATE);
    expect(problem(filled({ month: 13 }), TODAY)).toBe(PROBLEM_DATE);
    expect(problem(filled({ day: 0 }), TODAY)).toBe(PROBLEM_DATE);
    expect(problem(filled({ year: 1899 }), TODAY)).toBe(PROBLEM_DATE);
    expect(problem(filled({ year: 2101 }), TODAY)).toBe(PROBLEM_DATE);
    expect(problem(filled({ year: 1900 }), TODAY)).toBeNull();
  });

  it('takes today and nothing later', () => {
    expect(problem(filled({ year: 2026, month: 12, day: 10 }), TODAY)).toBeNull();
    expect(problem(filled({ year: 2026, month: 12, day: 11 }), TODAY)).toBe(PROBLEM_DATE);
    expect(problem(filled({ year: 2026, month: 11, day: 30 }), TODAY)).toBeNull();
    expect(maxYear(TODAY)).toBe(2026);
    expect(maxYear({ year: 2200, month: 1, day: 1 })).toBe(2100);
  });

  it('wants a place, and manual entry is one', () => {
    expect(problem(filled({ place: null }), TODAY)).toBe(PROBLEM_PLACE);
    expect(problem(filled({ place: null, manual: true }), TODAY)).toBeNull();
    expect(toPerson(filled({ place: null }), TODAY)).toBeNull();
  });
});

describe('the date', () => {
  it('pulls the day back when the month or the year shortens under it', () => {
    const m = filled({ day: 31, month: 1, year: 1992 });
    setDate(m, m.day, 4, m.year);
    expect(m.day).toBe(30);
    setDate(m, m.day, 2, m.year);
    expect(m.day).toBe(29);
    setDate(m, m.day, m.month, 1993);
    expect(m.day).toBe(28);
    setDate(m, m.day, 3, m.year);
    expect(m.day).toBe(28);
  });

  it('knows the century rule', () => {
    const m = filled();
    setDate(m, 29, 2, 2000);
    expect(m.day).toBe(29);
    setDate(m, 29, 2, 1900);
    expect(m.day).toBe(28);
  });

  it('keeps the year and month in range', () => {
    const m = filled();
    setDate(m, 5, 14, 1800);
    expect([m.day, m.month, m.year]).toEqual([5, 12, 1900]);
    setDate(m, 5, 0, 2500);
    expect([m.month, m.year]).toEqual([1, 2100]);
  });

  it('reads a calendar date off a Date', () => {
    expect(ymdOf(new Date(2026, 11, 10, 12))).toEqual(TODAY);
  });
});

describe('the time', () => {
  it('round-trips every hour through the 12-hour face', () => {
    for (let h = 0; h < 24; h++) {
      const t = to12(h);
      expect(t.hour).toBeGreaterThanOrEqual(1);
      expect(t.hour).toBeLessThanOrEqual(12);
      expect(to24(t.hour, t.pm)).toBe(h);
    }
  });

  it('puts 12 AM at midnight and 12 PM at noon', () => {
    expect(to12(0)).toEqual({ hour: 12, pm: false });
    expect(to12(12)).toEqual({ hour: 12, pm: true });
    expect(to24(12, false)).toBe(0);
    expect(to24(12, true)).toBe(12);
    expect(to12(13)).toEqual({ hour: 1, pm: true });
    expect(to24(11, true)).toBe(23);
  });

  it('saves minutes after midnight, or null when the time is not known', () => {
    expect(minuteOfDay(filled({ hour: 14, minute: 5 }))).toBe(845);
    expect(minuteOfDay(filled({ hour: 0, minute: 0 }))).toBe(0);
    expect(minuteOfDay(filled({ hour: 14, minute: 5, timeKnown: false }))).toBeNull();
    expect(toPerson(filled({ timeKnown: false }), TODAY)?.birth.minute).toBeNull();
  });
});

describe('the place', () => {
  it('makes the same manual place as src/places', () => {
    const m = filled({
      place: null,
      manual: true,
      latTenths: 466,
      lonTenths: -1120,
      offsetMin: -420,
    });
    expect(manualOf(m)).toEqual(manualPlace(46.6, -112, -420));
    expect(placeIn(m)).toEqual(manualOf(m));
    expect(toPerson(m, TODAY)?.birth.place.tz).toBeNull();
  });

  it('prefers manual entry over an earlier city while it is open', () => {
    const m = filled({ manual: true, latTenths: 100 });
    expect(placeIn(m)?.lat).toBe(10);
    m.manual = false;
    expect(placeIn(m)).toBe(HELENA);
  });

  it('splits and joins a coordinate', () => {
    expect(splitCoord(-1120)).toEqual({ deg: 112, tenth: 0, negative: true });
    expect(splitCoord(466)).toEqual({ deg: 46, tenth: 6, negative: false });
    expect(joinCoord(46, 6, false, LAT_MAX)).toBe(466);
    expect(joinCoord(112, 4, true, LON_MAX)).toBe(-1124);
    expect(joinCoord(90, 5, false, LAT_MAX)).toBe(900);
    expect(joinCoord(180, 9, true, LON_MAX)).toBe(-1800);
    expect(Object.is(joinCoord(0, 0, true, LAT_MAX), 0)).toBe(true);
    for (const t of [-1800, -905, -1, 0, 7, 899, 1800]) {
      const c = splitCoord(t);
      expect(joinCoord(c.deg, c.tenth, c.negative, LON_MAX)).toBe(t);
    }
  });

  it('writes a UTC offset', () => {
    expect(formatOffset(0)).toBe('UTC+00:00');
    expect(formatOffset(-420)).toBe('UTC-07:00');
    expect(formatOffset(345)).toBe('UTC+05:45');
    expect(formatOffset(840)).toBe('UTC+14:00');
  });

  it('shows coordinates only for results that would read the same', () => {
    const city = (name: string, region: string, lat: number, lon: number): City => ({
      name,
      region,
      lat,
      lon,
      tz: 'UTC',
      pop: 1,
    });
    const labels = resultLabels([
      city('Springfield', 'MO', 37.22, -93.3),
      city('Springfield', 'IL', 39.8, -89.64),
      city('Newport', 'GB', 51.59, -3.0),
      city('Newport', 'GB', 50.7, -1.29),
    ]);
    expect(labels).toEqual([
      'Springfield, MO',
      'Springfield, IL',
      'Newport, GB (51.6, -3.0)',
      'Newport, GB (50.7, -1.3)',
    ]);
  });

  it('labels a real search without two rows that read the same', () => {
    for (const q of ['san', 'new', 'spring', 'rich']) {
      const labels = resultLabels(searchCities(q));
      expect(new Set(labels).size, q).toBe(labels.length);
    }
  });
});

describe('a saved person', () => {
  it('goes into the form and comes back out the same', () => {
    const p = person();
    const m = fromPerson(p);
    expect([m.hour, m.minute, m.timeKnown]).toEqual([14, 5, true]);
    expect(toPerson(m, TODAY)).toEqual({ name: p.name, kind: p.kind, birth: p.birth });
    expect(changed(m, p)).toEqual({ birth: false, other: false });
  });

  it('keeps an unknown time unknown', () => {
    const p = person({ birth: { ...person().birth, minute: null } });
    const m = fromPerson(p);
    expect(m.timeKnown).toBe(false);
    expect(birthOf(m)?.minute).toBeNull();
    expect(changed(m, p).birth).toBe(false);
  });

  it('opens a manual place in manual entry', () => {
    const p = person({ birth: { ...person().birth, place: manualPlace(-33.9, 151.2, 600) } });
    const m = fromPerson(p);
    expect(m.manual).toBe(true);
    expect([m.latTenths, m.lonTenths, m.offsetMin]).toEqual([-339, 1512, 600]);
    expect(changed(m, p)).toEqual({ birth: false, other: false });
  });

  it('tells a new name or kind from a new birth', () => {
    const p = person();
    const m = fromPerson(p);
    m.name = 'Solomon';
    expect(changed(m, p)).toEqual({ birth: false, other: true });
    m.name = p.name;
    m.kind = 'friend';
    expect(changed(m, p)).toEqual({ birth: false, other: true });
    m.kind = p.kind;
    for (const edit of [
      (f: FormModel) => void (f.day += 1),
      (f: FormModel) => void (f.minute += 1),
      (f: FormModel) => void (f.timeKnown = false),
      (f: FormModel) => void (f.place = placeOf(searchCities('Missoula')[0] as City)),
      (f: FormModel) => void (f.manual = true),
      (f: FormModel) => void (f.place = null),
    ]) {
      const f = fromPerson(p);
      edit(f);
      expect(changed(f, p)).toEqual({ birth: true, other: false });
    }
  });

  it('does not count a place renamed at the same spot as a new birth', () => {
    const p = person();
    const m = fromPerson(p);
    m.place = { ...HELENA, name: 'Helena' };
    expect(changed(m, p).birth).toBe(false);
  });
});

describe('what a birth edit would lose', () => {
  const mem = { s: 1, due: 0, seen: 1, wrong: 0 };

  it('is nothing for someone with no items and no branch', () => {
    expect(hasLessons({}, [], 1)).toBe(false);
    expect(
      hasLessons({ 'z.sign.aries.glyph': mem, 'c.2.sign.sun': mem }, ['u1.1', 'p2.1.1'], 1),
    ).toBe(false);
  });

  it("is a person's chart items, pair items or branch", () => {
    expect(hasLessons({ 'c.1.sign.sun': mem }, [], 1)).toBe(true);
    expect(hasLessons({ 's.1.sun-moon': mem }, [], 1)).toBe(true);
    expect(hasLessons({}, ['p1.1.1'], 1)).toBe(true);
    expect(hasLessons({ 'c.12.sign.sun': mem }, ['p12.1.1'], 1)).toBe(false);
  });

  it("is every chart and pair item for the player, as the save's edit removes", () => {
    expect(hasLessons({ 'c.0.sign.sun': mem }, [], 0)).toBe(true);
    expect(hasLessons({ 's.3.sun-moon': mem }, [], 0)).toBe(true);
    expect(hasLessons({ 'z.sign.aries.glyph': mem }, ['u1.1'], 0)).toBe(false);
  });

  it('asks in plain words', () => {
    expect(restartQuestion('Sol', false)).toBe(
      "Changing the birth details starts Sol's lessons again.",
    );
    expect(restartQuestion('Juniper', true)).toBe(
      'Changing the birth details starts your lessons again.',
    );
  });
});
