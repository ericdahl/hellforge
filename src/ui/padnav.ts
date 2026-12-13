/** A way the D-pad is pressed. */
export type NavDir = 'up' | 'down' | 'left' | 'right';

/** A box on screen, in CSS pixels. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Which of `boxes` the D-pad moves to from `from`: the nearest one that lies that way, keeping to the same row or
 * column when there is one, so stepping right along a row of items does not drop to the row below. -1 when nothing
 * lies that way.
 */
export function nextBox(from: Box, boxes: readonly Box[], dir: NavDir): number {
  const horiz = dir === 'left' || dir === 'right';
  const sign = dir === 'right' || dir === 'down' ? 1 : -1;
  // Along the way pressed (a), and across it (b), for a box: where it starts, where it ends, and its middle.
  const a0 = (r: Box) => (horiz ? r.x : r.y);
  const a1 = (r: Box) => (horiz ? r.x + r.w : r.y + r.h);
  const b0 = (r: Box) => (horiz ? r.y : r.x);
  const b1 = (r: Box) => (horiz ? r.y + r.h : r.x + r.w);
  const mid = (lo: number, hi: number) => (lo + hi) / 2;
  let best = -1;
  let bestScore = Infinity;
  boxes.forEach((r, i) => {
    // It has to lie beyond the middle of the box we are on, that way.
    const ahead = (mid(a0(r), a1(r)) - mid(a0(from), a1(from))) * sign;
    if (ahead < 1) return;
    const gap = Math.max(0, sign > 0 ? a0(r) - a1(from) : a0(from) - a1(r));
    // Sharing some of the row (or column) counts as straight ahead; anything else is as far off as its middle is.
    const overlap = Math.min(b1(r), b1(from)) - Math.max(b0(r), b0(from));
    const drift = Math.abs(mid(b0(r), b1(r)) - mid(b0(from), b1(from)));
    const off = overlap > 1 ? 0 : drift;
    const score = gap + ahead * 0.1 + off * 3 + drift * 0.05;
    if (score < bestScore) (bestScore = score), (best = i);
  });
  return best;
}

/** What the D-pad can land on in a panel: buttons, sliders and item tiles. */
const FOCUSABLE = 'button:not([disabled]), input[type=range], [data-uid]';

/** These take the focus when they appear: the hammer's timing game, and a forge job's list of choices. */
const GRABS = '.strike-btn, .forge-mode button:not([disabled])';

/** Where the focus first goes in a panel: the skill picked in the tree, an item, the main button, then anything. */
const FIRST = ['.tnode.sel', '[data-uid]', '.btn.primary:not([disabled])', '.p-body button:not([disabled])'];

/** Classes that come and go with what is picked or pressed, so they do not make a button a different one. */
const PASSING = new Set(['sel', 'on', 'pad-focus', 'down', 'flash', 'off']);

/** A name for an element that survives the panel being drawn again: the item, skill or tab it is, or its kind and words. */
function keyOf(el: HTMLElement): string {
  const d = el.dataset;
  if (d.uid) return `uid:${d.uid}`;
  if (d.skill) return `skill:${d.skill}`;
  if (d.tab) return `tab:${d.tab}`;
  const cls = [...el.classList].filter((c) => !PASSING.has(c)).join('.');
  return `${el.tagName}.${cls}|${d.slot ?? ''}|${el.getAttribute('aria-label') ?? (el.textContent ?? '').trim().slice(0, 40)}`;
}

function boxOf(el: Element): Box {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
}

/**
 * The focused cell of a panel, moved by the D-pad and shown as an outline (class `pad-focus`). Panels are drawn
 * afresh whenever anything changes, so the focus is remembered by what it is (`keyOf`) and where it was, and found
 * again in the new drawing.
 */
export class PadNav {
  el: HTMLElement | null = null;
  private key = '';
  private at: { x: number; y: number } | null = null;
  private grabbed = false;
  private root: HTMLElement | null = null;

  /** Forget the focus, as when another panel opens. */
  reset() {
    this.set(null);
    this.key = '';
    this.at = null;
    this.grabbed = false;
    this.root = null;
  }

  /** The focusable things in a panel that are on show. */
  private items(root: HTMLElement): HTMLElement[] {
    return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => {
      if (el.classList.contains('p-close')) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }

  private set(el: HTMLElement | null) {
    if (this.el && this.el !== el) this.el.classList.remove('pad-focus');
    this.el = el;
    if (!el) return;
    el.classList.add('pad-focus');
    this.key = keyOf(el);
    const b = boxOf(el);
    this.at = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  }

  private show(el: HTMLElement | null) {
    this.set(el);
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /**
   * Makes sure something in `root` is focused: the same thing as before if it is still there, the nearest thing to
   * where it was if not, or the panel's first thing worth looking at.
   */
  sync(root: HTMLElement) {
    if (root !== this.root) {
      this.reset();
      this.root = root;
    }
    const grab = root.querySelector<HTMLElement>(GRABS);
    if (grab && !this.grabbed) {
      this.grabbed = true;
      return this.show(grab);
    }
    this.grabbed = !!grab;
    if (this.el && this.el.isConnected && root.contains(this.el)) {
      this.el.classList.add('pad-focus');
      return;
    }
    const items = this.items(root);
    if (!items.length) return this.set(null);
    let el = this.key ? items.find((x) => keyOf(x) === this.key) : undefined;
    if (!el && this.at) {
      const { x, y } = this.at;
      let bd = Infinity;
      for (const it of items) {
        const b = boxOf(it);
        const d = Math.hypot(b.x + b.w / 2 - x, b.y + b.h / 2 - y);
        if (d < bd) (bd = d), (el = it);
      }
    }
    if (!el) for (const sel of FIRST) if ((el = items.find((x) => x.matches(sel)))) break;
    this.show(el ?? items[0]);
  }

  /** Moves the focus one step; on a slider, left and right move the slider instead. */
  move(root: HTMLElement, dir: NavDir) {
    this.sync(root);
    const cur = this.el;
    if (!cur) return;
    if (cur instanceof HTMLInputElement && cur.type === 'range' && (dir === 'left' || dir === 'right')) {
      const step = Number(cur.step) || 1;
      const v = Math.max(Number(cur.min || 0), Math.min(Number(cur.max || 100), Number(cur.value) + (dir === 'right' ? step : -step)));
      if (v !== Number(cur.value)) {
        cur.value = String(v);
        cur.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return;
    }
    const items = this.items(root).filter((x) => x !== cur);
    const i = nextBox(boxOf(cur), items.map(boxOf), dir);
    if (i >= 0) this.show(items[i]);
  }

  /** A: a click on the focused thing. */
  press() {
    this.el?.click();
  }
}
