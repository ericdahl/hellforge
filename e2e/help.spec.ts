import { expect, test } from '@playwright/test';

// How to Play speaks to the hero being played, in sections, with only the controls this device has.
test('How to Play shows this class and this device', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&seed=2&class=necromancer');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => (window as any).game.open('help'));
  const help = page.locator('.panel.help');
  await expect(help.locator('.help-h').first()).toHaveText('The Necromancer');
  await expect(help).toContainText('Raise Skeleton');
  await expect(help).not.toContainText('four arms');
  await expect(help).not.toContainText('Slag Burst');
  await expect(help.locator('.help-h', { hasText: 'Controls' })).toBeVisible();
  const heads = await help.locator('.help-t th').allInnerTexts();
  expect(heads.map((t) => t.trim()).filter(Boolean)).toEqual(info.project.name.startsWith('phone') ? ['Touch'] : ['Mouse / keys']);
  await page.screenshot({ path: `test-results/${info.project.name}-help.png` });
  expect(errors).toEqual([]);
});
