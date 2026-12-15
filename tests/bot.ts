import {
  allocStat, branchBonusFromItems, CLASSES, computeStats, learnSkill, requirementError, skillBonusFromItems, skillLevel, slotsFor, type Stats,
} from '../src/game/character';
import { baseOf, isCharm, type ClassId, type Item } from '../src/game/items';
import { heatOdds } from '../src/game/forge';
import { SKILL_BY_ID } from '../src/game/skills';
import { SLAG_BRITTLE, type World } from '../src/game/world';
import { isWalkable } from '../src/game/map';
import type { MonsterDef } from '../src/game/monsters';
import { makeWorld } from './helpers';

export const ACT = ['cinder_fields', 'hollow_cave', 'gloomwood', 'sunken_chapel', 'catacombs1', 'catacombs2', 'hellforge'];
export const ACT3 = ['rimefall_pass', 'drowned_mines', 'bellfounders_halls', 'cold_furnace', 'hellforge_heart'];
export const ACT2 = ['ashfall_road', 'whisper_cistern', 'glass_sea', 'carrion_mesa', 'buried_bazaar', 'hall_of_dials', 'noon_vault'];

/** The order each class spends skill points in, gone through three times. A skill's prerequisites come before it. */
export const PLAN: Record<ClassId, string[]> = {
  reaver: ['bash', 'iron_skin', 'bash', 'bash', 'bash', 'weapon_mastery', 'war_cry', 'weapon_mastery', 'iron_skin', 'weapon_mastery', 'frenzy', 'frenzy', 'frenzy', 'frenzy', 'frenzy', 'weapon_mastery', 'frenzy', 'frenzy'],
  arcanist: ['fire_bolt', 'fire_bolt', 'fire_bolt', 'fire_bolt', 'ice_bolt', 'frost_shell', 'fire_bolt', 'fire_bolt', 'fire_bolt', 'fire_bolt', 'frost_nova', 'wildfire', 'fire_bolt', 'fire_bolt', 'fire_bolt', 'fire_bolt', 'fireball', 'fireball', 'fireball', 'fireball', 'fireball', 'meteor', 'fireball', 'fireball', 'fireball', 'meteor', 'frost_nova', 'fireball', 'fireball', 'fireball', 'meteor', 'fire_bolt', 'fire_bolt'],
  necromancer: ['raise_skeleton', 'raise_skeleton', 'bone_shards', 'raise_skeleton', 'frailty', 'skeletal_mastery', 'skeletal_mastery', 'raise_skeleton', 'skeletal_mastery', 'bone_ward', 'raise_skeleton', 'grave_golem', 'skeletal_mastery', 'raise_skeleton', 'bone_shards', 'skeletal_mastery', 'raise_skeleton', 'corpse_burst', 'bone_lance', 'bone_lance', 'bone_lance'],
  forgewright: ['ballista', 'temper', 'sunder', 'sunder', 'slag_burst', 'anvil_drop', 'sunder', 'temper', 'ballista', 'sunder', 'shockwave', 'brass_sentinel', 'shockwave', 'bellows', 'shockwave', 'gearwork', 'furnace', 'shockwave', 'slag_burst', 'white_heat', 'shockwave', 'gearwork', 'earthshaker', 'earthshaker', 'temper'],
  hiveborn: ['rend', 'carapace', 'rend', 'rend', 'carapace', 'many_hands', 'rend', 'mending', 'many_hands', 'carapace', 'rend', 'hold_the_line', 'ward_of_faith', 'many_hands', 'rend', 'hold_the_line', 'carapace', 'fourfold', 'fourfold', 'fourfold', 'rend', 'fourfold', 'many_hands'],
  hunter: ['power_shot', 'critical_eye', 'toxin_coating', 'power_shot', 'power_shot', 'multishot', 'multishot', 'multishot', 'arcane_arrow', 'multishot', 'phase_step', 'multishot', 'multishot', 'multishot', 'multishot', 'multishot', 'drawn_shot', 'strafe', 'toxin_coating', 'strafe'],
};
const MAIN: Record<ClassId, string[]> = { reaver: ['frenzy', 'bash'], arcanist: ['fireball', 'fire_bolt'], hunter: ['multishot', 'power_shot'], necromancer: ['bone_lance', 'bone_shards'], forgewright: ['shockwave', 'sunder'], hiveborn: ['fourfold', 'rend'] };

