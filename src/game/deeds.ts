/**
 * Deeds: twelve goals a hero can set themselves once the story is not enough. Each is earned once, when the thing it
 * asks for happens (World.earnDeed, called from where that happens), and pays a little gold or a few Cinders.
 */

export type DeedId =
  | 'massacre' | 'hell_unleashed' | 'tithe_5' | 'purge_10' | 'dry_hall' | 'ambush'
  | 'wyrm' | 'forge_10' | 'full_set' | 'depth_10' | 'nightmare' | 'hell';

export interface DeedDef {
  id: DeedId;
  name: string;
  /** What it asks for, as the character sheet shows it before it is earned. */
  ask: string;
  gold?: number;
  cinders?: number;
}

export const DEEDS: DeedDef[] = [
  { id: 'massacre', name: 'Massacre', ask: 'Reach a Massacre: 16 kills in one spree', gold: 500 },
  { id: 'hell_unleashed', name: 'Hell Unleashed', ask: 'Reach the last rank of a spree: 50 kills', cinders: 40 },
  { id: 'tithe_5', name: 'Tax Collector', ask: 'Catch 5 Tithe Imps', gold: 2000 },
  { id: 'purge_10', name: 'Scourge', ask: 'Purge 10 areas', cinders: 30 },
  { id: 'dry_hall', name: 'Dry Hall', ask: 'Kill a boss in its sealed hall without drinking a potion inside', cinders: 40 },
  { id: 'ambush', name: 'Unbowed', ask: 'Survive all three waves of a Cursed shrine', gold: 1000 },
  { id: 'wyrm', name: 'Wyrmbreaker', ask: 'Make the Brass Wyrm yield', cinders: 60 },
  { id: 'forge_10', name: 'Master Smith', ask: 'Heat an item to +10 at the Forge', cinders: 60 },
  { id: 'full_set', name: 'Matched', ask: 'Wear every piece of a set at once', gold: 3000 },
  { id: 'depth_10', name: 'Delver', ask: 'Clear Depth 10 of the Underforge', cinders: 80 },
  { id: 'nightmare', name: "Nightmare's End", ask: 'Finish Act 3 on Nightmare', cinders: 100 },
  { id: 'hell', name: "Hell's End", ask: 'Finish Act 3 on Hell', cinders: 200 },
];

export const DEED_BY_ID = Object.fromEntries(DEEDS.map((d) => [d.id, d])) as Record<DeedId, DeedDef>;

/** What a deed pays, in a few words: "+500 gold", "+40 Cinders". */
export function deedReward(d: DeedDef): string {
  return [d.gold ? `+${d.gold.toLocaleString()} gold` : '', d.cinders ? `+${d.cinders} Cinders` : ''].filter(Boolean).join(' · ');
}
