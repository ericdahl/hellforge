import { expect, test, type Page } from '@playwright/test';

// There is no controller in the test browser, so `navigator.getGamepads` is replaced with one that reports a pad
// whose buttons and sticks the test sets through `window.__pad`.
async function stubPad(page: Page) {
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
}

const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, SELECT: 8, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

const world = <T = unknown>(page: Page, fn: string) => page.evaluate(`(() => { const g = window.game; const w = g.world; return ${fn}; })()`) as Promise<T>;

/** Waits for the game to draw a few frames, so it has read the pad. */
const frames = (page: Page, n = 4) =>
  page.evaluate((n) => new Promise<void>((done) => {
    const step = () => (n-- <= 0 ? done() : requestAnimationFrame(step));
    step();
  }), n);

async function hold(page: Page, button: number, down = true) {
  await page.evaluate(([b, v]) => ((window as any).__pad.buttons[b] = v), [button, down ? 1 : 0]);
  await frames(page);
}

async function press(page: Page, ...buttons: number[]) {
  for (const b of buttons) await hold(page, b, true);
  for (const b of buttons.slice().reverse()) await hold(page, b, false);
}

async function stick(page: Page, x: number, y: number, which: 'left' | 'right' = 'left') {
  await page.evaluate(([x, y, i]) => {
    const a = (window as any).__pad.axes;
    a[i] = x;
    a[i + 1] = y;
  }, [x, y, which === 'left' ? 0 : 2]);
  await frames(page);
}

async function start(page: Page, cls: string, seed: number) {
  await stubPad(page);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`/?autostart&class=${cls}&seed=${seed}`);
  await page.waitForFunction(() => !!(window as any).game);
  await frames(page, 10);
  return errors;
}

test('a controller walks, fights, drinks and opens the menu', async ({ page }, info) => {
  const errors = await start(page, 'reaver', 3);
  // Nothing happens until the pad is touched; then the hotbar shows its buttons.
  await expect(page.locator('.hud')).not.toHaveClass(/\bpad\b/);
  await expect(page.locator('.sbtn.s0 .key')).toHaveText('Q');

  // Hold the left stick right for a second: the hero walks right on screen, and stops when it is let go.
  const before = await world<{ x: number; y: number; sx: number }>(page, '({ x: w.player.x, y: w.player.y, sx: g.renderer.cam.toScreen(w.player.x, w.player.y).x - g.renderer.cam.toScreen(0, 0).x })');
  await stick(page, 1, 0);
  await expect(page.locator('.msgs')).toContainText('Controller connected');
  await expect(page.locator('.hud')).toHaveClass(/\bpad\b/);
  await expect(page.locator('.sbtn.s0 .key')).toHaveText('A');
  await expect(page.locator('.dbtn .key')).toHaveText('LB');
  await page.waitForTimeout(1000);
  const after = await world<{ x: number; y: number; sx: number }>(page, '({ x: w.player.x, y: w.player.y, sx: g.renderer.cam.toScreen(w.player.x, w.player.y).x - g.renderer.cam.toScreen(0, 0).x })');
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeGreaterThan(1.5);
  expect(after.sx - before.sx).toBeGreaterThan(40);
  await page.screenshot({ path: `test-results/${info.project.name}-gamepad-hud.png` });
  await stick(page, 0, 0);
  await page.waitForTimeout(150);
  const stopped = await world<{ x: number; y: number }>(page, '({ x: w.player.x, y: w.player.y })');
  await page.waitForTimeout(300);
  expect(await world(page, 'Math.hypot(w.player.x - ' + stopped.x + ', w.player.y - ' + stopped.y + ')')).toBeLessThan(0.05);

  // The left trigger drinks life; held with the right, mana.
  await world(page, '(w.player.life = 1, w.player.mana = 0)');
  await press(page, B.LT);
  expect(await world(page, 'w.player.heal.filter((h) => h.hp > 0).length')).toBe(1);
  await hold(page, B.LT);
  await press(page, B.RT);
  await hold(page, B.LT, false);
  expect(await world(page, 'w.player.heal.filter((h) => h.mp > 0).length')).toBe(1);
  expect(await world(page, 'w.player.heal.filter((h) => h.hp > 0).length')).toBe(1);

  // Start opens the menu and B closes it; up on the D-pad opens the inventory.
  await press(page, B.START);
  await expect(page.locator('.panel.menu')).toBeVisible();
  await press(page, B.B);
  await expect(page.locator('.panel-wrap')).toBeHidden();
  await press(page, B.UP);
  await expect(page.locator('.panel.inv')).toBeVisible();
  await press(page, B.START);
  await expect(page.locator('.panel-wrap')).toBeHidden();

  // Out of town, A swings at the nearest monster.
  await world(page, "w.enterArea('cinder_fields', 'start')");
  await frames(page, 10);
  await world(page, `(() => {
    const m = w.area.monsters.find((x) => !x.dead && !x.superId);
    w.player.x = m.x - 1.2;
    w.player.y = m.y;
    w.player.invuln = 5;
    g.__life = () => w.area.monsters.reduce((n, x) => n + (x.dead ? 0 : x.life), 0);
    g.__before = g.__life();
  })()`);
  await hold(page, B.A);
  await expect.poll(() => world(page, 'g.__life() < g.__before'), { timeout: 5000 }).toBe(true);
  await hold(page, B.A, false);

  // A key puts the keyboard's hints back.
  await page.keyboard.press('Shift');
  await expect(page.locator('.hud')).not.toHaveClass(/\bpad\b/);
  await expect(page.locator('.sbtn.s0 .key')).toHaveText('Q');
  expect(errors).toEqual([]);
});

