/**
 * Persistence: progress and settings in localStorage.
 *
 * Progress is deliberately additive — a level is unlocked once the previous one
 * is cleared, and best score / best time are kept per level so the level select
 * has something to show. Salvage valid fields from v1 saves and leave newer formats untouched.
 */
import { sanitizeKeys } from '../core/bindings.js';
import { STORAGE_KEY, AUDIO, MEDALS, LEVEL_ORDER } from '../config.js';

/** Respect the OS setting on first run; after that the player's choice wins. */
const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const DEFAULTS = () => ({
  version: 1,
  unlocked: [LEVEL_ORDER[0]],
  cleared: {},
  best: {},
  settings: {
    music: AUDIO.defaultMusic,
    sfx: AUDIO.defaultSfx,
    muted: false,
    reducedMotion: prefersReducedMotion(),
    // 'auto' follows the browser's language; 'en' / 'zh' pin it
    locale: 'auto',
    keys: {},
  },
});

function localStore() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

const natural = (n) => Number.isSafeInteger(n) && n >= 0;

// Recover valid fields separately. A damaged setting must not erase a run.
function restore(parsed) {
  const data = DEFAULTS();
  const settings = parsed.settings ?? {};
  for (const key of ['music', 'sfx']) {
    if (Number.isFinite(settings[key])) data.settings[key] = Math.min(1, Math.max(0, settings[key]));
  }
  for (const key of ['muted', 'reducedMotion']) {
    if (typeof settings[key] === 'boolean') data.settings[key] = settings[key];
  }
  if (['en', 'zh', 'auto'].includes(settings.locale)) data.settings.locale = settings.locale;
  data.settings.keys = sanitizeKeys(settings.keys);
  const unlocked = new Set(data.unlocked);
  for (const [i, id] of LEVEL_ORDER.entries()) {
    if (Array.isArray(parsed.unlocked) && parsed.unlocked.includes(id)) unlocked.add(id);
    const best = parsed.best?.[id];
    if (best && natural(best.score)) {
      data.best[id] = {
        score: best.score,
        coins: natural(best.coins) ? best.coins : 0,
        time: Number.isFinite(best.time) && best.time > 0 ? best.time : 0,
        deaths: natural(best.deaths) ? best.deaths : null,
      };
    }
    if (parsed.cleared?.[id] === true || data.best[id]) {
      data.cleared[id] = true;
      unlocked.add(id);
      if (LEVEL_ORDER[i + 1]) unlocked.add(LEVEL_ORDER[i + 1]);
    }
  }
  data.unlocked = [...unlocked];
  return data;
}

export class Save {
  constructor(storage = localStore()) {
    this.storage = storage;
    this.data = DEFAULTS();
    this.load();
  }

  load() {
    try {
      const raw = this.storage?.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.version === 1) this.data = restore(parsed);
      else if (parsed?.version > 1) this.storage = null;
    } catch (err) {
      if (!(err instanceof SyntaxError)) this.storage = null;
      console.warn('[save] could not read progress', err.message);
    }
  }

  persist() {
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (err) {
      this.storage = null;
      console.warn('[save] could not persist:', err.message);
    }
  }

  // ---- progress ------------------------------------------------------------

  nextLevel() {
    return LEVEL_ORDER.find((id) => this.isUnlocked(id) && !this.isCleared(id)) ?? LEVEL_ORDER[0];
  }

  isUnlocked(id) { return this.data.unlocked.includes(id); }

  isCleared(id) { return !!this.data.cleared[id]; }

  best(id) { return this.data.best[id] ?? null; }

  unlock(id) {
    if (!this.data.unlocked.includes(id)) {
      this.data.unlocked.push(id);
    }
  }

  exportProgress() {
    const { version, unlocked, cleared, best } = this.data;
    return JSON.stringify({ game: 'destijl-platformer', version, unlocked, cleared, best }, null, 2);
  }

  importProgress(raw) {
    const parsed = JSON.parse(raw);
    if (parsed?.game !== 'destijl-platformer' || parsed.version !== 1 ||
        !Array.isArray(parsed.unlocked) || !parsed.best || !parsed.cleared) {
      throw new Error('Unsupported save');
    }
    const progress = restore(parsed);
    for (const id of progress.unlocked) this.unlock(id);
    for (const id of LEVEL_ORDER) {
      if (progress.cleared[id]) this.data.cleared[id] = true;
      if (progress.best[id]) this._mergeBest(id, progress.best[id]);
    }
    this.persist();
  }

  _mergeBest(id, { score, time, coins, deaths }) {
    const prev = this.data.best[id];
    const improved = !prev || score > prev.score;
    // Best score, best time, best coin count and fewest deaths are tracked
    // independently — a fast run and a thorough run are different achievements,
    // and a medal should not be lost because a slower run scored higher.
    const betterTime = !prev || !prev.time || (time > 0 && time < prev.time);
    this.data.best[id] = {
      score: Math.max(score, prev?.score ?? 0),
      time: betterTime ? time : prev.time,
      coins: Math.max(coins, prev?.coins ?? 0),
      deaths: deaths == null ? prev?.deaths ?? null : Math.min(deaths, prev?.deaths ?? deaths),
    };
    this.data.cleared[id] = true;

    const index = LEVEL_ORDER.indexOf(id);
    const next = LEVEL_ORDER[index + 1];
    if (next) this.unlock(next);
    return improved;
  }

  recordClear(id, { score = 0, time = 0, coins = 0, deaths = 0 } = {}) {
    const improved = this._mergeBest(id, { score, time, coins, deaths });
    this.persist();
    return improved;
  }

  /**
   * Medal earned for a clear time, or null. Thresholds are fractions of the
   * level's own target time, so a level that is meant to be long is not judged
   * against a short one.
   */
  medalFor(level, time) {
    if (!time || !level?.targetTime) return null;
    const t = level.targetTime;
    if (time <= t * MEDALS.gold) return 'gold';
    if (time <= t * MEDALS.silver) return 'silver';
    if (time <= t * MEDALS.bronze) return 'bronze';
    return null;
  }

  /** Best medal earned on a level so far. */
  bestMedal(level) {
    const b = this.best(level.id);
    return b ? this.medalFor(level, b.time) : null;
  }

  totalScore() {
    return Object.values(this.data.best).reduce((sum, b) => sum + (b.score ?? 0), 0);
  }

  clearProgress() {
    const settings = this.data.settings;
    this.data = DEFAULTS();
    this.data.settings = settings;
    this.persist();
  }

  // ---- settings ------------------------------------------------------------

  get settings() { return this.data.settings; }

  updateSettings(partial) {
    this.data.settings = { ...this.data.settings, ...partial };
    // keep the flag the systems read in sync with what is persisted
    this.data.settings.reducedMotion = !!this.data.settings.reducedMotion;
    this.persist();
    return this.data.settings;
  }
}
