// App-wide save API. Boot calls `loadSave()` once; everything else is synchronous.
// Until then (and in tests) the save lives in memory, so reads and writes never throw.
import { platform } from '../platform';
import { MemoryStorage } from '../platform/web/storage';
import { SaveStore } from './save';
import { rankFor } from '../content/xp';
import type { LessonSummary, Memory, Person, PersonChart } from '../sim/types';
import { castPeople, clearChartCache } from './charts';
import {
  applyLesson,
  daysAwayOn,
  firstRunActive,
  hasRoom,
  journalDotOn,
  learnDotOn,
  learnOfferDue,
  openSmall,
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
  type DayResult,
  type LessonResult,
  type NewPerson,
} from './progress';
import {
  createDefaultSave,
  normalize,
  normalizeSettings,
  PLAYER_ID,
  type FirstRun,
  type FirstRunStep,
  type SaveData,
  type SaveStats,
  type Settings,
  type Small,
} from './schema';

export * from './schema';
export * from './progress';
export { castPeople } from './charts';
export { dayNumber, noonMs, setDayOverride, today } from './day';
export { CORRUPT_BACKUP_KEY, SAVE_DEBOUNCE_MS, SAVE_KEY, SaveStore } from './save';
export type { SaveStoreOptions } from './save';

const listeners = new Set<(save: SaveData) => void>();
let store = attach(new SaveStore(new MemoryStorage()));
/** Set by `useMemorySave`: `loadSave` then leaves platform storage alone. */
let memoryMode = false;

function attach(next: SaveStore): SaveStore {
  next.onChange((save) => {
    for (const cb of listeners) cb(save);
  });
  return next;
}

function swap(next: SaveStore): void {
  store.dispose();
  store = attach(next);
}

/**
 * Reads the save from `platform.storage` and flushes pending writes on
 * `platform.lifecycle.onPause`. Call once at boot, after the platform is selected.
 * Changes made before this resolves are replaced by what was stored.
 */
export async function loadSave(): Promise<void> {
  if (memoryMode) {
    // Still "fires on load", so boot code behaves the same in both modes.
    for (const cb of listeners) cb(store.data);
    return;
  }
  const next = new SaveStore(platform.storage);
  swap(next);
  next.bindLifecycle(platform.lifecycle);
  await next.load();
}

/**
 * Switches to a throwaway in-memory save (tests, `?save=fresh`-style flags), starting from
 * `save` or defaults. Nothing touches platform storage afterwards, even if `loadSave` is called.
 * Listeners stay subscribed and are notified.
 */
export function useMemorySave(save?: SaveData): void {
  memoryMode = true;
  const initial = save ? normalize(save) : createDefaultSave();
  swap(new SaveStore(new MemoryStorage(), {}, initial));
  for (const cb of listeners) cb(initial);
}

/** Current save; defaults before `loadSave` resolves. Treat as immutable: every change makes a new object. */
export function getSave(): Readonly<SaveData> {
  return store.data;
}

export function getSettings(): Readonly<Settings> {
  return store.data.settings;
}

/** Merges `patch` into settings; out-of-range or malformed values are repaired. */
export function updateSettings(patch: Partial<Settings>): Readonly<Settings> {
  const s = store.data;
  store.set({ ...s, settings: normalizeSettings({ ...s.settings, ...patch }) });
  return store.data.settings;
}

// --- People ---

export function people(): readonly Person[] {
  return store.data.people;
}

/** The player, or null before onboarding has made one. */
export function player(): Person | null {
  return store.data.people.find((p) => p.id === PLAYER_ID) ?? null;
}

export function canAddPerson(): boolean {
  return hasRoom(store.data);
}

/** The new person's id, or -1 when the list is full or the name or birth is not valid. */
export function addPerson(input: NewPerson): number {
  const { save, id } = withPerson(store.data, input);
  if (id >= 0) store.set(save);
  return id;
}

/** False when nothing changed: an unknown id, or a name or birth that is not valid. */
export function updatePerson(id: number, patch: Partial<NewPerson>): boolean {
  const next = withPersonEdited(store.data, id, patch);
  if (next === store.data) return false;
  store.set(next);
  return true;
}

/** False for the player and for an unknown id. */
export function deletePerson(id: number): boolean {
  const next = withoutPerson(store.data, id);
  if (next === store.data) return false;
  store.set(next);
  return true;
}

/**
 * Everyone's chart, the player first, cast once and kept until a birth changes. Empty
 * until there is a player. The same array until the people change: read-only.
 */
export function peopleCharts(): PersonChart[] {
  return castPeople(store.data.people);
}

// --- Memory and readings ---

/** A copy: hand it to `createGame`, and hand the world's back to `recordLesson`. */
export function getMemory(): Memory {
  const out: Memory = {};
  const m = store.data.memory;
  for (const id of Object.keys(m)) out[id] = { ...(m[id] as Memory[string]) };
  return out;
}

/** Saves a finished or abandoned reading: `memory` is the world's as it ended. */
export function recordLesson(summary: LessonSummary, memory: Memory, today: number): LessonResult {
  const { save, result } = applyLesson(store.data, summary, memory, today);
  store.set(save);
  return result;
}

