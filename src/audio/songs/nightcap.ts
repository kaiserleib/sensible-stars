import type { SongDef } from '../song';
import { score } from './score';

// Results and Tonight's Sky: a lullaby in G major, 3/4 at 60 bpm, rocking long-short
// and coming to rest on the tonic. 24 bars (one loop is 72 s), written in eighth notes,
// six to the bar; four bars are 48 steps, so patterns still end on the sequencer's
// 16-step grid:
//   A   G  Em C  D    the rocking figure
//   B   G  Em Am D    the same, climbing
//   C   C  G/B Am D   a middle part, stepping down in the bass
//   A2  G  Em C  D    the figure filled in
//   B   (as before)
//   E   C  D  G  G    the close: two bars on the home note
const EIGHTH = 2;
const m = (src: string): string => score(EIGHTH, src);

export const nightcap: SongDef = {
  id: 'nightcap',
  bpm: 60,
  stepsPerBeat: 4,
  p1: { vol: 0.06, duty: 0.125, attack: 0.004, decay: 0.4, sustain: 0.25, release: 0.3 },
  p2: { vol: 0.026, duty: 0.5, attack: 0.35, decay: 0.4, sustain: 0.8, release: 0.5 },
  tri: { vol: 0.12, attack: 0.08, decay: 0.4, sustain: 0.75, release: 0.4 },
  drums: 0,
  patterns: {
    A: {
      p1: m('B4*4 D5*2 | G5*4 E5*2 | E5*4 C5*2 | D5*6'),
      p2: m('D4*6 | E4*6 | E4*6 | F#4*6'),
      tri: m('G2*6 | E2*6 | C3*6 | D3*6'),
    },
    B: {
      p1: m('D5*4 G5*2 | B5*4 G5*2 | A5*2 E5*2 C5*2 | A4*4 .*2'),
      p2: m('D4*6 | E4*6 | C4*6 | D4*6'),
      tri: m('G2*6 | E2*6 | A2*6 | D3*6'),
    },
    C: {
      p1: m('E5*2 G5*2 C6*2 | B5*4 D5*2 | C5*4 E5*2 | F#5*4 .*2'),
      p2: m('E4*6 | D4*6 | C4*6 | D4*6'),
      tri: m('C3*6 | B2*6 | A2*6 | D3*6'),
    },
    A2: {
      p1: m('B4*2 D5*2 G5*2 | B5*4 E5*2 | G5*4 E5*2 | D5*4 .*2'),
      p2: m('D4*6 | E4*6 | E4*6 | F#4*6'),
      tri: m('G2*6 | E2*6 | C3*6 | D3*6'),
    },
    E: {
      p1: m('E5*4 G5*2 | F#5*4 A5*2 | G5*6 | G4*4 .*2'),
      p2: m('E4*6 | F#4*6 | D4*6 | B3*4 .*2'),
      tri: m('C3*6 | D3*6 | G2*6 | G2*4 .*2'),
    },
  },
  order: ['A', 'B', 'C', 'A2', 'B', 'E'],
  loop: 0,
};
