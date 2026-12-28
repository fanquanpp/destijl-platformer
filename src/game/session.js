import { PLAYER } from '../config.js';

const LIVES = 3;

/** Per-run counters for the level currently loaded. */
export class Session {
  constructor() {
    this.resetRun();
  }

  resetRun() {
    this.lives = LIVES;
    this.startLevelStats();
  }

  /** Resets the per-attempt counters (everything that is not carried across levels). */
  startLevelStats() {
    this.score = 0;
    this.coins = 0;
    this.hearts = PLAYER.maxHearts;
    this.time = 0;
    this.deaths = 0;
    this.checkpointIndex = -1;
  }

  addScore(n) { this.score += n; }

  /** @returns {number} hearts remaining */
  loseHeart() {
    this.hearts = Math.max(0, this.hearts - 1);
    return this.hearts;
  }

  onDeath() {
    this.deaths++;
    this.lives--;
  }

  respawn() {
    this.hearts = PLAYER.maxHearts;
  }

  setCheckpoint(index) {
    this.checkpointIndex = Math.max(this.checkpointIndex, index);
  }
}
