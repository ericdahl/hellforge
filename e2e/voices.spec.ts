import { expect, test } from '@playwright/test';

const VOICES = ['imp', 'beast', 'undead', 'spirit', 'wing', 'insect', 'stone', 'human'];

test('every monster voice plays, placed left and right, without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/?autostart&class=reaver&seed=7');
  await page.waitForFunction(() => !!(window as any).game);
  // A tap starts the sound, as it would for a player.
  await page.evaluate(() => (window as any).game.audio.unlock());
  await page.evaluate(async (voices) => {
    const audio = (window as any).game.audio;
    for (const [i, v] of voices.entries()) {
      audio.play(`wake_${v}`, { pan: -0.5, vol: 1 });
      audio.play(`die_${v}`, { pan: 0.5, vol: 0.5 });
      await new Promise((r) => setTimeout(r, 60 + i));
    }
  }, VOICES);
  // And they come from the world: a skeleton killed beside the hero dies in its voice.
  const ids = await page.evaluate(() => {
    const w = (window as any).game.world;
    w.enterArea('cinder_fields', 'start');
    const m = w.spawnMonster(w.area, 'skeleton', w.player.x + 2, w.player.y, 'normal', {});
    m.alert = true;
    w.events.length = 0;
    w.damageMonster(m, { phys: 1e6, fire: 0, cold: 0, light: 0, poison: 0 }, {});
    return w.events.filter((e: any) => e.type === 'sound').map((e: any) => e.id);
  });
  expect(ids).toContain('die_undead');
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});
