import { describe, expect, it } from 'vitest';
import { SIGNS } from '../src/astro/types';
import { JOURNAL_TEXT, PHASE_GROUPS, SIGN_FACTS, WEATHER_COUNT } from '../src/content';
import { check, each, isStub, type TextEntry } from './contentRules';

const T = JOURNAL_TEXT;

const promptEntries: TextEntry[] = [
  ...PHASE_GROUPS.flatMap((g) => each(`JOURNAL_TEXT.phase.${g}`, T.phase[g], 'journalPrompt')),
  ...SIGNS.flatMap((s) => each(`JOURNAL_TEXT.moon.${s}`, T.moon[s], 'journalPrompt')),
];

const lineEntries: TextEntry[] = [
  ...each('JOURNAL_TEXT.weather', T.weather, 'vesper'),
  ...each('JOURNAL_TEXT.weatherLine', T.weatherLine, 'vesper'),
  ...each('JOURNAL_TEXT.breath', T.breath, 'vesper'),
  { path: 'JOURNAL_TEXT.skipLine', text: T.skipLine, limit: 'vesper' },
  ...each('JOURNAL_TEXT.vesper.start', T.vesper.start, 'vesper'),
  ...each('JOURNAL_TEXT.vesper.done', T.vesper.done, 'vesper'),
  ...each('JOURNAL_TEXT.vesper.notTonight', T.vesper.notTonight, 'vesper'),
  ...each('JOURNAL_TEXT.vesper.empty', T.vesper.empty, 'vesper'),
];

const all = [...promptEntries, ...lineEntries];

/** Lower case, letters and spaces only: two strings that differ only in punctuation match. */
function plain(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

describe('the journal text', () => {
  it('passes the content rules, with nothing left as a STUB', () => {
    expect(check(all, false)).toEqual([]);
    expect(all.filter((e) => isStub(e.text))).toEqual([]);
  });

  it('has 84 prompts: twelve for each phase group, three for each Moon sign', () => {
    for (const g of PHASE_GROUPS) expect(T.phase[g], g).toHaveLength(12);
    for (const s of SIGNS) expect(T.moon[s], s).toHaveLength(3);
    expect(promptEntries).toHaveLength(84);
  });

  it('has five kinds of weather, the breathing lines and 6/6/4/2 lines for Vesper', () => {
    expect(T.weather).toEqual(['Clear', 'Breezy', 'Cloudy', 'Rain', 'Storm']);
    expect(T.weatherLine).toHaveLength(WEATHER_COUNT);
    expect(T.breath).toHaveLength(3);
    expect(T.skipLine.length).toBeGreaterThan(0);
    expect(T.vesper.start).toHaveLength(6);
    expect(T.vesper.done).toHaveLength(6);
    expect(T.vesper.notTonight).toHaveLength(4);
    expect(T.vesper.empty).toHaveLength(2);
  });

  it('repeats no string', () => {
    const seen = new Set(all.map((e) => plain(e.text)));
    expect(seen.size).toBe(all.length);
  });

  it('repeats no question, once the Moon sign that opens a prompt is taken off', () => {
    const questions = promptEntries.map((e) =>
      plain(e.text.replace(/^Your Moon is in \w+\. /, '')),
    );
    expect(new Set(questions).size).toBe(questions.length);
  });

  it('opens every natal Moon prompt by naming its sign', () => {
    for (const s of SIGNS) {
      for (const text of T.moon[s]) {
        expect(text.startsWith(`Your Moon is in ${SIGN_FACTS[s].name}. `), text).toBe(true);
      }
    }
  });

  it('asks one question in each prompt, of "you", and ends on it', () => {
    for (const e of promptEntries) {
      expect(e.text.split('?').length - 1, e.path).toBe(1);
      expect(e.text.endsWith('?'), e.path).toBe(true);
      expect(/\byou(r|rs|rself)?\b/i.test(e.text), e.path).toBe(true);
    }
  });

  it('never asks "why"', () => {
    for (const e of promptEntries) expect(/\bwhy\b/i.test(e.text), e.path).toBe(false);
  });

  it('presumes nothing about the day and names no one to blame', () => {
    const loaded =
      /\b(worst|bad day|awful|terrible|fault|blame|wrong with|hurt you|let you down)\b/i;
    for (const e of promptEntries) expect(loaded.test(e.text), e.path).toBe(false);
  });
});
