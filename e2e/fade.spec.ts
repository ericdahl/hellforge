import { expect, test, type Page } from '@playwright/test';

/** Mean brightness of the game canvas, 0 to 255, from a sparse grid of pixels. */
function brightness(page: Page) {
  return page.evaluate(() => {
    const c = document.querySelector('canvas.view') as HTMLCanvasElement;
    const ctx = c.getContext('2d')!;
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let sum = 0;
    let n = 0;
    for (let i = 0; i < d.length; i += 4 * 97) {
      sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
      n++;
    }
    return sum / n;
  });
}

test('arriving in an area fades in from black, under the interface', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&seed=7');
  await page.waitForFunction(() => !!(window as any).game);
  // The first area after the title screen fades in too.
  await page.waitForFunction(() => !(window as any).game.renderer.fading);
  const town = await brightness(page);

  // Walk out of the gate: the banner goes up and the picture starts black.
  await page.evaluate(() => (window as any).game.world.cmdInteract({ kind: 'exit', index: 0 }));
  await page.waitForFunction(() => (window as any).game.world.area.def.id === 'cinder_fields' && (window as any).game.renderer.fading, null, { polling: 'raf', timeout: 20000 });
  const dark = await brightness(page);
  // A screenshot takes longer than the fade itself, so hold the picture black for it, then let it clear.
  await page.evaluate(() => (window as any).game.renderer.fadeIn(1e6));
  await page.waitForTimeout(100);
  await page.screenshot({ path: `test-results/${info.project.name}-fade-start.png` });
  await expect(page.locator('.orb.life')).toBeVisible();
  await expect(page.locator('.banner')).toContainText('Cinder Fields');
  await page.evaluate(() => (window as any).game.renderer.fadeIn());

  await page.waitForFunction(() => !(window as any).game.renderer.fading);
  const lit = await brightness(page);
  await page.screenshot({ path: `test-results/${info.project.name}-fade-end.png` });
  expect(dark).toBeLessThan(lit * 0.6);
  expect(town).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
