// Where journal pages live: one JSON array per calendar month under `journal.<YYYY-MM>`,
// and `journal.index` listing the months that exist, all through `platform.storage` and
// apart from the main save. Writing tonight's page rewrites this month and nothing older.
//
// A promise the privacy page makes: nothing here looks at what a page says. Text is cut to
// its length limit and checked for being blank (`normalizePage`), then stored and handed
// back as it was typed. No analytics, no word lists, no scoring, no network.
import { platform } from '../platform';
import type { Lifecycle, StorageAdapter } from '../platform/platform';
import { MemoryStorage } from '../platform/web/storage';
import { today } from './day';
import {
  JOURNAL_ERRORS,
  JOURNAL_INDEX_KEY,
  JOURNAL_KEY_PREFIX,
  MAX_JOURNAL_DAY,
  isJournalDay,
  monthOf,
  normalizePage,
  type JournalPage,
} from './journal';
import { SAVE_DEBOUNCE_MS } from './save';

/** Where an unreadable month or index is copied before it is treated as empty. */
export const CORRUPT_SUFFIX = '.corrupt';
/** A lost index is rebuilt by looking for every month from this year to next year. */
const PROBE_FROM_YEAR = 2000;
const MONTH_RE = /^\d{4}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

/** A page to save. `updated` is stamped with the clock when left out. */
export type PageInput = Omit<JournalPage, 'updated'> & { updated?: number };

export interface JournalStoreOptions {
  debounceMs?: number;
}

interface Month {
  loaded: boolean;
  /** The month's pages by day, once loaded. */
  pages: Map<number, JournalPage>;
  /** Changes made before the month was read; laid over it when it is. null deletes. */
  edits: Map<number, JournalPage | null>;
  loading: Promise<void> | null;
}

function keyOf(month: string): string {
  return JOURNAL_KEY_PREFIX + month;
}

function nextMonthStart(day: number): number {
  const d = new Date(day * MS_PER_DAY);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / MS_PER_DAY;
}

function byDayDown(a: JournalPage, b: JournalPage): number {
  return b.day - a.day;
}

function noop(): void {}

export class JournalStore {
  private readonly months = new Map<string, Month>();
  /** Page counts from the stored index, for months not read yet. */
  private readonly counts = new Map<string, number>();
  private indexLoaded = false;
  private indexLoading: Promise<void> | null = null;
  /** The index as storage holds it, as far as we know; null for no key. */
  private writtenIndex: string | null = null;
  /** Months changed since they were last written, with the change counter at the time. */
  private readonly dirty = new Map<string, number>();
  private rev = 0;
  private writtenRev = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private writing: Promise<void> = Promise.resolve();
  private unbindLifecycle: (() => void) | null = null;
  private readonly listeners = new Set<() => void>();
  private readonly debounceMs: number;
  /** A memory journal: there is nothing in storage to read, so every month starts read. */
  private readonly complete: boolean;
  /** A line for the screen when the last read, write or delete failed; null when all is well. */
  lastError: string | null = null;
  /** Storage keys found unreadable, backed up and treated as empty. */
  readonly recovered: string[] = [];

  /** With `initial`, the store starts complete and reads nothing (a memory journal). */
  constructor(
    private readonly storage: StorageAdapter,
    opts: JournalStoreOptions = {},
    initial?: readonly unknown[],
  ) {
    this.debounceMs = opts.debounceMs ?? SAVE_DEBOUNCE_MS;
    this.complete = initial !== undefined;
    this.indexLoaded = this.complete;
    for (const raw of initial ?? []) {
      const page = normalizePage(raw);
      if (page) this.month(monthOf(page.day)).pages.set(page.day, page);
    }
  }

  /** True while a change is waiting to be written. */
  get pending(): boolean {
    return this.rev !== this.writtenRev;
  }

  /** Reads the index and the month `day` falls in. Never rejects: see `lastError`. */
  async load(day: number): Promise<void> {
    await this.tryIndex();
    await this.tryMonth(monthOf(day));
    this.notify();
  }

