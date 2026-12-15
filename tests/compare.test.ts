import { describe, expect, it } from 'vitest';
import { createCharacter } from '../src/game/character';
import { makeItem, UNIQUE_BY_ID } from '../src/game/items';
import { compareEquip, defaultSlot, isUpgrade } from '../src/game/compare';

describe('gear comparison', () => {
  it('shows what a better weapon changes and what it replaces', () => {
    const c = createCharacter('T', 'reaver');
    const axe = makeItem('hand_axe');
    axe.mods = [{ stat: 'fireRes', value: 20 }];
    const cmp = compareEquip(c, axe, defaultSlot(c, axe)!);
    expect(cmp.slot).toBe('weapon');
    expect(cmp.replaced.map((i) => i.base)).toEqual(['short_sword']);
    const fire = cmp.changes.find((ch) => ch.label === 'Fire Resist')!;
    expect(fire).toMatchObject({ before: '0%', after: '20%' });
    expect(fire.better).toBeGreaterThan(0);
  });

  it('a two-hander also takes off the shield', () => {
    const c = createCharacter('T', 'reaver');
    const staff = makeItem('short_staff');
    const cmp = compareEquip(c, staff, 'weapon');
    expect(cmp.replaced.map((i) => i.base).sort()).toEqual(['buckler', 'short_sword']);
    const def = cmp.changes.find((ch) => ch.label === 'Defense')!;
    expect(def.better).toBeLessThan(0);
  });

  it('rings go to a free hand first, and an identical item changes nothing', () => {
    const c = createCharacter('T', 'arcanist');
    const ring = makeItem('ring');
    expect(defaultSlot(c, ring)).toBe('ring1');
    c.equipment.ring1 = makeItem('ring');
    expect(defaultSlot(c, ring)).toBe('ring2');
    c.equipment.ring2 = makeItem('ring');
    expect(defaultSlot(c, ring)).toBe('ring1');
    expect(compareEquip(c, ring, 'ring1').changes).toEqual([]);
  });

  it('with both rings worn, a ring is compared with the one it beats', () => {
    const c = createCharacter('T', 'arcanist');
    const weak = makeItem('ring');
    weak.mods = [{ stat: 'fireRes', value: 5 }];
    const strong = makeItem('ring');
    strong.mods = [{ stat: 'fireRes', value: 30 }];
    c.equipment.ring1 = strong;
    c.equipment.ring2 = weak;
    const ring = makeItem('ring');
    ring.mods = [{ stat: 'fireRes', value: 20 }];
    // Better than the right ring only: compared with the right ring, and an upgrade.
    expect(defaultSlot(c, ring)).toBe('ring2');
    expect(isUpgrade(c, ring)).toBe(true);
    // Worse than both: not an upgrade wherever it goes.
    const poor = makeItem('ring');
    poor.mods = [{ stat: 'fireRes', value: 2 }];
    expect(isUpgrade(c, poor)).toBe(false);
  });

  it("a Hiveborn's one-handed weapon is compared with the hand it beats", () => {
    const c = createCharacter('T', 'hiveborn');
    const main = makeItem('hand_axe');
    main.mods = [{ stat: 'coldRes', value: 30 }];
    const off = makeItem('hand_axe');
    off.mods = [{ stat: 'coldRes', value: 5 }];
    c.equipment.weapon = main;
    c.equipment.offhand = off;
    const axe = makeItem('hand_axe');
    axe.mods = [{ stat: 'coldRes', value: 20 }];
    expect(defaultSlot(c, axe)).toBe('offhand');
    expect(isUpgrade(c, axe)).toBe(true);
  });

  it('lower cast time counts as better', () => {
    const c = createCharacter('T', 'arcanist');
    const amu = makeItem('amulet');
    amu.mods = [{ stat: 'fcr', value: 20 }];
    const ch = compareEquip(c, amu, 'amulet').changes.find((x) => x.label === 'Cast Time')!;
    expect(ch.better).toBeGreaterThan(0);
  });

  it('marks a plain upgrade, but not a trade, a plain twin, or something the hero cannot wear', () => {
    const c = createCharacter('T', 'reaver');
    const axe = makeItem('hand_axe');
    axe.mods = [{ stat: 'fireRes', value: 20 }];
    expect(isUpgrade(c, makeItem('short_sword'))).toBe(false);
    const sword = makeItem('short_sword');
    sword.mods = [{ stat: 'fireRes', value: 20 }];
    expect(isUpgrade(c, sword)).toBe(true);
    sword.identified = false;
    expect(isUpgrade(c, sword)).toBe(false);
    // More reach for a shield given up is a trade.
    const staff = makeItem('short_staff');
    staff.mods = [{ stat: 'fireRes', value: 20 }];
    expect(isUpgrade(c, staff)).toBe(false);
    const ring = makeItem('ring');
    expect(isUpgrade(c, ring)).toBe(false);
    ring.mods = [{ stat: 'life', value: 10 }];
    expect(isUpgrade(c, ring)).toBe(true);
    c.level = 1;
    ring.reqLvl = 30;
    expect(isUpgrade(c, ring)).toBe(false);
  });

  it('an item with a power, or one that would replace a power, is never a plain upgrade', () => {
    const c = createCharacter('T', 'reaver');
    c.level = 20;
    const u = UNIQUE_BY_ID.cinderstep;
    const boots = makeItem(u.base, u.qlvl, 'unique');
    boots.uniqueId = u.id;
    boots.identified = true;
    boots.reqLvl = 1;
    boots.mods = u.mods.map((m) => ({ stat: m.stat, value: m.max }));
    const plain = makeItem(u.base);
    plain.identified = true;
    // Without its power the same boots would be an upgrade over bare feet.
    const bare = { ...boots, uniqueId: undefined };
    expect(isUpgrade(c, bare)).toBe(true);
    expect(isUpgrade(c, boots)).toBe(false);
    c.equipment.boots = boots;
    const better = makeItem(u.base);
    better.identified = true;
    better.mods = [{ stat: 'frw', value: 60 }, { stat: 'fireRes', value: 60 }, { stat: 'defPct', value: 200 }, { stat: 'dex', value: 30 }];
    expect(isUpgrade(c, better)).toBe(false);
    c.equipment.boots = plain;
    expect(isUpgrade(c, better)).toBe(true);
  });
});
