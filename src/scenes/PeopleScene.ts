import { SIGN_FACTS } from '../content/zodiac';
import type { SignId } from '../astro/types';
import { DUSK, ELEMENT_RAMPS, SLOT_TINTS } from '../gfx/palette';
import type { Renderer } from '../gfx/renderer';
import { wrapText } from '../gfx/wrap';
import { deletePerson, peopleCharts, player } from '../meta';
import {
  BANDS_GOLD,
  dim,
  DIM,
  drawBigText,
  drawButton,
  drawPanel,
  GOLD,
  ITEM,
  MenuScene,
  sfx,
  TEXT,
  textY,
  type MenuItem,
} from '../ui';
import { flow } from './flow';
import {
  ACTION_LABELS,
  ADD_LABEL,
  ADD_PLAYER_LABEL,
  canAdd,
  LIMIT_LINE,
  peopleRows,
  personActions,
  removeQuestion,
  type PersonAction,
  type PersonRow,
} from './peopleModel';

const X = 12;
const W = 216;
const ROW_H = 28;
const ROW_GAP = 4;
const TOP = 40;
const PANEL_W = 176;

/**
 * The player and the people in their life. Tapping a row opens a small menu over the list
 * (CHART, THE TWO OF YOU, EDIT, DELETE); removing someone asks once.
 */
export class PeopleScene extends MenuScene {
  private rows: PersonRow[] = [];
  private hasPlayer = false;
  /** The person whose menu is open. */
  private sel: PersonRow | null = null;
  private removing = false;
  private wasRemoving = false;
  /** Whose menu was open last, so focus can go back to their row. */
  private lastId = -1;
  private askRows: string[] = [];
  private panelY = 0;
  private panelH = 0;

  override enter(): void {
    this.refresh();
  }

  private refresh(): void {
    this.rows = peopleRows(peopleCharts());
    this.hasPlayer = player() !== null;
  }

  protected layout(w: number, h: number): void {
    const items: MenuItem[] = [];
    const sel = this.sel;
    if (sel && this.removing) {
      this.askRows = wrapText(removeQuestion(sel.name), PANEL_W - 24);
      this.panelH = 26 + this.askRows.length * 11 + 60;
      this.panelY = Math.floor((h - this.panelH) / 2);
      const y = this.panelY + 20 + this.askRows.length * 11;
      items.push(this.button('keep', 44, y, w - 88, 22));
      items.push(this.button('remove', 44, y + 28, w - 88, 22));
      this.menu.setItems(items, 'keep');
      return;
    }
    if (sel) {
      const actions = personActions(sel.id);
      this.panelH = 34 + (actions.length + 1) * 26 + 10;
      this.panelY = Math.floor((h - this.panelH) / 2);
      let y = this.panelY + 32;
      for (const a of actions) {
        items.push(this.button(a, 44, y, w - 88, 22));
        y += 26;
      }
      items.push(this.button('close', 44, y + 4, w - 88, 22));
      this.menu.setItems(items, this.wasRemoving ? 'delete' : 'chart');
      this.wasRemoving = false;
      this.lastId = sel.id;
      return;
    }
    let y = TOP;
    for (const row of this.rows) {
      items.push(this.button(`person.${row.id}`, X, y, W, ROW_H));
      y += ROW_H + ROW_GAP;
    }
    if (canAdd(this.rows.length)) items.push(this.button('add', X + 28, y + 6, W - 56, 24));
    items.push(this.button('back', X + 42, h - 36, W - 84, 24));
    // Back from someone's menu, focus returns to their row.
    this.menu.setItems(items, this.lastId >= 0 ? `person.${this.lastId}` : undefined);
    this.lastId = -1;
  }

  protected activate(it: MenuItem): void {
    const id = it.id;
    const sel = this.sel;
    if (id.startsWith('person.')) {
      const pid = Number(id.slice(7));
      this.sel = this.rows.find((r) => r.id === pid) ?? null;
      sfx('ui_confirm');
      this.relayout();
      return;
    }
    switch (id) {
      case 'add':
        sfx('ui_confirm');
        this.later(() =>
          flow.birthForm({
            personId: null,
            isPlayer: !this.hasPlayer,
            onDone: (id) => (id === null ? flow.people() : flow.cast(id, () => flow.people())),
          }),
        );
        break;
      case 'back':
      case 'close':
      case 'keep':
        this.back();
        break;
      case 'remove':
        if (sel) deletePerson(sel.id);
        sfx('ui_confirm');
        this.sel = null;
        this.removing = false;
        this.refresh();
        this.relayout();
        break;
      default:
        if (sel) this.act(id as PersonAction, sel);
    }
  }

