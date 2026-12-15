import { describe, expect, it } from 'vitest';
import { addToInventory, createCharacter, equippedMods, type Character } from '../src/game/character';
import { forgeApply, forgePreview, itemAffixes, MASTERY_RANKS, RECIPE_RANK } from '../src/game/forge';
import {
  AFFIXES, baseInTier, BASES, baseOf, displayName, generateItem, itemPower, legendBaseAt, makeItem, makeLegend, setPiecesAt, uniquesAt, rollDrops, rootBase, SET_BY_ID, SET_PIECES,
  tierOf, UNIQUE_BY_ID, UNIQUES, type Item, type Slot,
} from '../src/game/items';
import { DIFFICULTY_LEVELS } from '../src/game/areas';
import { collectionId } from '../src/ui/save';
import { Rng } from '../src/game/rng';

const TIERED = BASES.filter((b) => ['weapon', 'shield', 'armor', 'helm', 'gloves', 'boots', 'belt'].includes(b.kind) && !b.tier);

describe('exceptional and elite bases', () => {
  it('every weapon and armor base comes in all three tiers, stronger each time', () => {
    for (const b of TIERED) {
      const x = baseInTier(b, 1)!;
      const e = baseInTier(b, 2)!;
      expect(x.name).toBe(`Emberforged ${b.name}`);
      expect(e.name).toBe(`Hellforged ${b.name}`);
      expect(rootBase(e).id).toBe(b.id);
      if (b.maxDmg) {
        expect(x.maxDmg).toBe(Math.round(b.maxDmg * 2));
        expect(e.maxDmg).toBe(Math.round(b.maxDmg * 3));
      }
      if (b.defMax) expect(e.defMax).toBeGreaterThan(x.defMax!);
      expect(x.qlvl).toBeGreaterThan(35);
      expect(e.qlvl).toBeGreaterThan(x.qlvl);
      expect(e.qlvl).toBeLessThanOrEqual(76);
      expect(e.reqLvl).toBeLessThanOrEqual(60);
      expect(e.w).toBe(b.w);
      expect(e.h).toBe(b.h);
    }
  });

  it('rings, amulets and potions have no tiers', () => {
    expect(baseInTier('ring', 1)).toBeNull();
    expect(baseInTier('hp1', 2)).toBeNull();
  });

  it('the Normal campaign drops exactly what it did before: no tiered bases, affixes or uniques', () => {
    // Area levels in Normal stop at 32, and bosses are two above.
    expect(Math.min(...BASES.filter((b) => b.tier).map((b) => b.qlvl))).toBeGreaterThan(35);
    expect(Math.min(...AFFIXES.filter((a) => a.lvl > 24).map((a) => a.lvl))).toBeGreaterThan(35);
    const rng = new Rng(3);
    for (let i = 0; i < 400; i++) {
      for (const d of rollDrops(rng, 34, 'boss', { mf: 200 })) if (d.kind === 'item') expect(tierOf(d.item)).toBe(0);
    }
  });

  it('Nightmare drops exceptional bases, and Hell elite ones', () => {
    const rng = new Rng(9);
    const tiers = (ilvl: number) => {
      const seen = new Set<number>();
      for (let i = 0; i < 400; i++) seen.add(tierOf(generateItem(rng, ilvl, { kinds: ['weapon', 'armor'] })));
      return seen;
    };
    expect(tiers(48).has(1)).toBe(true);
    expect(tiers(48).has(2)).toBe(false);
    expect(tiers(72).has(2)).toBe(true);
  });

  it('a hero needs the level to wear one', () => {
    const it = generateItem(new Rng(2), 72, { base: 'plate_mail_e', rarity: 'normal' });
    expect(it.reqLvl).toBe(baseOf('plate_mail_e').reqLvl);
    const magic = generateItem(new Rng(2), 72, { base: 'plate_mail_e', rarity: 'magic' });
    expect(magic.reqLvl).toBeGreaterThanOrEqual(baseOf('plate_mail_e').reqLvl!);
  });
});

describe('exceptional and elite uniques', () => {
  const high = UNIQUES.filter((u) => tierOf(u.base) > 0);

  it('sit on tiered bases, with every class getting one of each tier', () => {
    for (const t of [1, 2]) {
      for (const cls of ['reaver', 'arcanist', 'hunter', 'necromancer', 'forgewright', 'hiveborn']) {
        expect(high.some((u) => tierOf(u.base) === t && u.mods.some((md) => md.stat === `skills_${cls}`))).toBe(true);
      }
    }
    for (const u of high) expect(u.qlvl).toBeGreaterThanOrEqual(baseOf(u.base).qlvl);
  });

  it('drop where their base drops, and need no more than the level cap', () => {
    const rng = new Rng(4);
    const found = new Set<string>();
    for (let i = 0; i < 600; i++) {
      const it = generateItem(rng, 74, { rarity: 'unique' });
      expect(it.reqLvl).toBeLessThanOrEqual(60);
      found.add(it.uniqueId!);
    }
    expect(high.filter((u) => tierOf(u.base) === 2).some((u) => found.has(u.id))).toBe(true);
    // Hell leaves the humblest uniques behind.
    expect(found.has('ember_fang')).toBe(false);
  });
});

