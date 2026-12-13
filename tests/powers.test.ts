import { describe, expect, it } from 'vitest';
import { addToInventory } from '../src/game/character';
import { itemPower, makeItem, UNIQUE_BY_ID, type Item } from '../src/game/items';
import { elemDamage, FIREWALK_RADIUS, SECOND_WIND_CD, SHATTER_SHARE, type Monster, type World } from '../src/game/world';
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
