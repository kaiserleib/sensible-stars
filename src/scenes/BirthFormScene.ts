import { BIRTH_YEAR_MAX, BIRTH_YEAR_MIN } from '../content/zodiac';
import type { ScenePointer } from '../engine/scene';
import { measure } from '../gfx/font';
import { DUSK, GOLD as GOLD_RAMP, NIGHT, PAPER } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { hasSprite } from '../gfx/sprite';
import { wrapText } from '../gfx/wrap';
import { input } from '../input';
import {
  addPerson,
  getSave,
  getSettings,
  noonMs,
  people,
  player,
  today,
  updatePerson,
} from '../meta';
import type { City } from '../places';
import { NAME_MAX, PERSON_KINDS, type Person } from '../sim/types';
import {
  BANDS_GOLD,
  dim,
  DIM,
  drawBigText,
  drawButton,
  drawPanel,
  MenuScene,
  sfx,
  TEXT,
  textY,
  type ButtonOpts,
  type MenuItem,
} from '../ui';
import {
  daysInMonth,
  HOLD_FAST_AFTER,
  HOLD_RATE,
  inside,
  ring,
  Stepper,
  tickSfx,
} from '../ui/stepper';
import { nameFilter, TextField, type FieldRect } from '../ui/textField';
import { Toggle } from '../ui/toggle';
import {
  changed,
  formatOffset,
  fromPerson,
  hasLessons,
  joinCoord,
  KIND_LABELS,
  LAT_MAX,
  LON_MAX,
  maxYear,
  MONTHS,
  newModel,
  OFFSET_HINT,
  OFFSET_MAX,
  OFFSET_MIN,
  OFFSET_STEP,
  PLACE_HINT,
  problem,
  restartQuestion,
  resultLabels,
  setDate,
  splitCoord,
  to12,
  to24,
  toPerson,
  ymdOf,
  type FormModel,
  type Ymd,
} from './birthFormModel';
import { flow, type BirthFormData } from './flow';

type Places = typeof import('../places');

const X = 12;
const W = 216;
const FIELD_H = 22;
/** A section's label sits this far above its control. */
const LABEL_H = 10;
const STEP_H = 28;
const DATE_H = 68;
const RESULT_H = 20;
const RESULT_MAX = 6;
/** The longest city search worth typing. */
const QUERY_MAX = 32;
/** Drag further than this and the press is a scroll, not a tap. */
const TAP_SLOP = 6;
/** Held past `HOLD_FAST_AFTER`, the long steppers go by this much a step. */
const BIG_STEP = 10;
const CONFIRM_H = 112;
const SMALL = { color: DUSK.hot, font: 'small', shadow: false } as const;
const pad2 = (v: number): string => String(v).padStart(2, '0');
const tenth = (v: number): string => `.${v}`;

interface StepEntry {
  id: string;
  s: Stepper;
  /** Year and whole degrees: a long way to go, so a long hold steps by ten. */
  big: boolean;
}

/** `text`, cut with ".." to fit `width` px of the ui font. */
function fit(text: string, width: number): string {
  if (measure(text) <= width) return text;
  let s = text;
  while (s.length > 1 && measure(s + '..') > width) s = s.slice(0, -1);
  return s + '..';
}

/** The DOM field's rect inside its box. */
function inner(b: Readonly<FieldRect>): FieldRect {
  return { x: b.x + 6, y: b.y + 2, w: b.w - 12, h: b.h - 4 };
}

/**
 * Name, date, time and place for the player or a person (`BirthFormData`). The form is
 * one column that scrolls. Every button is a menu item, so keys, taps and e2e reach each
 * one, and the two text fields are DOM inputs laid over their boxes.
 */
export class BirthFormScene extends MenuScene {
  private m: FormModel = newModel();
  private person: Person | null = null;
  private isPlayer = false;
  private onDone: (id: number | null) => void = () => flow.people();
  private now: Ymd = { year: 2000, month: 1, day: 1 };
  private clock24 = false;
  private alive = false;

  private readonly field = new TextField();
  private editing: 'name' | 'place' | null = null;
  private query = '';
  private places: Places | null = null;
  private loading = false;
  private results: City[] = [];
  private labels: string[] = [];

