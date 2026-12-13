import { describe, expect, it } from 'vitest';
import { AREAS } from '../src/game/areas';
import { chronicleOf, xpForLevel } from '../src/game/character';
import { ARENA_SIZE, FLOOR, GATE, WALL, floodDistances, generateLevel, idx, isWalkable } from '../src/game/map';
import { lineOfSight } from '../src/game/path';
import { Rng } from '../src/game/rng';
import { BRAZIER_RADIUS, elemDamage, type World } from '../src/game/world';
import { Audio } from '../src/ui/audio';
import { MOODS, type Music } from '../src/ui/music';
import { floodOpen, makeWorld, nextToMonster, run } from './helpers';

const HALLS = AREAS.filter((a) => a.spec.bossLair && !a.spec.den);
const bossOf = (w: World) => w.area.monsters.find((m) => m.id === w.area.arena!.bossId)!;
const inHall = (w: World, p: { x: number; y: number }) => {
  const r = w.area.arena!.rect;
  return p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h;
};

/** A hero strong enough to stand in a hall, at the start of a level with one. */
function at(area: string, cls: Parameters<typeof makeWorld>[0] = 'reaver') {
  const w = makeWorld(cls);
  w.char.level = 30;
  w.refreshStats();
  w.enterArea(area, 'start');
  w.player.life = w.stats.maxLife;
  return w;
}

describe('boss halls in the level', () => {
  it('there is a hall for every boss that keeps a dungeon', () => {
    expect(HALLS.map((a) => a.id)).toEqual(['sunken_chapel', 'catacombs2', 'hellforge', 'whisper_cistern', 'hall_of_dials', 'noon_vault', 'drowned_mines', 'bellfounders_halls', 'hellforge_heart']);
  });

  for (const area of HALLS) {
    it(`${area.id}: an eight-sided hall with one door, far from the way in`, () => {
      for (let seed = 1; seed <= 12; seed++) {
        const l = generateLevel(area.spec, new Rng(seed * 977));
        const ar = l.arena!;
        const where = `${area.id} seed ${seed}`;
        expect(ar, where).toBeTruthy();
        expect(ar.rect.w).toBe(ARENA_SIZE);
        expect(ar.rect.h).toBe(ARENA_SIZE);
        // One doorway, two tiles wide.
        expect(ar.doors.length, where).toBe(1);
        expect(ar.doors[0].tiles.length, where).toBe(2);
        // The corners are cut off and the middle is open.
        const { x, y, w, h } = ar.rect;
        for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) expect(l.tiles[idx(l, cx, cy)], where).toBe(WALL);
        expect(l.tiles[idx(l, ar.center.x, ar.center.y)]).toBe(FLOOR);
        expect(l.spots.boss).toEqual(ar.center);
        // Four pillars to fight around.
        const pillars = l.props.filter((p) => p.kind === 'pillar' && Math.abs(p.x - ar.center.x) === 3 && Math.abs(p.y - ar.center.y) === 3);
        expect(pillars.length, where).toBe(4);
        for (const p of pillars) expect(l.tiles[idx(l, p.x, p.y)]).toBe(WALL);
        // The way on is inside, and the way in is a long walk off.
        const dist = floodDistances(l, l.start.x, l.start.y);
        expect(dist[idx(l, ar.center.x, ar.center.y)], where).toBeGreaterThan(30);
        if (l.exits.length > 1) {
          const e = l.exits[1];
          expect(e.x >= x && e.y >= y && e.x < x + w && e.y < y + h, where).toBe(true);
        }
        // Nothing else lives in it, and nothing is left lying on its floor to trip over.
        for (const s of l.spawns) expect(s.x >= x - 4 && s.y >= y - 4 && s.x < x + w + 4 && s.y < y + h + 4, where).toBe(false);
      }
    });
  }

  it('the Wyrm keeps his open den', () => {
    const roost = AREAS.find((a) => a.id === 'wyrm_roost')!;
    for (let seed = 1; seed <= 6; seed++) expect(generateLevel(roost.spec, new Rng(seed)).arena).toBeUndefined();
  });
});

