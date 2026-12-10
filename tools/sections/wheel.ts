import '../../src/art';
import { chartFromLongitudes, synastry } from '../../src/astro';
import type { Aspect, BodyId, Chart } from '../../src/astro/types';
import { CanvasRenderer } from '../../src/gfx/canvasRenderer';
import { NIGHT, STRENGTH_TINTS } from '../../src/gfx/palette';
import { fixturePeople } from '../../src/sim/fixtures';
import { drawWheel, wheelHit, type WheelSpec, type WheelTints } from '../../src/ui/wheel';
import { el, pixelCanvas, registerGallerySection } from '../galleryRegistry';

const BG = NIGHT.outline;

const LONS = {
  sun: 95,
  moon: 275,
  mercury: 100,
  venus: 65,
  mars: 185,
  jupiter: 35,
  saturn: 215,
  uranus: 300,
  neptune: 330,
  pluto: 245,
  asc: 155,
  mc: 65,
  node: 20,
};

// A spread of strengths, so every tint from new to mastered is on one wheel.
const TINTS: WheelTints = {
  sun: STRENGTH_TINTS[5],
  moon: STRENGTH_TINTS[4],
  mercury: STRENGTH_TINTS[3],
  venus: STRENGTH_TINTS[3],
  mars: STRENGTH_TINTS[2],
  jupiter: STRENGTH_TINTS[1],
  saturn: STRENGTH_TINTS[1],
  uranus: STRENGTH_TINTS[0],
  neptune: STRENGTH_TINTS[0],
  pluto: STRENGTH_TINTS[0],
  asc: STRENGTH_TINTS[4],
  mc: STRENGTH_TINTS[2],
  node: STRENGTH_TINTS[1],
};

function describe(spec: WheelSpec, x: number, y: number): string {
  const hit = wheelHit(spec, x, y);
  if (!hit) return 'nothing';
  return 'sign' in hit ? `the sign ${hit.sign}` : `${hit.body} (${hit.of})`;
}