  /** The page for a day, from the months read so far. `loadPage` reads the month first. */
  pageFor(day: number): JournalPage | null {
    if (!isJournalDay(day)) return null;
    const m = this.months.get(monthOf(day));
    if (!m) return null;
    if (!m.loaded && m.edits.has(day)) return m.edits.get(day) ?? null;
    return m.pages.get(day) ?? null;
  }

  async loadPage(day: number): Promise<JournalPage | null> {
    if (!isJournalDay(day)) return null;
    await this.tryIndex();
    await this.tryMonth(monthOf(day));
    return this.pageFor(day);
  }

  /**
   * Creates or replaces that day's page and schedules a write. A blank text deletes the
   * page. Returns what was kept, or null.
   */
  savePage(input: PageInput): JournalPage | null {
    const page = normalizePage({ ...input, updated: input.updated ?? Date.now() });
    if (page) this.put(page.day, page);
    else this.deletePage(input.day);
    return page;
  }

  deletePage(day: number): void {
    if (!isJournalDay(day)) return;
    this.put(day, null);
  }

  /** Every page, newest first. Reads every month. */
  async listPages(): Promise<JournalPage[]> {
    await this.tryIndex();
    for (const month of this.knownMonths()) await this.tryMonth(month);
    const out: JournalPage[] = [];
    for (const m of this.months.values()) for (const p of m.pages.values()) out.push(p);
    return out.sort(byDayDown);
  }

  /** The pages from `fromDay` to `toDay` inclusive, newest first. Reads the months between. */
  async recentPages(fromDay: number, toDay: number): Promise<JournalPage[]> {
    if (!Number.isFinite(fromDay) || !Number.isFinite(toDay)) return [];
    const from = Math.max(0, Math.ceil(fromDay));
    const to = Math.min(MAX_JOURNAL_DAY, Math.floor(toDay));
    await this.tryIndex();
    const out: JournalPage[] = [];
    for (let d = from; d <= to; d = nextMonthStart(d)) {
      const month = monthOf(d);
      // A month the index does not list has nothing to read.
      if (!this.indexLoaded || this.counts.has(month) || this.months.has(month)) {
        await this.tryMonth(month);
      }
      const m = this.months.get(month);
      if (!m) continue;
      for (const p of m.pages.values()) if (p.day >= from && p.day <= to) out.push(p);
    }
    return out.sort(byDayDown);
  }

  /** How many pages there are, by the index for months not read yet. */
  pageCount(): number {
    let n = 0;
    for (const month of this.knownMonths()) n += this.countOf(month);
    return n;
  }

