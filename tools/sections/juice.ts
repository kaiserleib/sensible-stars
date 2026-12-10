import '../../src/art';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { CARD_W, CARD_X, OPTION_H, optionY } from '../../src/game/cardview';
import { createGame, type Game } from '../../src/game/game';
import { hudModule } from '../../src/game/hud';
import { juiceModule } from '../../src/game/juice';
import { NIGHT, PLUM } from '../../src/gfx/palette';
import { fixtureCheckpoint, fixtureSpec } from '../../src/sim/fixtures';
import type { LessonSpec } from '../../src/sim/types';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const DT = 1 / 60;
const STARGAZING: LessonSpec = {
  ...fixtureCheckpoint(),
  id: 'stargazing',
  kind: 'stargazing',
  title: 'Stargazing',
  questions: 0,
};

// The HUD row and the reading's effects with no sim under them: each button sends the
// events the director would. The tool plays the director, so it writes the world itself.
registerGallerySection('HUD and juice', (root, g) => {
  root.append(
    el('p', {
      class: 'label',
      text: 'The top row at 400 and at 520 (in its band). Fire the events by hand.',
    }),
  );
  const make = (spec: LessonSpec): Game => {
    const game = createGame({ seed: 'gallery', spec, modules: [juiceModule, hudModule] });
    game.world.events.emit('runStarted', { time: 0 });
    game.world.events.emit('lessonProgress', { done: 0, total: spec.questions });
    return game;
  };
  let games = [make(fixtureCheckpoint()), make(fixtureCheckpoint())];
  let n = 0;
  const each = (fn: (game: Game) => void) => games.forEach(fn);

  const actions: readonly (readonly [string, () => void])[] = [
    [
      'right',
      () => {
        const picked = n++ % 4;
        each(({ world: w }) => {
          const l = w.lesson;
          l.asked++;
          l.right++;
          w.events.emit('cardGraded', { item: 'x', right: true, picked, correct: picked });
          w.events.emit('scoreChanged', { score: 0, delta: 10 + 2 * (n % 6), x: 120, y: 300 });
          w.events.emit('lessonProgress', { done: l.asked, total: l.spec.questions });
        });
      },
    ],
    [
      'wrong',
      () =>
        each(({ world: w }) => {
          const l = w.lesson;
          l.asked++;
          w.events.emit('cardGraded', { item: 'x', right: false, picked: 0, correct: 1 });
          if (l.spec.strikes > 0 && w.run.lives > 0) {
            w.run.lives--;
            w.events.emit('lifeLost', { livesLeft: w.run.lives });
            if (w.run.lives === 0) w.events.emit('bookClosed', {});
          }
          w.events.emit('lessonProgress', { done: l.asked, total: l.spec.questions });
        }),
    ],
    ['checkpoint', () => (games = [make(fixtureCheckpoint()), make(fixtureCheckpoint())])],
    ['lesson', () => (games = [make(fixtureSpec()), make(fixtureSpec())])],
    ['stargazing', () => (games = [make(STARGAZING), make(STARGAZING)])],
  ];
  const bar = el('div', { class: 'grid' });
  for (const [name, fire] of actions) {
    const b = el('button', { text: name });
    b.addEventListener('click', fire);
    bar.append(b);
  }

  const views = [400, 520].map((h) => {
    const { canvas, ctx } = pixelCanvas(240, h, Math.min(g.zoom, 2), NIGHT.outline);
    return { canvas, ctx, h, r: new CanvasRenderer(ctx) };
  });
  let acc = 0;
  g.animate((dt) => {
    acc = Math.min(acc + dt, 0.1);
    while (acc >= DT) {
      acc -= DT;
      each((game) => game.step(DT));
    }
    views.forEach((v, i) => {
      const game = games[i] as Game;
      v.ctx.fillStyle = NIGHT.outline;
      v.ctx.fillRect(0, 0, 240, v.h);
      v.r.offsetY = Math.floor((v.h - 400) / 2);
      // Where the options are, so the sparkles have something to rise from.
      for (let k = 0; k < 4; k++) {
        v.r.rect(CARD_X, optionY(k), CARD_W, OPTION_H, PLUM.light);
        v.r.rect(CARD_X + 1, optionY(k) + 1, CARD_W - 2, OPTION_H - 2, PLUM.dark);
      }
      game.render(v.r, acc / DT);
    });
  });
  const row = el('div', { class: 'grid' });
  views.forEach((v) => row.append(el('div', { class: 'card' }, v.canvas)));
  root.append(bar, row);
});