  private act(action: PersonAction, sel: PersonRow): void {
    sfx('ui_confirm');
    const id = sel.id;
    if (action === 'chart') this.later(() => flow.chart(id));
    else if (action === 'pair') this.later(() => flow.pair(id));
    else if (action === 'edit') {
      this.later(() =>
        flow.birthForm({ personId: id, isPlayer: sel.you, onDone: () => flow.people() }),
      );
    } else if (action === 'delete') {
      this.removing = true;
      this.relayout();
    }
  }

  protected override back(): void {
    sfx('ui_back');
    if (this.removing) {
      this.removing = false;
      this.wasRemoving = true;
      this.relayout();
    } else if (this.sel) {
      this.sel = null;
      this.relayout();
    } else this.later(() => flow.title());
  }

  protected draw(r: Renderer): void {
    const w = r.width;
    const list = this.sel === null;
    drawBigText(r, 'PEOPLE', w / 2, 12, 2, BANDS_GOLD);

    let y = TOP;
    for (const row of this.rows) {
      this.drawRow(r, row, y, list);
      y += ROW_H + ROW_GAP;
    }
    if (canAdd(this.rows.length)) {
      if (list) this.plain(r, 'add', this.hasPlayer ? ADD_LABEL : ADD_PLAYER_LABEL);
    } else r.text(LIMIT_LINE, w / 2, y + 12, { align: 'center', color: DIM });
    if (list) {
      this.plain(r, 'back', 'BACK');
      return;
    }

    const sel = this.sel;
    if (!sel) return;
    dim(r, 0.6);
    const px = (w - PANEL_W) / 2;
    drawPanel(r, px, this.panelY, PANEL_W, this.panelH);
    if (this.removing) {
      for (let i = 0; i < this.askRows.length; i++) {
        r.text(this.askRows[i] as string, w / 2, this.panelY + 12 + i * 11, {
          align: 'center',
          color: TEXT,
        });
      }
      this.plain(r, 'keep', 'KEEP');
      this.plain(r, 'remove', 'REMOVE');
      return;
    }
    r.rect(px + 12, this.panelY + 12, 3, 9, SLOT_TINTS[sel.slot] ?? DUSK.hot);
    r.text(sel.name, w / 2, this.panelY + 12, { align: 'center', color: GOLD });
    for (const it of this.menu.items) {
      const label = it.id === 'close' ? 'BACK' : ACTION_LABELS[it.id as PersonAction];
      this.plain(r, it.id, label);
    }
  }

  private plain(r: Renderer, id: string, label: string): void {
    const it = this.menu.items.find((i) => i.id === id);
    if (!it) return;
    drawButton(r, it, label, {
      focused: this.focused(id),
      pressed: this.pressed(id),
      t: this.t,
    });
  }

  /** `live` is false under the person menu: the list is still drawn, with no focus. */
  private drawRow(r: Renderer, row: PersonRow, y: number, live: boolean): void {
    const id = `person.${row.id}`;
    const it: MenuItem = { id, x: X, y, w: W, h: ROW_H };
    const focused = live && this.focused(id);
    const pressed = live && this.pressed(id);
    drawButton(r, it, '', { focused, pressed, t: this.t });
    const py = y + (pressed ? 1 : 0);
    r.rect(X + 16, py + 5, 3, ROW_H - 10, SLOT_TINTS[row.slot] ?? DUSK.hot);
    r.text(row.name, X + 24, textY(py, ROW_H), { color: focused ? TEXT : ITEM });
    const cy = py + ROW_H / 2;
    if (row.you) {
      r.text('YOU', X + 126, py + ROW_H / 2 - 3, {
        align: 'center',
        color: DUSK.hot,
        font: 'small',
        shadow: false,
      });
    } else r.sprite(`icon_${row.kind}`, X + 126, cy);
    this.glyph(r, row.sun, X + 156, cy);
    this.glyph(r, row.moon, X + 178, cy);
    this.glyph(r, row.rising, X + 200, cy);
  }

  private glyph(r: Renderer, sign: SignId | null, x: number, y: number): void {
    if (!sign) return;
    const facts = SIGN_FACTS[sign];
    r.sprite(facts.glyph, x, y, { tint: ELEMENT_RAMPS[facts.element].light });
  }
}
