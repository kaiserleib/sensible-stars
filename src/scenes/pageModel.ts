// What writing a night's page involves, with no drawing: PageScene lays this out.
//
// The privacy promise (src/meta/journal.ts) holds here too: a page's text is wrapped to be
// drawn, checked for being blank, and handed to the store. Nothing else looks at it.
import type { Sky } from '../astro/types';
import { JOURNAL_TEXT, phaseGroup } from '../content/journal';
import { JOURNAL } from '../content/timing';
import { measure } from '../gfx/font';
import { journalPrompt, journalPromptText, nextJournalPrompt } from '../lore';
import type { JournalPage, Weather } from '../meta/journal';
import type { PageInput } from '../meta/journalStore';
import type { PersonChart } from '../sim/types';
import type { FieldRect } from '../ui/textField';

export type PageStep = 'breath' | 'weather' | 'write';

/** A new page goes through all three; a page that exists opens straight on the writing. */
export function pageSteps(existing: boolean): readonly PageStep[] {
  return existing ? ['write'] : ['breath', 'weather', 'write'];
}

export interface PageModel {
  day: number;
  today: number;
  /** The page was there before this visit: no breathing, no weather. */
  existing: boolean;
  step: PageStep;
  /** The breathing was skipped rather than finished. */
  breathSkipped: boolean;
  weather: Weather | null;
  promptId: string;
  prompt: string;
  text: string;
}

export interface PageSetup {
  /** The page's day; a day after `today` is treated as today. */
  day: number;
  today: number;
  /** The day's page as stored, or null. */
  page: JournalPage | null;
  /** The sky at noon on the page's day. */
  sky: Sky;
  /** The player's chart; null before there is a player (dev flags can land here). */
  you: PersonChart | null;
}

/** The prompt for a day without a player to read a Moon sign from: the phase set only. */
function phasePrompt(sky: Sky, day: number): { id: string; text: string } {
  const group = phaseGroup(sky.phase);
  const set = JOURNAL_TEXT.phase[group];
  const n = (((Math.floor(day / 2) * 5) % set.length) + set.length) % set.length;
  return { id: `phase.${group}.${n}`, text: set[n] ?? '' };
}

function pick(lines: readonly string[], n: number): string {
  return lines[((n % lines.length) + lines.length) % lines.length] ?? '';
}

export function newPageModel(s: PageSetup): PageModel {
  const day = Math.min(s.day, s.today);
  const page = s.page && s.page.day === day ? s.page : null;
  const fresh = s.you ? journalPrompt(s.sky, s.you, day) : phasePrompt(s.sky, day);
  // A page written under a prompt keeps it; a page without one is offered the day's.
  const saved = page && page.promptId !== '' ? journalPromptText(page.promptId) : '';
  const steps = pageSteps(page !== null);
  return {
    day,
    today: s.today,
    existing: page !== null,
    step: steps[0] as PageStep,
    breathSkipped: false,
    weather: page ? page.weather : null,
    promptId: saved !== '' && page ? page.promptId : fresh.id,
    prompt: saved !== '' ? saved : fresh.text,
    text: page ? page.text : '',
  };
}

/** The breathing ended: `skipped` when SKIP ended it. */
export function endBreath(m: PageModel, skipped: boolean): void {
  if (m.step !== 'breath') return;
  m.breathSkipped = skipped;
  m.step = 'weather';
}

/**
 * Vesper's line over the weather: her answer to SKIP, or one of her lines for a page
 * opening (the Moon has already said the minute is over).
 */
export function afterBreathLine(m: PageModel): string {
  return m.breathSkipped ? JOURNAL_TEXT.skipLine : pick(JOURNAL_TEXT.vesper.start, m.day);
}

/** One of the five, or null for SKIP. The step moves on when `startWriting` is called. */
export function chooseWeather(m: PageModel, weather: Weather | null): void {
  if (m.step !== 'weather') return;
  m.weather = weather;
}

/** Vesper's one line for the weather chosen; empty when it was skipped. */
export function weatherLine(m: PageModel): string {
  return m.weather === null ? '' : (JOURNAL_TEXT.weatherLine[m.weather] ?? '');
}

export function startWriting(m: PageModel): void {
  m.step = 'write';
}

/** NEW PROMPT: the next one in the same set, as often as wanted. */
export function newPrompt(m: PageModel): void {
  const next = nextJournalPrompt(m.promptId);
  if (next.text === '') return;
  m.promptId = next.id;
  m.prompt = next.text;
}

export function isBlank(text: string): boolean {
  return text.trim() === '';
}

