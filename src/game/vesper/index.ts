// Vesper beside the wheel in a reading: her pose, her slow idle, the motes around her and
// the bubble that carries `vesperSays`. Presentation only: it listens, draws at z 50 and
// never writes the world. Everything is a function of `world.time`, so it needs no system.
import type { VesperMood } from '../../engine/events';
import { createRng } from '../../engine/rng';
import type { Renderer, SpriteOpts } from '../../gfx/renderer';
import type { World } from '../../sim/world';
import {
  BUBBLE_PAD_X,
  drawBubble,
  layoutBubble,
  typedChars,
  type BubbleLayout,
  type BubbleOpts,
} from '../../ui/bubble';
import type { GameModule } from '../module';

/** Her sprite's centre, playfield px (docs/art-direction.md → "Reading layout"). */
export const VESPER_POS = { x: 212, y: 44 } as const;
/** The bubble's column under her: it is sized to its words and keeps its right edge. */
export const BUBBLE_LEFT = 100;
export const BUBBLE_RIGHT = 236;
export const BUBBLE_TOP = 62;
/** The width her words wrap at in a reading: narrower than the 150 px they are measured at. */
export const BUBBLE_TEXT_W = BUBBLE_RIGHT - BUBBLE_LEFT - 2 * BUBBLE_PAD_X;

// Seconds.
/** One frame of her idle. */
export const IDLE_FRAME_TIME = 1.2;
/** A line stays at least this long, and until the next card comes up. */
export const BUBBLE_HOLD = 6;
export const BUBBLE_FADE = 0.3;
/** How long she looks pleased at a right answer when nobody tells her otherwise. */
export const PLEASED_TIME = 1.5;

const SPRITE: Readonly<Record<VesperMood, string>> = {
  calm: 'vesper_calm',
  pleased: 'vesper_pleased',
  thinking: 'vesper_thinking',
  sleepy: 'vesper_sleepy',
};

const MOTE_COUNT = 2;

/** A mote hangs around a home point on two slow sine waves: no state to step. */
interface Mote {
  x: number;
  y: number;
  ax: number;
  ay: number;
  /** Radians a second, and where in the wave it starts. */
  wx: number;
  wy: number;
  px: number;
  py: number;
  /** Seconds per twinkle frame, and its offset. */
  blink: number;
  blinkAt: number;
}

interface VesperState {
  /** The pose the last `vesperSays` asked for. */
  mood: VesperMood;
  /** A pose of her own, over `mood` until `reactEnd`. */
  react: VesperMood;
  reactEnd: number;
  reactTick: number;
  /** The book is closed: sleepy from here on. */
  asleep: boolean;
  bubble: BubbleLayout | null;
  saidAt: number;
  /** When the bubble starts to fade; not known until a card comes up after the line. */
  fadeAt: number;
  motes: readonly Mote[];
}

const states = new WeakMap<World, VesperState>();

function stateOf(w: World): VesperState {
  let s = states.get(w);
  if (!s) {
    // Her own stream: drawing can never change the sim.
    const rng = createRng(w.run.seed + '#vesper');
    const motes: Mote[] = [];
    for (let i = 0; i < MOTE_COUNT; i++) {
      // One up by her left antenna, one down by her right wing.
      const left = i % 2 === 0;
      motes.push({
        x: VESPER_POS.x + (left ? -21 : 19),
        y: VESPER_POS.y + (left ? -12 : 2),
        ax: rng.range(2, 4),
        ay: rng.range(3, 6),
        wx: rng.range(0.25, 0.45),
        wy: rng.range(0.3, 0.55),
        px: rng.range(0, Math.PI * 2),
        py: rng.range(0, Math.PI * 2),
        blink: rng.range(1.6, 2.6),
        blinkAt: rng.next(),
      });
    }
    s = {
      mood: 'calm',
      react: 'calm',
      reactEnd: -1,
      reactTick: -1,
      asleep: false,
      bubble: null,
      saidAt: 0,
      fadeAt: Infinity,
      motes,
    };
    states.set(w, s);
  }
  return s;
}

