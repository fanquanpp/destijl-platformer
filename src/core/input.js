/**
 * Keyboard, gamepad and touch input, flattened into named actions.
 *
 * Two kinds of query:
 *   isDown(action)     — held state, for movement
 *   takePress(action)  — edge-triggered, returns true once per press
 *
 * takePress is intentionally "sticky": a press that happens between simulation
 * steps stays queued until something consumes it, which is what makes the
 * player's jump buffer work across frames.
 */

import { bindingsFor } from './bindings.js';
import { t } from './i18n.js';

/** codes that would otherwise scroll or trigger browser shortcuts */
const SWALLOW = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'NumpadEnter', 'Backspace']);

const GAMEPAD = {
  left: [14], right: [15],
  menuUp: [12], menuDown: [13], menuConfirm: [0], menuBack: [1],
  decrease: [14], increase: [15],
  jump: [0, 3],      // A / Y
  dash: [1, 2],      // B / X
  grapple: [4, 5],   // LB / RB
  pause: [9, 8],     // start / select
  restart: [10],     // L3
};

const STICK_DEADZONE = 0.28;
const TRIGGER_DEADZONE = 0.4;

export class Input {
  constructor(target, viewport) {
    this.viewport = viewport;
    this.bindings = bindingsFor({});
    this.keys = new Set();
    this.pressed = new Set();       // queued edge events
    this.gamepadButtons = new Set();
    this.padPressed = new Set();
    this.touchState = new Map();    // action -> bool
    this.touchPressed = new Set();
    this.enabled = true;
    this.lastDevice = this.isTouch ? 'touch' : 'keyboard';
    this._listeners = [];
    /** aim state for the grapple: normalised device coords in [-1, 1], y up */
    this.pointer = { x: 0, y: 0, has: false, down: false };

    this._onKeyDown = (e) => {
      if (e.target?.hasAttribute('data-rotate') && ['Space', 'Enter'].includes(e.code)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (this.capture && (e.code === 'Escape' || /^(Key[A-Z]|Digit[0-9])$/.test(e.code))) {
        e.preventDefault();
        if (!e.repeat) this.capture(e.code);
        return;
      }
      if (e.target?.type === 'range' && ['ArrowLeft', 'ArrowRight'].includes(e.code)) return;
      if (SWALLOW.has(e.code)) e.preventDefault();
      this.lastDevice = 'keyboard';
      if (e.repeat) return;
      this.keys.add(e.code);
      for (const action in this.bindings) {
        if (this.bindings[action].includes(e.code)) {
          this.pressed.add(action);
          if (action === 'jump' || action === 'dash') this.lastDevice = 'keyboard';
        }
      }
    };
    this._onKeyUp = (e) => { this.keys.delete(e.code); };
    this._onBlur = () => {
      this.flush();
      this.keys.clear();
      this.gamepadButtons.clear();
      this.touchState.clear();
      this.pointer.down = false;
    };

    target.addEventListener('keydown', this._onKeyDown, { passive: false });
    target.addEventListener('keyup', this._onKeyUp);
    target.addEventListener('blur', this._onBlur);
    this._listeners.push([target, 'keydown', this._onKeyDown], [target, 'keyup', this._onKeyUp], [target, 'blur', this._onBlur]);

    // pointer: used both for grapple aim and for the right mouse button
    this._onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      const point = viewport.point(e.clientX, e.clientY);
      this.pointer.x = (point.x / viewport.width) * 2 - 1;
      this.pointer.y = 1 - (point.y / viewport.height) * 2;
      this.pointer.has = true;
      if (e.pointerType === 'mouse') this.lastDevice = 'mouse';
    };
    this._onPointerDown = (e) => {
      if (e.button !== 2) return;
      e.preventDefault();
      this._onPointerMove(e);
      this.pointer.down = true;
      this.pressed.add('grapple');
      this.lastDevice = 'mouse';
    };
    this._onPointerUp = (e) => { if (e.button === 2) this.pointer.down = false; };
    this._onContextMenu = (e) => { if (e.target.id === 'scene') e.preventDefault(); };

    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('contextmenu', this._onContextMenu);
    this._listeners.push(
      [window, 'pointermove', this._onPointerMove],
      [window, 'pointerdown', this._onPointerDown],
      [window, 'pointerup', this._onPointerUp],
      [window, 'contextmenu', this._onContextMenu],
    );

    this._buildTouchControls();
    this.aim = { x: 0, y: 0 };
  }

