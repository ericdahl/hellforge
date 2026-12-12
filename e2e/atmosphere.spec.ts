import { expect, test, type Page } from '@playwright/test';

/** Loudness of the music bus over a short window, via an analyser tapped onto it. */
async function musicLevel(page: Page, ms = 1500): Promise<number> {
  return page.evaluate(async (ms) => {
    const a = (window as any).game.audio;
    const ctx: AudioContext = a.ctx;
    const an = ctx.createAnalyser();
    an.fftSize = 2048;
    a.music.bus.connect(an);
    const buf = new Float32Array(an.fftSize);
    let peak = 0;
    const t0 = performance.now();
    while (performance.now() - t0 < ms) {
      await new Promise((r) => setTimeout(r, 50));
      an.getFloatTimeDomainData(buf);
      for (const v of buf) peak = Math.max(peak, Math.abs(v));
    }
    a.music.bus.disconnect(an);
    return peak;
  }, ms);
}

test('music plays, follows the area and the settings; weather fills each area', async ({ page, isMobile }, info) => {
  test.skip(isMobile, 'one run is enough');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/?autostart&seed=7');
  await page.waitForFunction(() => !!(window as any).game);
  await page.mouse.click(400, 300); // a gesture unlocks audio
  await expect.poll(() => page.evaluate(() => (window as any).game.audio.ctx?.state)).toBe('running');
  expect(await page.evaluate(() => (window as any).game.audio.music.theme)).toBe('town');
  const level = await musicLevel(page, 4000);
  expect(level).toBeGreaterThan(0.002);
  expect(level).toBeLessThan(0.5);

  // Turning music off silences the score.
  await page.evaluate(() => (window as any).game.toggleSetting('music'));
  await page.waitForTimeout(1500);
  expect(await musicLevel(page, 800)).toBeLessThan(0.002);
  await page.evaluate(() => (window as any).game.toggleSetting('music'));

  for (const id of ['town', 'cinder_fields', 'gloomwood', 'hollow_cave', 'sunken_chapel', 'catacombs1', 'hellforge', 'tel_maresh', 'ashfall_road', 'glass_sea', 'carrion_mesa', 'whisper_cistern', 'buried_bazaar', 'noon_vault', 'emberwatch_ruins', 'rimefall_pass', 'drowned_mines', 'bellfounders_halls', 'cold_furnace', 'hellforge_heart']) {
    await page.evaluate((id) => {
      const w = (window as any).game.world;
      w.enterArea(id, 'start');
      w.player.invuln = 999;
      for (const m of w.area.monsters) m.alert = false;
    }, id);
    await page.waitForTimeout(1200);
    const theme = await page.evaluate(() => (window as any).game.world.area.level.theme);
    expect(await page.evaluate(() => (window as any).game.audio.music.theme)).toBe(theme);
    await page.screenshot({ path: `test-results/${info.project.name}-weather-${id}.png` });
  }

  // Low life, chill and poison tint the screen edges.
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.player.life = w.stats.maxLife * 0.15;
    w.player.chill = 3;
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `test-results/${info.project.name}-vignette.png` });
  expect(errors).toEqual([]);
});

test('crows, rats, fireflies and moths come and go, and follow the weather switch', async ({ page }, info) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const shot = (name: string) => page.screenshot({ path: `test-results/${info.project.name}-critters-${name}.png` });
  type Seen = { kind: string; state: string; x: number; y: number; z: number };
  const critters = (): Promise<Seen[]> => page.evaluate(() => (window as any).game.renderer.critters.list.map((c: any) => ({ kind: c.kind, state: c.state, x: c.x, y: c.y, z: c.z })));
  /** Enters an area with the hero safe and nothing near enough to bother him. */
  const enter = (id: string) =>
    page.evaluate((id) => {
      const w = (window as any).game.world;
      w.enterArea(id, 'start');
      w.player.invuln = 999;
      for (const m of w.area.monsters) m.alert = false;
    }, id);
  /** Stands the hero on a floor tile about `d` tiles from a point, with no monster within reach. */
  const standNear = (x: number, y: number, d: number) =>
    page.evaluate(
      ([x, y, d]) => {
        const g = (window as any).game;
        const w = g.world;
        const l = w.area.level;
        const p = w.player;
        for (let i = 0; i < 32; i++) {
          const a = (i / 32) * Math.PI * 2;
          const tx = x + Math.cos(a) * d;
          const ty = y + Math.sin(a) * d;
          if (l.tiles[Math.floor(ty) * l.w + Math.floor(tx)] !== 1) continue;
          p.x = tx;
          p.y = ty;
          break;
        }
        w.area.monsters = w.area.monsters.filter((m: any) => Math.hypot(m.x - p.x, m.y - p.y) > 25);
        g.renderer.cam.snap(p.x, p.y);
      },
      [x, y, d] as const,
    );

  await page.goto('/?autostart&class=reaver&seed=1');
  await page.waitForFunction(() => !!(window as any).game);

  // Crows peck beside the bones and graves of the Cinder Fields, and take off as the hero comes near.
  await enter('cinder_fields');
  await expect.poll(async () => (await critters()).filter((c) => c.kind === 'crow').length).toBeGreaterThan(0);
  const crow = (await critters()).find((c) => c.kind === 'crow')!;
  await standNear(crow.x, crow.y, 4.6);
  await page.waitForTimeout(400);
  expect((await critters()).find((c) => c.kind === 'crow' && c.x === crow.x && c.y === crow.y)?.state).toBe('idle');
  await shot('crow-ground');
  await standNear(crow.x, crow.y, 1.6);
  await expect.poll(async () => (await critters()).some((c) => c.kind === 'crow' && c.state === 'flee'), { timeout: 1000 }).toBe(true);
  await page.waitForTimeout(500);
  await shot('crow-air');
  const t0 = Date.now();
  await expect.poll(async () => (await critters()).filter((c) => c.state === 'flee').length, { timeout: 3000 }).toBe(0);
  expect(Date.now() - t0).toBeLessThan(3000);

  // A rat runs across the floor of the Hollow Cave within 15 seconds.
  await enter('hollow_cave');
  const ratAfter = await page.evaluate(async () => {
    const c = (window as any).game.renderer.critters;
    const t0 = performance.now();
    while (performance.now() - t0 < 15_000) {
      await new Promise(requestAnimationFrame);
      if (c.list.some((q: any) => q.kind === 'rat')) return (performance.now() - t0) / 1000;
    }
    return -1;
  });
  expect(ratAfter).toBeGreaterThanOrEqual(0);
  await shot('rat');

  // Fireflies in Gloomwood, moths round the fires in camp.
  await enter('gloomwood');
  await page.waitForTimeout(1200);
  expect((await critters()).filter((c) => c.kind === 'firefly').length).toBeGreaterThanOrEqual(7);
  await shot('fireflies');
  await enter('town');
  await page.waitForTimeout(1200);
  expect((await critters()).filter((c) => c.kind === 'moth').length).toBeGreaterThanOrEqual(2);
  for (const c of await critters()) expect(c.kind).toBe('moth');

  // With the weather off there are none at all.
  await page.goto('/?autostart&class=reaver&seed=1&off=weather');
  await page.waitForFunction(() => !!(window as any).game);
  for (const id of ['town', 'cinder_fields', 'gloomwood']) {
    await enter(id);
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => (window as any).game.renderer.critters.count)).toBe(0);
  }
  expect(errors).toEqual([]);
});
