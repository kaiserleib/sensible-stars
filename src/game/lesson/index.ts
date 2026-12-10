// The director. Owns `world.lesson`, `world.memory`, `world.run` and `world.phase`: picks
// each card (a teach card, a miss coming back, an item from a group just taught, a draw
// from the pool or the review pool), applies every answer to memory, hands out XP and
// misses, chooses Vesper's words, and ends the reading. It never touches `world.card`:
// the card module does, and the director listens.
import { SRS } from '../../content/srs';
import { LESSON, TIMING, TONIGHT } from '../../content/timing';
import type { VesperSet } from '../../content/types';
import { pickLineAvoiding } from '../../content/vesper';
import { XP, xpForRight } from '../../content/xp';
import type { GameEvents, VesperMood } from '../../engine/events';
import { fill } from '../../gfx/wrap';
import type { Bonus, Card, ItemMove, LessonSummary } from '../../sim/types';
import { createLesson, type System, type World } from '../../sim/world';
import { showCard } from '../card';
import type { GameModule } from '../module';
import { groupItems, groupOf, makeAsk, makeTeach } from '../quiz';
import {
  applyGrade,
  applyTeach,
  createAsked,
  createQueue,
  drawItem,
  dueItems,
  isNew,
  noteAsked,
  requeue,
  type Asked,
  type RequeueQueue,
} from '../srs';

/** Where XP popups rise from: the middle of the options (docs/art-direction.md → "Reading layout"). */
export const POPUP_X = 120;
export const POPUP_Y = 300;
/** A right answer draws a word from Vesper about this often (the first of a reading always does). */
export const PRAISE_CHANCE = 1 / 3;
/** From this many right answers in a row her word comes from `rightStreak`. */
export const STREAK_AT = 4;
/** `?t=` never plays more questions than this, however large the number. */
export const SKIP_MAX = 500;

// Sixty ticks of 1/60 s do not sum to exactly 1: a pause ends on the tick it names.
const EPS = 1e-9;

interface Director {
  /** The `?t=` jump is playing: everything happens, nothing is emitted. */
  quiet: boolean;
  /** Seconds since the last card went; the next comes at `TIMING.gap`. */
  gap: number;
  /** Seconds until `runOver`, or -1 while the reading is going. */
  ending: number;
  /** The reading ran to its own end, so its bonuses are owed. */
  finished: boolean;
  asked: Asked;
  queue: RequeueQueue;
  /** Cards picked so far, skipped ones included: the clock a miss comes back on. */
  clock: number;
  /** The item of the last question, so it is not asked twice running. */
  last: string | undefined;
  /** What questions are drawn from. Tonight's shrinks as items are cleared. */
  pool: string[];
  /** Due items of earlier units that a question may come from instead. */
  review: string[];
  /** The spec's pool as it was given. */
  own: ReadonlySet<string>;
  /** Answers that end the reading; 0 for none. */
  cap: number;
  /** The `total` of `lessonProgress`. */
  total: number;
  /** Teach groups shown (or found to have no card) in this reading. */
  taught: Set<string>;
  /** Items a teach card of this reading introduced that have not been asked yet. */
  fresh: string[];
  /** The item whose teach card is on show: it is asked next. */
  forced: string | null;
  /** Items with no question to ask: never drawn again in this reading. */
  dead: Set<string>;
  /** The line she said last from each set. */
  lines: Map<VesperSet, string>;
  praised: boolean;
  /** The name `{name}` stands for in her lines: the branch's person, else the player. */
  name: string;
  bonuses: Bonus[];
}

const directors = new WeakMap<World, Director>();

function newDirector(): Director {
  return {
    quiet: false,
    gap: TIMING.gap,
    ending: -1,
    finished: false,
    asked: createAsked(),
    queue: createQueue(),
    clock: 0,
    last: undefined,
    pool: [],
    review: [],
    own: new Set(),
    cap: 0,
    total: 0,
    taught: new Set(),
    fresh: [],
    forced: null,
    dead: new Set(),
    lines: new Map(),
    praised: false,
    name: '',
    bonuses: [],
  };
}

