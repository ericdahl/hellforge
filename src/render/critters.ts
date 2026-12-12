import { isWalkable, type Level, type Prop, type PropKind, type ThemeId } from '../game/map';
import type { AreaState, World } from '../game/world';
import type { Camera } from './camera';

/**
 * Small harmless life: crows pecking by bones and graves that take off as the hero comes near, rats running across
 * dark floors, fireflies in the woods and moths round the flames. Decoration only: nothing here can be clicked, hit or
 * targeted, monsters never see it, and it only reads the world (it uses `Math.random`, not the world's RNG). Like the
 * weather it lives in world space around the player and follows the Weather effects setting.
 */

export type CritterKind = 'crow' | 'rat' | 'firefly' | 'moth';

export interface Critter {
  kind: CritterKind;
  x: number;
  y: number;
  /** Height above the ground in screen pixels (at zoom 1). */
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Seconds since it appeared, or since it took off. */
  t: number;
  life: number;
  state: 'idle' | 'flee';
  /** A random offset so they don't all move in step. */
  phase: number;
  /** Which way it faces on screen: 1 right, -1 left. */
  face: number;
  /** The prop a crow stands by or a moth circles. */
  prop?: Prop;
}

const CROW_THEMES = new Set<ThemeId>(['fields', 'mesa', 'desert']);
const RAT_THEMES = new Set<ThemeId>(['crypt', 'chapel', 'cave', 'cistern']);
const FIREFLY_THEMES = new Set<ThemeId>(['forest']);
/** Flames moths circle, and how high above the ground each burns, in screen pixels at zoom 1. */
const FLAMES: Partial<Record<PropKind, number>> = { torch: 36, brazier: 30, hearth: 16, campfire: 12 };

/** Most creatures alive at once. */
export const MAX_CRITTERS = 14;
/** How close the hero comes before a crow takes off, in tiles. */
const CROW_SHY = 3.5;
const CROW_FLIGHT = 2;
const MOTH_RANGE = 12;

const r = (a: number, b: number) => a + Math.random() * (b - a);

export class Critters {
  list: Critter[] = [];
  private area: AreaState | null = null;
  private time = 0;
  private ratT = 0;
  private fireflies = 0;
  /** Bones and graves whose crows have flown, per area, so they don't come back. */
  private flown = new WeakMap<AreaState, Set<Prop>>();
  private flames = new WeakMap<Level, Prop[]>();

  get count() {
    return this.list.length;
  }

  clear() {
    this.list = [];
    this.area = null;
  }

