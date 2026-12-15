import { describe, expect, it, vi } from 'vitest';
import { SKILL_BY_ID } from '../src/game/skills';
import { elemDamage, WILDFIRE_DELAY, type Monster, type World } from '../src/game/world';
import { makeWorld, run } from './helpers';

/** An Arcanist with some skills, in the Cinder Fields with every monster gone and mana to spare. */
function mage(skills: Record<string, number>) {
  const w = makeWorld('arcanist', 7);
  w.char.level = 30;
  w.char.skills = { ...w.char.skills, ...skills };
  w.refreshStats();
  w.enterArea('cinder_fields', 'start');
  w.area.monsters.length = 0;
  w.player.invuln = 999;
  w.player.mana = w.stats.maxMana = 1e4;
  return w;
}

/** A monster that does not move, fight back or resist, at an offset from the hero, standing on open ground. */
function post(w: World, dx: number, dy: number, life = 1e7): Monster {
  const p = w.player;
  const m = w.spawnMonster(w.area, 'imp', p.x + dx, p.y + dy, 'normal', {});
  expect(Math.hypot(m.x - p.x - dx, m.y - p.y - dy), 'placed where asked').toBeLessThan(0.01);
  m.maxLife = m.life = life;
  m.speed = 0;
  m.stun = 1e6;
  m.res = { phys: 0, fire: 0, cold: 0, light: 0, poison: 0 };
  return m;
}

/** A spot with open ground for some tiles to the east of the hero. */
function openRow(w: World, n = 6) {
  const l = w.area.level;
  for (let y = 2; y < l.h - 2; y++)
    for (let x = 2; x < l.w - n - 2; x++) {
      let ok = true;
      for (let i = 0; i <= n && ok; i++) for (let j = -2; j <= 2 && ok; j++) ok = l.tiles[(y + j) * l.w + x + i] === 1;
      if (ok) {
        w.player.x = x + 0.5;
        w.player.y = y + 0.5;
        return;
      }
    }
  throw new Error('no open ground');
}

const hurt = (m: Monster) => m.life < m.maxLife;

describe('the Arcanist', () => {
  it('Frost Nova is worth its mana: 90-116 cold damage for 11 mana at rank 10', () => {
    const fn = SKILL_BY_ID.frost_nova;
    expect(fn.params(1)).toMatchObject({ min: 18, max: 26 });
    expect(fn.params(10)).toMatchObject({ min: 90, max: 116 });
    expect(fn.mana(10)).toBe(11);
    expect(fn.mana(20)).toBe(16);
  });

  it('Ice Lance passes through a line of three and chills them all', () => {
    const w = mage({ frost_nova: 1, ice_lance: 5 });
    openRow(w);
    const line = [post(w, 1.5, 0), post(w, 2.5, 0), post(w, 3.5, 0)];
    w.cmdSkill('ice_lance', w.player.x + 5, w.player.y, line[0].id);
    run(w, 1);
    for (const m of line) {
      expect(hurt(m)).toBe(true);
      expect(m.chill).toBeGreaterThan(0);
    }
  });

  it('Chain Lightning leaps to two others beside its target, and hurts only one alone', () => {
    const w = mage({ charged_bolt: 1, chain_lightning: 6 });
    openRow(w);
    const t = post(w, 3, 0);
    const near = [post(w, 3, 1.2), post(w, 3, -1.2)];
    w.cmdSkill('chain_lightning', t.x, t.y, t.id);
    run(w, 1);
    for (const m of [t, ...near]) expect(hurt(m)).toBe(true);

    const w2 = mage({ charged_bolt: 1, chain_lightning: 6 });
    openRow(w2);
    const lone = post(w2, 3, 0);
    const far = post(w2, 3, 0);
    far.x += 20;
    w2.cmdSkill('chain_lightning', lone.x, lone.y, lone.id);
    run(w2, 1);
    expect(hurt(lone)).toBe(true);
    expect(hurt(far)).toBe(false);
  });

  it('Static Pulse hurts and stuns inside its radius, and not outside', () => {
    const w = mage({ charged_bolt: 1, teleport: 1, static_pulse: 3 });
    openRow(w, 8);
    const pr = SKILL_BY_ID.static_pulse.params(3);
    const inside = post(w, 2, 0);
    const outside = post(w, pr.radius! + 2, 0);
    inside.stun = outside.stun = 0;
    w.cmdSkill('static_pulse', w.player.x, w.player.y);
    run(w, 0.5);
    expect(hurt(inside)).toBe(true);
    expect(inside.stun).toBeGreaterThan(0);
    expect(hurt(outside)).toBe(false);
    expect(outside.stun).toBe(0);
  });

  it('Wildfire: a burning monster that dies hurts its neighbour; one that is not burning does not', () => {
    const w = mage({ wildfire: 5 });
    openRow(w);
    const a = post(w, 2, 0, 100);
    const b = post(w, 3, 0);
    a.burnT = 2;
    w.damageMonster(a, elemDamage('phys', 1e6));
    expect(a.dead).toBe(true);
    run(w, WILDFIRE_DELAY + 0.1);
    expect(b.maxLife - b.life).toBeCloseTo((100 * SKILL_BY_ID.wildfire.params(5).pct!) / 100);

    const c = post(w, 2, 1.5, 100);
    const d = post(w, 3, 1.5);
    c.burnT = 0;
    w.damageMonster(c, elemDamage('phys', 1e6));
    run(w, WILDFIRE_DELAY + 0.1);
    expect(hurt(d)).toBe(false);
  });

  it('Wildfire: without the skill a burning death is just a death', () => {
    const w = mage({});
    openRow(w);
    const a = post(w, 2, 0, 100);
    const b = post(w, 3, 0);
    a.burnT = 2;
    w.damageMonster(a, elemDamage('phys', 1e6));
    run(w, 0.5);
    expect(hurt(b)).toBe(false);
  });

  it('Wildfire: three burning monsters in a row all fall to one kill', () => {
    const w = mage({ wildfire: 20 });
    openRow(w, 8);
    const row = [post(w, 2, 0, 100), post(w, 3.5, 0, 30), post(w, 5, 0, 9)];
    for (const m of row) m.burnT = 3;
    w.damageMonster(row[0], elemDamage('phys', 1e6));
    run(w, 1);
    for (const m of row) expect(m.dead).toBe(true);
  });

  it('an Echo shrine does not make Wildfire burst twice', () => {
    const w = mage({ wildfire: 5 });
    openRow(w);
    w.player.buffs.shrine_echo = { t: 60, p: {} };
    const a = post(w, 2, 0, 100);
    const b = post(w, 3, 0);
    a.burnT = 2;
    const fx = vi.spyOn(w, 'fx');
    w.damageMonster(a, elemDamage('phys', 1e6));
    run(w, 1);
    expect(fx.mock.calls.filter((c) => c[0].kind === 'explosion').length).toBe(1);
    expect(b.maxLife - b.life).toBeCloseTo((100 * SKILL_BY_ID.wildfire.params(5).pct!) / 100);
  });
});
