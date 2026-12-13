import { describe, expect, it } from 'vitest';
import { addToInventory } from '../src/game/character';
import { baseOf, makeItem } from '../src/game/items';
import { MONSTERS } from '../src/game/monsters';
import { elemDamage, LOOT_BOUNCE, meleeWindup, RANGED_BACKOFF, type World } from '../src/game/world';
import { makeWorld, nextToMonster, run } from './helpers';

describe('town', () => {
  it('starts in a safe town with vendors', () => {
    const w = makeWorld();
    expect(w.area.def.id).toBe('town');
    expect(w.area.npcs.map((n) => n.kind).sort()).toEqual(['captain', 'fence', 'healer', 'sage', 'smith', 'stranger']);
    // Nothing in town but the training dummy.
    expect(w.area.monsters.map((m) => m.def.id)).toEqual(['dummy']);
    expect(w.vendors.smith.length).toBeGreaterThan(5);
    w.cmdSkill('attack', w.player.x + 1, w.player.y);
    run(w, 0.5);
    expect(w.player.action).toBeNull();
  });

  it('marks a quest reward waiting at the sage until it is collected', () => {
    const w = makeWorld();
    expect(w.rewardWaiting()).toBe(false);
    expect(w.sageName()).toBe('Old Corvin');
    w.setQuest('hollow', 'done');
    expect(w.rewardWaiting()).toBe(true);
    const sage = w.area.npcs.find((n) => n.kind === 'sage')!;
    w.cmdInteract({ kind: 'npc', id: sage.id });
    run(w, 6);
    expect(w.questState('hollow')).toBe('rewarded');
    expect(w.rewardWaiting()).toBe(false);
  });

  it('names the next objective and follows the furthest quest taken up', () => {
    const w = makeWorld();
    expect(w.objective()).toMatch(/Hollow Cave/);
    w.setQuest('hollow', 'active');
    expect(w.objective()).toMatch(/Hollow Cave/);
    // Moving on to the chapel without purging the cave moves the line on too.
    w.setQuest('bishop', 'active');
    expect(w.objective()).toMatch(/Drowned Bishop/);
    w.setQuest('bishop', 'done');
    expect(w.objective()).toBe('Speak to Old Corvin');
    w.setQuest('bishop', 'rewarded');
    expect(w.objective()).toMatch(/Vhorza/);
    w.setQuest('forge', 'rewarded');
    expect(w.objective()).toMatch(/caravan south/);
  });

  it('Iron Skin cuts physical damage taken by a share', () => {
    const hit = (rank: number) => {
      const w = makeWorld('reaver');
      w.char.skills.iron_skin = rank;
      w.refreshStats();
      w.player.life = w.stats.maxLife;
      w.player.invuln = 0;
      const before = w.player.life;
      w.damagePlayer(elemDamage('phys', 40), { level: 1 });
      return before - w.player.life;
    };
    expect(hit(20)).toBeLessThan(hit(0) * 0.85);
  });

  it('Frost Shell takes part of a blow from mana instead of life', () => {
    const w = makeWorld('arcanist');
    w.char.skills.frost_shell = 5;
    w.refreshStats();
    w.player.mana = w.stats.maxMana = 100;
    w.player.life = w.stats.maxLife;
    w.player.invuln = 0;
    w.player.buffs.frost_shell = { t: 100, p: { pct: 0, pct2: 20 } };
    const life = w.player.life;
    w.damagePlayer(elemDamage('fire', 30), { level: 1 });
    expect(life - w.player.life).toBeCloseTo(24, 0);
    expect(w.player.mana).toBeCloseTo(94, 0);
  });

  it('every melee blow that lands holds the action for a moment', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const m = nextToMonster(w);
    w.events.length = 0;
    w.player.invuln = 999;
    run(w, 3, () => {
      if (!w.player.action && !m.dead) w.cmdSkill('attack', m.x, m.y, m.id);
    });
    expect(w.events.some((e) => e.type === 'hitstop')).toBe(true);
  });

  it('an outgrown area drops gear made nearer the hero\'s level, up to six above the area', () => {
    const w = makeWorld();
    w.char.level = 20;
    w.enterArea('cinder_fields', 'start');
    const before = w.area.ground.length;
    const spawn = (w as unknown as { spawnDrops(x: number, y: number, mlvl: number, tier: string): void }).spawnDrops.bind(w);
    for (let i = 0; i < 40; i++) spawn(w.player.x, w.player.y, 1, 'boss');
    const items = w.area.ground.slice(before).filter((g) => g.item && g.item.rarity !== 'normal' && baseOf(g.item).kind !== 'potion');
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((g) => g.item!.ilvl === 7)).toBe(true);
  });

  it('sells every plain item in the pack at once, and nothing better or worked', () => {
    const w = makeWorld();
    w.char.inventory.length = 0;
    const plain = makeItem('short_sword', 5, 'normal');
    const magic = makeItem('club', 5, 'magic');
    const forged = makeItem('cap', 5, 'normal');
    forged.forge = 2;
    for (const it of [plain, magic, forged]) addToInventory(w.char, it);
    const gold = w.char.gold;
    expect(w.junkForSale().count).toBe(1);
    const r = w.sellJunk();
    expect(r.count).toBe(1);
    expect(w.char.gold).toBe(gold + r.gold);
    expect(w.char.inventory.map((e) => e.item.uid).sort()).toEqual([magic.uid, forged.uid].sort());
  });

  it('talking to the healer restores life', () => {
    const w = makeWorld();
    w.player.life = 5;
    const healer = w.area.npcs.find((n) => n.kind === 'healer')!;
    w.cmdInteract({ kind: 'npc', id: healer.id });
    run(w, 6);
    expect(w.player.life).toBe(w.stats.maxLife);
    expect(w.events.some((e) => e.type === 'open' && e.panel === 'healer')).toBe(true);
  });

  it('buys and sells', () => {
    const w = makeWorld();
    w.char.gold = 10000;
    const item = w.vendors.smith[0];
    expect(w.buy('smith', item.uid)).toBeNull();
    expect(w.char.inventory.some((e) => e.item.uid === item.uid)).toBe(true);
    const gold = w.char.gold;
    expect(w.sell(item.uid)).toBeNull();
    expect(w.char.gold).toBeGreaterThan(gold);
  });

  it('gambles into the inventory', () => {
    const w = makeWorld();
    w.char.gold = 1e6;
    const r = w.gambleBuy('ring');
    expect(typeof r).not.toBe('string');
    expect(w.char.inventory.length).toBe(1);
  });
});

