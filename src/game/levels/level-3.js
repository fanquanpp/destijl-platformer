import { line, arc } from './coins.js';

// ===========================================================================
// III — BROADWAY BOOGIE WOOGIE
// The finale: a lava sea, everything at once, a gallery of canvases overhead.
// ===========================================================================
export const LEVEL_3 = {
  id: 'level-3',
  numeral: 'III',
  name: 'BOOGIE WOOGIE',
  subtitle: 'the grid breaks into rhythm',
  theme: 'level3',
  seed: 3303,
  targetTime: 170,
  grapple: true,
  bounds: { w: 124, h: 26 },

  spawn: [2, 4],
  goal: [120, 14],
  checkpoints: [[32, 15], [72, 17], [106, 15]],

  solids: [
    [0, 2, 14, 2, 'white'],     // start ledge
    [16, 4, 12, 1, 'white'],    // approach + chimney floor, one unbroken surface
    [22, 7, 2, 7, 'red'],       // chimney — left wall, held up at y7 so you walk in under it
    [28, 5, 2, 9, 'blue'],      // chimney — right wall, solid to the floor
    [32, 14, 6, 1, 'white'],    // the ledge you wall-jump out onto
    [50, 15, 6, 1, 'white'],
    [72, 16, 8, 1, 'blue'],     // long blue slab
    [96, 15, 6, 1, 'white'],
    [106, 14, 6, 1, 'white'],
    [116, 12, 8, 2, 'white'],   // final ground
  ],

  oneWays: [
    [8, 7, 4],
    [68, 20, 4],
    [100, 20, 4],
  ],

  movers: [
    { x: 40, y: 15, w: 3, axis: 'x', range: 6 },
    { x: 56, y: 19, w: 3, axis: 'y', range: 3, phase: 0.25 },
    { x: 82, y: 16, w: 4, axis: 'x', range: 8, phase: 0.5 },
  ],

  crumbles: [
    [58, 16, 2],
    [62, 17, 2],
    [66, 16, 2],
  ],

  rhythms: [
    // the low route across the grapple gap, for a player who would rather keep
    // time than aim a rope. The two are half a cycle apart, so one is usually up.
    [69, 16, 3, 0],
    [73, 16, 3, 2.5],
  ],

  toneBars: [
    [51, 16, 4],       // on the shelf past the chimney
  ],

  springs: [
    [34, 15],
    [98, 16],
  ],

  spikes: [
    [76, 17, 2],
    [118, 14, 2],
  ],

  lava: [
    [0, 0, 124, 1],   // the whole level floats over a lava sea
  ],

  coins: [
    ...arc(3, 5, 5, 2),
    ...line(8, 8, 4),
    ...arc(17, 6, 3, 1),
    ...line(25, 7, 4, 0, 1),
    ...line(34, 18, 3, 0, 1),
    ...line(41, 17, 4),
    ...arc(51, 18, 3, 1),
    ...line(56, 21, 3, 0, 1),
    ...arc(59, 18, 3, 1),
    ...line(68, 18, 3),
    ...arc(73, 19, 4, 2),
    ...line(83, 18, 4),
    ...arc(97, 18, 4, 2),
    ...line(101, 21, 2, 0, 1),
    ...arc(108, 17, 4, 2),
    ...line(117, 16, 3),
  ],

  enemies: [
    { type: 'walker', x: 5, y: 4, dir: 1 },
    { type: 'flyer',  x: 20, y: 10 },
    { type: 'spiker', x: 74, y: 17, dir: -1 },
    { type: 'flyer',  x: 66, y: 21 },
    { type: 'walker', x: 98, y: 16, dir: 1 },
    { type: 'flyer',  x: 104, y: 19 },
  ],

  triggers: [
    { x: 1,   text: 'BOOGIE WOOGIE — EVERYTHING AT ONCE' },
    { x: 21,  text: 'ALTERNATE WALL JUMPS TO CLIMB' },
    { x: 34,  text: 'THE SPRING THROWS YOU HIGH' },
    { x: 66,  text: 'TIME THE PADS, OR TAKE THE ROPE — BOTH WORK' },
    { x: 106, text: 'ONE LAST RUN' },
  ],

  paintings: [
    { key: 'noIii',  x: 20, y: 19, w: 6.6, h: 8.0 },
    { key: 'noIv',   x: 58, y: 22, w: 6.4, h: 8.4 },
    { key: 'yellowBlueRed', x: 100, y: 20, w: 7.0, h: 7.4 },
  ],
};