describe('uniques and set pieces found deep', () => {
  const fang = UNIQUE_BY_ID.ember_fang;
  const at = (ilvl: number, seed = 5) => {
    const it = makeLegend(new Rng(seed), fang, ilvl);
    it.identified = true;
    return it;
  };
  const mod = (it: Item, stat: string) => it.mods.find((md) => md.stat === stat)!.value;

  it('a Normal unique found at item level 50 comes Emberforged, its properties grown as a reforge would', () => {
    expect(fang.qlvl).toBe(2);
    const low = at(20);
    const it = at(50);
    expect(it.base).toBe('short_sword_x');
    expect(it.uniqueId).toBe('ember_fang');
    expect(displayName(it)).toBe('The Ember Fang');
    expect(collectionId(it)).toEqual({ rarity: 'unique', id: 'ember_fang' });
    // Same seed, same roll: plain amounts double, percentages rise a step, the rest stay.
    expect(mod(it, 'edPct')).toBe(mod(low, 'edPct') + 50);
    expect(mod(it, 'fireMax')).toBe(12);
    expect(mod(it, 'ar')).toBe(60);
    expect(mod(it, 'lifeSteal')).toBe(3);
    expect(it.reqLvl).toBeGreaterThanOrEqual(baseOf('short_sword_x').reqLvl!);
    expect(it.def).toBeUndefined();
  });

  it('one found at item level 80 comes Hellforged', () => {
    const it = at(80);
    expect(it.base).toBe('short_sword_e');
    expect(mod(it, 'edPct')).toBe(mod(at(20), 'edPct') + 100);
    expect(mod(it, 'fireMax')).toBe(18);
    expect(it.uniqueId).toBe('ember_fang');
  });

  it('comes on the better base from the drop tables too, within the reach of its quality level', () => {
    const it = generateItem(new Rng(1), 47, { rarity: 'unique', base: 'short_sword' });
    expect(it.uniqueId).toBe('ember_fang');
    expect(it.base).toBe('short_sword_x');
  });

  it('an Emberforged unique found in Hell comes Hellforged', () => {
    const it = makeLegend(new Rng(2), UNIQUE_BY_ID.cinderbrand, 80);
    expect(it.base).toBe('broad_sword_e');
    expect(it.uniqueId).toBe('cinderbrand');
  });

  it('a set piece found at item level 60 comes on a finer base and still counts toward its set', () => {
    const rng = new Rng(8);
    const c = createCharacter('T', 'reaver');
    for (let i = 0; i < 40; i++) {
      const it = generateItem(rng, 60, { rarity: 'set', kinds: ['armor'] });
      const p = SET_PIECES.find((x) => x.id === it.uniqueId)!;
      expect(it.setId).toBe(p.setId);
      expect(it.name).toBe(p.name);
      expect(tierOf(it)).toBe(1);
      expect(rootBase(it).id).toBe(p.base);
      const def = it.mods.find((md) => md.stat === 'defPct');
      const range = p.mods.find((md) => md.stat === 'defPct');
      if (def && range) expect(def.value).toBe(range.max + 40);
      expect(it.def!).toBeGreaterThanOrEqual(baseOf(it).defMin!);
    }
    // Pieces of a set on upgraded bases still give the set's bonus.
    const set = SET_BY_ID.emberwatch;
    const n = Math.min(...Object.keys(set.bonuses).map(Number));
    const pieces = set.pieces.slice(0, n).map((p) => makeLegend(new Rng(1), SET_PIECES.find((x) => x.id === p.id)!, 60));
    for (const it of pieces) {
      expect(tierOf(it)).toBe(1);
      it.identified = true;
      c.equipment[baseOf(it).kind as Slot] = it;
    }
    expect(equippedMods(c)).toEqual(expect.arrayContaining(set.bonuses[n]));
  });

  it('sets never run out: past the reach of every set, the latest ones drop, Hellforged', () => {
    const top = Math.max(...SET_PIECES.map((p) => p.qlvl));
    for (const ilvl of [80, 99]) {
      expect(setPiecesAt(ilvl).length).toBeGreaterThan(0);
      for (const p of setPiecesAt(ilvl)) expect(p.qlvl).toBeGreaterThanOrEqual(top - 10);
      const rng = new Rng(ilvl);
      for (let i = 0; i < 30; i++) {
        const it = generateItem(rng, ilvl, { rarity: 'set', kinds: ['helm', 'armor', 'gloves', 'boots', 'belt', 'shield'] });
        expect(it.rarity).toBe('set');
        expect(tierOf(it)).toBe(2);
      }
    }
    // A ring or amulet can still be a set piece, from smelting or gambling, however deep.
    expect(generateItem(new Rng(1), 99, { rarity: 'set', kinds: ['ring'] }).rarity).toBe('set');
  });

  it('uniques never run out either, however deep the Underforge goes', () => {
    for (const ilvl of [99, 130, 200]) {
      expect(uniquesAt(ilvl).length).toBeGreaterThan(0);
      expect(generateItem(new Rng(ilvl), ilvl, { rarity: 'unique' }).rarity).toBe('unique');
    }
  });

  it('jewelry stays as it is', () => {
    const band = makeLegend(new Rng(1), UNIQUE_BY_ID.wanderers_band, 80);
    expect(band.base).toBe(UNIQUE_BY_ID.wanderers_band.base);
  });

  it('nothing changes at Normal item levels', () => {
    for (let ilvl = 1; ilvl <= 36; ilvl++) {
      for (const d of [...UNIQUES, ...SET_PIECES]) expect(legendBaseAt(d.base, ilvl).id).toBe(d.base);
    }
    const rng = new Rng(3);
    for (let i = 0; i < 300; i++) {
      const it = generateItem(rng, 34, { rarity: i % 2 ? 'unique' : 'set' });
      const d = it.rarity === 'set' ? SET_PIECES.find((x) => x.id === it.uniqueId)! : UNIQUE_BY_ID[it.uniqueId!];
      expect(it.base).toBe(d.base);
      d.mods.forEach((r, k) => expect(it.mods[k].value).toBeGreaterThanOrEqual(r.min));
      d.mods.forEach((r, k) => expect(it.mods[k].value).toBeLessThanOrEqual(r.max));
    }
  });

  it('seeded Nightmare drops hold no unique or set piece more than 45 levels below the item', () => {
    const rng = new Rng(11);
    let legends = 0;
    for (let alvl = 1; alvl <= 32; alvl += 3) {
      const mlvl = alvl + DIFFICULTY_LEVELS[1];
      for (let i = 0; i < 150; i++) {
        for (const d of rollDrops(rng, mlvl, 'boss', { mf: 300 })) {
          if (d.kind !== 'item' || (d.item.rarity !== 'unique' && d.item.rarity !== 'set')) continue;
          const def = d.item.rarity === 'set' ? SET_PIECES.find((x) => x.id === d.item.uniqueId)! : UNIQUE_BY_ID[d.item.uniqueId!];
          expect(def.qlvl).toBeGreaterThanOrEqual(d.item.ilvl - 45);
          expect(baseOf(d.item).qlvl).toBeLessThanOrEqual(d.item.ilvl);
          legends++;
        }
      }
    }
    expect(legends).toBeGreaterThan(100);
  });
});

