import { describe, expect, it, vi } from 'vitest';
import { AREAS } from '../src/game/areas';
import { floodDistances, isWalkable } from '../src/game/map';
import { baseOf } from '../src/game/items';
import { MOD_LABEL, TACTICAL_MODS, UNIQUE_MODS } from '../src/game/monsters';
import { lineOfSight } from '../src/game/path';
import { DODGE_COOLDOWN, ECHO_DELAY, elemDamage, ENTRY_CLEAR, NEMESIS_BOOST, NEMESIS_MAX_MODS, SHRINE_KINDS, SPREE_TIERS, SPREE_WINDOW, type ShrineKind, type World } from '../src/game/world';
import { makeWorld, nextToMonster, run } from './helpers';

const BIG = elemDamage('phys', 1e7);

function announced(w: World, text: string) {
  return w.events.some((e) => e.type === 'announce' && e.text === text);
}

/** A world standing in an area that has a Tithe Imp in it. */
function worldWithThief() {
  for (let seed = 1; seed < 40; seed++) {
    const w = makeWorld('reaver', seed);
    w.enterArea('cinder_fields', 'start');
    const imp = w.area.monsters.find((m) => m.thief);
    if (imp) return { w, imp };
  }
  throw new Error('no Tithe Imp in forty seeds');
}

describe('dodge', () => {
  it('rolls the hero out of the way, untouchable, and then cools down', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const p = w.player;
    p.invuln = 0;
    // Find a direction with open ground.
    const from = { x: p.x, y: p.y };
    let moved = 0;
    for (const dir of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
      w.dodgeCd = 0;
      p.x = from.x;
      p.y = from.y;
      expect(w.cmdDodge(dir)).toBe(true);
      expect(p.invuln).toBeGreaterThan(0);
      const life = p.life;
      w.damagePlayer(elemDamage('fire', 50), { level: 1 });
      expect(p.life).toBe(life);
      run(w, 0.4);
      moved = Math.max(moved, Math.hypot(p.x - from.x, p.y - from.y));
    }
    expect(moved).toBeGreaterThan(2);
    expect(p.action).toBeNull();
    expect(w.dodgeCd).toBeGreaterThan(0);
    expect(w.cmdDodge({ x: 1, y: 0 })).toBe(false);
    run(w, DODGE_COOLDOWN);
    expect(w.cmdDodge({ x: 1, y: 0 })).toBe(true);
  });

  it('cuts a swing short', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const m = nextToMonster(w);
    w.cmdSkill('attack', m.x, m.y, m.id);
    run(w, 0.1);
    expect(w.player.action?.kind).toBe('melee');
    expect(w.cmdDodge()).toBe(true);
    expect(w.player.action?.kind).toBe('dodge');
  });
});

describe('sprees', () => {
  it('quick kills climb the ranks, speed the hero up and are worth more', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const speed = w.stats.moveSpeed;
    const ms = w.area.monsters.filter((m) => !m.thief);
    for (const m of ms.slice(0, 4)) w.damageMonster(m, BIG);
    expect(w.streak.n).toBe(4);
    expect(w.spreeTier()).toBeNull();
    w.damageMonster(ms[4], BIG);
    expect(w.spreeTier()?.title).toBe(SPREE_TIERS[0].title);
    expect(announced(w, SPREE_TIERS[0].title)).toBe(true);
    expect(w.stats.moveSpeed).toBeGreaterThan(speed);
    for (const m of ms.slice(5, 10)) w.damageMonster(m, BIG);
    expect(w.spreeTier()?.title).toBe(SPREE_TIERS[1].title);
    // Let it lapse.
    run(w, SPREE_WINDOW + 0.2);
    expect(w.streak.n).toBe(0);
    expect(w.stats.moveSpeed).toBeCloseTo(speed);
    expect(w.char.bestSpree).toBe(10);
  });

  it('a slow kill does not start one', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const ms = w.area.monsters.filter((m) => !m.thief);
    for (const m of ms.slice(0, 8)) {
      w.damageMonster(m, BIG);
      w.player.invuln = 99;
      run(w, SPREE_WINDOW + 0.2);
    }
    expect(w.char.bestSpree).toBeUndefined();
  });
});

