import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadSettings } from '../src/ui/save';

function stored(v: unknown) {
  vi.stubGlobal('localStorage', { getItem: () => (v === undefined ? null : JSON.stringify(v)) });
}

describe('volume settings', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('start at full volume with nothing saved', () => {
    stored(undefined);
    const s = loadSettings();
    expect(s.soundVol).toBe(1);
    expect(s.musicVol).toBe(1);
  });

  it('are full in settings saved before the sliders existed', () => {
    stored({ sound: false, music: true, labels: 'rare' });
    const s = loadSettings();
    expect(s.soundVol).toBe(1);
    expect(s.musicVol).toBe(1);
    expect(s.sound).toBe(false);
    expect(s.labels).toBe('rare');
  });

  it('come back as saved', () => {
    stored({ sound: true, music: true, soundVol: 0.4, musicVol: 0.75 });
    const s = loadSettings();
    expect(s.soundVol).toBe(0.4);
    expect(s.musicVol).toBe(0.75);
  });
});
