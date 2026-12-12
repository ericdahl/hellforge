import { describe, expect, it } from 'vitest';
import { Camera } from '../src/render/camera';
import { Critters, MAX_CRITTERS, type CritterKind } from '../src/render/critters';
import type { World } from '../src/game/world';
import { makeWorld } from './helpers';

const DT = 1 / 30;

function enter(id: string, seed = 1) {
  const w = makeWorld('reaver', seed);
  w.enterArea(id, 'start');
  return w;
}

function tick(c: Critters, w: World, seconds: number, each?: () => void) {
  for (let t = 0; t < seconds; t += DT) {
    c.update(w, DT);
    each?.();
  }
}

const count = (c: Critters, kind: CritterKind) => c.list.filter((q) => q.kind === kind).length;

/** A canvas that counts the calls the perf budget counts, and accepts every other call and setting. */
function countingCanvas() {
  const counted = new Set(['fill', 'stroke', 'fillRect', 'clearRect', 'drawImage', 'createRadialGradient', 'createLinearGradient']);
  const calls = { n: 0 };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (o, k) => (typeof k === 'string' && k in o ? o[k] : () => counted.has(k as string) && calls.n++),
    set: (o, k, v) => ((o[k as string] = v), true),
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

describe('critters', () => {
  it('stands crows by bones and graves in the Cinder Fields, and they fly off for good when the hero comes near', () => {
    const w = enter('cinder_fields');
    const c = new Critters();
    tick(c, w, 1);
    const crows = c.list.filter((q) => q.kind === 'crow');
    expect(crows.length).toBeGreaterThanOrEqual(1);
    expect(crows.length).toBeLessThanOrEqual(4);
    for (const q of crows) {
      expect(q.state).toBe('idle');
      expect(['bones', 'grave']).toContain(q.prop!.kind);
      expect(Math.hypot(q.x - q.prop!.x - 0.5, q.y - q.prop!.y - 0.5)).toBeLessThan(1);
    }
    const crow = crows[0];
    w.player.x = crow.x + 1.5;
    w.player.y = crow.y;
    tick(c, w, DT);
    expect(crow.state).toBe('flee');
    tick(c, w, 1);
    expect(crow.z).toBeGreaterThan(20);
    tick(c, w, 1.5);
    expect(c.list).not.toContain(crow);
    // Walking away and back does not bring it back.
    w.player.x = w.area.level.start.x + 0.5;
    w.player.y = w.area.level.start.y + 0.5;
    tick(c, w, 5);
    expect(c.list.some((q) => q.prop === crow.prop)).toBe(false);
  });

  it('runs a rat across the floor within 15 seconds in the cave, the chapel and the catacombs', () => {
    for (const id of ['hollow_cave', 'sunken_chapel', 'catacombs1']) {
      const w = enter(id);
      const c = new Critters();
      let seen = false;
      tick(c, w, 15, () => {
        for (const q of c.list) {
          if (q.kind !== 'rat') continue;
          seen = true;
          expect(w.area.level.tiles[Math.floor(q.y) * w.area.level.w + Math.floor(q.x)]).toBe(1);
        }
      });
      expect(seen, id).toBe(true);
    }
  });

  it('keeps eight to twelve fireflies round the hero in Gloomwood, and none in the fields', () => {
    const w = enter('gloomwood');
    const c = new Critters();
    tick(c, w, 20);
    expect(count(c, 'firefly')).toBeGreaterThanOrEqual(7);
    expect(count(c, 'firefly')).toBeLessThanOrEqual(12);
    for (const q of c.list) expect(Math.hypot(q.x - w.player.x, q.y - w.player.y)).toBeLessThan(13);
    const f = enter('cinder_fields');
    const d = new Critters();
    tick(d, f, 5);
    expect(count(d, 'firefly')).toBe(0);
    expect(count(d, 'rat')).toBe(0);
  });

  it('circles two moths round each flame near the hero', () => {
    const w = enter('town');
    const c = new Critters();
    tick(c, w, 2);
    const moths = c.list.filter((q) => q.kind === 'moth');
    expect(moths.length).toBeGreaterThanOrEqual(2);
    for (const q of moths) {
      expect(['torch', 'campfire', 'brazier', 'hearth']).toContain(q.prop!.kind);
      expect(Math.hypot(q.x - q.prop!.x - 0.5, q.y - q.prop!.y - 0.5)).toBeLessThan(0.5);
      expect(moths.filter((m) => m.prop === q.prop).length).toBe(2);
    }
  });

  it('never has more than fourteen alive, and none in a boss hall while the fight is on', () => {
    for (const id of ['town', 'cinder_fields', 'gloomwood', 'catacombs1', 'sunken_chapel']) {
      const w = enter(id, 7);
      const c = new Critters();
      tick(c, w, 20, () => expect(c.count).toBeLessThanOrEqual(MAX_CRITTERS));
    }
    const w = enter('sunken_chapel');
    const c = new Critters();
    tick(c, w, 6);
    w.area.arena!.engaged = true;
    tick(c, w, 6, () => expect(c.count).toBe(0));
  });

  it('only reads the world', () => {
    const w = enter('cinder_fields');
    const before = JSON.stringify({ p: w.player, m: w.area.monsters, props: w.area.level.props, objects: w.area.level.objects, rng: (w as any).rng });
    const c = new Critters();
    const cam = new Camera();
    cam.snap(w.player.x, w.player.y);
    const { ctx } = countingCanvas();
    tick(c, w, 5, () => c.draw(ctx, cam, w));
    expect(JSON.stringify({ p: w.player, m: w.area.monsters, props: w.area.level.props, objects: w.area.level.objects, rng: (w as any).rng })).toBe(before);
  });

  it('draws each creature in at most six canvas calls', () => {
    for (const id of ['town', 'cinder_fields', 'gloomwood', 'hollow_cave']) {
      const w = enter(id);
      const c = new Critters();
      const cam = new Camera();
      cam.resize(1280, 800);
      tick(c, w, 3);
      // A rat is only out for a second at a time.
      for (let t = 0; t < 15 && !c.count; t += DT) c.update(w, DT);
      // Everything on screen and in the light, and a crow in the air.
      for (const q of c.list) (q.x = w.player.x + (q.x - w.player.x) * 0.2), (q.y = w.player.y + (q.y - w.player.y) * 0.2);
      const crow = c.list.find((q) => q.kind === 'crow');
      if (crow) Object.assign(crow, { state: 'flee', t: 0.5, life: 2, z: 30 });
      cam.snap(w.player.x, w.player.y);
      const { ctx, calls } = countingCanvas();
      c.draw(ctx, cam, w);
      expect(c.count, id).toBeGreaterThan(0);
      expect(calls.n / c.count, id).toBeLessThanOrEqual(6);
    }
  });
});