registerGallerySection('The wheel', (root, g) => {
  const zoom = Math.min(g.zoom, 2);
  const [juniper, sol] = fixturePeople();
  if (!juniper || !sol) return;
  const noTime = chartFromLongitudes(LONS, { timeKnown: false, retro: ['saturn'] });
  // Six planets inside 20 degrees, and two more side by side across the wheel.
  const crowded = chartFromLongitudes(
    {
      ...LONS,
      sun: 95,
      mercury: 98,
      venus: 101,
      mars: 104,
      jupiter: 109,
      saturn: 114,
      uranus: 300,
      neptune: 302,
    },
    { retro: ['mercury', 'saturn'] },
  );
  const pair = synastry(juniper.chart, sol.chart);

  const grid = el('div', { class: 'grid' });
  root.append(grid);

  /** A canvas with one wheel on it, redrawn every frame; hovering names what a tap would hit. */
  const show = (
    title: string,
    size: number,
    make: (t: number) => WheelSpec,
    scale = zoom,
  ): HTMLElement => {
    const c = pixelCanvas(size, size, scale, BG);
    const r = new CanvasRenderer(c.ctx);
    const label = el('h3', { text: title });
    grid.append(el('div', { class: 'card' }, label, c.canvas));
    let spec = make(0);
    c.canvas.addEventListener('pointermove', (e) => {
      const b = c.canvas.getBoundingClientRect();
      const x = ((e.clientX - b.left) / b.width) * size;
      const y = ((e.clientY - b.top) / b.height) * size;
      label.textContent = `${title}: ${describe(spec, x, y)}`;
    });
    g.animate((_dt, t) => {
      c.ctx.fillStyle = BG;
      c.ctx.fillRect(0, 0, size, size);
      spec = make(t);
      drawWheel(r, spec);
    });
    return label;
  };

  const large = (chart: Chart, more: Partial<WheelSpec> = {}): ((t: number) => WheelSpec) => {
    const spec: WheelSpec = { cx: 108, cy: 108, radius: 100, chart, t: 0, ...more };
    return (t) => {
      spec.t = t;
      return spec;
    };
  };

  show(
    'Juniper, radius 100: tints by strength, natal aspects',
    216,
    large(juniper.chart, { tints: TINTS, aspects: juniper.chart.aspects }),
  );
  show(
    'Sol, radius 100: plain glyphs, natal aspects',
    216,
    large(sol.chart, { aspects: sol.chart.aspects }),
  );
  show(
    "No birth time: Aries at 9 o'clock, no houses, no AC or MC",
    216,
    large(noTime, { aspects: noTime.aspects }),
  );
  show('Crowded: six planets in 20 degrees', 216, large(crowded, { tints: TINTS }));
  show('Crowded, radius 70', 156, (t) => ({ cx: 78, cy: 78, radius: 70, chart: crowded, t }));
  show(
    'Bi-wheel, radius 96: Juniper inside, Sol outside, top five lines',
    216,
    large(juniper.chart, { radius: 96, other: sol.chart, slot: 0, otherSlot: 1, aspects: pair }),
  );

  // The large wheel with each focus in turn.
  {
    const bodies: BodyId[] = ['moon', 'sun', 'saturn', 'asc'];
    const focus = { bodies: [] as BodyId[], aspect: null as Aspect | null };
    const spec: WheelSpec = {
      cx: 108,
      cy: 108,
      radius: 100,
      chart: juniper.chart,
      tints: TINTS,
      aspects: juniper.chart.aspects,
      focus,
      t: 0,
    };
    show('Focus on the large wheel: a body, then an aspect', 216, (t) => {
      const step = Math.floor(t / 3.2) % (bodies.length + 1);
      focus.bodies.length = 0;
      focus.aspect = null;
      if (step < bodies.length) focus.bodies.push(bodies[step] as BodyId);
      else {
        const a = juniper.chart.aspects[0] as Aspect;
        focus.bodies.push(a.a, a.b);
        focus.aspect = a;
      }
      spec.t = t;
      return spec;
    });
  }
  {
    const a = pair[0] as Aspect;
    const focus = { bodies: [a.a], otherBodies: [a.b], aspect: a };
    show(
      'Bi-wheel with one aspect in focus',
      216,
      large(juniper.chart, { radius: 96, other: sol.chart, aspects: pair, focus }),
    );
  }

  // The mini wheel, as a reading draws it, at 1x beside the zoomed one.
  const mini = (title: string, more: Partial<WheelSpec>): void => {
    for (const scale of zoom === 1 ? [1] : [1, zoom, 4]) {
      const spec: WheelSpec = {
        cx: 48,
        cy: 48,
        radius: 44,
        mini: true,
        chart: juniper.chart,
        tints: TINTS,
        t: 0,
        ...more,
      };
      show(
        `${title} (${scale}x)`,
        96,
        (t) => {
          spec.t = t;
          return spec;
        },
        scale,
      );
    }
  };
  mini('Mini: no focus', {});
  mini('Mini: a body', { focus: { bodies: ['moon'] } });
  mini('Mini: a body and its sign', { focus: { bodies: ['moon'], sign: 'capricorn' } });
  mini('Mini: a sign', { focus: { sign: 'leo' } });
  mini('Mini: the bare zodiac', { chart: null });
  mini('Mini: the bare zodiac, a sign', { chart: null, focus: { sign: 'scorpio' } });
  mini('Mini: an aspect', {
    focus: {
      bodies: ['sun', 'mars'],
      aspect:
        juniper.chart.aspects.find((a) => a.a === 'sun' && a.b === 'mars') ??
        juniper.chart.aspects[0],
    },
  });
  mini('Mini: no birth time', { chart: noTime, focus: { bodies: ['venus'] } });
  mini('Mini: crowded', { chart: crowded, focus: { bodies: ['mars'] } });
  {
    const a = pair[0] as Aspect;
    mini('Mini: a pair, as a reading shows it', {
      other: sol.chart,
      only: [a.a],
      otherOnly: [a.b],
      focus: { bodies: [a.a], otherBodies: [a.b], aspect: a },
    });
    mini('Mini: a pair, every body (not used: too much for 88 px)', {
      other: sol.chart,
      aspects: pair,
    });
  }

  // The cast, scrubbing 0 to 1 and holding.
  {
    const spec: WheelSpec = {
      cx: 108,
      cy: 108,
      radius: 100,
      chart: juniper.chart,
      t: 0,
      progress: 0,
    };
    const label = show('The cast', 216, (t) => {
      spec.t = t;
      spec.progress = Math.min(1, (t % 7) / 5);
      return spec;
    });
    g.animate(() => {
      label.textContent = `The cast: progress ${(spec.progress ?? 1).toFixed(2)}`;
    });
    const spec2: WheelSpec = { cx: 48, cy: 48, radius: 44, chart: sol.chart, t: 0, progress: 0 };
    show('The cast, mini', 96, (t) => {
      spec2.t = t;
      spec2.progress = Math.min(1, (t % 7) / 5);
      return spec2;
    });
  }

  // The cost of a frame, measured here rather than guessed.
  {
    const c = pixelCanvas(216, 216, 1, BG);
    const r = new CanvasRenderer(c.ctx);
    const out = el('p', { class: 'label', text: 'Measuring...' });
    out.id = 'wheel-cost';
    root.append(out);
    const cases: [string, WheelSpec][] = [
      [
        'radius 100 with 8 lines and a focus',
        {
          cx: 108,
          cy: 108,
          radius: 100,
          chart: juniper.chart,
          tints: TINTS,
          aspects: juniper.chart.aspects,
          focus: { bodies: ['moon'] },
          t: 0,
        },
      ],
      [
        'bi-wheel 96',
        {
          cx: 108,
          cy: 108,
          radius: 96,
          chart: juniper.chart,
          other: sol.chart,
          aspects: pair,
          t: 0,
        },
      ],
      [
        'mini',
        {
          cx: 48,
          cy: 48,
          radius: 44,
          mini: true,
          chart: juniper.chart,
          focus: { bodies: ['moon'] },
          t: 0,
        },
      ],
    ];
    const timer = window.setTimeout(() => {
      const parts: string[] = [];
      for (const [name, spec] of cases) {
        drawWheel(r, spec);
        const N = 500;
        const t0 = performance.now();
        for (let i = 0; i < N; i++) {
          spec.t = i / 60;
          drawWheel(r, spec);
        }
        // Reading a pixel back makes the browser finish the drawing it was asked for.
        c.ctx.getImageData(0, 0, 1, 1);
        parts.push(`${name}: ${((performance.now() - t0) / N).toFixed(3)} ms`);
      }
      out.textContent = `drawWheel, mean of 500 frames after the first. ${parts.join('; ')}`;
    }, 300);
    return () => window.clearTimeout(timer);
  }
});