  private readonly kind = new Toggle({ labels: KIND_LABELS });
  private readonly ampm = new Toggle({ labels: ['AM', 'PM'] });
  private readonly latHemi = new Toggle({ labels: ['N', 'S'] });
  private readonly lonHemi = new Toggle({ labels: ['E', 'W'] });
  private readonly day: Stepper;
  private readonly month: Stepper;
  private readonly year: Stepper;
  private readonly hour: Stepper;
  private readonly minute: Stepper;
  private readonly latDeg: Stepper;
  private readonly latTenth: Stepper;
  private readonly lonDeg: Stepper;
  private readonly lonTenth: Stepper;
  private readonly offset: Stepper;
  private readonly entries: Record<string, StepEntry>;
  /** The steppers that take input now. */
  private readonly live: StepEntry[] = [];

  private held: StepEntry | null = null;
  private heldDir = 0;
  private heldPointer = -1;
  private holdT = 0;
  private bigT = 0;

  private scroll = 0;
  /** The scroll the items were last laid out at, whole px. */
  private placed = 0;
  private contentH = 0;
  /** Scroll kept reachable past the content's end, so the place row can sit at the top. */
  private pin = 0;
  private dragId = -1;
  private dragY0 = 0;
  private dragScroll0 = 0;
  private dragging = false;
  private dirty = true;

  private confirming = false;
  private issue: string | null = null;
  private hintRows: string[] = [];
  private offsetRows: string[] = [];
  private askRows: string[] = [];

  // Content-space y of each section's label (buffer y = this − scroll).
  private yName = 0;
  private yKind = 0;
  private yBorn = 0;
  private yTime = 0;
  private yPlace = 0;
  private yHint = 0;

  constructor() {
    super();
    const date = (): void => this.dateChanged();
    const time = (): void => this.timeChanged();
    const coords = (): void => this.coordsChanged();
    this.day = new Stepper({ min: 1, max: 31, wrap: true, vertical: true, onChange: date });
    this.month = new Stepper({
      min: 1,
      max: 12,
      wrap: true,
      vertical: true,
      format: (v) => MONTHS[v - 1] ?? '',
      onChange: date,
    });
    this.year = new Stepper({
      min: BIRTH_YEAR_MIN,
      max: BIRTH_YEAR_MAX,
      vertical: true,
      onChange: date,
    });
    this.hour = new Stepper({ min: 0, max: 23, wrap: true, onChange: time });
    this.minute = new Stepper({ min: 0, max: 59, wrap: true, format: pad2, onChange: time });
    this.latDeg = new Stepper({ min: 0, max: LAT_MAX / 10, onChange: coords });
    this.lonDeg = new Stepper({ min: 0, max: LON_MAX / 10, onChange: coords });
    this.latTenth = new Stepper({ min: 0, max: 9, wrap: true, format: tenth, onChange: coords });
    this.lonTenth = new Stepper({ min: 0, max: 9, wrap: true, format: tenth, onChange: coords });
    this.offset = new Stepper({
      min: OFFSET_MIN / OFFSET_STEP,
      max: OFFSET_MAX / OFFSET_STEP,
      format: (v) => formatOffset(v * OFFSET_STEP),
      onChange: coords,
    });
    this.entries = {
      day: { id: 'day', s: this.day, big: false },
      month: { id: 'month', s: this.month, big: false },
      year: { id: 'year', s: this.year, big: true },
      hour: { id: 'hour', s: this.hour, big: false },
      minute: { id: 'minute', s: this.minute, big: false },
      lat: { id: 'lat', s: this.latDeg, big: true },
      lat10: { id: 'lat10', s: this.latTenth, big: false },
      lon: { id: 'lon', s: this.lonDeg, big: true },
      lon10: { id: 'lon10', s: this.lonTenth, big: false },
      offset: { id: 'offset', s: this.offset, big: false },
    };
  }

  override enter(data?: unknown): void {
    const d = (data ?? {}) as BirthFormData;
    const id = d.personId ?? null;
    this.person = id === null ? null : (people().find((p) => p.id === id) ?? null);
    this.isPlayer = d.isPlayer ?? (this.person ? this.person.id === 0 : player() === null);
    if (d.onDone) this.onDone = d.onDone;
    this.m = this.person ? fromPerson(this.person) : newModel();
    this.now = ymdOf(new Date(noonMs(today())));
    this.clock24 = getSettings().clock24;
    this.alive = true;
    this.hintRows = wrapText(PLACE_HINT, W);
    this.offsetRows = wrapText(OFFSET_HINT, W);
    this.toWidgets();
    window.addEventListener('wheel', this.onWheel, { passive: true });
  }

