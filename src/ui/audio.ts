import { AREA_BY_ID, type AreaDef } from '../game/areas';
import { VOICES } from '../game/monsters';
import type { SoundId } from '../game/world';
import { Music } from './music';

/** Area themes whose ground is hard: footsteps tap. */
const STONE_GROUND = new Set(['crypt', 'chapel', 'vault', 'ruins', 'cistern', 'icemine', 'foundry', 'furnace', 'heart', 'hell']);
/** Area themes whose ground is sand or glass: footsteps hiss softly. */
const SAND_GROUND = new Set(['desert', 'glass', 'mesa', 'oasis']);

/** The effects' master gain at 100%. */
const SFX_GAIN = 0.5;

/** Sounds that vary a little in pitch each time, so a long fight is not one blow repeated. Tunes stay exact. */
const BENT = new Set<SoundId>([
  'swing', 'hit', 'miss', 'death', 'hurt', 'step', 'bow', 'thud', 'boom', 'block', 'crack', 'chest',
  ...VOICES.flatMap((v): SoundId[] => [`die_${v}`, `wake_${v}`]),
]);
/** How far either way a bent sound may go. */
const BEND = 0.06;
/** Never more than this far into one ear. */
const MAX_PAN = 0.7;
/** Full volume this close (tiles), falling in a straight line to FAR_VOL at FAR and staying there. */
const NEAR = 4;
const FAR = 16;
const FAR_VOL = 0.2;

/**
 * Where a sound sits for the hero: its pan from how far left or right of the hero it is on screen, as a share of half
 * the screen, and its volume from how far away it is in tiles. Off-screen sounds are faint, not silent.
 */
export function placeSound(heroScreenX: number, soundScreenX: number, halfWidth: number, tiles: number): { pan: number; vol: number } {
  const side = Math.max(-1, Math.min(1, (soundScreenX - heroScreenX) / Math.max(1, halfWidth)));
  const vol = tiles <= NEAR ? 1 : tiles >= FAR ? FAR_VOL : 1 - ((tiles - NEAR) / (FAR - NEAR)) * (1 - FAR_VOL);
  return { pan: side * MAX_PAN, vol };
}

