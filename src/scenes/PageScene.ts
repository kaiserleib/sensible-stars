import { skyAt } from '../astro';
import { playSfx, stopSfx } from '../audio';
import { JOURNAL_TEXT } from '../content/journal';
import { JOURNAL } from '../content/timing';
import type { ScenePointer } from '../engine/scene';
import { measure } from '../gfx/font';
import { DUSK, NIGHT, PAPER, PLUM } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { wrapText } from '../gfx/wrap';
import { noonMs, peopleCharts, recordJournal, today } from '../meta';
import { longDate, type Weather } from '../meta/journal';
import {
  deletePage,
  flushJournal,
  lastJournalError,
  loadJournal,
  loadPage,
  savePage,
} from '../meta/journalStore';
import {
  DIM,
  dim,
  drawButton,
  drawPanel,
  drawPaper,
  drawSpriteScaled,
  drawTextBlock,
  GOLD,
  MenuScene,
  ScrollList,
  sfx,
  TEXT,
  wrapRows,
  type MenuItem,
} from '../ui';
import { BREATH_TOTAL, breathTurn, drawBreath } from '../ui/breath';
import { drawBubble, layoutBubble, typedChars, type BubbleLayout } from '../ui/bubble';
import { TextField } from '../ui/textField';
import { flow, type PageData } from './flow';
import { phaseOf, shortDate } from './journalModel';
import {
  afterBreathLine,
  chooseWeather,
  DELETE_LABEL,
  DELETE_QUESTION,
  done,
  endBreath,
  FIELD_PLACEHOLDER,
  isBlank,
  KEEP_LABEL,
  newPageModel,
  newPrompt,
  pageRows,
  resave,
  SAVED_LABEL,
  startWriting,
  typed,
  WEATHER_QUESTION,
  weatherLine,
  writeRects,
  xpLabel,
  type DoneResult,
  type PageIO,
  type PageModel,
  type WriteRects,
} from './pageModel';

type Mode = 'loading' | 'read' | 'breath' | 'weather' | 'write' | 'finished';

const X = 12;
const W = 216;
const TEXT_W = W - 12;
const ROW_H = 10;
const PANEL_W = 176;
const WEATHER_W = 44;
const WEATHER_H = 56;
/** The Moon lingers on its last line this long before the weather. */
const BREATH_REST = 2.5;
/** A pause in the typing this long writes the page and shows the tick. */
const SAVE_AFTER = 0.8;
const TICK_FOR = 2.5;
const READ_BUTTONS = [
  ['edit', 'EDIT'],
  ['ask', DELETE_LABEL],
  ['back', 'BACK'],
] as const;

const IO: PageIO = { savePage, deletePage, recordJournal };

/**
 * One night's page. A page that exists opens read-only on paper, with EDIT and DELETE; a
 * new one goes through the breathing, the weather inside and the writing. Each step can be
 * skipped, and the page is saved as it is typed.
 */
export class PageScene extends MenuScene {
  private data: PageData = {};
  private day = 0;
  private alive = false;
  private mode: Mode = 'loading';
  private m: PageModel | null = null;
  private confirming = false;

  private breathT = 0;
  private breathPrev = -1;

  private bubble: BubbleLayout | null = null;
  private bubbleAt = 0;

  private readonly field = new TextField();
  private visible = 0;
  private rects: WriteRects = writeRects(240, 400);
  private held = 0;
  private saveIn = 0;
  private tickLeft = 0;
  private error: string | null = null;

  private result: DoneResult | null = null;

  private readonly list = new ScrollList(
    { x: X + 6, y: 0, w: TEXT_W, h: 10 },
    { thumbColor: PAPER.dark },
  );
  private listPointer = -1;
  private dateLine = '';
  private promptRows: readonly string[] = [];
  private askRows: string[] = [];
  private panelY = 0;
  private panelH = 0;

  /** `typing: false` (the gallery) draws the page's words instead of laying a field over them. */
  constructor(private readonly typing = true) {
    super();
  }

  override enter(data?: unknown): void {
    this.data = (data ?? {}) as PageData;
    const now = today();
    this.day = Math.min(this.data.day ?? now, now);
    this.alive = true;
    window.addEventListener('wheel', this.onWheel, { passive: true });
    void this.load(now);
  }

