// The birth form's state and rules, with no DOM and no drawing: BirthFormScene holds one
// of these, the widgets write into it, and SAVE turns it into a person.
import type { Birth, Place } from '../astro/types';
import { BIRTH_YEAR_MAX, BIRTH_YEAR_MIN } from '../content/zodiac';
import { birthKey, cleanName, type NewPerson } from '../meta';
// Types only: the city table is loaded lazily by the scene, never from here.
import type { City } from '../places';
import type { Memory, Person, PersonKind } from '../sim/types';
import { daysInMonth } from '../ui/stepper';

export interface FormModel {
  name: string;
  kind: PersonKind;
  day: number;
  /** 1..12 */
  month: number;
  year: number;
  /** 0..23, whatever the clock setting shows. */
  hour: number;
  minute: number;
  timeKnown: boolean;
  /** The city chosen from the search; ignored while `manual`. */
  place: Place | null;
  /** "My town isn't here": the three fields below are the place. */
  manual: boolean;
  /** Tenths of a degree, + north. */
  latTenths: number;
  /** Tenths of a degree, + east. */
  lonTenths: number;
  /** Minutes east of UTC, a multiple of `OFFSET_STEP`. */
  offsetMin: number;
}

/** A calendar date: what "not after today" is checked against. */
export interface Ymd {
  year: number;
  month: number;
  day: number;
}

export const DEFAULT_YEAR = 1990;
export const LAT_MAX = 900;
export const LON_MAX = 1800;
export const OFFSET_MIN = -720;
export const OFFSET_MAX = 840;
export const OFFSET_STEP = 15;

export const MONTHS: readonly string[] = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

/** Toggle labels, in `PERSON_KINDS` order ("COLLEAGUE" does not fit a quarter of the row). */
export const KIND_LABELS: readonly string[] = ['PARTNER', 'FRIEND', 'FAMILY', 'WORK'];

export const PROBLEM_NAME = 'Add a name';
export const PROBLEM_DATE = 'Choose a date up to today';
export const PROBLEM_PLACE = 'Choose a place';

/** The form's one fixed line (docs/design.md → "Places"). */
export const PLACE_HINT = "Pick the nearest city. A few miles won't change a chart.";
/** Manual entry has no zone, so daylight time is the player's to add. */
export const OFFSET_HINT =
  'This offset stays fixed. If clocks were set forward for summer at the birth, add that hour here.';

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** An empty form: 1 January 1990, noon, time known, no place. */
export function newModel(): FormModel {
  return {
    name: '',
    kind: 'friend',
    day: 1,
    month: 1,
    year: DEFAULT_YEAR,
    hour: 12,
    minute: 0,
    timeKnown: true,
    place: null,
    manual: false,
    latTenths: 0,
    lonTenths: 0,
    offsetMin: 0,
  };
}

export function fromPerson(p: Readonly<Person>): FormModel {
  const b = p.birth;
  const manual = b.place.tz === null;
  const min = b.minute ?? 12 * 60;
  return {
    name: p.name,
    kind: p.kind,
    day: b.day,
    month: b.month,
    year: b.year,
    hour: Math.floor(min / 60),
    minute: min % 60,
    timeKnown: b.minute !== null,
    place: manual ? null : { ...b.place },
    manual,
    latTenths: manual ? Math.round(b.place.lat * 10) : 0,
    lonTenths: manual ? Math.round(b.place.lon * 10) : 0,
    offsetMin: manual ? b.place.offsetMin : 0,
  };
}

/** The last year the year stepper may reach. */
export function maxYear(today: Readonly<Ymd>): number {
  return clamp(today.year, BIRTH_YEAR_MIN, BIRTH_YEAR_MAX);
}

/**
 * Sets the date, keeping it a real one: the year within range, and the day pulled back to
 * the month's last (31 → 30 → 28 or 29) when the month or year changed under it.
 */
export function setDate(m: FormModel, day: number, month: number, year: number): void {
  m.year = clamp(Math.round(year), BIRTH_YEAR_MIN, BIRTH_YEAR_MAX);
  m.month = clamp(Math.round(month), 1, 12);
  m.day = clamp(Math.round(day), 1, daysInMonth(m.year, m.month));
}

function dateOk(m: Readonly<FormModel>, today: Readonly<Ymd>): boolean {
  const { day, month, year } = m;
  if (!Number.isInteger(year) || year < BIRTH_YEAR_MIN || year > BIRTH_YEAR_MAX) return false;
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  if (!Number.isInteger(day) || day < 1 || day > daysInMonth(year, month)) return false;
  const a = year * 10000 + month * 100 + day;
  return a <= today.year * 10000 + today.month * 100 + today.day;
}

// --- 12-hour and 24-hour ---

/** 0..23 → the 12-hour face: 0 is 12 AM, 12 is 12 PM. */
export function to12(hour: number): { hour: number; pm: boolean } {
  return { hour: hour % 12 === 0 ? 12 : hour % 12, pm: hour >= 12 };
}

