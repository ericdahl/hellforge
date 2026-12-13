import { describe, expect, it } from 'vitest';
import { addToInventory, createCharacter, slotsFor, sortGrid, INV_COLS, INV_ROWS } from '../src/game/character';
import { forgePreview } from '../src/game/forge';
import {
  AFFIXES, affixFits, BASES, baseOf, CHARM_IDS, EQUIP_KINDS, gamble, generateCharm, generateItem, isCharm, isEquipment, isTreeStat, pickBase, rollDrops, treeOf,
  type DropTier, type Item,
} from '../src/game/items';
import { Rng } from '../src/game/rng';
import { branchInfo } from '../src/game/skilltree';
import { GAMBLE_KINDS } from '../src/game/world';
import { defaultSlot, isUpgrade } from '../src/ui/compare';

const charmAffix = (group: string) => group.startsWith('charm_');

describe('charm items', () => {
  it('come in three sizes: one, two and three cells tall', () => {
    expect(CHARM_IDS.map((id) => [baseOf(id).w, baseOf(id).h])).toEqual([[1, 1], [1, 2], [1, 3]]);
    expect(CHARM_IDS.every((id) => baseOf(id).kind === 'charm')).toBe(true);
    expect(BASES.filter((b) => b.kind === 'charm').map((b) => b.id)).toEqual([...CHARM_IDS]);
  });

  it('are always magic and known, whatever rarity is asked for', () => {
    const rng = new Rng(1);
    for (const rarity of ['normal', 'magic', 'rare', 'set', 'unique'] as const) {
      for (const base of CHARM_IDS) {
        const it = generateItem(rng, 20, { base, rarity });
        expect(it.rarity).toBe('magic');
        expect(it.identified).toBe(true);
        expect(it.mods.length).toBeGreaterThan(0);
      }
    }
  });

  it('a small charm has one property, a large one two, and a grand one two or a branch of the skill tree alone', () => {
    const rng = new Rng(2);
    for (let i = 0; i < 300; i++) {
      const it = generateCharm(rng, 30);
      const mods = it.mods.length;
      if (it.base === 'small_charm') expect(mods).toBe(1);
      if (it.base === 'large_charm') expect(mods).toBe(2);
      if (it.base === 'grand_charm') {
        if (it.mods.some((m) => isTreeStat(m.stat))) expect(mods).toBe(1);
        else expect(mods).toBe(2);
      }
      expect(it.name).toContain(baseOf(it).name);
    }
  });

  it('roll only their own affixes, and gear never rolls one of those', () => {
    for (const a of AFFIXES) {
      for (const b of BASES) {
        if (!affixFits(a, b)) continue;
        expect(charmAffix(a.group)).toBe(b.kind === 'charm');
      }
    }
    // Every size can roll something of either kind.
    for (const id of CHARM_IDS) {
      for (const type of ['prefix', 'suffix'] as const) expect(AFFIXES.some((a) => a.type === type && affixFits(a, baseOf(id)))).toBe(true);
    }
  });

  it("give less than gear: a small charm's affix is never above the weakest gear affix for the same stat, and bigger charms give more", () => {
    const gear = AFFIXES.filter((a) => !charmAffix(a.group));
    for (const a of AFFIXES.filter((x) => x.kinds.includes('small_charm'))) {
      const md = a.mods[0];
      const weakest = gear.filter((g) => g.mods.length === 1 && g.mods[0].stat === md.stat).sort((x, y) => x.lvl - y.lvl)[0];
      expect(weakest, md.stat).toBeDefined();
      expect(md.max, md.stat).toBeLessThanOrEqual(weakest.mods[0].max);
      const large = AFFIXES.find((x) => x.id === a.id.replace(/_s$/, '_l'))!;
      const grand = AFFIXES.find((x) => x.id === a.id.replace(/_s$/, '_g'))!;
      expect(large.mods[0].max).toBeGreaterThan(md.max);
      expect(grand.mods[0].max).toBeGreaterThan(large.mods[0].max);
    }
  });

  it('a grand charm for a branch of the skill tree is most often for the finder\'s own class', () => {
    const rng = new Rng(3);
    let own = 0;
    let trees = 0;
    for (let i = 0; i < 1500; i++) {
      const it = generateItem(rng, 20, { base: 'grand_charm', classId: 'necromancer' });
      const tree = it.mods.find((m) => isTreeStat(m.stat));
      if (!tree) continue;
      trees++;
      expect(tree.value).toBe(1);
      if (branchInfo(treeOf(tree.stat as `tree_${string}`))?.classId === 'necromancer') own++;
    }
    expect(trees / 1500).toBeGreaterThan(0.3);
    expect(trees / 1500).toBeLessThan(0.5);
    // Three of eighteen branches, six times as likely each: just over half.
    expect(own / trees).toBeGreaterThan(0.4);
    expect(own / trees).toBeLessThan(0.7);
  });
});

