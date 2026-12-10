import '../../src/art';
import type { ScenePointer } from '../../src/engine/scene';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { DUSK, GOLD, NIGHT, PAPER, PLUM, TEAL } from '../../src/gfx/palette';
import { defineSprite, hasSprite } from '../../src/gfx/sprite';
import { drawOption, optionRects, type OptionState } from '../../src/ui/option';
import {
  drawPaper,
  drawReading,
  drawTextBlock,
  layoutReading,
  type ReadingLayout,
} from '../../src/ui/reading';
import { ScrollList } from '../../src/ui/scroll';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const BG = NIGHT.outline;

// Written to sit exactly at the limits in src/content/limits.ts: 1, 4, 2 and 3 lines.
const FULL = {
  title: 'Moon in Capricorn, in the 6th house',
  body: 'You feel safe when things are in order and you are useful to the people around you. Feelings get handled like tasks: quietly, competently, and often alone, late at night.',
  affirmation:
    'I am allowed to rest before everything is finished, and to say so out loud to someone.',
  smallThing:
    'Pick the time you stop working tonight, tell one person what it is, and put the laptop in another room when it comes.',
};

const TEACH = {
  title: 'The Moon',
  body: 'The Moon is how you settle. It moves through a sign in about two and a half days, so it changes faster than anything else in a chart. Tradition reads it as what helps you feel at home: food, sleep, company, quiet. It is about what you need.',
  smallThing:
    'Notice the first thing you reach for when you are tired tonight, and write down what it is.',
};

const OPTION_TEXT: Readonly<Record<OptionState, string>> = {
  idle: 'Ask for ten quiet minutes before you talk it through together',
  pressed: 'Ask for ten quiet minutes before you talk it through together',
  right: 'Ask for ten quiet minutes before you talk it through together',
  wrong: 'Send a long message at midnight and wait up for the answer',
  dim: 'Tidy the whole kitchen and say nothing at all about it',
  locked: 'Unit 4: the letter',
};

// Until the art kit (T06) lands these three ids are not drawn: stand-ins for this page only.
function standIns(): void {
  const white = { '#': '#f8f8f8' };
  if (!hasSprite('gp_moon')) {
    defineSprite('gp_moon', {
      palette: white,
      frames: [
        `
        ...###...
        .##..#...
        .#..#....
        #...#....
        #...#....
        #...#....
        .#..#....
        .##..#...
        ...###...`,
      ],
    });
  }
  if (!hasSprite('gl_capricorn')) {
    defineSprite('gl_capricorn', {
      palette: white,
      frames: [
        `
        #...#....
        #..#.#...
        .#.#.#...
        .#.#.#...
        .##..#.#.
        ..#..##.#
        .....#..#
        ....#.##.
        ..##.....`,
      ],
    });
  }
  if (!hasSprite('icon_lock')) {
    defineSprite('icon_lock', {
      palette: white,
      frames: [
        `
        ..###..
        .#...#.
        .#...#.
        #######
        ###.###
        ###.###
        #######`,
      ],
    });
  }
}

function card(root: HTMLElement, title: string, canvas: HTMLCanvasElement): HTMLElement {
  const label = el('h3', { text: title });
  root.append(el('div', { class: 'card' }, label, canvas));
  return label;
}

function summary(l: ReadingLayout): string {
  const rows = l.blocks.map((b) => `${b.part} ${b.rows.length}`).join(', ');
  return `${l.width}×${l.height} px (${rows} lines)`;
}

