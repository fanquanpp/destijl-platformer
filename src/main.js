/**
 * COMPOSITION — a De Stijl platformer.
 *
 * Entry point. Owns the renderer, the fixed-step loop and the state machine.
 *
 * The loop is a classic accumulator: simulation advances in fixed 1/120 s steps
 * so physics feel is identical on every machine, while rendering, particles and
 * the camera run once per frame at whatever rate the display offers.
 *
 * States: boot → menu ⇄ levels/howto/credits/settings, menu → intro → playing
 * ⇄ paused, playing → clear → (next level | victory), playing → gameover.
 */
import { Session } from './game/session.js';
import * as THREE from 'three';
import { PALETTE, SIM, PLAYER, SCORE, LEVEL_ORDER } from './config.js';
import { bindingsFor } from './core/bindings.js';
import { Viewport } from './core/viewport.js';
import { Input } from './core/input.js';
import { AudioEngine } from './core/audio.js';
import { AssetLibrary } from './core/assets.js';
import { Particles } from './game/particles.js';
import { GameCamera } from './game/camera.js';
import { Player } from './game/player.js';
import { Level } from './game/level.js';
import { Hud, formatTime } from './game/hud.js';
import { Screens } from './game/screens.js';
import { handleSetting } from './game/settings.js';
import { Save } from './game/save.js';
import { LEVELS, getLevel, levelIndex } from './game/levels.js';
import { t, tSource, setLocale, resolveLocale, onLocaleChange } from './core/i18n.js';

const STATE = {
  BOOT: 'boot',
  MENU: 'menu',
  INTRO: 'intro',
  PLAYING: 'playing',
  PAUSED: 'paused',
  CLEAR: 'clear',
  GAMEOVER: 'gameover',
  VICTORY: 'victory',
};

const INTRO_SECONDS = 1.5;
class Game {
  constructor() {
    this.canvas = document.getElementById('scene');
    this.bootEl = document.getElementById('boot');
    this.bootFill = document.getElementById('boot-fill');
    this.bootStatus = document.getElementById('boot-status');

    this.state = STATE.BOOT;
    this.session = new Session();
    this.save = new Save();
    this.accumulator = 0;
    this.lastTime = 0;
    this.introTimer = 0;
    this.raf = 0;

    this.viewport = new Viewport(document.getElementById('app'),
      'ontouchstart' in window || navigator.maxTouchPoints > 0, () => this._resize());
    this._initRenderer();
    this._initSystems();
    this._bindGlobalEvents();
  }

