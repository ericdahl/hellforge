import { arenaCut, FLOOR, GATE, type Level, type Point, type Prop, type ThemeId } from '../game/map';
import { hashSeed, Rng, tileHash } from '../game/rng';
import type { AreaState } from '../game/world';
import { TILE_H, TILE_W, type Camera } from './camera';
import { floorTile } from './sprites';

/** Extra floor kept drawn around the screen, in CSS pixels, so the camera can move a while before more is needed. */
const PAD = 160;

/**
 * The floor, drawn once into a canvas a little larger than the screen and stamped each frame as one image.
 *
 * Drawing it tile by tile cost several hundred images a frame (about 540 in a town on a phone in landscape), and on a
 * phone that was most of each frame: far more than the game's own drawing. When the camera moves, the picture is
 * shifted and only the strip it uncovers is drawn; tiles explored since the last frame are added as they appear.
 */
export class Ground {
  private canvas = document.createElement('canvas');
  private ctx = this.canvas.getContext('2d')!;
  /** The canvas the picture is shifted through, swapped with `canvas` on each shift. */
  private spare = document.createElement('canvas');
  /** What the picture was drawn for; any change means drawing it again from scratch. */
  private key: { level: Level | null; theme: string; zoom: number; dpr: number; w: number; h: number } = { level: null, theme: '', zoom: 0, dpr: 0, w: 0, h: 0 };
  /** Where the world origin sits in the picture, in CSS pixels. */
  private ox = 0;
  private oy = 0;
  /** Tiles in the picture, by tile index. */
  private painted = new Uint8Array(0);
  private exploredRev = -1;

