import { expect, test, type Page } from '@playwright/test';

// Underforge boons: a fallen warden offers three, the stairs wait for the choice, and what was taken is on the character sheet.
test('a warden’s boons are offered, chosen in the panel and listed on the character sheet', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=necromancer&seed=33');
  await page.waitForFunction(() => !!(window as any).game);

  // A hero with the Underforge open, on its first floor, standing by the stairs down.
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.char.level = 45;
    w.setQuest('forge', 'rewarded');
    w.setQuest('hollow_sun', 'rewarded');
    w.setQuest('rekindle', 'rewarded');
    w.refreshStats();
    w.descend(1);
  });
  await expect.poll(() => page.evaluate(() => (window as any).game.world.depth)).toBe(1);
  const toStairs = () => page.evaluate(() => {
    const w = (window as any).game.world;
    const i = w.area.level.exits.findIndex((e: any) => e.kind === 'down');
    const e = w.area.level.exits[i];
    w.player.invuln = 999;
    w.player.x = e.x + 0.5;
    w.player.y = e.y + 0.5;
    (window as any).game.renderer.cam.snap(w.player.x, w.player.y);
    w.cmdInteract({ kind: 'exit', index: i });
  });

  // The warden falls: a moment later, three boons to choose from.
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.player.invuln = 999;
    w.enterHall();
    const m = w.wardenAlive();
    m.shield = 0;
    w.damageMonster(m, { phys: m.maxLife * 50, fire: 0, cold: 0, light: 0, poison: 0 });
  });
  const panel = page.locator('.panel.boon');
  await expect(panel).toBeVisible({ timeout: 15000 });
  const picks = panel.locator('.boon-pick');
  await expect(picks).toHaveCount(3);
  await expect(panel.locator('.p-title')).toContainText('Depth 1 cleared');
  // Every choice can be seen and tapped without scrolling, and none is too small for a thumb.
  for (let i = 0; i < 3; i++) {
    const box = (await picks.nth(i).boundingBox())!;
    const view = page.viewportSize()!;
    expect(box.height).toBeGreaterThanOrEqual(40);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(view.height);
    expect(box.x + box.width).toBeLessThanOrEqual(view.width);
  }
  await page.screenshot({ path: `test-results/${info.project.name}-boons.png` });

  // Closed without choosing, the offer waits: the stairs open the choice again and go nowhere.
  await page.evaluate(() => (window as any).game.close());
  await expect(panel).toBeHidden();
  await toStairs();
  await expect(panel).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => (window as any).game.world.depth)).toBe(1);

  const id = await picks.nth(0).getAttribute('data-boon');
  await picks.nth(0).click();
  await expect(panel).toBeHidden();
  expect(await page.evaluate(() => (window as any).game.world.boons)).toEqual([id]);

  // Now the stairs lead down.
  await toStairs();
  await expect.poll(() => page.evaluate(() => (window as any).game.world.depth), { timeout: 15000 }).toBe(2);

  // On the character sheet while the descent goes on.
  await page.evaluate(() => (window as any).game.open('character'));
  const row = page.locator('.panel.char .boon-row');
  await expect(row).toHaveCount(1);
  await expect(row).toHaveAttribute('data-boon', id!);
  await expect(page.locator('.panel.char')).toContainText('Boons this descent');
  await row.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `test-results/${info.project.name}-boons-sheet.png` });

  // A Daily Descent lists its own in its panel, added up.
  await page.evaluate(() => {
    const g = (window as any).game;
    g.close();
    g.world.char.daily.run = { day: 20261118, official: true, floor: 4, time: 300, deaths: 0, boons: ['fleet', 'pyre', 'fleet'] };
    g.open('daily');
  });
  const rows = page.locator('.panel.daily .boon-row');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toHaveText('Fleet ×2 +20% run speed and +20% attack speed');
  await page.screenshot({ path: `test-results/${info.project.name}-boons-daily.png` });
  expect(errors).toEqual([]);
});

// A controller only: the outline starts on the first boon, the D-pad moves it to the next, and A takes that one.
// `navigator.getGamepads` is replaced with a pad whose buttons the test sets, as in gamepad.spec.ts.
test('a boon can be chosen with the pad alone', async ({ page }) => {
  await page.addInitScript(() => {
    const state = { buttons: new Array(17).fill(0) as number[], axes: [0, 0, 0, 0] };
    (window as any).__pad = state;
    const read = () => ({
      id: 'Test pad', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(),
      axes: state.axes.slice(),
      buttons: state.buttons.map((v) => ({ pressed: v > 0.5, touched: v > 0, value: v })),
    });
    Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, value: () => [read(), null, null, null] });
  });
  const frames = (n = 4) => page.evaluate((n) => new Promise<void>((done) => {
    const step = () => (n-- <= 0 ? done() : requestAnimationFrame(step));
    step();
  }), n);
  const press = async (p: Page, b: number) => {
    await p.evaluate((b) => ((window as any).__pad.buttons[b] = 1), b);
    await frames();
    await p.evaluate((b) => ((window as any).__pad.buttons[b] = 0), b);
    await frames();
  };
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=reaver&seed=34');
  await page.waitForFunction(() => !!(window as any).game);
  // A nudge of the stick, so the game knows a pad is in use.
  await page.evaluate(() => ((window as any).__pad.axes[0] = 0.8));
  await frames(10);
  await page.evaluate(() => ((window as any).__pad.axes[0] = 0));
  await expect(page.locator('.hud')).toHaveClass(/\bpad\b/);
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.char.level = 45;
    w.setQuest('rekindle', 'rewarded');
    w.refreshStats();
    w.descend(1);
    w.player.invuln = 999;
    w.enterHall();
    const m = w.wardenAlive();
    m.shield = 0;
    w.damageMonster(m, { phys: m.maxLife * 50, fire: 0, cold: 0, light: 0, poison: 0 });
  });
  const picks = page.locator('.panel.boon .boon-pick');
  await expect(picks).toHaveCount(3, { timeout: 15000 });
  await expect(picks.nth(0)).toHaveClass(/pad-focus/);
  // Side by side, or stacked on a narrow screen: the D-pad goes whichever way the next one lies.
  const stacked = (await picks.nth(1).boundingBox())!.y > (await picks.nth(0).boundingBox())!.y + 10;
  await press(page, stacked ? 13 : 15);
  await expect(picks.nth(1)).toHaveClass(/pad-focus/);
  const id = await picks.nth(1).getAttribute('data-boon');
  await press(page, 0);
  await expect(page.locator('.panel.boon')).toBeHidden();
  expect(await page.evaluate(() => (window as any).game.world.boons)).toEqual([id]);
  expect(errors).toEqual([]);
});
