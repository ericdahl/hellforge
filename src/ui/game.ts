import { AREA_BY_ID } from '../game/areas';
import { POTION_POOLS, potionCount, potionSummary, potionTiers, type Character, type DailyResult } from '../game/character';
import { LABEL_LEVEL_NAMES, nextLabelLevel, RARITY_COLORS, type Item } from '../game/items';
import { MOD_LABEL } from '../game/monsters';
import { SKILL_BY_ID } from '../game/skills';
import { STORIES, type StoryBeat } from '../game/story';
import { DODGE_COOLDOWN, HEAT_MAX, HEAT_SLAG, HEAT_VENT, lighten, SPREE_TIERS, SPREE_WINDOW, World, type DamageKind, type Interactable, type Monster, type RecentHit, type SoundId } from '../game/world';
import { baseIconUrl, skillIconUrl } from '../render/icons';
import { Renderer } from '../render/renderer';
import { Audio, placeSound } from './audio';
import { h, isTouch } from './dom';
import { forgeKey, resetForgeUi } from './forge';
import { BUZZ, Haptics } from './haptics';
import { PadNav, type NavDir } from './padnav';
import { aimOffset, GamepadInput, PAD, PAD_REACH, padMoveTarget, padPick, screenDirToWorld } from './gamepad';
import { isUpgrade } from '../game/compare';
import { itemActions, panelItemContext, renderPanel, resetRespecUi, resetShopUi, resetStashUi, type PanelHost, type PanelKind, type Selection } from './panels';
import { resetSkillUi } from './skilltree';
import { dailyCard } from './daily';
import { reportHero } from './usage';
import { addToCollection, loadCollection, loadSettings, loadShared, saveCharacter, saveCollection, saveSettings, saveShared, type Settings, type ToggleSetting } from './save';

const TOUCH_JOY_ZONE = 0.42;
/** A press on the joystick's side that moves less than this many pixels, and lifts within JOY_TAP_MS, is a tap. */
const JOY_TAP_SLOP = 10;
const JOY_TAP_MS = 300;

/** The pad buttons for hotbar slots 1 to 4, and what each is called on the hotbar. */
const PAD_SLOTS = [PAD.A, PAD.X, PAD.Y, PAD.B];
const PAD_SLOT_GLYPHS = ['A', 'X', 'Y', 'B'];
/** Seconds the aim stays put after the right stick is let go, so a flick then a press still lands where it pointed. */
const AIM_LINGER = 0.6;
/** A monster this near the line the right stick points along, in tiles past its own size, can be the one aimed at. */
const AIM_SNAP = 0.8;
/** With a monster this near, in tiles, A fights rather than reaching for something to pick up. */
const PAD_FIGHT = 4;
/** The panels LB and RB step between. */
const HERO_PANELS: PanelKind[] = ['character', 'inventory', 'skills'];
/** Seconds a D-pad direction is held before it repeats, and then how often it does. */
const NAV_DELAY = 0.4;
const NAV_REPEAT = 0.12;
/** Pixels a second the right stick scrolls a panel, pushed all the way. */
const PAD_SCROLL = 900;
/** What B says to the forge: the same as Escape, which backs out of a job's choices or the hammer's swing. */
const ESCAPE = { code: 'Escape', repeat: false, preventDefault() {} } as KeyboardEvent;

/** How many messages the Message Log keeps. */
const LOG_LINES = 40;
/** Seconds the death screen waits after the hero falls, so the fall is seen. */
const DEATH_SCREEN_DELAY = 0.9;
/** The colour of messages worth keeping up longer: quests, levels, points to spend. */
const GOLD_LINE = '#e8c860';

const KIND_NAME: Record<DamageKind, string> = { phys: 'physical', fire: 'fire', cold: 'cold', light: 'lightning', poison: 'poison' };
const KIND_COLOR: Record<DamageKind, string> = { phys: '#d8ccb0', fire: '#ff8a4a', cold: '#8ad0ff', light: '#f0e070', poison: '#8ad86a' };

/** The last hits the hero took, newest first, with the killing blow on top and marked. */
function recap(hits: readonly RecentHit[]) {
  if (!hits.length) return null;
  return h('ol', { class: 'ov-recap', 'aria-label': 'Last hits taken' },
    hits.slice().reverse().map((x, i) =>
      h('li', { class: i === 0 ? 'kill' : '' },
        h('span', { class: 'rc-who' }, x.name, x.mods.length ? h('small', {}, x.mods.map((m) => MOD_LABEL[m]).join(', ')) : null),
        h('span', { class: 'rc-amt', style: { color: KIND_COLOR[x.kind] } }, `${Math.max(1, Math.round(x.amount)).toLocaleString()} ${KIND_NAME[x.kind]}`))));
}

export class Game implements PanelHost {
  world: World;
  renderer: Renderer;
  audio = new Audio();
  haptics = new Haptics();
  settings: Settings = loadSettings();
  sel: Selection | null = null;
  panel: PanelKind | null = null;
  private root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private hud!: Record<string, HTMLElement>;
  private panelEl!: HTMLElement;
  private overlayEl!: HTMLElement;
  private last = 0;
  private lastRaf = 0;
  /** Smoothed time between animation frames, in milliseconds: the display's refresh interval. */
  private rafMs = 1000 / 60;
  private skipFrame = false;
  /** Whether the score was last told a boss bar is up. */
  private bossMusic = false;
  /** Smoothed time between the frames we draw, in milliseconds: what the player sees, GPU time included. */
  private frameMs = 1000 / 60;
  /** Smoothed time spent stepping the world and drawing a frame, in milliseconds. */
  private workMs = 0;
  private slowT = 0;
  private fastT = 0;
  /** Seconds to wait after a resolution change before judging again. */
  private settleT = 0;
  /** Seconds of quick frames needed before drawing sharper; doubles each time sharper turns out too slow. */
  private upWait = 5;
  /** Seconds since the resolution was last raised, or Infinity once it has been lowered since. */
  private sinceUp = Infinity;
  private acc = 0;
  private saveT = 0;
  private running = true;
  private raf = 0;
  private held: { slot: number; t: number } | null = null;
  private mouse = { x: 0, y: 0, left: false, right: false, shift: false, repeat: 0 };
  private joy: { id: number; ox: number; oy: number; x: number; y: number; t: number; moved: boolean } | null = null;
  private drag: { id: number; x: number; y: number; t: number; moved: boolean } | null = null;
  private hudCache: Record<string, string> = {};
  private paused = false;
  private storyOpen = false;
  /** Seconds left before the death screen comes up, so the hero's fall is seen. Nothing the player presses counts meanwhile. */
  private deathWait = 0;
  private deathDaily: DailyResult | undefined;
  /** A boss's name that arrived while a story beat was up, shown when the beat is dismissed. */
  private heldAnnounce: { text: string; sub?: string; color: string } | null = null;
  private onExit: () => void;
  /** The `?fps` overlay, refreshed a few times a second. */
  private fpsEl: HTMLElement | null = null;
  private fpsT = 0;
  /** The hero's life as a share of its maximum last frame, to feel it dropping below a quarter. */
  private lifeFrac = 1;
  /** Since the last frame, a blow landed on the hero, and one took at least 15% of its life. */
  private hitLanded = false;
  private heavyHit = false;
  /** The game controller, read once a frame. */
  pad = new GamepadInput();
  /** Whether the controller was the last thing used: the hotbar then shows its buttons instead of keys. */
  padMode = false;
  /** Whether a controller has been used this session, so How to Play can list its buttons. */
  padSeen = false;
  /** Whether the left trigger has been held for a mana potion with the right, so letting it go drinks nothing more. */
  private padCombo = false;
  /** The left stick's walk: whether it is steering, the way it last pointed, and when to look for a path again. */
  private padWalk = { on: false, x: 0, y: 0, t: 0 };
  /** Where the right stick aims, from the hero, and how many seconds it stays there once the stick is let go. */
  private padAim: { x: number; y: number; t: number } | null = null;
  /** Whether A, still held, was pressed to pick something up: it does not go on to swing at the air. */
  private padReached = false;
  /** The focused cell of the open panel, or of the death screen or a story beat. */
  private nav = new PadNav();
  /** Which way the D-pad (or the left stick) held last frame, and how long until it repeats. */
  private navHeld: { dir: NavDir | null; t: number } = { dir: null, t: 0 };