describe('soul orbs', () => {
  it('elites leave orbs that heal on touch and wait for a hero who is unhurt', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const m = nextToMonster(w);
    const elite = w.spawnMonster(w.area, 'ghoul', m.x, m.y, 'unique', { mods: ['extraLife'], name: 'Test the Vile' });
    w.damageMonster(elite, BIG);
    expect(w.area.orbs).toHaveLength(2);
    expect(w.area.orbs.map((o) => o.kind).sort()).toEqual(['life', 'mana']);
    const p = w.player;
    p.invuln = 99;
    const life = w.area.orbs.find((o) => o.kind === 'life')!;
    w.area.orbs = [life];
    w.area.monsters.forEach((x) => (x.alert = false));
    p.x = life.x;
    p.y = life.y;
    p.life = w.stats.maxLife;
    run(w, 1);
    expect(w.area.orbs).toHaveLength(1);
    p.life = 1;
    run(w, 2);
    expect(w.area.orbs).toHaveLength(0);
    expect(p.life).toBeGreaterThan(w.stats.maxLife * 0.2);
  });
});

describe('the Tithe Imp', () => {
  it('never hides in the Hollow Cave, where every creature must die', () => {
    for (let seed = 1; seed < 25; seed++) {
      const w = makeWorld('reaver', seed);
      w.enterArea('hollow_cave', 'start');
      expect(w.area.monsters.some((m) => m.thief)).toBe(false);
    }
  });

  it('sheds gold when struck and spills a hoard when killed', () => {
    const { w, imp } = worldWithThief();
    const gold = () => w.area.ground.filter((g) => g.gold).length;
    w.damageMonster(imp, elemDamage('phys', 1));
    expect(gold()).toBe(1);
    w.damageMonster(imp, BIG);
    expect(imp.dead).toBe(true);
    expect(gold()).toBeGreaterThanOrEqual(11);
    expect(announced(w, 'Jackpot!')).toBe(true);
    expect(w.char.tithes).toBe(1);
  });

  it('runs once it is seen, and is gone if it is not caught', () => {
    const { w, imp } = worldWithThief();
    const p = w.player;
    p.invuln = 1e6;
    for (const m of w.area.monsters) if (m !== imp) m.dead = true;
    p.x = imp.x + 1;
    p.y = imp.y;
    const start = { x: imp.x, y: imp.y };
    run(w, 6);
    expect(imp.thief!.started).toBe(true);
    expect(Math.hypot(imp.x - start.x, imp.y - start.y)).toBeGreaterThan(5);
    run(w, 12);
    expect(w.area.monsters.includes(imp)).toBe(false);
    expect(w.char.tithes).toBeUndefined();
  });
});