function score(w: World, it: Item): number {
  const b = baseOf(it);
  const c = w.char;
  const before = computeStats(c);
  const slot = slotsFor(it)[0];
  const old = c.equipment[slot];
  c.equipment[slot] = it;
  const after = computeStats(c);
  if (old) c.equipment[slot] = old;
  else delete c.equipment[slot];
  if (b.kind === 'weapon') {
    const want = c.classId === 'hunter' ? 'bow' : c.classId === 'arcanist' ? 'staff' : null;
    if (want === 'bow' && b.cat !== 'bow') return -1;
    if ((c.classId === 'reaver' || c.classId === 'forgewright' || c.classId === 'hiveborn') && (b.cat === 'bow' || b.cat === 'wand' || b.cat === 'staff')) return -1;
    if (c.classId === 'arcanist' || c.classId === 'necromancer') return after.skillBonus - before.skillBonus + (after.maxLife - before.maxLife) / 20;
    return (after.minDmg + after.maxDmg) * after.attackSpeed - (before.minDmg + before.maxDmg) * before.attackSpeed;
  }
  if (b.kind === 'shield' && c.equipment.weapon && baseOf(c.equipment.weapon).twoHanded) return -1;
  return gain(before, after);
}

/** How much better `after` is than `before` for staying alive, which is what the bot weighs armor by. */
function gain(before: Stats, after: Stats): number {
  const r = after.res;
  const r0 = before.res;
  return (after.def - before.def) / 4 + (after.maxLife - before.maxLife) + (r.fire + r.cold + r.light + r.poison - r0.fire - r0.cold - r0.light - r0.poison) / 3 + (after.skillBonus - before.skillBonus) * 30;
}

/** Pack cells the bot gives to charms: they cost room that loot would have, so it keeps the best few. */
const CHARM_CELLS = 10;

/** What a charm in the pack is worth: what the hero would lose without it, counting damage, skills and luck as well as life. */
function charmValue(w: World, it: Item): number {
  const c = w.char;
  const i = c.inventory.findIndex((e) => e.item === it);
  const levels = () => {
    const bonus = skillBonusFromItems(c);
    const branches = branchBonusFromItems(c);
    return Object.keys(c.skills).reduce((n, id) => n + skillLevel(c, id, bonus, branches), 0);
  };
  const after = computeStats(c);
  const withIt = levels();
  const [entry] = c.inventory.splice(i, 1);
  const before = computeStats(c);
  const without = levels();
  c.inventory.splice(i, 0, entry);
  return gain(before, after) + (withIt - without) * 15 + (after.minDmg + after.maxDmg - before.minDmg - before.maxDmg) * 2 + (after.ar - before.ar) / 10
    + (after.maxMana - before.maxMana) / 3 + (after.mf - before.mf) / 3 + (after.gf - before.gf) / 10 + (after.moveSpeed - before.moveSpeed) * 10;
}

/** The charms and hero level keepCharms last looked at, so it only weighs them again when something changed. */
const charmsSeen = new WeakMap<World, string>();

/** Keeps the charms worth most for the room they take, and sells those that give nothing or do not fit in the bot's share of the pack. */
function keepCharms(w: World) {
  const c = w.char;
  const charms = c.inventory.filter((x) => isCharm(x.item));
  const key = `${c.level}:${charms.map((e) => e.item.uid).join(',')}`;
  if (charmsSeen.get(w) === key) return;
  const cells = (it: Item) => baseOf(it).w * baseOf(it).h;
  const ranked: { it: Item; v: number }[] = [];
  // One at a time, so of two grand charms for the same branch the second is worth nothing and goes.
  for (const e of charms) {
    const v = charmValue(w, e.item);
    if (v <= 0) w.sell(e.item.uid);
    else ranked.push({ it: e.item, v: v / cells(e.item) });
  }
  ranked.sort((a, b) => b.v - a.v);
  let room = CHARM_CELLS;
  for (const { it } of ranked) {
    if (cells(it) <= room) room -= cells(it);
    else w.sell(it.uid);
  }
  charmsSeen.set(w, `${c.level}:${c.inventory.filter((x) => isCharm(x.item)).map((e) => e.item.uid).join(',')}`);
}

