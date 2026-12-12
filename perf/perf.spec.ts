import { test, type Page } from '@playwright/test';

// The project has no Node type definitions (the game itself never touches Node), so what's needed is declared here.
declare const process: { env: Record<string, string | undefined> };
const nodeFs = 'node:fs';
const nodeOs = 'node:os';

// Rewrites PERF.md: frame rate, script time and canvas calls for a few set scenes on a phone-sized screen, with
// the CPU slowed down to be nearer a phone's. Headless Chromium paints in software, not on a GPU, so the frame
// rates are not a phone's; compare a run with the committed one to see what a change moved.
// PERF_THROTTLE=1 runs at full speed, PERF_OUT=path writes somewhere else.

const THROTTLE = Number(process.env.PERF_THROTTLE ?? 4);
const OUT = process.env.PERF_OUT ?? 'PERF.md';
const MEASURE_MS = 3000;

/**
 * A scene is `n` imps standing round the hero in the Cinder Fields, or with `hall`, the first boss hall (the Sunken
 * Chapel's): `veil` has the hero two tiles outside its veiled door looking in, `fight` has him inside with the boss
 * awake and `n` imps round the boss.
 */
type Scene = { name: string; n: number; state: 'plain' | 'flash' | 'chill'; hall?: 'veil' | 'fight' };
const SCENES: Scene[] = [
  { name: 'empty field', n: 0, state: 'plain' },
  { name: '3 monsters', n: 3, state: 'plain' },
  { name: '6 monsters', n: 6, state: 'plain' },
  { name: '12 monsters', n: 12, state: 'plain' },
  { name: '6 monsters, hit flash', n: 6, state: 'flash' },
  { name: '6 monsters, chilled', n: 6, state: 'chill' },
  { name: 'boss hall, veil up', n: 0, state: 'plain', hall: 'veil' },
  { name: 'boss hall, fight', n: 4, state: 'plain', hall: 'fight' },
];
const RATIOS = [2, 1];

/** Draws at `ratio` device pixels to a CSS pixel. */
async function setRatio(page: Page, ratio: number) {
  await page.evaluate((ratio) => {
    const g = (window as any).game;
    g.renderer.maxDpr = ratio;
    g.resize();
    g.renderer.hoverId = -1;
  }, ratio);
}

/**
 * With the world held still, the weather and the critters are the things left moving, and they are random and follow the
 * frame rate, so a scene would draw a few more or fewer of them each run. Lay down a fresh fall from a fixed seed and stop
 * it there, so the same scene draws the same picture every run. A shake or flash left from setting the scene up goes too.
 */
async function holdStill(page: Page) {
  await page.evaluate(() => {
    const g = (window as any).game;
    const r = g.renderer;
    const sky = r.weather;
    const update = Object.getPrototypeOf(sky).update;
    const random = Math.random;
    let s = 7;
    // mulberry32
    Math.random = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    try {
      // A new theme starts the air already full.
      sky.theme = '';
      update.call(sky, g.world, 0);
      // The crows by the bones, likewise placed afresh and held where they stand.
      r.critters.clear();
      Object.getPrototypeOf(r.critters).update.call(r.critters, g.world, 0);
    } finally {
      Math.random = random;
    }
    sky.update = () => {};
    r.critters.update = () => {};
    r.cam.shake = 0;
    r.flashFx.a = 0;
  });
}

/** Frame rate, slowest 5% of frames, script time and canvas calls per frame over `MEASURE_MS`. */
async function measure(page: Page) {
  return page.evaluate(async (ms) => {
    const perf = (window as any).perf;
    perf.script = perf.calls = 0;
    const times: number[] = [];
    let last = performance.now();
    const end = last + ms;
    while (performance.now() < end) {
      const now = await new Promise<number>(requestAnimationFrame);
      times.push(now - last);
      last = now;
    }
    times.sort((a, b) => a - b);
    const n = times.length;
    return { fps: (n * 1000) / ms, p95: times[Math.floor(n * 0.95)], script: perf.script / n, calls: perf.calls / n };
  }, MEASURE_MS);
}