describe('the veil', () => {
  it('seals the hall: nothing inside can be reached, hurt or woken from outside', () => {
    const w = at('sunken_chapel');
    const a = w.area;
    const ar = a.arena!;
    const l = a.level;
    expect(ar.sealed).toBe(true);
    expect(ar.engaged).toBe(false);
    expect(ar.name).toBe('The Drowned Bishop');
    for (const g of ar.gates) expect(l.tiles[idx(l, g.x, g.y)]).toBe(GATE);
    const boss = bossOf(w);
    expect(boss.superId).toBe('bishop');
    expect(boss.calm).toBe(true);
    // Shut from the level, but part of it once the veil is down.
    expect(floodDistances(l, l.start.x, l.start.y)[idx(l, ar.center.x, ar.center.y)]).toBe(-1);
    expect(floodOpen(l, l.start.x, l.start.y)[idx(l, ar.center.x, ar.center.y)]).toBeGreaterThan(0);
    w.damageMonster(boss, elemDamage('phys', 1e9));
    expect(boss.life).toBe(boss.maxLife);
    // Standing right outside the door for a while changes nothing.
    const g = ar.gates[0];
    w.player.x = g.x + 0.5 + g.out.x * 3;
    w.player.y = g.y + 0.5 + g.out.y * 3;
    w.player.invuln = 999;
    run(w, 3);
    expect(ar.engaged).toBe(false);
    expect(boss.calm).toBe(true);
    expect(boss.alert).toBeFalsy();
    expect(w.boss).toBeNull();
  });

  it('carries a hero who walks into it through, and the fight begins', () => {
    const w = at('sunken_chapel');
    const ar = w.area.arena!;
    w.area.monsters = w.area.monsters.filter((m) => inHall(w, m));
    w.player.invuln = 999;
    // Told to walk to the boss, the hero walks to the veil.
    w.cmdMoveTo(ar.center.x + 0.5, ar.center.y + 0.5);
    let t = 0;
    run(w, 120, () => {
      if (!ar.engaged) t += 1 / 30;
      w.player.invuln = 999;
    });
    expect(ar.engaged).toBe(true);
    expect(t).toBeLessThan(110);
    expect(inHall(w, w.player)).toBe(true);
    const boss = bossOf(w);
    expect(boss.calm).toBeFalsy();
    expect(boss.alert).toBe(true);
    // He is named as the fight starts, and his bar is up.
    const card = w.events.find((e) => e.type === 'announce' && e.boss);
    expect(card && card.type === 'announce' && card.text).toBe('The Drowned Bishop');
    expect(card && card.type === 'announce' && card.sub).toBe('Shepherd of the Sunken Chapel');
    expect(w.boss).toBe(boss);
  });

  it('hides the hero from whatever chased them to the door', () => {
    const w = at('sunken_chapel');
    const ar = w.area.arena!;
    const g = ar.gates[0];
    const chaser = w.spawnMonster(w.area, 'skeleton', g.x + 0.5 + g.out.x * 2, g.y + 0.5 + g.out.y * 2, 'normal', {});
    chaser.alert = true;
    w.enterHall();
    w.player.invuln = 999;
    run(w, 2);
    expect(chaser.alert).toBe(false);
    expect(inHall(w, chaser)).toBe(false);
  });

  it('gives a breath on the way in before anything can hurt', () => {
    const w = at('hellforge');
    expect(w.enterHall()).toBe(true);
    expect(w.player.invuln).toBeGreaterThan(0.5);
    for (const m of w.area.monsters) if (inHall(w, m)) expect(m.atkCd).toBeGreaterThanOrEqual(0.9);
    // Asking again changes nothing.
    const { x, y } = w.player;
    expect(w.enterHall()).toBe(true);
    expect([w.player.x, w.player.y]).toEqual([x, y]);
  });

  it('takes the hero\'s followers through with them', () => {
    const w = at('catacombs2', 'necromancer');
    w.char.skills.raise_skeleton = 1;
    w.refreshStats();
    w.player.mana = w.stats.maxMana;
    const dead = nextToMonster(w);
    w.damageMonster(dead, elemDamage('phys', 1e6));
    w.player.invuln = 999;
    w.cmdSkill('raise_skeleton', dead.x, dead.y);
    run(w, 1);
    const walkers = w.minions.filter((m) => !m.dead && !m.fixed);
    expect(walkers.length).toBeGreaterThan(0);
    w.enterHall();
    for (const m of walkers) expect(inHall(w, m), 'minion inside').toBe(true);
  });
});

