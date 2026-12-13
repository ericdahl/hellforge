import { Rng } from './rng';

export const VOID = 0;
export const FLOOR = 1;
export const WALL = 2;
/** A sealed doorway of a boss arena: floor that nothing can cross until the veil over it comes down. */
export const GATE = 3;

export type ThemeId = 'town' | 'fields' | 'cave' | 'forest' | 'chapel' | 'crypt' | 'hell' | 'oasis' | 'desert' | 'glass' | 'mesa' | 'cistern' | 'ruins' | 'vault'
  | 'snowtown' | 'snow' | 'icemine' | 'foundry' | 'furnace' | 'heart';
export type ExitKind = 'path' | 'down' | 'up';

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Exit extends Point {
  to: string;
  label: string;
  kind: ExitKind;
}

export type PropKind =
  | 'torch' | 'bones' | 'pillar' | 'tent' | 'campfire' | 'grave' | 'brazier' | 'banner' | 'lava'
  | 'scrub' | 'shards' | 'urn' | 'quicksand' | 'well'
  | 'icicle' | 'anvil' | 'bell' | 'drift' | 'rubble' | 'ruin' | 'hearth' | 'forge';
export interface Prop extends Point {
  kind: PropKind;
}

export type ObjectKind = 'chest' | 'barrel' | 'shrine' | 'brazier';

/** Themes where the cold is loose and braziers stand unlit, waiting for the ember. */
export const COLD_THEMES: ReadonlySet<ThemeId> = new Set<ThemeId>(['snow', 'icemine', 'foundry', 'furnace', 'heart']);
export interface MapObject extends Point {
  kind: ObjectKind;
}

/** A doorway into a boss arena: its tiles (on the ring just outside the hall) and the way out of the hall through it. */
export interface ArenaDoor {
  tiles: Point[];
  out: Point;
}

/** The great hall a boss waits in. */
export interface Arena {
  rect: Rect;
  center: Point;
  doors: ArenaDoor[];
}

/** Side of a boss arena, in tiles, and how much of each corner is cut off to make it eight-sided. */
export const ARENA_SIZE = 15;
const ARENA_CUT = 4;

export interface Level {
  w: number;
  h: number;
  tiles: Uint8Array;
  theme: ThemeId;
  start: Point;
  exits: Exit[];
  waypoint: Point | null;
  spawns: Point[];
  props: Prop[];
  objects: MapObject[];
  rooms: Rect[];
  /** Named spots for handcrafted maps (town NPCs, boss lair). */
  spots: Record<string, Point>;
  /** Tile indexes of quicksand, which slows anything walking through it. */
  slow: Set<number>;
  /** The boss's hall, on levels that have one. */
  arena?: Arena;
}

export interface LinkSpec {
  to: string;
  label: string;
  kind: ExitKind;
}

export interface LevelSpec {
  gen: 'open' | 'rooms' | 'town';
  w: number;
  h: number;
  theme: ThemeId;
  /** First link is the entrance (back), the rest lead onward. */
  links: LinkSpec[];
  waypoint?: boolean;
  bossLair?: boolean;
  /** With `bossLair`: the boss keeps an open den (a great room at the far end) and not a sealed hall. */
  den?: boolean;
  density?: number;
}

export function idx(l: { w: number }, x: number, y: number): number {
  return y * l.w + x;
}

export function tileAt(l: Level, x: number, y: number): number {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= l.w || ty >= l.h) return WALL;
  return l.tiles[ty * l.w + tx];
}

export function isWalkable(l: Level, x: number, y: number): boolean {
  return tileAt(l, x, y) === FLOOR;
}

function newLevel(w: number, h: number, theme: ThemeId, fill: number): Level {
  return {
    w,
    h,
    tiles: new Uint8Array(w * h).fill(fill),
    theme,
    start: { x: 0, y: 0 },
    exits: [],
    waypoint: null,
    spawns: [],
    props: [],
    objects: [],
    rooms: [],
    spots: {},
    slow: new Set(),
  };
}

function setRect(l: Level, r: Rect, v: number) {
  for (let y = Math.max(0, r.y); y < Math.min(l.h, r.y + r.h); y++)
    for (let x = Math.max(0, r.x); x < Math.min(l.w, r.x + r.w); x++) l.tiles[y * l.w + x] = v;
}

