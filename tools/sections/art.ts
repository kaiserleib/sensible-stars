import { CONSTELLATION_IDS } from '../../src/art';
import { ASPECTS, BODIES, ELEMENTS, SIGNS } from '../../src/astro/types';
import { BRANCH, UNITS } from '../../src/content/course';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { ELEMENT_RAMPS, NIGHT, PAPER, SLOT_TINTS, STRENGTH_TINTS } from '../../src/gfx/palette';
import { spriteIds } from '../../src/gfx/sprite';
import { getCompiled } from '../../src/gfx/spriteCache';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const BG = NIGHT.dark;
const SCALES = [1, 2, 3] as const;
const LABEL_W = 70;
const ROW_H = 30;
const GROUP_W = 9 + 18 + 27 + 3 * 4;

interface Tint {
  label: string;
  color: string;
  bg: string;
}

const TINTS: Tint[] = [
  ...STRENGTH_TINTS.map((color, i) => ({ label: `S${i}`, color, bg: BG })),
  ...ELEMENTS.map((e) => ({
    label: e.toUpperCase(),
    color: ELEMENT_RAMPS[e].light,
    bg: BG,
  })),
  ...SLOT_TINTS.map((color, i) => ({ label: `P${i}`, color, bg: BG })),
  // On a paper card a glyph is ink.
  { label: 'CARD', color: NIGHT.dark, bg: PAPER.light },
];

/** One sprite, tinted, at 1× on a scratch canvas: the sheet scales it up from there. */
function stamp(id: string, tint: string | undefined, frame = 0): HTMLCanvasElement | null {
  const c = getCompiled(id);
  if (!c) return null;
  const { canvas, ctx } = pixelCanvas(c.w, c.h, 1);
  new CanvasRenderer(ctx).sprite(id, c.ox, c.oy, tint ? { tint, frame } : { frame });
  return canvas;
}

/** Every glyph in every tint at 1×, 2× and 3×. Shown at true size whatever the gallery zoom. */
function glyphSheet(ids: readonly string[]): HTMLCanvasElement {
  const w = LABEL_W + TINTS.length * GROUP_W;
  const h = 10 + ids.length * ROW_H;
  const { canvas, ctx } = pixelCanvas(w, h, 1, BG);
  const r = new CanvasRenderer(ctx);
  TINTS.forEach((t, ti) => {
    const x = LABEL_W + ti * GROUP_W;
    if (t.bg !== BG) r.rect(x - 2, 0, GROUP_W, h, t.bg);
    r.text(t.label, x, 2, {
      font: 'small',
      color: t.bg === BG ? PAPER.base : NIGHT.dark,
      shadow: false,
    });
  });
  ids.forEach((id, row) => {
    const y = 10 + row * ROW_H;
    r.text(id.toUpperCase().replace('_', ' '), 2, y + 11, { font: 'small', color: PAPER.base });
    TINTS.forEach((t, ti) => {
      const img = stamp(id, t.color);
      if (!img) return;
      let x = LABEL_W + ti * GROUP_W;
      for (const s of SCALES) {
        ctx.drawImage(
          img,
          x,
          y + Math.floor((27 - img.height * s) / 2),
          img.width * s,
          img.height * s,
        );
        x += img.width * s + 4;
      }
    });
  });
  canvas.title = 'glyphs: strength tints S0-S5, element colors, person slots P0-P5, ink on a card';
  return canvas;
}

/** A card with the sprite's frames at 1× and at 3×. */
function iconCard(id: string, label = id): HTMLElement {
  const c = getCompiled(id);
  const card = el('div', { class: 'card' }, el('h3', { text: label }));
  if (!c) return card;
  const pad = 3;
  const row = el('div', { class: 'row' });
  for (const s of [1, 3]) {
    const { canvas, ctx } = pixelCanvas((c.w + pad) * c.frames + pad, c.h + pad * 2, s, BG);
    const r = new CanvasRenderer(ctx);
    for (let f = 0; f < c.frames; f++) {
      r.sprite(id, pad + f * (c.w + pad) + c.ox, pad + c.oy, { frame: f });
    }
    canvas.title = `${id} ${c.w}×${c.h} at ${s}×`;
    row.append(canvas);
  }
  card.append(row);
  return card;
}

registerGallerySection(
  'Art kit',
  (root) => {
    root.append(
      el('p', {
        class: 'label',
        text: 'Glyphs at 1×, 2× and 3× (true pixels, whatever the zoom) in each strength tint, each element color, each person slot, and as ink on a paper card. One white sprite each, tinted at draw time.',
      }),
      el('h3', { text: 'Signs' }),
      glyphSheet(SIGNS.map((s) => `gl_${s}`)),
      el('h3', { text: 'Planets and points' }),
      glyphSheet(BODIES.map((b) => `gp_${b}`)),
      el('h3', { text: 'Aspects' }),
      glyphSheet(ASPECTS.map((a) => `ga_${a}`)),
    );

    const names = new Map<string, string>();
    for (const u of [...UNITS, ...BRANCH]) names.set(u.sprite, u.constellation);
    const cons = el('div', { class: 'grid' });
    for (const id of CONSTELLATION_IDS) cons.append(iconCard(id, `${names.get(id) ?? '?'}  ${id}`));
    cons.append(iconCard('con_empty', 'Not yet earned  con_empty'));
    root.append(el('h3', { text: 'Constellations' }), cons);

    for (const [title, prefix] of [
      ['Icons', 'icon_'],
      ['Stars', 'sky_'],
      ['Particles', 'fx_'],
    ] as const) {
      const grid = el('div', { class: 'grid' });
      for (const id of spriteIds()) if (id.startsWith(prefix)) grid.append(iconCard(id));
      root.append(el('h3', { text: title }), grid);
    }
  },
  20,
);