  override exit(): void {
    this.alive = false;
    this.field.close();
    window.removeEventListener('wheel', this.onWheel);
    // Nothing typed is left waiting on a timer when the screen goes.
    flushJournal().catch(() => undefined);
  }

  private async load(now: number): Promise<void> {
    await loadJournal();
    const page = await loadPage(this.day);
    if (!this.alive) return;
    const you = peopleCharts().find((p) => p.id === 0) ?? null;
    this.m = newPageModel({ day: this.day, today: now, page, sky: skyAt(noonMs(this.day)), you });
    this.error = page ? null : lastJournalError();
    if (page) this.openRead();
    else this.mode = 'breath';
    this.relayout();
  }

  private openRead(): void {
    const m = this.m;
    if (!m) return;
    this.mode = 'read';
    const long = longDate(m.day);
    this.dateLine = measure(long) <= TEXT_W - 36 ? long : shortDate(m.day, m.today);
    this.promptRows = wrapRows(m.prompt, TEXT_W);
    this.list.scrollTo(0);
  }

  private say(text: string): void {
    this.bubble = text === '' ? null : layoutBubble(text, 150);
    this.bubbleAt = this.t;
  }

  private item(id: string): MenuItem | undefined {
    const items = this.menu.items;
    for (let i = 0; i < items.length; i++) if (items[i]?.id === id) return items[i];
    return undefined;
  }

  // --- Layout ---

  private visibleH(): number {
    if (this.mode !== 'write' || !this.field.isOpen) return this.height;
    const v = this.field.viewportHeight();
    return v > 0 ? Math.min(this.height, v) : this.height;
  }

  protected layout(w: number, h: number): void {
    const m = this.m;
    const mid = (bw: number): number => (w - bw) / 2;
    if (!m || this.mode === 'loading') {
      this.menu.setItems([]);
      return;
    }
    if (this.confirming) {
      this.askRows = wrapText(DELETE_QUESTION, PANEL_W - 24);
      this.panelH = 26 + this.askRows.length * 11 + 60;
      this.panelY = Math.floor((h - this.panelH) / 2);
      const y = this.panelY + 20 + this.askRows.length * 11;
      this.menu.setItems(
        [this.button('keep', 44, y, w - 88, 22), this.button('delete', 44, y + 28, w - 88, 22)],
        'keep',
      );
      return;
    }
    switch (this.mode) {
      case 'read': {
        const bottom = h - 44 - 6;
        const top = 30 + this.promptRows.length * ROW_H + 9;
        this.list.setView({ x: X + 6, y: top, w: TEXT_W, h: Math.max(ROW_H, bottom - top) });
        this.list.setRows(pageRows(m.text, TEXT_W - 4).length, ROW_H);
        const y = h - 34;
        this.menu.setItems(READ_BUTTONS.map(([id], i) => this.button(id, X + i * 74, y, 68, 24)));
        break;
      }
      case 'breath':
        this.menu.setItems([this.button('skip', mid(100), h - 44, 100, 24)]);
        break;
      case 'weather': {
        const x0 = (w - WEATHER_W * 5) / 2;
        const items: MenuItem[] = [];
        for (let i = 0; i < 5; i++) {
          items.push(this.button(`weather.${i}`, x0 + i * WEATHER_W, 156, WEATHER_W, WEATHER_H));
        }
        items.push(this.button('write', mid(100), h - 44, 100, 24));
        this.menu.setItems(items, m.weather === null ? 'weather.0' : 'write');
        break;
      }
      case 'write': {
        this.visible = this.visibleH();
        const p = writeRects(w, this.visible);
        this.rects = p;
        this.field.setRect(p.field);
        this.menu.setItems([
          this.button('prompt', p.again.x, p.again.y, p.again.w, p.again.h),
          this.button('done', p.done.x, p.done.y, p.done.w, p.done.h),
        ]);
        break;
      }
      case 'finished':
        this.menu.setItems([this.button('leave', mid(120), h - 44, 120, 24)]);
        break;
    }
  }

  // --- Input ---

  override onPointer(e: ScenePointer): void {
    // A press on the canvas takes the focus from the field, the keyboard starts to go and
    // the layout would move under the finger: it waits until the finger is up.
    if (e.type === 'down') this.held++;
    else if (e.type !== 'move') this.held = Math.max(0, this.held - 1);
    if (this.mode === 'read' && !this.confirming) {
      if (e.type === 'down' && this.listPointer < 0 && this.inList(e.x, e.y)) {
        this.listPointer = e.id;
      }
      if (e.id === this.listPointer) {
        this.list.pointer(e);
        if (e.type === 'up' || e.type === 'cancel') this.listPointer = -1;
        return;
      }
    }
    super.onPointer(e);
  }

