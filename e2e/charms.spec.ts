import { expect, test, type Page } from '@playwright/test';

/** Drops these charms at the hero's feet and picks them up, as a player would. */
async function pickUpCharms(page: Page, list: { uid: number; base: string; name: string; mods: { stat: string; value: number }[] }[]) {
  await page.evaluate((list) => {
    const w = (window as any).game.world;
    for (const c of list) {
      w.dropToGround({ ...c, rarity: 'magic', ilvl: 12, identified: true, sockets: 0, gems: [], reqLvl: 1 }, w.player.x, w.player.y, false);
      w.pickup(w.area.ground[w.area.ground.length - 1]);
    }
  }, list);
}

const maxLife = async (page: Page) => {
  const row = page.locator('.panel.char .kv').filter({ has: page.locator('span', { hasText: /^Life$/ }) });
  return Number((await row.locator('span').nth(1).innerText()).split('/')[1]);
};

test('charms are picked up, take their room in the pack, and are not offered as gear', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=reaver&seed=43');
  await page.waitForFunction(() => !!(window as any).game);
  await pickUpCharms(page, [
    { uid: 9001, base: 'small_charm', name: 'Small Charm of Life', mods: [{ stat: 'life', value: 6 }] },
    { uid: 9002, base: 'large_charm', name: 'Lucky Large Charm of Life', mods: [{ stat: 'mf', value: 4 }, { stat: 'life', value: 12 }] },
    { uid: 9003, base: 'grand_charm', name: 'Grand Charm of Warcries', mods: [{ stat: 'tree_warcries', value: 1 }] },
    { uid: 9004, base: 'grand_charm', name: 'Grand Charm of Warcries', mods: [{ stat: 'tree_warcries', value: 1 }] },
  ]);
  await page.evaluate(() => (window as any).game.open('inventory'));
  const tile = (uid: number) => page.locator(`.grid .itm[data-uid="${uid}"]`);
  for (const uid of [9001, 9002, 9003, 9004]) await expect(tile(uid)).toBeVisible();
  // A charm is as tall as its size: one, two and three cells.
  const h = await Promise.all([9001, 9002, 9003].map((uid) => tile(uid).evaluate((e) => e.getBoundingClientRect().height)));
  expect(h[1] / h[0]).toBeCloseTo(2, 1);
  expect(h[2] / h[0]).toBeCloseTo(3, 1);
  await tile(9002).click();
  await expect(page.locator('.detail .tt-name')).toHaveText('Lucky Large Charm of Life');
  await expect(page.locator('.detail .tt')).toContainText('Charm: works while in your pack');
  // Nothing to compare it with, and nothing to equip it in.
  await expect(page.locator('.cmp')).toHaveCount(0);
  await expect(page.locator('.detail .acts button', { hasText: /Equip/ })).toHaveCount(0);
  await page.screenshot({ path: `test-results/${info.project.name}-charms.png` });
  // Of two grand charms for one branch, the second says it gives nothing.
  await tile(9004).click();
  await expect(page.locator('.detail .tt')).toContainText('Another grand charm for Warcries already counts: this one gives nothing');
  await page.screenshot({ path: `test-results/${info.project.name}-charms-grand.png` });
  expect(errors).toEqual([]);
});

test('picking up a charm raises life on the character sheet, and stashing it takes it away', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=arcanist&seed=43');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => (window as any).game.open('character'));
  const before = await maxLife(page);
  await expect(page.locator('.panel.char .charm-total')).toHaveCount(0);
  await page.evaluate(() => (window as any).game.close());
  await pickUpCharms(page, [
    { uid: 9101, base: 'small_charm', name: 'Small Charm of Life', mods: [{ stat: 'life', value: 6 }] },
    { uid: 9102, base: 'large_charm', name: 'Ruby Large Charm of Life', mods: [{ stat: 'fireRes', value: 7 }, { stat: 'life', value: 12 }] },
  ]);
  await page.evaluate(() => (window as any).game.open('character'));
  expect(await maxLife(page)).toBe(before + 18);
  await expect(page.locator('.panel.char .sub', { hasText: 'Charms (2)' })).toBeVisible();
  await expect(page.locator('.panel.char .charm-total', { hasText: '+18 to Life' })).toBeVisible();
  await expect(page.locator('.panel.char .charm-total', { hasText: 'Fire Resist +7%' })).toBeVisible();
  await page.locator('.panel.char .charm-total').first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: `test-results/${info.project.name}-charms-sheet.png` });
  // In the stash a charm does nothing.
  await page.evaluate(() => {
    const g = (window as any).game;
    g.close();
    g.world.toStash(9102);
    g.open('character');
  });
  expect(await maxLife(page)).toBe(before + 6);
  await expect(page.locator('.panel.char .sub', { hasText: 'Charms (1)' })).toBeVisible();
  expect(errors).toEqual([]);
});