  /** Stamps the floor of `a` under the camera onto `ctx` (whose transform maps CSS pixels to the canvas). */
  draw(ctx: CanvasRenderingContext2D, cam: Camera, a: AreaState, props: Map<number, Prop>, outdoor: boolean, dpr: number) {
    // `outdoor`: every tile has floor under it (fields, forests, caves), not only floor tiles.
    const l = a.level;
    const z = cam.zoom;
    const W = cam.w + PAD * 2;
    const H = cam.h + PAD * 2;
    // Where the world origin is on screen now, rounded to a device pixel so the picture is stamped without resampling.
    const s0 = cam.toScreen(0, 0);
    const k = this.key;
    if (k.level !== l || k.theme !== l.theme || k.zoom !== z || k.dpr !== dpr || k.w !== W || k.h !== H) {
      this.key = { level: l, theme: l.theme, zoom: z, dpr, w: W, h: H };
      for (const c of [this.canvas, this.spare]) {
        c.width = Math.ceil(W * dpr);
        c.height = Math.ceil(H * dpr);
      }
      this.painted = new Uint8Array(l.w * l.h);
      this.exploredRev = a.exploredRev;
      this.center(s0, dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.clearRect(0, 0, W, H);
      this.paint(cam, a, props, outdoor, null);
    }
    // Newly explored tiles go in before any shift below, which counts on the picture holding every explored
    // tile it covers.
    if (a.exploredRev !== this.exploredRev) {
      this.exploredRev = a.exploredRev;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.paint(cam, a, props, outdoor, null, true);
    }
    let x = Math.round((s0.x - this.ox) * dpr) / dpr;
    let y = Math.round((s0.y - this.oy) * dpr) / dpr;
    if (x > 0 || y > 0 || x + W < cam.w || y + H < cam.h) {
      // The screen has reached an edge of the picture: re-centre it, keeping what's already drawn.
      const old = { x: this.ox, y: this.oy };
      this.center(s0, dpr);
      const dx = this.ox - old.x;
      const dy = this.oy - old.y;
      [this.canvas, this.spare] = [this.spare, this.canvas];
      this.ctx = this.canvas.getContext('2d')!;
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.ctx.drawImage(this.spare, Math.round(dx * dpr), Math.round(dy * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Only where nothing was copied: tiles cut off at the old edge are completed without being drawn twice.
      const kept = { x0: Math.max(0, dx), y0: Math.max(0, dy), x1: Math.min(W, dx + W), y1: Math.min(H, dy + H) };
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.rect(0, 0, W, H);
      if (kept.x1 > kept.x0 && kept.y1 > kept.y0) this.ctx.rect(kept.x0, kept.y0, kept.x1 - kept.x0, kept.y1 - kept.y0);
      this.ctx.clip('evenodd');
      this.paint(cam, a, props, outdoor, kept);
      this.ctx.restore();
      x = Math.round((s0.x - this.ox) * dpr) / dpr;
      y = Math.round((s0.y - this.oy) * dpr) / dpr;
    }
    ctx.drawImage(this.canvas, x, y, W, H);
  }

  /** Puts the world origin where the screen is now, `PAD` in from the picture's top left. */
  private center(s0: { x: number; y: number }, dpr: number) {
    this.ox = Math.round((s0.x + PAD) * dpr) / dpr;
    this.oy = Math.round((s0.y + PAD) * dpr) / dpr;
  }

  /**
   * Draws the floor tiles that fall in the picture. With `kept`, it skips tiles wholly inside that rectangle (already
   * there); with `onlyNew`, it draws only tiles explored since they were last drawn.
   */
  private paint(cam: Camera, a: AreaState, props: Map<number, Prop>, outdoor: boolean, kept: { x0: number; y0: number; x1: number; y1: number } | null, onlyNew = false) {
    const l = a.level;
    const z = cam.zoom;
    const { w: W, h: H } = this.key;
    const hw = (TILE_W / 2) * z;
    const hh = (TILE_H / 2) * z;
    // The picture's corners in world tiles, to bound the loop.
    const corners = [
      [0, 0],
      [W, 0],
      [0, H],
      [W, H],
    ].map(([px, py]) => {
      const u = (px - this.ox) / hw;
      const v = (py - this.oy) / hh;
      return [(u + v) / 2, (v - u) / 2];
    });
    const x0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[0]))) - 1);
    const x1 = Math.min(l.w - 1, Math.ceil(Math.max(...corners.map((c) => c[0]))) + 1);
    const y0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[1]))) - 1);
    const y1 = Math.min(l.h - 1, Math.ceil(Math.max(...corners.map((c) => c[1]))) + 1);
    const town = !!a.def.town;
    const ctx = this.ctx;
    const hall = hallTiles(l);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const i = y * l.w + x;
        if (onlyNew && this.painted[i]) continue;
        if (!a.explored[i] && !town) continue;
        const t = l.tiles[i];
        const pr = props.get(i);
        // A veiled doorway is floor with something hanging over it.
        if (t !== FLOOR && t !== GATE && !(pr && BLOCKING.has(pr.kind)) && !outdoor) continue;
        // The tile's box: TILE_W wide, TILE_H tall, hanging from its top corner.
        const sx = (x - y) * hw + this.ox;
        const sy = (x + y) * hh + this.oy;
        if (sx + hw < 0 || sx - hw > W || sy + 2 * hh < 0 || sy > H) continue;
        this.painted[i] = 1;
        if (kept && sx - hw >= kept.x0 && sx + hw <= kept.x1 && sy >= kept.y0 && sy + 2 * hh <= kept.y1) continue;
        ctx.drawImage(hall?.get(i) ?? floorTile(l.theme, Math.floor(tileHash(x, y) * 4)), sx - hw, sy, hw * 2, hh * 2);
      }
  }
}

/** Props that stand on a wall tile and block it, with floor drawn under them. */
export const BLOCKING = new Set(['pillar', 'tent', 'campfire', 'well', 'hearth', 'ruin', 'forge']);

// ---------------------------------------------------------------- boss halls

/** How a boss hall's floor is painted, so whose room it is shows from the door. */
export type HallStyle = 'webs' | 'flagstones' | 'cracks' | 'sand' | 'frost';

/** The painting for a hall in a level of `theme`, or null for themes that never have one. */
export function hallStyle(theme: ThemeId): HallStyle | null {
  switch (theme) {
    // Caves, and the Embalmer's tomb under Imhara, shut for so long that something has spun across it.
    case 'cave':
    case 'ruins':
      return 'webs';
    case 'chapel':
    case 'crypt':
      return 'flagstones';
    // The Hellforge, and the forges of the Ember Road, with a little heat still showing through the floor.
    case 'hell':
    case 'foundry':
    case 'furnace':
    case 'heart':
      return 'cracks';
    case 'cistern':
    case 'vault':
    case 'desert':
    case 'glass':
    case 'mesa':
    case 'oasis':
      return 'sand';
    case 'icemine':
    case 'snow':
    case 'snowtown':
      return 'frost';
    default:
      return null;
  }
}

/** Resolution the hall is painted at, the same as the floor tiles (`floorTile`), so its tiles stamp the same way. */
const HALL_RES = 2;
const TAU = Math.PI * 2;

