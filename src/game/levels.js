/**
 * Level data. Pure data — no three.js, no DOM — so `tools/validate-levels.mjs`
 * can import this file in Node and check it.
 *
 * COORDINATES
 *   x grows to the right, y grows up, both in tiles.
 *   Rectangles: [x, y, w, h, color] — (x, y) is the BOTTOM-LEFT corner.
 *   Entities:   [x, y] — feet at (x + 0.5, y); coins are centred at (x + 0.5, y + 0.5).
 *
 * VOCABULARY
 *   solids      solid rectangles; `color` is 'white' | 'red' | 'blue' | 'yellow'
 *   oneWays     [x, y, w] thin platforms you can jump up through and land on
 *   movers      {x, y, w, axis, range, phase?} platforms that travel `range` tiles
 *   crumbles    [x, y, w] slabs that fall away a moment after you stand on them
 *   springs     [x, y] jump pads; `power` is in tiles of height
 *   spikes      [x, y, count] deadly spikes pointing up
 *   lava        [x, y, w, h] deadly rectangle
 *   coins       [x, y] collectible
 *   enemies     {type: 'walker'|'flyer'|'spiker', x, y, dir?}
 *   checkpoints [x, y]
 *   spawn       [x, y]
 *   goal        [x, y]
 *   triggers    {x, text} — fires a HUD message when the player passes this x
 *   paintings   {key, x, y, w, h} — a downloaded Mondrian canvas hung in the backdrop
 */

import { LEVEL_1 } from './levels/level-1.js';
import { LEVEL_2 } from './levels/level-2.js';
import { LEVEL_3 } from './levels/level-3.js';

export const LEVELS = [LEVEL_1, LEVEL_2, LEVEL_3];

const LEVEL_BY_ID = Object.fromEntries(LEVELS.map((l) => [l.id, l]));

export function getLevel(id) {
  return LEVEL_BY_ID[id] ?? LEVELS[0];
}

export function levelIndex(id) {
  return LEVELS.findIndex((l) => l.id === id);
}

/** Normalises a level definition so consumers never have to guard for absent keys. */
export function normalizeLevel(def) {
  return {
    ...def,
    solids: def.solids ?? [],
    oneWays: def.oneWays ?? [],
    movers: def.movers ?? [],
    crumbles: def.crumbles ?? [],
    rhythms: def.rhythms ?? [],
    toneBars: def.toneBars ?? [],
    springs: def.springs ?? [],
    spikes: def.spikes ?? [],
    lava: def.lava ?? [],
    coins: def.coins ?? [],
    enemies: def.enemies ?? [],
    checkpoints: def.checkpoints ?? [],
    triggers: def.triggers ?? [],
    paintings: def.paintings ?? [],
  };
}

export { line, arc } from './levels/coins.js';
