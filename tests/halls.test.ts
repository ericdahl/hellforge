import { describe, expect, it } from 'vitest';
import { AREAS } from '../src/game/areas';
import { depthDef } from '../src/game/depths';
import { ARENA_SIZE, generateLevel } from '../src/game/map';
import { Rng } from '../src/game/rng';
import { hallStyle, paintHall } from '../src/render/ground';

// Each boss hall's floor is painted to suit its boss (src/render/ground.ts). These check that every hall in the game
// has a painting, that the acts' first halls look nothing alike, and that the painting is the same on every visit
// and stays on the hall.

const HALLS = AREAS.filter((a) => a.spec.bossLair && !a.spec.den);

/** A stand-in canvas context that writes down what is drawn, and where. */
function recorder() {
  const calls: string[] = [];
  const points: [number, number][] = [];
  const gradient = { addColorStop: () => {} };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(t, k: string) {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => gradient;
      return (...a: number[]) => {
        calls.push(`${k}(${a.map((n) => (typeof n === 'number' ? n.toFixed(2) : String(n))).join(',')})`);
        if (k === 'moveTo' || k === 'lineTo') points.push([a[0], a[1]]);
        if (k === 'quadraticCurveTo') points.push([a[2], a[3]]);
      };
    },
    set(t, k: string, v) {
      t[k] = v;
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, points };
}

describe('boss hall floors', () => {
  it('every hall in the game, and on the Underforge, has a painting', () => {
    for (const a of HALLS) expect(hallStyle(a.spec.theme), a.id).not.toBeNull();
    for (let d = 1; d <= 60; d++) {
      const def = depthDef(d, new Rng(d * 977));
      if (def.spec.bossLair && !def.spec.den) expect(hallStyle(def.spec.theme), def.id).not.toBeNull();
    }
  });

  it('the first hall of each act is painted its own way', () => {
    const first = [1, 2, 3].map((act) => HALLS.find((a) => (a.act ?? 1) === act)!);
    expect(first.map((a) => a.id)).toEqual(['sunken_chapel', 'whisper_cistern', 'drowned_mines']);
    expect(new Set(first.map((a) => hallStyle(a.spec.theme))).size).toBe(3);
  });

  it('all five paintings are used by some hall', () => {
    expect(new Set(HALLS.map((a) => hallStyle(a.spec.theme)))).toEqual(new Set(['webs', 'flagstones', 'cracks', 'sand', 'frost']));
  });

  for (const a of HALLS) {
    it(`${a.id}: the same every visit, and on the hall`, () => {
      const level = generateLevel(a.spec, new Rng(4242));
      const one = recorder();
      paintHall(one.ctx, level, level.theme);
      const two = recorder();
      paintHall(two.ctx, generateLevel(a.spec, new Rng(4242)), level.theme);
      expect(one.calls.length).toBeGreaterThan(10);
      expect(two.calls).toEqual(one.calls);
      // The canvas covers the hall's square: (w + h) half-tiles across and half as tall, at twice size.
      const W = ARENA_SIZE * 2 * 64;
      const H = ARENA_SIZE * 2 * 32;
      for (const [x, y] of one.points) {
        expect(x).toBeGreaterThanOrEqual(-1);
        expect(x).toBeLessThanOrEqual(W + 1);
        expect(y).toBeGreaterThanOrEqual(-1);
        expect(y).toBeLessThanOrEqual(H + 1);
      }
    });
  }
});
