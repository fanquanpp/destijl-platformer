import test from 'node:test';
import assert from 'node:assert/strict';
import { Save } from '../src/game/save.js';
import { Session } from '../src/game/session.js';
import { LEVEL_ORDER, STORAGE_KEY } from '../src/config.js';

const [first, second] = LEVEL_ORDER;
function storage(data) {
  return {
    raw: JSON.stringify(data),
    getItem(key) { assert.equal(key, 'composition.destijl.save.v1'); return this.raw; },
    setItem(key, value) { assert.equal(key, STORAGE_KEY); this.raw = value; },
  };
}

test('legacy v1 records survive load, a new clear and reload', () => {
  const store = storage({ version: 1, unlocked: [first, second], cleared: { [first]: true },
    best: { [first]: { score: 921, coins: 12, deaths: 1, time: 87 } },
    settings: { locale: 'zh', muted: true, music: 0 } });
  const save = new Save(store);
  save.recordClear(first, { score: 500, coins: 15, deaths: 2, time: 81 });
  const next = new Save(store);
  assert.deepEqual(next.best(first), { score: 921, coins: 15, deaths: 1, time: 81 });
  assert.ok(next.isUnlocked(second));
  next.clearProgress();
  assert.equal(next.settings.locale, 'zh');
  assert.equal(next.settings.music, 0);
  assert.equal(next.totalScore(), 0);
});

test('repair individual fields without discarding valid progress', () => {
  const save = new Save(storage({ version: 1, unlocked: null, best: { bad: {}, [first]: { score: 42 } },
    cleared: null, settings: { music: 7, locale: 'bad' } }));
  assert.ok(save.isUnlocked(first) && save.isUnlocked(second));
  assert.equal(save.totalScore(), 42);
  assert.ok(save.settings.music <= 1);
  assert.equal(save.settings.locale, 'auto');
});

test('storage failures and newer save versions do not break play or overwrite newer data', () => {
  const future = storage({ version: 2 });
  new Save(future).recordClear(first);
  assert.equal(JSON.parse(future.raw).version, 2);
  const save = new Save({ getItem() { throw Error('blocked'); } });
  save.recordClear(first);
  assert.ok(save.isUnlocked(second));
});

test('replay and next level reset score and attempt stats', () => {
  const run = new Session();
  run.addScore(123);
  run.onDeath();
  run.startLevelStats();
  assert.equal(run.score, 0);
  assert.equal(run.deaths, 0);
  assert.equal(run.checkpointIndex, -1);
});

test('transfer merges independent highs without replacing settings or losing progress', () => {
  const save = new Save(storage(null));
  save.updateSettings({ locale: 'zh', music: 0.2 });
  save.recordClear(first, { score: 750, time: 90, coins: 11, deaths: 1 });
  const other = new Save(storage(null));
  other.recordClear(first, { score: 710, time: 61, coins: 15, deaths: 2 });
  other.recordClear(second, { score: 513, time: 66 });
  save.importProgress(other.exportProgress());
  assert.deepEqual(save.best(first), { score: 750, time: 61, coins: 15, deaths: 1 });
  assert.equal(save.totalScore(), 1263);
  assert.equal(save.settings.locale, 'zh');
  assert.equal(save.settings.music, 0.2);
  assert.equal(save.nextLevel(), LEVEL_ORDER[2]);
  assert.throws(() => save.importProgress('{}'));
  assert.equal(save.totalScore(), 1263);
});
