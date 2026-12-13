import { expect, test } from '@playwright/test';

// A boss's heavy blows crack the pillars of its hall, and a second brings one down to rubble that can be walked and
// seen across. The screenshot shows one pillar whole, one cracked and one fallen.
test('a hall shows a whole, a cracked and a fallen pillar', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&seed=17&class=reaver');
  await page.waitForFunction(() => !!(window as any).game);
  const r = await page.evaluate(async () => {
    const g = (window as any).game;
    const w = g.world;
    w.char.level = 30;
    w.refreshStats();
    w.player.life = w.stats.maxLife;
    w.enterArea('hellforge', 'start');
    for (const b of document.querySelectorAll<HTMLElement>('.overlay .btn.primary')) b.click();
    await new Promise(requestAnimationFrame);
    w.enterHall();
    w.player.invuln = 9999;
    const ar = w.area.arena;
    const c = ar.center;
    // Only the boss, held still and out of the way in the hall's west corner.
    const boss = w.area.monsters.find((m: any) => m.id === ar.bossId);
    w.area.monsters = [boss];
    boss.x = c.x - 4.5;
    boss.y = c.y + 4.5;
    boss.stun = 9999;
    boss.action = null;
    w.area.explored.fill(1);
    w.area.exploredRev++;
    // The hero between the three: the north pillar stays whole, the east one is cracked and the south one falls.
    w.player.x = c.x + 2;
    w.player.y = c.y - 1;
    g.renderer.cam.snap(w.player.x, w.player.y);
    const at = (dx: number, dy: number) => ({ x: c.x + dx + 0.5, y: c.y + dy + 0.5 });
    const east = at(3, -3);
    const south = at(3, 3);
    w.strikePillars(east.x, east.y);
    w.strikePillars(south.x, south.y);
    w.strikePillars(south.x, south.y);
    const l = w.area.level;
    const kind = (dx: number, dy: number) => l.props.find((p: any) => p.x === c.x + dx && p.y === c.y + dy).kind;
    const tile = (dx: number, dy: number) => l.tiles[(c.y + dy) * l.w + c.x + dx];
    return {
      engaged: ar.engaged,
      kinds: [kind(-3, -3), kind(3, -3), kind(3, 3)],
      tiles: [tile(-3, -3), tile(3, -3), tile(3, 3)],
      hits: [...w.area.pillarHits.values()].sort(),
    };
  });
  expect(r.engaged).toBe(true);
  expect(r.kinds).toEqual(['pillar', 'pillar', 'rubble']);
  // Wall, wall, floor.
  expect(r.tiles).toEqual([2, 2, 1]);
  expect(r.hits).toEqual([1, 2]);
  // Once the dust has settled and the boss's name has faded.
  await page.waitForTimeout(5000);
  await page.screenshot({ path: `test-results/${info.project.name}-pillars.png` });
  expect(errors).toEqual([]);
});
