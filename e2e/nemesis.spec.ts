import { expect, test } from '@playwright/test';

test('the monster that kills the hero is named, announced, and waits on the map', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=reaver&seed=7');
  await page.waitForFunction(() => !!(window as any).game);
  await expect(page.locator('.banner')).toHaveCount(0, { timeout: 10000 });

  const name = await page.evaluate(() => {
    const w = (window as any).game.world;
    w.char.gold = 2000;
    w.enterArea('cinder_fields', 'start');
    const m = w.area.monsters.find((x: any) => !x.dead && x.rarity === 'normal' && !x.thief && !x.mods.length);
    w.player.x = m.x + 0.6;
    w.player.y = m.y;
    w.player.invuln = 0;
    w.damagePlayer({ phys: 1e9, fire: 0, cold: 0, light: 0, poison: 0 }, { level: 99, source: m });
    return m.name;
  });
  await expect(page.locator('.announce').filter({ hasText: `${name} has tasted blood` })).toBeVisible();
  await page.screenshot({ path: `test-results/${info.project.name}-nemesis-announce.png` });
  // The death screen says where it waits and what it holds.
  const grudge = page.locator('.ov-nemesis');
  await expect(grudge).toContainText(`${name} waits in Cinder Fields. Kill it to win back`);
  await page.screenshot({ path: `test-results/${info.project.name}-nemesis-death.png` });

  await page.getByRole('button', { name: 'Respawn in Town' }).click();
  const back = await page.evaluate(() => {
    const w = (window as any).game.world;
    w.enterArea('cinder_fields', 'start');
    const n = w.nemesisHere();
    // Stand near it, out of its sight, so the minimap shows it.
    w.player.x = n.x + 9;
    w.player.y = n.y;
    return { name: n.name, mods: n.mods.length, bounty: n.bounty };
  });
  expect(back.name).toBe(name);
  expect(back.mods).toBe(1);
  expect(back.bounty).toBeGreaterThan(0);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `test-results/${info.project.name}-nemesis-map.png` });
  // Targeted, it says what it is and what it holds.
  await page.evaluate(() => {
    const w = (window as any).game.world;
    const n = w.nemesisHere();
    w.player.x = n.x + 2;
    w.player.invuln = 99;
    w.setFocus(n);
  });
  await expect(page.locator('.target')).toContainText(`Nemesis: holds ${back.bounty.toLocaleString('en-US')} gold`);
  expect(errors).toEqual([]);
});
