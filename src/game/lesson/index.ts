// STUB (T27): the director. Owns `world.lesson`, `world.memory`, `world.run` and
// `world.phase`: picks each card, applies every grade, counts misses and XP, and ends
// the reading.
//
// Until T27 this asks `spec.questions` questions drawn uniformly from the pool: no teach
// cards, no requeued misses, no review pool, no silent help, nothing from Vesper.
import { SRS } from '../../content/srs';
import { TIMING } from '../../content/timing';
import { XP, xpForRight } from '../../content/xp';
import type { GameEvents } from '../../engine/events';
import type { Bonus, LessonSummary } from '../../sim/types';
import type { System, World } from '../../sim/world';
import { clearCard, showCard } from '../card';
import type { GameModule } from '../module';
import { makeAsk } from '../quiz';
import { applyGrade, applyTeach, createAsked, drawItem, noteAsked, type Asked } from '../srs';

/** Where XP popups rise from: the middle of the options (docs/art-direction.md → "Reading layout"). */
const POPUP_X = 120;
const POPUP_Y = 300;

interface Director {
  /** Seconds since the last card went; the next comes at `TIMING.gap`. */
  gap: number;
  /** Seconds until `runOver`, or -1 while the reading is going. */
  ending: number;
  asked: Asked;
  /** The item of the last question, so it is not asked twice running. */
  last: string | undefined;
}

const directors = new WeakMap<World, Director>();

function director(w: World): Director {
  let d = directors.get(w);
  if (!d) {
    d = { gap: TIMING.gap, ending: -1, asked: createAsked(), last: undefined };
    directors.set(w, d);
  }
  return d;
}

/**
 * Starts the reading in `w.lesson.spec`, `skip` questions in: the "jump to moment" hook
 * (`?t=`). Skipped questions count as answered right and pay their XP; memory is untouched.
 */
export function startRun(w: World, skip = 0): void {
  const l = w.lesson;
  const d = director(w);
  d.gap = TIMING.gap;
  d.ending = -1;
  d.asked = createAsked();
  d.last = undefined;
  const max = l.spec.questions > 0 ? l.spec.questions - 1 : Infinity;
  const n = Math.max(0, Math.min(Math.floor(skip), max));
  for (let i = 0; i < n; i++) {
    l.asked++;
    l.right++;
    l.streak++;
    w.run.score += xpForRight(l.streak);
  }
  l.bestStreak = Math.max(l.bestStreak, l.streak);
  w.events.emit('runStarted', { time: n });
  w.events.emit('lessonProgress', { done: l.asked, total: l.spec.questions });
}

/** The reading so far, for the save and the results screen. Valid at any time. */
export function summarize(w: World, completed: boolean): LessonSummary {
  const l = w.lesson;
  const kind = l.spec.kind;
  const passed = completed && !l.closed && (kind === 'lesson' || kind === 'checkpoint');
  const bonuses: Bonus[] = [];
  if (passed && kind === 'lesson') bonuses.push({ id: 'lesson', xp: XP.lesson });
  if (passed && kind === 'checkpoint') {
    bonuses.push({ id: 'checkpoint', xp: XP.checkpoint });
    if (l.misses === 0) bonuses.push({ id: 'flawless', xp: XP.flawless });
  }
  return {
    lessonId: l.spec.id,
    kind,
    completed,
    passed,
    asked: l.asked,
    right: l.right,
    misses: l.misses,
    bestStreak: l.bestStreak,
    xp: w.run.score + bonuses.reduce((sum, b) => sum + b.xp, 0),
    bonuses,
    moved: [...l.moved],
  };
}

function record(w: World, move: { item: string; from: number; to: number }, right: boolean): void {
  if (move.from !== move.to) w.lesson.moved.push(move);
  w.events.emit('itemGraded', { item: move.item, right, from: move.from, to: move.to });
}

function onShown(w: World, e: GameEvents['cardShown']): void {
  const card = w.card.card;
  w.lesson.cards++;
  if (e.kind !== 'teach' || !card) return;
  for (const item of card.covers) {
    const move = applyTeach(w.memory, item, w.today);
    if (move) record(w, move, true);
  }
}

function onGraded(w: World, e: GameEvents['cardGraded']): void {
  const l = w.lesson;
  const d = director(w);
  l.asked++;
  noteAsked(d.asked, e.item, e.right);
  d.last = e.item;
  record(w, applyGrade(w.memory, e.item, e.right, w.today), e.right);
  if (e.right) {
    l.right++;
    l.streak++;
    l.bestStreak = Math.max(l.bestStreak, l.streak);
    const delta = xpForRight(l.streak);
    w.run.score += delta;
    w.events.emit('scoreChanged', { score: w.run.score, delta, x: POPUP_X, y: POPUP_Y });
  } else {
    l.misses++;
    l.streak = 0;
    if (l.spec.strikes > 0 && !w.god) {
      w.run.lives = Math.max(0, w.run.lives - 1);
      w.events.emit('lifeLost', { livesLeft: w.run.lives });
    }
  }
  w.events.emit('lessonProgress', { done: l.asked, total: l.spec.questions });
  if (!e.right && l.spec.strikes > 0 && !w.god && w.run.lives === 0) {
    l.closed = true;
    d.ending = TIMING.closePause;
    w.events.emit('bookClosed', {});
  }
}

function onOver(w: World): void {
  const l = w.lesson;
  const d = director(w);
  if (l.closed) return;
  if (l.spec.questions > 0 && l.asked >= l.spec.questions) d.ending = TIMING.endPause;
  else d.gap = 0;
}

function end(w: World): void {
  clearCard(w);
  w.phase = 'over';
  w.events.emit('runOver', { victory: !w.lesson.closed });
}

const directorSystem: System = {
  name: 'lesson',
  update(w, dt) {
    if (w.phase !== 'play') return;
    const d = director(w);
    w.run.time += dt;
    if (d.ending >= 0) {
      d.ending -= dt;
      if (d.ending <= 0) end(w);
      return;
    }
    if (w.card.phase !== 'idle') return;
    d.gap += dt;
    if (d.gap < TIMING.gap) return;
    const l = w.lesson;
    const help = l.helpLeft > 0 && l.misses >= SRS.helpAfterMisses;
    const item = drawItem(w.memory, l.spec.pool, d.asked, w.today, w.rng, {
      help,
      exclude: d.last,
    });
    const card = item === null ? null : makeAsk(item, w.people, w.rng);
    // Nothing to ask: the reading is done.
    if (!card) d.ending = 0;
    else showCard(w, card);
  },
};

export const lessonModule: GameModule = {
  name: 'lesson',
  init(w) {
    w.events.on('cardShown', (e) => onShown(w, e));
    w.events.on('cardGraded', (e) => onGraded(w, e));
    w.events.on('cardOver', () => onOver(w));
  },
  systems: [directorSystem],
};