  private inList(x: number, y: number): boolean {
    const v = this.list.view;
    return x >= v.x && x < v.x + v.w && y >= v.y && y < v.y + v.h;
  }

  // Scenes get no wheel events from the input layer.
  private readonly onWheel = (e: WheelEvent): void => {
    if (this.mode === 'read' && !this.confirming) this.list.wheel(e.deltaY * 0.5);
  };

  protected override nav(dx: number, dy: number): void {
    // Up and down read the page; left and right move between its buttons.
    if (this.mode === 'read' && !this.confirming && dy !== 0 && this.list.maxOffset > 0) {
      this.list.scrollBy(dy * 20);
      return;
    }
    super.nav(dx, dy);
  }

  protected activate(it: MenuItem): void {
    const m = this.m;
    if (!m) return;
    const id = it.id;
    if (id.startsWith('weather.')) {
      chooseWeather(m, Number(id.slice(8)) as Weather);
      sfx('ui_confirm');
      this.say(weatherLine(m));
      this.menu.focusId('write');
      return;
    }
    switch (id) {
      case 'skip':
        sfx('ui_confirm');
        this.toWeather(true);
        break;
      case 'write':
      case 'edit':
        sfx('ui_confirm');
        this.toWriting();
        break;
      case 'prompt':
        sfx('ui_move');
        newPrompt(m);
        resave(m, IO);
        this.touched();
        // The tap took the focus (and a phone's keyboard) away from the page.
        this.field.focus();
        break;
      case 'done':
        this.finish();
        break;
      case 'ask':
        sfx('ui_confirm');
        this.confirming = true;
        this.relayout();
        break;
      case 'delete':
        sfx('ui_confirm');
        deletePage(m.day);
        this.later(() => this.leave());
        break;
      case 'keep':
      case 'back':
        this.back();
        break;
      case 'leave':
        sfx('ui_confirm');
        this.later(() => this.leave());
        break;
    }
  }

  protected override back(): void {
    if (this.confirming) {
      sfx('ui_back');
      this.confirming = false;
      this.relayout();
      this.menu.focusId('ask');
    } else if (this.mode === 'write') this.finish();
    else {
      sfx('ui_back');
      this.later(() => this.leave());
    }
  }

  private leave(): void {
    if (this.data.onDone) this.data.onDone();
    else flow.journal();
  }

  // --- The steps ---

  private toWeather(skipped: boolean): void {
    if (skipped) {
      // A breath is four or six seconds long: it doesn't play on under the next step.
      stopSfx('breath_in');
      stopSfx('breath_out');
    }
    const m = this.m;
    if (!m) return;
    endBreath(m, skipped);
    this.mode = 'weather';
    this.say(afterBreathLine(m));
    this.relayout();
  }

  /** Runs inside the tap (or key) that asked for it: a phone raises its keyboard only then. */
  private toWriting(): void {
    const m = this.m;
    if (!m) return;
    startWriting(m);
    this.mode = 'write';
    this.tickLeft = 0;
    this.saveIn = 0;
    this.visible = this.height;
    this.rects = writeRects(this.width, this.height);
    if (this.typing) {
      this.field.open({
        rect: this.rects.field,
        value: m.text,
        maxLength: JOURNAL.maxChars,
        placeholder: FIELD_PLACEHOLDER,
        testId: 'field-page',
        multiline: true,
        autocapitalize: 'sentences',
        onChange: (v) => {
          typed(m, v, IO);
          this.touched();
        },
      });
    }
    this.relayout();
  }

  private touched(): void {
    this.saveIn = SAVE_AFTER;
    this.tickLeft = 0;
  }

  private write(tick: boolean): void {
    flushJournal().then(
      () => {
        this.error = null;
        if (tick && this.alive && this.mode === 'write' && this.m && !isBlank(this.m.text)) {
          this.tickLeft = TICK_FOR;
        }
      },
      () => {
        this.error = lastJournalError();
      },
    );
  }

