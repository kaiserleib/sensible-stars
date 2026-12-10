import { describe, expect, it } from 'vitest';
import { REST } from '../notes';
import { compileSong } from '../song';
import { SONG_IDS, SONGS } from './index';
import { score, ticks } from './score';

// docs/design.md → Audio, and tickets/T09-music.md.
const DESIGN = {
  theme: { bpm: 68, stepsPerBar: 16, minBars: 16, maxBars: 32 },
  reading: { bpm: 64, stepsPerBar: 16, minBars: 24, maxBars: 64 },
  nightcap: { bpm: 60, stepsPerBar: 12, minBars: 16, maxBars: 24 },
};
const IDS = Object.keys(DESIGN) as (keyof typeof DESIGN)[];
const CHANNELS = ['p1', 'p2', 'tri', 'noise'] as const;
const MELODIC = ['p1', 'p2', 'tri'] as const;
/** The scaffold theme's lead level, which every lead here sits at least 6 dB under. */
const SCAFFOLD_LEAD = 0.16;

describe('the three songs', () => {
  it('are registered under the design ids', () => {
    expect([...SONG_IDS].sort()).toEqual([...IDS].sort());
    for (const id of IDS) expect(SONGS[id]?.id).toBe(id);
  });

  it.each(IDS)('%s has its tempo and length, and loops from the top', (id) => {
    const s = compileSong(SONGS[id]!);
    const d = DESIGN[id];
    expect(s.def.bpm).toBe(d.bpm);
    expect(s.def.stepsPerBeat).toBe(4);
    expect(s.loop).toBe(0);
    const bars = s.totalSteps / d.stepsPerBar;
    expect(Number.isInteger(bars)).toBe(true);
    expect(bars).toBeGreaterThanOrEqual(d.minBars);
    expect(bars).toBeLessThanOrEqual(d.maxBars);
    expect(s.loopSeconds).toBeGreaterThanOrEqual(45);
  });

  // Equal totals are not enough: a short bar and a long one cancel out, and everything
  // between them is off the beat.
  it.each(IDS)('%s writes every channel in whole bars, and every note parses', (id) => {
    for (const [name, p] of Object.entries(SONGS[id]!.patterns)) {
      for (const ch of CHANNELS) {
        const src = p[ch];
        if (src === undefined) continue;
        for (const bar of src.split('|')) {
          expect(bar.trim().split(/\s+/).length, `${id}/${name}/${ch}`).toBe(
            DESIGN[id].stepsPerBar,
          );
        }
      }
    }
    expect(() => compileSong(SONGS[id]!)).not.toThrow();
  });

  it.each(IDS)('%s uses every pattern, with all three voices in each', (id) => {
    const def = SONGS[id]!;
    expect([...new Set(def.order)].sort()).toEqual(Object.keys(def.patterns).sort());
    for (const p of Object.values(def.patterns)) {
      for (const ch of MELODIC) expect(p[ch]).toBeDefined();
    }
  });

  it.each(IDS)('%s holds nothing across a pattern seam or the loop point', (id) => {
    // The sequencer drops a tie on a pattern's first step.
    for (const [name, p] of Object.entries(SONGS[id]!.patterns)) {
      for (const ch of MELODIC) {
        expect(p[ch]!.trim().startsWith('-'), `${id}/${name}/${ch}`).toBe(false);
      }
    }
    // Every voice has let go by the end, so the first bar comes in on silence.
    const s = compileSong(SONGS[id]!);
    const last = s.entries[s.entries.length - 1]!.pattern;
    for (const ch of MELODIC) expect(last[ch]!.notes.length).toBe(last.steps);
    for (const ch of MELODIC) {
      const t = last[ch]!;
      let end = 0;
      t.lengths.forEach((len, i) => {
        if (len > 0) end = i + len;
      });
      expect(end, `${id}/${ch}`).toBeLessThan(last.steps);
    }
  });

  it.each(IDS)('%s is quiet: a thin lead well under the scaffold, a pad under that', (id) => {
    const def = SONGS[id]!;
    expect(def.p1.vol).toBeLessThanOrEqual(SCAFFOLD_LEAD / 2);
    expect(def.p1.duty).toBe(0.125);
    expect(def.p2.vol).toBeLessThan(def.p1.vol);
    expect(def.drums).toBeLessThanOrEqual(0.1);
  });

  it.each(IDS)('%s is slow: no note shorter than an eighth', (id) => {
    const s = compileSong(SONGS[id]!);
    for (const e of s.entries) {
      for (const ch of MELODIC) {
        for (const len of e.pattern[ch]!.lengths)
          if (len > 0) expect(len).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it.each(IDS)('%s ends on its home note in the bass', (id) => {
    const s = compileSong(SONGS[id]!);
    const home = { theme: 2, reading: 6, nightcap: 7 }[id]; // D; F# (v of B minor); G
    const tri = s.entries[s.entries.length - 1]!.pattern.tri!;
    const sounded = Array.from(tri.notes).filter((n) => n !== REST);
    expect(sounded[sounded.length - 1]! % 12).toBe(home);
  });
});

describe('theme', () => {
  it('has no drums but a tick on beat one', () => {
    const s = compileSong(SONGS.theme!);
    for (const e of s.entries) {
      e.pattern.noise!.forEach((h, i) => {
        if (i % 16 === 0) expect(h).not.toBe(REST);
        else expect(h).toBe(REST);
      });
    }
  });
});

describe('reading', () => {
  const s = compileSong(SONGS.reading!);

  it('has an empty noise channel', () => {
    for (const p of Object.values(SONGS.reading!.patterns)) expect(p.noise).toBeUndefined();
    for (const e of s.entries) expect(e.pattern.noise).toBeNull();
    expect(s.def.drums).toBe(0);
  });

  it('is sparser than the theme: fewer lead notes a bar, and silence in every phrase', () => {
    const perBar = (id: string): number => {
      const c = compileSong(SONGS[id]!);
      let notes = 0;
      for (const e of c.entries) for (const len of e.pattern.p1!.lengths) if (len > 0) notes++;
      return notes / (c.totalSteps / 16);
    };
    expect(perBar('reading')).toBeLessThanOrEqual(perBar('theme') / 2);
    for (const e of s.entries) {
      let sounding = 0;
      e.pattern.p1!.lengths.forEach((len) => (sounding += len));
      expect(sounding / e.pattern.steps).toBeLessThanOrEqual(0.75);
    }
  });
});

describe('nightcap', () => {
  it('is in three: the bass moves once a bar, on beat one', () => {
    const s = compileSong(SONGS.nightcap!);
    for (const e of s.entries) {
      expect(e.pattern.noise).toBeNull();
      e.pattern.tri!.notes.forEach((n, i) => {
        if (i % 12 === 0) expect(n).not.toBe(REST);
        else expect(n).toBe(REST);
      });
    }
  });
});

describe('score', () => {
  it('writes lengths as holds and rests, and keeps bar lines', () => {
    expect(score(2, 'C4*2 . | D4 .*2')).toBe('C4 - - - . . | D4 - . . . .');
    expect(() => score(2, 'C4*x')).toThrow(/score/);
  });

  it('ticks once a bar', () => {
    expect(ticks(2, 4)).toBe('h . . . | h . . .');
  });
});