/** The floor tiles of the last level's boss hall, by tile index: each its plain tile with its share of the painting. */
let hallCache: { level: Level; theme: ThemeId; tiles: Map<number, HTMLCanvasElement> | null } | null = null;

/**
 * The hall's floor tiles, made once per level. They take the place of plain floor tiles in the picture, so painting
 * the hall adds no image to any frame, and a tile looks the same whichever order the floor around it is drawn in.
 */
function hallTiles(l: Level): Map<number, HTMLCanvasElement> | null {
  if (hallCache?.level === l && hallCache.theme === l.theme) return hallCache.tiles;
  hallCache = { level: l, theme: l.theme, tiles: null };
  const ar = l.arena;
  if (!ar || !hallStyle(l.theme)) return null;
  const r = ar.rect;
  const hw = (TILE_W / 2) * HALL_RES;
  const hh = (TILE_H / 2) * HALL_RES;
  // The whole hall painted at once, then cut into tiles.
  const big = document.createElement('canvas');
  big.width = (r.w + r.h) * hw;
  big.height = (r.w + r.h) * hh;
  paintHall(big.getContext('2d')!, l, l.theme);
  const tiles = new Map<number, HTMLCanvasElement>();
  for (let y = r.y; y < r.y + r.h; y++)
    for (let x = r.x; x < r.x + r.w; x++) {
      if (arenaCut(r, x, y)) continue;
      const c = document.createElement('canvas');
      c.width = TILE_W * HALL_RES;
      c.height = TILE_H * HALL_RES;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(floorTile(l.theme, Math.floor(tileHash(x, y) * 4)), 0, 0);
      ctx.beginPath();
      ctx.moveTo(hw, 0);
      ctx.lineTo(hw * 2, hh);
      ctx.lineTo(hw, hh * 2);
      ctx.lineTo(0, hh);
      ctx.closePath();
      ctx.clip();
      const u = x - r.x;
      const v = y - r.y;
      ctx.drawImage(big, -((u - v + r.h) * hw - hw), -(u + v) * hh);
      tiles.set(y * l.w + x, c);
    }
  big.width = big.height = 0;
  hallCache.tiles = tiles;
  return tiles;
}

/** Where things are in a hall being painted. Positions are in tiles from the hall's top corner. */
interface Hall {
  /** The hall's centre. */
  c: Point;
  /** A point in the hall, in pixels of the picture. */
  px(u: number, v: number): Point;
  /** The point `r` tiles from the centre at angle `a`, in pixels. */
  at(r: number, a: number): Point;
  /** How far a point is from the hall's walls, in tiles; less than 0 outside. */
  wall(u: number, v: number): number;
  /** How far the wall is from the centre at angle `a`. */
  reach(a: number): number;
  /** Pixels across, for a circle on the floor one tile in radius (it is half as tall). */
  k: number;
  /** The middle of the way in, just outside the hall, and the way out through it. */
  door: Point;
  out: Point;
  /** Where the pillars and braziers stand, kept clear of anything that would read as more of them. */
  props: Point[];
  rng: Rng;
}

/**
 * Paints the floor of the boss hall of `level` to suit its boss, onto a canvas covering just the hall's square (at
 * `HALL_RES`), with plain paths and seeded dice so it is the same on every visit.
 */
