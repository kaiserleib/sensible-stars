import { defineConfig, devices } from '@playwright/test';

// Chromium only, with phone emulation. The iPhone descriptor defaults to WebKit, so the
// browser is pinned back to Chromium (viewport, DPR, touch, UA stay).
// E2E_PORT lets parallel worktrees run the suite without reusing each other's server.
const PORT = Number(process.env.E2E_PORT) || 5140;
const CI = !!process.env.CI;
const PERF = /perf\.spec\.ts$/;
const SMOKE = /smoke\.spec\.ts$/;
// iPhone 13: 390×844, the size the specs are written for.
const iphone = { ...devices['iPhone 13'], browserName: 'chromium' as const };
// Headless Chromium paces requestAnimationFrame by whatever the host gives it: 60 Hz on
// most machines, 8 to 15 Hz on a Mac whose display is asleep, where the app's clock falls
// behind and every wait in a spec stretches. Uncapped, every run sees the same thing: the
// fixed 60 Hz sim in real time, and as many rendered frames as the machine can make.
const UNCAPPED = { args: ['--disable-gpu-vsync', '--disable-frame-rate-limit'] };
// On a hosted runner four uncapped pages would fight over two cores.
const PHONE = CI ? {} : UNCAPPED;

export default defineConfig({
  testDir: '.',
  timeout: CI ? 180_000 : 90_000,
  expect: { timeout: CI ? 15_000 : 5_000 },
  // Each test has its own browser context and, with `?save=`, its own in-memory save; the
  // ones on the real store keep it in that context's localStorage. So they can share the
  // machine.
  fullyParallel: true,
  workers: CI ? 2 : 4,
  // A hosted runner can stall for seconds; a real failure fails twice.
  retries: CI ? 1 : 0,
  forbidOnly: CI,
  reporter: CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'iphone', testIgnore: PERF, use: { ...iphone, launchOptions: PHONE } },
    // A second screen (412×915) for the smoke test only: it boots, plays and leaves.
    {
      name: 'pixel',
      testMatch: SMOKE,
      use: { ...devices['Pixel 7'], browserName: 'chromium', launchOptions: PHONE },
    },
    // The performance run wants the machine to itself: it starts once the phone projects
    // have finished (and is skipped if they fail).
    {
      name: 'perf',
      testMatch: PERF,
      dependencies: ['iphone', 'pixel'],
      use: { ...iphone, launchOptions: UNCAPPED },
    },
  ],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    // Defaults to this config's folder; Vite must run from the project root.
    cwd: '..',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
