import { expect, test } from '@playwright/test';

// A boss waits in an eight-sided hall behind a veil. Walking into the veil starts the fight; winning it opens the hall
// and leaves a hoard.
test('a boss hall is sealed by a veil, the fight starts on walking in, and the boss leaves a hoard', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&seed=17&class=reaver');
  await page.waitForFunction(() => !!(window as any).game);
  const hall = () => page.evaluate(() => {
    const w = (window as any).game.world;
    const ar = w.area.arena;
    const boss = w.area.monsters.find((m: any) => m.id === ar.bossId);
    return { sealed: ar.sealed, engaged: ar.engaged, gates: ar.gates.length, calm: !!boss.calm, dead: !!boss.dead, life: boss.life / boss.maxLife };
  });

  // Stand in the corridor outside the Drowned Bishop's hall, where the veil and the name over the door can be seen.
  await page.evaluate(() => {
    const g = (window as any).game;
    const w = g.world;
    w.char.level = 14;
    w.refreshStats();
    w.player.life = w.stats.maxLife;
    w.enterArea('sunken_chapel', 'start');
    w.area.monsters = w.area.monsters.filter((m: any) => m.superId || m.calm);
    const ar = w.area.arena;
    const gt = ar.gates[0];
    w.player.x = gt.x + 0.5 + gt.out.x * 3;
    w.player.y = gt.y + 0.5 + gt.out.y * 3;
    // Light the whole place, so the hall shows from outside.
    w.area.explored.fill(1);
    g.renderer.cam.snap((w.player.x + ar.center.x) / 2, (w.player.y + ar.center.y) / 2);
  });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `test-results/${info.project.name}-arena-door.png` });
  let h = await hall();
  expect(h.sealed).toBe(true);
  expect(h.engaged).toBe(false);
  expect(h.gates).toBe(2);
  expect(h.calm).toBe(true);
  await expect(page.locator('.bossbar')).toBeHidden();

  // Nothing thrown from outside reaches him.
  await page.evaluate(() => {
    const w = (window as any).game.world;
    const boss = w.area.monsters.find((m: any) => m.id === w.area.arena.bossId);
    w.damageMonster(boss, { phys: 1e9, fire: 0, cold: 0, light: 0, poison: 0 });
  });
  expect((await hall()).life).toBe(1);

  // Walk at the boss: the hero is carried through the veil, the hall wakes, and the boss is named.
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.player.invuln = 9999;
    w.cmdMoveTo(w.area.arena.center.x + 0.5, w.area.arena.center.y + 0.5);
  });
  await expect.poll(async () => (await hall()).engaged, { timeout: 15000 }).toBe(true);
  await expect(page.locator('.announce.boss .an-t')).toHaveText('The Drowned Bishop');
  await expect(page.locator('.announce.boss .an-s')).toHaveText('Shepherd of the Sunken Chapel');
  await expect(page.locator('.bossbar')).toBeVisible();
  await expect(page.locator('.bossbar .bname')).toHaveText('The Drowned Bishop');
  expect((await hall()).calm).toBe(false);
  await page.evaluate(() => {
    const g = (window as any).game;
    const w = g.world;
    w.player.invuln = 9999;
    g.renderer.cam.snap(w.area.arena.center.x, w.area.arena.center.y);
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results/${info.project.name}-arena-intro.png` });
  // The bar sits clear of the edges of the screen, phone or desk.
  const bar = (await page.locator('.bossbar').boundingBox())!;
  const view = page.viewportSize()!;
  expect(bar.x).toBeGreaterThanOrEqual(0);
  expect(bar.x + bar.width).toBeLessThanOrEqual(view.width);

  // Hurt him and the bar follows.
  await page.evaluate(() => {
    const w = (window as any).game.world;
    const boss = w.area.monsters.find((m: any) => m.id === w.area.arena.bossId);
    w.player.invuln = 9999;
    w.damageMonster(boss, { phys: boss.maxLife * 0.4, fire: 0, cold: 0, light: 0, poison: 0 });
  });
  await expect.poll(async () => (await hall()).life).toBeLessThan(0.75);
  await page.waitForTimeout(2600);
  await page.screenshot({ path: `test-results/${info.project.name}-arena-fight.png` });

  // Kill him: the veil comes down and his hoard is left where he fell.
  await page.evaluate(() => {
    const w = (window as any).game.world;
    const boss = w.area.monsters.find((m: any) => m.id === w.area.arena.bossId);
    w.player.invuln = 9999;
    boss.invulnT = 0;
    w.damageMonster(boss, { phys: 1e9, fire: 0, cold: 0, light: 0, poison: 0 });
  });
  h = await hall();
  expect(h.dead).toBe(true);
  expect(h.sealed).toBe(false);
  await expect(page.locator('.bossbar')).toBeHidden({ timeout: 10000 });
  // The hoard arrives as the boss's shockwave fades.
  await expect.poll(() => page.evaluate(() => (window as any).game.world.area.objects.some((x: any) => x.trophy)), { timeout: 10000 }).toBe(true);
  // The hero gathers gold heaps within a stride, so count gold picked up as well as gold on the ground.
  const loot = () => page.evaluate(() => {
    const w = (window as any).game.world;
    const ground = w.area.ground as any[];
    return { items: ground.filter((g) => g.item).length, gold: w.char.gold + ground.reduce((n, g) => n + (g.gold ?? 0), 0) };
  });
  const before = await loot();
  await page.evaluate(() => {
    const g = (window as any).game;
    const w = g.world;
    g.close();
    const o = w.area.objects.find((x: any) => x.trophy);
    w.player.x = o.x + 1.2;
    w.player.y = o.y + 0.8;
    g.renderer.cam.snap(o.x, o.y);
  });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `test-results/${info.project.name}-arena-hoard.png` });
  await page.evaluate(() => {
    const w = (window as any).game.world;
    const o = w.area.objects.find((x: any) => x.trophy);
    w.cmdInteract({ kind: 'object', id: o.id });
  });
  await expect.poll(() => page.evaluate(() => (window as any).game.world.area.objects.find((x: any) => x.trophy).used), { timeout: 10000 }).toBe(true);
  const after = await loot();
  // Gold in heaps, and at least one thing worth wearing.
  expect(after.gold - before.gold).toBeGreaterThan(0);
  expect(after.items - before.items).toBeGreaterThanOrEqual(1);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `test-results/${info.project.name}-arena-loot.png` });
  expect(errors).toEqual([]);
});

// Falling in a hall offers the way straight back: one press respawns the hero and takes the portal to the hall's door.
test('dying in a boss hall offers a return to the hall', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&seed=17&class=reaver');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.char.level = 14;
    w.char.gold = 500;
    w.refreshStats();
    w.enterArea('sunken_chapel', 'start');
    w.area.monsters = w.area.monsters.filter((m: any) => m.superId || m.calm);
    w.enterHall();
    w.player.invuln = 9999;
  });
  // Let the level's name fade, so the death screen is seen as a player sees it.
  await expect(page.locator('.announce')).toHaveCount(0, { timeout: 10000 });
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.player.invuln = 0;
    // A hit that leaves nothing.
    w.damagePlayer({ phys: 1e9, fire: 0, cold: 0, light: 0, poison: 0 }, { level: 99 });
  });
  const back = page.getByRole('button', { name: 'Return to the hall' });
  const town = page.getByRole('button', { name: 'Respawn in Town' });
  await expect(back).toBeVisible({ timeout: 10000 });
  await expect(town).toBeVisible();
  await expect(page.locator('.ov-box.death .ov-sub')).toHaveText(/^The Drowned Bishop waits\. A portal will take you back to the door of the hall\./);
  await expect(back).toHaveClass(/primary/);
  await expect(town).not.toHaveClass(/primary/);
  // Both fit on the screen, one above the other, and are big enough for a thumb.
  const view = page.viewportSize()!;
  const b = (await back.boundingBox())!;
  const t = (await town.boundingBox())!;
  for (const r of [b, t]) {
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.y).toBeGreaterThanOrEqual(0);
    expect(r.x + r.width).toBeLessThanOrEqual(view.width);
    expect(r.y + r.height).toBeLessThanOrEqual(view.height);
    expect(r.height).toBeGreaterThanOrEqual(44);
  }
  expect(b.y + b.height).toBeLessThanOrEqual(t.y);
  await page.screenshot({ path: `test-results/${info.project.name}-arena-death.png` });

  await back.click();
  await expect(page.locator('.overlay')).toBeHidden();
  const s = await page.evaluate(() => {
    const w = (window as any).game.world;
    const ar = w.area.arena;
    const p = w.player;
    const boss = w.area.monsters.find((m: any) => m.id === ar.bossId);
    const r = ar.rect;
    const door = Math.min(...ar.gates.map((g: any) => Math.max(Math.abs(g.x + 0.5 - p.x), Math.abs(g.y + 0.5 - p.y))));
    return {
      area: w.area.def.id, dead: p.dead, life: p.life / w.stats.maxLife, gold: w.char.gold, door, calm: !!boss.calm,
      sealed: ar.sealed, inside: p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h, portal: w.portal,
    };
  });
  expect(s.area).toBe('sunken_chapel');
  expect(s.dead).toBe(false);
  expect(s.life).toBe(1);
  // A shortcut, not a discount.
  expect(s.gold).toBe(400);
  expect(s.door).toBeLessThanOrEqual(3);
  expect(s.inside).toBe(false);
  expect(s.calm).toBe(true);
  expect(s.sealed).toBe(true);
  expect(s.portal).toBeNull();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `test-results/${info.project.name}-arena-returned.png` });
  expect(errors).toEqual([]);
});

// The hall has its own music: it starts with the boss bar, is played at full tilt, and the area's own comes back when
// the bar goes, whether the boss died or the hero left mid-fight. The Music switch still silences it.
test('a boss hall plays the boss mood while the bar is up, and the area mood after', async ({ page, isMobile }) => {
  test.skip(isMobile, 'one run is enough');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&seed=17&class=reaver');
  await page.waitForFunction(() => !!(window as any).game);
  await page.mouse.click(400, 300); // a gesture unlocks audio
  await expect.poll(() => page.evaluate(() => (window as any).game.audio.ctx?.state)).toBe('running');
  const theme = () => page.evaluate(() => (window as any).game.audio.music.theme);
  /** Loudness of the music bus over a short window, via an analyser tapped onto it. */
  const musicLevel = (ms: number) => page.evaluate(async (ms) => {
    const a = (window as any).game.audio;
    const an = (a.ctx as AudioContext).createAnalyser();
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
  /** Stand outside the Drowned Bishop's veil with only the hall's own in the level. */
  const toDoor = (area: string) => page.evaluate((area) => {
    const w = (window as any).game.world;
    w.enterArea(area, 'start');
    w.area.monsters = w.area.monsters.filter((m: any) => m.superId || m.calm);
    const gt = w.area.arena.gates[0];
    w.player.x = gt.x + 0.5 + gt.out.x * 3;
    w.player.y = gt.y + 0.5 + gt.out.y * 3;
    w.player.invuln = 9999;
  }, area);
  const walkIn = async () => {
    await page.evaluate(() => {
      const w = (window as any).game.world;
      w.player.invuln = 9999;
      w.cmdMoveTo(w.area.arena.center.x + 0.5, w.area.arena.center.y + 0.5);
    });
    await expect.poll(() => page.evaluate(() => (window as any).game.world.area.arena.engaged), { timeout: 15000 }).toBe(true);
  };
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.char.level = 14;
    w.refreshStats();
    w.player.life = w.stats.maxLife;
  });

  // Before the veil: the chapel's own mood.
  await toDoor('sunken_chapel');
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => (window as any).game.world.area.level.theme)).toBe('chapel');
  expect(await theme()).toBe('chapel');

  // Through it: the boss mood, held at full intensity.
  await walkIn();
  await expect.poll(theme).toBe('boss');
  await expect.poll(() => page.evaluate(() => (window as any).game.audio.music.intensity), { timeout: 5000 }).toBeGreaterThan(0.8);
  expect(await musicLevel(1500)).toBeGreaterThan(0.002);

  // The Music switch still silences it all, boss mood included.
  await page.evaluate(() => (window as any).game.toggleSetting('music'));
  await page.waitForTimeout(1500);
  expect(await musicLevel(800)).toBeLessThan(0.002);
  await page.evaluate(() => (window as any).game.toggleSetting('music'));

  // Leaving mid-fight does not carry the boss mood along.
  await page.evaluate(() => (window as any).game.world.enterArea('town', 'start'));
  await expect.poll(theme).toBe('town');
  await page.waitForTimeout(500);
  expect(await theme()).toBe('town');

  // Back in, and this time win: the chapel's mood returns.
  await toDoor('sunken_chapel');
  await expect.poll(theme).toBe('chapel');
  await walkIn();
  await expect.poll(theme).toBe('boss');
  await page.evaluate(() => {
    const w = (window as any).game.world;
    const boss = w.area.monsters.find((m: any) => m.id === w.area.arena.bossId);
    w.player.invuln = 9999;
    boss.invulnT = 0;
    w.damageMonster(boss, { phys: 1e9, fire: 0, cold: 0, light: 0, poison: 0 });
  });
  await expect(page.locator('.bossbar')).toBeHidden({ timeout: 10000 });
  await expect.poll(theme).toBe('chapel');
  expect(errors).toEqual([]);
});

// A boss's death is a moment: a freeze, a slow fall, a ring that sweeps the hall, and the hoard as it fades.
test('a boss falls slowly and its shockwave clears the hall', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&seed=3&class=arcanist');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.char.level = 20;
    w.refreshStats();
    w.enterArea('sunken_chapel', 'start');
    w.enterHall();
    w.player.invuln = 999;
    w.area.explored.fill(1);
  });
  await expect(page.locator('.announce')).toHaveCount(0, { timeout: 15000 });
  const minions = await page.evaluate(() => {
    const w = (window as any).game.world;
    const ar = w.area.arena;
    const boss = w.area.monsters.find((m: any) => m.id === ar.bossId);
    // Two of the boss's flock still stand in the hall.
    const rest = w.area.monsters.filter((m: any) => !m.dead && m !== boss).slice(0, 2);
    rest.forEach((m: any, i: number) => {
      m.x = boss.x + (i ? -2.5 : 3);
      m.y = boss.y + (i ? 1.5 : -1);
      m.calm = false;
      m.speed = 0;
    });
    w.damageMonster(boss, { phys: 1e9, fire: 0, cold: 0, light: 0, poison: 0 });
    return rest.map((m: any) => m.id);
  });
  // Mid-ring, slowed: hold the world still for the screenshot, which takes longer than the ring itself.
  await page.waitForFunction(() => {
    const w = (window as any).game.world;
    const f = w.area.fx.find((x: any) => x.kind === 'bosswave');
    return f && f.t / f.dur > 0.4;
  }, null, { polling: 'raf', timeout: 10000 });
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.__step = w.step;
    w.step = () => {};
  });
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => (window as any).game.world.slowT)).toBeGreaterThan(0);
  await page.screenshot({ path: `test-results/${info.project.name}-bossfall-ring.png` });
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.step = w.__step;
  });
  await expect.poll(() => page.evaluate(() => (window as any).game.world.area.objects.some((o: any) => o.trophy)), { timeout: 10000 }).toBe(true);
  expect(await page.evaluate((ids) => (window as any).game.world.area.monsters.filter((m: any) => ids.includes(m.id)).every((m: any) => m.dead), minions)).toBe(true);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `test-results/${info.project.name}-bossfall-hoard.png` });
  expect(errors).toEqual([]);
});
