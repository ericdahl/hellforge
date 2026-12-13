import { expect, test } from '@playwright/test';

test('charms are picked up, take their room in the pack, and are not offered as gear', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=reaver&seed=43');
  await page.waitForFunction(() => !!(window as any).game);
  // One charm of each size, dropped at the hero's feet and picked up as a player would.
  await page.evaluate(() => {
    const w = (window as any).game.world;
    const charm = (uid: number, base: string, name: string, mods: { stat: string; value: number }[]) =>
      ({ uid, base, rarity: 'magic', ilvl: 12, identified: true, mods, name, sockets: 0, gems: [], reqLvl: 1 });
    for (const it of [
      charm(9001, 'small_charm', 'Small Charm of Life', [{ stat: 'life', value: 6 }]),
      charm(9002, 'large_charm', 'Lucky Large Charm of Life', [{ stat: 'mf', value: 4 }, { stat: 'life', value: 12 }]),
      charm(9003, 'grand_charm', 'Grand Charm of Warcries', [{ stat: 'tree_warcries', value: 1 }]),
    ]) {
      w.dropToGround(it, w.player.x, w.player.y, false);
      w.pickup(w.area.ground[w.area.ground.length - 1]);
    }
  });
  await page.evaluate(() => (window as any).game.open('inventory'));
  const tile = (uid: number) => page.locator(`.grid .itm[data-uid="${uid}"]`);
  for (const uid of [9001, 9002, 9003]) await expect(tile(uid)).toBeVisible();
  // A charm is as tall as its size: one, two and three cells.
  const h = await Promise.all([9001, 9002, 9003].map((uid) => tile(uid).evaluate((e) => e.getBoundingClientRect().height)));
  expect(h[1] / h[0]).toBeCloseTo(2, 1);
  expect(h[2] / h[0]).toBeCloseTo(3, 1);
  await tile(9003).click();
  await expect(page.locator('.detail .tt-name')).toHaveText('Grand Charm of Warcries');
  await expect(page.locator('.detail .tt')).toContainText('+1 to Warcries Skills');
  // Nothing to compare it with, and nothing to equip it in.
  await expect(page.locator('.cmp')).toHaveCount(0);
  await expect(page.locator('.detail .acts button', { hasText: /Equip/ })).toHaveCount(0);
  await page.screenshot({ path: `test-results/${info.project.name}-charms.png` });
  expect(errors).toEqual([]);
});