/** BFS distances from a tile over floor; -1 where unreachable. */
export function floodDistances(l: Level, sx: number, sy: number): Int32Array {
  const dist = new Int32Array(l.w * l.h).fill(-1);
  const start = idx(l, sx, sy);
  if (l.tiles[start] !== FLOOR) return dist;
  const q = new Int32Array(l.w * l.h);
  let head = 0;
  let tail = 0;
  q[tail++] = start;
  dist[start] = 0;
  while (head < tail) {
    const c = q[head++];
    const cx = c % l.w;
    const cy = (c - cx) / l.w;
    const d = dist[c] + 1;
    if (cx > 0 && l.tiles[c - 1] === FLOOR && dist[c - 1] < 0) (dist[c - 1] = d), (q[tail++] = c - 1);
    if (cx < l.w - 1 && l.tiles[c + 1] === FLOOR && dist[c + 1] < 0) (dist[c + 1] = d), (q[tail++] = c + 1);
    if (cy > 0 && l.tiles[c - l.w] === FLOOR && dist[c - l.w] < 0) (dist[c - l.w] = d), (q[tail++] = c - l.w);
    if (cy < l.h - 1 && l.tiles[c + l.w] === FLOOR && dist[c + l.w] < 0) (dist[c + l.w] = d), (q[tail++] = c + l.w);
  }
  return dist;
}

function wallNeighbors(l: Level, x: number, y: number): number {
  let n = 0;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= l.w || ny >= l.h || l.tiles[ny * l.w + nx] !== FLOOR) n++;
    }
  return n;
}

function carveDisc(l: Level, cx: number, cy: number, r: number) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if (x < 2 || y < 2 || x >= l.w - 2 || y >= l.h - 2) continue;
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) l.tiles[y * l.w + x] = FLOOR;
    }
}

/** Wandering, biased walk between two points so the level is always traversable. */
function carvePath(l: Level, rng: Rng, a: Point, b: Point, r: number) {
  let x = a.x;
  let y = a.y;
  for (let i = 0; i < 4000; i++) {
    carveDisc(l, x, y, r);
    const dx = b.x - x;
    const dy = b.y - y;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) break;
    if (rng.chance(0.65)) {
      if (Math.abs(dx) > Math.abs(dy)) x += Math.sign(dx);
      else y += Math.sign(dy);
    } else {
      x += rng.int(-1, 1);
      y += rng.int(-1, 1);
    }
    x = Math.max(3, Math.min(l.w - 4, x));
    y = Math.max(3, Math.min(l.h - 4, y));
  }
}

/** Walls off floor that cannot be reached from `from`. */
function pruneUnreachable(l: Level, from: Point): Int32Array {
  const dist = floodDistances(l, from.x, from.y);
  for (let i = 0; i < l.tiles.length; i++) if (l.tiles[i] === FLOOR && dist[i] < 0) l.tiles[i] = WALL;
  return dist;
}

function edgePoint(l: Level, rng: Rng, side: 'w' | 'e' | 'n' | 's'): Point {
  const m = 4;
  switch (side) {
    case 'w':
      return { x: m, y: rng.int(m + 4, l.h - m - 5) };
    case 'e':
      return { x: l.w - m - 1, y: rng.int(m + 4, l.h - m - 5) };
    case 'n':
      return { x: rng.int(m + 4, l.w - m - 5), y: m };
    default:
      return { x: rng.int(m + 4, l.w - m - 5), y: l.h - m - 1 };
  }
}

