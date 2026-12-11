// Persistent save format (docs/design.md → "Save data"). Pure data + validation; no I/O.
import type { Birth, Place } from '../astro';
import { BIRTH_YEAR_MAX, BIRTH_YEAR_MIN } from '../content/zodiac';
import {
  MAX_PEOPLE,
  NAME_MAX,
  PERSON_KINDS,
  type ItemMem,
  type Memory,
  type Person,
  type PersonKind,
} from '../sim/types';
import { today as clockToday } from './day';

/** 2 added `firstRun` (the first run as a saved sequence); 1 had none. */
export const SAVE_VERSION = 2;

/** The player's person id. */
export const PLAYER_ID = 0;
/** A day field that has never been set. Real day numbers are 0 or more (`?day=0` included). */
export const NEVER = -1;
/** The longest place name kept ("Helena, MT", or coordinates). */
export const PLACE_NAME_MAX = 48;
export const STRENGTH_MAX = 5;

export interface Settings {
  /** Volume 0..1. */
  music: number;
  /** Volume 0..1. */
  sfx: number;
  haptics: boolean;
  /** Times shown and entered on a 24-hour clock. */
  clock24: boolean;
}

export interface Progress {
  /** Ids of finished lessons (`u3.2`, `p2.1.1`), in the order first finished. */
  finished: string[];
  /** Ids of passed Checkpoints (`u3.cp`, `p2.1.cp`), in the order first passed. */
  passed: string[];
  /** Best right-count per lesson or Checkpoint id. */
  best: Record<string, number>;
}

export interface Streak {
  /** The last day that counted, or `NEVER`. */
  day: number;
  /** Days in a row ending on `day`. */
  length: number;
  best: number;
}

export const SMALL_STATES = ['open', 'kept', 'skipped', 'expired'] as const;
export type SmallState = (typeof SMALL_STATES)[number];

/** The small thing Tonight's Sky handed out. */
export interface Small {
  /** The day it was given. */
  day: number;
  /** A small thing's id (`src/lore` → `smallThingText`). */
  id: string;
  state: SmallState;
}

export interface SaveStats {
  /** Readings that ran to their end. */
  readings: number;
  /** Questions answered in those readings. */
  questions: number;
  right: number;
  /** Nights with a journal page. */
  journalNights: number;
}

/** The first run, in order (docs/design.md → "The first run"). `done` is every day after it. */
export const FIRST_RUN_STEPS = [
  'reading',
  'tour.journal',
  'tour.people',
  'tour.learn',
  'add',
  'page',
  'done',
] as const;
export type FirstRunStep = (typeof FIRST_RUN_STEPS)[number];

/** Where the player is in the first run. It is saved, so a reload or a detour resumes it. */
export interface FirstRun {
  step: FirstRunStep;
  /** The day the chart intro was finished, or `NEVER`. The Learn offer counts from it. */
  day: number;
  /** The day tonight's page was left for LATER TONIGHT, or `NEVER`. */
  later: number;
}

export interface SaveData {
  version: number;
  settings: Settings;
  /** The player (id 0) first. */
  people: Person[];
  /** The id the next person added gets; ids are never reused. */
  nextPersonId: number;
  memory: Memory;
  progress: Progress;
  xp: number;
  streak: Streak;
  /** `day`: the last day Tonight's Sky was read, or `NEVER`. */
  tonight: { day: number };
  small: Small | null;
  /** Small things checked in as done. */
  kept: number;
  stargazingBest: number;
  /** One-time moments already shown: `onboarded`, `aboutPerson.<P>`. */
  seen: Record<string, true>;
  stats: SaveStats;
  /** The last day a journal page earned its XP, or `NEVER`. */
  journalDay: number;
  firstRun: FirstRun;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  music: 0.5,
  sfx: 0.8,
  haptics: true,
  clock24: false,
});