/** What the page screen needs from the store and the save. */
export interface PageIO {
  savePage(page: PageInput): JournalPage | null;
  deletePage(day: number): void;
  /** Returns the XP given: `XP.journal` the first time in a day, then 0. */
  recordJournal(today: number): { xp: number };
}

function input(m: PageModel): PageInput {
  return { day: m.day, weather: m.weather, promptId: m.promptId, text: m.text };
}

/**
 * The page as it is typed: every change goes to the store (which writes a moment later),
 * so closing the app mid-sentence loses nothing. A page typed empty is not kept.
 */
export function typed(m: PageModel, text: string, io: PageIO): void {
  m.text = text.length > JOURNAL.maxChars ? text.slice(0, JOURNAL.maxChars) : text;
  if (isBlank(m.text)) io.deletePage(m.day);
  else io.savePage(input(m));
}

/** A change that is not typing (NEW PROMPT) reaches a page that already has words. */
export function resave(m: PageModel, io: PageIO): void {
  if (!isBlank(m.text)) io.savePage(input(m));
}

export interface DoneResult {
  saved: boolean;
  /** Vesper's line. */
  line: string;
  /** `XP.journal` for the first page saved today; 0 otherwise, and for another day's page. */
  xp: number;
}

/** DONE: an empty page is not saved (and one that was there is removed). */
export function done(m: PageModel, io: PageIO): DoneResult {
  if (isBlank(m.text)) {
    io.deletePage(m.day);
    return { saved: false, line: pick(JOURNAL_TEXT.vesper.empty, m.day), xp: 0 };
  }
  io.savePage(input(m));
  const xp = m.day === m.today ? io.recordJournal(m.today).xp : 0;
  return { saved: true, line: pick(JOURNAL_TEXT.vesper.done, m.day), xp };
}

/** "+20" for a result that earned it; empty otherwise. */
export function xpLabel(result: DoneResult): string {
  return result.xp > 0 ? `+${result.xp}` : '';
}

export const DELETE_QUESTION = 'Delete this page?';
export const DELETE_LABEL = 'DELETE';
export const KEEP_LABEL = 'KEEP';
export const WEATHER_QUESTION = 'The weather inside tonight?';
export const SAVED_LABEL = 'saved';
export const FIELD_PLACEHOLDER = 'Write here';

// Wrapping allocates, and the read-only page draws the same text every frame.
let rowsFor = '';
let rowsWidth = -1;
let rows: readonly string[] = [];

/**
 * A page's text as rows `width` px wide, for drawing: line breaks kept, and a word wider
 * than the row split across rows (a pasted link) rather than run off the paper.
 */
export function pageRows(text: string, width: number): readonly string[] {
  if (text === rowsFor && width === rowsWidth) return rows;
  const out: string[] = [];
  for (const para of text.replace(/\r\n?/g, '\n').trimEnd().split('\n')) {
    let row = '';
    for (const word of para.split(/\s+/)) {
      if (word.length === 0) continue;
      let w = word;
      const next = row.length > 0 ? `${row} ${w}` : w;
      if (measure(next) <= width) {
        row = next;
        continue;
      }
      if (row.length > 0) out.push(row);
      while (measure(w) > width) {
        let n = w.length - 1;
        while (n > 1 && measure(w.slice(0, n)) > width) n--;
        out.push(w.slice(0, n));
        w = w.slice(n);
      }
      row = w;
    }
    out.push(row);
  }
  rowsFor = text;
  rowsWidth = width;
  rows = out;
  return rows;
}

export const PAGE_X = 12;
export const PAGE_W = 216;
/** The prompt card always has room for three rows, so NEW PROMPT never moves the field. */
const PROMPT_H = 6 + 28 + 6;

export interface WriteRects {
  prompt: FieldRect;
  again: FieldRect;
  panel: FieldRect;
  field: FieldRect;
  done: FieldRect;
}

/** Where the writing step's parts go when `visible` px of the buffer are in view. */
export function writeRects(w: number, visible: number): WriteRects {
  const prompt = { x: PAGE_X, y: 6, w: PAGE_W, h: PROMPT_H };
  const again = { x: PAGE_X, y: prompt.y + PROMPT_H + 4, w: 96, h: 20 };
  const top = again.y + again.h + 5;
  const doneY = Math.max(top + 36, Math.floor(visible) - 28);
  const panel = { x: PAGE_X, y: top, w: PAGE_W, h: doneY - 6 - top };
  return {
    prompt,
    again,
    panel,
    field: { x: panel.x + 6, y: panel.y + 5, w: panel.w - 12, h: panel.h - 9 },
    done: { x: (w - 120) / 2, y: doneY, w: 120, h: 22 },
  };
}
