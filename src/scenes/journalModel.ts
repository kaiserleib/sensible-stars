// What the Journal screen lists, with no drawing: JournalScene lays these out.
import { skyAt } from '../astro';
import { JOURNAL_TEXT } from '../content/journal';
import { JOURNAL } from '../content/timing';
import { noonMs } from '../meta/day';
import { firstLine, type JournalPage, type Weather } from '../meta/journal';
import { flushJournal, loadJournal } from '../meta/journalStore';

/** A night's Moon phase, 0..7 (new to waning crescent). */
export type PhaseOf = (day: number) => number;

const phases = new Map<number, number>();

/** The phase at noon on a day, worked out once per day and kept. */
export function phaseOf(day: number): number {
  let p = phases.get(day);
  if (p === undefined) {
    if (phases.size > 2048) phases.clear();
    p = skyAt(noonMs(day)).phase;
    phases.set(day, p);
  }
  return p;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * "Thu 10 Dec". A day number is a local calendar day, so read as UTC it is the same date
 * everywhere. `thisYear` (a day number) adds the year to dates outside that day's year.
 */
export function shortDate(day: number, thisYear?: number): string {
  const d = new Date(day * 86_400_000);
  const base = `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  if (thisYear === undefined) return base;
  const y = new Date(thisYear * 86_400_000).getUTCFullYear();
  return d.getUTCFullYear() === y ? base : `${base} ${d.getUTCFullYear()}`;
}

/** Characters of a page's first line that fit a list row. */
export const LINE_CHARS = 30;
/** Tonight's row is narrower: its icon and WRITE or EDIT share it. */
export const TONIGHT_CHARS = 26;

export const TONIGHT_LABEL = "TONIGHT'S PAGE";
export const WRITE_LABEL = 'WRITE';
export const EDIT_LABEL = 'EDIT';
export const STRIP_LABEL = 'the last four weeks';
export const EXPORT_LABEL = 'EXPORT';
export const HEAVY_LINE = 'If tonight is heavy, About has places to turn.';
export const NATIVE_EXPORT_LINE = 'Export arrives with the app version.';
export const UNWRITTEN_LINE = 'Nothing written yet.';
/** Vesper, on a journal with no pages. */
export const EMPTY_LINE = JOURNAL_TEXT.vesper.start[0] ?? '';

export interface TonightRow {
  /** Tonight has a page. */
  written: boolean;
  /** The page's first line, or a line saying there is none yet. */
  line: string;
  /** WRITE or EDIT. */
  action: string;
}

export function tonightRow(page: JournalPage | null, maxChars = LINE_CHARS): TonightRow {
  if (!page) return { written: false, line: UNWRITTEN_LINE, action: WRITE_LABEL };
  return { written: true, line: firstLine(page, maxChars), action: EDIT_LABEL };
}

export const STRIP_COLS = 7;

export interface StripNight {
  day: number;
  phase: number;
  hasPage: boolean;
  /** The page's weather, when it has a page and a weather was picked. */
  weather: Weather | null;
  tonight: boolean;
}

/**
 * The last `JOURNAL.stripNights` nights, oldest first (so tonight is bottom-right of a
 * 7 × 4 grid). `pages` in any order; ones outside the strip are ignored.
 */
export function strip(
  today: number,
  pages: readonly JournalPage[],
  phase: PhaseOf = phaseOf,
): StripNight[] {
  const n = JOURNAL.stripNights;
  const first = today - n + 1;
  const out: StripNight[] = [];
  for (let i = 0; i < n; i++) {
    const day = first + i;
    out.push({ day, phase: phase(day), hasPage: false, weather: null, tonight: day === today });
  }
  for (const p of pages) {
    const night = out[p.day - first];
    if (!night) continue;
    night.hasPage = true;
    night.weather = p.weather;
  }
  return out;
}

export interface ListRow {
  day: number;
  /** "Thu 10 Dec", with the year for a page from another year. */
  date: string;
  phase: number;
  weather: Weather | null;
  line: string;
}

/** Every page, newest first. */
export function listRows(
  pages: readonly JournalPage[],
  today: number,
  phase: PhaseOf = phaseOf,
  maxChars = LINE_CHARS,
): ListRow[] {
  return [...pages]
    .sort((a, b) => b.day - a.day)
    .map((p) => ({
      day: p.day,
      date: shortDate(p.day, today),
      phase: phase(p.day),
      weather: p.weather,
      line: firstLine(p, maxChars),
    }));
}

export interface JournalView {
  /** No pages at all: Vesper, one line and WRITE. */
  empty: boolean;
  tonight: TonightRow;
  strip: StripNight[];
  rows: ListRow[];
}

export function journalView(
  pages: readonly JournalPage[],
  today: number,
  phase: PhaseOf = phaseOf,
): JournalView {
  return {
    empty: pages.length === 0,
    tonight: tonightRow(pages.find((p) => p.day === today) ?? null, TONIGHT_CHARS),
    strip: strip(today, pages, phase),
    rows: listRows(pages, today, phase),
  };
}

let loading: Promise<void> | null = null;

/**
 * The journal read from the device, once per session however many screens ask. (The store's
 * own `loadJournal` starts over each time it is called, dropping whatever was not written.)
 */
export function ensureJournal(): Promise<void> {
  loading ??= flushJournal()
    .catch(() => undefined)
    .then(() => loadJournal());
  return loading;
}

/** Test helper: the next `ensureJournal` reads again. */
export function resetEnsureForTests(): void {
  loading = null;
  phases.clear();
}