  override exit(): void {
    this.alive = false;
    this.field.close();
    window.removeEventListener('wheel', this.onWheel);
  }

  /** The model → every widget (once, on entry; afterwards the widgets write the model). */
  private toWidgets(): void {
    const m = this.m;
    this.kind.index = PERSON_KINDS.indexOf(m.kind);
    // Someone saved with a later year (a clock set back since) keeps it.
    this.year.setRange(BIRTH_YEAR_MIN, Math.max(maxYear(this.now), m.year));
    this.year.value = m.year;
    this.month.value = m.month;
    this.day.setRange(1, daysInMonth(m.year, m.month));
    this.day.value = m.day;
    if (this.clock24) {
      this.hour.setRange(0, 23);
      this.hour.value = m.hour;
    } else {
      const t = to12(m.hour);
      this.hour.setRange(1, 12);
      this.hour.value = t.hour;
      this.ampm.index = t.pm ? 1 : 0;
    }
    this.minute.value = m.minute;
    const lat = splitCoord(m.latTenths);
    this.latDeg.value = lat.deg;
    this.latTenth.value = lat.tenth;
    this.latHemi.index = lat.negative ? 1 : 0;
    const lon = splitCoord(m.lonTenths);
    this.lonDeg.value = lon.deg;
    this.lonTenth.value = lon.tenth;
    this.lonHemi.index = lon.negative ? 1 : 0;
    this.offset.value = m.offsetMin / OFFSET_STEP;
  }

  private dateChanged(): void {
    setDate(this.m, this.day.value, this.month.value, this.year.value);
    this.day.setRange(1, daysInMonth(this.m.year, this.m.month));
    this.day.value = this.m.day;
    this.dirty = true;
  }

  private timeChanged(): void {
    this.m.hour = this.clock24 ? this.hour.value : to24(this.hour.value, this.ampm.index === 1);
    this.m.minute = this.minute.value;
  }

  private coordsChanged(): void {
    const m = this.m;
    const south = this.latHemi.index === 1;
    const west = this.lonHemi.index === 1;
    m.latTenths = joinCoord(this.latDeg.value, this.latTenth.value, south, LAT_MAX);
    m.lonTenths = joinCoord(this.lonDeg.value, this.lonTenth.value, west, LON_MAX);
    m.offsetMin = this.offset.value * OFFSET_STEP;
    // 90 and a tenth is not a latitude: show what was kept.
    this.latTenth.value = splitCoord(m.latTenths).tenth;
    this.lonTenth.value = splitCoord(m.lonTenths).tenth;
  }

  // --- Layout ---

  protected layout(_w: number, _h: number): void {
    this.arrange();
  }

  /** The part of the buffer a keyboard leaves in view while a field is open. */
  private visibleH(): number {
    if (!this.editing) return this.height;
    const v = this.field.viewportHeight();
    return v > 0 ? Math.min(this.height, v) : this.height;
  }

  private setScroll(v: number): void {
    const max = Math.max(0, this.contentH - this.visibleH(), this.pin);
    this.scroll = Math.max(0, Math.min(max, v));
  }

  /** Scrolls just enough to bring content rows `top..bottom` into view. */
  private reveal(top: number, bottom: number): void {
    const vis = this.visibleH();
    if (bottom - this.scroll > vis) this.setScroll(bottom - vis);
    if (top - this.scroll < 0) this.setScroll(top);
  }

  private add(items: MenuItem[], id: string, x: number, cy: number, w: number, h: number): void {
    items.push(this.button(id, x, cy - this.placed, w, h));
  }

  private stepper(
    items: MenuItem[],
    id: string,
    x: number,
    cy: number,
    w: number,
    h: number = STEP_H,
    live = true,
  ): void {
    const e = this.entries[id];
    if (!e) return;
    e.s.layout({ x, y: cy - this.placed, w, h });
    if (!live) return;
    this.live.push(e);
    // Plus first: on a vertical stepper it is the one on top.
    items.push({ id: `${id}.plus`, ...e.s.plus });
    items.push({ id: `${id}.minus`, ...e.s.minus });
  }

