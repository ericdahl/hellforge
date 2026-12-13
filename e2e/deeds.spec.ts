import { expect, test } from '@playwright/test';

test('a deed is announced when earned, and the character sheet lists all twelve', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=reaver&seed=3');
  await page.waitForFunction(() => !!(window as any).game);
  await expect(page.locator('.banner')).toHaveCount(0, { timeout: 10000 });

  // A hero who has earned none sees them all still to do.
  await page.evaluate(() => (window as any).game.open('character'));
  const panel = page.locator('.panel.char');
  await expect(panel.locator('.sub', { hasText: 'Deeds' })).toHaveText('Deeds: 0 / 12');
  await page.evaluate(() => (window as any).game.close());

  // Earning one is announced across the screen, with what it paid.
  const gold = await page.evaluate(() => {
    const g = (window as any).game;
    const before = g.world.char.gold;
    g.world.earnDeed('massacre');
    return g.world.char.gold - before;
  });
  expect(gold).toBe(500);
  const an = page.locator('.announce');
  await expect(an).toContainText('Deed: Massacre');
  await expect(an).toContainText('+500 gold');
  await expect(an).toHaveCount(0, { timeout: 5000 });

  // Three more, as if earned along the way.
  await page.evaluate(() => (window as any).game.world.char.deeds.push('tithe_5', 'dry_hall', 'wyrm'));
  await page.evaluate(() => (window as any).game.open('character'));
  await expect(panel.locator('.sub', { hasText: 'Deeds' })).toHaveText('Deeds: 4 / 12');
  const rows = panel.locator('.deed');
  await expect(rows).toHaveCount(12);
  await expect(panel.locator('.deed.got')).toHaveCount(4);
  const got = panel.locator('.deed[data-deed="dry_hall"]');
  await expect(got).toContainText('✓ Dry Hall');
  await expect(got).toHaveCSS('color', 'rgb(232, 200, 96)');
  const todo = panel.locator('.deed[data-deed="forge_10"]');
  await expect(todo).toContainText('Master Smith');
  await expect(todo).toContainText('Heat an item to +10 at the Forge');
  await expect(todo).not.toContainText('✓');

  // The Deeds come after the Chronicle, and the last of them can be scrolled to on every screen.
  const order = await page.evaluate(() => {
    const subs = [...document.querySelectorAll('.panel.char .sub')].map((e) => e.textContent ?? '');
    return { chronicle: subs.findIndex((t) => t === 'Chronicle'), deeds: subs.findIndex((t) => t.startsWith('Deeds')) };
  });
  expect(order.chronicle).toBeGreaterThanOrEqual(0);
  expect(order.deeds).toBeGreaterThan(order.chronicle);
  const last = rows.last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  const lastBox = (await last.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(lastBox.y + lastBox.height).toBeLessThanOrEqual(vp.height + 1);

  // For the picture: the start of the list at the top of the panel.
  await panel.locator('.sub', { hasText: 'Deeds' }).evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: `test-results/${info.project.name}-deeds.png` });
  expect(errors).toEqual([]);
});
