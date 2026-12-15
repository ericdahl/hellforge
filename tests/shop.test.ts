import { describe, expect, it } from 'vitest';
import { addToInventory } from '../src/game/character';
import { sellNeedsConfirm } from '../src/game/forge';
import { makeItem, sellPrice, type Mod, type Rarity } from '../src/game/items';
import { isUpgrade } from '../src/game/compare';
import { BUYBACK_SIZE } from '../src/game/world';
import { makeWorld } from './helpers';

const inPack = (w: ReturnType<typeof makeWorld>, uid: number) => w.char.inventory.some((e) => e.item.uid === uid);

describe('buyback', () => {
  it('sells back an item for exactly what it fetched, and the smith keeps his own stock', () => {
    const w = makeWorld();
    w.char.inventory.length = 0;
    const stock = w.vendors.smith.map((x) => x.uid);
    const it = makeItem('long_sword', 10, 'magic');
    addToInventory(w.char, it);
    const gold = w.char.gold;
    expect(w.sell(it.uid, 'smith')).toBeNull();
    const got = w.char.gold - gold;
    expect(got).toBe(sellPrice(it));
    expect(w.vendors.smith.map((x) => x.uid)).toEqual(stock);
    expect(w.buyback.smith).toEqual([{ item: it, price: got }]);
    expect(w.buyback.healer).toEqual([]);
    expect(w.buyBack('smith', it.uid)).toBeNull();
    expect(w.char.gold).toBe(gold);
    expect(inPack(w, it.uid)).toBe(true);
    expect(w.buyback.smith).toEqual([]);
  });

  it('keeps the last six sold at each shop, newest first', () => {
    const w = makeWorld();
    w.char.inventory.length = 0;
    const items = Array.from({ length: BUYBACK_SIZE + 2 }, () => makeItem('dagger', 5, 'magic'));
    for (const it of items) {
      addToInventory(w.char, it);
      w.sell(it.uid, 'fence');
    }
    expect(BUYBACK_SIZE).toBe(6);
    expect(w.buyback.fence.map((e) => e.item.uid)).toEqual(items.slice(2).reverse().map((x) => x.uid));
    expect(w.buyback.smith).toEqual([]);
    expect(w.buyBack('fence', items[0].uid)).toBe('Sold out');
  });

  it('will not buy back without the gold', () => {
    const w = makeWorld();
    w.char.inventory.length = 0;
    const it = makeItem('cap', 5, 'normal');
    addToInventory(w.char, it);
    w.sell(it.uid, 'healer');
    w.char.gold = 0;
    expect(w.buyBack('healer', it.uid)).toBe('Not enough gold');
    expect(w.buyback.healer.length).toBe(1);
  });

  it('does not keep what Sell junk sold', () => {
    const w = makeWorld();
    w.char.inventory.length = 0;
    const stock = w.vendors.smith.length;
    for (const base of ['short_sword', 'cap', 'buckler']) addToInventory(w.char, makeItem(base, 5, 'normal'));
    expect(w.sellJunk().count).toBe(3);
    expect(w.buyback.smith).toEqual([]);
    expect(w.vendors.smith.length).toBe(stock);
  });

  it('is gone once the hero leaves town', () => {
    const w = makeWorld();
    w.char.inventory.length = 0;
    const it = makeItem('club', 5, 'magic');
    addToInventory(w.char, it);
    w.sell(it.uid, 'smith');
    expect(w.buyback.smith.length).toBe(1);
    w.enterArea('cinder_fields', 'start');
    w.enterArea('town', 'start');
    expect(w.buyback.smith).toEqual([]);
  });
});

describe('selling asks twice', () => {
  it('for anything rare or better, worked, socketed, or a charm', () => {
    const plain = makeItem('short_sword', 5, 'normal');
    const magic = makeItem('short_sword', 5, 'magic');
    expect(sellNeedsConfirm(plain)).toBe(false);
    expect(sellNeedsConfirm(magic)).toBe(false);
    for (const r of ['rare', 'set', 'unique'] as const) expect(sellNeedsConfirm(makeItem('short_sword', 5, r))).toBe(true);
    const forged = makeItem('short_sword', 5, 'magic');
    forged.forge = 1;
    const socketed = makeItem('short_sword', 5, 'normal');
    socketed.sockets = 2;
    const sealed = makeItem('short_sword', 5, 'magic');
    sealed.mods = [{ stat: 'str', value: 3, sealed: true }];
    for (const it of [forged, socketed, sealed, makeItem('small_charm', 5, 'magic')]) expect(sellNeedsConfirm(it)).toBe(true);
  });
});

describe('selling and salvaging spare magic items', () => {
  /** A reaver with a short sword, and a pack of magic loot: two to let go, and one of each kind to keep. */
  function packed() {
    const w = makeWorld();
    w.char.inventory.length = 0;
    const mk = (base: string, rarity: Rarity = 'magic', mods: Mod[] = [{ stat: 'str', value: 2 }]) => {
      const it = makeItem(base, 5, rarity);
      it.mods = mods;
      expect(addToInventory(w.char, it)).toBe(true);
      return it;
    };
    const spare = [mk('dagger'), mk('club')];
    const upgrade = mk('cap', 'magic', [{ stat: 'life', value: 10 }]);
    const forged = mk('dagger');
    forged.forge = 1;
    const sealed = mk('dagger', 'magic', [{ stat: 'str', value: 2, sealed: true }]);
    const socketed = mk('dagger');
    socketed.sockets = 1;
    const charm = mk('small_charm', 'magic', [{ stat: 'life', value: 3 }]);
    const keep = [upgrade, forged, sealed, socketed, charm, mk('dagger', 'normal', []), mk('dagger', 'rare')];
    return { w, spare, keep, upgrade };
  }

  it('takes every magic item that is not an upgrade, and skips the worked, the socketed and the charms', () => {
    const { w, spare, upgrade } = packed();
    expect(isUpgrade(w.char, upgrade, w.buffTotals())).toBe(true);
    expect(w.spareMagic().map((it) => it.uid).sort()).toEqual(spare.map((it) => it.uid).sort());
    expect(w.magicForSale()).toEqual({ count: 2, gold: spare.reduce((n, it) => n + sellPrice(it), 0) });
  });

  it('sells them all at once, without filling the buyback', () => {
    const { w, keep } = packed();
    const gold = w.char.gold;
    const r = w.sellMagic();
    expect(r.count).toBe(2);
    expect(w.char.gold).toBe(gold + r.gold);
    expect(w.char.inventory.map((e) => e.item.uid).sort()).toEqual(keep.map((it) => it.uid).sort());
    expect(w.buyback.smith).toEqual([]);
    expect(w.sellMagic()).toEqual({ count: 0, gold: 0 });
  });

  it('salvages them all at the forge', () => {
    const { w, keep } = packed();
    const cinders = w.char.forge.cinders;
    const r = w.salvageMagic();
    expect(r.ok && r.text).toMatch(/^Salvaged 2 magic items/);
    expect(w.char.forge.cinders).toBeGreaterThan(cinders);
    expect(w.char.inventory.map((e) => e.item.uid).sort()).toEqual(keep.map((it) => it.uid).sort());
    const again = w.salvageMagic();
    expect(!again.ok && again.error).toBe('No magic items to salvage');
  });
});