  private finish(): void {
    const m = this.m;
    if (!m || this.mode !== 'write') return;
    if (this.field.isOpen) m.text = this.field.value;
    this.field.close();
    this.result = done(m, IO);
    sfx('ui_confirm');
    this.mode = 'finished';
    this.saveIn = 0;
    this.say(this.result.line);
    this.write(false);
    this.relayout();
  }

  protected override tick(dt: number): void {
    if (this.mode === 'breath') {
      this.breathT += dt;
      const turn = breathTurn(this.breathPrev, this.breathT);
      if (turn) playSfx(turn);
      this.breathPrev = this.breathT;
      if (this.breathT >= BREATH_TOTAL + BREATH_REST) this.toWeather(false);
    } else if (this.mode === 'read') {
      this.list.update(dt);
    } else if (this.mode === 'write') {
      if (this.saveIn > 0) {
        this.saveIn -= dt;
        if (this.saveIn <= 0) this.write(true);
      }
      if (this.tickLeft > 0) this.tickLeft -= dt;
      if (this.held === 0 && Math.abs(this.visibleH() - this.visible) >= 1) this.relayout();
      this.field.layout();
    }
  }

  // --- Drawing ---

  protected draw(r: Renderer): void {
    const m = this.m;
    if (!m) return;
    switch (this.mode) {
      case 'loading':
        return;
      case 'read':
        this.drawRead(r, m);
        break;
      case 'breath':
        drawBreath(r, r.width / 2, Math.round(r.height * 0.36), 44, this.breathT);
        this.plain(r, 'skip', 'SKIP');
        break;
      case 'weather':
        this.drawWeather(r, m);
        break;
      case 'write':
        this.drawWrite(r, m);
        break;
      case 'finished':
        this.drawFinished(r);
        break;
    }
    if (this.error && this.mode !== 'write') this.drawError(r, r.height - 76);
  }

  private plain(r: Renderer, id: string, label: string): void {
    const it = this.item(id);
    if (!it) return;
    drawButton(r, it, label, { focused: this.focused(id), pressed: this.pressed(id), t: this.t });
  }

  private drawError(r: Renderer, y: number): void {
    if (!this.error) return;
    drawTextBlock(r, this.error, X, y, W, { color: DIM, align: 'center', shadow: true });
  }

  private drawVesper(r: Renderer, x: number, y: number, mood: string): void {
    r.sprite(mood, x, y, { frame: Math.floor(this.t / 1.2) % 2 });
    const b = this.bubble;
    if (!b) return;
    drawBubble(r, x + 22, y - Math.floor(b.h / 2), b, {
      chars: typedChars(b.chars, this.t - this.bubbleAt),
      tail: 'left',
    });
  }

  private drawWeather(r: Renderer, m: PageModel): void {
    this.drawVesper(r, 34, 60, 'vesper_calm');
    r.text(WEATHER_QUESTION, r.width / 2, 130, { align: 'center', color: TEXT });
    for (let i = 0; i < 5; i++) {
      const id = `weather.${i}`;
      const it = this.item(id);
      if (!it) continue;
      const chosen = m.weather === i;
      const focused = this.focused(id);
      const p = this.pressed(id) ? 1 : 0;
      if (chosen || focused) {
        r.rect(it.x + 1, it.y + p, it.w - 2, it.h, chosen ? PLUM.hot : PLUM.light);
        r.rect(it.x + 2, it.y + 1 + p, it.w - 4, it.h - 2, chosen ? PLUM.base : PLUM.dark);
      }
      const cx = it.x + it.w / 2;
      drawSpriteScaled(r, `icon_w${i}`, cx, it.y + 22 + p, 2);
      r.text(JOURNAL_TEXT.weather[i] ?? '', cx, it.y + 40 + p, {
        align: 'center',
        color: chosen || focused ? PAPER.hot : m.weather === null ? PAPER.base : DUSK.light,
      });
    }
    this.plain(r, 'write', m.weather === null ? 'SKIP' : 'WRITE');
  }

