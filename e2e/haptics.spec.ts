import { expect, test, type Page } from '@playwright/test';

// Replaces navigator.vibrate with a recorder before the game loads.
const recordBuzzes = (page: Page) =>
  page.addInitScript(() => {
    const w = window as any;
    w.__buzz = [];
    Object.defineProperty(Navigator.prototype, 'vibrate', {
      configurable: true,
      writable: true,
      value: (p: number | number[]) => (w.__buzz.push(p), true),
    });
  });

const buzzes = (page: Page) => page.evaluate(() => (window as any).__buzz.slice() as (number | number[])[]);
const clear = (page: Page) => page.evaluate(() => ((window as any).__buzz.length = 0));

/** Hits the hero with fire for a share of its maximum life, on a full life bar unless `keep` is set. Returns the share it took. */
const hit = (page: Page, share: number, keep = false) =>
  page.evaluate(
    ([share, keep]) => {
      const w = (window as any).game.world;
      const max = w.stats.maxLife;
      if (!keep) w.player.life = max;
      w.player.invuln = 0;
      const before = w.player.life;
      w.damagePlayer({ phys: 0, fire: (share * max) / (1 - w.stats.res.fire / 100), cold: 0, light: 0, poison: 0 }, { level: 1 });
      return (before - w.player.life) / max;
    },
    [share, keep] as const,
  );

const frames = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

test('phones buzz for heavy hits, low life and level ups, never in a storm, and the switch turns it off', async ({ page, isMobile }, info) => {
  test.skip(!isMobile, 'a desktop has nothing to vibrate');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await recordBuzzes(page);
  await page.goto('/?autostart&class=reaver&seed=3');
  await page.waitForFunction(() => !!(window as any).game);
  await frames(page);
  await page.waitForTimeout(200);
  await clear(page);

  // A blow for a fifth of the hero's life: one short buzz.
  expect(await hit(page, 0.2)).toBeCloseTo(0.2, 2);
  await frames(page);
  expect(await buzzes(page)).toEqual([30]);
  await page.waitForTimeout(200);

  // A graze is not felt.
  await clear(page);
  await hit(page, 0.1);
  await frames(page);
  expect(await buzzes(page)).toEqual([]);

  // Ten hits within 50 ms: one buzz. (Kept well inside the 120 ms gap, since timers run late on a busy machine.)
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    const w = (window as any).game.world;
    const max = w.stats.maxLife;
    return new Promise<void>((done) => {
      for (let i = 0; i < 10; i++) {
        setTimeout(() => {
          w.player.life = max;
          w.player.invuln = 0;
          w.damagePlayer({ phys: 0, fire: (0.2 * max) / (1 - w.stats.res.fire / 100), cold: 0, light: 0, poison: 0 }, { level: 1 });
          if (i === 9) done();
        }, i * 5);
      }
    });
  });
  await frames(page);
  expect(await buzzes(page)).toEqual([30]);
  await page.waitForTimeout(200);

  // Dropping below a quarter of life is felt once, more strongly than the hit that did it.
  await clear(page);
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.player.life = w.stats.maxLife * 0.4;
  });
  await frames(page);
  await hit(page, 0.2, true);
  await frames(page);
  await page.waitForTimeout(200);
  await hit(page, 0.05, true);
  await frames(page);
  expect(await buzzes(page)).toEqual([[20, 40, 20]]);
  await page.waitForTimeout(200);

  // Level up, and the dodge button.
  await clear(page);
  await page.evaluate(() => (window as any).game.world.emit({ type: 'levelup', level: 2 }));
  await frames(page);
  await page.waitForTimeout(200);
  await page.locator('.dbtn').dispatchEvent('pointerdown');
  expect(await buzzes(page)).toEqual([[20, 30, 20, 30, 60], 10]);
  await page.waitForTimeout(200);

  // The menu has the switch, and the rest of the menu still fits.
  await page.evaluate(() => (window as any).game.open('menu'));
  const row = page.getByRole('button', { name: 'Vibration: On' });
  await expect(row).toBeVisible();
  await page.screenshot({ path: `test-results/${info.project.name}-menu-vibration.png` });
  const exit = await page.getByRole('button', { name: 'Save and Exit' }).boundingBox();
  const vp = page.viewportSize()!;
  if (vp.height > vp.width) expect(exit!.y + exit!.height).toBeLessThanOrEqual(vp.height);
  await row.click();
  await expect(page.getByRole('button', { name: 'Vibration: Off' })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('hellforge.settings.v1')!).vibration)).toBe(false);
  await page.evaluate(() => (window as any).game.close());

  // Switched off: nothing.
  await clear(page);
  await hit(page, 0.2);
  await frames(page);
  await page.locator('.dbtn').dispatchEvent('pointerdown');
  expect(await buzzes(page)).toEqual([]);

  // The switch is remembered.
  await page.evaluate(() => (window as any).game.save());
  await page.reload();
  await page.waitForFunction(() => !!(window as any).game);
  expect(await page.evaluate(() => (window as any).game.haptics.enabled)).toBe(false);
  expect(errors).toEqual([]);
});

test('no switch where the browser cannot vibrate, and hits never throw', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // iOS Safari has no navigator.vibrate at all.
  await page.addInitScript(() => delete (Navigator.prototype as any).vibrate);
  await page.goto('/?autostart&class=reaver&seed=3');
  await page.waitForFunction(() => !!(window as any).game);
  await hit(page, 0.2);
  await page.locator('.dbtn').dispatchEvent('pointerdown');
  await frames(page);
  await page.evaluate(() => (window as any).game.open('menu'));
  await expect(page.getByRole('button', { name: 'Save and Exit' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Vibration/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('no switch on a desktop', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones have one');
  await recordBuzzes(page);
  await page.goto('/?autostart&class=reaver&seed=3');
  await page.waitForFunction(() => !!(window as any).game);
  await hit(page, 0.2);
  await frames(page);
  await page.evaluate(() => (window as any).game.open('menu'));
  await expect(page.getByRole('button', { name: 'Save and Exit' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Vibration/ })).toHaveCount(0);
  expect(await buzzes(page)).toEqual([]);
});