  private toggle(
    items: MenuItem[],
    id: string,
    t: Toggle,
    x: number,
    cy: number,
    w: number,
    live = true,
  ): void {
    t.layout({ x, y: cy - this.placed, w, h: FIELD_H });
    if (!live) return;
    for (let n = 0; n < t.labels.length; n++) items.push({ id: `${id}.${n}`, ...t.segment(n) });
  }

  /** Works out every row from the model and the scroll, and hands the menu its items. */
  private arrange(): void {
    this.dirty = false;
    this.placed = Math.round(this.scroll);
    this.issue = problem(this.m, this.now);
    const items: MenuItem[] = [];
    this.live.length = 0;
    const m = this.m;
    // The form is laid out under the confirmation too: it is still drawn there.
    const form: MenuItem[] = this.confirming ? [] : items;

    let y = 30;
    this.yName = y;
    this.add(form, 'name', X, y + LABEL_H, W, FIELD_H);
    y += LABEL_H + FIELD_H + 8;

    if (!this.isPlayer) {
      this.yKind = y;
      this.toggle(form, 'kind', this.kind, X, y + LABEL_H, W);
      y += LABEL_H + FIELD_H + 8;
    }

    this.yBorn = y;
    this.stepper(form, 'day', X, y + LABEL_H, 64, DATE_H);
    this.stepper(form, 'month', X + 76, y + LABEL_H, 64, DATE_H);
    this.stepper(form, 'year', X + 152, y + LABEL_H, 64, DATE_H);
    y += LABEL_H + DATE_H + 8;

    this.yTime = y;
    const known = m.timeKnown;
    if (this.clock24) {
      this.stepper(form, 'hour', X, y + LABEL_H, 104, STEP_H, known);
      this.stepper(form, 'minute', X + 112, y + LABEL_H, 104, STEP_H, known);
    } else {
      this.stepper(form, 'hour', X, y + LABEL_H, 76, STEP_H, known);
      this.stepper(form, 'minute', X + 80, y + LABEL_H, 76, STEP_H, known);
      this.toggle(form, 'ampm', this.ampm, X + 160, y + LABEL_H + 3, 56, known);
    }
    y += LABEL_H + STEP_H + 4;
    this.add(form, 'unknown', X, y, W, FIELD_H);
    y += FIELD_H + 8;

    this.yPlace = y;
    y += LABEL_H;
    if (m.manual) {
      y += LABEL_H;
      this.stepper(form, 'lat', X, y, 84);
      this.stepper(form, 'lat10', X + 88, y, 72);
      this.toggle(form, 'lath', this.latHemi, X + 164, y + 3, 52);
      y += STEP_H + 2 + LABEL_H;
      this.stepper(form, 'lon', X, y, 84);
      this.stepper(form, 'lon10', X + 88, y, 72);
      this.toggle(form, 'lonh', this.lonHemi, X + 164, y + 3, 52);
      y += STEP_H + 2 + LABEL_H;
      this.stepper(form, 'offset', X + 28, y, 160);
      y += STEP_H + 4;
      this.yHint = y;
      y += this.offsetRows.length * 10 + 4;
      this.add(form, 'search', X, y, W, FIELD_H);
      y += FIELD_H + 8;
    } else {
      if (m.place) {
        this.add(form, 'change', X + W - 62, y, 62, FIELD_H);
        y += FIELD_H + 4;
      } else {
        this.add(form, 'place', X, y, W, FIELD_H);
        y += FIELD_H + 2;
        for (let i = 0; i < this.results.length; i++) {
          this.add(form, `result.${i}`, X, y, W, RESULT_H);
          y += RESULT_H;
        }
        // Room for the "no city by that name" line.
        if (this.noMatch()) y += 12;
        y += 4;
      }
      this.yHint = y;
      y += this.hintRows.length * 10 + 4;
      this.add(form, 'manual', X, y, W, FIELD_H);
      y += FIELD_H + 8;
    }

    y += 12;
    this.add(form, 'save', X, y, 104, 24);
    this.add(form, 'cancel', X + 112, y, 104, 24);
    this.contentH = y + 24 + 10;

    if (this.confirming) {
      this.live.length = 0;
      const top = Math.floor((this.height - CONFIRM_H) / 2);
      items.push(this.button('keepBirth', 44, top + 50, 152, 22));
      items.push(this.button('changeBirth', 44, top + 78, 152, 22));
    }
    this.sync(items);
    if (this.editing) {
      const it = this.find(this.editing);
      if (it) this.field.setRect(inner(it));
      else this.closeField();
    }
  }

