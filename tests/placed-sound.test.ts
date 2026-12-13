import { describe, expect, it } from 'vitest';
import { elemDamage } from '../src/game/world';
import { Audio, placeSound } from '../src/ui/audio';
import { makeWorld, nextToMonster } from './helpers';

/** Just enough of WebAudio to see what a sound is made of and where it is connected. */
function fakeAudio(stereo = true) {
  const made: { kind: string; node: any }[] = [];
  const param = () => ({ value: 0, setValueAtTime(v: number) { this.value = v; }, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = (kind: string, extra: object = {}) => {
    const n: any = { kind, to: null as any, connect(t: any) { n.to = t; return t; }, start() {}, stop() {}, ...extra };
    made.push({ kind, node: n });
    return n;
  };
  const ctx: any = {
    currentTime: 1,
    createOscillator: () => node('osc', { type: '', frequency: param() }),
    createGain: () => node('gain', { gain: param() }),
    createBiquadFilter: () => node('filter', { type: '', frequency: { value: 0 }, Q: { value: 0 } }),
    createBufferSource: () => node('src', { buffer: null }),
  };
  if (stereo) ctx.createStereoPanner = () => node('pan', { pan: { value: 0 } });
  const a = new Audio();
  const master = { kind: 'master' };
  Object.assign(a as any, { ctx, master, noise: {} });
  return { a, made, master, ctx };
}

describe('sounds placed in the world', () => {
  it('pans by where the sound is on screen and fades with distance', () => {
    expect(placeSound(400, 400, 400, 0)).toEqual({ pan: 0, vol: 1 });
    expect(placeSound(400, 800, 400, 3).pan).toBeCloseTo(0.7);
    expect(placeSound(400, 2000, 400, 3).pan).toBeCloseTo(0.7);
    expect(placeSound(400, 0, 400, 3).pan).toBeCloseTo(-0.7);
    expect(placeSound(400, 600, 400, 3).pan).toBeCloseTo(0.35);
    expect(placeSound(0, 0, 400, 4).vol).toBe(1);
    expect(placeSound(0, 0, 400, 10).vol).toBeCloseTo(0.6);
    expect(placeSound(0, 0, 400, 16).vol).toBeCloseTo(0.2);
    expect(placeSound(0, 0, 400, 40).vol).toBeCloseTo(0.2);
  });

  it('the world says where a sound happened, and a monster dies where it stands', () => {
    const w = makeWorld('reaver');
    w.sound('death', { x: 3, y: 4 });
    expect(w.events.at(-1)).toEqual({ type: 'sound', id: 'death', x: 3, y: 4 });
    // The hero's own sounds have no place.
    w.sound('swing');
    expect(w.events.at(-1)).toEqual({ type: 'sound', id: 'swing' });
    w.enterArea('cinder_fields', 'start');
    const m = nextToMonster(w);
    w.events.length = 0;
    w.damageMonster(m, elemDamage('phys', 1e6));
    expect(w.events.find((e) => e.type === 'sound' && (e.id === 'death' || e.id.startsWith('die_')))).toMatchObject({ x: m.x, y: m.y });
  });

  it('a placed sound goes through its own gain and panner; the hero’s own straight to the master', () => {
    const { a, made, master } = fakeAudio();
    a.play('hit', { pan: -0.5, vol: 0.4 });
    const gain = made.find((m) => m.kind === 'gain' && m.node.to?.kind === 'pan')!.node;
    expect(gain.gain.value).toBe(0.4);
    expect(gain.to.pan.value).toBe(-0.5);
    expect(gain.to.to).toBe(master);
    // Every voice of the sound ends at that gain.
    const ends = made.filter((m) => m.kind === 'gain' && m.node !== gain).map((m) => m.node.to);
    expect(ends.length).toBeGreaterThan(0);
    for (const e of ends) expect(e).toBe(gain);
    made.length = 0;
    a.play('levelup');
    expect(made.some((m) => m.kind === 'pan')).toBe(false);
    for (const m of made.filter((x) => x.kind === 'gain')) expect(m.node.to).toBe(master);
  });

  it('without a stereo panner (old Safari) a placed sound is only quieter', () => {
    const { a, made, master } = fakeAudio(false);
    a.play('death', { pan: 0.7, vol: 0.2 });
    const gain = made.find((m) => m.kind === 'gain' && m.node.to === master)!.node;
    expect(gain.gain.value).toBe(0.2);
  });

  it('a sound repeated within 50 ms makes nothing, not even its gain and panner', () => {
    const { a, made } = fakeAudio();
    a.play('hit', { pan: 0, vol: 1 });
    const n = made.length;
    a.play('hit', { pan: 0.3, vol: 0.5 });
    expect(made.length).toBe(n);
  });

  it('blows vary a little in pitch each time; tunes never do', () => {
    const pitches = (id: 'hit' | 'levelup') => {
      const out = new Set<number>();
      for (let i = 0; i < 12; i++) {
        const { a, made } = fakeAudio();
        a.play(id);
        out.add(made.find((m) => m.kind === 'osc')!.node.frequency.value);
      }
      return [...out];
    };
    const hit = pitches('hit');
    expect(hit.length).toBeGreaterThan(1);
    for (const f of hit) expect(f / 140).toBeGreaterThanOrEqual(0.94), expect(f / 140).toBeLessThanOrEqual(1.06);
    expect(pitches('levelup')).toEqual([392]);
  });
});
