import '../../src/art';
import type { Scene } from '../../src/engine/scene';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { drawBar } from '../../src/gfx/ui';
import { PauseOverlay } from '../../src/scenes/PauseOverlay';
import { ResultsOverlay } from '../../src/scenes/ResultsOverlay';
import { SettingsOverlay } from '../../src/scenes/SettingsOverlay';
import { TitleScene } from '../../src/scenes/TitleScene';
import {
  BANDS_GOLD,
  DIM,
  drawBigText,
  drawButton,
  drawLogo,
  drawPanel,
  drawPipRow,
  drawSelectBar,
  GOLD,
  TEXT,
  type ButtonOpts,
  type MenuItem,
} from '../../src/ui';
import { drawNight, shootingTime } from '../../src/ui/night';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const BUTTON_STATES: readonly (readonly [string, Partial<ButtonOpts>])[] = [
  ['RESTING', {}],
  ['FOCUSED', { focused: true }],
  ['PRESSED', { pressed: true }],
  ['FOCUSED, PRESSED', { focused: true, pressed: true }],
  ['DISABLED', { disabled: true }],
  ['BARE', { bare: true }],
  ['VALUE', { value: 'ON' }],
  ['VALUE, FOCUSED', { value: 'OFF', focused: true }],
];

// The shared look (the sky, a window, buttons, the select bar, the logo), then the menu
// screens drawn by the real scenes. Display only: nothing here takes input.
registerGallerySection('Menus', (root, g) => {
  const zoom = Math.min(g.zoom, 2);
  const card = (name: string, w: number, h: number) => {
    const c = pixelCanvas(w, h, zoom);
    return {
      ...c,
      r: new CanvasRenderer(c.ctx),
      card: el('div', { class: 'card' }, el('h3', { text: name }), c.canvas),
    };
  };

  root.append(el('h3', { text: 'The night sky' }));
  const skies = el('div', { class: 'grid' });
  const sky400 = card('400 tall', 240, 400);
  const sky520 = card('520 tall', 240, 520);
  const skySill = card('With the sill (the title)', 240, 400);
  const skyShoot = card('A shooting star, on a loop', 240, 400);
  skies.append(sky400.card, sky520.card, skySill.card, skyShoot.card);
  root.append(skies);

  root.append(el('h3', { text: 'Window, buttons, select bar, logo' }));
  const parts = el('div', { class: 'grid' });
  const kit = card('The kit', 240, 400);
  parts.append(kit.card);
  root.append(parts);

  const results = new ResultsOverlay();
  results.enter({ launch: {}, result: { score: 1230, best: 1230, prevBest: 800, newBest: true } });
  const screens: [string, Scene][] = [
    ['Title', new TitleScene()],
    ['Settings', new SettingsOverlay()],
    // Not entered: entering would hold the audio.
    ['Pause', new PauseOverlay()],
    ['Results', results],
  ];
  root.append(el('h3', { text: 'Screens' }));
  const grid = el('div', { class: 'grid' });
  const views = screens.map(([name, scene]) => {
    const v = card(name, 240, 400);
    grid.append(v.card);
    return { scene, ...v };
  });
  root.append(grid);

  const shootAt = shootingTime(0);
  g.animate((dt, t) => {
    drawNight(sky400.r, t);
    drawNight(sky520.r, t);
    drawNight(skySill.r, t, { sill: true });
    drawNight(skyShoot.r, shootAt + (t % 2));

    const r = kit.r;
    drawNight(r, t);
    drawLogo(r, 120, 8);
    drawPanel(r, 8, 70, 224, 70);
    drawBigText(r, 'A WINDOW', 120, 78, 2, BANDS_GOLD);
    r.text('Text is paper.', 18, 100, { color: TEXT });
    r.text('Dim text is dusk.', 18, 111, { color: DIM });
    r.text('Headings are gold.', 18, 122, { color: GOLD });
    drawBar(r, 150, 104, 72, 7, (t % 6) / 6, 1);
    BUTTON_STATES.forEach(([label, o], i) => {
      const it: MenuItem = {
        id: label,
        x: 12 + (i % 2) * 110,
        y: 148 + (i >> 1) * 28,
        w: 106,
        h: 22,
      };
      drawButton(r, it, o.value === undefined ? 'OPTION' : 'ROW', { focused: false, t, ...o });
      r.text(label, it.x + 53, it.y + 22, { font: 'small', align: 'center', color: DIM });
    });
    const slider: MenuItem = { id: 'pips', x: 12, y: 264, w: 216, h: 22 };
    drawPipRow(r, slider, 'PIPS', 3, 5, { focused: false, t });
    drawPipRow(r, { ...slider, y: 290 }, 'PIPS', 3, 5, { focused: true, t });
    drawSelectBar(r, 12, 320, 216, 24, t);
    r.text('THE SELECT BAR', 120, 328, { align: 'center', color: TEXT });

    for (const v of views) {
      v.scene.update(Math.min(dt, 0.05));
      // The overlays have no backdrop of their own: stand the sky in for the scene below.
      drawNight(v.r, t);
      v.scene.render(v.r, 1);
    }
  });
});
