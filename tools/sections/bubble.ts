import '../../src/art';
import { VESPER } from '../../src/content/vesper';
import type { VesperMood } from '../../src/engine/events';
import { createGame } from '../../src/game/game';
import { vesperModule } from '../../src/game/vesper';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { NIGHT, PAPER, PLUM } from '../../src/gfx/palette';
import { drawBubble, layoutBubble, typedChars, type BubbleTail } from '../../src/ui/bubble';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const LINES = [
  'Mm.',
  'Good. That one is yours now.',
  'Not quite, and no harm done. Look again.',
  'You came back. That is the whole trick, you know. Sit down and we can look up.',
];
const TAILS: readonly BubbleTail[] = ['up', 'down', 'left', 'right', 'none'];
const MOODS: readonly VesperMood[] = ['calm', 'pleased', 'thinking', 'sleepy'];

registerGallerySection('Vesper in a reading (T26)', (root, g) => {
  root.append(
    el('p', {
      class: 'label',
      text: 'The bubble at one to three lines (typing in on a loop), its tail on each side, then the top of a reading: the wheel and the card are outlines only, to show what the bubble must stay clear of. Each panel is one mood saying a line from her tables.',
    }),
  );

  const sizes = el('div', { class: 'row' });
  for (const line of LINES) {
    const layout = layoutBubble(line);
    const { canvas, ctx } = pixelCanvas(layout.w + 8, layout.h + 8, g.zoom);
    const r = new CanvasRenderer(ctx);
    g.animate((_dt, t) => {
      ctx.fillStyle = NIGHT.dark;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drawBubble(r, 4, 5, layout, { chars: typedChars(layout.chars, t % 6) });
    });
    sizes.append(canvas);
  }
  root.append(el('h3', { text: 'Sizes, at the default 150 px' }), sizes);

  const tails = el('div', { class: 'row' });
  const small = layoutBubble('Tea first.');
  for (const tail of TAILS) {
    const { canvas, ctx } = pixelCanvas(small.w + 12, small.h + 12, g.zoom, NIGHT.dark);
    drawBubble(new CanvasRenderer(ctx), 6, 6, small, { tail });
    canvas.title = tail;
    tails.append(canvas);
  }
  root.append(el('h3', { text: 'Tails' }), tails);

  const reading = el('div', { class: 'row' });
  MOODS.forEach((mood, i) => {
    const game = createGame({ modules: [vesperModule], seed: `gallery${i}` });
    const lines = [...VESPER.right, ...VESPER.wrong, ...VESPER.lessonStart];
    let said = -Infinity;
    let n = i * 7;
    const { canvas, ctx } = pixelCanvas(240, 124, g.zoom);
    const r = new CanvasRenderer(ctx);
    g.animate((dt, t) => {
      if (t - said > 8) {
        said = t;
        game.world.events.emit('vesperSays', { text: lines[n++ % lines.length] as string, mood });
        game.world.events.emit('cardShown', { kind: 'ask', id: 'gallery' });
      }
      game.step(Math.min(dt, 0.1));
      ctx.fillStyle = NIGHT.outline;
      ctx.fillRect(0, 0, 240, 124);
      r.circle(50, 66, 44, PLUM.light, false);
      r.rect(12, 116, 216, 8, PAPER.light);
      game.render(r, 0);
    });
    canvas.title = mood;
    reading.append(canvas);
  });
  root.append(el('h3', { text: 'In a reading' }), reading);
});
