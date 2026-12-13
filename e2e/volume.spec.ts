import { expect, test } from '@playwright/test';

test('the sound and music sliders are heard at once and remembered', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&seed=7');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => (window as any).game.open('menu'));
  const sound = page.getByRole('slider', { name: 'Sound volume' });
  const music = page.getByRole('slider', { name: 'Music volume' });
  await expect(sound).toHaveValue('100');
  await expect(music).toHaveValue('100');
  await sound.fill('40');
  await expect(page.locator('.vol-n').first()).toHaveText('40%');
  expect(await page.evaluate(() => (window as any).game.audio.volume)).toBeCloseTo(0.4);
  // The slider stays where it is while the switch silences.
  await page.getByRole('button', { name: 'Sound: On' }).click();
  await expect(page.getByRole('slider', { name: 'Sound volume' })).toHaveValue('40');
  await page.getByRole('button', { name: 'Sound: Off' }).click();
  await page.screenshot({ path: `test-results/${info.project.name}-volume-menu.png` });
  // The last button still fits, or can be scrolled to.
  await page.getByRole('button', { name: 'Save and Exit' }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Save and Exit' })).toBeInViewport();

  await page.reload();
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => (window as any).game.open('menu'));
  await expect(page.getByRole('slider', { name: 'Sound volume' })).toHaveValue('40');
  await expect(page.getByRole('slider', { name: 'Music volume' })).toHaveValue('100');
  expect(await page.evaluate(() => (window as any).game.audio.volume)).toBeCloseTo(0.4);
  expect(errors).toEqual([]);
});