function genOpen(spec: LevelSpec, rng: Rng): Level {
  const l = newLevel(spec.w, spec.h, spec.theme, FLOOR);
  const density = spec.density ?? 0.4;
  for (let y = 0; y < l.h; y++)
    for (let x = 0; x < l.w; x++) {
      const border = x < 2 || y < 2 || x >= l.w - 2 || y >= l.h - 2;
      if (border || rng.chance(density)) l.tiles[y * l.w + x] = WALL;
    }
  for (let it = 0; it < 4; it++) {
    const next = l.tiles.slice();
    for (let y = 1; y < l.h - 1; y++)
      for (let x = 1; x < l.w - 1; x++) {
        const n = wallNeighbors(l, x, y);
        next[y * l.w + x] = n >= 5 ? WALL : n <= 2 ? FLOOR : l.tiles[y * l.w + x];
      }
    l.tiles = next;
  }
  const sides: ('w' | 'e' | 'n' | 's')[] = ['w', 'e', 'n', 's'];
  const entrySide = rng.pick(sides);
  const opposite = { w: 'e', e: 'w', n: 's', s: 'n' } as const;
  const exitSides = [opposite[entrySide], ...rng.shuffle(sides.filter((s) => s !== entrySide && s !== opposite[entrySide]))];
  const entry = edgePoint(l, rng, entrySide);
  const exitPts = spec.links.slice(1).map((_, i) => edgePoint(l, rng, exitSides[i % exitSides.length]));
  const center = { x: Math.floor(l.w / 2) + rng.int(-4, 4), y: Math.floor(l.h / 2) + rng.int(-4, 4) };
  carvePath(l, rng, entry, center, 1.6);
  for (const p of exitPts) carvePath(l, rng, center, p, 1.6);
  carveDisc(l, entry.x, entry.y, 3);
  for (const p of exitPts) carveDisc(l, p.x, p.y, 2.5);
  carveDisc(l, center.x, center.y, 3);
  connectRegions(l, rng, center);
  const dist = pruneUnreachable(l, entry);
  finishLevel(l, spec, rng, entry, exitPts, dist);
  return l;
}

/** Links every reasonably sized pocket of floor back to `hub` so cellular caves are not wasted. */
function connectRegions(l: Level, rng: Rng, hub: Point) {
  const seen = new Uint8Array(l.w * l.h);
  for (let i = 0; i < l.tiles.length; i++) {
    if (l.tiles[i] !== FLOOR || seen[i]) continue;
    const x = i % l.w;
    const y = (i - x) / l.w;
    const dist = floodDistances(l, x, y);
    let size = 0;
    for (let k = 0; k < dist.length; k++) if (dist[k] >= 0) (seen[k] = 1), size++;
    if (dist[idx(l, hub.x, hub.y)] >= 0 || size < 12) continue;
    carvePath(l, rng, { x, y }, hub, 1.2);
  }
}

function rectsOverlap(a: Rect, b: Rect, pad: number) {
  return a.x - pad < b.x + b.w && a.x + a.w + pad > b.x && a.y - pad < b.y + b.h && a.y + a.h + pad > b.y;
}

function center(r: Rect): Point {
  return { x: Math.floor(r.x + r.w / 2), y: Math.floor(r.y + r.h / 2) };
}

/** The tiles a two-wide corridor from `a` to `b` covers, going along x first or y first. */
function corridorTiles(a: Point, b: Point, horizFirst: boolean): Point[] {
  const out: Point[] = [];
  const wide = (x: number, y: number) => out.push({ x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 });
  let x = a.x;
  let y = a.y;
  const stepX = () => {
    while (x !== b.x) {
      wide(x, y);
      x += Math.sign(b.x - x);
    }
  };
  const stepY = () => {
    while (y !== b.y) {
      wide(x, y);
      y += Math.sign(b.y - y);
    }
  };
  if (horizFirst) stepX(), stepY();
  else stepY(), stepX();
  wide(x, y);
  return out;
}

function carveCorridor(l: Level, a: Point, b: Point, horizFirst: boolean) {
  for (const t of corridorTiles(a, b, horizFirst)) if (t.x >= 0 && t.y >= 0 && t.x < l.w && t.y < l.h) l.tiles[idx(l, t.x, t.y)] = FLOOR;
}

function inRect(r: Rect, x: number, y: number, pad = 0) {
  return x >= r.x - pad && y >= r.y - pad && x < r.x + r.w + pad && y < r.y + r.h + pad;
}

/** Whether a tile is on the one-tile ring just outside `r`: the arena's wall, and where its doors are. */
function onRing(r: Rect, x: number, y: number) {
  return inRect(r, x, y, 1) && !inRect(r, x, y);
}