export function paintHall(ctx: CanvasRenderingContext2D, level: Level, theme: ThemeId) {
  const ar = level.arena;
  const style = hallStyle(theme);
  if (!ar || !style) return;
  const r = ar.rect;
  const hw = (TILE_W / 2) * HALL_RES;
  const hh = (TILE_H / 2) * HALL_RES;
  const half = r.w / 2;
  // The hall is eight-sided: its corners are cut off where |du| + |dv| passes this.
  const diag = r.w - 4;
  const c = { x: ar.center.x - r.x + 0.5, y: ar.center.y - r.y + 0.5 };
  const px = (u: number, v: number) => ({ x: (u - v + r.h) * hw, y: (u + v) * hh });
  const wall = (u: number, v: number) => {
    const du = Math.abs(u - c.x);
    const dv = Math.abs(v - c.y);
    return Math.min(half - du, half - dv, (diag - du - dv) / Math.SQRT2);
  };
  const reach = (a: number) => {
    let d = 0;
    while (d < half * 2 && wall(c.x + Math.cos(a) * (d + 0.05), c.y + Math.sin(a) * (d + 0.05)) > 0) d += 0.05;
    return d;
  };
  const d0 = ar.doors[0];
  const door = d0
    ? { x: d0.tiles.reduce((n, t) => n + t.x, 0) / d0.tiles.length - r.x + 0.5, y: d0.tiles.reduce((n, t) => n + t.y, 0) / d0.tiles.length - r.y + 0.5 }
    : { x: c.x, y: r.h + 0.5 };
  const props: Point[] = [];
  for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3], [-5, -5], [5, -5], [-5, 5], [5, 5]]) props.push({ x: c.x + dx, y: c.y + dy });
  const h: Hall = {
    c,
    px,
    at: (rad, a) => px(c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad),
    wall,
    reach,
    k: Math.SQRT2 * hw,
    door,
    out: d0?.out ?? { x: 0, y: 1 },
    props,
    rng: new Rng(hashSeed('hall', theme, r.x, r.y, level.w, level.h)),
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (style === 'webs') paintWebs(ctx, h);
  else if (style === 'flagstones') paintFlagstones(ctx, h, theme);
  else if (style === 'cracks') paintCracks(ctx, h, theme);
  else if (style === 'sand') paintSand(ctx, h);
  else paintFrost(ctx, h);
}

const near = (p: Point, q: Point, d: number) => Math.hypot(p.x - q.x, p.y - q.y) < d;

/** A jagged line wandering from (u, v) at angle `a`, in tiles, as long as it stays `margin` inside the walls. */
function wander(h: Hall, u: number, v: number, a: number, steps: number, step: [number, number], turn: number, margin = 0.3): Point[] {
  const pts = [{ x: u, y: v }];
  for (let i = 0; i < steps; i++) {
    a += h.rng.range(-turn, turn);
    const s = h.rng.range(step[0], step[1]);
    const n = { x: u + Math.cos(a) * s, y: v + Math.sin(a) * s };
    if (h.wall(n.x, n.y) < margin) break;
    pts.push(n);
    u = n.x;
    v = n.y;
  }
  return pts;
}

function tracePath(ctx: CanvasRenderingContext2D, h: Hall, pts: Point[], dy = 0) {
  pts.forEach((p, i) => {
    const q = h.px(p.x, p.y);
    if (i) ctx.lineTo(q.x, q.y + dy);
    else ctx.moveTo(q.x, q.y + dy);
  });
}