describe('travel', () => {
  it('walks out of the gate into the Cinder Fields and back', () => {
    const w = makeWorld();
    const gate = w.area.level.exits[0];
    w.cmdInteract({ kind: 'exit', index: 0 });
    run(w, 10);
    expect(w.area.def.id).toBe('cinder_fields');
    const back = w.area.level.exits.find((e) => e.to === 'town')!;
    expect(Math.hypot(back.x - w.player.x, back.y - w.player.y)).toBeGreaterThan(1.5);
    w.enterArea('town', 'exit', 'cinder_fields');
    expect(Math.hypot(gate.x - w.player.x, gate.y - w.player.y)).toBeLessThan(6);
  });

  it('town portal round trip returns to the same spot', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const tps = w.char.tpCharges;
    expect(w.castTownPortal()).toBe(true);
    run(w, 3);
    // Casting only opens the portal: the hero stays put until they step through.
    expect(w.area.def.id).toBe('cinder_fields');
    expect(w.portalPos()).not.toBeNull();
    w.cmdInteract({ kind: 'portal' });
    run(w, 3);
    expect(w.area.def.id).toBe('town');
    expect(w.char.tpCharges).toBe(tps - 1);
    const spot = { ...w.portal! };
    w.cmdInteract({ kind: 'portal' });
    run(w, 4);
    expect(w.area.def.id).toBe('cinder_fields');
    expect(Math.hypot(spot.x - w.player.x, spot.y - w.player.y)).toBeLessThan(2.5);
    expect(w.portal).toBeNull();
  });

  it('activates waypoints and travels with them', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    expect(w.useWaypoint('cinder_fields')).toBe(false);
    w.cmdInteract({ kind: 'waypoint' });
    run(w, 10);
    expect(w.char.waypoints).toContain('0:cinder_fields');
    expect(w.useWaypoint('town')).toBe(true);
    expect(w.area.def.id).toBe('town');
    expect(w.useWaypoint('cinder_fields')).toBe(true);
    expect(w.area.def.id).toBe('cinder_fields');
  });

  it('areas persist while the game runs', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const m = w.area.monsters[0];
    m.life = 1;
    w.enterArea('town', 'start');
    w.enterArea('cinder_fields', 'start');
    expect(w.area.monsters.find((x) => x.id === m.id)?.life).toBe(1);
  });
});

