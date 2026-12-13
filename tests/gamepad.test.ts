import { describe, expect, it } from 'vitest';
import { FLOOR, type Level } from '../src/game/map';
import { AIM_FAR, AIM_NEAR, aimOffset, DEAD_ZONE, GamepadInput, PAD, padMoveTarget, padPick, readStick, stickToWorld, type PadLike } from '../src/ui/gamepad';

const S = Math.SQRT1_2;

/** A pad at rest, with these buttons held and these axes. */
function pad(held: number[] = [], axes: number[] = [0, 0, 0, 0]): PadLike {
  return { connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: held.includes(i), value: held.includes(i) ? 1 : 0 })) };
}

/** An open floor `w` by `h`, with walls at the listed tiles. */
function level(w: number, h: number, walls: [number, number][] = []): Level {
  const tiles = new Uint8Array(w * h).fill(FLOOR);
  for (const [x, y] of walls) tiles[y * w + x] = 0;
  return { w, h, tiles } as unknown as Level;
}

describe('gamepad sticks', () => {
  // The view is isometric: a tile's +x runs down-right on screen and its +y down-left. A screen diagonal is not a
  // world diagonal, as a 2:1 tile is twice as wide as it is tall.
  const T = 1 / Math.sqrt(10);
  const compass: [string, number, number, number, number][] = [
    ['right', 1, 0, S, -S],
    ['left', -1, 0, -S, S],
    ['down', 0, 1, S, S],
    ['up', 0, -1, -S, -S],
    ['down-right', S, S, 3 * T, T],
    ['up-left', -S, -S, -3 * T, -T],
    ['down-left', -S, S, T, 3 * T],
    ['up-right', S, -S, -T, -3 * T],
  ];

  it.each(compass)('pushed %s, walks that way on screen', (_, sx, sy, wx, wy) => {
    const d = stickToWorld(sx, sy)!;
    expect(d.mag).toBeCloseTo(1);
    expect(d.x).toBeCloseTo(wx);
    expect(d.y).toBeCloseTo(wy);
    // Projected back to the screen, the direction is the stick's.
    const back = { x: (d.x - d.y) * 32, y: (d.x + d.y) * 16 };
    const len = Math.hypot(back.x, back.y);
    expect(back.x / len).toBeCloseTo(sx);
    expect(back.y / len).toBeCloseTo(sy);
  });

  it('does nothing inside the dead zone', () => {
    expect(DEAD_ZONE).toBe(0.2);
    for (const [x, y] of [[0, 0], [0.19, 0], [0, -0.15], [0.12, 0.12], [-0.14, 0.14]]) expect(stickToWorld(x, y)).toBeNull();
    expect(readStick(NaN, 0)).toBeNull();
  });

  it('stretches the rest of the throw from 0 to 1', () => {
    expect(readStick(0.21, 0)!.mag).toBeCloseTo(0.0125);
    expect(readStick(0.6, 0)!.mag).toBeCloseTo(0.5);
    expect(readStick(0, -1)).toEqual({ x: 0, y: -1, mag: 1 });
    // A stick pushed into a square gate's corner reads past 1.
    expect(readStick(1, 1)!.mag).toBe(1);
  });
});

describe('gamepad polling', () => {
  it('sees presses and releases once each, and the sticks', () => {
    let pads: (PadLike | null)[] = [null, pad([PAD.A], [0.8, 0, 0, 0])];
    const g = new GamepadInput(() => pads);
    expect(g.poll()).toBe(true);
    expect(g.pressed[PAD.A]).toBe(true);
    expect(g.left?.x).toBeCloseTo(1);
    expect(g.right).toBeNull();
    expect(g.active).toBe(true);
    expect(g.poll()).toBe(true);
    expect(g.pressed[PAD.A]).toBe(false);
    expect(g.down[PAD.A]).toBe(true);
    pads = [pad()];
    g.poll();
    expect(g.released[PAD.A]).toBe(true);
    expect(g.left).toBeNull();
    expect(g.active).toBe(false);
  });

  it('counts a trigger as pressed only past half way', () => {
    const p = pad();
    const buttons = p.buttons.map((b) => ({ ...b }));
    buttons[PAD.LT] = { pressed: false, value: 0.3 };
    const g = new GamepadInput(() => [{ ...p, buttons }]);
    g.poll();
    expect(g.down[PAD.LT]).toBe(false);
    buttons[PAD.LT] = { pressed: false, value: 0.7 };
    g.poll();
    expect(g.pressed[PAD.LT]).toBe(true);
  });

  it('with no pad, looks only now and then, and lets go of everything when it goes', () => {
    let calls = 0;
    let pads: (PadLike | null)[] = [null, null, null, null];
    const g = new GamepadInput(() => (calls++, pads));
    for (let i = 0; i < 60; i++) expect(g.poll()).toBe(false);
    expect(calls).toBeLessThanOrEqual(2);
    g.wake();
    pads = [pad([PAD.B])];
    expect(g.poll()).toBe(true);
    expect(g.down[PAD.B]).toBe(true);
    pads = [];
    expect(g.poll()).toBe(false);
    expect(g.down[PAD.B]).toBe(false);
    expect(g.connected).toBe(false);
  });

  it('gives up quietly where the browser refuses', () => {
    let calls = 0;
    const g = new GamepadInput(() => {
      calls++;
      throw new Error('not allowed');
    });
    for (let i = 0; i < 100; i++) expect(g.poll()).toBe(false);
    expect(calls).toBe(1);
  });
});

