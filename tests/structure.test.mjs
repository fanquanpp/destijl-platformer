import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LEVELS } from '../src/game/levels.js';
import { LEVEL_ORDER, SIM } from '../src/config.js';
import { bindingsFor, sanitizeKeys } from '../src/core/bindings.js';
import { formatTime } from '../src/game/hud.js';

test('stable level IDs and level-specific abilities', () => {
  assert.deepEqual(LEVELS.map((l) => l.id), LEVEL_ORDER);
  assert.deepEqual(LEVELS.map((l) => !!l.grapple), [false, false, true]);
  assert.ok(SIM.fixedStep * SIM.maxStepsPerFrame >= SIM.maxFrameTime);
  assert.equal(formatTime(65.25), '1:05.25');
});

test('remapping protects other actions and escape routes', () => {
  const keys = sanitizeKeys({ jump: 'KeyD', mute: 'Escape', left: 'KeyV', dash: 'KeyV' });
  assert.deepEqual(keys, { left: 'KeyV' });
  assert.ok(bindingsFor(keys).left.includes('ArrowLeft'));
});

test('version, local README links and asset references', () => {
  const read = (name) => readFileSync(name, 'utf8');
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.name, 'destijl-platformer');
  assert.ok(read('index.html').includes(`name="version" content="${pkg.version}"`));
  for (const file of ['README.md', 'README.en.md']) {
    for (const [, path] of read(file).matchAll(/\]\(([^)]+)\)/g)) {
      if (!path.startsWith('https://')) assert.ok(existsSync(path), path);
    }
  }
  for (const [, path] of read('src/core/assets.js').matchAll(/'(assets\/[^']+)'/g)) {
    assert.ok(existsSync(path), path);
  }
});