function drop(list: string[], item: string): void {
  const i = list.indexOf(item);
  if (i >= 0) list.splice(i, 1);
}

/**
 * Vesper says a line of `set`, never the one she said from it last. The line is drawn
 * even during the `?t=` jump, so a skipped reading spends the rng as a played one would.
 */
function say(w: World, d: Director, set: VesperSet, mood: VesperMood): string {
  const line = pickLineAvoiding(set, w.rng, d.lines.get(set));
  d.lines.set(set, line);
  const text = fill(line, { name: d.name });
  if (!d.quiet) w.events.emit('vesperSays', { text, mood });
  return text;
}

function progress(w: World, d: Director): void {
  if (d.quiet) return;
  const l = w.lesson;
  // Tonight's review is finished when everything is cleared, so that is what the bar shows.
  const done = l.spec.kind === 'tonight' ? l.cleared.length : l.asked;
  w.events.emit('lessonProgress', { done, total: d.total });
}

function addXp(w: World, d: Director, delta: number): void {
  if (delta <= 0) return;
  w.run.score += delta;
  if (!d.quiet) {
    w.events.emit('scoreChanged', { score: w.run.score, delta, x: POPUP_X, y: POPUP_Y });
  }
}

function record(w: World, d: Director, move: ItemMove, right: boolean): void {
  if (move.from !== move.to) w.lesson.moved.push(move);
  if (!d.quiet) {
    w.events.emit('itemGraded', { item: move.item, right, from: move.from, to: move.to });
  }
}

/** A director for the reading in `w.lesson.spec`, with nothing played yet. */
function setup(w: World): Director {
  const spec = w.lesson.spec;
  const kind = spec.kind;
  const d = newDirector();
  directors.set(w, d);
  d.pool = [...new Set(spec.pool)];
  // The spec's `questions` is the size of the pool; the cap on the evening is the director's.
  if (kind === 'tonight') d.pool.length = Math.min(d.pool.length, TONIGHT.reviewMax);
  d.own = new Set(d.pool);
  d.cap = kind === 'tonight' ? TONIGHT.reviewMax : spec.questions;
  d.total = kind === 'tonight' ? d.pool.length : spec.questions;
  d.review = dueItems(w.memory, spec.review, w.today).filter((it) => !d.own.has(it));
  if (d.review.length === 0 && d.pool.length < LESSON.minPool) {
    // A small pool has to be filled from somewhere: nothing is due, so anything already met.
    d.review = spec.review.filter((it) => !d.own.has(it) && !isNew(w.memory, it));
  }
  const who = w.people.find((p) => p.id === spec.person) ?? w.people[0];
  d.name = who?.name ?? '';
  return d;
}

/**
 * A world nobody called `startRun` on (a test, a gallery page) still gets its reading:
 * the same cards, with no `runStarted`, no opening line and no song.
 */
function directorOf(w: World): Director {
  return directors.get(w) ?? setup(w);
}

/**
 * Starts the reading in `w.lesson.spec`. With `skip > 0` (the "jump to moment" hook,
 * `?t=`) that many questions are first played as answered right, at once and without a
 * sound: the same cards, memory and XP as a player who got them all right. At least one
 * question is always left to answer.
 */
export function startRun(w: World, skip = 0): void {
  const spec = w.lesson.spec;
  const kind = spec.kind;
  Object.assign(w.lesson, createLesson(spec));
  w.run.score = 0;
  w.run.lives = spec.strikes;
  w.run.time = 0;
  w.phase = 'play';

  const d = setup(w);

  // Her opening line is chosen before the jump, as she would have said it before the first card.
  d.quiet = true;
  let opener: string | null = null;
  if (kind === 'lesson') opener = say(w, d, 'lessonStart', 'calm');
  else if (kind === 'checkpoint') opener = say(w, d, 'checkpointStart', 'calm');
  else if (kind === 'stargazing') opener = say(w, d, 'stargazing', 'calm');
  let n = Math.max(0, Math.min(Math.floor(skip), SKIP_MAX));
  if (d.cap > 0) n = Math.min(n, d.cap - 1);
  const skipped = n > 0 ? skipAhead(w, d, n) : 0;
  d.quiet = false;

  w.events.emit('runStarted', { time: skipped });
  progress(w, d);
  if (opener !== null) w.events.emit('vesperSays', { text: opener, mood: 'calm' });
  w.events.emit('songRequested', { id: 'reading' });
}