describe('combat', () => {
  it('melee kills a monster and grants experience', () => {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    const m = nextToMonster(w);
    const xp = w.char.xp;
    run(w, 20, () => {
      w.player.life = w.stats.maxLife;
      if (!w.player.action && !m.dead) w.cmdSkill('attack', m.x, m.y, m.id);
    });
    expect(m.dead).toBe(true);
    expect(w.char.xp).toBeGreaterThan(xp);
  });

  it('fire bolt hits at range', () => {
    const w = makeWorld('arcanist');
    w.enterArea('cinder_fields', 'start');
    const m = nextToMonster(w);
    const life = m.life;
    w.player.mana = 100;
    w.cmdSkill('fire_bolt', m.x, m.y, m.id);
    run(w, 1);
    expect(m.life).toBeLessThan(life);
  });

  it('hunter shoots arrows with a bow', () => {
    const w = makeWorld('hunter');
    w.enterArea('cinder_fields', 'start');
    const m = nextToMonster(w);
    w.player.mana = 100;
    run(w, 6, () => {
      w.player.life = w.stats.maxLife;
      if (!w.player.action && !m.dead) w.cmdSkill('power_shot', m.x, m.y, m.id);
    });
    expect(m.life).toBeLessThan(m.maxLife);
  });

  it('monsters notice and hurt an idle player', () => {
    const w = makeWorld('arcanist');
    w.enterArea('cinder_fields', 'start');
    nextToMonster(w);
    run(w, 8, () => (w.player.invuln = 0));
    expect(w.player.life < w.stats.maxLife || w.player.dead).toBe(true);
  });

  it('death drops the player in town, losing some gold', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    w.player.invuln = 0;
    w.char.gold = 1000;
    w.damagePlayer(elemDamage('fire', 1e6), { level: 1 });
    expect(w.player.dead).toBe(true);
    w.respawn();
    expect(w.area.def.id).toBe('town');
    expect(w.player.life).toBe(w.stats.maxLife);
    expect(w.char.gold).toBe(800);
  });

  it('hardcore death is permanent', () => {
    const w = makeWorld();
    w.char.hardcore = true;
    w.enterArea('cinder_fields', 'start');
    w.player.invuln = 0;
    w.damagePlayer(elemDamage('phys', 1e6), { level: 1 });
    expect(w.char.dead).toBe(true);
  });
});

