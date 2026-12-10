import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { DUSK, GOLD, NIGHT, PAPER, PLUM } from '../../src/gfx/palette';
import { daysInMonth, inside, ring, Stepper, type WidgetRect } from '../../src/ui/stepper';
import { nameFilter, setTextFieldHost, TextField } from '../../src/ui/textField';
import { Toggle } from '../../src/ui/toggle';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const W = 240;
const H = 330;
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const NAME: WidgetRect = { x: 12, y: 18, w: 216, h: 20 };
const NOTES: WidgetRect = { x: 12, y: 232, w: 216, h: 74 };
const PAD = 5;

const pad = (b: WidgetRect): WidgetRect => ({
  x: b.x + PAD,
  y: b.y + 2,
  w: b.w - PAD * 2,
  h: b.h - 4,
});

// Live widgets: tap the name or the notes to type, hold a plus to see the repeat.
registerGallerySection('Forms', (root, g) => {
  const { canvas, ctx } = pixelCanvas(W, H, g.zoom, NIGHT.outline);
  canvas.style.touchAction = 'none';
  const r = new CanvasRenderer(ctx);
  const status = el('p', { text: '' });
  root.append(el('div', { class: 'card' }, el('h3', { text: 'tap to use' }), canvas), status);

  setTextFieldHost({
    canvas,
    layout: () => ({ scale: g.zoom, dpr: 1, destX: 0, destY: 0, logicalH: H }),
  });
  const field = new TextField();
  let name = 'Juniper';
  let notes = '';
  let editing: 'name' | 'notes' | null = null;
  let changes = 0;
  let submitted = '';

  const day = new Stepper({ min: 1, max: 31, value: 31, wrap: true, vertical: true, label: 'DAY' });
  const fitDay = (): void => void day.setRange(1, daysInMonth(year.value, month.value));
  const month = new Stepper({
    min: 1,
    max: 12,
    value: 1,
    wrap: true,
    vertical: true,
    label: 'MONTH',
    format: (v) => MONTHS[v - 1] ?? '',
    onChange: fitDay,
  });
  const year = new Stepper({
    min: 1900,
    max: 2100,
    value: 1992,
    vertical: true,
    label: 'YEAR',
    onChange: fitDay,
  });
  const minute = new Stepper({
    min: 0,
    max: 59,
    value: 5,
    wrap: true,
    label: 'MINUTE',
    format: (v) => String(v).padStart(2, '0'),
  });
  month.layout({ x: 12, y: 50, w: 64, h: 84 });
  day.layout({ x: 88, y: 50, w: 64, h: 84 });
  year.layout({ x: 164, y: 50, w: 64, h: 84 });
  minute.layout({ x: 12, y: 142, w: 104, h: 38 });
  const steppers = [month, day, year, minute];

  const ampm = new Toggle({ labels: ['AM', 'PM'] });
  ampm.layout({ x: 144, y: 156, w: 84, h: 20 });
  const kind = new Toggle({ labels: ['PARTNER', 'FRIEND', 'FAMILY', 'WORK'], index: 1 });
  kind.layout({ x: 12, y: 190, w: 216, h: 20 });

  // What the game would see: nothing typed into a field may show up here.
  let leaked = 0;
  const onKey = (): void => void leaked++;
  window.addEventListener('keydown', onKey);

  const done = (): void => {
    field.close();
    editing = null;
  };
  const at = (e: PointerEvent): { x: number; y: number } => {
    const b = canvas.getBoundingClientRect();
    return { x: (e.clientX - b.left) / g.zoom, y: (e.clientY - b.top) / g.zoom };
  };
  const onDown = (e: PointerEvent): void => {
    const p = at(e);
    if (inside(NAME, p.x, p.y)) {
      editing = 'name';
      field.open({
        rect: pad(NAME),
        value: name,
        maxLength: 12,
        placeholder: 'A NAME',
        filter: nameFilter,
        testId: 'field-name',
        onChange: (v) => {
          name = v;
          changes++;
        },
        onSubmit: (v) => (submitted = v),
        onBlur: done,
      });
      // Keep the press from handing focus straight back to the page.
      e.preventDefault();
      return;
    }
    if (inside(NOTES, p.x, p.y)) {
      editing = 'notes';
      field.open({
        rect: pad(NOTES),
        value: notes,
        maxLength: 2000,
        placeholder: 'A FEW LINES',
        testId: 'field-notes',
        multiline: true,
        autocapitalize: 'sentences',
        onChange: (v) => {
          notes = v;
          changes++;
        },
        onBlur: done,
      });
      e.preventDefault();
      return;
    }
    for (const s of steppers) if (s.pointerDown(p.x, p.y)) return;
    if (!ampm.pointerDown(p.x, p.y)) kind.pointerDown(p.x, p.y);
  };
  const onUp = (): void => {
    for (const s of steppers) s.pointerUp();
  };
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  const box = (b: WidgetRect, label: string, on: boolean): void => {
    r.text(label, b.x, b.y - 8, { font: 'small', color: DUSK.hot, shadow: false });
    r.rect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, NIGHT.dark);
    ring(r, b.x, b.y, b.w, b.h, on ? GOLD.light : PLUM.light);
  };

  g.animate((dt) => {
    for (const s of steppers) s.update(Math.min(dt, 0.05));
    field.layout();
    ctx.fillStyle = NIGHT.outline;
    ctx.fillRect(0, 0, W, H);

    box(NAME, 'NAME', editing === 'name');
    // While the field is open the DOM draws the text; the canvas draws it otherwise.
    if (editing !== 'name') {
      r.text(name || 'A NAME', NAME.x + PAD, NAME.y + 6, {
        color: name ? PAPER.light : DUSK.light,
      });
    }
    for (const s of steppers) s.draw(r);
    ampm.draw(r);
    kind.draw(r);
    box(NOTES, 'NOTES', editing === 'notes');
    if (editing !== 'notes') {
      const first = notes.split('\n')[0] ?? '';
      r.text(first.slice(0, 34) || 'A FEW LINES', NOTES.x + PAD, NOTES.y + 6, {
        color: notes ? PAPER.light : DUSK.light,
      });
    }
    r.text(`${notes.length} / 2000`, NOTES.x + NOTES.w, NOTES.y + NOTES.h + 4, {
      font: 'small',
      align: 'right',
      color: DUSK.hot,
      shadow: false,
    });
    const vh = Math.round(field.viewportHeight());
    r.text(`VISIBLE ${vh}`, NOTES.x, NOTES.y + NOTES.h + 4, {
      font: 'small',
      color: DUSK.hot,
      shadow: false,
    });

    status.textContent =
      `${MONTHS[month.value - 1]} ${day.value}, ${year.value} · :${minute.display} ` +
      `${ampm.labels[ampm.index]} · ${kind.labels[kind.index]} · name "${name}" · ` +
      `submitted "${submitted}" · changes ${changes} · keys that reached the page ${leaked}`;
    status.dataset.leaked = String(leaked);
    status.dataset.changes = String(changes);
  });

  return () => {
    field.close();
    setTextFieldHost(null);
    canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('keydown', onKey);
  };
});
