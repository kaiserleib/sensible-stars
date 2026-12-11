import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import game from '../game.config.json';
import { inflateSync } from 'node:zlib';
import type { Rollup } from 'vite';
import { describe, expect, it } from 'vitest';
import { GOLD, MOTH, NIGHT } from '../src/gfx/palette';
import {
  ICON_ART_AT,
  ICON_BACKDROP_AT,
  ICON_BG,
  renderIcon,
  renderScene,
} from '../tools/pwa/icons';
import { STATIC_PRECACHE, WEB_ICONS, entryFiles, isNativeOnly } from '../tools/pwa/plugin';
import { encodePng, pngSize } from '../tools/pwa/png';

type Img = { w: number; data: Uint8ClampedArray };
const hexAt = (img: Img, x: number, y: number): string => {
  const i = (y * img.w + x) * 4;
  return `#${[0, 1, 2].map((c) => (img.data[i + c] ?? 0).toString(16).padStart(2, '0')).join('')}`;
};

describe('PWA icons', () => {
  it('icons have the requested size and are fully opaque (iOS shows alpha as black)', () => {
    for (const style of ['square', 'maskable'] as const) {
      for (const size of [32, 180, 192]) {
        const img = renderIcon(size, style);
        expect([img.w, img.h]).toEqual([size, size]);
        for (let i = 3; i < img.data.length; i += 4) expect(img.data[i]).toBe(255);
      }
    }
  });

  it('sits on the theme color', () => {
    expect(ICON_BG).toBe(game.themeColor);
    // The wheel is a disc: every corner of the square icon is the theme color.
    const img = renderIcon(192, 'square');
    expect(hexAt(img, ICON_BACKDROP_AT[0] * 3, ICON_BACKDROP_AT[1] * 3)).toBe(ICON_BG);
    for (const [x, y] of [
      [0, 0],
      [191, 0],
      [0, 191],
      [191, 191],
    ] as const)
      expect(hexAt(img, x, y)).toBe(ICON_BG);
    const mask = renderIcon(512, 'maskable');
    for (const [x, y] of [
      [0, 0],
      [511, 0],
      [0, 511],
      [511, 511],
    ] as const)
      expect(hexAt(mask, x, y)).toBe(ICON_BG);
  });

  it('is a picture, not a flat color, and still one at 48 px', () => {
    const colors = (img: Img): number => {
      const seen = new Set<number>();
      for (let i = 0; i < img.data.length; i += 4)
        seen.add(
          ((img.data[i] ?? 0) << 16) | ((img.data[i + 1] ?? 0) << 8) | (img.data[i + 2] ?? 0),
        );
      return seen.size;
    };
    const scene = renderScene(0);
    expect([scene.w, scene.h]).toEqual([64, 64]);
    expect(colors(scene)).toBeGreaterThan(12);
    expect(colors(renderIcon(48, 'square'))).toBeGreaterThan(12);
    let bare = 0;
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) if (hexAt(scene, x, y) === ICON_BG) bare++;
    expect(bare).toBeLessThan(64 * 64 * 0.5);
    // The gold rim, the night behind her, Vesper's wings and the frames of her glasses.
    const has = (hex: string): boolean => {
      for (let y = 0; y < 64; y++)
        for (let x = 0; x < 64; x++) if (hexAt(scene, x, y) === hex) return true;
      return false;
    };
    for (const hex of [GOLD.light, GOLD.base, NIGHT.dark, MOTH.base, MOTH.hot, NIGHT.light])
      expect(has(hex), hex).toBe(true);
  });

  it('has a tick on the rim at each quarter and nowhere else', () => {
    const scene = renderScene(0);
    // Mid-band, 27 art pixels from the centre.
    for (const [x, y] of [
      [32, 5],
      [32, 58],
      [5, 32],
      [58, 32],
    ] as const)
      expect(hexAt(scene, x, y), `${x},${y}`).toBe(GOLD.light);
    for (const [x, y] of [
      [51, 13],
      [13, 51],
      [20, 8],
    ] as const)
      expect(hexAt(scene, x, y), `${x},${y}`).toBe(NIGHT.base);
  });

  it('maskable art is the square art inset by 10% per side', () => {
    const square = renderScene(0);
    const mask = renderScene(8);
    expect(square.w / mask.w).toBe(0.8);
    // The whole scene lands at the same place relative to the margin.
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) expect(hexAt(mask, x + 8, y + 8)).toBe(hexAt(square, x, y));
    for (const [x, y] of ICON_ART_AT) expect(hexAt(square, x, y)).not.toBe(ICON_BG);
    // Nothing but backdrop in the corners a circular mask cuts off.
    expect(hexAt(mask, 2, 2)).toBe(ICON_BG);
    expect(hexAt(mask, 77, 2)).toBe(ICON_BG);
    // The wheel stays inside the 80% safe zone (a circle of radius 32 of the 80 art
    // pixels): outside it there is only sky.
    const wheel = [GOLD.light, GOLD.base, NIGHT.base, NIGHT.dark, MOTH.base, MOTH.hot];
    for (let y = 0; y < 80; y++)
      for (let x = 0; x < 80; x++)
        if (Math.hypot(x + 0.5 - 40, y + 0.5 - 40) > 32)
          expect(wheel, `${x},${y}`).not.toContain(hexAt(mask, x, y));
  });

  it('integer scales stay crisp pixel art', () => {
    const scene = renderScene(0);
    const img = renderIcon(192, 'square');
    for (const [x, y] of ICON_ART_AT)
      expect(hexAt(img, 3 * x + 2, 3 * y + 2)).toBe(hexAt(scene, x, y));
  });

  it('encodes a valid, deterministic PNG', () => {
    const img = renderIcon(48, 'square');
    const a = encodePng(img);
    expect(a.equals(encodePng(img))).toBe(true);
    expect(pngSize(a)).toEqual({ w: 48, h: 48 });
    // IDAT holds filter byte + RGBA rows.
    const len = a.readUInt32BE(33);
    expect(a.toString('ascii', 37, 41)).toBe('IDAT');
    const raw = inflateSync(a.subarray(41, 41 + len));
    expect(raw.length).toBe((48 * 4 + 1) * 48);
    expect([...raw.subarray(1, 5)]).toEqual([...img.data.subarray(0, 4)]);
  });
});

