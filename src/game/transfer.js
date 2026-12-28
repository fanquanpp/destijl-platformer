import { t } from '../core/i18n.js';

export function downloadProgress(save) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([save.exportProgress()], { type: 'application/json' }));
  a.download = 'destijl-platformer-save.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function chooseProgress(save, status) {
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = '.json,application/json';
  file.onchange = async () => {
    try {
      const selected = file.files[0];
      if (!selected || selected.size > 65536) throw new Error('Invalid size');
      const raw = await selected.text();
      if (!status.isConnected) return;
      save.importProgress(raw);
      status.textContent = t(save.storage ? 'save.ok' : 'storage.off');
    } catch {
      status.textContent = t('save.error');
    }
    status.scrollIntoView({ block: 'nearest' });
  };
  file.click();
}