export function createDefaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    people: [],
    nextPersonId: PLAYER_ID,
    memory: {},
    progress: { finished: [], passed: [], best: {} },
    xp: 0,
    streak: { day: NEVER, length: 0, best: 0 },
    tonight: { day: NEVER },
    small: null,
    kept: 0,
    stargazingBest: 0,
    seen: {},
    stats: { readings: 0, questions: 0, right: 0, journalNights: 0 },
    journalDay: NEVER,
    firstRun: { step: 'reading', day: NEVER, later: NEVER },
  };
}

export class SaveFormatError extends Error {}

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isInt(v: unknown): v is number {
  return isNum(v) && Number.isInteger(v);
}

function count(v: unknown, fallback = 0): number {
  return isNum(v) && v >= 0 ? Math.floor(v) : fallback;
}

function clamped(v: unknown, fallback: number, min: number, max: number): number {
  return isNum(v) ? Math.min(max, Math.max(min, v)) : fallback;
}

/** A day number, or `NEVER` for anything else. */
function dayOf(v: unknown): number {
  return isNum(v) && v >= 0 ? Math.floor(v) : NEVER;
}

function flag(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

export function normalizeSettings(v: unknown): Settings {
  const s = isObj(v) ? v : {};
  const d = DEFAULT_SETTINGS;
  return {
    music: clamped(s.music, d.music, 0, 1),
    sfx: clamped(s.sfx, d.sfx, 0, 1),
    haptics: flag(s.haptics, d.haptics),
    clock24: flag(s.clock24, d.clock24),
  };
}

// --- People ---

const NAME_DROP = /[^\p{L}\p{N} '-]/gu;

/**
 * A name as stored: only letters, digits, spaces, `'` and `-`, spaces collapsed, trimmed
 * and cut to `NAME_MAX`. '' when nothing is left (not a name).
 */
export function cleanName(v: unknown): string {
  if (typeof v !== 'string') return '';
  const s = v.replace(NAME_DROP, '').replace(/ +/g, ' ').trim();
  return Array.from(s).slice(0, NAME_MAX).join('').trim();
}

export function isPersonKind(v: unknown): v is PersonKind {
  return (PERSON_KINDS as readonly unknown[]).includes(v);
}

const zoneOk = new Map<string, boolean>();

/** True for a zone name this device can compute with: a chart can't be cast in one it can't. */
function isZone(tz: string): boolean {
  let ok = zoneOk.get(tz);
  if (ok === undefined) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: tz });
      ok = true;
    } catch {
      ok = false;
    }
    zoneOk.set(tz, ok);
  }
  return ok;
}

const OFFSET_MIN = -720;
const OFFSET_MAX = 840;

function normalizePlace(v: unknown): Place | null {
  if (!isObj(v)) return null;
  const { lat, lon, tz } = v;
  if (!isNum(lat) || lat < -90 || lat > 90) return null;
  if (!isNum(lon) || lon < -180 || lon > 180) return null;
  if (tz !== null && tz !== undefined && (typeof tz !== 'string' || tz === '' || !isZone(tz)))
    return null;
  const zone = typeof tz === 'string' ? tz : null;
  const raw = isNum(v.offsetMin) ? Math.round(v.offsetMin) : null;
  const offset = raw !== null && raw >= OFFSET_MIN && raw <= OFFSET_MAX ? raw : null;
  // The fixed offset is only read without a zone; then it has to be a real one.
  if (zone === null && offset === null) return null;
  const name = typeof v.name === 'string' ? v.name.trim().slice(0, PLACE_NAME_MAX) : '';
  return { name, lat, lon, tz: zone, offsetMin: offset ?? 0 };
}

