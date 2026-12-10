import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { Fx } from '../../src/gfx/fx';
import { NIGHT } from '../../src/gfx/palette';
import { WORLD_H, WORLD_W } from '../../src/sim/types';
import { createWorld, type World } from '../../src/sim/world';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const DT = 1 / 60;

/** Each button fires the events a gameplay module would; `n` counts presses to vary them. */
const ACTIONS: readonly (readonly [string, (w: World, n: number) => void])[] = [
  // The generic reactions fx still owns. The reading's own effects are in the
  // "HUD and juice" section; this app has no shake and no hitstop.
  ['toast', (w, n) => w.events.emit('toast', { text: `TOAST ${n + 1}` })],
];

registerGallerySection('FX', (root, g) => {
  root.append(
    el('p', {
      class: 'label',
      text: 'The generic fx, fired by hand.',
    }),
  );
  const w = createWorld({ seed: 'gallery' });
  const fx = new Fx({ haptic: () => {} });
  fx.attach(w);

  const bar = el('div', { class: 'grid' });
  ACTIONS.forEach(([name, fire]) => {
    let n = 0;
    const b = el('button', { text: name });
    b.addEventListener('click', () => fire(w, n++));
    bar.append(b);
  });

  const { canvas, ctx } = pixelCanvas(WORLD_W, WORLD_H, g.zoom, NIGHT.outline);
  const r = new CanvasRenderer(ctx);
  let acc = 0;
  g.animate((dt) => {
    acc = Math.min(acc + dt, 0.1);
    while (acc >= DT) {
      acc -= DT;
      w.time += DT;
      fx.update(DT);
    }
    ctx.fillStyle = NIGHT.outline;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    fx.draw(r, acc / DT);
    fx.drawOverlay(r);
  });
  root.append(bar, canvas);
});