  /**
   * Gives the menu `next`. While the ids are the same the rects are moved in place: a
   * scroll, or a field closing under a finger, must not drop the press that is on its way up.
   */
  private sync(next: MenuItem[]): void {
    const cur = this.menu.items;
    let same = cur.length === next.length;
    for (let i = 0; same && i < next.length; i++) same = cur[i]?.id === next[i]?.id;
    if (!same) {
      this.menu.setItems(next);
      return;
    }
    for (let i = 0; i < next.length; i++) {
      const a = cur[i] as MenuItem;
      const b = next[i] as MenuItem;
      a.x = b.x;
      a.y = b.y;
      a.w = b.w;
      a.h = b.h;
    }
  }

  private find(id: string): MenuItem | undefined {
    const items = this.menu.items;
    for (let i = 0; i < items.length; i++) if (items[i]?.id === id) return items[i];
    return undefined;
  }

  private noMatch(): boolean {
    return this.places !== null && this.results.length === 0 && this.query.trim().length >= 2;
  }

  // --- The text fields ---

  private openField(which: 'name' | 'place'): void {
    const it = this.find(which);
    if (!it) return;
    this.editing = which;
    const close = (): void => this.closeField();
    if (which === 'name') {
      this.pin = 0;
      this.field.open({
        rect: inner(it),
        value: this.m.name,
        maxLength: NAME_MAX,
        placeholder: 'Name',
        filter: nameFilter,
        testId: 'field-name',
        onChange: (v) => {
          this.m.name = v;
          this.dirty = true;
        },
        onSubmit: close,
        onBlur: close,
      });
    } else {
      // A phone does not always report its keyboard, so there the row goes to the top:
      // clear of any keyboard, with room for six results under it.
      if (input.mode === 'touch') this.pin = Math.max(0, this.yPlace - 6);
      this.field.open({
        rect: inner(it),
        value: this.query,
        maxLength: QUERY_MAX,
        placeholder: 'Nearest city',
        testId: 'field-place',
        onChange: (v) => {
          this.query = v;
          this.search();
        },
        onSubmit: close,
        onBlur: close,
      });
      this.loadPlaces();
    }
    this.followField();
    this.arrange();
  }

  /** Keeps the open field, and the city results under it, above the keyboard. */
  private followField(): void {
    if (this.editing === 'name') {
      this.reveal(this.yName, this.yName + LABEL_H + FIELD_H + 4);
    } else if (this.editing === 'place') {
      if (this.pin > 0) this.setScroll(this.pin);
      else {
        const rows = LABEL_H + FIELD_H + 2 + RESULT_MAX * RESULT_H + 4;
        this.reveal(this.yPlace, this.yPlace + rows);
      }
    }
  }

  private closeField(): void {
    if (!this.editing) return;
    this.field.close();
    this.editing = null;
    this.dirty = true;
  }

  // The city table is about 170 KB gzipped: fetched the first time the place field opens.
  private loadPlaces(): void {
    if (this.places || this.loading) return;
    this.loading = true;
    void import('../places').then(
      (mod) => {
        this.loading = false;
        if (!this.alive) return;
        this.places = mod;
        this.search();
      },
      () => {
        this.loading = false;
      },
    );
  }

  private search(): void {
    const p = this.places;
    this.results = p ? p.searchCities(this.query, RESULT_MAX) : [];
    this.labels = resultLabels(this.results).map((s) => fit(s, W - 16));
    this.dirty = true;
  }

  private choose(i: number): void {
    const city = this.results[i];
    if (!city || !this.places) return;
    this.m.place = this.places.placeOf(city);
    this.query = '';
    this.results = [];
    this.labels = [];
    this.pin = 0;
    this.closeField();
    sfx('ui_confirm');
    this.setScroll(this.scroll);
    this.arrange();
    this.menu.focusId('change');
  }

  // --- Input ---