/** Whether a tile of the arena's square is cut away to make the hall eight-sided. */
export function arenaCut(r: Rect, x: number, y: number) {
  const dx = Math.min(x - r.x, r.x + r.w - 1 - x);
  const dy = Math.min(y - r.y, r.y + r.h - 1 - y);
  return dx + dy < ARENA_CUT;
}

/** The doorways of an arena: each run of floor along the ring around it, with the way out through it. */
function arenaDoors(l: Level, r: Rect): ArenaDoor[] {
  const doors: ArenaDoor[] = [];
  const side = (out: Point, tiles: Point[]) => {
    let run: Point[] = [];
    for (const t of [...tiles, null]) {
      if (t && l.tiles[idx(l, t.x, t.y)] === FLOOR) run.push(t);
      else if (run.length) (doors.push({ tiles: run, out }), (run = []));
    }
  };
  const xs = Array.from({ length: r.w + 2 }, (_, i) => r.x - 1 + i);
  const ys = Array.from({ length: r.h }, (_, i) => r.y + i);
  side({ x: 0, y: -1 }, xs.map((x) => ({ x, y: r.y - 1 })));
  side({ x: 0, y: 1 }, xs.map((x) => ({ x, y: r.y + r.h })));
  side({ x: -1, y: 0 }, ys.map((y) => ({ x: r.x - 1, y })));
  side({ x: 1, y: 0 }, ys.map((y) => ({ x: r.x + r.w, y })));
  return doors;
}

