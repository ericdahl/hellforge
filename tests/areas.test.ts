import { describe, expect, it } from 'vitest';
import { AREAS, AREA_BY_ID, areaAct, type AreaDef } from '../src/game/areas';
import { MONSTERS } from '../src/game/monsters';

const shared = (a: AreaDef, b: AreaDef) => a.monsters.filter((m) => b.monsters.includes(m)).length;
const wild = AREAS.filter((a) => !a.town && !a.side && a.monsters.length > 0);

describe('area monster mixes', () => {
  it('only name monsters that exist', () => {
    for (const a of wild) for (const m of a.monsters) expect(MONSTERS[m], `${a.id}: ${m}`).toBeDefined();
  });

  it('change from one area to the next once an act has its whole cast', () => {
    // Act 1 brings in its monsters a few at a time, so neighbours there overlap more.
    for (let i = 1; i < wild.length; i++) {
      const [a, b] = [wild[i - 1], wild[i]];
      if (areaAct(a) !== areaAct(b) || areaAct(b) === 1) continue;
      expect(shared(a, b), `${a.id} -> ${b.id}`).toBeLessThanOrEqual(3);
    }
  });

  it('keep no more than two monsters across the last stretch of acts 2 and 3', () => {
    for (const [a, b] of [['hall_of_dials', 'noon_vault'], ['bellfounders_halls', 'cold_furnace'], ['cold_furnace', 'hellforge_heart']]) {
      expect(shared(AREA_BY_ID[a], AREA_BY_ID[b]), `${a} -> ${b}`).toBeLessThanOrEqual(2);
    }
  });
});
