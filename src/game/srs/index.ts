// STUB (T04): the scheduler. Pure functions over a `Memory`; the director is the only
// caller that writes. `memOf`, `applyTeach` and `applyGrade` follow docs/design.md →
// "Spaced repetition"; `drawItem` is uniform (T04 adds the weights and silent help).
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

/**
 * The next item to ask from `pool`, or null if it is empty. STUB: uniform over the pool
 * (minus `exclude`), ignoring memory, `asked`, the day and `help`.
 */
export function drawItem(
  _m: Memory,
  pool: readonly string[],
  _asked: Asked,
  _today: number,
  rng: Rng,
  opts: DrawOptions = {},
): string | null {
  if (pool.length === 0) return null;
  const rest = pool.filter((it) => it !== opts.exclude);
  return rng.pick(rest.length > 0 ? rest : pool);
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

/** `card`: how many cards have been shown so far. The item comes back 3 to 6 cards later. */
export function requeue(q: RequeueQueue, item: string, card: number, rng: Rng): void {
  if (q.entries.some((e) => e.item === item)) return;
  q.entries.push({ item, at: card + rng.int(SRS.requeueMin, SRS.requeueMax) });
}

/** Removes and returns the first requeued item that has come due, or null. */
export function dueRequeue(q: RequeueQueue, card: number): string | null {
  const i = q.entries.findIndex((e) => e.at <= card);
  return i < 0 ? null : (q.entries.splice(i, 1)[0]?.item ?? null);
}

/** How many of `items` sit at each strength, 0..5. */
export function histogram(m: Memory, items: readonly string[]): number[] {
  const out = new Array<number>(SRS.maxStrength + 1).fill(0);
  for (const it of items) out[memOf(m, it).s]!++;
  return out;
}

export function averageStrength(m: Memory, items: readonly string[]): number {
  if (items.length === 0) return 0;
  let sum = 0;
  for (const it of items) sum += memOf(m, it).s;
  return sum / items.length;
}