describe('falling in a hall', () => {
  function fall() {
    const w = at('hellforge');
    w.enterHall();
    const boss = bossOf(w);
    const ar = w.area.arena!;
    w.player.invuln = 999;
    w.damageMonster(boss, elemDamage('phys', boss.maxLife * 0.2));
    const hurt = boss.life;
    expect(hurt).toBeLessThan(boss.maxLife);
    // Something she called up, and the boss well away from her mark.
    const add = w.spawnMonster(w.area, 'imp', ar.center.x + 2.5, ar.center.y + 0.5, 'normal', {});
    add.summoned = true;
    boss.x = ar.center.x - 2.5;
    w.player.invuln = 0;
    w.damagePlayer(elemDamage('fire', 1e9), { level: 99 });
    expect(w.player.dead).toBe(true);
    return { w, boss, ar, add, hurt };
  }

  it('resets the hall, but the boss keeps its wounds', () => {
    const { w, boss, ar, add, hurt } = fall();
    run(w, 0.1);
    expect(ar.engaged).toBe(false);
    expect(ar.sealed).toBe(true);
    expect(boss.calm).toBe(true);
    expect(boss.alert).toBe(false);
    // Back on her mark, give or take the jostling of her own guard.
    expect(Math.hypot(boss.x - boss.homeX, boss.y - boss.homeY)).toBeLessThan(1.5);
    expect(boss.life).toBe(hurt);
    expect(w.area.monsters.includes(add)).toBe(false);
    expect(w.boss).toBeNull();
  });

  it('leaves a portal in town, back to the door', () => {
    const { w, ar } = fall();
    const area = w.area.def.id;
    expect(w.portal?.area).toBe(area);
    w.respawn();
    expect(w.inTown).toBe(true);
    expect(w.events.some((e) => e.type === 'msg' && /portal stands open/.test(e.text))).toBe(true);
    w.enterArea(area, 'portal');
    // Outside the hall, a few steps from its veil, and the fight is not on until the hero walks in again.
    expect(inHall(w, w.player)).toBe(false);
    const g = ar.gates[0];
    expect(Math.hypot(w.player.x - g.x - 0.5, w.player.y - g.y - 0.5)).toBeLessThan(6);
    run(w, 0.2);
    expect(ar.engaged).toBe(false);
  });

  it('can be gone back to at once, paying what a respawn costs', () => {
    const { w, boss, ar, hurt } = fall();
    run(w, 0.1);
    const area = w.area.def.id;
    expect(w.diedInHall).toBe('Vhorza');
    w.char.gold = 1000;
    w.char.difficulty = 1;
    w.char.xp = xpForLevel(w.char.level) + 500;
    const xp = w.char.xp;
    w.events.length = 0;
    expect(w.returnToHall()).toBe(true);
    expect(w.player.dead).toBe(false);
    expect(w.player.life).toBe(w.stats.maxLife);
    expect(w.char.gold).toBe(800);
    expect(w.char.xp).toBeLessThan(xp);
    // At the door, outside the hall, with the portal used up and nobody told it is waiting in town.
    expect(w.area.def.id).toBe(area);
    expect(inHall(w, w.player)).toBe(false);
    const g = ar.gates[0];
    expect(Math.hypot(w.player.x - g.x - 0.5, w.player.y - g.y - 0.5)).toBeLessThan(6);
    expect(w.portal).toBeNull();
    expect(w.events.some((e) => e.type === 'msg' && /portal stands open/.test(e.text))).toBe(false);
    expect(w.diedInHall).toBe('');
    // The hall waits as it was left: sealed, its boss calm and still wounded.
    run(w, 0.2);
    expect(ar.sealed).toBe(true);
    expect(ar.engaged).toBe(false);
    expect(boss.calm).toBe(true);
    expect(boss.life).toBe(hurt);
  });

  it('is not offered after a death anywhere else', () => {
    const w = at('hellforge');
    w.player.invuln = 0;
    w.damagePlayer(elemDamage('fire', 1e9), { level: 99 });
    expect(w.player.dead).toBe(true);
    expect(w.diedInHall).toBe('');
    expect(w.returnToHall()).toBe(false);
    expect(w.player.dead).toBe(true);
  });

  it('leaves none for the hardcore, who do not come back', () => {
    const w = at('hellforge');
    w.char.hardcore = true;
    w.enterHall();
    w.player.invuln = 0;
    w.damagePlayer(elemDamage('fire', 1e9), { level: 99 });
    expect(w.player.dead).toBe(true);
    expect(w.portal).toBeNull();
    expect(w.diedInHall).toBe('');
  });
});

