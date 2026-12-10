import { afterEach, describe, expect, it } from 'vitest';
import { GAME_NAME } from '../config';
import { JOURNAL } from '../content/timing';
import { dayNumber } from './day';
import {
  EXPORT_RULE,
  JOURNAL_ERRORS,
  MAX_JOURNAL_DAY,
  exportText,
  firstLine,
  longDate,
  monthKey,
  monthOf,
  normalizePage,
  type JournalPage,
} from './journal';

const DEC_10_2026 = Date.UTC(2026, 11, 10) / 86_400_000;

function page(day: number, text: string, extra: Partial<JournalPage> = {}): JournalPage {
  return { day, weather: null, promptId: '', text, updated: 1, ...extra };
}

describe('normalizePage', () => {
  it('keeps a good page as it is', () => {
    const p = { day: 20000, weather: 3, promptId: 'phase.new.3', text: ' Hi.\n', updated: 5 };
    expect(normalizePage(p)).toEqual(p);
  });

  it('drops anything that is not a page', () => {
    for (const raw of [
      null,
      undefined,
      7,
      'page',
      [],
      {},
      { day: 1 },
      { text: 'no day' },
      { day: '20000', text: 'x' },
      { day: 1.5, text: 'x' },
      { day: -1, text: 'x' },
      { day: NaN, text: 'x' },
      { day: Infinity, text: 'x' },
      { day: MAX_JOURNAL_DAY + 1, text: 'x' },
      { day: 1, text: 42 },
      { day: 1, text: ['x'] },
    ]) {
      expect(normalizePage(raw), JSON.stringify(raw)).toBeNull();
    }
  });

  it('treats a blank text as no page', () => {
    expect(normalizePage({ day: 1, text: '' })).toBeNull();
    expect(normalizePage({ day: 1, text: ' \n\t  ' })).toBeNull();
  });

  it('repairs the other fields', () => {
    const p = normalizePage({
      day: 1,
      text: 'x',
      weather: 9,
      promptId: { toString: () => 'boom' },
      updated: 'yesterday',
      __proto__: { evil: true },
      extra: 1,
    });
    expect(p).toEqual({ day: 1, weather: null, promptId: '', text: 'x', updated: 0 });
    expect(normalizePage({ day: 1, text: 'x', weather: 2.5 })?.weather).toBeNull();
    expect(normalizePage({ day: 1, text: 'x', weather: -1 })?.weather).toBeNull();
    expect(normalizePage({ day: 1, text: 'x', weather: 0 })?.weather).toBe(0);
    expect(normalizePage({ day: 1, text: 'x', weather: 4 })?.weather).toBe(4);
    expect(normalizePage({ day: 1, text: 'x', promptId: 'p'.repeat(500) })?.promptId).toHaveLength(
      64,
    );
    expect(normalizePage({ day: 1, text: 'x', updated: -5 })?.updated).toBe(0);
  });

  it('cuts the text to the limit, and never through the middle of a character', () => {
    expect(JOURNAL.maxChars).toBe(2000);
    expect(normalizePage({ day: 1, text: 'a'.repeat(5000) })?.text).toHaveLength(2000);
    const moon = '\u{1F319}';
    const cut = normalizePage({ day: 1, text: 'a'.repeat(1999) + moon })?.text;
    expect(cut).toBe('a'.repeat(1999));
    expect(normalizePage({ day: 1, text: 'a'.repeat(1998) + moon })?.text).toHaveLength(2000);
  });
});

describe('monthKey', () => {
  const tz = process.env.TZ;
  afterEach(() => {
    if (tz === undefined) delete process.env.TZ;
    else process.env.TZ = tz;
  });

  it('names the month of a day number', () => {
    expect(monthKey(DEC_10_2026)).toBe('journal.2026-12');
    expect(monthOf(DEC_10_2026)).toBe('2026-12');
    expect(monthKey(0)).toBe('journal.1970-01');
  });

  it('turns over at month and year ends', () => {
    const day = (y: number, m: number, d: number): number => Date.UTC(y, m - 1, d) / 86_400_000;
    expect(monthKey(day(2026, 11, 30))).toBe('journal.2026-11');
    expect(monthKey(day(2026, 12, 1))).toBe('journal.2026-12');
    expect(monthKey(day(2026, 12, 31))).toBe('journal.2026-12');
    expect(monthKey(day(2027, 1, 1))).toBe('journal.2027-01');
    expect(monthKey(day(2028, 2, 29))).toBe('journal.2028-02');
    expect(monthKey(day(2028, 3, 1))).toBe('journal.2028-03');
    expect(monthKey(day(2027, 2, 28) + 1)).toBe('journal.2027-03');
  });

  it("follows the device's own calendar in every time zone", () => {
    for (const zone of [
      'Pacific/Auckland',
      'Australia/Sydney',
      'America/Denver',
      'Pacific/Honolulu',
      'Pacific/Kiritimati',
      'Asia/Kolkata',
      'UTC',
    ]) {
      process.env.TZ = zone;
      // Late on New Year's Eve and early on New Year's Day, by the wall clock there.
      expect(monthKey(dayNumber(new Date(2026, 11, 31, 23, 30))), zone).toBe('journal.2026-12');
      expect(monthKey(dayNumber(new Date(2027, 0, 1, 0, 30))), zone).toBe('journal.2027-01');
      expect(monthKey(dayNumber(new Date(2026, 5, 30, 23, 59))), zone).toBe('journal.2026-06');
      expect(monthKey(dayNumber(new Date(2026, 6, 1, 0, 1))), zone).toBe('journal.2026-07');
      expect(longDate(dayNumber(new Date(2026, 11, 10, 22, 0))), zone).toBe(
        'Thursday 10 December 2026',
      );
    }
  });
});

