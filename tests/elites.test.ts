import { describe, expect, it } from 'vitest';
import { MOD_LABEL, rollUniqueMods, TACTICAL_MODS, UNIQUE_MODS } from '../src/game/monsters';
import { Rng } from '../src/game/rng';
import { SKILL_BY_ID } from '../src/game/skills';
import { elemDamage, type Monster } from '../src/game/world';
import { makeWorld, nextToMonster, run } from './helpers';

function field() {
  const w = makeWorld('reaver');
  w.char.level = 20;
  w.refreshStats();
  w.enterArea('cinder_fields', 'start');
  const m = nextToMonster(w);
  // Nothing else in the way.
  for (const o of w.area.monsters) if (o !== m) o.dead = true;
  m.res = { phys: 0, fire: 0, cold: 0, light: 0, poison: 0 };
  m.life = m.maxLife = 1e6;
  m.def_ = 0;
  return { w, m };
}

function second(w: ReturnType<typeof makeWorld>, near: Monster, dx: number) {
  const o = w.area.monsters.find((x) => x !== near && x.dead && !x.superId)!;
  Object.assign(o, { dead: false, x: near.x + dx, y: near.y, mods: [], life: 1e6, maxLife: 1e6, res: { phys: 0, fire: 0, cold: 0, light: 0, poison: 0 } });
  return o;
}

describe('elite modifiers that change the fight', () => {
  it('can be rolled and are named', () => {
    for (const k of ['warder', 'splitter', 'manaburn', 'thorned'] as const) {
      expect(UNIQUE_MODS).toContain(k);
      expect(MOD_LABEL[k]).toBeTruthy();
    }
    expect([MOD_LABEL.warder, MOD_LABEL.splitter, MOD_LABEL.manaburn, MOD_LABEL.thorned]).toEqual(['Warding', 'Splitting', 'Mana Burn', 'Thorned']);
  });

  it('an elite has at most one of them, and still rolls as many modifiers as before', () => {
    const rng = new Rng(11);
    let seen = 0;
    for (let i = 0; i < 2000; i++) {
      const n = 1 + (i % 4);
      const mods = rollUniqueMods(rng, n);
      expect(mods.length).toBe(n);
      expect(new Set(mods).size).toBe(n);
      const tactical = mods.filter((m) => TACTICAL_MODS.has(m)).length;
      expect(tactical).toBeLessThanOrEqual(1);
      seen += tactical;
    }
    // They are not rare for it.
    expect(seen).toBeGreaterThan(500);
  });

  it('Warding: a monster beside a warder takes 60% of what it takes alone; the warder itself takes it all', () => {
    const { w, m } = field();
    w.player.invuln = 99;
    w.damageMonster(m, elemDamage('fire', 100));
    const alone = 1e6 - m.life;
    expect(alone).toBeCloseTo(100);
    const warder = second(w, m, 2);
    warder.mods = ['warder'];
    m.life = 1e6;
    w.damageMonster(m, elemDamage('fire', 100));
    expect(1e6 - m.life).toBeCloseTo(alone * 0.6);
    w.damageMonster(warder, elemDamage('fire', 100));
    expect(1e6 - warder.life).toBeCloseTo(100);
    // Out of reach, or dead, it protects nothing.
    warder.x = m.x + 6;
    m.life = 1e6;
    w.damageMonster(m, elemDamage('fire', 100));
    expect(1e6 - m.life).toBeCloseTo(alone);
  });

  it('Splitting: a splitter bursts into exactly two worthless copies, which do not split again', () => {
    const { w, m } = field();
    w.player.invuln = 99;
    m.mods = ['splitter'];
    m.maxLife = 400;
    m.life = 1;
    const live = () => w.area.monsters.filter((x) => !x.dead);
    w.damageMonster(m, elemDamage('fire', 10));
    expect(m.dead).toBe(true);
    const copies = live();
    expect(copies.length).toBe(2);
    for (const c of copies) {
      expect(c.def.id).toBe(m.def.id);
      expect(c.mods).toEqual([]);
      expect(c.rarity).toBe('normal');
      expect(c.maxLife).toBeCloseTo(400 * 0.35);
      expect(c.xp).toBe(0);
    }
    // (Clearing the area would purge it, which pays experience of its own.)
    w.area.purged = true;
    const xp = w.char.xp;
    const ground = w.area.ground.length;
    for (const c of copies) w.damageMonster(c, elemDamage('fire', 1e6));
    expect(live().length).toBe(0);
    expect(w.char.xp).toBe(xp);
    expect(w.area.ground.length).toBe(ground);
  });

  it('Mana Burn: a landed hit takes 12% of maximum mana', () => {
    const { w, m } = field();
    m.mods = ['manaburn'];
    w.player.mana = w.stats.maxMana;
    w.player.life = 1e6;
    w.damagePlayer(elemDamage('phys', 1), { level: 1, source: m, melee: true });
    expect(w.player.mana).toBeCloseTo(w.stats.maxMana * 0.88);
  });

  it('Thorned: a melee blow hurts the hero back, a missile does not', () => {
    const { w, m } = field();
    m.mods = ['thorned'];
    m.def_ = -1e6;
    w.stats.dmgReduce = 0;
    w.stats.physReduce = 0;
    w.player.life = w.stats.maxLife;
    w.player.invuln = 0;
    // A melee blow through the hero's swing.
    (w as any).playerWeaponHit(m, SKILL_BY_ID.attack, {}, {});
    expect(m.life).toBeLessThan(1e6);
    expect(w.player.life).toBeLessThan(w.stats.maxLife);
    // A missile (or any damage not from a weapon swing) is not returned.
    w.player.life = w.stats.maxLife;
    w.damageMonster(m, elemDamage('fire', 500));
    run(w, 0.05);
    expect(w.player.life).toBeCloseTo(w.stats.maxLife, 0);
  });

  it('Thorned: a calm boss in a sealed hall returns nothing, since it takes nothing', () => {
    const w = makeWorld('reaver');
    w.enterArea('sunken_chapel', 'start');
    const boss = w.area.monsters.find((x) => x.id === w.area.arena!.bossId)!;
    boss.mods = ['thorned'];
    w.player.x = boss.x - 1;
    w.player.y = boss.y;
    const life = w.player.life;
    expect((w as any).playerWeaponHit(boss, SKILL_BY_ID.attack, {}, {})).toBe(false);
    expect(w.player.life).toBe(life);
  });
});
