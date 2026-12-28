import { line, arc } from './coins.js';

// ===========================================================================
// II — THE GRID
// Teaches: wall slides and wall jumps, crumbling platforms, flyers and
// spikers, the dash, long gaps.
// ===========================================================================
export const LEVEL_2 = {
  id: 'level-2',
  numeral: 'II',
  name: 'THE GRID',
  subtitle: 'vertical lines, and the space between them',
  theme: 'level2',
  seed: 2202,
  targetTime: 140,
  bounds: { w: 104, h: 28 },

  spawn: [2, 2],
  goal: [101, 2],
  checkpoints: [[38, 2], [58, 12], [84, 2]],

  solids: [
    [0, 0, 16, 2, 'white'],     // A
    [16, 2, 2, 3, 'red'],       // red stepping block at the pit lip
    [24, 0, 12, 2, 'white'],    // B
    [36, 0, 8, 2, 'white'],     // shaft — floor (walk in at ground level)
    [36, 4, 2, 8, 'blue'],      // shaft — left wall, open below y4 so you can enter
    [42, 4, 2, 8, 'blue'],      // shaft — right wall
    [36, 12, 2, 1, 'yellow'],   // a ledge on the left wall's top; the climb exits
                                // over the right wall, so the shaft stays open
    [58, 10, 10, 2, 'white'],   // C
    [84, 0, 6, 2, 'white'],     // D1
    [94, 0, 10, 2, 'white'],    // D2
  ],

  oneWays: [
    [68, 9, 4],   // descent from C (the middle link is now a rhythm platform)
    [78, 5, 4],
    [92, 6, 3],   // optional stepping stone over the last gap
  ],

  movers: [
    { x: 19, y: 5, w: 3, axis: 'x', range: 3 },
    { x: 82, y: 6, w: 3, axis: 'y', range: 4, phase: 0.35 },
  ],

  crumbles: [
    [46, 12, 2],  // the run across the lava, level with the shaft cap
    [50, 13, 2],
    [54, 12, 2],
  ],

  rhythms: [
    [73, 7, 4, 1.5],   // the middle link of the descent, half a cycle out of phase
    [90, 3, 4, 0],     // a timed crossing of the last lava gap
  ],

  toneBars: [
    [28, 2, 5],        // on B, between the spikes and the spring
  ],

  springs: [
    [34, 2],
  ],

  spikes: [
    [26, 2, 2],
    [99, 2, 2],
  ],

  lava: [
    [18, 0, 6, 1],
    [46, 0, 12, 1],
    [90, 0, 4, 1],
  ],

  coins: [
    ...arc(5, 3, 5, 2),
    ...line(20, 7, 3),
    ...line(27, 4, 2),
    ...line(34, 4, 2, 0, 1),
    ...arc(38, 4, 4, 3),      // up the inside of the shaft
    ...line(38, 8, 4, 0, 1),
    ...arc(47, 14, 3, 1),     // above the crumbling run
    ...line(51, 15, 3),
    ...arc(59, 13, 4, 2),
    ...line(69, 11, 3),
    ...line(79, 7, 3),
    ...arc(85, 4, 4, 2),
    ...line(93, 7, 3),
    ...arc(95, 3, 4, 2),
  ],

  enemies: [
    { type: 'walker', x: 8, y: 2, dir: 1 },
    { type: 'flyer',  x: 30, y: 7 },
    { type: 'walker', x: 60, y: 12, dir: -1 },
    { type: 'flyer',  x: 64, y: 16 },
    { type: 'spiker', x: 87, y: 2, dir: -1 },
    { type: 'walker', x: 98, y: 2, dir: -1 },
    { type: 'flyer',  x: 75, y: 9 },
  ],

  triggers: [
    { x: 1,  text: 'THE GRID — HOLD TOWARD A WALL TO SLIDE' },
    { x: 36, text: 'JUMP OFF A WALL TO CLIMB THE SHAFT' },
    { x: 46, text: 'THESE BLOCKS FALL AWAY — KEEP MOVING' },
    { x: 88, text: 'THAT SLAB BLINKS ON THE BEAT — IT WILL NOT WAIT' },
    { x: 62, text: 'DASH THROUGH THE GAP' },
    { x: 88, text: 'DASH, THEN DOUBLE JUMP' },
  ],

  paintings: [
    { key: 'composition1929', x: 30, y: 19, w: 6.0, h: 6.0 },
    { key: 'roodGeelBlauw',   x: 70, y: 21, w: 5.6, h: 5.9 },
  ],
};
