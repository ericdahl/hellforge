import { expect, test } from '@playwright/test';

// Each boss hall's floor is painted to suit its boss (src/render/ground.ts, `paintHall`): flagstones and a carpet in
// the chapel, sand and a dry channel in the cistern, frost and a frozen pool in the mines, and so on. It is part of the
// floor picture, so it shows from the doorway through the veil and costs no image a frame.

const FIRST = ['sunken_chapel', 'whisper_cistern', 'drowned_mines'];
const REST = ['catacombs2', 'hellforge', 'hall_of_dials', 'noon_vault', 'bellfounders_halls', 'hellforge_heart'];

test('the first boss hall of each act shows its painted floor from the doorway', async ({ page, isMobile }, info) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?autostart&seed=17&class=reaver');
  await page.waitForFunction(() => !!(window as any).game);
  // The rest are only looked at on one screen.
  for (const area of isMobile ? FIRST : [...FIRST, ...REST]) {
    const r = await page.evaluate(async (area) => {
      const g = (window as any).game;
      const w = g.world;
      const rd = g.renderer;
      w.enterArea(area, 'start');
      for (const b of document.querySelectorAll<HTMLElement>('.overlay .btn.primary')) b.click();
      // Let the game take in the new area (it puts the camera on the hero) before setting the scene.
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      w.area.monsters = w.area.monsters.filter((m: any) => m.superId || m.calm);
      const ar = w.area.arena;
      const gt = ar.gates[0];
      // In the corridor outside, three steps from the veil, with the whole place lit.
      w.player.x = gt.x + 0.5 + gt.out.x * 3;
      w.player.y = gt.y + 0.5 + gt.out.y * 3;
      w.player.invuln = 9999;
      w.area.explored.fill(1);
      w.area.exploredRev++;
      // Looking in through the veil: the door at the edge of the screen, the hall filling the rest. The camera is held
      // there rather than following the hero.
      rd.cam.follow = () => {};
      rd.cam.snap(w.player.x + (ar.center.x - w.player.x) * 0.7, w.player.y + (ar.center.y - w.player.y) * 0.7);
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      // The floor, hall and all, goes onto the screen as one image a frame.
      const P = CanvasRenderingContext2D.prototype as any;
      const draw = P.drawImage;
      let images = 0;
      P.drawImage = function (this: unknown, ...a: unknown[]) {
        if (this === rd.ctx && a[0] === rd.ground.canvas) images++;
        return draw.apply(this, a);
      };
      rd.render(w, 0);
      P.drawImage = draw;
      return { sealed: ar.sealed, engaged: ar.engaged, images };
    }, area);
    expect(r.sealed, area).toBe(true);
    expect(r.engaged, area).toBe(false);
    expect(r.images, area).toBe(1);
    // Once the area's name has faded.
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `test-results/${info.project.name}-hall-${area}.png` });
    await page.evaluate(() => delete (window as any).game.renderer.cam.follow);
  }
  expect(errors).toEqual([]);
});
