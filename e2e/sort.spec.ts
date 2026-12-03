import { expect, test, type Page } from '@playwright/test';

// The Sort button tidies the pack, the hero's stash and the shared stash: largest first, top left, like with like.

type Placed = [base: string, x: number, y: number, rarity?: string];
type Where = 'inv' | 'stash' | 'shared';

/** Things picked up in no particular order. A 2x3 armour no longer fits anywhere, though a quarter of the pack is empty. */
const PACK: Placed[] = [
  ['gem_ruby_1', 0, 0], ['quilted_armor', 1, 1], ['gem_topaz_1', 3, 0], ['ring', 4, 0, 'magic'], ['short_sword', 5, 1],
  ['dagger', 6, 0], ['cap', 7, 0], ['hp1', 9, 0], ['dagger', 0, 1], ['boots', 3, 1, 'rare'], ['amulet', 3, 3, 'rare'],
  ['ring', 4, 3, 'unique'], ['mp1', 6, 3], ['sash', 7, 3], ['hp1', 9, 3],
];
/** The stash is 10 by 8. */
const STASH: Placed[] = [
  ['gem_ruby_1', 1, 0], ['great_axe', 3, 1], ['quilted_armor', 6, 4, 'magic'], ['short_sword', 0, 4], ['cap', 8, 0, 'set'],
  ['ring', 9, 7, 'rare'], ['sash', 1, 7], ['gnarled_staff', 5, 0], ['boots', 0, 1], ['gem_emerald_1', 9, 3], ['amulet', 3, 6, 'magic'],
];

/** Fills a grid with fresh items, made the way the game makes them, and returns what sorting it should give. */
async function fill(page: Page, where: Where, list: Placed[]) {
  return page.evaluate(async ([where, list, itemsUrl, charUrl]) => {
    const g = (window as any).game;
    const items = await import(/* @vite-ignore */ itemsUrl);
    const char = await import(/* @vite-ignore */ charUrl);
    const w = g.world;
    const entries = where === 'inv' ? w.char.inventory : where === 'stash' ? w.char.stash : w.shared.items;
    entries.splice(0, entries.length, ...list.map(([base, x, y, rarity]) => ({ item: items.makeItem(base, 10, rarity), x, y })));
    const [cols, rows] = where === 'inv' ? [char.INV_COLS, char.INV_ROWS] : [char.STASH_COLS, char.STASH_ROWS];
    g.refresh();
    return (char.sortGrid(entries, cols, rows) as { item: { uid: number }; x: number; y: number }[]).map((e) => [e.item.uid, e.x, e.y]);
  }, [where, list, '/src/game/items.ts', '/src/game/character.ts'] as const);
}

const layout = (page: Page, where: Where) => page.evaluate((where) => {
  const w = (window as any).game.world;
  const entries = where === 'inv' ? w.char.inventory : where === 'stash' ? w.char.stash : w.shared.items;
  return entries.map((e: any) => [e.item.uid, e.x, e.y]) as [number, number, number][];
}, where);

const byUid = (l: number[][]) => l.map((e) => e[0]).sort((a, b) => a - b);

async function sortAndCheck(page: Page, where: Where, button: ReturnType<Page['locator']>, shot: string, phone: boolean) {
  const want = await fill(page, where, where === 'inv' ? PACK : STASH);
  const before = await layout(page, where);
  expect(want).not.toEqual(before);
  await expect(button).toBeVisible();
  if (phone) expect((await button.boundingBox())!.height, 'a finger-sized button').toBeGreaterThanOrEqual(36);
  await page.screenshot({ path: `test-results/${shot}-before.png` });
  await button.click();
  await expect.poll(() => layout(page, where)).toEqual(want);
  expect(byUid(await layout(page, where))).toEqual(byUid(before));
  await page.screenshot({ path: `test-results/${shot}-after.png` });
}

test('Sort tidies the pack, the stash and the shared stash', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const phone = info.project.name.startsWith('phone');
  const vp = page.viewportSize()!;
  await page.goto('/?autostart&class=reaver&seed=7');
  await page.waitForFunction(() => !!(window as any).game);

  await page.evaluate(() => (window as any).game.open('inventory'));
  await expect(page.locator('.panel.inv')).toBeVisible();
  await sortAndCheck(page, 'inv', page.locator('.panel.inv .sort-btn'), `${info.project.name}-sort-pack`, phone);
  // The largest thing is now top left, and the button didn't push the pack off the screen.
  expect(await page.evaluate(() => (window as any).game.world.char.inventory[0])).toMatchObject({ item: { base: 'quilted_armor' }, x: 0, y: 0 });
  const pack = (await page.locator('.panel.inv .grid').boundingBox())!;
  expect(pack.y + pack.height, 'pack grid on screen').toBeLessThanOrEqual(vp.height);
  await page.evaluate(() => (window as any).game.close());

  await page.evaluate(() => (window as any).game.open('stash'));
  await expect(page.locator('.panel.stash')).toBeVisible();
  const stashSort = page.locator('.panel.stash .sub-row', { hasText: /stash ·/i }).locator('.sort-btn');
  await sortAndCheck(page, 'stash', stashSort, `${info.project.name}-sort-stash`, phone);
  expect(await page.evaluate(() => (window as any).game.world.char.stash[0])).toMatchObject({ item: { base: 'great_axe' }, x: 0, y: 0 });

  await page.locator('.stash-tabs [data-tab="shared"]').click();
  await expect(page.locator('.shared-say')).toBeVisible();
  await sortAndCheck(page, 'shared', stashSort, `${info.project.name}-sort-shared`, phone);
  expect(errors).toEqual([]);
});