function init(w: World): void {
  const s = stateOf(w);
  w.events.on('vesperSays', (p) => {
    s.mood = p.mood;
    // The director's words choose the pose; a reaction from the same tick's answer still plays.
    if (w.tick > s.reactTick) s.reactEnd = -1;
    s.bubble = layoutBubble(p.text, BUBBLE_TEXT_W);
    s.saidAt = w.time;
    s.fadeAt = Infinity;
  });
  w.events.on('cardShown', () => {
    // She stops thinking the last answer over when the next card arrives.
    if (s.react === 'thinking' && s.reactEnd === Infinity) s.reactEnd = w.time;
    if (s.bubble && s.fadeAt === Infinity) s.fadeAt = Math.max(w.time, s.saidAt + BUBBLE_HOLD);
  });
  w.events.on('cardGraded', (p) => {
    s.react = p.right ? 'pleased' : 'thinking';
    s.reactEnd = p.right ? w.time + PLEASED_TIME : Infinity;
    s.reactTick = w.tick;
  });
  w.events.on('bookClosed', () => {
    s.asleep = true;
  });
}

export interface VesperView {
  mood: VesperMood;
  frame: number;
  /** The line on show, or null: nothing said yet, or it has faded. */
  bubble: BubbleLayout | null;
  /** Characters of the line typed so far. */
  chars: number;
  /** The bubble's opacity: 1, or less while it fades. */
  alpha: number;
}

const view: VesperView = { mood: 'calm', frame: 0, bubble: null, chars: 0, alpha: 0 };

/**
 * What Vesper is doing at `w.time`. The object is reused: read it, don't keep it.
 * A world the module was never attached to gets a calm Vesper and no bubble.
 */
export function vesperView(w: World): VesperView {
  const s = stateOf(w);
  const t = w.time;
  view.mood = s.asleep ? 'sleepy' : t < s.reactEnd ? s.react : s.mood;
  view.frame = Math.floor(t / IDLE_FRAME_TIME) % 2;
  const alpha = t < s.fadeAt ? 1 : 1 - (t - s.fadeAt) / BUBBLE_FADE;
  if (s.bubble && alpha > 0) {
    view.bubble = s.bubble;
    view.chars = typedChars(s.bubble.chars, t - s.saidAt);
    view.alpha = alpha;
  } else {
    view.bubble = null;
    view.chars = 0;
    view.alpha = 0;
  }
  return view;
}

const spriteOpts: SpriteOpts = { frame: 0 };
const moteOpts: SpriteOpts = { frame: 0 };
const bubbleOpts: BubbleOpts = { chars: 0, alpha: 1, tail: 'up', tailAt: 0 };

function drawMote(r: Renderer, m: Mote, t: number): void {
  moteOpts.frame = Math.floor(t / m.blink + m.blinkAt) % 2;
  r.sprite(
    'fx_mote',
    m.x + Math.sin(t * m.wx + m.px) * m.ax,
    m.y + Math.sin(t * m.wy + m.py) * m.ay,
    moteOpts,
  );
}

/**
 * Playfield coordinates throughout, as the mini wheel is drawn: on a tall screen she and
 * her bubble move with it.
 */
function draw(w: World, r: Renderer): void {
  const s = stateOf(w);
  const v = vesperView(w);
  const t = w.time;
  for (let i = 0; i < s.motes.length; i++) drawMote(r, s.motes[i] as Mote, t);
  spriteOpts.frame = v.frame;
  r.sprite(SPRITE[v.mood], VESPER_POS.x, VESPER_POS.y, spriteOpts);
  if (v.bubble) {
    const x = BUBBLE_RIGHT - v.bubble.w;
    bubbleOpts.chars = v.chars;
    bubbleOpts.alpha = v.alpha;
    bubbleOpts.tailAt = VESPER_POS.x - x;
    drawBubble(r, x, BUBBLE_TOP, v.bubble, bubbleOpts);
  }
}

export const vesperModule: GameModule = {
  name: 'vesper',
  init,
  layers: [{ name: 'vesper', z: 50, draw }],
};