describe('identity', () => {
  it('package.json, capacitor.config.ts and game.config.json agree', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { name: string };
    const cap = readFileSync('capacitor.config.ts', 'utf8');
    expect(pkg.name).toBe(game.slug);
    expect(cap).toContain(`appId: '${game.bundleId}'`);
    expect(cap).toContain(`appName: '${game.name}'`);
    expect(cap).toContain(`backgroundColor: '${game.themeColor}'`);
    expect(game.site.endsWith(`/${game.slug}/`)).toBe(true);
  });

  it('holds no private values in any tracked file', () => {
    // The repository is public. The Apple team id lives in .env.local (APPLE_TEAM_ID),
    // and the one contact address is on the privacy page.
    expect(Object.keys(game)).not.toContain('appleTeamId');
    const tracked = execSync('git ls-files', { encoding: 'utf8' })
      .split('\n')
      .filter((f) => f && f !== 'package-lock.json');
    expect(tracked.length).toBeGreaterThan(50);
    const address = /[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}\b/i;
    // An id written out beside the words, or assigned to one of the names it goes by.
    const teamId =
      /[Tt]eam[ _-]?[Ii][Dd]\W{1,4}[A-Z0-9]{10}\b|(DEVELOPMENT_TEAM|APPLE_TEAM_ID|teamID)\W{1,12}[A-Z0-9]{10}\b/;
    // The patterns do catch the real thing (assembled here so this file stays clean).
    expect(address.test(['someone', 'example.com'].join('@'))).toBe(true);
    expect(teamId.test(`DEVELOPMENT_TEAM = ${'A1B2C'.repeat(2)};`)).toBe(true);
    expect(teamId.test(`Apple team id: ${'A1B2C'.repeat(2)}`)).toBe(true);
    for (const file of tracked) {
      let text: string;
      try {
        text = readFileSync(file, 'utf8');
      } catch {
        continue; // deleted in the working tree
      }
      // An asset catalog names its retina images `AppIcon-512@2x.png`: not an address.
      const prose = text.replace(/@[23]x\.png/g, '');
      if (file !== 'public/privacy.html' && file !== 'public/licenses.txt')
        expect(address.exec(prose)?.[0], file).toBeUndefined();
      expect(teamId.exec(text)?.[0], file).toBeUndefined();
    }
    // The licence notice has its author's address, in the copyright line it must keep whole.
    const notices = readFileSync('public/licenses.txt', 'utf8').split('\n');
    const withAddress = notices.filter((line) => address.test(line));
    expect(withAddress.length).toBe(1);
    expect(withAddress[0]).toMatch(/^Copyright \(c\) /);
    // The privacy page has exactly the one address stamping wrote, as a link and as its text.
    const page = readFileSync('public/privacy.html', 'utf8');
    const found = new Set(page.match(new RegExp(address.source, 'gi')) ?? []);
    expect(found.size).toBe(1);
  });
});

