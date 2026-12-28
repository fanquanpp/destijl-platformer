import { CREDITS } from '../core/credits.js';
/**
 * Menus and overlay screens. One screen is visible at a time and is described by
 * a plain data object, so main.js never touches markup.
 *
 * Navigation: mouse/touch clicks, or the keyboard — up/down to move the
 * highlight, enter/space to activate, escape to go back. DOM focus and the visible highlight move together.
 */
import { CUSTOM_ACTIONS } from '../core/bindings.js';
import { t, LOCALES, localeName } from '../core/i18n.js';

const TITLE_PAINTING = 'assets/textures/mondrian-composition-no-iv.jpg';

const COMPOSITIONS = [
  'linear-gradient(var(--black),var(--black)) 0 100%/100% var(--line) no-repeat,linear-gradient(var(--red),var(--red)) 0 0/26% 100% no-repeat,linear-gradient(var(--black),var(--black)) 26% 0/var(--line) 100% no-repeat,linear-gradient(var(--yellow),var(--yellow)) 64% 0/var(--line) 100% no-repeat,var(--white)',
  'linear-gradient(var(--black),var(--black)) 0 100%/100% var(--line) no-repeat,linear-gradient(var(--blue),var(--blue)) 0 0/18% 100% no-repeat,linear-gradient(var(--black),var(--black)) 18% 0/var(--line) 100% no-repeat,linear-gradient(var(--yellow),var(--yellow)) 46% 0/9% 100% no-repeat,linear-gradient(var(--black),var(--black)) 55% 0/var(--line) 100% no-repeat,var(--white)',
  'linear-gradient(var(--black),var(--black)) 0 100%/100% var(--line) no-repeat,linear-gradient(var(--yellow),var(--yellow)) 0 0/34% 100% no-repeat,linear-gradient(var(--black),var(--black)) 34% 0/var(--line) 100% no-repeat,linear-gradient(var(--red),var(--red)) 72% 0/var(--line) 100% no-repeat,var(--white)',
];

/** Three pips, filled by tier. Shape carries the information, so the medal
 *  still reads without relying on colour. */
function medalPips(medal) {
  const tier = medal === 'gold' ? 3 : medal === 'silver' ? 2 : medal === 'bronze' ? 1 : 0;
  const pips = [0, 1, 2].map((i) => `<span class="pip${i < tier ? ' on' : ''}"></span>`).join('');
  const label = medal ? t(`levels.medal.${medal}`) : t('levels.medal.none');
  return `<div class="medal">${pips}<span class="medal-label">${label}</span></div>`;
}

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

function panel({ band = '', body = '', foot = '', wide = false }) {
  return `<div class="screen"><div class="panel${wide ? ' panel-wide' : ''}">
    <div class="panel-band"${band ? ` style="background:${band}"` : ''}></div>
    <div class="panel-body">${body}</div>
    ${foot ? `<div class="panel-foot">${foot}</div>` : ''}
  </div></div>`;
}

const btn = (action, label, { variant = '', key = '', payload = '', primary = false } = {}) =>
  `<button class="btn ${variant}" data-action="${action}"${primary ? ' data-primary="true"' : ''}${payload ? ` data-payload="${escapeHtml(payload)}"` : ''}>
    <span>${label}</span>${key ? `<span class="btn-key">${key}</span>` : ''}
  </button>`;