function genRooms(spec: LevelSpec, rng: Rng): Level {
  const l = newLevel(spec.w, spec.h, spec.theme, WALL);
  const rooms: Rect[] = [];
  const target = Math.floor((spec.w * spec.h) / 170);
  // The boss's hall goes down first, so it always finds room: an eight-sided arena with one way in.
  let lair: Rect | null = null;
  if (spec.bossLair && !spec.den) {
    lair = { x: rng.int(4, l.w - ARENA_SIZE - 5), y: rng.int(4, l.h - ARENA_SIZE - 5), w: ARENA_SIZE, h: ARENA_SIZE };
  }
  for (let tries = 0; tries < 600 && rooms.length < target - (lair ? 1 : 0); tries++) {
    const big = !!spec.den && rooms.length === 1;
    const w = big ? rng.int(13, 16) : rng.int(5, 11);
    const h = big ? rng.int(13, 16) : rng.int(5, 11);
    const r = { x: rng.int(3, l.w - w - 4), y: rng.int(3, l.h - h - 4), w, h };
    if (rooms.some((o) => rectsOverlap(o, r, 3)) || (lair && rectsOverlap(lair, r, 4))) continue;
    rooms.push(r);
  }
  for (const r of rooms) setRect(l, r, FLOOR);
  if (lair) {
    for (let y = lair.y; y < lair.y + lair.h; y++)
      for (let x = lair.x; x < lair.x + lair.w; x++) if (!arenaCut(lair, x, y)) l.tiles[idx(l, x, y)] = FLOOR;
  }
  /** How much of the arena and its wall a corridor would cut through. Corridors between other rooms go round the hall. */
  const breach = (a: Point, b: Point, horizFirst: boolean) => (lair ? corridorTiles(a, b, horizFirst).filter((t) => inRect(lair!, t.x, t.y, 1)).length : 0);
  /** Joins two rooms the way that stays clear of the hall. With `must`, joins them even if no way does. */
  const link = (a: Point, b: Point, must: boolean): boolean => {
    let horizFirst = rng.chance(0.5);
    if (breach(a, b, horizFirst) > breach(a, b, !horizFirst)) horizFirst = !horizFirst;
    if (!must && breach(a, b, horizFirst)) return false;
    carveCorridor(l, a, b, horizFirst);
    return true;
  };
  // Incremental spanning tree: each room links to its nearest already-linked room, plus a few loops.
  for (let i = 1; i < rooms.length; i++) {
    const c = center(rooms[i]);
    if (lair) {
      // Nearest first, but a room that can only be reached through the hall is passed over for the next nearest.
      const linked = rooms.slice(0, i).sort((p, q) => Math.abs(center(p).x - c.x) + Math.abs(center(p).y - c.y) - (Math.abs(center(q).x - c.x) + Math.abs(center(q).y - c.y)));
      if (!linked.some((r) => link(c, center(r), false))) link(c, center(linked[0]), true);
      if (i > 2 && rng.chance(0.2)) link(c, center(rooms[rng.int(0, i - 1)]), false);
      continue;
    }
    let best = 0;
    let bd = Infinity;
    for (let j = 0; j < i; j++) {
      const o = center(rooms[j]);
      const d = Math.abs(o.x - c.x) + Math.abs(o.y - c.y);
      if (d < bd) (bd = d), (best = j);
    }
    carveCorridor(l, c, center(rooms[best]), rng.chance(0.5));
    if (i > 2 && rng.chance(0.2)) carveCorridor(l, c, center(rooms[rng.int(0, i - 1)]), rng.chance(0.5));
  }
  let entryRoom = rooms[0];
  if (lair) {
    // The hall hangs off the nearest room by a single corridor, cut the way that leaves the smallest doorway.
    const c = center(lair);
    const near = rooms.slice().sort((p, q) => Math.abs(center(p).x - c.x) + Math.abs(center(p).y - c.y) - (Math.abs(center(q).x - c.x) + Math.abs(center(q).y - c.y)))[0];
    const ring = (horizFirst: boolean) => corridorTiles(c, center(near), horizFirst).filter((t) => onRing(lair!, t.x, t.y)).length;
    const first = rng.chance(0.5);
    carveCorridor(l, c, center(near), ring(first) <= ring(!first) ? first : !first);
    // The way in to the level is the room furthest from the boss.
    const fromLair = floodDistances(l, c.x, c.y);
    entryRoom = rooms.slice().sort((p, q) => fromLair[idx(l, center(q).x, center(q).y)] - fromLair[idx(l, center(p).x, center(p).y)])[0];
    l.arena = { rect: lair, center: c, doors: arenaDoors(l, lair) };
  }
  l.rooms = lair ? [...rooms, lair] : rooms;
  const entry = center(entryRoom);
  const dist = floodDistances(l, entry.x, entry.y);
  // Exits go in the rooms furthest from the entrance. The first way onward is in the boss's hall, across from its door.
  const order = rooms
    .map((r, i) => ({ i, d: dist[idx(l, center(r).x, center(r).y)] }))
    .filter((o) => rooms[o.i] !== entryRoom)
    .sort((a, b) => b.d - a.d);
  const exitPts: Point[] = [];
  for (let k = 0; k < spec.links.length - 1; k++) {
    if (lair && k === 0) {
      const out = l.arena!.doors[0]?.out ?? { x: 0, y: 1 };
      const c = center(lair);
      exitPts.push({ x: c.x - out.x * (Math.floor(lair.w / 2) - 1), y: c.y - out.y * (Math.floor(lair.h / 2) - 1) });
      continue;
    }
    const room = rooms[order[(lair ? k - 1 : k) % order.length].i];
    exitPts.push({ x: room.x + 1 + k, y: room.y + 1 });
  }
  if (lair) {
    l.spots.boss = center(lair);
    // A brazier burns in each of the four slanted corners. They are far enough apart that no one spot is warmed by
    // two: in the cold a boss that snuffs the fire a hero shelters at takes one of them, never the lot.
    const fires: Point[] = [[-5, -5], [5, -5], [-5, 5], [5, 5]].map(([dx, dy]) => ({ x: l.spots.boss.x + dx, y: l.spots.boss.y + dy }));
    // In the cold they are real ones: out until the hero lights them, and the only shelter in the fight.
    if (COLD_THEMES.has(spec.theme)) for (const c of fires) l.objects.push({ ...c, kind: 'brazier' });
    else for (const c of fires) l.props.push({ ...c, kind: 'brazier' });
    // Four pillars stand round the mark on the floor: something to put between the hero and whatever is thrown.
    for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) {
      const px = l.spots.boss.x + dx;
      const py = l.spots.boss.y + dy;
      l.tiles[idx(l, px, py)] = WALL;
      l.props.push({ x: px, y: py, kind: 'pillar' });
    }
  }
  if (spec.bossLair && spec.den) {
    // A den is the room furthest from the way in, with a brazier in each corner.
    const den = order[0] ? rooms[order[0].i] : rooms[rooms.length - 1];
    l.spots.boss = center(den);
    const corners: Point[] = [
      { x: den.x + 1, y: den.y + 1 },
      { x: den.x + den.w - 2, y: den.y + 1 },
      { x: den.x + 1, y: den.y + den.h - 2 },
      { x: den.x + den.w - 2, y: den.y + den.h - 2 },
    ];
    if (COLD_THEMES.has(spec.theme)) for (const c of corners) l.objects.push({ ...c, kind: 'brazier' });
    else for (const c of corners) l.props.push({ ...c, kind: 'brazier' });
  }
  for (const r of rooms) {
    if (r.w >= 9 && r.h >= 9 && rng.chance(0.6)) {
      for (const [px, py] of [
        [r.x + 2, r.y + 2],
        [r.x + r.w - 3, r.y + 2],
        [r.x + 2, r.y + r.h - 3],
        [r.x + r.w - 3, r.y + r.h - 3],
      ]) {
        l.tiles[idx(l, px, py)] = WALL;
        l.props.push({ x: px, y: py, kind: 'pillar' });
      }
    }
  }
  finishLevel(l, spec, rng, entry, exitPts, floodDistances(l, entry.x, entry.y));
  return l;
}

