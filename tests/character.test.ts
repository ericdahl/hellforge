import { describe, expect, it, vi } from 'vitest';
import {
  addPotion, addToInventory, BASE_MANA_REGEN, addXp, allocStat, canLearn, choosePotion, chronicleOf, clockTime, computeStats, createCharacter, equipFromInventory, findSpace,
  learnSkill, migrateCharacter, potionCount, skillLevel, sortGrid, takePotion, xpForLevel, INV_COLS, INV_ROWS, SAVE_VERSION, STASH_COLS, STASH_ROWS, type Character, type GridEntry,
  placeOnHotbar, playedTime
} from '../src/game/character';
import { baseOf, makeItem, type Rarity } from '../src/game/items';
import { SKILL_BY_ID } from '../src/game/skills';
import { elemDamage, World } from '../src/game/world';
import { makeWorld } from './helpers';
import v1Save from './fixtures/save-v1.json';

describe('character', () => {
  it('placing a skill on the hotbar swaps it with what was in that slot', () => {
    const bar = ['attack', 'bash', null, null];
    placeOnHotbar(bar, 2, 'frenzy');
    expect(bar).toEqual(['attack', 'bash', 'frenzy', null]);
    placeOnHotbar(bar, 0, 'bash');
    expect(bar).toEqual(['bash', 'attack', 'frenzy', null]);
    placeOnHotbar(bar, 3, 'attack');
    expect(bar).toEqual(['bash', null, 'frenzy', 'attack']);
    placeOnHotbar(bar, 3, 'attack');
    expect(bar).toEqual(['bash', null, 'frenzy', 'attack']);
  });

  it('starts with class gear and a starter skill', () => {
    const c = createCharacter('Kor', 'reaver');
    expect(c.equipment.weapon?.base).toBe('short_sword');
    expect(c.equipment.offhand?.base).toBe('buckler');
    expect(c.skills.bash).toBe(1);
    expect(c.hotbar[1]).toBe('bash');
    const s = computeStats(c);
    expect(s.maxLife).toBe(55);
    expect(s.block).toBeGreaterThan(0);
  });

  it('every hero regains a little mana a second, however small their pool', () => {
    const st = computeStats(createCharacter('T', 'reaver'));
    expect(st.manaRegen).toBeGreaterThanOrEqual(BASE_MANA_REGEN);
    // A level 1 Reaver can Bash again within a few seconds of running dry.
    expect(2 / st.manaRegen).toBeLessThan(5);
  });

  it('levels up with stat and skill points', () => {
    const c = createCharacter('A', 'arcanist');
    expect(addXp(c, xpForLevel(3))).toBe(2);
    expect(c.level).toBe(3);
    expect(c.statPoints).toBe(10);
    expect(c.skillPoints).toBe(2);
    const before = computeStats(c).maxMana;
    allocStat(c, 'ene');
    expect(computeStats(c).maxMana).toBe(before + 2);
  });

  it('enforces skill requirements and prerequisites', () => {
    const c = createCharacter('H', 'hunter');
    c.skillPoints = 5;
    expect(canLearn(c, SKILL_BY_ID.multishot)).toMatch(/level/);
    c.level = 6;
    expect(learnSkill(c, 'multishot')).toBe(true);
    expect(c.hotbar).toContain('multishot');
    expect(canLearn(c, SKILL_BY_ID.bash)).toBe('Wrong class');
    c.level = 12;
    expect(canLearn(c, SKILL_BY_ID.quarry)).toMatch(/Critical Eye/);
  });

  it('+skills only boost learned skills', () => {
    const c = createCharacter('A', 'arcanist');
    const amu = makeItem('amulet', 1, 'magic');
    amu.mods = [{ stat: 'skills_arcanist', value: 2 }];
    c.equipment.amulet = amu;
    expect(skillLevel(c, 'fire_bolt')).toBe(3);
    expect(skillLevel(c, 'ice_bolt')).toBe(0);
  });

  it('two-handed weapons swap out the shield', () => {
    const c = createCharacter('K', 'reaver');
    c.level = 20;
    c.alloc.str = 60;
    const axe = makeItem('great_axe');
    addToInventory(c, axe);
    expect(equipFromInventory(c, axe.uid)).toBeNull();
    expect(c.equipment.weapon?.uid).toBe(axe.uid);
    expect(c.equipment.offhand).toBeUndefined();
    expect(c.inventory.map((e) => e.item.base).sort()).toEqual(['buckler', 'short_sword']);
  });

  it('refuses gear above requirements', () => {
    const c = createCharacter('A', 'arcanist');
    const plate = makeItem('plate_mail');
    addToInventory(c, plate);
    expect(equipFromInventory(c, plate.uid)).toMatch(/Strength/);
  });

  it('inventory grid respects item sizes', () => {
    const c = createCharacter('A', 'arcanist');
    let n = 0;
    while (addToInventory(c, makeItem('quilted_armor'))) n++;
    // 2x3 items: 5 columns of pairs, one row band of 3 within 4 rows.
    expect(n).toBe(5);
    expect(findSpace(c.inventory, INV_COLS, INV_ROWS, 1, 1)).not.toBeNull();
    expect(findSpace(c.inventory, INV_COLS, INV_ROWS, 2, 2)).toBeNull();
  });

  describe('rearranging the grid', () => {
    /** One gem in every odd column of row 1 leaves no 2x3 gap, with most of the bag empty. */
    function scattered() {
      const c = createCharacter('A', 'arcanist');
      c.inventory = [1, 3, 5, 7, 9].map((x) => ({ item: makeItem('gem_ruby_1'), x, y: 1 }));
      return c;
    }
    const expectValidLayout = (c: Character) => {
      const cells = new Set<string>();
      for (const e of c.inventory) {
        const b = baseOf(e.item);
        expect(e.x + b.w).toBeLessThanOrEqual(INV_COLS);
        expect(e.y + b.h).toBeLessThanOrEqual(INV_ROWS);
        for (let x = e.x; x < e.x + b.w; x++) for (let y = e.y; y < e.y + b.h; y++) cells.add(`${x},${y}`);
      }
      expect(cells.size).toBe(c.inventory.reduce((n, e) => n + baseOf(e.item).w * baseOf(e.item).h, 0));
    };

    it('makes room for an item that fits only after rearranging', () => {
      const c = scattered();
      const uids = c.inventory.map((e) => e.item.uid);
      const armor = makeItem('quilted_armor');
      expect(findSpace(c.inventory, INV_COLS, INV_ROWS, 2, 3)).toBeNull();
      expect(addToInventory(c, armor)).toBe(true);
      expect(c.inventory.map((e) => e.item.uid).sort((a, b) => a - b)).toEqual([...uids, armor.uid].sort((a, b) => a - b));
      expectValidLayout(c);
    });

    it('leaves the layout alone when there is an open gap', () => {
      const c = scattered();
      const before = structuredClone(c.inventory);
      expect(addToInventory(c, makeItem('gem_ruby_1'))).toBe(true);
      expect(c.inventory.slice(0, 5)).toEqual(before);
    });

    it('leaves the layout alone when the item cannot fit at all', () => {
      const c = createCharacter('A', 'arcanist');
      while (addToInventory(c, makeItem('quilted_armor')));
      const before = structuredClone(c.inventory);
      expect(addToInventory(c, makeItem('quilted_armor'))).toBe(false);
      expect(c.inventory).toEqual(before);
    });
  });

  describe('sorting a grid', () => {
    type Placed = [base: string, x: number, y: number, rarity?: Rarity];
    const layout = (list: Placed[]): GridEntry[] => list.map(([base, x, y, rarity]) => ({ item: makeItem(base, 1, rarity), x, y }));
    /** A bit of everything, picked up in no particular order: an armour, a helm, a sword, a belt and four small things. */
    const scattered = () => layout([
      ['gem_ruby_1', 0, 0], ['quilted_armor', 1, 1], ['ring', 4, 0, 'magic'], ['short_sword', 5, 1],
      ['cap', 7, 0], ['hp1', 9, 3], ['amulet', 3, 3, 'rare'], ['sash', 7, 3],
    ]);
    const ids = (g: GridEntry[]) => g.map((e) => e.item.uid).sort((a, b) => a - b);
    const cellsOf = (g: GridEntry[]) => g.flatMap((e) => {
      const b = baseOf(e.item);
      const cells: string[] = [];
      for (let x = e.x; x < e.x + b.w; x++) for (let y = e.y; y < e.y + b.h; y++) cells.push(`${x},${y}`);
      return cells;
    });

    it('keeps the same items, and the same item objects', () => {
      const g = scattered();
      const before = structuredClone(g);
      const sorted = sortGrid(g, INV_COLS, INV_ROWS)!;
      expect(sorted).not.toBeNull();
      expect(ids(sorted)).toEqual(ids(g));
      for (const e of sorted) expect(g.some((o) => o.item === e.item)).toBe(true);
      // Only positions, in a new list: the grid passed in and its items are untouched.
      expect(g).toEqual(before);
    });

    it('never lets two items overlap or hang off the grid', () => {
      const sorted = sortGrid(scattered(), INV_COLS, INV_ROWS)!;
      const cells = cellsOf(sorted);
      expect(new Set(cells).size).toBe(cells.length);
      for (const c of cells) {
        const [x, y] = c.split(',').map(Number);
        expect(x >= 0 && x < INV_COLS && y >= 0 && y < INV_ROWS, c).toBe(true);
      }
    });

    it('puts the largest first, top left, then like with like', () => {
      const sorted = sortGrid(scattered(), INV_COLS, INV_ROWS)!;
      expect(sorted.map((e) => [e.item.base, e.x, e.y])).toEqual([
        ['quilted_armor', 0, 0], ['cap', 2, 0], ['short_sword', 4, 0], ['sash', 5, 0],
        // Among the small things: jewellery (the rare one first), then gems, then the rest.
        ['amulet', 7, 0], ['ring', 8, 0], ['gem_ruby_1', 9, 0], ['hp1', 5, 1],
      ]);
    });

    it('orders same-sized items by kind, then rarity, then name', () => {
      const g = layout([
        ['quilted_armor', 0, 0], ['mace', 2, 0], ['gem_topaz_1', 4, 0], ['tp_scroll', 5, 0], ['gem_emerald_1', 6, 0],
        ['ring', 7, 0, 'magic'], ['ring', 8, 0, 'unique'], ['amulet', 9, 0, 'magic'],
      ]);
      const sorted = sortGrid(g, INV_COLS, INV_ROWS)!;
      expect(sorted.map((e) => `${e.item.rarity} ${e.item.base}`)).toEqual([
        'normal mace', 'normal quilted_armor', 'unique ring', 'magic amulet', 'magic ring', 'normal gem_emerald_1', 'normal gem_topaz_1', 'normal tp_scroll',
      ]);
    });

    it('sorting twice gives the same layout as sorting once', () => {
      const once = sortGrid(scattered(), INV_COLS, INV_ROWS)!;
      const twice = sortGrid(once, INV_COLS, INV_ROWS)!;
      expect(twice.map((e) => [e.item.uid, e.x, e.y])).toEqual(once.map((e) => [e.item.uid, e.x, e.y]));
      // The order things were picked up in makes no difference either.
      const again = sortGrid(once.slice().reverse(), INV_COLS, INV_ROWS)!;
      expect(again.map((e) => [e.item.uid, e.x, e.y])).toEqual(once.map((e) => [e.item.uid, e.x, e.y]));
    });

    it('a full grid that no tidy layout can hold stays exactly as it was', () => {
      // Every cell is taken, but in a way that packing largest-first can't rebuild.
      const g = layout([
        ['dagger', 0, 0], ['gnarled_staff', 1, 0], ['cap', 2, 0], ['short_sword', 4, 0], ['sash', 5, 0], ['cap', 7, 0],
        ['dagger', 9, 0], ['dagger', 5, 1], ['short_sword', 6, 1], ['dagger', 0, 2], ['sash', 2, 2], ['dagger', 7, 2],
        ['sash', 8, 2], ['sash', 2, 3], ['sash', 4, 3], ['sash', 8, 3],
      ]);
      expect(new Set(cellsOf(g)).size).toBe(INV_COLS * INV_ROWS);
      const before = structuredClone(g);
      expect(sortGrid(g, INV_COLS, INV_ROWS)).toBeNull();
      expect(g).toEqual(before);
    });

    it('a full grid that is already tidy stays exactly as it was', () => {
      const all = Array.from({ length: INV_COLS * INV_ROWS }, (_, i): Placed => [i % 3 ? 'gem_ruby_1' : 'ring', 0, 0]);
      const g = sortGrid(layout(all), INV_COLS, INV_ROWS)!;
      expect(g).toHaveLength(INV_COLS * INV_ROWS);
      expect(sortGrid(g, INV_COLS, INV_ROWS)).toEqual(g);
    });

    it('rolls no dice', () => {
      const spy = vi.spyOn(Math, 'random');
      sortGrid(scattered(), STASH_COLS, STASH_ROWS);
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    });
  });

  it('potion pools are capped by the belt', () => {
    const c = createCharacter('A', 'arcanist');
    c.potions = { hp1: 8 };
    expect(addPotion(c, 'hp1')).toBe(false);
    expect(addPotion(c, 'gem_ruby_1')).toBe(false);
    // Pools are separate.
    expect(addPotion(c, 'mp1')).toBe(true);
    c.equipment.belt = makeItem('belt');
    expect(addPotion(c, 'hp1')).toBe(true);
    expect(potionCount(c, 'hp')).toBe(9);
    takePotion(c, 'mp1');
    expect(c.potions.mp1).toBeUndefined();
  });

  it('a full pool trades its weakest potion up but never down', () => {
    const c = createCharacter('A', 'arcanist');
    c.potions = { hp1: 1, hp2: 7 };
    expect(addPotion(c, 'hp3')).toBe(true);
    expect(c.potions).toEqual({ hp2: 7, hp3: 1 });
    expect(addPotion(c, 'hp1')).toBe(false);
    expect(addPotion(c, 'hp2')).toBe(false);
    expect(c.potions).toEqual({ hp2: 7, hp3: 1 });
  });

  it('picks the smallest potion that covers the need, else the strongest', () => {
    const c = createCharacter('A', 'arcanist');
    c.potions = { hp1: 1, hp2: 1, hp3: 1 };
    expect(choosePotion(c, 'hp', 25)).toBe('hp1');
    expect(choosePotion(c, 'hp', 50)).toBe('hp2');
    expect(choosePotion(c, 'hp', 300)).toBe('hp3');
    expect(choosePotion(c, 'mp', 10)).toBeNull();
  });

  describe('migrating a version 1 save', () => {
    const hero = () => structuredClone(v1Save) as unknown as Character & { belt?: string[][] };

    it('moves belt and backpack potions into pools and keeps everything else', () => {
      const c = hero();
      expect(migrateCharacter(c)).toBe(true);
      expect(c.version).toBe(SAVE_VERSION);
      expect(c.belt).toBeUndefined();
      expect(c.potions).toEqual({ hp1: 5, hp2: 1, hp3: 1, mp1: 1, mp2: 12, rejuv: 1 });
      expect(c.inventory.map((e) => e.item.base)).toEqual(['gem_ruby_1', 'short_sword']);
      expect(c.stash.map((e) => e.item.base)).toEqual(['hp4']);
    });

    it('keeps potions above the cap', () => {
      const c = hero();
      migrateCharacter(c);
      expect(potionCount(c, 'mp')).toBe(13);
      expect(computeStats(c).potionCap).toBe(12);
    });

    it('only runs once', () => {
      const c = hero();
      migrateCharacter(c);
      const after = structuredClone(c);
      expect(migrateCharacter(c)).toBe(false);
      expect(c).toEqual(after);
    });

    it('produces a hero the game can play, drink and restock from the stash', () => {
      const c = hero();
      migrateCharacter(c);
      const w = new World(c, 1);
      w.step(1 / 30);
      expect(w.usePotion('rejuv')).toBe(true);
      expect(w.fromStash(c.stash[0].item.uid)).toBe(true);
      expect(c.potions.hp4).toBe(1);
      expect(c.stash).toEqual([]);
    });
  });

  it('resistances suffer difficulty penalties and cap at 75', () => {
    const c = createCharacter('A', 'arcanist');
    const r = makeItem('ring', 1, 'magic');
    r.mods = [{ stat: 'allRes', value: 90 }];
    c.equipment.ring1 = r;
    expect(computeStats(c).res.fire).toBe(75);
    r.mods = [{ stat: 'allRes', value: 20 }];
    c.difficulty = 2;
    expect(computeStats(c).res.cold).toBe(-40);
  });

  describe('the chronicle', () => {
    it('counts monsters slain, elites among them, deaths, gold and the hardest hit', () => {
      const w = makeWorld('reaver', 5);
      w.enterArea('cinder_fields', 'start');
      const live = () => w.area.monsters.filter((m) => !m.dead && !m.calm && !m.superId);
      const three = live().slice(0, 3);
      for (const m of three) w.damageMonster(m, elemDamage('phys', 1e5));
      const ch = chronicleOf(w.char);
      expect(ch.kills).toBe(3);
      expect(ch.elites).toBe(three.filter((m) => m.rarity === 'champion' || m.rarity === 'unique').length);
      expect(ch.topHit).toBe(1e5);
      // A smaller blow is not the hardest.
      w.damageMonster(live()[0], elemDamage('phys', 5));
      expect(ch.topHit).toBe(1e5);
      w.pickup({ id: -1, x: w.player.x, y: w.player.y, gold: 120 } as never);
      expect(ch.gold).toBe(120);
      w.player.invuln = 0;
      w.damagePlayer(elemDamage('phys', 1e6), { level: 1 });
      expect(w.player.dead).toBe(true);
      expect(ch.deaths).toBe(1);
    });

    it('does not count what dies in town, or monsters killed by nobody\'s hand', () => {
      const w = makeWorld('reaver', 5);
      const d = w.dummyHere()!;
      w.damageMonster(d, elemDamage('phys', 1e5));
      expect(chronicleOf(w.char)).toEqual({ kills: 0, elites: 0, deaths: 0, gold: 0, topHit: 0, bosses: {} });
    });

    it('an old save has none until it is first needed, then starts from nothing', () => {
      const c = structuredClone(v1Save) as unknown as Character;
      migrateCharacter(c);
      expect(c.chronicle).toBeUndefined();
      expect(chronicleOf(c)).toEqual({ kills: 0, elites: 0, deaths: 0, gold: 0, topHit: 0, bosses: {} });
      expect(c.chronicle).toBeDefined();
    });

    it('writes times as minutes and seconds, and time played in hours and minutes', () => {
      expect(clockTime(48.4)).toBe('0:48');
      expect(clockTime(125)).toBe('2:05');
      expect(playedTime(59)).toBe('0 m');
      expect(playedTime(6 * 3600 + 12 * 60 + 30)).toBe('6 h 12 m');
    });
  });
});
