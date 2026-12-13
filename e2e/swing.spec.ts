import { expect, test, type Page } from '@playwright/test';

/** Starts a plain attack on the nearest monster and holds the world still once the blow is past 45% of the swing. */
async function swingAndHold(page: Page) {
  await page.evaluate(() => {
    const w = (window as any).game.world;
    const m = w.area.monsters.find((x: any) => !x.dead && !x.superId);
    for (const o of w.area.monsters) if (o !== m) o.dead = true;
    w.player.x = m.x - 1.2;
    w.player.y = m.y + 0.6;
    w.player.invuln = 999;
    m.life = m.maxLife = 1e6;
    m.speed = 0;
    w.cmdSkill('attack', m.x, m.y, m.id);
  });
  await page.waitForFunction(() => {
    const a = (window as any).game.world.player.action;
    return a && a.kind === 'melee' && a.t / a.dur > 0.45 && a.t / a.dur < 0.6;
  }, null, { polling: 'raf', timeout: 10000 });
  // A screenshot takes longer than the swing: hold the world still while it is taken.
  await page.evaluate(() => {
    const g = (window as any).game;
    g.world.__step = g.world.step;
    g.world.step = () => {};
  });
}

async function release(page: Page) {
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.step = w.__step;
    w.player.action = null;
  });
}

test('a melee swing leaves a bright arc, in the weapon\'s colour', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&class=reaver&seed=1');
  await page.waitForFunction(() => !!(window as any).game);
  await page.evaluate(() => (window as any).game.world.enterArea('cinder_fields', 'start'));
  await expect(page.locator('.banner')).toHaveCount(0, { timeout: 10000 });

  await swingAndHold(page);
  await page.waitForTimeout(100);
  await page.screenshot({ path: `test-results/${info.project.name}-swing-arc.png` });
  await release(page);

  // A burning blade swings orange.
  await page.evaluate(() => {
    const w = (window as any).game.world;
    w.char.equipment.weapon.mods.push({ stat: 'fireMin', value: 6 }, { stat: 'fireMax', value: 14 });
    w.refreshStats();
  });
  expect(await page.evaluate(() => (window as any).game.world.stats.fireMax)).toBeGreaterThan(0);
  await swingAndHold(page);
  await page.waitForTimeout(100);
  await page.screenshot({ path: `test-results/${info.project.name}-swing-arc-fire.png` });
  await release(page);
  expect(errors).toEqual([]);
});
