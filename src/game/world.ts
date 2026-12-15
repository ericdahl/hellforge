import { AREA_BY_ID, areaAct, DIFFICULTY_LEVELS, QUEST_BY_ID, QUESTS, TOWN_OF_ACT, WAYPOINT_AREAS, type AreaDef } from './areas';
import {
  addPotion, addToGrid, addToInventory, addXp, choosePotion, chronicleOf, CLASSES, clockTime, computeStats, equipFromInventory, equippedItems, equippedPowers, INV_COLS, INV_ROWS,
  removeFromGrid, respec, skillLevel, STASH_COLS, STASH_ROWS, takePotion, unequip, xpForLevel, xpMultiplier,
  newSharedStash, type Buffs, type Character, type DailyResult, type PotionPool, type SharedStash, type Stats,
} from './character';
import { addPoison, applyResists, arcaneResists, hitChance, reducePhysical, roll, scaleDamage, ZERO_DAMAGE, type Damage } from './combat';
import {
  baseOf, buyPrice, displayName, forgeLevel, gamble, gamblePrice, generateItem, isCharm, itemColor, makeItem, MAX_FORGE_LEVEL, nextUid, potionFor, rollDrops, rollGem,
  sellPrice, SET_BY_ID, type DropTier, type PowerId, type Item, type ItemKind, type Slot,
} from './items';
import {
  afflictionLabel, dailyBetter, dailyFloorSeed, DEPTH_BOSSES, DEPTH_STRIDE, depthCinders, depthDef, depthFortune, depthId, depthOf, depthStarts, DEPTHS_TOWN,
  isDepthId, rollBoons, dailyBoonSeed, type BoonId,
} from './depths';
import { DEED_BY_ID, deedReward, type DeedId } from './deeds';
import { forgeApply, isJunk, spareMagic, type ForgeAction, type ForgeResult } from './forge';
import { hireCost, hirelingName, HIRELINGS, reviveCost, type HireKind } from './hireling';
import { ERRAND_TOWN, STRANGER_NAME, WYRM_AREA, WYRM_FROM, YIELD_ANGRY, YIELD_AT, type StrangerTalk, type WyrmState, type WyrmTalk } from './wyrm';
import { FLOOR, floodDistances, GATE, generateLevel, idx, isWalkable, nearestFloor, WALL, type Exit, type Level, type Point, type Prop, type Rect } from './map';
import {
  baseDamage, baseLife, BOSS_CARDS, UNIQUE_MODS, MANA_BURN, MOD_LABEL, MONSTERS, monsterStats, rollUniqueMods, SPLIT_LIFE, TACTICAL_MODS, THORNS_SHARE, uniqueName, VOICE_OF, WARD_CUT, WARD_RADIUS,
  type BossAbility, type MonsterDef, type MonsterRarity, type MonsterShape, type Resists, type UniqueMod, type Voice,
} from './monsters';
import { FlowField, findPath, lineOfSight } from './path';
import { hashSeed, Rng } from './rng';
import { SKILL_BY_ID, synergyBonus, type Element, type SkillDef, type SkillParams } from './skills';
import type { StoryId } from './story';

/** The kinds of damage a hit can carry, as the death screen's recap names them. */
export type DamageKind = keyof Damage;
const DAMAGE_KINDS: DamageKind[] = ['phys', 'fire', 'cold', 'light', 'poison'];
/** How many hits the death screen's recap keeps. */
export const RECENT_HITS = 5;
/** A hit the hero took: who dealt it (a monster's name, or a label like 'Burning ground'), its modifiers, and how much of what. */
export interface RecentHit {
  name: string;
  mods: UniqueMod[];
  amount: number;
  kind: DamageKind;
  at: number;
}

export type SoundId =
  | 'swing' | 'hit' | 'miss' | 'death' | 'hurt' | 'gold' | 'item' | 'unique' | 'potion' | 'levelup' | 'fire' | 'cold'
  | 'light' | 'bow' | 'portal' | 'nova' | 'block' | 'shrine' | 'chest' | 'boom' | 'nomana' | 'roar' | 'quest' | 'step' | 'thud' | 'rare'
  | 'spree' | 'orb' | 'dodge' | 'jackpot' | 'cackle' | 'curse' | 'bell' | 'kindle' | 'snuff' | 'anvil' | 'crack' | 'shatter' | 'quench'
  | 'bossfall' | 'herodeath'
  /** A monster noticing the hero, and dying, in its kind's voice. */
  | `wake_${Voice}` | `die_${Voice}`
  | 'ui_open' | 'ui_close' | 'equip_metal' | 'equip_leather' | 'equip_wood' | 'equip_trinket' | 'point_skill' | 'point_stat';

/** The sound of putting an item on or taking it off, by what it is made of. */
export function equipSound(item: Item): SoundId {
  const b = baseOf(item);
  if (b.kind === 'ring' || b.kind === 'amulet') return 'equip_trinket';
  if (b.kind === 'weapon') return b.cat === 'bow' || b.cat === 'staff' || b.cat === 'wand' ? 'equip_wood' : 'equip_metal';
  return b.reqStr ? 'equip_metal' : 'equip_leather';
}

/** A boss's fall: the world runs at BOSS_SLOW speed for BOSS_SLOW_T seconds while it goes down. */
export const BOSS_SLOW = 0.35;
export const BOSS_SLOW_T = 1.2;
/** The fallen boss's shockwave: how far it reaches, in tiles, and how long it takes to get there. */
export const BOSS_WAVE_R = 8;
export const BOSS_WAVE_T = 0.6;
/** The hoard arrives as the ring fades, this long after the fall. */
export const BOSS_HOARD_DELAY = 1;
/** A boss's heavy blow cracks a hall pillar this close to where it lands, in tiles from the pillar's stone; two bring it down. */
export const PILLAR_REACH = 1.5;
export const PILLAR_HITS = 2;

/** The training dummy: skills work in town when aimed this close to it, and its readout spans this many seconds
 * of hits and fades this long after the last one. */
export const DUMMY_RANGE = 6;
export const DUMMY_WINDOW = 5;
export const DUMMY_FADE = 4;
/** Chain Lightning: each leap's share of the bolt's damage. */
export const CHAIN_LIGHTNING_LEAP = 0.7;
/** Wildfire: seconds between a burning monster's death and its burst. */
export const WILDFIRE_DELAY = 0.15;

/** Cleave: how far either side of the swing (radians) it reaches. */
export const CLEAVE_ARC = 1.2;

/** Cinderstep's burning ground: how long it burns and how wide. */
export const FIREWALK_TIME = 3;
export const FIREWALK_RADIUS = 1.2;
/** Coldheart Loop: a share of the dead monster's life, as cold, to everything this close. */
export const SHATTER_SHARE = 0.2;
export const SHATTER_RADIUS = 2;
/** Knotted Vow: the life left after a saved killing blow, and seconds before it can happen again. */
export const SECOND_WIND_LIFE = 0.25;
export const SECOND_WIND_CD = 60;
/** Graspfist: this many blows landed in a row and the last one is a crit. */
export const MOMENTUM_HITS = 3;
/** Ironwrath: how far Whirlwind reaches for enemies as it starts, and how far it drags them. */
export const MAELSTROM_RADIUS = 4;
export const MAELSTROM_PULL = 1.5;
/** Spark of the Old Mage: the angle between Fire Bolts and the share of damage each keeps. */
export const TRIBOLT_SPREAD = 0.18;
export const TRIBOLT_DAMAGE = 0.6;
/** Extra arrows (Vael's Requiem), skeletons commanded (Marrowcall) and workers called (Firstclaw). */
export const VOLLEY_EXTRA = 2;
export const LEGION_EXTRA = 2;
export const BROOD_EXTRA = 2;
/** Bellowsmaw: the share of Heat Slag Burst leaves behind. */
export const STOKED_KEEP = 0.5;

/** A nemesis gets this much more life and damage when promoted, and holds at most NEMESIS_MAX_MODS modifiers. */
export const NEMESIS_BOOST = 1.25;
export const NEMESIS_MAX_MODS = 4;

/** Seconds a ground item takes to bounce when it lands or refuses to be picked up. */
export const LOOT_BOUNCE = 0.4;
/** Seconds of world time between two packs' calls on noticing the hero. */
export const WAKE_GAP = 1.5;

export type Panel = 'healer' | 'smith' | 'sage' | 'fence' | 'stash' | 'waypoint' | 'caravan' | 'forge' | 'captain' | 'wyrm' | 'stranger' | 'daily' | 'boon';

export type GameEvent =
  | { type: 'sound'; id: SoundId; x?: number; y?: number }
  | { type: 'msg'; text: string; color?: string }
  | { type: 'levelup'; level: number }
  | { type: 'open'; panel: Panel }
  | { type: 'death'; daily?: DailyResult }
  | { type: 'area'; id: string }
  | { type: 'quest'; id: string }
  | { type: 'victory' }
  | { type: 'story'; id: StoryId }
  | { type: 'shake'; amount: number }
  /** Freeze the action for a moment to sell a heavy hit. */
  | { type: 'hitstop'; t: number }
  /** A full-screen colour flash (boss abilities, boss deaths). */
  | { type: 'flash'; color: string; a: number }
  /** The hero has come to know a unique or set piece: picked up, bought or identified. For the Collection. */
  | { type: 'found'; rarity: 'unique' | 'set'; id: string }
  /** A big line across the middle of the screen: sprees, purges, ambushes. */
  /** A big line mid-screen. `quiet` ones are only logged, and pulse the spree counter instead. */
  | { type: 'announce'; text: string; sub?: string; color: string; boss?: boolean; quiet?: boolean };

export type FxKind =
  | 'blood' | 'spark' | 'nova' | 'explosion' | 'chain' | 'meteor_mark' | 'burn' | 'teleport' | 'levelup' | 'heal'
  | 'shrine' | 'text' | 'shout' | 'revive' | 'whirl' | 'slam' | 'portal_open' | 'raise' | 'curse'
  | 'shatter' | 'cinders' | 'zap' | 'gore' | 'shade_mark' | 'dust' | 'dash' | 'coins'
  | 'frost_mark' | 'warm_mark' | 'snuff_mark' | 'kindle' | 'snuff' | 'toll_mark' | 'frost'
  | 'anvil' | 'wave' | 'flame' | 'warmth' | 'miasma' | 'beam' | 'bosswave';

export interface Fx {
  kind: FxKind;
  x: number;
  y: number;
  t: number;
  dur: number;
  r?: number;
  color?: string;
  text?: string;
  pts?: Point[];
  /** Font size for floating text. */
  size?: number;
  /** World-space direction, for effects that point somewhere. */
  ang?: number;
}

/** How a monster died, for its death effect and corpse. */
export type DeathKind = 'normal' | 'shatter' | 'burn' | 'shock' | 'melt' | 'gib';

export interface Monster {
  id: number;
  /** Swept away by a fallen boss's shockwave: dies without experience, drops or credit. */
  noReward?: boolean;
  /** A town's training dummy: takes every blow, never dies, gives nothing. `rockT` is how long it still sways. */
  dummy?: true;
  rockT?: number;
  /** Killed the hero and was promoted for it; pays `bounty` gold (what that death cost) when it dies. */
  nemesis?: boolean;
  bounty?: number;
  /** What a nemesis was before it was promoted, to go back to when a new killer takes its place. */
  wasNemesis?: { name: string; rarity: MonsterRarity; mods: UniqueMod[]; summoned?: boolean; maxLife: number; dmgMin: number; dmgMax: number };
  def: MonsterDef;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  level: number;
  dmgMin: number;
  dmgMax: number;
  ar: number;
  def_: number;
  res: Resists;
  speed: number;
  xp: number;
  rarity: MonsterRarity;
  name: string;
  mods: UniqueMod[];
  alert: boolean;
  homeX: number;
  homeY: number;
  wanderT: number;
  wanderTo: Point | null;
  atkCd: number;
  action: { t: number; hitAt: number; dur: number; done: boolean; kind: 'melee' | 'shoot' | 'cast' | 'toll' } | null;
  abilityCd: number;
  chill: number;
  stun: number;
  poison: { dps: number; t: number };
  fleeT: number;
  knock: Point;
  dead: boolean;
  deadT: number;
  packId: number;
  facing: number;
  walk: number;
  flash: number;
  revived: number;
  superId?: string;
  charge?: { dx: number; dy: number; t: number; hit: boolean };
  summoned?: boolean;
  /** Set on the player's servants: raised dead and built constructs. */
  ally?: Ally;
  /** A construct that stays where it was built. */
  fixed?: boolean;
  /** Seconds before a construct winds down. */
  ttl?: number;
  /** The skill numbers a construct was built with, and its synergy multiplier. */
  built?: { pr: SkillParams; syn: number };
  /** Armor cracked by Sunder: more physical damage taken. */
  sunder?: { t: number; pct: number };
  /** Current opponent: a minion id for monsters, a monster id for minions. */
  foe?: number;
  curse?: { t: number; pct: number };
  /** A corpse that was raised or exploded and can't be used again. */
  used?: boolean;
  stuckT?: number;
  /** Gave up on a dead hero: walking back to its post, then mending there until whole. */
  homeward?: 'walk' | 'mend';
  homePath?: Point[];
  homeRepath?: number;
  deathKind?: DeathKind;
  /** Seconds left underground. Buried monsters can't be hit or targeted. */
  sub?: number;
  /** The burrow ends in a boss's heavier strike. */
  subStrike?: boolean;
  /** A harmless copy: dies to any hit, drops nothing, and casts no shadow. */
  illusion?: boolean;
  ownerId?: number;
  split?: boolean;
  shield?: number;
  shieldT?: number;
  /** Already got back up once. */
  rose?: boolean;
  /** Current boss phase, and what it changed. */
  phase?: number;
  /** A Tithe Imp's getaway: time left before it escapes, and where it is running. */
  thief?: { t: number; started: boolean; path: Point[]; repath: number; dropCd: number; stagger: number };
  /** Called up by a cursed shrine (the shrine's object id). */
  ambush?: number;
  /** World time before an elite's modifier ability is ready again. */
  sparkAt?: number;
  blinkAt?: number;
  mortarAt?: number;
  abilities?: BossAbility[];
  shape?: MonsterShape;
  color?: string;
  invulnT?: number;
  /** Seconds left ablaze after a fire hit. A burning monster is warm to stand beside. */
  burnT?: number;
  /** A Slag Golem's temper: above SLAG_MOLTEN it is molten, below SLAG_BRITTLE it is brittle. */
  heat?: number;
  /** A Hearth-Eater is drinking the ember while this is above zero. */
  drainT?: number;
  /** The phylactery (a monster id) that keeps this boss from harm while it stands. */
  wardId?: number;
  /** Holds the stairs of an Underforge floor: they stay sealed while it lives. */
  warden?: boolean;
  /** Stands apart from the fight: it does nothing, and nothing can target or hurt it. */
  calm?: boolean;
  /** The Brass Wyrm, and how he is. `wyrmAngry` once he has been robbed: harder, and harder to satisfy. */
  wyrm?: WyrmState;
  wyrmAngry?: boolean;
}

/** A Slag Golem at or past these tempers is molten or brittle. */
export const SLAG_MOLTEN = 0.3;
export const SLAG_BRITTLE = -0.3;

/** A bell's toll: a shockwave spreading from where it was rung. It strikes once as it passes, unless rolled through. */
export interface Ring {
  x: number;
  y: number;
  r: number;
  speed: number;
  max: number;
  dmg: Damage;
  srcLevel: number;
  /** The bell that rang it. */
  src?: Monster;
  passed: boolean;
  hit: Set<number>;
}

/** Drops are made at least this many levels below the hero... */
export const DROP_LEVEL_LAG = 4;
/** ...but never more than this many above the area's own level. */
export const DROP_LEVEL_REACH = 6;

/** The freeze on every melee blow the hero lands; crits and heavy blows freeze longer. */
export const MELEE_HITSTOP = 0.03;

/** Seconds between a Fire Enchanted monster falling and its body bursting. */
export const DEATH_FUSE = 0.6;
/** Seconds between a bursting monster (a Rime-Thrall) cracking and its shards flying. */
export const BURST_FUSE = 0.4;
/** Longest chill a cold hit puts on the hero. */
const PLAYER_CHILL = 1.5;

/** Tiles of warmth around a lit brazier. */
export const BRAZIER_RADIUS = 4.5;
/** Seconds a full ember lasts in the cold with no fire near, and how long frostbite takes to set in once it is out. */
export const EMBER_TIME = 60;
export const FROST_TIME = 10;
/** Heat a bone spell puts back in the ember each time it strikes a monster. A fire spell gives 0.07 a cast. */
export const BONE_EMBER = 0.015;
/** The ember's heat below which the hero is warned to find a fire. */
export const EMBER_LOW = 0.3;
/** The share of carried gold a softcore death costs. */
export const DEATH_GOLD_SHARE = 0.2;
/** How far away gold on the ground is picked up just by walking past. */
export const GOLD_REACH = 1.6;
export type Ally = 'skeleton' | 'golem' | 'ballista' | 'bellows' | 'sentinel' | 'furnace' | 'worker' | 'hireling';
const ALLY_DEF: Record<Exclude<Ally, 'hireling'>, string> = {
  skeleton: 'raised_skeleton', golem: 'grave_golem', ballista: 'ballista_turret', bellows: 'bellows_turret', sentinel: 'brass_sentinel', furnace: 'furnace',
  worker: 'hive_worker',
};
/** Which servant each Forgewright construct skill builds. */
export const CONSTRUCT_OF: Record<string, Exclude<Ally, 'hireling'>> = { ballista: 'ballista', bellows: 'bellows', brass_sentinel: 'sentinel', furnace: 'furnace', congregation: 'worker' };

/** Heat: where Slag Burst becomes usable, where it leaves burning ground, and where an overheated smith stops burning. */
export const HEAT_MAX = 100;
export const HEAT_VENT = 25;
export const HEAT_SLAG = 75;
const HEAT_COOLED = 60;

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ttl: number;
  owner: 'player' | 'monster';
  dmg: Damage;
  radius: number;
  kind: string;
  ar?: number;
  srcLevel: number;
  pierce?: boolean;
  explode?: number;
  chill?: number;
  /** Ember taken from the hero on a hit (rime shards). */
  sap?: number;
  chains?: { n: number; dmg: Damage };
  wobble?: boolean;
  hit: Set<number>;
  srcId?: number;
  /** The construct that fired it, so its target can turn on it. */
  servant?: Monster;
  /** Share of the target's resistances an arcane arrow ignores, in percent. */
  arcane?: number;
  /** Knockback on a hit. */
  knock?: number;
  /** How many times this arrow's poison can stack (Toxin Coating). */
  stack?: number;
  /** A venom cloud left where it bursts. */
  cloud?: { radius: number; dur: number; dps: number };
}

export interface GroundItem {
  id: number;
  x: number;
  y: number;
  item?: Item;
  gold?: number;
  t: number;
}

/** A soul orb left by the dead. Walking over it restores life or mana. */
export interface Orb {
  id: number;
  x: number;
  y: number;
  kind: 'life' | 'mana';
  t: number;
}

/** Seconds a soul orb lasts on the ground. */
export const ORB_LIFE = 30;

/** Kills needed for each spree rank, and what the rank is called. */
export const SPREE_TIERS: { n: number; title: string; color: string }[] = [
  { n: 5, title: 'Killing Spree', color: '#e8c860' },
  { n: 10, title: 'Rampage', color: '#ffb040' },
  { n: 16, title: 'Massacre', color: '#ff8030' },
  { n: 24, title: 'Slaughter', color: '#ff5a28' },
  { n: 35, title: 'Annihilation', color: '#ff3a3a' },
  { n: 50, title: 'Hell Unleashed', color: '#ff40c0' },
];
/** Kills in one spree that earn the Massacre deed: the rank of that name. */
const MASSACRE_KILLS = SPREE_TIERS.find((t) => t.title === 'Massacre')!.n;
/** Seconds after a kill before a spree lapses. */
export const SPREE_WINDOW = 4;
export const DODGE_COOLDOWN = 1.5;
const DODGE_TIME = 0.22;
const DODGE_DIST = 3.1;
/** Seconds a Tithe Imp runs before its portal opens, and how long the portal takes. */
const THIEF_RUN = 15;
const THIEF_CHANNEL = 1.6;
/** Seconds after the hero falls before the monsters lose interest and go home. */
/** How fast the legs swing against `walk` in drawHumanoid; a foot lands every PI / STEP_SWING of walk. */
export const STEP_SWING = 3.2;
export const LOSE_INTEREST = 3;
/** Share of its life a monster back at its post regains each second. */
export const HOME_MEND = 0.05;
/** Tiles from its post that count as home. */
export const HOME_NEAR = 1.5;
/** No monster's post is this close, in tiles, to where the hero comes into a level. */
export const ENTRY_CLEAR = 6;

export interface WorldObject {
  id: number;
  x: number;
  y: number;
  kind: 'chest' | 'barrel' | 'shrine' | 'brazier';
  /** Opened, spent or, for a brazier, lit. */
  used: boolean;
  shrine?: ShrineKind;
  /** Part of the Brass Wyrm's hoard: opening it is theft. */
  hoard?: boolean;
  /** What a boss left behind: whose it was. It holds more than a chest, and one thing in it is always rare. */
  trophy?: string;
}

export type ShrineKind = 'armor' | 'combat' | 'refill' | 'experience' | 'storm' | 'fortune' | 'haste' | 'cursed' | 'clarity' | 'gem' | 'echo';
export const SHRINE_KINDS: ShrineKind[] = ['armor', 'combat', 'refill', 'experience', 'storm', 'fortune', 'haste', 'cursed', 'clarity', 'gem', 'echo'];
export const SHRINE_NAMES: Record<ShrineKind, string> = {
  armor: 'Armor Shrine', combat: 'Combat Shrine', refill: 'Refilling Shrine', experience: 'Experience Shrine',
  storm: 'Storm Shrine', fortune: 'Fortune Shrine', haste: 'Fleet Shrine', cursed: 'Cursed Shrine',
  clarity: 'Clarity Shrine', gem: 'Gem Shrine', echo: 'Echo Shrine',
};
export const SHRINE_TIME: Partial<Record<ShrineKind, number>> = { storm: 45, fortune: 120, haste: 60, clarity: 40, echo: 30 };
/** How long after a skill its Echo Shrine copy goes off, and how hard that copy hits. */
export const ECHO_DELAY = 0.4;
export const ECHO_DAMAGE = 0.5;
/** Skills whose echo would do nothing worth having, or too much: buffs, summons, blinks, heals and the smith's vent. */
const NO_ECHO = new Set<SkillDef['kind']>(['buff', 'summon', 'construct', 'teleport', 'mend', 'vent', 'curse']);

export type NpcKind = 'healer' | 'smith' | 'sage' | 'fence' | 'caravan' | 'captain' | 'stranger';
export interface Npc {
  id: number;
  kind: NpcKind;
  name: string;
  title: string;
  x: number;
  y: number;
  facing: number;
}

export const NPC_INFO: Record<NpcKind, { name: string; title: string }> = {
  healer: { name: 'Sister Ilsa', title: 'Healer' },
  smith: { name: 'Brannoc', title: 'Blacksmith' },
  sage: { name: 'Old Corvin', title: 'Sage' },
  fence: { name: 'Mirela', title: 'Gambler' },
  caravan: { name: 'Dov', title: 'Caravan Master' },
  captain: { name: 'Captain Hale', title: 'Captain of the Watch' },
  stranger: { name: STRANGER_NAME, title: '' },
};

/** What each townsperson does for the hero, shown under their name so a new player knows whom to visit. */
export const NPC_ROLE: Record<NpcKind, string> = {
  healer: 'Heals · sells potions',
  smith: 'Buys and sells gear',
  sage: 'Quests · identifies items',
  fence: 'Gambling',
  caravan: 'Travel',
  captain: 'Hirelings',
  stranger: '',
};

const NPC_ACT2: Record<NpcKind, { name: string; title: string }> = {
  healer: { name: 'Nessa', title: 'Well-Keeper' },
  smith: { name: 'Hadrun', title: 'Glasswright' },
  sage: { name: 'Keeper Imre', title: 'Archivist' },
  fence: { name: 'Sefa', title: 'Bonecaster' },
  caravan: { name: 'Dov', title: 'Caravan Master' },
  captain: { name: 'Zarifa', title: 'Sellsword Broker' },
  stranger: { name: STRANGER_NAME, title: '' },
};

const NPC_ACT3: Record<NpcKind, { name: string; title: string }> = {
  healer: { name: 'Sister Ilsa', title: 'Hearth-Keeper' },
  smith: { name: 'Brannoc', title: 'Blacksmith' },
  sage: { name: 'Wren', title: 'Last of the Watch' },
  fence: { name: 'Ysolde', title: 'Scavenger' },
  caravan: { name: 'Dov', title: 'Caravan Master' },
  captain: { name: 'Captain Hale', title: 'What Is Left of the Watch' },
  stranger: { name: STRANGER_NAME, title: '' },
};

export interface Hazard {
  x: number;
  y: number;
  t: number;
  delay: number;
  dur: number;
  radius: number;
  dmg: Damage;
  owner: 'player' | 'monster';
  burnDps: number;
  srcLevel: number;
  fired: boolean;
  /** Skip the shake and boom, for attacks made of many small blasts. */
  quiet?: boolean;
  /** Ice rather than fire: it chills, saps the ember, and gives no warmth. */
  cold?: boolean;
  /** A falling anvil: lands with a slam and stuns. */
  anvil?: boolean;
  /** Goes off where it lies (a body bursting), with nothing falling from the sky. */
  grounded?: boolean;
  stun?: number;
  /** A venom cloud: poisons what stands in it, burns nothing and gives no warmth. */
  poisonDps?: number;
  /** The monster that made it, named on the death screen if it kills the hero. */
  src?: Monster;
}

export interface AreaState {
  def: AreaDef;
  level: Level;
  monsters: Monster[];
  ground: GroundItem[];
  orbs: Orb[];
  projectiles: Projectile[];
  objects: WorldObject[];
  npcs: Npc[];
  hazards: Hazard[];
  rings: Ring[];
  fx: Fx[];
  explored: Uint8Array;
  /** Goes up whenever a new tile is explored, or a tile changes (a pillar falls or stands again), so the automap knows when to redraw. */
  exploredRev: number;
  flow: FlowField;
  /** Heavy blows each pillar of the boss's hall has taken in this fight, by "x,y": one cracks it, two bring it down. */
  pillarHits: Map<string, number>;
  /** Every monster here has been killed and the reward paid. */
  purged?: boolean;
  /** The boss's hall, while this area has one with a boss in it (or had). */
  arena?: ArenaState;
  /** World time the hero last left, so what was walking home here can be caught up on the way back in. */
  leftAt?: number;
}

/**
 * A boss's hall. While its boss lives a veil hangs over every doorway and nothing crosses it: whatever is inside waits,
 * untouchable, until the hero walks into the veil and is carried through. It comes down when the boss dies.
 */
export interface ArenaState {
  rect: Rect;
  center: Point;
  /** Every doorway tile, and the way out of the hall through it. */
  gates: { x: number; y: number; out: Point }[];
  bossId: number;
  /** The boss's short name and colour, for the veil and the floor. */
  name: string;
  color: string;
  /** The veil is up. */
  sealed: boolean;
  /** The hero is inside and the fight is on. */
  engaged: boolean;
  /** World time the fight last began and the veil came down, for drawing. */
  engagedAt: number;
  openedAt: number;
}

/** How close to the middle of a veiled doorway the hero is walked, in tiles: as near as a body gets to a wall. */
const VEIL_REACH = 0.85;

/** A body of radius r at (x, y) stands only on floor: every tile under its box. A veil counts as a wall. */
function fits(l: Level, x: number, y: number, r: number): boolean {
  // No wider than a tile, its four corners are on every tile it covers.
  if (r <= 0.5) return isWalkable(l, x - r, y - r) && isWalkable(l, x + r, y - r) && isWalkable(l, x - r, y + r) && isWalkable(l, x + r, y + r);
  // Wider, a pillar could stand between them.
  const x1 = Math.floor(x + r);
  const y1 = Math.floor(y + r);
  for (let ty = Math.floor(y - r); ty <= y1; ty++) for (let tx = Math.floor(x - r); tx <= x1; tx++) if (!isWalkable(l, tx, ty)) return false;
  return true;
}

/** The ways a body stuck in a wall is tried out of it, a tenth of a tile at a time: straight, then diagonally. */
const UNSTICK_DIRS: readonly (readonly [number, number])[] = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [Math.SQRT1_2, Math.SQRT1_2], [-Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2], [-Math.SQRT1_2, -Math.SQRT1_2],
];

function inRect(r: Rect, e: { x: number; y: number }) {
  return e.x >= r.x && e.y >= r.y && e.x < r.x + r.w && e.y < r.y + r.h;
}

/** Bodies closer than this, in tiles, are as good as on one spot: there is no direction between them to push along. */
const OVERLAP = 0.05;
/** The ways a body on another's spot is nudged out, tried in order: fixed, so runs stay reproducible. */
const NUDGE: readonly (readonly [number, number])[] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** Turning by this much again and again never comes back round to the same way. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

type Intent =
  | { kind: 'move'; x: number; y: number }
  | { kind: 'skill'; skill: string; x: number; y: number; targetId?: number }
  | { kind: 'interact'; target: Interactable };

export type Interactable =
  | { kind: 'item'; id: number }
  | { kind: 'object'; id: number }
  | { kind: 'npc'; id: number }
  | { kind: 'waypoint' }
  | { kind: 'stash' }
  | { kind: 'forge' }
  | { kind: 'wyrm' }
  | { kind: 'portal' }
  | { kind: 'exit'; index: number };

interface PlayerAction {
  kind: 'melee' | 'shoot' | 'cast' | 'leap' | 'whirl' | 'dodge';
  skill: string;
  t: number;
  dur: number;
  hitAt: number;
  done: boolean;
  x: number;
  y: number;
  targetId?: number;
  fromX?: number;
  fromY?: number;
  tick?: number;
}

export interface PlayerState {
  x: number;
  y: number;
  life: number;
  mana: number;
  facing: number;
  moving: boolean;
  walk: number;
  path: Point[];
  pathT: number;
  moveDir: Point | null;
  intent: Intent | null;
  action: PlayerAction | null;
  heal: { hp: number; mp: number; t: number }[];
  buffs: Record<string, { t: number; p: SkillParams }>;
  frenzy: { stacks: number; t: number };
  invuln: number;
  dead: boolean;
  /** Seconds since the hero fell, for the fall and the pool under the body. 0 while alive. */
  deadT: number;
  chill: number;
  poison: { dps: number; t: number };
  hurt: number;
  xpBonus: number;
  /** The Forgewright's Heat, 0 to HEAT_MAX, seconds since it last rose, and whether it has boiled over. */
  heat: number;
  heatT: number;
  overheat: boolean;
  /** Seconds until a Hunter's next Drawn Shot is ready. */
  drawn: number;
}

export interface Portal {
  area: string;
  x: number;
  y: number;
}

export interface VendorStock {
  healer: Item[];
  smith: Item[];
}

/** The shops that buy from the hero. Each keeps its own buyback. */
export type ShopId = 'healer' | 'smith' | 'fence';
export const SHOPS: ShopId[] = ['healer', 'smith', 'fence'];

/** An item sold at a shop, and what the hero was paid for it, which is what it costs to buy back. */
export interface BuybackEntry {
  item: Item;
  price: number;
}

/** How many sold items each shop keeps for buying back. */
export const BUYBACK_SIZE = 6;

export const GAMBLE_KINDS: ItemKind[] = ['ring', 'amulet', 'weapon', 'armor', 'helm', 'shield', 'gloves', 'boots', 'belt'];

const TAU = Math.PI * 2;

const SHRINE_TEXT: Record<ShrineKind, string> = {
  armor: 'your armor hardens', combat: 'your blows land harder', refill: 'life and mana restored', experience: 'you learn faster',
  storm: 'lightning hunts your foes', fortune: 'the dead give up more treasure', haste: 'you move and strike faster',
  cursed: 'they are coming for you!', clarity: 'your skills cost no mana', gem: 'it bursts into gems',
  echo: 'your skills ring out twice',
};

export class World {
  char: Character;
  stats!: Stats;
  /** The charms in the pack, and where, when the stats were last worked out. */
  private charmKey = '';
  rng: Rng;
  seed: number;
  areas = new Map<string, AreaState>();
  area!: AreaState;
  /** The player's raised servants. They follow the player between areas. */
  minions: Monster[] = [];
  player: PlayerState;
  events: GameEvent[] = [];
  portal: Portal | null = null;
  vendors: VendorStock = { healer: [], smith: [] };
  /** What each shop will sell back, newest first. Not saved: it is gone when the hero leaves town. */
  buyback: Record<ShopId, BuybackEntry[]> = { healer: [], smith: [], fence: [] };
  time = 0;
  focusId = -1;
  /** The monster a Hunter's Quarry has marked, or -1. */
  quarryId = -1;
  private quarryT = 0;
  /** A Hunter's passives, looked up once per stat refresh rather than on every hit. */
  hunt: Partial<Record<'toxin' | 'drawn' | 'phase' | 'quarry' | 'corrode' | 'bloom', SkillParams>> = {};
  focusT = 0;
  /** Seconds the hero has been lying dead. */
  deadFor = 0;
  private nextId = 1;
  private exploreT = 0;
  private msgCd: Record<string, number> = {};
  private regenAcc = 0;
  /** 0..1 strength of the current sandstorm. */
  storm = 0;
  private stormIn = 25;
  private stormLeft = 0;
  /** The current run of quick kills. `tier` indexes SPREE_TIERS, or -1 below the first rank. */
  streak = { n: 0, t: 0, tier: -1 };
  /** Seconds until the dodge roll is ready again. */
  dodgeCd = 0;
  /** World time before which no pack calls out on noticing the hero (see wakeCall). */
  private wakeAt = 0;
  /** The blows the training dummy has taken since it was last left alone for DUMMY_FADE seconds. */
  private dummyLog: { start: number; last: number; top: number; total: number; hits: { at: number; amount: number }[] } | null = null;
  /** The powers of the uniques the hero wears, refreshed with the stats. */
  powers = new Set<PowerId>();
  /** World time from which Second Wind can save the hero again. */
  secondWindAt = 0;
  /** Melee blows landed in a row, for Momentum. */
  momentum = 0;
  /** The boss the hero is fighting, for the bar across the top of the screen. */
  boss: Monster | null = null;
  /** Bosses already announced in the fight that is going on. */
  private introduced = new Set<number>();
  /** Whether the hero has drunk a potion since they last went into a boss's hall, for the Dry Hall deed. */
  private drankInHall = false;
  /** Whose hall the hero last fell in, while the portal left for them has not been told of. */
  private hallPortal = '';
  /** The monster behind the last hit that hurt the hero, if any. */
  private hurtBy: Monster | undefined;
  /** What hurt the hero last when it was no monster, such as a barrel going off. */
  private hurtHow: string | undefined;
  /** What the hero died of, for the death screen ('Slain by a Bone Archer', 'Frozen to death'); empty if it is not known. */
  killedBy = '';
  /** The monster that last killed the hero and waits for them to come back; one at a time, never saved. */
  nemesis: { area: string; id: number } | null = null;
  /** Real seconds of a boss's fall left to play in slow motion. */
  slowT = 0;
  /** Whether a boss's fall slows the world (the Shake & flashes setting). */
  slowMo = true;
  /** The last five hits the hero took, oldest first, for the recap on the death screen. Not saved; cleared on respawn. */
  recentHits: RecentHit[] = [];
  /** Poison taken from the dose ticking down since the last recorded hit, for a recap line if it kills. */
  private poisonTaken = 0;
  /** Cursed shrines whose ambush is still being fought, by the shrine's object id. */
  private ambushes = new Map<number, { area: AreaState; x: number; y: number; wave: number }>();
  private stormShrineT = 0;
  /** Rolls for the extras (orbs, elite tricks), kept apart so they never shift loot or level generation. */
  private luck: Rng;
  /** 0..1: how much heat Vhorza's ember has left. It burns down in the cold and is fed by fire. */
  ember = 1;
  /** 0..1 frostbite. It builds once the ember is out: past half it slows, when full it wounds. */
  frost = 0;
  /** Whether the hero is standing in something's warmth right now. */
  nearFire = false;
  /** Rolls made at the Forge, kept apart for the same reason. */
  private forgeRng: Rng;
  /** Descents into the Underforge this session. Each one rolls its floors afresh. */
  private depthRun = 0;
  /** The day whose Daily Descent floors are loaded, or 0 when the Underforge floors are the hero's own. */
  private dailyFloors = 0;
  /** How the last Daily Descent to end this session went. */
  lastDaily: DailyResult | null = null;
  /** Boons taken on the hero's own descent. A Daily Descent keeps its boons on the run instead, so that they are saved with it. */
  runBoons: BoonId[] = [];
  /** The three boons a fallen warden left to choose between, until one is taken. The stairs down wait for it. */
  boonOffer: BoonId[] | null = null;

  /** The stash this hero shares with the others on the device. Whoever owns the world keeps it stored. */
  shared: SharedStash;

  constructor(char: Character, seed = Date.now() >>> 0, shared: SharedStash = newSharedStash()) {
    this.char = char;
    this.shared = shared;
    this.seed = seed;
    this.rng = new Rng(hashSeed(seed, 'world'));
    this.luck = new Rng(hashSeed(seed, 'luck'));
    this.forgeRng = new Rng(hashSeed(seed, 'forge'));
    this.player = {
      x: 0, y: 0, life: 1, mana: 1, facing: Math.PI / 4, moving: false, walk: 0, path: [], pathT: 0, moveDir: null,
      intent: null, action: null, heal: [], buffs: {}, frenzy: { stacks: 0, t: 0 }, invuln: 0, dead: false, deadT: 0, chill: 0,
      poison: { dps: 0, t: 0 }, hurt: 0, xpBonus: 0, heat: 0, heatT: 0, overheat: false, drawn: 0,
    };
    this.refreshStats();
    this.player.life = this.stats.maxLife;
    this.player.mana = this.stats.maxMana;
    const has = (id: string) => this.char.waypoints.includes(this.wpKey(id));
    this.enterArea(has('emberwatch_ruins') ? 'emberwatch_ruins' : has('tel_maresh') ? 'tel_maresh' : 'town', 'start');
  }

  // ---------------------------------------------------------------- helpers

  private id() {
    return this.nextId++;
  }

  emit(e: GameEvent) {
    this.events.push(e);
  }

  /**
   * A sound. One that belongs to a monster or a place passes it, so it can be heard from where it happened; the hero's
   * own sounds pass nothing and are heard at full strength, in the middle.
   */
  sound(id: SoundId, at?: { x: number; y: number }) {
    this.emit(at ? { type: 'sound', id, x: at.x, y: at.y } : { type: 'sound', id });
  }

  msg(text: string, color?: string, throttleKey?: string) {
    if (throttleKey) {
      if ((this.msgCd[throttleKey] ?? 0) > this.time) return;
      this.msgCd[throttleKey] = this.time + 1.5;
    }
    this.emit({ type: 'msg', text, color });
  }

  fx(f: Omit<Fx, 't'>) {
    this.area.fx.push({ ...f, t: 0 });
  }

  floatText(x: number, y: number, text: string, color: string, size?: number) {
    this.fx({ kind: 'text', x, y, dur: size ? 1.1 : 0.9, text, color, size });
  }

  get inTown() {
    return !!this.area.def.town;
  }

  get act() {
    return areaAct(this.area.def);
  }

  /** The town this act's portals and respawns lead to. */
  get homeTown() {
    return TOWN_OF_ACT[this.act];
  }

  /** Killing Vhorza opens the road south. */
  get roadSouthOpen() {
    return this.questState('forge') === 'done' || this.questState('forge') === 'rewarded';
  }

  /** Ending Corvane opens the road back north. */
  get roadNorthOpen() {
    return this.questState('hollow_sun') === 'done' || this.questState('hollow_sun') === 'rewarded';
  }

  /** The cold is loose in this area, so the ember matters. */
  get cold() {
    return !!this.area.def.cold;
  }

  /** How far the hero can see: the ember's light shrinks as it dies, and storms close it in. */
  get sight() {
    return this.area.def.light * (1 - 0.42 * this.storm) * (this.cold ? 0.55 + 0.45 * this.ember : 1);
  }

  get difficulty() {
    return this.char.difficulty;
  }

  /** An area's definition by id. Underforge floors are rolled, so theirs live with the floor. */
  defOf(id: string): AreaDef {
    return this.areas.get(id)?.def ?? AREA_BY_ID[id];
  }

  /** The Underforge floor the hero is on, or 0 anywhere else. */
  get depth() {
    return this.area.def.depth ?? 0;
  }

  /** The boons held on this descent, in the order they were taken. */
  get boons(): readonly BoonId[] {
    const run = this.char.daily.run;
    return run ? (run.boons ?? []) : this.runBoons;
  }

  boonCount(id: BoonId): number {
    return this.boons.filter((b) => b === id).length;
  }

  /** How many of a boon are working right now: none anywhere but the Underforge. */
  private boon(id: BoonId): number {
    // Asked for while the world is still being made, before the hero is anywhere.
    return this.area?.def.depth ? this.boonCount(id) : 0;
  }

  /** Takes one of the boons on offer. It lasts until the descent ends. */
  takeBoon(i: number): BoonId | null {
    const id = this.boonOffer?.[i];
    if (!id) return null;
    const run = this.char.daily.run;
    (run ? (run.boons ??= []) : this.runBoons).push(id);
    this.boonOffer = null;
    this.refreshStats();
    this.fx({ kind: 'levelup', x: this.player.x, y: this.player.y, dur: 1 });
    this.sound('quest');
    return id;
  }

  /** The descent is over: its boons, and any offer still waiting, are gone. */
  private dropBoons() {
    const held = this.runBoons.length > 0;
    this.runBoons = [];
    this.boonOffer = null;
    if (held && this.stats) this.refreshStats();
  }

  wpKey(area: string) {
    return `${this.char.difficulty}:${area}`;
  }

  questState(id: string) {
    return this.char.quests[this.wpKey(id)] ?? 'none';
  }

  /** Plays a story beat, once per difficulty. */
  tellOnce(id: StoryId) {
    const k = this.wpKey(`story_${id}`);
    if (this.char.quests[k]) return;
    this.char.quests[k] = 'done';
    this.emit({ type: 'story', id });
  }

  setQuest(id: string, s: 'active' | 'done' | 'rewarded') {
    this.char.quests[this.wpKey(id)] = s;
    this.emit({ type: 'quest', id });
  }

  /**
   * The last few creatures standing in the way of the Hollow Cave purge, while the player is in there.
   * Empty until five or fewer remain: only the stragglers are hard to find, and revealing every pack would spoil the map.
   */
  questStrays(): Monster[] {
    const a = this.area;
    if (a.def.quest !== 'hollow' || this.questState('hollow') !== 'active') return [];
    const alive = a.monsters.filter((m) => !m.dead);
    return alive.length <= 5 ? alive : [];
  }

  buffTotals(): Buffs {
    const b: Buffs = {};
    const p = this.player.buffs;
    const add = (k: keyof Buffs, v: number) => (b[k] = (b[k] ?? 0) + v);
    if (p.battle_shout) add('lifePct', p.battle_shout.p.pct!), add('manaPct', p.battle_shout.p.pct!), add('defPct', p.battle_shout.p.pct2!);
    if (p.frost_shell) add('defPct', p.frost_shell.p.pct!);
    if (p.shrine_armor) add('defPct', 100);
    if (p.shrine_combat) add('edPct', 80), add('ar', 150);
    if (p.shrine_haste) add('ias', 30), add('frw', 30);
    if (p.white_heat) add('ias', p.white_heat.p.pct!);
    if (p.hold_the_line) add('defPct', p.hold_the_line.p.pct!), add('edPct', p.hold_the_line.p.pct2!);
    if (p.hymn) add('ias', p.hymn.p.pct2!);
    if (p.blood_rage) add('edPct', p.blood_rage.p.pct!), add('lifeSteal', p.blood_rage.p.pct2!);
    // A spree quickens the feet: each rank is worth a little more speed.
    if (this.streak.tier >= 0) {
      add('frw', 5 * (this.streak.tier + 1));
      // Bloodlust: and the arm.
      const bl = skillLevel(this.char, 'bloodlust');
      if (bl) add('ias', SKILL_BY_ID.bloodlust.params(bl).pct2!);
    }
    const fr = this.player.frenzy;
    if (fr.stacks > 0) {
      const lvl = skillLevel(this.char, 'frenzy');
      const pct = lvl ? SKILL_BY_ID.frenzy.params(lvl).pct! : 0;
      add('ias', fr.stacks * pct);
      add('frw', (fr.stacks * pct) / 2);
    }
    const fleet = this.boon('fleet');
    if (fleet) add('frw', 10 * fleet), add('ias', 10 * fleet);
    return b;
  }

  refreshStats() {
    const oldMax = this.stats?.maxLife;
    this.stats = computeStats(this.char, this.buffTotals());
    this.charmKey = this.charmsInPack();
    this.powers = equippedPowers(this.char);
    this.checkFullSet();
    const passive = (id: string) => {
      const l = skillLevel(this.char, id);
      return l ? SKILL_BY_ID[id].params(l) : undefined;
    };
    this.hunt = this.char.classId !== 'hunter' ? {} : {
      toxin: passive('toxin_coating'), drawn: passive('drawn_shot'), phase: passive('phase_step'),
      quarry: passive('quarry'), corrode: passive('corrode'), bloom: passive('blight_bloom'),
    };
    if (this.player) {
      if (oldMax && this.stats.maxLife > oldMax && this.player.buffs.battle_shout) this.player.life += this.stats.maxLife - oldMax;
      this.player.life = Math.min(this.player.life, this.stats.maxLife);
      this.player.mana = Math.min(this.player.mana, this.stats.maxMana);
    }
  }

  private charmsInPack(): string {
    let k = '';
    for (const e of this.char.inventory) if (isCharm(e.item)) k += `${e.item.uid}@${e.x},${e.y} `;
    return k;
  }

  /**
   * Charms work from the pack, so the stats follow whatever goes into it or comes out. Each way in and out calls this,
   * and every step does too, so nothing that moves an item past them leaves the stats behind.
   */
  checkCharms() {
    if (this.charmsInPack() !== this.charmKey) this.refreshStats();
  }

  // ---------------------------------------------------------------- areas

  getArea(id: string): AreaState {
    const existing = this.areas.get(id);
    if (existing) return existing;
    const deep = isDepthId(id);
    const rng = new Rng(
      deep && this.dailyFloors ? dailyFloorSeed(this.dailyFloors, depthOf(id))
      : deep ? hashSeed(this.seed, id, this.char.difficulty, this.depthRun) : hashSeed(this.seed, id, this.char.difficulty),
    );
    const def = deep ? depthDef(depthOf(id), rng) : AREA_BY_ID[id];
    const level = generateLevel(def.spec, rng);
    if (id === WYRM_FROM) this.addRoostPath(level);
    const a: AreaState = {
      def, level, monsters: [], ground: [], orbs: [], projectiles: [], objects: [], npcs: [], hazards: [], rings: [], fx: [],
      explored: new Uint8Array(level.w * level.h), exploredRev: 0, flow: new FlowField(level, 26), pillarHits: new Map(),
    };
    for (const o of level.objects) {
      const obj: WorldObject = { id: this.id(), x: o.x + 0.5, y: o.y + 0.5, kind: o.kind, used: false };
      if (o.kind === 'shrine') obj.shrine = rng.pick(SHRINE_KINDS);
      a.objects.push(obj);
    }
    if (def.town) {
      for (const k of ['healer', 'smith', 'sage', 'fence', 'captain'] as NpcKind[]) this.addNpc(a, k);
      this.placeDummy(a);
      // The Brass Wyrm looks in on the first two towns, in a shape people will sell wine to. He is given an id of his own,
      // off the counter everything else is numbered from, so his being there changes nothing about anything made after him.
      const at = level.spots.stranger;
      if (at && (id === 'town' || id === ERRAND_TOWN)) a.npcs.push({ id: id === 'town' ? -101 : -102, kind: 'stranger', name: STRANGER_NAME, title: '', x: at.x + 0.5, y: at.y + 0.5, facing: Math.PI * 0.75 });
    } else {
      this.populate(a, rng);
      this.raiseArena(a);
    }
    this.areas.set(id, a);
    return a;
  }

  // ---------------------------------------------------------------- boss arenas

  /** Hangs the veil over the doors of a boss's hall. The Brass Wyrm keeps an open house: he would rather talk. */
  private raiseArena(a: AreaState) {
    const hall = a.level.arena;
    if (!hall || a.def.id === WYRM_AREA) return;
    const boss = a.monsters.find((m) => !m.dead && (m.warden || (m.superId && m.rarity === 'boss')) && inRect(hall.rect, m));
    if (!boss) return;
    const gates = hall.doors.flatMap((d) => d.tiles.map((t) => ({ x: t.x, y: t.y, out: d.out })));
    for (const g of gates) a.level.tiles[idx(a.level, g.x, g.y)] = GATE;
    a.flow.invalidate();
    a.arena = {
      rect: hall.rect, center: hall.center, gates, bossId: boss.id, name: this.bossCard(boss).name, color: boss.def.color,
      sealed: true, engaged: false, engagedAt: -99, openedAt: -99,
    };
    // Whatever is inside waits for the hero, and cannot be hurt from outside.
    for (const m of a.monsters) if (inRect(hall.rect, m)) m.calm = true;
  }

  /** A boss's short name and what it is. An elite holding an Underforge floor goes by its own name. */
  bossCard(m: Monster): { name: string; title: string } {
    const card = m.superId ? BOSS_CARDS[m.superId] : undefined;
    const depth = this.area?.def.depth ?? 0;
    if (m.warden) return { name: card?.name ?? m.name, title: card ? `Risen · Warden of Depth ${depth}` : `Warden of Depth ${depth}` };
    return card ?? { name: m.name, title: '' };
  }

  /** Walking into the veil carries the hero through; once inside, the fight is on until someone is dead. */
  private updateArena() {
    const a = this.area;
    const ar = a.arena;
    if (!ar?.sealed) return;
    const p = this.player;
    const inside = inRect(ar.rect, p);
    if (ar.engaged) {
      if (p.dead || !inside) this.leaveArena(a);
      return;
    }
    if (p.dead) return;
    if (!inside) {
      // Close enough to be pressing against it, from whichever side the corridor comes.
      const g = ar.gates.find((o) => Math.max(Math.abs(o.x + 0.5 - p.x), Math.abs(o.y + 0.5 - p.y)) < VEIL_REACH + 0.07);
      if (!g) return;
      this.fx({ kind: 'teleport', x: p.x, y: p.y, dur: 0.4 });
      const to = nearestFloor(a.level, { x: g.x - g.out.x * 2, y: g.y - g.out.y * 2 }, (x, y) => !inRect(ar.rect, { x, y }));
      this.placeEntity(p, to.x + 0.5, to.y + 0.5, 0.3);
      p.path = [];
      p.intent = null;
      p.action = null;
      p.moveDir = null;
      p.facing = Math.atan2(-g.out.y, -g.out.x);
    }
    this.engageArena(a, ar);
  }

  /** Carries the hero through the veil of this area's hall, as walking into it would. False if there is no sealed hall. */
  enterHall(): boolean {
    const a = this.area;
    const ar = a.arena;
    const p = this.player;
    if (!ar?.sealed || p.dead) return false;
    if (!ar.engaged) {
      if (!inRect(ar.rect, p)) {
        const g = ar.gates[0];
        const to = nearestFloor(a.level, g ? { x: g.x - g.out.x * 2, y: g.y - g.out.y * 2 } : ar.center, (x, y) => !inRect(ar.rect, { x, y }));
        this.placeEntity(p, to.x + 0.5, to.y + 0.5, 0.3);
        p.path = [];
        p.intent = null;
        p.action = null;
      }
      this.engageArena(a, ar);
    }
    return true;
  }

  private engageArena(a: AreaState, ar: ArenaState) {
    const p = this.player;
    ar.engaged = true;
    ar.engagedAt = this.time;
    this.drankInHall = false;
    for (const m of a.monsters) {
      if (m.dead || !inRect(ar.rect, m)) continue;
      m.calm = false;
      m.alert = true;
      // A breath before anything is thrown, so the hall can be taken in.
      m.atkCd = Math.max(m.atkCd, 0.9);
      m.abilityCd = Math.max(m.abilityCd, 2.2);
    }
    // Everything that follows the hero on foot comes through too.
    for (const mi of this.minions) {
      if (mi.dead || mi.fixed || inRect(ar.rect, mi)) continue;
      const s = nearestFloor(a.level, { x: p.x + this.rng.range(-1.6, 1.6), y: p.y + this.rng.range(-1.6, 1.6) }, (x, y) => !inRect(ar.rect, { x, y }));
      this.placeEntity(mi, s.x + 0.5, s.y + 0.5, mi.def.radius);
      mi.foe = undefined;
      mi.action = null;
      this.fx({ kind: 'raise', x: mi.x, y: mi.y, dur: 0.5 });
    }
    p.invuln = Math.max(p.invuln, 0.9);
    for (const g of ar.gates) this.fx({ kind: 'spark', x: g.x + 0.5, y: g.y + 0.5, dur: 0.5, color: ar.color });
    this.sound('thud');
    this.sound('roar');
    this.emit({ type: 'shake', amount: 7 });
    this.emit({ type: 'flash', color: ar.color, a: 0.22 });
    a.flow.invalidate();
  }

  /**
   * The hero is dead or gone: whatever is left in the hall goes back to its post and waits, as hurt as it was. What a
   * boss called up or split into is gone, so every attempt starts from the same hall and not from a crowd at the door.
   */
  private leaveArena(a: AreaState) {
    const ar = a.arena;
    if (!ar?.engaged) return;
    ar.engaged = false;
    // A phylactery stays: it is the fight, not a hanger-on.
    a.monsters = a.monsters.filter((m) => m.dead || !inRect(ar.rect, m) || !(m.summoned || m.illusion) || m.id === ar.bossId || m.def.ai === 'totem');
    for (const m of a.monsters) {
      if (m.dead || !inRect(ar.rect, m)) continue;
      m.calm = true;
      m.alert = false;
      m.action = null;
      m.charge = undefined;
      m.foe = undefined;
      m.sub = undefined;
      m.subStrike = undefined;
      m.knock = { x: 0, y: 0 };
      if (inRect(ar.rect, { x: m.homeX, y: m.homeY })) this.placeEntity(m, m.homeX, m.homeY, m.def.radius);
      this.introduced.delete(m.id);
    }
    a.rings.length = 0;
    a.projectiles = a.projectiles.filter((pr) => pr.owner === 'player');
    a.hazards = a.hazards.filter((h) => h.owner === 'player');
    this.raisePillars(a);
  }

  /** The hall's pillars, standing or fallen, with their keys in `pillarHits`. */
  private hallPillars(a: AreaState): { prop: Prop; key: string }[] {
    const ar = a.arena;
    if (!ar) return [];
    return a.level.props
      .filter((pr) => (pr.kind === 'pillar' || pr.kind === 'rubble') && inRect(ar.rect, pr))
      .map((prop) => ({ prop, key: `${prop.x},${prop.y}` }));
  }

  /**
   * A boss's heavy blow lands at (x, y): every pillar of the hall within `radius` tiles of it is cracked, and one cracked
   * already is brought down. Only while the fight in the hall is on; pillars anywhere else are never touched.
   */
  strikePillars(x: number, y: number, radius = PILLAR_REACH) {
    const a = this.area;
    if (!a.arena?.engaged) return;
    for (const { prop, key } of this.hallPillars(a)) {
      if (prop.kind !== 'pillar') continue;
      // From the nearest point of the pillar's stone, so a body that runs into it is right up against it.
      const dx = x - Math.max(prop.x, Math.min(prop.x + 1, x));
      const dy = y - Math.max(prop.y, Math.min(prop.y + 1, y));
      if (Math.hypot(dx, dy) > radius) continue;
      const hits = (a.pillarHits.get(key) ?? 0) + 1;
      a.pillarHits.set(key, hits);
      if (hits >= PILLAR_HITS) this.shatterPillar(prop);
      else {
        this.fx({ kind: 'dust', x: prop.x + 0.5, y: prop.y + 0.5, dur: 0.7 });
        this.sound('thud', { x: prop.x + 0.5, y: prop.y + 0.5 });
      }
    }
  }

  /** A pillar comes down: its tile is open floor again, nothing hides behind it, and what stands by it is hit by the stone. */
  private shatterPillar(prop: Prop) {
    const a = this.area;
    const l = a.level;
    const c = { x: prop.x + 0.5, y: prop.y + 0.5 };
    l.tiles[idx(l, prop.x, prop.y)] = FLOOR;
    prop.kind = 'rubble';
    this.tilesChanged(a);
    this.fx({ kind: 'dust', ...c, dur: 0.9 });
    for (const [ox, oy] of [[-0.5, 0.3], [0.5, -0.3]]) this.fx({ kind: 'dust', x: c.x + ox, y: c.y + oy, dur: 0.8 });
    this.fx({ kind: 'shatter', ...c, dur: 0.6, r: 1 });
    this.emit({ type: 'shake', amount: 9 });
    this.sound('boom', c);
    const mlvl = this.mlvl(a.def);
    const p = this.player;
    if (Math.hypot(p.x - c.x, p.y - c.y) <= PILLAR_REACH + 0.3) this.damagePlayer(elemDamage('phys', 3 + mlvl * 2), { level: mlvl, cause: 'Crushed by a falling pillar', label: 'A falling pillar' });
    for (const m of this.monstersNear(c.x, c.y, PILLAR_REACH)) this.damageMonster(m, elemDamage('phys', 6 + mlvl * 3));
    for (const mi of this.minions) if (!mi.dead && Math.hypot(mi.x - c.x, mi.y - c.y) <= PILLAR_REACH + mi.def.radius) this.damageMinion(mi, elemDamage('phys', 3 + mlvl * 2), { level: mlvl });
  }

  /** The hall is reset: every pillar stands again, whole. */
  private raisePillars(a: AreaState) {
    if (!a.pillarHits.size) return;
    const l = a.level;
    let changed = false;
    for (const { prop, key } of this.hallPillars(a)) {
      if (!a.pillarHits.has(key)) continue;
      if (prop.kind === 'rubble') {
        prop.kind = 'pillar';
        l.tiles[idx(l, prop.x, prop.y)] = WALL;
        changed = true;
      }
    }
    a.pillarHits.clear();
    if (!changed) return;
    this.tilesChanged(a);
    // Nothing is left standing inside the stone.
    if (a === this.area) for (const m of a.monsters) if (!m.dead && !m.fixed) this.unstick(m, m.def.radius);
  }

  /** A tile of `a` has opened or closed: the ways things walk there are worked out again, and the automap redrawn. */
  private tilesChanged(a: AreaState) {
    a.flow.invalidate();
    for (const m of a.monsters) m.homePath = undefined;
    a.exploredRev++;
  }

  /** The boss is dead: the veil comes down for good. */
  private openArena(a: AreaState, m: Monster) {
    const ar = a.arena;
    if (!ar?.sealed || ar.bossId !== m.id) return;
    // Only a fight the hero walked into counts: a hall that was never entered has no potions to go without.
    if (ar.engaged && !this.drankInHall) this.earnDeed('dry_hall');
    ar.sealed = false;
    ar.engaged = false;
    ar.openedAt = this.time;
    for (const g of ar.gates) {
      a.level.tiles[idx(a.level, g.x, g.y)] = FLOOR;
      this.fx({ kind: 'shatter', x: g.x + 0.5, y: g.y + 0.5, dur: 0.7, r: 1 });
    }
    a.flow.invalidate();
    for (const o of a.monsters) if (!o.dead && o.calm && !o.wyrm && inRect(ar.rect, o)) o.calm = false;
    this.sound('shatter');
  }

  /** Where the hero should walk to reach a point inside a sealed hall: the nearest doorway, right up against the veil. */
  private veilFor(x: number, y: number): Point | null {
    const ar = this.area.arena;
    const p = this.player;
    if (!ar?.sealed || ar.engaged || !ar.gates.length || inRect(ar.rect, p)) return null;
    if (!inRect({ x: ar.rect.x - 1, y: ar.rect.y - 1, w: ar.rect.w + 2, h: ar.rect.h + 2 }, { x, y })) return null;
    const l = this.area.level;
    for (const g of ar.gates.slice().sort((q, r) => Math.hypot(q.x + 0.5 - p.x, q.y + 0.5 - p.y) - Math.hypot(r.x + 0.5 - p.x, r.y + 0.5 - p.y))) {
      // Straight out from the door if there is floor there; if the corridor runs along the wall instead, from beside it.
      for (const d of [g.out, { x: g.out.y, y: g.out.x }, { x: -g.out.y, y: -g.out.x }]) {
        if (isWalkable(l, g.x + d.x, g.y + d.y) && !inRect(ar.rect, { x: g.x + d.x, y: g.y + d.y })) return { x: g.x + 0.5 + d.x * VEIL_REACH, y: g.y + 0.5 + d.y * VEIL_REACH };
      }
    }
    return null;
  }

  /** Works out who the hero is fighting, and announces a boss the first time it turns on them. */
  private updateBoss() {
    const p = this.player;
    let boss: Monster | null = null;
    if (!p.dead) {
      for (const m of this.area.monsters) {
        if (m.dead || m.calm || m.illusion || !m.alert || !(m.rarity === 'boss' || m.warden)) continue;
        if (Math.hypot(m.x - p.x, m.y - p.y) > 22) continue;
        if (!boss || m.maxLife > boss.maxLife) boss = m;
      }
    }
    this.boss = boss;
    if (!boss || this.introduced.has(boss.id)) return;
    this.introduced.add(boss.id);
    // The Wyrm announces himself when he is challenged.
    if (boss.wyrm) return;
    const card = this.bossCard(boss);
    this.emit({ type: 'announce', text: card.name, sub: card.title || undefined, color: lighten(boss.color ?? boss.def.color), boss: true });
  }

  /**
   * A boss's death is a moment: the action holds, the world runs slow while it falls, a ring of light sweeps
   * out and takes everything else left in its hall, the braziers flare, and the hoard arrives as the ring fades.
   */
  private bossFalls(m: Monster, hall: boolean) {
    const a = this.area;
    this.emit({ type: 'hitstop', t: 0.25 });
    if (this.slowMo) this.slowT = BOSS_SLOW_T;
    this.fx({ kind: 'bosswave', x: m.x, y: m.y, dur: BOSS_WAVE_T, r: BOSS_WAVE_R, color: lighten(m.color ?? m.def.color) });
    const ar = a.arena;
    if (hall && ar) {
      for (const o of a.monsters) {
        if (o.dead || o === m || o.ally || !inRect(ar.rect, o)) continue;
        const d = Math.hypot(o.x - m.x, o.y - m.y);
        this.addTimer((Math.min(d, BOSS_WAVE_R) / BOSS_WAVE_R) * BOSS_WAVE_T, () => {
          if (this.area !== a || o.dead) return;
          o.noReward = true;
          this.killMonster(o, 'normal');
        });
      }
    }
    this.addTimer(BOSS_HOARD_DELAY, () => this.leaveHoard(m, a));
  }

  /** A boss leaves a hoard where it fell (in its hall, on the mark in the middle of the floor), in the area it fell in. */
  private leaveHoard(m: Monster, a: AreaState = this.area) {
    const here = a === this.area;
    const l = a.level;
    const taken = (x: number, y: number) => a.objects.some((o) => Math.floor(o.x) === x && Math.floor(o.y) === y) || l.exits.some((e) => e.x === x && e.y === y);
    const s = nearestFloor(l, a.arena?.bossId === m.id ? a.arena.center : m, taken);
    const name = this.bossCard(m).name;
    a.objects.push({ id: this.id(), x: s.x + 0.5, y: s.y + 0.5, kind: 'chest', used: false, trophy: name });
    if (!here) return;
    this.fx({ kind: 'shrine', x: s.x + 0.5, y: s.y + 0.5, dur: 1.2 });
    this.fx({ kind: 'shout', x: s.x + 0.5, y: s.y + 0.5, dur: 0.7, r: 3, color: '#ffd070' });
    if (!m.warden) this.emit({ type: 'announce', text: name, sub: 'has fallen · the hoard is yours', color: '#ffd070', boss: true });
  }

  private openHoard(o: WorldObject) {
    const a = this.area;
    o.used = true;
    const mlvl = this.mlvl(a.def) + 2;
    this.sound('jackpot', o);
    this.emit({ type: 'shake', amount: 4 });
    this.fx({ kind: 'coins', x: o.x, y: o.y, dur: 1.1, r: 2 });
    const gf = 1 + this.stats.gf / 100;
    const spin = this.luck.range(0, TAU);
    for (let i = 0; i < 6; i++) {
      const ang = spin + (i / 6) * TAU;
      const r = this.luck.range(0.8, 1.8);
      const x = o.x + Math.cos(ang) * r;
      const y = o.y + Math.sin(ang) * r;
      const ok = isWalkable(a.level, x, y);
      a.ground.push({ id: this.id(), x: ok ? x : o.x, y: ok ? y : o.y, gold: Math.round((10 + mlvl * 6) * gf * this.luck.range(0.7, 1.4)), t: 0 });
    }
    this.spawnDrops(o.x, o.y, mlvl, 'unique');
    // One thing in every hoard is rare, and made for the hero's hands.
    const prize = generateItem(this.luck, mlvl, { mf: this.stats.mf + this.fortune(), bonus: 8, classId: this.char.classId });
    const fine = prize.rarity === 'rare' || prize.rarity === 'set' || prize.rarity === 'unique';
    this.dropToGround(fine ? prize : generateItem(this.luck, mlvl, { rarity: 'rare', classId: this.char.classId }), o.x, o.y);
    this.sound('rare', o);
  }

  /**
   * Adds the way up to the Brass Wyrm's cave to a finished Gloomwood. No dice are rolled for it, so the wood itself,
   * and everything in it, is exactly what it would have been without the cave: the spot is the pack ground furthest from any other way out.
   */
  private addRoostPath(l: Level) {
    let best: Point | null = null;
    let bd = -1;
    for (const s of l.spawns) {
      const d = Math.min(...l.exits.map((e) => Math.abs(e.x - s.x) + Math.abs(e.y - s.y)));
      if (d > bd) (bd = d), (best = s);
    }
    const at = best ?? nearestFloor(l, { x: l.w / 2, y: l.h / 2 });
    l.exits.push({ x: at.x, y: at.y, to: WYRM_AREA, label: 'A Cave High on the Ridge', kind: 'down' });
  }

  /**
   * A training dummy on its post beside the smith. It is built by hand, with an id of its own off the counter and no
   * dice rolled, so that a town having one changes nothing about anything made after it.
   */
  private placeDummy(a: AreaState) {
    const spot = a.level.spots.dummy;
    if (!spot) return;
    const busy = (x: number, y: number) =>
      a.level.props.some((p) => p.x === x && p.y === y) || a.npcs.some((n) => Math.hypot(n.x - x - 0.5, n.y - y - 0.5) < 2);
    const s = nearestFloor(a.level, spot, busy);
    const def = MONSTERS.dummy;
    const x = s.x + 0.5;
    const y = s.y + 0.5;
    a.monsters.push({
      id: -200 - areaAct(a.def), def, x, y, life: 1e6, maxLife: 1e6, level: 1, dmgMin: 0, dmgMax: 0, ar: 0, def_: 0,
      res: { phys: 0, fire: 0, cold: 0, light: 0, poison: 0 }, speed: 0, xp: 0, rarity: 'normal', name: def.name, mods: [],
      alert: false, homeX: x, homeY: y, wanderT: 1e9, wanderTo: null, atkCd: 1e9, action: null, abilityCd: 1e9, chill: 0, stun: 0,
      poison: { dps: 0, t: 0 }, fleeT: 0, knock: { x: 0, y: 0 }, dead: false, deadT: 0, packId: -1, facing: Math.PI / 2, walk: 0,
      flash: 0, revived: 0, dummy: true,
    });
  }

  /** The training dummy in the area the hero is in, if there is one. */
  dummyHere(): Monster | undefined {
    return this.inTown ? this.area.monsters.find((m) => m.dummy) : undefined;
  }

  /** Whether skills can be used at a point: anywhere outside town, and in town only at the training dummy. */
  skillsAllowedAt(x: number, y: number): boolean {
    if (!this.inTown) return true;
    const d = this.dummyHere();
    return !!d && Math.hypot(d.x - x, d.y - y) <= DUMMY_RANGE;
  }

  /** The dummy takes a blow: it is written down, the dummy is whole again, and it rocks on its post. */
  private hitDummy(m: Monster, amount: number) {
    m.life = m.maxLife;
    if (amount <= 0) return;
    m.rockT = 0.7;
    let log = this.dummyLog;
    if (!log || this.time - log.last > DUMMY_FADE) log = this.dummyLog = { start: this.time, last: this.time, top: 0, total: 0, hits: [] };
    log.last = this.time;
    log.top = Math.max(log.top, amount);
    log.total += amount;
    log.hits.push({ at: this.time, amount });
    while (log.hits.length && log.hits[0].at < this.time - DUMMY_WINDOW) log.hits.shift();
  }

  /**
   * What the training dummy shows above it: damage a second over the last DUMMY_WINDOW seconds (or since the first
   * blow, if that is sooner, and never over less than a second), the biggest single hit and the total.
   * Null once it has been left alone for DUMMY_FADE seconds.
   */
  dummyReadout(): { dps: number; top: number; total: number } | null {
    const log = this.dummyLog;
    if (!log || this.time - log.last > DUMMY_FADE) return null;
    const recent = log.hits.filter((h) => h.at >= this.time - DUMMY_WINDOW);
    const span = Math.max(1, Math.min(DUMMY_WINDOW, this.time - log.start));
    return { dps: recent.reduce((n, h) => n + h.amount, 0) / span, top: log.top, total: log.total };
  }

  private addNpc(a: AreaState, k: NpcKind) {
    const s = a.level.spots[k];
    const info = { 1: NPC_INFO, 2: NPC_ACT2, 3: NPC_ACT3 }[areaAct(a.def)];
    a.npcs.push({ id: this.id(), kind: k, ...info[k], x: s.x + 0.5, y: s.y + 0.5, facing: Math.PI / 2 });
  }

  /** Who is in town depends on how the story has gone. */
  private syncTownNpcs(a: AreaState) {
    if (this.roadSouthOpen && !a.npcs.some((n) => n.kind === 'caravan')) this.addNpc(a, 'caravan');
    const sage = a.npcs.find((n) => n.kind === 'sage');
    if (a.def.id === 'town' && sage && this.questState('forge') === 'rewarded') {
      sage.name = 'Wren';
      sage.title = "Corvin's Apprentice";
    }
  }

  /** The name of the sage who pays out this act's quests. */
  sageName(): string {
    if (this.act === 2) return NPC_ACT2.sage.name;
    if (this.act === 3) return NPC_ACT3.sage.name;
    return this.questState('forge') === 'rewarded' ? 'Wren' : NPC_INFO.sage.name;
  }

  /** Whether a finished quest of this act is waiting to be handed in at the sage. */
  rewardWaiting(): boolean {
    return QUESTS.some((q) => (q.act ?? 1) === this.act && this.questState(q.id) === 'done');
  }

  /**
   * What to do next, in a few words, for the line under the area name. Follows the furthest quest of the act the hero
   * has taken up, so one left behind (an unpurged cave, say) does not hold the line once they have moved on.
   */
  objective(): string | null {
    if (this.depth || this.area.def.side) return null;
    if (this.rewardWaiting()) return this.inTown ? `Speak to ${this.sageName()}` : `Return to ${this.sageName()} in town`;
    const q = this.objectiveQuest();
    if (q) return q.goal;
    if (this.act === 1) return 'Take the caravan south with Dov';
    if (this.act === 2) return 'Take the caravan north with Dov';
    return null;
  }

  /** The quest the objective line follows: the furthest one taken up, until it is paid out, then the next. */
  private objectiveQuest() {
    const qs = QUESTS.filter((q) => (q.act ?? 1) === this.act);
    let at = -1;
    qs.forEach((q, i) => {
      if (this.questState(q.id) !== 'none') at = i;
    });
    if (at >= 0 && this.questState(qs[at].id) !== 'rewarded') return qs[at];
    return qs[at + 1] ?? null;
  }

  /** Where the objective line points: town while a reward waits or the act's road goes on by caravan, else the quest's area. */
  objectiveArea(): string | null {
    if (!this.objective()) return null;
    if (this.rewardWaiting()) return this.homeTown;
    return this.objectiveQuest()?.area ?? this.homeTown;
  }

  /** The exit out of this area that leads, by the shortest road, towards the objective. Null when it is here, or no road leads there. */
  wayExit(): Exit | null {
    const goal = this.objectiveArea();
    const here = this.area.def.id;
    if (!goal || goal === here) return null;
    const from = new Map<string, string>([[here, here]]);
    const queue = [here];
    while (queue.length && !from.has(goal)) {
      const id = queue.shift()!;
      for (const l of AREA_BY_ID[id]?.spec.links ?? []) {
        if (from.has(l.to) || AREA_BY_ID[l.to]?.side) continue;
        from.set(l.to, id);
        queue.push(l.to);
      }
    }
    if (!from.has(goal)) return null;
    let step = goal;
    while (from.get(step) !== here) step = from.get(step)!;
    return this.area.level.exits.find((e) => e.to === step) ?? null;
  }

  npcInfo(kind: NpcKind) {
    const n = this.area.npcs.find((x) => x.kind === kind);
    return { name: n?.name ?? NPC_INFO[kind].name, title: n?.title ?? NPC_INFO[kind].title };
  }

  private mlvl(def: AreaDef) {
    return def.alvl + DIFFICULTY_LEVELS[this.char.difficulty];
  }

  spawnMonster(a: AreaState, defId: string, x: number, y: number, rarity: MonsterRarity, opts: { mods?: UniqueMod[]; name?: string; packId?: number; level?: number; superId?: string } = {}): Monster {
    const def = MONSTERS[defId];
    const level = opts.level ?? this.mlvl(a.def);
    // An Underforge floor's afflictions are on everything that draws breath there, except what only runs.
    if (a.def.afflictions?.length && !def.thief) opts = { ...opts, mods: [...new Set([...(opts.mods ?? []), ...a.def.afflictions])] };
    const st = monsterStats(def, level, rarity, opts.mods, this.char.difficulty);
    const m: Monster = {
      id: this.id(), def, x, y, life: st.life, maxLife: st.life, level, dmgMin: st.dmgMin, dmgMax: st.dmgMax, ar: st.ar,
      def_: st.def, res: st.res, speed: st.speed, xp: st.xp, rarity, name: opts.name ?? def.name, mods: opts.mods ?? [],
      alert: false, homeX: x, homeY: y, wanderT: this.rng.range(1, 4), wanderTo: null, atkCd: 0.5, action: null,
      abilityCd: this.rng.range(2, 4), chill: 0, stun: 0, poison: { dps: 0, t: 0 }, fleeT: 0, knock: { x: 0, y: 0 },
      dead: false, deadT: 0, packId: opts.packId ?? 0, facing: this.rng.range(0, TAU), walk: 0, flash: 0, revived: 0,
      superId: opts.superId,
    };
    if (def.thief) m.thief = { t: THIEF_RUN, started: false, path: [], repath: 0, dropCd: 0, stagger: 0 };
    a.monsters.push(m);
    return m;
  }

  private populate(a: AreaState, rng: Rng) {
    const def = a.def;
    const l = a.level;
    // Corvin (and his echo) wait alone, so packs keep out of the chamber.
    const alone = def.superUnique === 'corvin' || def.superUnique === 'echo';
    const boss = alone ? l.spots.boss : undefined;
    const spots = rng.shuffle(l.spawns.filter((s) => !boss || Math.hypot(s.x - boss.x, s.y - boss.y) > 12));
    let packId = 1;
    const occupied = new Set<number>();
    const nearEntry = this.entryGuard(l);
    const place = (cx: number, cy: number) => {
      const p = nearestFloor(l, { x: cx + rng.range(-1.5, 1.5), y: cy + rng.range(-1.5, 1.5) }, (x, y) => occupied.has(idx(l, x, y)) || nearEntry(x, y));
      occupied.add(idx(l, p.x, p.y));
      return { x: p.x + 0.5, y: p.y + 0.5 };
    };
    if (def.id === WYRM_AREA) {
      this.placeWyrm(a);
      return;
    }
    if (def.depth) {
      this.placeWarden(a, rng, place);
      packId++;
    } else if (def.superUnique) {
      const sd = MONSTERS[def.superUnique];
      const spot = l.spots.boss ?? spots.pop() ?? l.start;
      const isBoss = def.superUnique === 'mother' || def.superUnique === 'corvin' || def.superUnique === 'unlit';
      const boss = this.spawnMonster(a, sd.id, spot.x + 0.5, spot.y + 0.5, 'boss', {
        packId, superId: sd.id, level: this.mlvl(def) + (isBoss ? 1 : 2), mods: isBoss || def.superUnique === 'glutton' ? [] : ['extraLife'],
      });
      boss.name = sd.name;
      const escort = { glutton: 'ghoul', bishop: 'skeleton', warden: 'skeleton', mother: 'imp', skarn: 'scorpion', karrik: 'kite', embalmer: 'mummy', frostwright: 'rime_thrall', unlit: 'rime_thrall' }[sd.id] ?? 'imp';
      for (let i = 0; i < (alone ? 0 : 4); i++) {
        const p = place(spot.x, spot.y);
        this.spawnMonster(a, escort, p.x, p.y, 'minion', { packId, name: `${MONSTERS[escort].name}` });
      }
      if (sd.id === 'mother') for (let i = 0; i < 2; i++) {
        const p = place(spot.x, spot.y);
        this.spawnMonster(a, 'hexer', p.x, p.y, 'minion', { packId });
      }
      if (sd.id === 'unlit') for (let i = 0; i < 2; i++) {
        const p = place(spot.x, spot.y);
        this.spawnMonster(a, 'hearth_eater', p.x, p.y, 'minion', { packId });
      }
      packId++;
    }
    for (let i = 0; i < def.packs && spots.length; i++) {
      const s = spots.pop()!;
      const type = rng.pick(def.monsters);
      // Elites thicken with depth: from one pack in seven at the top of the Underforge to nearly one in two.
      const deep = Math.min(1, (def.depth ?? 0) / 30);
      const roll = rng.next();
      if (roll < 0.06 + 0.12 * deep) {
        const mods = rollUniqueMods(rng, Math.min(5, this.char.difficulty + 1 + (rng.chance(0.4) ? 1 : 0) + Math.floor((def.depth ?? 0) / 8)));
        const p = place(s.x, s.y);
        this.spawnMonster(a, type, p.x, p.y, 'unique', { mods, name: uniqueName(rng), packId });
        for (let k = 0; k < rng.int(2, 4); k++) {
          const q = place(s.x, s.y);
          this.spawnMonster(a, type, q.x, q.y, 'minion', { packId });
        }
      } else if (roll < 0.15 + 0.3 * deep) {
        for (let k = 0; k < rng.int(2, 4); k++) {
          const q = place(s.x, s.y);
          this.spawnMonster(a, type, q.x, q.y, 'champion', { packId, name: `${rng.pick(['Champion', 'Berserker', 'Fanatic', 'Ghostly'])} ${MONSTERS[type].name}` });
        }
      } else if (type === 'hexer') {
        const p = place(s.x, s.y);
        this.spawnMonster(a, 'hexer', p.x, p.y, 'normal', { packId });
        for (let k = 0; k < rng.int(3, 6); k++) {
          const q = place(s.x, s.y);
          this.spawnMonster(a, 'imp', q.x, q.y, 'normal', { packId });
        }
      } else if (MONSTERS[type].pack) {
        const p = place(s.x, s.y);
        this.spawnMonster(a, type, p.x, p.y, 'normal', { packId });
        for (let k = 0; k < rng.int(3, 5); k++) {
          const q = place(s.x, s.y);
          this.spawnMonster(a, MONSTERS[type].pack!, q.x, q.y, 'normal', { packId });
        }
      } else {
        const n = ['brute', 'colossus', 'bellwarden', 'slag_golem', 'hearth_eater'].includes(type) ? rng.int(1, 3) : rng.int(3, 6);
        for (let k = 0; k < n; k++) {
          const q = place(s.x, s.y);
          this.spawnMonster(a, type, q.x, q.y, 'normal', { packId });
        }
      }
      packId++;
    }
    // Sometimes a Tithe Imp is hiding somewhere with its sack. Not in the Hollow Cave, where every last creature must die.
    if (def.quest !== 'hollow' && spots.length && rng.chance(0.4)) {
      const s = spots.pop()!;
      const p = place(s.x, s.y);
      this.spawnMonster(a, 'tithe', p.x, p.y, 'normal', { packId });
    }
  }

  /**
   * Stands a warden by the stairs of an Underforge floor: a boss on every fifth floor, a named elite on the rest.
   * It is found on the way to the stairs, so the hero is never sent back to hunt for it.
   */
  private placeWarden(a: AreaState, rng: Rng, place: (cx: number, cy: number) => Point) {
    const def = a.def;
    const l = a.level;
    const depth = def.depth!;
    const stairs = l.exits.find((e) => e.kind === 'down');
    const spot = l.spots.boss ?? (stairs ? nearestFloor(l, stairs) : l.start);
    const at = { x: spot.x + 0.5, y: spot.y + 0.5 };
    let warden: Monster;
    if (def.superUnique) {
      const sd = MONSTERS[def.superUnique];
      warden = this.spawnMonster(a, sd.id, at.x, at.y, 'boss', { packId: 1, superId: sd.id, level: this.mlvl(def) + 2 });
      // The Underforge remembers its dead: the same faces come round again, harder each time.
      const lap = Math.floor((depth / DEPTH_STRIDE - 1) / DEPTH_BOSSES.length);
      warden.name = lap ? `${sd.name} (${['Twice', 'Thrice'][lap - 1] ?? `${lap + 1} Times`} Risen)` : `${sd.name}, Risen`;
    } else {
      const steady = def.monsters.filter((id) => !MONSTERS[id].flees && !MONSTERS[id].mirage && !MONSTERS[id].drains && !['hexer', 'bat', 'kite', 'scarab', 'rime_thrall', 'burrower'].includes(id));
      const type = steady.length ? rng.pick(steady) : 'brute';
      warden = this.spawnMonster(a, type, at.x, at.y, 'unique', { packId: 1, mods: rollUniqueMods(rng, Math.min(5, 2 + Math.floor(depth / 4))), name: uniqueName(rng), level: this.mlvl(def) + 1 });
    }
    warden.warden = true;
    const escort = def.monsters.filter((id) => !MONSTERS[id].drains);
    for (let i = 0; i < 4; i++) {
      const p = place(spot.x, spot.y);
      this.spawnMonster(a, rng.pick(escort.length ? escort : ['brute']), p.x, p.y, 'minion', { packId: 1 });
    }
  }

  // ---------------------------------------------------------------- the Brass Wyrm

  /** Lays the Brass Wyrm on his hoard. What he remembers of this hero is in the quest log, per difficulty. */
  private placeWyrm(a: AreaState) {
    const l = a.level;
    // He has the biggest chamber in the cave: room to breathe, and room to be thrown across.
    const hall = l.rooms.slice().sort((p, q) => q.w * q.h - p.w * p.h)[0];
    const spot = hall ? { x: Math.floor(hall.x + hall.w / 2), y: Math.floor(hall.y + hall.h / 2) } : (l.spots.boss ?? l.start);
    const m = this.spawnMonster(a, 'wyrm', spot.x + 0.5, spot.y + 0.5, 'boss', { packId: 1, superId: 'wyrm', level: this.mlvl(a.def) + 2 });
    m.facing = Math.PI * 0.75;
    const fought = this.questState('wyrm_fight') !== 'none';
    // A thief who got away and comes back finds him awake and waiting.
    const hunted = this.questState('wyrm_theft') === 'done' && !fought;
    // Once the fight is behind them he does not bother to pretend to be asleep.
    this.setWyrm(m, hunted ? 'fight' : fought ? 'awake' : 'asleep', hunted);
    for (const [dx, dy] of [[-3, 1], [3, 2], [0, -3]]) {
      const s = nearestFloor(l, { x: spot.x + dx, y: spot.y + dy });
      a.objects.push({ id: this.id(), x: s.x + 0.5, y: s.y + 0.5, kind: 'chest', used: fought || hunted, hoard: true });
    }
  }

  private setWyrm(m: Monster, state: WyrmState, angry = m.wyrmAngry) {
    // Awake and not fighting, he wears a man's shape. Anything else is the dragon.
    const shape = state === 'awake' ? 'wyrm_man' : undefined;
    if (shape !== m.shape && m.wyrm && this.area === this.areas.get(WYRM_AREA)) {
      this.fx({ kind: 'teleport', x: m.x, y: m.y, dur: 0.6 });
      this.fx({ kind: 'shout', x: m.x, y: m.y, dur: 0.5, r: shape ? 2 : 4, color: '#ffd070' });
      this.emit({ type: 'flash', color: '#ffd070', a: shape ? 0.18 : 0.3 });
    }
    m.shape = shape;
    m.wyrm = state;
    m.calm = state !== 'fight';
    m.alert = state === 'fight';
    if (angry && !m.wyrmAngry) {
      // Robbed: he hits harder and does not wait about.
      m.wyrmAngry = true;
      m.dmgMin = Math.round(m.dmgMin * 1.35);
      m.dmgMax = Math.round(m.dmgMax * 1.35);
      m.speed *= 1.2;
    }
    if (state === 'fight') {
      m.life = m.maxLife;
      m.phase = 0;
      m.abilities = undefined;
      m.abilityCd = 2.5;
    }
  }

  /** The Brass Wyrm, if the hero is in his cave. */
  wyrm(): Monster | undefined {
    return this.area.def.id === WYRM_AREA ? this.area.monsters.find((m) => m.wyrm && !m.illusion) : undefined;
  }

  /** What he has to say just now. */
  wyrmTalk(): WyrmTalk {
    const fight = this.questState('wyrm_fight');
    const errand = this.questState('wyrm_errand');
    if (fight === 'done') return 'fight_pay';
    if (errand === 'done') return 'errand_pay';
    if (this.questState('wyrm_theft') === 'done') return 'robbed';
    if (errand === 'active') return 'errand_out';
    return fight === 'rewarded' && errand === 'rewarded' ? 'done' : 'greet';
  }

  /** What the stranger in town says: it depends on whether the hero has been up to the cave, and on the letter. */
  strangerTalk(): StrangerTalk {
    const errand = this.questState('wyrm_errand');
    if (errand === 'active' && this.area.def.id === ERRAND_TOWN) return 'errand';
    if (errand === 'rewarded' || this.questState('wyrm_fight') === 'rewarded') return 'paid';
    return this.questState('wyrm_met') === 'none' ? 'unmet' : 'met';
  }

  /** Whether he will still hand over the letter, and whether he can still be challenged, on this difficulty. */
  get wyrmChoices() {
    const robbed = this.questState('wyrm_theft') === 'done';
    return { errand: this.questState('wyrm_errand') === 'none' && !robbed, challenge: this.questState('wyrm_fight') === 'none' };
  }

  /** Takes the letter for the captain in Tel Maresh. */
  wyrmErrand(): boolean {
    if (!this.wyrm() || !this.wyrmChoices.errand) return false;
    this.setQuest('wyrm_errand', 'active');
    this.msg('You take the letter. It is sealed in brass, and warm.', '#e8c860');
    this.sound('quest');
    return true;
  }

  /** Starts the fight. */
  wyrmChallenge(): boolean {
    const m = this.wyrm();
    if (!m || !this.wyrmChoices.challenge || m.wyrm === 'fight') return false;
    this.setWyrm(m, 'fight');
    this.emit({ type: 'announce', text: m.name, sub: 'He is awake', color: '#e8b040' });
    this.emit({ type: 'shake', amount: 8 });
    this.sound('roar');
    return true;
  }

  /** Three things from the hoard to choose between, once he owes the hero a choice. */
  wyrmOffer: Item[] | null = null;
  wyrmOffers(): Item[] {
    const talk = this.wyrmTalk();
    if (talk !== 'fight_pay' && talk !== 'errand_pay') return [];
    if (!this.wyrmOffer) {
      const ilvl = Math.max(this.char.level + 4, 12);
      const cls = this.char.classId;
      this.wyrmOffer = [
        generateItem(this.luck, ilvl, { rarity: 'unique', classId: cls, kinds: ['weapon', 'armor', 'helm', 'shield', 'gloves', 'boots', 'belt'] }),
        generateItem(this.luck, ilvl, { rarity: 'set', classId: cls }),
        generateItem(this.luck, ilvl, { rarity: 'rare', classId: cls, kinds: ['ring', 'amulet'] }),
      ];
      for (const it of this.wyrmOffer) it.identified = true;
    }
    return this.wyrmOffer;
  }

  /** Takes one of the three. The other two go back on the pile. */
  wyrmClaim(i: number): Item | null {
    const talk = this.wyrmTalk();
    const it = this.wyrmOffers()[i];
    if (!it) return null;
    this.setQuest(talk === 'fight_pay' ? 'wyrm_fight' : 'wyrm_errand', 'rewarded');
    this.wyrmOffer = null;
    if (!addToInventory(this.char, it)) this.dropToGround(it, this.player.x, this.player.y);
    else this.noteFound(it);
    this.checkCharms();
    this.sound(it.rarity === 'rare' ? 'rare' : 'unique');
    this.fx({ kind: 'coins', x: this.player.x, y: this.player.y, dur: 1.1, r: 2 });
    return it;
  }

  /** He has had enough. He does not die: the fight simply stops, and he pays (or, robbed, does not). */
  private wyrmYields(m: Monster) {
    const a = this.area;
    const robbed = !!m.wyrmAngry;
    this.setWyrm(m, 'yielded');
    m.action = null;
    m.charge = undefined;
    m.sub = undefined;
    m.subStrike = undefined;
    m.poison.t = 0;
    m.stun = 0;
    for (const o of a.monsters) if (o.illusion && o.ownerId === m.id && !o.dead) this.dispelIllusion(o);
    a.projectiles = a.projectiles.filter((pr) => pr.owner !== 'monster');
    a.hazards = a.hazards.filter((h) => h.owner !== 'monster');
    const c = this.char;
    if (addXp(c, m.xp * xpMultiplier(m.level, c.level))) this.levelUp();
    c.forge.cinders += 60;
    this.setQuest('wyrm_fight', robbed ? 'rewarded' : 'done');
    this.emit({ type: 'hitstop', t: 0.3 });
    this.emit({ type: 'shake', amount: 12 });
    this.emit({ type: 'flash', color: '#ffd070', a: 0.4 });
    this.emit({ type: 'announce', text: 'The Brass Wyrm yields', sub: robbed ? 'He keeps what is left of his hoard' : 'He will pay from the hoard · +60 Cinders', color: '#e8b040' });
    this.sound('quest');
    this.earnDeed('wyrm');
    if (robbed) this.spawnDrops(m.x, m.y, m.level, 'boss');
    this.emit({ type: 'open', panel: 'wyrm' });
  }

  /** The warden still holding this floor's stairs, if there is one. */
  wardenAlive(): Monster | undefined {
    return this.area.monsters.find((m) => m.warden && !m.dead);
  }

  /** The Underforge opens, per difficulty, once the ember has been carried home on it. */
  get depthsOpen() {
    const s = this.questState('rekindle');
    return s === 'done' || s === 'rewarded';
  }

  /** The deepest floor cleared on this difficulty. */
  get deepest() {
    return this.char.deepest?.[this.char.difficulty] ?? 0;
  }

  /** Floors a new descent can start from. */
  depthStartList(): number[] {
    return this.depthsOpen ? depthStarts(this.deepest) : [];
  }

  /** Starts a fresh descent at one of the open starting floors. Whatever was left of the last one is gone. */
  descend(depth = 1): boolean {
    if (this.player.dead || this.char.daily.run || !this.depthStartList().includes(depth)) return false;
    this.leaveDepths();
    this.dailyFloors = 0;
    this.depthRun++;
    this.sound('portal');
    this.enterArea(depthId(depth), 'start');
    return true;
  }

  /** Lets go of every Underforge floor, and any portal or ambush down there. */
  private leaveDepths() {
    this.dropBoons();
    for (const id of [...this.areas.keys()]) if (isDepthId(id)) this.areas.delete(id);
    if (this.portal && isDepthId(this.portal.area)) this.portal = null;
    for (const [k, am] of this.ambushes) if (am.area.def.depth) this.ambushes.delete(k);
  }

  /**
   * Starts today's Daily Descent at the first floor, or goes back into the one in progress at the deepest floor it reached.
   * `today` is the local date as YYYYMMDD. The first run each day is the one that counts.
   */
  descendDaily(today: number): boolean {
    if (this.player.dead || !this.depthsOpen) return false;
    const d = this.char.daily;
    if (!d.run) {
      d.run = { day: today, official: d.lastDay !== today, floor: 1, time: 0, deaths: 0 };
      d.lastDay = today;
    }
    this.leaveDepths();
    this.dailyFloors = d.run.day;
    this.sound('portal');
    this.enterArea(depthId(d.run.floor), 'start');
    return true;
  }

  /** Ends the Daily Descent in progress, keeps the best that counted, and brings the hero up to town. */
  endDaily(show = true): DailyResult | null {
    const d = this.char.daily;
    if (!d.run) return null;
    // The boons go with the run: the result is only how deep, how fast and how often the hero fell.
    const { boons: _, ...run } = d.run;
    const res: DailyResult = { ...run, level: this.char.level, difficulty: this.char.difficulty };
    d.run = undefined;
    this.boonOffer = null;
    if (res.official && dailyBetter(res, d.best)) d.best = res;
    this.lastDaily = res;
    if (show) {
      if (this.depth) this.enterArea(DEPTHS_TOWN, 'start');
      this.leaveDepths();
      this.emit({ type: 'open', panel: 'daily' });
    }
    return res;
  }

  /** Moves the player to an area. `via` decides where they appear. */
  enterArea(id: string, via: 'start' | 'exit' | 'waypoint' | 'portal', fromId?: string) {
    const prev = this.area;
    if (prev) prev.projectiles.length = 0;
    if (prev) this.leaveArena(prev);
    if (prev) prev.leftAt = this.time;
    this.boss = null;
    this.introduced.clear();
    const a = this.getArea(id);
    if (a !== prev) this.buyback = { healer: [], smith: [], fence: [] };
    this.area = a;
    if (a.leftAt !== undefined && a !== prev) this.catchUpHomeward(a, this.time - a.leftAt);
    a.leftAt = undefined;
    // Floors left behind on the way down are let go, apart from one a town portal still leads back to.
    if (a.def.depth) for (const [k, o] of this.areas) if (o.def.depth && o.def.depth < a.def.depth && this.portal?.area !== k) this.areas.delete(k);
    const run = this.char.daily.run;
    if (run && this.dailyFloors && a.def.depth) run.floor = Math.max(run.floor, a.def.depth);
    const l = a.level;
    let pos: Point = l.start;
    if (via === 'exit' && fromId) {
      const ex = l.exits.find((e) => e.to === fromId);
      if (ex) pos = this.arrivalNear(l, ex);
    } else if (via === 'waypoint' && l.waypoint) {
      pos = nearestFloor(l, { x: l.waypoint.x, y: l.waypoint.y + 1 });
    } else if (via === 'portal') {
      if (a.def.town) {
        const s = this.townPortalSpot();
        pos = nearestFloor(l, { x: s.x, y: s.y + 2 });
      }
      else if (this.portal) pos = nearestFloor(l, { x: this.portal.x + 1, y: this.portal.y });
    } else if (!a.def.town) {
      pos = this.arrivalNear(l, l.start);
    }
    const p = this.player;
    this.placeEntity(p, Math.floor(pos.x) + 0.5, Math.floor(pos.y) + 0.5, 0.3);
    p.path = [];
    p.intent = null;
    p.action = null;
    p.invuln = 1.2;
    if (a.def.town) this.endSpree(true);
    // The ember is fed at every town fire, and anywhere the cold is not loose.
    if (!a.def.cold) (this.ember = 1), (this.frost = 0);
    else this.tellOnce('cold');
    // Turrets and furnaces are left behind; anything that walks comes along.
    this.minions = this.minions.filter((mi) => !mi.dead && !mi.fixed);
    this.syncHireling();
    for (const mi of this.minions) this.placeMinion(mi);
    a.flow.update(p.x, p.y);
    this.markExplored(true);
    if (a.def.town) {
      this.restockVendors();
      this.syncTownNpcs(a);
    }
    if (a.def.quest && this.questState(a.def.quest) === 'none') this.setQuest(a.def.quest, 'active');
    // A fight with the Brass Wyrm that was walked away from starts again from the beginning.
    const wyrm = a.def.id === WYRM_AREA ? a.monsters.find((m) => m.wyrm === 'fight' && !m.illusion) : undefined;
    if (wyrm) this.setWyrm(wyrm, 'fight');
    // Out of the Underforge with no portal back down: the hero's own descent is over, and its boons with it.
    if (!a.def.depth && !run && !(this.portal && isDepthId(this.portal.area))) this.dropBoons();
    // Boons only work down there, so the stats change on the way in and out.
    else if (this.boons.length && !!prev?.def.depth !== !!a.def.depth) this.refreshStats();
    this.emit({ type: 'area', id });
    // Back in town from a Daily Descent on foot or by portal: end it here, or go back down.
    if (run && a.def.town && prev?.def.depth && via !== 'start') this.emit({ type: 'open', panel: 'daily' });
    if (a.def.depth && a.def.afflictions?.length && this.wardenAlive()) {
      this.emit({ type: 'announce', text: a.def.afflictions.map((m) => afflictionLabel(m).split(' (')[0]).join(' · '), sub: `Everything on this floor is ${a.def.afflictions.map((m) => MOD_LABEL[m]).join(', ')}`, color: '#d080ff' });
    }
  }

  private arrivalNear(l: Level, p: Point): Point {
    const dist = floodDistances(l, Math.floor(p.x), Math.floor(p.y));
    let best: Point | null = null;
    for (let y = 0; y < l.h; y++)
      for (let x = 0; x < l.w; x++) {
        const d = dist[idx(l, x, y)];
        if (d === 3) {
          best = { x, y };
          break;
        }
      }
    return best ?? nearestFloor(l, p);
  }

  townPortalSpot(): Point {
    const l = this.getArea(this.homeTown).level;
    const wp = l.waypoint!;
    return { x: wp.x + 3, y: wp.y + 1 };
  }

  restockVendors() {
    const clvl = this.char.level;
    const rng = this.rng;
    // Shops keep to the difficulty: Emberforged stock from Nightmare, Hellforged only in Hell.
    const ilvl = Math.max(1, Math.min(clvl + 2, this.mlvl(AREA_BY_ID.hellforge_heart) + 3, [35, 54, 99][this.char.difficulty] ?? 99));
    const healer: Item[] = [];
    for (const t of ['hp', 'mp'] as const) {
      const top = potionFor(t, clvl);
      const tier = Number(top.slice(2));
      for (let k = Math.max(1, tier - 1); k <= tier; k++) healer.push(makeItem(`${t}${k}`));
    }
    healer.push(makeItem('tp_scroll'));
    if (clvl >= 8) healer.push(makeItem('rejuv'));
    for (let i = 0; i < 4; i++) {
      const it = generateItem(rng, ilvl, { kinds: ['weapon'], rarity: rng.chance(0.5) ? 'magic' : 'normal', classId: 'arcanist' });
      if (['wand', 'staff'].includes(baseOf(it).cat ?? '')) healer.push(it);
    }
    const smith: Item[] = [];
    for (let i = 0; i < 18; i++) {
      const it = generateItem(rng, ilvl, {
        kinds: ['weapon', 'armor', 'helm', 'shield', 'gloves', 'boots', 'belt'],
        rarity: rng.chance(0.35) ? 'magic' : 'normal', classId: this.char.classId,
      });
      it.identified = true;
      smith.push(it);
    }
    for (const it of healer) it.identified = true;
    this.vendors = { healer, smith };
  }

  // ---------------------------------------------------------------- commands

  cmdMoveDir(dir: Point | null) {
    const p = this.player;
    if (dir && Math.hypot(dir.x, dir.y) > 0.15) {
      p.moveDir = dir;
      p.intent = null;
      p.path = [];
    } else {
      p.moveDir = null;
    }
  }

  cmdMoveTo(x: number, y: number) {
    const p = this.player;
    if (p.dead) return;
    p.intent = { kind: 'move', x, y };
    this.repath(x, y);
  }

  cmdInteract(target: Interactable) {
    if (this.player.dead) return;
    this.player.intent = { kind: 'interact', target };
    const pos = this.interactPos(target);
    if (pos) this.repath(pos.x, pos.y);
  }

  /** Why a skill did nothing in town. */
  private townSkillMsg() {
    this.msg(this.dummyHere() ? 'Skills sleep in town. Try them on the training dummy.' : 'Skills sleep in town', '#c8b890', 'town_skill');
  }

  /** Use a skill at a point or on a monster. Melee attacks walk to the target first. */
  cmdSkill(skill: string, x: number, y: number, targetId?: number) {
    if (this.player.dead) return;
    if (!this.skillsAllowedAt(x, y)) return this.townSkillMsg();
    this.player.intent = { kind: 'skill', skill, x, y, targetId };
  }

  /** Touch-friendly: aim a skill at the best nearby target automatically. */
  cmdAutoSkill(skill: string) {
    if (this.player.dead) return;
    if (!this.skillsAllowedAt(this.player.x, this.player.y)) return this.townSkillMsg();
    const def = SKILL_BY_ID[skill];
    if (!def) return;
    const p = this.player;
    const self = ['buff', 'nova', 'ring', 'vent', 'quake', 'mend'].includes(def.kind) || def.id === 'grave_golem' || def.id === 'congregation';
    if (self) return this.cmdSkill(skill, p.x, p.y);
    if (def.kind === 'summon' || def.kind === 'corpse') {
      // Raise from the corpse nearest you; explode the corpse nearest your target.
      const near = def.kind === 'corpse' ? this.autoTarget(11) ?? p : p;
      const c = this.findCorpse(near.x, near.y, def.kind === 'corpse' ? 6 : 10);
      return this.cmdSkill(skill, c?.x ?? p.x, c?.y ?? p.y);
    }
    if (def.kind === 'construct') {
      // Turrets go up a step toward the enemy, the sentinel between you and them, the furnace behind you.
      const foe = this.autoTarget(10);
      const dir = (foe ? Math.atan2(foe.y - p.y, foe.x - p.x) : p.moveDir ? Math.atan2(p.moveDir.y, p.moveDir.x) : p.facing) + (def.id === 'furnace' ? Math.PI : 0);
      const dist = def.id === 'brass_sentinel' ? 1.6 : 1.2;
      return this.cmdSkill(skill, p.x + Math.cos(dir) * dist, p.y + Math.sin(dir) * dist);
    }
    const range = def.kind === 'teleport' ? 0 : this.isMeleeSkill(def) ? 5 : def.kind === 'cone' ? 6 : 11;
    const target = range ? this.autoTarget(range) : null;
    if (target) return this.cmdSkill(skill, target.x, target.y, target.id);
    const dist = def.kind === 'teleport' || def.kind === 'leap' ? 6 : 4;
    const dir = p.moveDir ? Math.atan2(p.moveDir.y, p.moveDir.x) : p.facing;
    this.cmdSkill(skill, p.x + Math.cos(dir) * dist, p.y + Math.sin(dir) * dist);
  }

  autoTarget(range: number): Monster | null {
    const p = this.player;
    let best: Monster | null = null;
    let bestScore = Infinity;
    const focus = this.area.monsters.find((m) => m.id === this.focusId && !m.dead);
    for (const m of this.area.monsters) {
      if (m.dead || m.sub || m.calm) continue;
      const d = Math.hypot(m.x - p.x, m.y - p.y);
      if (d > range || !lineOfSight(this.area.level, p, m)) continue;
      const ang = Math.abs(angleDiff(Math.atan2(m.y - p.y, m.x - p.x), p.facing));
      const score = d + ang * 1.2 - (m === focus ? 2 : 0) - (m.id === this.quarryId ? 4 : 0);
      if (score < bestScore) (bestScore = score), (best = m);
    }
    return best;
  }

  /** How far a blow struck up close reaches. With a bow in the upper arms, a Hiveborn's claws still only reach so far. */
  get meleeReach() {
    return this.stats.isBow ? 1 : this.stats.range;
  }

  /** The four-armed can strike up close whatever they hold: the lower arms are claws. */
  get clawed() {
    return this.stats.clawMax > 0;
  }

  isMeleeSkill(def: SkillDef) {
    return (def.kind === 'attack' && (def.weapon === 'melee' || (def.weapon === 'any' && !this.stats.isBow))) || def.kind === 'leap' || def.kind === 'whirlwind';
  }

  stop() {
    const p = this.player;
    p.intent = null;
    p.path = [];
  }

  private repath(x: number, y: number) {
    const p = this.player;
    const l = this.area.level;
    // Nothing inside a sealed hall can be walked to: make for its door, and the veil does the rest.
    const veil = this.veilFor(x, y);
    if (veil) (x = veil.x), (y = veil.y);
    p.path = findPath(l, p, { x, y });
    // Already on the tile in front of the veil: the last step is up against it.
    if (veil && !p.path.length) p.path = [veil];
    p.pathT = 0.4;
    // Final step goes to the exact point when the hero fits there: a body's width into a wall, there would be no walking out.
    if (fits(l, x, y, 0.3) && p.path.length && Math.floor(x) === Math.floor(p.path[p.path.length - 1].x - 0.5) && Math.floor(y) === Math.floor(p.path[p.path.length - 1].y - 0.5)) {
      p.path[p.path.length - 1] = { x, y };
    }
  }

  // ---------------------------------------------------------------- interactables

  interactPos(t: Interactable): Point | null {
    const a = this.area;
    switch (t.kind) {
      case 'item':
        return a.ground.find((g) => g.id === t.id) ?? null;
      case 'object':
        return a.objects.find((o) => o.id === t.id) ?? null;
      case 'npc':
        return a.npcs.find((n) => n.id === t.id) ?? null;
      case 'waypoint':
        return a.level.waypoint ? { x: a.level.waypoint.x + 0.5, y: a.level.waypoint.y + 0.5 } : null;
      case 'stash':
        return a.level.spots.stash ? { x: a.level.spots.stash.x + 0.5, y: a.level.spots.stash.y + 0.5 } : null;
      case 'forge':
        return a.level.spots.forge ? { x: a.level.spots.forge.x + 0.5, y: a.level.spots.forge.y + 0.5 } : null;
      case 'wyrm': {
        const m = this.wyrm();
        return m && m.calm ? { x: m.x, y: m.y } : null;
      }
      case 'portal': {
        const pp = this.portalPos();
        return pp;
      }
      case 'exit': {
        const e = a.level.exits[t.index];
        return e ? { x: e.x + 0.5, y: e.y + 0.5 } : null;
      }
    }
  }

  portalPos(): Point | null {
    if (!this.portal) return null;
    if (this.inTown) {
      if (areaAct(this.defOf(this.portal.area)) !== this.act) return null;
      const s = this.townPortalSpot();
      return { x: s.x + 0.5, y: s.y + 0.5 };
    }
    if (this.portal.area === this.area.def.id) return { x: this.portal.x, y: this.portal.y };
    return null;
  }

  interactLabel(t: Interactable): string {
    const a = this.area;
    switch (t.kind) {
      case 'item': {
        const g = a.ground.find((x) => x.id === t.id);
        return g?.gold ? `${g.gold} Gold` : g?.item ? displayName(g.item) : '';
      }
      case 'object': {
        const o = a.objects.find((x) => x.id === t.id);
        return o ? (o.kind === 'shrine' ? SHRINE_NAMES[o.shrine!] : o.hoard ? 'Hoard' : o.trophy ? `${o.trophy}'s Hoard` : o.kind === 'chest' ? 'Chest' : o.kind === 'brazier' ? 'Unlit Brazier' : 'Barrel') : '';
      }
      case 'npc': {
        const n = a.npcs.find((x) => x.id === t.id);
        return n ? n.name : '';
      }
      case 'waypoint':
        return 'Waypoint';
      case 'stash':
        return 'Stash';
      case 'forge':
        return 'The Forge';
      case 'wyrm':
        return this.wyrm()?.wyrm === 'asleep' ? 'Something Asleep on a Hoard' : (this.wyrm()?.name ?? '');
      case 'portal':
        return this.inTown ? `Town Portal (${this.defOf(this.portal!.area).name})` : 'Town Portal';
      case 'exit': {
        const e = a.level.exits[t.index];
        return e ? (e.kind === 'down' && this.wardenAlive() ? 'Sealed Stairs' : e.label) : '';
      }
    }
  }

  /** Everything the player could interact with, nearest first, within `range`. */
  interactablesNear(x: number, y: number, range: number): { target: Interactable; d: number }[] {
    const a = this.area;
    const out: { target: Interactable; d: number }[] = [];
    const push = (target: Interactable, p: Point | null, bias = 0) => {
      if (!p) return;
      const d = Math.hypot(p.x - x, p.y - y) + bias;
      if (d <= range) out.push({ target, d });
    };
    for (const g of a.ground) push({ kind: 'item', id: g.id }, g, -0.1);
    for (const o of a.objects) if (!o.used) push({ kind: 'object', id: o.id }, o);
    for (const n of a.npcs) push({ kind: 'npc', id: n.id }, n, -0.3);
    if (a.level.waypoint) push({ kind: 'waypoint' }, this.interactPos({ kind: 'waypoint' }));
    if (a.level.spots.stash) push({ kind: 'stash' }, this.interactPos({ kind: 'stash' }));
    if (a.level.spots.forge) push({ kind: 'forge' }, this.interactPos({ kind: 'forge' }));
    if (a.def.id === WYRM_AREA) push({ kind: 'wyrm' }, this.interactPos({ kind: 'wyrm' }), -0.4);
    push({ kind: 'portal' }, this.portalPos(), -0.2);
    a.level.exits.forEach((_, i) => push({ kind: 'exit', index: i }, this.interactPos({ kind: 'exit', index: i }), 0.3));
    return out.sort((p, q) => p.d - q.d);
  }

  /** Best thing under a world-space click: monsters first, then interactables. */
  pickAt(x: number, y: number): { monster?: Monster; target?: Interactable } {
    let best: Monster | undefined;
    let bd = Infinity;
    for (const m of this.area.monsters) {
      if (m.dead || m.sub || m.calm) continue;
      // Hit-test slightly above the feet where the body is drawn.
      const d = Math.min(Math.hypot(m.x - x, m.y - y), Math.hypot(m.x - 0.35 * m.def.scale - x, m.y - 0.35 * m.def.scale - y));
      if (d < m.def.radius + 0.55 && d < bd) (bd = d), (best = m);
    }
    if (best) return { monster: best };
    const near = this.interactablesNear(x, y, 0.95);
    return near.length ? { target: near[0].target } : {};
  }

  private doInteract(t: Interactable) {
    const a = this.area;
    const p = this.player;
    switch (t.kind) {
      case 'item': {
        const g = a.ground.find((x) => x.id === t.id);
        if (g) this.pickup(g);
        break;
      }
      case 'object': {
        const o = a.objects.find((x) => x.id === t.id);
        if (o && !o.used) this.useObject(o);
        break;
      }
      case 'npc': {
        const n = a.npcs.find((x) => x.id === t.id);
        if (!n) break;
        n.facing = Math.atan2(p.y - n.y, p.x - n.x);
        if (n.kind === 'healer') {
          p.life = this.stats.maxLife;
          p.mana = this.stats.maxMana;
          p.poison.t = 0;
          this.fx({ kind: 'heal', x: p.x, y: p.y, dur: 0.8 });
        }
        if (n.kind === 'sage') this.sageRewards();
        if (n.kind === 'captain' && a.def.id === ERRAND_TOWN && this.questState('wyrm_errand') === 'active') {
          this.setQuest('wyrm_errand', 'done');
          this.msg('The captain breaks the brass seal, reads the letter twice, and laughs until she has to sit down. "Tell the old lizard yes."', '#e8c860');
          this.msg('Letter delivered. Return to the High Roost above Gloomwood.', '#e8c860');
          this.sound('quest');
        }
        this.emit({ type: 'open', panel: n.kind });
        break;
      }
      case 'waypoint':
        this.activateWaypoint();
        this.emit({ type: 'open', panel: 'waypoint' });
        break;
      case 'stash':
        this.emit({ type: 'open', panel: 'stash' });
        break;
      case 'forge':
        p.facing = -Math.PI / 2;
        this.emit({ type: 'open', panel: 'forge' });
        break;
      case 'wyrm': {
        const m = this.wyrm();
        if (!m || !m.calm) break;
        if (m.wyrm !== 'awake') {
          this.sound(m.wyrm === 'asleep' ? 'roar' : 'portal');
          this.setWyrm(m, 'awake');
        }
        if (this.questState('wyrm_met') === 'none') this.setQuest('wyrm_met', 'done');
        this.emit({ type: 'open', panel: 'wyrm' });
        break;
      }
      case 'portal':
        this.takePortal();
        break;
      case 'exit': {
        const e = a.level.exits[t.index];
        if (!e) break;
        const warden = e.kind === 'down' ? this.wardenAlive() : undefined;
        if (warden) {
          this.msg(`The stairs are sealed while ${warden.name} lives`, '#d080ff', 'sealed');
          this.sound('thud');
          break;
        }
        // A boon is still to be chosen: the stairs wait for it.
        if (e.kind === 'down' && this.depth && this.boonOffer) {
          this.emit({ type: 'open', panel: 'boon' });
          break;
        }
        this.enterArea(e.to, 'exit', a.def.id);
        break;
      }
    }
  }

  private activateWaypoint() {
    const k = this.wpKey(this.area.def.id);
    if (!this.char.waypoints.includes(k)) {
      this.char.waypoints.push(k);
      this.msg('Waypoint activated', '#9fd8ff');
      this.sound('portal');
    }
  }

  waypointList() {
    const open = (act: number) => act === 1 || (act === 2 && this.roadSouthOpen) || (act === 3 && this.roadNorthOpen);
    return WAYPOINT_AREAS.filter((id) => open(areaAct(AREA_BY_ID[id]))).map((id) => ({
      id, name: AREA_BY_ID[id].name, act: areaAct(AREA_BY_ID[id]), active: this.char.waypoints.includes(this.wpKey(id)),
    }));
  }

  /** Where the caravan will go from here: the other towns the story has opened. */
  caravanStops(): string[] {
    const stops = ['town'];
    if (this.roadSouthOpen) stops.push('tel_maresh');
    if (this.roadNorthOpen) stops.push('emberwatch_ruins');
    return stops.filter((id) => id !== this.area.def.id);
  }

  /** The caravan runs between the towns once the roads are open. With no destination it goes south, or back north. */
  travelCaravan(to?: string) {
    const dest = to ?? (this.act === 1 ? 'tel_maresh' : 'town');
    if (!this.caravanStops().includes(dest)) return;
    const k = this.wpKey(dest);
    if (!this.char.waypoints.includes(k)) this.char.waypoints.push(k);
    this.sound('portal');
    this.enterArea(dest, 'start');
    if (dest === 'tel_maresh') this.tellOnce('arrive');
    if (dest === 'emberwatch_ruins') this.tellOnce('north');
  }

  useWaypoint(id: string): boolean {
    if (!this.char.waypoints.includes(this.wpKey(id))) return false;
    this.sound('portal');
    if (id !== this.area.def.id) this.enterArea(id, 'waypoint');
    return true;
  }

  castTownPortal(): boolean {
    if (this.player.dead) return false;
    if (this.inTown) {
      this.msg('You are already in town', undefined, 'tp');
      return false;
    }
    if (this.char.tpCharges <= 0) {
      this.msg('No Town Portal scrolls', '#ff8a6a', 'tp');
      return false;
    }
    this.char.tpCharges--;
    const p = this.player;
    const spot = nearestFloor(this.area.level, { x: p.x + Math.cos(p.facing) * 1.5, y: p.y + Math.sin(p.facing) * 1.5 });
    this.portal = { area: this.area.def.id, x: spot.x + 0.5, y: spot.y + 0.5 };
    this.fx({ kind: 'portal_open', x: this.portal.x, y: this.portal.y, dur: 0.8 });
    this.sound('portal');
    // The portal stands open until the hero chooses to step through it.
    return true;
  }

  private takePortal() {
    if (!this.portal) return;
    this.sound('portal');
    if (this.inTown) {
      const dest = this.portal.area;
      this.enterArea(dest, 'portal');
      this.portal = null;
    } else {
      this.enterArea(this.homeTown, 'portal');
    }
  }

  // ---------------------------------------------------------------- items

  pickup(g: GroundItem) {
    const a = this.area;
    if (g.gold) {
      this.char.gold += g.gold;
      if (!this.inTown) chronicleOf(this.char).gold += g.gold;
      this.sound('gold');
      a.ground.splice(a.ground.indexOf(g), 1);
      return;
    }
    const it = g.item!;
    const b = baseOf(it);
    if (b.id === 'tp_scroll' && this.char.tpCharges < 20) {
      this.char.tpCharges++;
      this.sound('item');
      a.ground.splice(a.ground.indexOf(g), 1);
      return;
    }
    if (b.kind === 'potion') {
      if (!addPotion(this.char, b.id)) return this.rejectPickup(g, 'No room for that potion', 'potfull');
      this.sound('potion');
      a.ground.splice(a.ground.indexOf(g), 1);
      return;
    }
    if (!addToInventory(this.char, it)) return this.rejectPickup(g, 'Inventory is full', 'invfull');
    this.sound('item');
    a.ground.splice(a.ground.indexOf(g), 1);
    this.noteFound(it);
    this.checkCharms();
  }

  /** A unique or set piece the hero now holds and knows: the Collection hears of it (it keeps each only once). */
  private noteFound(it: Item) {
    if (!it.identified || !it.uniqueId || (it.rarity !== 'unique' && it.rarity !== 'set')) return;
    this.emit({ type: 'found', rarity: it.rarity, id: it.uniqueId });
  }

  /** Replays the landing bounce with a thud. Clicks during a bounce don't restart it, so spam-clicking can't stutter. */
  private rejectPickup(g: GroundItem, text: string, throttleKey: string) {
    this.msg(text, '#ff8a6a', throttleKey);
    if (g.t < LOOT_BOUNCE) return;
    g.t = 0;
    this.sound('thud');
  }

  dropToGround(item: Item, x: number, y: number, scatter = true) {
    const l = this.area.level;
    let px = x;
    let py = y;
    if (scatter) {
      for (let i = 0; i < 8; i++) {
        const tx = x + this.rng.range(-1.3, 1.3);
        const ty = y + this.rng.range(-1.3, 1.3);
        if (isWalkable(l, tx, ty)) {
          px = tx;
          py = ty;
          break;
        }
      }
    }
    this.area.ground.push({ id: this.id(), x: px, y: py, item, t: 0 });
  }

  /** Magic find and gold find the Underforge adds: more the deeper the floor, and more again with the Fortune boon. */
  private fortune(): number {
    return depthFortune(this.depth) + 40 * this.boon('fortune');
  }

  private spawnDrops(x: number, y: number, mlvl: number, tier: DropTier) {
    // A hero who has outgrown an area still finds gear worth wearing: drops are made a few levels below the hero,
    // up to six above the area. The Underforge keeps its own depth-driven levels.
    if (!this.depth) mlvl = Math.max(mlvl, Math.min(mlvl + DROP_LEVEL_REACH, this.char.level - DROP_LEVEL_LAG));
    const lucky = this.player.buffs.shrine_fortune ? 1 : 0;
    // The deeper the floor, the more the dead give up.
    const deep = this.fortune();
    const drops = rollDrops(this.rng, mlvl, tier, { mf: this.stats.mf + 75 * lucky + deep, gf: this.stats.gf + 150 * lucky + deep, classId: this.char.classId });
    for (const d of drops) {
      if (d.kind === 'gold') {
        let gx = x;
        let gy = y;
        const tx = x + this.rng.range(-1, 1);
        const ty = y + this.rng.range(-1, 1);
        if (isWalkable(this.area.level, tx, ty)) (gx = tx), (gy = ty);
        this.area.ground.push({ id: this.id(), x: gx, y: gy, gold: d.amount, t: 0 });
      } else {
        this.dropToGround(d.item, x, y);
        if (d.item.rarity === 'unique' || d.item.rarity === 'set') this.sound('unique');
        else if (d.item.rarity === 'rare') this.sound('rare');
      }
    }
  }

  dropFromInventory(uid: number) {
    const it = removeFromGrid(this.char.inventory, uid);
    if (it) this.dropToGround(it, this.player.x, this.player.y);
    this.checkCharms();
  }

  equip(uid: number, slot?: Slot): string | null {
    const item = this.char.inventory.find((e) => e.item.uid === uid)?.item;
    const err = equipFromInventory(this.char, uid, slot);
    if (err) this.msg(err, '#ff8a6a');
    else this.sound(item ? equipSound(item) : 'item');
    this.refreshStats();
    return err;
  }

  unequip(slot: Slot): string | null {
    const item = this.char.equipment[slot];
    const err = unequip(this.char, slot);
    if (err) this.msg(err, '#ff8a6a');
    else if (item) this.sound(equipSound(item));
    this.refreshStats();
    return err;
  }

  /** The potion this pool's key would drink now, counting healing already on its way. */
  nextPotion(pool: PotionPool): string | null {
    const p = this.player;
    const s = this.stats;
    const queued = (k: 'hp' | 'mp') => p.heal.reduce((n, h) => n + (h[k] * h.t) / 3, 0);
    const missing =
      pool === 'hp' ? s.maxLife - p.life - queued('hp')
      : pool === 'mp' ? s.maxMana - p.mana - queued('mp')
      : Math.max(1 - p.life / s.maxLife, 1 - p.mana / s.maxMana) * 100;
    return choosePotion(this.char, pool, missing);
  }

  usePotion(pool: PotionPool): boolean {
    if (this.player.dead) return false;
    const id = this.nextPotion(pool);
    if (!id) {
      this.msg(`No ${pool === 'hp' ? 'health' : pool === 'mp' ? 'mana' : 'rejuvenation'} potions left`, '#c8b890', `potion_${pool}`);
      return false;
    }
    takePotion(this.char, id);
    this.drink(id);
    return true;
  }

  private drink(baseId: string) {
    const b = baseOf(baseId);
    const pot = b.potion!;
    const p = this.player;
    this.drankInHall = true;
    if (pot.type === 'rejuv') {
      p.life = Math.min(this.stats.maxLife, p.life + (this.stats.maxLife * pot.amount) / 100);
      p.mana = Math.min(this.stats.maxMana, p.mana + (this.stats.maxMana * pot.amount) / 100);
    } else {
      p.heal.push({ hp: pot.type === 'hp' ? pot.amount : 0, mp: pot.type === 'mp' ? pot.amount : 0, t: 3 });
    }
    this.fx({ kind: 'heal', x: p.x, y: p.y, dur: 0.6, color: pot.type === 'mp' ? '#4f7dff' : '#ff4040' });
    this.sound('potion');
  }

  /** Use an inventory item: drink potions, read scrolls. Gems are socketed with socketGem. */
  useItem(uid: number): boolean {
    const e = this.char.inventory.find((x) => x.item.uid === uid);
    if (!e) return false;
    const b = baseOf(e.item);
    if (b.kind === 'potion') {
      removeFromGrid(this.char.inventory, uid);
      this.drink(b.id);
      return true;
    }
    if (b.kind === 'scroll') {
      if (this.char.tpCharges >= 20) return false;
      removeFromGrid(this.char.inventory, uid);
      this.char.tpCharges++;
      return true;
    }
    return false;
  }

  /** Finds an item the hero can reach. `where` is 'stash' for the shared stash too, with `shared` set. */
  findItem(uid: number): { item: Item; where: 'inventory' | 'stash' | 'equipment'; slot?: Slot; shared?: boolean } | null {
    const inv = this.char.inventory.find((e) => e.item.uid === uid);
    if (inv) return { item: inv.item, where: 'inventory' };
    const st = this.char.stash.find((e) => e.item.uid === uid);
    if (st) return { item: st.item, where: 'stash' };
    for (const [slot, it] of Object.entries(this.char.equipment)) if (it?.uid === uid) return { item: it, where: 'equipment', slot: slot as Slot };
    const sh = this.shared.items.find((e) => e.item.uid === uid);
    if (sh) return { item: sh.item, where: 'stash', shared: true };
    return null;
  }

  socketTargets(): Item[] {
    const out: Item[] = [];
    for (const it of Object.values(this.char.equipment)) if (it && it.sockets > it.gems.length) out.push(it);
    for (const e of this.char.inventory) if (e.item.sockets > e.item.gems.length) out.push(e.item);
    return out;
  }

  socketGem(gemUid: number, targetUid: number): boolean {
    const gemEntry = this.char.inventory.find((e) => e.item.uid === gemUid);
    const target = this.findItem(targetUid);
    if (!gemEntry || !target || baseOf(gemEntry.item).kind !== 'gem') return false;
    if (target.item.sockets <= target.item.gems.length) return false;
    removeFromGrid(this.char.inventory, gemUid);
    target.item.gems.push(gemEntry.item.base);
    this.sound('item');
    this.refreshStats();
    return true;
  }

  /** Moves an inventory item into the hero's own stash, or the shared one. */
  toStash(uid: number, shared = false): boolean {
    const it = this.char.inventory.find((e) => e.item.uid === uid)?.item;
    if (!it) return false;
    const grid = shared ? this.shared.items : this.char.stash;
    // Heroes brought over from another device number their items on their own, so two can share an id.
    const clash = shared && grid.some((e) => e.item.uid === uid);
    if (clash) it.uid = nextUid();
    if (!addToGrid(grid, STASH_COLS, STASH_ROWS, it)) {
      if (clash) it.uid = uid;
      this.msg(shared ? 'Shared stash is full' : 'Stash is full', '#ff8a6a');
      return false;
    }
    removeFromGrid(this.char.inventory, it.uid);
    this.checkCharms();
    return true;
  }

  /** Takes an item out of whichever stash holds it. */
  fromStash(uid: number): boolean {
    const shared = !this.char.stash.some((e) => e.item.uid === uid);
    const grid = shared ? this.shared.items : this.char.stash;
    const it = grid.find((e) => e.item.uid === uid)?.item;
    if (!it) return false;
    if (baseOf(it).kind === 'potion') {
      if (!addPotion(this.char, it.base)) {
        this.msg('No room for that potion', '#ff8a6a');
        return false;
      }
      removeFromGrid(grid, uid);
      return true;
    }
    const mine = [...this.char.inventory.map((e) => e.item), ...Object.values(this.char.equipment)];
    const clash = shared && mine.some((o) => o?.uid === uid);
    removeFromGrid(grid, uid);
    if (clash) it.uid = nextUid();
    if (!addToGrid(this.char.inventory, INV_COLS, INV_ROWS, it)) {
      it.uid = uid;
      addToGrid(grid, STASH_COLS, STASH_ROWS, it);
      this.msg('Inventory is full', '#ff8a6a');
      return false;
    }
    this.checkCharms();
    return true;
  }

  depositGold(amount = this.char.gold, shared = false) {
    const n = Math.min(amount, this.char.gold);
    this.char.gold -= n;
    if (shared) this.shared.gold += n;
    else this.char.stashGold += n;
  }

  withdrawGold(amount?: number, shared = false) {
    const have = shared ? this.shared.gold : this.char.stashGold;
    const n = Math.min(amount ?? have, have);
    if (shared) this.shared.gold -= n;
    else this.char.stashGold -= n;
    this.char.gold += n;
  }

  buy(vendor: 'healer' | 'smith', uid: number): string | null {
    const list = this.vendors[vendor];
    const i = list.findIndex((x) => x.uid === uid);
    if (i < 0) return 'Sold out';
    const it = list[i];
    const price = buyPrice(it);
    if (this.char.gold < price) return 'Not enough gold';
    const b = baseOf(it);
    // Consumables are restocked forever; equipment is one of a kind.
    const copy = b.kind === 'potion' || b.kind === 'scroll' ? makeItem(it.base) : it;
    if (b.kind === 'scroll' && this.char.tpCharges < 20) this.char.tpCharges++;
    else if (b.kind === 'potion') {
      if (!addPotion(this.char, b.id)) return 'No room for that potion';
    } else if (!addToInventory(this.char, copy)) return 'Inventory is full';
    if (copy === it) list.splice(i, 1);
    this.char.gold -= price;
    this.sound('gold');
    this.checkCharms();
    return null;
  }

  /** Sells an item from the pack to a shop, which keeps it a while for buying back at the same price. */
  sell(uid: number, shop: ShopId = 'smith'): string | null {
    const it = removeFromGrid(this.char.inventory, uid);
    if (!it) return 'Item not found';
    const price = sellPrice(it);
    this.char.gold += price;
    const list = this.buyback[shop];
    list.unshift({ item: it, price });
    list.length = Math.min(list.length, BUYBACK_SIZE);
    this.sound('gold');
    this.checkCharms();
    return null;
  }

  /** Buys back an item sold to this shop since the hero came to town, for what it fetched. */
  buyBack(shop: ShopId, uid: number): string | null {
    const list = this.buyback[shop];
    const i = list.findIndex((e) => e.item.uid === uid);
    if (i < 0) return 'Sold out';
    const { item, price } = list[i];
    if (this.char.gold < price) return 'Not enough gold';
    if (!addToInventory(this.char, item)) return 'Inventory is full';
    list.splice(i, 1);
    this.char.gold -= price;
    this.sound('gold');
    this.checkCharms();
    return null;
  }

  /** The plain items in the pack that could be sold in one go (as the forge would salvage them), and what they fetch. */
  junkForSale(): { count: number; gold: number } {
    const junk = this.char.inventory.filter((e) => isJunk(e.item));
    return { count: junk.length, gold: junk.reduce((n, e) => n + sellPrice(e.item), 0) };
  }

  /** Sells every plain item in the pack: never magic or better, never one worked at the forge or holding a gem. */
  sellJunk(): { count: number; gold: number } {
    const out = this.junkForSale();
    for (const e of this.char.inventory.filter((x) => isJunk(x.item))) {
      const it = removeFromGrid(this.char.inventory, e.item.uid)!;
      this.char.gold += sellPrice(it);
    }
    if (out.count) this.sound('gold');
    return out;
  }

  /** The magic items in the pack that could go in one go: none an upgrade, worked at the forge, socketed, or a charm. */
  spareMagic(): Item[] {
    return spareMagic(this.char, this.buffTotals());
  }

  /** What selling every spare magic item would fetch. */
  magicForSale(): { count: number; gold: number } {
    const items = this.spareMagic();
    return { count: items.length, gold: items.reduce((n, it) => n + sellPrice(it), 0) };
  }

  /** Sells every spare magic item in the pack. Like Sell junk, they don't wait in the shop's buyback. */
  sellMagic(): { count: number; gold: number } {
    const out = this.magicForSale();
    for (const it of this.spareMagic()) {
      removeFromGrid(this.char.inventory, it.uid);
      this.char.gold += sellPrice(it);
    }
    if (out.count) this.sound('gold');
    return out;
  }

  /** Salvages every spare magic item in the pack at the forge. */
  salvageMagic(): ForgeResult {
    return this.forge({ type: 'salvageMagic', uids: this.spareMagic().map((it) => it.uid) });
  }

  gambleBuy(kind: ItemKind): Item | string {
    const price = gamblePrice(kind, this.char.level);
    if (this.char.gold < price) return 'Not enough gold';
    const it = gamble(this.rng, kind, this.char.level, this.char.classId);
    it.identified = true;
    if (!addToInventory(this.char, it)) return 'Inventory is full';
    this.char.gold -= price;
    this.noteFound(it);
    this.sound(it.rarity === 'unique' || it.rarity === 'set' ? 'unique' : 'gold');
    return it;
  }

  /** Does one job at the Forge (see forge.ts) and plays what it sounds and looks like. */
  forge(action: ForgeAction): ForgeResult {
    const r = forgeApply(this.char, this.forgeRng, action);
    if (!r.ok) return r;
    this.refreshStats();
    this.sound(r.outcome === 'shatter' ? 'shatter' : r.outcome === 'crack' ? 'crack' : r.type === 'quench' ? 'quench' : r.type === 'salvage' || r.type === 'salvageJunk' || r.type === 'salvageMagic' ? 'thud' : 'anvil');
    if (r.tone === 'great') this.sound(r.item && (r.item.rarity === 'unique' || r.item.rarity === 'set') && r.type === 'smelt' ? 'unique' : 'rare');
    const at = this.interactPos({ kind: 'forge' });
    // Panels pause the world, so effects wait for it to resume: one burst is enough, however many jobs were done.
    if (at && this.inTown && !this.area.fx.some((f) => f.t === 0 && f.x === at.x && f.y === at.y + 0.6)) {
      this.fx({ kind: r.type === 'quench' ? 'dust' : 'spark', x: at.x, y: at.y + 0.6, dur: 0.5, color: r.tone === 'bad' ? '#ff5030' : '#ffd070' });
      if (r.tone === 'great') this.fx({ kind: 'cinders', x: at.x, y: at.y + 0.6, dur: 0.9 });
    }
    if (r.rankUp) {
      this.msg(`Forge mastery: ${r.rankUp.name}${r.rankUp.unlock ? ` (${r.rankUp.unlock} unlocked)` : ''}`, '#e8c860');
      this.sound('quest');
    }
    if (r.type === 'heat' && r.outcome === 'success' && r.item && forgeLevel(r.item) >= MAX_FORGE_LEVEL) this.earnDeed('forge_10');
    return r;
  }

  identifyAll(): number {
    let n = 0;
    const all = [...this.char.inventory.map((e) => e.item), ...this.char.stash.map((e) => e.item), ...this.shared.items.map((e) => e.item), ...Object.values(this.char.equipment)];
    for (const it of all) if (it && !it.identified) (it.identified = true), n++, this.noteFound(it);
    if (n) {
      this.sound('item');
      this.refreshStats();
    }
    return n;
  }

  private sageRewards() {
    const c = this.char;
    if (this.questState('hollow') === 'done') {
      c.skillPoints++;
      this.setQuest('hollow', 'rewarded');
      this.msg(`Quest complete: ${QUEST_BY_ID.hollow.name} (+1 Skill Point)`, '#e8c860');
      this.sound('quest');
    }
    if (this.questState('bishop') === 'done') {
      c.statPoints += 5;
      this.setQuest('bishop', 'rewarded');
      this.msg(`Quest complete: ${QUEST_BY_ID.bishop.name} (+5 Stat Points)`, '#e8c860');
      this.sound('quest');
    }
    if (this.questState('forge') === 'done') this.setQuest('forge', 'rewarded');
    // Each town's sage pays out that act's quests, by what the reward says.
    for (const q of QUESTS) {
      if ((q.act ?? 1) !== this.act || this.act === 1 || this.questState(q.id) !== 'done') continue;
      if (q.reward.includes('Skill Point')) c.skillPoints++;
      if (q.reward.includes('Stat Points')) c.statPoints += 5;
      this.setQuest(q.id, 'rewarded');
      this.msg(`Quest complete: ${q.name} (${q.reward})`, '#e8c860');
      this.sound('quest');
      if (q.id === 'hollow_sun') this.tellOnce('ember_dims');
    }
  }

  // ---------------------------------------------------------------- main loop

  step(dt: number) {
    dt = Math.min(dt, 0.05);
    this.checkCharms();
    // A boss's fall plays out slowly: the slow motion counts real time, everything else world time.
    if (this.slowT > 0) {
      this.slowT -= dt;
      dt *= BOSS_SLOW;
    }
    this.time += dt;
    this.char.playTime += dt;
    if (this.char.daily.run) this.char.daily.run.time += dt;
    const a = this.area;
    for (const f of a.fx) f.t += dt;
    a.fx = a.fx.filter((f) => f.t < f.dur);
    for (const g of a.ground) g.t += dt;
    for (const o of a.orbs) o.t += dt;
    if (a.orbs.length) a.orbs = a.orbs.filter((o) => o.t < ORB_LIFE);
    this.focusT -= dt;
    this.deadFor = this.player.dead ? this.deadFor + dt : 0;
    if (this.player.dead) this.player.deadT += dt;
    this.runTimers(dt);
    this.updateEchoes();
    this.updatePlayer(dt);
    this.updateArena();
    this.updateHunt(dt);
    a.flow.update(this.player.x, this.player.y);
    this.updateMonsters(dt);
    this.updateMinions(dt);
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    this.updateRings(dt);
    this.updateStorm(dt);
    this.updateWarmth(dt);
    this.updateBoss();
    this.exploreT -= dt;
    if (this.exploreT <= 0) {
      this.exploreT = 0.2;
      this.markExplored(false);
    }
  }

  /** Quarry picks its mark a few times a second; Drawn Shot gathers power. */
  private updateHunt(dt: number) {
    const h = this.hunt;
    const p = this.player;
    if (h.drawn && p.drawn > 0) {
      p.drawn -= dt;
      if (p.drawn <= 0) this.fx({ kind: 'nova', x: p.x, y: p.y, dur: 0.4, r: 0.9, color: '#c8a8ff' });
    }
    if (!h.quarry) {
      this.quarryId = -1;
      return;
    }
    if ((this.quarryT -= dt) > 0) return;
    this.quarryT = 0.25;
    let best: Monster | undefined;
    for (const m of this.monstersNear(p.x, p.y, h.quarry.range!)) {
      if (m.rarity === 'normal' || m.rarity === 'minion' || m.illusion) continue;
      if (!best || m.maxLife > best.maxLife) best = m;
    }
    this.quarryId = best ? best.id : -1;
  }

  private markExplored(force: boolean) {
    const a = this.area;
    const l = a.level;
    const r = Math.ceil(this.sight + 2);
    const px = Math.floor(this.player.x);
    const py = Math.floor(this.player.y);
    if (!force && a.def.town) return;
    let found = false;
    for (let y = py - r; y <= py + r; y++)
      for (let x = px - r; x <= px + r; x++) {
        if (x < 0 || y < 0 || x >= l.w || y >= l.h) continue;
        const i = y * l.w + x;
        if (a.explored[i] || (x - px) ** 2 + (y - py) ** 2 > r * r) continue;
        a.explored[i] = 1;
        found = true;
      }
    if (a.def.town) a.explored.fill(1);
    if (found) a.exploredRev++;
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    const st = this.stats;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.hurt > 0) p.hurt -= dt;
    if (this.dodgeCd > 0) this.dodgeCd -= dt;
    if (p.dead) return;
    if (this.streak.n > 0 && (this.streak.t -= dt) <= 0) this.endSpree(false);
    if (p.buffs.shrine_storm) this.stormShrine(dt);

    // Regeneration, potions, buffs, damage over time.
    p.mana = Math.min(st.maxMana, p.mana + st.manaRegen * dt);
    this.regenAcc += dt;
    if (this.regenAcc >= 1) {
      this.regenAcc -= 1;
      p.life = Math.min(st.maxLife, p.life + st.lifeRegen);
    }
    for (const h of p.heal) {
      const k = Math.min(dt, h.t) / 3;
      p.life = Math.min(st.maxLife, p.life + h.hp * k);
      p.mana = Math.min(st.maxMana, p.mana + h.mp * k);
      h.t -= dt;
    }
    p.heal = p.heal.filter((h) => h.t > 0);
    if (p.poison.t > 0) {
      p.poison.t -= dt;
      p.life -= p.poison.dps * dt;
      this.poisonTaken += p.poison.dps * dt;
      if (p.life <= 0) {
        this.recordHit('Poison', [], this.poisonTaken, 'poison');
        return this.die();
      }
    }
    if (p.chill > 0) p.chill -= dt;
    let buffChanged = false;
    for (const [k, b] of Object.entries(p.buffs)) {
      b.t -= dt;
      if (b.t <= 0) {
        delete p.buffs[k];
        buffChanged = true;
        if (k === 'shrine_experience') p.xpBonus = 0;
        // White Heat leaves the smith at the top of the gauge with nothing holding it back.
        if (k === 'white_heat') this.boilOver();
      }
    }
    if (p.frenzy.stacks > 0) {
      p.frenzy.t -= dt;
      if (p.frenzy.t <= 0) {
        p.frenzy.stacks = 0;
        buffChanged = true;
      }
    }
    if (buffChanged) this.refreshStats();
    if (this.char.classId === 'forgewright') this.updateHeat(dt);

    if (p.action) {
      this.updateAction(dt);
      return;
    }

    const speed = st.moveSpeed * (p.chill > 0 ? 0.6 : 1) * (this.inQuicksand(p) ? 0.6 : 1) * (this.frost > 0.5 ? 0.78 : 1);
    p.moving = false;
    if (p.moveDir) {
      const len = Math.hypot(p.moveDir.x, p.moveDir.y);
      const k = Math.min(1, len);
      this.moveEntity(p, (p.moveDir.x / len) * speed * k * dt, (p.moveDir.y / len) * speed * k * dt, 0.3);
      p.facing = Math.atan2(p.moveDir.y, p.moveDir.x);
      p.moving = true;
    } else if (p.intent) {
      this.processIntent(dt, speed);
    }
    if (p.moving) {
      // A foot lands each time the legs' swing (sin(walk * 3.2) in drawHumanoid) passes zero.
      const before = Math.floor((p.walk * STEP_SWING) / Math.PI);
      p.walk += dt * speed;
      if (!p.dead && Math.floor((p.walk * STEP_SWING) / Math.PI) !== before) this.sound('step');
    }
    this.collectOrbs();
    this.autoPickup();
    this.checkExits();
  }

  private autoPickup() {
    const p = this.player;
    const a = this.area;
    for (const g of a.ground.slice()) {
      const d = Math.hypot(g.x - p.x, g.y - p.y);
      // Gold is gathered from a stride away, so it never needs a detour; anything else only underfoot.
      if (d > GOLD_REACH || (!g.gold && d > 0.7)) continue;
      if (g.gold) this.pickup(g);
      else if (g.item) {
        const b = baseOf(g.item);
        if (b.kind === 'potion' || b.kind === 'scroll') {
          // Only auto-grab consumables that fit somewhere without filling the bag.
          if ((b.kind === 'scroll' && this.char.tpCharges < 20) || (b.kind === 'potion' && addPotion(this.char, b.id))) {
            if (b.kind === 'scroll') this.char.tpCharges++;
            this.sound('potion');
            a.ground.splice(a.ground.indexOf(g), 1);
          }
        }
      }
    }
    if (a.level.waypoint && Math.hypot(a.level.waypoint.x + 0.5 - p.x, a.level.waypoint.y + 0.5 - p.y) < 1.4) this.activateWaypoint();
    // The ember lights any brazier the hero brushes past.
    if (a.def.cold) for (const o of a.objects) if (o.kind === 'brazier' && !o.used && Math.hypot(o.x - p.x, o.y - p.y) < 1.1) this.lightBrazier(o);
  }

  private checkExits() {
    const p = this.player;
    if (p.invuln > 0.6) return;
    const a = this.area;
    if (!p.moving) return;
    for (const e of a.level.exits) {
      // Stairs need a deliberate click/tap; edge paths trigger when walking into them.
      if (e.kind !== 'path') continue;
      const dx = e.x + 0.5 - p.x;
      const dy = e.y + 0.5 - p.y;
      if (Math.hypot(dx, dy) < 0.75 && Math.cos(Math.atan2(dy, dx) - p.facing) > 0) {
        this.enterArea(e.to, 'exit', a.def.id);
        return;
      }
    }

  }

  private followPath(dt: number, speed: number, goal: Point): boolean {
    const p = this.player;
    p.pathT -= dt;
    if (p.pathT <= 0 && !p.path.length) this.repath(goal.x, goal.y);
    const next = p.path[0];
    if (!next) return false;
    const dx = next.x - p.x;
    const dy = next.y - p.y;
    const d = Math.hypot(dx, dy);
    const stepLen = speed * dt;
    if (d <= stepLen) {
      this.placeEntity(p, next.x, next.y, 0.3);
      p.path.shift();
    } else {
      this.moveEntity(p, (dx / d) * stepLen, (dy / d) * stepLen, 0.3);
    }
    if (d > 0.01) p.facing = Math.atan2(dy, dx);
    p.moving = true;
    return true;
  }

  private processIntent(dt: number, speed: number) {
    const p = this.player;
    const it = p.intent!;
    if (it.kind === 'move') {
      if (!this.followPath(dt, speed, it)) p.intent = null;
      return;
    }
    if (it.kind === 'interact') {
      const pos = this.interactPos(it.target);
      if (!pos) return void (p.intent = null);
      const reach = it.target.kind === 'npc' ? 1.6 : it.target.kind === 'exit' ? 0.7 : it.target.kind === 'forge' ? 1.3 : it.target.kind === 'wyrm' ? 3.4 : 1.1;
      if (Math.hypot(pos.x - p.x, pos.y - p.y) <= reach) {
        p.intent = null;
        p.path = [];
        this.doInteract(it.target);
        return;
      }
      // The forge is solid: walk to the tile in front of it.
      const dest = it.target.kind === 'forge' ? { x: pos.x, y: pos.y + 1 } : pos;
      if (!this.followPath(dt, speed, dest)) {
        if (p.pathT <= 0) this.repath(dest.x, dest.y);
        if (!p.path.length) p.intent = null;
      }
      return;
    }
    // Skill intent.
    const def = SKILL_BY_ID[it.skill];
    const target = it.targetId !== undefined ? this.area.monsters.find((m) => m.id === it.targetId && !m.dead) : undefined;
    if (it.targetId !== undefined && !target) return void (p.intent = null);
    const tx = target ? target.x : it.x;
    const ty = target ? target.y : it.y;
    if (target) this.setFocus(target);
    const melee = this.isMeleeSkill(def) && def.kind === 'attack';
    if (melee && target) {
      const reach = 0.3 + target.def.radius + this.meleeReach;
      if (Math.hypot(tx - p.x, ty - p.y) > reach) {
        p.pathT -= dt;
        if (p.pathT <= 0 || !p.path.length) this.repath(tx, ty);
        if (!this.followPath(dt, speed, { x: tx, y: ty })) p.intent = null;
        return;
      }
    }
    // Ranged skills need line of sight to their target, and short-ranged ones need to get close.
    // A cone is swung from well inside its own reach, or a short one would be swung at nothing.
    const coneReach = def.kind === 'cone' ? def.params(Math.max(1, skillLevel(this.char, def.id))).range! : 0;
    const castRange = def.kind === 'shards' ? 6.5 : def.kind === 'curse' ? 10 : def.kind === 'anvil' ? 9 : def.kind === 'cone' ? Math.min(3.2, coneReach * 0.8) : Infinity;
    if (target && !melee && def.kind !== 'teleport' && (!lineOfSight(this.area.level, p, target) || Math.hypot(tx - p.x, ty - p.y) > castRange)) {
      p.pathT -= dt;
      if (p.pathT <= 0 || !p.path.length) this.repath(tx, ty);
      if (!this.followPath(dt, speed, { x: tx, y: ty })) p.intent = null;
      return;
    }
    p.intent = null;
    p.path = [];
    this.startSkill(def, tx, ty, target?.id);
  }

  setFocus(m: Monster) {
    this.focusId = m.id;
    this.focusT = 4;
  }

  /**
   * Where a Teleport toward a point would land: the furthest floor along the way, within range. Null when there is
   * none at least a tile away, since a hop inside your own tile is no Teleport.
   */
  private teleportDest(tx: number, ty: number, range: number): Point | null {
    const p = this.player;
    const l = this.area.level;
    const ang = Math.atan2(ty - p.y, tx - p.x) || p.facing;
    const d = Math.min(range, Math.hypot(tx - p.x, ty - p.y));
    for (let s = d; s >= 1; s -= 0.25) {
      const cx = p.x + Math.cos(ang) * s;
      const cy = p.y + Math.sin(ang) * s;
      if (isWalkable(l, cx, cy)) return { x: cx, y: cy };
    }
    return null;
  }

  private startSkill(def: SkillDef, tx: number, ty: number, targetId?: number) {
    const p = this.player;
    const st = this.stats;
    const lvl = skillLevel(this.char, def.id);
    if (!lvl) return;
    if (def.weapon === 'bow' && !st.isBow) return this.msg('Requires a bow', '#ff8a6a', 'bow');
    if (def.weapon === 'melee' && st.isBow && !this.clawed) return this.msg('Requires a melee weapon', '#ff8a6a', 'melee');
    if (def.id === 'raise_skeleton' || def.kind === 'corpse') {
      if (!this.findCorpse(tx, ty, 2.5) && !this.findCorpse(p.x, p.y, 10)) return this.msg('No corpse nearby', '#c8b890', 'corpse');
    }
    if (def.kind === 'vent' && p.heat < HEAT_VENT) return this.msg('Not enough Heat', '#ff9a5a', 'heat');
    if (def.kind === 'teleport' && !this.teleportDest(tx, ty, def.params(lvl).range!)) return this.msg('Nowhere to land', '#c8b890', 'teleport');
    // A Clarity Shrine pays for everything while it lasts.
    const cost = p.buffs.shrine_clarity ? 0 : def.mana(lvl);
    if (p.mana < cost) {
      this.msg('Not enough mana', '#7f9fff', 'mana');
      this.sound('nomana');
      return;
    }
    p.mana -= cost;
    p.facing = Math.atan2(ty - p.y, tx - p.x) || p.facing;
    const attackDur = 1 / (st.attackSpeed * (p.chill > 0 ? 0.7 : 1));
    const base = { skill: def.id, t: 0, done: false, x: tx, y: ty, targetId };
    if (def.kind === 'leap') {
      const pr = def.params(lvl);
      const d = Math.min(pr.range!, Math.hypot(tx - p.x, ty - p.y));
      const ang = Math.atan2(ty - p.y, tx - p.x);
      let land = { x: p.x, y: p.y };
      for (let s = d; s > 0.5; s -= 0.25) {
        const cx = p.x + Math.cos(ang) * s;
        const cy = p.y + Math.sin(ang) * s;
        if (isWalkable(this.area.level, cx, cy) && lineOfSight(this.area.level, p, { x: cx, y: cy })) {
          land = { x: cx, y: cy };
          break;
        }
      }
      p.action = { ...base, kind: 'leap', dur: 0.55, hitAt: 0.55, x: land.x, y: land.y, fromX: p.x, fromY: p.y };
      this.sound('swing');
      return;
    }
    if (def.kind === 'whirlwind') {
      const pr = def.params(lvl);
      const ang = Math.atan2(ty - p.y, tx - p.x);
      const d = Math.max(2, Math.min(pr.range!, Math.hypot(tx - p.x, ty - p.y)));
      p.action = { ...base, kind: 'whirl', dur: d / 7, hitAt: 0, x: p.x + Math.cos(ang) * d, y: p.y + Math.sin(ang) * d, tick: 0 };
      if (this.powers.has('maelstrom')) this.maelstrom();
      return;
    }
    if (def.kind === 'attack' || def.kind === 'multishot' || def.kind === 'strafe' || def.kind === 'cone' || def.kind === 'quake' || def.kind === 'beam') {
      // A plain attack with a bow in hand shoots, unless a Hiveborn's target is close enough to claw.
      const near = targetId !== undefined ? this.area.monsters.find((m) => m.id === targetId && !m.dead) : undefined;
      const claw = this.clawed && def.id === 'attack' && !!near && Math.hypot(near.x - p.x, near.y - p.y) <= 0.3 + near.def.radius + this.meleeReach;
      const bow = st.isBow && def.weapon !== 'melee' && !claw;
      if (bow) {
        // Four hands, one bow: a Hiveborn's spare arms feed the arrows.
        const shot = attackDur / st.bowSpeed;
        const dur = def.kind === 'strafe' ? shot * 2.2 : shot;
        p.action = { ...base, kind: 'shoot', dur, hitAt: def.kind === 'strafe' ? 0.15 * dur : 0.45 * dur, tick: 0 };
      } else {
        p.action = { ...base, kind: 'melee', dur: attackDur, hitAt: attackDur * 0.5 };
        this.sound('swing');
      }
      return;
    }
    const castDur = st.castTime * (def.castTime ?? 1);
    p.action = { ...base, kind: 'cast', dur: castDur, hitAt: castDur * 0.55 };
  }

  /** Where a leap comes down, everything close is struck. An echoed leap only slams the ground again. */
  private leapSlam(def: SkillDef, lvl: number, x: number, y: number) {
    const pr = def.params(lvl);
    this.fx({ kind: 'slam', x, y, dur: 0.5, r: pr.radius });
    this.emit({ type: 'shake', amount: 6 });
    this.sound('boom');
    for (const m of this.monstersNear(x, y, pr.radius! + 0.4)) this.playerWeaponHit(m, def, pr, { knock: 1.4 });
  }

  private updateAction(dt: number) {
    const p = this.player;
    const act = p.action!;
    act.t += dt;
    if (act.kind === 'dodge') {
      const step = (DODGE_DIST / DODGE_TIME) * dt;
      const moved = this.moveEntity(p, act.x * step, act.y * step, 0.3);
      p.walk += step;
      act.tick = (act.tick ?? 0) - dt;
      if (act.tick <= 0) {
        act.tick = 0.045;
        this.fx({ kind: 'dash', x: p.x, y: p.y, dur: 0.28, r: p.facing });
      }
      if (act.t >= act.dur || !moved) {
        p.action = null;
        this.collectOrbs();
        this.autoPickup();
      }
      return;
    }
    const def = SKILL_BY_ID[act.skill];
    const lvl = Math.max(1, skillLevel(this.char, act.skill));
    if (act.kind === 'leap') {
      const k = Math.min(1, act.t / act.dur);
      p.x = act.fromX! + (act.x - act.fromX!) * k;
      p.y = act.fromY! + (act.y - act.fromY!) * k;
      if (k >= 1) {
        p.action = null;
        // Only the middle of the landing spot is sure to be floor.
        this.unstick(p, 0.3);
        this.leapSlam(def, lvl, p.x, p.y);
        this.queueEcho({ ...act, x: p.x, y: p.y }, def);
      }
      return;
    }
    if (act.kind === 'whirl') {
      const pr = def.params(lvl);
      const dx = act.x - p.x;
      const dy = act.y - p.y;
      const d = Math.hypot(dx, dy);
      const sp = 7 * dt;
      p.facing += dt * 25;
      if (d > 0.1) {
        const moved = this.moveEntity(p, (dx / d) * Math.min(sp, d), (dy / d) * Math.min(sp, d), 0.3);
        if (!moved) act.t = act.dur;
      }
      act.tick = (act.tick ?? 0) - dt;
      if (act.tick! <= 0) {
        act.tick = 0.2;
        this.fx({ kind: 'whirl', x: p.x, y: p.y, dur: 0.25, r: pr.radius });
        this.sound('swing');
        for (const m of this.monstersNear(p.x, p.y, pr.radius!)) this.playerWeaponHit(m, def, pr, {});
      }
      if (act.t >= act.dur || d < 0.15) p.action = null;
      return;
    }
    if (act.kind === 'shoot' && def.kind === 'strafe') {
      act.tick = (act.tick ?? 0) - dt;
      if (act.t >= act.hitAt && act.tick! <= 0 && !act.done) {
        const pr = def.params(lvl);
        const targets = this.monstersNear(p.x, p.y, 11).filter((m) => lineOfSight(this.area.level, p, m)).slice(0, pr.count!);
        if (!targets.length) {
          this.fireArrow(def, pr, Math.atan2(act.y - p.y, act.x - p.x));
        } else {
          for (const [i, m] of targets.entries()) {
            const ang = Math.atan2(m.y - p.y, m.x - p.x);
            // Stagger the volley slightly for a rapid-fire feel.
            setTimeoutSim(this, i * 0.07, () => this.fireArrow(def, pr, ang));
          }
        }
        act.done = true;
      }
    } else if (!act.done && act.t >= act.hitAt) {
      act.done = true;
      this.resolveAction(act, def, lvl);
      this.queueEcho(act, def);
    }
    if (act.t >= act.dur) p.action = null;
  }

  /** A timer set up by an echoed skill keeps the echo's weaker hand when it goes off. */
  private timers: { t: number; fn: () => void; scale: number }[] = [];
  addTimer(t: number, fn: () => void) {
    this.timers.push({ t, fn, scale: this.echoScale });
  }
  private runTimers(dt: number) {
    if (!this.timers.length) return;
    for (const tm of this.timers) tm.t -= dt;
    const due = this.timers.filter((tm) => tm.t <= 0);
    this.timers = this.timers.filter((tm) => tm.t > 0);
    for (const tm of due) this.withScale(tm.scale, tm.fn);
  }

  // ---------------------------------------------------------------- echo shrine

  /** Skills the Echo Shrine will cast again. */
  private echoes: { at: number; area: AreaState; act: PlayerAction }[] = [];
  /** What the hero's damage is multiplied by right now: less than 1 only while an echo is going off. */
  private echoScale = 1;

  private withScale(scale: number, fn: () => void) {
    const was = this.echoScale;
    this.echoScale = scale;
    try {
      fn();
    } finally {
      this.echoScale = was;
    }
  }

  /** Under an Echo Shrine a skill goes off again a moment later, at the same target. An echo never echoes. */
  private queueEcho(act: PlayerAction, def: SkillDef) {
    if (!this.player.buffs.shrine_echo || this.echoScale !== 1 || def.id === 'attack' || NO_ECHO.has(def.kind)) return;
    this.echoes.push({ at: this.time + ECHO_DELAY, area: this.area, act: { ...act } });
  }

  private updateEchoes() {
    if (!this.echoes.length) return;
    const due = this.echoes.filter((e) => e.at <= this.time);
    if (!due.length) return;
    this.echoes = this.echoes.filter((e) => e.at > this.time);
    for (const e of due) {
      if (e.area !== this.area || this.player.dead) continue;
      const act = e.act;
      // Aim at the same monster if it still stands, wherever it has got to.
      const m = act.targetId !== undefined ? this.area.monsters.find((o) => o.id === act.targetId && !o.dead) : undefined;
      if (m) (act.x = m.x), (act.y = m.y);
      const def = SKILL_BY_ID[act.skill];
      const lvl = skillLevel(this.char, act.skill);
      if (!lvl) continue;
      const hazards = this.area.hazards.length;
      this.withScale(ECHO_DAMAGE, () => {
        if (act.kind === 'leap') this.leapSlam(def, lvl, act.x, act.y);
        else this.resolveAction(act, def, lvl);
      });
      // Meteors and anvils fall later, so they carry the echo's weakness with them.
      for (const h of this.area.hazards.slice(hazards)) {
        if (h.owner !== 'player') continue;
        h.dmg = scaleDamage(h.dmg, ECHO_DAMAGE);
        h.burnDps *= ECHO_DAMAGE;
      }
    }
  }

  private resolveAction(act: PlayerAction, def: SkillDef, lvl: number) {
    const p = this.player;
    const pr = def.params(lvl);
    const ang = Math.atan2(act.y - p.y, act.x - p.x);
    if (act.kind === 'melee' && def.kind === 'cone') {
      // Shockwave: everything in an arc in front of the hammer. Cleave: everything in the arc of the swing.
      const cleave = def.id === 'cleave';
      const wpr = this.withSynergy(def, pr);
      const reach = pr.range!;
      let landed = false;
      for (const m of this.monstersNear(p.x, p.y, reach)) {
        if (Math.abs(angleDiff(Math.atan2(m.y - p.y, m.x - p.x), ang)) > (cleave ? CLEAVE_ARC : 0.7) || !lineOfSight(this.area.level, p, m)) continue;
        landed = this.playerWeaponHit(m, def, wpr, { knock: cleave ? 0 : 1.3 }) || landed;
      }
      if (cleave) {
        this.fx({ kind: 'wave', x: p.x, y: p.y, dur: 0.3, r: reach, ang, color: '#d8e0ec' });
        this.sound('swing');
        return;
      }
      this.fx({ kind: 'wave', x: p.x, y: p.y, dur: 0.45, r: reach, ang });
      this.emit({ type: 'shake', amount: 4 });
      this.sound('boom');
      if (landed) this.gainHeat(12);
      return;
    }
    if (act.kind === 'melee' && def.kind === 'quake') {
      // Earthshaker: tremors that widen as they go. Whatever stands close is struck by every one.
      const wpr = this.withSynergy(def, pr);
      const a = this.area;
      const n = pr.count!;
      for (let i = 0; i < n; i++) {
        this.addTimer(i * 0.26, () => {
          if (this.area !== a || p.dead) return;
          const r = (pr.radius! * (i + 1)) / n;
          let landed = false;
          for (const m of this.monstersNear(p.x, p.y, r)) landed = this.playerWeaponHit(m, def, wpr, { knock: 0.5, stun: pr.stun }) || landed;
          this.fx({ kind: 'slam', x: p.x, y: p.y, dur: 0.5, r });
          this.emit({ type: 'shake', amount: 4 + i * 2 });
          this.sound('boom');
          if (landed) this.gainHeat(7);
        });
      }
      return;
    }
    if (act.kind === 'melee') {
      const target = act.targetId !== undefined ? this.area.monsters.find((m) => m.id === act.targetId && !m.dead) : undefined;
      const victims = target ? [target] : this.monstersNear(p.x + Math.cos(ang) * 0.7, p.y + Math.sin(ang) * 0.7, 0.9).slice(0, 1);
      for (const m of victims) {
        if (Math.hypot(m.x - p.x, m.y - p.y) > m.def.radius + this.meleeReach + 0.6) continue;
        if (this.playerWeaponHit(m, def, pr, { knock: def.id === 'bash' ? 1.2 : 0 })) {
          this.gainHeat(def.id === 'attack' ? 5 : 8);
          if (def.id === 'sunder' && !m.dead) m.sunder = { t: pr.duration!, pct: pr.pct! };
        }
      }
      return;
    }
    if (act.kind === 'shoot') {
      if (def.kind === 'beam') return this.fireBeam(def, pr, ang);
      if (def.kind === 'multishot') {
        const n = pr.count! + (this.powers.has('volley') ? VOLLEY_EXTRA : 0);
        const spread = Math.min(1.1, 0.12 * n);
        // The middle arrow goes first, so a drawn shot (which the first arrow carries) flies where it was aimed.
        const mid = Math.floor((n - 1) / 2);
        for (let k = 0; k < n; k++) {
          const i = k === 0 ? mid : k <= mid ? k - 1 : k;
          this.fireArrow(def, pr, ang + (n === 1 ? 0 : -spread / 2 + (spread * i) / (n - 1)));
        }
      } else {
        this.fireArrow(def, pr, ang);
      }
      this.sound('bow');
      return;
    }
    // Spells.
    const syn = synergyBonus(def, this.char.skills);
    const el = def.element ?? 'phys';
    const spellDmg = (): Damage => elemDamage(el, roll(this.rng, pr.min ?? 0, pr.max ?? 0) * syn);
    if (el === 'fire') this.feedEmber(0.07);
    switch (def.kind) {
      case 'projectile': {
        const kind = def.id === 'fire_bolt' ? 'firebolt' : def.id === 'ice_bolt' || def.id === 'ice_lance' ? 'icebolt' : def.id === 'bone_lance' ? 'bonelance'
          : def.id === 'chain_lightning' ? 'charged' : 'fireball';
        const speed = def.id === 'fireball' ? 9 : def.id === 'ice_lance' ? 13 : def.id === 'chain_lightning' ? 14 : 11;
        // Spark of the Old Mage: Fire Bolt goes out as three, each a little weaker.
        const tri = def.id === 'fire_bolt' && this.powers.has('tribolt');
        for (const off of tri ? [-TRIBOLT_SPREAD, 0, TRIBOLT_SPREAD] : [0]) {
          const dmg = spellDmg();
          // Chain Lightning: the bolt leaps on to others, each leap a little weaker.
          const chains = def.id === 'chain_lightning' ? { n: pr.chains!, dmg: scaleDamage(dmg, CHAIN_LIGHTNING_LEAP) } : undefined;
          this.spawnProjectile({
            x: p.x, y: p.y, ang: ang + off, speed, ttl: 1.3, owner: 'player', dmg: tri ? scaleDamage(dmg, TRIBOLT_DAMAGE) : dmg, kind,
            radius: 0.35, explode: pr.radius, chill: pr.chill, srcLevel: this.char.level, pierce: def.id === 'bone_lance' || def.id === 'ice_lance', chains,
          });
        }
        this.sound(el === 'cold' ? 'cold' : el === 'phys' ? 'swing' : el === 'light' ? 'light' : 'fire');
        break;
      }
      case 'shards': {
        const n = pr.count!;
        const spread = Math.min(0.9, 0.11 * n);
        for (let i = 0; i < n; i++) {
          const a2 = ang + (n === 1 ? 0 : -spread / 2 + (spread * i) / (n - 1)) + this.rng.range(-0.04, 0.04);
          this.spawnProjectile({ x: p.x, y: p.y, ang: a2, speed: 13, ttl: 0.6, owner: 'player', dmg: spellDmg(), kind: 'boneshard', radius: 0.25, srcLevel: this.char.level });
        }
        this.sound('swing');
        break;
      }
      case 'ring': {
        const n = pr.count!;
        for (let i = 0; i < n; i++) {
          this.spawnProjectile({
            x: p.x, y: p.y, ang: ang + (i / n) * TAU, speed: 10, ttl: 0.9, owner: 'player', dmg: spellDmg(), kind: 'bonelance', radius: 0.35,
            pierce: true, srcLevel: this.char.level,
          });
        }
        this.fx({ kind: 'shout', x: p.x, y: p.y, dur: 0.4, r: 2, color: '#f0e6c8' });
        this.sound('nova');
        break;
      }
      case 'curse': {
        this.fx({ kind: 'curse', x: act.x, y: act.y, dur: 0.6, r: pr.radius });
        this.sound('curse');
        for (const m of this.monstersNear(act.x, act.y, pr.radius!)) {
          m.curse = { t: pr.duration!, pct: pr.pct! };
          this.alertPack(m);
        }
        break;
      }
      case 'corpse': {
        const c = this.findCorpse(act.x, act.y, 2.5) ?? this.findCorpse(p.x, p.y, 10);
        if (!c) break;
        c.used = true;
        const amt = c.maxLife * roll(this.rng, pr.pct!, pr.pct2!) / 100;
        this.fx({ kind: 'explosion', x: c.x, y: c.y, dur: 0.5, r: pr.radius });
        this.fx({ kind: 'blood', x: c.x, y: c.y, dur: 0.6, color: '#8a1010' });
        this.emit({ type: 'shake', amount: 4 });
        this.sound('boom');
        for (const m of this.monstersNear(c.x, c.y, pr.radius!)) this.damageMonster(m, { phys: amt / 2, fire: amt / 2, cold: 0, light: 0, poison: 0 }, {});
        break;
      }
      case 'mend': {
        // Prayer of Mending: the hero and everyone at their side within reach.
        const heal = pr.pct! / 100;
        p.life = Math.min(this.stats.maxLife, p.life + this.stats.maxLife * heal);
        p.poison.t = 0;
        this.fx({ kind: 'heal', x: p.x, y: p.y, dur: 0.8, color: '#ffe890' });
        this.fx({ kind: 'shout', x: p.x, y: p.y, dur: 0.5, r: pr.radius, color: '#ffe890' });
        for (const mi of this.minions) {
          if (mi.dead || Math.hypot(mi.x - p.x, mi.y - p.y) > pr.radius!) continue;
          mi.life = Math.min(mi.maxLife, mi.life + mi.maxLife * heal);
          this.fx({ kind: 'heal', x: mi.x, y: mi.y, dur: 0.6, color: '#ffe890' });
        }
        this.sound('shrine');
        break;
      }
      case 'summon': {
        if (def.id === 'congregation') {
          // Workers come up out of the ground around the hero. A new call sends the last ones home.
          for (const o of this.minions) if (o.ally === 'worker') this.scrapConstruct(o);
          this.minions = this.minions.filter((mi) => !mi.dead);
          // Firstclaw: two more answer the call.
          const n = pr.count! + (this.powers.has('brood') ? BROOD_EXTRA : 0);
          for (let i = 0; i < n; i++) {
            const a2 = ang + ((i + 0.5) / n) * TAU;
            const s = nearestFloor(this.area.level, { x: p.x + Math.cos(a2) * 1.4, y: p.y + Math.sin(a2) * 1.4 });
            const mi = this.raiseMinion('worker', s.x + 0.5, s.y + 0.5, pr);
            mi.ttl = pr.duration;
          }
          this.sound('thud');
          break;
        }
        if (def.id === 'grave_golem') {
          for (const g of this.minions) if (g.ally === 'golem') g.dead = true;
          const at = isWalkable(this.area.level, act.x, act.y) && Math.hypot(act.x - p.x, act.y - p.y) < 8 ? { x: act.x, y: act.y } : { x: p.x + Math.cos(ang), y: p.y + Math.sin(ang) };
          this.raiseMinion('golem', at.x, at.y, pr);
        } else {
          const c = this.findCorpse(act.x, act.y, 2.5) ?? this.findCorpse(p.x, p.y, 10);
          if (!c) break;
          c.used = true;
          // Marrowcall: two rise from one corpse, and the hero commands two more.
          const legion = this.powers.has('legion');
          const cap = pr.count! + (legion ? LEGION_EXTRA : 0);
          for (let i = 0; i < (legion ? 2 : 1); i++) {
            const skels = this.minions.filter((mi) => mi.ally === 'skeleton' && !mi.dead);
            // At the cap, the oldest skeleton crumbles to make room.
            if (skels.length >= cap) skels[0].dead = true;
            const s = i ? nearestFloor(this.area.level, { x: c.x + 0.7, y: c.y }) : null;
            this.raiseMinion('skeleton', s ? s.x + 0.5 : c.x, s ? s.y + 0.5 : c.y, pr);
          }
        }
        this.minions = this.minions.filter((mi) => !mi.dead);
        this.sound('fire');
        break;
      }
      case 'construct': {
        const kind = CONSTRUCT_OF[def.id];
        const l = this.area.level;
        const ok = isWalkable(l, act.x, act.y) && Math.hypot(act.x - p.x, act.y - p.y) < 7 && lineOfSight(l, p, { x: act.x, y: act.y });
        const spot = ok ? { x: act.x, y: act.y } : nearestFloor(l, { x: p.x + Math.cos(ang) * 1.2, y: p.y + Math.sin(ang) * 1.2 });
        const at = ok ? spot : { x: spot.x + 0.5, y: spot.y + 0.5 };
        // At the cap, the oldest one is taken apart for the new one.
        const have = this.minions.filter((mi) => mi.ally === kind && !mi.dead);
        while (have.length >= (pr.count ?? 1)) this.scrapConstruct(have.shift()!);
        this.minions = this.minions.filter((mi) => !mi.dead);
        const mi = this.raiseMinion(kind, at.x, at.y, pr, synergyBonus(def, this.char.skills));
        mi.facing = ang;
        this.sound('block');
        break;
      }
      case 'anvil': {
        const wpr = this.withSynergy(def, pr);
        this.area.hazards.push({
          x: act.x, y: act.y, t: 0, delay: 0.65, dur: 0, radius: pr.radius!, dmg: this.weaponDamage(def, wpr).dmg, owner: 'player',
          burnDps: 0, srcLevel: this.char.level, fired: false, anvil: true, stun: pr.stun,
        });
        this.fx({ kind: 'anvil', x: act.x, y: act.y, dur: 0.65, r: pr.radius });
        this.sound('swing');
        break;
      }
      case 'vent': {
        // Slag Burst: everything the smith has been holding in, all at once.
        const k = Math.min(1, p.heat / HEAT_MAX);
        const r = pr.radius! + 2 * k;
        this.fx({ kind: 'explosion', x: p.x, y: p.y, dur: 0.55, r });
        this.fx({ kind: 'shout', x: p.x, y: p.y, dur: 0.45, r, color: '#ff8a30' });
        this.emit({ type: 'shake', amount: 3 + 6 * k });
        this.emit({ type: 'flash', color: '#ff7a20', a: 0.12 + 0.14 * k });
        this.sound('boom');
        for (const m of this.monstersNear(p.x, p.y, r)) {
          this.damageMonster(m, elemDamage('fire', roll(this.rng, pr.min!, pr.max!) * syn * k), { knock: { x: m.x - p.x, y: m.y - p.y, f: 0.6 } });
        }
        if (p.heat >= HEAT_SLAG) {
          this.area.hazards.push({
            x: p.x, y: p.y, t: 0, delay: 0, dur: pr.duration!, radius: r * 0.85, dmg: { ...ZERO_DAMAGE }, owner: 'player',
            burnDps: ((pr.min! + pr.max!) / 2) * syn * 0.3, srcLevel: this.char.level, fired: true, quiet: true,
          });
        }
        // Bellowsmaw: the vent lets out only half the fire.
        p.heat = this.powers.has('stoked') ? p.heat * STOKED_KEEP : 0;
        p.heatT = 0;
        p.overheat = false;
        if (p.buffs.white_heat) {
          delete p.buffs.white_heat;
          this.refreshStats();
        }
        break;
      }
      case 'bolts': {
        for (let i = 0; i < pr.count!; i++) {
          const a2 = ang + this.rng.range(-0.9, 0.9);
          this.spawnProjectile({
            x: p.x, y: p.y, ang: a2, speed: this.rng.range(4.5, 6.5), ttl: 1.6, owner: 'player', dmg: spellDmg(), kind: 'charged',
            radius: 0.3, wobble: true, srcLevel: this.char.level,
          });
        }
        this.sound('light');
        break;
      }
      case 'nova': {
        if (def.id === 'howl') {
          // Howl: the weak turn and run. Bosses, uniques and wardens hold their ground; nothing is hurt.
          this.fx({ kind: 'shout', x: p.x, y: p.y, dur: 0.6, r: pr.radius, color: '#c8b8a0' });
          this.sound('roar');
          for (const m of this.monstersNear(p.x, p.y, pr.radius!)) {
            if (m.rarity === 'boss' || m.rarity === 'unique' || m.warden || m.superId) continue;
            m.fleeT = pr.duration!;
            m.alert = true;
          }
          break;
        }
        this.fx({ kind: el === 'cold' || el === 'light' ? 'nova' : 'shout', x: p.x, y: p.y, dur: 0.45, r: pr.radius, color: el === 'cold' ? '#a8e8ff' : el === 'light' ? '#cfe3ff' : el === 'poison' ? '#8ad040' : '#f0d070' });
        this.sound(el === 'cold' ? 'nova' : el === 'light' ? 'light' : 'roar');
        for (const m of this.monstersNear(p.x, p.y, pr.radius!)) {
          const syn2 = synergyBonus(def, this.char.skills);
          const d = elemDamage(el, roll(this.rng, pr.min!, pr.max!) * syn2);
          this.damageMonster(m, d, { chill: pr.chill, stun: pr.stun, knock: el === 'phys' ? { x: m.x - p.x, y: m.y - p.y, f: 0.8 } : undefined });
        }
        break;
      }
      case 'teleport': {
        const dest = this.teleportDest(act.x, act.y, pr.range!);
        if (dest) {
          this.fx({ kind: 'teleport', x: p.x, y: p.y, dur: 0.4 });
          this.placeEntity(p, dest.x, dest.y, 0.3);
          this.fx({ kind: 'teleport', x: p.x, y: p.y, dur: 0.4 });
          this.sound('portal');
        }
        break;
      }
      case 'meteor': {
        const tgt = { x: act.x, y: act.y };
        this.area.hazards.push({
          x: tgt.x, y: tgt.y, t: 0, delay: 1.0, dur: pr.duration!, radius: pr.radius!, dmg: spellDmg(), owner: 'player',
          burnDps: ((pr.min! + pr.max!) / 2) * syn * 0.25, srcLevel: this.char.level, fired: false,
        });
        this.fx({ kind: 'meteor_mark', x: tgt.x, y: tgt.y, dur: 1.0, r: pr.radius });
        this.sound('fire');
        break;
      }
      case 'buff': {
        p.buffs[def.id] = { t: pr.duration!, p: pr };
        const col = def.id === 'frost_shell' ? '#bfefff' : def.id === 'bone_ward' ? '#e8dcc0' : def.id === 'white_heat' ? '#ffd8a0' : def.id === 'hold_the_line' ? '#c8a878' : def.id === 'blood_rage' ? '#ff3a2a' : '#ffe080';
        this.fx({ kind: def.id === 'battle_shout' || def.id === 'blood_rage' ? 'shout' : 'nova', x: p.x, y: p.y, dur: 0.6, r: 1.6, color: col });
        this.sound(def.id === 'battle_shout' || def.id === 'hold_the_line' || def.id === 'blood_rage' ? 'roar' : def.id === 'bone_ward' ? 'swing' : def.id === 'white_heat' ? 'fire' : def.id === 'hymn' || def.id === 'ward_of_faith' ? 'shrine' : 'cold');
        if (def.id === 'white_heat') {
          p.heat = HEAT_MAX;
          p.overheat = false;
        }
        this.refreshStats();
        break;
      }
    }
  }

  private fireArrow(def: SkillDef, pr: SkillParams, ang: number) {
    const p = this.player;
    const st = this.stats;
    const h = this.hunt;
    const d = this.weaponDamage(def, pr);
    let dmg = d.dmg;
    let kind = 'arrow';
    let arcane: number | undefined;
    let knock: number | undefined;
    let radius = 0.3;
    let pierce = def.id === 'power_shot';
    let explode: number | undefined;
    let cloud: Projectile['cloud'];
    if (def.id === 'arcane_arrow') {
      kind = 'arcanearrow';
      arcane = pr.pct;
      this.feedEmber(0.05);
    }
    if (def.id === 'venom_cloud') {
      kind = 'venomarrow';
      explode = 1.2;
      const syn = synergyBonus(def, this.char.skills);
      cloud = { radius: pr.radius!, dur: pr.duration!, dps: roll(this.rng, pr.min!, pr.max!) * syn };
    }
    // Drawn Shot: the power the bow has gathered goes out with the next arrow.
    if (h.drawn && p.drawn <= 0 && !explode) {
      p.drawn = h.drawn.duration!;
      dmg = scaleDamage(dmg, 1 + h.drawn.dmgPct! / 100);
      kind = 'drawnshot';
      arcane = Math.max(arcane ?? 0, h.drawn.pct!);
      knock = 1.3;
      radius = 0.45;
      pierce = true;
      this.feedEmber(0.05);
      this.fx({ kind: 'shout', x: p.x, y: p.y, dur: 0.35, r: 1.2, color: '#c8a8ff' });
      this.sound('light');
    }
    if (h.toxin) dmg = { ...dmg, poison: dmg.poison + roll(this.rng, h.toxin.min!, h.toxin.max!) };
    this.spawnProjectile({
      x: p.x, y: p.y, ang, speed: kind === 'drawnshot' ? 18 : 15, ttl: 0.8, owner: 'player', dmg, kind,
      radius, ar: st.ar * (1 + (pr.arPct ?? 0) / 100), pierce, explode, srcLevel: this.char.level,
      arcane, knock, stack: h.toxin?.count, cloud,
    });
  }

  /** Arcane Ruin: a beam that runs until it meets a wall and strikes everything along it. */
  private fireBeam(def: SkillDef, pr: SkillParams, ang: number) {
    const p = this.player;
    const l = this.area.level;
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    let len = 0.5;
    while (len < pr.range! && isWalkable(l, p.x + ux * (len + 0.25), p.y + uy * (len + 0.25))) len += 0.25;
    const wpr = this.withSynergy(def, pr);
    for (const m of this.monstersNear(p.x, p.y, len + 0.5)) {
      const along = (m.x - p.x) * ux + (m.y - p.y) * uy;
      const across = Math.abs((m.x - p.x) * -uy + (m.y - p.y) * ux);
      if (along < 0 || along > len + m.def.radius || across > 0.55 + m.def.radius) continue;
      const { dmg, crit } = this.weaponDamage(def, wpr);
      if (this.hunt.toxin) dmg.poison += roll(this.rng, this.hunt.toxin.min!, this.hunt.toxin.max!);
      this.damageMonster(m, dmg, { crit, leech: true, arcane: pr.pct, knock: { x: ux, y: uy, f: 0.7 }, poisonStack: this.hunt.toxin?.count });
    }
    this.fx({ kind: 'beam', x: p.x, y: p.y, dur: 0.45, r: len, ang });
    this.emit({ type: 'shake', amount: 4 });
    this.feedEmber(0.07);
    this.sound('light');
  }

  /** Physical (with crits) plus elemental adds from gear and the skill. */
  private weaponDamage(_def: SkillDef, pr: SkillParams, melee = false): { dmg: Damage; crit: boolean } {
    const st = this.stats;
    const rng = this.rng;
    // Up close a Hiveborn's claws are in every blow. With a bow in the upper arms they are the whole of it.
    const claws = melee && st.clawMax > 0;
    let phys = ((claws && st.isBow ? 0 : roll(rng, st.minDmg, st.maxDmg)) + (claws ? roll(rng, st.clawMin, st.clawMax) : 0)) * (1 + (pr.dmgPct ?? 0) / 100);
    const crit = rng.chance(st.crit / 100);
    if (crit) phys *= 2;
    const dmg: Damage = {
      phys,
      fire: roll(rng, st.fireMin, st.fireMax),
      cold: roll(rng, st.coldMin, st.coldMax),
      light: roll(rng, st.lightMin, st.lightMax),
      poison: st.poisonDmg,
    };
    // Temper: a hot smith's blows burn.
    const heat = this.player.heat;
    if (heat > 0 && !st.isBow) {
      const tl = skillLevel(this.char, 'temper');
      if (tl) dmg.fire += (phys * SKILL_BY_ID.temper.params(tl).pct! * heat) / (100 * HEAT_MAX);
    }
    return { dmg, crit };
  }

  /** A weapon skill's numbers with its synergies folded into the damage bonus. */
  private withSynergy(def: SkillDef, pr: SkillParams): SkillParams {
    const syn = synergyBonus(def, this.char.skills);
    return syn === 1 ? pr : { ...pr, dmgPct: ((1 + (pr.dmgPct ?? 0) / 100) * syn - 1) * 100 };
  }

  // ---------------------------------------------------------------- heat

  /** Hammer blows that land build Heat. At the top of the gauge the smith overheats and starts to burn. */
  private gainHeat(n: number) {
    const p = this.player;
    if (this.char.classId !== 'forgewright' || p.buffs.white_heat) return;
    p.heatT = 0;
    p.heat = Math.min(HEAT_MAX, p.heat + n);
    if (p.heat >= HEAT_MAX && !p.overheat) this.boilOver();
  }

  private boilOver() {
    const p = this.player;
    p.overheat = true;
    p.heat = HEAT_MAX;
    p.heatT = 0;
    this.floatText(p.x, p.y, 'Overheated!', '#ff6a2a', 17);
    this.msg(skillLevel(this.char, 'slag_burst') ? 'Overheated! Vent with Slag Burst.' : 'Overheated! Stop swinging and cool off.', '#ff8a4a', 'overheat');
    this.sound('fire');
  }

  private updateHeat(dt: number) {
    const p = this.player;
    if (p.buffs.white_heat) {
      p.heat = HEAT_MAX;
      p.overheat = false;
      return;
    }
    if (!p.heat && !p.overheat) return;
    p.heatT += dt;
    // Heat holds while the hammer is busy, then bleeds away. Town is cool.
    if (this.inTown) p.heat = Math.max(0, p.heat - 40 * dt);
    else if (p.heatT > 1.2) p.heat = Math.max(0, p.heat - 8 * dt);
    if (!p.overheat) return;
    if (p.heat < HEAT_COOLED) return void (p.overheat = false);
    // Burning from the inside. Fire resistance only helps so much, and it never quite kills.
    const burn = this.stats.maxLife * 0.03 * (1 - Math.max(0, this.stats.res.fire) / 200) * dt;
    p.life = Math.max(1, p.life - burn);
    if (Math.floor((p.heatT - dt) * 2.5) !== Math.floor(p.heatT * 2.5)) {
      this.fx({ kind: 'burn', x: p.x + this.luck.range(-0.3, 0.3), y: p.y + this.luck.range(-0.3, 0.3), dur: 0.5 });
      p.hurt = Math.max(p.hurt, 0.12);
    }
  }

  private playerWeaponHit(m: Monster, def: SkillDef, pr: SkillParams, opts: { knock?: number; stun?: number }): boolean {
    const p = this.player;
    const wd = this.weaponDamage(def, pr, true);
    const { dmg } = wd;
    let crit = wd.crit;
    // Graspfist: the third blow landed in a row is a critical strike.
    const surge = this.powers.has('momentum') && this.momentum >= MOMENTUM_HITS - 1;
    if (surge && !crit) {
      dmg.phys *= 2;
      crit = true;
    }
    const lifeBefore = m.life;
    const hit = this.damageMonster(m, dmg, {
      ar: this.stats.ar * (1 + (pr.arPct ?? 0) / 100), crit, leech: true, stun: opts.stun,
      knock: opts.knock ? { x: m.x - p.x, y: m.y - p.y, f: opts.knock } : undefined,
    });
    if (hit && m.mods.includes('thorned') && def.weapon !== 'bow' && !this.player.dead) {
      // Thorned: a share of the melee blow comes back as physical damage. Arrows and spells are not returned.
      const back = (lifeBefore - Math.max(0, m.life)) * THORNS_SHARE;
      if (back > 0) this.damagePlayer(elemDamage('phys', back), { level: m.level, source: m, label: 'Thorns' });
    }
    this.momentum = hit && !surge ? this.momentum + 1 : 0;
    if (hit) {
      this.sound('hit');
      // Every blow that lands bites for a moment, so a plain swing feels as solid as a crit.
      this.emit({ type: 'hitstop', t: MELEE_HITSTOP });
      // A burning blade keeps its wielder a little warmer.
      if (dmg.fire > 0) this.feedEmber(0.025);
      if (def.id === 'frenzy') {
        p.frenzy.stacks = Math.min(4, p.frenzy.stacks + 1);
        p.frenzy.t = pr.duration!;
        this.refreshStats();
      }
    } else {
      this.sound('miss');
    }
    return hit;
  }

  /** Ironwrath: as Whirlwind starts, everything close that is not a boss is dragged about 1.5 tiles toward the hero. */
  private maelstrom() {
    const p = this.player;
    this.fx({ kind: 'shout', x: p.x, y: p.y, dur: 0.4, r: MAELSTROM_RADIUS, color: '#c8b8a0' });
    for (const m of this.monstersNear(p.x, p.y, MAELSTROM_RADIUS)) {
      if (m.rarity === 'boss' || m.def.ai === 'totem') continue;
      const dx = p.x - m.x;
      const dy = p.y - m.y;
      const len = Math.hypot(dx, dy);
      const pull = Math.min(MAELSTROM_PULL, len - 0.8);
      if (pull <= 0) continue;
      // A knock slows by a factor of 50 a second, so it carries v / ln 50 tiles.
      const v = pull * Math.log(50);
      m.knock = { x: (dx / len) * v, y: (dy / len) * v };
    }
  }

  monstersNear(x: number, y: number, r: number): Monster[] {
    return this.area.monsters
      .filter((m) => !m.dead && !m.sub && !m.calm && Math.hypot(m.x - x, m.y - y) <= r + m.def.radius)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  }

  spawnProjectile(o: {
    x: number; y: number; ang: number; speed: number; ttl: number; owner: 'player' | 'monster'; dmg: Damage; kind: string;
    radius: number; ar?: number; pierce?: boolean; explode?: number; chill?: number; chains?: Projectile['chains']; wobble?: boolean;
    srcLevel: number; srcId?: number; sap?: number; servant?: Monster;
    arcane?: number; knock?: number; stack?: number; cloud?: Projectile['cloud'];
  }) {
    if (o.owner === 'player' && this.echoScale !== 1) {
      o = { ...o, dmg: scaleDamage(o.dmg, this.echoScale), cloud: o.cloud && { ...o.cloud, dps: o.cloud.dps * this.echoScale } };
    }
    this.area.projectiles.push({
      id: this.id(), x: o.x + Math.cos(o.ang) * 0.3, y: o.y + Math.sin(o.ang) * 0.3, vx: Math.cos(o.ang) * o.speed, vy: Math.sin(o.ang) * o.speed,
      ttl: o.ttl, owner: o.owner, dmg: o.dmg, radius: o.radius, kind: o.kind, ar: o.ar, pierce: o.pierce, explode: o.explode,
      chill: o.chill, chains: o.chains, wobble: o.wobble, hit: new Set(), srcLevel: o.srcLevel, srcId: o.srcId, sap: o.sap, servant: o.servant,
      arcane: o.arcane, knock: o.knock, stack: o.stack, cloud: o.cloud,
    });
  }

  // ---------------------------------------------------------------- damage

  damageMonster(m: Monster, d: Damage, o: {
    ar?: number; chill?: number; stun?: number; knock?: { x: number; y: number; f: number }; crit?: boolean; leech?: boolean; minion?: Monster;
    /** Percent of the target's resistances ignored (arcane). */
    arcane?: number;
    /** How many times this poison can stack on the target (Toxin Coating). Without it, a new dose only replaces a weaker one. */
    poisonStack?: number;
    /** Lingering damage (a venom cloud) that should not pull the hero's attention to each monster it touches. */
    quiet?: boolean;
  } = {}): boolean {
    if (m.dead || m.sub || m.calm || m.invulnT) return false;
    if (this.echoScale !== 1 && !o.minion) d = scaleDamage(d, this.echoScale);
    if (m.wardId !== undefined) {
      if (this.area.monsters.some((o) => o.id === m.wardId && !o.dead)) {
        if (!o.minion) this.floatText(m.x, m.y, 'Warded', '#8ac8ff');
        return false;
      }
      m.wardId = undefined;
    }
    this.alertPack(m);
    if (o.ar !== undefined && !this.rng.chance(hitChance(o.ar, m.def_, o.minion?.level ?? this.char.level, m.level))) {
      if (!o.minion) this.floatText(m.x, m.y, 'Miss', '#9a9a9a');
      return false;
    }
    if (m.curse && m.curse.t > 0 && d.phys > 0) d = { ...d, phys: d.phys * (1 + m.curse.pct / 100) };
    // Sky Hunter: a Hiveborn Archer's arrows and claws alike are worse news for anything with wings.
    if (!o.minion && (m.def.ai === 'bat' || m.def.flies) && d.phys > 0) {
      const sl = skillLevel(this.char, 'sky_hunter');
      if (sl) d = { ...d, phys: d.phys * (1 + SKILL_BY_ID.sky_hunter.params(sl).pct2! / 100) };
      if (sl && m.wyrm) this.msg('"I am NOT a bird."', '#e8b040', 'notabird');
    }
    if (m.sunder && m.sunder.t > 0 && d.phys > 0) d = { ...d, phys: d.phys * (1 + m.sunder.pct / 100) };
    // Struck by a servant: turn on it some of the time.
    if (o.minion && (m.foe === undefined || this.rng.chance(0.3))) m.foe = o.minion.id;
    const res = o.arcane ? arcaneResists(m.res, o.arcane) : m.res;
    let { total, poison } = applyResists(d, res);
    if (!o.minion) {
      // Quarry and Corrode: a Hunter's marked prey, and anything the Hunter's poison is in, take more.
      const h = this.hunt;
      if (h.quarry && m.id === this.quarryId) total *= 1 + h.quarry.pct! / 100;
      if (h.corrode && m.poison.t > 0) total *= 1 + h.corrode.pct! / 100;
    }
    // Boons: Whetted sharpens the hero's own blows, Captain those of the hero's servants and hirelings.
    const edge = o.minion ? 25 * this.boon('captain') : 15 * this.boon('whetted');
    if (edge) total *= 1 + edge / 100;
    // Warding: a live warder close by takes the edge off every blow its neighbours take, from anyone.
    if (total > 0 && this.area.monsters.some((w) => w !== m && !w.dead && w.mods.includes('warder') && Math.hypot(w.x - m.x, w.y - m.y) <= WARD_RADIUS)) total *= 1 - WARD_CUT;
    if (d.fire > 0 && res.fire < 100) m.burnT = 3;
    if (m.def.slag) {
      // Fire stokes a Slag Golem, cold tempers it. The blow lands on whatever it was a moment ago.
      const heat = m.heat ?? 0;
      if (heat >= SLAG_MOLTEN) total *= 0.85;
      if (heat <= SLAG_BRITTLE) total *= 1.6;
      if (d.fire > 0) m.heat = Math.min(1, heat + 0.4);
      else if (d.cold > 0) m.heat = Math.max(-1, heat - 0.55);
      if (heat < SLAG_MOLTEN && m.heat! >= SLAG_MOLTEN) this.floatText(m.x, m.y, 'Molten', '#ff9040', 16);
      if (heat > SLAG_BRITTLE && m.heat! <= SLAG_BRITTLE) this.floatText(m.x, m.y, 'Brittle', '#a8e0ff', 16);
    }
    if (poison > 0) addPoison(m, poison, o.poisonStack ?? 1);
    if (d.cold > 0 && res.cold < 100) m.chill = Math.max(m.chill, o.chill ?? 1.5);
    if (o.stun && m.rarity !== 'boss') m.stun = Math.max(m.stun, o.stun);
    if (o.knock && m.rarity !== 'boss' && m.def.ai !== 'totem') {
      const len = Math.hypot(o.knock.x, o.knock.y) || 1;
      m.knock = { x: (o.knock.x / len) * o.knock.f * 8, y: (o.knock.y / len) * o.knock.f * 8 };
    }
    let dealt = total;
    if (m.shield && dealt > 0) {
      const ab = Math.min(m.shield, dealt);
      m.shield -= ab;
      dealt -= ab;
      if (ab >= 1 && !o.minion) this.floatText(m.x, m.y, String(Math.round(ab)), '#ffd870');
    }
    m.life -= dealt;
    if (m.dummy) this.hitDummy(m, dealt);
    else if (!o.minion && !o.quiet && !this.inTown && dealt > 0) {
      const ch = chronicleOf(this.char);
      if (dealt > ch.topHit) ch.topHit = Math.round(dealt);
    }
    if (!o.quiet) m.flash = 0.12;
    if (!o.minion && !o.quiet) this.setFocus(m);
    if (m.wyrm === 'fight' && m.life <= m.maxLife * (m.wyrmAngry ? YIELD_ANGRY : YIELD_AT)) {
      m.life = Math.max(1, m.life);
      if (total > 0) this.floatText(m.x, m.y, String(Math.round(total)), '#ffffff');
      this.wyrmYields(m);
      return true;
    }
    if (total > 0) {
      // A dummy sheds straw, not blood.
      if (m.dummy) this.fx({ kind: 'spark', x: m.x, y: m.y - 0.2, dur: 0.45, color: '#e0c878' });
      else this.fx({ kind: d.phys > 0 ? 'blood' : 'spark', x: m.x, y: m.y, dur: 0.35, color: elemColor(d) });
      if (o.crit) this.floatText(m.x, m.y, `${Math.round(total)}!`, '#ffd040', 21);
      else this.floatText(m.x, m.y, String(Math.round(total)), '#ffffff');
      // Heavy blows land with a brief freeze and a jolt.
      if (!o.minion && (o.crit || total > m.maxLife * 0.4)) {
        this.emit({ type: 'hitstop', t: o.crit ? 0.06 : 0.04 });
        this.emit({ type: 'shake', amount: o.crit ? 3 : 2 });
      }
    }
    // Hit recovery: big hits briefly interrupt.
    if (total > m.maxLife * 0.12 && m.rarity !== 'boss') {
      m.stun = Math.max(m.stun, 0.18);
      if (m.action && !m.action.done) m.action = null;
    }
    if (o.leech) {
      const p = this.player;
      p.life = Math.min(this.stats.maxLife, p.life + (total * this.stats.lifeSteal) / 100);
      p.mana = Math.min(this.stats.maxMana, p.mana + (total * this.stats.manaSteal) / 100);
    }
    if (m.thief && dealt > 0) this.shakeThief(m);
    if (m.mods.includes('lightEnch') && total > 0 && m.life > 0 && (m.sparkAt ?? 0) <= this.time) {
      // Lightning Enchanted: every blow shakes loose a ring of sparks.
      m.sparkAt = this.time + 1.1;
      const off = this.luck.range(0, TAU);
      for (let i = 0; i < 6; i++) {
        this.spawnProjectile({
          x: m.x, y: m.y, ang: off + (i / 6) * TAU, speed: 5.5, ttl: 0.9, owner: 'monster', dmg: elemDamage('light', (m.dmgMin + m.dmgMax) * 0.22),
          kind: 'm_light', radius: 0.26, srcLevel: m.level, srcId: m.id, wobble: true,
        });
      }
      this.sound('light');
    }
    if (m.life <= 0) this.killMonster(m, deathKindOf(d, m.res, -m.life > m.maxLife * 0.5));
    return true;
  }

  /** Blight Bloom: the poison left in the dead passes to everything close by, and stacks on what is already there. */
  private blightBloom(m: Monster, pr: SkillParams) {
    const left = m.poison.dps * m.poison.t;
    m.poison.t = 0;
    if (left < 1) return;
    const dose = (left * pr.pct!) / 100;
    this.fx({ kind: 'shout', x: m.x, y: m.y, dur: 0.45, r: pr.radius, color: '#a8e040' });
    for (let i = 0; i < 3; i++) this.fx({ kind: 'miasma', x: m.x + this.rng.range(-0.6, 0.6), y: m.y + this.rng.range(-0.6, 0.6), dur: 1 });
    for (const o of this.monstersNear(m.x, m.y, pr.radius!)) {
      if (o === m) continue;
      addPoison(o, dose * (1 - Math.max(0, o.res.poison) / 100), this.hunt.toxin?.count ?? 3);
      this.alertPack(o);
    }
  }

  private alertPack(m: Monster) {
    if (m.alert) return;
    this.wakeCall(m);
    m.alert = true;
    for (const o of this.area.monsters) if (o.packId === m.packId && !o.dead && Math.hypot(o.x - m.x, o.y - m.y) < 10) o.alert = true;
  }

  /**
   * A pack notices the hero and one of it calls out, in its voice. Packs that wake together share one call, and calls
   * are WAKE_GAP seconds apart at least, so a room waking at once is a warning and not a din. Bosses roar instead.
   */
  private wakeCall(m: Monster) {
    if (m.rarity === 'boss' || m.ally || this.time < this.wakeAt) return;
    const v = VOICE_OF[m.shape ?? m.def.shape];
    if (!v) return;
    this.wakeAt = this.time + WAKE_GAP;
    this.sound(`wake_${v}`, m);
  }

  private killMonster(m: Monster, how: DeathKind = 'normal') {
    const a = this.area;
    if (m.illusion) return this.dispelIllusion(m);
    for (const o of a.monsters) if (o.illusion && o.ownerId === m.id && !o.dead) this.dispelIllusion(o);
    m.dead = true;
    m.life = 0;
    m.deadT = 0;
    m.action = null;
    m.deathKind = m.def.shape === 'wraith' || m.def.shape === 'bat' ? 'normal' : how;
    const voice = VOICE_OF[m.shape ?? m.def.shape];
    this.sound(voice ? `die_${voice}` : 'death', m);
    // The one under the boss bar is down: the score marks it.
    if (m === this.boss) this.sound('bossfall');
    if (this.hunt.bloom && m.poison.t > 0) this.blightBloom(m, this.hunt.bloom);
    this.deathEffect(m);
    // Swept away by a fallen boss's shockwave: no experience, no drops, no credit, no parting tricks.
    if (m.noReward) return;
    this.chronicleKill(m);
    this.countKill(m);
    // Kills made on a spree are worth more, rank by rank.
    const spree = 1 + 0.06 * (this.streak.tier + 1);
    const mult = xpMultiplier(m.level, this.char.level) * (1 + this.player.xpBonus / 100) * spree;
    const gained = addXp(this.char, m.xp * mult);
    if (gained) this.levelUp();
    const p = this.player;
    p.life = Math.min(this.stats.maxLife, p.life + this.stats.lifeOnKill);
    // Bloodlust: every kill feeds the Reaver.
    const bl = skillLevel(this.char, 'bloodlust');
    if (bl && !p.dead) p.life = Math.min(this.stats.maxLife, p.life + (this.stats.maxLife * SKILL_BY_ID.bloodlust.params(bl).pct!) / 100);
    p.mana = Math.min(this.stats.maxMana, p.mana + this.stats.manaOnKill);
    this.boonsOnKill(m);
    const tier: DropTier = m.rarity === 'boss' ? 'boss' : m.rarity === 'unique' ? 'unique' : m.rarity === 'champion' ? 'champion' : 'normal';
    if (!m.summoned) this.spawnDrops(m.x, m.y, m.level, tier);
    if (!m.summoned) this.dropOrbs(m);
    if (m.nemesis) {
      // Vengeance: the gold that death cost, in one heap where it fell.
      if (m.bounty) a.ground.push({ id: this.id(), x: m.x, y: m.y, gold: m.bounty, t: 0 });
      m.nemesis = false;
      if (this.nemesis?.id === m.id) this.nemesis = null;
      this.emit({ type: 'announce', text: 'Vengeance', sub: `${m.name} is slain`, color: '#ffd070' });
      this.sound('quest');
    }
    if (m.chill > 0 && this.powers.has('shatter')) this.shatter(m);
    if ((m.burnT ?? 0) > 0) this.wildfire(m);
    if (m.thief) this.jackpot(m);
    if (m.ambush !== undefined) this.ambushKill(m.ambush);
    if (m.warden) this.wardenSlain(m);
    const hall = a.arena?.bossId === m.id && a.arena.sealed;
    this.openArena(a, m);
    if (m.rarity === 'boss' && !m.summoned) this.bossFalls(m, hall);
    if (m.mods.includes('fireEnch')) {
      // A Fire Enchanted body bursts a moment after it falls, inside a warning ring, so there is time to step out.
      this.fx({ kind: 'meteor_mark', x: m.x, y: m.y, dur: DEATH_FUSE, r: 2.2 });
      a.hazards.push({
        x: m.x, y: m.y, t: 0, delay: DEATH_FUSE, dur: 0.05, radius: 2.2, dmg: elemDamage('fire', (m.dmgMin + m.dmgMax) * 0.8),
        owner: 'monster', src: m, burnDps: 0, srcLevel: m.level, fired: false, grounded: true,
      });
    }
    if (m.def.burst && !(m.def.rime && how === 'burn')) {
      // A Rime-Thrall bursts into ice that chills and saps the ember, unless fire killed it: then it only melts.
      // The body cracks first, behind a ring of frost, and the shards fly a moment later.
      const rime = !!m.def.rime;
      const dmg = (m.dmgMin + m.dmgMax) * 0.35;
      const at = { x: m.x, y: m.y, facing: m.facing };
      this.fx({ kind: 'frost_mark', x: at.x, y: at.y, dur: BURST_FUSE, r: 1.2 });
      if (rime) this.sound('crack', at);
      this.addTimer(BURST_FUSE, () => {
        if (this.area !== a) return;
        for (let i = 0; i < m.def.burst!; i++) {
          this.spawnProjectile({
            x: at.x, y: at.y, ang: (i / m.def.burst!) * TAU + at.facing, speed: 7, ttl: 0.8, owner: 'monster', dmg: elemDamage(rime ? 'cold' : 'phys', dmg),
            kind: rime ? 'm_ice' : 'm_glass', radius: 0.22, srcLevel: m.level, srcId: m.id, sap: rime ? 0.08 : undefined,
          });
        }
        this.sound('cold', at);
      });
    }
    // The dead give up a little heat, and the burning dead a good deal more.
    if (a.def.cold && !m.illusion) this.feedEmber(how === 'burn' || (m.burnT ?? 0) > 0 ? 0.09 : 0.02);
    if (m.def.id === 'phylactery') {
      for (const o of a.monsters) {
        if (o.wardId !== m.id || o.dead) continue;
        o.wardId = undefined;
        o.stun = 2.5;
        this.msg('The phylactery shatters. The echo falters!', '#8ac8ff');
      }
      a.rings.length = 0;
    }
    if (m.def.rises && !m.rose && !m.summoned && m.deathKind !== 'burn') {
      this.addTimer(3.5, () => {
        if (this.area !== a || !m.dead || m.used) return;
        m.rose = true;
        m.xp = 0;
        m.summoned = true;
        this.reviveMonster(m, 0.5);
      });
    }
    if (m.mods.includes('splitter') && !m.noReward) {
      // Splitting: it bursts into two plain copies of itself, worth nothing, that do not split again.
      for (const side of [-1, 1]) {
        const ang = m.facing + (side * Math.PI) / 2;
        const tx = m.x + Math.cos(ang) * 0.7;
        const ty = m.y + Math.sin(ang) * 0.7;
        const at = isWalkable(a.level, tx, ty) ? { x: tx, y: ty } : { x: m.x, y: m.y };
        const c = this.spawnMonster(a, m.def.id, at.x, at.y, 'normal', { packId: m.packId, level: m.level });
        c.maxLife = c.life = Math.max(1, m.maxLife * SPLIT_LIFE);
        c.xp = 0;
        c.summoned = true;
        c.alert = true;
        this.fx({ kind: 'blood', x: at.x, y: at.y, dur: 0.5 });
      }
    }
    if (m.def.flees || m.def.id === 'imp') {
      // Imps lose their nerve when a packmate falls.
      for (const o of a.monsters) if (!o.dead && o.def.flees && Math.hypot(o.x - m.x, o.y - m.y) < 6 && this.rng.chance(0.7)) o.fleeT = this.rng.range(1.5, 3);
    }
    if (m.superId && a.def.quest && ['bishop', 'mother', 'skarn', 'karrik', 'embalmer', 'corvin', 'frostwright', 'echo', 'unlit'].includes(m.superId)) {
      if (this.questState(a.def.quest) !== 'rewarded' && this.questState(a.def.quest) !== 'done') {
        this.setQuest(a.def.quest, 'done');
        this.msg(`${m.name} has been slain! Return to ${this.sageName()} in town.`, '#e8c860');
        this.sound('quest');
        if (m.superId === 'mother') {
          this.tellOnce('forge_end');
          if (this.char.difficulty === 0) this.msg('You have earned a respec: see the Character or Skills panel', '#e8c860');
        }
        if (m.superId === 'embalmer') this.tellOnce('vizier');
        if (m.superId === 'corvin') this.tellOnce('finale');
        if (m.superId === 'frostwright') this.tellOnce('frostwright');
        if (m.superId === 'unlit') {
          // The ember is home: the Heart is warm again, and the next difficulty opens.
          this.ember = 1;
          this.frost = 0;
          for (const o of a.objects) if (o.kind === 'brazier') o.used = true;
          this.char.maxDifficulty = Math.max(this.char.maxDifficulty, Math.min(2, this.char.difficulty + 1));
          this.msg('You have earned a respec: see the Character or Skills panel', '#e8c860');
          this.emit({ type: 'victory' });
          if (this.char.difficulty === 1) this.earnDeed('nightmare');
          if (this.char.difficulty === 2) this.earnDeed('hell');
        }
      }
    }
    if (a.def.quest === 'hollow' && this.questState('hollow') === 'active' && a.monsters.every((x) => x.dead)) {
      this.setQuest('hollow', 'done');
      this.msg(`The Hollow Cave has been cleansed! Return to ${this.sageName()} in town.`, '#e8c860');
      this.sound('quest');
    }
    this.checkPurge();
  }

  /** What the boons do when a monster falls: Bloodthirst and Wellspring feed the hero, and Pyre may burst the body. */
  private boonsOnKill(m: Monster) {
    const p = this.player;
    if (!this.depth || p.dead) return;
    const thirst = this.boon('bloodthirst');
    if (thirst) p.life = Math.min(this.stats.maxLife, p.life + this.stats.maxLife * 0.02 * thirst);
    const well = this.boon('wellspring');
    if (well) p.mana = Math.min(this.stats.maxMana, p.mana + this.stats.maxMana * 0.02 * well);
    const pyre = this.boon('pyre');
    if (!pyre || !this.rng.chance(0.2 * pyre)) return;
    const a = this.area;
    const at = { x: m.x, y: m.y };
    const amt = m.maxLife * 0.25;
    // A moment later, so a monster a burst kills bursts in its own turn rather than inside this one.
    this.addTimer(0.1, () => {
      if (this.area !== a) return;
      this.fx({ kind: 'explosion', ...at, dur: 0.5, r: 2.5 });
      this.emit({ type: 'shake', amount: 4 });
      this.sound('boom');
      for (const o of this.monstersNear(at.x, at.y, 2.5)) this.damageMonster(o, elemDamage('fire', amt));
    });
  }

  /** An Underforge floor's warden is dead: the stairs open, the Forge is paid, and the record is kept. */
  private wardenSlain(m: Monster) {
    const a = this.area;
    const depth = a.def.depth;
    if (!depth) return;
    const c = this.char;
    const cinders = depthCinders(depth);
    c.forge.cinders += cinders;
    if (m.rarity !== 'boss') this.spawnDrops(m.x, m.y, m.level, 'unique');
    const best = (c.deepest ??= []);
    // A daily floor is everyone's that day, not a step on the hero's own way down.
    const record = !this.dailyFloors && depth > (best[c.difficulty] ?? 0);
    if (record) best[c.difficulty] = depth;
    const start = record && depth % DEPTH_STRIDE === 0;
    this.emit({
      type: 'announce', text: `Depth ${depth} cleared`, color: '#ffb060',
      sub: `The stairs are open · +${cinders} Cinders${start ? ` · You can now start from Depth ${depth + 1}` : record ? ' · A new record' : ''}`,
    });
    this.sound('quest');
    this.emit({ type: 'quest', id: 'depths' });
    if (depth >= 10 && !this.dailyFloors) this.earnDeed('depth_10');
    this.offerBoons(depth);
  }

  /**
   * Three boons to choose from, a moment after the warden falls. A daily floor's offer is rolled from the day and the
   * depth alone, so everyone that day is offered the same; there, a floor whose boon was already taken (the run was
   * left and taken up again on it) offers none.
   */
  private offerBoons(depth: number) {
    const run = this.dailyFloors ? this.char.daily.run : undefined;
    if (run && (run.boons?.length ?? 0) >= depth) return;
    const held: Partial<Record<BoonId, number>> = {};
    for (const b of this.boons) held[b] = (held[b] ?? 0) + 1;
    const offer = rollBoons(run ? new Rng(dailyBoonSeed(this.dailyFloors, depth)) : this.rng, held);
    if (!offer.length) return;
    this.boonOffer = offer;
    const a = this.area;
    this.addTimer(1.2, () => {
      if (this.boonOffer === offer && this.area === a && !this.player.dead) this.emit({ type: 'open', panel: 'boon' });
    });
  }

  /** The burst a monster dies in, by how it died, plus a jolt for elites and bosses. */
  private deathEffect(m: Monster) {
    const at = { x: m.x, y: m.y };
    switch (m.deathKind) {
      case 'shatter':
        this.fx({ kind: 'shatter', ...at, dur: 0.7, r: m.def.scale });
        this.sound('cold');
        break;
      case 'burn':
        this.fx({ kind: 'cinders', ...at, dur: 1.4, r: m.def.scale });
        break;
      case 'shock':
        this.fx({ kind: 'zap', ...at, dur: 0.45, r: m.def.scale });
        break;
      case 'gib':
        this.fx({ kind: 'gore', ...at, dur: 0.8, r: m.def.scale });
        break;
    }
    if (m.rarity === 'boss') {
      this.emit({ type: 'hitstop', t: 0.35 });
      this.emit({ type: 'shake', amount: 14 });
      this.emit({ type: 'flash', color: '#ffffff', a: 0.45 });
    } else if (m.rarity === 'unique' || m.rarity === 'champion') {
      this.emit({ type: 'hitstop', t: 0.07 });
      this.emit({ type: 'shake', amount: 4 });
    }
  }

  private levelUp() {
    this.refreshStats();
    const hired = this.hirelingMinion();
    if (hired) this.fitHireling(hired, true);
    const p = this.player;
    p.life = this.stats.maxLife;
    p.mana = this.stats.maxMana;
    this.fx({ kind: 'levelup', x: p.x, y: p.y, dur: 1.4 });
    this.sound('levelup');
    this.emit({ type: 'levelup', level: this.char.level });
    this.msg(`You have reached level ${this.char.level}! +5 stat points (☗) and +1 skill point (✦) to spend.`, '#e8c860');
  }

  /** Keeps a hit for the death screen's recap: the last five, oldest first. */
  private recordHit(name: string, mods: UniqueMod[], amount: number, kind: DamageKind) {
    this.recentHits.push({ name, mods, amount, kind, at: this.time });
    if (this.recentHits.length > RECENT_HITS) this.recentHits.shift();
    this.poisonTaken = 0;
  }

  /** Returns whether the blow landed (it was not dodged, missed, evaded or blocked). `label` names a source that is no monster in the recap. */
  damagePlayer(d: Damage, o: { ar?: number; level: number; melee?: boolean; source?: Monster; missile?: boolean; cause?: string; label?: string }): boolean {
    const p = this.player;
    if (p.dead || p.invuln > 0) return false;
    const st = this.stats;
    if (o.ar !== undefined && !this.rng.chance(hitChance(o.ar, st.def, o.level, this.char.level))) return false;
    if ((o.melee || o.missile) && st.evade > 0 && this.rng.chance(st.evade / 100)) {
      this.floatText(p.x, p.y, 'Evade', '#9bd39b');
      return false;
    }
    if (o.ar !== undefined && st.block > 0 && this.rng.chance(st.block / 100)) {
      this.floatText(p.x, p.y, 'Block', '#d8d8d8');
      this.sound('block');
      return false;
    }
    const res: Resists = { phys: 0, fire: st.res.fire, cold: st.res.cold, light: st.res.light, poison: st.res.poison };
    const dd = { ...d, phys: d.phys > 0 ? reducePhysical(d.phys, st.dmgReduce) * (1 - st.physReduce / 100) : 0 };
    let { total, poison } = applyResists(dd, res);
    // Blood Rage: the red mist leaves the Reaver open.
    const rage = p.buffs.blood_rage;
    if (rage) total *= 1 + rage.p.pct3! / 100;
    // Thick Hide: a boon that takes a tenth off every blow, poison included, for each time it was taken.
    const hide = this.boon('thick_hide');
    if (hide) (total *= 1 - hide / 10), (poison *= 1 - hide / 10);
    const wardId = p.buffs.bone_ward ? 'bone_ward' : 'ward_of_faith';
    const ward = p.buffs[wardId];
    if (ward && total > 0) {
      const ab = Math.min(total, ward.p.min ?? 0);
      ward.p.min = (ward.p.min ?? 0) - ab;
      total -= ab;
      poison *= 0.5;
      if (ward.p.min <= 0) delete p.buffs[wardId];
      if (ab >= 1) this.floatText(p.x, p.y, String(Math.round(ab)), '#d8ccb0');
    }
    // Frost Shell takes a share of the blow out of mana while there is mana to take.
    const shell = p.buffs.frost_shell;
    if (shell && total > 0 && p.mana > 0) {
      const soak = Math.min(p.mana, total * ((shell.p.pct2 ?? 0) / 100));
      p.mana -= soak;
      total -= soak;
    }
    if (poison > 0) p.poison = { dps: poison / 4, t: 4 };
    // Cold chills for as long as the hit was hard: a big blow for the full 1.5 s, a splinter for under half a second.
    if (d.cold > 0) p.chill = Math.max(p.chill, Math.min(PLAYER_CHILL, 0.4 + ((d.cold * (1 - Math.min(75, res.cold) / 100)) / Math.max(1, st.maxLife)) * 8));
    p.life -= total;
    p.hurt = 0.25;
    // Whatever lands the killing blow is named on the death screen; a hit from nothing nameable names nothing.
    this.hurtBy = o.source;
    this.hurtHow = o.cause;
    if (total >= 1) this.floatText(p.x, p.y, String(Math.round(total)), '#ff5050');
    if (total > 0) {
      const kind = DAMAGE_KINDS.reduce((a, k) => (d[k] > d[a] ? k : a), 'phys' as DamageKind);
      const name = o.source?.name ?? o.label ?? (kind === 'fire' ? 'Burning' : kind === 'cold' ? 'Frost' : kind === 'poison' ? 'Poison' : kind === 'light' ? 'Lightning' : 'A trap');
      this.recordHit(name, o.source?.mods ?? [], total, kind);
    }
    if (total > st.maxLife * 0.08) this.sound('hurt');
    if (total > st.maxLife * 0.2) {
      this.emit({ type: 'hitstop', t: 0.05 });
      this.emit({ type: 'shake', amount: 5 });
    }
    const src = o.source;
    if (src?.mods.includes('manaburn') && total > 0) {
      const burn = Math.min(p.mana, st.maxMana * MANA_BURN);
      if (burn > 0) {
        p.mana -= burn;
        this.floatText(p.x, p.y - 0.4, `-${Math.round(burn)} mana`, '#7a9aff');
      }
    }
    if (src && o.melee) {
      if (st.thorns > 0) this.damageMonster(src, { phys: st.thorns, fire: 0, cold: 0, light: 0, poison: 0 });
      if (p.buffs.frost_shell) src.chill = Math.max(src.chill, 2);
      if (src.mods.includes('vampiric')) src.life = Math.min(src.maxLife, src.life + total * 0.5);
      if (src.mods.includes('coldEnch')) p.chill = 2;
    }
    if (p.life <= 0 && this.powers.has('second_wind') && this.time >= this.secondWindAt) {
      // Knotted Vow: once a minute a killing blow leaves the hero standing.
      p.life = this.stats.maxLife * SECOND_WIND_LIFE;
      this.secondWindAt = this.time + SECOND_WIND_CD;
      this.floatText(p.x, p.y - 1.2, 'Second Wind', '#ffe890', 16);
      this.fx({ kind: 'heal', x: p.x, y: p.y, dur: 0.8, color: '#ffe890' });
      this.sound('shrine');
    }
    if (p.life <= 0) this.die(undefined, o.source);
    return true;
  }

  private die(how?: string, killer?: Monster) {
    const p = this.player;
    const by = this.hurtBy;
    this.killedBy = how ?? this.hurtHow ?? (by ? `Slain by ${by.superId || by.rarity === 'unique' || by.rarity === 'boss' ? by.name : `${/^[aeiou]/i.test(by.name) ? 'an' : 'a'} ${by.name}`}` : '');
    if (killer && !this.char.hardcore) this.promoteNemesis(killer);
    // Falling in a boss's hall leaves a way back: a portal by its door, waiting in town.
    const ar = this.area.arena;
    const g = ar?.engaged ? ar.gates[0] : undefined;
    if (ar && g && !this.char.hardcore && (!this.portal || this.portal.area === this.area.def.id)) {
      const s = nearestFloor(this.area.level, { x: g.x + g.out.x * 3, y: g.y + g.out.y * 3 }, (x, y) => inRect(ar.rect, { x, y }));
      this.portal = { area: this.area.def.id, x: s.x + 0.5, y: s.y + 0.5 };
      this.hallPortal = ar.name;
    }
    p.life = 0;
    p.dead = true;
    p.deadT = 0;
    p.action = null;
    p.intent = null;
    p.path = [];
    this.minions = [];
    chronicleOf(this.char).deaths++;
    this.endSpree(true);
    // The hero's own fall: the action holds for an instant, the screen jolts once, and a sound no monster makes.
    this.sound('herodeath');
    this.emit({ type: 'hitstop', t: 0.12 });
    this.emit({ type: 'shake', amount: 6 });
    const run = this.char.daily.run;
    if (run) run.deaths++;
    if (this.char.hardcore) this.char.dead = true;
    this.emit({ type: 'death', daily: (this.char.hardcore && this.endDaily(false)) || undefined });
  }

  /**
   * The monster that killed the hero is promoted: named, one more modifier, full life and a quarter more life and
   * damage, and it waits in its area with the gold that death cost on its head. Dying to it again makes it worse.
   * Bosses, super-uniques, servants and anything in a boss's hall are never promoted.
   */
  private promoteNemesis(m: Monster) {
    const a = this.area;
    if (m.dead || m.ally || m.illusion || m.wyrm || m.thief || m.rarity === 'boss' || m.superId || a.def.town) return;
    if (a.arena && (a.arena.engaged || inRect(a.arena.rect, m))) return;
    const again = !!m.nemesis;
    // One at a time: the old grudge is forgotten, and the old nemesis is what it was before, as hurt as it is now.
    const old = this.nemesis && !again ? this.areas.get(this.nemesis.area)?.monsters.find((o) => o.id === this.nemesis!.id) : undefined;
    if (old) this.forgetNemesis(old);
    if (!again) {
      m.wasNemesis = { name: m.name, rarity: m.rarity, mods: m.mods, summoned: m.summoned, maxLife: m.maxLife, dmgMin: m.dmgMin, dmgMax: m.dmgMax };
      if (m.rarity !== 'unique') m.name = uniqueName(this.rng);
      m.rarity = 'unique';
      m.summoned = false;
      m.nemesis = true;
      m.bounty = 0;
    }
    if (m.mods.length < NEMESIS_MAX_MODS) {
      // At most one of the modifiers that change how the fight is played, as for any elite.
      const tactical = m.mods.some((k) => TACTICAL_MODS.has(k));
      const add = this.rng.shuffle(UNIQUE_MODS.filter((k) => !m.mods.includes(k) && !(tactical && TACTICAL_MODS.has(k))))[0];
      if (add) m.mods = [...m.mods, add];
    }
    // It grows once, when promoted, and keeps the wounds the hero gave it, then and after (see mends): dying to it
    // again only adds a modifier. So every attempt counts and a grudge can always be settled; a killer that healed
    // in full each time could hold a hero who only just loses to it at the same spot for good.
    if (!again) {
      m.maxLife *= NEMESIS_BOOST;
      m.life *= NEMESIS_BOOST;
      m.dmgMin *= NEMESIS_BOOST;
      m.dmgMax *= NEMESIS_BOOST;
    }
    m.bounty = (m.bounty ?? 0) + this.deathGoldLoss;
    this.nemesis = { area: a.def.id, id: m.id };
    this.emit({ type: 'announce', text: `${m.name} has tasted blood`, sub: 'It waits for you to come back', color: '#ff5a3a' });
  }

  private forgetNemesis(m: Monster) {
    m.nemesis = false;
    m.bounty = 0;
    const was = m.wasNemesis;
    if (!was || m.dead) return;
    const share = m.life / m.maxLife;
    Object.assign(m, { name: was.name, rarity: was.rarity, mods: was.mods, summoned: was.summoned, maxLife: was.maxLife, dmgMin: was.dmgMin, dmgMax: was.dmgMax });
    m.life = Math.max(1, share * m.maxLife);
    m.wasNemesis = undefined;
  }

  /**
   * Coldheart Loop: a chilled monster that dies bursts into ice, hurting those around it. A beat later, so a
   * chain of bursts ripples outward instead of recursing, and not at all if the hero has left the area.
   */
  private shatter(m: Monster) {
    const a = this.area;
    const dmg = m.maxLife * SHATTER_SHARE;
    this.fx({ kind: 'nova', x: m.x, y: m.y, dur: 0.35, r: SHATTER_RADIUS, color: '#bfe8ff' });
    this.addTimer(0.1, () => {
      if (this.area !== a) return;
      for (const o of this.monstersNear(m.x, m.y, SHATTER_RADIUS)) if (o !== m) this.damageMonster(o, elemDamage('cold', dmg));
    });
  }

  /**
   * Wildfire: a monster that dies burning bursts into flame. The burst comes a beat later, so a chain of them
   * ripples outward instead of recursing, and not at all if the hero has left the area.
   */
  private wildfire(m: Monster) {
    const lvl = skillLevel(this.char, 'wildfire');
    if (!lvl) return;
    const pr = SKILL_BY_ID.wildfire.params(lvl);
    const a = this.area;
    const dmg = (m.maxLife * pr.pct!) / 100;
    this.addTimer(WILDFIRE_DELAY, () => {
      if (this.area !== a) return;
      this.fx({ kind: 'explosion', x: m.x, y: m.y, dur: 0.4, r: pr.radius! * 0.7 });
      this.sound('fire');
      for (const o of this.monstersNear(m.x, m.y, pr.radius!)) if (o !== m) this.damageMonster(o, elemDamage('fire', dmg));
    });
  }

  /** The nemesis wherever it waits: its name, the area's name and the gold on its head. */
  nemesisInfo(): { name: string; area: string; bounty: number } | null {
    const n = this.nemesis;
    if (!n) return null;
    const m = (n.area === this.area.def.id ? this.area : this.areas.get(n.area))?.monsters.find((o) => o.id === n.id && !o.dead && o.nemesis);
    return m ? { name: m.name, area: AREA_BY_ID[n.area]?.name ?? n.area, bounty: m.bounty ?? 0 } : null;
  }

  /** The nemesis, if it waits in the area the hero is in. */
  nemesisHere(): Monster | undefined {
    const n = this.nemesis;
    if (!n || n.area !== this.area.def.id) return undefined;
    return this.area.monsters.find((m) => m.id === n.id && !m.dead && m.nemesis);
  }

  /** Spends a respec (see character.ts). Servants and standing spells made with the old skills go with them. */
  respec(): boolean {
    if (this.player.dead || !respec(this.char)) return false;
    const p = this.player;
    this.minions = this.minions.filter((mi) => mi.ally === 'hireling');
    p.buffs = Object.fromEntries(Object.entries(p.buffs).filter(([k]) => k.startsWith('shrine_')));
    p.frenzy = { stacks: 0, t: 0 };
    p.heat = 0;
    p.overheat = false;
    p.action = null;
    p.intent = null;
    this.refreshStats();
    this.sound('quest');
    this.msg('Your skills and attributes are yours to place again', '#e8c860');
    return true;
  }

  /** Softcore respawn: lose some gold (and experience on higher difficulties), wake in town. */
  respawn() {
    const c = this.char;
    const p = this.player;
    const lost = this.deathGoldLoss;
    c.gold -= lost;
    this.killedBy = '';
    this.hurtBy = undefined;
    this.hurtHow = undefined;
    this.recentHits = [];
    this.poisonTaken = 0;
    if (c.difficulty > 0) {
      const floor = xpForLevel(c.level);
      const span = xpForLevel(c.level + 1) - floor;
      c.xp = Math.max(floor, c.xp - Math.floor(span * 0.05 * c.difficulty));
    }
    p.dead = false;
    p.deadT = 0;
    p.buffs = {};
    this.ember = 1;
    this.frost = 0;
    p.frenzy = { stacks: 0, t: 0 };
    p.heat = 0;
    p.overheat = false;
    p.poison.t = 0;
    p.heal = [];
    this.refreshStats();
    p.life = this.stats.maxLife;
    p.mana = this.stats.maxMana;
    this.deadFor = 0;
    // The hero has gone: whatever was waiting by the body gives up and starts back to its post.
    for (const m of this.area.monsters) if (this.hasHome(this.area, m)) this.loseInterest(m);
    this.enterArea(this.homeTown, 'start');
    if (lost) this.msg(`You lost ${lost} gold`, '#ff8a6a');
    if (this.hallPortal && this.portal) this.msg(`A portal stands open, back to the door of ${this.hallPortal.replace(/^The /, 'the ')}'s hall`, '#9ad0ff');
    this.hallPortal = '';
    if (c.daily.run) this.msg('The Daily Descent goes on: take the waypoint back down, or end it there', '#ffb060');
  }

  /** The gold a softcore death takes when the hero gets up again. */
  get deathGoldLoss(): number {
    return Math.floor(this.char.gold * DEATH_GOLD_SHARE);
  }

  /** The monster that loosed a projectile, if it is still in the area. */
  private shooter(pr: { srcId?: number }): Monster | undefined {
    return pr.srcId === undefined ? undefined : this.area.monsters.find((m) => m.id === pr.srcId);
  }

  /** Whose hall the hero fell in, while the portal back to its door is waiting; empty after any other death. */
  get diedInHall(): string {
    return this.player.dead && this.portal ? this.hallPortal : '';
  }

  /** Respawns and steps straight through the portal left at the hall's door, as walking into it from town would. */
  returnToHall(): boolean {
    if (!this.diedInHall) return false;
    // The hero is going through the portal at once, so there is no need to be told it stands open.
    this.hallPortal = '';
    this.respawn();
    this.takePortal();
    return true;
  }

  // ---------------------------------------------------------------- objects

  private useObject(o: WorldObject) {
    if (o.kind === 'brazier') return this.lightBrazier(o);
    if (o.hoard) return this.robHoard();
    if (o.trophy) return this.openHoard(o);
    o.used = true;
    const p = this.player;
    const mlvl = this.mlvl(this.area.def);
    if (o.kind === 'shrine') {
      const k = o.shrine!;
      this.sound('shrine', o);
      this.fx({ kind: 'shrine', x: o.x, y: o.y, dur: 1 });
      this.msg(`${SHRINE_NAMES[k]}: ${SHRINE_TEXT[k]}`, k === 'cursed' ? '#d080ff' : '#9fd8ff');
      if (k === 'cursed') {
        this.startAmbush(o);
      } else if (k === 'gem') {
        // Three gems spill out, as fine as the area's level allows.
        for (let i = 0; i < 3; i++) this.dropToGround(makeItem(rollGem(this.rng, mlvl)), o.x, o.y);
        this.sound('chest', o);
      } else if (k === 'refill') {
        p.life = this.stats.maxLife;
        p.mana = this.stats.maxMana;
      } else {
        p.buffs[`shrine_${k}`] = { t: SHRINE_TIME[k] ?? 90, p: {} };
        if (k === 'experience') p.xpBonus = 50;
        this.refreshStats();
      }
      return;
    }
    if (o.kind === 'barrel' && this.rng.chance(0.12)) {
      this.fx({ kind: 'explosion', x: o.x, y: o.y, dur: 0.5, r: 2.2 });
      this.sound('boom', o);
      this.emit({ type: 'shake', amount: 5 });
      if (Math.hypot(p.x - o.x, p.y - o.y) < 2.4) this.damagePlayer(elemDamage('fire', 3 + mlvl * 2), { level: mlvl, cause: 'Caught in a barrel blast', label: 'A barrel blast' });
      for (const m of this.monstersNear(o.x, o.y, 2.4)) this.damageMonster(m, elemDamage('fire', 6 + mlvl * 3));
      return;
    }
    this.sound('chest', o);
    this.spawnDrops(o.x, o.y, mlvl, o.kind === 'chest' ? 'chest' : 'barrel');
  }

  /** Helping yourself to the Brass Wyrm's hoard while he is not fighting. It pays well, once, and he wakes up. */
  private robHoard() {
    const m = this.wyrm();
    if (!m) return;
    if (m.wyrm === 'yielded' || this.questState('wyrm_fight') !== 'none') return this.msg('He is watching you. Best not.', '#e8b040', 'hoard');
    if (this.questState('wyrm_met') === 'none') this.setQuest('wyrm_met', 'done');
    const a = this.area;
    this.setQuest('wyrm_theft', 'done');
    for (const o of a.objects) {
      if (!o.hoard || o.used) continue;
      o.used = true;
      this.fx({ kind: 'coins', x: o.x, y: o.y, dur: 1.1, r: 2 });
      this.spawnDrops(o.x, o.y, m.level, 'unique');
      this.spawnDrops(o.x, o.y, m.level, 'chest');
    }
    this.sound('jackpot');
    this.msg('"THIEF."', '#ff7040');
    this.setWyrm(m, 'fight', true);
    this.emit({ type: 'announce', text: m.name, sub: 'He is awake, and he saw that', color: '#ff7040' });
    this.emit({ type: 'shake', amount: 12 });
    this.sound('roar');
  }

  // ---------------------------------------------------------------- monsters

  /** The dummy stands, sways, and lets poison and chill run out on it; it is as hard to hit as a monster of the hero's level. */
  private updateDummy(m: Monster, dt: number) {
    if (m.rockT && (m.rockT -= dt) <= 0) m.rockT = 0;
    if (m.chill > 0) m.chill -= dt;
    if (m.burnT && (m.burnT -= dt) <= 0) m.burnT = 0;
    m.stun = 0;
    m.fleeT = 0;
    m.knock = { x: 0, y: 0 };
    if (m.level !== this.char.level) {
      m.level = this.char.level;
      m.def_ = monsterStats(MONSTERS.imp, m.level, 'normal', [], this.char.difficulty).def;
    }
    if (m.poison.t > 0) {
      const step = Math.min(dt, m.poison.t);
      m.poison.t -= dt;
      this.hitDummy(m, m.poison.dps * step);
    }
  }

  private updateMonsters(dt: number) {
    const a = this.area;
    const p = this.player;
    const l = a.level;
    const safe = this.inTown || p.dead;
    // A few seconds after the hero falls the fight is over: everything with a post to go back to goes back.
    const giveUp = p.dead && this.deadFor >= LOSE_INTEREST;
    // While the hero fights in a boss's hall, the veil hides them from everything left outside it.
    const shut = a.arena?.engaged ? a.arena.rect : null;
    for (const m of a.monsters) {
      if (m.dead) {
        m.deadT += dt;
        continue;
      }
      if (m.flash > 0) m.flash -= dt;
      if (m.dummy) {
        this.updateDummy(m, dt);
        continue;
      }
      if (m.curse && m.curse.t > 0) m.curse.t -= dt;
      if (m.sunder && m.sunder.t > 0) m.sunder.t -= dt;
      if (m.shieldT && (m.shieldT -= dt) <= 0) m.shield = m.shieldT = 0;
      if (m.invulnT && (m.invulnT -= dt) <= 0) m.invulnT = 0;
      if (m.burnT && (m.burnT -= dt) <= 0) m.burnT = 0;
      if (m.drainT && (m.drainT -= dt) <= 0) m.drainT = 0;
      // Far from the hero nothing stirs, apart from what is on its way home.
      if (!m.homeward && (Math.abs(m.x - p.x) > 32 || Math.abs(m.y - p.y) > 32)) continue;
      if (m.calm) continue;
      if (m.poison.t > 0) {
        m.poison.t -= dt;
        m.life -= m.poison.dps * dt;
        if (m.wyrm === 'fight' && m.life <= m.maxLife * (m.wyrmAngry ? YIELD_ANGRY : YIELD_AT)) {
          this.wyrmYields(m);
          continue;
        }
        if (m.life <= 0) {
          this.killMonster(m, 'melt');
          continue;
        }
      }
      if (m.knock.x || m.knock.y) {
        this.moveEntity(m, m.knock.x * dt, m.knock.y * dt, m.def.radius);
        m.knock.x *= Math.pow(0.02, dt);
        m.knock.y *= Math.pow(0.02, dt);
        if (Math.hypot(m.knock.x, m.knock.y) < 0.3) m.knock = { x: 0, y: 0 };
      }
      if (m.chill > 0) m.chill -= dt;
      if (m.def.slag) this.temper(m, dt);
      if (m.stun > 0) {
        m.stun -= dt;
        continue;
      }
      const slow = m.chill > 0 ? 0.5 : 1;
      m.atkCd -= dt * slow;
      m.abilityCd -= dt * slow;
      if (m.fleeT > 0) m.fleeT -= dt;
      if (shut && !inRect(shut, m) && !m.action && !m.charge && !m.sub && !m.thief) {
        m.alert = false;
        this.wander(m, dt);
        continue;
      }
      // Fight the player or a servant, whichever is clearly closer (or already engaged).
      const dp = Math.hypot(p.x - m.x, p.y - m.y);
      const foe = safe ? undefined : this.monsterFoe(m, dp);
      const tgt = foe ?? p;
      const dx = tgt.x - m.x;
      const dy = tgt.y - m.y;
      const d = Math.hypot(dx, dy) || 0.001;
      if (!m.alert && !safe) {
        // Monsters can't see far through a sandstorm either.
        const aggro = (foe ? 5 : m.rarity === 'boss' ? 9 : 7.5) * (1 - 0.4 * this.storm);
        if (d < aggro && lineOfSight(l, m, tgt)) {
          this.alertPack(m);
          if (m.rarity === 'boss') this.sound('roar');
        }
      }
      if (giveUp && !m.homeward && this.hasHome(a, m)) this.loseInterest(m);
      if (m.homeward) {
        // Seeing the hero again on the way puts it back in the fight.
        if (!m.alert) {
          this.goHome(m, dt, slow);
          continue;
        }
        m.homeward = undefined;
        m.homePath = undefined;
      }
      if (m.superId === 'corvin' && m.alert) this.tellOnce('corvin');
      if (m.superId === 'echo' && m.alert) this.tellOnce('echo');
      if (m.superId === 'unlit' && m.alert) {
        this.tellOnce('unlit');
        // The winter feeds while the ember is out.
        if (this.cold && this.ember <= 0 && !safe && m.life < m.maxLife) m.life = Math.min(m.maxLife, m.life + m.maxLife * 0.012 * dt);
      }
      if (m.invulnT) continue;
      if (m.thief) {
        if (m.alert && !safe) this.updateThief(m, dt);
        else this.wander(m, dt);
        continue;
      }
      if (m.def.phases && !m.illusion && this.advancePhase(m)) continue;
      if (m.def.ai === 'totem') {
        // A phylactery cannot move or strike. It rings.
        if (m.action) this.updateMonsterAction(m, dt * slow);
        else if (m.alert && !safe && m.abilityCd <= 0 && dp < 13) this.startToll(m);
        continue;
      }
      if (m.sub) {
        this.updateBurrow(m, dt, tgt);
        continue;
      }
      if (m.action) {
        this.updateMonsterAction(m, dt * slow);
        continue;
      }
      if (m.charge) {
        this.updateCharge(m, dt);
        continue;
      }
      if (!m.alert || safe) {
        this.wander(m, dt);
        continue;
      }
      const temper = m.def.slag ? ((m.heat ?? 0) >= SLAG_MOLTEN ? 1.35 : (m.heat ?? 0) <= SLAG_BRITTLE ? 0.7 : 1) : 1;
      const speed = m.speed * slow * temper * (m.def.ai !== 'bat' && this.inQuicksand(m) ? 0.6 : 1);
      if (m.def.mirage && !m.split && !m.illusion) {
        m.split = true;
        this.spawnIllusions(m, 2);
      }
      if (m.def.ai === 'burrow' && m.abilityCd <= 0 && d < 9) {
        m.sub = 1.8;
        m.abilityCd = this.rng.range(5, 7);
        continue;
      }
      if (m.mods.length && this.eliteTricks(m, tgt, d)) continue;
      if (m.def.support && m.abilityCd <= 0 && this.wardAlly(m)) continue;
      if (m.def.feeds && m.abilityCd <= 0 && this.feedOnCorpse(m, dt, speed)) continue;
      if (m.def.slam && m.abilityCd <= 0 && d < 4.5 && !m.illusion) {
        this.slam(m, tgt);
        continue;
      }
      if (m.def.tolls && m.abilityCd <= 0 && dp < 6 && !m.illusion && lineOfSight(l, m, p)) {
        this.startToll(m);
        continue;
      }
      if (m.def.ai === 'eater' && this.drinkEmber(m, dt, speed, dp)) continue;
      if (m.fleeT > 0) {
        this.moveEntity(m, (-dx / d) * speed * dt, (-dy / d) * speed * dt, m.def.radius);
        m.facing = Math.atan2(-dy, -dx);
        m.walk += dt * speed;
        continue;
      }
      if (m.def.ai === 'boss' && !m.illusion && m.abilityCd <= 0 && dp < 11 && lineOfSight(l, m, p)) {
        this.bossAbility(m, dp);
        continue;
      }
      const reach = m.def.radius + 0.3 + meleeRange(m);
      const ranged = m.def.ai === 'ranged' || m.def.ai === 'caster' || m.def.ai === 'hexer' || (m.def.ai === 'boss' && !!m.def.missile && d > 2.5);
      const los = d < 14 && lineOfSight(l, m, tgt);
      if (m.def.ai === 'hexer' && m.abilityCd <= 0 && this.tryRevive(m)) continue;
      if (ranged && los && d <= m.def.range + 1) {
        if (d < 3 && m.def.ai !== 'boss') {
          // Keep some distance from the player, but slowly enough that a hero on foot, even chilled, closes in.
          this.moveEntity(m, (-dx / d) * speed * RANGED_BACKOFF * dt, (-dy / d) * speed * RANGED_BACKOFF * dt, m.def.radius);
          m.walk += dt * speed;
          m.facing = Math.atan2(dy, dx);
          if (m.atkCd > 0) continue;
        }
        if (m.atkCd <= 0) {
          m.facing = Math.atan2(dy, dx);
          m.action = { t: 0, hitAt: 0.35, dur: 0.6, done: false, kind: m.def.ai === 'caster' ? 'cast' : 'shoot' };
          m.atkCd = 1 / m.def.attackRate + this.rng.range(0, 0.4);
        }
        continue;
      }
      if (d <= reach) {
        m.facing = Math.atan2(dy, dx);
        if (m.atkCd <= 0) {
          const windup = meleeWindup(m.def);
          m.action = { t: 0, hitAt: windup, dur: windup / MELEE_STRIKE_AT, done: false, kind: 'melee' };
          m.atkCd = Math.max(1 / m.def.attackRate, windup / MELEE_STRIKE_AT);
        }
        continue;
      }
      // Chase: straight line when visible and close, else follow the flow field.
      let tx = tgt.x;
      let ty = tgt.y;
      if (m.def.ai === 'bat') {
        const wob = Math.sin(this.time * 6 + m.id) * 1.5;
        tx += (-dy / d) * wob;
        ty += (dx / d) * wob;
      }
      if (!(los && d < 6)) {
        const n = a.flow.next(m.x, m.y);
        if (n) (tx = n.x), (ty = n.y);
        else if (!los) {
          this.wander(m, dt);
          continue;
        }
      }
      const mx = tx - m.x;
      const my = ty - m.y;
      const ml = Math.hypot(mx, my) || 1;
      this.moveEntity(m, (mx / ml) * speed * dt, (my / ml) * speed * dt, m.def.radius);
      m.facing = Math.atan2(my, mx);
      m.walk += dt * speed;
    }
    this.separate(this.minions.length ? [...a.monsters, ...this.minions] : a.monsters);
    a.monsters = a.monsters.filter((m) => !m.dead || m.deadT < 40);
  }

  /** The servant a monster should fight instead of the player, if any. */
  private monsterFoe(m: Monster, dp: number): Monster | undefined {
    if (!this.minions.length) return undefined;
    const cur = m.foe !== undefined ? this.minions.find((mi) => mi.id === m.foe && !mi.dead) : undefined;
    if (cur && Math.hypot(cur.x - m.x, cur.y - m.y) < Math.min(8, dp + 3)) return cur;
    let best: Monster | undefined;
    let bd = Math.min(8, dp - 0.75);
    for (const mi of this.minions) {
      if (mi.dead) continue;
      const d = Math.hypot(mi.x - m.x, mi.y - m.y) * (mi.ally === 'golem' || mi.ally === 'sentinel' ? 0.6 : mi.ally === 'furnace' ? 1.3 : 1);
      if (d < bd) (bd = d), (best = mi);
    }
    m.foe = best?.id;
    return best;
  }

  /** A monster made where it stands that can walk: what a level placed, not what was called up, built or hired. */
  private hasHome(a: AreaState, m: Monster): boolean {
    if (m.dead || m.calm || m.summoned || m.illusion || m.ally || m.fixed || m.thief || m.wyrm || m.def.ai === 'totem') return false;
    // A boss's hall keeps its own rule: what is in it goes back to its post, as hurt as it was, when the hero falls.
    if (a.arena?.sealed && inRect(a.arena.rect, m)) return false;
    return true;
  }

  /** Drops whatever it was doing and starts back to its post, unless it is there already and whole. */
  private loseInterest(m: Monster) {
    m.alert = false;
    m.foe = undefined;
    m.action = null;
    m.charge = undefined;
    m.sub = undefined;
    m.subStrike = undefined;
    m.fleeT = 0;
    m.wanderTo = null;
    m.homePath = undefined;
    m.homeRepath = 0;
    const home = Math.hypot(m.homeX - m.x, m.homeY - m.y) <= HOME_NEAR;
    m.homeward = !home ? 'walk' : this.mends(m) ? 'mend' : undefined;
  }

  /** Whether a monster back at its post still has wounds to mend. (A boss in a hall never gets here: it keeps its wounds.) */
  private mends(m: Monster): boolean {
    // A nemesis waits for the hero as they left it.
    return m.life < m.maxLife && !m.nemesis;
  }

  /** Walks back to its post at its own pace, then stands there and mends until it is whole. */
  private goHome(m: Monster, dt: number, slow: number) {
    const l = this.area.level;
    const d = Math.hypot(m.homeX - m.x, m.homeY - m.y);
    if (m.homeward === 'walk' && d <= HOME_NEAR) {
      m.homeward = this.mends(m) ? 'mend' : undefined;
      m.homePath = undefined;
      if (!m.homeward) return;
    } else if (m.homeward === 'mend' && d > HOME_NEAR * 2) m.homeward = 'walk';
    if (m.homeward === 'mend') {
      m.life = Math.min(m.maxLife, m.life + m.maxLife * HOME_MEND * dt);
      if (m.life >= m.maxLife) m.homeward = undefined;
      return;
    }
    m.homeRepath = (m.homeRepath ?? 0) - dt;
    if (!m.homePath?.length && m.homeRepath <= 0) {
      m.homeRepath = 1;
      m.homePath = findPath(l, m, { x: m.homeX, y: m.homeY });
    }
    const next = m.homePath?.[0] ?? { x: m.homeX, y: m.homeY };
    const dx = next.x - m.x;
    const dy = next.y - m.y;
    const dn = Math.hypot(dx, dy);
    if (dn < 0.35 && m.homePath?.length) {
      m.homePath.shift();
      return;
    }
    const speed = m.speed * slow * (m.def.ai !== 'bat' && this.inQuicksand(m) ? 0.6 : 1);
    const step = Math.min(dn, speed * dt);
    if (!this.moveEntity(m, (dx / (dn || 1)) * step, (dy / (dn || 1)) * step, m.def.radius)) m.homePath = undefined;
    m.facing = Math.atan2(dy, dx);
    m.walk += dt * speed;
  }

  /** What was walking home while the hero was away has got on with it: home and mending, if there was time. */
  private catchUpHomeward(a: AreaState, away: number) {
    for (const m of a.monsters) {
      if (m.dead || !m.homeward) continue;
      let t = away;
      if (m.homeward === 'walk') {
        // Corridors wind: a little longer than the straight line.
        const trip = (Math.hypot(m.homeX - m.x, m.homeY - m.y) * 1.3) / Math.max(0.1, m.speed);
        if (t < trip) continue;
        this.placeEntity(m, m.homeX, m.homeY, m.def.radius);
        m.homePath = undefined;
        m.homeward = this.mends(m) ? 'mend' : undefined;
        t -= trip;
      }
      if (!m.homeward) continue;
      m.life = Math.min(m.maxLife, m.life + m.maxLife * HOME_MEND * t);
      if (m.life >= m.maxLife) m.homeward = undefined;
    }
  }

  /** Whether a tile is too close to where the hero comes into this level (its entrance or its waypoint) for a monster to be put there. */
  private entryGuard(l: Level): (x: number, y: number) => boolean {
    const at = [this.arrivalNear(l, l.start)];
    if (l.waypoint) at.push(nearestFloor(l, { x: l.waypoint.x, y: l.waypoint.y + 1 }));
    const dists = at.map((q) => floodDistances(l, Math.floor(q.x), Math.floor(q.y)));
    return (x, y) =>
      at.some((q, i) => {
        const d = dists[i][idx(l, x, y)];
        return (d >= 0 && d <= ENTRY_CLEAR) || Math.hypot(x - q.x, y - q.y) <= ENTRY_CLEAR;
      });
  }

  private wander(m: Monster, dt: number) {
    m.wanderT -= dt;
    if (m.wanderT <= 0) {
      m.wanderT = this.rng.range(2, 5);
      const tx = m.homeX + this.rng.range(-3, 3);
      const ty = m.homeY + this.rng.range(-3, 3);
      m.wanderTo = isWalkable(this.area.level, tx, ty) ? { x: tx, y: ty } : null;
    }
    if (m.wanderTo) {
      const dx = m.wanderTo.x - m.x;
      const dy = m.wanderTo.y - m.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.2) return void (m.wanderTo = null);
      const sp = m.speed * 0.35;
      if (!this.moveEntity(m, (dx / d) * sp * dt, (dy / d) * sp * dt, m.def.radius)) m.wanderTo = null;
      m.facing = Math.atan2(dy, dx);
      m.walk += dt * sp;
    }
  }

  private separate(ms: Monster[]) {
    const p = this.player;
    const live = ms.filter((m) => !m.dead && Math.abs(m.x - p.x) < 20 && Math.abs(m.y - p.y) < 20);
    for (let i = 0; i < live.length; i++) {
      const a = live[i];
      for (let j = i + 1; j < live.length; j++) {
        const b = live[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.def.radius + b.def.radius;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / 2;
        // Two on the very same point have no line between them: part them along one fixed by who they are, so a heap spreads out rather than into a row.
        const ang = d ? 0 : (a.id + b.id) * GOLDEN_ANGLE;
        const ux = d ? dx / d : Math.cos(ang);
        const uy = d ? dy / d : Math.sin(ang);
        // Whatever is bolted down stays put, and the other one gives all the way.
        if (!a.fixed) this.moveEntity(a, -ux * push * (b.fixed ? 2 : 1), -uy * push * (b.fixed ? 2 : 1), a.def.radius);
        if (!b.fixed) this.moveEntity(b, ux * push * (a.fixed ? 2 : 1), uy * push * (a.fixed ? 2 : 1), b.def.radius);
      }
      if (a.fixed) continue;
      // Monsters do not stand inside the player.
      const dx = a.x - p.x;
      const dy = a.y - p.y;
      const min = a.def.radius + 0.3;
      const d = Math.hypot(dx, dy);
      if (d >= min || p.dead) continue;
      if (d >= OVERLAP) this.moveEntity(a, (dx / d) * (min - d), (dy / d) * (min - d), a.def.radius);
      // On the hero's own spot (or near enough) there is no way out to push along, and an arrow loosed from there flies past it: step out a fixed way, the first one a wall leaves open.
      else for (const [ux, uy] of NUDGE) if (this.moveEntity(a, ux * (min - d), uy * (min - d), a.def.radius)) break;
    }
  }

  private updateMonsterAction(m: Monster, dt: number) {
    const act = m.action!;
    const p = this.player;
    act.t += dt;
    if (act.kind === 'toll') {
      if (!act.done && act.t >= act.hitAt) {
        act.done = true;
        this.ringBell(m);
      }
      if (act.t >= act.dur) m.action = null;
      return;
    }
    if (!act.done && act.t >= act.hitAt && m.illusion) act.done = true;
    if (!act.done && act.t >= act.hitAt) {
      act.done = true;
      const foe = m.foe !== undefined ? this.minions.find((mi) => mi.id === m.foe && !mi.dead) : undefined;
      const reach = m.def.radius + 0.3 + meleeRange(m) + 0.5;
      if (act.kind === 'melee' && foe && Math.hypot(foe.x - m.x, foe.y - m.y) <= reach + foe.def.radius) {
        const dmg = elemDamage(m.def.element ?? 'phys', roll(this.rng, m.dmgMin, m.dmgMax));
        if (m.mods.includes('fireEnch')) dmg.fire += (m.dmgMin + m.dmgMax) * 0.4;
        this.damageMinion(foe, dmg, { ar: m.ar, level: m.level });
      } else if (act.kind === 'melee') {
        if (Math.hypot(p.x - m.x, p.y - m.y) <= reach) {
          const molten = m.def.slag && (m.heat ?? 0) >= SLAG_MOLTEN ? 1.5 : 1;
          const dmg = elemDamage(m.def.element ?? 'phys', roll(this.rng, m.dmgMin, m.dmgMax) * molten);
          if (m.def.element && m.def.element !== 'phys') {
            dmg.phys = dmg[m.def.element] * 0.5;
            dmg[m.def.element] *= 0.5;
          }
          if (m.mods.includes('fireEnch')) dmg.fire += (m.dmgMin + m.dmgMax) * 0.4;
          if (m.mods.includes('coldEnch')) dmg.cold += (m.dmgMin + m.dmgMax) * 0.3;
          this.damagePlayer(dmg, { ar: m.ar, level: m.level, melee: true, source: m });
        }
      } else {
        const ms = m.def.missile!;
        const aim = foe ?? p;
        const ang = Math.atan2(aim.y - m.y, aim.x - m.x) + this.rng.range(-0.06, 0.06);
        const dmg = elemDamage(ms.element, roll(this.rng, m.dmgMin, m.dmgMax));
        this.spawnProjectile({
          x: m.x, y: m.y, ang, speed: ms.speed, ttl: 1.6, owner: 'monster', dmg, kind: ms.kind, radius: 0.3,
          ar: ms.element === 'phys' ? m.ar : undefined, srcLevel: m.level, srcId: m.id,
        });
        if (ms.element === 'phys') this.sound('bow', m);
      }
    }
    if (act.t >= act.dur) m.action = null;
  }

  private tryRevive(m: Monster): boolean {
    const corpse = this.area.monsters.find((o) => o.dead && !o.used && o.def.id === 'imp' && o.revived < 2 && o.deadT > 1.5 && o.deadT < 30 && Math.hypot(o.x - m.x, o.y - m.y) < 7);
    if (!corpse) return false;
    m.abilityCd = 5;
    corpse.dead = false;
    corpse.life = corpse.maxLife;
    corpse.revived++;
    corpse.alert = true;
    corpse.summoned = true;
    corpse.xp = Math.floor(corpse.xp / 2);
    this.fx({ kind: 'revive', x: corpse.x, y: corpse.y, dur: 0.7 });
    this.sound('fire');
    return true;
  }

  private bossAbility(m: Monster, d: number) {
    const abilities = m.abilities ?? m.def.abilities ?? [];
    const pick = this.rng.pick(abilities);
    const p = this.player;
    m.abilityCd = this.rng.range(4, 7);
    const dmg = (el: Element, k = 1) => elemDamage(el, roll(this.rng, m.dmgMin, m.dmgMax) * k);
    // Telegraph the big moves with a flash in their colour.
    const flash = ({
      nova_fire: '#ff6020', nova_cold: '#60b0ff', fire_spread: '#ff8030', meteor_rain: '#ff3010', summon_imps: '#b040ff', summon_skeletons: '#b040ff', charge: '',
      poison_spray: '#70c030', summon_scarabs: '#40b0a0', burrow_strike: '', summon_kites: '#806050', corpse_feast: '#a02020', sun_lance: '#ffc040',
      summon_mummies: '#d8c890', raise_dead: '#d8c890', mirage_split: '#ffe0a0', summon_acolytes: '#ffc040', noon_burst: '#fff0c0',
      ice_lance: '#80c8ff', summon_thralls: '#80c8ff', summon_eaters: '#6040a0', cold_snap: '#d8f0ff', snuff: '#101828', frost_rain: '#80c8ff', toll: '#c8a860',
      breath: '#ff9030', buffet: '', take_wing: '#ffd070',
    } satisfies Record<BossAbility, string>)[pick];
    if (flash) this.emit({ type: 'flash', color: flash, a: 0.22 });
    switch (pick) {
      case 'nova_fire':
      case 'nova_cold': {
        const el = pick === 'nova_fire' ? 'fire' : 'cold';
        for (let i = 0; i < 18; i++) {
          this.spawnProjectile({
            x: m.x, y: m.y, ang: (i / 18) * TAU, speed: 6, ttl: 1.5, owner: 'monster', dmg: dmg(el, 0.6),
            kind: el === 'fire' ? 'm_fire' : 'm_cold', radius: 0.3, srcLevel: m.level, srcId: m.id,
          });
        }
        this.sound('nova', m);
        break;
      }
      case 'fire_spread': {
        const base = Math.atan2(p.y - m.y, p.x - m.x);
        for (let i = -2; i <= 2; i++) {
          this.spawnProjectile({
            x: m.x, y: m.y, ang: base + i * 0.22, speed: 8, ttl: 1.6, owner: 'monster', dmg: dmg('fire', 0.8), kind: 'm_fireball',
            radius: 0.4, explode: 1.4, srcLevel: m.level, srcId: m.id,
          });
        }
        this.sound('fire', m);
        break;
      }
      case 'summon_imps':
      case 'summon_skeletons':
      case 'summon_scarabs':
      case 'summon_kites':
      case 'summon_mummies':
      case 'summon_acolytes':
      case 'summon_thralls':
      case 'summon_eaters': {
        const kind = {
          summon_imps: 'imp', summon_skeletons: 'skeleton', summon_scarabs: 'scarab', summon_kites: 'kite', summon_mummies: 'mummy', summon_acolytes: 'acolyte',
          summon_thralls: 'rime_thrall', summon_eaters: 'hearth_eater',
        }[pick];
        const alive = this.area.monsters.filter((o) => !o.dead && o.summoned && !o.def.abilities).length;
        if (alive >= 8) {
          m.abilityCd = 1;
          break;
        }
        for (let i = 0; i < (pick === 'summon_eaters' ? 2 : 3); i++) {
          const s = nearestFloor(this.area.level, { x: m.x + this.rng.range(-2, 2), y: m.y + this.rng.range(-2, 2) });
          const sm = this.spawnMonster(this.area, kind, s.x + 0.5, s.y + 0.5, 'normal', { packId: m.packId, level: m.level - 1 });
          sm.alert = true;
          sm.summoned = true;
          this.fx({ kind: 'revive', x: sm.x, y: sm.y, dur: 0.7 });
        }
        this.sound('roar', m);
        break;
      }
      case 'charge': {
        if (d < 2.5 || d > 9) {
          m.abilityCd = 1;
          break;
        }
        m.charge = { dx: (p.x - m.x) / d, dy: (p.y - m.y) / d, t: Math.min(1, d / (m.speed * 3.2)), hit: false };
        this.sound('roar', m);
        break;
      }
      case 'poison_spray': {
        const base = Math.atan2(p.y - m.y, p.x - m.x);
        for (let i = -3; i <= 3; i++) {
          this.spawnProjectile({ x: m.x, y: m.y, ang: base + i * 0.17, speed: 7.5, ttl: 1.5, owner: 'monster', dmg: dmg('poison', 0.8), kind: 'm_poison', radius: 0.3, srcLevel: m.level, srcId: m.id });
        }
        this.sound('cold', m);
        break;
      }
      case 'burrow_strike':
        m.sub = 1.5;
        m.subStrike = true;
        m.abilityCd = this.rng.range(6, 9);
        break;
      case 'corpse_feast': {
        const corpses = this.area.monsters.filter((o) => o.dead && !o.used && !o.illusion && Math.hypot(o.x - m.x, o.y - m.y) < 10).slice(0, 8);
        if (!corpses.length) {
          m.abilityCd = 1;
          break;
        }
        for (const o of corpses) {
          o.used = true;
          this.fx({ kind: 'gore', x: o.x, y: o.y, dur: 0.6 });
        }
        m.life = Math.min(m.maxLife, m.life + m.maxLife * 0.05 * corpses.length);
        this.floatText(m.x, m.y, 'Feasts', '#d04040', 18);
        this.sound('roar', m);
        break;
      }
      case 'sun_lance': {
        const ang = Math.atan2(p.y - m.y, p.x - m.x);
        for (let i = 1; i <= 8; i++) {
          const x = m.x + Math.cos(ang) * i * 1.2;
          const y = m.y + Math.sin(ang) * i * 1.2;
          if (!isWalkable(this.area.level, x, y)) break;
          const delay = 0.75 + i * 0.05;
          this.area.hazards.push({ x, y, t: 0, delay, dur: 0.05, radius: 1, dmg: dmg('fire', 0.5), owner: 'monster', src: m, burnDps: 0, srcLevel: m.level, fired: false, quiet: true });
          this.fx({ kind: 'meteor_mark', x, y, dur: delay, r: 1 });
        }
        this.sound('fire', m);
        break;
      }
      case 'ice_lance': {
        const ang = Math.atan2(p.y - m.y, p.x - m.x);
        for (let i = 1; i <= 9; i++) {
          const x = m.x + Math.cos(ang) * i * 1.2;
          const y = m.y + Math.sin(ang) * i * 1.2;
          if (!isWalkable(this.area.level, x, y)) break;
          const delay = 0.75 + i * 0.05;
          this.area.hazards.push({ x, y, t: 0, delay, dur: 0.05, radius: 1, dmg: dmg('cold', 0.55), owner: 'monster', src: m, burnDps: 0, srcLevel: m.level, fired: false, quiet: true, cold: true });
          this.fx({ kind: 'frost_mark', x, y, dur: delay, r: 1 });
        }
        this.sound('cold', m);
        break;
      }
      case 'frost_rain': {
        for (let i = 0; i < 4; i++) {
          const x = p.x + this.rng.range(-3, 3);
          const y = p.y + this.rng.range(-3, 3);
          const delay = 1.1 + i * 0.25;
          this.area.hazards.push({ x, y, t: 0, delay, dur: 3, radius: 1.7, dmg: dmg('cold', 0.9), owner: 'monster', src: m, burnDps: m.dmgMax * 0.25, srcLevel: m.level, fired: false, cold: true });
          this.fx({ kind: 'frost_mark', x, y, dur: delay, r: 1.7 });
        }
        this.sound('cold', m);
        break;
      }
      case 'toll': {
        // Two tolls, a breath apart: roll through the first and be ready for the second.
        const a = this.area;
        this.startToll(m);
        this.addTimer(1.55, () => {
          if (!m.dead && this.area === a && !m.invulnT) this.ringBell(m);
        });
        break;
      }
      case 'cold_snap':
        this.coldSnap(m);
        break;
      case 'snuff':
        this.snuff(m);
        break;
      case 'raise_dead': {
        const dead = this.area.monsters.filter((o) => o.dead && !o.used && o.def.id === 'mummy' && Math.hypot(o.x - m.x, o.y - m.y) < 10).slice(0, 5);
        if (!dead.length) {
          m.abilityCd = 1;
          break;
        }
        for (const o of dead) {
          o.summoned = true;
          o.xp = 0;
          this.reviveMonster(o, 0.6);
        }
        break;
      }
      case 'mirage_split':
        this.spawnIllusions(m, 2);
        break;
      case 'breath': {
        // A fan of fire, marked on the ground before it lands: three lines widening as they go, and the ground burns after.
        const base = Math.atan2(p.y - m.y, p.x - m.x);
        m.facing = base;
        for (const off of [-0.34, 0, 0.34]) {
          for (let i = 1; i <= 7; i++) {
            const x = m.x + Math.cos(base + off) * (1 + i * 1.25);
            const y = m.y + Math.sin(base + off) * (1 + i * 1.25);
            if (!isWalkable(this.area.level, x, y)) break;
            const delay = 0.85 + i * 0.06;
            const radius = 0.9 + i * 0.08;
            this.area.hazards.push({ x, y, t: 0, delay, dur: 1.6, radius, dmg: dmg('fire', 0.7), owner: 'monster', src: m, burnDps: m.dmgMax * 0.2, srcLevel: m.level, fired: false, quiet: true });
            this.fx({ kind: 'meteor_mark', x, y, dur: delay, r: radius });
          }
        }
        m.action = { t: 0, hitAt: 0.85, dur: 1.5, done: true, kind: 'cast' };
        this.sound('roar', m);
        break;
      }
      case 'buffet': {
        // One beat of the wings: whatever is close is hurt a little and thrown a long way.
        if (d > 5.5) {
          m.abilityCd = 1;
          break;
        }
        const ux = (p.x - m.x) / d;
        const uy = (p.y - m.y) / d;
        this.fx({ kind: 'wave', x: m.x, y: m.y, dur: 0.45, r: 5.5, ang: Math.atan2(uy, ux) });
        this.fx({ kind: 'dust', x: p.x, y: p.y, dur: 0.6 });
        this.emit({ type: 'shake', amount: 7 });
        this.sound('boom', m);
        this.damagePlayer(dmg('phys', 0.45), { level: m.level, source: m });
        p.action = null;
        p.intent = null;
        for (let i = 0; i < 9; i++) this.addTimer(i * 0.025, () => void (!p.dead && this.area.def.id === WYRM_AREA && this.moveEntity(p, ux * 0.5, uy * 0.5, 0.3)));
        for (const mi of this.minions) if (!mi.dead && Math.hypot(mi.x - m.x, mi.y - m.y) < 5.5) this.damageMinion(mi, dmg('phys', 0.45), { level: m.level });
        break;
      }
      case 'take_wing': {
        // Up into the dark of the cave. He cannot be reached, fire comes down where the hero stands, and then so does he.
        m.sub = 3.4;
        m.subStrike = true;
        m.abilityCd = this.rng.range(7, 10);
        const a = this.area;
        for (let i = 0; i < 4; i++) {
          this.addTimer(0.4 + i * 0.6, () => {
            if (this.area !== a || !m.sub || m.wyrm !== 'fight') return;
            a.hazards.push({ x: p.x, y: p.y, t: 0, delay: 0.75, dur: 1.5, radius: 1.5, dmg: dmg('fire', 0.8), owner: 'monster', src: m, burnDps: m.dmgMax * 0.2, srcLevel: m.level, fired: false });
            this.fx({ kind: 'meteor_mark', x: p.x, y: p.y, dur: 0.75, r: 1.5 });
          });
        }
        this.sound('roar', m);
        break;
      }
      case 'noon_burst':
        this.noonBurst(m);
        break;
      case 'meteor_rain': {
        for (let i = 0; i < 3; i++) {
          const x = p.x + this.rng.range(-2.5, 2.5);
          const y = p.y + this.rng.range(-2.5, 2.5);
          this.area.hazards.push({ x, y, t: 0, delay: 1.3 + i * 0.3, dur: 2, radius: 1.8, dmg: dmg('fire', 1.2), owner: 'monster', src: m, burnDps: m.dmgMax * 0.3, srcLevel: m.level, fired: false });
          this.fx({ kind: 'meteor_mark', x, y, dur: 1.3 + i * 0.3, r: 1.8 });
        }
        this.sound('fire', m);
        break;
      }
    }
  }

  /** Enters the next boss phase once life has fallen far enough. Returns true while transforming. */
  private advancePhase(m: Monster): boolean {
    const next = m.def.phases![m.phase ?? 0];
    if (!next || m.life / m.maxLife > next.at) return false;
    m.phase = (m.phase ?? 0) + 1;
    m.abilities = next.abilities;
    if (next.shape) m.shape = next.shape;
    if (next.color) m.color = next.color;
    if (next.name) m.name = next.name;
    m.action = null;
    m.charge = undefined;
    m.invulnT = 1.6;
    m.abilityCd = 2;
    if (next.phylactery) this.spawnPhylactery(m);
    this.msg(next.line, '#ffd870');
    this.fx({ kind: 'revive', x: m.x, y: m.y, dur: 1.2 });
    this.emit({ type: 'flash', color: m.color ?? m.def.color, a: 0.35 });
    this.emit({ type: 'shake', amount: 10 });
    this.sound('roar');
    return true;
  }

  private updateBurrow(m: Monster, dt: number, tgt: { x: number; y: number }) {
    const before = m.sub!;
    m.sub = before - dt;
    const WARNING = 0.6;
    const strike = !!m.subStrike;
    if (before > WARNING) {
      const dx = tgt.x - m.x;
      const dy = tgt.y - m.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = m.speed * (strike ? 3 : 2) * dt;
      if (d > 0.4) this.moveEntity(m, (dx / d) * sp, (dy / d) * sp, m.def.radius);
      if (!m.def.flies && Math.floor(before * 9) !== Math.floor(m.sub * 9)) this.fx({ kind: 'dust', x: m.x, y: m.y, dur: 0.7 });
      if (m.sub <= WARNING) this.fx({ kind: 'meteor_mark', x: m.x, y: m.y, dur: WARNING, r: strike ? 2.2 : 1.6 });
    }
    if (m.sub > 0) return;
    m.sub = undefined;
    m.subStrike = undefined;
    m.atkCd = 0.7;
    const r = strike ? 2.2 : 1.6;
    this.fx({ kind: 'slam', x: m.x, y: m.y, dur: 0.45, r });
    this.fx({ kind: 'dust', x: m.x, y: m.y, dur: 0.9 });
    this.emit({ type: 'shake', amount: strike ? 9 : 5 });
    this.sound('boom');
    const dmg = elemDamage(m.def.element ?? 'phys', roll(this.rng, m.dmgMin, m.dmgMax) * (strike ? 1.6 : 1.25));
    if (strike) this.heavyBlow(m, m.x, m.y);
    const p = this.player;
    if (Math.hypot(p.x - m.x, p.y - m.y) < r + 0.3) this.damagePlayer(dmg, { level: m.level, source: m });
    for (const mi of this.minions) if (!mi.dead && Math.hypot(mi.x - m.x, mi.y - m.y) < r + mi.def.radius) this.damageMinion(mi, dmg, { level: m.level });
  }

  /** Puts a shield on a nearby ally. The caster has to die first or the ward keeps coming. */
  private wardAlly(m: Monster): boolean {
    const ally = this.area.monsters.find((o) => !o.dead && o !== m && !o.illusion && !o.shield && o.alert && Math.hypot(o.x - m.x, o.y - m.y) < 7);
    if (!ally) return false;
    ally.shield = ally.maxLife * 0.45;
    ally.shieldT = 7;
    m.abilityCd = this.rng.range(3.5, 5.5);
    this.fx({ kind: 'revive', x: ally.x, y: ally.y, dur: 0.6 });
    this.sound('portal');
    return true;
  }

  private feedOnCorpse(m: Monster, dt: number, speed: number): boolean {
    const near = this.area.monsters.filter((o) => o.dead && !o.used && !o.illusion && o.deadT > 0.4 && Math.hypot(o.x - m.x, o.y - m.y) < 6);
    if (!near.length) return false;
    const c = near.reduce((a, b) => (Math.hypot(a.x - m.x, a.y - m.y) <= Math.hypot(b.x - m.x, b.y - m.y) ? a : b));
    const dx = c.x - m.x;
    const dy = c.y - m.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.6) {
      c.used = true;
      m.life = Math.min(m.maxLife, m.life + m.maxLife * 0.4);
      m.abilityCd = 3;
      this.fx({ kind: 'gore', x: c.x, y: c.y, dur: 0.6 });
      return true;
    }
    this.moveEntity(m, (dx / d) * speed * dt, (dy / d) * speed * dt, m.def.radius);
    m.facing = Math.atan2(dy, dx);
    m.walk += dt * speed;
    return true;
  }

  private slam(m: Monster, tgt: { x: number; y: number }) {
    const delay = 0.95;
    this.area.hazards.push({ x: tgt.x, y: tgt.y, t: 0, delay, dur: 0.05, radius: 2, dmg: elemDamage('phys', roll(this.rng, m.dmgMin, m.dmgMax) * 1.5), owner: 'monster', src: m, burnDps: 0, srcLevel: m.level, fired: false });
    this.fx({ kind: 'meteor_mark', x: tgt.x, y: tgt.y, dur: delay, r: 2 });
    m.action = { t: 0, hitAt: delay, dur: delay + 0.2, done: true, kind: 'melee' };
    m.facing = Math.atan2(tgt.y - m.y, tgt.x - m.x);
    m.abilityCd = this.rng.range(4.5, 6.5);
  }

  private spawnIllusions(m: Monster, n: number) {
    const a = this.area;
    for (let i = 0; i < n; i++) {
      const ang = this.rng.range(0, TAU);
      const s = nearestFloor(a.level, { x: m.x + Math.cos(ang) * 2.5, y: m.y + Math.sin(ang) * 2.5 });
      const c = this.spawnMonster(a, m.def.id, s.x + 0.5, s.y + 0.5, m.rarity, { packId: m.packId, level: m.level, name: m.name });
      Object.assign(c, { illusion: true, ownerId: m.id, split: true, summoned: true, alert: true, life: 1, maxLife: 1, xp: 0, shape: m.shape, color: m.color });
      this.fx({ kind: 'teleport', x: c.x, y: c.y, dur: 0.5 });
    }
    this.sound('portal');
  }

  private dispelIllusion(m: Monster) {
    m.dead = true;
    m.life = 0;
    m.used = true;
    m.action = null;
    m.deadT = 99;
    this.fx({ kind: 'teleport', x: m.x, y: m.y, dur: 0.4 });
  }

  private reviveMonster(m: Monster, lifeK: number) {
    m.dead = false;
    m.deadT = 0;
    m.deathKind = undefined;
    m.life = m.maxLife * lifeK;
    m.alert = true;
    m.action = null;
    this.fx({ kind: 'revive', x: m.x, y: m.y, dur: 0.7 });
    this.sound('fire');
  }

  /** Three pools of shade appear. A moment later, the noon burns anyone outside them. */
  private noonBurst(m: Monster) {
    const a = this.area;
    const p = this.player;
    const R = 2;
    const DELAY = 2.7;
    m.abilityCd = 8;
    // Measured by walking distance: a pool behind a wall could never be reached in time.
    const l = a.level;
    const dist = floodDistances(l, Math.floor(p.x), Math.floor(p.y));
    const reachable: Point[] = [];
    for (let y = 0; y < l.h; y++)
      for (let x = 0; x < l.w; x++) {
        const d = dist[idx(l, x, y)];
        if (d >= 3 && d <= 8) reachable.push({ x: x + 0.5, y: y + 0.5 });
      }
    const spots: Point[] = [];
    for (const s of this.rng.shuffle(reachable)) {
      if (spots.every((o) => Math.hypot(o.x - s.x, o.y - s.y) > R * 1.8)) spots.push(s);
      if (spots.length === 3) break;
    }
    if (!spots.length) spots.push({ x: p.x, y: p.y });
    for (const s of spots) this.fx({ kind: 'shade_mark', ...s, dur: DELAY, r: R });
    this.msg('Find the shade!', '#ffd870', 'noon');
    this.sound('roar');
    this.addTimer(DELAY, () => {
      if (m.dead || this.area !== a || p.dead) return;
      this.emit({ type: 'flash', color: '#fff4d0', a: 0.7 });
      this.emit({ type: 'shake', amount: 12 });
      this.sound('boom');
      if (!spots.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < R + 0.3)) this.damagePlayer(elemDamage('fire', this.stats.maxLife * 0.6), { level: m.level, source: m });
    });
  }

  // ---------------------------------------------------------------- warmth

  /** How warm it is at a spot: 1 beside a fire, less beside something that is merely burning, 0 in the open cold. */
  warmthAt(x: number, y: number): number {
    const a = this.area;
    for (const o of a.objects) if (o.kind === 'brazier' && o.used && Math.hypot(o.x - x, o.y - y) <= BRAZIER_RADIUS) return 1;
    for (const h of a.hazards) if (h.fired && !h.cold && h.burnDps > 0 && Math.hypot(h.x - x, h.y - y) <= h.radius + 1) return 1;
    // A Forgewright's furnace is a fire like any other, and a smith running hot is warm company.
    for (const mi of this.minions) if (mi.ally === 'furnace' && !mi.dead && Math.hypot(mi.x - x, mi.y - y) <= mi.built!.pr.radius!) return 1;
    if (this.player.heat >= HEAT_SLAG && Math.hypot(this.player.x - x, this.player.y - y) <= 1.5) return 0.5;
    // An Ember-Keeper carries a coal of their own.
    for (const mi of this.minions) if (mi.def.id === 'hire_mage' && !mi.dead && Math.hypot(mi.x - x, mi.y - y) <= 2) return 0.5;
    for (const m of a.monsters) {
      if (m.dead || m.sub || m.calm) continue;
      const hot = (m.burnT ?? 0) > 0 || (m.heat ?? 0) >= SLAG_MOLTEN || m.mods.includes('fireEnch');
      if (hot && Math.hypot(m.x - x, m.y - y) <= 2.6 + m.def.radius) return 0.5;
    }
    return 0;
  }

  /** Fire of the hero's own making (spells, burning blades, the burning dead) puts a little heat back in the ember. */
  feedEmber(amount: number) {
    if (this.cold) this.ember = Math.min(1, this.ember + amount);
  }

  /**
   * The ember burns down in the cold, faster in a whiteout, and is fed by standing near fire. While it has any heat
   * the hero is warm. Once it is out, frostbite builds: past half it slows, and when full it wounds until a fire is found.
   */
  private updateWarmth(dt: number) {
    const p = this.player;
    if (!this.cold || p.dead) {
      this.nearFire = false;
      if (!this.cold) (this.ember = Math.min(1, this.ember + dt)), (this.frost = Math.max(0, this.frost - dt));
      return;
    }
    const fire = this.warmthAt(p.x, p.y);
    this.nearFire = fire > 0;
    const was = this.ember;
    if (fire > 0) this.ember = Math.min(1, this.ember + 0.45 * fire * dt);
    else this.ember = Math.max(0, this.ember - (dt / EMBER_TIME) * (1 + 2.5 * this.storm));
    if (was >= EMBER_LOW && this.ember < EMBER_LOW && this.ember > 0) this.msg('The ember burns low. Find a fire or a brazier.', '#a8e0ff', 'ember_low');
    if (was > 0 && this.ember <= 0) {
      this.msg('The ember gutters. Find a fire!', '#a8e0ff', 'ember');
      this.sound('snuff');
    }
    if (this.ember > 0 || fire > 0) {
      this.frost = Math.max(0, this.frost - dt / 3);
      return;
    }
    const before = this.frost;
    this.frost = Math.min(1, this.frost + dt / FROST_TIME);
    if (before <= 0.5 && this.frost > 0.5) this.msg('Frostbite is setting in', '#a8e0ff', 'frost');
    if (this.frost >= 1) {
      if (before < 1) this.msg('You are freezing. Get to a fire!', '#ff8a6a', 'freeze');
      p.life -= this.stats.maxLife * 0.04 * dt;
      p.hurt = Math.max(p.hurt, 0.08);
      if (p.life <= 0) {
        this.recordHit('Frostbite', [], this.stats.maxLife * 0.04, 'cold');
        this.die('Frozen to death');
      }
    }
  }

  private lightBrazier(o: WorldObject) {
    if (o.used) return;
    o.used = true;
    this.ember = Math.max(this.ember, 0.5);
    this.fx({ kind: 'kindle', x: o.x, y: o.y, dur: 0.8, r: BRAZIER_RADIUS });
    this.sound('kindle');
    const a = this.area;
    if (a.def.quest === 'beacons' && this.questState('beacons') === 'active') {
      const left = a.objects.filter((b) => b.kind === 'brazier' && !b.used).length;
      if (left) return this.msg(`${left} ${left === 1 ? 'beacon' : 'beacons'} still dark`, '#ffb060');
      this.setQuest('beacons', 'done');
      this.emit({ type: 'announce', text: 'The Ember Road is lit', sub: 'Return to Wren', color: '#ffb060' });
      this.sound('quest');
    }
  }

  private snuffBrazier(o: WorldObject) {
    if (!o.used) return;
    o.used = false;
    this.fx({ kind: 'snuff', x: o.x, y: o.y, dur: 0.6, r: 1.5 });
  }

  /** Braziers still dark in Rimefall Pass while the quest to light them is open. */
  unlitBeacons(): WorldObject[] {
    const a = this.area;
    if (a.def.quest !== 'beacons' || this.questState('beacons') !== 'active') return [];
    return a.objects.filter((o) => o.kind === 'brazier' && !o.used);
  }

  /** Stokes or cools a Slag Golem: firelight makes it molten, and otherwise it drifts back to plain slag. */
  private temper(m: Monster, dt: number) {
    let h = m.heat ?? 0;
    const a = this.area;
    const fire = a.objects.some((o) => o.kind === 'brazier' && o.used && Math.hypot(o.x - m.x, o.y - m.y) <= BRAZIER_RADIUS - 1)
      || a.hazards.some((z) => z.fired && !z.cold && z.burnDps > 0 && Math.hypot(z.x - m.x, z.y - m.y) <= z.radius);
    if (fire) h = Math.min(1, h + 0.35 * dt);
    else if (a.def.blizzard && this.storm > 0.5) h = Math.max(-1, h - 0.3 * dt);
    else if (h > 0) h = Math.max(0, h - 0.1 * dt);
    else if (h < 0) h = Math.min(0, h + 0.09 * dt);
    m.heat = h;
  }

  /**
   * A Hearth-Eater in sight of the hero stands off and drinks the ember, and once it is dry, the hero. It cannot
   * drink from anyone standing in firelight: then it has to come in close and claw like anything else.
   */
  private drinkEmber(m: Monster, dt: number, _speed: number, dp: number): boolean {
    const p = this.player;
    if (this.nearFire || dp > m.def.range || !lineOfSight(this.area.level, m, p)) return false;
    m.facing = Math.atan2(p.y - m.y, p.x - m.x);
    m.drainT = 0.25;
    const dry = !this.cold || this.ember <= 0;
    if (this.cold) this.ember = Math.max(0, this.ember - 0.11 * dt);
    if (m.atkCd <= 0) {
      m.atkCd = 1 / m.def.attackRate;
      m.life = Math.min(m.maxLife, m.life + m.maxLife * 0.05);
      if (dry) this.damagePlayer(elemDamage('cold', roll(this.rng, m.dmgMin, m.dmgMax) * 0.7), { level: m.level, source: m });
    }
    return true;
  }

  /** Raises the bell. The toll itself comes at the end of the wind-up. */
  private startToll(m: Monster) {
    const windup = 0.85;
    m.action = { t: 0, hitAt: windup, dur: windup + 0.3, done: false, kind: 'toll' };
    if (m.def.ai !== 'boss') m.abilityCd = m.def.ai === 'totem' ? this.rng.range(3.6, 4.6) : this.rng.range(5, 7.5);
    this.fx({ kind: 'toll_mark', x: m.x, y: m.y, dur: windup, r: 1.8 });
  }

  private ringBell(m: Monster) {
    const far = m.def.ai !== 'melee';
    this.area.rings.push({
      x: m.x, y: m.y, r: 0.4, speed: 6.5, max: far ? 11 : 7.5, dmg: elemDamage('phys', roll(this.rng, m.dmgMin, m.dmgMax) * 1.3),
      srcLevel: m.level, src: m, passed: false, hit: new Set(),
    });
    this.emit({ type: 'shake', amount: 3 });
    this.sound('bell', m);
  }

  /** The rings spread, and strike whoever they pass over once. Nothing can be hit mid-roll, so they can be rolled through. */
  private updateRings(dt: number) {
    const a = this.area;
    if (!a.rings.length) return;
    const p = this.player;
    for (const g of a.rings) {
      const prev = g.r;
      g.r += g.speed * dt;
      const d = Math.hypot(p.x - g.x, p.y - g.y);
      if (!g.passed && d <= g.r + 0.2) {
        g.passed = true;
        if (!p.dead && !this.inTown && d >= prev - 0.6 && lineOfSight(a.level, g, p)) {
          if (p.action?.kind === 'dodge') this.floatText(p.x, p.y, 'Rolled through', '#9bd39b');
          else if (this.damagePlayer(g.dmg, { level: g.srcLevel, source: g.src })) this.emit({ type: 'shake', amount: 6 });
        }
      }
      for (const mi of this.minions) {
        if (mi.dead || g.hit.has(mi.id) || Math.hypot(mi.x - g.x, mi.y - g.y) > g.r) continue;
        g.hit.add(mi.id);
        this.damageMinion(mi, { ...g.dmg, phys: g.dmg.phys * 0.5 }, { level: g.srcLevel });
      }
    }
    a.rings = a.rings.filter((g) => g.r < g.max);
  }

  /** Corvane hides behind his phylactery: across the room, ringing, and he cannot be hurt until it is broken. */
  private spawnPhylactery(m: Monster) {
    const a = this.area;
    const p = this.player;
    const c = a.level.spots.boss ? { x: a.level.spots.boss.x + 0.5, y: a.level.spots.boss.y + 0.5 } : m;
    // Opposite the hero across the chamber, so getting to it means crossing its tolls.
    const ang = Math.atan2(c.y - p.y, c.x - p.x) || 0;
    const s = nearestFloor(a.level, { x: c.x + Math.cos(ang) * 4.5, y: c.y + Math.sin(ang) * 4.5 });
    const ph = this.spawnMonster(a, 'phylactery', s.x + 0.5, s.y + 0.5, 'normal', { packId: m.packId, level: m.level });
    ph.alert = true;
    ph.summoned = true;
    ph.abilityCd = 2.2;
    m.wardId = ph.id;
    this.fx({ kind: 'teleport', x: ph.x, y: ph.y, dur: 0.6 });
    this.msg('Break the phylactery!', '#8ac8ff');
  }

  /** Every lit brazier is marked. A moment later the cold strikes anyone not standing by one, and puts out the ones that sheltered them. */
  private coldSnap(m: Monster) {
    const a = this.area;
    const p = this.player;
    const DELAY = 2.8;
    const near = a.objects.filter((o) => o.kind === 'brazier' && Math.hypot(o.x - m.x, o.y - m.y) < 18);
    if (!near.length) {
      m.abilityCd = 1;
      return;
    }
    m.abilityCd = 8;
    for (const o of near) this.fx({ kind: 'warm_mark', x: o.x, y: o.y, dur: DELAY, r: BRAZIER_RADIUS });
    this.msg('The cold draws breath. Get to a lit brazier!', '#a8e0ff', 'snap');
    this.sound('roar');
    this.addTimer(DELAY, () => {
      if (m.dead || this.area !== a || p.dead) return;
      this.emit({ type: 'flash', color: '#d8f0ff', a: 0.7 });
      this.emit({ type: 'shake', amount: 12 });
      this.sound('nova');
      const shelter = a.objects.filter((o) => o.kind === 'brazier' && o.used && Math.hypot(o.x - p.x, o.y - p.y) <= BRAZIER_RADIUS + 0.3);
      if (shelter.length) {
        for (const o of shelter) this.snuffBrazier(o);
        this.floatText(p.x, p.y, 'Sheltered', '#ffb060', 16);
        return;
      }
      if (this.damagePlayer(elemDamage('cold', this.stats.maxLife * 0.6), { level: m.level, source: m })) {
        this.ember = 0;
        this.frost = Math.max(this.frost, 0.6);
      }
    });
  }

  /** The Unlit reaches for every flame around it: braziers go dark, and a hero caught in the reach loses half the ember. */
  private snuff(m: Monster) {
    const a = this.area;
    const p = this.player;
    const R = 6.5;
    const DELAY = 1.5;
    const at = { x: m.x, y: m.y };
    m.action = { t: 0, hitAt: DELAY, dur: DELAY + 0.15, done: true, kind: 'cast' };
    this.fx({ kind: 'snuff_mark', ...at, dur: DELAY, r: R });
    this.msg('It reaches for your fire. Get clear!', '#a8a0d8', 'snuff');
    this.addTimer(DELAY, () => {
      if (m.dead || this.area !== a) return;
      this.fx({ kind: 'snuff', ...at, dur: 0.6, r: R });
      this.sound('snuff');
      for (const o of a.objects) if (o.kind === 'brazier' && Math.hypot(o.x - at.x, o.y - at.y) <= R + 1.5) this.snuffBrazier(o);
      if (p.dead || Math.hypot(p.x - at.x, p.y - at.y) > R) return;
      if (this.damagePlayer(elemDamage('cold', roll(this.rng, m.dmgMin, m.dmgMax) * 0.7), { level: m.level, source: m })) this.ember = Math.max(0, this.ember - 0.5);
    });
  }

  private inQuicksand(e: { x: number; y: number }) {
    const l = this.area.level;
    return l.slow.size > 0 && l.slow.has(idx(l, Math.floor(e.x), Math.floor(e.y)));
  }

  private updateStorm(dt: number) {
    let target = 0;
    const blizzard = !!this.area.def.blizzard;
    if (this.area.def.storm || blizzard) {
      if (this.stormLeft > 0) {
        this.stormLeft -= dt;
        if (this.stormLeft <= 0) this.stormIn = this.rng.range(35, 70);
        else target = 1;
      } else {
        this.stormIn -= dt;
        if (this.stormIn <= 0) {
          this.stormLeft = this.rng.range(12, 20);
          this.msg(blizzard ? 'A whiteout comes down the pass' : 'A sandstorm rolls in', blizzard ? '#d8f0ff' : '#e0c080', 'storm');
          target = 1;
        }
      }
    }
    this.storm += Math.max(-dt / 2.5, Math.min(dt / 2.5, target - this.storm));
  }

  private updateCharge(m: Monster, dt: number) {
    const c = m.charge!;
    const p = this.player;
    const sp = m.speed * 3.2;
    const moved = this.moveEntity(m, c.dx * sp * dt, c.dy * sp * dt, m.def.radius);
    m.facing = Math.atan2(c.dy, c.dx);
    m.walk += dt * sp;
    c.t -= dt;
    if (!c.hit && Math.hypot(p.x - m.x, p.y - m.y) < m.def.radius + 0.6) {
      c.hit = true;
      this.damagePlayer(elemDamage('phys', roll(this.rng, m.dmgMin, m.dmgMax) * 1.5), { ar: m.ar * 2, level: m.level, melee: true, source: m });
      this.emit({ type: 'shake', amount: 8 });
      this.moveEntity(p, c.dx * 1.2, c.dy * 1.2, 0.3);
    }
    if (c.t <= 0 || !moved || c.hit) {
      m.charge = undefined;
      // It lands where its front is: right up against a pillar it ran into.
      this.heavyBlow(m, m.x + c.dx * m.def.radius, m.y + c.dy * m.def.radius);
    }
  }

  /** A boss's heavy blow has come down at (x, y): the pillars of its hall beside it crack, and cracked ones fall. */
  private heavyBlow(m: Monster | undefined, x: number, y: number) {
    if (!m || m.illusion || !(m.rarity === 'boss' || m.warden)) return;
    this.strikePillars(x, y);
  }

  // ---------------------------------------------------------------- projectiles & hazards

  private updateProjectiles(dt: number) {
    const a = this.area;
    const l = a.level;
    const p = this.player;
    for (const pr of a.projectiles) {
      if (pr.wobble) {
        const ang = Math.atan2(pr.vy, pr.vx) + this.rng.range(-0.35, 0.35);
        const sp = Math.hypot(pr.vx, pr.vy);
        pr.vx = Math.cos(ang) * sp;
        pr.vy = Math.sin(ang) * sp;
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.ttl -= dt;
      if (!isWalkable(l, pr.x, pr.y)) {
        if (pr.explode) this.explode(pr);
        pr.ttl = 0;
        continue;
      }
      if (pr.owner === 'player') {
        for (const m of a.monsters) {
          if (m.dead || m.sub || m.calm || pr.hit.has(m.id)) continue;
          if (Math.hypot(m.x - pr.x, m.y - pr.y) > m.def.radius + pr.radius) continue;
          pr.hit.add(m.id);
          if (pr.explode) {
            this.explode(pr);
            pr.ttl = 0;
            break;
          }
          const hit = this.damageMonster(m, pr.dmg, {
            ar: pr.ar, chill: pr.chill, leech: pr.ar !== undefined && !pr.servant, minion: pr.servant, arcane: pr.arcane, poisonStack: pr.stack,
            knock: pr.knock ? { x: pr.vx, y: pr.vy, f: pr.knock } : undefined,
          });
          if (hit && pr.chains) this.chainLightning(m, pr.chains.n, pr.chains.dmg);
          // Bone torn from the dead still holds a little of their warmth: a Necromancer's bone spells feed the ember as they strike.
          if (hit && (pr.kind === 'boneshard' || pr.kind === 'bonelance')) this.feedEmber(BONE_EMBER);
          if (hit && pr.ar !== undefined) this.sound('hit');
          if (!pr.pierce) {
            pr.ttl = 0;
            break;
          }
        }
      } else if (this.minionHit(pr)) {
        pr.ttl = 0;
      } else if (!p.dead && Math.hypot(p.x - pr.x, p.y - pr.y) < 0.3 + pr.radius) {
        if (pr.explode) this.explode(pr);
        else if (this.damagePlayer(pr.dmg, { ar: pr.ar, level: pr.srcLevel, missile: true, source: this.shooter(pr) }) && pr.sap && this.cold) this.ember = Math.max(0, this.ember - pr.sap);
        pr.ttl = 0;
      }
    }
    a.projectiles = a.projectiles.filter((pr) => pr.ttl > 0);
  }

  private explode(pr: Projectile) {
    const r = pr.explode!;
    if (pr.cloud) {
      // Venom Cloud: the arrow strikes what it hit and leaves the poison hanging in the air.
      this.fx({ kind: 'nova', x: pr.x, y: pr.y, dur: 0.5, r: pr.cloud.radius, color: '#8ad040' });
      this.sound('cold', pr);
      for (const m of this.monstersNear(pr.x, pr.y, r)) this.damageMonster(m, pr.dmg, { ar: pr.ar, leech: true, poisonStack: pr.stack });
      this.area.hazards.push({
        x: pr.x, y: pr.y, t: 0, delay: 0, dur: pr.cloud.dur, radius: pr.cloud.radius, dmg: { ...ZERO_DAMAGE }, owner: 'player',
        burnDps: 0, poisonDps: pr.cloud.dps, srcLevel: pr.srcLevel, fired: true, quiet: true,
      });
      return;
    }
    this.fx({ kind: 'explosion', x: pr.x, y: pr.y, dur: 0.45, r });
    this.sound('boom', pr);
    if (pr.owner === 'player') {
      for (const m of this.monstersNear(pr.x, pr.y, r)) this.damageMonster(m, pr.dmg, { arcane: pr.arcane, poisonStack: pr.stack });
    } else {
      if (Math.hypot(this.player.x - pr.x, this.player.y - pr.y) < r + 0.3) this.damagePlayer(pr.dmg, { level: pr.srcLevel, source: this.shooter(pr) });
      for (const mi of this.minions) if (!mi.dead && Math.hypot(mi.x - pr.x, mi.y - pr.y) < r + mi.def.radius) this.damageMinion(mi, pr.dmg, { level: pr.srcLevel });
    }
  }

  /** Monster missiles also strike servants in their way. */
  private minionHit(pr: Projectile): boolean {
    for (const mi of this.minions) {
      if (mi.dead || Math.hypot(mi.x - pr.x, mi.y - pr.y) > mi.def.radius + pr.radius) continue;
      if (pr.explode) this.explode(pr);
      else this.damageMinion(mi, pr.dmg, { ar: pr.ar, level: pr.srcLevel });
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- servants

  /** Nearest unused corpse within `r` of a point. Bosses leave no usable corpse. */
  findCorpse(x: number, y: number, r: number): Monster | null {
    let best: Monster | null = null;
    let bd = r;
    for (const m of this.area.monsters) {
      if (!m.dead || m.used || m.deadT > 36 || m.rarity === 'boss' || m.deathKind === 'shatter') continue;
      const d = Math.hypot(m.x - x, m.y - y);
      if (d <= bd) (bd = d), (best = m);
    }
    return best;
  }

  /** Living skeletons against the current cap, or null before Raise Skeleton is learned. */
  skeletonCount(): { alive: number; max: number } | null {
    const lvl = skillLevel(this.char, 'raise_skeleton');
    if (!lvl) return null;
    const max = SKILL_BY_ID.raise_skeleton.params(lvl).count! + (this.powers.has('legion') ? LEGION_EXTRA : 0);
    return { alive: this.minions.filter((mi) => mi.ally === 'skeleton' && !mi.dead).length, max };
  }

  /** Living constructs of the kind a skill builds against its cap, or null if the skill is not learned or builds nothing. */
  constructCount(skillId: string): { alive: number; max: number } | null {
    const kind = CONSTRUCT_OF[skillId];
    const lvl = kind ? skillLevel(this.char, skillId) : 0;
    if (!lvl) return null;
    return { alive: this.minions.filter((mi) => mi.ally === kind && !mi.dead).length, max: SKILL_BY_ID[skillId].params(lvl).count ?? 1 };
  }

  /** Hymn of the Hive: how much harder the hero's allies hit while it is sung. */
  private allyZeal() {
    const h = this.player.buffs.hymn;
    return h ? 1 + h.p.pct! / 100 : 1;
  }

  private scrapConstruct(mi: Monster) {
    mi.dead = true;
    mi.action = null;
    this.fx({ kind: 'dust', x: mi.x, y: mi.y, dur: 0.5 });
    this.fx({ kind: 'spark', x: mi.x, y: mi.y, dur: 0.5, color: '#e8b860' });
  }

  private raiseMinion(kind: Exclude<Ally, 'hireling'>, x: number, y: number, pr: SkillParams, syn = 1): Monster {
    const def = MONSTERS[ALLY_DEF[kind]];
    const lvl = this.char.level;
    const undead = kind === 'skeleton' || kind === 'golem';
    // Workers answer to no mastery: Congregation's own numbers are all they have.
    const mastery = undead ? 'skeletal_mastery' : kind === 'worker' ? '' : 'gearwork';
    const ml = skillLevel(this.char, mastery);
    const mp = ml ? SKILL_BY_ID[mastery].params(ml) : { pct: 0, pct2: 0 };
    const dmgK = (1 + (pr.pct ?? 0) / 100) * (1 + (mp.pct ?? 0) / 100) * syn;
    const lifeK = (1 + (pr.pct2 ?? 0) / 100) * (1 + (mp.pct2 ?? 0) / 100);
    const life = Math.round(baseLife(lvl) * def.lifeMul * lifeK);
    const dmg = baseDamage(lvl) * def.dmgMul * dmgK;
    const pos = isWalkable(this.area.level, x, y) ? { x, y } : { x: this.player.x, y: this.player.y };
    const mi: Monster = {
      id: this.id(), def, x: pos.x, y: pos.y, life, maxLife: life, level: lvl, dmgMin: Math.max(1, Math.round(dmg * 0.6)), dmgMax: Math.max(2, Math.round(dmg * 1.25)),
      ar: Math.round(20 + lvl * 13), def_: Math.round(10 + lvl * 9 * (kind === 'golem' || kind === 'sentinel' ? 1.5 : 1)), res: { phys: 0, fire: 0, cold: 0, light: 0, poison: 0, ...def.res },
      speed: def.speed, xp: 0, rarity: 'normal', name: def.name, mods: [], alert: true, homeX: pos.x, homeY: pos.y, wanderT: 0, wanderTo: null,
      atkCd: 0.4, action: null, abilityCd: 0, chill: 0, stun: 0, poison: { dps: 0, t: 0 }, fleeT: 0, knock: { x: 0, y: 0 }, dead: false, deadT: 0,
      packId: -1, facing: this.player.facing, walk: 0, flash: 0, revived: 0, ally: kind,
    };
    if (!undead) {
      mi.built = { pr, syn: syn * (1 + (mp.pct ?? 0) / 100) };
      if (!def.speed) (mi.fixed = true), (mi.ttl = pr.duration);
    }
    this.minions.push(mi);
    if (undead) this.fx({ kind: 'raise', x: pos.x, y: pos.y, dur: 0.8 });
    else {
      this.fx({ kind: 'dust', x: pos.x, y: pos.y, dur: 0.5 });
      this.fx({ kind: 'spark', x: pos.x, y: pos.y, dur: 0.5, color: '#ffd080' });
    }
    return mi;
  }

  /** Put a servant on a free tile next to the player (area change, or when it falls far behind). */
  private placeMinion(mi: Monster) {
    const p = this.player;
    const ang = this.rng.range(0, TAU);
    const s = nearestFloor(this.area.level, { x: p.x + Math.cos(ang) * 1.2, y: p.y + Math.sin(ang) * 1.2 });
    this.placeEntity(mi, s.x + 0.5, s.y + 0.5, mi.def.radius);
    mi.foe = undefined;
    mi.action = null;
    mi.knock = { x: 0, y: 0 };
  }

  damageMinion(mi: Monster, d: Damage, o: { ar?: number; level: number }) {
    if (mi.dead) return;
    if (o.ar !== undefined && !this.rng.chance(hitChance(o.ar, mi.def_, o.level, mi.level))) return;
    const { total } = applyResists(d, mi.res);
    mi.life -= total;
    mi.flash = 0.12;
    if (d.cold > 0) mi.chill = 1.5;
    if (mi.life <= 0) {
      mi.dead = true;
      mi.life = 0;
      mi.action = null;
      this.fx({ kind: 'spark', x: mi.x, y: mi.y, dur: 0.5, color: mi.built ? '#e8b860' : '#e8e0c8' });
      if (mi.built) this.fx({ kind: 'dust', x: mi.x, y: mi.y, dur: 0.5 });
      this.sound(mi.built ? 'thud' : 'death');
      if (mi.ally === 'hireling' && this.char.hireling) {
        this.char.hireling.dead = true;
        this.msg(`${mi.name} has fallen. The captain in town can bring them back.`, '#ff8a6a');
      }
    }
  }

  private updateMinions(dt: number) {
    if (!this.minions.length) return;
    const p = this.player;
    const l = this.area.level;
    // In town servants stay at heel, unless the hero is at the training dummy.
    const calm = p.dead || (this.inTown && !this.skillsAllowedAt(p.x, p.y));
    for (const mi of this.minions) {
      if (mi.dead) continue;
      if (mi.flash > 0) mi.flash -= dt;
      if (mi.chill > 0) mi.chill -= dt;
      if (mi.knock.x || mi.knock.y) mi.knock = { x: 0, y: 0 };
      const slow = mi.chill > 0 ? 0.5 : 1;
      mi.atkCd -= dt * slow;
      if (mi.ttl !== undefined && (mi.ttl -= dt) <= 0) {
        this.scrapConstruct(mi);
        continue;
      }
      if (mi.fixed) {
        this.updateConstruct(mi, dt * slow, calm);
        continue;
      }
      const dp = Math.hypot(p.x - mi.x, p.y - mi.y);
      if (dp > 16) {
        this.placeMinion(mi);
        this.fx({ kind: 'raise', x: mi.x, y: mi.y, dur: 0.5 });
        continue;
      }
      let foe = mi.foe !== undefined ? this.area.monsters.find((m) => m.id === mi.foe && !m.dead) : undefined;
      if (foe && Math.hypot(foe.x - p.x, foe.y - p.y) > 11) foe = undefined;
      mi.wanderT -= dt;
      if (!calm && (!foe || mi.wanderT <= 0)) {
        mi.wanderT = 0.6;
        // Those who shoot look as far as they can reach.
        let bd = foe ? Math.hypot(foe.x - mi.x, foe.y - mi.y) - 1 : Math.max(7, mi.def.missile ? mi.def.range : 0);
        for (const m of this.area.monsters) {
          if (m.dead || m.sub || m.calm || Math.abs(m.x - mi.x) > bd || Math.abs(m.y - mi.y) > bd) continue;
          const d = Math.hypot(m.x - mi.x, m.y - mi.y);
          if (d < bd && Math.hypot(m.x - p.x, m.y - p.y) < 10 && lineOfSight(l, mi, m)) (bd = d), (foe = m);
        }
        if (foe?.id !== mi.foe) mi.stuckT = 0;
      }
      if (calm) foe = undefined;
      mi.foe = foe?.id;
      if (mi.action) {
        const act = mi.action;
        act.t += dt * slow;
        if (!act.done && act.t >= act.hitAt) {
          act.done = true;
          if (foe && Math.hypot(foe.x - mi.x, foe.y - mi.y) <= mi.def.radius + foe.def.radius + mi.def.range + 0.4) {
            this.damageMonster(foe, elemDamage('phys', roll(this.rng, mi.dmgMin, mi.dmgMax) * this.allyZeal()), { ar: mi.ar, minion: mi });
          }
        }
        if (act.t >= act.dur) mi.action = null;
        continue;
      }
      let goal: Point | null = null;
      let speed = mi.speed * slow;
      // A hireling catches their breath between fights.
      if (mi.ally === 'hireling' && !foe && mi.life < mi.maxLife) mi.life = Math.min(mi.maxLife, mi.life + mi.maxLife * 0.03 * dt);
      const shot = mi.def.missile;
      if (foe && shot && Math.hypot(foe.x - mi.x, foe.y - mi.y) <= mi.def.range && lineOfSight(l, mi, foe)) {
        // Archers and mages stand off and shoot rather than close in.
        mi.facing = Math.atan2(foe.y - mi.y, foe.x - mi.x);
        if (mi.atkCd <= 0) {
          mi.atkCd = 1 / mi.def.attackRate;
          mi.action = { t: 0, hitAt: 0, dur: 0.45, done: true, kind: shot.element === 'phys' ? 'shoot' : 'cast' };
          this.spawnProjectile({
            x: mi.x, y: mi.y, ang: mi.facing, speed: shot.speed, ttl: mi.def.range / shot.speed + 0.2, owner: 'player', kind: shot.kind, radius: 0.3,
            dmg: elemDamage(shot.element, roll(this.rng, mi.dmgMin, mi.dmgMax) * this.allyZeal()), ar: shot.element === 'phys' ? mi.ar : undefined, srcLevel: mi.level, servant: mi,
          });
          if (dp < 12) this.sound(shot.element === 'phys' ? 'bow' : 'fire');
        }
        continue;
      }
      if (foe) {
        const d = Math.hypot(foe.x - mi.x, foe.y - mi.y);
        mi.facing = Math.atan2(foe.y - mi.y, foe.x - mi.x);
        if (d <= mi.def.radius + foe.def.radius + mi.def.range) {
          if (mi.atkCd <= 0) {
            mi.action = { t: 0, hitAt: 0.3, dur: 0.55, done: false, kind: 'melee' };
            mi.atkCd = 1 / mi.def.attackRate;
          }
          continue;
        }
        goal = foe;
      } else if (dp > 2.6) {
        goal = p;
        if (dp > 6) speed *= 1.4;
      }
      if (!goal) continue;
      let tx = goal.x;
      let ty = goal.y;
      if (!lineOfSight(l, mi, goal)) {
        // Route around walls using the flow field toward the player.
        const n = this.area.flow.next(mi.x, mi.y);
        if (n) (tx = n.x), (ty = n.y);
      }
      const mx = tx - mi.x;
      const my = ty - mi.y;
      const ml = Math.hypot(mx, my) || 1;
      const moved = this.moveEntity(mi, (mx / ml) * speed * dt, (my / ml) * speed * dt, mi.def.radius);
      mi.facing = Math.atan2(my, mx);
      mi.walk += dt * speed;
      if (!moved && foe) {
        mi.stuckT = (mi.stuckT ?? 0) + dt;
        if (mi.stuckT > 1.5) (mi.foe = undefined), (mi.wanderT = 2);
      }
    }
    this.minions = this.minions.filter((mi) => !mi.dead);
  }

  /** Turrets and the furnace: they stay where they were built and do one job. */
  private updateConstruct(mi: Monster, dt: number, calm: boolean) {
    const p = this.player;
    const l = this.area.level;
    const b = mi.built!;
    if (mi.action && (mi.action.t += dt) >= mi.action.dur) mi.action = null;
    if (mi.ally === 'furnace') {
      if (mi.atkCd > 0) return;
      mi.atkCd = 0.5;
      const r = b.pr.radius!;
      const heal = b.pr.heal! * b.syn * 0.5;
      mi.walk += 1;
      if (mi.walk % 3 === 1) this.fx({ kind: 'warmth', x: mi.x, y: mi.y, dur: 1.4, r });
      if (!p.dead && p.life < this.stats.maxLife && Math.hypot(p.x - mi.x, p.y - mi.y) <= r) {
        p.life = Math.min(this.stats.maxLife, p.life + heal);
        if (mi.walk % 2 === 0) this.fx({ kind: 'heal', x: p.x, y: p.y, dur: 0.5, color: '#ff9040' });
      }
      // Servants have a monster's life rather than a hero's, so they mend by proportion as well.
      for (const o of this.minions) {
        if (o === mi || o.dead || o.life >= o.maxLife || Math.hypot(o.x - mi.x, o.y - mi.y) > r) continue;
        o.life = Math.min(o.maxLife, o.life + Math.max(heal, o.maxLife * 0.03));
      }
      return;
    }
    if (calm) return;
    const range = b.pr.range ?? mi.def.range;
    let foe = mi.foe !== undefined ? this.area.monsters.find((m) => m.id === mi.foe && !m.dead && !m.sub) : undefined;
    if (foe && Math.hypot(foe.x - mi.x, foe.y - mi.y) > range + foe.def.radius) foe = undefined;
    mi.wanderT -= dt;
    if (!foe || mi.wanderT <= 0) {
      mi.wanderT = 0.5;
      let bd = range;
      foe = undefined;
      for (const m of this.area.monsters) {
        if (m.dead || m.sub || m.calm || Math.abs(m.x - mi.x) > range + 1 || Math.abs(m.y - mi.y) > range + 1) continue;
        const d = Math.hypot(m.x - mi.x, m.y - mi.y) - m.def.radius;
        if (d < bd && lineOfSight(l, mi, m)) (bd = d), (foe = m);
      }
    }
    mi.foe = foe?.id;
    if (!foe) return;
    const ang = Math.atan2(foe.y - mi.y, foe.x - mi.x);
    mi.facing = ang;
    if (mi.atkCd > 0) return;
    mi.atkCd = 1 / mi.def.attackRate;
    if (mi.ally === 'ballista') {
      mi.action = { t: 0, hitAt: 0, dur: 0.45, done: true, kind: 'shoot' };
      this.spawnProjectile({
        x: mi.x, y: mi.y, ang, speed: 17, ttl: range / 17 + 0.15, owner: 'player', dmg: elemDamage('phys', roll(this.rng, mi.dmgMin, mi.dmgMax)), kind: 'bolt',
        radius: 0.3, srcLevel: mi.level, servant: mi,
      });
      if (Math.hypot(p.x - mi.x, p.y - mi.y) < 12) this.sound('bow');
      return;
    }
    // Bellows: a tongue of flame over everything close in front of it.
    mi.action = { t: 0, hitAt: 0, dur: 0.5, done: true, kind: 'cast' };
    this.fx({ kind: 'flame', x: mi.x, y: mi.y, dur: 0.5, r: range, ang });
    const perTick = mi.atkCd;
    for (const m of this.monstersNear(mi.x, mi.y, range)) {
      if (Math.abs(angleDiff(Math.atan2(m.y - mi.y, m.x - mi.x), ang)) > 0.75 || !lineOfSight(l, mi, m)) continue;
      this.damageMonster(m, elemDamage('fire', roll(this.rng, b.pr.min!, b.pr.max!) * b.syn * perTick), { minion: mi });
    }
  }

  // ---------------------------------------------------------------- hirelings

  /** The hired companion, if they are alive and at the hero's side. */
  hirelingMinion(): Monster | undefined {
    return this.minions.find((mi) => mi.ally === 'hireling' && !mi.dead);
  }

  /** Sets a hireling's numbers for the hero's level. With `heal`, they are mended as well. */
  private fitHireling(mi: Monster, heal = false) {
    const lvl = this.char.level;
    const ratio = heal ? 1 : mi.life / mi.maxLife;
    const dmg = baseDamage(lvl) * mi.def.dmgMul;
    mi.level = lvl;
    mi.maxLife = Math.round(baseLife(lvl) * mi.def.lifeMul);
    mi.life = Math.max(1, Math.round(mi.maxLife * ratio));
    mi.dmgMin = Math.max(1, Math.round(dmg * 0.6));
    mi.dmgMax = Math.max(2, Math.round(dmg * 1.25));
    mi.ar = Math.round(20 + lvl * 13);
    mi.def_ = Math.round(10 + lvl * 9 * (mi.def.id === 'hire_guard' ? 1.5 : 1));
  }

  /** Brings the hired companion to the hero's side if they should be there and are not, and mends them in town. */
  private syncHireling() {
    const h = this.char.hireling;
    let mi = this.hirelingMinion();
    if (!h || h.dead) {
      if (mi) this.minions = this.minions.filter((x) => x !== mi);
      return;
    }
    if (!mi) {
      const def = MONSTERS[HIRELINGS[h.kind].def];
      const p = this.player;
      mi = {
        id: this.id(), def, x: p.x, y: p.y, life: 1, maxLife: 1, level: 1, dmgMin: 1, dmgMax: 2, ar: 1, def_: 1,
        res: { phys: 0, fire: 0, cold: 0, light: 0, poison: 0, ...def.res }, speed: def.speed, xp: 0, rarity: 'normal', name: h.name, mods: [],
        alert: true, homeX: p.x, homeY: p.y, wanderT: 0, wanderTo: null, atkCd: 0.4, action: null, abilityCd: 0, chill: 0, stun: 0,
        poison: { dps: 0, t: 0 }, fleeT: 0, knock: { x: 0, y: 0 }, dead: false, deadT: 0, packId: -1, facing: p.facing, walk: 0, flash: 0, revived: 0,
        ally: 'hireling',
      };
      this.fitHireling(mi, true);
      this.minions.push(mi);
    } else if (this.area.def.town) this.fitHireling(mi, true);
  }

  /** Hires a companion at the captain, replacing any other. Returns an error message or null. */
  hire(kind: HireKind): string | null {
    const c = this.char;
    const cost = hireCost(c.level);
    if (c.hireling && !c.hireling.dead && c.hireling.kind === kind) return 'Already at your side';
    if (c.gold < cost) return 'Not enough gold';
    c.gold -= cost;
    this.minions = this.minions.filter((mi) => mi.ally !== 'hireling');
    c.hireling = { kind, name: hirelingName(kind, this.luck) };
    this.syncHireling();
    const mi = this.hirelingMinion()!;
    this.placeMinion(mi);
    this.fx({ kind: 'levelup', x: mi.x, y: mi.y, dur: 0.8 });
    this.sound('gold');
    this.msg(`${c.hireling.name} the ${HIRELINGS[kind].title} joins you`, '#9fe08a');
    return null;
  }

  /** Pays to bring a fallen hireling back. Returns an error message or null. */
  reviveHireling(): string | null {
    const c = this.char;
    if (!c.hireling?.dead) return 'No one to bring back';
    const cost = reviveCost(c.level);
    if (c.gold < cost) return 'Not enough gold';
    c.gold -= cost;
    c.hireling.dead = false;
    this.syncHireling();
    const mi = this.hirelingMinion()!;
    this.placeMinion(mi);
    this.fx({ kind: 'heal', x: mi.x, y: mi.y, dur: 0.8 });
    this.sound('gold');
    this.msg(`${c.hireling.name} is back on their feet`, '#9fe08a');
    return null;
  }

  dismissHireling() {
    if (!this.char.hireling) return;
    this.msg(`${this.char.hireling.name} takes their leave`);
    delete this.char.hireling;
    this.syncHireling();
  }

  private chainLightning(from: Monster, n: number, dmg: Damage) {
    const hit = new Set<number>([from.id]);
    let cur: Monster = from;
    const pts: Point[] = [{ x: cur.x, y: cur.y }];
    for (let i = 0; i < n; i++) {
      const next = this.monstersNear(cur.x, cur.y, 5).find((m) => !hit.has(m.id));
      if (!next) break;
      hit.add(next.id);
      pts.push({ x: next.x, y: next.y });
      this.damageMonster(next, dmg, {});
      cur = next;
    }
    this.damageMonster(from, dmg, {});
    this.fx({ kind: 'chain', x: from.x, y: from.y, dur: 0.3, pts });
    this.sound('light');
  }

  private updateHazards(dt: number) {
    const a = this.area;
    const p = this.player;
    for (const h of a.hazards) {
      h.t += dt;
      if (!h.fired && h.t >= h.delay) {
        h.fired = true;
        if (h.anvil) {
          this.fx({ kind: 'slam', x: h.x, y: h.y, dur: 0.5, r: h.radius });
          this.fx({ kind: 'dust', x: h.x, y: h.y, dur: 0.6 });
          this.emit({ type: 'shake', amount: 8 });
          this.emit({ type: 'hitstop', t: 0.05 });
          this.sound('boom', h);
          let landed = false;
          for (const m of this.monstersNear(h.x, h.y, h.radius)) landed = this.damageMonster(m, h.dmg, { stun: h.stun, leech: true }) || landed;
          if (landed) this.gainHeat(10);
          continue;
        }
        this.fx(h.cold ? { kind: 'nova', x: h.x, y: h.y, dur: 0.45, r: h.radius, color: '#a8e8ff' } : { kind: 'explosion', x: h.x, y: h.y, dur: 0.6, r: h.radius });
        if (!h.quiet) {
          this.emit({ type: 'shake', amount: 7 });
          this.sound('boom', h);
          // What a boss brings down out of the air lands hard enough to crack stone.
          if (h.owner === 'monster' && !h.grounded) this.heavyBlow(h.src, h.x, h.y);
        }
        if (h.owner === 'player') for (const m of this.monstersNear(h.x, h.y, h.radius)) this.damageMonster(m, h.dmg, {});
        else if (Math.hypot(p.x - h.x, p.y - h.y) < h.radius) this.damagePlayer(h.dmg, { level: h.srcLevel, source: h.src, label: 'An explosion' });
      }
      if (h.fired && h.t < h.delay + h.dur && h.poisonDps) {
        if (Math.floor((h.t - dt) * 4) !== Math.floor(h.t * 4)) {
          for (let i = 0; i < 2; i++) {
            const a2 = this.rng.range(0, TAU);
            const r2 = Math.sqrt(this.rng.next()) * h.radius * 0.8;
            this.fx({ kind: 'miasma', x: h.x + Math.cos(a2) * r2, y: h.y + Math.sin(a2) * r2, dur: 1.1 });
          }
          // Each breath of the cloud tops the poison up to the cloud's own strength: it does not stack.
          for (const m of this.monstersNear(h.x, h.y, h.radius)) this.damageMonster(m, elemDamage('poison', h.poisonDps * 3), { quiet: true });
        }
      } else if (h.fired && h.t < h.delay + h.dur) {
        if (Math.floor((h.t - dt) * 4) !== Math.floor(h.t * 4)) {
          this.fx({ kind: h.cold ? 'frost' : 'burn', x: h.x + this.rng.range(-h.radius, h.radius) * 0.6, y: h.y + this.rng.range(-h.radius, h.radius) * 0.6, dur: 0.6 });
          const burn = elemDamage(h.cold ? 'cold' : 'fire', h.burnDps / 4);
          if (h.owner === 'player') for (const m of this.monstersNear(h.x, h.y, h.radius * 0.8)) this.damageMonster(m, burn, {});
          else if (Math.hypot(p.x - h.x, p.y - h.y) < h.radius * 0.8 && this.damagePlayer(burn, { level: h.srcLevel, source: h.src, label: h.cold ? 'Freezing ground' : 'Burning ground' }) && h.cold && this.cold) this.ember = Math.max(0, this.ember - 0.04);
        }
      }
    }
    a.hazards = a.hazards.filter((h) => h.t < h.delay + h.dur);
  }

  // ---------------------------------------------------------------- dodge

  /**
   * A quick roll that nothing can hit. Goes the way the hero is steering (or `dir`, or the way they face),
   * and cuts short a swing or a cast that has not landed yet.
   */
  cmdDodge(dir?: Point | null): boolean {
    const p = this.player;
    if (p.dead || this.dodgeCd > 0) return false;
    if (p.action && (p.action.kind === 'leap' || p.action.kind === 'whirl' || p.action.kind === 'dodge')) return false;
    const d = dir && Math.hypot(dir.x, dir.y) > 0.15 ? dir : p.moveDir ?? { x: Math.cos(p.facing), y: Math.sin(p.facing) };
    const len = Math.hypot(d.x, d.y) || 1;
    p.facing = Math.atan2(d.y, d.x);
    // Phase Step: further, and leaving a burst of arcane force behind.
    const phase = this.hunt.phase;
    const far = phase ? 1.4 : 1;
    p.action = { kind: 'dodge', skill: 'attack', t: 0, dur: DODGE_TIME, hitAt: 0, done: true, x: (d.x / len) * far, y: (d.y / len) * far };
    if (phase) {
      this.fx({ kind: 'shout', x: p.x, y: p.y, dur: 0.4, r: phase.radius, color: '#b48cff' });
      this.sound('light');
      for (const m of this.monstersNear(p.x, p.y, phase.radius!)) {
        this.damageMonster(m, elemDamage('phys', roll(this.rng, phase.min!, phase.max!)), { arcane: 50, knock: { x: m.x - p.x, y: m.y - p.y, f: 0.9 } });
      }
      this.feedEmber(0.03);
    }
    p.intent = null;
    p.path = [];
    p.invuln = Math.max(p.invuln, DODGE_TIME + 0.1);
    this.dodgeCd = DODGE_COOLDOWN;
    // Cinderstep: the ground the hero rolled from is left burning.
    if (this.powers.has('firewalk')) {
      this.area.hazards.push({
        x: p.x, y: p.y, t: 0, delay: 0, dur: FIREWALK_TIME, radius: FIREWALK_RADIUS, dmg: { ...ZERO_DAMAGE }, owner: 'player',
        burnDps: 6 + 2 * this.char.level, srcLevel: this.char.level, fired: true, quiet: true,
      });
    }
    this.fx({ kind: 'dust', x: p.x, y: p.y, dur: 0.5 });
    this.sound('dodge');
    return true;
  }

  // ---------------------------------------------------------------- sprees

  /**
   * Writes a kill into the hero's chronicle. A boss slain in its hall is timed from the moment the hero went in (each
   * try starts afresh, since leaving or dying calms the hall), and a new best for this difficulty is announced.
   */
  private chronicleKill(m: Monster) {
    if (this.inTown || m.ally) return;
    const ch = chronicleOf(this.char);
    ch.kills++;
    if (m.rarity === 'champion' || m.rarity === 'unique' || m.rarity === 'boss') ch.elites++;
    if (m.rarity !== 'boss' || m.summoned) return;
    const b = (ch.bosses[m.def.id] ??= { n: 0, best: [] });
    b.n++;
    const ar = this.area.arena;
    if (!ar?.engaged || ar.bossId !== m.id) return;
    const t = this.time - ar.engagedAt;
    const d = this.char.difficulty;
    // A save keeps a gap in the list as null.
    const prev = b.best[d] ?? null;
    if (prev !== null && prev <= t) return;
    b.best[d] = t;
    this.msg(prev === null ? `${m.name} slain in ${clockTime(t)}` : `New best: ${m.name} in ${clockTime(t)}`, '#ffd870');
  }

  // ---------------------------------------------------------------- deeds

  /** Whether this hero has earned a deed. */
  hasDeed(id: DeedId): boolean {
    return !!this.char.deeds?.includes(id);
  }

  /** The hero has done what a deed asks: it is theirs, once, and it pays. */
  earnDeed(id: DeedId) {
    if (this.hasDeed(id)) return;
    const d = DEED_BY_ID[id];
    const c = this.char;
    (c.deeds ??= []).push(id);
    if (d.gold) c.gold += d.gold;
    if (d.cinders) c.forge.cinders += d.cinders;
    this.emit({ type: 'announce', text: `Deed: ${d.name}`, sub: deedReward(d), color: '#e8c860' });
    this.sound('quest');
  }

  /** Matched: every piece of one set worn at once. Counted as the set bonuses are, so an unidentified piece does not count. */
  private checkFullSet() {
    if (this.hasDeed('full_set')) return;
    const worn: Record<string, number> = {};
    for (const it of equippedItems(this.char)) if (it.setId && it.identified) worn[it.setId] = (worn[it.setId] ?? 0) + 1;
    for (const [id, n] of Object.entries(worn)) if (n >= (SET_BY_ID[id]?.pieces.length ?? Infinity)) return this.earnDeed('full_set');
  }

  private countKill(m: Monster) {
    if (this.inTown) return;
    const s = this.streak;
    s.n++;
    s.t = SPREE_WINDOW + (m.rarity === 'boss' ? 4 : 0);
    let tier = s.tier;
    while (tier + 1 < SPREE_TIERS.length && s.n >= SPREE_TIERS[tier + 1].n) tier++;
    if (tier === s.tier) return;
    s.tier = tier;
    const t = SPREE_TIERS[tier];
    // The first ranks come in most fights, so they pulse the spree counter rather than cover the middle of the screen.
    this.emit({ type: 'announce', text: t.title, sub: `${s.n} kills`, color: t.color, quiet: t.n < MASSACRE_KILLS });
    this.sound('spree');
    if (s.n >= MASSACRE_KILLS) this.earnDeed('massacre');
    if (tier === SPREE_TIERS.length - 1) this.earnDeed('hell_unleashed');
    // Each new rank is a second wind.
    this.refreshStats();
    const p = this.player;
    p.life = Math.min(this.stats.maxLife, p.life + this.stats.maxLife * 0.15);
    p.mana = Math.min(this.stats.maxMana, p.mana + this.stats.maxMana * 0.15);
    this.fx({ kind: 'heal', x: p.x, y: p.y, dur: 0.6, color: '#ff4040' });
  }

  private endSpree(quiet: boolean) {
    const s = this.streak;
    const ranked = s.tier >= 0;
    if (ranked) {
      const best = this.char.bestSpree ?? 0;
      if (s.n > best) this.char.bestSpree = s.n;
      if (!quiet) this.msg(`${SPREE_TIERS[s.tier].title} over: ${s.n} kills${s.n > best && best > 0 ? ', a new best!' : ''}`, '#e8c860');
    }
    this.streak = { n: 0, t: 0, tier: -1 };
    if (ranked) this.refreshStats();
  }

  // ---------------------------------------------------------------- soul orbs

  private addOrb(x: number, y: number, kind: Orb['kind']) {
    const tx = x + this.luck.range(-0.8, 0.8);
    const ty = y + this.luck.range(-0.8, 0.8);
    const ok = isWalkable(this.area.level, tx, ty);
    this.area.orbs.push({ id: this.id(), x: ok ? tx : x, y: ok ? ty : y, kind, t: 0 });
  }

  private dropOrbs(m: Monster) {
    if (m.thief) return;
    const big = m.rarity === 'boss' || m.rarity === 'unique';
    const chance = big ? 1 : m.rarity === 'champion' ? 0.4 : m.rarity === 'minion' ? 0.15 : 0.08;
    if (!this.luck.chance(chance)) return;
    const n = m.rarity === 'boss' ? 4 : m.rarity === 'unique' ? 2 : 1;
    const first: Orb['kind'] = this.luck.chance(0.7) ? 'life' : 'mana';
    for (let i = 0; i < n; i++) this.addOrb(m.x, m.y, i % 2 === 0 ? first : first === 'life' ? 'mana' : 'life');
  }

  /** Orbs are taken by walking over them, and left where they lie when there is nothing for them to mend. */
  private collectOrbs() {
    const a = this.area;
    if (!a.orbs.length) return;
    const p = this.player;
    const st = this.stats;
    for (const o of a.orbs.slice()) {
      if (o.t < 0.3 || Math.hypot(o.x - p.x, o.y - p.y) > 1.05) continue;
      if (o.kind === 'life') {
        const hurt = this.minions.filter((mi) => !mi.dead && mi.life < mi.maxLife);
        if (p.life >= st.maxLife && !hurt.length) continue;
        p.life = Math.min(st.maxLife, p.life + st.maxLife * 0.25);
        for (const mi of hurt) mi.life = Math.min(mi.maxLife, mi.life + mi.maxLife * 0.3);
        this.fx({ kind: 'heal', x: p.x, y: p.y, dur: 0.6, color: '#ff4040' });
        this.floatText(p.x, p.y, 'Life', '#ff8088');
      } else {
        if (p.mana >= st.maxMana) continue;
        p.mana = Math.min(st.maxMana, p.mana + st.maxMana * 0.25);
        this.fx({ kind: 'heal', x: p.x, y: p.y, dur: 0.6, color: '#4f7dff' });
        this.floatText(p.x, p.y, 'Mana', '#80a8ff');
      }
      this.sound('orb');
      a.orbs.splice(a.orbs.indexOf(o), 1);
    }
  }

  // ---------------------------------------------------------------- the Tithe Imp

  /** Every blow knocks coins out of the sack and slows the imp for a moment, so it can be run down. */
  private shakeThief(m: Monster) {
    const th = m.thief!;
    th.stagger = 0.55;
    if (th.dropCd > this.time) return;
    th.dropCd = this.time + 0.4;
    const amt = Math.max(2, Math.round((4 + m.level * 2.2) * (1 + this.stats.gf / 100)));
    this.area.ground.push({ id: this.id(), x: m.x, y: m.y, gold: amt, t: 0 });
    this.sound('gold');
  }

  private updateThief(m: Monster, dt: number) {
    const th = m.thief!;
    const p = this.player;
    const l = this.area.level;
    if (!th.started) {
      th.started = true;
      this.emit({ type: 'announce', text: 'A Tithe Imp!', sub: 'Catch it before it escapes', color: '#ffd860' });
      this.sound('cackle');
    }
    const before = th.t;
    th.t -= dt;
    if (th.stagger > 0) th.stagger -= dt;
    if (th.t <= 0) {
      this.fx({ kind: 'teleport', x: m.x, y: m.y, dur: 0.5 });
      this.sound('portal');
      this.msg('The Tithe Imp escapes with its hoard.', '#c8b890');
      // Gone without a corpse.
      m.dead = true;
      m.used = true;
      m.life = 0;
      m.deadT = 999;
      return;
    }
    if (th.t <= THIEF_CHANNEL) {
      // It stands still to open its portal: the last chance to bring it down.
      if (before > THIEF_CHANNEL) {
        this.fx({ kind: 'portal_open', x: m.x, y: m.y, dur: THIEF_CHANNEL, r: 1.2 });
        this.sound('portal');
        this.msg('The Tithe Imp is opening a portal!', '#ffd860');
      }
      m.facing += dt * 9;
      return;
    }
    th.repath -= dt;
    if (!th.path.length || th.repath <= 0) {
      th.repath = 2.5;
      // Run for somewhere far from the hunter that does not mean running past them.
      const dpm = Math.hypot(m.x - p.x, m.y - p.y) || 1;
      let best: Point | null = null;
      let bs = -Infinity;
      for (const s of l.spawns) {
        const dm = Math.hypot(s.x - m.x, s.y - m.y);
        if (dm < 4) continue;
        const away = ((s.x - m.x) * (m.x - p.x) + (s.y - m.y) * (m.y - p.y)) / (dm * dpm);
        const score = Math.min(Math.hypot(s.x - p.x, s.y - p.y), 26) - dm * 0.5 + away * 7 + this.luck.range(0, 3);
        if (score > bs) (bs = score), (best = s);
      }
      th.path = best ? findPath(l, m, { x: best.x + 0.5, y: best.y + 0.5 }) : [];
    }
    const speed = m.speed * (m.chill > 0 ? 0.5 : 1) * (th.stagger > 0 ? 0.5 : 1) * (this.inQuicksand(m) ? 0.6 : 1);
    const next = th.path[0];
    let dx = m.x - p.x;
    let dy = m.y - p.y;
    if (next) {
      dx = next.x - m.x;
      dy = next.y - m.y;
      if (Math.hypot(dx, dy) < 0.35) {
        th.path.shift();
        return;
      }
    }
    const d = Math.hypot(dx, dy) || 1;
    if (!this.moveEntity(m, (dx / d) * speed * dt, (dy / d) * speed * dt, m.def.radius)) th.path = [];
    m.facing = Math.atan2(dy, dx);
    m.walk += dt * speed;
  }

  private jackpot(m: Monster) {
    const a = this.area;
    this.emit({ type: 'announce', text: 'Jackpot!', sub: 'The Tithe Imp spills its hoard', color: '#ffd860' });
    this.emit({ type: 'shake', amount: 6 });
    this.sound('jackpot');
    this.fx({ kind: 'coins', x: m.x, y: m.y, dur: 1.1, r: 2.2 });
    const gf = 1 + this.stats.gf / 100;
    const spin = this.luck.range(0, TAU);
    for (let i = 0; i < 10; i++) {
      const ang = spin + (i / 10) * TAU;
      const r = this.luck.range(0.7, 2.2);
      const x = m.x + Math.cos(ang) * r;
      const y = m.y + Math.sin(ang) * r;
      const ok = isWalkable(a.level, x, y);
      const gold = Math.round((12 + m.level * 7) * gf * this.luck.range(0.7, 1.4));
      a.ground.push({ id: this.id(), x: ok ? x : m.x, y: ok ? y : m.y, gold, t: 0 });
    }
    this.spawnDrops(m.x, m.y, m.level, 'unique');
    this.spawnDrops(m.x, m.y, m.level, 'unique');
    this.char.tithes = (this.char.tithes ?? 0) + 1;
    if (this.char.tithes >= 5) this.earnDeed('tithe_5');
  }

  // ---------------------------------------------------------------- cursed shrines

  private startAmbush(o: WorldObject) {
    this.ambushes.set(o.id, { area: this.area, x: o.x, y: o.y, wave: 0 });
    this.emit({ type: 'announce', text: 'Ambush!', sub: 'Break the curse to claim its hoard', color: '#d080ff' });
    this.emit({ type: 'flash', color: '#8030c0', a: 0.3 });
    this.emit({ type: 'shake', amount: 6 });
    this.sound('curse');
    this.ambushWave(o.id);
  }

  /** Three waves rise around the hero; the last is led by an elite. */
  private ambushWave(id: number) {
    const am = this.ambushes.get(id);
    if (!am) return;
    if (am.area !== this.area || this.player.dead) return void this.ambushes.delete(id);
    const a = am.area;
    const p = this.player;
    am.wave++;
    const last = am.wave === 3;
    const type = this.luck.pick(a.def.monsters);
    const big = type === 'brute' || type === 'colossus';
    const n = last ? 4 : big ? 2 + am.wave : 4 + am.wave;
    const packId = 100000 + id * 4 + am.wave;
    const spin = this.luck.range(0, TAU);
    for (let i = 0; i < n; i++) {
      const ang = spin + (i / n) * TAU;
      const r = this.luck.range(3.2, 5);
      const spot = nearestFloor(a.level, { x: p.x + Math.cos(ang) * r, y: p.y + Math.sin(ang) * r });
      const leader = last && i === 0;
      const m = this.spawnMonster(a, type, spot.x + 0.5, spot.y + 0.5, leader ? 'unique' : last ? 'minion' : 'normal', leader
        ? { packId, mods: rollUniqueMods(this.luck, 2 + this.char.difficulty), name: uniqueName(this.luck) }
        : { packId });
      m.ambush = id;
      m.alert = true;
      this.fx({ kind: 'revive', x: m.x, y: m.y, dur: 0.7 });
    }
    this.sound('fire');
  }

  private ambushKill(id: number) {
    const am = this.ambushes.get(id);
    if (!am) return;
    if (am.area.monsters.some((m) => m.ambush === id && !m.dead)) return;
    if (am.wave < 3) {
      // One timer per wave, even if something that died gets back up and dies again.
      if (am.wave < 0) return;
      const wave = am.wave;
      am.wave = -1;
      this.msg(wave === 2 ? 'Something worse is coming...' : 'More are coming...', '#d080ff');
      this.addTimer(1.3, () => {
        am.wave = wave;
        this.ambushWave(id);
      });
      return;
    }
    this.ambushes.delete(id);
    if (this.area !== am.area) return;
    this.emit({ type: 'announce', text: 'Curse Broken', sub: 'The shrine gives up its hoard', color: '#9fd8ff' });
    this.sound('quest');
    this.earnDeed('ambush');
    this.fx({ kind: 'shrine', x: am.x, y: am.y, dur: 1.2 });
    const mlvl = this.mlvl(am.area.def);
    this.spawnDrops(am.x, am.y, mlvl, 'unique');
    this.spawnDrops(am.x, am.y, mlvl, 'chest');
    this.spawnDrops(am.x, am.y, mlvl, 'chest');
    this.addOrb(am.x, am.y, 'life');
    this.addOrb(am.x, am.y, 'mana');
    this.checkPurge();
  }

  // ---------------------------------------------------------------- elites, shrines, purges

  /** Extra tricks from an elite's modifiers. Returns true if one of them used up its turn. */
  private eliteTricks(m: Monster, tgt: { x: number; y: number }, d: number): boolean {
    const l = this.area.level;
    if (m.mods.includes('teleport')) {
      if (m.blinkAt === undefined) m.blinkAt = this.time + 1.5;
      else if (m.blinkAt <= this.time && d > 3.5 && d < 13) {
        m.blinkAt = this.time + this.luck.range(4.5, 7);
        const ang = this.luck.range(0, TAU);
        const to = { x: tgt.x + Math.cos(ang) * 1.4, y: tgt.y + Math.sin(ang) * 1.4 };
        if (isWalkable(l, to.x, to.y) && lineOfSight(l, to, tgt)) {
          this.fx({ kind: 'teleport', x: m.x, y: m.y, dur: 0.4 });
          this.placeEntity(m, to.x, to.y, m.def.radius);
          this.fx({ kind: 'teleport', x: m.x, y: m.y, dur: 0.4 });
          this.sound('portal', m);
          // A beat to react before it swings.
          m.atkCd = Math.max(m.atkCd, 0.5);
          return true;
        }
      }
    }
    if (m.mods.includes('mortar')) {
      if (m.mortarAt === undefined) m.mortarAt = this.time + 1.2;
      else if (m.mortarAt <= this.time && d < 10 && lineOfSight(l, m, tgt)) {
        m.mortarAt = this.time + 3.6;
        for (let i = 0; i < 2; i++) {
          const x = tgt.x + (i ? this.luck.range(-2, 2) : 0);
          const y = tgt.y + (i ? this.luck.range(-2, 2) : 0);
          const delay = 1.15 + i * 0.3;
          this.area.hazards.push({
            x, y, t: 0, delay, dur: 0.9, radius: 1.5, dmg: elemDamage('fire', (m.dmgMin + m.dmgMax) * 0.6), owner: 'monster', src: m,
            burnDps: m.dmgMax * 0.2, srcLevel: m.level, fired: false, quiet: true,
          });
          this.fx({ kind: 'meteor_mark', x, y, dur: delay, r: 1.5 });
        }
        this.sound('fire', m);
      }
    }
    return false;
  }

  /** The Storm Shrine: lightning leaps from the hero to whatever is near, and on from there. */
  private stormShrine(dt: number) {
    this.stormShrineT -= dt;
    if (this.stormShrineT > 0 || this.inTown) return;
    this.stormShrineT = 0.8;
    const p = this.player;
    const m = this.monstersNear(p.x, p.y, 7).find((x) => lineOfSight(this.area.level, p, x));
    if (!m) return;
    this.fx({ kind: 'chain', x: p.x, y: p.y, dur: 0.25, pts: [{ x: p.x, y: p.y }, { x: m.x, y: m.y }] });
    this.chainLightning(m, 2, elemDamage('light', (6 + this.char.level * 3.2) * this.luck.range(0.7, 1.3)));
  }

  /** Killing everything in an area pays out once: experience, and a pile of loot at the hero's feet. */
  private checkPurge() {
    const a = this.area;
    if (a.def.town || a.purged) return;
    if (a.monsters.some((m) => !m.dead && !m.thief)) return;
    // Not while an ambush has waves to come, or while the Embalmed Dead are still due to get back up.
    for (const am of this.ambushes.values()) if (am.area === a) return;
    if (a.monsters.some((m) => m.def.rises && !m.rose && !m.summoned && !m.used && m.deathKind !== 'burn')) return;
    a.purged = true;
    const c = this.char;
    c.purges = (c.purges ?? 0) + 1;
    this.emit({ type: 'announce', text: 'Area Purged', sub: `${a.def.name} lies silent`, color: '#9fe08a' });
    this.sound('quest');
    if (c.purges >= 10) this.earnDeed('purge_10');
    const gained = addXp(c, (xpForLevel(c.level + 1) - xpForLevel(c.level)) * 0.08);
    if (gained) this.levelUp();
    this.addTimer(0.7, () => {
      if (this.area !== a) return;
      const p = this.player;
      this.fx({ kind: 'coins', x: p.x, y: p.y, dur: 1.1, r: 2 });
      this.spawnDrops(p.x, p.y, this.mlvl(a.def), 'unique');
      this.spawnDrops(p.x, p.y, this.mlvl(a.def), 'chest');
    });
  }

  // ---------------------------------------------------------------- movement

  /** Axis-separated movement against walls. Returns false if fully blocked. */
  moveEntity(e: { x: number; y: number }, dx: number, dy: number, r: number): boolean {
    const l = this.area.level;
    let moved = false;
    if (dx && fits(l, e.x + dx, e.y, r)) (e.x += dx), (moved = true);
    if (dy && fits(l, e.x, e.y + dy, r)) (e.y += dy), (moved = true);
    if (moved) return true;
    // A step only lands where the body fits, so only a blocked one can be a body caught in a wall, unable to step anywhere.
    if (!this.unstick(e, r)) return false;
    if (dx && fits(l, e.x + dx, e.y, r)) e.x += dx;
    if (dy && fits(l, e.x, e.y + dy, r)) e.y += dy;
    return true;
  }

  /**
   * A body overlapping a wall or a veil can't take a single step: every spot it could step to overlaps too. Pushes it to
   * the nearest spot no more than a tile away where it fits, and never past a wall. True if it moved.
   */
  private unstick(e: { x: number; y: number }, r: number): boolean {
    const l = this.area.level;
    if (fits(l, e.x, e.y, r)) return false;
    // With its middle in the open, only spots in plain sight of it: a push never carries a body through a wall.
    const open = isWalkable(l, e.x, e.y);
    for (let i = 1; i <= 10; i++) {
      const d = i / 10;
      for (const [ux, uy] of UNSTICK_DIRS) {
        const x = e.x + ux * d;
        const y = e.y + uy * d;
        if (fits(l, x, y, r) && (!open || lineOfSight(l, e, { x, y }))) {
          e.x = x;
          e.y = y;
          return true;
        }
      }
    }
    return false;
  }

  /** Puts a body down somewhere other than by walking (a blink, a landing, a door), out of any wall it would overlap. */
  private placeEntity(e: { x: number; y: number }, x: number, y: number, r: number) {
    e.x = x;
    e.y = y;
    this.unstick(e, r);
  }

  // ---------------------------------------------------------------- queries for the UI

  get xpProgress(): number {
    const c = this.char;
    const lo = xpForLevel(c.level);
    const hi = xpForLevel(c.level + 1);
    return hi > lo ? (c.xp - lo) / (hi - lo) : 1;
  }

  focusMonster(): Monster | null {
    if (this.focusT <= 0) return null;
    const m = this.area.monsters.find((x) => x.id === this.focusId);
    return m && !m.dead ? m : null;
  }

  /**
   * The last few monsters in an area, once five or fewer are left, so that finishing it off is not a hunt in the dark.
   * In the Hollow Cave this is the quest's own list.
   */
  stragglers(): Monster[] {
    const a = this.area;
    if (a.def.quest === 'hollow' && this.questState('hollow') === 'active') return this.questStrays();
    if (a.def.town || a.purged) return [];
    const alive = a.monsters.filter((m) => !m.dead && !m.thief && !m.wyrm);
    if (alive.length <= 5) return alive;
    // An Underforge warden shows once the hero is near enough to hear it, so the stairs can be found.
    const warden = this.wardenAlive();
    return warden && Math.hypot(warden.x - this.player.x, warden.y - this.player.y) < 22 ? [warden] : [];
  }

  /** The current spree rank, if the run of kills has reached one. */
  spreeTier() {
    return this.streak.tier >= 0 ? SPREE_TIERS[this.streak.tier] : null;
  }

  groundLabel(g: GroundItem): { text: string; color: string } {
    if (g.gold) return { text: `${g.gold} Gold`, color: '#e8e2d0' };
    return { text: displayName(g.item!), color: itemColor(g.item!) };
  }

  classDef() {
    return CLASSES[this.char.classId];
  }
}

/** How fast an archer or caster steps back from a hero within 3 tiles, as a share of its speed. */
export const RANGED_BACKOFF = 0.55;

/** How far through a monster's melee swing the blow lands; the pose is drawn from the same fraction. */
const MELEE_STRIKE_AT = 0.55;

/**
 * Seconds from the start of a monster's melee swing to the blow. An imp's swipe lands in 0.3 s; bigger monsters
 * draw back for longer, up to 0.55 s, so their swings can be seen coming and stepped away from.
 */
export function meleeWindup(def: { scale: number }): number {
  return 0.3 + Math.min(0.25, Math.max(0, (def.scale - 1) * 0.25));
}

/** How far a monster's claws reach. A Hearth-Eater's long range is for drinking, not striking. */
function meleeRange(m: Monster) {
  return m.def.ai === 'eater' ? 0.5 : m.def.range;
}

function setTimeoutSim(w: World, t: number, fn: () => void) {
  if (t <= 0) fn();
  else w.addTimer(t, fn);
}

/** A colour pulled most of the way to white, so a dark boss still has a name that can be read. */
export function lighten(hex: string, k = 0.6): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function elemDamage(el: Element, amount: number): Damage {
  const d: Damage = { phys: 0, fire: 0, cold: 0, light: 0, poison: 0 };
  d[el] = amount;
  return d;
}

/** The damage type that dealt most of the killing blow decides the death. */
export function deathKindOf(d: Damage, res: Resists, overkill: boolean): DeathKind {
  const parts = {
    phys: d.phys * (1 - res.phys / 100), fire: d.fire * (1 - res.fire / 100), cold: d.cold * (1 - res.cold / 100), light: d.light * (1 - res.light / 100),
  };
  const top = (Object.entries(parts) as [keyof typeof parts, number][]).sort((a, b) => b[1] - a[1])[0];
  if (top[1] <= 0) return 'normal';
  if (top[0] === 'cold') return 'shatter';
  if (top[0] === 'fire') return 'burn';
  if (top[0] === 'light') return 'shock';
  return overkill ? 'gib' : 'normal';
}

function elemColor(d: Damage): string {
  if (d.fire > d.cold && d.fire > d.light) return '#ff8030';
  if (d.cold > d.light) return '#90d8ff';
  if (d.light > 0) return '#e8f0ff';
  return '#b01010';
}

export function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
}