describe('PWA manifest', () => {
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as {
    name: string;
    short_name: string;
    description: string;
    categories: string[];
    start_url: string;
    scope: string;
    display: string;
    orientation: string;
    background_color: string;
    theme_color: string;
    icons: { src: string; sizes: string; purpose: string }[];
  };

  it('describes a portrait fullscreen app on the theme color', () => {
    expect(manifest.name).toBe(game.name);
    expect(manifest.display).toBe('fullscreen');
    expect(manifest.orientation).toBe('portrait');
    expect(manifest.background_color).toBe(game.themeColor);
    expect(manifest.theme_color).toBe(game.themeColor);
  });

  it('has a short name that fits under a home-screen icon', () => {
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);
    expect(game.name.startsWith(manifest.short_name)).toBe(true);
  });

  it('says what the app is: lifestyle and entertainment, not a game and not health', () => {
    const html = readFileSync('index.html', 'utf8').replace(/\s+/g, ' ');
    expect(manifest.description).toBe(
      'A birth-chart calculator with a level-headed astrologer in it.',
    );
    expect(html).toContain(`content="${manifest.description}"`);
    expect(html).toContain(
      `<meta name="apple-mobile-web-app-title" content="${manifest.short_name}" />`,
    );
    expect(manifest.categories).toEqual(['lifestyle', 'entertainment']);
  });

  it('uses relative URLs so it works under any Pages path', () => {
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    for (const path of STATIC_PRECACHE) expect(path).not.toMatch(/^\/|:\/\//);
  });

  it('every icon is generated at the declared size', () => {
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
    for (const icon of manifest.icons) {
      const def = WEB_ICONS[icon.src];
      expect(def, icon.src).toBeDefined();
      expect(icon.sizes).toBe(`${def?.size}x${def?.size}`);
      expect(def?.style).toBe(icon.purpose === 'maskable' ? 'maskable' : 'square');
    }
  });

  it('index.html links the manifest and icons with relative URLs', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('<link rel="manifest" href="manifest.webmanifest" />');
    expect(html).toContain('href="icons/apple-touch-icon.png"');
    expect(html).toContain(`<meta name="theme-color" content="${game.themeColor}" />`);
    expect(html).toContain(`<title>${game.name}</title>`);
  });
});

