import { describe, expect, it } from 'vitest';
import { AREAS } from '../src/game/areas';
import { DUMMY_FADE, DUMMY_RANGE, elemDamage, type World } from '../src/game/world';
import { makeWorld, run } from './helpers';

function inTown(classId: Parameters<typeof makeWorld>[0] = 'reaver') {
  const w = makeWorld(classId, 5);
  w.enterArea('town', 'start');
  const d = w.dummyHere()!;
  expect(d, 'a dummy in town').toBeDefined();
  return { w, d };
}

describe('the training dummy', () => {
  it('stands in every town, by the smith, and nowhere else', () => {
    const w = makeWorld('reaver', 5);
    for (const a of AREAS.filter((x) => x.town)) {
      w.enterArea(a.id, 'start');
      const d = w.dummyHere()!;
      expect(d, a.id).toBeDefined();
      const smith = w.area.npcs.find((n) => n.kind === 'smith')!;
      expect(Math.hypot(d.x - smith.x, d.y - smith.y), a.id).toBeLessThan(6);
    }
    w.enterArea('cinder_fields', 'start');
    expect(w.area.monsters.some((m) => m.dummy)).toBe(false);
  });

  it('adding it changes nothing else about the world a seed makes', () => {
    const a = makeWorld('reaver', 77);
    a.enterArea('cinder_fields', 'start');
    const b = makeWorld('reaver', 77);
    b.enterArea('town', 'start');
    b.enterArea('cinder_fields', 'start');
    // The town is made in both worlds on the way in; the dummy takes no dice and no ids from the counter.
    expect(b.area.monsters.map((m) => [m.def.id, m.x, m.y])).toEqual(a.area.monsters.map((m) => [m.def.id, m.x, m.y]));
  });

  it('adds up hits over five seconds into damage a second, the top hit and the total, and never dies', () => {
    const { w, d } = inTown();
    const xp = w.char.xp;
    const gold = w.char.gold;
    // Ten hits of 100, half a second apart, and one of 400 with the last: 4.5 seconds of hitting.
    const t0 = w.time;
    for (let i = 0; i < 10; i++) {
      if (i) run(w, 0.5);
      w.damageMonster(d, elemDamage('fire', 100));
    }
    w.damageMonster(d, elemDamage('fire', 400));
    let r = w.dummyReadout()!;
    expect(r.total).toBeCloseTo(1400);
    expect(r.top).toBeCloseTo(400);
    // Under five seconds in, it is damage over the time since the first hit.
    expect(r.dps).toBeCloseTo(1400 / (w.time - t0), 0);
    // Past five seconds the first hit has dropped out of the window, but not out of the total.
    run(w, 0.6);
    r = w.dummyReadout()!;
    expect(r.dps).toBeCloseTo(1300 / 5, 0);
    expect(r.total).toBeCloseTo(1400);
    expect(d.dead).toBe(false);
    expect(d.life).toBe(d.maxLife);
    expect(w.char.xp).toBe(xp);
    expect(w.char.gold).toBe(gold);
    expect(w.area.ground.length).toBe(0);
    expect(w.area.orbs.length).toBe(0);
    expect(w.streak.n).toBe(0);
  });

  it('a killing blow leaves it standing and whole', () => {
    const { w, d } = inTown();
    w.damageMonster(d, elemDamage('phys', 1e9));
    expect(d.dead).toBe(false);
    expect(d.life).toBe(d.maxLife);
    expect(w.dummyReadout()!.top).toBeCloseTo(1e9);
  });

  it('goes quiet four seconds after the last hit, and starts again from nothing', () => {
    const { w, d } = inTown();
    w.damageMonster(d, elemDamage('fire', 50));
    run(w, DUMMY_FADE - 0.5);
    expect(w.dummyReadout()).not.toBeNull();
    run(w, 1);
    expect(w.dummyReadout()).toBeNull();
    w.damageMonster(d, elemDamage('fire', 20));
    expect(w.dummyReadout()!.total).toBeCloseTo(20);
  });

  it('counts poison as it ticks', () => {
    const { w, d } = inTown();
    w.damageMonster(d, elemDamage('poison', 60));
    run(w, 4);
    expect(w.dummyReadout()!.total).toBeGreaterThan(0);
    expect(d.life).toBe(d.maxLife);
  });

  it('lets skills be used in town only close to it, and a Hunter can shoot it', () => {
    const { w, d } = inTown('hunter');
    const p = w.player;
    expect(w.skillsAllowedAt(d.x, d.y)).toBe(true);
    expect(w.skillsAllowedAt(d.x + DUMMY_RANGE + 1, d.y)).toBe(false);
    // From across town nothing happens.
    w.cmdSkill('attack', d.x + DUMMY_RANGE + 2, d.y);
    expect(p.intent).toBeNull();
    // At the dummy, an arrow flies and lands.
    p.x = d.x - 4;
    p.y = d.y;
    let landed = false;
    run(w, 4, () => {
      if (!p.action && !p.intent) w.cmdSkill('attack', d.x, d.y, d.id);
      landed ||= !!w.dummyReadout();
    });
    expect(landed).toBe(true);
    expect(d.x).toBe(d.homeX);
  });

  it("servants keep to heel in town, but fight the dummy when the hero stands by it", () => {
    const w = makeWorld('necromancer', 5);
    w.char.level = 24;
    w.char.skills = { bone_shards: 1, grave_golem: 1 };
    w.refreshStats();
    w.player.mana = w.stats.maxMana;
    w.enterArea('cinder_fields', 'start');
    w.cmdSkill('grave_golem', w.player.x + 1, w.player.y);
    run(w, 1);
    expect(w.minions.length).toBe(1);
    w.enterArea('town', 'start');
    const d = w.dummyHere()!;
    run(w, 3);
    expect(w.dummyReadout()).toBeNull();
    w.player.x = d.x - 2;
    w.player.y = d.y;
    run(w, 6);
    expect(w.dummyReadout()?.total ?? 0).toBeGreaterThan(0);
    expect(d.dead).toBe(false);
  });

  it('does not count towards purging, stragglers or the minimap', () => {
    const { w } = inTown();
    expect(w.stragglers()).toEqual([]);
    expect(w.area.purged ?? false).toBe(false);
  });
});

export type _W = World;
