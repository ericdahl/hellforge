import { isWalkable } from '../game/map';
import type { Level } from '../game/map';
import type { Interactable } from '../game/world';
import { TILE_H, TILE_W } from '../render/camera';

/** Button numbers in the browser's standard layout, named as on an Xbox pad (A is Cross on a PlayStation pad). */
export const PAD = {
  A: 0, B: 1, X: 2, Y: 3,
  LB: 4, RB: 5, LT: 6, RT: 7,
  SELECT: 8, START: 9, L3: 10, R3: 11,
  UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15,
} as const;

const BUTTONS = 16;

/** A stick pushed less than this far is resting: worn sticks never quite come back to the middle. */
export const DEAD_ZONE = 0.2;

/** How far ahead of the hero, in tiles, the left stick walks to. */
export const MOVE_AHEAD = 3;

/** How near, in tiles, A reaches for something to pick up, open or talk to. */
export const PAD_REACH = 2.5;

/** The right stick aims this far from the hero, in tiles: the nearer end barely pushed, the further pushed all the way. */
export const AIM_NEAR = 1.5;
export const AIM_FAR = 7;

/** What A reaches for first when several things are in reach: what lies on the ground, then chests and shrines, people, the rest, and the ways out last. */
const PICK_ORDER: Record<Interactable['kind'], number> = { item: 0, object: 1, npc: 2, waypoint: 3, stash: 3, forge: 3, wyrm: 3, portal: 3, exit: 4 };

/** The one of these (from `World.interactablesNear`) that A picks: the first kind in `PICK_ORDER`, and of that kind the nearest. */
export function padPick(near: readonly { target: Interactable; d: number }[]): Interactable | null {
  let best: { target: Interactable; d: number } | null = null;
  for (const n of near) {
    const a = PICK_ORDER[n.target.kind];
    const b = best ? PICK_ORDER[best.target.kind] : Infinity;
    if (a < b || (a === b && n.d < best!.d)) best = n;
  }
  return best?.target ?? null;
}

/** Where the right stick aims, as an offset in tiles from the hero. */
export function aimOffset(s: Stick): { x: number; y: number } {
  const d = screenDirToWorld(s.x, s.y);
  const r = AIM_NEAR + (AIM_FAR - AIM_NEAR) * s.mag;
  return { x: d.x * r, y: d.y * r };
}

/** With no pad seen yet, the pads are only looked for this often (in frames), so a game with none costs nothing. */
const IDLE_POLL = 30;

/** What the game reads from a pad: the parts of the browser's `Gamepad` it uses, so tests can hand in plain objects. */
export interface PadLike {
  connected?: boolean;
  buttons: readonly { pressed: boolean; value?: number }[];
  axes: readonly number[];
}

/** Where pads come from: `navigator.getGamepads` in the browser, anything that returns pad-like objects in a test. */
export type PadSource = () => ArrayLike<PadLike | null> | null | undefined;

/** A stick outside its dead zone: which way it points (a unit vector, y down) and how far, 0 to 1 past the dead zone. */
export interface Stick {
  x: number;
  y: number;
  mag: number;
}

/** A stick's raw position, or null inside the dead zone. The rest of the throw is stretched back over 0 to 1. */
export function readStick(x: number, y: number, dead = DEAD_ZONE): Stick | null {
  const len = Math.hypot(x || 0, y || 0);
  if (!(len > dead)) return null;
  return { x: x / len, y: y / len, mag: Math.min(1, (len - dead) / (1 - dead)) };
}

/**
 * A direction on screen (y down) as a unit direction in the world. The view is isometric, so a tile's x runs down
 * and to the right and its y down and to the left; this undoes the camera's projection, so the hero goes the way the
 * stick is pushed on screen.
 */
export function screenDirToWorld(x: number, y: number): { x: number; y: number } {
  const wx = x / TILE_W + y / TILE_H;
  const wy = y / TILE_H - x / TILE_W;
  const len = Math.hypot(wx, wy);
  return len < 1e-9 ? { x: 0, y: 0 } : { x: wx / len, y: wy / len };
}

/** A stick's raw position as a world direction and how far it is pushed, or null inside the dead zone. */
export function stickToWorld(x: number, y: number, dead = DEAD_ZONE): { x: number; y: number; mag: number } | null {
  const s = readStick(x, y, dead);
  return s ? { ...screenDirToWorld(s.x, s.y), mag: s.mag } : null;
}