describe('items in the world', () => {
  it('walking over gold picks it up', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    const g = w.char.gold;
    w.area.ground.push({ id: 999, x: w.player.x, y: w.player.y, gold: 50, t: 0 });
    run(w, 0.1);
    expect(w.char.gold).toBe(g + 50);
  });

  it('picks up items into the inventory and equips them', () => {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    const helm = makeItem('cap');
    w.dropToGround(helm, w.player.x + 1, w.player.y, false);
    const g = w.area.ground[w.area.ground.length - 1];
    w.cmdInteract({ kind: 'item', id: g.id });
    run(w, 2);
    expect(w.char.inventory.some((e) => e.item.uid === helm.uid)).toBe(true);
    const def = w.stats.def;
    expect(w.equip(helm.uid)).toBeNull();
    expect(w.stats.def).toBeGreaterThan(def);
  });

  it('potions heal over time', () => {
    const w = makeWorld();
    w.player.life = 10;
    expect(w.usePotion('hp')).toBe(true);
    run(w, 3.5);
    expect(w.player.life).toBeGreaterThanOrEqual(Math.min(40, w.stats.maxLife));
  });

  it('drinks for what is missing, counting healing already on its way', () => {
    const w = makeWorld();
    w.char.potions = { hp1: 2, hp2: 1, hp3: 1 };
    w.stats.maxLife = 500;
    w.player.life = 450;
    expect(w.nextPotion('hp')).toBe('hp2');
    expect(w.usePotion('hp')).toBe(true);
    expect(w.char.potions.hp2).toBeUndefined();
    expect(w.nextPotion('hp')).toBe('hp1');
    w.player.life = 100;
    expect(w.nextPotion('hp')).toBe('hp3');
  });

  describe('a pickup with no room', () => {
    it('rare drops announce themselves with their own sound', () => {
      const w = makeWorld();
      const drop = w as unknown as { spawnDrops(x: number, y: number, mlvl: number, tier: 'boss'): void };
      let rares = 0;
      for (let i = 0; i < 60; i++) {
        w.area.ground.length = 0;
        w.events.length = 0;
        drop.spawnDrops(w.player.x, w.player.y, 30, 'boss');
        const dropped = w.area.ground.filter((g) => g.item?.rarity === 'rare').length;
        rares += dropped;
        expect(w.events.filter((e) => e.type === 'sound' && e.id === 'rare').length).toBe(dropped);
      }
      expect(rares).toBeGreaterThan(0);
    });

    const thuds = (w: World) => w.events.filter((e) => e.type === 'sound' && e.id === 'thud').length;
    const settled = (w: World, base: string) => {
      w.dropToGround(makeItem(base), w.player.x, w.player.y, false);
      const g = w.area.ground[w.area.ground.length - 1];
      g.t = 5;
      return g;
    };

    it('hops the potion back up with one thud, however often it is clicked', () => {
      const w = makeWorld();
      w.char.potions = { hp1: 8 };
      const g = settled(w, 'hp1');
      w.pickup(g);
      expect(g.t).toBe(0);
      expect(thuds(w)).toBe(1);
      w.pickup(g);
      expect(thuds(w)).toBe(1);
      g.t = LOOT_BOUNCE;
      w.pickup(g);
      expect(thuds(w)).toBe(2);
    });

    it('hops gear left behind by a full backpack', () => {
      const w = makeWorld();
      while (addToInventory(w.char, makeItem('quilted_armor')));
      const g = settled(w, 'quilted_armor');
      w.pickup(g);
      expect(w.area.ground).toContain(g);
      expect(g.t).toBe(0);
      expect(thuds(w)).toBe(1);
    });

    it('stays quiet when the item fits', () => {
      const w = makeWorld();
      const g = settled(w, 'quilted_armor');
      w.pickup(g);
      expect(w.area.ground).not.toContain(g);
      expect(thuds(w)).toBe(0);
    });
  });

  it('leaves potions on the ground when the pool has no room', () => {
    const w = makeWorld();
    w.char.potions = { hp1: 8 };
    const bag = w.char.inventory.length;
    w.dropToGround(makeItem('hp1'), w.player.x, w.player.y, false);
    const g = w.area.ground[w.area.ground.length - 1];
    w.pickup(g);
    expect(w.area.ground).toContain(g);
    expect(w.char.inventory.length).toBe(bag);
    w.dropToGround(makeItem('hp2'), w.player.x, w.player.y, false);
    w.pickup(w.area.ground[w.area.ground.length - 1]);
    expect(w.char.potions).toEqual({ hp1: 7, hp2: 1 });
  });

  it('identify and socket at the sage', () => {
    const w = makeWorld();
    const it = makeItem('cap');
    it.sockets = 2;
    const gem = makeItem('gem_ruby_1');
    w.char.inventory.push({ item: it, x: 0, y: 0 }, { item: gem, x: 3, y: 0 });
    expect(w.socketTargets().map((x) => x.uid)).toContain(it.uid);
    expect(w.socketGem(gem.uid, it.uid)).toBe(true);
    expect(it.gems).toEqual(['gem_ruby_1']);
    const unk = makeItem('ring', 5, 'magic');
    unk.identified = false;
    w.char.inventory.push({ item: unk, x: 5, y: 0 });
    expect(w.identifyAll()).toBe(1);
  });
});