/** 1..12 and AM/PM → 0..23. */
export function to24(hour12: number, pm: boolean): number {
  return (hour12 % 12) + (pm ? 12 : 0);
}

/** Minutes after midnight, or null when the time is not known. */
export function minuteOfDay(m: Readonly<FormModel>): number | null {
  return m.timeKnown ? m.hour * 60 + m.minute : null;
}

// --- The place ---

/**
 * A place typed in by hand. The same shape `manualPlace` in `src/places` makes (a test
 * holds the two together); it is repeated here so manual entry never loads the city table.
 */
export function manualOf(m: Readonly<FormModel>): Place {
  const lat = clamp(m.latTenths, -LAT_MAX, LAT_MAX) / 10;
  const lon = clamp(m.lonTenths, -LON_MAX, LON_MAX) / 10;
  const offsetMin = clamp(m.offsetMin, OFFSET_MIN, OFFSET_MAX);
  return { name: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon, tz: null, offsetMin };
}

/** The place the form holds now, or null while none is chosen. */
export function placeIn(m: Readonly<FormModel>): Place | null {
  return m.manual ? manualOf(m) : m.place;
}

/** Whole degrees, the tenth, and the hemisphere of a signed number of tenths. */
export function splitCoord(tenths: number): { deg: number; tenth: number; negative: boolean } {
  const a = Math.abs(tenths);
  return { deg: Math.floor(a / 10), tenth: a % 10, negative: tenths < 0 };
}

/** The reverse of `splitCoord`, kept within `max` tenths (90.5 is not a latitude). */
export function joinCoord(deg: number, tenth: number, negative: boolean, max: number): number {
  const a = Math.min(max, deg * 10 + tenth);
  return negative && a !== 0 ? -a : a;
}

/** "UTC-07:00", "UTC+05:45". */
export function formatOffset(min: number): string {
  const a = Math.abs(min);
  const hh = String(Math.floor(a / 60)).padStart(2, '0');
  const mm = String(a % 60).padStart(2, '0');
  return `UTC${min < 0 ? '-' : '+'}${hh}:${mm}`;
}

/**
 * What each search result reads as: "Helena, MT". Far-apart cities can share a name and a
 * region, so results that would read the same get their coordinates.
 */
export function resultLabels(cities: readonly Readonly<City>[]): string[] {
  const plain = cities.map((c) => `${c.name}, ${c.region}`);
  return cities.map((c, i) => {
    const mine = plain[i] as string;
    const twin = plain.some((p, j) => j !== i && p === mine);
    return twin ? `${mine} (${c.lat.toFixed(1)}, ${c.lon.toFixed(1)})` : mine;
  });
}

// --- Validation and saving ---

/** The first thing still missing, in the form's order, or null when it can be saved. */
export function problem(m: Readonly<FormModel>, today: Readonly<Ymd>): string | null {
  if (cleanName(m.name) === '') return PROBLEM_NAME;
  if (!dateOk(m, today)) return PROBLEM_DATE;
  if (!placeIn(m)) return PROBLEM_PLACE;
  return null;
}

/** The birth as it would be saved; null without a place. */
export function birthOf(m: Readonly<FormModel>): Birth | null {
  const place = placeIn(m);
  if (!place) return null;
  return { year: m.year, month: m.month, day: m.day, minute: minuteOfDay(m), place };
}

/** What `addPerson` and `updatePerson` take, or null while the form has a problem. */
export function toPerson(m: Readonly<FormModel>, today: Readonly<Ymd>): NewPerson | null {
  if (problem(m, today) !== null) return null;
  const birth = birthOf(m);
  if (!birth) return null;
  return { name: cleanName(m.name), kind: m.kind, birth };
}

/**
 * What differs from the saved person. `birth` is what casts a different chart (and so
 * starts their lessons again); `other` is the name or the kind.
 */
export function changed(
  m: Readonly<FormModel>,
  person: Readonly<Person>,
): { birth: boolean; other: boolean } {
  const birth = birthOf(m);
  return {
    birth: !birth || birthKey(birth) !== birthKey(person.birth),
    other: cleanName(m.name) !== person.name || m.kind !== person.kind,
  };
}

/**
 * Whether a birth edit would lose anything: the same items and branch that
 * `withPersonEdited` (src/meta/progress.ts) removes.
 */
export function hasLessons(
  memory: Readonly<Memory>,
  finished: readonly string[],
  id: number,
): boolean {
  const prefixes = id === 0 ? ['c.', 's.'] : [`c.${id}.`, `s.${id}.`];
  for (const key in memory) if (prefixes.some((p) => key.startsWith(p))) return true;
  const branch = `p${id}.`;
  return finished.some((k) => k.startsWith(branch));
}

/** The confirmation before a birth edit that would start lessons again. */
export function restartQuestion(name: string, isPlayer: boolean): string {
  const whose = isPlayer ? 'your' : `${name}'s`;
  return `Changing the birth details starts ${whose} lessons again.`;
}

/** The calendar date of a JS date, in the device's zone. */
export function ymdOf(d: Date): Ymd {
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
}