/** How far from a point along a direction the floor stays open, up to `max` tiles, in quarter-tile steps. */
function openAhead(l: Level, x: number, y: number, dx: number, dy: number, max: number) {
  let d = 0;
  for (let s = 0.25; s <= max + 1e-9; s += 0.25) {
    if (!isWalkable(l, x + dx * s, y + dy * s)) break;
    d = s;
  }
  return d;
}

/**
 * The point the left stick walks the hero to: `MOVE_AHEAD` tiles the way it points, stopping short of a wall. Pushed
 * into a wall it slides along it (walls run along the world's axes, so along whichever axis the stick leans), or
 * round a corner half a right angle either side. A target inside a wall would make the path search comb the level
 * for the nearest way in, every time it is given. Null when there is nowhere to go.
 */
export function padMoveTarget(l: Level, from: { x: number; y: number }, dir: { x: number; y: number }, ahead = MOVE_AHEAD): { x: number; y: number } | null {
  let best = { x: dir.x, y: dir.y, d: openAhead(l, from.x, from.y, dir.x, dir.y, ahead) };
  if (best.d < 0.75) {
    const c = Math.SQRT1_2;
    const ways = [
      { x: (dir.x - dir.y) * c, y: (dir.x + dir.y) * c },
      { x: (dir.x + dir.y) * c, y: (dir.y - dir.x) * c },
      ...(Math.abs(dir.x) > 0.2 ? [{ x: Math.sign(dir.x), y: 0 }] : []),
      ...(Math.abs(dir.y) > 0.2 ? [{ x: 0, y: Math.sign(dir.y) }] : []),
    ];
    for (const r of ways) {
      const d = openAhead(l, from.x, from.y, r.x, r.y, ahead);
      if (d > best.d + 0.25) best = { ...r, d };
    }
  }
  if (best.d < 0.5) return null;
  return { x: from.x + best.x * best.d, y: from.y + best.y * best.d };
}

function defaultSource(): ArrayLike<PadLike | null> | null {
  return typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : null;
}

/**
 * One game controller, read once a frame. `poll` reads it; then `down` says which buttons are held, `pressed` and
 * `released` which changed since the last poll, and `left` and `right` where the sticks are. Until a pad has been
 * seen it only looks a couple of times a second.
 */
export class GamepadInput {
  down: boolean[] = new Array(BUTTONS).fill(false);
  pressed: boolean[] = new Array(BUTTONS).fill(false);
  released: boolean[] = new Array(BUTTONS).fill(false);
  left: Stick | null = null;
  right: Stick | null = null;
  /** Whether a pad answered the last poll. */
  connected = false;
  /** Whether anything on the pad was pressed or pushed at the last poll. */
  active = false;
  private idle = 0;
  private broken = false;
  private source: PadSource;

  constructor(source: PadSource = defaultSource) {
    this.source = source;
  }

  /** Look on the next poll, not a few frames later: the browser has said a pad was plugged in. */
  wake() {
    this.idle = 0;
  }

  /** Reads the pad. False when there is none, and then nothing is held. */
  poll(): boolean {
    if (this.broken || (!this.connected && this.idle-- > 0)) return false;
    let pads: ArrayLike<PadLike | null> | null | undefined;
    try {
      pads = this.source();
    } catch {
      // A page embedded without the gamepad permission throws; it never will have one, so stop asking.
      this.broken = true;
    }
    let pad: PadLike | null = null;
    if (pads) {
      for (let i = 0; i < pads.length; i++) {
        const p = pads[i];
        if (p && p.connected !== false) {
          pad = p;
          break;
        }
      }
    }
    if (!pad) {
      this.connected = false;
      this.active = false;
      this.idle = IDLE_POLL;
      this.down.fill(false);
      this.pressed.fill(false);
      this.released.fill(false);
      this.left = this.right = null;
      return false;
    }
    this.connected = true;
    let any = false;
    for (let i = 0; i < BUTTONS; i++) {
      const b = pad.buttons[i];
      // Triggers are analog: a light squeeze is not a press.
      const on = !!b && (b.pressed || (b.value ?? 0) > 0.5);
      this.pressed[i] = on && !this.down[i];
      this.released[i] = !on && this.down[i];
      this.down[i] = on;
      if (on) any = true;
    }
    const ax = pad.axes;
    this.left = readStick(ax[0] ?? 0, ax[1] ?? 0);
    this.right = readStick(ax[2] ?? 0, ax[3] ?? 0);
    this.active = any || !!this.left || !!this.right;
    return true;
  }
}