  destroy() {
    for (const [t, type, fn] of this._listeners) t.removeEventListener(type, fn);
    this._listeners.length = 0;
    this.touchEl?.remove();
  }

  // ---- queries -------------------------------------------------------------

  isDown(action) {
    if (!this.enabled) return false;
    if (action === 'grapple' && this.pointer.down) return true;
    if (this._touchDown(action)) return true;
    if (this._padDown(action)) return true;
    const codes = this.bindings[action];
    if (!codes) return false;
    for (const c of codes) if (this.keys.has(c)) return true;
    return false;
  }

  /** true once per press; consumes the event */
  takePress(action) {
    if (!this.enabled) return false;
    // Let a thumb establish a drag direction before launching the rope.
    if (action === 'grapple' && this.touchState.get(action) &&
        performance.now() < this.aimDeadline && Math.hypot(this.aim.x, this.aim.y) < 0.6) return false;
    if (this.touchPressed.delete(action)) return true;
    if (this.padPressed.delete(action)) return true;
    return this.pressed.delete(action);
  }

  /** peek without consuming — used by menus that run outside the sim loop */
  hasPress(action) {
    if (!this.enabled) return false;
    if (this.touchPressed.has(action) || this.padPressed.has(action)) return true;
    return this.pressed.has(action);
  }

  axisX() {
    if (!this.enabled) return 0;
    let v = 0;
    if (this.isDown('left')) v -= 1;
    if (this.isDown('right')) v += 1;
    const stick = this._stickX();
    if (Math.abs(stick) > Math.abs(v)) v = stick;
    return Math.max(-1, Math.min(1, v));
  }

  axisY() {
    if (!this.enabled) return 0;
    let v = 0;
    if (this.isDown('up')) v -= 1;
    if (this.isDown('down')) v += 1;
    const stick = this._stickY();
    if (Math.abs(stick) > Math.abs(v)) v = stick;
    return Math.max(-1, Math.min(1, v));
  }

  /** Drop all queued edges. Called on state transitions so a held key from the
   *  previous screen doesn't fire immediately in the next one. */
  flush() {
    this.pressed.clear();
    this.padPressed.clear();
    this.touchPressed.clear();
    this.touchState.clear();
    this.touchEl?.querySelectorAll('.is-down').forEach((el) => el.classList.remove('is-down'));
    this.pointer.down = false;
  }

  /**
   * Refresh devices that report by polling rather than by event. Must be called
   * once per animation frame, before anything reads input: a gamepad only exists
   * to the browser when it is asked, so skipping this leaves controllers dead.
   */
  poll() {
    this._pollGamepad();
  }

  // ---- gamepad -------------------------------------------------------------

