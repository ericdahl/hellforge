import { expect, test } from '@playwright/test';

test('a first unique is new for the collection once, and the Collection shows it from the stash and the title screen', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=hunter&seed=5');
  await page.waitForFunction(() => !!(window as any).game);
  await expect(page.locator('.banner')).toHaveCount(0, { timeout: 10000 });

  // The dev server serves the game's modules, so the page can make a unique the way the game does, and drop it.
  const drop = (id: string) =>
    page.evaluate(async ([itemsUrl, id]) => {
      const w = (window as any).game.world;
      const items = await import(/* @vite-ignore */ itemsUrl);
      const u = items.UNIQUE_BY_ID[id];
      const it = items.makeItem(u.base, u.qlvl, 'unique');
      it.uniqueId = u.id;
      it.name = u.name;
      it.mods = u.mods.map((m: any) => ({ stat: m.stat, value: m.max }));
      w.dropToGround(it, w.player.x, w.player.y, false);
      w.pickup(w.area.ground[w.area.ground.length - 1]);
    }, ['/src/game/items.ts', id]);
  const news = page.locator('.msg', { hasText: 'New for your collection' });
  await drop('whisperbough');
  await expect(news).toHaveCount(1);
  await page.waitForTimeout(200);
  await drop('whisperbough');
  await page.waitForTimeout(300);
  await expect(news).toHaveCount(1);

  await page.evaluate(() => (window as any).game.open('stash'));
  await page.locator('.col-open').click();
  const panel = page.locator('.panel.collection-panel');
  await expect(panel.locator('.col-count')).toContainText('Uniques 1 /');
  await expect(panel.locator('.col-e.found')).toHaveCount(1);
  await panel.locator('.col-e.found').click();
  await expect(panel.locator('.col-detail')).toContainText('Whisperbough');
  await expect(panel.locator('.col-detail')).toContainText('Enhanced Damage');
  await page.screenshot({ path: `test-results/${info.project.name}-collection.png` });
  // At the bottom of the page, the way back.
  const back = panel.getByRole('button', { name: 'Back to the stash' });
  await back.scrollIntoViewIfNeeded();
  await expect(back).toBeInViewport();
  await back.click();
  await expect(page.locator('.panel.stash')).toBeVisible();

  // From the title screen, too: the Collection belongs to every hero on the device.
  await page.evaluate(() => (window as any).game.save());
  await page.goto('/');
  await page.getByRole('button', { name: 'Collection' }).click();
  await expect(page.locator('.col-box .col-e.found')).toHaveCount(1);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `test-results/${info.project.name}-collection-menu.png` });
  expect(errors).toEqual([]);
});