  override onPointer(e: ScenePointer): void {
    if (this.confirming) {
      super.onPointer(e);
      return;
    }
    if (e.type === 'down') {
      for (const entry of this.live) {
        const s = entry.s;
        const dir = inside(s.minus, e.x, e.y) ? -1 : inside(s.plus, e.x, e.y) ? 1 : 0;
        if (dir === 0) continue;
        input.releaseStick();
        s.pointerDown(e.x, e.y);
        this.held = entry;
        this.heldDir = dir;
        this.heldPointer = e.id;
        this.holdT = 0;
        this.bigT = 0;
        this.menu.focusId(`${entry.id}.${dir < 0 ? 'minus' : 'plus'}`);
        return;
      }
      this.dragId = e.id;
      this.dragY0 = e.y;
      this.dragScroll0 = this.scroll;
      this.dragging = false;
      super.onPointer(e);
      return;
    }
    if (this.held && e.id === this.heldPointer) {
      if (e.type !== 'move') {
        this.held.s.pointerUp();
        this.held = null;
      }
      return;
    }
    if (e.id === this.dragId) {
      if (e.type === 'move') {
        if (!this.dragging && Math.abs(e.y - this.dragY0) > TAP_SLOP) {
          this.dragging = true;
          // The press was a scroll after all: take it back from the menu.
          this.menu.pointer({ type: 'cancel', id: e.id, pointerType: e.pointerType, x: 0, y: 0 });
        }
        if (this.dragging) {
          this.setScroll(this.dragScroll0 - (e.y - this.dragY0));
          return;
        }
      } else {
        this.dragId = -1;
        if (this.dragging) {
          this.dragging = false;
          return;
        }
      }
    }
    super.onPointer(e);
  }

  // Scenes get no wheel events from the input layer.
  private readonly onWheel = (e: WheelEvent): void => {
    if (!this.confirming) this.setScroll(this.scroll + e.deltaY * 0.5);
  };

  protected override nav(dx: number, dy: number): void {
    super.nav(dx, dy);
    const it = this.menu.focused;
    if (it && !this.confirming) {
      this.reveal(it.y + this.placed - 14, it.y + it.h + this.placed + 6);
    }
  }

  protected override tick(dt: number): void {
    const h = this.held;
    if (h) {
      this.holdT += dt;
      if (h.big && this.holdT >= HOLD_FAST_AFTER) {
        this.bigT += dt;
        while (this.bigT >= 1 / HOLD_RATE) {
          this.bigT -= 1 / HOLD_RATE;
          this.bigStep(h.s, this.heldDir);
        }
      } else h.s.update(dt);
    }
    if (this.editing) {
      this.followField();
      this.field.layout();
    }
    this.setScroll(this.scroll);
    if (this.dirty || Math.round(this.scroll) !== this.placed) this.arrange();
  }

  private bigStep(s: Stepper, dir: number): void {
    const before = s.value;
    s.value = before + dir * BIG_STEP;
    if (s.value === before) return;
    tickSfx();
    s.onChange?.(s.value);
  }

  protected activate(it: MenuItem): void {
    const id = it.id;
    const dot = id.indexOf('.');
    if (dot > 0) {
      const head = id.slice(0, dot);
      const tail = id.slice(dot + 1);
      if (tail === 'plus' || tail === 'minus') {
        // Reached by keys only: a pointer press is taken by the stepper itself.
        this.entries[head]?.s.keyStep(tail === 'plus' ? 1 : -1);
      } else if (head === 'result') this.choose(Number(tail));
      else this.pick(head, Number(tail));
      return;
    }
    switch (id) {
      case 'name':
      case 'place':
        // Straight from the tap: phones raise the keyboard only inside a gesture.
        this.openField(id);
        break;
      case 'unknown':
        this.m.timeKnown = !this.m.timeKnown;
        tickSfx();
        this.arrange();
        break;
      case 'change':
        this.m.place = null;
        this.arrange();
        this.openField('place');
        break;
      case 'manual':
      case 'search':
        this.closeField();
        this.m.manual = id === 'manual';
        this.pin = 0;
        sfx('ui_confirm');
        this.arrange();
        this.setScroll(this.scroll);
        this.menu.focusId(id === 'manual' ? 'search' : 'manual');
        break;
      case 'save':
        this.save(false);
        break;
      case 'changeBirth':
        this.save(true);
        break;
      case 'keepBirth':
      case 'cancel':
        this.back();
        break;
      default:
        break;
    }
  }

  private toggleOf(head: string): Toggle | null {
    if (head === 'kind') return this.kind;
    if (head === 'ampm') return this.ampm;
    if (head === 'lath') return this.latHemi;
    if (head === 'lonh') return this.lonHemi;
    return null;
  }

