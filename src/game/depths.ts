import { AREAS, type AreaDef } from './areas';
import type { ThemeId } from './map';
import { MOD_LABEL, type UniqueMod } from './monsters';
import type { DailyResult } from './character';
import { hashSeed, type Rng } from './rng';

/**
 * The Underforge: an endless descent that opens under Emberwatch once the ember is home.
 * Every floor is rolled fresh from the run's seed, one monster level deeper than the last.
 * A warden holds the stairs on each floor, every fifth floor belongs to a boss, and from the
 * third floor down the whole floor carries afflictions that every creature on it shares.
 */

const PREFIX = 'depth:';
export const depthId = (d: number) => `${PREFIX}${d}`;
export const isDepthId = (id: string) => id.startsWith(PREFIX);
export const depthOf = (id: string) => (isDepthId(id) ? Number(id.slice(PREFIX.length)) : 0);

/** The town the Underforge is under: portals and respawns lead here. */
export const DEPTHS_TOWN = 'emberwatch_ruins';
/** Area level of the first floor before the difficulty offset, just past the Hellforge's Heart. */
export const DEPTH_BASE_LEVEL = 33;
/** Every this-many floors is a boss floor, and clearing one opens a place to start the next descent from. */
export const DEPTH_STRIDE = 5;

interface Layout {
  theme: ThemeId;
  gen: 'open' | 'rooms';
  pool: string[];
  cold?: boolean;
  storm?: boolean;
}

const LAYOUTS: Layout[] = [
  { theme: 'crypt', gen: 'rooms', pool: ['skeleton', 'archer', 'wraith', 'cultist', 'brute'] },
  { theme: 'hell', gen: 'rooms', pool: ['hound', 'cultist', 'brute', 'imp', 'hexer'] },
  { theme: 'cave', gen: 'open', pool: ['bat', 'ghoul', 'imp', 'hexer', 'hound'] },
  { theme: 'cistern', gen: 'rooms', pool: ['scorpion', 'scarab', 'shade', 'burrower'] },
  { theme: 'ruins', gen: 'rooms', pool: ['mummy', 'acolyte', 'shade', 'mirage', 'colossus'] },
  { theme: 'vault', gen: 'rooms', pool: ['acolyte', 'colossus', 'mirage', 'shade', 'raider'] },
  { theme: 'glass', gen: 'open', storm: true, pool: ['burrower', 'scarab', 'mirage', 'raider', 'kite'] },
  { theme: 'icemine', gen: 'rooms', cold: true, pool: ['frozen_miner', 'rime_thrall', 'slag_golem', 'snow_shade', 'frozen_bowman'] },
  { theme: 'foundry', gen: 'rooms', cold: true, pool: ['bellwarden', 'slag_golem', 'frozen_miner', 'hearth_eater', 'frozen_bowman'] },
  { theme: 'furnace', gen: 'rooms', cold: true, pool: ['slag_golem', 'bellwarden', 'hearth_eater', 'rime_thrall', 'rime_hound'] },
];

/** Monsters that can turn up on any floor, whatever it looks like. None of them needs its home area's rules. */
const INTRUDERS = ['imp', 'ghoul', 'skeleton', 'archer', 'bat', 'hound', 'brute', 'wraith', 'cultist', 'jackal', 'scarab', 'raider', 'kite', 'scorpion', 'burrower', 'mummy', 'colossus', 'shade', 'rime_hound', 'snow_shade', 'frozen_miner', 'frozen_bowman', 'slag_golem'];

/** Bosses that come back on the boss floors. Only ones whose fights need nothing from their old lairs. */
export const DEPTH_BOSSES = ['glutton', 'bishop', 'warden', 'skarn', 'karrik', 'embalmer', 'mother'];

/** Afflictions a floor can carry. Every monster on the floor has them, on top of its own. */
export const AFFLICTIONS: UniqueMod[] = ['fast', 'strong', 'stoneskin', 'extraLife', 'vampiric', 'fireEnch', 'coldEnch'];
const AFFLICTION_NAME: Partial<Record<UniqueMod, string>> = {
  fast: 'Hasted', strong: 'Mighty', stoneskin: 'Stoneclad', extraLife: 'Bloated', vampiric: 'Thirsting', fireEnch: 'Smouldering', coldEnch: 'Rimed',
};

export function afflictionLabel(m: UniqueMod): string {
  return `${AFFLICTION_NAME[m] ?? MOD_LABEL[m]} (${MOD_LABEL[m]})`;
}

/** How many afflictions a floor carries: none on the first two, then one more every ten floors, up to three. */
export function afflictionCount(depth: number): number {
  return depth < 3 ? 0 : Math.min(3, 1 + Math.floor(depth / 10));
}

export const isBossDepth = (depth: number) => depth % DEPTH_STRIDE === 0;

/** How much better the dead pay out down here, as magic find and gold find. */
export function depthFortune(depth: number): number {
  return Math.min(300, depth * 6);
}

/** Cinders a floor's warden leaves for the Forge. */
export function depthCinders(depth: number): number {
  return 6 + depth * 2 + (isBossDepth(depth) ? 20 + depth * 2 : 0);
}

/**
 * Floors a descent can start from: the first, and the one below each boss floor already cleared.
 * `best` is the deepest floor whose warden has fallen.
 */
export function depthStarts(best: number): number[] {
  const out = [1];
  for (let d = DEPTH_STRIDE; d <= best; d += DEPTH_STRIDE) out.push(d + 1);
  return out;
}