describe('firstLine', () => {
  it('is the first line with something on it', () => {
    expect(firstLine(page(1, 'Slept well.\nMore.'), 40)).toBe('Slept well.');
    expect(firstLine(page(1, '\n\n   \n  Later.  \nMore.'), 40)).toBe('Later.');
    expect(firstLine(page(1, 'Only line'), 9)).toBe('Only line');
  });

  it('cuts a long line at a word and ends it with dots', () => {
    const p = page(1, 'Three good things happened today and I noticed');
    const line = firstLine(p, 24);
    expect(line).toBe('Three good things...');
    expect(line.length).toBeLessThanOrEqual(24);
    expect(firstLine(page(1, 'a'.repeat(50)), 10)).toBe(`${'a'.repeat(7)}...`);
  });

  it('copes with tiny limits and wide characters', () => {
    expect(firstLine(page(1, 'Hello there'), 0)).toBe('');
    expect(firstLine(page(1, 'Hello there'), 2)).toBe('..');
    const moons = '\u{1F319}'.repeat(10);
    expect(firstLine(page(1, moons), 6)).toBe(`${'\u{1F319}'.repeat(3)}...`);
  });
});

describe('exportText', () => {
  const prompts: Record<string, string> = {
    'phase.new.0': 'What would you like to begin?',
    'moon.capricorn.1': 'What did you carry today?',
  };
  const promptText = (id: string): string => prompts[id] ?? '';

  it('says so when there is nothing to export', () => {
    expect(exportText([], promptText)).toBe(
      `${GAME_NAME} journal: no pages yet. Written and kept on this device.\n`,
    );
  });

  it('writes one page as its date, its prompt and its text', () => {
    const out = exportText(
      [page(DEC_10_2026, 'A quiet day.\r\nTea helped.\n\n', { promptId: 'phase.new.0' })],
      promptText,
    );
    expect(out).toBe(
      [
        `${GAME_NAME} journal: 1 page. Written and kept on this device.`,
        '',
        EXPORT_RULE,
        '',
        'Thursday 10 December 2026',
        '',
        'What would you like to begin?',
        '',
        'A quiet day.',
        'Tea helped.',
        '',
      ].join('\n'),
    );
  });

  it('writes many pages oldest first, with a rule between them', () => {
    const pages = [
      page(DEC_10_2026 + 22, 'New year.', { promptId: 'moon.capricorn.1' }),
      page(DEC_10_2026, 'First.', { promptId: 'phase.new.0' }),
      page(DEC_10_2026 + 1, 'No prompt known.', { promptId: 'gone.x.9' }),
    ];
    const out = exportText(pages, promptText);
    const lines = out.split('\n');
    expect(lines[0]).toBe(
      `${GAME_NAME} journal: 3 pages, oldest first. Written and kept on this device.`,
    );
    expect(lines.filter((l) => l === EXPORT_RULE)).toHaveLength(3);
    expect(EXPORT_RULE).toMatch(/^-{20,}$/);
    const dates = lines.filter((l) => /^\w+day \d+ \w+ \d{4}$/.test(l));
    expect(dates).toEqual([
      'Thursday 10 December 2026',
      'Friday 11 December 2026',
      'Friday 1 January 2027',
    ]);
    expect(out).toContain('Friday 11 December 2026\n\nNo prompt known.\n');
    expect(out).toContain('What did you carry today?\n\nNew year.\n');
    expect(out.endsWith('New year.\n')).toBe(true);
    // The caller's array is left as it was.
    expect(pages[0]?.text).toBe('New year.');
  });
});

describe('the lines a screen may show', () => {
  it('are plain ASCII with no exclamation marks', () => {
    for (const line of Object.values(JOURNAL_ERRORS)) {
      expect(line).toMatch(/^[\x20-\x7e]+$/);
      expect(line).not.toContain('!');
    }
    expect(JOURNAL_ERRORS.write).toBe("This page couldn't be saved: the device's storage is full.");
  });
});