  _pollGamepad() {
    if (!navigator.getGamepads) return;
    if (this.gamepadDenied) return;
    let pads;
    try { pads = navigator.getGamepads(); }
    catch { this.gamepadDenied = true; return; } // Some embeds deny gamepad access.
    let pad = null;
    for (const p of pads) if (p && p.connected) { pad = p; break; }
    this.pad = pad;
    if (!pad) {
      if (this.lastDevice === 'gamepad') this.lastDevice = this.isTouch ? 'touch' : 'keyboard';
      this.gamepadButtons.clear();
      if (!this.touchState.get('grapple')) this.aim.x = this.aim.y = 0;
      return;
    }

    const now = new Set();
    for (const action in GAMEPAD) {
      for (const idx of GAMEPAD[action]) {
        const b = pad.buttons[idx];
        if (b && (b.pressed || b.value > TRIGGER_DEADZONE)) now.add(action);
      }
    }
    if (this._stickY() < -0.6) now.add('menuUp');
    if (this._stickY() > 0.6) now.add('menuDown');
    if (!this.touchState.get('grapple')) {
      this.aim.x = pad.axes[2] ?? 0;
      this.aim.y = -(pad.axes[3] ?? 0);
      if (this._stickX() || Math.hypot(this.aim.x, this.aim.y) > STICK_DEADZONE) this.lastDevice = 'gamepad';
    }
    for (const action of now) {
      if (!this.gamepadButtons.has(action)) {
        this.padPressed.add(action);
        this.lastDevice = 'gamepad';
      }
    }
    this.gamepadButtons = now;
  }

  _padDown(action) { return this.gamepadButtons.has(action); }

  _stickX() {
    const v = this.pad?.axes?.[0] ?? 0;
    return Math.abs(v) < STICK_DEADZONE ? 0 : v;
  }

  _stickY() {
    const v = this.pad?.axes?.[1] ?? 0;
    return Math.abs(v) < STICK_DEADZONE ? 0 : v;
  }

  // ---- touch ---------------------------------------------------------------

  get isTouch() {
    return typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }

  _touchDown(action) { return this.touchState.get(action) === true; }

  _buildTouchControls() {
    if (!this.isTouch) return;
    const el = document.createElement('div');
    el.className = 'touch-controls';
    const button = (action) => '<button type="button" class="touch-btn touch-' + action +
      '" data-action="' + action + '"></button>';
    el.innerHTML = '<div class="touch-pad">' + button('left') + button('right') +
      '</div><div class="touch-pad">' + button('grapple') + button('dash') + button('jump') +
      '</div>' + button('pause');
    const rotate = document.createElement('button');
    rotate.type = 'button';
    rotate.className = 'touch-rotate';
    rotate.dataset.rotate = '';
    rotate.innerHTML = '<span></span>';
    rotate.addEventListener('click', () => this.viewport.toggle());
    el.appendChild(rotate);
    this.viewport.app.appendChild(el);
    this.viewport.labels();
    this.touchEl = el;
    el.hidden = true;
    this.labelTouch();

    const set = (action, down, btn) => {
      if (down && !this.touchState.get(action)) this.touchPressed.add(action);
      this.touchState.set(action, down);
      btn.classList.toggle('is-down', down);
    };

    for (const btn of el.querySelectorAll('.touch-btn')) {
      const action = btn.dataset.action;
      const press = (e) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        set(action, true, btn);
        this.lastDevice = 'touch';
        if (action === 'grapple') {
          this.aim = { x: 0, y: 0 };
          this.aimDeadline = performance.now() + 170;
          this.dragStart = this.viewport.point(e.clientX, e.clientY);
        }
      };
      btn.addEventListener('pointermove', (e) => {
        if (action !== 'grapple' || !this.touchState.get(action)) return;
        const point = this.viewport.point(e.clientX, e.clientY);
        this.aim = { x: (point.x - this.dragStart.x) / 40, y: (this.dragStart.y - point.y) / 40 };
      });
      const release = (e) => { e.preventDefault(); set(action, false, btn); };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  labelTouch() {
    for (const btn of this.touchEl?.querySelectorAll('.touch-btn') ?? []) {
      const action = btn.dataset.action;
      const label = t('key.' + action);
      btn.setAttribute('aria-label', label);
      btn.textContent = ({ left: '◀', right: '▶', pause: 'Ⅱ' })[action] ?? label;
    }
  }

  showTouch(show, grapple) {
    if (!this.touchEl) return;
    this.touchEl.hidden = !show;
    this.touchEl.querySelector('.touch-grapple').hidden = !grapple;
  }
}
