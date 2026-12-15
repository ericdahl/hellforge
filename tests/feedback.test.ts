import { describe, expect, it } from 'vitest';
import { deathKindOf, elemDamage } from '../src/game/world';
import { WALL } from '../src/game/map';
import { makeWorld, nextToMonster, run } from './helpers';

const res = { phys: 0, fire: 0, cold: 0, light: 0, poison: 0 };

describe('hit feedback', () => {
  it('the killing blow picks the death', () => {
    expect(deathKindOf(elemDamage('cold', 50), res, false)).toBe('shatter');
    expect(deathKindOf(elemDamage('fire', 50), res, false)).toBe('burn');
    expect(deathKindOf(elemDamage('light', 50), res, false)).toBe('shock');
    expect(deathKindOf(elemDamage('phys', 50), res, false)).toBe('normal');
    expect(deathKindOf(elemDamage('phys', 50), res, true)).toBe('gib');
    // Resistances count: a fire-immune monster killed by a fire+cold blow shatters.
    expect(deathKindOf({ phys: 0, fire: 60, cold: 20, light: 0, poison: 0 }, { ...res, fire: 100 }, false)).toBe('shatter');
  });

  it('crits and big kills ask for a freeze frame and shake; poison kills melt', () => {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    const m = nextToMonster(w);
    m.life = m.maxLife = 1000;
    w.events.length = 0;
    w.damageMonster(m, elemDamage('phys', 10), { crit: true });
    expect(w.events.some((e) => e.type === 'hitstop')).toBe(true);
    expect(w.area.fx.some((f) => f.kind === 'text' && f.text === '10!' && f.size)).toBe(true);
    w.events.length = 0;
    w.damageMonster(m, elemDamage('phys', 10));
    expect(w.events.some((e) => e.type === 'hitstop')).toBe(false);
    m.life = 1;
    m.poison = { dps: 50, t: 3 };
    w.player.invuln = 99;
    for (let i = 0; i < 10; i++) w.step(1 / 30);
    expect(m.dead).toBe(true);
    expect(m.deathKind).toBe('melt');
  });

  it('frozen corpses shatter and cannot be raised', () => {
    const w = makeWorld('necromancer');
    w.enterArea('cinder_fields', 'start');
    const m = nextToMonster(w);
    m.res.cold = 0;
    w.damageMonster(m, elemDamage('cold', 1e6));
    expect(m.deathKind).toBe('shatter');
    expect(w.area.fx.some((f) => f.kind === 'shatter')).toBe(true);
    expect(w.findCorpse(m.x, m.y, 0.5)).toBeNull();
  });
});

describe("the hero's death", () => {
  function killed() {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    nextToMonster(w);
    w.events.length = 0;
    w.damagePlayer(elemDamage('phys', 1e9), { level: 99 });
    expect(w.player.dead).toBe(true);
    return w;
  }

  it('starts the fall clock at 0, runs it while dead, and resets it on respawn', () => {
    const w = killed();
    expect(w.player.deadT).toBe(0);
    run(w, 0.5);
    expect(w.player.deadT).toBeCloseTo(0.5, 1);
    w.respawn();
    expect(w.player.deadT).toBe(0);
    run(w, 0.5);
    expect(w.player.deadT).toBe(0);
  });

  it('has a sound of its own, a freeze frame and one shake, and not a monster death sound', () => {
    const w = killed();
    const sounds = w.events.filter((e) => e.type === 'sound').map((e) => (e as { id: string }).id);
    expect(sounds).toContain('herodeath');
    expect(sounds).not.toContain('death');
    expect(w.events.some((e) => e.type === 'hitstop' && e.t === 0.12)).toBe(true);
    expect(w.events.filter((e) => e.type === 'shake' && e.amount === 6)).toHaveLength(1);
    expect(w.events.some((e) => e.type === 'death')).toBe(true);
  });

  it('looks the same in hardcore', () => {
    const w = makeWorld('reaver');
    w.char.hardcore = true;
    w.enterArea('cinder_fields', 'start');
    nextToMonster(w);
    w.events.length = 0;
    w.damagePlayer(elemDamage('phys', 1e9), { level: 99 });
    expect(w.char.dead).toBe(true);
    expect(w.events.some((e) => e.type === 'sound' && e.id === 'herodeath')).toBe(true);
    run(w, 0.5);
    expect(w.player.deadT).toBeGreaterThan(0.4);
  });
});

describe('footsteps', () => {
  function steps(w: ReturnType<typeof makeWorld>) {
    return w.events.filter((e) => e.type === 'sound' && e.id === 'step').length;
  }
  function walk(dt: number, seconds = 3) {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    w.area.monsters.length = 0;
    w.events.length = 0;
    w.player.moveDir = { x: 1, y: 0 };
    for (let t = 0; t < seconds - 1e-9; t += dt) w.step(dt);
    return steps(w);
  }

  it('lands a foot every so often while walking, the same at any frame rate', () => {
    const slow = walk(1 / 30);
    expect(slow).toBeGreaterThanOrEqual(6);
    expect(slow).toBeLessThanOrEqual(16);
    expect(walk(1 / 120)).toBe(slow);
  });

  it('makes no sound standing still', () => {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    w.area.monsters.length = 0;
    w.events.length = 0;
    run(w, 3);
    expect(steps(w)).toBe(0);
  });

  it('makes no sound while dodging', () => {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    w.area.monsters.length = 0;
    w.player.walk = Math.PI / 3.2 - 0.001; // a foot is about to land
    w.events.length = 0;
    expect(w.cmdDodge({ x: 1, y: 0 })).toBe(true);
    while (w.player.action) w.step(1 / 60);
    expect(steps(w)).toBe(0);
  });

  it('makes no sound once dead', () => {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    w.area.monsters.length = 0;
    w.player.moveDir = { x: 1, y: 0 };
    w.player.invuln = 0;
    w.damagePlayer(elemDamage('phys', 1e9), { level: 99 });
    expect(w.player.dead).toBe(true);
    w.events.length = 0;
    run(w, 3);
    expect(steps(w)).toBe(0);
  });
});

