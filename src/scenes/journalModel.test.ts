import { describe, expect, it } from 'vitest';
import { skyAt } from '../astro';
import { JOURNAL } from '../content/timing';
import { dayNumber, noonMs } from '../meta/day';
import type { JournalPage, Weather } from '../meta/journal';
import {
  EDIT_LABEL,
  EMPTY_LINE,
  HEAVY_LINE,
  journalView,
  LINE_CHARS,
  listRows,
  phaseOf,
  shortDate,
  strip,
  STRIP_COLS,
  tonightRow,
  UNWRITTEN_LINE,
  WRITE_LABEL,
} from './journalModel';

const DEC_10 = dayNumber(new Date(2026, 11, 10, 9));
/** A made-up Moon, so these tests don't lean on the real one. */
const phase = (day: number): number => ((day % 8) + 8) % 8;

function page(day: number, text: string, weather: Weather | null = null): JournalPage {
  return { day, weather, promptId: '', text, updated: 1 };
}

describe('dates', () => {
  it('reads "Thu 10 Dec"', () => {
    expect(shortDate(DEC_10)).toBe('Thu 10 Dec');
    expect(shortDate(DEC_10 - 9)).toBe('Tue 1 Dec');
    expect(shortDate(DEC_10 + 22)).toBe('Fri 1 Jan');
  });

  it('adds the year only to another year', () => {
    expect(shortDate(DEC_10, DEC_10)).toBe('Thu 10 Dec');
    expect(shortDate(DEC_10 - 400, DEC_10)).toBe('Wed 5 Nov 2025');
  });
});

describe("tonight's row", () => {
  it('offers WRITE when there is no page', () => {
    expect(tonightRow(null)).toEqual({ written: false, line: UNWRITTEN_LINE, action: WRITE_LABEL });
  });

  it('shows the first line and EDIT once written', () => {
    const row = tonightRow(page(DEC_10, '\n  A good day.\nMore.'));
    expect(row).toEqual({ written: true, line: 'A good day.', action: EDIT_LABEL });
  });

  it('cuts a long first line', () => {
    const row = tonightRow(page(DEC_10, 'word '.repeat(30)), 20);
    expect(row.line.length).toBeLessThanOrEqual(20);
    expect(row.line.endsWith('...')).toBe(true);
  });
});

describe('the strip', () => {
  it('is 28 nights, oldest first, ending tonight', () => {
    const s = strip(DEC_10, [], phase);
    expect(s).toHaveLength(JOURNAL.stripNights);
    expect(s.length % STRIP_COLS).toBe(0);
    expect(s[0]?.day).toBe(DEC_10 - 27);
    expect(s[27]?.day).toBe(DEC_10);
    expect(s.filter((n) => n.tonight).map((n) => n.day)).toEqual([DEC_10]);
    expect(s.every((n) => !n.hasPage && n.weather === null)).toBe(true);
    expect(s.map((n) => n.phase)).toEqual(s.map((n) => phase(n.day)));
  });

  it('marks the nights with a page, with their weather', () => {
    const s = strip(
      DEC_10,
      [page(DEC_10, 'a', 4), page(DEC_10 - 27, 'b'), page(DEC_10 - 3, 'c', 0)],
      phase,
    );
    expect(s.filter((n) => n.hasPage).map((n) => [n.day, n.weather])).toEqual([
      [DEC_10 - 27, null],
      [DEC_10 - 3, 0],
      [DEC_10, 4],
    ]);
  });

  it('leaves out pages older than four weeks, and any from the future', () => {
    const s = strip(DEC_10, [page(DEC_10 - 28, 'old'), page(DEC_10 + 1, 'new')], phase);
    expect(s.some((n) => n.hasPage)).toBe(false);
  });

  it("takes each night's phase from the sky at noon, once", () => {
    expect(phaseOf(DEC_10)).toBe(skyAt(noonMs(DEC_10)).phase);
    const s = strip(DEC_10, []);
    expect(s.map((n) => n.phase)).toEqual(s.map((n) => skyAt(noonMs(n.day)).phase));
    // A month of nights passes through every phase, in order.
    expect(new Set(s.map((n) => n.phase)).size).toBe(8);
    for (let i = 1; i < s.length; i++) {
      const step = ((s[i]?.phase ?? 0) - (s[i - 1]?.phase ?? 0) + 8) % 8;
      expect(step).toBeLessThanOrEqual(1);
    }
  });
});

describe('the list', () => {
  it('is newest first, with date, phase, weather and first line', () => {
    const rows = listRows(
      [page(DEC_10 - 40, 'Old.', 1), page(DEC_10, 'New.\nSecond.', 3), page(DEC_10 - 2, 'Mid.')],
      DEC_10,
      phase,
    );
    expect(rows).toEqual([
      { day: DEC_10, date: 'Thu 10 Dec', phase: phase(DEC_10), weather: 3, line: 'New.' },
      { day: DEC_10 - 2, date: 'Tue 8 Dec', phase: phase(DEC_10 - 2), weather: null, line: 'Mid.' },
      { day: DEC_10 - 40, date: 'Sat 31 Oct', phase: phase(DEC_10 - 40), weather: 1, line: 'Old.' },
    ]);
  });

  it('cuts each first line to fit a row', () => {
    const [row] = listRows([page(DEC_10, 'word '.repeat(40))], DEC_10, phase);
    expect(row?.line.length).toBeLessThanOrEqual(LINE_CHARS);
  });

  it('does not change the pages it was given', () => {
    const pages = [page(1, 'a'), page(3, 'c'), page(2, 'b')];
    listRows(pages, DEC_10, phase);
    expect(pages.map((p) => p.day)).toEqual([1, 3, 2]);
  });
});

describe('the whole screen', () => {
  it('is empty with no pages: Vesper, one line and WRITE', () => {
    const v = journalView([], DEC_10, phase);
    expect(v.empty).toBe(true);
    expect(v.rows).toEqual([]);
    expect(v.tonight.action).toBe(WRITE_LABEL);
    expect(v.strip).toHaveLength(28);
    expect(EMPTY_LINE).not.toBe('');
  });

  it('offers WRITE while tonight has no page, though other nights do', () => {
    const v = journalView([page(DEC_10 - 1, 'Yesterday.')], DEC_10, phase);
    expect(v.empty).toBe(false);
    expect(v.tonight.written).toBe(false);
    expect(v.rows).toHaveLength(1);
  });

  it("shows tonight's page in the row, the strip and the list", () => {
    const v = journalView([page(DEC_10, 'Tonight.', 2)], DEC_10, phase);
    expect(v.tonight).toMatchObject({ written: true, line: 'Tonight.' });
    expect(v.strip[27]).toMatchObject({ tonight: true, hasPage: true, weather: 2 });
    expect(v.rows[0]?.day).toBe(DEC_10);
  });

  it('points at About in plain words', () => {
    expect(HEAVY_LINE).toBe('If tonight is heavy, About has places to turn.');
  });
});
