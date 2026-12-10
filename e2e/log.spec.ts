import { expect, test } from '@playwright/test';

test('the Message Log keeps what scrolled past, newest first', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=reaver&seed=3');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.msg('First of two', '#e8e2d0');
    w.msg('Second of two', '#e8c860');
  });
  await expect(page.locator('.msg', { hasText: 'Second of two' })).toBeVisible();
  await page.evaluate(() => (window as any).game.open('menu'));
  await page.getByRole('button', { name: 'Message Log' }).click();
  const lines = page.locator('.log-line');
  await expect(lines.first()).toHaveText('Second of two');
  await expect(lines.nth(1)).toHaveText('First of two');
  await page.screenshot({ path: `test-results/${info.project.name}-log.png` });
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('button', { name: 'Message Log' })).toBeVisible();
  expect(errors).toEqual([]);
});