export function isFinished(lessonId: string): boolean {
  return store.data.progress.finished.includes(lessonId);
}

export function isPassed(checkpointId: string): boolean {
  return store.data.progress.passed.includes(checkpointId);
}

/** The most right answers in one go at a lesson or Checkpoint; 0 if never finished. */
export function bestRight(lessonId: string): number {
  return store.data.progress.best[lessonId] ?? 0;
}

/** The streak to show today: 0 once a day has been missed. */
export function streak(today: number): number {
  return streakOn(store.data.streak, today);
}

export function bestStreak(): number {
  return store.data.streak.best;
}

/** Whole days since the player last did anything that counts; 0 for a new player. */
export function daysAway(today: number): number {
  return daysAwayOn(store.data.streak, today);
}

export function totalXp(): number {
  return store.data.xp;
}

/** Index into `RANKS`. */
export function rank(): number {
  return rankFor(store.data.xp);
}

export function stargazingBest(): number {
  return store.data.stargazingBest;
}

export function stats(): Readonly<SaveStats> {
  return store.data.stats;
}

// --- Tonight's Sky and the journal ---

/** Tonight's Sky has already given today's reward. */
export function tonightRead(today: number): boolean {
  return store.data.tonight.day === today;
}

/** The small thing to check in on today, or null. */
export function smallOpen(today: number): Readonly<Small> | null {
  return openSmall(store.data, today);
}

/** Answers the check-in. Returns the XP given: `XP.kept`, or 0. */
export function checkInSmall(kept: boolean, today: number): number {
  const { save, xp } = withCheckIn(store.data, kept, today);
  if (save !== store.data) store.set(save);
  return xp;
}

/** Tonight's Sky reached its small thing. `xp` is 0 the second time in a day. */
export function recordTonight(today: number, smallId: string): DayResult {
  const { save, result } = withTonight(store.data, today, smallId);
  if (save !== store.data) store.set(save);
  return result;
}

/** A journal page was saved. `xp` is 0 unless it is the day's first. */
export function recordJournal(today: number): DayResult {
  const { save, result } = withJournal(store.data, today);
  if (save !== store.data) store.set(save);
  return result;
}

export function keptTotal(): number {
  return store.data.kept;
}

export function journalNights(): number {
  return store.data.stats.journalNights;
}

// --- One-time moments ---

export function hasSeen(flag: string): boolean {
  return store.data.seen[flag] === true;
}

export function markSeen(flag: string): void {
  const next = withSeen(store.data, flag);
  if (next !== store.data) store.set(next);
}

/** A player exists and has been through onboarding. */
export function isOnboarded(): boolean {
  return player() !== null && hasSeen('onboarded');
}

// --- The first run, and Learn ---

export function firstRun(): Readonly<FirstRun> {
  return store.data.firstRun;
}

/** An onboarded player with part of the first run still ahead: the title sends them to it. */
export function inFirstRun(): boolean {
  return player() !== null && firstRunActive(store.data);
}

/** BEGIN at the end of the chart intro: onboarded, and the first run starts at today's reading. */
export function beginFirstRun(today: number): void {
  const next = withFirstRunBegun(store.data, today);
  if (next !== store.data) store.set(next);
}

/** Saves the step the first run is at. Call it before leaving the screen for a detour. */
export function setFirstRunStep(step: FirstRunStep): void {
  const next = withFirstRunStep(store.data, step);
  if (next !== store.data) store.set(next);
}

/** LATER TONIGHT: ends the first run and dots the title's JOURNAL for today. */
export function leavePageForLater(today: number): void {
  store.set(withPageLeftForLater(store.data, today));
}

/** Tonight's Sky has its one Learn offer to make today. */
export function learnOffer(today: number): boolean {
  return learnOfferDue(store.data, today);
}

/** The title's LEARN item wears the dot today. */
export function learnDot(today: number): boolean {
  return learnDotOn(store.data, today);
}

/** The title's JOURNAL item wears the dot today; `hasPage` is whether tonight has a page. */
export function journalDot(today: number, hasPage: boolean): boolean {
  return journalDotOn(store.data, today, hasPage);
}

/** Fires on load and on every change, and survives `loadSave` / `useMemorySave`. Returns an unsubscribe function. */
export function onSaveChange(fn: (save: Readonly<SaveData>) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Wipes everything, people and settings included, and stores that right away. */
export function resetSave(): Promise<void> {
  store.set(createDefaultSave());
  return store.saveNow();
}

/** RESET PROGRESS: keeps the people and the settings. Stored right away. */
export function resetProgress(): Promise<void> {
  store.set(withProgressReset(store.data));
  return store.saveNow();
}

/** Writes any pending change now. Resolves once stored. */
export function flushSave(): Promise<void> {
  return store.flush();
}

/** Test helper: back to the pre-boot state, with no listeners. */
export function resetSaveForTests(): void {
  listeners.clear();
  memoryMode = false;
  clearChartCache();
  swap(new SaveStore(new MemoryStorage()));
}
