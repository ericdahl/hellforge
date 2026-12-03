import { describe, expect, it } from 'vitest';
import { FLOOR, GATE, WALL, idx, isWalkable, type Level } from '../src/game/map';
import { FlowField, findPath, lineOfSight } from '../src/game/path';
import type { World } from '../src/game/world';
import { makeWorld, run } from './helpers';

function grid(rows: string[]): Level {
  const h = rows.length;
  const w = rows[0].length;
  const tiles = new Uint8Array(w * h);
  rows.forEach((r, y) => [...r].forEach((c, x) => (tiles[y * w + x] = c === '#' ? WALL : FLOOR)));
  return { w, h, tiles, slow: new Set(), theme: 'crypt', start: { x: 1, y: 1 }, exits: [], waypoint: null, spawns: [], props: [], objects: [], rooms: [], spots: {} };
}

const MAZE = grid([
  '#########',
  '#...#...#',
  '#.#.#.#.#',
  '#.#...#.#',
  '#.#####.#',
  '#.......#',
  '#########',
]);

describe('pathfinding', () => {
  it('finds a path around walls', () => {
    const path = findPath(MAZE, { x: 1.5, y: 1.5 }, { x: 7.5, y: 1.5 });
    expect(path.length).toBeGreaterThan(5);
    const last = path[path.length - 1];
    expect(Math.floor(last.x)).toBe(7);
    expect(Math.floor(last.y)).toBe(1);
    for (const p of path) expect(MAZE.tiles[Math.floor(p.y) * MAZE.w + Math.floor(p.x)]).toBe(FLOOR);
  });

  it('never cuts wall corners diagonally', () => {
    const path = findPath(MAZE, { x: 1.5, y: 1.5 }, { x: 3.5, y: 3.5 });
    let prev = { x: 1.5, y: 1.5 };
    for (const p of path) {
      const dx = Math.sign(p.x - prev.x);
      const dy = Math.sign(p.y - prev.y);
      if (dx && dy) {
        expect(MAZE.tiles[Math.floor(prev.y) * MAZE.w + Math.floor(prev.x + dx)]).toBe(FLOOR);
        expect(MAZE.tiles[Math.floor(prev.y + dy) * MAZE.w + Math.floor(prev.x)]).toBe(FLOOR);
      }
      prev = p;
    }
  });

  it('heads to the closest reachable tile when the goal is a wall', () => {
    const path = findPath(MAZE, { x: 1.5, y: 1.5 }, { x: 4.5, y: 4.5 });
    expect(path.length).toBeGreaterThan(0);
  });

  it('line of sight is blocked by walls', () => {
    expect(lineOfSight(MAZE, { x: 1.5, y: 5.5 }, { x: 7.5, y: 5.5 })).toBe(true);
    expect(lineOfSight(MAZE, { x: 1.5, y: 1.5 }, { x: 7.5, y: 1.5 })).toBe(false);
  });

  it('flow field leads downhill to the root', () => {
    const f = new FlowField(MAZE, 40);
    f.update(7.5, 1.5);
    let pos = { x: 1.5, y: 1.5 };
    for (let i = 0; i < 40 && f.at(pos.x, pos.y) > 0; i++) pos = f.next(pos.x, pos.y)!;
    expect(Math.floor(pos.x)).toBe(7);
    expect(Math.floor(pos.y)).toBe(1);
  });
});

/** True when a body of radius r at (x, y) stands only on floor, as moveEntity judges it. */
function fits(w: World, e: { x: number; y: number }, r: number) {
  const l = w.area.level;
  return isWalkable(l, e.x - r, e.y - r) && isWalkable(l, e.x + r, e.y - r) && isWalkable(l, e.x - r, e.y + r) && isWalkable(l, e.x + r, e.y + r);
}

/** Stamps a small map ('#' wall, '+' veil, '.' floor) into the middle of the current level, emptied of everything else. */
function stamp(w: World, rows: string[]) {
  const l = w.area.level;
  const ox = Math.floor(l.w / 2) - 4;
  const oy = Math.floor(l.h / 2) - 4;
  rows.forEach((r, y) => [...r].forEach((c, x) => (l.tiles[idx(l, ox + x, oy + y)] = c === '#' ? WALL : c === '+' ? GATE : FLOOR)));
  l.exits = [];
  w.area.monsters = [];
  w.area.npcs = [];
  w.area.objects = [];
  w.area.flow.invalidate();
  return { x: ox, y: oy };
}