/** The reading so far, for the save and the results screen. Valid at any time. */
export function summarize(w: World, completed: boolean): LessonSummary {
  const l = w.lesson;
  const d = directors.get(w);
  return {
    lessonId: l.spec.id,
    kind: l.spec.kind,
    completed,
    // A closed Checkpoint is not passed; Stargazing always ends closed, and that is its end.
    passed: completed && !(l.spec.kind === 'checkpoint' && l.closed),
    asked: l.asked,
    right: l.right,
    misses: l.misses,
    bestStreak: l.bestStreak,
    // The director adds the bonuses to the score itself, just before `runOver`.
    xp: w.run.score,
    bonuses: d ? d.bonuses.map((b) => ({ ...b })) : [],
    moved: [...l.moved],
  };
}

/** A teach card came up (or was skipped past): its new items become seen. */
function teach(w: World, d: Director, card: Card): void {
  for (const item of card.covers) {
    const move = applyTeach(w.memory, item, w.today);
    if (!move) continue;
    record(w, d, move, true);
    if (d.own.has(item) && !d.dead.has(item) && !d.fresh.includes(item)) d.fresh.push(item);
  }
}

/** An answer: memory, the run of right answers, XP or a miss, Vesper, and the book. */
function grade(w: World, d: Director, item: string, right: boolean): void {
  const l = w.lesson;
  const spec = l.spec;
  l.asked++;
  noteAsked(d.asked, item, right);
  d.last = item;
  drop(d.fresh, item);
  // Asked by another route while it waited to come back: a new miss starts the wait again.
  const queued = d.queue.entries.findIndex((e) => e.item === item);
  if (queued >= 0) d.queue.entries.splice(queued, 1);
  record(w, d, applyGrade(w.memory, item, right, w.today), right);

  if (right) {
    l.right++;
    l.streak++;
    if (l.streak > l.bestStreak) l.bestStreak = l.streak;
    if (spec.kind === 'tonight') {
      if (!l.cleared.includes(item)) l.cleared.push(item);
      drop(d.pool, item);
    }
    addXp(w, d, xpForRight(l.streak));
  } else {
    l.misses++;
    l.streak = 0;
    requeue(d.queue, item, d.clock, w.rng);
    if (spec.kind === 'checkpoint' && l.misses === SRS.helpAfterMisses) {
      l.helpLeft = SRS.helpQuestions;
    }
    if (spec.strikes > 0 && !w.god && w.run.lives > 0) {
      w.run.lives--;
      w.events.emit('lifeLost', { livesLeft: w.run.lives });
    }
  }
  progress(w, d);

  if (right) {
    const lucky = w.rng.chance(PRAISE_CHANCE);
    if (lucky || !d.praised) {
      d.praised = true;
      say(w, d, l.streak >= STREAK_AT ? 'rightStreak' : 'right', 'pleased');
    }
  } else if (spec.strikes > 0 && !w.god && w.run.lives === 0) {
    // The last miss. The question stays on show under the dim until the results.
    l.closed = true;
    d.ending = TIMING.closePause;
    w.events.emit('bookClosed', {});
    say(w, d, 'closeBook', 'sleepy');
  } else {
    // Nothing more from her: the card shows the `why`.
    say(w, d, 'wrong', 'thinking');
  }
}

/** The reading has had its last answer. */
function isDone(w: World, d: Director): boolean {
  const l = w.lesson;
  if (d.cap > 0 && l.asked >= d.cap) return true;
  return l.spec.kind === 'tonight' && d.pool.length === 0;
}

