import { expect, test } from '@playwright/test';

test('the training dummy in town takes skills and shows damage a second above it', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=hunter&seed=5');
  await page.waitForFunction(() => !!(window as any).game);
  await expect(page.locator('.banner')).toHaveCount(0, { timeout: 10000 });

  const dummy = await page.evaluate(() => {
    const w = (window as any).game.world;
    const d = w.dummyHere();
    w.player.x = d.x - 3;
    w.player.y = d.y + 0.2;
    return { x: d.x, y: d.y, id: d.id };
  });
  expect(await page.evaluate(() => (window as any).game.world.inTown)).toBe(true);

  // Shoot it for a few seconds.
  for (let i = 0; i < 8; i++) {
    await page.evaluate(([x, y, id]) => {
      const w = (window as any).game.world;
      w.cmdSkill('attack', x, y, id);
    }, [dummy.x, dummy.y, dummy.id]);
    await page.waitForTimeout(350);
  }
  const r = await page.evaluate(() => (window as any).game.world.dummyReadout());
  expect(r).not.toBeNull();
  expect(r.total).toBeGreaterThan(0);
  expect(r.dps).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as any).game.world.dummyHere().dead)).toBe(false);
  await page.screenshot({ path: `test-results/${info.project.name}-dummy.png` });
  expect(errors).toEqual([]);
});