describe('the recap of the last hits', () => {
  function world() {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    const m = nextToMonster(w);
    w.player.life = 1e6;
    w.stats.maxLife = 1e6;
    return { w, m };
  }

  it('keeps the hits taken, newest last, with who dealt them, how much and of what', () => {
    const { w, m } = world();
    const [a, b] = [m, ...w.area.monsters.filter((x) => x !== m && !x.dead)];
    const c = w.area.monsters.find((x) => x !== a && x !== b && !x.dead)!;
    c.mods = ['fireEnch'];
    w.damagePlayer(elemDamage('phys', 10), { level: 1, source: a });
    w.damagePlayer({ phys: 3, fire: 20, cold: 0, light: 0, poison: 0 }, { level: 1, source: b });
    w.damagePlayer(elemDamage('cold', 30), { level: 1, source: c });
    const hits = w.recentHits;
    expect(hits.map((x) => x.name)).toEqual([a.name, b.name, c.name]);
    expect(hits.map((x) => x.kind)).toEqual(['phys', 'fire', 'cold']);
    expect(hits[0].amount).toBeGreaterThan(0);
    expect(hits[1].amount).toBeGreaterThan(hits[0].amount);
    expect(hits[2].mods).toEqual(['fireEnch']);
  });

  it('never holds more than five, names what is no monster, and is empty after respawn', () => {
    const { w } = world();
    for (let i = 0; i < 7; i++) w.damagePlayer(elemDamage('phys', 10 + i), { level: 1, label: `Trap ${i}` });
    expect(w.recentHits.map((x) => x.name)).toEqual(['Trap 2', 'Trap 3', 'Trap 4', 'Trap 5', 'Trap 6']);
    w.damagePlayer(elemDamage('fire', 10), { level: 1 });
    expect(w.recentHits.at(-1)!.name).toBe('Burning');
    w.player.life = 1;
    w.damagePlayer(elemDamage('phys', 1e9), { level: 1, label: 'A trap' });
    expect(w.player.dead).toBe(true);
    expect(w.recentHits.at(-1)!.name).toBe('A trap');
    w.respawn();
    expect(w.recentHits).toEqual([]);
  });

  it('a hit that is soaked entirely is not kept', () => {
    const { w } = world();
    w.player.invuln = 1;
    w.damagePlayer(elemDamage('phys', 10), { level: 1, label: 'x' });
    expect(w.recentHits).toEqual([]);
  });

  it('poison that kills is the last line', () => {
    const { w } = world();
    w.player.life = 5;
    w.player.poison = { dps: 50, t: 3 };
    for (let i = 0; i < 30 && !w.player.dead; i++) w.step(1 / 30);
    expect(w.player.dead).toBe(true);
    expect(w.recentHits.at(-1)).toMatchObject({ name: 'Poison', kind: 'poison' });
  });
});

describe('saying why nothing happened', () => {
  const msgs = (w: ReturnType<typeof makeWorld>) => w.events.filter((e) => e.type === 'msg').map((e) => (e as { text: string }).text);

  it('a skill in town says skills sleep there, once in a while', () => {
    const w = makeWorld('reaver');
    expect(w.inTown).toBe(true);
    w.events.length = 0;
    w.cmdSkill('attack', w.player.x + 1, w.player.y);
    w.cmdAutoSkill('attack');
    expect(msgs(w).filter((t) => t.startsWith('Skills sleep in town')).length).toBe(1);
    expect(w.player.intent).toBeFalsy();
  });

  it('an empty potion slot says so, and nothing is drunk', () => {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    for (const k of Object.keys(w.char.potions)) w.char.potions[k] = 0;
    w.events.length = 0;
    expect(w.usePotion('hp')).toBe(false);
    expect(w.usePotion('mp')).toBe(false);
    expect(w.usePotion('rejuv')).toBe(false);
    expect(msgs(w)).toEqual(['No health potions left', 'No mana potions left', 'No rejuvenation potions left']);
  });

  it('a Teleport with no floor to land on says so and costs nothing', () => {
    const w = makeWorld('arcanist');
    w.char.skills.teleport = 5;
    w.enterArea('cinder_fields', 'start');
    w.refreshStats();
    const p = w.player;
    // Wall the hero in: every tile out to beyond Teleport's range is solid.
    const l = w.area.level;
    const cx = Math.floor(p.x), cy = Math.floor(p.y);
    for (let y = cy - 16; y <= cy + 16; y++) for (let x = cx - 16; x <= cx + 16; x++) {
      if ((x !== cx || y !== cy) && x >= 0 && y >= 0 && x < l.w && y < l.h) l.tiles[y * l.w + x] = WALL;
    }
    p.mana = w.stats.maxMana;
    const before = { x: p.x, y: p.y };
    w.events.length = 0;
    w.cmdSkill('teleport', p.x + 6, p.y);
    run(w, 0.5);
    expect(msgs(w)).toContain('Nowhere to land');
    expect(p.mana).toBeCloseTo(w.stats.maxMana);
    expect({ x: p.x, y: p.y }).toEqual(before);
  });
});
