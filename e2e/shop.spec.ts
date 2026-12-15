import { expect, test, type Page } from '@playwright/test';

const world = (page: Page, fn: string) => page.evaluate(`(() => { const w = window.game.world; const c = w.char; return ${fn}; })()`);

async function start(page: Page) {
  await page.goto('/?autostart&seed=5&class=reaver');
  await page.waitForFunction(() => !!(window as any).game);
}

async function talkTo(page: Page, kind: string) {
  await world(page, `w.cmdInteract({ kind: 'npc', id: w.area.npcs.find((n) => n.kind === '${kind}').id })`);
  await expect(page.locator('.panel.vend')).toBeVisible({ timeout: 15000 });
}

test('selling a rare asks twice, and the shop sells it back for what it fetched', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await start(page);
  await world(page, `(c.gold = 500, c.inventory.push({ item: { uid: 9300, base: 'long_sword', rarity: 'rare', ilvl: 12, identified: true, mods: [{ stat: 'str', value: 6 }, { stat: 'life', value: 12 }, { stat: 'ar', value: 40 }], name: 'Grim Bite', sockets: 0, gems: [], reqLvl: 1 }, x: 0, y: 0 }))`);
  const stock = await world(page, 'w.vendors.smith.length');
  await talkTo(page, 'smith');
  await expect(page.locator('.buyback-none')).toBeVisible();

  await page.locator('.grid .itm[data-uid="9300"]').click();
  const sell = page.getByRole('button', { name: /^Sell \(/ });
  await sell.click();
  // One press only asks.
  await expect(page.getByRole('button', { name: /^Sell for [\d,]+ gold\?/ })).toBeVisible();
  expect(await world(page, 'c.inventory.length')).toBe(1);
  expect(await world(page, 'c.gold')).toBe(500);
  await page.screenshot({ path: `test-results/${info.project.name}-shop-sure.png` });
  await page.getByRole('button', { name: /^Sell for [\d,]+ gold\?/ }).click();
  await expect(page.locator('.grid .itm')).toHaveCount(0);
  const got = ((await world(page, 'c.gold')) as number) - 500;
  expect(got).toBeGreaterThan(0);
  // The smith's own wares are as they were; the sword waits in Buy back.
  expect(await world(page, 'w.vendors.smith.length')).toBe(stock);
  const row = page.locator('.vendor.buyback .vrow[data-uid="9300"]');
  await expect(row).toBeVisible();
  await expect(row.locator('.vprice')).toHaveText(got.toLocaleString('en-US'));
  await row.click();
  await expect(page.locator('.detail .tt').first()).toContainText(`Buy back: ${got.toLocaleString('en-US')} gold`);
  await page.screenshot({ path: `test-results/${info.project.name}-shop-buyback.png` });
  await page.getByRole('button', { name: /^Buy back/ }).click();
  await expect(page.locator('.grid .itm[data-uid="9300"]')).toHaveCount(1);
  expect(await world(page, 'c.gold')).toBe(500);
  await expect(page.locator('.buyback-none')).toBeVisible();

  // A press that is not followed up in time lapses.
  await page.locator('.grid .itm[data-uid="9300"]').click();
  await page.getByRole('button', { name: /^Sell \(/ }).click();
  await expect(page.getByRole('button', { name: /^Sell for/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Sell \(/ })).toBeVisible({ timeout: 5000 });
  expect(await world(page, 'c.inventory.length')).toBe(1);
  expect(errors).toEqual([]);
});

test('right-click, like the S key and the pad X, asks twice before selling a rare', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse only');
  await start(page);
  await world(page, `c.inventory.push({ item: { uid: 9302, base: 'long_sword', rarity: 'rare', ilvl: 12, identified: true, mods: [{ stat: 'str', value: 6 }], name: 'Grim Bite', sockets: 0, gems: [], reqLvl: 1 }, x: 0, y: 0 })`);
  await talkTo(page, 'smith');
  await page.locator('.grid .itm[data-uid="9302"]').click({ button: 'right' });
  // The item is shown, with the question on its button.
  await expect(page.getByRole('button', { name: /^Sell for [\d,]+ gold\?/ })).toBeVisible();
  expect(await world(page, 'c.inventory.length')).toBe(1);
  await page.locator('.grid .itm[data-uid="9302"]').click({ button: 'right' });
  await expect(page.locator('.grid .itm')).toHaveCount(0);
  expect(await world(page, 'w.buyback.smith.length')).toBe(1);
});

test('the gambler keeps her own buyback, and a magic item sells at one press', async ({ page }, info) => {
  await start(page);
  await world(page, `c.inventory.push({ item: { uid: 9301, base: 'dagger', rarity: 'magic', ilvl: 5, identified: true, mods: [{ stat: 'str', value: 2 }], name: 'Dagger of Strength', sockets: 0, gems: [], reqLvl: 1 }, x: 0, y: 0 })`);
  await talkTo(page, 'fence');
  await page.locator('.grid .itm[data-uid="9301"]').click();
  await page.getByRole('button', { name: /^Sell \(/ }).click();
  await expect(page.locator('.grid .itm')).toHaveCount(0);
  expect(await world(page, 'w.buyback.fence.length')).toBe(1);
  expect(await world(page, 'w.buyback.smith.length')).toBe(0);
  await expect(page.locator('.vendor.buyback .vrow')).toHaveCount(1);
  await page.screenshot({ path: `test-results/${info.project.name}-shop-fence.png` });
});

test('spare magic items go in one go: sold at a shop or the gambler, salvaged at the forge', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await start(page);
  // Three spare magic daggers, a magic cap that is an upgrade, and a socketed magic dagger: those two stay.
  const loot = (uids: number[], y: number) => world(page, `(${JSON.stringify(uids)}.forEach((uid, i) => c.inventory.push({ item: { uid, base: 'dagger', rarity: 'magic', ilvl: 5, identified: true, mods: [{ stat: 'str', value: 2 }], name: 'Dagger of Strength', sockets: 0, gems: [], reqLvl: 1 }, x: i, y: ${y} })), true)`);
  await loot([9400, 9401, 9402], 0);
  await world(page, `(c.inventory.push({ item: { uid: 9410, base: 'cap', rarity: 'magic', ilvl: 5, identified: true, mods: [{ stat: 'life', value: 10 }], name: 'Cap of Life', sockets: 0, gems: [], reqLvl: 1 }, x: 4, y: 0 }),
    c.inventory.push({ item: { uid: 9411, base: 'dagger', rarity: 'magic', ilvl: 5, identified: true, mods: [{ stat: 'str', value: 2 }], name: 'Dagger of Strength', sockets: 1, gems: [], reqLvl: 1 }, x: 6, y: 0 }))`);

  await talkTo(page, 'smith');
  await page.screenshot({ path: `test-results/${info.project.name}-shop-bulk.png` });
  const sell = page.getByRole('button', { name: /^Sell 3 magic items \([\d,]+ gold\)/ });
  await sell.click();
  await expect(page.getByRole('button', { name: /^Sell 3 magic items for [\d,]+ gold\?/ })).toBeVisible();
  expect(await world(page, 'c.inventory.length')).toBe(5);
  await page.getByRole('button', { name: /^Sell 3 magic items for/ }).click();
  await expect(page.locator('.grid .itm')).toHaveCount(2);
  expect(await world(page, 'c.inventory.map((e) => e.item.uid).sort()')).toEqual([9410, 9411]);
  await expect(page.getByRole('button', { name: 'No spare magic items' })).toBeDisabled();
  await page.locator('.p-close').click();

  // The gambler has the same buttons.
  await loot([9403], 1);
  await talkTo(page, 'fence');
  await expect(page.getByRole('button', { name: /plain items to sell/ })).toBeVisible();
  await page.getByRole('button', { name: /^Sell 1 magic item \(/ }).click();
  await page.getByRole('button', { name: /^Sell 1 magic item for/ }).click();
  await expect(page.locator('.grid .itm')).toHaveCount(2);
  await page.screenshot({ path: `test-results/${info.project.name}-shop-fence-bulk.png` });
  await page.locator('.p-close').click();

  // At the forge they are salvaged instead.
  await loot([9404, 9405], 1);
  await world(page, "w.cmdInteract({ kind: 'forge' })");
  await expect(page.locator('.panel.forge')).toBeVisible({ timeout: 15000 });
  const cinders = (await world(page, 'c.forge.cinders')) as number;
  await page.getByRole('button', { name: 'Salvage 2 magic items' }).click();
  await expect(page.getByRole('button', { name: 'Really salvage 2 magic items?' })).toBeVisible();
  expect(await world(page, 'c.inventory.length')).toBe(4);
  await page.screenshot({ path: `test-results/${info.project.name}-forge-bulk.png` });
  await page.getByRole('button', { name: 'Really salvage 2 magic items?' }).click();
  await expect(page.locator('.forge-result')).toContainText('Salvaged 2 magic items');
  expect(await world(page, 'c.forge.cinders')).toBeGreaterThan(cinders);
  expect(await world(page, 'c.inventory.map((e) => e.item.uid).sort()')).toEqual([9410, 9411]);
  expect(errors).toEqual([]);
});
