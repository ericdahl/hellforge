import { describe, expect, it } from 'vitest';
import { createCharacter } from '../src/game/character';
import { makeItem, UNIQUE_BY_ID } from '../src/game/items';
import { itemTooltip } from '../src/ui/tooltip';

function wand() {
  const it = makeItem('yew_wand');
  it.identified = true;
  it.mods = [{ stat: 'skills_arcanist', value: 1 }, { stat: 'mana', value: 15 }];
  return it;
}

describe('item tooltip', () => {
  it("flags another class's skill bonus as having no effect", () => {
    const html = itemTooltip(wand(), createCharacter('N', 'necromancer'));
    expect(html).toContain('<div class="dim">+1 to Arcanist Skills (no effect)</div>');
    expect(html).toContain('<div class="blue">+15 to Mana</div>');
  });

  it("shows the hero's own class bonus normally", () => {
    const html = itemTooltip(wand(), createCharacter('A', 'arcanist'));
    expect(html).toContain('<div class="blue">+1 to Arcanist Skills</div>');
    expect(html).not.toContain('no effect');
  });

  it("shows a unique's power in its colour once it is identified, and not before", () => {
    const u = UNIQUE_BY_ID.knotted_vow;
    const it = makeItem(u.base, u.qlvl, 'unique');
    it.uniqueId = u.id;
    it.mods = u.mods.map((m) => ({ stat: m.stat, value: m.min }));
    it.identified = false;
    const c = createCharacter('N', 'reaver');
    const line = 'Once a minute, a blow that would kill you leaves you at a quarter of your life';
    expect(itemTooltip(it, c)).not.toContain(line);
    it.identified = true;
    expect(itemTooltip(it, c)).toMatch(new RegExp(`<div class="power" style="color:#[0-9a-f]+">${line}</div>`));
  });
});
