import '../../src/art';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { createGame } from '../../src/game/game';
import { startRun } from '../../src/game/lesson';
import { NIGHT } from '../../src/gfx/palette';
import { fixtureCheckpoint } from '../../src/sim/fixtures';
import { WORLD_H, WORLD_W } from '../../src/sim/types';
import { quizBot } from '../../tests/sim/bots';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const DT = 1 / 60;

// A whole reading running outside the app, played by the test bot; it starts over when
// it ends. Feature tickets add sections like this for their own module in isolation.
registerGallerySection('Reading (bot)', (root, g) => {
  let n = 0;
  const start = () => {
    const game = createGame({ seed: `gallery${n++}`, spec: fixtureCheckpoint() });
    startRun(game.world, 0);
    bot.start(game.world);
    return game;
  };
  const bot = quizBot('typical', 60);
  let game = start();
  const { canvas, ctx } = pixelCanvas(WORLD_W, WORLD_H, Math.min(g.zoom, 2), NIGHT.outline);
  const r = new CanvasRenderer(ctx);
  let acc = 0;
  g.animate((dt) => {
    acc = Math.min(acc + dt, 0.1);
    while (acc >= DT) {
      acc -= DT;
      if (game.world.phase === 'over') game = start();
      bot.decide(game.world);
      game.step(DT);
    }
    ctx.fillStyle = NIGHT.outline;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    game.render(r, acc / DT);
  });
  root.append(el('div', { class: 'card' }, canvas));
});