registerGallerySection('Cards, options, lists', (root, g) => {
  standIns();
  const zoom = Math.min(g.zoom, 2);
  const grid = el('div', { class: 'grid' });
  root.append(grid);

  // A full reading at the limits, in the 236 px slot a teach card gets (y 116 to 352).
  {
    const layout = layoutReading(FULL);
    const c = pixelCanvas(240, 252, zoom, BG);
    const r = new CanvasRenderer(c.ctx);
    drawReading(r, 12, 8, layout);
    r.rect(4, 8, 1, 236, TEAL.base);
    card(grid, `Reading at the limits: ${summary(layout)}; the teal rule is 236 px`, c.canvas);
  }

  // A facts card with a large glyph, drawn to fill its slot, parts fading in on a loop.
  {
    const layout = layoutReading({
      ...TEACH,
      sprite: { id: 'gp_moon', scale: 3, tint: PLUM.base },
      labels: { body: 'WHAT IT IS', smallThing: 'TRY THIS' },
    });
    const c = pixelCanvas(240, 252, zoom, BG);
    const r = new CanvasRenderer(c.ctx);
    card(grid, `Facts card, 3× glyph, opts.reveal on a loop: ${summary(layout)}`, c.canvas);
    g.animate((_dt, t) => {
      c.ctx.fillStyle = BG;
      c.ctx.fillRect(0, 0, 240, 252);
      drawReading(r, 12, 8, layout, { reveal: Math.min(1, (t % 6) / 2.4), height: 236 });
    });
  }

  // A sign's facts card with no labels, and the bare paper helpers.
  {
    const layout = layoutReading({
      title: 'Capricorn',
      sprite: { id: 'gl_capricorn', scale: 3, tint: NIGHT.dark },
      body: 'Earth, cardinal, kept by Saturn. Tradition gives Capricorn patience and a long view: it builds slowly and likes to finish.',
      labels: { body: '' },
    });
    const c = pixelCanvas(240, 252, zoom, BG);
    const r = new CanvasRenderer(c.ctx);
    drawReading(r, 12, 8, layout);
    const y = 8 + layout.height + 8;
    drawPaper(r, 12, y, 216, 60);
    let ty = y + 6;
    ty += drawTextBlock(r, 'drawPaper and drawTextBlock', 20, ty, 200, { color: PLUM.base }) + 4;
    ty +=
      drawTextBlock(r, 'Centred, and cut at two lines when there is more than fits.', 20, ty, 200, {
        align: 'center',
        maxLines: 2,
      }) + 4;
    drawTextBlock(r, FULL.body, 20, ty, 200, { maxLines: 1, align: 'right' });
    drawTextBlock(r, 'On the sky, text keeps its shadow.', 12, y + 70, 216, {
      color: PAPER.light,
      shadow: true,
      align: 'center',
    });
    card(grid, `Facts card without labels: ${summary(layout)}; paper and text blocks`, c.canvas);
  }

  // Every option state, with and without a leading sprite.
  {
    const states: OptionState[] = ['idle', 'pressed', 'right', 'wrong', 'dim', 'locked'];
    const rects = optionRects(states.length + 3, 14, { gap: 11 });
    const last = rects[rects.length - 1]!;
    const c = pixelCanvas(240, last.y + last.h + 6, zoom, BG);
    const r = new CanvasRenderer(c.ctx);
    states.forEach((s, i) => {
      const rect = rects[i]!;
      r.text(s.toUpperCase(), rect.x, rect.y - 8, { font: 'small', color: DUSK.light });
      drawOption(r, rect, OPTION_TEXT[s], s, s === 'locked' ? { sprite: 'icon_lock' } : undefined);
    });
    const n = states.length;
    drawOption(r, rects[n]!, 'The Moon in Capricorn', 'idle', {
      sprite: { id: 'gp_moon', tint: GOLD.light },
    });
    drawOption(r, rects[n + 1]!, 'Capricorn', 'right', { sprite: 'gl_capricorn' });
    drawOption(r, rects[n + 2]!, 'CONTINUE', 'idle', { align: 'center' });
    card(
      grid,
      'Options: 216×30 (spread out here to fit the state names; 3 px gaps in a reading)',
      c.canvas,
    );
  }

  // A list of 40 rows: drag, flick, wheel, arrows; a tap picks a row.
  {
    const W = 240;
    const H = 200;
    const view = { x: 12, y: 24, w: 216, h: 160 };
    const c = pixelCanvas(W, H, zoom, BG);
    const r = new CanvasRenderer(c.ctx);
    const list = new ScrollList(view, { gap: 2 });
    // Every fifth row is taller, to show given heights.
    list.setRows(Array.from({ length: 40 }, (_, i) => (i % 5 === 4 ? 30 : 18)));
    let picked = -1;
    const label = card(grid, 'Scroll list', c.canvas);

    c.canvas.tabIndex = 0;
    c.canvas.style.touchAction = 'none';
    const send = (type: ScenePointer['type'], e: PointerEvent): void => {
      const b = c.canvas.getBoundingClientRect();
      const x = ((e.clientX - b.left) / b.width) * W;
      const y = ((e.clientY - b.top) / b.height) * H;
      const row = list.pointer({ type, id: e.pointerId, pointerType: e.pointerType, x, y });
      if (row >= 0) picked = row;
    };
    c.canvas.addEventListener('pointerdown', (e) => {
      c.canvas.setPointerCapture(e.pointerId);
      c.canvas.focus({ preventScroll: true });
      send('down', e);
    });
    c.canvas.addEventListener('pointermove', (e) => send('move', e));
    c.canvas.addEventListener('pointerup', (e) => send('up', e));
    c.canvas.addEventListener('pointercancel', (e) => send('cancel', e));
    c.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        list.wheel(e.deltaY / zoom);
      },
      { passive: false },
    );
    c.canvas.addEventListener('keydown', (e) => {
      if (list.key(e.key)) e.preventDefault();
    });

    g.animate((dt) => {
      list.update(dt);
      c.ctx.fillStyle = BG;
      c.ctx.fillRect(0, 0, W, H);
      r.text('DRAG, FLICK, WHEEL, ARROWS. TAP A ROW.', 12, 10, {
        font: 'small',
        color: DUSK.light,
      });
      r.rect(view.x - 1, view.y - 1, view.w + 2, view.h + 2, PLUM.light);
      r.rect(view.x, view.y, view.w, view.h, NIGHT.dark);
      list.begin(r);
      for (let i = list.first; i >= 0 && i <= list.last; i++) {
        const row = list.rowRect(i);
        const on = i === picked;
        const held = i === list.pressedRow;
        r.rect(row.x + 2, row.y, row.w - 6, row.h, on ? PLUM.base : held ? PLUM.dark : NIGHT.base);
        r.text(`Row ${i + 1}`, row.x + 8, row.y + 5, { color: on ? GOLD.light : PAPER.light });
        if (row.h > 20) {
          r.text('a taller row', row.x + 8, row.y + 16, { color: DUSK.light });
        }
      }
      list.end(r);
      label.textContent = `Scroll list: 40 rows, offset ${Math.round(list.offset)} of ${list.maxOffset}, picked ${picked < 0 ? 'none' : `row ${picked + 1}`}${list.isDragging ? ', dragging' : ''}`;
    });
  }
});
