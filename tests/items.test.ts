import { describe, expect, it } from 'vitest';
import {
  AFFIXES, BASES, baseOf, describeMods, displayName, gamble, gamblePrice, gemMods, generateItem, itemDefense, itemMods, makeItem,
  LABEL_LEVEL_NAMES, LABEL_LEVELS, labelShown, nextLabelLevel, outgrown, rollDrops, rollRarity, SETS, TIER_FLOOR_ILVL, uniqueFit, UNIQUES, type Item, type LabelLevel, type Rarity,
} from '../src/game/items';
import { computeStats, createCharacter, slotsFor } from '../src/game/character';
import { Rng } from '../src/game/rng';

describe('item data', () => {
  it('unique and set bases exist', () => {
    for (const u of UNIQUES) expect(() => baseOf(u.base)).not.toThrow();
    for (const s of SETS) for (const p of s.pieces) expect(() => baseOf(p.base)).not.toThrow();
  });

  it('every class has a unique that raises its skills', () => {
    for (const cls of ['reaver', 'arcanist', 'hunter', 'necromancer', 'forgewright', 'hiveborn']) {
      expect(UNIQUES.some((u) => u.mods.some((md) => md.stat === `skills_${cls}`))).toBe(true);
    }
  });

  it('set piece ids are unique', () => {
    const ids = SETS.flatMap((s) => s.pieces.map((p) => p.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const cls of ['reaver', 'arcanist', 'hunter', 'necromancer', 'forgewright', 'hiveborn'] as const) {
    it(`the ${cls} has a full set that raises its skills by 2`, () => {
      const set = SETS.find((s) => s.classId === cls)!;
      const c = createCharacter('T', cls);
      const before = computeStats(c).skillBonus;
      for (const p of set.pieces) {
        const it = makeItem(p.base, 20, 'set');
        it.setId = set.id;
        it.uniqueId = p.id;
        it.identified = true;
        c.equipment[slotsFor(it)[0]] = it;
      }
      expect(computeStats(c).skillBonus).toBe(before + 2);
    });
  }

  it('set pieces favour the class they were made for', () => {
    const rng = new Rng(3);
    let own = 0;
    const n = 2000;
    const mine = new Set(SETS.filter((x) => x.classId === 'necromancer').map((x) => x.id));
    for (let i = 0; i < n; i++) if (mine.has(generateItem(rng, 30, { rarity: 'set', classId: 'necromancer' }).setId!)) own++;
    // The pieces of its own two sets count three times over, so they come up well above their plain share (an eighth).
    expect(mine.size).toBe(2);
    expect(own / n).toBeGreaterThan(0.2);
    expect(own / n).toBeLessThan(0.44);
  });

  it('affix groups do not repeat within an item', () => {
    const rng = new Rng(9);
    for (let i = 0; i < 400; i++) {
      const it = generateItem(rng, 20, { rarity: 'rare' });
      const counts: Record<string, number> = {};
      for (const m of it.mods) counts[m.stat] = (counts[m.stat] ?? 0) + 1;
      // At most one prefix and one suffix may share a stat (e.g. magic find).
      for (const [stat, n] of Object.entries(counts)) expect(n, `${it.name} repeats ${stat}`).toBeLessThanOrEqual(2);
      expect(it.mods.length).toBeGreaterThanOrEqual(3);
    }
    expect(AFFIXES.length).toBeGreaterThan(50);
  });
});

describe('generateItem', () => {
  it('respects rarity rules', () => {
    const rng = new Rng(123);
    for (let i = 0; i < 500; i++) {
      const it = generateItem(rng, rng.int(1, 30));
      const b = baseOf(it);
      expect(b.qlvl).toBeLessThanOrEqual(Math.max(it.ilvl, b.qlvl));
      if (it.rarity === 'magic') expect(it.mods.length).toBeLessThanOrEqual(4);
      if (it.rarity === 'normal') {
        expect(it.mods.length).toBe(0);
        expect(b.magicOnly).toBeFalsy();
      }
      if (it.rarity !== 'normal') expect(it.identified).toBe(it.rarity === 'magic');
      if (b.defMin !== undefined) {
        expect(it.def).toBeGreaterThanOrEqual(b.defMin);
        expect(it.def).toBeLessThanOrEqual(b.defMax!);
      }
      expect(it.sockets).toBeLessThanOrEqual(b.maxSockets ?? 0);
    }
  });

  it('rings and amulets are never plain', () => {
    const rng = new Rng(4);
    for (let i = 0; i < 100; i++) expect(generateItem(rng, 5, { base: 'ring', rarity: 'normal' }).rarity).not.toBe('normal');
  });

  it('magic find improves rarity', () => {
    const count = (mf: number) => {
      const rng = new Rng(99);
      const n: Record<Rarity, number> = { normal: 0, magic: 0, rare: 0, set: 0, unique: 0 };
      for (let i = 0; i < 20000; i++) n[rollRarity(rng, { mf, bonus: 1 })]++;
      return n;
    };
    const lo = count(0);
    const hi = count(300);
    expect(hi.magic + hi.rare + hi.unique).toBeGreaterThan(lo.magic + lo.rare + lo.unique);
    expect(hi.unique).toBeGreaterThan(lo.unique);
    expect(lo.unique).toBeGreaterThan(0);
  });

  it('about half of what drops is plain, and one in eight is rare or better', () => {
    const rng = new Rng(5);
    const n: Record<Rarity, number> = { normal: 0, magic: 0, rare: 0, set: 0, unique: 0 };
    for (let i = 0; i < 20000; i++) n[rollRarity(rng, { mf: 0, bonus: 1 })]++;
    expect(n.normal / 20000).toBeGreaterThan(0.48);
    expect(n.normal / 20000).toBeLessThan(0.58);
    expect((n.rare + n.set + n.unique) / 20000).toBeGreaterThan(0.1);
  });

  it('unidentified items give no bonuses until identified', () => {
    const it = generateItem(new Rng(3), 10, { rarity: 'unique' });
    expect(it.rarity).toBe('unique');
    expect(itemMods(it)).toEqual([]);
    expect(displayName(it)).toBe(baseOf(it).name);
    it.identified = true;
    expect(itemMods(it).length).toBeGreaterThan(0);
    expect(displayName(it)).toBe(it.name);
  });

  it('enhanced defense is local to the item', () => {
    const it = makeItem('quilted_armor');
    it.def = 10;
    it.mods = [{ stat: 'defPct', value: 50 }];
    expect(itemDefense(it)).toBe(15);
  });

  it('gamble respects the requested kind', () => {
    const rng = new Rng(11);
    for (let i = 0; i < 100; i++) expect(baseOf(gamble(rng, 'boots', 12)).kind).toBe('boots');
  });

  it('gamble gives a rare or better about one time in three', () => {
    const rng = new Rng(12);
    const n: Record<string, number> = {};
    for (let i = 0; i < 4000; i++) {
      const r = gamble(rng, 'ring', 30, 'hunter').rarity;
      n[r] = (n[r] ?? 0) + 1;
    }
    expect(n.normal ?? 0).toBe(0);
    expect((n.unique ?? 0) / 4000).toBeGreaterThan(0.015);
    expect(((n.unique ?? 0) + (n.set ?? 0) + (n.rare ?? 0)) / 4000).toBeGreaterThan(0.3);
  });

  it('gamble costs a few areas of gold, not a whole act', () => {
    // About 3,000 gold an area comes in through Act 2.
    expect(gamblePrice('ring', 31)).toBeLessThan(14000);
    expect(gamblePrice('ring', 41)).toBeLessThan(24000);
    expect(gamblePrice('boots', 5)).toBeGreaterThan(gamblePrice('boots', 4));
  });

  it('every base can be generated at its quality level', () => {
    const rng = new Rng(5);
    for (const b of BASES.filter((x) => !['potion', 'gem', 'scroll'].includes(x.kind))) {
      const it = generateItem(rng, b.qlvl, { base: b.id, rarity: 'magic' });
      expect(it.base).toBe(b.id);
    }
  });
});

describe('gems and text', () => {
  it('gem effects depend on the host', () => {
    expect(gemMods('gem_ruby_3', 'weapon').map((m) => m.stat)).toEqual(['fireMin', 'fireMax']);
    expect(gemMods('gem_ruby_3', 'helm')).toEqual([{ stat: 'life', value: 24 }]);
    expect(gemMods('gem_ruby_3', 'shield')).toEqual([{ stat: 'fireRes', value: 22 }]);
  });

  it('socketed gems apply through itemMods', () => {
    const it = makeItem('cap');
    it.sockets = 1;
    it.gems = ['gem_amethyst_5'];
    expect(itemMods(it)).toEqual([{ stat: 'str', value: 10 }]);
  });

  it('describeMods merges min/max damage pairs', () => {
    expect(describeMods([{ stat: 'fireMin', value: 2 }, { stat: 'fireMax', value: 6 }, { stat: 'str', value: 3 }])).toEqual([
      'Adds 2-6 Fire Damage',
      '+3 to Strength',
    ]);
  });
});

describe('drops', () => {
  it('bosses always drop several magic-or-better items', () => {
    const rng = new Rng(77);
    for (let i = 0; i < 30; i++) {
      const d = rollDrops(rng, 12, 'boss');
      const good = d.filter((x) => x.kind === 'item' && x.item.rarity !== 'normal' && !['potion', 'gem', 'scroll'].includes(baseOf(x.item).kind));
      expect(good.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('normal monsters often drop nothing', () => {
    const rng = new Rng(2);
    let empty = 0;
    for (let i = 0; i < 1000; i++) if (!rollDrops(rng, 5, 'normal').length) empty++;
    expect(empty).toBeGreaterThan(450);
    expect(empty).toBeLessThan(750);
  });
});

describe('ground label levels', () => {
  const rarities: Rarity[] = ['normal', 'magic', 'rare', 'set', 'unique'];
  // Whether a cap of each rarity (normal, magic, rare, set, unique) is labelled at each level.
  const expected: Record<LabelLevel, boolean[]> = {
    all: [true, true, true, true, true],
    magic: [false, true, true, true, true],
    rare: [false, false, true, true, true],
    off: [false, false, false, false, false],
  };

  it('label equipment by rarity at every level', () => {
    for (const level of LABEL_LEVELS) {
      expect(rarities.map((r) => labelShown(makeItem('cap', 10, r), level)), level).toEqual(expected[level]);
    }
  });

  it('always label gold, potions, scrolls and gems, unless labels are off', () => {
    for (const level of LABEL_LEVELS) {
      const on = level !== 'off';
      expect(labelShown(undefined, level), `gold at ${level}`).toBe(on);
      expect(labelShown(makeItem('hp1'), level), `potion at ${level}`).toBe(on);
      expect(labelShown(makeItem('gem_ruby_1'), level), `gem at ${level}`).toBe(on);
      expect(labelShown(makeItem('tp_scroll'), level), `scroll at ${level}`).toBe(on);
    }
  });

  it('cycle All, Magic and better, Rare and better, Off, and back to All', () => {
    const seen: string[] = [];
    let l: LabelLevel = 'all';
    for (let i = 0; i < 5; i++) {
      seen.push(LABEL_LEVEL_NAMES[l]);
      l = nextLabelLevel(l);
    }
    expect(seen).toEqual(['All', 'Magic and better', 'Rare and better', 'Off', 'All']);
  });
});

describe('settings saved before labels had levels', () => {
  const load = async (saved: unknown) => {
    const store = new Map<string, string>([['hellforge.settings.v1', JSON.stringify(saved)]]);
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    try {
      const { loadSettings } = await import('../src/ui/save');
      return loadSettings();
    } finally {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  };

  it('load labels: false as Off and labels: true as All, keeping the other settings', async () => {
    expect(await load({ labels: false, sound: false })).toMatchObject({ labels: 'off', sound: false, music: true });
    expect(await load({ labels: true })).toMatchObject({ labels: 'all', sound: true });
  });

  it('keep a saved level, and start at Magic and better with nothing saved', async () => {
    expect((await load({ labels: 'rare' })).labels).toBe('rare');
    expect((await load({ labels: 'all' })).labels).toBe('all');
    expect((await load({})).labels).toBe('magic');
  });

  it('uniques favour what the hero can use', () => {
    const fit = (classId: Parameters<typeof uniqueFit>[1]) => {
      const rng = new Rng(5);
      let mine = 0;
      for (let i = 0; i < 400; i++) {
        const it = generateItem(rng, 30, { rarity: 'unique', classId, kinds: ['weapon'] });
        if (it.uniqueId && uniqueFit(UNIQUES.find((u) => u.id === it.uniqueId)!, classId) > 1) mine++;
      }
      return mine / 400;
    };
    expect(fit('forgewright')).toBeGreaterThan(0.5);
    expect(uniqueFit(UNIQUES.find((u) => u.base === 'sledge') ?? UNIQUES[0], 'arcanist')).toBeLessThanOrEqual(1);
  });
});

describe('affix tiers deep in the game', () => {
  const edOf = (it: Item) => it.mods.filter((md) => md.stat === 'edPct').map((md) => md.value);

  it('leave low tiers behind on high-level rares', () => {
    const rng = new Rng(147);
    const eds: number[] = [];
    for (let i = 0; i < 2000; i++) eds.push(...edOf(generateItem(rng, 70, { rarity: 'rare', kinds: ['weapon'] })));
    expect(eds.length).toBeGreaterThan(300);
    const lowest = Math.min(...AFFIXES.filter((a) => a.group === 'edPct').map((a) => a.mods[0].max));
    expect(eds.every((v) => v > lowest)).toBe(true);
    const top = Math.max(...AFFIXES.filter((a) => a.group === 'edPct').map((a) => a.mods[0].min));
    expect(eds.filter((v) => v >= top).length / eds.length).toBeGreaterThan(0.5);
  });

  it('leave early drops as they were', () => {
    // outgrown() returns before looking at the affix below TIER_FLOOR_ILVL, so the edges stand for every level in between.
    for (const b of BASES) for (const a of AFFIXES) for (const ilvl of [1, TIER_FLOOR_ILVL - 1]) if (outgrown(a, ilvl, b)) expect.fail(`${a.id} on ${b.id} at ${ilvl}`);
    expect(AFFIXES.some((a) => BASES.some((b) => outgrown(a, TIER_FLOOR_ILVL + 30, b)))).toBe(true);
  });
});
