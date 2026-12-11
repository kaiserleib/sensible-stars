// The one place the app uses the DOM for input: a real <input> (or <textarea>) laid over
// a buffer-space rect, so phones bring up their keyboard and desktop gets a caret,
// selection and paste for free. Everything else on screen is canvas.
import type { Layout } from '../engine/display';
import { DUSK, GOLD, PAPER, PLUM } from '../gfx/palette';

export interface FieldRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The part of the display layout the field needs (`Display.layout` satisfies it). */
export type FieldLayout = Pick<Layout, 'scale' | 'dpr' | 'destX' | 'destY' | 'logicalH'>;

/** Where fields are laid out: the canvas they sit over and how buffer px map onto it. */
export interface TextFieldHost {
  readonly canvas: HTMLElement;
  layout(): FieldLayout;
}

export interface TextFieldOpts {
  /** Buffer px (not playfield px). */
  rect: Readonly<FieldRect>;
  value?: string;
  maxLength: number;
  placeholder?: string;
  /** Applied to the whole value on every input event. */
  filter?: (raw: string) => string;
  testId: string;
  /** A <textarea>: Enter is a newline and `onSubmit` is never called. */
  multiline?: boolean;
  /** Phone keyboards capitalise each word by default (names, cities). */
  autocapitalize?: 'words' | 'sentences' | 'none';
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  /** The field stays open after a blur; the caller decides whether to `close()`. */
  onBlur?: (value: string) => void;
}

/** iOS zooms the page when a focused input's font is smaller than this. */
export const MIN_FONT_CSS = 16;
/** Cap height of the `ui` bitmap font, buffer px. */
const CAP_ROWS = 6;
/** Cap height over em size for the monospace stack below (SF Mono, Menlo, Roboto Mono). */
const CAP_RATIO = 0.7;
const FONT_STACK = 'ui-monospace, Menlo, Consolas, "Roboto Mono", "Liberation Mono", monospace';
const LINE_HEIGHT = 1.3;
const CLASS = 'canvas-field';

/** Curly quotes and dashes that phone keyboards substitute, folded to what the font draws. */
const FOLDS: readonly (readonly [RegExp, string])[] = [
  [/[‘’ʼ]/g, "'"],
  [/[‐-―]/g, '-'],
];

/**
 * The name rule (docs/design.md → "People"): letters, digits, space, `'` and `-`, no
 * leading space. Accented letters are folded to plain ones rather than refused, since the
 * bitmap font is ASCII and a keystroke that does nothing reads as a broken keyboard.
 */