describe('what the pages say', () => {
  const flat = (file: string): string => readFileSync(file, 'utf8').replace(/\s+/g, ' ');

  it('the privacy page says what is stored, where, and how to delete it', () => {
    const page = flat('public/privacy.html');
    expect(page).toContain(game.name);
    expect(page).toContain(game.publisher);
    expect(page).toMatch(/no accounts, no ads, no analytics and no tracking/);
    expect(page).toMatch(/names and birth details you enter/);
    expect(page).toMatch(/saved on your device only/);
    expect(page).toMatch(/downloads is its own files/);
    expect(page).toMatch(/makes no other network requests/);
    expect(page).toMatch(/DELETE EVERYTHING/);
    expect(page).toMatch(/Other people's birth details/);
    expect(page).toMatch(/not medical advice/);
    expect(page).toMatch(/Effective \d{1,2} [A-Z][a-z]+ 20\d\d/);
    expect(page).not.toMatch(/\bgame\b/i);
    // Vesper's rule holds here too: no exclamation marks in anything a person reads.
    expect(page.slice(page.indexOf('<body>')).replace(/<[^>]*>/g, '')).not.toContain('!');
  });

  it('the privacy page and the listing make the four promises about the journal', () => {
    for (const file of ['public/privacy.html', 'store/listing.md']) {
      const text = flat(file);
      expect(text, file).toMatch(/stored only on (your|the) device/);
      expect(text, file).toMatch(/never reads, analyses or scores/);
      expect(text, file).toMatch(/only when you use EXPORT/);
      expect(text, file).toMatch(/DELETE EVERYTHING in Settings removes every page/);
    }
  });

  it('the app has the two buttons the privacy page names', () => {
    expect(readFileSync('src/ui/settings.ts', 'utf8')).toContain('DELETE EVERYTHING');
    expect(readFileSync('src/scenes/JournalScene.ts', 'utf8')).toContain('EXPORT');
  });

  it('nothing in the app talks to a network', () => {
    const files = execSync('git ls-files src', { encoding: 'utf8' })
      .split('\n')
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
    expect(files.length).toBeGreaterThan(100);
    const net = /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts/;
    for (const file of files) {
      let text: string;
      try {
        text = readFileSync(file, 'utf8');
      } catch {
        continue; // deleted in the working tree
      }
      expect(net.exec(text)?.[0], file).toBeUndefined();
    }
  });

  it('the README has the live URL, the credits and the disclaimer', () => {
    const readme = flat('README.md');
    expect(readme).toContain(game.site);
    expect(readme).toMatch(/astronomy-engine.*MIT/);
    expect(readme).toMatch(/GeoNames.*CC BY 4\.0/);
    expect(readme).toMatch(/entertainment and reflection/);
    expect(readme).toMatch(/not medical advice/);
    expect(readme).toContain('docs/design.md#vespers-rules-binding-on-every-line-of-text');
    expect(readFileSync('docs/design.md', 'utf8')).toContain(
      "## Vesper's rules (binding on every line of text)",
    );
  });

  it('ships the notices the two licences ask for', () => {
    const notices = readFileSync('public/licenses.txt', 'utf8');
    expect(notices).toMatch(/MIT License\n\nCopyright \(c\) [^\n]*Don Cross/);
    expect(notices).toMatch(/The above copyright notice and this permission notice/);
    expect(notices).toMatch(/GeoNames[\s\S]*Creative Commons Attribution 4\.0/);
    expect(STATIC_PRECACHE).toContain('licenses.txt');
  });

  it('the store listing is in Lifestyle, makes no health claim and fits the store limits', () => {
    const md = readFileSync('store/listing.md', 'utf8');
    const listing = flat('store/listing.md');
    expect(listing).not.toMatch(/DRAFT/);
    expect(listing).toMatch(/Lifestyle/);
    expect(listing).toMatch(/no health claims/i);
    expect(listing).toContain(`${game.site}privacy.html`);
    for (const [title, limit] of [
      ['Name', 30],
      ['Subtitle (App Store)', 30],
      ['Short description (Play)', 80],
      ['Promotional text (App Store)', 170],
      ['Keywords (App Store)', 100],
    ] as const) {
      const at = md.indexOf(`## ${title} [${limit}]\n`);
      expect(at, title).toBeGreaterThanOrEqual(0);
      const line = md.slice(md.indexOf('\n', at) + 1).split('\n')[0] ?? '';
      expect(line.length, title).toBeGreaterThan(0);
      expect(line.length, `${title}: ${line}`).toBeLessThanOrEqual(limit);
    }
    // The sections asc-listing.mjs sends whole.
    const section = (title: string): string => {
      const at = md.indexOf(`## ${title}`);
      expect(at, title).toBeGreaterThanOrEqual(0);
      const body = md.slice(md.indexOf('\n', at) + 1);
      const end = body.search(/^## /m);
      return (end < 0 ? body : body.slice(0, end)).trim();
    };
    expect(section('Description [4000]').length).toBeLessThanOrEqual(4000);
    expect(section('Review notes').length).toBeLessThanOrEqual(4000);
    // Keywords: comma-separated with no spaces, and none of the name's own words.
    const keywords = section('Keywords').split(',');
    expect(keywords.length).toBeGreaterThan(5);
    for (const k of keywords) {
      expect(k, k).toMatch(/^[a-z]+( [a-z]+)*$/);
      for (const word of game.name.toLowerCase().split(' ')) expect(k).not.toContain(word);
    }
    // What the app is sold as: nothing that reads as a health claim.
    const sold = [
      section('Subtitle'),
      section('Promotional text'),
      section('Keywords'),
      section('Description [4000]'),
    ].join('\n');
    expect(sold).not.toMatch(
      /anxi|depress|stress|mental health|well-?being|wellness|heal|cure|clinical|proven|mindful|self-care/i,
    );
    expect(sold.match(/therapy/gi)?.length).toBe(1);
    expect(sold).toMatch(/not medical advice and it is not therapy/);
  });

  it('the release tools and the native project file the app under Lifestyle', () => {
    const tool = readFileSync('tools/release/asc-listing.mjs', 'utf8');
    expect(tool).toContain("primaryCategory: cat('LIFESTYLE')");
    expect(tool).toContain("secondaryCategory: cat('ENTERTAINMENT')");
    expect(tool).not.toMatch(/GAMES|HEALTH|MEDICAL/);
    const plist = flat('ios/App/App/Info.plist');
    expect(plist).toContain('<string>public.app-category.lifestyle</string>');
    expect(plist).toMatch(/<key>ITSAppUsesNonExemptEncryption<\/key> <false\/>/);
    expect(plist).not.toMatch(/UsageDescription|UIRequiresFullScreen/);
    const project = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8');
    const version = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string })
      .version;
    expect(project).toContain(`MARKETING_VERSION = ${version};`);
    expect(project).toContain(`PRODUCT_BUNDLE_IDENTIFIER = ${game.bundleId};`);
    expect(project).not.toMatch(/DEVELOPMENT_TEAM/);
  });

  it('the Android project carries the same identity, and nothing it does not need', () => {
    const version = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string })
      .version;
    const gradle = readFileSync('android/app/build.gradle', 'utf8');
    expect(gradle).toContain(`applicationId "${game.bundleId}"`);
    expect(gradle).toContain(`versionName "${version}"`);
    // Secrets come from local.properties or the environment, never from this file.
    expect(gradle).not.toMatch(/(storePassword|keyPassword)\s+['"]/);
    expect(readFileSync('android/app/src/main/res/values/strings.xml', 'utf8')).toContain(
      `<string name="app_name">${game.name}</string>`,
    );
    const manifest = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
    expect(manifest).toContain('android:screenOrientation="portrait"');
    // The save and the journal stay out of Google's cloud backup (public/privacy.html).
    expect(manifest).toContain('android:allowBackup="false"');
    expect(manifest.match(/<uses-permission[^>]*>/g)).toEqual([
      '<uses-permission android:name="android.permission.INTERNET" />',
    ]);
    // Nothing is sold: no Play Billing in the build.
    expect(readFileSync('android/app/capacitor.build.gradle', 'utf8')).not.toMatch(/purchases/);
  });
});

