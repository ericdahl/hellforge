import { describe, expect, it } from 'vitest';
import type { ClassId } from '../src/game/items';
import { nearestFloor } from '../src/game/map';
import { type Monster, type World } from '../src/game/world';
import { makeWorld, run } from './helpers';

// Issue #39: a monster standing on the hero's exact spot (dx = dy = 0) must not leave both unable to hurt each other.

/** A new hero alone at the start of an area, with nothing else alive near them. */
function alone(area = 'cinder_fields', cls: ClassId = 'reaver') {
  const w = makeWorld(cls);
  w.enterArea(area, 'start');
  w.area.monsters = [];
  w.player.life = w.stats.maxLife;
  w.player.invuln = 0;
  return w;
}

function bodies(w: World) {
  return [w.player, ...w.area.monsters, ...w.minions];
}

function expectFinite(w: World) {
  for (const b of bodies(w)) {
    expect(Number.isFinite(b.x), 'x').toBe(true);
    expect(Number.isFinite(b.y), 'y').toBe(true);
    expect(Number.isFinite(b.facing), 'facing').toBe(true);
  }
  for (const pr of w.area.projectiles) expect(Number.isFinite(pr.x) && Number.isFinite(pr.y), 'projectile').toBe(true);
}

/** Runs the world with the hero swinging (or shooting) at `m` whenever they are free to. */
function fight(w: World, m: Monster, seconds: number, skill = 'attack') {
  run(w, seconds, () => {
    if (!m.dead && !w.player.action && !w.player.intent) w.cmdSkill(skill, m.x, m.y, m.id);
    expectFinite(w);
  });
}

/**
 * Runs the world with the hero standing still and kept alive, so only the monster acts, until the hero is hurt.
 * Returns whether they were. Stopping at the first wound keeps a later blow bigger than the hero's life from
 * killing them before the test goes on.
 */
function stand(w: World, seconds: number) {
  const p = w.player;
  p.invuln = 0;
  for (let t = 0; t < seconds; t += 1 / 30) {
    expectFinite(w);
    p.life = w.stats.maxLife;
    w.step(1 / 30);
    if (p.life < w.stats.maxLife || p.dead) return true;
  }
  return false;
}

function onHero(w: World, id: string) {
  const p = w.player;
  const m = w.spawnMonster(w.area, id, p.x, p.y, 'normal', { level: 1 });
  m.alert = true;
  return m;
}

describe('a monster on the hero’s exact spot', () => {
  it('can be hurt by the hero (monster spawned on the hero)', () => {
    const w = alone();
    const m = onHero(w, 'skeleton');
    expect([m.x, m.y]).toEqual([w.player.x, w.player.y]);
    w.player.invuln = 999;
    fight(w, m, 10);
    expect(m.dead || m.life < m.maxLife).toBe(true);
  });

  it('can hurt the hero (monster spawned on the hero)', () => {
    const w = alone();
    onHero(w, 'skeleton');
    expect(stand(w, 10)).toBe(true);
  });

  it('fights on when the hero is moved onto the monster', () => {
    const w = alone();
    const p = w.player;
    const m = w.spawnMonster(w.area, 'skeleton', p.x + 2, p.y, 'normal', { level: 1 });
    run(w, 0.1);
    p.x = m.x;
    p.y = m.y;
    m.alert = true;
    expect(stand(w, 5)).toBe(true);
    w.player.invuln = 999;
    p.x = m.x;
    p.y = m.y;
    fight(w, m, 10);
    expect(m.dead || m.life < m.maxLife).toBe(true);
  });

  it('a ranged monster on the hero can shoot and be hit', () => {
    const w = alone();
    const m = onHero(w, 'archer');
    expect(stand(w, 10)).toBe(true);
    w.player.invuln = 999;
    w.player.x = m.x;
    w.player.y = m.y;
    fight(w, m, 10);
    expect(m.dead || m.life < m.maxLife).toBe(true);
  });

  it('a monster on a Hunter’s spot can be shot', () => {
    const w = alone('cinder_fields', 'hunter');
    const m = onHero(w, 'skeleton');
    w.player.invuln = 999;
    fight(w, m, 10);
    expect(m.dead || m.life < m.maxLife).toBe(true);
  });

  it('a hall boss on the hero’s spot fights and can be hurt', () => {
    const w = makeWorld('reaver');
    w.char.level = 30;
    w.refreshStats();
    w.enterArea('hellforge', 'start');
    expect(w.enterHall()).toBe(true);
    const boss = w.area.monsters.find((m) => m.id === w.area.arena!.bossId)!;
    expect(boss.calm).toBeFalsy();
    w.player.x = boss.x;
    w.player.y = boss.y;
    expect(stand(w, 10)).toBe(true);
    w.player.invuln = 999;
    w.player.x = boss.x;
    w.player.y = boss.y;
    const before = boss.life;
    fight(w, boss, 10);
    expect(boss.life).toBeLessThan(before);
  });
});

describe('other bodies on one spot', () => {
  it('two monsters spawned on the same point are pushed apart and both still fight', () => {
    const w = alone();
    const p = w.player;
    const at = nearestFloor(w.area.level, { x: p.x, y: p.y - 3 });
    const a = w.spawnMonster(w.area, 'skeleton', at.x + 0.5, at.y + 0.5, 'normal', { level: 1 });
    const b = w.spawnMonster(w.area, 'skeleton', at.x + 0.5, at.y + 0.5, 'normal', { level: 1 });
    a.alert = b.alert = true;
    run(w, 0.1);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.05);
    expect(stand(w, 10)).toBe(true);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.05);
  });

  it('a hireling on the hero’s spot still fights', () => {
    const w = alone();
    w.char.gold = 1e6;
    expect(w.hire('guard')).toBeNull();
    const mi = w.hirelingMinion()!;
    mi.x = w.player.x;
    mi.y = w.player.y;
    const m = w.spawnMonster(w.area, 'skeleton', w.player.x + 2, w.player.y, 'normal', { level: 1 });
    m.alert = true;
    w.player.invuln = 999;
    stand(w, 10);
    expect(m.dead || m.life < m.maxLife).toBe(true);
  });

  it('a monster on the hero and their hireling at once fights on', () => {
    const w = alone();
    w.char.gold = 1e6;
    expect(w.hire('guard')).toBeNull();
    const mi = w.hirelingMinion()!;
    const m = onHero(w, 'skeleton');
    mi.x = m.x;
    mi.y = m.y;
    w.player.invuln = 999;
    stand(w, 10);
    expect(m.dead || m.life < m.maxLife).toBe(true);
  });
});
