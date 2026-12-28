import { line, arc } from './coins.js';

// ===========================================================================
// I — PRIMARY FORMS
// Teaches: running, jumping, the double jump, stomping, springs, one-ways,
// moving platforms, spikes, lava, checkpoints.
// ===========================================================================
export const LEVEL_1 = {
  id: 'level-1',
  numeral: 'I',
  name: 'PRIMARY FORMS',
  subtitle: 'white ground, three colours, one line at a time',
  theme: 'level1',
  seed: 1101,
  targetTime: 105,
  bounds: { w: 90, h: 22 },

  spawn: [2, 2],
  goal: [87, 2],
  checkpoints: [[40, 4], [68, 2]],

  solids: [
    [0, 0, 14, 2, 'white'],    // A — opening ground
    [18, 0, 10, 2, 'white'],   // B
    [32, 0, 14, 2, 'white'],   // C
    [38, 2, 8, 2, 'yellow'],   // C — raised slab, the level's colour accent
    [53, 0, 10, 2, 'white'],   // D
    [57, 4, 6, 2, 'white'],    // D — upper storey
    [67, 0, 10, 2, 'white'],   // E
    [77, 0, 13, 2, 'white'],   // F — finale ground
    [12, 2, 2, 3, 'red'],      // red step at the lip of the first pit
    [21, 5, 4, 1, 'red'],      // ledge above B
    [83, 2, 2, 3, 'blue'],     // blue step guarding the goal
  ],

  oneWays: [
    [55, 3, 3],   // up to D's upper storey
    [64, 3, 4],   // bridge over the third pit
    [70, 3, 3],   // stepping stones on E
  ],

  movers: [
    { x: 47, y: 4, w: 3, axis: 'x', range: 4 },        // crosses the lava between C and D
    { x: 60, y: 8, w: 3, axis: 'y', range: 4, phase: 0.5 },
  ],

  crumbles: [
    [15, 4, 2],   // risky shortcut over the first pit
  ],

  rhythms: [
    [28, 3, 4, 0],   // steps to the music, over the empty pit at x28-31
  ],

  toneBars: [
    [78, 2, 5],      // a run of pads on the final ground — they play in key
  ],

  springs: [
    [19, 2],      // launches you to the red ledge and the coin arc above B
  ],

  spikes: [
    [33, 2, 3],
    [72, 2, 2],
  ],

  lava: [
    [14, 0, 4, 1],
    [46, 0, 7, 1],
    [63, 0, 4, 1],
  ],

  coins: [
    ...arc(4, 3, 5, 2),
    ...line(19, 3, 2),
    ...arc(22, 7, 3, 1),
    ...arc(39, 6, 5, 2),
    ...line(48, 7, 3),
    ...arc(53, 4, 4, 2),
    ...line(60, 10, 3, 0, 1),
    ...arc(68, 4, 4, 2),
    ...line(78, 3, 4),
    ...arc(84, 7, 4, 2),
  ],

  enemies: [
    { type: 'walker', x: 10, y: 2, dir: -1 },
    { type: 'walker', x: 25, y: 2, dir: 1 },
    { type: 'flyer',  x: 42, y: 9 },
    { type: 'walker', x: 58, y: 2, dir: 1 },
    { type: 'walker', x: 69, y: 2, dir: -1 },
    { type: 'spiker', x: 80, y: 2, dir: 1 },
  ],

  triggers: [
    { x: 1,  text: 'RUN, THEN JUMP TWICE' },
    { x: 18, text: 'HOLD JUMP TO GO HIGHER — TAP AGAIN IN MID-AIR' },
    { x: 26, text: 'THAT SLAB BLINKS ON THE BEAT — TIME IT, OR JUMP THE PIT' },
    { x: 33, text: 'STOMP FROM ABOVE — SPIKES AND LAVA HURT' },
    { x: 46, text: 'RIDE THE PLATFORM' },
    { x: 76, text: 'THE YELLOW PADS PLAY A NOTE — THE BEAT IS THE LEVEL' },
    { x: 67, text: 'CHECKPOINT — YOU RESPAWN HERE' },
    { x: 80, text: 'REACH THE COMPOSITION' },
  ],

  paintings: [
    { key: 'yellowBlueRed', x: 30, y: 17, w: 6.4, h: 6.8 },
  ],
};