describe('shrines', () => {
  function shrine(w: World, kind: ShrineKind) {
    const m = nextToMonster(w);
    const o = { id: 99990, x: w.player.x, y: w.player.y, kind: 'shrine' as const, used: false, shrine: kind };
    w.area.objects.push(o);
    w.cmdInteract({ kind: 'object', id: o.id });
    run(w, 0.5);
    expect(o.used).toBe(true);
    return { o, m };
  }

  it('a cursed shrine calls three waves and then pays out', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    w.player.invuln = 1e6;
    const before = w.area.ground.length;
    shrine(w, 'cursed');
    expect(announced(w, 'Ambush!')).toBe(true);
    for (let wave = 1; wave <= 3; wave++) {
      const pack = w.area.monsters.filter((m) => m.ambush !== undefined && !m.dead);
      expect(pack.length).toBeGreaterThan(2);
      expect(pack.every((m) => m.alert)).toBe(true);
      if (wave === 3) expect(pack.some((m) => m.rarity === 'unique')).toBe(true);
      for (const m of pack) w.damageMonster(m, BIG);
      w.events.length = wave === 3 ? w.events.length : 0;
      run(w, 2);
    }
    expect(announced(w, 'Curse Broken')).toBe(true);
    expect(w.area.monsters.some((m) => m.ambush !== undefined && !m.dead)).toBe(false);
    expect(w.area.ground.length).toBeGreaterThan(before);
  });

  it('a storm shrine strikes nearby monsters on its own', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    w.player.invuln = 1e6;
    const { m } = shrine(w, 'storm');
    m.life = m.maxLife = 1e6;
    run(w, 3);
    expect(m.life).toBeLessThan(m.maxLife);
  });

  it('a fleet shrine quickens the hero', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    w.player.invuln = 1e6;
    const speed = w.stats.moveSpeed;
    shrine(w, 'haste');
    expect(w.stats.moveSpeed).toBeGreaterThan(speed);
  });

  /** An arcanist next to a monster that stands still and cannot die, with a Fire Bolt ready and full mana. */
  function arcanist(kind: ShrineKind, seed = 1234) {
    const w = makeWorld('arcanist', seed);
    w.enterArea('cinder_fields', 'start');
    w.player.invuln = 1e6;
    const { o, m } = shrine(w, kind);
    m.life = m.maxLife = 1e6;
    m.stun = 1e6;
    w.player.mana = w.stats.maxMana;
    return { w, o, m };
  }

  /** Casts a Fire Bolt at a monster and waits for it to go off. */
  function bolt(w: World, m: { x: number; y: number; id: number }) {
    w.player.action = null;
    w.cmdSkill('fire_bolt', m.x, m.y, m.id);
    w.step(1 / 30);
  }

  it('there are eleven shrines, and the new ones can turn up in a level', () => {
    expect(SHRINE_KINDS).toEqual(expect.arrayContaining(['clarity', 'gem', 'echo']));
    expect(SHRINE_KINDS).toHaveLength(11);
  });

  it('a clarity shrine makes skills free for forty seconds', () => {
    const { w, m } = arcanist('clarity');
    const p = w.player;
    expect(p.buffs.shrine_clarity.t).toBeGreaterThan(39);
    const max = w.stats.maxMana;
    bolt(w, m);
    expect(p.action?.skill).toBe('fire_bolt');
    expect(p.mana).toBe(max);
    // Even with an empty pool.
    run(w, 1);
    p.mana = 0;
    bolt(w, m);
    expect(p.action?.skill).toBe('fire_bolt');
    run(w, 40, () => (p.life = w.stats.maxLife));
    expect(p.buffs.shrine_clarity).toBeUndefined();
    p.mana = max;
    bolt(w, m);
    expect(p.action?.skill).toBe('fire_bolt');
    expect(p.mana).toBeLessThan(max - 2);
  });

  it('a gem shrine leaves exactly three gems, as fine as the area allows, the same for the same seed', () => {
    const gems = (seed: number) => {
      const w = makeWorld('reaver', seed);
      w.enterArea('cinder_fields', 'start');
      w.player.invuln = 1e6;
      const before = w.area.ground.length;
      shrine(w, 'gem');
      const added = w.area.ground.slice(before);
      expect(added).toHaveLength(3);
      expect(added.every((g) => g.item && baseOf(g.item).kind === 'gem')).toBe(true);
      expect(w.player.buffs.shrine_gem).toBeUndefined();
      return added.map((g) => g.item!.base);
    };
    const a = gems(7);
    // Cinder Fields is a low area: chipped or flawed gems, never better.
    for (const id of a) expect(Number(id.split('_')[2])).toBeLessThanOrEqual(2);
    expect(gems(7)).toEqual(a);
  });

  it('an echo shrine casts each skill again 0.4 s later, free and at half damage, and never echoes an echo', () => {
    const { w, m } = arcanist('echo');
    const p = w.player;
    // Every roll lands in the middle, so the two bolts can be compared.
    vi.spyOn(w.rng, 'range').mockImplementation((a: number, b: number) => (a + b) / 2);
    const bolts: { t: number; fire: number }[] = [];
    const spawn = w.spawnProjectile.bind(w);
    w.spawnProjectile = (o) => {
      spawn(o);
      const pr = w.area.projectiles[w.area.projectiles.length - 1];
      if (pr.owner === 'player') bolts.push({ t: w.time, fire: pr.dmg.fire });
    };
    const hits: number[] = [];
    let life = m.life;
    const max = w.stats.maxMana;
    bolt(w, m);
    expect(p.mana).toBeLessThan(max - 2);
    // The echo is free: it goes off with nothing in the pool.
    p.mana = 0;
    run(w, 2, () => {
      p.life = w.stats.maxLife;
      if (m.life < life) hits.push(life - m.life), (life = m.life);
    });
    if (m.life < life) hits.push(life - m.life);
    expect(bolts).toHaveLength(2);
    expect(bolts[1].t - bolts[0].t).toBeCloseTo(ECHO_DELAY, 1);
    expect(bolts[1].fire).toBeCloseTo(bolts[0].fire / 2);
    expect(hits).toHaveLength(2);
    expect(hits[1]).toBeCloseTo(hits[0] / 2);
  });

  it('an echo shrine does not copy the dodge roll, a town portal or a plain attack', () => {
    const { w, m } = arcanist('echo');
    const queued = () => (w as unknown as { echoes: unknown[] }).echoes.length;
    expect(w.cmdDodge({ x: 1, y: 0 })).toBe(true);
    run(w, 1);
    expect(queued()).toBe(0);
    expect(w.castTownPortal()).toBe(true);
    run(w, 0.2);
    expect(queued()).toBe(0);
    w.cmdSkill('attack', m.x, m.y, m.id);
    run(w, 0.2, () => expect(queued()).toBe(0));
  });
});

