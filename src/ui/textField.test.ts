import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { computeLayout } from '../engine/display';
import {
  applyInput,
  fieldCss,
  MIN_FONT_CSS,
  nameFilter,
  openTextField,
  SEARCH_ACTION,
  setTextFieldHost,
  TextField,
  viewportHeight,
  visibleBufferHeight,
} from './textField';

describe('nameFilter', () => {
  it('keeps letters, digits, spaces, apostrophes and hyphens', () => {
    expect(nameFilter("Mary-Jo O'Neil 2")).toBe("Mary-Jo O'Neil 2");
    expect(nameFilter('J@ne! <3 _x_')).toBe('Jne 3 x');
  });

  it('drops leading spaces and doubled ones', () => {
    expect(nameFilter('  Sol')).toBe('Sol');
    expect(nameFilter(' ')).toBe('');
    expect(nameFilter('Sol  B')).toBe('Sol B');
    expect(nameFilter('Sol ')).toBe('Sol ');
  });

  it('folds what a phone keyboard substitutes', () => {
    expect(nameFilter('Zoë')).toBe('Zoe');
    expect(nameFilter('O’Neil')).toBe("O'Neil");
    expect(nameFilter('Ann–Marie')).toBe('Ann-Marie');
  });
});

describe('applyInput', () => {
  it('cuts to maxLength after filtering', () => {
    expect(applyInput('!!Bartholomew the 3rd', 12, nameFilter)).toBe('Bartholomew ');
    expect(applyInput('abc', 12)).toBe('abc');
    expect(applyInput('x'.repeat(2500), 2000)).toHaveLength(2000);
  });
});

describe('fieldCss', () => {
  const rect = { x: 20, y: 100, w: 200, h: 16 };

  it('maps a buffer rect at an integer scale', () => {
    // 480×800 CSS at dpr 2: scale 4 device px, so 2 CSS px per buffer px.
    const l = computeLayout(480, 800, 2);
    expect(l.integerScale).toBe(true);
    const c = fieldCss(rect, l);
    expect(c).toMatchObject({ left: 40, top: 200, width: 400, height: 32, zoom: 1 });
    expect(c.fontPx).toBeCloseTo(17.14, 2);
  });

  it('maps it at a fractional scale with letterboxing and a canvas offset', () => {
    // Wider than tall enough: bars left and right.
    const l = computeLayout(500, 600, 1);
    expect(l.integerScale).toBe(false);
    expect(l.destX).toBeGreaterThan(0);
    const k = l.scale;
    const c = fieldCss(rect, l, 7, 11);
    const zoom = c.zoom;
    expect(c.left).toBeCloseTo(7 + l.destX + 20 * k, 1);
    expect(c.top).toBeCloseTo(11 + l.destY + 100 * k, 1);
    expect(c.width * zoom).toBeCloseTo(200 * k, 0);
    expect(c.height * zoom).toBeCloseTo(16 * k, 0);
  });

  it('never sets a font under 16 CSS px: small screens scale the element instead', () => {
    for (const [w, h, dpr] of [
      [320, 568, 2],
      [360, 740, 3],
      [375, 667, 2],
      [390, 844, 3],
      [412, 915, 2.625],
      [430, 932, 3],
      [768, 1024, 2],
    ] as const) {
      const l = computeLayout(w, h, dpr);
      const c = fieldCss(rect, l);
      const k = l.scale / l.dpr;
      expect(c.fontPx).toBeGreaterThanOrEqual(MIN_FONT_CSS);
      // What the text measures on screen still tracks the canvas scale.
      expect(c.fontPx * c.zoom).toBeCloseTo((6 * k) / 0.7, 1);
      expect(c.width * c.zoom).toBeCloseTo(200 * k, 0);
      if (c.zoom < 1) expect(c.fontPx).toBe(MIN_FONT_CSS);
    }
  });
});

describe('visibleBufferHeight', () => {
  it('is the whole buffer with no keyboard and less with one', () => {
    const l = computeLayout(390, 844, 3);
    expect(visibleBufferHeight(l, 844)).toBe(l.logicalH);
    const half = visibleBufferHeight(l, 500);
    expect(half).toBeCloseTo((500 * 3 - l.destY) / l.scale, 5);
    expect(half).toBeLessThan(l.logicalH);
    expect(visibleBufferHeight(l, -50)).toBe(0);
  });
});

// A DOM just big enough for the field: the test environment is node.
type Listener = (e: FakeEvent) => void;
interface FakeEvent {
  type: string;
  key?: string;
  isComposing?: boolean;
  stopped: boolean;
  prevented: boolean;
  stopPropagation(): void;
  preventDefault(): void;
}

