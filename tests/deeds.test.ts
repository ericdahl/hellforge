import { describe, expect, it } from 'vitest';
import { createCharacter, migrateCharacter, slotsFor, type Character } from '../src/game/character';
import { DEED_BY_ID, DEEDS, deedReward, type DeedId } from '../src/game/deeds';
import { depthCinders } from '../src/game/depths';
import { forgePreview, type ForgeAction } from '../src/game/forge';
import { makeItem, SETS, type Item, type Slot } from '../src/game/items';
import { WYRM_AREA, WYRM_FROM } from '../src/game/wyrm';
import { elemDamage, SPREE_TIERS, World, type Monster, type ShrineKind } from '../src/game/world';
import { makeWorld, run } from './helpers';
import v1Save from './fixtures/save-v1.json';

const BIG = elemDamage('phys', 1e9);
const DAY = 20261213;

/** What the hero holds that a deed can pay in. */
const purse = (w: World) => ({ gold: w.char.gold, cinders: w.char.forge.cinders });
const earned = (w: World, id: DeedId) => (w.char.deeds ?? []).filter((d) => d === id).length;
const announced = (w: World, id: DeedId) => w.events.filter((e) => e.type === 'announce' && e.text === `Deed: ${DEED_BY_ID[id].name}`).length;
/** What a deed adds to the purse, for comparing against what the event did. */
const pays = (id: DeedId) => ({ gold: DEED_BY_ID[id].gold ?? 0, cinders: DEED_BY_ID[id].cinders ?? 0 });
const plus = (a: { gold: number; cinders: number }, b: { gold: number; cinders: number }) => ({ gold: a.gold + b.gold, cinders: a.cinders + b.cinders });

/** A hero strong enough to stand anywhere in the story, at the start of an area. */
function strong(area: string, char?: Character, seed = 1234) {
  const w = char ? new World(char, seed) : makeWorld('reaver', seed);
  w.char.level = 45;
  w.refreshStats();
  w.player.life = w.stats.maxLife;
  w.enterArea(area, 'start');
  w.player.invuln = 1e6;
  w.events.length = 0;
  return w;
}

/** Kills one at a time, with the spree reset between them, so that no spree deed muddies what is being tested. */
function slayAll(w: World, which: (m: Monster) => boolean) {
  for (let guard = 0; guard < 500; guard++) {
    const m = w.area.monsters.find((x) => !x.dead && which(x));
    if (!m) return;
    m.calm = false;
    w.damageMonster(m, BIG);
    w.streak = { n: 0, t: 0, tier: -1 };
  }
  throw new Error('the area would not empty');
}

/** Kills everything in the area that has to die for it to count as purged. */
const purge = (w: World) => slayAll(w, (m) => !m.thief);

describe('the list of deeds', () => {
  it('is twelve goals, each with its own id and name, and each paying gold or Cinders but not both', () => {
    expect(DEEDS).toHaveLength(12);
    expect(new Set(DEEDS.map((d) => d.id)).size).toBe(12);
    expect(new Set(DEEDS.map((d) => d.name)).size).toBe(12);
    for (const d of DEEDS) {
      expect(!!d.gold !== !!d.cinders, d.id).toBe(true);
      expect(d.ask.length, d.id).toBeGreaterThan(5);
    }
    expect(deedReward(DEED_BY_ID.tithe_5)).toBe(`+${(2000).toLocaleString()} gold`);
    expect(deedReward(DEED_BY_ID.hell)).toBe('+200 Cinders');
  });

  it('an old save loads with no deeds and can earn one', () => {
    const c = structuredClone(v1Save) as unknown as Character;
    migrateCharacter(c);
    expect(c.deeds).toBeUndefined();
    const w = new World(c, 5);
    expect(w.hasDeed('massacre')).toBe(false);
    w.earnDeed('massacre');
    expect(c.deeds).toEqual(['massacre']);
  });
});

