import { describe, expect, it, vi } from 'vitest';
import { addToInventory, skillLevel } from '../src/game/character';
import { itemPower, makeItem, UNIQUE_BY_ID, type Item } from '../src/game/items';
import { BROOD_EXTRA, elemDamage, FIREWALK_RADIUS, LEGION_EXTRA, SECOND_WIND_CD, SHATTER_SHARE, TRIBOLT_DAMAGE, VOLLEY_EXTRA, type Monster, type World } from '../src/game/world';
import { HEAT_MAX } from '../src/game/world';
import { SKILL_BY_ID } from '../src/game/skills';
import type { ClassId } from '../src/game/items';
import { makeWorld, nextToMonster, run } from './helpers';

/** A unique as it drops, identified, with its mods at their lowest. */
function unique(id: string, identified = true): Item {
  const u = UNIQUE_BY_ID[id];
  const it = makeItem(u.base, u.qlvl, 'unique');
  it.uniqueId = u.id;
  it.name = u.name;
  it.mods = u.mods.map((m) => ({ stat: m.stat, value: m.min }));
  it.reqLvl = 1;
  it.identified = identified;
  return it;
}

/** Puts a unique on the hero, as the inventory's equip does. */
function wear(w: World, it: Item) {
  w.char.level = 30;
  w.char.alloc = { str: 200, dex: 200, vit: 200, ene: 200 };
  expect(addToInventory(w.char, it)).toBe(true);
  expect(w.equip(it.uid)).toBeNull();
}

function world() {
  const w = makeWorld('reaver', 7);
  w.enterArea('cinder_fields', 'start');
  return w;
}

const live = (w: World) => w.area.monsters.filter((m) => !m.dead && !m.calm && !m.sub);

describe('unique powers', () => {
  it('only an identified unique has its power, and two of the same count once', () => {
    expect(itemPower(unique('cinderstep'))).toBe('firewalk');
    expect(itemPower(unique('cinderstep', false))).toBeUndefined();
    expect(itemPower(unique('ember_fang'))).toBeUndefined();
    const w = world();
    wear(w, unique('coldheart'));
    wear(w, unique('coldheart'));
    expect([...w.powers]).toEqual(['shatter']);
    w.unequip('ring1');
    w.unequip('ring2');
    expect(w.powers.size).toBe(0);
  });

  it('Cinderstep: a dodge leaves burning ground where it began', () => {
    const w = world();
    const before = w.area.hazards.length;
    w.dodgeCd = 0;
    expect(w.cmdDodge({ x: 1, y: 0 })).toBe(true);
    expect(w.area.hazards.length).toBe(before);
    wear(w, unique('cinderstep'));
    run(w, 1);
    const p = w.player;
    const from = { x: p.x, y: p.y };
    w.dodgeCd = 0;
    expect(w.cmdDodge({ x: 1, y: 0 })).toBe(true);
    const hz = w.area.hazards.at(-1)!;
    expect(w.area.hazards.length).toBe(before + 1);
    expect(hz).toMatchObject({ x: from.x, y: from.y, owner: 'player', radius: FIREWALK_RADIUS, burnDps: 6 + 2 * w.char.level });
  });

  it('Coldheart Loop: a chilled monster that dies hurts its neighbours with cold', () => {
    const w = world();
    wear(w, unique('coldheart'));
    const [a, b] = live(w);
    b.x = a.x + 1;
    b.y = a.y;
    b.res = { ...b.res, cold: 0 };
    b.maxLife = b.life = 1e6;
    a.chill = 2;
    w.damageMonster(a, elemDamage('phys', 1e7));
    expect(a.dead).toBe(true);
    run(w, 0.2);
    expect(b.life).toBeLessThan(1e6);
    expect(1e6 - b.life).toBeLessThanOrEqual(a.maxLife * SHATTER_SHARE + 1e-6);
  });

  it('Coldheart Loop: an unchilled death does nothing', () => {
    const w = world();
    wear(w, unique('coldheart'));
    const [a, b] = live(w);
    b.x = a.x + 1;
    b.y = a.y;
    b.maxLife = b.life = 1e6;
    a.chill = 0;
    w.damageMonster(a, elemDamage('phys', 1e7));
    run(w, 0.2);
    expect(b.life).toBe(1e6);
  });

  it('Knotted Vow: the first killing blow leaves a quarter of life, the next within a minute kills', () => {
    const w = world();
    wear(w, unique('knotted_vow'));
    const p = w.player;
    p.invuln = 0;
    w.damagePlayer(elemDamage('phys', 1e9), { level: 99 });
    expect(p.dead).toBe(false);
    expect(p.life).toBeCloseTo(w.stats.maxLife * 0.25);
    expect(w.area.fx.some((f) => f.kind === 'text' && f.text === 'Second Wind')).toBe(true);
    w.time += SECOND_WIND_CD - 1;
    p.invuln = 0;
    w.damagePlayer(elemDamage('phys', 1e9), { level: 99 });
    expect(p.dead).toBe(true);
  });

  it('Knotted Vow: after a minute it saves the hero again', () => {
    const w = world();
    wear(w, unique('knotted_vow'));
    const p = w.player;
    p.invuln = 0;
    w.damagePlayer(elemDamage('phys', 1e9), { level: 99 });
    w.time += SECOND_WIND_CD;
    p.invuln = 0;
    w.damagePlayer(elemDamage('phys', 1e9), { level: 99 });
    expect(p.dead).toBe(false);
  });

  it('Graspfist: the third melee blow landed in a row is a crit, and a miss starts the count again', () => {
    const w = world();
    wear(w, unique('graspfist'));
    const m: Monster = nextToMonster(w);
    m.maxLife = m.life = 1e9;
    m.res = { ...m.res, phys: 0 };
    const hit = () => {
      w.stats.crit = 0;
      w.stats.minDmg = w.stats.maxDmg = 100;
      w.stats.fireMin = w.stats.fireMax = w.stats.coldMin = w.stats.coldMax = w.stats.lightMin = w.stats.lightMax = w.stats.poisonDmg = 0;
      w.stats.ar = 1e9;
      const before = m.life;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const landed = (w as any).playerWeaponHit(m, { id: 'attack', weapon: undefined }, {}, {}) as boolean;
      return landed ? before - m.life : -1;
    };
    const first = hit();
    expect(first).toBeGreaterThan(0);
    expect(hit()).toBeCloseTo(first);
    expect(hit()).toBeCloseTo(first * 2);
    expect(hit()).toBeCloseTo(first);
    expect(w.momentum).toBe(1);
    // A miss resets the count.
    w.momentum = 2;
    m.def_ = 1e12;
    let missed = false;
    for (let i = 0; i < 200 && !missed; i++) {
      w.momentum = 2;
      w.stats.ar = 0;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      missed = !(w as any).playerWeaponHit(m, { id: 'attack' }, {}, {});
    }
    expect(missed).toBe(true);
    expect(w.momentum).toBe(0);
  });

});