  /** Segment `n` of a toggle. */
  private pick(head: string, n: number): void {
    const t = this.toggleOf(head);
    if (!t || t.index === n) return;
    t.index = n;
    tickSfx();
    if (head === 'kind') this.m.kind = PERSON_KINDS[n] ?? 'friend';
    else if (head === 'ampm') this.timeChanged();
    else this.coordsChanged();
  }

  private save(confirmed: boolean): void {
    const p = toPerson(this.m, this.now);
    if (!p) return;
    this.closeField();
    const old = this.person;
    if (!old) {
      const id = addPerson(p);
      if (id >= 0) this.finish(id);
      return;
    }
    const ch = changed(this.m, old);
    if (ch.birth && !confirmed) {
      const s = getSave();
      if (hasLessons(s.memory, s.progress.finished, old.id)) {
        this.askRows = wrapText(restartQuestion(p.name, this.isPlayer), 176);
        this.confirming = true;
        sfx('ui_confirm');
        this.arrange();
        this.menu.focusId('keepBirth');
        return;
      }
    }
    if (ch.birth) updatePerson(old.id, p);
    else if (ch.other) updatePerson(old.id, { name: p.name, kind: p.kind });
    this.finish(old.id);
  }

  private finish(id: number | null): void {
    sfx(id === null ? 'ui_back' : 'ui_confirm');
    const done = this.onDone;
    this.later(() => done(id));
  }

  protected override back(): void {
    if (this.confirming) {
      // KEEP: nothing is saved, and the form stays for another look.
      this.confirming = false;
      sfx('ui_back');
      this.arrange();
      this.menu.focusId('save');
      return;
    }
    this.closeField();
    this.finish(null);
  }

  // --- Drawing ---

  private opts(id: string): ButtonOpts {
    return { focused: this.focused(id), pressed: this.pressed(id), t: this.t };
  }

  private button2(r: Renderer, id: string, label: string, disabled = false): void {
    const it = this.find(id);
    if (it) drawButton(r, it, label, { ...this.opts(id), disabled });
  }

  protected draw(r: Renderer): void {
    const s = this.placed;
    const m = this.m;
    const head = this.confirming ? '' : this.focusHead();
    for (const id in this.entries) {
      const e = this.entries[id] as StepEntry;
      e.s.focused = head === id;
    }

    drawBigText(r, 'BIRTH DETAILS', r.width / 2, 9 - s, 1, BANDS_GOLD);

    r.text(this.isPlayer ? 'YOUR NAME' : 'NAME', X, this.yName - s, SMALL);
    this.drawField(r, this.yName + LABEL_H, m.name, 'Tap to type', 'name');

    if (!this.isPlayer) {
      r.text('KIND', X, this.yKind - s, SMALL);
      this.kind.focused = head === 'kind';
      this.kind.draw(r);
    }

    r.text('BORN', X, this.yBorn - s, SMALL);
    this.day.draw(r);
    this.month.draw(r);
    this.year.draw(r);

    r.text('TIME', X, this.yTime - s, SMALL);
    this.hour.draw(r);
    this.minute.draw(r);
    if (!this.clock24) {
      this.ampm.focused = head === 'ampm';
      this.ampm.draw(r);
    }
    if (!m.timeKnown) {
      // Greyed: the time is not being asked for.
      r.ctx.globalAlpha = 0.75;
      r.rect(X - 2, this.yTime + LABEL_H - s - 1, W + 4, STEP_H + 2, NIGHT.dark);
      r.ctx.globalAlpha = 1;
    }
    const unknown = this.find('unknown');
    const uy = unknown ? unknown.y : this.yTime + LABEL_H + STEP_H + 4 - s;
    if (unknown) drawButton(r, unknown, '', { ...this.opts('unknown'), bare: true });
    const bx = X + 14;
    ring(r, bx, uy + 5, 11, 11, PAPER.base);
    if (!m.timeKnown) {
      if (hasSprite('icon_check')) r.sprite('icon_check', bx + 5, uy + 10);
      else r.rect(bx + 3, uy + 8, 5, 5, GOLD_RAMP.light);
    }
    r.text("I DON'T KNOW", bx + 18, textY(uy, FIELD_H), { color: TEXT });

    r.text('PLACE', X, this.yPlace - s, SMALL);
    if (m.manual) this.drawManual(r, s, head);
    else this.drawSearch(r, s);

    const save = this.find('save');
    if (save && this.issue) {
      r.text(this.issue, r.width / 2, save.y - 12, { align: 'center', color: DIM });
    }
    this.button2(r, 'save', 'SAVE', this.issue !== null);
    this.button2(r, 'cancel', 'CANCEL');

    if (this.confirming) this.drawConfirm(r);
  }