  // ---- setup ---------------------------------------------------------------

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });

    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(PALETTE.paper, 1);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTE.paper);

    this.camera = new GameCamera(window.innerWidth / Math.max(1, window.innerHeight));
    this._resize();
  }

  _initSystems() {
    this.input = new Input(window, this.viewport);
    this.input.bindings = bindingsFor(this.save.settings.keys);
    this.menuTrail = [];
    this.audio = new AudioEngine();
    this.assets = new AssetLibrary();
    this.particles = new Particles(this.scene);
    this.player = new Player();
    this.scene.add(this.player.mesh);
    // the rope is drawn in world space, so it is not parented to the player
    this.scene.add(this.player.grapple.mesh);
    this.hud = new Hud(document.getElementById('hud'));
    this.screens = new Screens(document.getElementById('screens'),
      (action, data) => this.onAction(action, data), this.viewport);

    /** shared context handed to every entity update */
    this.ctx = {
      input: this.input,
      audio: this.audio,
      particles: this.particles,
      camera: this.camera,
      hud: this.hud,
      session: this.session,
      player: this.player,
      level: null,
      time: 0,
      onGoal: () => this.onGoalReached(),
    };

    this.level = null;
    this.currentLevelId = LEVEL_ORDER[0];
  }

  _bindGlobalEvents() {
    window.addEventListener('resize', () => this._resize());
    window.addEventListener('blur', () => { if (this.state === STATE.PLAYING) this.pause(); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === STATE.PLAYING) this.pause();
    });
    // audio can only start after a gesture
    const unlock = () => {
      if (this.audio.paused) return;
      this.audio.resume();
      if (this.audio.playing) this.audio.startMusic(this.audio.themeName);
    };
    window.addEventListener('pointerdown', unlock, { once: false });
    window.addEventListener('keydown', unlock, { once: false });
  }

  _resize() {
    this.viewport.update();
    const w = Math.max(1, this.viewport.width);
    const h = Math.max(1, this.viewport.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3000000 / (w * h))));
    this.renderer.setSize(w, h, false);
    this.camera.resize(w / h);
    this.dirty = true;
  }

  // ---- boot ----------------------------------------------------------------

  /** Text that lives in index.html rather than in a template. */
  _applyStaticText() {
    document.title = t('doc.title');
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('doc.description'));
    const sub = document.querySelector('.boot-sub');
    if (sub) sub.textContent = t('boot.subtitle');
  }

  /** Re-renders whichever screen is up, so a language change is instant. */
  _refreshScreen() {
    const name = this.screens.name;
    if (!name) return;
    if (name === 'title') this.showTitle();
    else if (name === 'levels') this.showLevels();
    else if (name === 'settings') this.showSettings();
    else if (name === 'howto') this.showHowTo();
    else if (name === 'credits') this.showCredits();
    else if (name === 'intro') this._showIntro();
    else if (name === 'pause') this._showPause();
    else if (name === 'levelclear') this._showClear();
    else if (name === 'gameover') this._showGameOver();
    else if (name === 'victory') this.showVictory();
  }

  /** Pushes the persisted settings into the systems that read them. */
  applySettings() {
    const s = this.save.settings;
    this.audio.setMusicVolume(s.music);
    this.audio.setSfxVolume(s.sfx);
    this.audio.setMuted(s.muted);
    this.camera.reducedMotion = !!s.reducedMotion;
    this.particles.reduced = !!s.reducedMotion;
  }

  async boot() {
    this.audio.init();
    this.applySettings();

    // the language has to be settled before anything renders text
    setLocale(this.save.settings.locale);
    this._applyStaticText();
    this.input.labelTouch();
    onLocaleChange(() => {
      this._applyStaticText();
      this.hud.refreshLabels();
      this.input.labelTouch();
      this.viewport.labels();
      this._refreshScreen();
    });

    await this.assets.loadTextures({
      onProgress: (done, total, label) => {
        const pct = total ? Math.round((done / total) * 100) : 0;
        this.bootFill.style.width = `${pct}%`;
        this.bootStatus.textContent = done >= total ? t('boot.ready') : t('boot.loading', { label });
      },
    });

    // Hand audio the live sample map now, then let the sound effects decode into
    // it behind the title screen. Nothing has to wait for audio: until a sample
    // arrives, its sound is synthesised.
    this.audio.setSamples(this.assets.samples);

    // build the first level so the title screen has the real world behind it
    this.loadLevel(LEVEL_ORDER[0]);
    this.preview = true;
    this.camera.snapTo(this.player.centerX, this.player.centerY, this.level);

    this.bootEl.classList.add('is-hidden');
    setTimeout(() => this.bootEl.classList.add('is-gone'), 400);

    this.showTitle();
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame((t) => this.loop(t));

    // fire and forget: the title screen and the first level are already playable
    this.assets.loadSounds({ audioContext: this.audio.ctx }).catch(() => {});
  }

  // ---- level lifecycle -----------------------------------------------------

  loadLevel(id) {
    if (this.level) this.level.dispose();
    const def = getLevel(id);
    this.level = new Level(this.scene, def, this.assets);
    this.ctx.level = this.level;
    this.currentLevelId = id;

    const spawn = this.level.spawnPoint();
    this.player.reset(spawn.x, spawn.y);
    this.particles.clear();
    this.accumulator = 0;
  }

  /** Respawn at the last checkpoint (or the spawn) after losing a life. */
  respawnPlayer() {
    const point = this.session.checkpointIndex >= 0
      ? this.level.checkpointPoint(this.session.checkpointIndex)
      : this.level.spawnPoint();
    this.player.reset(point.x, point.y);
    this.session.respawn();
    this.camera.snapTo(this.player.centerX, this.player.centerY, this.level);
  }

  startLevel(id, { freshRun = false } = {}) {
    this.menuTrail = [];
    if (freshRun || !this.session.lives) this.session.resetRun();
    else this.session.startLevelStats();

    this.audio.setPaused(false);
    if (!this.preview || id !== this.level.id) this.loadLevel(id);
    this.preview = false;
    this.ctx.time = 0;
    this.camera.snapTo(this.player.centerX, this.player.centerY, this.level);
    this.dirty = true;
    this.hud.show();
    this.hud.setLevel(this.level.numeral, tSource(this.level.name));
    this.hud.setCoins(0, this.level.coins.length);
    this.hud.controls(this.input, this.level.def.grapple);
    this.hud.setScore(this.session.score);
    this.hud.setLives(this.session.lives);
    this.hud.setHearts(this.session.hearts, PLAYER.maxHearts);
    this.hud.setTimer(0);

    this.input.showTouch(false);
    this.canvas.classList.toggle('aim', !!this.level.def.grapple);
    this.state = STATE.INTRO;
    this.introTimer = INTRO_SECONDS;
    this.input.flush();
    this._showIntro();
    this.audio.startMusic(this.level.def.theme);
  }

  _showIntro() {
    this.screens.show('intro', {
      numeral: this.level.numeral,
      name: tSource(this.level.name),
      subtitle: tSource(this.level.subtitle),
      coins: this.level.coins.length,
      band: levelIndex(this.currentLevelId),
    });
  }

  beginPlay() {
    this.input.showTouch(true, this.level.def.grapple);
    this.lastTime = performance.now();
    this.state = STATE.PLAYING;
    this.screens.hide();
    this.input.flush();
    this.hud.scheduleHintFade();
  }

  restartLevel() {
    this.startLevel(this.currentLevelId, { freshRun: true });
  }

  // ---- state transitions ---------------------------------------------------

  showTitle() {
    this.menuTrail = [];
    this.input.showTouch(false);
    this.audio.setPaused(false);
    this.state = STATE.MENU;
    this.screens.show('title', {
      temporary: !this.save.storage,
      hasSave: this.save.data.unlocked.length > 1,
      completed: LEVEL_ORDER.every((id) => this.save.isCleared(id)),
      totalScore: this.save.totalScore(),
    });
    this.hud.hide();
    this.audio.startMusic('title');
  }

  showLevels() {
    this.state = STATE.MENU;
    this.screens.show('levels', {
      levels: LEVELS.map((l) => ({
        id: l.id,
        numeral: l.numeral,
        name: tSource(l.name),
        unlocked: this.save.isUnlocked(l.id),
        cleared: this.save.isCleared(l.id),
        best: this.save.best(l.id),
        bestTime: this.save.best(l.id)?.time ? formatTime(this.save.best(l.id).time) : null,
        medal: this.save.bestMedal(l),
        targetTime: l.targetTime,
        coinTotal: (l.coins ?? []).length,
      })),
    });
  }

  showSettings() {
    this.state = STATE.MENU;
    const s = this.save.settings;
    this.screens.show('settings', {
      showClear: !this.menuTrail.includes('pause'),
      music: s.music, sfx: s.sfx, muted: s.muted, reducedMotion: s.reducedMotion,
      localeSetting: s.locale ?? 'auto', localeResolved: this._resolvedLocale(),
    });
  }

  _resolvedLocale() {
    return resolveLocale(this.save.settings.locale ?? 'auto');
  }

  showCredits() {
    this.state = STATE.MENU;
    this.screens.show('credits', { missing: this.assets.missing });
  }

  showHowTo() {
    this.state = STATE.MENU;
    this.screens.show('howto', { bindings: this.input.bindings });
  }

  pause() {
    if (this.state !== STATE.PLAYING) return;
    this.input.showTouch(false);
    this.audio.setPaused(true);
    this.state = STATE.PAUSED;
    this.input.flush();
    this._showPause();
  }

  _showPause() {
    this.screens.show('pause', {
      numeral: this.level.numeral,
      name: tSource(this.level.name),
      time: formatTime(this.session.time),
      score: this.session.score,
      coins: this.session.coins,
      coinTotal: this.level.coins.length,
    });
  }

  resume() {
    this.audio.setPaused(false);
    this.lastTime = performance.now();
    this.input.showTouch(true, this.level.def.grapple);
    this.state = STATE.PLAYING;
    this.screens.hide();
    this.input.flush();
  }

  /** The next playable level: the first unlocked one that is not yet cleared. */
  nextUncleared() {
    return this.save.nextLevel();
  }

  onGoalReached() {
    if (this.state !== STATE.PLAYING) return;
    this.input.showTouch(false);
    this.state = STATE.CLEAR;
    this.input.flush();
    const session = this.session;
    const level = this.level;

    const timeBonus = Math.max(0, Math.round(level.targetTime - session.time)) * SCORE.timeBonusPerSecond;
    const flawless = session.deaths === 0 ? SCORE.flawless : 0;
    session.addScore(timeBonus + SCORE.levelClear + flawless);

    const index = levelIndex(level.id);
    const isLast = index === LEVELS.length - 1;
    const improved = this.save.recordClear(level.id, {
      score: session.score,
      time: session.time,
      coins: session.coins,
      deaths: session.deaths,
    });
    const medal = this.save.medalFor(level, session.time);

    this.audio.play('levelClear', { volume: 0.8 });
    this.particles.confettiAt(this.player.centerX, this.player.centerY + 1.5, 40, 7);
    this.camera.addShake(0.2);

    // keep the raw numbers, not the rendered rows: the rows have to be built at
    // show time or a language switch leaves the old language on screen
    this._clearData = {
      numeral: level.numeral,
      name: level.name,
      improved,
      isLast,
      medal,
      total: session.score,
      coins: session.coins,
      coinTotal: level.coins.length,
      time: session.time,
      targetTime: level.targetTime,
      timeBonus,
      flawless,
    };
    this._showClear();
  }

  showGameOver() {
    this.input.showTouch(false);
    this.state = STATE.GAMEOVER;
    this.input.flush();
    this.audio.stopMusic();
    this.audio.play('death', { volume: 0.8 });
    this._showGameOver();
  }

  _showClear() {
    const d = this._clearData;
    if (!d) return;
    this.screens.show('levelclear', {
      numeral: d.numeral,
      name: tSource(d.name),
      improved: d.improved,
      isLast: d.isLast,
      medal: d.medal,
      total: d.total,
      rows: [
        [t('clear.row.coins'), `${d.coins} / ${d.coinTotal}`],
        [t('clear.row.time'), formatTime(d.time)],
        [t('clear.row.target'), `${d.targetTime}s`],
        [t('clear.row.medal'), d.medal ? t(`levels.medal.${d.medal}`) : '—'],
        [t('clear.row.timeBonus'), `+${d.timeBonus}`],
        [t('clear.row.clear'), `+${SCORE.levelClear}`],
        [t('clear.row.flawless'), d.flawless ? `+${d.flawless}` : '—'],
      ],
    });
  }

  _showGameOver() {
    this.screens.show('gameover', {
      numeral: this.level.numeral,
      name: tSource(this.level.name),
      score: this.session.score,
      coins: this.session.coins,
      coinTotal: this.level.coins.length,
    });
  }

  showVictory() {
    this.state = STATE.VICTORY;
    this.audio.startMusic('victory');
    const best = LEVELS.map((l) => this.save.best(l.id)).filter(Boolean);
    const totalCoins = best.reduce((n, b) => n + (b.coins ?? 0), 0);
    const coinTotal = LEVELS.reduce((n, l) => n + (l.coins ?? []).length, 0);
    this.screens.show('victory', {
      rows: LEVELS.map((l) => {
        const b = this.save.best(l.id);
        return [`${l.numeral}. ${tSource(l.name)}`, b ? b.score.toLocaleString(document.documentElement.lang) : '—'];
      }),
      total: this.save.totalScore(),
      coins: totalCoins,
      coinTotal,
      deaths: best.reduce((n, b) => n + (b.deaths ?? 0), 0),
    });
  }

  // ---- actions from menus --------------------------------------------------

  _back() {
    this.input.flush();
    this.input.capture = null;
    const parent = this.menuTrail.pop();
    if (parent === 'pause') {
      this.state = STATE.PAUSED;
      this._showPause();
    } else if (parent === 'levels') this.showLevels();
    else if (parent === 'settings') this.showSettings();
    else if (parent === 'levelclear') { this.state = STATE.CLEAR; this._showClear(); }
    else if (parent === 'gameover') { this.state = STATE.GAMEOVER; this._showGameOver(); }
    else if (parent === 'victory') this.showVictory();
    else this.showTitle();
  }

  onAction(action, data = {}) {
    this.input.flush();
    if (['settings', 'levels', 'credits', 'howto', 'keys', 'clearProgress'].includes(action)) {
      this.menuTrail.push(this.screens.name);
    }
    switch (action) {
      case 'play':
        this.audio.play('uiSelect', { volume: 0.5 });
        this.startLevel(this.nextUncleared(), { freshRun: true });
        break;
      case 'levels':
        this.audio.play('uiSelect', { volume: 0.5 });
        this.showLevels();
        break;
      case 'select':
        this.audio.play('uiSelect', { volume: 0.5 });
        this.startLevel(data.payload ?? data.index, { freshRun: true });
        break;
      case 'locked':
        this.audio.play('uiMove', { volume: 0.5 });
        this.hud.toast(t('toast.locked'));
        break;
      case 'howto': this.showHowTo(); break;
      case 'credits': this.showCredits(); break;
      case 'settings': this.showSettings(); break;
      case 'start':
        this.audio.play('uiSelect', { volume: 0.5 });
        this.beginPlay();
        break;
      case 'resume': this.resume(); break;
      case 'restart':
      case 'replay':
        this.audio.play('uiSelect', { volume: 0.5 });
        this.restartLevel();
        break;
      case 'next': {
        this.audio.play('uiSelect', { volume: 0.5 });
        const index = levelIndex(this.currentLevelId);
        const next = LEVEL_ORDER[index + 1] ?? LEVEL_ORDER[0];
        this.startLevel(next);
        break;
      }
      case 'finish':
        this.audio.play('victory', { volume: 0.8 });
        this.showVictory();
        break;
      case 'title':
        this.audio.play('uiSelect', { volume: 0.5 });
        this.showTitle();
        break;
      case 'back':
        this.audio.play('uiMove', { volume: 0.5 });
        this._back();
        break;
      default: handleSetting(this, action, data);
    }
  }

  /** Escape/back handling differs per state. */
  handleBack() {
    switch (this.state) {
      case STATE.PAUSED: this.resume(); break;
      case STATE.PLAYING: this.pause(); break;
      case STATE.INTRO: this.beginPlay(); break;
      case STATE.MENU:
        if (this.screens.name !== 'title') this._back();
        break;
      default: break;
    }
  }

  // ---- the loop ------------------------------------------------------------

  loop(now) {
    this.raf = requestAnimationFrame((t) => this.loop(t));
    const frame = Math.max(0, Math.min((now - this.lastTime) / 1000, SIM.maxFrameTime));
    this.lastTime = now;

    // Gamepads have no events: their state only exists when it is polled, so
    // refresh it before anything reads input this frame.
    this.input.poll();
    const previous = this.state;
    this._handleMenuInput();
    if (previous !== STATE.PLAYING && this.state === STATE.PLAYING) return;
    if (this.state !== STATE.PLAYING && this.state !== STATE.INTRO && !this.dirty) return;
    this.dirty = false;

    if (this.state === STATE.PLAYING) {
      this.accumulator += frame;
      let steps = 0;
      while (this.accumulator >= SIM.fixedStep && steps < SIM.maxStepsPerFrame) {
        this.ctx.time += SIM.fixedStep;
        this.session.time += SIM.fixedStep;
        this.level.update(SIM.fixedStep, this.ctx);
        this._checkDeath();
        this.accumulator -= SIM.fixedStep;
        steps++;
        if (this.state !== STATE.PLAYING) break; // a transition happened mid-frame
      }
    } else if (this.state === STATE.INTRO) {
      this.introTimer -= frame;
      if (this.introTimer <= 0) this.beginPlay();
    }

    // per-frame, not per-step: these are presentation only
    this.particles.update(frame);
    this.camera.update(frame, this.player, this.level);
    if (this.level) this.level.updateVisuals(frame, this.ctx);
    this._updateHud();

    this.renderer.render(this.scene, this.camera.camera);
  }

  _handleMenuInput() {
    const input = this.input;

    if (input.takePress('mute')) {
      const muted = !this.save.settings.muted;
      this.save.updateSettings({ muted });
      this.audio.setMuted(muted);
      if (this.screens.name === 'settings') this.showSettings();
      this.hud.toast(muted ? t('toast.soundOff') : t('toast.soundOn'));
    }

    if (this.state === STATE.PLAYING) {
      if (input.takePress('pause')) { this.pause(); return; }
      if (input.takePress('restart')) { this.restartLevel(); return; }
      return;
    }

    const back = input.takePress('menuBack');
    if (input.takePress('pause') || back) {
      input.flush();
      this.handleBack();
      return;
    }

    if (this.screens.isActive) {
      if (input.takePress('decrease')) this.screens.adjust(-5);
      if (input.takePress('increase')) this.screens.adjust(5);
      if (input.takePress('menuUp')) this.screens.moveFocus(-1);
      if (input.takePress('menuDown')) this.screens.moveFocus(1);
      if (input.takePress('menuConfirm')) this.screens.activate();
    } else if (this.state === STATE.INTRO) {
      if (input.takePress('menuConfirm')) this.beginPlay();
    }
  }

  _checkDeath() {
    if (this.player.alive || this.player.deadTimer > 0) return;
    if (this.session.lives <= 0) {
      this.showGameOver();
      return;
    }
    this.respawnPlayer();
    this.hud.setLives(this.session.lives);
    this.hud.setHearts(this.session.hearts, PLAYER.maxHearts);
  }

  _updateHud() {
    if (this.state === STATE.BOOT || this.state === STATE.MENU || this.state === STATE.VICTORY) return;
    this.hud.controls(this.input, this.level.def.grapple);
    this.hud.setScore(this.session.score);
    this.hud.setCoins(this.session.coins, this.level.coins.length);
    this.hud.setHearts(this.session.hearts, PLAYER.maxHearts);
    this.hud.setLives(this.session.lives);
    this.hud.setTimer(this.session.time);
  }
}

// ---------------------------------------------------------------------------

async function start() {
  setLocale('auto');
  const canvas = document.getElementById('scene');
  if (!canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance', stencil: false })) {
    document.getElementById('boot-status').textContent = t('boot.webgl');
    return;
  }
  const game = new Game();
  if (['localhost', '127.0.0.1'].includes(location.hostname) && location.search === '?debug') {
    window.__composition = game;
  }
  await game.boot();
}

start().catch((err) => {
  console.error(err);
  document.getElementById('boot-status').textContent = t('boot.failed', { msg: err.message });
});
