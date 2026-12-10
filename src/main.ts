import './art';
import { installAudio, setMuted } from './audio';
import { flags } from './debug/flags';
import { DebugOverlay } from './debug/overlay';
import { Display } from './engine/display';
import { Loop } from './engine/loop';
import { SceneManager } from './engine/scene';
import { viewLayout } from './game/cardview';
import { hudLayout, setHudViewport } from './game/hud';
import { CanvasRenderer } from './gfx/canvasRenderer';
import { attachInput, input } from './input';
import { getSave, getSettings, onSaveChange } from './meta';
import { platform, requestPersistentStorage } from './platform';
import { registerServiceWorker, selectPlatform } from './platform/select';
import { flow, initFlow } from './scenes/flow';
import { GameScene } from './scenes/GameScene';
import { applySettings, bindWasdNav, isUiScene, MenuScene, setMinHitSize } from './ui';
import { setTextFieldHost } from './ui/textField';

const canvas = document.getElementById('game');
if (!(canvas instanceof HTMLCanvasElement)) throw new Error('#game canvas missing');

const display = new Display(canvas, flags.h);
const renderer = new CanvasRenderer(display.ctx);
display.onResize((l) => {
  renderer.offsetY = l.playfieldOffsetY;
  setHudViewport(l);
  // Menu tap targets stay at least 44 CSS px on every display.
  setMinHitSize((44 * l.dpr * l.logicalW) / l.destW);
});

const scenes = new SceneManager();
attachInput(display);
input.onPointer = (e) => scenes.pointer(e);
initFlow(scenes);
// Menu keys go to whichever scene is on top; GameScene takes pause via `pauseRequested`.
input.onUi = (e) => {
  const top = scenes.top;
  if (isUiScene(top)) top.onUi(e);
};
bindWasdNav((dx, dy) => {
  const top = scenes.top;
  if (isUiScene(top)) top.onUi({ kind: 'nav', dx, dy });
});
// DOM text fields (names, city search, journal pages) are laid over this canvas.
setTextFieldHost({ canvas, layout: () => display.layout });

const perf = new DebugOverlay();
const currentWorld = () => GameScene.current?.world ?? null;

// The dev hooks contract (docs/tech-stack.md → "Dev hooks"): e2e, store screenshots
// and ad capture drive the game through these, so keep their names and shapes.
if (import.meta.env.DEV) {
  const hooks = window as unknown as { __scene: unknown; __game: unknown; __save: unknown };
  /** Logical buffer px → the CSS px to click. */
  const css = (v: number, dest: number): number => {
    const l = display.layout;
    return (dest + v * l.scale) / l.dpr;
  };
  hooks.__scene = {
    name: (): string => scenes.top?.constructor.name ?? '',
    depth: (): number => scenes.depth,
    items: () => {
      const top = scenes.top;
      if (!(top instanceof MenuScene)) return [];
      const l = display.layout;
      return top.menuItems().map(({ id, x, y, w, h }) => ({
        id,
        x,
        y,
        w,
        h,
        cssX: css(x + w / 2, l.destX),
        cssY: css(y + h / 2, l.destY),
      }));
    },
    /** Buffer px (what `items()` and a scene's own rects are in) → the CSS px to tap. */
    point: (x: number, y: number) => {
      const l = display.layout;
      return { cssX: css(x, l.destX), cssY: css(y, l.destY) };
    },
    flow,
  };
  hooks.__game = {
    /** The run's world, also while a pause or results overlay is on top of it; null in menus. */
    get world() {
      return currentWorld();
    },
    /** Playfield px → the CSS px to tap (cards and options are laid out in playfield px). */
    point: (x: number, y: number) => {
      const l = display.layout;
      return { cssX: css(x, l.destX), cssY: css(y + l.playfieldOffsetY, l.destY) };
    },
    /** CSS-px centre of the HUD's pause button. */
    pause: () => {
      const l = display.layout;
      const hit = hudLayout().pauseHit;
      return { cssX: css(hit.x + hit.w / 2, l.destX), cssY: css(hit.y + hit.h / 2, l.destY) };
    },
    /**
     * The card on screen as the card view lays it out: its phase and where to tap the
     * card, each option and CONTINUE (CSS px). Null with no card up.
     */
    card: () => {
      const w = currentWorld();
      const v = w ? viewLayout(w) : null;
      if (!v) return null;
      const l = display.layout;
      const at = (r: { x: number; y: number; w: number; h: number }) => ({
        cssX: css(r.x + r.w / 2, l.destX),
        cssY: css(r.y + r.h / 2, l.destY),
      });
      return {
        phase: v.phase,
        card: at(v.card),
        options: v.options.map(at),
        cont: v.cont ? at(v.cont) : null,
      };
    },
  };
  /** The save as it stands (read-only), for tests that assert on XP, progress or settings. */
  hooks.__save = () => getSave();
}
if (flags.perf) {
  (window as unknown as { __perf: unknown }).__perf = Object.assign(
    () => perf.stats(currentWorld()),
    { reset: () => perf.reset() },
  );
}

const loop = new Loop({
  update(dt) {
    const t0 = performance.now();
    scenes.update(dt);
    input.endTick();
    perf.recordTick(performance.now() - t0);
  },
  render(alpha) {
    const t0 = performance.now();
    scenes.render(renderer, alpha);
    if (flags.debug) perf.draw(renderer, currentWorld());
    display.present();
    const now = performance.now();
    perf.recordFrame(now - t0, now);
  },
});

// Native shell: swap in Capacitor services before anything subscribes to the platform.
await selectPlatform();
// Fires on load and on every change, so saved volumes reach the mixer before any sound.
onSaveChange((save) => applySettings(save.settings));
applySettings(getSettings());

// Page hidden on the web, App.pause in the native shell: a run in progress gets the pause menu.
platform.lifecycle.onPause(() => {
  const top = scenes.top;
  if (top instanceof GameScene) top.pauseNow();
});
if (platform.kind === 'native') {
  platform.lifecycle.onPause(() => loop.pause());
  platform.lifecycle.onResume(() => syncLifecycle());
} else {
  // localStorage is best-effort storage; this lowers the odds of the save being evicted.
  void requestPersistentStorage();
}

// Pause whenever the page is hidden; resume() discards the elapsed time.
function syncLifecycle(): void {
  if (document.visibilityState === 'hidden') loop.pause();
  else if (loop.paused) loop.resume();
}
document.addEventListener('visibilitychange', syncLifecycle);
window.addEventListener('pagehide', () => loop.pause());
window.addEventListener('pageshow', syncLifecycle);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
// Unlocks audio on the first gesture and suspends it with the page lifecycle.
installAudio();
if (flags.mute) setMuted(true);

// BootScene loads the save, then goes to the title (or straight into a reading or a
// screen: `?lesson=`, `?t=`, `?scene=`).
flow.boot();
loop.start();
registerServiceWorker();
