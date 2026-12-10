// The scheduler (docs/design.md → "Spaced repetition"). Pure functions over a `Memory`:
// what a teach card and an answer do to an item, which item to draw next, and the queue
// that brings a miss back a few cards later. The director is the only caller that writes.
import { SRS } from '../../content/srs';
import type { Rng } from '../../engine/rng';
import type { ItemMem, ItemMove, Memory } from '../../sim/types';

/** What is remembered of an item: a copy. A missing item reads as new and is not added. */
export function memOf(m: Memory, item: string): ItemMem {
  const mem = m[item];
  return mem ? { ...mem } : { s: 0, due: 0, seen: 0, wrong: 0 };
}

export function isNew(m: Memory, item: string): boolean {
  return (m[item]?.s ?? 0) === 0;
}

/**
 * The item was shown on a teach card: new becomes seen, due today. Null (and no change)
 * when it was already seen.
 */
export function applyTeach(m: Memory, item: string, today: number): ItemMove | null {
  const mem = memOf(m, item);
  if (mem.s > 0) return null;
  mem.s = 1;
  mem.due = today;
  m[item] = mem;
  return { item, from: 0, to: 1 };
}

export function applyGrade(m: Memory, item: string, right: boolean, today: number): ItemMove {
  const mem = memOf(m, item);
  const from = mem.s;
  mem.seen++;
  if (right) {
    mem.s = Math.min(SRS.maxStrength, mem.s + 1);
    mem.due = today + (SRS.intervalDays[mem.s] ?? 0);
  } else {
    mem.s = 1;
    mem.due = today;
    mem.wrong++;
  }
  m[item] = mem;
  return { item, from, to: mem.s };
}

/** Seen before and due today or earlier. A new item is never "due". */
export function isDue(m: Memory, item: string, today: number): boolean {
  const mem = m[item];
  return mem !== undefined && mem.s > 0 && mem.due <= today;
}

export function dueItems(m: Memory, items: readonly string[], today: number): string[] {
  return items.filter((it) => isDue(m, it, today));
}

/** What has been asked so far in this reading. */
export interface Asked {
  /** Item → times asked. */
  counts: Map<string, number>;
  /** Items answered right at least once. */
  right: Set<string>;
}

export function createAsked(): Asked {
  return { counts: new Map(), right: new Set() };
}

export function noteAsked(a: Asked, item: string, right: boolean): void {
  a.counts.set(item, (a.counts.get(item) ?? 0) + 1);
  if (right) a.right.add(item);
}

export interface DrawOptions {
  /** Silent help is on: favour items the player knows. */
  help?: boolean;
  /** The item just asked: never drawn again at once, unless it is the only one. */
  exclude?: string;
}

/** The strength a teach card or a miss leaves an item at (STRENGTH_NAMES: 'SEEN'). */
const SEEN = 1;

/**
 * How heavily one item weighs in a draw. New; just taught or just missed and not yet
 * answered right in this reading; due; not due. Then the repeat and help multipliers.
 */
export function weightOf(
  m: Memory,
  item: string,
  asked: Asked,
  today: number,
  help = false,
): number {
  const mem = m[item];
  const s = mem?.s ?? 0;
  let w: number;
  if (s === 0) w = SRS.weightNew;
  else if (s === SEEN && !asked.right.has(item)) w = SRS.weightSeen;
  else w = (mem?.due ?? 0) <= today ? SRS.weightDue : SRS.weightNotDue;
  if ((asked.counts.get(item) ?? 0) > 0) w *= SRS.repeatFactor;
  if (help && s >= SRS.helpMinStrength) w *= SRS.helpFactor;
  return w;
}

/**
 * The next item to ask from `pool`: one weighted draw, or null if the pool is empty.
 * Uses exactly one rng value whenever the pool is not empty, so a reading replays from
 * its seed whatever the pool held.
 */
export function drawItem(
  m: Memory,
  pool: readonly string[],
  asked: Asked,
  today: number,
  rng: Rng,
  opts: DrawOptions = {},
): string | null {
  if (pool.length === 0) return null;
  const help = opts.help === true;
  // The item just asked sits out, unless nothing else is left.
  const exclude = pool.some((it) => it !== opts.exclude) ? opts.exclude : undefined;
  const weights = pool.map((it) => (it === exclude ? 0 : weightOf(m, it, asked, today, help)));
  let r = rng.next() * weights.reduce((sum, w) => sum + w, 0);
  let last: string | null = null;
  for (let i = 0; i < pool.length; i++) {
    const w = weights[i]!;
    if (w <= 0) continue;
    last = pool[i]!;
    r -= w;
    if (r < 0) return last;
  }
  // Float drift left a sliver past the end.
  return last;
}

/** Missed items waiting to come back later in the same reading. */
export interface RequeueQueue {
  entries: { item: string; at: number }[];
}

export function createQueue(): RequeueQueue {
  return { entries: [] };
}

export function clearQueue(q: RequeueQueue): void {
  q.entries.length = 0;
}

/**
 * `card`: how many cards have been shown so far. The item comes back `requeueMin` to
 * `requeueMax` cards later. An item already queued keeps its slot, and no rng value is spent.
 */
export function requeue(q: RequeueQueue, item: string, card: number, rng: Rng): void {
  if (q.entries.some((e) => e.item === item)) return;
  q.entries.push({ item, at: card + rng.int(SRS.requeueMin, SRS.requeueMax) });
}

/** Removes and returns the longest-queued item that has come due, or null. */
export function dueRequeue(q: RequeueQueue, card: number): string | null {
  const i = q.entries.findIndex((e) => e.at <= card);
  return i < 0 ? null : (q.entries.splice(i, 1)[0]?.item ?? null);
}

/** How many of `items` sit at each strength, 0..5. */
export function histogram(m: Memory, items: readonly string[]): number[] {
  const out = new Array<number>(SRS.maxStrength + 1).fill(0);
  for (const it of items) {
    const s = Math.min(SRS.maxStrength, Math.max(0, Math.floor(m[it]?.s ?? 0)));
    out[s]!++;
  }
  return out;
}

export function averageStrength(m: Memory, items: readonly string[]): number {
  if (items.length === 0) return 0;
  let sum = 0;
  for (const it of items) sum += memOf(m, it).s;
  return sum / items.length;
}