  /** Schedules a debounced write of whatever has changed. */
  save(): void {
    this.rev++;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.write().catch((e: unknown) => console.warn('Journal write failed', e));
    }, this.debounceMs);
  }

  /**
   * Writes now if anything is waiting. Rejects when storage refuses (and sets `lastError`);
   * the pages stay in memory and the next flush tries again.
   */
  flush(): Promise<void> {
    if (!this.pending) return this.writing.catch(noop);
    this.cancelTimer();
    return this.write();
  }

  /** Forgets every page and removes every journal key, backups included. */
  clear(): Promise<void> {
    this.cancelTimer();
    this.writing = this.writing.catch(noop).then(() => this.removeAll());
    return this.writing;
  }

  /** Fires on load and on every change. Returns an unsubscribe function. */
  onChange(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  /** Flushes when the app is hidden or the page goes away. Returns an unsubscribe function. */
  bindLifecycle(lifecycle: Lifecycle): () => void {
    this.unbindLifecycle?.();
    const off = lifecycle.onPause(() => {
      this.flush().catch((e: unknown) => console.warn('Journal flush failed', e));
    });
    this.unbindLifecycle = off;
    return off;
  }

  /** Drops the pending write, listeners and lifecycle hook; for a store being replaced. */
  dispose(): void {
    this.cancelTimer();
    this.unbindLifecycle?.();
    this.unbindLifecycle = null;
    this.listeners.clear();
  }

  private month(name: string): Month {
    let m = this.months.get(name);
    if (!m) {
      m = { loaded: this.complete, pages: new Map(), edits: new Map(), loading: null };
      this.months.set(name, m);
    }
    return m;
  }

  private knownMonths(): Set<string> {
    return new Set([...this.counts.keys(), ...this.months.keys()]);
  }

  private countOf(month: string): number {
    const m = this.months.get(month);
    return m?.loaded ? m.pages.size : (this.counts.get(month) ?? 0);
  }

  private put(day: number, page: JournalPage | null): void {
    const name = monthOf(day);
    const m = this.month(name);
    if (m.loaded) {
      if (page) m.pages.set(day, page);
      else if (!m.pages.delete(day)) return;
    } else {
      m.edits.set(day, page);
    }
    this.dirty.set(name, this.rev + 1);
    this.save();
    this.notify();
  }

  private cancelTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private async tryIndex(): Promise<void> {
    try {
      await this.ensureIndex();
    } catch (e) {
      console.warn('Journal index read failed', e);
    }
  }

  private async tryMonth(month: string): Promise<void> {
    try {
      await this.loadMonth(month);
    } catch (e) {
      console.warn('Journal month read failed', month, e);
    }
  }

  private ensureIndex(): Promise<void> {
    if (this.indexLoaded) return Promise.resolve();
    this.indexLoading ??= this.readIndex().finally(() => {
      this.indexLoading = null;
    });
    return this.indexLoading;
  }

  private async readIndex(): Promise<void> {
    let raw: string | null;
    try {
      raw = await this.storage.get(JOURNAL_INDEX_KEY);
    } catch (e) {
      this.lastError = JOURNAL_ERRORS.read;
      throw e;
    }
    this.writtenIndex = raw;
    const listed = raw === null ? new Map<string, number>() : parseIndex(raw);
    if (listed) {
      for (const [month, n] of listed) this.counts.set(month, n);
      this.indexLoaded = true;
      return;
    }
    await this.backUp(JOURNAL_INDEX_KEY, raw as string);
    // The index is gone, so look for the months themselves rather than lose sight of them.
    const lastYear = new Date(today() * MS_PER_DAY).getUTCFullYear() + 1;
    for (let y = PROBE_FROM_YEAR; y <= lastYear; y++) {
      for (let mo = 1; mo <= 12; mo++) {
        const month = `${y}-${String(mo).padStart(2, '0')}`;
        if ((await this.storage.get(keyOf(month))) !== null) this.counts.set(month, 0);
      }
    }
    this.indexLoaded = true;
    for (const month of [...this.counts.keys()]) await this.tryMonth(month);
    this.save();
  }

  private loadMonth(name: string): Promise<void> {
    const m = this.month(name);
    if (m.loaded) return Promise.resolve();
    m.loading ??= this.readMonth(name, m).finally(() => {
      m.loading = null;
    });
    return m.loading;
  }

  private async readMonth(name: string, m: Month): Promise<void> {
    const key = keyOf(name);
    let raw: string | null;
    try {
      raw = await this.storage.get(key);
    } catch (e) {
      this.lastError = JOURNAL_ERRORS.read;
      throw e;
    }
    let stored: unknown = [];
    let replace = false;
    if (raw !== null) {
      try {
        stored = JSON.parse(raw);
      } catch {
        stored = null;
      }
      if (!Array.isArray(stored)) {
        console.warn('Corrupt journal month backed up and treated as empty', key);
        // With a copy kept, the unreadable original can go at the next write.
        replace = await this.backUp(key, raw);
        stored = [];
      }
    }
    for (const item of stored as unknown[]) {
      const page = normalizePage(item);
      if (page && monthOf(page.day) === name) m.pages.set(page.day, page);
    }
    for (const [day, page] of m.edits) {
      if (page) m.pages.set(day, page);
      else m.pages.delete(day);
    }
    m.edits.clear();
    m.loaded = true;
    // The index was out of step with the month: put it right at the next write.
    const listed = this.counts.get(name);
    if (replace) {
      this.dirty.set(name, this.rev + 1);
      this.save();
    } else if (
      !this.dirty.has(name) &&
      this.indexLoaded &&
      listed !== m.pages.size &&
      (m.pages.size > 0 || listed !== undefined)
    ) {
      this.save();
    }
  }

  private async backUp(key: string, raw: string): Promise<boolean> {
    this.recovered.push(key);
    try {
      await this.storage.set(key + CORRUPT_SUFFIX, raw);
      return true;
    } catch {
      // Losing the backup is better than failing to open the journal.
      return false;
    }
  }

  private serializeIndex(): string | null {
    const months: Record<string, number> = {};
    let any = false;
    for (const month of [...this.knownMonths()].sort()) {
      const n = this.countOf(month);
      if (n > 0) {
        months[month] = n;
        any = true;
      }
    }
    return any ? JSON.stringify({ v: 1, months }) : null;
  }

  private write(): Promise<void> {
    // Chain writes so a slow adapter can't land an older snapshot after a newer one.
    this.writing = this.writing.catch(noop).then(() => this.writeDirty());
    return this.writing;
  }

  private async writeDirty(): Promise<void> {
    const target = this.rev;
    try {
      await this.ensureIndex();
      const batch = [...this.dirty];
      for (const [month] of batch) await this.loadMonth(month);

      // Order matters if the app dies part-way: emptied months go first and new months
      // last, so the index may list a month that is not there (read as empty) but never
      // leaves a stored month unlisted.
      for (const [month, rev] of batch) {
        if (this.countOf(month) > 0) continue;
        await this.storage.remove(keyOf(month));
        this.settle(month, rev);
      }
      const index = this.serializeIndex();
      if (index !== this.writtenIndex) {
        if (index === null) await this.storage.remove(JOURNAL_INDEX_KEY);
        else await this.storage.set(JOURNAL_INDEX_KEY, index);
        this.writtenIndex = index;
      }
      for (const [month, rev] of batch) {
        const m = this.months.get(month);
        if (!m || m.pages.size === 0) continue;
        const pages = [...m.pages.values()].sort((a, b) => a.day - b.day);
        await this.storage.set(keyOf(month), JSON.stringify(pages));
        this.settle(month, rev);
      }
      // WebStorage swallows a refused write and carries on in memory; that is not saved.
      if ((this.storage as { volatile?: boolean }).volatile === true) {
        for (const [month, rev] of batch) this.dirty.set(month, rev);
        throw new Error('storage is not persisting');
      }
    } catch (e) {
      this.lastError ??= JOURNAL_ERRORS.write;
      throw e;
    }
    for (const month of [...this.months.keys()]) {
      if (this.countOf(month) === 0 && this.months.get(month)?.loaded) this.counts.delete(month);
      else this.counts.set(month, this.countOf(month));
    }
    this.lastError = null;
    if (this.rev === target) this.writtenRev = target;
    else if (this.timer === null) this.save();
  }

  private settle(month: string, rev: number): void {
    if (this.dirty.get(month) === rev) this.dirty.delete(month);
  }

  private async removeAll(): Promise<void> {
    await this.tryIndex();
    const keys = [...this.knownMonths()].map(keyOf);
    this.months.clear();
    this.counts.clear();
    this.dirty.clear();
    this.recovered.length = 0;
    this.cancelTimer();
    this.writtenRev = this.rev;
    this.notify();
    try {
      for (const key of keys) {
        await this.storage.remove(key);
        await this.storage.remove(key + CORRUPT_SUFFIX);
      }
      await this.storage.remove(JOURNAL_INDEX_KEY);
      await this.storage.remove(JOURNAL_INDEX_KEY + CORRUPT_SUFFIX);
      if (!this.indexLoaded) throw new Error('journal index could not be read');
    } catch (e) {
      // Keep the months listed so a second try knows what to remove.
      for (const key of keys) this.counts.set(key.slice(JOURNAL_KEY_PREFIX.length), 0);
      this.lastError = JOURNAL_ERRORS.clear;
      throw e;
    }
    this.writtenIndex = null;
    this.lastError = null;
  }

  private notify(): void {
    for (const cb of this.listeners) cb();
  }
}