/** The Daily Descent's seed: the local calendar date as YYYYMMDD, so everyone playing that day gets the same floors. */
export function dailyDay(d: Date): number {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

/** Each daily floor is rolled from the day and its depth alone, so nothing else the hero does can change it. */
export function dailyFloorSeed(day: number, depth: number): number {
  return hashSeed('daily', day, depth);
}

/** Whether a daily result beats another: deeper first, then faster, then fewer deaths. */
export function dailyBetter(a: DailyResult, b?: DailyResult): boolean {
  if (!b) return true;
  if (a.floor !== b.floor) return a.floor > b.floor;
  if (a.time !== b.time) return a.time < b.time;
  return a.deaths < b.deaths;
}

/** Rolls a floor. The same depth and rng always give the same floor. */
export function depthDef(depth: number, rng: Rng): AreaDef {
  const lay = rng.pick(LAYOUTS);
  const like = AREAS.find((a) => a.spec.theme === lay.theme)!;
  const boss = isBossDepth(depth);
  const monsters = rng.shuffle(lay.pool.slice()).slice(0, 4);
  // One or two strangers from elsewhere, so no two floors of a kind fight the same.
  for (const id of rng.shuffle(INTRUDERS.slice()).slice(0, rng.int(1, 2))) if (!monsters.includes(id)) monsters.push(id);
  const size = lay.gen === 'open' ? rng.int(58, 66) : rng.int(54, 62);
  return {
    id: depthId(depth),
    name: `The Underforge: Depth ${depth}`,
    alvl: DEPTH_BASE_LEVEL + depth,
    monsters,
    packs: Math.min(20, 11 + Math.floor(depth / 3)),
    dark: like.dark,
    light: like.light,
    act: 3,
    cold: lay.cold,
    storm: lay.storm,
    depth,
    afflictions: rng.shuffle(AFFLICTIONS.slice()).slice(0, afflictionCount(depth)),
    superUnique: boss ? DEPTH_BOSSES[(depth / DEPTH_STRIDE - 1) % DEPTH_BOSSES.length] : undefined,
    spec: {
      // A floor of rooms is rolled a little larger than its size, to make room for the warden's hall.
      gen: lay.gen, w: size + (lay.gen === 'rooms' ? 8 : 0), h: size + (lay.gen === 'rooms' ? 8 : 0), theme: lay.theme, density: 0.4, bossLair: lay.gen === 'rooms',
      links: [
        { to: DEPTHS_TOWN, label: 'Climb out to Emberwatch Ruins', kind: 'up' },
        { to: depthId(depth + 1), label: `Descend to Depth ${depth + 1}`, kind: 'down' },
      ],
    },
  };
}

/** Gifts taken after a warden falls. Each lasts until the descent ends, and the same one can be taken up to BOON_MAX times. */
export type BoonId = 'whetted' | 'thick_hide' | 'fleet' | 'bloodthirst' | 'wellspring' | 'pyre' | 'captain' | 'fortune';

/** What a boon does when held `n` times: each pick adds the same again. */
const BOON_SAY: Record<BoonId, (n: number) => string> = {
  whetted: (n) => `You deal ${15 * n}% more damage`,
  thick_hide: (n) => `You take ${10 * n}% less damage`,
  fleet: (n) => `+${10 * n}% run speed and +${10 * n}% attack speed`,
  bloodthirst: (n) => `Each kill restores ${2 * n}% of your maximum life`,
  wellspring: (n) => `Each kill restores ${2 * n}% of your maximum mana`,
  pyre: (n) => `A slain monster has a ${20 * n}% chance to burst, dealing 25% of its maximum life as fire to monsters within 2.5 tiles`,
  captain: (n) => `Your servants and hirelings deal ${25 * n}% more damage`,
  fortune: (n) => `+${40 * n}% magic find and gold find`,
};

const BOON_NAME: Record<BoonId, string> = {
  whetted: 'Whetted', thick_hide: 'Thick Hide', fleet: 'Fleet', bloodthirst: 'Bloodthirst', wellspring: 'Wellspring', pyre: 'Pyre', captain: 'Captain', fortune: 'Fortune',
};

/** Each boon's name, and what one pick of it does. */
export const BOONS = Object.fromEntries(
  (Object.keys(BOON_NAME) as BoonId[]).map((id) => [id, { name: BOON_NAME[id], text: BOON_SAY[id](1) }]),
) as Record<BoonId, { name: string; text: string }>;

/** What a boon held `n` times does altogether. */
export const boonText = (id: BoonId, n: number) => BOON_SAY[id](n);

/** The boons held, each once with how many times it was taken, in the order first taken. */
export function boonTally(held: readonly BoonId[]): { id: BoonId; n: number }[] {
  const out: { id: BoonId; n: number }[] = [];
  for (const id of held) {
    const row = out.find((r) => r.id === id);
    if (row) row.n++;
    else out.push({ id, n: 1 });
  }
  return out;
}

export const BOON_IDS = Object.keys(BOONS) as BoonId[];
/** How many times one boon can be taken in a descent. */
export const BOON_MAX = 3;

/**
 * Three different boons to choose between, none of them one already held BOON_MAX times. Every boon is shuffled and
 * the first three still open are taken, so the same rng gives the same offer to everyone holding the same boons.
 * Fewer than three only once nearly everything is held in full.
 */
export function rollBoons(rng: Rng, held: Record<string, number>): BoonId[] {
  return rng.shuffle(BOON_IDS.slice()).filter((id) => (held[id] ?? 0) < BOON_MAX).slice(0, 3);
}

/** The Daily Descent's offer on a floor is rolled from the day and the depth alone, like the floor itself. */
export function dailyBoonSeed(day: number, depth: number): number {
  return hashSeed('boon', day, depth);
}