function finishLevel(l: Level, spec: LevelSpec, rng: Rng, entry: Point, exitPts: Point[], dist: Int32Array) {
  l.start = { ...entry };
  if (spec.links[0]) l.exits.push({ ...entry, ...spec.links[0] });
  spec.links.slice(1).forEach((link, i) => l.exits.push({ ...exitPts[i], ...link }));
  const floors: Point[] = [];
  for (let y = 2; y < l.h - 2; y++)
    for (let x = 2; x < l.w - 2; x++) if (l.tiles[idx(l, x, y)] === FLOOR) floors.push({ x, y });
  const nearExit = (p: Point, r: number) => l.exits.some((e) => Math.abs(e.x - p.x) + Math.abs(e.y - p.y) < r);
  // The boss's hall is kept clear: no packs of its own, nothing to loot, and no clutter on its floor.
  const inHall = (p: Point, pad: number) => !!l.arena && inRect(l.arena.rect, p.x, p.y, pad);
  if (spec.waypoint) {
    const cands = floors.filter((p) => {
      const d = dist[idx(l, p.x, p.y)];
      return d > 4 && d < 10 && wallNeighbors(l, p.x, p.y) === 0;
    });
    l.waypoint = cands.length ? rng.pick(cands) : { x: entry.x + 1, y: entry.y };
  }
  // Spawn spots for monster packs: spread out, away from the entrance.
  const shuffled = rng.shuffle(floors.filter((p) => dist[idx(l, p.x, p.y)] > 14 && wallNeighbors(l, p.x, p.y) <= 1 && !inHall(p, 4)));
  for (const p of shuffled) {
    if (l.spawns.every((s) => Math.abs(s.x - p.x) + Math.abs(s.y - p.y) > 9)) l.spawns.push(p);
  }
  // Decorations and interactables.
  const decorKinds: PropKind[] =
    l.theme === 'fields' || l.theme === 'forest' ? ['bones', 'grave']
    : l.theme === 'hell' ? ['bones', 'lava']
    : l.theme === 'desert' || l.theme === 'mesa' ? ['bones', 'scrub', 'scrub']
    : l.theme === 'glass' ? ['shards', 'shards', 'bones']
    : l.theme === 'ruins' ? ['bones', 'urn', 'torch']
    : l.theme === 'vault' ? ['urn', 'shards', 'torch']
    : l.theme === 'snow' ? ['drift', 'drift', 'icicle', 'bones', 'rubble']
    : l.theme === 'icemine' ? ['icicle', 'icicle', 'rubble', 'bones']
    : l.theme === 'foundry' ? ['anvil', 'bell', 'rubble', 'bones']
    : l.theme === 'furnace' ? ['anvil', 'rubble', 'icicle', 'bones']
    : l.theme === 'heart' ? ['icicle', 'rubble', 'bell', 'bones']
    : ['bones', 'torch'];
  for (const p of rng.shuffle(floors.slice()).slice(0, Math.floor(floors.length / 45))) {
    if (nearExit(p, 3) || inHall(p, 1)) continue;
    l.props.push({ x: p.x, y: p.y, kind: rng.pick(decorKinds) });
  }
  if (l.theme === 'desert' || l.theme === 'glass') addQuicksand(l, rng, floors, nearExit);
  if (COLD_THEMES.has(l.theme)) addBraziers(l, rng, floors, dist, nearExit);
  const objCount = Math.floor(floors.length / 140);
  let shrines = 0;
  for (const p of rng.shuffle(floors.filter((f) => wallNeighbors(l, f.x, f.y) >= 2 && dist[idx(l, f.x, f.y)] > 6)).slice(0, objCount)) {
    if (nearExit(p, 4) || (l.waypoint && Math.abs(l.waypoint.x - p.x) + Math.abs(l.waypoint.y - p.y) < 3)) continue;
    if (l.objects.some((o) => Math.abs(o.x - p.x) + Math.abs(o.y - p.y) < 3) || inHall(p, 1)) continue;
    const kind: ObjectKind = shrines < 2 && rng.chance(0.15) ? 'shrine' : rng.chance(0.35) ? 'chest' : 'barrel';
    if (kind === 'shrine') shrines++;
    l.objects.push({ ...p, kind });
  }
}