describe('winning a hall', () => {
  it('brings the veil down for good and leaves a hoard worth opening', () => {
    const w = at('sunken_chapel', 'hunter');
    const a = w.area;
    const ar = a.arena!;
    const l = a.level;
    w.enterHall();
    w.player.invuln = 999;
    const boss = bossOf(w);
    w.damageMonster(boss, elemDamage('phys', 1e9));
    expect(boss.dead).toBe(true);
    expect(ar.sealed).toBe(false);
    for (const g of ar.gates) expect(l.tiles[idx(l, g.x, g.y)]).toBe(FLOOR);
    expect(floodDistances(l, l.start.x, l.start.y)[idx(l, ar.center.x, ar.center.y)]).toBeGreaterThan(0);
    // The hoard arrives as the boss's shockwave fades.
    expect(a.objects.some((o) => o.trophy)).toBe(false);
    run(w, 2.5);
    const fell = w.events.find((e) => e.type === 'announce' && e.boss && e.sub?.includes('hoard'));
    expect(fell && fell.type === 'announce' && fell.text).toBe('The Drowned Bishop');
    const hoard = a.objects.find((o) => o.trophy)!;
    expect(hoard.trophy).toBe('The Drowned Bishop');
    expect(hoard.used).toBe(false);
    expect(w.interactLabel({ kind: 'object', id: hoard.id })).toBe("The Drowned Bishop's Hoard");
    // Open it: gold in heaps, and something rare.
    const before = a.ground.length;
    const wealth = () => w.char.gold + a.ground.reduce((n, g) => n + (g.gold ?? 0), 0);
    const gold = wealth();
    w.player.x = hoard.x + 1;
    w.player.y = hoard.y + 0.6;
    w.cmdInteract({ kind: 'object', id: hoard.id });
    run(w, 1.5);
    expect(hoard.used).toBe(true);
    const loot = a.ground.slice(before);
    // Six heaps of gold, some of them already in the purse of a hero standing this close.
    expect(wealth() - gold).toBeGreaterThan(200);
    expect(loot.some((g) => g.item && ['rare', 'set', 'unique'].includes(g.item.rarity))).toBe(true);
    // Coming back later, the hall stays open and the chest stays empty.
    w.enterArea('town', 'start');
    w.enterArea('sunken_chapel', 'start');
    expect(w.area.arena!.sealed).toBe(false);
    expect(w.area.objects.find((o) => o.trophy)!.used).toBe(true);
  });

  it("a boss's fall holds the action, runs slow, sweeps its hall clean and brings the hoard as the ring fades", () => {
    const w = at('sunken_chapel', 'hunter');
    const a = w.area;
    const ar = a.arena!;
    w.enterHall();
    w.player.invuln = 999;
    const boss = bossOf(w);
    // Two others still standing in the hall, one near the boss and one by the wall.
    const others = a.monsters.filter((m) => !m.dead && m !== boss && !m.ally).slice(0, 2);
    others[0].x = boss.x + 1.5;
    others[0].y = boss.y;
    others[1].x = ar.rect.x + 2.5;
    others[1].y = ar.center.y + 0.5;
    for (const o of others) {
      o.calm = false;
      o.life = o.maxLife = 1e6;
      o.speed = 0;
    }
    const outside = a.monsters.find((m) => !m.dead && m !== boss && !others.includes(m) && !inHall(w, m));
    w.events.length = 0;
    const xp0 = w.char.xp;
    w.damageMonster(boss, elemDamage('phys', 1e9));
    expect(boss.dead).toBe(true);
    const bossShare = w.char.xp - xp0;
    expect(bossShare).toBeGreaterThan(0);
    expect(w.events.some((e) => e.type === 'hitstop' && e.t >= 0.25)).toBe(true);
    expect(a.fx.some((f) => f.kind === 'bosswave')).toBe(true);
    expect(w.slowT).toBeGreaterThan(1);
    // Not on the same frame: the hoard comes later.
    expect(a.objects.some((o) => o.trophy)).toBe(false);
    const ground = a.ground.length;
    // The world runs at a third of its speed while the boss falls.
    const t0 = w.time;
    run(w, 0.5);
    expect(w.time - t0).toBeLessThan(0.25);
    const end = w.time + 2;
    while (w.time < end) w.step(1 / 60);
    for (const o of others) {
      expect(o.dead).toBe(true);
      expect(o.noReward).toBe(true);
    }
    if (outside) expect(outside.dead).toBe(false);
    expect(w.char.xp - xp0).toBe(bossShare);
    // Only the boss dropped anything.
    expect(a.ground.length).toBeGreaterThanOrEqual(ground);
    expect(a.objects.some((o) => o.trophy === 'The Drowned Bishop')).toBe(true);
    expect(w.slowT).toBeLessThanOrEqual(0);
  });

  it('with Shake & flashes off, a boss falls at full speed', () => {
    const w = at('sunken_chapel', 'hunter');
    w.slowMo = false;
    w.enterHall();
    w.player.invuln = 999;
    w.damageMonster(bossOf(w), elemDamage('phys', 1e9));
    expect(w.slowT).toBe(0);
    const t0 = w.time;
    run(w, 0.5);
    expect(w.time - t0).toBeGreaterThan(0.45);
  });

  it('times a boss from the moment the hero walks into its hall, and keeps the best per difficulty', () => {
    const kill = (secs: number) => {
      const w = at('sunken_chapel', 'hunter');
      w.char.chronicle = chronicle;
      w.enterHall();
      w.player.invuln = 999;
      run(w, secs);
      const boss = bossOf(w);
      w.damageMonster(boss, elemDamage('phys', 1e9));
      expect(boss.dead).toBe(true);
      return w;
    };
    const chronicle = chronicleOf(makeWorld().char);
    let w = kill(3);
    const id = bossOf(w).def.id;
    const first = chronicle.bosses[id].best[0];
    expect(first).toBeGreaterThan(2.9);
    expect(chronicle.bosses[id].n).toBe(1);
    expect(w.events.some((e) => e.type === 'msg' && e.text.startsWith('The Drowned Bishop slain in 0:0'))).toBe(true);
    // Slower is not a new best.
    w = kill(5);
    expect(chronicle.bosses[id]).toEqual({ n: 2, best: [first] });
    // Faster is, and says so.
    w = kill(1);
    expect(chronicle.bosses[id].n).toBe(3);
    expect(chronicle.bosses[id].best[0]).toBeLessThan(first);
    expect(w.events.some((e) => e.type === 'msg' && e.text.startsWith('New best: The Drowned Bishop in 0:0'))).toBe(true);
    // Another difficulty keeps its own.
    w = at('sunken_chapel', 'hunter');
    w.char.chronicle = chronicle;
    w.char.difficulty = 1;
    w.enterHall();
    run(w, 2);
    w.damageMonster(bossOf(w), elemDamage('phys', 1e12));
    expect(chronicle.bosses[id].best.length).toBe(2);
  });

  it('a boss out in the open has no veil, but is named and leaves a hoard all the same', () => {
    const w = at('hollow_cave');
    expect(w.area.arena).toBeUndefined();
    const boss = w.area.monsters.find((m) => m.superId === 'glutton')!;
    w.area.monsters = [boss];
    w.player.x = boss.x - 2;
    w.player.y = boss.y;
    w.player.invuln = 999;
    boss.alert = true;
    run(w, 0.2);
    const card = w.events.find((e) => e.type === 'announce' && e.boss);
    expect(card && card.type === 'announce' && card.text).toBe('Gorvath');
    expect(w.boss).toBe(boss);
    w.damageMonster(boss, elemDamage('phys', 1e9));
    expect(boss.dead).toBe(true);
    run(w, 2.5);
    expect(w.area.objects.some((o) => o.trophy === 'Gorvath')).toBe(true);
    expect(w.boss).toBeNull();
  });
});