describe('earning a deed', () => {
  it('is announced across the screen with its reward, plays the quest sound and pays, once', () => {
    const w = makeWorld();
    w.events.length = 0;
    const before = purse(w);
    w.earnDeed('full_set');
    expect(w.char.deeds).toEqual(['full_set']);
    expect(purse(w)).toEqual(plus(before, pays('full_set')));
    const an = w.events.find((e) => e.type === 'announce');
    expect(an).toMatchObject({ type: 'announce', text: 'Deed: Matched', sub: `+${(3000).toLocaleString()} gold`, color: '#e8c860' });
    expect(w.events.some((e) => e.type === 'sound' && e.id === 'quest')).toBe(true);
    w.events.length = 0;
    w.earnDeed('full_set');
    expect(w.char.deeds).toEqual(['full_set']);
    expect(purse(w)).toEqual(plus(before, pays('full_set')));
    expect(w.events).toEqual([]);
  });

  it('Cinders go to the Forge', () => {
    const w = makeWorld();
    const before = purse(w);
    w.earnDeed('hell');
    expect(purse(w)).toEqual(plus(before, pays('hell')));
  });
});

describe('each deed is earned where it happens', () => {
  it('Massacre and Hell Unleashed: reaching those spree ranks, once each', () => {
    const w = strong('cinder_fields');
    const p = w.player;
    const spree = (n: number) => {
      w.streak = { n: 0, t: 0, tier: -1 };
      for (let i = 0; i < n; i++) w.damageMonster(w.spawnMonster(w.area, 'imp', p.x + 1, p.y, 'normal', {}), BIG);
    };
    const start = purse(w);
    spree(15);
    expect(earned(w, 'massacre')).toBe(0);
    expect(purse(w)).toEqual(start);
    spree(16);
    expect(earned(w, 'massacre')).toBe(1);
    expect(earned(w, 'hell_unleashed')).toBe(0);
    expect(purse(w)).toEqual(plus(start, pays('massacre')));
    spree(SPREE_TIERS[SPREE_TIERS.length - 1].n);
    expect(earned(w, 'massacre')).toBe(1);
    expect(earned(w, 'hell_unleashed')).toBe(1);
    expect(announced(w, 'massacre')).toBe(1);
    expect(announced(w, 'hell_unleashed')).toBe(1);
    const both = plus(plus(start, pays('massacre')), pays('hell_unleashed'));
    expect(purse(w)).toEqual(both);
    spree(50);
    expect(purse(w)).toEqual(both);
    expect(w.char.deeds).toEqual(['massacre', 'hell_unleashed']);
  });

  it('Tax Collector: the fifth Tithe Imp caught', () => {
    let found: { w: World; imp: Monster } | undefined;
    for (let seed = 1; seed < 40 && !found; seed++) {
      const w = strong('cinder_fields', undefined, seed);
      const imp = w.area.monsters.find((m) => m.thief);
      if (imp) found = { w, imp };
    }
    const { w, imp } = found!;
    w.char.tithes = 4;
    const before = purse(w);
    w.damageMonster(imp, BIG);
    expect(w.char.tithes).toBe(5);
    expect(earned(w, 'tithe_5')).toBe(1);
    expect(purse(w)).toEqual(plus(before, pays('tithe_5')));
    // The sixth pays nothing more.
    (w as unknown as { jackpot(m: Monster): void }).jackpot(imp);
    expect(w.char.tithes).toBe(6);
    expect(earned(w, 'tithe_5')).toBe(1);
    expect(purse(w)).toEqual(plus(before, pays('tithe_5')));
  });

  it('Scourge: a hero who has already purged twelve areas earns it on the next purge, and only once', () => {
    const c = createCharacter('Old', 'reaver');
    c.purges = 12;
    delete c.deeds;
    const w = strong('cinder_fields', JSON.parse(JSON.stringify(c)) as Character);
    expect(w.char.deeds).toBeUndefined();
    const before = purse(w);
    purge(w);
    expect(w.area.purged).toBe(true);
    expect(w.char.purges).toBe(13);
    expect(earned(w, 'purge_10')).toBe(1);
    expect(purse(w)).toEqual(plus(before, pays('purge_10')));
    w.enterArea('hollow_cave', 'start');
    w.player.invuln = 1e6;
    const after = purse(w);
    purge(w);
    expect(w.char.purges).toBe(14);
    expect(earned(w, 'purge_10')).toBe(1);
    expect(purse(w)).toEqual(after);
  });

  it('Scourge is not earned before the tenth purge', () => {
    const w = strong('cinder_fields');
    w.char.purges = 8;
    purge(w);
    expect(w.char.purges).toBe(9);
    expect(w.hasDeed('purge_10')).toBe(false);
  });

  describe('Dry Hall', () => {
    /** Goes into the hall, drinks or not, and kills its boss. */
    function hall(area: string, drink: 'inside' | 'before' | 'no', w = strong(area)) {
      w.char.potions = { hp1: 5, mp1: 5 };
      if (drink === 'before') expect(w.usePotion('hp')).toBe(true);
      expect(w.enterHall()).toBe(true);
      w.player.invuln = 1e6;
      if (drink === 'inside') expect(w.usePotion('hp')).toBe(true);
      const boss = w.area.monsters.find((m) => m.id === w.area.arena!.bossId)!;
      const before = purse(w);
      w.damageMonster(boss, BIG);
      expect(boss.dead).toBe(true);
      expect(w.area.arena!.sealed).toBe(false);
      return { w, before };
    }

    it('is not earned by a hero who drank a potion inside the hall', () => {
      const { w, before } = hall('sunken_chapel', 'inside');
      expect(w.hasDeed('dry_hall')).toBe(false);
      expect(purse(w)).toEqual(before);
    });

    it('is earned without a potion inside, even after one drunk on the way, and only once', () => {
      const { w, before } = hall('sunken_chapel', 'before');
      expect(earned(w, 'dry_hall')).toBe(1);
      expect(purse(w)).toEqual(plus(before, pays('dry_hall')));
      w.enterArea('catacombs2', 'start');
      const again = hall('catacombs2', 'no', w);
      expect(earned(w, 'dry_hall')).toBe(1);
      expect(purse(w)).toEqual(again.before);
    });
  });

  it('Unbowed: all three waves of a Cursed shrine, and not before the last, once', () => {
    const w = strong('cinder_fields');
    /** Breaks a cursed shrine's ambush, and gives back the purse from just before its last wave fell. */
    const ambush = () => {
      const had = earned(w, 'ambush');
      const o = { id: 99990 + w.area.objects.length, x: w.player.x, y: w.player.y, kind: 'shrine' as const, used: false, shrine: 'cursed' as ShrineKind };
      w.area.objects.push(o);
      w.cmdInteract({ kind: 'object', id: o.id });
      run(w, 0.5);
      expect(o.used).toBe(true);
      let before = purse(w);
      for (let wave = 1; wave <= 3; wave++) {
        const pack = w.area.monsters.filter((m) => m.ambush !== undefined && !m.dead);
        expect(pack.length).toBeGreaterThan(0);
        before = purse(w);
        for (const m of pack) w.damageMonster(m, BIG);
        if (wave === 3) break;
        expect(earned(w, 'ambush'), `after wave ${wave}`).toBe(had);
        run(w, 2);
      }
      return before;
    };
    let before = ambush();
    expect(earned(w, 'ambush')).toBe(1);
    expect(purse(w)).toEqual(plus(before, pays('ambush')));
    before = ambush();
    expect(earned(w, 'ambush')).toBe(1);
    expect(purse(w)).toEqual(before);
  });

  it('Wyrmbreaker: the Brass Wyrm yields, on top of what he pays', () => {
    const roost = (deeds?: string[]) => {
      const w = makeWorld();
      w.char.level = 30;
      w.char.deeds = deeds;
      w.refreshStats();
      w.enterArea(WYRM_AREA, 'exit', WYRM_FROM);
      w.player.invuln = 999;
      const m = w.wyrm()!;
      w.wyrmChallenge();
      const before = purse(w);
      w.damageMonster(m, elemDamage('phys', m.maxLife * 50));
      expect(m.wyrm).toBe('yielded');
      return { w, before };
    };
    const first = roost();
    expect(earned(first.w, 'wyrm')).toBe(1);
    expect(purse(first.w)).toEqual(plus(first.before, { gold: 0, cinders: 60 + pays('wyrm').cinders }));
    // A hero who already has it gets only the Wyrm's own 60.
    const second = roost(['wyrm']);
    expect(earned(second.w, 'wyrm')).toBe(1);
    expect(purse(second.w)).toEqual(plus(second.before, { gold: 0, cinders: 60 }));
  });

  it('Master Smith: a heat that leaves an item at +10, once', () => {
    const w = makeWorld();
    const c = w.char;
    c.gold = 10_000_000;
    c.forge.cinders = 1_000_000;
    c.forge.xp = 10_000;
    /** Heats until the item reaches +10, and gives back the purse as it should be after that last heat with no deed. */
    const toTen = (it: Item) => {
      it.forge = 9;
      const had = earned(w, 'forge_10');
      for (let i = 0; i < 400; i++) {
        const a: ForgeAction = { type: 'heat', uid: it.uid };
        const cost = forgePreview(c, a).cost;
        const before = purse(w);
        const r = w.forge(a);
        expect(r.ok).toBe(true);
        if (it.forge === 10) return { gold: before.gold - cost.gold, cinders: before.cinders - cost.cinders };
        // Not yet: a crack back to +8 earns nothing.
        expect(earned(w, 'forge_10')).toBe(had);
      }
      throw new Error('never reached +10');
    };
    const sword = c.equipment.weapon!;
    let want = toTen(sword);
    expect(earned(w, 'forge_10')).toBe(1);
    expect(purse(w)).toEqual(plus(want, pays('forge_10')));
    // Taken back to +9 and heated again: the second +10 pays nothing.
    want = toTen(sword);
    expect(earned(w, 'forge_10')).toBe(1);
    expect(purse(w)).toEqual(want);
  });

  it('Matched: wearing every piece of a set at once, and not one piece short', () => {
    const w = makeWorld('reaver');
    const c = w.char;
    const set = SETS.find((s) => s.classId === 'reaver')!;
    const pieces = set.pieces.map((p) => ({ ...makeItem(p.base, 40, 'set'), setId: set.id, uniqueId: p.id, name: p.name, identified: true, mods: p.mods.map((m) => ({ stat: m.stat, value: m.max })) }) as Item);
    /** Wears these pieces and nothing else of the set. */
    const wear = (items: Item[]) => {
      for (const [slot, it] of Object.entries(c.equipment)) if (it?.setId) delete c.equipment[slot as Slot];
      for (const it of items) {
        const slot = slotsFor(it, c).find((s) => !c.equipment[s]?.setId)!;
        c.equipment[slot] = it;
      }
      w.refreshStats();
    };
    const before = purse(w);
    wear(pieces.slice(0, -1));
    expect(w.hasDeed('full_set')).toBe(false);
    wear(pieces);
    expect(earned(w, 'full_set')).toBe(1);
    expect(purse(w)).toEqual(plus(before, pays('full_set')));
    wear(pieces.slice(1));
    wear(pieces);
    expect(earned(w, 'full_set')).toBe(1);
    expect(purse(w)).toEqual(plus(before, pays('full_set')));
  });

  describe('Delver', () => {
    /** A hero with the Underforge open. Dry Hall is already theirs, so a warden in a hall pays nothing extra here. */
    function deep() {
      const w = makeWorld('reaver', 1234);
      w.char.deeds = ['dry_hall'];
      w.char.level = 45;
      w.setQuest('rekindle', 'rewarded');
      w.refreshStats();
      w.player.life = w.stats.maxLife;
      return w;
    }
    function slayWarden(w: World) {
      w.player.invuln = 999;
      w.enterHall();
      const m = w.wardenAlive()!;
      m.shield = 0;
      const before = purse(w);
      w.damageMonster(m, elemDamage('phys', m.maxLife * 50));
      expect(w.wardenAlive()).toBeUndefined();
      return before;
    }
    const floorCinders = (w: World, before: { gold: number; cinders: number }) => w.char.forge.cinders - before.cinders;

    it('is earned on clearing a floor at Depth 10 or below, once, and not above it', () => {
      const w = deep();
      w.char.deepest = [10];
      expect(w.descend(6)).toBe(true);
      slayWarden(w);
      expect(w.hasDeed('depth_10')).toBe(false);
      expect(w.descend(11)).toBe(true);
      let before = slayWarden(w);
      const plain = depthCinders(11);
      expect(earned(w, 'depth_10')).toBe(1);
      expect(floorCinders(w, before)).toBe(plain + pays('depth_10').cinders);
      expect(w.descend(11)).toBe(true);
      before = slayWarden(w);
      expect(earned(w, 'depth_10')).toBe(1);
      expect(floorCinders(w, before)).toBe(plain);
    });

    it('is not earned on a Daily Descent floor', () => {
      const w = deep();
      w.char.daily.run = { day: DAY, official: true, floor: 10, time: 0, deaths: 0 };
      expect(w.descendDaily(DAY)).toBe(true);
      expect(w.depth).toBe(10);
      slayWarden(w);
      expect(w.hasDeed('depth_10')).toBe(false);
    });
  });

  describe("Nightmare's End and Hell's End", () => {
    /** Kills the Unlit on a difficulty, and gives back the purse from just before. Dry Hall is already had, as the Unlit falls in a hall. */
    function finish(difficulty: number, deeds: string[] = ['dry_hall']) {
      const c = createCharacter('T', 'reaver');
      c.maxDifficulty = difficulty;
      c.difficulty = difficulty;
      c.deeds = deeds;
      const w = new World(c, 3);
      w.setQuest('forge', 'rewarded');
      w.setQuest('hollow_sun', 'done');
      w.char.level = 60;
      w.refreshStats();
      w.enterArea('hellforge_heart', 'start');
      w.player.invuln = 1e6;
      const b = w.area.monsters.find((m) => m.superId === 'unlit')!;
      b.calm = false;
      w.enterHall();
      w.player.invuln = 1e6;
      const before = purse(w);
      w.damageMonster(b, elemDamage('fire', 1e10));
      expect(b.dead).toBe(true);
      expect(w.events.some((e) => e.type === 'victory')).toBe(true);
      return { w, before };
    }

    it('finishing Act 3 on Normal earns neither', () => {
      const { w } = finish(0);
      expect(w.hasDeed('nightmare')).toBe(false);
      expect(w.hasDeed('hell')).toBe(false);
    });

    for (const [difficulty, id] of [[1, 'nightmare'], [2, 'hell']] as const) {
      it(`finishing Act 3 on ${difficulty === 1 ? 'Nightmare' : 'Hell'} earns ${DEED_BY_ID[id].name}, once`, () => {
        const { w, before } = finish(difficulty);
        expect(earned(w, id)).toBe(1);
        expect(w.hasDeed(id === 'hell' ? 'nightmare' : 'hell')).toBe(false);
        expect(purse(w)).toEqual(plus(before, pays(id)));
        const again = finish(difficulty, [id, 'dry_hall']);
        expect(earned(again.w, id)).toBe(1);
        expect(purse(again.w)).toEqual(again.before);
      });
    }
  });
});
