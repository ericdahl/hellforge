import { describe, expect, it } from 'vitest';
import { SKILL_BY_ID, WAR_CRY_STUN_MAX } from '../src/game/skills';
import { elemDamage, type Monster, type World } from '../src/game/world';
import { makeWorld, run } from './helpers';

/** A Reaver with some skills, in the Cinder Fields with every monster gone. */
function reaver(skills: Record<string, number>) {
  const w = makeWorld('reaver', 7);
  w.char.level = 30;
  w.char.skills = { ...w.char.skills, ...skills };
  w.refreshStats();
  w.enterArea('cinder_fields', 'start');
  w.area.monsters.length = 0;
  w.player.invuln = 999;
  w.player.mana = w.stats.maxMana;
  return w;
}

/** A monster that neither moves nor fights back, at an offset from the hero. */
function post(w: World, dx: number, dy: number, rarity: Monster['rarity'] = 'normal'): Monster {
  const p = w.player;
  const m = w.spawnMonster(w.area, 'imp', p.x + dx, p.y + dy, rarity, {});
  m.maxLife = m.life = 1e7;
  m.speed = 0;
  m.def_ = 0;
  m.alert = true;
  return m;
}

describe('the Reaver', () => {
  it("War Cry's stun grows with its level and stops at 2.5 seconds", () => {
    const stun = (l: number) => SKILL_BY_ID.war_cry.params(l).stun!;
    expect(stun(1)).toBeCloseTo(1.08);
    expect(stun(10)).toBeCloseTo(1.8);
    expect(stun(30)).toBe(WAR_CRY_STUN_MAX);
    expect(WAR_CRY_STUN_MAX).toBe(2.5);
    expect(SKILL_BY_ID.war_cry.lines!(SKILL_BY_ID.war_cry.params(40))).toContain('Stun: 2.5s');
  });

  it('Cleave strikes two enemies side by side in front, and not one behind', () => {
    const w = reaver({ cleave: 5 });
    const a = post(w, 1, -0.5);
    const b = post(w, 1, 0.5);
    const behind = post(w, -1.2, 0);
    w.stats.ar = 1e9;
    w.cmdSkill('cleave', w.player.x + 1, w.player.y, a.id);
    run(w, 1);
    expect(a.life).toBeLessThan(a.maxLife);
    expect(b.life).toBeLessThan(b.maxLife);
    expect(behind.life).toBe(behind.maxLife);
    // No knockback: Cleave is a swing, not a hammer blow.
    expect(Math.hypot(a.knock.x, a.knock.y)).toBe(0);
  });

  it('Howl makes a normal monster flee, and leaves a unique and a boss alone', () => {
    const w = reaver({ war_cry: 1, howl: 4 });
    const normal = post(w, 2, 0);
    const unique = post(w, 0, 2, 'unique');
    const boss = post(w, -2, 0, 'boss');
    w.cmdSkill('howl', w.player.x, w.player.y);
    run(w, 0.5);
    const d = SKILL_BY_ID.howl.params(4).duration!;
    expect(normal.fleeT).toBeGreaterThan(d - 1);
    expect(unique.fleeT).toBe(0);
    expect(boss.fleeT).toBe(0);
    // Nobody is hurt.
    for (const m of [normal, unique, boss]) expect(m.life).toBe(m.maxLife);
  });

  it('Bloodlust heals the Reaver on a kill, and quickens attacks during a spree', () => {
    const w = reaver({ bloodlust: 4 });
    const p = w.player;
    p.life = w.stats.maxLife * 0.5;
    const m = post(w, 1, 0);
    m.life = 1;
    const before = p.life;
    w.damageMonster(m, elemDamage('phys', 100));
    expect(m.dead).toBe(true);
    const pct = SKILL_BY_ID.bloodlust.params(4).pct!;
    expect(p.life - before).toBeGreaterThanOrEqual((w.stats.maxLife * pct) / 100 - 1e-6);
    const calm = w.buffTotals().ias ?? 0;
    w.streak.tier = 0;
    expect((w.buffTotals().ias ?? 0) - calm).toBe(SKILL_BY_ID.bloodlust.params(4).pct2);
  });

  it('a kill without Bloodlust heals nothing', () => {
    const w = reaver({});
    const p = w.player;
    p.life = w.stats.maxLife * 0.5;
    const before = p.life;
    const m = post(w, 1, 0);
    m.life = 1;
    w.damageMonster(m, elemDamage('phys', 100));
    expect(p.life).toBe(before + w.stats.lifeOnKill);
  });

  it('Blood Rage raises damage dealt, life stolen and damage taken, and ends after its duration', () => {
    const w = reaver({ battle_shout: 1, blood_rage: 3 });
    const p = w.player;
    const pr = SKILL_BY_ID.blood_rage.params(3);
    const max = w.stats.maxDmg;
    const steal = w.stats.lifeSteal;
    const hurt = () => {
      p.invuln = 0;
      p.life = w.stats.maxLife;
      const life = p.life;
      w.damagePlayer(elemDamage('fire', 10), { level: 1 });
      return life - p.life;
    };
    const plain = hurt();
    w.cmdSkill('blood_rage', p.x, p.y);
    run(w, 0.6);
    expect(p.buffs.blood_rage).toBeDefined();
    expect(w.stats.maxDmg).toBeGreaterThan(max);
    expect(w.stats.lifeSteal).toBeCloseTo(steal + pr.pct2!);
    expect(hurt()).toBeCloseTo(plain * (1 + pr.pct3! / 100));
    p.invuln = 999;
    run(w, pr.duration! + 0.5);
    expect(p.buffs.blood_rage).toBeUndefined();
    expect(w.stats.maxDmg).toBe(max);
    expect(hurt()).toBeCloseTo(plain);
  });
});