describe('the score in a hall', () => {
  it('a boss mood faster than any area, on a dark scale', () => {
    const { boss, ...areas } = MOODS;
    expect(boss).toBeTruthy();
    for (const [id, m] of Object.entries(areas)) expect(boss.bpm, id).toBeGreaterThan(m.bpm);
    expect([MOODS.fields.scale, MOODS.crypt.scale, MOODS.hell.scale]).toContain(boss.scale);
    expect(boss.drumFloor).toBeGreaterThan(Math.max(...Object.values(areas).map((m) => m.drumFloor)));
  });

  it('the boss mood is played while the bar is up, and the area comes back after', () => {
    const themes: string[] = [];
    const a = new Audio();
    a.music = { setTheme: (t: string) => themes.push(t) } as unknown as Music;
    a.ambience('sunken_chapel');
    a.setBoss(true);
    a.setBoss(false);
    expect(themes).toEqual(['boss', 'chapel']);
  });

  it('a sting sounds when the boss under the bar falls, and not for anything else', () => {
    const w = at('sunken_chapel');
    w.enterHall();
    w.player.invuln = 999;
    run(w, 0.1);
    const boss = bossOf(w);
    expect(w.boss).toBe(boss);
    const stings = () => w.events.filter((e) => e.type === 'sound' && e.id === 'bossfall').length;
    const guard = w.area.monsters.find((m) => m !== boss && !m.dead && inHall(w, m));
    if (guard) w.damageMonster(guard, elemDamage('phys', 1e9));
    expect(stings()).toBe(0);
    boss.invulnT = 0;
    w.damageMonster(boss, elemDamage('phys', 1e9));
    expect(boss.dead).toBe(true);
    expect(stings()).toBe(1);
  });
});

