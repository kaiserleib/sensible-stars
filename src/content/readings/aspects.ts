// STUB (T16), except `noun` and `verb`, which are real. TODO(T16): write the phrases,
// the affirmations and the small things for natal aspects.
import { ASPECTS, BODIES } from '../../astro/types';
import { list, stub, table } from '../stub';
import type { AspectReadings } from '../types';

export const ASPECT_TEXT: AspectReadings = {
  // At most twelve characters each (`NATAL_PROBE` in limits.ts).
  noun: {
    sun: 'identity',
    moon: 'feelings',
    mercury: 'mind',
    venus: 'affection',
    mars: 'drive',
    jupiter: 'optimism',
    saturn: 'discipline',
    uranus: 'restlessness',
    neptune: 'imagination',
    pluto: 'intensity',
    asc: 'manner',
    mc: 'ambition',
    node: 'direction',
  },
  phrase: table(ASPECTS, (kind) => list(2, (i) => stub(kind, 'phrase', i + 1))),
  verb: {
    conjunction: 'is conjunct',
    sextile: 'sextiles',
    square: 'squares',
    trine: 'trines',
    opposition: 'opposes',
  },
  affirmation: table(ASPECTS, (kind) => list(4, (i) => stub(kind, 'affirmation', i + 1))),
  smallThing: table(BODIES, (body) => ({
    easy: stub(body, 'easy aspect small thing'),
    hard: stub(body, 'hard aspect small thing'),
  })),
};
