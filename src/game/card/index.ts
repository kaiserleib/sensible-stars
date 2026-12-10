// STUB (T19): the card on screen. Owns `world.card` and its phase machine
// (docs/design.md → "Card phases"): teach → gone; ask → feedback → gone. T19 adds
// whatever the real card needs (option highlighting state, keyboard focus).
import { TIMING } from '../../content/timing';
import type { Card } from '../../sim/types';
import type { System, World } from '../../sim/world';
import type { GameModule } from '../module';

/** Puts a card on screen and emits `cardShown`. */
export function showCard(w: World, card: Card): void {
  const c = w.card;
  c.card = card;
  c.phase = card.kind;
  c.picked = -1;
  c.right = false;
  c.t = 0;
  w.events.emit('cardShown', { kind: card.kind, id: card.id });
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

const cardSystem: System = {
  name: 'card',
  update(w, dt) {
    const c = w.card;
    const card = c.card;
    c.t += dt;
    if (!card || w.phase !== 'play') return;
    const choice = w.input.choice;
    if (choice === null) return;
    if (c.phase === 'teach') {
      if (choice === 'next' && c.t >= TIMING.teachLock) finish(w, card);
    } else if (c.phase === 'ask') {
      if (choice === 'next' || c.t < TIMING.askLock) return;
      const picked = Number(choice.slice(3));
      if (picked >= card.options.length) return;
      c.picked = picked;
      c.right = picked === card.correct;
      c.phase = 'feedback';
      c.t = 0;
      w.events.emit('cardGraded', {
        item: card.id,
        right: c.right,
        picked,
        correct: card.correct,
      });
    } else if (c.phase === 'feedback') {
      if (choice === 'next' && c.t >= TIMING.feedbackLock) finish(w, card);
    }
  },
};

export const cardModule: GameModule = { name: 'card', systems: [cardSystem] };