describe('elite modifiers', () => {
  it('every modifier has a label', () => {
    for (const m of UNIQUE_MODS) expect(MOD_LABEL[m]).toBeTruthy();
  });

  it('a Lightning Enchanted elite throws sparks when struck', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const m = nextToMonster(w);
    const e = w.spawnMonster(w.area, 'ghoul', m.x, m.y, 'unique', { mods: ['lightEnch'] });
    w.damageMonster(e, elemDamage('phys', 1));
    expect(w.area.projectiles.filter((p) => p.owner === 'monster' && p.srcId === e.id)).toHaveLength(6);
    // Not again straight away.
    w.damageMonster(e, elemDamage('phys', 1));
    expect(w.area.projectiles.filter((p) => p.srcId === e.id)).toHaveLength(6);
  });

  it('a Bombardier marks the ground and a Teleporter closes the distance', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const p = w.player;
    p.invuln = 1e6;
    for (const m of w.area.monsters) m.dead = true;
    const spot = (d: number) => {
      for (let a = 0; a < 6.3; a += 0.4) {
        const x = p.x + Math.cos(a) * d;
        const y = p.y + Math.sin(a) * d;
        if (isWalkable(w.area.level, x, y) && lineOfSight(w.area.level, { x, y }, p)) return { x, y };
      }
      throw new Error('no floor');
    };
    const s1 = spot(5);
    const bomber = w.spawnMonster(w.area, 'ghoul', s1.x, s1.y, 'unique', { mods: ['mortar'] });
    bomber.alert = true;
    let marks = 0;
    run(w, 4, () => (marks = Math.max(marks, w.area.hazards.length)));
    expect(marks).toBeGreaterThanOrEqual(2);
    bomber.dead = true;
    const s2 = spot(6);
    const blinker = w.spawnMonster(w.area, 'ghoul', s2.x, s2.y, 'unique', { mods: ['teleport'] });
    blinker.alert = true;
    blinker.speed = 0.01;
    let near = false;
    run(w, 20, () => (near ||= Math.hypot(blinker.x - p.x, blinker.y - p.y) < 2.2));
    expect(near).toBe(true);
  });
});

describe('purging an area', () => {
  it('pays out once when the last monster falls, and marks the stragglers before that', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const ms = w.area.monsters.filter((m) => !m.thief);
    expect(w.stragglers()).toEqual([]);
    for (const m of ms.slice(3)) w.damageMonster(m, BIG);
    expect(w.stragglers()).toHaveLength(3);
    expect(announced(w, 'Area Purged')).toBe(false);
    const xp = w.char.xp;
    for (const m of ms.slice(0, 3)) w.damageMonster(m, BIG);
    expect(announced(w, 'Area Purged')).toBe(true);
    expect(w.char.xp).toBeGreaterThan(xp);
    expect(w.area.purged).toBe(true);
    expect(w.char.purges).toBe(1);
    expect(w.stragglers()).toEqual([]);
  });

  it('every area can be generated with the new shrines and monsters', () => {
    const w = makeWorld('arcanist', 77);
    for (const a of AREAS) {
      w.enterArea(a.id, 'start');
      run(w, 0.5);
    }
  });
});

