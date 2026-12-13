import { describe, expect, it } from 'vitest';
import { nextBox, type Box } from '../src/ui/padnav';

/** A grid of 40-pixel cells, `cols` wide, with a few missing like an inventory's empty cells. */
function cells(cols: number, rows: number, gaps: [number, number][] = []): Box[] {
  const out: Box[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!gaps.some(([gx, gy]) => gx === x && gy === y)) out.push({ x: x * 40, y: y * 40, w: 40, h: 40 });
  return out;
}
const at = (boxes: Box[], x: number, y: number) => boxes.findIndex((b) => b.x === x * 40 && b.y === y * 40);

describe('panel focus with the D-pad', () => {
  it('steps along rows and columns', () => {
    const g = cells(4, 3);
    const from = g[at(g, 1, 1)];
    expect(nextBox(from, g, 'right')).toBe(at(g, 2, 1));
    expect(nextBox(from, g, 'left')).toBe(at(g, 0, 1));
    expect(nextBox(from, g, 'up')).toBe(at(g, 1, 0));
    expect(nextBox(from, g, 'down')).toBe(at(g, 1, 2));
  });

  it('skips empty cells but keeps to the row', () => {
    const g = cells(5, 2, [[1, 0], [2, 0]]);
    expect(nextBox(g[at(g, 0, 0)], g, 'right')).toBe(at(g, 3, 0));
  });

  it('goes nowhere past the edge', () => {
    const g = cells(3, 3);
    expect(nextBox(g[at(g, 2, 1)], g, 'right')).toBe(-1);
    expect(nextBox(g[at(g, 1, 0)], g, 'up')).toBe(-1);
  });

  it('reaches a big tile from any cell beside it, and a button below a grid', () => {
    // A two-by-three item at the left of a row of small ones, and a wide button under everything.
    const big: Box = { x: 0, y: 0, w: 80, h: 120 };
    const small: Box[] = [0, 1, 2].map((r) => ({ x: 80, y: r * 40, w: 40, h: 40 }));
    const button: Box = { x: 0, y: 140, w: 200, h: 30 };
    const all = [big, ...small, button];
    expect(nextBox(small[2], all, 'left')).toBe(0);
    // From a tall tile, the cell level with its middle.
    expect(nextBox(big, all, 'right')).toBe(2);
    expect(nextBox(big, all, 'down')).toBe(4);
    expect(nextBox(small[2], all, 'down')).toBe(4);
  });

  it('prefers what is straight ahead to what is nearer but off to the side', () => {
    const from: Box = { x: 0, y: 0, w: 40, h: 40 };
    const diagonal: Box = { x: 45, y: 45, w: 40, h: 40 };
    const ahead: Box = { x: 140, y: 0, w: 40, h: 40 };
    expect(nextBox(from, [diagonal, ahead], 'right')).toBe(1);
    // With nothing straight ahead, the diagonal will do.
    expect(nextBox(from, [diagonal], 'right')).toBe(0);
  });
});