/**
 * Stands unlit braziers through a cold level: one a few steps from the way in, then a fire in sight of a fire.
 * The pass keeps a fixed number of them, since lighting them all is a quest.
 */
function addBraziers(l: Level, rng: Rng, floors: Point[], dist: Int32Array, nearExit: (p: Point, r: number) => boolean) {
  const taken = new Set(l.props.map((p) => idx(l, p.x, p.y)));
  const open = floors.filter((p) => wallNeighbors(l, p.x, p.y) === 0 && !taken.has(idx(l, p.x, p.y)) && !nearExit(p, 3) && dist[idx(l, p.x, p.y)] >= 0
    && !(l.waypoint && Math.abs(l.waypoint.x - p.x) + Math.abs(l.waypoint.y - p.y) < 2));
  const placed: Point[] = l.objects.filter((o) => o.kind === 'brazier');
  const far = (p: Point, gap: number) => placed.every((o) => Math.abs(o.x - p.x) + Math.abs(o.y - p.y) >= gap);
  const first = open.filter((p) => dist[idx(l, p.x, p.y)] >= 4 && dist[idx(l, p.x, p.y)] <= 8);
  const max = l.theme === 'snow' ? 12 : 99;
  let n = 0;
  const put = (p: Point) => {
    placed.push(p);
    l.objects.push({ ...p, kind: 'brazier' });
    n++;
  };
  if (first.length) put(rng.pick(first));
  // A level with a boss's hall starts in its furthest room, which can be a small one: the first fire is then the nearest open floor.
  else if (l.arena) {
    const near = open.filter((p) => dist[idx(l, p.x, p.y)] >= 3).sort((p, q) => dist[idx(l, p.x, p.y)] - dist[idx(l, q.x, q.y)])[0];
    if (near && dist[idx(l, near.x, near.y)] <= 10) put(near);
  }
  for (const p of rng.shuffle(open.slice())) {
    if (n >= max) break;
    if (far(p, l.theme === 'snow' ? 17 : 13) && !l.objects.some((o) => o.kind !== 'brazier' && Math.abs(o.x - p.x) + Math.abs(o.y - p.y) < 2)) put(p);
  }
}

/** Scatters patches of quicksand, kept clear of exits and the waypoint so arrivals are never bogged down. */
function addQuicksand(l: Level, rng: Rng, floors: Point[], nearExit: (p: Point, r: number) => boolean) {
  const taken = new Set(l.props.map((p) => idx(l, p.x, p.y)));
  for (const c of rng.shuffle(floors.slice()).slice(0, Math.floor(floors.length / 220))) {
    if (nearExit(c, 6) || (l.waypoint && Math.abs(l.waypoint.x - c.x) + Math.abs(l.waypoint.y - c.y) < 5)) continue;
    const r = rng.range(1.2, 2.3);
    for (let y = Math.floor(c.y - r); y <= Math.ceil(c.y + r); y++)
      for (let x = Math.floor(c.x - r); x <= Math.ceil(c.x + r); x++) {
        const i = idx(l, x, y);
        if ((x - c.x) ** 2 + (y - c.y) ** 2 > r * r || l.tiles[i] !== FLOOR || taken.has(i)) continue;
        taken.add(i);
        l.slow.add(i);
        l.props.push({ x, y, kind: 'quicksand' });
      }
  }
}