/** The bonuses of a reading that ran to its end, then `runOver`. */
function end(w: World, d: Director): void {
  if (w.phase !== 'play') return;
  const l = w.lesson;
  // A reading that never asked anything (nothing in it could be asked) earns nothing.
  if (d.finished && !l.closed && l.asked > 0) {
    const kind = l.spec.kind;
    if (kind === 'lesson') d.bonuses.push({ id: 'lesson', xp: XP.lesson });
    if (kind === 'checkpoint') {
      d.bonuses.push({ id: 'checkpoint', xp: XP.checkpoint });
      if (l.misses === 0) d.bonuses.push({ id: 'flawless', xp: XP.flawless });
    }
    let sum = 0;
    for (const b of d.bonuses) sum += b.xp;
    addXp(w, d, sum);
  }
  w.phase = 'over';
  w.events.emit('runOver', { victory: !l.closed });
}

/** A miss whose turn has come, or null. One that was only just asked waits a card longer. */
function takeRequeued(d: Director): string | null {
  const entries = d.queue.entries;
  // The card about to be shown is number `clock + 1`.
  const now = d.clock + 1;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]!;
    if (d.dead.has(e.item)) {
      entries.splice(i--, 1);
      continue;
    }
    if (e.at > now || e.item === d.last) continue;
    entries.splice(i, 1);
    return e.item;
  }
  return null;
}

/** The items of a group just taught that a question may be about. */
function pendingItems(w: World, d: Director, group: string): string[] {
  const alive = groupItems(group, w.people).filter((it) => !d.dead.has(it));
  const mine = alive.filter((it) => d.own.has(it));
  return mine.length > 0 ? mine : alive;
}

/**
 * The item to ask next (docs/design.md → "How a lesson orders its cards"), or null when
 * nothing is left that can be asked.
 */
function choose(w: World, d: Director): string | null {
  const l = w.lesson;
  const help = l.helpLeft > 0;
  // The item just asked, drawn again: only taken when there is nothing else at all.
  let spare: string | null = null;
  const entries = d.queue.entries;
  const take = (list: readonly string[]): string | null => {
    // A miss comes back when its turn comes, not sooner by the luck of a draw.
    const open =
      entries.length > 0 ? list.filter((it) => !entries.some((e) => e.item === it)) : list;
    const item = drawItem(w.memory, open, d.asked, w.today, w.rng, { help, exclude: d.last });
    if (item === null || item !== d.last) return item;
    spare = item;
    return null;
  };

  const back = takeRequeued(d);
  if (back !== null) return back;

  while (l.pending.length > 0) {
    // Asked or not, the group stops pending: a group with nothing to ask can't hold the rest up.
    const item = take(pendingItems(w, d, l.pending.shift()!));
    if (item !== null) return item;
  }

  const small = d.pool.length < LESSON.minPool;
  const left = d.cap > 0 ? d.cap - l.asked : Infinity;
  // What this reading taught is asked while there are questions for it: when they are
  // about to run out, and in a small pool, where the draws would otherwise all be review.
  if (d.fresh.length > 0 && (small || d.fresh.length >= left)) {
    const item = take(d.fresh);
    if (item !== null) return item;
  }
  let reviewing = false;
  if (d.review.length > 0) reviewing = small || w.rng.chance(SRS.reviewChance);
  if (reviewing) {
    const item = take(d.review);
    if (item !== null) return item;
  }
  const item = take(d.pool);
  if (item !== null) return item;
  if (!reviewing) {
    const other = take(d.review);
    if (other !== null) return other;
  }
  // Only misses are left: the next one comes back early rather than end the reading.
  const early = entries.findIndex((e) => e.item !== d.last && !d.dead.has(e.item));
  if (early >= 0) return entries.splice(early, 1)[0]!.item;
  return spare ?? entries.shift()?.item ?? null;
}