describe('fires in a cold hall', () => {
  it('stand in its four corners, too far apart for one spot to be sheltered by two', () => {
    for (const id of ['drowned_mines', 'bellfounders_halls', 'hellforge_heart']) {
      const w = at(id);
      const ar = w.area.arena!;
      const l = w.area.level;
      const fires = w.area.objects.filter((o) => o.kind === 'brazier' && inHall(w, o));
      expect(fires.length, id).toBe(4);
      for (const o of fires) {
        expect(l.tiles[idx(l, Math.floor(o.x), Math.floor(o.y))], id).toBe(FLOOR);
        expect(o.used).toBe(false);
        // Walkable up to, from inside the hall.
        expect(floodOpen(l, ar.center.x, ar.center.y)[idx(l, Math.floor(o.x), Math.floor(o.y))], id).toBeGreaterThan(0);
      }
      for (const a of fires) for (const b of fires) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y), id).toBeGreaterThan(2 * (BRAZIER_RADIUS + 0.3));
    }
  });
});

describe('pillars in a hall', () => {
  /** A hero in the hall of `area` with the fight on, and the pillar to the hall's south-east (centre + 3, + 3). */
  function inFight(area = 'hellforge') {
    const w = at(area);
    w.enterHall();
    w.player.invuln = 999;
    const l = w.area.level;
    const c = w.area.arena!.center;
    const pillar = l.props.find((p) => p.x === c.x + 3 && p.y === c.y + 3)!;
    expect(pillar.kind).toBe('pillar');
    // Two spots either side of it, in a straight line through its stone.
    const west = { x: pillar.x - 1.5, y: pillar.y + 0.5 };
    const east = { x: pillar.x + 2.5, y: pillar.y + 0.5 };
    return { w, l, pillar, west, east, key: `${pillar.x},${pillar.y}` };
  }

  it('one heavy blow beside a pillar cracks it, and it still stands', () => {
    const { w, l, pillar, west, east, key } = inFight();
    w.strikePillars(pillar.x + 0.5, pillar.y + 1 + 1.2);
    expect(w.area.pillarHits.get(key)).toBe(1);
    expect(pillar.kind).toBe('pillar');
    expect(l.tiles[idx(l, pillar.x, pillar.y)]).toBe(WALL);
    expect(isWalkable(l, pillar.x + 0.5, pillar.y + 0.5)).toBe(false);
    expect(lineOfSight(l, west, east)).toBe(false);
    // Only that one: the others are six tiles off.
    expect(w.area.pillarHits.size).toBe(1);
  });

  it('a second brings it down: rubble that can be walked over and seen and shot across, with a crash that hurts what is by it', () => {
    const { w, l, pillar, west, east, key } = inFight();
    const boss = bossOf(w);
    // The hero and the boss both stand right by it.
    w.player.x = pillar.x - 0.6;
    w.player.y = pillar.y + 0.5;
    w.player.invuln = 0;
    w.player.life = w.stats.maxLife;
    boss.x = pillar.x + 0.5;
    boss.y = pillar.y + 1 + boss.def.radius + 0.1;
    boss.invulnT = 0;
    const bossLife = boss.life;
    w.strikePillars(pillar.x + 0.5, pillar.y + 1.5);
    expect(w.player.life).toBe(w.stats.maxLife);
    w.events.length = 0;
    w.strikePillars(pillar.x - 0.5, pillar.y + 0.5);
    expect(w.area.pillarHits.get(key)).toBe(2);
    expect(pillar.kind).toBe('rubble');
    expect(l.tiles[idx(l, pillar.x, pillar.y)]).toBe(FLOOR);
    expect(isWalkable(l, pillar.x + 0.5, pillar.y + 0.5)).toBe(true);
    expect(lineOfSight(l, west, east)).toBe(true);
    expect(floodDistances(l, w.area.arena!.center.x, w.area.arena!.center.y)[idx(l, pillar.x, pillar.y)]).toBeGreaterThan(0);
    // It bursts with dust, a shake and a boom.
    expect(w.area.fx.some((f) => f.kind === 'dust' && Math.hypot(f.x - pillar.x - 0.5, f.y - pillar.y - 0.5) < 1)).toBe(true);
    expect(w.events.some((e) => e.type === 'shake')).toBe(true);
    expect(w.events.some((e) => e.type === 'sound' && e.id === 'boom')).toBe(true);
    // A small hit, to the hero and the boss alike.
    expect(w.player.life).toBeLessThan(w.stats.maxLife);
    expect(w.player.life).toBeGreaterThan(w.stats.maxLife * 0.75);
    expect(boss.life).toBeLessThan(bossLife);
    expect(boss.life).toBeGreaterThan(bossLife * 0.95);
    // A missile flies straight over it.
    w.player.invuln = 999;
    w.player.x = west.x;
    w.player.y = west.y;
    w.spawnProjectile({ x: east.x, y: east.y, ang: Math.PI, speed: 8, ttl: 1, owner: 'monster', dmg: elemDamage('phys', 1), kind: 'm_arrow', radius: 0.3, srcLevel: 1 });
    const shot = w.area.projectiles[w.area.projectiles.length - 1];
    run(w, 0.3);
    expect(shot.x).toBeLessThan(pillar.x);
    // A third blow finds nothing left to break.
    w.strikePillars(pillar.x + 0.5, pillar.y + 0.5);
    expect(w.area.pillarHits.get(key)).toBe(2);
  });

  it('after the hero dies and the hall resets, every pillar stands again', () => {
    const { w, l, pillar, west, east } = inFight();
    const other = l.props.find((p) => p.x === pillar.x - 6 && p.y === pillar.y)!;
    w.strikePillars(pillar.x + 0.5, pillar.y + 1.5);
    w.strikePillars(pillar.x + 0.5, pillar.y + 1.5);
    w.strikePillars(other.x + 0.5, other.y + 1.5);
    expect(pillar.kind).toBe('rubble');
    expect(w.area.pillarHits.size).toBe(2);
    w.player.invuln = 0;
    w.damagePlayer(elemDamage('fire', 1e9), { level: 99 });
    expect(w.player.dead).toBe(true);
    run(w, 0.1);
    expect(w.area.arena!.engaged).toBe(false);
    expect(pillar.kind).toBe('pillar');
    expect(l.tiles[idx(l, pillar.x, pillar.y)]).toBe(WALL);
    expect(lineOfSight(l, west, east)).toBe(false);
    expect(w.area.pillarHits.size).toBe(0);
    // The one that was only cracked is whole again too.
    expect(other.kind).toBe('pillar');
  });

  it('only blows in a fight that is on, within a tile and a half of a pillar of the hall, break anything', () => {
    const w = at('noon_vault');
    const l = w.area.level;
    const ar = w.area.arena!;
    const pillar = l.props.find((p) => p.x === ar.center.x + 3 && p.y === ar.center.y + 3)!;
    // The veil is up: nothing in the hall is touched.
    w.strikePillars(pillar.x + 0.5, pillar.y + 1.5);
    expect(w.area.pillarHits.size).toBe(0);
    w.enterHall();
    w.player.invuln = 999;
    // Just over a tile and a half from its stone.
    w.strikePillars(pillar.x + 0.5, pillar.y + 1 + 1.6);
    expect(w.area.pillarHits.size).toBe(0);
    // Pillars in the rooms outside the hall never break.
    const r = ar.rect;
    const outside = l.props.filter((p) => p.kind === 'pillar' && !(p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h));
    expect(outside.length).toBeGreaterThan(0);
    for (const p of outside) for (let i = 0; i < 3; i++) w.strikePillars(p.x + 0.5, p.y + 1.2);
    for (const p of outside) expect(p.kind).toBe('pillar');
    expect(w.area.pillarHits.size).toBe(0);
  });

  it("a boss's charge into a pillar cracks it, and its meteors bring it down", () => {
    const { w, pillar, key } = inFight('catacombs2');
    const boss = bossOf(w);
    expect(boss.def.abilities).toContain('charge');
    const c = w.area.arena!.center;
    // The hero well out of the way, across the hall.
    w.player.x = c.x - 5.5;
    w.player.y = c.y + 0.5;
    boss.x = pillar.x - 2.5;
    boss.y = pillar.y + 0.5;
    boss.action = null;
    boss.charge = { dx: 1, dy: 0, t: 1, hit: false };
    run(w, 0.6);
    expect(boss.charge).toBeUndefined();
    expect(w.area.pillarHits.get(key)).toBe(1);
    expect(pillar.kind).toBe('pillar');
    // Something heavy coming down out of the air beside it does the rest; an illusion's would not.
    const drop = (src: typeof boss) => w.area.hazards.push({ x: pillar.x + 0.5, y: pillar.y + 2.2, t: 0, delay: 0.05, dur: 0.1, radius: 1.8, dmg: elemDamage('fire', 1), owner: 'monster', src, burnDps: 0, srcLevel: boss.level, fired: false });
    drop({ ...boss, illusion: true });
    run(w, 0.2);
    expect(pillar.kind).toBe('pillar');
    drop(boss);
    run(w, 0.2);
    expect(pillar.kind).toBe('rubble');
  });
});