/** Keep the army up: raise skeletons from fresh corpses, re-make the golem, ward and curse. */
function necroThink(w: World) {
  const c = w.char;
  const p = w.player;
  const lvl = (id: string) => c.skills[id] ?? 0;
  const skels = w.minions.filter((m) => m.ally === 'skeleton').length;
  const max = lvl('raise_skeleton') ? SKILL_BY_ID.raise_skeleton.params(lvl('raise_skeleton')).count! : 0;
  const corpse = w.findCorpse(p.x, p.y, 9);
  if (lvl('bone_ward') && !p.buffs.bone_ward && p.mana > 30) return w.cmdSkill('bone_ward', p.x, p.y);
  if (lvl('grave_golem') && !w.minions.some((m) => m.ally === 'golem') && p.mana > 40) return w.cmdSkill('grave_golem', p.x + 1, p.y);
  if (corpse && skels < max) return w.cmdSkill('raise_skeleton', corpse.x, corpse.y);
  // Curse whatever is worth it, as a player would: a boss, a champion pack, a unique and its minions.
  const elite = w.area.monsters.find((m) => !m.dead && !m.calm && (m.superId || m.rarity !== 'normal') && Math.hypot(m.x - p.x, m.y - p.y) < 8);
  if (lvl('frailty') && elite && !(elite.curse && elite.curse.t > 0)) w.cmdSkill('frailty', elite.x, elite.y);
}

/**
 * Act 3's rules. Roll through a bell's toll just before it arrives, and when the ember is nearly out,
 * walk to the nearest brazier (touching it lights it) rather than fight on in the cold.
 */
function emberThink(w: World, t: number, seek: { since: number; restUntil: number }): boolean {
  const p = w.player;
  for (const g of w.area.rings) {
    const gap = Math.hypot(p.x - g.x, p.y - g.y) - g.r;
    if (!g.passed && gap > -0.2 && gap < 1.1 && w.cmdDodge({ x: g.x - p.x, y: g.y - p.y })) return true;
  }
  if (!w.cold || w.ember > 0.15 || w.nearFire || p.action || t < seek.restUntil) {
    seek.since = -1;
    return false;
  }
  // A brazier that cannot be reached in a few seconds is not worth dying for: fight on, and try again later.
  if (seek.since < 0) seek.since = t;
  if (t - seek.since > 7) {
    seek.restUntil = t + 15;
    w.stop();
    return false;
  }
  let best: { x: number; y: number } | null = null;
  let bd = 16;
  for (const o of w.area.objects) {
    if (o.kind !== 'brazier') continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < bd) (bd = d), (best = o);
  }
  if (!best) return false;
  if (p.intent?.kind !== 'move' || !p.path.length) w.cmdMoveTo(best.x, best.y);
  return true;
}

/** When each world's Arcanist last cast Frost Nova. */
const novaAt = new WeakMap<World, number>();

/** Test hook for looking over the bot's shoulder. */
export let DEBUG: ((w: World, t: number) => void) | undefined;
export const setDebug = (f: typeof DEBUG) => (DEBUG = f);

