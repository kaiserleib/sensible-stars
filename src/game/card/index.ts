// The card on screen. Owns `world.card` and its phase machine (docs/design.md → "Card
// phases"): teach → gone; ask → feedback → gone. Nothing here touches memory, XP or
// misses: the director hears `cardGraded`.
import { TIMING } from '../../content/timing';
import type { Card, Choice } from '../../sim/types';
import type { System, World } from '../../sim/world';
import type { GameModule } from '../module';

/** A run of right answers this long before the answer turns `chime` into `chime_hi`. */
export const RUN_AT = 3;
/** Each right answer past that lifts `chime_hi` by this much of its written pitch. */
export const RUN_PITCH_STEP = 0.03;
/** The lift stops here, so a long Stargazing run never turns shrill. */
export const RUN_PITCH_STEPS = 10;

// Sixty ticks of 1/60 s do not sum to exactly 1: a lock ends on the tick it names.
const EPS = 1e-9;

/** The pitch of the right-answer sound for a run of `streak` right answers before this one. */
export function runPitch(streak: number): number {
  const steps = Math.min(Math.max(0, streak - RUN_AT), RUN_PITCH_STEPS);
  return 1 + RUN_PITCH_STEP * steps;
}

/**
 * Puts a card on screen and emits `cardShown`, then the page sound. A card already up is
 * replaced without a `cardOver`.
 */
export function showCard(w: World, card: Card): void {
  const c = w.card;
  c.card = card;
  c.phase = card.kind;
  c.picked = -1;
  c.right = false;
  c.t = 0;
  w.events.emit('cardShown', { kind: card.kind, id: card.id });
  w.events.emit('sfx', { id: 'page' });
}

/** Takes the card off screen without a `cardOver`. */
export function clearCard(w: World): void {
  const c = w.card;
  c.card = null;
  c.phase = 'idle';
  c.picked = -1;
  c.right = false;
  c.t = 0;
}

function finish(w: World, card: Card): void {
  clearCard(w);
  w.events.emit('cardOver', { kind: card.kind, id: card.id });
}

function optionIndex(choice: Choice): number {
  if (choice === 'opt0') return 0;
  if (choice === 'opt1') return 1;
  if (choice === 'opt2') return 2;
  if (choice === 'opt3') return 3;
  return -1;
}

function grade(w: World, card: Card, picked: number): void {
  const c = w.card;
  // Read before the director hears the grade and moves the run on.
  const streak = w.lesson.streak;
  const right = picked === card.correct;
  c.picked = picked;
  c.right = right;
  c.phase = 'feedback';
  c.t = 0;
  w.events.emit('cardGraded', { item: card.id, right, picked, correct: card.correct });
  if (right) {
    if (streak >= RUN_AT) w.events.emit('sfx', { id: 'chime_hi', pitch: runPitch(streak) });
    else w.events.emit('sfx', { id: 'chime' });
    w.events.emit('haptic', { kind: 'light' });
  } else {
    w.events.emit('sfx', { id: 'hm' });
  }
}

const cardSystem: System = {
  name: 'card',
  update(w, dt) {
    const c = w.card;
    c.t += dt;
    const card = c.card;
    const choice = w.input.choice;
    if (!card || choice === null || w.phase !== 'play') return;
    if (c.phase === 'teach') {
      if (choice === 'next' && c.t >= TIMING.teachLock - EPS) finish(w, card);
    } else if (c.phase === 'ask') {
      const picked = optionIndex(choice);
      if (picked < 0 || picked >= card.options.length || c.t < TIMING.askLock - EPS) return;
      grade(w, card, picked);
    } else if (c.phase === 'feedback') {
      if (choice === 'next' && c.t >= TIMING.feedbackLock - EPS) finish(w, card);
    }
  },
};

export const cardModule: GameModule = { name: 'card', systems: [cardSystem] };
