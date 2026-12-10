// Puts the sim tests' bot on the controls of a running dev build. `installBot` runs
// inside the page (pass it to Playwright's `page.evaluate`), so it must stay
// self-contained: no imports or closures from this file.
// Used by tools/release/screenshots.mjs and tools/ads/capture.mjs.

/**
 * Hands `world.input` to a god bot and returns nothing; `window.__ad` then holds
 * `{ world(), pin, log }`. `log` collects the `events` named, with the frame they fired
 * on. `pin` is the scaffold's stick hook: nothing reads it in this app.
 *
 * GameScene calls `input.writeIntent(world.input)` once a tick, after it has written the
 * player's own press, so replacing that method is how a bot takes over.
 */
export async function installBot({ events = [] } = {}) {
  const [{ godBot }, { input }] = await Promise.all([
    import('/tests/sim/bots.ts'),
    import('/src/input/index.ts'),
  ]);
  const bot = godBot();
  const world = () => window.__game.world;
  let started = null;
  const ad = (window.__ad = { world, pin: null, log: [] });
  input.writeIntent = () => {
    const w = world();
    if (!w) return;
    if (started !== w) {
      bot.start(w);
      started = w;
    }
    bot.decide(w);
  };
  for (const ev of events) {
    world().events.on(ev, () =>
      ad.log.push({ ev, t: +world().run.time.toFixed(2), frame: window.__shots?.() ?? 0 }),
    );
  }
}