describe('charm drops', () => {
  it('over 2,000 seeded drops charms appear but make up under 5% of items, small ones most often', () => {
    const rng = new Rng(43);
    const tiers: DropTier[] = ['normal', 'normal', 'normal', 'champion', 'unique', 'chest', 'barrel', 'boss'];
    const items: Item[] = [];
    for (let i = 0; i < 2000; i++) {
      for (const d of rollDrops(rng, rng.int(1, 30), tiers[i % tiers.length], { classId: 'hunter' })) if (d.kind === 'item') items.push(d.item);
    }
    const charms = items.filter(isCharm);
    expect(charms.length).toBeGreaterThan(10);
    expect(charms.length / items.length).toBeLessThan(0.05);
    const n = (id: string) => charms.filter((c) => c.base === id).length;
    expect(n('small_charm')).toBeGreaterThan(n('large_charm'));
    expect(n('large_charm')).toBeGreaterThan(n('grand_charm'));
    expect(n('grand_charm')).toBeGreaterThan(0);
    expect(charms.every((c) => c.rarity === 'magic')).toBe(true);
  });

  it('drop from the first areas of Act 1', () => {
    const rng = new Rng(5);
    let found = 0;
    for (let i = 0; i < 2000; i++) for (const d of rollDrops(rng, 1, 'normal')) if (d.kind === 'item' && isCharm(d.item)) found++;
    expect(found).toBeGreaterThan(0);
  });

  it('never come out of a call for equipment, a gamble, or the default base pick', () => {
    const rng = new Rng(6);
    expect(EQUIP_KINDS).not.toContain('charm');
    expect(GAMBLE_KINDS).not.toContain('charm');
    for (let i = 0; i < 2000; i++) {
      expect(isCharm(pickBase(rng, rng.int(1, 30)))).toBe(false);
      expect(isCharm(generateItem(rng, rng.int(1, 30), { rarity: 'unique' }))).toBe(false);
    }
    for (const kind of GAMBLE_KINDS) expect(isCharm(gamble(rng, kind, 20))).toBe(false);
  });
});

describe('charms in the pack', () => {
  it('are not equipment: no slot, no comparison with what is worn, no upgrade arrow', () => {
    const c = createCharacter('T', 'reaver');
    const rng = new Rng(7);
    for (const base of CHARM_IDS) {
      const it = generateItem(rng, 20, { base });
      expect(isEquipment(baseOf(it))).toBe(false);
      expect(slotsFor(it, c)).toEqual([]);
      expect(defaultSlot(c, it)).toBeNull();
      expect(isUpgrade(c, it)).toBe(false);
    }
  });

  it('cannot be worked at the Forge', () => {
    const c = createCharacter('T', 'reaver');
    const it = generateItem(new Rng(8), 20, { base: 'grand_charm' });
    addToInventory(c, it);
    expect(forgePreview(c, { type: 'heat', uid: it.uid }).error).toMatch(/Only weapons, armor and jewelry/);
    expect(forgePreview(c, { type: 'salvage', uid: it.uid }).error).toMatch(/Only weapons, armor and jewelry/);
  });

  it('sorting the pack puts charms after jewelry', () => {
    const c = createCharacter('T', 'reaver');
    const rng = new Rng(9);
    const charm = generateItem(rng, 20, { base: 'small_charm' });
    const ring = generateItem(rng, 20, { base: 'ring', rarity: 'magic' });
    addToInventory(c, charm);
    addToInventory(c, ring);
    const sorted = sortGrid(c.inventory, INV_COLS, INV_ROWS)!;
    expect(sorted.map((e) => e.item.uid)).toEqual([ring.uid, charm.uid]);
  });
});
