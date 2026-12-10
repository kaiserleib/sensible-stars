// The journal's pages: their shape, their storage keys, and the export. Pure.
//
// A promise the privacy page makes: nothing in this file or in journalStore.ts looks at
// what a page says. A page's text is cut to its length limit, checked for being blank, and
// copied out again to be drawn, stored and exported. No analytics, no word lists, no
// scoring, no network.
import { GAME_NAME } from '../config';
import { JOURNAL } from '../content/timing';

/** The weather inside, by index: clear, breezy, cloudy, rain, storm. A label, never a score. */
export type Weather = 0 | 1 | 2 | 3 | 4;

export interface JournalPage {
  /** The local calendar day the page belongs to (`src/meta/day.ts`). */
  day: number;
  weather: Weather | null;
  /** The prompt the page was written under; '' when there was none. */
  promptId: string;
  text: string;
  /** When it was last saved, ms since the epoch. */
  updated: number;
}

export const JOURNAL_KEY_PREFIX = 'journal.';
export const JOURNAL_INDEX_KEY = 'journal.index';
/** What EXPORT saves the journal as. */
export const JOURNAL_EXPORT_FILE = 'sensible-stars-journal.txt';

/** What a screen shows when the store reports a problem (`lastJournalError()`). */
export const JOURNAL_ERRORS = {
  write: "This page couldn't be saved: the device's storage is full.",
  read: "Some pages couldn't be read from this device just now.",
  clear: "The journal couldn't be deleted just now. Try once more.",
} as const;

/** 31 December 9999: keeps a month key at four digits of year. */
export const MAX_JOURNAL_DAY = 2_932_896;
const MAX_PROMPT_ID = 64;
const MS_PER_DAY = 86_400_000;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** A day number a page can belong to. */
export function isJournalDay(day: unknown): day is number {
  return typeof day === 'number' && Number.isInteger(day) && day >= 0 && day <= MAX_JOURNAL_DAY;
}

/** Cuts to `max` UTF-16 units without leaving half of a surrogate pair at the end. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const last = text.charCodeAt(max - 1);
  return text.slice(0, last >= 0xd800 && last <= 0xdbff ? max - 1 : max);
}

/**
 * A page from anything (a stored month, a caller), or null when it is not one: a bad day,
 * a text that is not a string, or a text that is blank. Text is kept as typed, cut to
 * `JOURNAL.maxChars`.
 */
export function normalizePage(raw: unknown): JournalPage | null {
  if (!isRecord(raw)) return null;
  const { day, weather, promptId, text, updated } = raw;
  if (!isJournalDay(day)) return null;
  if (typeof text !== 'string') return null;
  const kept = clip(text, JOURNAL.maxChars);
  if (kept.trim() === '') return null;
  return {
    day,
    weather:
      typeof weather === 'number' && Number.isInteger(weather) && weather >= 0 && weather <= 4
        ? (weather as Weather)
        : null,
    promptId: typeof promptId === 'string' ? promptId.slice(0, MAX_PROMPT_ID) : '',
    text: kept,
    updated: typeof updated === 'number' && Number.isFinite(updated) && updated > 0 ? updated : 0,
  };
}

// A day number is already a local calendar day, so its year and month are plain calendar
// arithmetic: read as UTC, they come out the same in every time zone.
function dateOf(day: number): Date {
  return new Date(day * MS_PER_DAY);
}

/** `YYYY-MM` for a day number. */
export function monthOf(day: number): string {
  const d = dateOf(day);
  const y = String(d.getUTCFullYear()).padStart(4, '0');
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/** The storage key holding a day's month of pages: `journal.2026-12`. */
export function monthKey(day: number): string {
  return JOURNAL_KEY_PREFIX + monthOf(day);
}

/**
 * The page's first line with something on it, for a list row. A longer line is cut at a
 * word where it can be and ends in three dots, `maxChars` in all.
 */
export function firstLine(page: JournalPage, maxChars: number): string {
  const max = Math.max(0, Math.floor(maxChars));
  let line = '';
  for (const l of page.text.split('\n')) {
    line = l.trim();
    if (line !== '') break;
  }
  const chars = Array.from(line);
  if (chars.length <= max) return line;
  if (max <= 3) return '.'.repeat(max);
  const cut = chars.slice(0, max - 3).join('');
  const space = cut.lastIndexOf(' ');
  const head = space >= cut.length / 2 ? cut.slice(0, space) : cut;
  return `${head.trimEnd()}...`;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** A day number written out: "Thursday 10 December 2026". */
export function longDate(day: number): string {
  const d = dateOf(day);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export const EXPORT_RULE = '-'.repeat(40);

/**
 * Every page as one plain-text document, oldest first: a one-line header, then each page
 * as its date, its prompt (`promptText(id)`; left out when that is empty) and its text,
 * with a rule of dashes between them.
 */
export function exportText(
  pages: readonly JournalPage[],
  promptText: (promptId: string) => string,
): string {
  const sorted = [...pages].sort((a, b) => a.day - b.day);
  const n = sorted.length;
  const count = n === 0 ? 'no pages yet' : n === 1 ? '1 page' : `${n} pages, oldest first`;
  const out: string[] = [`${GAME_NAME} journal: ${count}. Written and kept on this device.`];
  for (const page of sorted) {
    out.push('', EXPORT_RULE, '', longDate(page.day));
    const prompt = page.promptId === '' ? '' : promptText(page.promptId).trim();
    if (prompt !== '') out.push('', prompt);
    out.push('', page.text.replace(/\r\n?/g, '\n').trimEnd());
  }
  return `${out.join('\n')}\n`;
}
