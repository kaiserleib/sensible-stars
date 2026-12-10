import { describe, expect, it } from 'vitest';
import { createRng } from '../engine/rng';
import { VESPER_SETS } from './types';
import { pickLine, pickLineAvoiding, VESPER, VESPER_MIN } from './vesper';

const ALL = VESPER_SETS.flatMap((set) => VESPER[set].map((text) => ({ set, text })));

function opening(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9{}' ]/g, '')
    .split(/\s+/)
    .slice(0, 3)
    .join(' ');
}

describe('VESPER', () => {
  it('has at least the minimum in every set, and no stubs', () => {
    for (const set of VESPER_SETS) {
      expect(VESPER[set].length, set).toBeGreaterThanOrEqual(VESPER_MIN[set]);
    }
    for (const { set, text } of ALL) expect(text.startsWith('STUB'), `${set}: ${text}`).toBe(false);
  });

  it('never says the same line twice anywhere', () => {
    const seen = new Set<string>();
    for (const { text } of ALL) {
      const key = text.toLowerCase();
      expect(seen.has(key), text).toBe(false);
      seen.add(key);
    }
  });

  it('has no two lines in a set that open with the same three words', () => {
    for (const set of VESPER_SETS) {
      const seen = new Set<string>();
      for (const text of VESPER[set]) {
        const key = opening(text);
        expect(seen.has(key), `${set}: "${text}"`).toBe(false);
        seen.add(key);
      }
    }
  });

  it('keeps her habits: no "you will", and {name} only in aboutPerson', () => {
    for (const { set, text } of ALL) {
      expect(/\byou will\b|\byou'll\b/i.test(text), text).toBe(false);
      expect(text.includes('{name}'), text).toBe(set === 'aboutPerson');
      expect(/\{(?!name\})/.test(text), text).toBe(false);
    }
  });
});

describe('pickLine', () => {
  it('returns a line of the set, the same one for the same seed', () => {
    for (const set of VESPER_SETS) {
      const line = pickLine(set, createRng(7));
      expect(VESPER[set]).toContain(line);
      expect(pickLine(set, createRng(7))).toBe(line);
    }
  });

  it('reaches every line of a set', () => {
    const rng = createRng('reach');
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i++) seen.add(pickLine('right', rng));
    expect(seen.size).toBe(VESPER.right.length);
  });
});

describe('pickLineAvoiding', () => {
  it('never repeats the line before, in any set', () => {
    for (const set of VESPER_SETS) {
      const rng = createRng(`avoid ${set}`);
      let last: string | null = null;
      for (let i = 0; i < 500; i++) {
        const line = pickLineAvoiding(set, rng, last);
        expect(VESPER[set]).toContain(line);
        expect(line).not.toBe(last);
        last = line;
      }
    }
  });

  it('still reaches every other line', () => {
    const rng = createRng('others');
    const last = VESPER.unknownTime[0] as string;
    const seen = new Set<string>();
    for (let i = 0; i < 500; i++) seen.add(pickLineAvoiding('unknownTime', rng, last));
    expect(seen.size).toBe(VESPER.unknownTime.length - 1);
    expect(seen.has(last)).toBe(false);
  });

  it('picks freely with no last line, or one that is not in the set', () => {
    expect(pickLineAvoiding('greet', createRng(3))).toBe(pickLine('greet', createRng(3)));
    expect(pickLineAvoiding('greet', createRng(3), null)).toBe(pickLine('greet', createRng(3)));
    expect(pickLineAvoiding('greet', createRng(3), 'not hers')).toBe(
      pickLine('greet', createRng(3)),
    );
  });
});
