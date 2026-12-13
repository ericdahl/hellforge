import { baseOf, describeMods, POWERS, SETS, UNIQUES, type ItemKind, type Mod, type StatKey } from '../game/items';
import { baseIconUrl } from '../render/icons';
import { h } from './dom';
import type { Collection } from './save';

/**
 * The Collection: every unique and every set piece in the game, and which of them any hero on this device has found.
 * The page is built from the item lists and the saved ids only, so it can be shown from the title screen as well as
 * in play.
 */

export interface CollectionEntry {
  id: string;
  name: string;
  base: string;
  found: boolean;
  /** The item's fixed properties, as a tooltip shows them; ranges where a property rolls. */
  lines: string[];
}

export interface CollectionGroup {
  title: string;
  entries: CollectionEntry[];
}

export interface CollectionData {
  groups: CollectionGroup[];
  uniques: { found: number; total: number };
  setPieces: { found: number; total: number };
}

/** Uniques are grouped by what they are, in the order a hero wears them. */
const KIND_GROUPS: [ItemKind, string][] = [
  ['weapon', 'Weapons'], ['shield', 'Shields'], ['helm', 'Helms'], ['armor', 'Armor'], ['gloves', 'Gloves'],
  ['belt', 'Belts'], ['boots', 'Boots'], ['ring', 'Rings'], ['amulet', 'Amulets'],
];

/**
 * A property that rolls between two values, as one line: "+60-90% Enhanced Damage". The line is written for the least
 * and the most it can be, and wherever a number differs the two are joined.
 */
export function rangeLines(mods: { stat: StatKey; min: number; max: number }[]): string[] {
  const lo = describeMods(mods.map((m): Mod => ({ stat: m.stat, value: m.min })));
  const hi = describeMods(mods.map((m): Mod => ({ stat: m.stat, value: m.max })));
  return lo.map((a, i) => {
    const b = hi[i];
    if (a === b) return a;
    const nb = b.match(/\d+/g) ?? [];
    let k = 0;
    return a.replace(/\d+/g, (n) => {
      const other = nb[k++];
      return other !== undefined && other !== n ? `${n}-${other}` : n;
    });
  });
}

export function collectionData(saved: Collection): CollectionData {
  const have = new Set(saved.uniques);
  const haveSet = new Set(saved.setPieces);
  const groups: CollectionGroup[] = [];
  for (const [kind, title] of KIND_GROUPS) {
    const entries = UNIQUES.filter((u) => baseOf(u.base).kind === kind).map((u) => ({ id: u.id, name: u.name, base: u.base, found: have.has(u.id), lines: [...rangeLines(u.mods), ...(u.power ? [POWERS[u.power]] : [])] }));
    if (entries.length) groups.push({ title, entries });
  }
  for (const s of SETS) {
    groups.push({ title: s.name, entries: s.pieces.map((p) => ({ id: p.id, name: p.name, base: p.base, found: haveSet.has(p.id), lines: rangeLines(p.mods) })) });
  }
  const pieces = SETS.flatMap((s) => s.pieces);
  return {
    groups,
    uniques: { found: UNIQUES.filter((u) => have.has(u.id)).length, total: UNIQUES.length },
    setPieces: { found: pieces.filter((p) => haveSet.has(p.id)).length, total: pieces.length },
  };
}

/** The page itself: the count, then each group as a grid of pictures. Tapping a found one shows what it does. */
export function collectionView(saved: Collection): HTMLElement {
  const d = collectionData(saved);
  const detail = h('div', { class: 'col-detail dim small' }, 'Tap a piece you have found to see what it does.');
  let picked: HTMLElement | null = null;
  const show = (el: HTMLElement, e: CollectionEntry, set: boolean) => {
    picked?.classList.remove('sel');
    picked = el;
    el.classList.add('sel');
    detail.className = 'col-detail';
    detail.replaceChildren(
      h('div', { class: set ? 'col-dname r-set-c' : 'col-dname r-unique-c' }, e.name),
      h('div', { class: 'dim small' }, baseOf(e.base).name),
      ...e.lines.map((l) => h('div', { class: 'col-line' }, l)),
    );
  };
  const sets = new Set(SETS.map((s) => s.name));
  return h(
    'div',
    { class: 'collection' },
    h('div', { class: 'col-count' }, `Uniques ${d.uniques.found} / ${d.uniques.total} · Set pieces ${d.setPieces.found} / ${d.setPieces.total}`),
    detail,
    ...d.groups.map((g) => {
      const set = sets.has(g.title);
      return h(
        'div',
        { class: 'col-group' },
        h('div', { class: `col-h ${set ? 'set' : ''}` }, g.title),
        h('div', { class: 'col-grid' }, ...g.entries.map((e) => {
          const el: HTMLElement = h(
            'button',
            {
              class: `col-e ${e.found ? (set ? 'found set' : 'found') : 'missing'}`,
              'data-id': e.id,
              title: e.found ? [e.name, ...e.lines].join('\n') : 'Not yet found',
              'aria-label': e.found ? e.name : 'Not yet found',
              disabled: !e.found,
              onclick: () => e.found && show(el, e, set),
            },
            h('img', { src: baseIconUrl(e.base), alt: '', draggable: 'false' }),
            h('span', { class: 'col-name' }, e.found ? e.name : '???'),
          );
          return el;
        })),
      );
    }),
  );
}
