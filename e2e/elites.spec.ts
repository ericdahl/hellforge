import { expect, test } from '@playwright/test';

test('a warder shows the reach of its ward as a ring, and names it under its life bar', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=hunter&seed=5');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => (window as any).game.world.enterArea('cinder_fields', 'start'));
  await expect(page.locator('.banner')).toHaveCount(0, { timeout: 10000 });

  // A warder and two of its pack, held still beside the hero.
  await page.evaluate(() => {
    const w = (window as any).game.world;
    const p = w.player;
    p.invuln = 999;
    const live = w.area.monsters.filter((m: any) => !m.dead && !m.superId);
    const [ward, a, b] = live;
    for (const m of live.slice(3)) m.dead = true;
    Object.assign(ward, { x: p.x + 2.5, y: p.y, mods: ['warder'], rarity: 'champion', name: `Champion ${ward.def.name}` });
    Object.assign(a, { x: p.x + 3.5, y: p.y + 1 });
    Object.assign(b, { x: p.x + 3.5, y: p.y - 1 });
    for (const m of [ward, a, b]) Object.assign(m, { alert: false, speed: 0, atkCd: 999, abilityCd: 999 });
    w.cmdSkill('attack', ward.x, ward.y, ward.id);
  });
  await expect(page.locator('.hud .target')).toBeVisible();
  await expect(page.locator('.hud .target')).toContainText('Warding');
  await page.screenshot({ path: `test-results/${info.project.name}-warder.png` });
  expect(errors).toEqual([]);
});