/** Keep the workshop running: vent Heat before it burns, keep the sentinel wound and turrets up, light the furnace when hurt. */
function forgeThink(w: World) {
  const c = w.char;
  const p = w.player;
  const has = (id: string) => (c.skills[id] ?? 0) > 0 && SKILL_BY_ID[id].mana(c.skills[id]) <= p.mana;
  const near = (r: number) => w.area.monsters.find((m) => !m.dead && !m.sub && Math.hypot(m.x - p.x, m.y - p.y) < r);
  const up = (id: string) => w.constructCount(id);
  if (c.skills.slag_burst && (p.overheat || p.heat >= 80) && near(4)) return w.cmdSkill('slag_burst', p.x, p.y);
  if (has('brass_sentinel') && !up('brass_sentinel')!.alive) return w.cmdAutoSkill('brass_sentinel');
  if (!near(9)) return;
  if (has('ballista') && up('ballista')!.alive < up('ballista')!.max) return w.cmdAutoSkill('ballista');
  if (has('furnace') && !up('furnace')!.alive && p.life < w.stats.maxLife * 0.6) return w.cmdAutoSkill('furnace');
  if (has('bellows') && !up('bellows')!.alive && near(4)) return w.cmdAutoSkill('bellows');
  const boss = w.area.monsters.find((m) => !m.dead && m.superId && Math.hypot(m.x - p.x, m.y - p.y) < 8);
  if (boss && has('white_heat') && !p.buffs.white_heat && !p.overheat) return w.cmdSkill('white_heat', p.x, p.y);
  if (boss && has('anvil_drop') && p.mana > 20) w.cmdSkill('anvil_drop', boss.x, boss.y, boss.id);
}

/** What fights up close: anything a Hunter should not stand next to. */
const closeIn = (m: { def: { ai: string } }) => m.def.ai !== 'ranged' && m.def.ai !== 'caster' && m.def.ai !== 'totem';

/** Monsters that ring a bell the hero has to roll through. */
const tolls = (d: MonsterDef) => !!d.tolls || d.ai === 'totem' || !!d.abilities?.includes('toll') || !!d.phases?.some((ph) => ph.abilities?.includes('toll'));

/** A Hunter does not trade blows: when something that fights up close reaches it, it rolls away from the pack, as a person would. */
function kite(w: World): boolean {
  const p = w.player;
  if (w.dodgeCd > 0 || p.action?.kind === 'dodge') return false;
  const close = w.area.monsters.filter((m) => !m.dead && !m.ally && !m.calm && closeIn(m) && Math.hypot(m.x - p.x, m.y - p.y) < 1.4);
  if (!close.length) return false;
  // The roll is what gets a hero through a bell's toll: keep it for that while anything that rings is about.
  if (w.area.monsters.some((m) => !m.dead && tolls(m.def) && Math.hypot(m.x - p.x, m.y - p.y) < 14)) return false;
  let ax = 0;
  let ay = 0;
  for (const m of w.area.monsters) {
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (m.dead || m.ally || m.calm || d > 4 || d < 0.01) continue;
    ax += (p.x - m.x) / d / d;
    ay += (p.y - m.y) / d / d;
  }
  const base = Math.atan2(ay, ax);
  const l = w.area.level;
  for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
    const dx = Math.cos(base + turn);
    const dy = Math.sin(base + turn);
    if ([1, 2, 3].every((r) => isWalkable(l, p.x + dx * r, p.y + dy * r))) return w.cmdDodge({ x: dx, y: dy });
  }
  return false;
}

/** A Soldier who prays: keep the ward up, plant the feet when there is a fight, and mend when hurt. */
function hiveThink(w: World) {
  const c = w.char;
  const p = w.player;
  const has = (id: string) => (c.skills[id] ?? 0) > 0 && SKILL_BY_ID[id].mana(c.skills[id]) <= p.mana;
  const near = w.area.monsters.some((m) => !m.dead && !m.sub && Math.hypot(m.x - p.x, m.y - p.y) < 6);
  if (has('mending') && p.life < w.stats.maxLife * 0.55) return w.cmdSkill('mending', p.x, p.y);
  if (has('ward_of_faith') && !p.buffs.ward_of_faith && p.mana > 30) return w.cmdSkill('ward_of_faith', p.x, p.y);
  if (near && has('hold_the_line') && !p.buffs.hold_the_line) w.cmdSkill('hold_the_line', p.x, p.y);
}

export interface AreaReport {
  area: string;
  enterLevel: number;
  time: number;
  deaths: number;
  /** Life potions drunk: the bot drinks one when it falls under 40% life. */
  lifePotions: number;
  /** Mana potions drunk: the bot drinks one when it falls under 15% mana. */
  manaPotions: number;
  killed: number;
  total: number;
  bossDead: boolean;
  weapon: string;
  /** Forge levels on worn gear when the hero left (only a bot that uses the forge has any). */
  forged: number;
  /** Seconds spent with frostbite at full, taking damage from the cold. */
  frozen: number;
  /** Braziers alight when the hero left. */
  braziers: number;
}