  update(w: World, dt: number) {
    this.time += dt;
    const a = w.area;
    const theme = a.level.theme;
    if (a !== this.area) {
      this.area = a;
      this.list = [];
      this.ratT = r(2, 5);
      this.fireflies = FIREFLY_THEMES.has(theme) ? 8 + Math.floor(Math.random() * 5) : 0;
      if (CROW_THEMES.has(theme)) this.spawnCrows(w);
      for (let i = 0; i < this.fireflies; i++) this.spawnFirefly(w, true);
    }
    // None in a boss's hall while the fight is on; the crows there are scared off for good.
    if (a.arena?.engaged) {
      for (const c of this.list) if (c.kind === 'crow' && c.prop) this.flownFrom(a).add(c.prop);
      this.list = [];
      return;
    }

    const p = w.player;
    const l = a.level;
    if (RAT_THEMES.has(theme)) {
      this.ratT -= dt;
      if (this.ratT <= 0) {
        this.ratT = r(5, 9);
        this.spawnRat(w);
      }
    }
    if (this.fireflies) {
      let n = 0;
      for (const c of this.list) if (c.kind === 'firefly') n++;
      if (n < this.fireflies) this.spawnFirefly(w, false);
    }
    this.spawnMoths(w);

    for (const c of this.list) {
      c.t += dt;
      switch (c.kind) {
        case 'crow':
          if (c.state === 'idle') {
            if (Math.hypot(c.x - p.x, c.y - p.y) < CROW_SHY) {
              // Up and away from the hero, rising faster as the wings catch.
              const ang = Math.atan2(c.y - p.y, c.x - p.x) + r(-0.5, 0.5);
              const sp = r(2.2, 3);
              c.state = 'flee';
              c.t = 0;
              c.life = CROW_FLIGHT;
              c.vx = Math.cos(ang) * sp;
              c.vy = Math.sin(ang) * sp;
              c.vz = r(30, 45);
              c.face = c.vx - c.vy >= 0 ? 1 : -1;
            }
          } else {
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            c.vz += 70 * dt;
            c.z += c.vz * dt;
            if (c.t >= c.life && c.prop) this.flownFrom(a).add(c.prop);
          }
          break;
        case 'rat':
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          if (!isWalkable(l, c.x, c.y)) c.t = c.life;
          break;
        case 'firefly': {
          c.vx += Math.sin(this.time * 0.7 + c.phase * 3) * dt * 0.25;
          c.vy += Math.cos(this.time * 0.6 + c.phase * 2) * dt * 0.25;
          const v = Math.hypot(c.vx, c.vy);
          if (v > 0.45) (c.vx *= 0.45 / v), (c.vy *= 0.45 / v);
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.z = Math.max(6, c.z + Math.sin(this.time * 1.3 + c.phase) * dt * 6);
          if (Math.abs(c.x - p.x) > 9 || Math.abs(c.y - p.y) > 9) c.t = c.life;
          break;
        }
        case 'moth': {
          const pr = c.prop!;
          const ang = c.t * 5 + c.phase;
          const rad = 0.35 * (1 + 0.25 * Math.sin(c.t * 3 + c.phase * 2));
          c.x = pr.x + 0.5 + Math.cos(ang) * rad;
          c.y = pr.y + 0.5 + Math.sin(ang) * rad;
          c.z = (FLAMES[pr.kind] ?? 20) + Math.sin(c.t * 7 + c.phase) * 4;
          if (Math.hypot(pr.x + 0.5 - p.x, pr.y + 0.5 - p.y) > MOTH_RANGE) c.t = c.life;
          break;
        }
      }
    }
    this.list = this.list.filter((c) => c.t < c.life);
  }

  private flownFrom(a: AreaState) {
    let s = this.flown.get(a);
    if (!s) this.flown.set(a, (s = new Set()));
    return s;
  }

  private add(c: Omit<Critter, 'z' | 'vx' | 'vy' | 'vz' | 't' | 'state' | 'phase' | 'face'> & Partial<Critter>) {
    if (this.list.length >= MAX_CRITTERS) return;
    this.list.push({ z: 0, vx: 0, vy: 0, vz: 0, t: 0, state: 'idle', phase: r(0, 6.3), face: Math.random() < 0.5 ? 1 : -1, ...c });
  }

  /** One crow beside each of up to four bones or graves, the nearest first, though never so near it flies at once. */
  private spawnCrows(w: World) {
    const p = w.player;
    const gone = this.flownFrom(w.area);
    const near = w.area.level.props
      .filter((pr) => (pr.kind === 'bones' || pr.kind === 'grave') && !gone.has(pr))
      .map((pr) => ({ pr, d: Math.hypot(pr.x + 0.5 - p.x, pr.y + 0.5 - p.y) }))
      .filter((o) => o.d > CROW_SHY + 1.5)
      .sort((u, v) => u.d - v.d)
      .slice(0, 4);
    for (const { pr } of near) {
      const ang = r(0, Math.PI * 2);
      const d = r(0.45, 0.7);
      this.add({ kind: 'crow', x: pr.x + 0.5 + Math.cos(ang) * d, y: pr.y + 0.5 + Math.sin(ang) * d, life: Infinity, prop: pr });
    }
  }

