import { VESPER_SPRITES } from '../../src/art/vesper.sprites';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { NIGHT, PAPER } from '../../src/gfx/palette';
import { getCompiled } from '../../src/gfx/spriteCache';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const FRAME_SECONDS = 1.2;
const SCALES = [1, 2, 4] as const;
const GROUNDS = [
  ['NIGHT.dark', NIGHT.dark],
  ['PAPER.light', PAPER.light],
] as const;

// Always shows 1×, 2× and 4× side by side, whatever the toolbar's zoom: the moods have to
// read at 1×, and that is only judged next to the larger ones.
registerGallerySection('Vesper', (root, g) => {
  root.append(
    el('p', {
      class: 'label',
      text: 'Every pose at 1×, 2× and 4×, turning over at 1.2 s a frame, on the night sky and on a paper card. Then both frames of each, still.',
    }),
  );
  for (const [name, bg] of GROUNDS) {
    const row = el('div', { class: 'row' });
    row.style.background = bg;
    row.style.padding = '8px';
    row.style.alignItems = 'flex-end';
    for (const id of VESPER_SPRITES) {
      const c = getCompiled(id);
      if (!c) continue;
      for (const scale of SCALES) {
        const { canvas, ctx } = pixelCanvas(c.w, c.h, scale);
        canvas.title = `${id} ${scale}×`;
        const r = new CanvasRenderer(ctx);
        g.animate((_dt, t) => {
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, c.w, c.h);
          r.sprite(id, c.ox, c.oy, { frame: Math.floor(t / FRAME_SECONDS) % c.frames });
        });
        row.append(canvas);
      }
    }
    root.append(el('h3', { text: name }), row);
  }

  const stills = el('div', { class: 'row' });
  stills.style.background = NIGHT.dark;
  stills.style.padding = '8px';
  stills.style.alignItems = 'flex-end';
  for (const id of VESPER_SPRITES) {
    const c = getCompiled(id);
    if (!c) continue;
    for (let f = 0; f < c.frames; f++) {
      const { canvas, ctx } = pixelCanvas(c.w, c.h, 4, NIGHT.dark);
      canvas.title = `${id} frame ${f}`;
      new CanvasRenderer(ctx).sprite(id, c.ox, c.oy, { frame: f });
      stills.append(canvas);
    }
  }
  root.append(el('h3', { text: 'Frames' }), stills);
});
