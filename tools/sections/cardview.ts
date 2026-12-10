import '../../src/art';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { cardviewModule, choiceAt, choiceForKey, viewLayout } from '../../src/game/cardview';
import { createGame, type Game } from '../../src/game/game';
import { startRun } from '../../src/game/lesson';
import { DUSK, NIGHT } from '../../src/gfx/palette';
import type { Card, CardPhase, Choice } from '../../src/sim/types';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const NO_FOCUS = { person: -1, other: -1, bodies: [], sign: null, aspect: null };
const BLANK = {
  covers: [],
  focus: NO_FOCUS,
  sprite: null,
  body: '',
  affirmation: '',
  smallThing: '',
  ask: '',
  options: [],
  correct: -1,
  why: '',
};

// Written to sit at the limits in src/content/limits.ts.
const READING: Card = {
  ...BLANK,
  kind: 'teach',
  id: 'g.c.0.moon',
  title: 'YOUR MOON IN CAPRICORN',
  sprite: 'gp_moon',
  body: 'You feel safe when things are in order and you are useful to the people around you. Feelings get handled like tasks: quietly, competently, and often alone, late at night.',
  affirmation:
    'I am allowed to rest before everything is finished, and to say so out loud to someone.',
  smallThing:
    'Pick the time you stop working tonight, tell one person what it is, and put the laptop in another room when it comes.',
};

const FACTS: Card = {
  ...BLANK,
  kind: 'teach',
  id: 'g.planet.moon',
  title: 'THE MOON',
  sprite: 'gp_moon',
  body: 'The Moon is how you settle. It moves through a sign in about two and a half days, so it changes faster than anything else in a chart. Tradition reads it as what helps you feel at home: food, sleep, company, quiet. It is about what you need.',
  smallThing:
    'Notice the first thing you reach for when you are tired tonight, and write down what it is.',
};

const SCENARIO: Card = {
  ...BLANK,
  kind: 'ask',
  id: 'c.0.do.moon',
  title: 'YOUR MOON IN CAPRICORN',
  ask: 'Your Moon is in Capricorn and the week has been long. Friday night you notice you are still answering work messages. What does Vesper suggest?',
  options: [
    'Pick the time you stop tonight, and tell one person what it is',
    'Send a long message at midnight and wait up for the answer',
    'Tidy the whole kitchen and say nothing at all about it',
    'Decide this weekend whether the job is the right one for you',
  ],
  correct: 0,
  why: 'A Capricorn Moon rests when the stopping has a time and a witness. One small, named limit does more than a big decision made tired.',
};

const GLYPH: Card = {
  ...BLANK,
  kind: 'ask',
  id: 'z.glyph.capricorn',
  title: 'THE SIGNS',
  sprite: 'gl_capricorn',
  ask: 'Which sign is this?',
  options: ['Sagittarius', 'Capricorn', 'Aquarius'],
  correct: 1,
  why: 'The sea-goat: a V for the horns and a loop for the tail.',
};

interface Shot {
  name: string;
  card: Card;
  phase: CardPhase;
  picked?: number;
  keys?: readonly string[];
}

const SHOTS: readonly Shot[] = [
  { name: 'Teach: a reading at the limits', card: READING, phase: 'teach' },
  { name: 'Teach: a facts card (two parts)', card: FACTS, phase: 'teach' },
  { name: 'Question: four two-line options', card: SCENARIO, phase: 'ask' },
  {
    name: 'Question: a glyph, keys used, highlight on 2',
    card: GLYPH,
    phase: 'ask',
    keys: ['ArrowDown', 'ArrowDown'],
  },
  { name: 'Feedback: right', card: SCENARIO, phase: 'feedback', picked: 0 },
  { name: 'Feedback: wrong (bottom row picked)', card: SCENARIO, phase: 'feedback', picked: 3 },
  { name: 'Feedback: wrong, three options', card: GLYPH, phase: 'feedback', picked: 2 },
];

/** Where the wheel and Vesper's bubble will be, so the gap above the card can be judged. */
function neighbours(r: CanvasRenderer): void {
  r.circle(50, 66, 44, DUSK.dark, false);
  r.rect(100, 62, 136, 1, DUSK.dark);
  r.rect(100, 108, 136, 1, DUSK.dark);
  r.rect(100, 62, 1, 46, DUSK.dark);
  r.rect(235, 62, 1, 46, DUSK.dark);
  r.rect(0, 16, 240, 1, DUSK.dark);
}

function still(shot: Shot, height: number, zoom: number): HTMLElement {
  const game = createGame({ modules: [cardviewModule] });
  const w = game.world;
  w.card.card = shot.card;
  w.card.phase = shot.phase;
  w.card.picked = shot.picked ?? -1;
  w.card.right = shot.picked === shot.card.correct;
  for (const k of shot.keys ?? []) choiceForKey(w, k);
  // The view dates the card from when it first sees it; then long after every lock and fade.
  viewLayout(w);
  w.time = 10;
  w.card.t = 10;
  const { canvas, ctx } = pixelCanvas(240, height, zoom, NIGHT.outline);
  const r = new CanvasRenderer(ctx);
  r.offsetY = Math.floor((height - 400) / 2);
  neighbours(r);
  game.render(r, 0);
  return el('div', { class: 'card' }, el('h3', { text: `${shot.name}, ${height} px` }), canvas);
}

registerGallerySection('Card view (T21)', (root, g) => {
  const zoom = Math.min(g.zoom, 2);
  for (const height of [400, 520]) {
    const grid = el('div', { class: 'grid' });
    for (const shot of SHOTS) grid.append(still(shot, height, zoom));
    root.append(grid);
  }

  // A whole reading by tap and by key: `choiceAt` and `choiceForKey` as GameScene uses them.
  const grid = el('div', { class: 'grid' });
  root.append(grid);
  let n = 0;
  const start = (): Game => {
    const game = createGame({ seed: `cardview${n++}` });
    startRun(game.world, 0);
    return game;
  };
  let game = start();
  const presses: Choice[] = [];
  const { canvas, ctx } = pixelCanvas(240, 400, zoom, NIGHT.outline);
  const r = new CanvasRenderer(ctx);
  const label = el('h3', { text: 'Play it: tap, or click here and use 1-4, arrows, Enter' });
  grid.append(el('div', { class: 'card' }, label, canvas));
  canvas.tabIndex = 0;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => {
    canvas.focus({ preventScroll: true });
    const b = canvas.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 240;
    const y = ((e.clientY - b.top) / b.height) * 400;
    const c = choiceAt(game.world, x, y);
    if (c) presses.push(c);
  });
  canvas.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const c = choiceForKey(game.world, e.code);
    if (c) presses.push(c);
    if (/^(Arrow|Space|Enter)/.test(e.code)) e.preventDefault();
  });
  const DT = 1 / 60;
  let acc = 0;
  g.animate((dt) => {
    acc = Math.min(acc + dt, 0.1);
    while (acc >= DT) {
      acc -= DT;
      if (game.world.phase === 'over') game = start();
      game.world.input.choice = presses.shift() ?? null;
      game.step(DT);
    }
    ctx.fillStyle = NIGHT.outline;
    ctx.fillRect(0, 0, 240, 400);
    game.render(r, acc / DT);
    const l = viewLayout(game.world);
    label.textContent = `Play it: tap, or click here and use 1-4, arrows, Enter (${
      l ? `${l.phase}, card ${l.card.y}..${l.card.y + l.card.h}` : 'between cards'
    })`;
  });
});
