import type { Renderer } from '../gfx/renderer';
import { drawButton, GOLD, MenuScene, sfx, type MenuItem } from '../ui';

/**
 * STUB base for the wave-0 screens: a heading, optional rows, and BACK. Each real screen
 * replaces its own scene file and stops extending this; the last one deletes it.
 */
export abstract class StubScene extends MenuScene {
  protected abstract readonly heading: string;
  /** Extra rows above BACK: id → label. */
  protected readonly rows: Readonly<Record<string, string>> = {};

  protected abstract leave(): void;
  protected choose(_id: string): void {}

  protected layout(w: number, h: number): void {
    const bw = 132;
    const x = (w - bw) / 2;
    const ids = Object.keys(this.rows);
    this.menu.setItems([
      ...ids.map((id, i) => this.button(id, x, 80 + i * 32, bw, 24)),
      this.button('back', x, h - 40, bw, 24),
    ]);
  }

  protected activate(it: MenuItem): void {
    if (it.id === 'back') {
      this.back();
      return;
    }
    sfx('ui_confirm');
    this.later(() => this.choose(it.id));
  }

  protected override back(): void {
    sfx('ui_back');
    this.later(() => this.leave());
  }

  protected draw(r: Renderer): void {
    r.text(this.heading, r.width / 2, 40, { align: 'center', color: GOLD });
    for (const it of this.menu.items) {
      drawButton(r, it, it.id === 'back' ? 'BACK' : (this.rows[it.id] ?? it.id), {
        focused: this.focused(it.id),
        pressed: this.pressed(it.id),
        t: this.t,
      });
    }
  }
}