test('performance report', async ({ page }) => {
  await page.goto('/?autostart&class=reaver&seed=7');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => (window as any).game.world.cmdInteract({ kind: 'exit', index: 0 }));
  await page.waitForFunction(() => (window as any).game.world.area.def.id === 'cinder_fields', null, { timeout: 20_000 });
  await page.evaluate(() => {
    const g = (window as any).game;
    const r = g.renderer;
    const w = g.world;
    // Hold the resolution where the report puts it, and the world still: nothing moves, and nothing can hurt the hero.
    g.adaptResolution = () => {};
    w.step = () => {};
    const perf = ((window as any).perf = { script: 0, calls: 0 });
    const render = r.render;
    r.render = function (...a: unknown[]) {
      const t = performance.now();
      try {
        return render.apply(this, a);
      } finally {
        perf.script += performance.now() - t;
      }
    };
    const P = CanvasRenderingContext2D.prototype as any;
    for (const n of ['fill', 'stroke', 'fillRect', 'clearRect', 'drawImage', 'createRadialGradient', 'createLinearGradient']) {
      const f = P[n];
      P[n] = function (this: unknown, ...a: unknown[]) {
        perf.calls++;
        return f.apply(this, a);
      };
    }
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });

  const rows = new Map<number, string[]>(RATIOS.map((r) => [r, []]));
  const record = (ratio: number, s: Scene, r: Awaited<ReturnType<typeof measure>>) => {
    const row = `| ${ratio} | ${s.name} | ${r.fps.toFixed(0)} | ${r.p95.toFixed(1)} | ${r.script.toFixed(1)} | ${Math.round(r.calls)} |`;
    rows.get(ratio)!.push(row);
    console.log(row);
  };

  // The Cinder Fields first, at each pixel ratio in turn.
  const field = SCENES.filter((s) => !s.hall);
  for (const ratio of RATIOS) {
    for (const s of field) {
      await setRatio(page, ratio);
      await page.evaluate(
        ([n, state]) => {
          const w = (window as any).game.world;
          const p = w.player;
          w.area.monsters = w.area.monsters.filter((m: any) => Math.hypot(m.x - p.x, m.y - p.y) > 25);
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2;
            const m = w.spawnMonster(w.area, 'imp', p.x + Math.cos(a) * 2.5, p.y + Math.sin(a) * 2.5, 'normal');
            if (state === 'flash') m.flash = 1e9;
            if (state === 'chill') m.chill = 1e9;
          }
        },
        [s.n, s.state] as const,
      );
      await page.waitForTimeout(500);
      await holdStill(page);
      record(ratio, s, await measure(page));
    }
  }

  // Then the hall. Stepping through the veil can't be undone without leaving, so each hall scene is set up once and
  // measured at every pixel ratio.
  for (const s of SCENES.filter((s) => s.hall)) {
    await page.evaluate(
      ([hall, n]) => {
        const g = (window as any).game;
        const w = g.world;
        const p = w.player;
        if (w.area.def.id !== 'sunken_chapel') w.enterArea('sunken_chapel', 'start');
        const ar = w.area.arena;
        const boss = w.area.monsters.find((m: any) => m.id === ar.bossId);
        if (hall === 'veil') {
          const gt = ar.gates[0];
          p.x = gt.x + 0.5 + gt.out.x * 2;
          p.y = gt.y + 0.5 + gt.out.y * 2;
        } else {
          w.enterHall();
          // Three tiles from the boss, towards the door the hero came in by, so both are in view.
          const out = ar.gates[0].out;
          p.x = boss.x + out.x * 3;
          p.y = boss.y + out.y * 3;
        }
        // Everything the hero has seen of the place is on the map, the hall included, and nothing else stands near.
        w.area.explored.fill(1);
        w.area.exploredRev++;
        w.area.monsters = w.area.monsters.filter((m: any) => m === boss || Math.hypot(m.x - p.x, m.y - p.y) > 25);
        // The sparks thrown as the veil shuts would never fade with the world held still.
        w.area.fx.length = 0;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + Math.PI / 4;
          w.spawnMonster(w.area, 'imp', boss.x + Math.cos(a) * 2, boss.y + Math.sin(a) * 2, 'normal');
        }
        g.renderer.cam.snap(p.x, p.y);
      },
      [s.hall!, s.n] as const,
    );
    for (const ratio of RATIOS) {
      await setRatio(page, ratio);
      await page.waitForTimeout(500);
      await holdStill(page);
      record(ratio, s, await measure(page));
    }
  }

  const { writeFileSync } = (await import(/* @vite-ignore */ nodeFs)) as { writeFileSync(path: string, text: string): void };
  const { cpus } = (await import(/* @vite-ignore */ nodeOs)) as { cpus(): { model: string }[] };
  const md = [
    '# Performance',
    '',
    'Written by `npm run perf` (`perf/perf.spec.ts`). Each scene is drawn at phone portrait size (390×844) with the world',
    'and the weather held still, at a fixed pixel ratio for 3 seconds. The field scenes are the Cinder Fields with imps standing',
    "around the hero. The boss hall scenes are the Sunken Chapel's hall: \"veil up\" has the hero two tiles outside its door",
    'looking in at the veil and the sigil, "fight" has him inside with the boss awake and four imps round him.',
    '',
    `CPU slowed ${THROTTLE}× (${cpus()[0]?.model ?? 'unknown CPU'}). Headless Chromium paints in software rather than on a GPU,`,
    'so frame rates are not what a phone gets; compare a run against this file to see what a change moved. Script time is',
    "the game's own drawing code only; the rest of each frame is the browser painting it. Canvas calls are fills, strokes,",
    'rectangles, images and gradients per frame, which do not depend on the machine.',
    '',
    '| Pixel ratio | Scene | Frames/s | Slowest 5% (ms) | Script ms/frame | Canvas calls/frame |',
    '|---|---|---|---|---|---|',
    ...RATIOS.flatMap((r) => rows.get(r)!),
    '',
  ].join('\n');
  writeFileSync(OUT, md);
});
