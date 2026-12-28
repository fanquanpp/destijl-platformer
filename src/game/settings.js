import { bindingsFor, sanitizeKeys } from '../core/bindings.js';
import { t, LOCALES, setLocale, localeName, resolveLocale } from '../core/i18n.js';
import { chooseProgress, downloadProgress } from './transfer.js';

/** Settings actions leave the underlying play session untouched. */
export function handleSetting(game, action, data) {
  function saveKeys(keys) {
    game.input.capture = null;
    game.save.updateSettings({ keys });
    game.input.bindings = bindingsFor(keys);
    game.hud.hintId = null;
    game.screens.show('keys', { bindings: game.input.bindings });
  }

  switch (action) {
    case 'toggleMute': {
      const muted = !game.save.settings.muted;
      game.save.updateSettings({ muted });
      game.audio.setMuted(muted);
      game.showSettings();
      break;
    }
    case 'toggleMotion': {
      const reducedMotion = !game.save.settings.reducedMotion;
      game.save.updateSettings({ reducedMotion });
      game.applySettings();
      game.hud.toast(reducedMotion ? t('toast.motionReduced') : t('toast.motionFull'));
      game.showSettings();
      break;
    }
    case 'cycleLanguage': {
      const order = LOCALES.map((l) => l.code);
      const at = order.indexOf(game.save.settings.locale ?? 'auto');
      const next = order[(at + 1) % order.length];
      game.save.updateSettings({ locale: next });
      setLocale(next);
      const label = LOCALES.find((l) => l.code === next)?.label ?? 'Auto';
      game.hud.toast(t('toast.language', { name: label === 'Auto' ? localeName(resolveLocale(game.save.settings.locale)) : label }));
      game.showSettings();
      break;
    }
    case 'keys':
      game.screens.show('keys', { bindings: game.input.bindings });
      break;
    case 'export':
      downloadProgress(game.save);
      break;
    case 'import':
      chooseProgress(game.save, game.screens.root.querySelector('[data-save-status]'));
      break;
    case 'resetKeys':
      saveKeys({});
      break;
    case 'bind': {
      const prompt = game.screens.root.querySelector('[role=status]');
      prompt.textContent = t('keys.wait');
      game.input.capture = (code) => {
        if (code === 'Escape') return saveKeys(game.save.settings.keys);
        const keys = { ...game.save.settings.keys, [data.payload]: code };
        if (Object.keys(sanitizeKeys(keys)).length !== Object.keys(keys).length) {
          prompt.textContent = t('keys.conflict');
          return;
        }
        saveKeys(keys);
      };
      break;
    }
    case 'clearProgress':
      game.screens.show('confirmClear');
      break;
    case 'erase':
      if (game.screens.name !== 'confirmClear') break;
      game.menuTrail.pop();
      game.save.clearProgress();
      game.showSettings();
      game.screens.root.querySelector('[data-save-status]').textContent =
        t(game.save.storage ? 'toast.progressCleared' : 'storage.off');
      break;
    case 'setting': {
      const partial = { [data.key]: data.value };
      game.save.updateSettings(partial);
      if (data.key === 'music') game.audio.setMusicVolume(data.value);
      if (data.key === 'sfx') game.audio.setSfxVolume(data.value);
      // update the readout next to the slider without rebuilding the screen
      const out = game.screens.root.querySelector(`input[data-setting="${data.key}"]`)?.nextElementSibling;
      if (out) out.textContent = `${Math.round(data.value * 100)}%`;
      break;
    }
    default: return false;
  }
  return true;
}