  /** A rat on the floor near the edge of the light, running three to five tiles in a straight line. */
  private spawnRat(w: World) {
    const p = w.player;
    const l = w.area.level;
    for (let tries = 0; tries < 12; tries++) {
      const ang = r(0, Math.PI * 2);
      const d = r(5, 7);
      const tx = Math.floor(p.x + Math.cos(ang) * d);
      const ty = Math.floor(p.y + Math.sin(ang) * d);
      if (!isWalkable(l, tx, ty)) continue;
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].sort(() => Math.random() - 0.5);
      for (const [dx, dy] of dirs) {
        if (![1, 2, 3].every((i) => isWalkable(l, tx + dx * i, ty + dy * i))) continue;
        const len = r(3, 5);
        const speed = r(4, 5.5);
        const k = speed / Math.hypot(dx, dy);
        this.add({ kind: 'rat', x: tx + 0.5, y: ty + 0.5, vx: dx * k, vy: dy * k, life: len / speed });
        return;
      }
    }
  }

  private spawnFirefly(w: World, warm: boolean) {
    const p = w.player;
    const life = r(7, 13);
    const ang = r(0, Math.PI * 2);
    const sp = r(0.1, 0.35);
    this.add({
      kind: 'firefly',
      x: p.x + r(-6, 6),
      y: p.y + r(-6, 6),
      z: r(10, 40),
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      life,
      t: warm ? r(0, life * 0.8) : 0,
    });
  }

  /** Two moths for each lit flame within reach of the hero. */
  private spawnMoths(w: World) {
    const a = w.area;
    const l = a.level;
    const p = w.player;
    let flames = this.flames.get(l);
    if (!flames) this.flames.set(l, (flames = l.props.filter((pr) => FLAMES[pr.kind] !== undefined)));
    if (!flames.length) return;
    for (const pr of flames) {
      if (this.list.length >= MAX_CRITTERS) return;
      if (Math.hypot(pr.x + 0.5 - p.x, pr.y + 0.5 - p.y) > MOTH_RANGE) continue;
      if (!a.def.town && !a.explored[pr.y * l.w + pr.x]) continue;
      let n = 0;
      for (const c of this.list) if (c.prop === pr) n++;
      for (; n < 2; n++) this.add({ kind: 'moth', x: pr.x + 0.5, y: pr.y + 0.5, life: Infinity, prop: pr });
    }
  }

  draw(ctx: CanvasRenderingContext2D, cam: Camera, w: World) {
    if (!this.list.length) return;
    const z = cam.zoom;
    const p = w.player;
    const light = w.area.def.light;
    ctx.save();
    for (const c of this.list) {
      const s = cam.toScreen(c.x, c.y);
      const sy = s.y - c.z * z;
      if (s.x < -30 * z || s.x > cam.w + 30 * z || sy < -30 * z || s.y > cam.h + 20 * z) continue;
      const lit = Math.max(0, Math.min(1, 1.3 - Math.hypot(c.x - p.x, c.y - p.y) / light));
      switch (c.kind) {
        case 'crow': {
          const flying = c.state === 'flee';
          const k = c.t / c.life;
          const a = lit * (flying ? Math.min(1, (1 - k) * 3) : 1);
          if (a <= 0.01) break;
          const sc = z * (flying ? 1 - 0.45 * k : 1);
          const f = c.face;
          ctx.globalCompositeOperation = 'source-over';
          // A shadow on the ground, fainter the higher it flies.
          ctx.globalAlpha = a * 0.35 * Math.max(0, 1 - c.z / 120);
          ctx.fillStyle = '#000';
          ctx.beginPath();
          ctx.ellipse(s.x, s.y, 4.5 * sc, 1.8 * sc, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = a;
          const by = sy - 3.5 * sc;
          // Pecking: the head dips to the ground now and then.
          const peck = flying ? 0 : Math.max(0, Math.sin(c.t * 5 + c.phase)) ** 6;
          const hx = s.x + f * (4 + peck) * sc;
          const hy = by - (2 - peck * 3.5) * sc;
          ctx.fillStyle = '#141216';
          if (flying) {
            // Wings first, in a path of their own so they don't cut holes in the body: a broad triangle each side
            // whose tip beats up and down.
            const flap = Math.sin(c.t * 22);
            ctx.beginPath();
            for (const side of [-1, 1]) {
              ctx.moveTo(s.x - side * 0.5 * sc, by - 2.2 * sc);
              ctx.lineTo(s.x + side * 11 * sc, by - 1.5 * sc - flap * 8 * sc);
              ctx.lineTo(s.x + side * 3.5 * sc, by + 0.8 * sc);
              ctx.closePath();
            }
            ctx.fill();
          }
          ctx.beginPath();
          ctx.ellipse(s.x, by, 4.5 * sc, 2.7 * sc, 0, 0, Math.PI * 2);
          ctx.moveTo(hx + 1.9 * sc, hy);
          ctx.arc(hx, hy, 1.9 * sc, 0, Math.PI * 2);
          // Tail, wound the same way as the body so the two don't cancel where they overlap.
          const [t1, t2] = f > 0 ? [0.5, -2.5] : [-2.5, 0.5];
          ctx.moveTo(s.x - f * 3.5 * sc, by - 1 * sc);
          ctx.lineTo(s.x - f * (t1 > 0 ? 7.5 : 8) * sc, by + t1 * sc);
          ctx.lineTo(s.x - f * (t2 > 0 ? 7.5 : 8) * sc, by + t2 * sc);
          ctx.fill();
          ctx.fillStyle = '#6a5a3a';
          ctx.beginPath();
          ctx.moveTo(hx + f * 1.5 * sc, hy - 0.6 * sc);
          ctx.lineTo(hx + f * 4 * sc, hy + 0.3 * sc);
          ctx.lineTo(hx + f * 1.5 * sc, hy + 0.8 * sc);
          ctx.fill();
          break;
        }
        case 'rat': {
          const k = c.t / c.life;
          // Rats keep to the edge of the light, so they fade a little less with distance than the weather does.
          const a = Math.min(1, lit + 0.25) * Math.min(1, k * 8, (1 - k) * 6);
          if (a <= 0.01) break;
          // Facing the way it runs, on screen.
          const ang = Math.atan2((c.vx + c.vy) * 16, (c.vx - c.vy) * 32);
          const cx = Math.cos(ang);
          const cy = Math.sin(ang);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = a;
          ctx.fillStyle = '#5c4230';
          ctx.beginPath();
          ctx.ellipse(s.x, s.y - 1.4 * z, 2.5 * z, 1.4 * z, ang, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#7a5e4e';
          ctx.lineWidth = 0.8 * z;
          ctx.beginPath();
          ctx.moveTo(s.x - cx * 2.3 * z, s.y - 1.4 * z - cy * 2.3 * z);
          ctx.lineTo(s.x - cx * 6 * z, s.y - 0.6 * z - cy * 6 * z + Math.sin(c.t * 30) * 0.8 * z);
          ctx.stroke();
          break;
        }
        case 'firefly': {
          const k = c.t / c.life;
          const a = Math.min(1, k * 5, (1 - k) * 4) * (0.3 + 0.7 * Math.max(0, Math.sin(this.time * 2 + c.phase)));
          if (a <= 0.01) break;
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = a;
          ctx.fillStyle = 'rgba(190,255,90,0.22)';
          ctx.beginPath();
          ctx.arc(s.x, sy, 4.5 * z, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgb(225,255,130)';
          ctx.beginPath();
          ctx.arc(s.x, sy, 1.5 * z, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'moth':
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = Math.min(1, c.t * 2) * (0.75 + 0.25 * Math.sin(c.t * 40 + c.phase));
          ctx.fillStyle = '#fff8e4';
          const m = Math.max(1.2, 1.2 * z);
          ctx.fillRect(s.x - m / 2, sy - m / 2, m, m);
          break;
      }
    }
    ctx.restore();
  }
}