class FakeTarget {
  readonly listeners = new Map<string, Set<Listener>>();
  addEventListener(type: string, fn: Listener): void {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(fn);
  }
  removeEventListener(type: string, fn: Listener): void {
    this.listeners.get(type)?.delete(fn);
  }
  fire(type: string, init: Partial<FakeEvent> = {}): FakeEvent {
    const e: FakeEvent = {
      type,
      stopped: false,
      prevented: false,
      stopPropagation() {
        this.stopped = true;
      },
      preventDefault() {
        this.prevented = true;
      },
      ...init,
    };
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn(e);
    return e;
  }
  count(): number {
    let n = 0;
    for (const s of this.listeners.values()) n += s.size;
    return n;
  }
}

class FakeElement extends FakeTarget {
  readonly attrs = new Map<string, string>();
  readonly style: Record<string, string> = {};
  readonly children: FakeElement[] = [];
  parent: FakeElement | null = null;
  id = '';
  className = '';
  type = '';
  value = '';
  placeholder = '';
  maxLength = -1;
  spellcheck = true;
  textContent = '';
  selectionStart = 0;
  focused = false;
  rect = { left: 0, top: 0 };
  constructor(readonly tag: string) {
    super();
  }
  setAttribute(k: string, v: string): void {
    this.attrs.set(k, v);
  }
  appendChild(c: FakeElement): void {
    c.parent = this;
    this.children.push(c);
  }
  remove(): void {
    const p = this.parent;
    if (p) p.children.splice(p.children.indexOf(this), 1);
    this.parent = null;
  }
  focus(): void {
    this.focused = true;
  }
  blur(): void {
    if (!this.focused) return;
    this.focused = false;
    this.fire('blur');
  }
  setSelectionRange(a: number): void {
    this.selectionStart = a;
  }
  getBoundingClientRect(): { left: number; top: number } {
    return this.rect;
  }
  /** What a keystroke does: the browser changes the value, then fires `input`. */
  type_(v: string): void {
    this.value = v;
    this.selectionStart = v.length;
    this.fire('input');
  }
}