function kill(d: Director, item: string): void {
  d.dead.add(item);
  drop(d.pool, item);
  drop(d.review, item);
  drop(d.fresh, item);
}

function ask(w: World, d: Director, item: string): Card | null {
  const card = makeAsk(item, w.people, w.rng);
  if (!card) {
    kill(d, item);
    return null;
  }
  if (w.lesson.helpLeft > 0) w.lesson.helpLeft--;
  return card;
}

/** The next card, or null when the reading has nothing left to show. */
function next(w: World, d: Director): Card | null {
  const l = w.lesson;
  const groups = l.spec.groups;
  if (d.forced !== null) {
    const item = d.forced;
    d.forced = null;
    const card = ask(w, d, item);
    if (card) return card;
  }
  while (l.pending.length < SRS.pendingMax && l.nextGroup < groups.length) {
    const group = groups[l.nextGroup++]!;
    if (d.taught.has(group)) continue;
    const card = makeTeach(group, w.people);
    // No card, or nothing on it is new to this player.
    if (!card || card.covers.every((it) => !isNew(w.memory, it))) continue;
    d.taught.add(group);
    l.pending.push(group);
    return card;
  }
  for (;;) {
    const item = choose(w, d);
    if (item === null) return null;
    if (isNew(w.memory, item)) {
      // New, and no lesson taught it (a house past the six cards, a dev jump): its
      // group's card comes first, whatever kind of reading this is.
      const group = groupOf(item, w.people);
      if (group !== null && !d.taught.has(group)) {
        d.taught.add(group);
        const card = makeTeach(group, w.people);
        if (card) {
          d.forced = item;
          return card;
        }
      }
    }
    const card = ask(w, d, item);
    if (card) return card;
  }
}

/** Plays up to `n` questions as answered right, silently. Returns how many it played. */
function skipAhead(w: World, d: Director, n: number): number {
  let played = 0;
  while (played < n) {
    // Tonight's review ends when its pool is empty: leave one to answer.
    if (w.lesson.spec.kind === 'tonight' && d.pool.length <= 1) break;
    const card = next(w, d);
    if (!card) break;
    d.clock++;
    if (card.kind === 'teach') {
      teach(w, d, card);
    } else {
      grade(w, d, card.id, true);
      played++;
    }
  }
  return played;
}

function onShown(w: World, e: GameEvents['cardShown']): void {
  const d = directorOf(w);
  const card = w.card.card;
  if (!card) return;
  w.lesson.cards++;
  if (e.kind === 'teach') teach(w, d, card);
}

function onGraded(w: World, e: GameEvents['cardGraded']): void {
  const d = directorOf(w);
  if (w.phase !== 'play' || w.lesson.closed) return;
  grade(w, d, e.item, e.right);
}

function onOver(w: World, e: GameEvents['cardOver']): void {
  const d = directorOf(w);
  if (d.ending >= 0) return;
  if (e.kind === 'ask' && isDone(w, d)) {
    d.finished = true;
    d.ending = TIMING.endPause;
  } else {
    d.gap = 0;
  }
}

const directorSystem: System = {
  name: 'lesson',
  update(w, dt) {
    if (w.phase !== 'play') return;
    const d = directorOf(w);
    const up = w.card.phase !== 'idle';
    if (up) w.run.time += dt;
    if (d.ending >= 0) {
      d.ending -= dt;
      if (d.ending <= EPS) end(w, d);
      return;
    }
    if (up) return;
    d.gap += dt;
    if (d.gap < TIMING.gap - EPS) return;
    const card = next(w, d);
    if (!card) {
      // Nothing left that can be asked: the reading is done.
      d.finished = true;
      end(w, d);
      return;
    }
    d.clock++;
    showCard(w, card);
  },
};

export const lessonModule: GameModule = {
  name: 'lesson',
  init(w) {
    w.events.on('cardShown', (e) => onShown(w, e));
    w.events.on('cardGraded', (e) => onGraded(w, e));
    w.events.on('cardOver', (e) => onOver(w, e));
  },
  systems: [directorSystem],
};