export function nameFilter(raw: string): string {
  let s = raw.normalize('NFD').replace(/[̀-ͯ]/g, '');
  for (const [re, to] of FOLDS) s = s.replace(re, to);
  return s
    .replace(/[^A-Za-z0-9 '-]/g, '')
    .replace(/^ +/, '')
    .replace(/ {2,}/g, ' ');
}

/** What the field will hold for `raw`: filtered, then cut to `maxLength`. */
export function applyInput(
  raw: string,
  maxLength: number,
  filter?: (raw: string) => string,
): string {
  const v = filter ? filter(raw) : raw;
  return v.length > maxLength ? v.slice(0, maxLength) : v;
}

export interface FieldCss {
  left: number;
  top: number;
  /** Unscaled box size: multiply by `zoom` for what it covers on screen. */
  width: number;
  height: number;
  fontPx: number;
  /** CSS transform scale; under 1 when the text had to stay at 16 px to stop iOS zooming. */
  zoom: number;
}

const round2 = (v: number): number => Math.round(v * 100) / 100;

/**
 * CSS px for a buffer rect. `originLeft/Top` is the canvas's top-left in the viewport.
 * The same mapping as main.ts's `__scene.items()`: (dest + v * scale) / dpr.
 */
export function fieldCss(
  rect: Readonly<FieldRect>,
  l: FieldLayout,
  originLeft = 0,
  originTop = 0,
): FieldCss {
  const k = l.scale / l.dpr;
  const want = (CAP_ROWS * k) / CAP_RATIO;
  const zoom = want < MIN_FONT_CSS ? want / MIN_FONT_CSS : 1;
  return {
    left: round2(originLeft + l.destX / l.dpr + rect.x * k),
    top: round2(originTop + l.destY / l.dpr + rect.y * k),
    width: round2((rect.w * k) / zoom),
    height: round2((rect.h * k) / zoom),
    fontPx: round2(Math.max(want, MIN_FONT_CSS)),
    zoom: Math.round(zoom * 1000) / 1000,
  };
}

/** Buffer y of a viewport-space CSS y (the bottom of what the keyboard leaves visible). */
export function visibleBufferHeight(l: FieldLayout, cssBottom: number, originTop = 0): number {
  const y = ((cssBottom - originTop) * l.dpr - l.destY) / l.scale;
  return Math.max(0, Math.min(l.logicalH, y));
}

let host: TextFieldHost | null = null;
let current: TextField | null = null;

function claim(f: TextField): void {
  current = f;
}

/** main.ts (and any tools page) names the canvas once, before a field is opened. */
export function setTextFieldHost(h: TextFieldHost | null): void {
  if (current) current.close();
  host = h;
}

/** The field that is open now, if any (only one ever is). */
export function openTextField(): TextField | null {
  return current;
}

/**
 * Height of the buffer still visible above the on-screen keyboard, buffer px; the whole
 * buffer when there is no keyboard (or no `visualViewport`).
 */
export function viewportHeight(): number {
  if (!host) return 0;
  const l = host.layout();
  const vv = window.visualViewport;
  const bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
  return visibleBufferHeight(l, bottom, host.canvas.getBoundingClientRect().top);
}

// Injected rather than kept in index.html so the gallery and other tools pages get it
// too, and the colours come from the palette.
function ensureStyle(): void {
  const id = `${CLASS}-style`;
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = `
.${CLASS} {
  position: fixed; z-index: 10; box-sizing: border-box; margin: 0; padding: 0;
  border: 0; border-radius: 0; outline: none; background: transparent;
  color: ${PAPER.light}; caret-color: ${GOLD.light};
  font-family: ${FONT_STACK}; font-weight: 400; letter-spacing: 0;
  transform-origin: 0 0; resize: none; overflow: hidden;
  -webkit-appearance: none; appearance: none;
  -webkit-user-select: text; user-select: text;
  -webkit-tap-highlight-color: transparent; touch-action: manipulation;
}
textarea.${CLASS} {
  overflow-y: auto; white-space: pre-wrap; overflow-wrap: break-word;
  overscroll-behavior: contain; touch-action: pan-y; scrollbar-width: none;
}
textarea.${CLASS}::-webkit-scrollbar { display: none; }
.${CLASS}::placeholder { color: ${DUSK.light}; opacity: 1; }
.${CLASS}::selection { background: ${PLUM.light}; color: ${PAPER.hot}; }
.${CLASS}::-ms-clear, .${CLASS}::-webkit-search-cancel-button { display: none; }
`;
  document.head.appendChild(style);
}

type FieldElement = HTMLInputElement | HTMLTextAreaElement;

/** The wrapping form's action: a path Chromium's autofill reads as "a search form". */
export const SEARCH_ACTION = 'search';

/** The form is never sent anywhere: Enter is handled by the field's own key handler. */
const stopSubmit = (e: Event): void => e.preventDefault();

export class TextField {
  private el: FieldElement | null = null;
  private form: HTMLFormElement | null = null;
  private opts: TextFieldOpts | null = null;
  private readonly rect: FieldRect = { x: 0, y: 0, w: 0, h: 0 };
  private last = '';
  private css = '';

  get isOpen(): boolean {
    return this.el !== null;
  }

  get value(): string {
    return this.el ? this.el.value : this.last;
  }

  set value(v: string) {
    const o = this.opts;
    this.last = o ? applyInput(v, o.maxLength, o.filter) : v;
    if (this.el) this.el.value = this.last;
  }

  /** Call from the tap that opens it: phones only raise the keyboard inside a gesture. */
  open(opts: TextFieldOpts): void {
    if (!host) throw new Error('TextField: no host (setTextFieldHost)');
    if (current) current.close();
    ensureStyle();
    const el = document.createElement(opts.multiline ? 'textarea' : 'input');
    if (!opts.multiline) (el as HTMLInputElement).type = 'text';
    el.className = CLASS;
    el.maxLength = opts.maxLength;
    el.placeholder = opts.placeholder ?? '';
    el.spellcheck = false;
    el.setAttribute('autocapitalize', opts.autocapitalize ?? 'words');
    el.setAttribute('autocomplete', 'off');
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('spellcheck', 'false');
    el.setAttribute('enterkeyhint', opts.multiline ? 'enter' : 'done');
    el.setAttribute('data-testid', opts.testId);
    el.setAttribute('aria-label', opts.placeholder ?? opts.testId);

    this.el = el;
    this.opts = opts;
    this.css = '';
    this.value = opts.value ?? '';
    this.setRect(opts.rect);

    el.addEventListener('input', this.onInput);
    el.addEventListener('keydown', this.onKeyDown);
    el.addEventListener('keyup', stop);
    el.addEventListener('keypress', stop);
    el.addEventListener('blur', this.onBlur);
    host.canvas.addEventListener('pointerdown', this.onCanvasDown);
    window.addEventListener('resize', this.layout);
    window.visualViewport?.addEventListener('resize', this.layout);
    // The field sits in a form that says it is a search box. Chromium's autofill asks
    // Google's servers what kind of form it is looking at whenever a page shows a text
    // field (in the Android app that is a request to content-autofill.googleapis.com made
    // in the app's name), and it leaves search forms alone. Nothing here is a form to
    // fill in, and the app promises to send nothing. Checked on Android System WebView
    // 133: docs/mobile.md → "No network".
    const form = document.createElement('form');
    form.action = SEARCH_ACTION;
    form.noValidate = true;
    form.setAttribute('autocomplete', 'off');
    form.setAttribute('role', 'presentation');
    form.addEventListener('submit', stopSubmit);
    form.appendChild(el);
    this.form = form;
    document.body.appendChild(form);
    claim(this);

    el.focus({ preventScroll: true });
    const end = el.value.length;
    el.setSelectionRange(end, end);
  }

  /** Removes the element. Does not call `onBlur`. */
  close(): void {
    const el = this.el;
    if (!el) return;
    this.last = el.value;
    el.removeEventListener('input', this.onInput);
    el.removeEventListener('keydown', this.onKeyDown);
    el.removeEventListener('keyup', stop);
    el.removeEventListener('keypress', stop);
    el.removeEventListener('blur', this.onBlur);
    host?.canvas.removeEventListener('pointerdown', this.onCanvasDown);
    window.removeEventListener('resize', this.layout);
    window.visualViewport?.removeEventListener('resize', this.layout);
    this.el = null;
    this.opts = null;
    if (current === this) current = null;
    this.form?.removeEventListener('submit', stopSubmit);
    this.form?.remove();
    this.form = null;
    el.remove();
  }

  focus(): void {
    this.el?.focus({ preventScroll: true });
  }

  blur(): void {
    this.el?.blur();
  }

  setRect(rect: Readonly<FieldRect>): void {
    this.rect.x = rect.x;
    this.rect.y = rect.y;
    this.rect.w = rect.w;
    this.rect.h = rect.h;
    this.layout();
  }

  /** Cheap to call every frame: styles are written only when the CSS rect changed. */
  readonly layout = (): void => {
    const el = this.el;
    if (!el || !host) return;
    const o = host.canvas.getBoundingClientRect();
    const c = fieldCss(this.rect, host.layout(), o.left, o.top);
    const key = `${c.left},${c.top},${c.width},${c.height},${c.fontPx},${c.zoom}`;
    if (key === this.css) return;
    this.css = key;
    const s = el.style;
    s.left = `${c.left}px`;
    s.top = `${c.top}px`;
    s.width = `${c.width}px`;
    s.height = `${c.height}px`;
    s.fontSize = `${c.fontPx}px`;
    s.lineHeight = this.opts?.multiline ? `${LINE_HEIGHT}` : `${c.height}px`;
    s.transform = c.zoom === 1 ? '' : `scale(${c.zoom})`;
  };

  viewportHeight(): number {
    return viewportHeight();
  }

  private readonly onInput = (): void => {
    const el = this.el;
    const o = this.opts;
    if (!el || !o) return;
    const raw = el.value;
    const v = applyInput(raw, o.maxLength, o.filter);
    if (v !== raw) {
      // Keep the caret where the typing was, not at the end.
      const caret = Math.max(0, (el.selectionStart ?? raw.length) - (raw.length - v.length));
      el.value = v;
      el.setSelectionRange(caret, caret);
    }
    this.last = v;
    o.onChange?.(v);
  };

  private readonly onKeyDown = (ev: Event): void => {
    const e = ev as KeyboardEvent;
    // The game's key handlers listen on window: nothing typed here may reach them.
    e.stopPropagation();
    const el = this.el;
    if (!el || e.isComposing) return;
    if (e.key === 'Escape') {
      el.blur();
    } else if (e.key === 'Enter' && !this.opts?.multiline) {
      e.preventDefault();
      this.opts?.onSubmit?.(el.value);
      // onSubmit may have closed the field.
      if (this.el === el) el.blur();
    }
  };

  private readonly onBlur = (): void => {
    if (this.el) this.opts?.onBlur?.(this.el.value);
  };

  // The canvas swallows pointer defaults, so a tap on it would not move focus by itself.
  private readonly onCanvasDown = (): void => {
    this.el?.blur();
  };
}

function stop(e: Event): void {
  e.stopPropagation();
}