/** The months an index lists with their page counts, or null when it is not an index. */
function parseIndex(raw: string): Map<string, number> | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) return null;
  const months = (data as { months?: unknown }).months;
  if (typeof months !== 'object' || months === null || Array.isArray(months)) return null;
  const out = new Map<string, number>();
  for (const [month, n] of Object.entries(months)) {
    if (!MONTH_RE.test(month)) continue;
    out.set(month, typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : 0);
  }
  return out;
}

// The app-wide journal. Boot calls `loadJournal()` once. Until then (and in tests) pages
// live in memory, so reads and writes never throw.

const listeners = new Set<() => void>();
let store = attach(new JournalStore(new MemoryStorage(), {}, []));
/** Set by `useMemoryJournal`: `loadJournal` then leaves platform storage alone. */
let memoryMode = false;

function attach(next: JournalStore): JournalStore {
  next.onChange(() => {
    for (const cb of listeners) cb();
  });
  return next;
}

function swap(next: JournalStore): void {
  store.dispose();
  store = attach(next);
}

/**
 * Reads the index and this month's pages from `platform.storage`, and flushes pending
 * writes whenever the app is hidden or the page goes away. Call once at boot, after the
 * platform is selected. Never rejects; pages written before it resolves are dropped.
 */
export function loadJournal(): Promise<void> {
  // Safe to call from boot and from any screen: a second call would otherwise swap in a
  // fresh store and drop changes not yet written.
  loadedOnce ??= loadNow();
  return loadedOnce;
}