/** A hero of a class with one skill learned, standing in the Cinder Fields with every monster gone. */
function caster(classId: ClassId, skill: string, lvl = 5) {
  const w = makeWorld(classId, 7);
  w.char.level = 30;
  w.char.skills = { ...w.char.skills, [skill]: lvl };
  w.refreshStats();
  w.enterArea('cinder_fields', 'start');
  w.area.monsters.length = 0;
  w.player.invuln = 999;
  w.player.mana = w.stats.maxMana = 1e4;
  return w;
}

/** Casts a skill with and without a unique worn, and returns what `measure` saw each time. */
function withAndWithout<T>(classId: ClassId, skill: string, uniqueId: string, act: (w: World) => T): [T, T] {
  const plain = caster(classId, skill);
  const a = act(plain);
  const worn = caster(classId, skill);
  wear(worn, unique(uniqueId));
  worn.char.skills[skill] = 5;
  worn.refreshStats();
  worn.player.mana = worn.stats.maxMana = 1e4;
  return [a, act(worn)];
}

describe('class powers', () => {
  it('Ironwrath: Whirlwind drags nearby enemies toward the hero as it starts', () => {
    const [plain, worn] = withAndWithout('reaver', 'whirlwind', 'ironwrath', (w) => {
      const p = w.player;
      const m = w.spawnMonster(w.area, 'imp', p.x + 3, p.y, 'normal', {});
      m.maxLife = m.life = 1e9;
      m.speed = 0;
      const before = Math.hypot(m.x - p.x, m.y - p.y);
      w.cmdSkill('whirlwind', p.x, p.y + 4);
      run(w, 0.05);
      // Measure from where the hero started: the whirl moves the hero along.
      const k = Math.hypot(m.knock.x, m.knock.y);
      return { before, k, dir: Math.sign(-m.knock.x) };
    });
    expect(plain.k).toBe(0);
    expect(worn.k).toBeGreaterThan(0);
    expect(worn.dir).toBe(1);
  });

  it('Spark of the Old Mage: Fire Bolt throws three bolts, each weaker', () => {
    const [plain, worn] = withAndWithout('arcanist', 'fire_bolt', 'spark_old_mage', (w) => {
      const spawn = vi.spyOn(w, 'spawnProjectile');
      w.cmdSkill('fire_bolt', w.player.x + 5, w.player.y);
      run(w, 0.5);
      return spawn.mock.calls.map((c) => c[0]).filter((o) => o.owner === 'player' && o.kind === 'firebolt');
    });
    expect(plain).toHaveLength(1);
    expect(worn).toHaveLength(3);
    const angs = worn.map((o) => o.ang).sort((a, b) => a - b);
    expect(angs[1] - angs[0]).toBeCloseTo(0.18, 2);
    expect(angs[2] - angs[1]).toBeCloseTo(0.18, 2);
    const fire = SKILL_BY_ID.fire_bolt.params(5);
    for (const pr of worn) expect(pr.dmg.fire).toBeLessThanOrEqual(fire.max! * 2 * TRIBOLT_DAMAGE);
  });

  it("Vael's Requiem: Multishot looses two more arrows", () => {
    const [plain, worn] = withAndWithout('hunter', 'multishot', 'vaels_requiem', (w) => {
      const spawn = vi.spyOn(w, 'spawnProjectile');
      w.cmdSkill('multishot', w.player.x + 5, w.player.y);
      run(w, 0.6);
      return { n: spawn.mock.calls.filter((c) => c[0].owner === 'player').length, count: SKILL_BY_ID.multishot.params(skillLevel(w.char, 'multishot')).count! };
    });
    expect(plain.n).toBe(plain.count);
    // The bow's +1 to Hunter skills counts too.
    expect(worn.n).toBe(worn.count + VOLLEY_EXTRA);
  });

  it('Marrowcall: two skeletons rise from one corpse, and two more can be commanded', () => {
    const [plain, worn] = withAndWithout('necromancer', 'raise_skeleton', 'marrowcall', (w) => {
      const p = w.player;
      const raise = () => {
        const m = w.spawnMonster(w.area, 'imp', p.x + 1.5, p.y, 'normal', {});
        w.damageMonster(m, elemDamage('phys', 1e9));
        run(w, 0.5);
        w.cmdSkill('raise_skeleton', m.x, m.y);
        run(w, 1);
        return w.minions.filter((mi) => mi.ally === 'skeleton' && !mi.dead).length;
      };
      const first = raise();
      for (let i = 0; i < 8; i++) raise();
      return { first, all: raise(), max: w.skeletonCount()!.max, count: SKILL_BY_ID.raise_skeleton.params(skillLevel(w.char, 'raise_skeleton')).count! };
    });
    expect(plain.first).toBe(1);
    expect(worn.first).toBe(2);
    expect(plain.max).toBe(plain.count);
    expect(worn.max).toBe(worn.count + LEGION_EXTRA);
    expect(plain.all).toBe(plain.max);
    expect(worn.all).toBe(worn.max);
  });

  it('Bellowsmaw: Slag Burst keeps half the Heat', () => {
    const [plain, worn] = withAndWithout('forgewright', 'slag_burst', 'bellowsmaw', (w) => {
      w.player.heat = HEAT_MAX * 0.8;
      w.player.heatT = 0;
      w.cmdSkill('slag_burst', w.player.x, w.player.y);
      run(w, 0.6);
      return w.player.heat;
    });
    expect(plain).toBe(0);
    expect(worn).toBeGreaterThan(HEAT_MAX * 0.8 * 0.5 - 5);
    expect(worn).toBeLessThanOrEqual(HEAT_MAX * 0.8 * 0.5);
  });

  it('Firstclaw: Congregation calls two more workers', () => {
    const [plain, worn] = withAndWithout('hiveborn', 'congregation', 'first_claw', (w) => {
      w.cmdSkill('congregation', w.player.x, w.player.y);
      run(w, 1);
      return w.minions.filter((mi) => mi.ally === 'worker' && !mi.dead).length;
    });
    expect(plain).toBeGreaterThan(0);
    expect(worn).toBe(plain + BROOD_EXTRA);
  });
});