export class Screens {
  constructor(root, onAction, viewport) {
    this.viewport = viewport;
    this.root = root;
    this.onAction = onAction;
    this.name = null;
    this.data = null;
    this.focusIndex = 0;
    this.buttons = [];

    this.root.addEventListener('focusin', (event) => {
      const i = this.buttons.indexOf(event.target);
      if (i >= 0 && this.focusIndex !== i) {
        this.focusIndex = i;
        this._applyFocus();
      }
    });

    this.root.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const { action, payload } = el.dataset;
      this.onAction(action, payload ? { payload, index: el.dataset.index } : { index: el.dataset.index });
    });

    this.root.addEventListener('input', (e) => {
      const el = e.target.closest('[data-setting]');
      if (!el) return;
      this.onAction('setting', { key: el.dataset.setting, value: Number(el.value) / 100 });
    });
  }

  get isActive() { return this.name !== null; }

  hide() {
    this.name = null;
    this.data = null;
    this.buttons = [];
    this.root.classList.remove('is-active');
    this.root.innerHTML = '';
  }

  show(name, data = {}) {
    const html = this._build(name, data);
    if (html === null) { this.hide(); return; }
    const previous = this.name === name ? this.buttons[this.focusIndex]?.dataset : null;
    this.name = name;
    this.data = data;
    this.root.innerHTML = html;
    if (this.viewport.touch && (name === 'title' || name === 'pause')) {
      const guide = document.createElement('div');
      guide.className = 'rotate-guide';
      guide.innerHTML = '<p data-rotate-note></p><button type="button" data-rotate><span></span></button>';
      guide.querySelector('button').addEventListener('click', () => this.viewport.toggle());
      this.root.querySelector('.panel-band').after(guide);
      this.viewport.labels();
    }
    this.root.classList.add('is-active');
    this.buttons = [...this.root.querySelectorAll('.btn, .card, input[type=range]')].filter((b) => !b.disabled && !b.classList.contains('is-locked'));
    this.focusIndex = Math.max(0, this.buttons.findIndex((b) => b.dataset.primary === 'true'));
    if (previous?.action) {
      const index = this.buttons.findIndex((b) => b.dataset.action === previous.action && b.dataset.payload === previous.payload);
      if (index >= 0) this.focusIndex = index;
    }
    this._applyFocus();
  }

  // ---- keyboard navigation -------------------------------------------------

  moveFocus(delta) {
    if (!this.buttons.length) return;
    this.focusIndex = (this.focusIndex + delta + this.buttons.length) % this.buttons.length;
    this._applyFocus();
  }

  activate() {
    const el = this.buttons[this.focusIndex];
    if (el?.type === 'range') this.moveFocus(1);
    else el?.click();
  }

  adjust(delta) {
    const el = this.buttons[this.focusIndex];
    if (el?.type !== 'range') return;
    el.valueAsNumber += delta;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  _applyFocus() {
    this.buttons[this.focusIndex]?.focus({ preventScroll: true });
    this.buttons[this.focusIndex]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    this.buttons.forEach((b, i) => b.classList.toggle('is-focus', i === this.focusIndex));
  }

  // ---- builders ------------------------------------------------------------

  _build(name, data) {
    switch (name) {
      case 'title': return this._title(data);
      case 'levels': return this._levels(data);
      case 'howto': return this._howto(data);
      case 'credits': return this._credits(data);
      case 'settings': return this._settings(data);
      case 'confirmClear': return panel({
        body: '<h2 class="panel-title">' + t('clear.confirm') + '</h2><p class="panel-lede">' + t('settings.clearNote') + '</p>',
        foot: btn('back', t('clear.cancel'), { primary: true }) + btn('erase', t('settings.clear')),
      });
      case 'keys': return this._keys(data);
      case 'intro': return this._intro(data);
      case 'pause': return this._pause(data);
      case 'levelclear': return this._levelClear(data);
      case 'gameover': return this._gameOver(data);
      case 'victory': return this._victory(data);
      default: return null;
    }
  }

  _title({ hasSave, totalScore, completed, temporary }) {
    return panel({
      wide: true,
      body: `
        <div class="title-layout">
          <div class="title-hero">
            <p class="eyebrow">${t('title.eyebrow')}</p>
            <h1>Compo<em>sition</em></h1>
            <p class="panel-lede">${t('title.lede')}</p>
            ${temporary ? '<p role="status">' + t('storage.off') + '</p>' : ''}
            <div class="title-meta">
              <span class="chip red">${t('title.chip.levels')}</span>
              <span class="chip blue">${t('title.chip.moves')}</span>
              <span class="chip yellow">${t('title.chip.input')}</span>
              ${hasSave ? `<span class="chip">${t('title.chip.best', { n: totalScore.toLocaleString(document.documentElement.lang) })}</span>` : ''}
            </div>
            <div class="menu">
              ${btn('play', completed ? t('title.again') : hasSave ? t('title.continue') : t('title.play'), { variant: 'btn-primary', key: 'Enter', primary: true })}
              ${btn('levels', t('title.levels'), { key: '' })}
              ${btn('howto', t('title.howto'))}
              ${btn('settings', t('title.settings'))}
              ${btn('credits', t('title.credits'))}
            </div>
          </div>
          <div>
            <div class="painting">
              <img src="${TITLE_PAINTING}" alt="Piet Mondrian, Composition No. IV (1914)">
            </div>
            <p class="eyebrow" style="margin-top:12px">${t('title.caption')}</p>
          </div>
        </div>`,
    });
  }

  _levels({ levels }) {
    const cards = levels.map((l, i) => {
      const locked = !l.unlocked;
      const band = COMPOSITIONS[i % COMPOSITIONS.length];
      return `<button class="card${locked ? ' is-locked' : ''}" data-action="${locked ? 'locked' : 'select'}" data-index="${l.id}" ${locked ? 'disabled' : ''}>
        <div class="card-thumb" style="background:${band}"></div>
        <div class="card-body">
          <p class="card-num">${t('hud.level')} ${l.numeral}</p>
          <p class="card-name">${escapeHtml(l.name)}</p>
          <div class="card-stat"><span>${t('levels.stat.score')}</span><span>${l.best ? l.best.score.toLocaleString(document.documentElement.lang) : '—'}</span></div>
          <div class="card-stat"><span>${t('levels.stat.time')}</span><span>${l.bestTime ?? '—'}</span></div>
          <div class="card-stat"><span>${t('levels.stat.coins')}</span><span>${l.best ? `${l.best.coins}/${l.coinTotal}` : `0/${l.coinTotal}`}</span></div>
          <div class="card-stat"><span>${t('levels.stat.target')}</span><span>${l.targetTime}s</span></div>
          ${medalPips(l.medal)}
          <span class="card-badge ${l.cleared ? 'done' : locked ? 'locked' : ''}">${l.cleared ? t('levels.badge.cleared') : locked ? t('levels.badge.locked') : t('levels.badge.play')}</span>
        </div>
      </button>`;
    }).join('');

    return panel({
      wide: true,
      band: COMPOSITIONS[1],
      body: `
        <p class="eyebrow">${t('levels.eyebrow')}</p>
        <h2 class="panel-title">${t('levels.title')}</h2>
        <p class="panel-lede">${t('levels.lede')}</p>
        <div class="cards">${cards}</div>`,
      foot: `${btn('back', t('levels.back'))} ${btn('howto', t('title.howto'))}`,
    });
  }

  _keys({ bindings }) {
    const rows = CUSTOM_ACTIONS.map((action) =>
      btn('bind', t('key.' + action), { payload: action, key: bindings[action][0].replace(/^Key|^Digit/, '') }));
    return panel({
      body: '<h2 class="panel-title">' + t('keys.title') + '</h2><p role="status" class="panel-lede">' +
        t('keys.prompt') + '</p><div class="menu">' + rows.join('') + '</div>',
      foot: btn('resetKeys', t('keys.reset')) + btn('back', t('settings.back')),
    });
  }

  _howto({ bindings }) {
    const key = (name) => bindings[name][0].replace(/^Key|^Digit/, '');
    const rows = [
      [[key('left'), key('right')], t('howto.move')],
      [[key('jump')], t('howto.jump')],
      [[key('jump')], t('howto.doubleJump')],
      [[key('dash')], t('howto.dash')],
      [[key('jump')], t('howto.wall')],
      [[key('grapple')], t('howto.grapple')],
      [['Esc'], t('howto.meta')],
    ];
    return panel({
      body: `
        <p class="eyebrow">${t('howto.eyebrow')}</p>
        <h2 class="panel-title">${t('howto.title')}</h2>
        <div class="controls">
          ${rows.map(([keys, desc]) => `
            <div class="keys">${keys.map((k) => `<kbd>${k}</kbd>`).join('')}</div>
            <div class="desc">${escapeHtml(desc)}</div>`).join('')}
        </div>
        <div class="rule"></div>
        <p class="panel-lede">${t('howto.touch')}</p>
        <p class="panel-lede">${t('howto.pad')}</p>
        <p class="panel-lede">${t('howto.rules')}</p>`,
      foot: `${btn('back', t('credits.back'))}`,
    });
  }

  _credits({ missing = [] } = {}) {
    return panel({
      band: COMPOSITIONS[2],
      body: `
        <p class="eyebrow">${t('credits.eyebrow')} · v${document.querySelector('meta[name=version]').content}</p>
        <h2 class="panel-title">${t('credits.title')}</h2>
        <p class="panel-lede">${t('credits.lede')}</p>
        <div class="mt">
          ${CREDITS.map(([who, key, license]) => `
            <div class="credit-line">
              <span class="who">${escapeHtml(who)}</span>
              <span class="what">${escapeHtml(t('credits.what.' + key))}</span>
              <span class="lic">${escapeHtml(license === 'PD' ? t('credits.pd') : license)}</span>
            </div>`).join('')}
        </div>
        ${missing.length ? `<div class="rule thin"></div>
          <p class="panel-lede">${t('credits.missing', {
            n: missing.length, list: missing.slice(0, 6).map(escapeHtml).join(', '),
          })}</p>` : ''}`,
      foot: `${btn('back', t('credits.back'))}`,
    });
  }

  _settings({ music, sfx, muted, reducedMotion = false, localeSetting = 'auto', localeResolved = 'en', showClear = true }) {
    const pct = (v) => Math.round(v * 100);
    const langLabel = LOCALES.find((l) => l.code === localeSetting)?.label ?? 'Auto';
    return panel({
      body: `
        <p class="eyebrow">${t('settings.eyebrow')}</p>
        <h2 class="panel-title">${t('settings.title')}</h2>
        <div class="setting">
          <label for="set-music">${t('settings.music')}</label>
          <input id="set-music" type="range" min="0" max="100" value="${pct(music)}" data-setting="music">
          <output>${pct(music)}%</output>
        </div>
        <div class="setting">
          <label for="set-sfx">${t('settings.sfx')}</label>
          <input id="set-sfx" type="range" min="0" max="100" value="${pct(sfx)}" data-setting="sfx">
          <output>${pct(sfx)}%</output>
        </div>
        <div class="setting">
          <label>${t('settings.muted')}</label>
          <span class="eyebrow">${muted ? t('settings.muted.on') : t('settings.muted.off')}</span>
          <output>${t(muted ? 'settings.on' : 'settings.off')}</output>
        </div>
        <div class="setting">
          <label>${t('settings.motion')}</label>
          <span class="eyebrow">${reducedMotion ? t('settings.motion.reduced') : t('settings.motion.full')}</span>
          <output>${reducedMotion ? t('settings.motion.value.reduced') : t('settings.motion.value.full')}</output>
        </div>
        <div class="setting">
          <label>${t('settings.language')}</label>
          <span class="eyebrow">${localeSetting === 'auto'
            ? t('settings.language.auto', { name: localeName(localeResolved) })
            : localeName(localeResolved)}</span>
          <output>${localeSetting === 'auto' ? t('settings.auto') : langLabel}</output>
        </div>
        <div class="menu">
          ${btn('keys', t('keys.title'))}
          ${btn('export', t('save.export'))}
          ${btn('import', t('save.import'))}
        </div>
        <p class="panel-lede" role="status" data-save-status></p>
        ${showClear ? `<div class="rule"></div>
        <p class="panel-lede">${t('settings.clearNote')}</p>
        ${btn('clearProgress', t('settings.clear'))}` : ''}`,
      foot: `${btn('toggleMute', muted ? t('settings.unmute') : t('settings.mute'))}
        ${btn('toggleMotion', reducedMotion ? t('settings.fullMotion') : t('settings.reduceMotion'))}
        ${btn('cycleLanguage', `${t('settings.language')}: ${localeSetting === 'auto' ? t('settings.auto') : langLabel}`)}
        ${btn('back', t('settings.back'))}`,
    });
  }

  _intro({ numeral, name, subtitle, coins, band = 0 }) {
    return panel({
      band: COMPOSITIONS[band % COMPOSITIONS.length],
      body: `
        <p class="eyebrow">${t('intro.level', { n: escapeHtml(numeral) })}</p>
        <h2 class="panel-title">${escapeHtml(name)}</h2>
        <p class="panel-lede">${escapeHtml(subtitle ?? '')}</p>
        <div class="rule"></div>
        <div class="row-between">
          <span class="eyebrow">${t('intro.coins', { n: coins })}</span>
          <span class="eyebrow">${t('intro.enter')}</span>
        </div>`,
      foot: `${btn('start', t('intro.start'), { variant: 'btn-primary', primary: true })}`,
    });
  }

  _pause({ numeral, name, time, score, coins, coinTotal }) {
    return panel({
      body: `
        <p class="eyebrow">${t('pause.eyebrow')}</p>
        <h2 class="panel-title">${t('pause.title', { n: escapeHtml(numeral), name: escapeHtml(name) })}</h2>
        <div class="kv mt">
          <div>${t('pause.time')}</div><div>${time}</div>
          <div>${t('pause.score')}</div><div>${score.toLocaleString(document.documentElement.lang)}</div>
          <div>${t('pause.coins')}</div><div>${coins}/${coinTotal}</div>
        </div>`,
      foot: `${btn('resume', t('pause.resume'), { variant: 'btn-primary', primary: true })}
        ${btn('restart', t('pause.restart'))}
        ${btn('settings', t('pause.settings'))}
        ${btn('levels', t('pause.levels'))}
        ${btn('title', t('pause.title2'))}`,
    });
  }

  _levelClear({ numeral, name, rows, total, isLast, improved, medal }) {
    return panel({
      band: COMPOSITIONS[0],
      body: `
        <p class="eyebrow">${improved
          ? t('clear.eyebrow.best', { n: escapeHtml(numeral) })
          : t('clear.eyebrow', { n: escapeHtml(numeral) })}</p>
        ${medal ? medalPips(medal) : ''}
        <h2 class="panel-title">${t('clear.title', { name: escapeHtml(name) })}</h2>
        <div class="kv mt">
          ${rows.map(([k, v]) => `<div>${escapeHtml(k)}</div><div>${escapeHtml(v)}</div>`).join('')}
          <div class="kv-total">${t('clear.total')}</div><div class="kv-total">${total.toLocaleString(document.documentElement.lang)}</div>
        </div>`,
      foot: `${isLast ? btn('finish', t('clear.finish'), { variant: 'btn-primary', primary: true }) : btn('next', t('clear.next'), { variant: 'btn-primary', primary: true })}
        ${btn('replay', t('clear.replay'))}
        ${btn('levels', t('clear.levels'))}`,
    });
  }

  _gameOver({ numeral, name, score, coins, coinTotal }) {
    return panel({
      band: 'linear-gradient(var(--black),var(--black)) 0 100%/100% var(--line) no-repeat,linear-gradient(var(--red),var(--red)) 0 0/100% 100% no-repeat',
      body: `
        <p class="eyebrow">${t('gameover.eyebrow')}</p>
        <h2 class="panel-title">${t('gameover.title', { n: escapeHtml(numeral) })}</h2>
        <p class="panel-lede">${t('gameover.lede')}</p>
        <div class="kv mt">
          <div>${t('pause.score')}</div><div>${score.toLocaleString(document.documentElement.lang)}</div>
          <div>${t('pause.coins')}</div><div>${coins}/${coinTotal}</div>
        </div>`,
      foot: `${btn('restart', t('gameover.retry'), { variant: 'btn-primary', primary: true })}
        ${btn('levels', t('gameover.levels'))}
        ${btn('title', t('gameover.title2'))}`,
    });
  }

  _victory({ rows, total, coinTotal, coins, deaths }) {
    return panel({
      wide: true,
      band: COMPOSITIONS[1],
      body: `
        <div class="title-layout">
          <div>
            <p class="eyebrow">${t('victory.eyebrow')}</p>
            <h2 class="panel-title">${t('victory.title')}</h2>
            <p class="panel-lede">${t('victory.lede')}</p>
            <div class="kv mt">
              ${rows.map(([k, v]) => `<div>${escapeHtml(k)}</div><div>${escapeHtml(v)}</div>`).join('')}
              <div class="kv-total">${t('victory.total')}</div><div class="kv-total">${total.toLocaleString(document.documentElement.lang)}</div>
            </div>
          </div>
          <div>
            <div class="painting">
              <img src="${TITLE_PAINTING}" alt="Piet Mondrian, Composition No. IV (1914)">
            </div>
            <p class="eyebrow" style="margin-top:12px">${t('victory.stats', { coins, total: coinTotal, deaths })}</p>
          </div>
        </div>`,
      foot: `${btn('levels', t('victory.levels'))} ${btn('title', t('victory.title2'))}`,
    });
  }
}