let loadedOnce: Promise<void> | null = null;

async function loadNow(): Promise<void> {
  if (memoryMode) {
    for (const cb of listeners) cb();
    return;
  }
  const next = new JournalStore(platform.storage);
  swap(next);
  next.bindLifecycle(platform.lifecycle);
  await next.load(today());
}

/**
 * Switches to a throwaway in-memory journal (tests, `?save=` flags) holding `pages`.
 * Nothing touches platform storage afterwards, even if `loadJournal` is called.
 */
export function useMemoryJournal(pages: readonly JournalPage[] = []): void {
  loadedOnce = null;
  memoryMode = true;
  swap(new JournalStore(new MemoryStorage(), {}, pages));
  for (const cb of listeners) cb();
}

/** Test helper: back to the pre-boot state, with no listeners. */
export function resetJournalForTests(): void {
  loadedOnce = null;
  listeners.clear();
  memoryMode = false;
  swap(new JournalStore(new MemoryStorage(), {}, []));
}

/** The page for a day, or null. Only sees months already read: this month after `loadJournal`, others after `loadPage`, `recentPages` or `listPages`. */
export function pageFor(day: number): JournalPage | null {
  return store.pageFor(day);
}

/** Reads the day's month if need be, then answers like `pageFor`. */
export function loadPage(day: number): Promise<JournalPage | null> {
  return store.loadPage(day);
}

/** Creates or replaces that day's page; a blank text deletes it. Returns what was kept. */
export function savePage(page: PageInput): JournalPage | null {
  return store.savePage(page);
}

export function deletePage(day: number): void {
  store.deletePage(day);
}

/** Every page, newest first. */
export function listPages(): Promise<JournalPage[]> {
  return store.listPages();
}

/** The pages from `fromDay` to `toDay` inclusive, newest first. */
export function recentPages(fromDay: number, toDay: number): Promise<JournalPage[]> {
  return store.recentPages(fromDay, toDay);
}

export function pageCount(): number {
  return store.pageCount();
}

/** DELETE EVERYTHING: removes every journal key. Rejects if storage refuses. */
export function clearJournal(): Promise<void> {
  return store.clear();
}

/** Writes any pending page now. Rejects when it could not be stored: see `lastJournalError`. */
export function flushJournal(): Promise<void> {
  return store.flush();
}

/** A line to show when the last read, write or delete failed; null when all is well. */
export function lastJournalError(): string | null {
  return store.lastError;
}

/** Fires on load and on every change, and survives `loadJournal` / `useMemoryJournal`. Returns an unsubscribe function. */
export function onJournalChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
