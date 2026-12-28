import { t } from './i18n.js';

/** A portrait iframe may remain portrait even after the device rotates. */
export class Viewport {
  constructor(app, touch, resize) {
    this.app = app;
    this.touch = touch;
    this.resize = resize;
    this.requested = false;
    this.ownsFullscreen = false;
    this.locked = false;
    this.pending = false;
    this.update();
    document.addEventListener('fullscreenchange', () => {
      if (this.ownsFullscreen && !document.fullscreenElement) this.reset();
    });
  }

  update() {
    const portrait = window.innerHeight > window.innerWidth;
    this.rotated = this.requested && portrait;
    this.visible = this.touch && (portrait || this.requested);
    this.app.classList.toggle('rotated', this.rotated);
    this.width = this.rotated ? window.innerHeight : window.innerWidth;
    this.height = this.rotated ? window.innerWidth : window.innerHeight;
    this.app.classList.toggle('compact-landscape', this.touch && this.width >= 520 && this.height <= 510);
    this.labels();
  }

  labels() {
    for (const button of this.app.querySelectorAll('[data-rotate]')) {
      button.hidden = !this.visible;
      const label = t(this.requested ? 'rotate.restore' : 'rotate.start');
      button.setAttribute('aria-label', label);
      button.title = label;
      button.setAttribute('aria-pressed', String(this.requested));
      button.querySelector('span').textContent = label;
    }
    for (const hint of this.app.querySelectorAll('[data-rotate-note]')) {
      hint.hidden = !this.visible;
      hint.textContent = t(this.requested ? 'rotate.active' : 'rotate.guide');
    }
  }

  reset() {
    this.requested = false;
    try { if (this.locked) screen.orientation.unlock(); }
    catch { /* An embed may revoke orientation permissions on fullscreen exit. */ }
    this.locked = false;
    if (this.ownsFullscreen && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    this.ownsFullscreen = false;
    this.resize();
  }

  async toggle() {
    if (this.requested) return this.reset();
    if (this.pending) return;
    this.pending = true;
    this.requested = true;
    // Give immediate feedback, including on browsers without the orientation API.
    this.resize();
    try {
      if (!screen.orientation?.lock) return;
      if (!document.fullscreenElement && document.fullscreenEnabled) {
        await document.documentElement.requestFullscreen();
        this.ownsFullscreen = true;
        if (!this.requested) return this.reset();
      }
      if (!this.requested) return;
      await screen.orientation.lock('landscape');
      if (this.requested) this.locked = true;
      else screen.orientation.unlock();
    } catch {
      // Stay in CSS landscape when fullscreen or orientation lock is denied.
    } finally {
      this.pending = false;
      this.resize();
    }
  }

  // Invert a clockwise quarter turn for pointer coordinates and thumb drags.
  point(x, y) {
    return this.rotated ? { x: y, y: this.height - x } : { x, y };
  }
}