/** Plays the act end to end without town trips; infinite potions are counted, not limited. */
/** With `forge`, loot is salvaged rather than sold and the Cinders go into heating worn gear as far as it is safe. */
export function playAct(classId: ClassId, seed: number, maxPerArea = 900, route = ACT, opts: { forge?: boolean } = {}): AreaReport[] {
  const w = makeWorld(classId, seed);
  const c = w.char;
  const reports: AreaReport[] = [];
  let planIdx = 0;
  // Strength and Dexterity to grow into: the requirements of the better gear the hero is carrying but cannot wear yet.
  let want = { str: 0, dex: 0 };
  for (const area of route) {
    w.enterArea(area, 'start');
    const rep: AreaReport = { area, enterLevel: c.level, time: 0, deaths: 0, lifePotions: 0, manaPotions: 0, killed: 0, total: w.area.monsters.length, bossDead: false, weapon: '', forged: 0, frozen: 0, braziers: 0 };
    let t = 0;
    let think = 0;
    let lastPos = { x: 0, y: 0, t: 0 };
    let lastKill = { n: -1, t: 0 };
    let lastHurt = { id: -1, life: 0, t: 0 };
    const seek = { since: -1, restUntil: 0 };
    let still = { x: 0, y: 0, t: 0 };
    while (t < maxPerArea) {
      const dt = 1 / 30;
      t += dt;
      think -= dt;
      if (w.player.dead) {
        rep.deaths++;
        w.respawn();
        // Falling in a boss's hall leaves a portal back to its door: take it, as anyone would.
        if (w.portal?.area === area) {
          w.enterArea(area, 'portal');
          w.portal = null;
        } else w.enterArea(area, 'start');
      }
      // Chasing something past the way in can carry the hero out of the area: turn round and come back.
      if (w.area.def.id !== area) w.enterArea(area, 'start');
      const p = w.player;
      const s = w.stats;
      if (p.life < s.maxLife * 0.4 && !p.heal.length) (p.heal.push({ hp: s.maxLife * 0.5, mp: 0, t: 3 }), rep.lifePotions++);
      if (p.mana < s.maxMana * 0.15 && !p.heal.some((h) => h.mp)) (p.heal.push({ hp: 0, mp: s.maxMana * 0.6, t: 3 }), rep.manaPotions++);
      if (think <= 0) {
        think = 0.5;
        while (c.statPoints > 0) {
          const st = computeStats(c);
          if (st.str < want.str) allocStat(c, 'str');
          else if (st.dex < want.dex) allocStat(c, 'dex');
          else if (classId === 'reaver') allocStat(c, st.str < 60 ? 'str' : 'vit');
          // A smith has no shield and nothing to guard with early on: a point in Vitality for every two in Strength.
          else if (classId === 'forgewright') allocStat(c, st.str < Math.min(75, CLASSES.forgewright.str + c.alloc.vit * 2) ? 'str' : 'vit');
          else if (classId === 'hiveborn') allocStat(c, st.str < 70 ? 'str' : 'vit');
          else if (classId === 'hunter') allocStat(c, st.dex < 70 ? 'dex' : 'vit');
          else allocStat(c, c.alloc.vit <= c.alloc.ene * 2 ? 'vit' : 'ene');
        }
        while (c.skillPoints > 0 && planIdx < PLAN[classId].length * 3) {
          const id = PLAN[classId][planIdx % PLAN[classId].length];
          if (learnSkill(c, id)) planIdx++;
          // A skill already at its highest level is done with: go on to the next in the plan.
          else if ((c.skills[id] ?? 0) >= 20) planIdx++;
          else if (!learnSkill(c, MAIN[classId][1])) break;
        }
        want = { str: 0, dex: 0 };
        for (const e of c.inventory.slice()) {
          e.item.identified = true;
          const b = baseOf(e.item);
          if (!slotsFor(e.item).length) continue;
          if (requirementError(c, e.item)) {
            // Keep what is better than what is worn and a few levels' points away; sell the rest, or it fills the pack.
            const st = computeStats(c);
            const short = Math.max(0, (b.reqStr ?? 0) - st.str) + Math.max(0, (b.reqDex ?? 0) - st.dex);
            if (c.level >= e.item.reqLvl && short <= 30 && score(w, e.item) > 0) {
              want = { str: Math.max(want.str, b.reqStr ?? 0), dex: Math.max(want.dex, b.reqDex ?? 0) };
            } else if (opts.forge) w.forge({ type: 'salvage', uid: e.item.uid });
            else w.sell(e.item.uid);
            continue;
          }
          if (score(w, e.item) > 0) w.equip(e.item.uid, classId === 'hiveborn' && b.kind === 'weapon' ? 'weapon' : undefined);
          // The four-armed keep a second one-hander in the off hand rather than sell it.
          else if (classId === 'hiveborn' && b.kind === 'weapon' && !b.twoHanded && b.cat !== 'wand' && (!c.equipment.offhand || (baseOf(c.equipment.offhand).kind === 'weapon' && (b.maxDmg ?? 0) > (baseOf(c.equipment.offhand).maxDmg ?? 0)))) w.equip(e.item.uid, 'offhand');
          else if (opts.forge && w.forge({ type: 'salvage', uid: e.item.uid }).ok) continue;
          else if (b.kind !== 'potion') w.sell(e.item.uid);
        }
        keepCharms(w);
        if (opts.forge) {
          // Weapon first, then armor, and only while a heat cannot fail.
          for (const it of [c.equipment.weapon, c.equipment.body, c.equipment.head, c.equipment.offhand]) {
            while (it && heatOdds(c, it).success === 100 && w.forge({ type: 'heat', uid: it.uid }).ok);
          }
        }
        if (c.skills.frost_shell && !p.buffs.frost_shell && p.mana > 20) w.cmdSkill('frost_shell', p.x, p.y);
        if (classId === 'necromancer' && !p.action) necroThink(w);
        if (classId === 'forgewright' && !p.action) forgeThink(w);
        if (classId === 'hiveborn' && !p.action) hiveThink(w);
        // Unstick: if we have not moved for a while, wander.
        if (Math.hypot(p.x - lastPos.x, p.y - lastPos.y) > 0.5) lastPos = { x: p.x, y: p.y, t };
      }
      DEBUG?.(w, t);
      // Walking somewhere but going nowhere (snagged on a corner): step back onto the middle of the tile.
      if (Math.hypot(w.player.x - still.x, w.player.y - still.y) > 0.05 || w.player.intent?.kind !== 'move') still = { x: w.player.x, y: w.player.y, t };
      else if (t - still.t > 1.5) {
        const cx = Math.floor(w.player.x) + 0.5 - w.player.x;
        const cy = Math.floor(w.player.y) + 0.5 - w.player.y;
        w.stop();
        if (Math.hypot(cx, cy) > 0.05) w.cmdDodge({ x: cx, y: cy });
        still.t = t;
      }
      w.refreshStats();
      if (w.frost >= 1) rep.frozen += dt;
      if (emberThink(w, t, seek)) {
        w.step(dt);
        continue;
      }
      for (const g of w.area.ground.slice()) if (Math.hypot(g.x - p.x, g.y - p.y) < 3 && (g.gold || (g.item && (g.item.rarity !== 'normal' || slotsFor(g.item).length)))) w.pickup(g);
      if (classId === 'hunter' && kite(w)) {
        w.step(dt);
        continue;
      }
      if (!p.action && !p.intent) {
        // A boss behind a phylactery cannot be hurt: go for the phylactery.
        const warded = (m: { wardId?: number }) => m.wardId !== undefined && w.area.monsters.some((o) => o.id === m.wardId && !o.dead);
        const all = w.area.monsters.filter((m) => !m.dead);
        // What waits in a boss's hall cannot be touched from outside: clear the rest of the level, then walk in.
        const open = all.some((m) => !m.calm) ? all.filter((m) => !m.calm) : all;
        const live = open.some((m) => !warded(m)) ? open.filter((m) => !warded(m)) : open;
        if (!all.length) break;
        const boss = all.find((m) => m.superId);
        const alive = live.length / Math.max(1, rep.total);
        if (alive < 0.12 && !boss) break;
        live.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
        const m = live[0];
        // All that is left waits behind a veil: walk into it.
        if (m.calm) {
          lastHurt = { id: -1, life: 0, t };
          w.cmdMoveTo(m.x, m.y);
          w.step(dt);
          continue;
        }
        // Nothing has died for a while and the nearest monster is out of reach: stop shooting at walls and walk to it.
        if (all.length !== lastKill.n) lastKill = { n: all.length, t };
        if (t - lastKill.t > 8 && Math.hypot(m.x - p.x, m.y - p.y) > 10) {
          w.cmdMoveTo(m.x, m.y);
          w.step(dt);
          continue;
        }
        // Shooting at something that is not being hurt (an arrow that clips a corner on the way): walk up to it instead.
        if (m.id !== lastHurt.id || m.life < lastHurt.life) lastHurt = { id: m.id, life: m.life, t };
        else if (t - lastHurt.t > 6 && !warded(m) && !m.invulnT && !m.sub) {
          lastHurt.t = t;
          const d = Math.hypot(m.x - p.x, m.y - p.y);
          // Stop a step short of it: standing on top of a monster leaves nothing to aim at.
          if (d > 1.6) w.cmdMoveTo(m.x - ((m.x - p.x) / d) * 1.2, m.y - ((m.y - p.y) / d) * 1.2);
          else if (d < 0.6) w.cmdDodge({ x: 1, y: 0.4 });
          w.step(dt);
          continue;
        }
        let skill = MAIN[classId].find((id) => (c.skills[id] ?? 0) > 0 && SKILL_BY_ID[id].mana(c.skills[id]) <= p.mana) ?? 'attack';
        // A spread of arrows wastes most of itself on one boss: a Hunter takes it on with single shots.
        if (classId === 'hunter' && skill === 'multishot' && m.superId && !w.area.monsters.some((o) => o !== m && !o.dead && Math.hypot(o.x - p.x, o.y - p.y) < 6) && (c.skills.power_shot ?? 0) > 0 && SKILL_BY_ID.power_shot.mana(c.skills.power_shot) <= p.mana) skill = 'power_shot';
        // An Arcanist chills a crowd that has reached it with Frost Nova, once for as long as the chill lasts, and calls Meteor down on a boss.
        if (classId === 'arcanist') {
          const can = (id: string) => (c.skills[id] ?? 0) > 0 && SKILL_BY_ID[id].mana(c.skills[id]) <= p.mana;
          const crowd = w.area.monsters.filter((o) => !o.dead && !o.calm && Math.hypot(o.x - p.x, o.y - p.y) < 3).length;
          if (crowd >= 2 && can('frost_nova') && w.time - (novaAt.get(w) ?? -Infinity) > 4) {
            skill = 'frost_nova';
            novaAt.set(w, w.time);
          } else if (m.superId && can('meteor')) skill = 'meteor';
        }
        // Fire stokes a Slag Golem: an Arcanist tempers it brittle with ice first, then goes back to fire.
        if (m.def.slag && (m.heat ?? 0) > SLAG_BRITTLE && (c.skills.ice_bolt ?? 0) > 0 && SKILL_BY_ID.ice_bolt.mana(c.skills.ice_bolt) <= p.mana) skill = 'ice_bolt';
        w.cmdSkill(skill, m.x, m.y, m.id);
      }
      w.step(dt);
    }
    rep.time = Math.round(t);
    rep.bossDead = !w.area.monsters.some((m) => m.superId && !m.dead);
    rep.forged = Object.values(c.equipment).reduce((n, it) => n + (it?.forge ?? 0), 0);
    rep.weapon = c.equipment.weapon ? `${c.equipment.weapon.base}/${c.equipment.weapon.rarity}` : '-';
    rep.killed = rep.total - w.area.monsters.filter((m) => !m.dead && !m.summoned).length;
    rep.braziers = w.area.objects.filter((o) => o.kind === 'brazier' && o.used).length;
    reports.push(rep);
  }
  return reports;
}
