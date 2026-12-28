export const BINDINGS = {
  left:    ['KeyA', 'ArrowLeft'],
  right:   ['KeyD', 'ArrowRight'],
  up:      ['ArrowUp', 'KeyW'],
  down:    ['ArrowDown', 'KeyS'],
  jump:    ['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'KeyJ'],
  dash:    ['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyK'],
  grapple: ['KeyF', 'KeyQ'],
  pause:   ['Escape', 'KeyP'],
  restart: ['KeyR'],
  mute:    ['KeyM'],
  confirm: ['Enter', 'NumpadEnter'],
  back:    ['Escape', 'Backspace'],
  debug:   ['Backquote'],
  // Menu actions are deliberately separate from the gameplay ones: arrows must
  // never activate a menu item, and space must never move the highlight.
  menuUp:      ['ArrowUp', 'KeyW'],
  menuDown:    ['ArrowDown', 'KeyS'],
  menuConfirm: ['Space', 'Enter', 'NumpadEnter'],
  menuBack:    ['Escape', 'Backspace'],
};


export const CUSTOM_ACTIONS = ['left', 'right', 'jump', 'dash', 'grapple', 'restart', 'mute'];

export function sanitizeKeys(keys) {
  const result = {};
  for (const action of CUSTOM_ACTIONS) {
    const code = keys?.[action];
    if (/^(Key[A-Z]|Digit[0-9])$/.test(code) && code !== 'KeyP' &&
        !CUSTOM_ACTIONS.some((other) => other !== action && BINDINGS[other].includes(code)) &&
        !Object.values(result).includes(code)) {
      result[action] = code;
    }
  }
  return result;
}

export function bindingsFor(keys) {
  const result = { ...BINDINGS };
  const assigned = Object.values(keys);
  for (const action of CUSTOM_ACTIONS) {
    const defaults = BINDINGS[action].filter((code) => !assigned.includes(code));
    result[action] = keys[action] ? [keys[action], ...defaults] : defaults;
  }
  return result;
}