describe('quests', () => {
  it('cleansing the Hollow Cave rewards a skill point from the sage', () => {
    const w = makeWorld();
    w.enterArea('hollow_cave', 'start');
    expect(w.questState('hollow')).toBe('active');
    for (const m of w.area.monsters) w.damageMonster(m, elemDamage('fire', 1e7));
    // The super unique resists fire partially but not fully, so everything is dead.
    expect(w.area.monsters.every((m) => m.dead)).toBe(true);
    expect(w.questState('hollow')).toBe('done');
    w.enterArea('town', 'start');
    const sp = w.char.skillPoints;
    const sage = w.area.npcs.find((n) => n.kind === 'sage')!;
    w.cmdInteract({ kind: 'npc', id: sage.id });
    run(w, 6);
    expect(w.char.skillPoints).toBe(sp + 1);
    expect(w.questState('hollow')).toBe('rewarded');
  });

  it('reveals only the last five creatures of the Hollow Cave purge', () => {
    const w = makeWorld();
    w.enterArea('cinder_fields', 'start');
    expect(w.questStrays()).toEqual([]);
    w.enterArea('hollow_cave', 'start');
    expect(w.questStrays()).toEqual([]);
    for (const m of w.area.monsters.slice(6)) w.damageMonster(m, elemDamage('fire', 1e7));
    expect(w.questStrays()).toEqual([]);
    w.damageMonster(w.area.monsters[5], elemDamage('fire', 1e7));
    expect(w.questStrays()).toHaveLength(5);
    w.damageMonster(w.area.monsters[0], elemDamage('fire', 1e7));
    expect(w.questStrays()).toHaveLength(4);
    for (const m of w.area.monsters) w.damageMonster(m, elemDamage('fire', 1e7));
    expect(w.questStrays()).toEqual([]);
  });

  it('killing the Mother of Cinders opens the road south but not the next difficulty', () => {
    const w = makeWorld();
    w.enterArea('hellforge', 'start');
    const boss = w.area.monsters.find((m) => m.superId === 'mother')!;
    expect(boss).toBeTruthy();
    expect(w.roadSouthOpen).toBe(false);
    // She cannot be touched from outside her hall.
    w.damageMonster(boss, elemDamage('cold', 1e7));
    expect(boss.dead).toBe(false);
    expect(w.enterHall()).toBe(true);
    w.damageMonster(boss, elemDamage('cold', 1e7));
    expect(w.questState('forge')).toBe('done');
    expect(w.roadSouthOpen).toBe(true);
    expect(w.char.maxDifficulty).toBe(0);
    expect(w.events.some((e) => e.type === 'story' && e.id === 'forge_end')).toBe(true);
    expect(w.events.some((e) => e.type === 'victory')).toBe(false);
  });
});

describe('long simulation', () => {
  for (const cls of ['reaver', 'arcanist', 'hunter'] as const) {
    it(`${cls} bot clears monsters in the Cinder Fields without errors`, () => {
      const w = makeWorld(cls, 4242);
      w.enterArea('cinder_fields', 'start');
      const skill = w.char.hotbar[1]!;
      let kills = 0;
      const total = w.area.monsters.length;
      run(w, 240, () => {
        if (w.player.dead) w.respawn(), w.enterArea('cinder_fields', 'start');
        if (w.player.life < w.stats.maxLife * 0.5) w.player.life = w.stats.maxLife;
        w.player.mana = w.stats.maxMana;
        if (w.player.action || w.player.intent) return;
        const live = w.area.monsters.filter((m) => !m.dead);
        if (!live.length) return;
        live.sort((a, b) => Math.hypot(a.x - w.player.x, a.y - w.player.y) - Math.hypot(b.x - w.player.x, b.y - w.player.y));
        const m = live[0];
        w.cmdSkill(skill, m.x, m.y, m.id);
      });
      kills = total - w.area.monsters.filter((m) => !m.dead).length;
      expect(kills).toBeGreaterThan(15);
      expect(w.char.level).toBeGreaterThan(1);
    });
  }

  it('points the way: the exit that leads toward the objective', () => {
    const w = makeWorld('reaver');
    // A new hero is sent to the Hollow Cave, off the Cinder Fields.
    expect(w.objectiveArea()).toBe('hollow_cave');
    expect(w.wayExit()?.to).toBe('cinder_fields');
    w.enterArea('cinder_fields', 'start');
    expect(w.wayExit()?.to).toBe('hollow_cave');
    w.enterArea('hollow_cave', 'start');
    expect(w.wayExit()).toBeNull();
    // Further on, the road to the Hellforge runs through Gloomwood and the Catacombs.
    w.setQuest('hollow', 'rewarded');
    w.setQuest('bishop', 'rewarded');
    w.setQuest('forge', 'active');
    w.enterArea('gloomwood', 'start');
    expect(w.wayExit()?.to).toBe('catacombs1');
    // With a reward waiting, the way leads home.
    w.setQuest('forge', 'done');
    expect(w.objectiveArea()).toBe('town');
    expect(w.wayExit()?.to).toBe('cinder_fields');
  });

  it('gathers gold from a stride away, but leaves items until stood on', () => {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    w.area.monsters.length = 0;
    const p = w.player;
    const before = w.char.gold;
    w.area.ground.push({ id: 998, x: p.x + 1.3, y: p.y, gold: 50, t: 0 });
    w.dropToGround(makeItem('short_sword'), p.x - 1.3, p.y, false);
    run(w, 0.2);
    expect(w.char.gold).toBe(before + 50);
    expect(w.area.ground.some((g) => g.item)).toBe(true);
  });
});