/** A web spun from the middle of the hall to its walls, and egg sacs bunched along them. */
function paintWebs(ctx: CanvasRenderingContext2D, h: Hall) {
  const { rng } = h;
  const n = 14;
  const strands = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU + rng.range(-0.16, 0.16);
    return { a, len: h.reach(a) - 0.1 };
  });
  ctx.strokeStyle = 'rgba(232,226,208,0.36)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (const s of strands) {
    const pts: Point[] = [];
    for (let k = 0; k <= 6; k++) {
      const rad = 0.4 + ((s.len - 0.4) * k) / 6;
      const a = s.a + (k && k < 6 ? rng.range(-0.02, 0.02) : 0);
      pts.push({ x: h.c.x + Math.cos(a) * rad, y: h.c.y + Math.sin(a) * rad });
    }
    tracePath(ctx, h, pts);
  }
  ctx.stroke();
  // The spiral, as rings sagging between the strands, more of it torn the further out it is.
  const rings = [0.8, 1.4, 2.1, 2.9, 3.8, 4.8, 5.9, 7.0];
  rings.forEach((rad, ri) => {
    ctx.strokeStyle = `rgba(232,226,208,${0.34 - ri * 0.025})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const s = strands[i];
      const t = strands[(i + 1) % n];
      if (rad > s.len - 0.2 || rad > t.len - 0.2) continue;
      if (ri > 2 && rng.chance(0.08 * ri)) continue;
      const span = (t.a - s.a + TAU) % TAU;
      const p0 = h.at(rad, s.a);
      const p1 = h.at(rad, t.a);
      const m = h.at(rad * 0.84, s.a + span / 2);
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(m.x, m.y, p1.x, p1.y);
    }
    ctx.stroke();
  });
  // Egg sacs, in clutches against the walls, each tied to the wall by a few threads.
  const sacs: { p: Point; rad: number }[] = [];
  const clutches: Point[] = [];
  for (let tries = 0; tries < 80 && clutches.length < 9; tries++) {
    const a = rng.range(0, TAU);
    const back = rng.range(0.55, 0.9);
    const p = { x: h.c.x + Math.cos(a) * (h.reach(a) - back), y: h.c.y + Math.sin(a) * (h.reach(a) - back) };
    if (near(p, h.door, 3) || h.props.some((q) => near(p, { x: q.x + 0.5, y: q.y + 0.5 }, 1.5))) continue;
    if (clutches.some((q) => near(q, p, 2.4))) continue;
    clutches.push(p);
    for (let k = rng.int(2, 4); k > 0; k--) {
      const q = { x: p.x + rng.range(-0.45, 0.45), y: p.y + rng.range(-0.45, 0.45) };
      if (h.wall(q.x, q.y) > 0.3) sacs.push({ p: q, rad: rng.range(0.13, 0.22) });
    }
  }
  ctx.strokeStyle = 'rgba(232,226,208,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const s of sacs) {
    const a = Math.atan2(s.p.y - h.c.y, s.p.x - h.c.x);
    for (const da of [-0.5, 0.4]) {
      const q = h.px(s.p.x, s.p.y);
      const e = h.px(s.p.x + Math.cos(a + da) * 0.7, s.p.y + Math.sin(a + da) * 0.7);
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(e.x, e.y);
    }
  }
  ctx.stroke();
  // Each sac a pale, silky oval laid flat, wound round with thread.
  for (const s of sacs) {
    const q = h.px(s.p.x, s.p.y);
    const rx = s.rad * h.k;
    const g = ctx.createRadialGradient(q.x - rx * 0.3, q.y - rx * 0.2, rx * 0.1, q.x, q.y, rx);
    g.addColorStop(0, 'rgba(244,240,226,0.7)');
    g.addColorStop(1, 'rgba(200,192,170,0.4)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(q.x, q.y, rx, rx * 0.5, 0, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(120,110,90,0.45)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (const s of sacs) {
    const q = h.px(s.p.x, s.p.y);
    const rx = s.rad * h.k;
    for (const f of [-0.45, 0, 0.45]) {
      ctx.moveTo(q.x + rx * f - rx * 0.2, q.y - rx * 0.42);
      ctx.quadraticCurveTo(q.x + rx * f + rx * 0.15, q.y, q.x + rx * f - rx * 0.05, q.y + rx * 0.45);
    }
  }
  ctx.stroke();
}

/** The points of a band `d` tiles to the left of a line through `pts`, which turns only at right angles. */
function offsetLine(pts: Point[], d: number): Point[] {
  const n = (i: number) => {
    const dx = pts[i + 1].x - pts[i].x;
    const dy = pts[i + 1].y - pts[i].y;
    const l = Math.hypot(dx, dy) || 1;
    return { x: -dy / l, y: dx / l };
  };
  return pts.map((p, i) => {
    const a = i > 0 ? n(i - 1) : n(0);
    const b = i < pts.length - 1 ? n(i) : a;
    const k = i > 0 && i < pts.length - 1 ? 1 : 0.5;
    return { x: p.x + (a.x + b.x) * d * k, y: p.y + (a.y + b.y) * d * k };
  });
}

/** Cracked flagstones, and a worn carpet laid from the door to the middle. */
function paintFlagstones(ctx: CanvasRenderingContext2D, h: Hall, theme: ThemeId) {
  const { rng } = h;
  const size = Math.round(h.c.x * 2);
  // Stones laid at different times: some darker, a few paler.
  for (const [fill, p] of [['rgba(0,0,0,0.16)', 0.3], ['rgba(255,250,240,0.05)', 0.18]] as const) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let v = 0; v < size; v++)
      for (let u = 0; u < size; u++) {
        if (h.wall(u + 0.5, v + 0.5) < 0.5 || !rng.chance(p)) continue;
        tracePath(ctx, h, [{ x: u, y: v }, { x: u + 1, y: v }, { x: u + 1, y: v + 1 }, { x: u, y: v + 1 }]);
        ctx.closePath();
      }
    ctx.fill();
  }
  // Cracks across the stones, catching a little light on one lip.
  const cracks: Point[][] = [];
  for (let i = 0; i < 22; i++) {
    const u = rng.range(1, size - 1);
    const v = rng.range(1, size - 1);
    if (h.wall(u, v) < 0.6) continue;
    const a = rng.range(0, TAU);
    cracks.push(wander(h, u, v, a, rng.int(3, 6), [0.25, 0.5], 0.7));
    if (rng.chance(0.4)) cracks.push(wander(h, u, v, a + Math.PI + rng.range(-0.5, 0.5), rng.int(2, 3), [0.2, 0.4], 0.7));
  }
  for (const [style, w, dy] of [['rgba(255,250,240,0.08)', 1.2, 1.4], ['rgba(10,8,10,0.65)', 1.6, 0]] as const) {
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (const c of cracks) tracePath(ctx, h, c, dy);
    ctx.stroke();
  }
  // The carpet: from the doorway along the way in, turning once if the door is not in line with the middle.
  const door = h.door;
  const along = h.out.x !== 0;
  const edge = along ? { x: h.out.x > 0 ? size : 0, y: door.y } : { x: door.x, y: h.out.y > 0 ? size : 0 };
  const turn = along ? { x: h.c.x, y: door.y } : { x: door.x, y: h.c.y };
  const line = near(turn, h.c, 0.05) ? [edge, h.c] : [edge, turn, h.c];
  const wd = 0.85;
  const band = (d: number) => [...offsetLine(line, d), ...offsetLine(line, -d).reverse()];
  const red = theme === 'crypt' ? [70, 26, 44] : [104, 26, 30];
  ctx.fillStyle = `rgba(${red.join(',')},0.62)`;
  ctx.beginPath();
  tracePath(ctx, h, band(wd));
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Worn thin where feet have gone, and faded in patches.
  ctx.fillStyle = 'rgba(70,64,66,0.32)';
  ctx.beginPath();
  for (let i = 0; i < 26; i++) {
    const t = rng.next();
    const seg = line.length === 2 || t < 0.5 ? 0 : 1;
    const f = line.length === 2 ? t : (t * 2) % 1;
    const a = line[seg];
    const b = line[seg + 1];
    const p = h.px(a.x + (b.x - a.x) * f + rng.range(-0.6, 0.6), a.y + (b.y - a.y) * f + rng.range(-0.6, 0.6));
    const rad = rng.range(0.15, 0.45) * h.k;
    ctx.moveTo(p.x + rad, p.y);
    ctx.ellipse(p.x, p.y, rad, rad / 2, 0, 0, TAU);
  }
  ctx.fill();
  ctx.restore();
  // A faded gold border down each side, and a fringe at the door.
  ctx.strokeStyle = 'rgba(190,150,80,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  tracePath(ctx, h, offsetLine(line, wd - 0.16));
  tracePath(ctx, h, offsetLine(line, -(wd - 0.16)));
  ctx.stroke();
}

/** Glowing cracks running out from a scorched ring round the mark in the middle. */
function paintCracks(ctx: CanvasRenderingContext2D, h: Hall, theme: ThemeId) {
  const { rng } = h;
  // Through the dead forges of the Ember Road only a little heat still shows.
  const heat = theme === 'hell' ? 1 : 0.7;
  const cp = h.px(h.c.x, h.c.y);
  const R = 6.8 * h.k;
  ctx.save();
  ctx.translate(cp.x, cp.y);
  ctx.scale(1, 0.5);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  g.addColorStop(0, 'rgba(6,2,1,0)');
  g.addColorStop(3.6 / 6.8, 'rgba(6,2,1,0)');
  g.addColorStop(4.9 / 6.8, 'rgba(6,2,1,0.62)');
  g.addColorStop(5.6 / 6.8, 'rgba(6,2,1,0.4)');
  g.addColorStop(1, 'rgba(6,2,1,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, TAU);
  ctx.fill();
  ctx.restore();
  // Soot thrown about the ring.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const p = h.at(rng.range(3.9, 6.4), rng.range(0, TAU));
    const s = rng.range(1.5, 4);
    ctx.rect(p.x, p.y, s, s * 0.6);
  }
  ctx.fill();
  const cracks: Point[][] = [];
  const m = 9;
  for (let i = 0; i < m; i++) {
    const a = (i / m) * TAU + rng.range(-0.25, 0.25);
    const rad = rng.range(4.4, 5.2);
    const u = h.c.x + Math.cos(a) * rad;
    const v = h.c.y + Math.sin(a) * rad;
    const main = wander(h, u, v, a, rng.int(5, 9), [0.3, 0.6], 0.45, 0.45);
    cracks.push(main);
    if (main.length > 3) {
      const b = main[rng.int(1, main.length - 2)];
      cracks.push(wander(h, b.x, b.y, a + (rng.chance(0.5) ? 0.8 : -0.8), rng.int(2, 4), [0.25, 0.45], 0.5, 0.45));
    }
    // And a short one into the ring.
    cracks.push(wander(h, u, v, a + Math.PI + rng.range(-0.4, 0.4), rng.int(1, 2), [0.2, 0.4], 0.5));
  }
  for (const [style, w] of [
    [`rgba(255,80,16,${0.14 * heat})`, 7],
    [`rgba(255,96,24,${0.4 * heat})`, 3.2],
    [`rgba(255,190,110,${0.9 * heat})`, 1.3],
  ] as const) {
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (const c of cracks) tracePath(ctx, h, c);
    ctx.stroke();
  }
}

/** Sand drifted into the slanted corners, and a dry channel across the hall. */
function paintSand(ctx: CanvasRenderingContext2D, h: Hall) {
  const { rng, c } = h;
  const half = c.x;
  // Drifts: each banked against a slanted wall and spilling a little along the straight walls beside it.
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const a = { x: c.x + sx * half, y: c.y + sy * (half - 4) };
    const b = { x: c.x + sx * (half - 4), y: c.y + sy * half };
    const n = { x: -sx / Math.SQRT2, y: -sy / Math.SQRT2 };
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const depth = rng.range(2.2, 2.9);
    // A point k of the way from a to b, pushed in from the wall by f of the drift's depth.
    const lip = (k: number, f: number) => {
      const t = Math.sin(Math.PI * Math.min(1, Math.max(0, k)));
      return { x: a.x + (b.x - a.x) * k + n.x * depth * t * f, y: a.y + (b.y - a.y) * k + n.y * depth * t * f };
    };
    // Thinning out along the straight walls either side.
    const outline: Point[] = [{ x: a.x, y: a.y - sy * 1.6 }, { x: a.x - sx * 0.35, y: a.y - sy * 0.7 }];
    for (let k = 1; k <= 9; k++) outline.push(lip(k / 10, 1));
    outline.push({ x: b.x - sx * 0.7, y: b.y - sy * 0.35 }, { x: b.x - sx * 1.6, y: b.y }, b, a);
    const p0 = h.px(mid.x, mid.y);
    const p1 = h.px(mid.x + n.x * depth, mid.y + n.y * depth);
    const g = ctx.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
    g.addColorStop(0, 'rgba(196,166,116,0.85)');
    g.addColorStop(0.7, 'rgba(184,154,108,0.55)');
    g.addColorStop(1, 'rgba(176,146,100,0.2)');
    ctx.fillStyle = g;
    ctx.beginPath();
    tracePath(ctx, h, outline);
    ctx.closePath();
    ctx.fill();
    // Ripples along the drift, each with its shadow.
    for (const [style, dy] of [['rgba(120,92,58,0.4)', 1.5], ['rgba(232,212,166,0.5)', 0]] as const) {
      ctx.strokeStyle = style;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (const f of [0.25, 0.45, 0.65, 0.85]) {
        const pts: Point[] = [];
        for (let k = 0.12; k <= 0.881; k += 0.095) pts.push(lip(k, f));
        tracePath(ctx, h, pts, dy);
      }
      ctx.stroke();
    }
  }
  // The dry channel, across the way in: a bed of cracked silt between two worn banks.
  const along = h.out.x !== 0;
  const at = (t: number, off: number): Point => {
    const wob = Math.sin(t * 0.55 + 1.3) * 0.35;
    return along ? { x: c.x + wob + off, y: t } : { x: t, y: c.y + wob + off };
  };
  const size = half * 2;
  const wd = 0.75;
  const left: Point[] = [];
  const right: Point[] = [];
  for (let t = 0; t <= size + 0.001; t += 0.5) {
    left.push(at(t, -wd));
    right.push(at(t, wd));
  }
  ctx.fillStyle = 'rgba(108,88,62,0.6)';
  ctx.beginPath();
  tracePath(ctx, h, [...left, ...right.slice().reverse()]);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(40,30,20,0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let t = 0.3; t < size; t += rng.range(0.35, 0.55)) {
    const off = rng.range(-wd, wd);
    const p = at(t, off);
    tracePath(ctx, h, [p, at(t + rng.range(0.3, 0.5), off + rng.range(-0.4, 0.4))]);
    tracePath(ctx, h, [p, at(t + rng.range(-0.1, 0.1), off + (off > 0 ? -1 : 1) * rng.range(0.3, 0.6))]);
  }
  ctx.stroke();
  ctx.restore();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = 'rgba(26,20,14,0.5)';
  ctx.beginPath();
  tracePath(ctx, h, left);
  tracePath(ctx, h, right, -1);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(214,190,140,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  tracePath(ctx, h, left, -1.6);
  ctx.stroke();
}

/** Frost creeping in from every wall, and a frozen pool in the middle. */
function paintFrost(ctx: CanvasRenderingContext2D, h: Hall) {
  const { rng, c } = h;
  const half = c.x;
  // The hall's outline, and the same drawn in by d tiles.
  const ring = (d: number): Point[] => {
    const s = half - d;
    const q = half - 4 - d * (Math.SQRT2 - 1);
    return [[s, -q], [s, q], [q, s], [-q, s], [-s, q], [-s, -q], [-q, -s], [q, -s]].map(([u, v]) => ({ x: c.x + u, y: c.y + v }));
  };
  const outer = ring(0);
  const inner = ring(2);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const m0 = h.px((outer[i].x + outer[j].x) / 2, (outer[i].y + outer[j].y) / 2);
    const m1 = h.px((inner[i].x + inner[j].x) / 2, (inner[i].y + inner[j].y) / 2);
    const g = ctx.createLinearGradient(m0.x, m0.y, m1.x, m1.y);
    g.addColorStop(0, 'rgba(214,234,255,0.5)');
    g.addColorStop(1, 'rgba(214,234,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    tracePath(ctx, h, [outer[i], outer[j], inner[j], inner[i]]);
    ctx.closePath();
    ctx.fill();
  }
  // Feathers of frost reaching in, each branching as it goes.
  const lines: Point[][] = [];
  const grow = (p: Point, a: number, len: number, depth: number) => {
    const pts = wander(h, p.x, p.y, a, Math.max(1, Math.round(len / 0.28)), [0.22, 0.34], 0.25, 0.05);
    lines.push(pts);
    if (depth > 0)
      for (let i = 1; i < pts.length - 1; i++) {
        if (!rng.chance(0.55)) continue;
        grow(pts[i], a + (rng.chance(0.5) ? 0.8 : -0.8), len * 0.45 * rng.range(0.6, 1), depth - 1);
      }
  };
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    // Inward, square to this wall.
    const a = Math.atan2(outer[j].x - outer[i].x, -(outer[j].y - outer[i].y));
    const count = 7;
    for (let k = 0; k < count; k++) {
      const f = (k + rng.range(0.2, 0.8)) / count;
      const p = { x: outer[i].x + (outer[j].x - outer[i].x) * f + Math.cos(a) * 0.08, y: outer[i].y + (outer[j].y - outer[i].y) * f + Math.sin(a) * 0.08 };
      if (near(p, h.door, 1.6)) continue;
      grow(p, a + rng.range(-0.35, 0.35), rng.range(0.7, 2.1), 2);
    }
  }
  ctx.strokeStyle = 'rgba(226,242,255,0.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (const l of lines) tracePath(ctx, h, l);
  ctx.stroke();
  // The pool: clear blue ice with a white rim, and a few cracks across it.
  const edge: Point[] = [];
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * TAU;
    const rad = 2.75 + Math.sin(a * 3 + 0.7) * 0.15 + rng.range(-0.1, 0.1);
    edge.push({ x: c.x + Math.cos(a) * rad, y: c.y + Math.sin(a) * rad });
  }
  const cp = h.px(c.x, c.y);
  ctx.beginPath();
  tracePath(ctx, h, edge);
  ctx.closePath();
  ctx.save();
  ctx.translate(cp.x, cp.y);
  ctx.scale(1, 0.5);
  const g = ctx.createRadialGradient(-0.6 * h.k, -0.8 * h.k, 0.2 * h.k, 0, 0, 2.9 * h.k);
  g.addColorStop(0, 'rgba(160,206,232,0.72)');
  g.addColorStop(1, 'rgba(70,118,150,0.72)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(235,248,255,0.4)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) tracePath(ctx, h, wander(h, c.x + rng.range(-1.2, 1.2), c.y + rng.range(-1.2, 1.2), rng.range(0, TAU), 8, [0.4, 0.7], 0.3, -9));
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(236,248,255,0.7)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  tracePath(ctx, h, edge);
  ctx.closePath();
  ctx.stroke();
}