  constructor(root: HTMLElement, char: Character, onExit: () => void, seed?: number, intro = false) {
    this.root = root;
    this.onExit = onExit;
    this.world = new World(char, seed, loadShared(char.hardcore));
    reportHero(this.world.char);
    // A hero just made on the New Hero screen hears how things stand before taking a step.
    if (intro) this.world.tellOnce('opening');
    root.innerHTML = '';
    this.canvas = h('canvas', { class: 'view' });
    root.append(this.canvas);
    this.renderer = new Renderer(this.canvas);
    this.renderer.labelLevel = this.settings.labels;
    this.renderer.isUpgrade = this.upgradeOnGround();
    this.renderer.showWeather = this.settings.weather;
    this.renderer.screenFx = this.settings.screenFx;
    this.world.slowMo = this.settings.screenFx;
    this.renderer.automap = this.settings.automap === 'full' ? 'mini' : this.settings.automap;
    this.audio.setEnabled(this.settings.sound);
    this.audio.setMusic(this.settings.music);
    this.audio.setVolume(this.settings.soundVol);
    this.audio.setMusicVolume(this.settings.musicVol);
    this.haptics.enabled = this.settings.vibration;
    this.feelHits();
    this.lifeFrac = this.world.player.life / Math.max(1, this.world.stats.maxLife);
    this.buildHud();
    this.bindInput();
    // Debug switches for checking performance on a real device: ?fps shows frame timing, ?dpr=<n> holds the pixel ratio.
    const q = new URLSearchParams(location.search);
    if (q.has('dpr')) this.renderer.fixPixelRatio(Number(q.get('dpr')) || 1);
    // ?off=floor,sprites,lighting,weather leaves those out of the picture, to see what each costs.
    const off = (q.get('off') ?? '').split(',').filter(Boolean);
    this.renderer.off = new Set(off);
    if (off.includes('weather')) this.renderer.showWeather = false;
    if (q.has('fps')) {
      this.fpsEl = h('div', {
        class: 'fps',
        style: { position: 'fixed', left: '4px', top: '4px', zIndex: '1000', pointerEvents: 'none', font: '11px monospace', color: '#9f9', background: 'rgba(0,0,0,0.6)', padding: '2px 4px', whiteSpace: 'pre' },
      });
      root.append(this.fpsEl);
    }
    this.resize();
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.onHide);
    window.addEventListener('pagehide', this.onHide);
    window.addEventListener('gamepadconnected', this.onPadConnected);
    // Any key, click or touch puts the keyboard's hints back on the hotbar.
    for (const t of ['keydown', 'pointerdown', 'wheel'] as const) window.addEventListener(t, this.onOtherInput, true);
    this.renderer.cam.snap(this.world.player.x, this.world.player.y);
    this.renderer.fadeIn();
    this.last = this.lastRaf = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    (window as unknown as { game: Game }).game = this;
  }

  destroy() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.onHide);
    window.removeEventListener('pagehide', this.onHide);
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('gamepadconnected', this.onPadConnected);
    for (const t of ['keydown', 'pointerdown', 'wheel'] as const) window.removeEventListener(t, this.onOtherInput, true);
    this.audio.close();
  }

  private onHide = () => {
    if (document.visibilityState === 'hidden') this.save();
  };

  save() {
    saveCharacter(this.world.char);
    saveShared(this.world.char.hardcore, this.world.shared);
  }

  private resize = () => {
    const w = this.root.clientWidth || window.innerWidth;
    const h2 = this.root.clientHeight || window.innerHeight;
    this.renderer.resize(w, h2);
  };

  // ---------------------------------------------------------------- loop

  private frame = (now: number) => {
    if (!this.running) return;
    // The world moves 60 times a second, so a 120 Hz screen would draw every moment twice, and drawing is
    // what costs. On displays faster than about 100 Hz, draw every other frame.
    this.rafMs += (Math.min(50, now - this.lastRaf) - this.rafMs) * 0.1;
    this.lastRaf = now;
    this.skipFrame = this.rafMs < 10 && !this.skipFrame;
    if (this.skipFrame) {
      this.raf = requestAnimationFrame(this.frame);
      return;
    }
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const w = this.world;
    this.updatePad(dt);
    this.paused = !!this.panel || this.storyOpen;
    // A freeze frame holds the action (not the screen) for a beat after a heavy hit.
    const frozen = this.freeze > 0;
    if (frozen) this.freeze -= dt;
    else this.freezeGap -= dt;
    const t0 = performance.now();
    if (!this.paused && !frozen) {
      this.updateHeld();
      this.acc += dt;
      // Catching up more than a few steps after a long frame makes this frame long too; drop the rest.
      for (let n = 0; this.acc >= 1 / 60 && n < 3; n++) {
        w.step(1 / 60);
        this.acc -= 1 / 60;
      }
      if (this.acc >= 1 / 60) this.acc = 0;
    } else this.acc = 0;
    this.drainEvents();
    if (this.deathWait > 0 && (this.deathWait -= dt) <= 0) this.showDeath(this.deathDaily);
    this.updateMusic();
    this.renderer.render(w, this.paused ? 0 : frozen ? dt * 0.1 : dt);
    this.adaptResolution(performance.now() - t0, dt);
    this.updateFps(dt);
    this.updateHud();
    this.saveT += dt;
    if (this.saveT > 15) {
      this.saveT = 0;
      this.save();
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  /** Draws at a lower resolution while frames run slow (a crowd on a phone), and sharper again once they're quick. */
  private adaptResolution(ms: number, dt: number) {
    if (this.paused) {
      this.slowT = this.fastT = 0;
      return;
    }
    this.workMs += (ms - this.workMs) * 0.1;
    this.frameMs += (dt * 1000 - this.frameMs) * 0.1;
    this.sinceUp += dt;
    // Sharper has held for half a minute: the lag that kept it down has passed.
    if (this.sinceUp > 30 && this.sinceUp < Infinity) this.upWait = 5;
    if (this.settleT > 0) {
      this.settleT -= dt;
      return;
    }
    // Our own script time misses most of the cost: on a phone the pixels are painted on the GPU after the
    // script returns. So judge by how often frames actually arrive. The world moves 60 times a second
    // (16.7 ms); frames coming slower than 50 a second (20 ms) are lag the player can see.
    this.slowT = this.frameMs > 20 ? this.slowT + dt : 0;
    // Quick frames can't show how much room the GPU has left, so try sharper after a while and back off
    // (waiting twice as long next time) if that brings the lag back soon after.
    this.fastT = this.frameMs < 18 && this.workMs < 7 ? this.fastT + dt : 0;
    const dir = this.slowT > 1.5 ? -1 : this.fastT > this.upWait ? 1 : 0;
    if (dir && this.renderer.stepResolution(dir)) {
      this.resize();
      if (dir < 0 && this.sinceUp < 8) this.upWait = Math.min(60, this.upWait * 2);
      this.sinceUp = dir > 0 ? 0 : Infinity;
      this.slowT = this.fastT = 0;
      // The smoothed times still remember the old resolution; let them catch up.
      this.settleT = 2;
    }
  }

  private updateFps(dt: number) {
    if (!this.fpsEl) return;
    this.fpsT -= dt;
    if (this.fpsT > 0) return;
    this.fpsT = 0.25;
    const device = window.devicePixelRatio || 1;
    this.fpsEl.textContent =
      `${Math.round(1000 / this.frameMs)} fps  ${this.frameMs.toFixed(1)} ms/frame\n` +
      `work ${this.workMs.toFixed(1)} ms  dpr ${this.renderer.pixelRatio} (device ${+device.toFixed(2)})` +
      (this.renderer.off.size ? `\noff: ${[...this.renderer.off].join(', ')}` : '');
  }

  /** The boss mood follows the boss bar: on when it shows, back to the area's own when it goes for any reason. */
  private syncBossMusic() {
    const boss = !!this.world.boss;
    if (boss !== this.bossMusic) {
      this.bossMusic = boss;
      this.audio.setBoss(boss);
    }
    return boss;
  }

  /** Notes each blow on the hero as it lands, and how much it took: the world's events only say that a hit was loud. */
  /**
   * Upgrade checks for labels on the ground, remembered for half a second per item: each one weighs the hero's
   * stats twice, and labels are drawn every frame.
   */
  private upgradeOnGround(): (item: Item) => boolean {
    const known = new Map<number, { at: number; up: boolean }>();
    return (item) => {
      const now = performance.now();
      const k = known.get(item.uid);
      if (k && now - k.at < 500) return k.up;
      if (known.size > 200) known.clear();
      const up = isUpgrade(this.world.char, item, this.world.buffTotals());
      known.set(item.uid, { at: now, up });
      return up;
    };
  }

  private feelHits() {
    const w = this.world;
    const damagePlayer = w.damagePlayer.bind(w);
    w.damagePlayer = (d, o) => {
      const before = w.player.life;
      const landed = damagePlayer(d, o);
      if (landed) {
        this.hitLanded = true;
        if (before - w.player.life >= w.stats.maxLife * 0.15) this.heavyHit = true;
      }
      return landed;
    };
  }

  /** Feed the score how hard the fight is and how close to death the player is. */
  private updateMusic() {
    const w = this.world;
    const boss = this.syncBossMusic();
    const m = this.audio.music;
    if (!m) return;
    const p = w.player;
    let threat = 0;
    for (const mo of w.area.monsters) {
      if (mo.dead || !mo.alert || Math.abs(mo.x - p.x) > 12 || Math.abs(mo.y - p.y) > 12) continue;
      threat += mo.rarity === 'boss' ? 6 : mo.rarity === 'unique' || mo.rarity === 'champion' ? 2 : 1;
    }
    m.setIntensity(boss ? 1 : w.inTown ? 0 : threat / 8);
    m.life = p.dead ? 1 : p.life / Math.max(1, w.stats.maxLife);
  }

  private updateHeld() {
    const w = this.world;
    const p = w.player;
    if (this.held && !p.action && !p.intent) {
      const s = w.char.hotbar[this.held.slot];
      if (s) w.cmdAutoSkill(s);
    }
    // Desktop: holding a mouse button keeps acting toward the cursor.
    this.mouse.repeat -= 1 / 60;
    if ((this.mouse.left || this.mouse.right) && this.mouse.repeat <= 0 && !p.action) {
      this.mouse.repeat = 0.15;
      this.mouseAction(this.mouse.right ? 'right' : 'left', true);
    }
    if (this.drag && this.drag.moved) {
      // Hold-and-drag on the right side walks toward the finger.
      const ps = this.renderer.cam.toScreen(p.x, p.y);
      const d = this.screenDirToWorld(this.drag.x - ps.x, this.drag.y - (ps.y - 20));
      w.cmdMoveDir(d);
    }
  }

  /** How a sound at this point in the world is heard: left or right of the hero on screen, and fainter far away. */
  private placeSound(x: number, y: number) {
    const p = this.world.player;
    const cam = this.renderer.cam;
    return placeSound(cam.toScreen(p.x, p.y).x, cam.toScreen(x, y).x, cam.w / 2, Math.hypot(x - p.x, y - p.y));
  }

  private drainEvents() {
    const w = this.world;
    // Several moments can come in one frame and only one buzz can start, so the one that matters most is felt.
    let rank = 0;
    let pattern: number | number[] = 0;
    const want = (r: number, pt: number | number[]) => {
      if (r > rank) (rank = r), (pattern = pt);
    };
    for (const e of w.events) {
      switch (e.type) {
        case 'sound':
          this.audio.play(e.id, e.x === undefined || e.y === undefined ? undefined : this.placeSound(e.x, e.y));
          if (e.id === 'unique') want(1, BUZZ.bigDrop);
          break;
        case 'msg':
          this.toast(e.text, e.color);
          break;
        case 'open':
          this.open(e.panel);
          if (e.panel === 'daily') this.save();
          break;
        case 'death':
          // Saved at once, as ever: only the screen waits for the fall.
          this.save();
          this.deathWait = DEATH_SCREEN_DELAY;
          this.deathDaily = e.daily;
          break;
        case 'victory':
          this.showVictory();
          break;
        case 'story':
          this.showStory(STORIES[e.id]);
          break;
        case 'area':
          this.banner(w.area.def.name);
          // A fight left behind ends before the new area's mood starts, so the boss mood never carries over.
          this.syncBossMusic();
          this.audio.ambience(e.id, w.area.def);
          this.renderer.cam.snap(w.player.x, w.player.y);
          this.renderer.fadeIn();
          this.save();
          break;
        case 'levelup':
          this.flashButton('char');
          this.flashButton('skills');
          want(3, BUZZ.levelUp);
          reportHero(w.char);
          break;
        case 'shake':
          if (this.settings.screenFx) this.renderer.cam.shake = Math.max(this.renderer.cam.shake, e.amount);
          // Only a boss's heaviest blows shake the screen this hard; the hero's own skills stay below it.
          if (e.amount >= 10 && this.hitLanded) want(4, BUZZ.bossBlow);
          break;
        case 'hitstop':
          // Nothing holds the action as long as a boss dying.
          if (e.t >= 0.3) want(6, BUZZ.bossDeath);
          // Small freezes need a gap between them, or rapid hits would stutter; big ones always land, and a crit
          // still lands just after the slight freeze of a plain blow.
          if (this.settings.screenFx && (e.t >= 0.2 || this.freezeGap <= 0 || e.t > this.lastFreeze)) {
            this.freeze = Math.min(0.4, Math.max(this.freeze, e.t));
            this.freezeGap = 0.4;
            this.lastFreeze = e.t;
          }
          break;
        case 'flash':
          this.renderer.flash(e.color, e.a);
          break;
        case 'announce':
          // Logged as it happens, so an announcement still waiting its turn (or dropped from the queue) is kept.
          this.logLine(e.sub ? `${e.text}: ${e.sub}` : e.text, e.color);
          if (e.quiet) {
            this.hud.spree.classList.remove('rankup');
            void this.hud.spree.offsetWidth;
            this.hud.spree.classList.add('rankup');
            break;
          }
          // A boss's name waits for any story beat in front of it to be read.
          if (e.boss && this.storyOpen) this.heldAnnounce = e;
          else this.announce(e.text, e.sub, e.color, e.boss);
          break;
        case 'quest':
          this.save();
          break;
        case 'found': {
          // The first of its kind on this device goes into the Collection, with a fanfare.
          const col = loadCollection();
          if (addToCollection(col, e.rarity, e.id)) {
            saveCollection(col);
            this.toast('New for your collection', e.rarity === 'set' ? RARITY_COLORS.set : RARITY_COLORS.unique);
            this.audio.play('unique');
          }
          break;
        }
      }
    }
    w.events.length = 0;
    const p = w.player;
    const frac = p.life / Math.max(1, w.stats.maxLife);
    if (frac < 0.25 && this.lifeFrac >= 0.25 && !p.dead) want(5, BUZZ.lowLife);
    this.lifeFrac = frac;
    if (this.heavyHit) want(2, BUZZ.heavyHit);
    this.hitLanded = this.heavyHit = false;
    if (rank) this.haptics.buzz(pattern);
    if (!this.settings.numbers) w.area.fx = w.area.fx.filter((f) => f.kind !== 'text' || /[A-Za-z]/.test(f.text ?? ''));
  }

  // ---------------------------------------------------------------- HUD

  private buildHud() {
    const btn = (id: string, label: string, title: string, fn: () => void) =>
      h('button', { class: `hbtn hb-${id}`, title, 'aria-label': title, 'data-id': id, onpointerdown: (e: Event) => e.stopPropagation(), onclick: (e: Event) => { e.stopPropagation(); this.audio.unlock(); fn(); } }, label);
    const orb = (cls: string) => h('div', { class: `orb ${cls}` }, h('div', { class: 'orb-fill' }), h('div', { class: 'orb-shine' }), h('div', { class: 'orb-txt' }));
    const belt = h('div', { class: 'belt' });
    POTION_POOLS.forEach((pool, i) => {
      // Touch has no hover, so a long press shows what the title shows on desktop.
      let timer = 0;
      let longPressed = false;
      const release = () => clearTimeout(timer);
      belt.append(h('button', {
        class: 'bslot', 'data-col': i,
        onpointerdown: (e: Event) => {
          e.stopPropagation();
          longPressed = false;
          timer = window.setTimeout(() => { longPressed = true; this.toast(potionSummary(this.world.char, pool)); }, 450);
        },
        onpointerup: release,
        onpointerleave: release,
        onpointercancel: release,
        oncontextmenu: (e: Event) => e.preventDefault(),
        onclick: (e: Event) => { e.stopPropagation(); if (!longPressed) this.world.usePotion(pool); },
      }, h('img', { alt: '' }), h('span', { class: 'cnt' }), h('span', { class: 'key', 'data-pad': ['LT', 'LT+RT', 'RT'][i] }, String(i + 1))));
    });
    const skills = h('div', { class: 'skillbar' });
    for (let i = 0; i < 4; i++) {
      const b = h('button', { class: `sbtn s${i}`, 'data-slot': i, 'aria-label': `Skill ${i + 1}` }, h('img', { alt: '' }), h('span', { class: 'key', 'data-pad': PAD_SLOT_GLYPHS[i] }, 'QWER'[i]), h('span', { class: 'sbadge' }));
      b.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        this.audio.unlock();
        const s = this.world.char.hotbar[i];
        if (!s) return this.open('skills');
        this.held = { slot: i, t: 0 };
        this.world.cmdAutoSkill(s);
        b.classList.add('down');
      });
      const up = () => {
        if (this.held?.slot === i) this.held = null;
        b.classList.remove('down');
      };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('pointerleave', up);
      // A long press on a phone arrives as a context menu. Holding a skill button means "keep casting", nothing else.
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      skills.append(b);
    }
    const dodge = h('button', { class: 'dbtn', title: 'Dodge (Space)', 'aria-label': 'Dodge' }, h('span', { class: 'dglyph' }, '➠'), h('span', { class: 'key', 'data-pad': 'LB' }, 'Space'));
    dodge.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      this.audio.unlock();
      this.haptics.buzz(BUZZ.dodge);
      this.dodge();
    });
    dodge.addEventListener('contextmenu', (e) => e.preventDefault());
    const spree = h('div', { class: 'spree hidden' }, h('div', { class: 'spree-n' }), h('div', { class: 'spree-t' }), h('div', { class: 'spree-bar' }, h('div', { class: 'spree-fill' })));
    // The rank flare is played once; after it the counter goes back to popping on each kill.
    spree.addEventListener('animationend', (e) => { if (e.animationName === 'spree-rank') spree.classList.remove('rankup'); });
    const buffs = h('div', { class: 'buffs' });
    const ember = h('div', { class: 'ember hidden', title: "Vhorza's ember" }, h('span', { class: 'ember-icon' }), h('div', { class: 'ember-bar' }, h('div', { class: 'ember-fill' }), h('div', { class: 'frost-fill' })), h('span', { class: 'ember-t' }));
    // The Forgewright's Heat gauge: a wide bar over the middle of the bottom row, with marks where Slag Burst unlocks and where it leaves fire.
    const heat = h('div', { class: 'heat hidden', role: 'meter', 'aria-label': 'Heat', 'aria-valuemin': 0, 'aria-valuemax': HEAT_MAX },
      h('div', { class: 'heat-fill' }),
      h('div', { class: 'heat-mark', style: { left: `${HEAT_VENT}%` } }),
      h('div', { class: 'heat-mark slag', style: { left: `${HEAT_SLAG}%` } }),
      h('div', { class: 'heat-txt' }));
    const ctxBtn = h('button', { class: 'ctxbtn hidden', onpointerdown: (e: Event) => e.stopPropagation(), onclick: (e: Event) => { e.stopPropagation(); this.useContext(); } });
    const target = h('div', { class: 'target hidden' }, h('div', { class: 'tname' }), h('div', { class: 'tbar' }, h('div', { class: 'tfill' })), h('div', { class: 'tmods' }));
    // A boss's life, across the top of the screen for as long as the fight lasts, with a mark where each phase begins.
    const bossBar = h('div', { class: 'bossbar hidden', role: 'meter', 'aria-label': 'Boss life' },
      h('div', { class: 'bname' }),
      h('div', { class: 'bbar' }, h('div', { class: 'bfill' }), h('div', { class: 'bticks' })),
      h('div', { class: 'bmods' }));
    const msgs = h('div', { class: 'msgs' });
    const xp = h('div', { class: 'xpbar' }, h('div', { class: 'xpfill' }));
    const hud = h(
      'div',
      { class: `hud ${isTouch() ? 'touch' : 'mouse'}` },
      target,
      bossBar,
      msgs,
      h('div', { class: 'topbtns' }, btn('map', '◈', 'Automap (Tab)', () => this.toggleMap()), btn('menu', '≡', 'Menu (Esc)', () => this.open('menu'))),
      h('div', { class: 'area-name' }),
      h('div', { class: 'objective hidden' }),
      h('div', { class: 'joy hidden' }, h('div', { class: 'joy-knob' })),
      h(
        'div',
        { class: 'bottom' },
        orb('life'),
        h(
          'div',
          { class: 'mid' },
          heat,
          xp,
          h('div', { class: 'midrow' }, belt, h('div', { class: 'menubtns' }, btn('char', '☗', 'Character (C)', () => this.toggle('character')), btn('inv', '▣', 'Inventory (I)', () => this.toggle('inventory')), btn('skills', '✦', 'Skills (K)', () => this.toggle('skills')), btn('tp', '◎', 'Town Portal (T)', () => this.world.castTownPortal()))),
        ),
        orb('mana'),
      ),
      skills,
      dodge,
      spree,
      buffs,
      ember,
      ctxBtn,
    );
    this.panelEl = h('div', {
      class: 'panel-wrap hidden',
      onpointerdown: (e: Event) => e.stopPropagation(),
      onclick: (e: Event) => { if (e.target === this.panelEl) this.close(); },
      onpointermove: (e: PointerEvent) => { this.pointer = { x: e.clientX, y: e.clientY }; },
      // Right-click an item for its main action (equip, drink, buy, sell, move to/from the stash).
      oncontextmenu: (e: MouseEvent) => {
        const sel = this.itemAt(e.clientX, e.clientY);
        if (!sel) return;
        e.preventDefault();
        this.runItemAction(sel, (a) => !!a.primary);
      },
    });
    this.overlayEl = h('div', { class: 'overlay hidden' });
    this.root.append(hud, this.panelEl, this.overlayEl);
    const q = (s: string) => hud.querySelector(s) as HTMLElement;
    this.hud = {
      root: hud, target, tname: q('.tname'), tfill: q('.tfill'), tmods: q('.tmods'), msgs, xp: q('.xpfill'),
      boss: bossBar, bname: q('.bname'), bfill: q('.bfill'), bticks: q('.bticks'), bmods: q('.bmods'),
      life: q('.orb.life'), mana: q('.orb.mana'), belt, skills, ctx: ctxBtn, area: q('.area-name'), objective: q('.objective'), joy: q('.joy'), knob: q('.joy-knob'),
      tp: q('.hb-tp'), skillsBtn: q('.hb-skills'), charBtn: q('.hb-char'),
      dodge, spree, spreeN: q('.spree-n'), spreeT: q('.spree-t'), spreeFill: q('.spree-fill'), buffs,
      ember, emberFill: q('.ember-fill'), frostFill: q('.frost-fill'), emberT: q('.ember-t'),
      heat, heatFill: q('.heat-fill'), heatTxt: q('.heat-txt'),
    };
  }

  private setText(key: string, el: HTMLElement, text: string) {
    if (this.hudCache[key] === text) return;
    this.hudCache[key] = text;
    el.textContent = text;
  }

  private updateHud() {
    const w = this.world;
    const p = w.player;
    const s = w.stats;
    const c = w.char;
    const H = this.hud;
    const orb = (el: HTMLElement, v: number, max: number, key: string) => {
      const pct = Math.max(0, Math.min(1, v / Math.max(1, max)));
      const k = `${key}${Math.round(pct * 200)}`;
      if (this.hudCache[key + 'f'] !== k) {
        this.hudCache[key + 'f'] = k;
        (el.querySelector('.orb-fill') as HTMLElement).style.transform = `translateY(${(1 - pct) * 100}%)`;
      }
      this.setText(key, el.querySelector('.orb-txt') as HTMLElement, `${Math.max(0, Math.ceil(v))}/${max}`);
    };
    orb(H.life, p.life, s.maxLife, 'life');
    orb(H.mana, p.mana, s.maxMana, 'mana');
    H.life.classList.toggle('poison', p.poison.t > 0);
    const xpk = `${Math.round(w.xpProgress * 400)}`;
    if (this.hudCache.xp !== xpk) {
      this.hudCache.xp = xpk;
      H.xp.style.width = `${w.xpProgress * 100}%`;
    }
    // Potions
    const nextPotions = POTION_POOLS.map((pool) => w.nextPotion(pool));
    const beltKey = `${nextPotions.join()}|${JSON.stringify(c.potions)}|${s.potionCap}`;
    if (this.hudCache.belt !== beltKey) {
      this.hudCache.belt = beltKey;
      H.belt.querySelectorAll<HTMLElement>('.bslot').forEach((el, i) => {
        const pool = POTION_POOLS[i];
        (el.querySelector('img') as HTMLImageElement).src = baseIconUrl(nextPotions[i] ?? potionTiers(pool)[0].id);
        el.classList.toggle('empty', !nextPotions[i]);
        (el.querySelector('.cnt') as HTMLElement).textContent = nextPotions[i] ? `×${potionCount(c, pool)}` : '';
        el.title = `${potionSummary(c, pool)} (${i + 1})`;
      });
    }
    // Skills
    // In town skills sleep, except beside the training dummy.
    const sleeping = !w.skillsAllowedAt(p.x, p.y);
    const sk = c.hotbar.join(',') + (sleeping ? 't' : '');
    if (this.hudCache.sk !== sk) {
      this.hudCache.sk = sk;
      H.skills.querySelectorAll<HTMLElement>('.sbtn').forEach((el, i) => {
        const id = c.hotbar[i];
        const img = el.querySelector('img') as HTMLImageElement;
        if (id) {
          img.src = skillIconUrl(id);
          img.style.visibility = 'visible';
          el.title = SKILL_BY_ID[id].name;
        } else {
          img.style.visibility = 'hidden';
          el.title = 'Assign a skill';
        }
        el.classList.toggle('empty', !id);
      });
      H.skills.classList.toggle('town', sleeping);
    }
    // Greyed out: not enough mana, or (for Slag Burst) not enough Heat.
    const free = !!p.buffs.shrine_clarity;
    const manaKey = c.hotbar.map((id) => (id && ((!free && SKILL_BY_ID[id].mana(Math.max(1, c.skills[id] ?? 1)) > p.mana) || (SKILL_BY_ID[id].kind === 'vent' && p.heat < HEAT_VENT)) ? 1 : 0)).join('');
    if (this.hudCache.mk !== manaKey) {
      this.hudCache.mk = manaKey;
      H.skills.querySelectorAll<HTMLElement>('.sbtn').forEach((el, i) => el.classList.toggle('nomana', manaKey[i] === '1'));
    }
    const skels = w.skeletonCount();
    const built = c.hotbar.map((id) => (id ? w.constructCount(id) : null));
    const skelKey = `${c.hotbar.join(',')}:${skels?.alive}/${skels?.max}:${built.map((b) => (b ? `${b.alive}/${b.max}` : '')).join()}`;
    if (this.hudCache.skel !== skelKey) {
      this.hudCache.skel = skelKey;
      H.skills.querySelectorAll<HTMLElement>('.sbtn').forEach((el, i) => {
        const badge = el.querySelector('.sbadge') as HTMLElement;
        // Servants standing against the cap: skeletons, or what a construct skill has built (once something is up).
        const n = c.hotbar[i] === 'raise_skeleton' ? skels : built[i]?.alive ? built[i] : null;
        badge.textContent = n ? `${n.alive}/${n.max}` : '';
        badge.classList.toggle('full', !!n && n.alive >= n.max);
      });
    }
    this.setText('tp', H.tp, `◎${c.tpCharges}`);
    H.skillsBtn.classList.toggle('badge', c.skillPoints > 0);
    H.charBtn.classList.toggle('badge', c.statPoints > 0);
    // What a monster is, for the line under its life bar.
    const modsOf = (m: Monster) => {
      const mods = [...m.mods.map((x) => MOD_LABEL[x])];
      if (m.def.undead) mods.unshift('Undead');
      if (m.nemesis) mods.unshift(m.bounty ? `Nemesis: holds ${m.bounty.toLocaleString()} gold` : 'Nemesis');
      if (m.def.rises && !m.rose) mods.push('Rises Again');
      if (m.def.support) mods.push('Wards Allies');
      for (const [k, n] of [['fire', 'Fire'], ['cold', 'Cold'], ['light', 'Lightning'], ['poison', 'Poison'], ['phys', 'Physical']] as const) if (m.res[k] >= 100) mods.push(`Immune to ${n}`);
      return mods;
    };
    // Boss bar
    const boss = w.boss;
    if (this.hudCache.boss !== String(boss?.id ?? '')) {
      this.hudCache.boss = String(boss?.id ?? '');
      H.boss.classList.toggle('hidden', !boss);
      H.root.classList.toggle('bossfight', !!boss);
      H.bticks.replaceChildren(...(boss?.def.phases ?? []).map((ph) => h('div', { class: 'btick', style: { left: `${ph.at * 100}%` } })));
      if (boss) H.boss.style.setProperty('--boss', lighten(boss.def.color, 0.45));
    }
    if (boss) {
      this.setText('bn', H.bname, boss.name);
      const pct = Math.max(0, (boss.life / boss.maxLife) * 100);
      H.bfill.style.width = `${pct}%`;
      H.boss.setAttribute('aria-valuenow', String(Math.round(pct)));
      // Behind a phylactery, or between phases, nothing gets through: the bar says so.
      const warded = (boss.wardId !== undefined && w.area.monsters.some((o) => o.id === boss.wardId && !o.dead)) || !!boss.invulnT;
      if (this.hudCache.bw !== String(warded)) {
        this.hudCache.bw = String(warded);
        H.boss.classList.toggle('warded', warded);
      }
      this.setText('bm', H.bmods, (boss.wardId !== undefined && warded ? ['Warded: break the phylactery'] : modsOf(boss)).join(' · '));
    }
    // Target bar (the boss has its own, so the target bar is for whatever else is being fought)
    const tm = w.focusMonster() ?? (this.renderer.hoverId >= 0 ? w.area.monsters.find((x) => x.id === this.renderer.hoverId && !x.dead) ?? null : null);
    const m = tm && tm.id === boss?.id ? null : tm;
    if (m) {
      H.target.classList.remove('hidden');
      const col = m.rarity === 'champion' ? '#7f9cff' : m.rarity === 'unique' || m.rarity === 'boss' ? '#d8b878' : '#e8e2d0';
      this.setText('tn', H.tname, m.name);
      H.tname.style.color = col;
      H.tfill.style.width = `${Math.max(0, (m.life / m.maxLife) * 100)}%`;
      this.setText('tm', H.tmods, modsOf(m).join(' · '));
    } else H.target.classList.add('hidden');
    // Dodge cooldown sweeps round the button.
    const cd = Math.max(0, Math.ceil((w.dodgeCd / DODGE_COOLDOWN) * 20));
    if (this.hudCache.cd !== String(cd)) {
      this.hudCache.cd = String(cd);
      H.dodge.style.setProperty('--cd', `${cd * 5}%`);
      H.dodge.classList.toggle('cooling', cd > 0);
    }
    // Spree meter: appears a couple of kills in, so a run can be seen building.
    const sk2 = w.streak;
    const showSpree = sk2.n >= 3 && !w.inTown;
    H.spree.classList.toggle('hidden', !showSpree);
    if (showSpree) {
      const tier = w.spreeTier();
      const next = SPREE_TIERS[sk2.tier + 1];
      this.setText('spn', H.spreeN, `×${sk2.n}`);
      this.setText('spt', H.spreeT, tier ? tier.title : `${next.n - sk2.n} more for a spree`);
      const col = tier?.color ?? '#c8b890';
      if (this.hudCache.spc !== col) {
        this.hudCache.spc = col;
        H.spree.style.setProperty('--spree', col);
        H.spree.classList.toggle('ranked', !!tier);
      }
      H.spreeFill.style.transform = `scaleX(${Math.max(0, Math.min(1, sk2.t / SPREE_WINDOW))})`;
      if (this.hudCache.spk !== String(sk2.n)) {
        this.hudCache.spk = String(sk2.n);
        H.spreeN.classList.remove('pop');
        void H.spreeN.offsetWidth;
        H.spreeN.classList.add('pop');
      }
    }
    // Heat gauge.
    const forge = c.classId === 'forgewright';
    if (this.hudCache.forge !== String(forge)) {
      this.hudCache.forge = String(forge);
      H.heat.classList.toggle('hidden', !forge);
      H.root.classList.toggle('has-heat', forge);
    }
    if (forge) {
      const hv = Math.round(p.heat);
      const state = p.buffs.white_heat ? 'white' : p.overheat ? 'over' : hv >= HEAT_SLAG ? 'hot' : hv >= HEAT_VENT ? 'warm' : 'cool';
      const hk = `${hv}${state}${state === 'white' ? Math.ceil(p.buffs.white_heat.t) : ''}`;
      if (this.hudCache.heat !== hk) {
        this.hudCache.heat = hk;
        H.heatFill.style.transform = `scaleX(${hv / HEAT_MAX})`;
        H.heat.dataset.state = state;
        H.heat.setAttribute('aria-valuenow', String(hv));
        H.heatTxt.textContent = state === 'over' ? `OVERHEATED ${hv}` : state === 'white' ? `WHITE HEAT ${Math.ceil(p.buffs.white_heat.t)}s` : `HEAT ${hv}`;
      }
    }
    // Shrine blessings and how long they have left.
    const names: Record<string, string> = { shrine_armor: 'Armor', shrine_combat: 'Combat', shrine_experience: 'Experience', shrine_storm: 'Storm', shrine_fortune: 'Fortune', shrine_haste: 'Fleet', shrine_clarity: 'Clarity', shrine_echo: 'Echo' };
    const chips = Object.entries(p.buffs).filter(([k]) => names[k]).map(([k, b]) => `${k}:${names[k]} ${Math.ceil(b.t)}s`);
    // The hired companion sits with the blessings: how hurt they are, or that they have fallen.
    const hired = c.hireling;
    if (hired) {
      const mi = w.hirelingMinion();
      chips.push(hired.dead || !mi ? `shrine_hiredown:${hired.name} ${hired.dead ? 'has fallen' : 'is waiting'}` : `shrine_hire:${hired.name} ${Math.ceil((mi.life / mi.maxLife) * 20) * 5}%`);
    }
    const bk = chips.join('|');
    if (this.hudCache.buffs !== bk) {
      this.hudCache.buffs = bk;
      H.buffs.replaceChildren(...chips.map((c) => h('span', { class: `buff b-${c.slice(7, c.indexOf(':'))}` }, c.slice(c.indexOf(':') + 1))));
    }
    // The ember: how much heat it has left, and the frostbite that follows once it is out.
    const showEmber = w.cold && !p.dead;
    if (this.hudCache.emberOn !== String(showEmber)) {
      this.hudCache.emberOn = String(showEmber);
      H.ember.classList.toggle('hidden', !showEmber);
      H.root.classList.toggle('has-ember', showEmber);
    }
    if (showEmber) {
      const state = w.frost >= 1 ? 'freezing' : w.ember <= 0 ? 'out' : w.nearFire ? 'warm' : w.ember < 0.3 ? 'low' : 'lit';
      const ek = `${Math.round(w.ember * 50)}:${Math.round(w.frost * 50)}:${state}`;
      if (this.hudCache.ember !== ek) {
        this.hudCache.ember = ek;
        H.emberFill.style.transform = `scaleX(${w.ember})`;
        H.frostFill.style.transform = `scaleX(${w.frost})`;
        H.ember.dataset.state = state;
        this.setText('embt', H.emberT, { freezing: 'Freezing!', out: 'Ember out: find a fire', warm: 'By the fire', low: 'Ember low', lit: '' }[state]);
      }
    }
    const strays = w.stragglers().length;
    const beacons = w.unlitBeacons().length;
    const stairs = w.depth ? (w.wardenAlive() ? ' · stairs sealed' : ' · stairs open') : '';
    this.setText('area', H.area, `${w.area.def.name}${stairs || (beacons ? ` · ${beacons} ${beacons === 1 ? 'beacon' : 'beacons'} dark` : strays ? ` · ${strays} left` : '')}`);
    // What to do next, under the area name.
    const goal = p.dead ? null : w.objective();
    if (this.hudCache.goal !== (goal ?? '')) {
      this.hudCache.goal = goal ?? '';
      H.objective.textContent = goal ?? '';
      H.objective.classList.toggle('hidden', !goal);
      H.root.classList.toggle('has-objective', !!goal);
    }
    // Context button: nearest interactable, or with a controller in hand, what A would reach for.
    const near = this.padMode ? this.padTarget() : w.interactablesNear(p.x, p.y, 2.6)[0]?.target;
    if (near && !p.dead) {
      const label = w.interactLabel(near);
      this.setText('ctx', H.ctx, label);
      H.ctx.classList.remove('hidden');
      (H.ctx as unknown as { _t: Interactable })._t = near;
    } else H.ctx.classList.add('hidden');
  }

  private useContext() {
    const t = (this.hud.ctx as unknown as { _t?: Interactable })._t;
    if (t) this.world.cmdInteract(t);
  }

  /** The last messages shown, newest last, for the Message Log in the menu. */
  readonly log: { text: string; color: string }[] = [];

  private logLine(text: string, color: string) {
    this.log.push({ text, color });
    if (this.log.length > LOG_LINES) this.log.shift();
  }

  toast(text: string, color = '#e8e2d0') {
    this.logLine(text, color);
    const el = h('div', { class: 'msg', style: { color } }, text);
    this.hud.msgs.append(el);
    while (this.hud.msgs.children.length > 5) this.hud.msgs.firstElementChild!.remove();
    // Gold lines (quests, levels, points to spend) stay up twice as long as the rest.
    const stay = color === GOLD_LINE ? 6400 : 3200;
    setTimeout(() => el.classList.add('fade'), stay);
    setTimeout(() => el.remove(), stay + 1000);
  }

  /** Announcements waiting for the one on screen to finish. */
  private announceQueue: { text: string; sub?: string; color: string; boss: boolean }[] = [];
  /** The announcement on screen, if any, and whether it is a boss's. */
  private announcing: { el: HTMLElement; boss: boolean; timer: number } | null = null;

  /**
   * A big line mid-screen for sprees, purges, ambushes and bosses. One waits for the one on screen rather than wiping
   * it, except that a boss's name cuts in over anything else; only the newest two wait.
   */
  private announce(text: string, sub: string | undefined, color: string, boss = false) {
    const cur = this.announcing;
    if (cur && !(boss && !cur.boss)) {
      this.announceQueue.push({ text, sub, color, boss });
      if (this.announceQueue.length > 2) this.announceQueue.shift();
      return;
    }
    if (cur) {
      clearTimeout(cur.timer);
      cur.el.remove();
    }
    this.root.querySelectorAll('.banner').forEach((b) => b.remove());
    const el = h('div', { class: boss ? 'announce boss' : 'announce', style: { color } }, h('div', { class: 'an-t' }, text), sub ? h('div', { class: 'an-s' }, sub) : null);
    this.root.append(el);
    const timer = window.setTimeout(() => {
      el.remove();
      this.announcing = null;
      const q = this.announceQueue.shift();
      if (q) this.announce(q.text, q.sub, q.color, q.boss);
    }, boss ? 3400 : 2400);
    this.announcing = { el, boss, timer };
  }

  /** Roll toward the cursor with a mouse; with a joystick, the way it is pushed. */
  private dodge(towardMouse = false) {
    const w = this.world;
    if (this.panel || this.storyOpen) return;
    let dir: { x: number; y: number } | null = null;
    if (towardMouse && !w.player.moveDir) {
      const g = this.renderer.cam.toWorld(this.mouse.x, this.mouse.y);
      dir = { x: g.x - w.player.x, y: g.y - w.player.y };
    }
    w.cmdDodge(dir);
  }

  private banner(text: string) {
    this.root.querySelectorAll('.banner').forEach((b) => b.remove());
    const el = h('div', { class: 'banner' }, text);
    this.root.append(el);
    setTimeout(() => el.classList.add('fade'), 1800);
    setTimeout(() => el.remove(), 3000);
  }

  private flashButton(id: 'char' | 'skills') {
    const el = id === 'char' ? this.hud.charBtn : this.hud.skillsBtn;
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }

  // ---------------------------------------------------------------- panels

  open(p: PanelKind) {
    // The hero is falling: the death screen comes next, and nothing opens over it.
    if (this.deathWait > 0) return;
    this.audio.unlock();
    // One sound for a panel opening, also when it replaces another; none when it is only redrawn.
    if (this.panel !== p) this.audio.play('ui_open');
    if (this.panel !== p) {
      this.sel = null;
      this.nav.reset();
      if (p === 'forge') resetForgeUi();
      if (p === 'stash') resetStashUi();
      if (p === 'skills') resetSkillUi();
      resetRespecUi();
      resetShopUi();
    }
    this.panel = p;
    this.world.cmdMoveDir(null);
    this.world.stop();
    this.held = null;
    this.refresh();
  }

  toggle(p: PanelKind) {
    if (this.panel === p) this.close();
    else this.open(p);
  }

  close() {
    if (this.panel) this.audio.play('ui_close');
    this.panel = null;
    this.sel = null;
    this.panelEl.classList.add('hidden');
    this.panelEl.innerHTML = '';
    this.nav.reset();
    this.save();
  }

  refresh() {
    if (!this.panel) return;
    const scroll = this.panelEl.querySelector('.p-body')?.scrollTop ?? 0;
    this.panelEl.innerHTML = '';
    this.panelEl.append(renderPanel(this, this.panel));
    this.panelEl.classList.remove('hidden');
    const body = this.panelEl.querySelector('.p-body');
    if (body) body.scrollTop = scroll;
    if (this.padMode) {
      const hint = ['A choose', ...(panelItemContext(this.panel) && this.panel !== 'forge' ? ['X use'] : []), 'B close', ...(HERO_PANELS.includes(this.panel) ? ['LB RB switch'] : [])];
      this.panelEl.querySelector('.p-head .p-title')?.after(h('span', { class: 'pad-hint' }, hint.join(' · ')));
      this.nav.sync(this.panelEl);
    }
  }

  select(s: Selection | null) {
    this.sel = s;
    this.refresh();
    // On small screens the detail sits below the grids: bring the stat changes and buttons into view.
    if (s) this.panelEl.querySelector('.detail .acts')?.scrollIntoView({ block: 'nearest' });
  }

  /** Flips a switch, or steps the item labels to their next level. */
  toggleSetting(k: ToggleSetting) {
    if (k === 'labels') {
      this.settings.labels = nextLabelLevel(this.settings.labels);
      this.renderer.labelLevel = this.settings.labels;
    } else this.settings[k] = !this.settings[k];
    if (k === 'sound') this.audio.setEnabled(this.settings.sound);
    if (k === 'music') this.audio.setMusic(this.settings.music);
    if (k === 'weather') this.renderer.showWeather = this.settings.weather;
    if (k === 'screenFx') this.renderer.screenFx = this.world.slowMo = this.settings.screenFx;
    if (k === 'vibration') this.haptics.enabled = this.settings.vibration;
    saveSettings(this.settings);
  }

  /** An interface sound, for the panels. */
  play(id: SoundId) {
    this.audio.play(id);
  }

  /** A volume slider moved: heard at once and remembered. */
  setVolume(k: 'soundVol' | 'musicVol', v: number) {
    this.settings[k] = Math.max(0, Math.min(1, v));
    if (k === 'soundVol') this.audio.setVolume(this.settings.soundVol);
    else this.audio.setMusicVolume(this.settings.musicVol);
    saveSettings(this.settings);
  }

  private cycleLabels() {
    this.toggleSetting('labels');
    this.toast(`Labels: ${LABEL_LEVEL_NAMES[this.settings.labels]}`);
  }

  private toggleMap() {
    if (this.deathWait > 0) return;
    const r = this.renderer;
    r.automap = r.automap === 'mini' ? 'full' : r.automap === 'full' ? 'off' : 'mini';
    this.settings.automap = r.automap;
    saveSettings(this.settings);
  }

  quitToMenu() {
    this.save();
    this.destroy();
    this.onExit();
  }

  private showDeath(daily?: DailyResult) {
    const c = this.world.char;
    this.deathWait = 0;
    this.overlayEl.innerHTML = '';
    this.overlayEl.classList.remove('hidden');
    const hc = c.hardcore;
    // Fallen in a boss's hall: the portal left at its door can be taken straight away.
    const hall = hc ? '' : this.world.diedInHall;
    const lost = this.world.deathGoldLoss;
    const cost = lost ? ` You lose ${lost.toLocaleString()} gold${c.difficulty > 0 ? ' and some experience' : ''}.` : c.difficulty > 0 ? ' You lose some experience.' : '';
    const sub = hc
      ? `${c.name} has fallen forever. Hardcore heroes do not return.`
      : hall
        ? `${hall} waits. A portal will take you back to the door of the hall.${cost}`
        : `You will awaken in ${AREA_BY_ID[this.world.homeTown].name}.${cost}`;
    const cause = this.world.killedBy;
    const nem = hc ? null : this.world.nemesisInfo();
    const grudge = nem
      ? h('div', { class: 'ov-nemesis' }, h('b', {}, nem.name), ` waits in ${nem.area}. ${nem.bounty ? `Kill it to win back ${nem.bounty.toLocaleString()} gold.` : 'Kill it to settle the score.'}`)
      : null;
    this.overlayEl.append(
      h(
        'div',
        { class: hall ? 'ov-box death hall' : 'ov-box death' },
        h('div', { class: 'ov-title' }, 'You have died'),
        cause ? h('div', { class: 'ov-cause' }, cause) : null,
        h('div', { class: 'ov-sub' }, sub),
        grudge,
        recap(this.world.recentHits),
        hall
          ? h('button', {
            class: 'btn primary', onclick: () => {
              this.overlayEl.classList.add('hidden');
              this.world.returnToHall();
              this.save();
            },
          }, 'Return to the hall')
          : null,
        h('button', {
          class: hall ? 'btn' : 'btn primary', onclick: () => {
            this.overlayEl.classList.add('hidden');
            if (hc) this.quitToMenu();
            else {
              this.world.respawn();
              this.save();
            }
          },
        }, hc ? 'Return to Menu' : 'Respawn in Town'),
        daily ? dailyCard(c, daily) : null,
      ),
    );
  }

  /** A story beat. The game holds still until it is dismissed. */
  private showStory(beat: StoryBeat) {
    this.save();
    this.storyOpen = true;
    this.overlayEl.innerHTML = '';
    this.overlayEl.classList.remove('hidden');
    this.overlayEl.append(
      h(
        'div',
        { class: 'ov-box victory story' },
        h('div', { class: 'ov-title' }, beat.title),
        ...beat.lines.map((line) => h('div', { class: 'ov-sub' }, line)),
        h('div', { class: 'ov-btns' },
          h('button', { class: 'btn primary', onclick: () => this.closeStory() }, 'Continue'),
          // A new hero is offered the help on the way in, rather than having to find it in the menu.
          beat === STORIES.opening ? h('button', { class: 'btn', onclick: () => { this.closeStory(); this.open('help'); } }, 'How to Play') : null),
      ),
    );
  }

  private closeStory() {
    this.storyOpen = false;
    this.overlayEl.classList.add('hidden');
    const held = this.heldAnnounce;
    this.heldAnnounce = null;
    if (held) this.announce(held.text, held.sub, held.color, true);
  }

  private showVictory() {
    this.save();
    this.overlayEl.innerHTML = '';
    this.overlayEl.classList.remove('hidden');
    const next = ['Nightmare', 'Hell', null][this.world.char.difficulty];
    this.overlayEl.append(
      h(
        'div',
        { class: 'ov-box victory story' },
        h('div', { class: 'ov-title' }, STORIES.rekindle.title),
        ...STORIES.rekindle.lines.map((line) => h('div', { class: 'ov-sub' }, line)),
        h('div', { class: 'ov-sub' }, `${next ? `${next} difficulty is now unlocked from the character screen.` : 'You have conquered every difficulty. Legends will be sung of you.'}`),
        h('div', { class: 'ov-sub' }, 'You have earned a respec. Spend it from the Character or Skills panel to take back every skill and attribute point and place them again.'),
        h('div', { class: 'ov-sub' }, 'And under the Heart, something has opened. The Underforge can be entered from any waypoint: an endless descent, a floor at a time.'),
        h('button', { class: 'btn primary', onclick: () => this.overlayEl.classList.add('hidden') }, 'Continue'),
      ),
    );
  }

  // ---------------------------------------------------------------- input

  private screenDirToWorld(dx: number, dy: number) {
    const cam = this.renderer.cam;
    const a = cam.toWorld(cam.w / 2, cam.h / 2);
    const b = cam.toWorld(cam.w / 2 + dx, cam.h / 2 + dy);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 1e-6) return { x: 0, y: 0 };
    const mag = Math.min(1, Math.hypot(dx, dy) / 50);
    return { x: ((b.x - a.x) / len) * mag, y: ((b.y - a.y) / len) * mag };
  }

  private bindInput() {
    const cv = this.canvas;
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => {
      this.audio.unlock();
      if (this.panel) return;
      if (e.pointerType === 'mouse') {
        this.mouse.x = e.offsetX;
        this.mouse.y = e.offsetY;
        this.mouse.shift = e.shiftKey;
        if (e.button === 0) this.mouse.left = true;
        if (e.button === 2) this.mouse.right = true;
        this.mouse.repeat = 0.25;
        this.mouseAction(e.button === 2 ? 'right' : 'left', false);
        return;
      }
      cv.setPointerCapture(e.pointerId);
      const leftZone = e.clientX < this.renderer.cam.w * TOUCH_JOY_ZONE && e.clientY > this.renderer.cam.h * 0.25;
      if (leftZone && !this.joy) {
        this.joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
        this.hud.joy.classList.remove('hidden');
        this.hud.joy.style.left = `${e.clientX}px`;
        this.hud.joy.style.top = `${e.clientY}px`;
        this.hud.knob.style.transform = 'translate(-50%, -50%)';
        return;
      }
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    });
    cv.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        this.mouse.x = e.offsetX;
        this.mouse.y = e.offsetY;
        const wp = this.renderer.cam.toWorld(e.offsetX, e.offsetY + 18 * this.renderer.cam.zoom);
        const pick = this.world.pickAt(wp.x, wp.y);
        this.renderer.hoverId = pick.monster?.id ?? -1;
        cv.style.cursor = pick.monster ? 'crosshair' : pick.target || this.labelAt(e.offsetX, e.offsetY) !== null ? 'pointer' : 'default';
        return;
      }
      if (this.joy && e.pointerId === this.joy.id) {
        this.joy.x = e.clientX;
        this.joy.y = e.clientY;
        let dx = e.clientX - this.joy.ox;
        let dy = e.clientY - this.joy.oy;
        const len = Math.hypot(dx, dy);
        const max = 50;
        if (len > max) {
          // The stick follows the finger so you never run out of throw.
          this.joy.ox += (dx / len) * (len - max);
          this.joy.oy += (dy / len) * (len - max);
          this.hud.joy.style.left = `${this.joy.ox}px`;
          this.hud.joy.style.top = `${this.joy.oy}px`;
          dx = (dx / len) * max;
          dy = (dy / len) * max;
        }
        this.hud.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
        // Until the finger has moved a little this may still be a tap on something on the left of the screen, so the
        // hero waits rather than taking a step.
        if (!this.joy.moved && len < JOY_TAP_SLOP) return;
        this.joy.moved = true;
        this.world.cmdMoveDir(this.screenDirToWorld(dx, dy));
        return;
      }
      if (this.drag && e.pointerId === this.drag.id) {
        this.drag.x = e.clientX;
        this.drag.y = e.clientY;
        if (performance.now() - this.drag.t > 220 || Math.hypot(e.movementX, e.movementY) > 6) this.drag.moved = true;
      }
    });
    const end = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        if (e.button === 0) this.mouse.left = false;
        if (e.button === 2) this.mouse.right = false;
        return;
      }
      if (this.joy && e.pointerId === this.joy.id) {
        const j = this.joy;
        this.joy = null;
        this.hud.joy.classList.add('hidden');
        this.world.cmdMoveDir(null);
        // A quick, still press on the joystick's side is a tap: on a monster, an item's label, a townsperson.
        if (e.type === 'pointerup' && !j.moved && performance.now() - j.t < JOY_TAP_MS) this.tapAt(j.ox, j.oy);
        return;
      }
      if (this.drag && e.pointerId === this.drag.id) {
        const d = this.drag;
        this.drag = null;
        if (d.moved && performance.now() - d.t > 220) this.world.cmdMoveDir(null);
        else this.tapAt(d.x, d.y);
      }
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const cam = this.renderer.cam;
      cam.zoom = Math.max(0.6, Math.min(2, cam.zoom * (e.deltaY > 0 ? 0.92 : 1.08)));
    }, { passive: false });
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', () => {
      this.mouse.left = this.mouse.right = false;
      this.world.cmdMoveDir(null);
    });
  }

  // ---------------------------------------------------------------- controller

  private onPadConnected = () => this.pad.wake();

  private onOtherInput = () => {
    if (this.padMode) this.setPadMode(false);
  };

  /** Shows the pad's buttons on the hotbar, or the keys again. */
  private setPadMode(on: boolean) {
    if (this.padMode === on) return;
    this.padMode = on;
    this.hud.root.classList.toggle('pad', on);
    this.root.classList.toggle('pad-mode', on);
    // The panel's header says which buttons do what while the pad is in hand.
    if (this.panel) this.refresh();
    this.hud.root.querySelectorAll<HTMLElement>('.key[data-pad]').forEach((el) => {
      el.dataset.keys ??= el.textContent ?? '';
      el.textContent = on ? el.dataset.pad! : el.dataset.keys;
    });
  }

  /** Reads the controller and does what it says: in the world, in a panel, or on a screen like the death screen. */
  private updatePad(dt: number) {
    const g = this.pad;
    const was = g.connected;
    this.renderer.aim = null;
    if (!g.poll()) {
      if (was && this.padSeen) {
        this.toast('Controller disconnected');
        this.setPadMode(false);
      }
      if (this.padWalk.on) this.padStop();
      return;
    }
    if (g.active) {
      if (!this.padSeen) {
        this.padSeen = true;
        this.toast('Controller connected');
      }
      if (!this.padMode) this.setPadMode(true);
      if (g.pressed.includes(true)) this.audio.unlock();
    }
    if (this.deathWait > 0) return;
    if (!this.overlayEl.classList.contains('hidden')) {
      if (this.padWalk.on) this.padStop();
      return this.padOverlay(dt);
    }
    if (this.panel) return this.padPanel(dt);
    this.padPlay(dt);
  }

  /** The death screen, a story beat or the victory: the D-pad moves between its buttons and A presses one. */
  private padOverlay(dt: number) {
    this.nav.sync(this.overlayEl);
    const dir = this.navDir(dt);
    if (dir) this.nav.move(this.overlayEl, dir);
    if (this.pad.pressed[PAD.A]) this.nav.press();
  }

  /**
   * In a panel the D-pad (or the left stick) moves the focus and A clicks what has it; X does an item's main action,
   * as a right click does; B backs out of a forge job or closes the panel; LB and RB step between the character,
   * inventory and skills; the right stick scrolls.
   */
  private padPanel(dt: number) {
    const g = this.pad;
    const root = this.panelEl;
    this.nav.sync(root);
    if (g.pressed[PAD.START]) return this.close();
    if (g.pressed[PAD.B]) {
      if (this.panel === 'forge' && forgeKey(this, ESCAPE)) return;
      return this.close();
    }
    const step = g.pressed[PAD.RB] ? 1 : g.pressed[PAD.LB] ? -1 : 0;
    const at = HERO_PANELS.indexOf(this.panel!);
    if (step && at >= 0) return this.open(HERO_PANELS[(at + step + HERO_PANELS.length) % HERO_PANELS.length]);
    const dir = this.navDir(dt);
    if (dir) this.nav.move(root, dir);
    if (g.pressed[PAD.A]) this.nav.press();
    if (g.pressed[PAD.X]) {
      const sel = this.selectionOf(this.nav.el);
      if (sel) this.runItemAction(sel, (a) => !!a.primary);
    }
    if (g.right && Math.abs(g.right.y) > 0.3) {
      let box: HTMLElement | null = this.nav.el ?? root;
      while (box && box !== root && !(box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
      (box ?? root).scrollBy(0, g.right.y * g.right.mag * PAD_SCROLL * dt);
    }
  }

  /** The way the D-pad, or the left stick pushed well over, is pressed: once, then over and over while it is held. */
  private navDir(dt: number): NavDir | null {
    const g = this.pad;
    const s = g.left;
    const dir: NavDir | null = g.down[PAD.UP] ? 'up' : g.down[PAD.DOWN] ? 'down' : g.down[PAD.LEFT] ? 'left' : g.down[PAD.RIGHT] ? 'right'
      : s && s.mag > 0.5 ? (Math.abs(s.x) > Math.abs(s.y) ? (s.x > 0 ? 'right' : 'left') : s.y > 0 ? 'down' : 'up') : null;
    const h = this.navHeld;
    if (dir !== h.dir) {
      h.dir = dir;
      h.t = NAV_DELAY;
      return dir;
    }
    if (!dir || (h.t -= dt) > 0) return null;
    h.t = NAV_REPEAT;
    return dir;
  }

  private padPlay(dt: number) {
    const g = this.pad;
    const w = this.world;
    const p = w.player;
    if (g.pressed[PAD.START]) return this.open('menu');
    if (g.pressed[PAD.SELECT]) this.toggleMap();
    // The direction that opened a panel does not also move its focus.
    const opens: [number, PanelKind, NavDir][] = [[PAD.UP, 'inventory', 'up'], [PAD.LEFT, 'character', 'left'], [PAD.RIGHT, 'skills', 'right']];
    for (const [b, kind, dir] of opens) {
      if (!g.pressed[b]) continue;
      this.navHeld = { dir, t: NAV_DELAY };
      return this.open(kind);
    }
    if (g.pressed[PAD.DOWN]) this.cycleLabels();
    if (p.dead) return;
    if (g.pressed[PAD.RB]) w.castTownPortal();
    // The left trigger drinks life when let go, so that squeezing the right one while it is held can drink mana
    // instead. The right trigger alone drinks rejuvenation.
    if (g.pressed[PAD.LT]) this.padCombo = false;
    if (g.pressed[PAD.RT]) {
      if (g.down[PAD.LT]) {
        this.padCombo = true;
        w.usePotion('mp');
      } else w.usePotion('rejuv');
    }
    if (g.released[PAD.LT] && !this.padCombo) w.usePotion('hp');

    // The right stick aims; the aim stays a moment after it is let go.
    if (g.right) this.padAim = { ...aimOffset(g.right), t: AIM_LINGER };
    else if (this.padAim && (this.padAim.t -= dt) <= 0) this.padAim = null;
    const aim = this.aimPoint();
    this.renderer.aim = aim && { x: aim.x, y: aim.y, locked: aim.id !== undefined };

    const move = g.left ? screenDirToWorld(g.left.x, g.left.y) : null;
    if (g.pressed[PAD.LB]) w.cmdDodge(move ?? (this.padAim && { x: this.padAim.x, y: this.padAim.y }));

    // A skill button fires once when pressed, and again whenever the hero is free while it is held, as holding a
    // skill button on a phone does.
    let skilled = false;
    if (!g.down[PAD.A]) this.padReached = false;
    PAD_SLOTS.forEach((b, slot) => {
      if (skilled) return;
      const free = !p.action && (!p.intent || p.intent.kind === 'move') && !(slot === 0 && this.padReached);
      if (g.pressed[b] || (g.down[b] && free)) skilled = this.padSkill(slot, !g.pressed[b]);
    });

    if (!move) {
      if (this.padWalk.on) this.padStop();
      return;
    }
    // Something the pad started (a blow, picking something up) is seen through: always while a skill button is
    // held, otherwise unless the stick turns away from it.
    const it = p.intent;
    if (p.action) return;
    if (it && it.kind !== 'move') {
      if (PAD_SLOTS.some((b) => g.down[b])) return;
      const to = it.kind === 'interact' ? w.interactPos(it.target) : it;
      if (!to || (to.x - p.x) * move.x + (to.y - p.y) * move.y >= 0) return;
    }
    // Walking is the move a held mouse button gives: a point a few tiles ahead, looked for again as the stick turns.
    const walk = this.padWalk;
    walk.t -= dt;
    const turned = !walk.on || walk.x * move.x + walk.y * move.y < 0.985;
    if (turned || walk.t <= 0 || !it) {
      const to = padMoveTarget(w.area.level, p, move);
      if (to) w.cmdMoveTo(to.x, to.y);
      else if (it?.kind === 'move') w.stop();
      walk.t = 0.12;
      walk.x = move.x;
      walk.y = move.y;
    }
    walk.on = true;
  }

  /** The stick has been let go: the hero stops rather than walking on to the last point it aimed at. */
  private padStop() {
    this.padWalk.on = false;
    if (this.world.player.intent?.kind === 'move') this.world.stop();
  }

  /**
   * The point the right stick aims at, or the monster it is aimed at: one close to the line it points along, short of
   * the aim point or a little past it, the closest to the line first and then the closest to the point.
   */
  private aimPoint(): { x: number; y: number; id?: number } | null {
    const a = this.padAim;
    if (!a) return null;
    const w = this.world;
    const p = w.player;
    const r = Math.hypot(a.x, a.y);
    const dx = a.x / r;
    const dy = a.y / r;
    let best: Monster | null = null;
    let bs = Infinity;
    for (const m of w.area.monsters) {
      if (m.dead || m.sub || m.calm) continue;
      const along = (m.x - p.x) * dx + (m.y - p.y) * dy;
      const off = Math.abs((m.x - p.x) * dy - (m.y - p.y) * dx) - m.def.radius;
      if (along <= 0 || along > r + 1 || off > AIM_SNAP) continue;
      const score = Math.max(0, off) * 2 + Math.abs(along - r) * 0.25;
      if (score < bs) (bs = score), (best = m);
    }
    return best ? { x: best.x, y: best.y, id: best.id } : { x: p.x + a.x, y: p.y + a.y };
  }

  /** What A would pick up, open or talk to now: nothing while a fight is close, so A fights instead. */
  private padTarget(): Interactable | null {
    const w = this.world;
    const p = w.player;
    if (p.dead || (w.skillsAllowedAt(p.x, p.y) && w.autoTarget(PAD_FIGHT))) return null;
    return padPick(w.interactablesNear(p.x, p.y, PAD_REACH));
  }

  /**
   * Uses the skill in a hotbar slot: at the aim point while the right stick aims, otherwise at the best target nearby
   * as the skill buttons on a phone do. A first reaches for something in reach, when nothing is being aimed at; held
   * down, it only fights, so holding it by a doorway never walks out.
   */
  private padSkill(slot: number, repeat: boolean): boolean {
    const w = this.world;
    const aim = this.aimPoint();
    if (slot === 0 && !aim && !repeat) {
      const t = this.padTarget();
      if (t) {
        w.cmdInteract(t);
        this.padReached = true;
        return true;
      }
    }
    const s = w.char.hotbar[slot] ?? (slot === 0 ? 'attack' : null);
    if (!s) return false;
    if (!aim) w.cmdAutoSkill(s);
    else if (w.skillsAllowedAt(aim.x, aim.y)) w.cmdSkill(s, aim.x, aim.y, aim.id);
    else return false;
    return true;
  }

  private labelAt(x: number, y: number): number | null {
    for (const r of this.renderer.labels) if (x >= r.x && x <= r.x + r.w && y >= r.y - 3 && y <= r.y + r.h + 3) return r.groundId;
    return null;
  }

  /** The ground item whose picture is under a screen point, so an item with its label hidden can still be picked up. */
  private itemPictureAt(x: number, y: number): number | null {
    const cam = this.renderer.cam;
    let best: number | null = null;
    let bd = Math.max(18, 14 * cam.zoom);
    for (const g of this.world.area.ground) {
      const s = cam.toScreen(g.x, g.y);
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bd) (bd = d), (best = g.id);
    }
    return best;
  }

  private tapAt(x: number, y: number) {
    const w = this.world;
    const label = this.labelAt(x, y);
    if (label !== null) return w.cmdInteract({ kind: 'item', id: label });
    const wp = this.renderer.cam.toWorld(x, y + 18 * this.renderer.cam.zoom);
    const pick = w.pickAt(wp.x, wp.y);
    if (pick.monster) {
      const s = w.char.hotbar[0] ?? 'attack';
      return w.cmdSkill(s, pick.monster.x, pick.monster.y, pick.monster.id);
    }
    const item = this.itemPictureAt(x, y);
    if (item !== null) return w.cmdInteract({ kind: 'item', id: item });
    if (pick.target) return w.cmdInteract(pick.target);
    const g = this.renderer.cam.toWorld(x, y);
    w.cmdMoveTo(g.x, g.y);
  }

  private mouseAction(button: 'left' | 'right', repeat: boolean) {
    const w = this.world;
    const { x, y } = this.mouse;
    const cam = this.renderer.cam;
    const g = cam.toWorld(x, y);
    const wp = cam.toWorld(x, y + 18 * cam.zoom);
    const pick = w.pickAt(wp.x, wp.y);
    const slot = button === 'right' ? 1 : 0;
    const skill = w.char.hotbar[slot] ?? 'attack';
    if (button === 'right') {
      if (!w.skillsAllowedAt(pick.monster?.x ?? g.x, pick.monster?.y ?? g.y)) return;
      return w.cmdSkill(skill, pick.monster?.x ?? g.x, pick.monster?.y ?? g.y, pick.monster?.id);
    }
    if (!repeat) {
      const label = this.labelAt(x, y);
      if (label !== null) return w.cmdInteract({ kind: 'item', id: label });
    }
    if (pick.monster) return w.cmdSkill(skill, pick.monster.x, pick.monster.y, pick.monster.id);
    if (this.mouse.shift && w.skillsAllowedAt(g.x, g.y)) return w.cmdSkill(skill, g.x, g.y);
    if (!repeat) {
      const item = this.itemPictureAt(x, y);
      if (item !== null) return w.cmdInteract({ kind: 'item', id: item });
    }
    if (pick.target && !repeat) return w.cmdInteract(pick.target);
    if (repeat && w.player.intent?.kind === 'interact') return;
    w.cmdMoveTo(g.x, g.y);
  }

  private freeze = 0;
  private freezeGap = 0;
  /** How long the last freeze held, so a heavier one is never swallowed by the gap after a lighter one. */
  private lastFreeze = 0;
  private keysDown = new Set<string>();
  private pointer = { x: -1, y: -1 };

  /** The item tile or vendor row under a screen point, if any. */
  private itemAt(x: number, y: number): Selection | null {
    return this.selectionOf(document.elementFromPoint(x, y) as HTMLElement | null);
  }

  /** The item tile or vendor row an element is, or is in, if any. */
  private selectionOf(target: HTMLElement | null): Selection | null {
    const el = target?.closest<HTMLElement>('[data-uid]');
    if (!el || !this.panelEl.contains(el)) return null;
    return { uid: Number(el.dataset.uid), from: el.dataset.from as Selection['from'], slot: (el.dataset.slot || undefined) as Selection['slot'] };
  }

  /** Runs the first action of an item that matches; returns whether one ran. */
  private runItemAction(sel: Selection, match: (a: ReturnType<typeof itemActions>[number]) => boolean): boolean {
    const ctx = panelItemContext(this.panel);
    if (!ctx) return false;
    const a = itemActions(this, sel, ctx).find(match);
    if (!a) return false;
    a.run();
    this.refresh();
    return true;
  }
  private onKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.code);
    if (/^Key[QWER]$/.test(e.code) && this.held && this.held.slot === 'QWER'.indexOf(e.code[3])) this.held = null;
  };

  private onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
    const w = this.world;
    const code = e.code;
    const repeat = this.keysDown.has(code);
    this.keysDown.add(code);
    if (this.deathWait > 0) return;
    // The forge's sub-menus and its hammer-timing game take their keys first.
    if (this.panel === 'forge' && forgeKey(this, e)) return;
    if (code === 'Escape') {
      if (this.panel) this.close();
      else this.open('menu');
      return;
    }
    if (code === 'Tab') {
      e.preventDefault();
      this.toggleMap();
      return;
    }
    if (repeat && !/^Key[QWER]$/.test(code)) return;
    // Item shortcuts: act on the hovered item, or the selected one.
    if (this.panel && /^Key[A-Z]$/.test(code) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const sel = this.itemAt(this.pointer.x, this.pointer.y) ?? this.sel;
      if (sel && this.runItemAction(sel, (a) => a.key === code[3])) return;
    }
    switch (code) {
      case 'KeyI':
      case 'KeyB':
        return this.toggle('inventory');
      case 'KeyC':
        return this.toggle('character');
      case 'KeyK':
      case 'KeyS':
        return this.toggle('skills');
      case 'KeyM':
        return this.toggleMap();
      case 'Space':
        e.preventDefault();
        if (this.panel) this.close();
        else this.dodge(true);
        return;
      case 'KeyT':
        if (!this.panel) w.castTownPortal();
        return;
      case 'KeyZ':
      case 'AltLeft':
        e.preventDefault();
        return this.cycleLabels();
      case 'KeyF':
        return this.useContext();
      case 'Digit1':
      case 'Digit2':
      case 'Digit3':
        w.usePotion(POTION_POOLS[Number(code[5]) - 1]);
        return;
    }
    if (/^Key[QWER]$/.test(code) && !this.panel) {
      const slot = 'QWER'.indexOf(code[3]);
      const s = w.char.hotbar[slot];
      if (!s || w.player.action) return;
      const cam = this.renderer.cam;
      const g = cam.toWorld(this.mouse.x, this.mouse.y);
      const wp = cam.toWorld(this.mouse.x, this.mouse.y + 18 * cam.zoom);
      const pick = w.pickAt(wp.x, wp.y);
      w.cmdSkill(s, pick.monster?.x ?? g.x, pick.monster?.y ?? g.y, pick.monster?.id);
    }
  };
}
