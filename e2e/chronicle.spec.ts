import { expect, test } from '@playwright/test';

test('the character sheet keeps a chronicle of the hero, down to each boss and the best time against it', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=reaver&seed=3');
  await page.waitForFunction(() => !!(window as any).game);
  await expect(page.locator('.banner')).toHaveCount(0, { timeout: 10000 });

  // A long life, as if lived.
  await page.evaluate(() => {
    const c = (window as any).game.world.char;
    c.playTime = 6 * 3600 + 12 * 60;
    c.bestSpree = 41;
    c.purges = 9;
    c.chronicle = {
      kills: 8412, elites: 212, deaths: 14, gold: 184300, topHit: 1960,
      bosses: { mother: { n: 3, best: [48.2] }, bishop: { n: 2, best: [71, 95] } },
    };
  });
  await page.evaluate(() => (window as any).game.open('character'));
  const panel = page.locator('.panel.char');
  await expect(panel).toContainText('Chronicle');
  await expect(panel).toContainText('6 h 12 m');
  await expect(panel).toContainText('8,412 (212 elites)');
  await expect(panel).toContainText('184,300');
  await expect(panel).toContainText('best 0:48');
  // The Chronicle is the last thing on the sheet: it can be scrolled to on every screen.
  const last = panel.locator('.kv').last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await page.screenshot({ path: `test-results/${info.project.name}-chronicle.png` });
  expect(errors).toEqual([]);
});