describe('monster swings', () => {
  it('wind up for longer the bigger the monster', () => {
    expect(meleeWindup(MONSTERS.imp)).toBeCloseTo(0.3);
    expect(meleeWindup(MONSTERS.brute)).toBeGreaterThan(0.35);
    expect(meleeWindup(MONSTERS.karrik)).toBeCloseTo(0.55);
    for (const d of Object.values(MONSTERS)) expect(meleeWindup(d)).toBeLessThanOrEqual(0.55);
  });

  it('give a hero a moment to step away before a brute lands its blow', () => {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    w.area.monsters.length = 0;
    const p = w.player;
    const m = w.spawnMonster(w.area, 'brute', p.x + 1, p.y, 'normal', {});
    m.alert = true;
    m.atkCd = 0;
    for (let i = 0; i < 30 && m.action?.kind !== 'melee'; i++) w.step(1 / 30);
    expect(m.action?.kind).toBe('melee');
    expect(m.action!.hitAt).toBeCloseTo(meleeWindup(MONSTERS.brute));
    // An imp's blow would have landed by now; the brute is still drawing back.
    run(w, 0.32);
    expect(m.action?.done).toBe(false);
    run(w, 0.1);
    expect(m.action?.done).toBe(true);
  });
});

describe('archers', () => {
  it('step back from a hero slowly enough that a chilled one in the frost still closes in', () => {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    w.area.monsters.length = 0;
    const p = w.player;
    p.invuln = 99;
    const m = w.spawnMonster(w.area, 'frozen_bowman', p.x + 2, p.y, 'normal', {});
    m.alert = true;
    const d0 = Math.hypot(m.x - p.x, m.y - p.y);
    run(w, 1);
    const moved = Math.hypot(m.x - p.x, m.y - p.y) - d0;
    expect(moved).toBeGreaterThan(0.05);
    // A chilled hero in Act 3's frost walks at 4.6 x 0.6 x 0.78, about 2.15 tiles a second.
    expect(m.speed * RANGED_BACKOFF).toBeLessThan(4.6 * 0.6 * 0.78 - 0.8);
    expect(moved).toBeLessThan(4.6 * 0.6 * 0.78 - 0.8);
  });
});

describe('the death screen', () => {
  function killedBy(id: string, dx: number) {
    const w = makeWorld('reaver');
    w.enterArea('cinder_fields', 'start');
    w.area.monsters.length = 0;
    const p = w.player;
    const m = w.spawnMonster(w.area, id, p.x + dx, p.y, 'normal', {});
    m.alert = true;
    p.invuln = 0;
    for (let i = 0; i < 30 * 20 && !p.dead; i++) {
      p.life = Math.min(p.life, 1);
      w.step(1 / 30);
    }
    return w;
  }

  it('names the monster that landed the killing blow', () => {
    expect(killedBy('imp', 1).killedBy).toBe('Slain by a Cinder Imp');
  });

  it('names an archer for its arrow', () => {
    expect(killedBy('archer', 5).killedBy).toBe('Slain by a Bone Archer');
  });

  it('names the monster behind fire on the ground and a bell\'s ring', () => {
    for (const how of ['hazard', 'ring']) {
      const w = makeWorld('reaver');
      w.enterArea('cinder_fields', 'start');
      w.area.monsters.length = 0;
      const p = w.player;
      const m = w.spawnMonster(w.area, 'bellwarden', p.x + 6, p.y, 'normal', {});
      m.stun = 99;
      p.invuln = 0;
      p.life = 1;
      const dmg = { ...elemDamage('fire', 500) };
      if (how === 'hazard') w.area.hazards.push({ x: p.x, y: p.y, t: 0, delay: 0.1, dur: 0.05, radius: 2, dmg, owner: 'monster', src: m, burnDps: 0, srcLevel: m.level, fired: false });
      else w.area.rings.push({ x: p.x + 1, y: p.y, r: 0.4, speed: 6.5, max: 4, dmg, srcLevel: m.level, src: m, passed: false, hit: new Set() });
      run(w, 1);
      expect(p.dead, how).toBe(true);
      expect(w.killedBy, how).toBe('Slain by a Bellwarden');
    }
  });

  it('says how much gold getting up will cost, and takes that much', () => {
    const w = killedBy('imp', 1);
    w.char.gold = 1000;
    expect(w.deathGoldLoss).toBe(200);
    w.respawn();
    expect(w.char.gold).toBe(800);
    expect(w.killedBy).toBe('');
  });
});
