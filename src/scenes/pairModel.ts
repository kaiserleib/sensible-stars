// What "The two of you" lists and reads out, with no drawing: PairScene lays these out.
import { synastry } from '../astro';
import { SYNASTRY_BODIES, type BodyId, type SynAspect, type Tone } from '../astro/types';
import { BODY_FACTS } from '../content/zodiac';
import { aspectLine, readSynastry, type Reading } from '../lore';
import type { PersonChart } from '../sim/types';

export interface PairRow {
  /** `a` is the player's body, `b` the other person's. */
  aspect: SynAspect;
  /** `aspect.<a>-<b>`. */
  id: string;
  /** "Your Mars squares Sol's Moon". */
  text: string;
  /** Degrees from exact, to one decimal: "2.1". */
  orb: string;
  tone: Tone;
  /** One to three: how much the aspect weighs among the pair's. */
  dots: number;
}

/** Rule 4, in Vesper's words. Always under the list. */
export const STYLE_LINE = 'A chart explains a style. It never excuses a behaviour.';

/** A weight at or above these earns two dots, then three (weights run 0..1). */
export const DOT_STEPS = [0.4, 0.7] as const;

export function pairHeading(other: PersonChart): string {
  return `YOU AND ${other.name.toUpperCase()}`;
}

export function weightDots(weight: number): number {
  return weight >= DOT_STEPS[1] ? 3 : weight >= DOT_STEPS[0] ? 2 : 1;
}

/** The aspects between the two, heaviest first, at most five: `a` is `you`'s body. */
export function pairAspects(you: PersonChart, other: PersonChart): SynAspect[] {
  return you.id === other.id ? [] : synastry(you.chart, other.chart);
}

export function pairRows(you: PersonChart, other: PersonChart): PairRow[] {
  const names = ['Your', `${other.name}'s`] as const;
  return pairAspects(you, other).map((aspect) => {
    const line = aspectLine(aspect, names);
    // The orb goes in its own column.
    const cut = line.lastIndexOf(' (');
    return {
      aspect,
      id: `aspect.${aspect.a}-${aspect.b}`,
      text: cut > 0 ? line.slice(0, cut) : line,
      orb: aspect.orb.toFixed(1),
      tone: aspect.tone,
      dots: weightDots(aspect.weight),
    };
  });
}

/** The aspect's three-part card; null when the tables have nothing for the pair of bodies. */
export function readingFor(
  you: PersonChart,
  other: PersonChart,
  aspect: SynAspect,
): Reading | null {
  const reading = readSynastry(you, other, aspect);
  return reading.title.length > 0 ? reading : null;
}

/**
 * The row a tapped glyph stands for: the heaviest aspect that body is part of, or -1.
 * `of` says whose glyph it was: `chart` is the player's ring, `other` the outer one.
 */
export function rowForBody(rows: readonly PairRow[], body: BodyId, of: 'chart' | 'other'): number {
  return rows.findIndex((r) => (of === 'chart' ? r.aspect.a : r.aspect.b) === body);
}

function bodyWord(b: BodyId): string {
  return b === 'asc' ? 'rising sign' : BODY_FACTS[b].name;
}

function wordList(words: readonly string[]): string {
  if (words.length < 2) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

/** The bodies synastry can't use without this person's birth time. */
export function leftOut(p: PersonChart): BodyId[] {
  if (p.chart.timeKnown) return [];
  return SYNASTRY_BODIES.filter((b) => !p.chart.placements[b].known);
}

/**
 * One line saying which aspects a missing birth time leaves out; empty when both charts
 * have a time.
 */
export function missingTimeLine(you: PersonChart, other: PersonChart): string {
  const mine = leftOut(you);
  const theirs = leftOut(other);
  const yours = `your ${wordList(mine.map(bodyWord))}`;
  const their = `${other.name}'s ${wordList(theirs.map(bodyWord))}`;
  if (mine.length > 0 && theirs.length > 0) {
    return `Neither chart has a birth time, so aspects to ${yours} and ${their} are left out.`;
  }
  if (mine.length > 0) {
    return `Your chart has no birth time, so aspects to ${yours} are left out.`;
  }
  if (theirs.length > 0) {
    return `${other.name}'s chart has no birth time, so aspects to ${their} are left out.`;
  }
  return '';
}
