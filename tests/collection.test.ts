import { beforeEach, describe, expect, it } from 'vitest';
import { createCharacter, newSharedStash } from '../src/game/character';
import { makeItem, POWERS, SETS, UNIQUE_BY_ID, UNIQUES } from '../src/game/items';
import { World } from '../src/game/world';
import { collectionData, rangeLines } from '../src/ui/collection';
import { addToCollection, loadCollection, mergeCollection, saveCharacter, saveCollection } from '../src/ui/save';
import { bundleJson, decodeBundle } from '../src/ui/transfer';

// The game's saves live in localStorage; here a plain map stands in for it.
const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

function unique(id: string, identified = true) {
  const u = UNIQUE_BY_ID[id];
  const it = makeItem(u.base, u.qlvl, 'unique');
  it.uniqueId = u.id;
  it.name = u.name;
  it.mods = u.mods.map((m) => ({ stat: m.stat, value: m.max }));
  it.identified = identified;
  return it;
}

const PIECES = SETS.flatMap((s) => s.pieces);

describe('the Collection', () => {
  beforeEach(() => store.clear());

  it('marks exactly the saved ids as found, and counts them', () => {
    const d = collectionData({ uniques: ['ember_fang', 'cinderstep'], setPieces: [PIECES[0].id] });
    const all = d.groups.flatMap((g) => g.entries);
    expect(all.filter((e) => e.found).map((e) => e.id).sort()).toEqual(['cinderstep', 'ember_fang', PIECES[0].id].sort());
    expect(all.length).toBe(UNIQUES.length + PIECES.length);
    expect(d.uniques).toEqual({ found: 2, total: UNIQUES.length });
    expect(d.setPieces).toEqual({ found: 1, total: PIECES.length });
    // Uniques by kind, then one group for each set, in order.
    expect(d.groups[0].title).toBe('Weapons');
    expect(d.groups.slice(-SETS.length).map((g) => g.title)).toEqual(SETS.map((s) => s.name));
    // A unique with a power ends with it, as its tooltip does.
    expect(all.find((e) => e.id === 'cinderstep')!.lines.at(-1)).toBe(POWERS.firewalk);
    // An unknown id from some other version is not counted.
    expect(collectionData({ uniques: ['no_such_thing'], setPieces: [] }).uniques.found).toBe(0);
  });

  it('shows a rolled property as its range', () => {
    expect(rangeLines([{ stat: 'edPct', min: 60, max: 90 }, { stat: 'str', min: 5, max: 5 }])).toEqual(['+60-90% Enhanced Damage', '+5 to Strength']);
  });

  it('hears of a unique when the hero picks it up knowing what it is, or when it is identified', () => {
    const w = new World(createCharacter('Ann', 'reaver'), 7, newSharedStash());
    const found = () => w.events.filter((e) => e.type === 'found');
    w.dropToGround(unique('ember_fang'), w.player.x, w.player.y, false);
    w.pickup(w.area.ground[w.area.ground.length - 1]);
    expect(found()).toEqual([{ type: 'found', rarity: 'unique', id: 'ember_fang' }]);
    w.events.length = 0;
    // Unidentified, it is only an item; the sage tells what it is.
    w.dropToGround(unique('cinderstep', false), w.player.x, w.player.y, false);
    w.pickup(w.area.ground[w.area.ground.length - 1]);
    expect(found()).toEqual([]);
    w.identifyAll();
    expect(found()).toEqual([{ type: 'found', rarity: 'unique', id: 'cinderstep' }]);
  });

  it('keeps each piece once, and starts from what the heroes already carry', () => {
    const c = createCharacter('Bo', 'hunter');
    c.inventory.push({ item: unique('whisperbough'), x: 0, y: 0 });
    c.inventory.push({ item: unique('graspfist', false), x: 2, y: 0 });
    saveCharacter(c);
    const col = loadCollection();
    expect(col).toEqual({ uniques: ['whisperbough'], setPieces: [] });
    expect(addToCollection(col, 'unique', 'whisperbough')).toBe(false);
    expect(addToCollection(col, 'set', PIECES[1].id)).toBe(true);
    saveCollection(col);
    expect(loadCollection().setPieces).toEqual([PIECES[1].id]);
  });

  it('travels with an export, and an import adds to the one here without taking anything away', async () => {
    saveCollection({ uniques: ['ember_fang'], setPieces: [] });
    const c = createCharacter('Cy', 'arcanist');
    const text = bundleJson([c], undefined, { uniques: ['cinderstep'], setPieces: [PIECES[2].id] });
    const got = await decodeBundle(text);
    expect(got.collection).toEqual({ uniques: ['cinderstep'], setPieces: [PIECES[2].id] });
    mergeCollection(got.collection!);
    expect(loadCollection()).toEqual({ uniques: ['ember_fang', 'cinderstep'], setPieces: [PIECES[2].id] });
    // An export from before there was a Collection carries none, and leaves this one alone.
    const old = await decodeBundle(JSON.stringify({ game: 'hellforge', format: 1, exported: 0, chars: [c] }));
    expect(old.collection).toBeUndefined();
    expect(loadCollection().uniques).toEqual(['ember_fang', 'cinderstep']);
  });
});