test('A picks up what lies in reach, and the right stick aims', async ({ page }, info) => {
  const errors = await start(page, 'reaver', 3);
  // Drop the sword at the hero's feet, step away, and pick it up again with A.
  const uid = await world<number>(page, "(() => { const it = w.char.equipment.weapon; w.unequip('weapon'); w.dropFromInventory(it.uid); w.player.x += 1.2; return it.uid; })()");
  expect(await world(page, 'w.area.ground.length')).toBe(1);
  await press(page, B.Y);
  await expect(page.locator('.ctxbtn')).toBeVisible();
  await expect(page.locator('.ctxbtn')).toContainText(/sword|blade|axe|falchion|mace|club/i);
  await page.screenshot({ path: `test-results/${info.project.name}-gamepad-pickup.png` });
  await press(page, B.A);
  await expect.poll(() => world(page, `w.char.inventory.some((e) => e.item.uid === ${uid})`)).toBe(true);
  expect(await world(page, 'w.area.ground.length')).toBe(0);

  // Out in the fields, the right stick puts a reticle on a monster to the right of the hero, and A strikes that one.
  await world(page, "w.enterArea('cinder_fields', 'start')");
  await frames(page, 10);
  await world(page, `(() => {
    const ms = w.area.monsters.filter((x) => !x.dead && !x.sub);
    const m = ms[0];
    // Everything else far away, so nothing else is nearer to strike.
    for (const o of ms.slice(1)) o.x = o.y = -100;
    // Right on screen is +x and -y in the world.
    w.player.x = m.x - 2.5;
    w.player.y = m.y + 2.5;
    w.player.invuln = 5;
    m.calm = false;
    m.maxLife = m.life = 100000;
    g.__m = m;
  })()`);
  await stick(page, 1, 0, 'right');
  await expect.poll(() => world(page, 'g.renderer.aim && g.renderer.aim.locked')).toBe(true);
  await page.screenshot({ path: `test-results/${info.project.name}-gamepad-aim.png` });
  await press(page, B.A);
  await expect.poll(() => world(page, 'g.__m.life < g.__m.maxLife'), { timeout: 5000 }).toBe(true);
  await stick(page, 0, 0, 'right');
  await expect.poll(() => world(page, 'g.renderer.aim')).toBe(null);
  expect(errors).toEqual([]);
});
