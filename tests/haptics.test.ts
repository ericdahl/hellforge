import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BUZZ_GAP, Haptics } from '../src/ui/haptics';
import { loadSettings } from '../src/ui/save';

describe('haptics', () => {
  let now = 1000;
  let calls: (number | number[])[] = [];
  beforeEach(() => {
    now = 1000;
    calls = [];
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('navigator', { vibrate: (p: number | number[]) => (calls.push(p), true) });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('starts at most one pattern in any 120 ms', () => {
    const h = new Haptics();
    h.buzz(30);
    for (let i = 0; i < 10; i++) {
      now += 10;
      h.buzz(30);
    }
    expect(calls).toEqual([30]);
    now = 1000 + BUZZ_GAP;
    h.buzz([20, 40, 20]);
    expect(calls).toEqual([30, [20, 40, 20]]);
  });

  it('stays still when switched off', () => {
    const h = new Haptics();
    h.enabled = false;
    h.buzz(30);
    expect(calls).toEqual([]);
  });

  it('is unsupported without navigator.vibrate or a touch screen, and never throws', () => {
    expect(Haptics.supported).toBe(true);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('window', {});
    expect(Haptics.supported).toBe(false);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('navigator', {});
    expect(Haptics.supported).toBe(false);
    expect(() => new Haptics().buzz(30)).not.toThrow();
    vi.stubGlobal('navigator', {
      vibrate: () => {
        throw new Error('no');
      },
    });
    expect(() => new Haptics().buzz(30)).not.toThrow();
  });

  it('is on in settings saved before the switch existed', () => {
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ sound: false, music: true }) });
    const s = loadSettings();
    expect(s.sound).toBe(false);
    expect(s.vibration).toBe(true);
  });
});