describe('TextField', () => {
  let body: FakeElement;
  let head: FakeElement;
  let canvas: FakeElement;
  let win: FakeTarget & { innerHeight: number; visualViewport?: unknown };
  let layout = computeLayout(480, 800, 2);

  // The field sits inside its wrapping form.
  const el = (): FakeElement => body.children[0]?.children[0] as FakeElement;
  const base = { rect: { x: 20, y: 100, w: 200, h: 16 }, maxLength: 12, testId: 'field-name' };

  beforeEach(() => {
    body = new FakeElement('body');
    head = new FakeElement('head');
    canvas = new FakeElement('canvas');
    win = Object.assign(new FakeTarget(), { innerHeight: 800 });
    layout = computeLayout(480, 800, 2);
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', {
      body,
      head,
      createElement: (tag: string) => new FakeElement(tag),
      getElementById: (id: string) => head.children.find((c) => c.id === id) ?? null,
    });
    setTextFieldHost({ canvas: canvas as unknown as HTMLElement, layout: () => layout });
  });

  afterEach(() => {
    setTextFieldHost(null);
    vi.unstubAllGlobals();
  });

  it('opens an input over the rect with the attributes phones need', () => {
    const f = new TextField();
    f.open({ ...base, value: 'Juniper', placeholder: 'NAME' });
    expect(f.isOpen).toBe(true);
    expect(openTextField()).toBe(f);
    const e = el();
    expect(e.tag).toBe('input');
    expect(e.type).toBe('text');
    expect(e.value).toBe('Juniper');
    expect(e.maxLength).toBe(12);
    expect(e.focused).toBe(true);
    expect(Object.fromEntries(e.attrs)).toMatchObject({
      autocapitalize: 'words',
      autocomplete: 'off',
      autocorrect: 'off',
      spellcheck: 'false',
      enterkeyhint: 'done',
      'data-testid': 'field-name',
    });
    expect(e.style).toMatchObject({ left: '40px', top: '200px', width: '400px', height: '32px' });
    expect(head.children).toHaveLength(1);
  });

  it('filters and cuts every input event, and reports the result', () => {
    const onChange = vi.fn();
    const f = new TextField();
    f.open({ ...base, filter: nameFilter, onChange });
    el().type_(' J@ne');
    expect(el().value).toBe('Jne');
    expect(el().selectionStart).toBe(3);
    el().type_('Bartholomew the Third');
    expect(f.value).toBe('Bartholomew ');
    expect(onChange.mock.calls).toEqual([['Jne'], ['Bartholomew ']]);
  });

  it('keeps keys from the game, submits on Enter and blurs', () => {
    const onSubmit = vi.fn();
    const onBlur = vi.fn();
    const f = new TextField();
    f.open({ ...base, value: 'Sol', onSubmit, onBlur });
    for (const type of ['keydown', 'keyup', 'keypress']) {
      expect(el().fire(type, { key: 'p' }).stopped).toBe(true);
    }
    expect(onSubmit).not.toHaveBeenCalled();
    el().fire('keydown', { key: 'Enter', isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();
    const e = el().fire('keydown', { key: 'Enter' });
    expect(e.prevented).toBe(true);
    expect(onSubmit).toHaveBeenCalledWith('Sol');
    expect(onBlur).toHaveBeenCalledWith('Sol');
    expect(f.isOpen).toBe(true);
    expect(el().focused).toBe(false);
  });

  it('blurs on a tap on the canvas and on Escape', () => {
    const onBlur = vi.fn();
    const f = new TextField();
    f.open({ ...base, onBlur });
    canvas.fire('pointerdown');
    expect(onBlur).toHaveBeenCalledTimes(1);
    f.focus();
    el().fire('keydown', { key: 'Escape' });
    expect(onBlur).toHaveBeenCalledTimes(2);
  });

  it('wraps the field in a search form that is never submitted', () => {
    const f = new TextField();
    f.open({ ...base });
    const form = body.children[0] as FakeElement & { action?: string };
    expect(form.tag).toBe('form');
    expect(form.action).toBe(SEARCH_ACTION);
    expect(form.fire('submit').prevented).toBe(true);
    f.close();
    expect(body.children).toHaveLength(0);
    expect(form.count()).toBe(0);
  });

  it('keeps one field open at a time and cleans up after itself', () => {
    const blurA = vi.fn();
    const a = new TextField();
    const b = new TextField();
    a.open({ ...base, value: 'one', onBlur: blurA });
    b.open({ ...base, value: 'two', testId: 'field-city' });
    expect(a.isOpen).toBe(false);
    expect(a.value).toBe('one');
    expect(blurA).not.toHaveBeenCalled();
    expect(body.children).toHaveLength(1);
    expect(el().attrs.get('data-testid')).toBe('field-city');
    b.close();
    expect(body.children).toHaveLength(0);
    expect(openTextField()).toBeNull();
    expect(canvas.count()).toBe(0);
    expect(win.count()).toBe(0);
    expect(head.children).toHaveLength(1);
  });

  it('writes styles only when the CSS rect changes, and follows a resize', () => {
    const f = new TextField();
    f.open(base);
    const style = el().style;
    style.left = 'untouched';
    f.layout();
    expect(style.left).toBe('untouched');
    f.setRect({ x: 30, y: 100, w: 200, h: 16 });
    expect(style.left).toBe('60px');
    layout = computeLayout(360, 740, 3);
    win.fire('resize');
    expect(style.fontSize).toBe('16px');
    expect(style.transform).toMatch(/^scale\(0\.\d+\)$/);
    canvas.rect = { left: 0, top: 50 };
    f.layout();
    expect(parseFloat(style.top!)).toBeCloseTo(50 + layout.destY / 3 + (100 * layout.scale) / 3, 1);
  });

  it('opens a textarea for many lines: Enter is a newline, every change is reported', () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const f = new TextField();
    f.open({
      rect: { x: 12, y: 60, w: 216, h: 200 },
      maxLength: 2000,
      testId: 'field-page',
      multiline: true,
      onChange,
      onSubmit,
    });
    const e = el();
    expect(e.tag).toBe('textarea');
    expect(e.attrs.get('enterkeyhint')).toBe('enter');
    expect(e.attrs.get('data-testid')).toBe('field-page');
    const enter = e.fire('keydown', { key: 'Enter' });
    expect(enter.prevented).toBe(false);
    expect(enter.stopped).toBe(true);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(e.focused).toBe(true);
    e.type_('line one\nline two');
    e.type_('y'.repeat(2400));
    expect(f.value).toHaveLength(2000);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('reports the buffer height the keyboard leaves', () => {
    const f = new TextField();
    f.open(base);
    expect(f.viewportHeight()).toBe(layout.logicalH);
    win.visualViewport = {
      offsetTop: 0,
      height: 400,
      addEventListener() {},
      removeEventListener() {},
    };
    expect(viewportHeight()).toBeCloseTo((400 * 2 - layout.destY) / layout.scale, 5);
  });
});