  private drawWrite(r: Renderer, m: PageModel): void {
    const p = this.rects;
    drawPaper(r, p.prompt.x, p.prompt.y, p.prompt.w, p.prompt.h);
    drawTextBlock(r, m.prompt, p.prompt.x + 6, p.prompt.y + 6, TEXT_W, { maxLines: 3 });
    this.plain(r, 'prompt', 'NEW PROMPT');

    const noteY = p.again.y + 6;
    const right = X + W;
    if (this.error) r.text('not saved', right, noteY, { align: 'right', color: DIM });
    else if (this.tickLeft > 0) {
      r.text(SAVED_LABEL, right, noteY, { align: 'right', color: DIM });
      // A small tick, plotted: three pixels down, five up.
      const tx = right - measure(SAVED_LABEL) - 12;
      for (let i = 0; i < 3; i++) r.rect(tx + i, noteY + 3 + i, 1, 2, DUSK.hot);
      for (let i = 0; i < 5; i++) r.rect(tx + 3 + i, noteY + 4 - i, 1, 2, DUSK.hot);
    }

    drawPanel(r, p.panel.x, p.panel.y, p.panel.w, p.panel.h);
    if (!this.field.isOpen) {
      // The gallery: no field is laid over the canvas there.
      if (isBlank(m.text)) r.text(FIELD_PLACEHOLDER, p.field.x, p.field.y, { color: DIM });
      else {
        const rows = pageRows(m.text, p.field.w);
        const n = Math.min(rows.length, Math.floor(p.field.h / ROW_H));
        for (let i = 0; i < n; i++) {
          r.text(rows[i] as string, p.field.x, p.field.y + i * ROW_H, { color: TEXT });
        }
      }
    }
    this.plain(r, 'done', 'DONE');
    if (this.error) this.drawError(r, p.done.y + p.done.h + 6);
  }

  private drawFinished(r: Renderer): void {
    const res = this.result;
    if (!res) return;
    const y = Math.round(r.height * 0.3);
    this.drawVesper(r, 34, y, res.saved ? 'vesper_pleased' : 'vesper_calm');
    const xp = xpLabel(res);
    if (xp !== '') r.text(`${xp} XP`, r.width / 2, y + 48, { align: 'center', color: GOLD });
    this.plain(r, 'leave', 'CONTINUE');
  }

  private drawRead(r: Renderer, m: PageModel): void {
    drawPaper(r, X, 8, W, r.height - 8 - 44);
    r.text(this.dateLine, X + 6, 15, { color: NIGHT.dark, shadow: false });
    const right = X + W - 10;
    // The icons are drawn for the night sky (pale clouds, a Moon with a dark side), so
    // they get a small window of it on the paper.
    const moonX = m.weather !== null ? right - 14 : right;
    r.rect(moonX - 8, 10, right - moonX + 16, 17, NIGHT.outline);
    r.rect(moonX - 7, 11, right - moonX + 14, 15, NIGHT.base);
    if (m.weather !== null) r.sprite(`icon_w${m.weather}`, right, 18);
    r.sprite(`icon_moon${phaseOf(m.day)}`, moonX, 18);

    let y = 30;
    for (let i = 0; i < this.promptRows.length; i++) {
      r.text(this.promptRows[i] as string, X + 6, y, { color: PLUM.base, shadow: false });
      y += ROW_H;
    }
    r.rect(X + 6, y + 2, TEXT_W, 1, PAPER.base);

    const rows = pageRows(m.text, TEXT_W - 4);
    const list = this.list;
    list.begin(r);
    for (let i = list.first; i >= 0 && i <= list.last; i++) {
      const rect = list.rowRect(i);
      r.text(rows[i] ?? '', rect.x, rect.y, { color: NIGHT.dark, shadow: false });
    }
    list.end(r);

    const live = !this.confirming;
    const by = r.height - 34;
    for (let i = 0; i < READ_BUTTONS.length; i++) {
      const [id, label] = READ_BUTTONS[i] as (typeof READ_BUTTONS)[number];
      // Under the question the buttons are still drawn, with no focus.
      drawButton(r, { id, x: X + i * 74, y: by, w: 68, h: 24 }, label, {
        focused: live && this.focused(id),
        pressed: live && this.pressed(id),
        t: this.t,
      });
    }
    if (live) return;

    dim(r, 0.6);
    drawPanel(r, (r.width - PANEL_W) / 2, this.panelY, PANEL_W, this.panelH);
    for (let i = 0; i < this.askRows.length; i++) {
      r.text(this.askRows[i] as string, r.width / 2, this.panelY + 12 + i * 11, {
        align: 'center',
        color: TEXT,
      });
    }
    this.plain(r, 'keep', KEEP_LABEL);
    this.plain(r, 'delete', DELETE_LABEL);
  }
}