describe('after the hero falls', () => {
  /** A monster led 15 tiles from where it was made, hurt, with the hero dead beside it. */
  function ledAway() {
    const w = makeWorld('reaver', 7);
    w.enterArea('cinder_fields', 'start');
    const l = w.area.level;
    const m = w.area.monsters.find((x) => !x.dead && x.rarity === 'normal' && !x.thief)!;
    for (const o of w.area.monsters) if (o !== m) o.dead = true;
    const dist = floodDistances(l, Math.floor(m.homeX), Math.floor(m.homeY));
    const far = dist.findIndex((d) => d === 15);
    expect(far).toBeGreaterThan(0);
    m.x = (far % l.w) + 0.5;
    m.y = Math.floor(far / l.w) + 0.5;
    m.alert = true;
    m.life = m.maxLife * 0.7;
    w.player.x = m.x + 0.6;
    w.player.y = m.y;
    w.player.invuln = 0;
    w.damagePlayer(elemDamage('phys', 1e9), { level: 99 });
    expect(w.player.dead).toBe(true);
    return { w, m };
  }

  it('the monsters lose interest after three seconds, walk home and mend there', () => {
    const { w, m } = ledAway();
    run(w, 2);
    expect(m.alert).toBe(true);
    run(w, 1.5);
    expect(m.alert).toBe(false);
    expect(m.homeward).toBe('walk');
    run(w, 16.5);
    expect(Math.hypot(m.x - m.homeX, m.y - m.homeY)).toBeLessThanOrEqual(1.5);
    expect(m.life).toBe(m.maxLife);
    expect(m.homeward).toBeUndefined();
  });

  it('a hero who gets up at once still finds them gone home on the way back', () => {
    const { w, m } = ledAway();
    const area = w.area.def.id;
    w.respawn();
    expect(m.homeward).toBe('walk');
    // Long enough in town for the walk and the mending.
    run(w, 30);
    w.enterArea(area, 'start');
    expect(Math.hypot(m.x - m.homeX, m.y - m.homeY)).toBeLessThanOrEqual(1.5);
    expect(m.life).toBe(m.maxLife);
  });

  it('what a monster called up stays where it is', () => {
    const { w, m } = ledAway();
    const add = w.spawnMonster(w.area, 'imp', m.x, m.y + 0.8, 'normal', {});
    add.summoned = true;
    add.alert = true;
    run(w, 5);
    expect(add.homeward).toBeUndefined();
    expect(m.homeward).toBeDefined();
  });

  it('no monster in a fresh level starts near the way in or the waypoint', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const w = makeWorld('reaver', seed);
      for (const def of AREAS) {
        if (def.town) continue;
        w.enterArea(def.id, 'start');
        const l = w.area.level;
        const ways = [{ x: Math.floor(w.player.x), y: Math.floor(w.player.y) }];
        if (l.waypoint) {
          w.enterArea(def.id, 'waypoint');
          ways.push({ x: Math.floor(w.player.x), y: Math.floor(w.player.y) });
        }
        for (const q of ways) {
          const dist = floodDistances(l, q.x, q.y);
          for (const m of w.area.monsters) {
            if (m.calm || m.superId) continue;
            const hx = Math.floor(m.homeX);
            const hy = Math.floor(m.homeY);
            const d = dist[hy * l.w + hx];
            expect(d < 0 || d > ENTRY_CLEAR, `${def.id} seed ${seed}: ${m.name} ${d} tiles from the way in`).toBe(true);
            expect(Math.hypot(hx - q.x, hy - q.y), `${def.id} seed ${seed}: ${m.name}`).toBeGreaterThan(ENTRY_CLEAR);
          }
        }
      }
    }
  }, 60_000);
});