function genTown(spec: LevelSpec): Level {
  const l = newLevel(spec.w, spec.h, spec.theme, WALL);
  setRect(l, { x: 3, y: 3, w: l.w - 6, h: l.h - 6 }, FLOOR);
  const cx = Math.floor(l.w / 2);
  const cy = Math.floor(l.h / 2);
  // Gate on the east wall leads out to the wilds.
  setRect(l, { x: l.w - 3, y: cy - 1, w: 3, h: 3 }, FLOOR);
  const block = (x: number, y: number, kind: PropKind) => {
    l.tiles[idx(l, x, y)] = WALL;
    l.props.push({ x, y, kind });
  };
  const snow = spec.theme === 'snowtown';
  block(cx, cy, spec.theme === 'oasis' ? 'well' : snow ? 'hearth' : 'campfire');
  // Under the snow only one tent still stands; the rest are burnt frames.
  block(cx - 7, cy - 6, 'tent');
  block(cx + 6, cy - 7, snow ? 'ruin' : 'tent');
  block(cx - 8, cy + 5, snow ? 'ruin' : 'tent');
  block(cx + 5, cy + 7, snow ? 'ruin' : 'tent');
  // The smith's forge stands beside him; it is worked from the tile in front of it.
  block(cx + 8, cy - 5, 'forge');
  if (snow) {
    for (const [x, y] of [[cx - 11, cy - 1], [cx + 9, cy - 3], [cx - 4, cy + 8], [cx + 11, cy + 6], [cx - 12, cy + 9], [cx + 1, cy - 9], [cx - 3, cy - 7], [cx + 12, cy - 9]]) l.props.push({ x, y, kind: 'drift' });
    for (const [x, y] of [[cx - 10, cy + 2], [cx + 8, cy + 3], [cx + 3, cy + 10]]) l.props.push({ x, y, kind: 'rubble' });
  }
  for (let i = 0; i < 6; i++) if (!snow || i % 2 === 0) l.props.push({ x: 4 + i * 6, y: 4, kind: 'banner' });
  l.props.push({ x: l.w - 4, y: cy - 2, kind: 'brazier' }, { x: l.w - 4, y: cy + 2, kind: 'brazier' });
  l.spots = {
    healer: { x: cx - 6, y: cy - 4 },
    smith: { x: cx + 6, y: cy - 5 },
    sage: { x: cx - 3, y: cy + 3 },
    fence: { x: cx + 5, y: cy + 5 },
    stash: { x: cx + 2, y: cy - 2 },
    forge: { x: cx + 8, y: cy - 5 },
    caravan: { x: cx + 10, y: cy + 2 },
    captain: { x: cx - 9, y: cy + 1 },
    stranger: { x: cx + 11, y: cy - 8 },
    // The training dummy stands in open ground north of the stash, away from every door and stall.
    dummy: { x: cx + 2, y: cy - 7 },
  };
  l.waypoint = { x: cx - 2, y: cy - 2 };
  l.start = { x: cx + 2, y: cy + 3 };
  const gate = { x: l.w - 2, y: cy };
  spec.links.forEach((link) => l.exits.push({ ...gate, ...link }));
  return l;
}

export function generateLevel(spec: LevelSpec, rng: Rng): Level {
  if (spec.gen === 'town') return genTown(spec);
  return spec.gen === 'open' ? genOpen(spec, rng) : genRooms(spec, rng);
}

/** A walkable tile near `p`, searching outward in rings. */
export function nearestFloor(l: Level, p: Point, avoid?: (x: number, y: number) => boolean): Point {
  for (let r = 0; r < 12; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = Math.floor(p.x) + dx;
        const y = Math.floor(p.y) + dy;
        if (isWalkable(l, x, y) && !(avoid && avoid(x, y))) return { x, y };
      }
  return { x: Math.floor(p.x), y: Math.floor(p.y) };
}