describe('left stick walking', () => {
  it('aims three tiles ahead on open floor', () => {
    const to = padMoveTarget(level(20, 20), { x: 10.5, y: 10.5 }, { x: 1, y: 0 })!;
    expect(to.x).toBeCloseTo(13.5);
    expect(to.y).toBeCloseTo(10.5);
  });

  it('stops short of a wall, and slides along one it is pushed into', () => {
    // A wall two tiles to the east: the walk ends in front of it.
    const walls: [number, number][] = Array.from({ length: 20 }, (_, y) => [12, y]);
    const near = padMoveTarget(level(20, 20, walls), { x: 10.5, y: 10.5 }, { x: 1, y: 0 })!;
    expect(near.x).toBeLessThan(12);
    expect(near.x).toBeGreaterThan(11);
    // Right up against it, pushed at a slant into it: along the wall, not nowhere.
    const d = { x: Math.cos(0.3), y: Math.sin(0.3) };
    const slide = padMoveTarget(level(20, 20, walls), { x: 11.8, y: 10.5 }, d)!;
    expect(slide.x).toBeLessThan(12);
    expect(slide.y).toBeGreaterThan(11.5);
    // Head on into a corner there is nowhere to go.
    const box: [number, number][] = [[11, 9], [11, 10], [11, 11], [10, 11], [9, 11], [10, 9], [9, 10]];
    expect(padMoveTarget(level(20, 20, box), { x: 10.8, y: 10.8 }, { x: S, y: S })).toBeNull();
  });
});

describe('A and the right stick', () => {
  it('reaches for items first, then objects, people and the rest, and ways out last', () => {
    const exit = { target: { kind: 'exit' as const, index: 0 }, d: 0.2 };
    const npc = { target: { kind: 'npc' as const, id: 4 }, d: 1.5 };
    const chest = { target: { kind: 'object' as const, id: 7 }, d: 2 };
    const far = { target: { kind: 'item' as const, id: 2 }, d: 2.3 };
    const near = { target: { kind: 'item' as const, id: 3 }, d: 1.1 };
    const stash = { target: { kind: 'stash' as const }, d: 0.5 };
    expect(padPick([exit, npc, chest, far, near, stash])).toEqual({ kind: 'item', id: 3 });
    expect(padPick([exit, npc, chest, stash])).toEqual({ kind: 'object', id: 7 });
    expect(padPick([exit, npc, stash])).toEqual({ kind: 'npc', id: 4 });
    expect(padPick([exit, stash])).toEqual({ kind: 'stash' });
    expect(padPick([exit])).toEqual(exit.target);
    expect(padPick([])).toBeNull();
  });

  it('aims nearer barely pushed and further pushed all the way, the way it points on screen', () => {
    const full = aimOffset(readStick(1, 0)!);
    expect(Math.hypot(full.x, full.y)).toBeCloseTo(AIM_FAR);
    expect(full.x).toBeGreaterThan(0);
    expect(full.y).toBeCloseTo(-full.x);
    const light = aimOffset(readStick(0, 0.21)!);
    expect(Math.hypot(light.x, light.y)).toBeCloseTo(AIM_NEAR, 0);
    expect(light.x).toBeCloseTo(light.y);
  });
});
