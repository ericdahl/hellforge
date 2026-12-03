import { isTouch } from './dom';

/** At most one pattern starts in any this many milliseconds, so a flurry of hits is one buzz, not a storm. */
export const BUZZ_GAP = 120;

/** Vibration patterns in milliseconds (on, off, on...). */
export const BUZZ = {
  heavyHit: 30,
  lowLife: [20, 40, 20],
  bossBlow: 60,
  bossDeath: [40, 60, 120],
  levelUp: [20, 30, 20, 30, 60],
  bigDrop: [15, 40, 15],
  dodge: 10,
} satisfies Record<string, number | number[]>;

/** Short vibrations on phones. Browsers without `navigator.vibrate` (iOS Safari) or whose call throws are left alone. */
export class Haptics {
  enabled = true;
  private last = -Infinity;

  /** Whether this is a touch device whose browser can vibrate. Read each time, so a test can stub `navigator.vibrate`. */
  static get supported(): boolean {
    try {
      return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && isTouch();
    } catch {
      return false;
    }
  }

  buzz(pattern: number | number[]) {
    if (!this.enabled || !Haptics.supported) return;
    const now = performance.now();
    if (now - this.last < BUZZ_GAP) return;
    this.last = now;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Some browsers throw instead of returning false; a buzz is never worth an error.
    }
  }
}