const ROOM = [
  '#########',
  '#.......#',
  '#.......#',
  '#.......#',
  '#########',
];

describe('bodies overlapping a wall', () => {
  it('a hero a hair inside a wall still walks away from it', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const o = stamp(w, ROOM);
    const p = w.player;
    // Centre 0.1 inside the right-hand wall: the body overlaps it by 0.4 and every step from here overlaps too.
    p.x = o.x + 8.1;
    p.y = o.y + 2.5;
    w.cmdMoveTo(o.x + 2.5, o.y + 2.5);
    run(w, 1, () => (p.invuln = 99));
    expect(p.x).toBeLessThan(o.x + 7.5);
    expect(fits(w, p, 0.3)).toBe(true);
  });

  it('is pushed out within a frame, by the least that frees it', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const o = stamp(w, ROOM);
    const p = w.player;
    p.x = o.x + 7.8;
    p.y = o.y + 2.5;
    p.moveDir = { x: 0, y: 1 };
    w.step(1 / 30);
    expect(fits(w, p, 0.3)).toBe(true);
    expect(p.x).toBeGreaterThan(o.x + 7.5);
    expect(p.x).toBeLessThan(o.x + 7.71);
  });

  it('a monster knocked into a corner gets out and comes for the hero', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const o = stamp(w, ROOM);
    const p = w.player;
    p.x = o.x + 6.5;
    p.y = o.y + 2.5;
    const m = w.spawnMonster(w.area, 'ghoul', o.x + 1.2, o.y + 1.2, 'normal');
    // Its body is over both walls of the top-left corner, and it is still being driven into them.
    expect(fits(w, m, m.def.radius)).toBe(false);
    m.alert = true;
    m.knock = { x: -6, y: -6 };
    const start = Math.hypot(p.x - m.x, p.y - m.y);
    run(w, 1, () => (p.invuln = 99));
    expect(fits(w, m, m.def.radius)).toBe(true);
    expect(Math.floor(m.x)).toBeGreaterThanOrEqual(o.x + 1);
    expect(Math.floor(m.y)).toBeGreaterThanOrEqual(o.y + 1);
    expect(Math.hypot(p.x - m.x, p.y - m.y)).toBeLessThan(start - 0.5);
  });

  it('a body beside a veil is pushed back to its own side, not through', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const o = stamp(w, [
      '#####',
      '#...#',
      '#...#',
      '##+##',
      '#...#',
      '#...#',
      '#####',
    ]);
    const p = w.player;
    p.x = o.x + 2.5;
    p.y = o.y + 1.5;
    const m = w.spawnMonster(w.area, 'skeleton', o.x + 2.5, o.y + 4.2, 'normal');
    expect(fits(w, m, m.def.radius)).toBe(false);
    // Knocked hard at the veil from below.
    m.knock = { x: 0, y: -8 };
    w.step(1 / 30);
    expect(fits(w, m, m.def.radius)).toBe(true);
    expect(m.y).toBeGreaterThan(o.y + 4);
    run(w, 1, () => (p.invuln = 99));
    expect(m.y).toBeGreaterThan(o.y + 4);
    expect(fits(w, m, m.def.radius)).toBe(true);
  });

  it('a body wider than a tile cannot stand astride a pillar', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const o = stamp(w, [
      '#######',
      '#.....#',
      '#.....#',
      '#..#..#',
      '#.....#',
      '#.....#',
      '#######',
    ]);
    const p = w.player;
    p.x = o.x + 1.5;
    p.y = o.y + 1.5;
    // Its corners are all on floor, but the pillar is under its middle.
    const m = w.spawnMonster(w.area, 'glutton', o.x + 3.5, o.y + 3.8, 'normal');
    expect(m.def.radius).toBeGreaterThan(0.5);
    m.knock = { x: 0, y: 1 };
    w.step(1 / 30);
    const r = m.def.radius;
    const covers = m.x - r < o.x + 4 && m.x + r >= o.x + 3 && m.y - r < o.y + 4 && m.y + r >= o.y + 3;
    expect(covers).toBe(false);
  });
});
