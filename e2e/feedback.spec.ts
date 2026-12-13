import { expect, test } from '@playwright/test';

test('kill effects by damage type, crit numbers and freeze frames', async ({ page, isMobile }, info) => {
  test.skip(isMobile, 'one run is enough');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&seed=7');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.enterArea('cinder_fields', 'start');
    w.player.invuln = 999;
    // Line up five monsters next to the player, one for each way to die.
    const ms = w.area.monsters.filter((m: any) => !m.dead && !m.superId).slice(0, 5);
    ms.forEach((m: any, i: number) => {
      m.x = w.player.x + 1.4 + (i % 3) * 1.3;
      m.y = w.player.y - 1 + Math.floor(i / 3) * 1.6;
      m.res = { phys: 0, fire: 0, cold: 0, light: 0, poison: 0 };
      m.alert = false;
      m.speed = 0;
    });
    (window as any).__ms = ms.map((m: any) => m.id);
  });
  await page.waitForTimeout(400);
  const freezeBefore = await page.evaluate(() => {
    const g = (window as any).game;
    const w = g.world;
    const ms = (window as any).__ms.map((id: number) => w.area.monsters.find((m: any) => m.id === id));
    const D = (k: string, v: number) => ({ phys: 0, fire: 0, cold: 0, light: 0, poison: 0, [k]: v });
    w.damageMonster(ms[0], D('cold', 1e5));
    w.damageMonster(ms[1], D('fire', 1e5));
    w.damageMonster(ms[2], D('light', 1e5));
    w.damageMonster(ms[3], D('phys', 1e5));
    ms[4].life = ms[4].maxLife = 1e6;
    w.damageMonster(ms[4], D('phys', 1234), { crit: true });
    return ms.slice(0, 4).map((m: any) => m.deathKind);
  });
  expect(freezeBefore).toEqual(['shatter', 'burn', 'shock', 'gib']);
  await page.waitForTimeout(120);
  await page.screenshot({ path: `test-results/${info.project.name}-deaths.png` });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `test-results/${info.project.name}-deaths-after.png` });

  // A boss telegraph flashes the screen.
  await page.evaluate(() => (window as any).game.renderer.flash('#ff6020', 0.3));
  await page.waitForTimeout(30);
  await page.screenshot({ path: `test-results/${info.project.name}-flash.png` });
  expect(errors).toEqual([]);
});

test('the hero falls before the death screen comes up', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&seed=7&class=reaver');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.enterArea('cinder_fields', 'start');
    w.player.invuln = 999;
    // Clear the ground round the hero so the body is easy to see.
    for (const m of w.area.monsters) if (Math.hypot(m.x - w.player.x, m.y - w.player.y) < 12) m.dead = true;
  });
  // Let the area's name fade first.
  await expect(page.locator('.announce')).toHaveCount(0, { timeout: 10000 });
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.player.invuln = 0;
    w.damagePlayer({ phys: 1e9, fire: 0, cold: 0, light: 0, poison: 0 }, { level: 99 });
  });
  await page.waitForTimeout(250);
  // Part-way down, with nothing over it; a key pressed now opens nothing.
  await page.keyboard.press('i');
  const mid = await page.evaluate(() => (window as any).game.world.player.deadT);
  await page.screenshot({ path: `test-results/${info.project.name}-hero-falling.png` });
  expect(mid).toBeGreaterThan(0);
  expect(mid).toBeLessThan(0.9);
  await expect(page.locator('.overlay')).toBeHidden();
  await expect(page.locator('.panel.inv')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Respawn in Town' })).toBeVisible({ timeout: 5000 });
  // The fall (0.45 s of game time) has finished by then. The screen waits 0.9 s of real time, of
  // which the death's freeze frame holds the game clock still for 0.12 s.
  expect(await page.evaluate(() => (window as any).game.world.player.deadT)).toBeGreaterThan(0.5);
  await page.screenshot({ path: `test-results/${info.project.name}-hero-dead.png` });
  expect(errors).toEqual([]);
});

test('the death screen recaps the last five hits, the killing blow first', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&seed=7&class=reaver');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.enterArea('cinder_fields', 'start');
    const ms = w.area.monsters.filter((m: any) => !m.dead).slice(0, 3);
    ms[2].mods = ['fireEnch', 'fast'];
    ms[2].name = 'Gorefang the Cruel';
    ms[2].rarity = 'unique';
    const hit = (d: any, o: any) => {
      w.player.invuln = 0;
      w.player.life = 1e6;
      w.damagePlayer(d, o);
    };
    hit({ phys: 9, fire: 0, cold: 0, light: 0, poison: 0 }, { level: 1, source: ms[0] });
    hit({ phys: 0, fire: 14, cold: 0, light: 0, poison: 0 }, { level: 1, label: 'Burning ground' });
    hit({ phys: 0, fire: 0, cold: 22, light: 0, poison: 0 }, { level: 1, source: ms[1] });
    hit({ phys: 40, fire: 0, cold: 0, light: 0, poison: 0 }, { level: 1, label: 'A barrel blast' });
    hit({ phys: 12, fire: 0, cold: 0, light: 0, poison: 0 }, { level: 1, source: ms[0] });
    w.player.invuln = 0;
    w.player.life = 1;
    w.damagePlayer({ phys: 0, fire: 212, cold: 0, light: 0, poison: 0 }, { level: 1, source: ms[2] });
  });
  await expect(page.getByRole('button', { name: 'Respawn in Town' })).toBeVisible({ timeout: 5000 });
  const lines = page.locator('.ov-recap li');
  await expect(lines).toHaveCount(5);
  await expect(lines.first()).toHaveClass(/kill/);
  await expect(lines.first()).toContainText('Gorefang the Cruel');
  await expect(lines.first()).toContainText('Fire Enchanted');
  await expect(lines.first()).toContainText('fire');
  await expect(lines.nth(1)).toContainText('physical');
  await expect(page.getByRole('button', { name: 'Respawn in Town' })).toBeInViewport();
  await page.screenshot({ path: `test-results/${info.project.name}-death-recap.png` });
  await page.getByRole('button', { name: 'Respawn in Town' }).click();
  expect(await page.evaluate(() => (window as any).game.world.recentHits.length)).toBe(0);
  expect(errors).toEqual([]);
});
