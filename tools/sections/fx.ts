import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { Fx } from '../../src/gfx/fx';
import { NIGHT } from '../../src/gfx/palette';
import { WORLD_H, WORLD_W } from '../../src/sim/types';
import { createWorld, type World } from '../../src/sim/world';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const DT = 1 / 60;

/** Each button fires the events a gameplay module would; `n` counts presses to vary them. */
const ACTIONS: readonly (readonly [string, (w: World, n: number) => void])[] = [
  // The generic reactions fx owns; the reading's own effects have a section of their own
  // once src/game/juice exists.
  [
    'xp',
    (w, n) => {
      const x = 40 + ((n * 53) % 160);
      w.events.emit('scoreChanged', { score: 0, delta: [10, 12, 20][n % 3]!, x, y: 300 });
    },
  ],
  ['shake', (w) => w.events.emit('shake', { mag: 3, dur: 0.5 })],
  ['toast', (w, n) => w.events.emit('toast', { text: `TOAST ${n + 1}` })],
];

registerGallerySection('FX', (root, g) => {
  root.append(
    el('p', {
      class: 'label',
      text: 'Every fx reaction, fired by hand. Shake moves the whole playfield; toasts stay put.',
    }),
  );
  const w = createWorld({ seed: 'gallery' });
  // Hitstop and haptics are left out: the gallery has no loop to freeze.
  const fx = new Fx({ haptic: () => {}, hitstop: () => {} });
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
    r.shakeX = fx.shake.x;
    r.shakeY = fx.shake.y;
    // Faint lattice so the shake can be seen.
    for (let y = 28; y < WORLD_H; y += 48) r.rect(0, y, WORLD_W, 1, NIGHT.base);
    for (let x = 0; x < WORLD_W; x += 40) r.rect(x, 0, 1, WORLD_H, NIGHT.base);
    fx.draw(r, acc / DT);
    r.shakeX = 0;
    r.shakeY = 0;
    fx.drawOverlay(r);
  });
  root.append(bar, canvas);
});
