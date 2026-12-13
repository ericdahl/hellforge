import { describe, expect, it } from 'vitest';
import { addToInventory } from '../src/game/character';
import { makeItem } from '../src/game/items';
import { equipSound } from '../src/game/world';
import { makeWorld } from './helpers';

function sounds(w: ReturnType<typeof makeWorld>) {
  return w.events.flatMap((e) => (e.type === 'sound' ? [e.id] : []));
}

describe('equipping sounds like what the item is made of', () => {
  it('picks the sound from the item', () => {
    expect(equipSound(makeItem('ring', 1, 'magic'))).toBe('equip_trinket');
    expect(equipSound(makeItem('amulet', 1, 'magic'))).toBe('equip_trinket');
    expect(equipSound(makeItem('short_sword'))).toBe('equip_metal');
    expect(equipSound(makeItem('short_bow'))).toBe('equip_wood');
    expect(equipSound(makeItem('cap'))).toBe('equip_leather');
    expect(equipSound(makeItem('plate_mail'))).toBe('equip_metal');
  });

  it.each([
    ['ring', 'equip_trinket'],
    ['short_sword', 'equip_metal'],
    ['short_bow', 'equip_wood'],
    ['cap', 'equip_leather'],
  ] as const)('world.equip of a %s plays %s', (base, id) => {
    const w = makeWorld('hunter');
    w.char.level = 30;
    w.char.alloc.str = 100;
    w.char.alloc.dex = 100;
    const it = makeItem(base, 1, base === 'ring' ? 'magic' : 'normal');
    expect(addToInventory(w.char, it)).toBe(true);
    w.events.length = 0;
    expect(w.equip(it.uid, base === 'ring' ? 'ring1' : undefined)).toBeNull();
    expect(sounds(w)).toContain(id);
  });

  it('taking an item off sounds on success and not when the pack is full', () => {
    const w = makeWorld('reaver');
    w.events.length = 0;
    expect(w.unequip('weapon')).toBeNull();
    expect(sounds(w)).toEqual(['equip_metal']);
    expect(w.equip(w.char.inventory.find((e) => e.item.uid)!.item.uid)).toBeNull();
    while (addToInventory(w.char, makeItem('quilted_armor')));
    w.events.length = 0;
    expect(w.unequip('weapon')).not.toBeNull();
    expect(sounds(w)).toEqual([]);
  });
});