  /** The id before the dot of the focused item: the widget it belongs to. */
  private focusHead(): string {
    const id = this.menu.focused?.id ?? '';
    const dot = id.indexOf('.');
    return dot > 0 ? id.slice(0, dot) : id;
  }

  private drawBox(r: Renderer, x: number, y: number, w: number, h: number, lit: boolean): void {
    r.rect(x + 1, y + 1, w - 2, h - 2, NIGHT.dark);
    ring(r, x, y, w, h, lit ? GOLD_RAMP.light : PAPER.dark);
  }

  private drawField(
    r: Renderer,
    cy: number,
    value: string,
    placeholder: string,
    id: 'name' | 'place',
  ): void {
    const y = cy - this.placed;
    const open = this.editing === id;
    this.drawBox(r, X, y, W, FIELD_H, open || (!this.confirming && this.focused(id)));
    // While the DOM field is open it draws the text itself.
    if (open) return;
    if (value) r.text(fit(value, W - 12), X + 6, textY(y, FIELD_H), { color: PAPER.light });
    else r.text(placeholder, X + 6, textY(y, FIELD_H), { color: DUSK.light, shadow: false });
  }

  private drawSearch(r: Renderer, s: number): void {
    const place = this.m.place;
    const y = this.yPlace + LABEL_H;
    if (place) {
      this.drawBox(r, X, y - s, W - 66, FIELD_H, false);
      r.text(fit(place.name, W - 78), X + 6, textY(y - s, FIELD_H), { color: PAPER.light });
      this.button2(r, 'change', 'CHANGE');
    } else {
      this.drawField(r, y, this.query, 'Tap to search', 'place');
      for (let i = 0; i < this.results.length; i++) {
        const id = `result.${i}`;
        const it = this.find(id);
        if (!it) continue;
        const lit = this.focused(id) || this.pressed(id);
        r.rect(it.x, it.y, it.w, it.h - 1, lit ? NIGHT.light : NIGHT.base);
        r.text(this.labels[i] ?? '', it.x + 8, textY(it.y, it.h - 1), {
          color: lit ? PAPER.hot : PAPER.light,
        });
      }
      if (this.noMatch()) {
        r.text('No city by that name here.', X + 6, y + FIELD_H + 4 - s, { color: DIM });
      }
    }
    for (let i = 0; i < this.hintRows.length; i++) {
      r.text(this.hintRows[i] as string, X, this.yHint + i * 10 - s, { color: DIM });
    }
    this.button2(r, 'manual', "MY TOWN ISN'T HERE");
  }

  private drawManual(r: Renderer, s: number, head: string): void {
    let y = this.yPlace + LABEL_H;
    r.text('LATITUDE', X, y - s, SMALL);
    this.latDeg.draw(r);
    this.latTenth.draw(r);
    this.latHemi.focused = head === 'lath';
    this.latHemi.draw(r);
    y += LABEL_H + STEP_H + 2;
    r.text('LONGITUDE', X, y - s, SMALL);
    this.lonDeg.draw(r);
    this.lonTenth.draw(r);
    this.lonHemi.focused = head === 'lonh';
    this.lonHemi.draw(r);
    y += LABEL_H + STEP_H + 2;
    r.text('UTC OFFSET', X, y - s, SMALL);
    this.offset.draw(r);
    for (let i = 0; i < this.offsetRows.length; i++) {
      r.text(this.offsetRows[i] as string, X, this.yHint + i * 10 - s, { color: DIM });
    }
    this.button2(r, 'search', 'SEARCH FOR A CITY');
  }

  private drawConfirm(r: Renderer): void {
    dim(r, 0.6);
    const top = Math.floor((this.height - CONFIRM_H) / 2);
    drawPanel(r, 20, top, r.width - 40, CONFIRM_H);
    for (let i = 0; i < this.askRows.length; i++) {
      r.text(this.askRows[i] as string, r.width / 2, top + 14 + i * 11, {
        align: 'center',
        color: TEXT,
      });
    }
    this.button2(r, 'keepBirth', 'KEEP');
    this.button2(r, 'changeBirth', 'CHANGE');
  }
}