describe('reforging', () => {
  function hero(maxDifficulty = 2, xp = MASTERY_RANKS[RECIPE_RANK.reforgeElite].xp): Character {
    const c = createCharacter('Smith', 'reaver', false);
    c.gold = 10_000_000;
    c.forge.cinders = 100_000;
    c.forge.essences = { fire: 50, cold: 50, light: 50, poison: 50 };
    c.forge.xp = xp;
    c.maxDifficulty = maxDifficulty;
    return c;
  }
  const give = (c: Character, item: Item) => {
    item.identified = true;
    expect(addToInventory(c, item)).toBe(true);
    return item;
  };
  const cinderstep = () => {
    const it = generateItem(new Rng(1), 10, { rarity: 'unique', base: 'boots' });
    expect(it.uniqueId).toBe('cinderstep');
    return it;
  };

  it("a reforged unique keeps its power", () => {
    const c = hero();
    const it = give(c, cinderstep());
    expect(forgeApply(c, new Rng(1), { type: 'reforge', uid: it.uid }).ok).toBe(true);
    expect(tierOf(it)).toBe(1);
    expect(it.uniqueId).toBe('cinderstep');
    expect(itemPower(it)).toBe('firewalk');
  });

  it('needs Master mastery for Emberforged, Grandmaster for Hellforged', () => {
    const c = hero(2, MASTERY_RANKS[RECIPE_RANK.reforge].xp);
    const it = give(c, makeItem('long_sword'));
    expect(forgePreview(c, { type: 'reforge', uid: it.uid }).error).toBeNull();
    expect(forgeApply(c, new Rng(1), { type: 'reforge', uid: it.uid }).ok).toBe(true);
    expect(it.base).toBe('long_sword_x');
    expect(forgePreview(c, { type: 'reforge', uid: it.uid }).error).toMatch(/Grandmaster/);
  });

  it('needs the difficulty reached, and the item off', () => {
    const c = hero(0);
    const it = give(c, makeItem('long_sword'));
    expect(forgePreview(c, { type: 'reforge', uid: it.uid }).error).toMatch(/Nightmare/);
    c.maxDifficulty = 1;
    const x = give(c, makeItem('long_sword_x'));
    expect(forgePreview(c, { type: 'reforge', uid: x.uid }).error).toMatch(/Hell/);
    const worn = makeItem('cap');
    c.equipment.head = worn;
    worn.identified = true;
    expect(forgePreview(c, { type: 'reforge', uid: worn.uid }).error).toBe('Take it off first');
  });

  it('stops at elite and refuses jewelry', () => {
    const c = hero();
    expect(forgePreview(c, { type: 'reforge', uid: give(c, makeItem('long_sword_e')).uid }).error).toMatch(/Hellforged/);
    expect(forgePreview(c, { type: 'reforge', uid: give(c, makeItem('ring', 10, 'magic')).uid }).error).toMatch(/weapons and armor/);
  });

  it('grows a unique: plain amounts by the tier, percentages by a step, the rest as it was', () => {
    const c = hero();
    const it = give(c, cinderstep());
    const before = Object.fromEntries(it.mods.map((md) => [md.stat, md.value]));
    const def = it.def!;
    forgeApply(c, new Rng(1), { type: 'reforge', uid: it.uid });
    forgeApply(c, new Rng(1), { type: 'reforge', uid: it.uid });
    expect(it.base).toBe('boots_e');
    expect(displayName(it)).toBe('Cinderstep');
    const after = Object.fromEntries(it.mods.map((md) => [md.stat, md.value]));
    expect(after.dex).toBe(before.dex * 3);
    expect(after.defPct).toBe(before.defPct + 80);
    expect(after.frw).toBe(before.frw);
    expect(after.fireRes).toBe(before.fireRes);
    expect(it.def).toBe(def * 3);
    expect(it.reqLvl).toBe(baseOf('boots_e').reqLvl);
  });

  it('tempers a reforged unique within its grown range', () => {
    const c = hero();
    const it = give(c, cinderstep());
    forgeApply(c, new Rng(1), { type: 'reforge', uid: it.uid });
    const dex = itemAffixes(it).findIndex((g) => g.mods[0].stat === 'dex');
    expect(forgePreview(c, { type: 'temper', uid: it.uid, affix: dex }).error).toMatch(/never varies/);
    const ed = itemAffixes(it).findIndex((g) => g.mods[0].stat === 'defPct');
    const r = UNIQUE_BY_ID.cinderstep.mods.find((md) => md.stat === 'defPct')!;
    for (let s = 0; s < 20; s++) {
      forgeApply(c, new Rng(s), { type: 'temper', uid: it.uid, affix: ed });
      const v = it.mods.find((md) => md.stat === 'defPct')!.value;
      expect(v).toBeGreaterThanOrEqual(r.min + 40);
      expect(v).toBeLessThanOrEqual(r.max + 40);
    }
  });

  it('keeps a magic item\'s affixes and renames it after its new base', () => {
    const c = hero();
    const it = give(c, generateItem(new Rng(3), 20, { rarity: 'magic', base: 'long_sword' }));
    const mods = JSON.stringify(it.mods);
    forgeApply(c, new Rng(1), { type: 'reforge', uid: it.uid });
    expect(JSON.stringify(it.mods)).toBe(mods);
    expect(displayName(it)).toContain('Emberforged Long Sword');
    expect(it.ilvl).toBe(baseOf('long_sword_x').qlvl);
  });

  it('costs gold, Cinders and every Essence', () => {
    const c = hero();
    const it = give(c, makeItem('long_sword'));
    const p = forgePreview(c, { type: 'reforge', uid: it.uid });
    expect(p.cost.gold).toBeGreaterThan(0);
    expect(p.cost.cinders).toBeGreaterThan(0);
    expect(Object.keys(p.cost.essences)).toHaveLength(4);
    c.forge.cinders = 0;
    expect(forgePreview(c, { type: 'reforge', uid: it.uid }).error).toBe('Not enough Cinders');
  });
});
