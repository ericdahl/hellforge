import { describe, expect, it } from 'vitest';
import { MONSTERS, VOICE_OF, VOICES, type MonsterShape } from '../src/game/monsters';
import { elemDamage } from '../src/game/world';
import { makeWorld } from './helpers';

const TABLE: Record<string, MonsterShape[]> = {
  imp: ['imp', 'hexer'],
  beast: ['ghoul', 'hound', 'brute', 'glutton', 'burrower'],
  undead: ['skeleton', 'archer', 'mummy', 'warden', 'thrall'],
  spirit: ['wraith', 'mirage', 'eater', 'unlit', 'noon'],
  wing: ['bat', 'kite'],
  insect: ['scarab', 'scorpion', 'mother'],
  stone: ['colossus', 'slag', 'bellwarden', 'phylactery', 'frostwright'],
  human: ['cultist', 'bishop', 'raider', 'acolyte', 'corvin', 'humanoid'],
};

/** A field cleared of its own monsters, with the hero far from anything spawned at (40, 40). */
function field() {
  const w = makeWorld('reaver', 9);
  w.enterArea('cinder_fields', 'start');
  w.area.monsters.length = 0;
  w.events.length = 0;
  return w;
}

function sounds(w: ReturnType<typeof makeWorld>) {
  return w.events.flatMap((e) => (e.type === 'sound' ? [e.id as string] : []));
}

const poke = elemDamage('fire', 1);

describe('monster voices', () => {
  it('gives every monster of a listed shape its voice, and constructs, the Wyrm and the dummy none', () => {
    expect([...VOICES].sort()).toEqual(Object.keys(TABLE).sort());
    for (const [voice, shapes] of Object.entries(TABLE)) for (const s of shapes) expect(VOICE_OF[s], s).toBe(voice);
    const listed = new Set(Object.values(TABLE).flat());
    for (const def of Object.values(MONSTERS)) {
      if (listed.has(def.shape)) expect(VOICE_OF[def.shape], def.id).toBeDefined();
      else expect(VOICE_OF[def.shape], def.id).toBeUndefined();
    }
    for (const s of ['ballista', 'bellows', 'sentinel', 'furnace', 'wyrm', 'dummy'] as MonsterShape[]) expect(VOICE_OF[s]).toBeUndefined();
  });

  it('a skeleton dies in the undead voice, placed where it fell, and not with the old death sound', () => {
    const w = field();
    const m = w.spawnMonster(w.area, 'skeleton', w.player.x + 3, w.player.y, 'normal', {});
    m.alert = true;
    w.damageMonster(m, elemDamage('fire', 1e6), {});
    expect(m.dead).toBe(true);
    const die = w.events.find((e) => e.type === 'sound' && e.id === 'die_undead');
    expect(die).toMatchObject({ x: m.x, y: m.y });
    expect(sounds(w)).not.toContain('death');
  });

  it('a construct still dies with the old death sound', () => {
    const w = field();
    const id = Object.values(MONSTERS).find((d) => d.shape === 'ballista')!.id;
    const m = w.spawnMonster(w.area, id, w.player.x + 3, w.player.y, 'normal', {});
    m.alert = true;
    w.damageMonster(m, elemDamage('fire', 1e6), {});
    expect(sounds(w)).toContain('death');
  });

  it('a pack noticing the hero calls out once, however many it is', () => {
    const w = field();
    const pack = [0, 1, 2, 3, 4].map((i) => w.spawnMonster(w.area, 'imp', w.player.x + 3 + i * 0.4, w.player.y, 'normal', { packId: 501 }));
    for (const m of pack) w.damageMonster(m, poke, {});
    expect(pack.every((m) => m.alert)).toBe(true);
    expect(sounds(w).filter((s) => s.startsWith('wake_'))).toEqual(['wake_imp']);
  });

  it('two packs alerted in the same instant share one call, and a later pack calls again', () => {
    const w = field();
    const a = w.spawnMonster(w.area, 'skeleton', w.player.x + 3, w.player.y, 'normal', { packId: 601 });
    const b = w.spawnMonster(w.area, 'scarab', w.player.x - 3, w.player.y, 'normal', { packId: 602 });
    w.damageMonster(a, poke, {});
    w.damageMonster(b, poke, {});
    expect(sounds(w).filter((s) => s.startsWith('wake_'))).toEqual(['wake_undead']);
    w.time += 2;
    const c = w.spawnMonster(w.area, 'scarab', w.player.x, w.player.y + 3, 'normal', { packId: 603 });
    w.damageMonster(c, poke, {});
    expect(sounds(w).filter((s) => s.startsWith('wake_'))).toEqual(['wake_undead', 'wake_insect']);
  });

  it('a boss and a servant make no call', () => {
    const w = field();
    const boss = w.spawnMonster(w.area, 'glutton', w.player.x + 3, w.player.y, 'boss', { packId: 701 });
    w.damageMonster(boss, poke, {});
    expect(boss.alert).toBe(true);
    const ally = w.spawnMonster(w.area, 'skeleton', w.player.x - 3, w.player.y, 'normal', { packId: 702 });
    ally.ally = 'skeleton';
    w.time += 2;
    w.damageMonster(ally, poke, {});
    expect(sounds(w).filter((s) => s.startsWith('wake_'))).toEqual([]);
  });
});
