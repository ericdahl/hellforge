import { expect, test, type Page } from '@playwright/test';

// Ground labels have four levels: All, Magic and better, Rare and better, Off. A normal, a magic and a rare cap lie
// next to the hero, so each level shows one label fewer. An item whose label is hidden can still be picked up by
// tapping or clicking its picture.

const labelCount = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    return (window as any).game.renderer.labels.length as number;
  });

test('label levels show 3, 2, 1, then 0 labels, and a hidden item can still be picked up', async ({ page, isMobile }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // A new player starts at Magic and better; this test steps through from All.
  await page.addInitScript(() => localStorage.setItem('hellforge.settings.v1', JSON.stringify({ labels: 'all' })));
  await page.goto('/?autostart&class=reaver&seed=3');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => {
    const w = (window as any).game.world;
    const p = w.player;
    w.area.ground.length = 0;
    const cap = (uid: number, rarity: string) => ({ uid, base: 'cap', rarity, ilvl: 5, identified: true, mods: [], sockets: 0, gems: [], reqLvl: 1, name: `${rarity} cap` });
    // To the hero's right on screen, clear of the touch joystick on the left.
    w.dropToGround(cap(9101, 'normal'), p.x + 1.5, p.y - 1.5, false);
    w.dropToGround(cap(9102, 'magic'), p.x + 2, p.y, false);
    w.dropToGround(cap(9103, 'rare'), p.x, p.y - 2, false);
  });
  expect(await labelCount(page)).toBe(3);

  const counts: number[] = [];
  const names: string[] = [];
  for (let i = 0; i < 3; i++) {
    if (isMobile) {
      await page.evaluate(() => (window as any).game.open('menu'));
      const row = page.locator('.panel.menu .btn.labels');
      await row.tap();
      names.push((await row.textContent()) ?? '');
      // The longest name, to see that the row fits.
      if (i === 1) await page.screenshot({ path: `test-results/${info.project.name}-labels-menu.png` });
      await page.evaluate(() => (window as any).game.close());
    } else {
      await page.keyboard.press('z');
      names.push((await page.locator('.msg').last().textContent()) ?? '');
    }
    counts.push(await labelCount(page));
  }
  expect(counts).toEqual([2, 1, 0]);
  expect(names).toEqual(isMobile
    ? ['Item labels: Magic and better', 'Item labels: Rare and better', 'Item labels: Off']
    : ['Labels: Magic and better', 'Labels: Rare and better', 'Labels: Off']);
  // The setting is saved as a level.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('hellforge.settings.v1')!).labels)).toBe('off');

  if (!isMobile) {
    // The menu row on desktop, then back round to All.
    await page.keyboard.press('Escape');
    await expect(page.locator('.panel.menu .btn.labels')).toHaveText('Item labels: Off');
    await page.screenshot({ path: `test-results/${info.project.name}-labels-menu.png` });
    await page.locator('.panel.menu .btn.labels').click();
    await expect(page.locator('.panel.menu .btn.labels')).toHaveText('Item labels: All');
    await page.locator('.panel.menu .btn.labels').click();
    await page.locator('.panel.menu .btn.labels').click();
    await page.locator('.panel.menu .btn.labels').click();
    await page.keyboard.press('Escape');
  }

  // With labels off, tap (or click) the normal cap's picture: the hero walks over and picks it up.
  expect(await labelCount(page)).toBe(0);
  const at = await page.evaluate(() => {
    const g = (window as any).game;
    const it = g.world.area.ground.find((x: any) => x.item?.uid === 9101);
    const s = g.renderer.cam.toScreen(it.x, it.y);
    const r = g.renderer.canvas.getBoundingClientRect();
    // A little below the middle of the picture, where a tap under the hero's feet would not reach it.
    return { x: r.left + s.x, y: r.top + s.y + 8 };
  });
  if (isMobile) await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
  await expect.poll(() => page.evaluate(() => (window as any).game.world.char.inventory.some((e: any) => e.item.uid === 9101)), { timeout: 10_000 }).toBe(true);
  expect(errors).toEqual([]);
});

test('an item on the ground that would be an upgrade carries a green arrow on its label', async ({ page }) => {
  await page.goto('/?autostart&class=reaver&seed=3');
  await page.waitForFunction(() => !!(window as any).game);
  const marks = await page.evaluate(async () => {
    const g = (window as any).game;
    const w = g.world;
    const p = w.player;
    w.area.ground.length = 0;
    const item = (uid: number, base: string, name: string) => ({ uid, base, rarity: 'magic', ilvl: 5, identified: true, mods: [{ stat: 'life', value: 10 }], sockets: 0, gems: [], reqLvl: 1, name });
    delete w.char.equipment.head;
    // A Reaver has no hat on, so a cap of life is better; a bow needs more dexterity than a new Reaver has.
    w.dropToGround(item(9201, 'cap', 'Cap of Life'), p.x + 2, p.y, false);
    w.dropToGround(item(9202, 'short_bow', 'Bow of Life'), p.x, p.y - 2, false);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const width = (uid: number) => g.renderer.labels.find((l: any) => w.area.ground.find((e: any) => e.id === l.groundId)?.item.uid === uid)?.w;
    return { cap: g.renderer.isUpgrade(w.area.ground[0].item), bow: g.renderer.isUpgrade(w.area.ground[1].item), capW: width(9201), bowW: width(9202) };
  });
  expect(marks.cap).toBe(true);
  expect(marks.bow).toBe(false);
  // The arrow widens the cap's label beyond the text, which is the same length as the bow's.
  expect(marks.capW).toBeGreaterThan(marks.bowW);
});