describe('the nemesis', () => {
  /** A hero with gold, killed by a plain monster in the Cinder Fields. */
  function slain(seed = 7) {
    const w = makeWorld('reaver', seed);
    w.char.gold = 1000;
    w.enterArea('cinder_fields', 'start');
    const m = w.area.monsters.find((x) => !x.dead && x.rarity === 'normal' && !x.thief && !x.mods.length)!;
    const life = m.maxLife;
    const dmg = m.dmgMax;
    m.life = m.maxLife * 0.4;
    w.player.x = m.x + 0.6;
    w.player.y = m.y;
    w.player.invuln = 0;
    const lost = w.deathGoldLoss;
    w.damagePlayer(elemDamage('phys', 1e9), { level: 99, source: m });
    expect(w.player.dead).toBe(true);
    return { w, m, life, dmg, lost };
  }

  it('the monster that kills the hero is named, gains a modifier, grows and keeps its wounds, and says so', () => {
    const { w, m, life, dmg, lost } = slain();
    expect(m.nemesis).toBe(true);
    expect(m.rarity).toBe('unique');
    expect(m.mods).toHaveLength(1);
    expect(m.maxLife).toBeCloseTo(life * NEMESIS_BOOST);
    // It was at 40% when the hero fell, and still is: the blows the hero landed count.
    expect(m.life / m.maxLife).toBeCloseTo(0.4);
    // And it does not go home to mend them, as other monsters do.
    expect((w as any).mends(m)).toBe(false);
    expect(m.dmgMax).toBeCloseTo(dmg * NEMESIS_BOOST);
    expect(m.bounty).toBe(lost);
    expect(lost).toBeGreaterThan(0);
    expect(announced(w, `${m.name} has tasted blood`)).toBe(true);
    expect(w.nemesisHere()).toBe(m);
  });

  it('waits for the hero to come back, and killing it pays back the gold that death cost', () => {
    const { w, m, lost } = slain();
    const area = w.area.def.id;
    w.respawn();
    run(w, 5);
    expect(w.nemesisHere()).toBeUndefined();
    w.enterArea(area, 'start');
    expect(w.nemesisHere()).toBe(m);
    const before = w.area.ground.filter((g) => g.gold).reduce((n, g) => n + (g.gold ?? 0), 0);
    w.damageMonster(m, BIG);
    const after = w.area.ground.filter((g) => g.gold).reduce((n, g) => n + (g.gold ?? 0), 0);
    expect(after - before).toBeGreaterThanOrEqual(lost);
    expect(announced(w, 'Vengeance')).toBe(true);
    expect(w.nemesis).toBeNull();
  });

  it('dying to it again makes it worse, up to four modifiers; a new killer replaces it', () => {
    const { w, m } = slain();
    const grown = { life: m.maxLife, dmg: m.dmgMax };
    for (let i = 0; i < 6; i++) {
      w.respawn();
      w.enterArea('cinder_fields', 'start');
      w.player.x = m.x + 0.6;
      w.player.y = m.y;
      w.player.invuln = 0;
      w.damagePlayer(elemDamage('phys', 1e9), { level: 99, source: m });
    }
    expect(m.mods.length).toBe(NEMESIS_MAX_MODS);
    expect(new Set(m.mods).size).toBe(m.mods.length);
    // It grew once, when it was promoted; it does not keep growing.
    expect(m.maxLife).toBeCloseTo(grown.life);
    expect(m.dmgMax).toBeCloseTo(grown.dmg);
    expect(m.mods.filter((k) => TACTICAL_MODS.has(k)).length).toBeLessThanOrEqual(1);
    w.respawn();
    w.enterArea('cinder_fields', 'start');
    const other = w.area.monsters.find((x) => !x.dead && x !== m && x.rarity === 'normal' && !x.thief)!;
    w.player.invuln = 0;
    w.damagePlayer(elemDamage('phys', 1e9), { level: 99, source: other });
    expect(other.nemesis).toBe(true);
    expect(m.nemesis).toBe(false);
    expect(w.nemesisHere()).toBe(other);
    // The old one is what it was before: no name, no modifiers, no extra life, so deaths don't pile up elites.
    expect(m.rarity).toBe('normal');
    expect(m.mods).toEqual([]);
    expect(m.maxLife).toBeCloseTo(grown.life / NEMESIS_BOOST);
    expect(m.dmgMax).toBeCloseTo(grown.dmg / NEMESIS_BOOST);
  });

  it('never holds more than one of the modifiers that change how the fight is played', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { w, m } = slain(seed);
      for (let i = 0; i < 4; i++) {
        w.respawn();
        w.enterArea('cinder_fields', 'start');
        w.player.x = m.x + 0.6;
        w.player.y = m.y;
        w.player.invuln = 0;
        w.damagePlayer(elemDamage('phys', 1e9), { level: 99, source: m });
      }
      expect(m.mods.filter((k) => TACTICAL_MODS.has(k)).length, `seed ${seed}: ${m.mods}`).toBeLessThanOrEqual(1);
    }
  });

  it("a hall boss, and a hardcore hero's killer, are never promoted", () => {
    const w = makeWorld('reaver', 3);
    const boss = AREAS.map((a) => a.id);
    let found = false;
    for (const id of boss) {
      w.enterArea(id, 'start');
      const b = w.area.monsters.find((x) => x.rarity === 'boss');
      if (!b || !w.area.arena) continue;
      w.enterHall();
      w.player.invuln = 0;
      w.damagePlayer(elemDamage('phys', 1e9), { level: 99, source: b });
      expect(b.nemesis).toBeFalsy();
      expect(w.nemesis).toBeNull();
      found = true;
      break;
    }
    expect(found).toBe(true);
    const h = makeWorld('reaver', 7);
    h.char.hardcore = true;
    h.enterArea('cinder_fields', 'start');
    const m = h.area.monsters.find((x) => !x.dead && x.rarity === 'normal')!;
    h.player.invuln = 0;
    h.damagePlayer(elemDamage('phys', 1e9), { level: 99, source: m });
    expect(m.nemesis).toBeFalsy();
  });
});