describe('the precache list', () => {
  type Chunk = Rollup.OutputChunk;
  const chunk = (
    fileName: string,
    over: Partial<Pick<Chunk, 'isEntry' | 'name' | 'imports' | 'dynamicImports' | 'moduleIds'>>,
  ): Chunk =>
    ({
      type: 'chunk',
      fileName,
      name: fileName,
      isEntry: false,
      imports: [],
      dynamicImports: [],
      moduleIds: [],
      ...over,
    }) as unknown as Chunk;

  const bundle: Rollup.OutputBundle = {
    'assets/main.js': chunk('assets/main.js', {
      isEntry: true,
      name: 'main',
      imports: ['assets/flow.js'],
      dynamicImports: ['assets/capacitor.js'],
    }),
    'assets/flow.js': chunk('assets/flow.js', { dynamicImports: ['assets/places.js'] }),
    'assets/places.js': chunk('assets/places.js', { moduleIds: ['/repo/src/places/index.ts'] }),
    'assets/capacitor.js': chunk('assets/capacitor.js', {
      moduleIds: ['/repo/src/platform/capacitor/index.ts'],
      imports: ['assets/core.js'],
      dynamicImports: ['assets/web.js'],
    }),
    'assets/core.js': chunk('assets/core.js', {
      moduleIds: ['/repo/node_modules/@capacitor/core/dist/index.js'],
    }),
    'assets/web.js': chunk('assets/web.js', {
      moduleIds: ['/repo/node_modules/@capacitor/haptics/dist/esm/web.js'],
    }),
    'assets/gallery.js': chunk('assets/gallery.js', { isEntry: true, name: 'gallery' }),
  };

  it('covers the entry, what it imports, and the city table it loads on demand', () => {
    expect(entryFiles(bundle, 'main')).toEqual([
      'assets/flow.js',
      'assets/main.js',
      'assets/places.js',
    ]);
  });

  it('leaves out the native shell and the dev tool pages', () => {
    const files = entryFiles(bundle, 'main');
    for (const f of ['capacitor', 'core', 'web', 'gallery'])
      expect(files).not.toContain(`assets/${f}.js`);
    expect(isNativeOnly(['C:\\repo\\src\\platform\\capacitor\\index.ts'])).toBe(true);
    expect(isNativeOnly(['/repo/node_modules/@capgo/native-purchases/dist/esm/index.js'])).toBe(
      true,
    );
    expect(isNativeOnly(['/repo/src/places/index.ts'])).toBe(false);
  });

  it('includes the pages a player can open offline', () => {
    for (const f of ['./', 'index.html', 'manifest.webmanifest', 'privacy.html'])
      expect(STATIC_PRECACHE).toContain(f);
    for (const icon of Object.keys(WEB_ICONS)) expect(STATIC_PRECACHE).toContain(icon);
  });

  it('the app loads the city table lazily, so the list above is what covers it', () => {
    expect(readFileSync('src/scenes/BirthFormScene.ts', 'utf8')).toContain("import('../places')");
  });
});
