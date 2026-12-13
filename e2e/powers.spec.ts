import { expect, test } from '@playwright/test';

test('Cinderstep leaves burning ground behind a dodge, and its tooltip names the power', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=reaver&seed=1');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => (window as any).game.world.enterArea('cinder_fields', 'start'));
  await expect(page.locator('.banner')).toHaveCount(0, { timeout: 10000 });

  // The dev server serves the game's modules, so the page can make the boots the same way the game does.
  await page.evaluate(async ([itemsUrl, charUrl]) => {
    const w = (window as any).game.world;
    const items = await import(/* @vite-ignore */ itemsUrl);
    const char = await import(/* @vite-ignore */ charUrl);
    const u = items.UNIQUE_BY_ID.cinderstep;
    const it = items.makeItem(u.base, u.qlvl, 'unique');
    it.uniqueId = u.id;
    it.name = u.name;
    it.mods = u.mods.map((m: any) => ({ stat: m.stat, value: m.max }));
    it.identified = true;
    it.reqLvl = 1;
    char.addToInventory(w.char, it);
    w.equip(it.uid);
    for (const m of w.area.monsters) m.dead = true;
    w.player.invuln = 999;
  }, ['/src/game/items.ts', '/src/game/character.ts']);
  expect(await page.evaluate(() => [...(window as any).game.world.powers])).toEqual(['firewalk']);

  await page.evaluate(() => (window as any).game.world.cmdDodge({ x: 1, y: 0.3 }));
  await page.waitForTimeout(900);
  expect(await page.evaluate(() => (window as any).game.world.area.hazards.filter((h: any) => h.owner === 'player' && h.burnDps > 0).length)).toBe(1);
  await page.screenshot({ path: `test-results/${info.project.name}-cinderstep.png` });

  await page.evaluate(() => (window as any).game.open('inventory'));
  await page.locator('.doll .itm[data-slot="boots"]').click();
  await expect(page.locator('.power')).toContainText('Your dodge roll leaves burning ground');
  await page.screenshot({ path: `test-results/${info.project.name}-cinderstep-tooltip.png` });
  expect(errors).toEqual([]);
});
