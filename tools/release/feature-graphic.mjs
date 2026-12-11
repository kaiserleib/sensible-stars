// Composes the Play Store feature graphic (1024×500, PNG without alpha) and copies the
// 512×512 store icon beside it. Needs the dev server and the Play tablet screenshots:
//   npx vite --port 5141
//   node tools/release/screenshots.mjs        (or SHOT_PLATFORM=android-tablet7)
//   node tools/release/feature-graphic.mjs
// The picture: the night sky, a chart wheel, the logo and Vesper. The name is the only
// text, and nothing touches an edge (Play crops the graphic's edges in some placements).
import { readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { chromium } from '@playwright/test';

const BASE = process.env.SHOT_URL ?? 'http://localhost:5141';
const OUT_DIR = new URL('../../store/screenshots/', import.meta.url);
const out = new URL('feature-graphic.png', OUT_DIR).pathname;
const iconOut = new URL('play-icon-512.png', OUT_DIR).pathname;

// The wheel comes from the cast screenshot of the 7-inch tablet set, where the game is
// drawn at 6 device px a pixel: a wheel of radius 100 centred at (120, 115) logical px.
const WHEEL_SHOT = new URL('android-tablet7/1-cast.png', OUT_DIR);
const SHOT_W = 1440;
const SHOT_SCALE = 6;
const WHEEL = { cx: 120 * SHOT_SCALE, cy: 115 * SHOT_SCALE, r: 101, tab: 108 };
// The sky's first band ends this many logical px below the wheel's centre in that shot;
// the graphic's sky changes band on the same line, so the cut-out has no visible edge.
const BAND_BELOW = 61;
const wheelShot = `data:image/png;base64,${readFileSync(WHEEL_SHOT).toString('base64')}`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.goto(`${BASE}/?mute`);

// The logo and Vesper are drawn by the game's own code, not cut out of a screenshot.
const art = await page.evaluate(async () => {
  await import('/src/art/index.ts');
  const { logoCanvas } = await import('/src/ui/logo.ts');
  const { getCompiled } = await import('/src/gfx/spriteCache.ts');
  const v = getCompiled('vesper_full');
  const frame = document.createElement('canvas');
  frame.width = v.w;
  frame.height = v.h;
  frame.getContext('2d').drawImage(v.sheet, 0, 0);
  const logo = logoCanvas();
  return {
    logo: { url: logo.toDataURL(), w: logo.width, h: logo.height },
    vesper: { url: frame.toDataURL(), w: v.w, h: v.h },
  };
});

// Stars from a fixed seed, so the graphic is the same on every run.
let seed = 302;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const CROSS = 'box-shadow:4px 0 #585890,-4px 0 #585890,0 4px #585890,0 -4px #585890;';
const stars = Array.from({ length: 150 }, () => {
  const big = rand() < 0.08;
  const tone = ['#e8e0c8', '#a8a8c8', '#585890', '#585890'][Math.floor(rand() * 4)];
  const x = Math.floor(rand() * 256) * 4;
  const y = Math.floor(rand() * 125) * 4;
  const color = big ? '#e8e0c8' : tone;
  return `<i style="left:${x}px;top:${y}px;background:${color};${big ? CROSS : ''}"></i>`;
}).join('');

const LOGO_K = 3;
const VESPER_K = 3;
// Graphic px per screenshot px, and where the wheel's centre sits in the graphic.
const k = 2 / SHOT_SCALE;
const CX = 250;
const CY = 250;
const bandY = Math.round(CY + BAND_BELOW * SHOT_SCALE * k);
/** A round cut-out of the shot, `r` logical px around the wheel's centre. */
const disc = (r) => {
  const d = 2 * r * SHOT_SCALE * k;
  return `position:absolute;left:${CX - d / 2}px;top:${CY - d / 2}px;width:${d}px;height:${d}px;
    border-radius:50%;background:url(${wheelShot}) ${-(WHEEL.cx - r * SHOT_SCALE) * k}px
    ${-(WHEEL.cy - r * SHOT_SCALE) * k}px / ${SHOT_W * k}px auto;`;
};
const html = `<!doctype html><style>
  * { margin: 0; image-rendering: pixelated; }
  body { width: 1024px; height: 500px; overflow: hidden; position: relative;
         background: linear-gradient(#080818 0 ${bandY}px, #101030 ${bandY}px); }
  i { position: absolute; width: 4px; height: 4px; }
  /* The wheel to its rim, and a wider cut of its top half for the sign's tab, which
     stands proud of the rim (below the rim the shot has Vesper's card in it). */
  .top { position: absolute; left: 0; top: 0; width: 500px; height: ${CY}px; overflow: hidden; }
  .right { position: absolute; left: 500px; top: 0; width: 468px; height: 500px; display: flex;
           flex-direction: column; align-items: center; justify-content: center; gap: 26px; }
</style>${stars}<div class="top"><div style="${disc(WHEEL.tab)}"></div></div>
<div style="${disc(WHEEL.r)}"></div>
<div class="right">
  <img src="${art.logo.url}" width="${art.logo.w * LOGO_K}" height="${art.logo.h * LOGO_K}">
  <img src="${art.vesper.url}" width="${art.vesper.w * VESPER_K}" height="${art.vesper.h * VESPER_K}">
</div>`;

await page.setContent(html);
await page.waitForTimeout(500);
// The default screenshot is opaque: Play wants a 24-bit PNG with no alpha.
await page.screenshot({ path: out });
console.log(out);

// The store icon is the PWA's 512 px icon, from the same generator as the launcher icons.
const icon = await page.request.get(`${BASE}/icons/icon-512.png`);
if (!icon.ok()) throw new Error(`icon-512.png: HTTP ${icon.status()}`);
writeFileSync(iconOut, await icon.body());
console.log(iconOut);
await browser.close();