/** Tiny procedural sound bank on WebAudio; no audio files needed. */
export class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  /** Where tone and hiss connect: the master, or a positioned sound's own gain and panner while it is being made. */
  private out: AudioNode | null = null;
  /** The pitch of the sound being made, as a share of its written pitch. */
  private bend = 1;
  private noise: AudioBuffer | null = null;
  private last: Partial<Record<SoundId, number>> = {};
  private ambient: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  enabled = true;
  musicOn = true;
  /** The Sound slider, 0 to 1, over the effects' full gain of `SFX_GAIN`. */
  volume = 1;
  /** The Music slider, 0 to 1, passed on to the score. */
  musicVolume = 1;
  music: Music | null = null;
  private area = 'town';
  private areaDef: AreaDef | undefined;
  /** The mood of the area the hero is in, which comes back when a boss fight ends. */
  private areaTheme = 'town';
  /** A boss bar is up: the score plays the boss mood whatever the area. */
  private boss = false;

  /** Must be called from a user gesture on iOS. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? SFX_GAIN * this.volume : 0;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.music = new Music(this.ctx, this.noise, this.master);
    this.music.setVolume(this.musicVolume);
    this.music.setEnabled(this.musicOn && this.enabled);
    this.ambience(this.area, this.areaDef ?? AREA_BY_ID[this.area]);
  }

  /** Stop everything and release the audio device (leaving the game). */
  close() {
    this.music?.dispose();
    this.music = null;
    void this.ctx?.close();
    this.ctx = null;
  }

  setMusic(on: boolean) {
    this.musicOn = on;
    this.music?.setEnabled(on && this.enabled);
  }

  /** A boss fight starts or ends. Changing area keeps this, so the caller must clear it when the bar goes. */
  setBoss(on: boolean) {
    this.boss = on;
    this.music?.setTheme(on ? 'boss' : this.areaTheme);
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? SFX_GAIN * this.volume : 0;
    this.music?.setEnabled(this.musicOn && on);
  }

  /** The Sound slider: effects, the area's background noise and ambient events. Off still silences. */
  setVolume(v: number) {
    this.volume = v;
    if (this.master) this.master.gain.value = this.enabled ? SFX_GAIN * v : 0;
  }

  /** The Music slider. */
  setMusicVolume(v: number) {
    this.musicVolume = v;
    this.music?.setVolume(v);
  }

  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    const t = c.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(f0 * this.bend, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * this.bend), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.out ?? this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** A footstep for the ground of the current area, with its pitch varied a little so a walk doesn't sound like a machine. */
  private step() {
    const v = 0.85 + Math.random() * 0.3;
    const t = this.areaTheme;
    if (t === 'snow' || t === 'snowtown') return this.hiss(0.07, 0.07, 2200 * v, 0.8);
    if (STONE_GROUND.has(t)) {
      this.hiss(0.03, 0.06, 1400 * v, 2);
      return this.tone('sine', 120 * v, 80 * v, 0.04, 0.04);
    }
    if (SAND_GROUND.has(t)) return this.hiss(0.06, 0.04, 900 * v, 0.6);
    return this.hiss(0.04, 0.05, 300 * v, 1);
  }

  private hiss(dur: number, vol: number, freq: number, q = 1, type: BiquadFilterType = 'bandpass', delay = 0) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq * this.bend;
    f.Q.value = q;
    const g = c.createGain();
    const t = c.currentTime + delay;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.out ?? this.master!);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  /**
   * Plays a sound: in the middle at full strength, or, given a place (see placeSound), through a gain and a stereo
   * panner of its own. Those two nodes are held by nothing but the sound's own sources, so they go when it ends. A
   * browser with no stereo panner (old Safari) gets the volume alone.
   */
  play(id: SoundId, o?: { pan: number; vol: number }) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    if ((this.last[id] ?? -1) > now - 0.05) return;
    this.last[id] = now;
    this.bend = BENT.has(id) ? 1 + (Math.random() * 2 - 1) * BEND : 1;
    if (o) {
      const g = this.ctx.createGain();
      g.gain.value = o.vol;
      const pan = typeof this.ctx.createStereoPanner === 'function' ? this.ctx.createStereoPanner() : null;
      if (pan) {
        pan.pan.value = o.pan;
        g.connect(pan).connect(this.master!);
      } else g.connect(this.master!);
      this.out = g;
    }
    try {
      this.voice(id);
    } finally {
      this.out = null;
      this.bend = 1;
    }
  }

  private voice(id: SoundId) {
    switch (id) {
      case 'swing': return this.hiss(0.12, 0.25, 1800, 0.8);
      case 'hit': this.hiss(0.08, 0.5, 600, 1); return this.tone('square', 140, 60, 0.08, 0.12);
      case 'miss': return this.hiss(0.08, 0.15, 2500, 2);
      case 'death': this.tone('sawtooth', 220, 50, 0.4, 0.12); return this.hiss(0.3, 0.2, 400, 0.6);
      // The hero going down: a long low fall, then the thud of the body landing.
      case 'herodeath': this.tone('sawtooth', 200, 45, 0.7, 0.16); this.tone('sine', 110, 40, 0.8, 0.2); return this.hiss(0.12, 0.35, 160, 0.7, 'lowpass', 0.4);
      case 'hurt': return this.tone('sawtooth', 160, 90, 0.18, 0.2);
      case 'gold': [1500, 2100, 2600].forEach((f, i) => this.tone('triangle', f, f * 0.98, 0.08, 0.08, i * 0.04)); return;
      case 'item': return this.tone('triangle', 520, 380, 0.12, 0.15);
      // The interface: quieter than any blow, since they are heard all the time.
      case 'ui_open': return this.hiss(0.09, 0.08, 700, 0.7);
      case 'ui_close': return this.hiss(0.06, 0.06, 500, 0.7);
      case 'equip_metal': this.hiss(0.04, 0.2, 4000, 1.5); this.tone('square', 1700, 1650, 0.06, 0.05); return this.tone('triangle', 3400, 3300, 0.25, 0.04);
      case 'equip_leather': this.hiss(0.12, 0.18, 500, 0.6, 'lowpass'); return this.tone('sine', 140, 90, 0.08, 0.1);
      case 'equip_wood': this.tone('triangle', 420, 300, 0.07, 0.14); return this.hiss(0.03, 0.1, 1500, 2);
      case 'equip_trinket': this.tone('sine', 2200, 2150, 0.25, 0.07); return this.tone('sine', 3300, 3250, 0.18, 0.03);
      case 'point_skill': this.tone('triangle', 660, 660, 0.14, 0.1); return this.tone('triangle', 990, 990, 0.3, 0.1, 0.1);
      case 'point_stat': return this.tone('triangle', 880, 860, 0.05, 0.07);
      case 'rare': this.hiss(0.25, 0.08, 6000, 1.5); [740, 1109].forEach((f, i) => this.tone('triangle', f, f, 0.32, 0.13, i * 0.1)); return;
      case 'unique': [660, 880, 1320].forEach((f, i) => this.tone('sine', f, f, 0.5, 0.12, i * 0.09)); return;
      case 'potion': this.hiss(0.2, 0.2, 900, 3); return this.tone('sine', 300, 600, 0.2, 0.1);
      case 'levelup': [392, 523, 659, 784].forEach((f, i) => this.tone('triangle', f, f, 0.6, 0.15, i * 0.12)); return;
      case 'fire': this.hiss(0.35, 0.3, 700, 0.5, 'lowpass'); return this.tone('sawtooth', 120, 60, 0.3, 0.06);
      case 'cold': this.hiss(0.25, 0.25, 3500, 2); return this.tone('sine', 1200, 600, 0.25, 0.06);
      case 'light': this.hiss(0.2, 0.3, 5000, 0.5, 'highpass'); return this.tone('square', 900, 200, 0.12, 0.05);
      case 'bow': this.tone('triangle', 260, 120, 0.1, 0.15); return this.hiss(0.08, 0.15, 3000, 2);
      case 'portal': return [300, 450, 600].forEach((f, i) => this.tone('sine', f, f * 1.5, 0.5, 0.08, i * 0.06));
      case 'nova': return this.hiss(0.5, 0.35, 2600, 0.7);
      case 'block': return this.tone('square', 900, 700, 0.06, 0.12);
      case 'shrine': return [523, 659, 784, 1046].forEach((f, i) => this.tone('sine', f, f, 0.4, 0.1, i * 0.07));
      case 'chest': return this.tone('square', 200, 120, 0.12, 0.1);
      case 'boom': this.hiss(0.5, 0.6, 180, 0.6, 'lowpass'); return this.tone('sine', 90, 30, 0.45, 0.35);
      case 'nomana': return this.tone('sine', 200, 160, 0.15, 0.1);
      case 'thud': this.hiss(0.1, 0.35, 180, 0.7, 'lowpass'); return this.tone('sine', 110, 55, 0.16, 0.3);
      case 'roar': this.tone('sawtooth', 110, 60, 0.6, 0.18); return this.hiss(0.6, 0.2, 300, 0.8, 'lowpass');
      case 'quest': return [523, 659, 784, 659, 1046].forEach((f, i) => this.tone('triangle', f, f, 0.35, 0.12, i * 0.13));
      case 'step': return this.step();
      case 'dodge': this.hiss(0.16, 0.22, 900, 0.7, 'highpass'); return this.tone('sine', 420, 180, 0.14, 0.05);
      case 'orb': this.tone('sine', 620, 1240, 0.22, 0.12); return this.tone('triangle', 930, 1860, 0.2, 0.05, 0.05);
      case 'spree': this.hiss(0.3, 0.2, 240, 0.7, 'lowpass'); [196, 294, 392].forEach((f, i) => this.tone('sawtooth', f, f * 1.01, 0.42, 0.09, i * 0.07)); return;
      case 'cackle': [900, 1150, 820, 1250, 760].forEach((f, i) => this.tone('square', f, f * 0.8, 0.09, 0.06, i * 0.085)); return;
      case 'jackpot': [1047, 1319, 1568, 2093, 1568, 2093, 2637].forEach((f, i) => this.tone('triangle', f, f, 0.22, 0.1, i * 0.07)); this.hiss(0.6, 0.1, 7000, 2); return;
      case 'bell': [196, 392, 587, 988].forEach((f, i) => this.tone(i ? 'sine' : 'triangle', f, f * 0.995, 1.4 - i * 0.25, 0.16 - i * 0.03)); return this.hiss(0.06, 0.3, 2400, 1.5);
      case 'kindle': this.hiss(0.5, 0.3, 900, 0.5, 'lowpass'); this.tone('sawtooth', 90, 180, 0.35, 0.07); return [660, 880].forEach((f, i) => this.tone('sine', f, f, 0.3, 0.06, 0.12 + i * 0.08));
      case 'snuff': this.hiss(0.45, 0.3, 3000, 0.8, 'highpass'); return this.tone('sine', 300, 60, 0.5, 0.12);
      case 'anvil': this.hiss(0.05, 0.3, 4200, 1.5); this.tone('square', 1480, 1440, 0.07, 0.07); return this.tone('triangle', 2960, 2900, 0.5, 0.08);
      case 'crack': this.hiss(0.18, 0.4, 1400, 0.8); return this.tone('sawtooth', 300, 70, 0.3, 0.14);
      case 'shatter': this.hiss(0.5, 0.45, 5200, 0.6, 'highpass'); [1900, 1400, 2500, 1100].forEach((f, i) => this.tone('square', f, f * 0.5, 0.12, 0.06, i * 0.05)); return this.tone('sine', 120, 40, 0.5, 0.25);
      case 'quench': this.hiss(0.9, 0.3, 3800, 0.5, 'highpass'); return this.tone('sine', 500, 180, 0.5, 0.05);
      case 'bossfall':
        // A rising call on brass and a low hit under it: the hall is won.
        this.tone('sine', 98, 49, 0.9, 0.3);
        [196, 294, 392].forEach((f, i) => {
          const last = i === 2;
          this.tone('triangle', f, f, last ? 1.2 : 0.22, 0.16, i * 0.15);
          this.tone('square', f * 2, f * 2, last ? 0.9 : 0.18, 0.035, i * 0.15);
        });
        return;
      // Monsters' voices: a call when a pack notices the hero, and a death for each kind. Deaths stay no louder than
      // the old shared 'death', since twenty of them can play in a big fight.
      case 'wake_imp': this.tone('square', 700, 1100, 0.07, 0.07); return this.tone('square', 700, 1100, 0.07, 0.07, 0.09);
      case 'die_imp': return this.tone('square', 1300, 300, 0.22, 0.08);
      case 'wake_beast': this.tone('sawtooth', 90, 70, 0.4, 0.14); return this.hiss(0.4, 0.12, 250, 0.8, 'lowpass');
      case 'die_beast': this.tone('sawtooth', 180, 50, 0.3, 0.12); return this.hiss(0.1, 0.25, 180, 0.7, 'lowpass', 0.25);
      case 'wake_undead': return [0, 0.05, 0.1, 0.15].forEach((d) => this.hiss(0.02, 0.15, 2600, 4, 'bandpass', d));
      case 'die_undead': return [900, 600, 1100, 500, 700].forEach((f, i) => this.tone('square', f, f * 0.8, 0.04, 0.06, i * 0.05));
      case 'wake_spirit': this.tone('sine', 300, 520, 0.6, 0.07); return this.hiss(0.6, 0.08, 1800, 3);
      case 'die_spirit': this.tone('sine', 500, 1400, 0.8, 0.06); return this.hiss(0.8, 0.1, 3000, 2, 'highpass');
      case 'wake_wing': return this.tone('sawtooth', 2400, 3200, 0.12, 0.04);
      case 'die_wing': return this.tone('sawtooth', 3000, 900, 0.1, 0.05);
      case 'wake_insect': return [0, 1, 2, 3, 4, 5].forEach((i) => this.tone('square', 1600, 1500, 0.015, 0.04, i * 0.03));
      case 'die_insect': this.hiss(0.12, 0.3, 900, 1.2); return this.tone('square', 300, 90, 0.1, 0.06);
      case 'wake_stone': this.hiss(0.6, 0.3, 140, 0.6, 'lowpass'); return this.tone('sine', 60, 45, 0.6, 0.2);
      case 'die_stone': this.hiss(0.15, 0.4, 1200, 0.8); return this.hiss(0.5, 0.3, 200, 0.6, 'lowpass', 0.1);
      case 'wake_human': return this.tone('sawtooth', 260, 340, 0.18, 0.1);
      case 'die_human': return this.tone('sawtooth', 320, 120, 0.4, 0.11);
      case 'curse': this.tone('sawtooth', 220, 55, 0.9, 0.16); this.tone('sawtooth', 233, 58, 0.9, 0.12); return this.hiss(0.8, 0.25, 220, 0.6, 'lowpass');
    }
  }

  /** Low filtered rumble that changes per area for atmosphere. */
  ambience(areaId: string, def: AreaDef | undefined = AREA_BY_ID[areaId]) {
    this.area = areaId;
    this.areaDef = def;
    this.areaTheme = def?.spec.theme ?? 'fields';
    if (!this.ctx) return;
    this.music?.setTheme(this.boss ? 'boss' : this.areaTheme);
    if (this.ambient) {
      const old = this.ambient;
      old.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4);
      setTimeout(() => old.src.stop(), 2000);
      this.ambient = null;
    }
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = def?.town ? 500 : areaId === 'hellforge' || areaId === 'noon_vault' || areaId === 'hellforge_heart' || def?.depth ? 160 : def?.blizzard ? 700 : 260;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(def?.town ? 0.03 : 0.06, c.currentTime, 1);
    s.connect(f).connect(g).connect(this.master!);
    s.start();
    this.ambient = { src: s, gain: g };
  }
}