/** A birth with every field in range and a date that exists, or null. A bad date is never guessed at. */
export function normalizeBirth(v: unknown): Birth | null {
  if (!isObj(v)) return null;
  const { year, month, day, minute } = v;
  if (!isInt(year) || year < BIRTH_YEAR_MIN || year > BIRTH_YEAR_MAX) return null;
  if (!isInt(month) || month < 1 || month > 12) return null;
  if (!isInt(day) || day < 1) return null;
  // Day 0 of the next month is the last day of this one.
  if (day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return null;
  if (minute !== null && minute !== undefined && (!isInt(minute) || minute < 0 || minute > 1439))
    return null;
  const place = normalizePlace(v.place);
  if (!place) return null;
  return { year, month, day, minute: isInt(minute) ? minute : null, place };
}

/** Identifies a birth: two births with the same key cast the same chart. */
export function birthKey(b: Birth): string {
  const p = b.place;
  return `${b.year}-${b.month}-${b.day}@${b.minute ?? 'x'}|${p.lat},${p.lon}|${p.tz ?? p.offsetMin}`;
}

function normalizePerson(v: unknown): Person | null {
  if (!isObj(v)) return null;
  if (!isInt(v.id) || v.id < 0) return null;
  const name = cleanName(v.name);
  const birth = normalizeBirth(v.birth);
  if (name === '' || !birth) return null;
  return { id: v.id, name, kind: isPersonKind(v.kind) ? v.kind : 'friend', birth };
}

/** Valid people with distinct ids, the player first, at most `MAX_PEOPLE`. */
function normalizePeople(v: unknown): Person[] {
  if (!Array.isArray(v)) return [];
  const out: Person[] = [];
  const ids = new Set<number>();
  for (const raw of v) {
    const p = normalizePerson(raw);
    if (!p || ids.has(p.id)) continue;
    ids.add(p.id);
    if (p.id === PLAYER_ID) out.unshift(p);
    else out.push(p);
  }
  return out.slice(0, MAX_PEOPLE);
}

// --- Memory and progress ---

const KEY_MAX = 64;
const ITEM_ID = /^[zcs]\.[\w.-]+$/;
const LESSON_ID = /^(u\d+|p\d+\.[12])\.\d+$/;
const CHECKPOINT_ID = /^(u\d+|p\d+\.[12])\.cp$/;

function normalizeItem(v: unknown): ItemMem | null {
  if (!isObj(v)) return null;
  if (!isNum(v.s) || !isNum(v.due)) return null;
  return {
    s: Math.min(STRENGTH_MAX, Math.max(0, Math.floor(v.s))),
    due: Math.max(0, Math.floor(v.due)),
    seen: count(v.seen),
    wrong: count(v.wrong),
  };
}

/** A copy with malformed entries dropped. */
export function normalizeMemory(v: unknown): Memory {
  const out: Memory = {};
  if (!isObj(v)) return out;
  for (const id of Object.keys(v)) {
    if (id.length > KEY_MAX || !ITEM_ID.test(id)) continue;
    const m = normalizeItem(v[id]);
    if (m) out[id] = m;
  }
  return out;
}

function idList(v: unknown, shape: RegExp): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const id of v) {
    if (typeof id !== 'string' || id.length > KEY_MAX || !shape.test(id)) continue;
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

function normalizeProgress(v: unknown): Progress {
  const p = isObj(v) ? v : {};
  const best: Record<string, number> = {};
  if (isObj(p.best)) {
    for (const id of Object.keys(p.best)) {
      if (id.length > KEY_MAX || !(LESSON_ID.test(id) || CHECKPOINT_ID.test(id))) continue;
      const n = count(p.best[id]);
      if (n > 0) best[id] = n;
    }
  }
  return {
    finished: idList(p.finished, LESSON_ID),
    passed: idList(p.passed, CHECKPOINT_ID),
    best,
  };
}

function normalizeStreak(v: unknown): Streak {
  const s = isObj(v) ? v : {};
  const day = dayOf(s.day);
  const length = day === NEVER ? 0 : Math.max(1, count(s.length, 1));
  return { day, length, best: Math.max(length, count(s.best)) };
}

function normalizeSmall(v: unknown): Small | null {
  if (!isObj(v)) return null;
  const day = dayOf(v.day);
  if (day === NEVER || typeof v.id !== 'string' || v.id === '' || v.id.length > KEY_MAX)
    return null;
  const state = (SMALL_STATES as readonly unknown[]).includes(v.state)
    ? (v.state as SmallState)
    : 'open';
  return { day, id: v.id, state };
}

const SEEN_MAX = 64;

function normalizeSeen(v: unknown): Record<string, true> {
  const out: Record<string, true> = {};
  if (!isObj(v)) return out;
  let n = 0;
  for (const k of Object.keys(v)) {
    if (v[k] !== true || k === '' || k.length > KEY_MAX) continue;
    if (++n > SEEN_MAX) break;
    out[k] = true;
  }
  return out;
}

/**
 * The first run as stored, or, for a save with none (version 1, or a damaged field), the
 * migration: someone already onboarded has finished it and is never sent through the tour,
 * dated from the last day that counted for their streak, else from `today`; anyone else
 * has not started.
 */
export function normalizeFirstRun(
  v: unknown,
  onboarded: boolean,
  streakDay: number,
  today: number,
): FirstRun {
  if (isObj(v) && (FIRST_RUN_STEPS as readonly unknown[]).includes(v.step)) {
    return { step: v.step as FirstRunStep, day: dayOf(v.day), later: dayOf(v.later) };
  }
  if (!onboarded) return { step: 'reading', day: NEVER, later: NEVER };
  return { step: 'done', day: streakDay !== NEVER ? streakDay : dayOf(today), later: NEVER };
}

/**
 * Coerces anything into a valid SaveData: bad fields defaulted, bad entries and unknown
 * fields dropped, and an older version migrated. `today` dates a migrated first run.
 */
export function normalize(raw: unknown, today: number = clockToday()): SaveData {
  const r = isObj(raw) ? raw : {};
  const people = normalizePeople(r.people);
  const stats = isObj(r.stats) ? r.stats : {};
  const tonight = isObj(r.tonight) ? r.tonight : {};
  let nextId = count(r.nextPersonId);
  // Ids are never reused, so the counter can't sit at or below one in use.
  for (const p of people) nextId = Math.max(nextId, p.id + 1);
  const streak = normalizeStreak(r.streak);
  const seen = normalizeSeen(r.seen);
  const onboarded = seen.onboarded === true && people.some((p) => p.id === PLAYER_ID);
  return {
    version: SAVE_VERSION,
    settings: normalizeSettings(r.settings),
    people,
    nextPersonId: nextId,
    memory: normalizeMemory(r.memory),
    progress: normalizeProgress(r.progress),
    xp: count(r.xp),
    streak,
    tonight: { day: dayOf(tonight.day) },
    small: normalizeSmall(r.small),
    kept: count(r.kept),
    stargazingBest: count(r.stargazingBest),
    seen,
    stats: {
      readings: count(stats.readings),
      questions: count(stats.questions),
      right: count(stats.right),
      journalNights: count(stats.journalNights),
    },
    journalDay: dayOf(r.journalDay),
    firstRun: normalizeFirstRun(r.firstRun, onboarded, streak.day, today),
  };
}

/**
 * Parses a stored blob. Throws SaveFormatError on invalid JSON or a non-object;
 * the caller treats that as corruption. Anything else is repaired field by field.
 */
export function parseSave(json: string, today?: number): SaveData {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (e) {
    throw new SaveFormatError(`Invalid JSON: ${(e as Error).message}`);
  }
  if (!isObj(raw)) throw new SaveFormatError('Not a save object');
  if (typeof raw.version === 'number' && raw.version > SAVE_VERSION) {
    // A newer build wrote this; keep what we understand rather than wiping progress.
    console.warn(`Save version ${raw.version} read by a v${SAVE_VERSION} build`);
  }
  return normalize(raw, today);
}

export function serializeSave(save: SaveData): string {
  return JSON.stringify(save);
}
