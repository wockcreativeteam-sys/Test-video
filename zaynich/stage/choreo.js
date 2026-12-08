// The two performers' choreography, keyed to the film's own beat times (seconds of film time;
// see zaynich/src/director.js TM). Each key gives the pose reached at that time; the move into it
// starts at the previous key (an empty key {} = hold until then). B mirrors A where the brief says so.
//
// Coordinates: hands [rx, up, fwd] in metres from the centre of the chest, in the performer's own
// frame (rx > 0 = the performer's right). yaw: 0 faces the audience, ±180 faces the LED.
// root: [x, z] stage offset from the performer's mark (z > 0 = downstage, towards the audience).
import { Track } from '../src/anim.js';
import { NEUTRAL } from './performer.js';

const FA = 114; // A turned to face the centre of the LED
const FAL = 150; // A facing the LED (three-quarter back to the audience)

// ---------- named positions (right hand; mirror for the left) ----------
const R = {
  relax: [0.21, -0.56, 0.03],
  chest: [0.12, -0.1, 0.26],
  push: [0.15, 0.0, 0.58],
  waist: [0.2, -0.36, -0.02],
  ribs: [0.2, -0.28, -0.04],
  down: [0.17, -0.62, 0.32],
  overhead: [0.22, 0.56, 0.12],
  diagUp: [0.45, 0.42, 0.16],
  side: [0.62, 0.04, 0.06],
};
const ml = (v) => [-v[0], v[1], v[2]]; // the same position for the left hand
const both = (k, extra = {}) => ({ hR: R[k], hL: ml(R[k]), ...extra });
const FWD = [0, 0, 1], DOWN = [0, -1, 0], UPV = [0, 1, 0];

function mirror(d) {
  const o = {};
  for (const [k, v] of Object.entries(d)) {
    if (k === 'hR') o.hL = ml(v);
    else if (k === 'hL') o.hR = ml(v);
    else if (k === 'palmR') o.palmL = ml(v);
    else if (k === 'palmL') o.palmR = ml(v);
    else if (k === 'fistR') o.fistL = v;
    else if (k === 'fistL') o.fistR = v;
    else if (k === 'liftR') o.liftL = v;
    else if (k === 'liftL') o.liftR = v;
    else if (k === 'fR') o.fL = [-v[0], v[1]];
    else if (k === 'fL') o.fR = [-v[0], v[1]];
    else if (k === 'yaw' || k === 'twist' || k === 'side') o[k] = -v;
    else if (k === 'head') o.head = [v[0], -v[1]];
    else if (k === 'root') o.root = [-v[0], v[1]];
    else o[k] = v;
  }
  return o;
}

// ======================================================================= PERFORMER A (audience left)
const A = [
  [0, {}],
  // ---- opening: the world comes alive
  [1.6, {}],
  [3.2, { yaw: FA * 0.85, hR: R.chest, palmR: FWD, head: [-4, 0] }, 'io'],
  [4.4, {}],
  [7.8, { hR: R.push }, 'sio'], // slow push as the corridor lights towards us
  [9.6, {}],
  [9.85, { liftR: 0.12, root: [0.12, -0.05] }, 'out'],
  [10.1, { liftR: 0, root: [0.26, -0.11] }, 'in2'], // short step forward
  [10.4, {}],
  [10.85, { fistR: 1, hR: [0.16, -0.16, 0.1] }, 'out'], // close the fist, pull it back
  // ---- green: compress, launch, stamp on the landing
  [11.5, {}],
  [12.3, { crouch: 0.42, lean: 18, ...both('waist'), fistR: 1, fistL: 1, yaw: FA }, 'io'],
  [16.2, { crouch: 0.6, lean: 27 }, 'sio'], // building through the charge
  [16.32, { liftR: 0.1 }, 'out'],
  [16.55, { ...both('push'), crouch: 0.18, lean: 12, liftR: 0, root: [0.47, -0.2] }, 'out5'], // thrust
  [16.9, { ...both('waist') }, 'out'],
  [17.06, { liftR: 0.2 }, 'out'],
  [17.22, { liftR: 0, crouch: 0.58, lean: 22, ...both('down'), fistR: 0, fistL: 0, palmR: DOWN, palmL: DOWN }, 'in2'], // stamp + push down
  // ---- yellow: A turns to B and helps redirect
  [18.1, {}],
  [18.7, { crouch: 0.05, lean: 0, twist: 25, hR: [0.15, -0.3, 0.15], hL: ml([0.15, -0.3, 0.15]), palmR: FWD, palmL: FWD, head: [0, 20] }, 'io'],
  [19.4, { hR: [0.56, 0.0, 0.32] }, 'out'],
  [20.1, {}],
  [20.95, { hR: [-0.3, -0.04, 0.42], twist: -8 }, 'io'], // sweep across the body
  [21.5, { ...both('ribs'), fistR: 0.6, fistL: 0.6, twist: 0, head: [0, 0] }, 'out'],
  [21.8, { liftL: 0.1, root: [0.38, -0.14] }, 'out'],
  [22.05, { liftL: 0, root: [0.3, -0.1] }, 'in2'], // small step back
  // ---- rod: face the audience, stretch to the left, recoil with B
  [23.2, {}],
  [24.4, { yaw: 0, root: [0, 0], fistR: 0, fistL: 0, ...both('relax'), palmR: [-1, 0, 0], palmL: [1, 0, 0] }, 'io'],
  [25.6, {}],
  [26.5, { hR: [0.45, 0.05, 0.25], hL: [0.22, 0.05, 0.32], palmR: FWD, palmL: FWD, twist: 15 }, 'io'],
  [26.9, {}],
  [28.4, { hR: [0.68, 0.06, 0.08], hL: [-0.02, 0.04, 0.4], twist: 20 }, 'sio'], // stretch
  [29.8, {}],
  [30.05, { ...both('chest'), fistR: 1, fistL: 1, crouch: 0.28, twist: 0 }, 'out5'], // recoil
  [30.5, { crouch: 0.06 }, 'out'],
  // ---- round: lower towards the floor, push down on the landing
  [30.9, {}],
  [31.6, { crouch: 0.45, lean: 24, ...both('down'), fistR: 0, fistL: 0, palmR: DOWN, palmL: DOWN }, 'io'],
  [31.8, { crouch: 0.62, hR: [0.17, -0.72, 0.36], hL: ml([0.17, -0.72, 0.36]) }, 'out5'],
  [32.4, {}],
  [33.35, { crouch: 0, lean: 0, ...both('chest'), palmR: FWD, palmL: FWD }, 'io'],
  // ---- all four: energetic sequence (facing the LED)
  [34.0, { yaw: FA }, 'io'],
  [34.6, { ...both('push') }, 'out'],
  [35.1, {}],
  [35.7, { hR: [-0.1, 0.0, 0.46], hL: [-0.52, 0.0, 0.26], twist: -22 }, 'io'], // sweep left
  [36.3, {}],
  [36.8, { ...both('chest'), fistR: 1, fistL: 1, twist: 0, lean: -5 }, 'out'], // pull
  [37.4, {}],
  [38.0, { ...both('push'), fistR: 0, fistL: 0, lean: 10 }, 'out5'], // push again
  [38.7, {}],
  [38.95, { liftR: 0.2 }, 'out'],
  [39.15, { liftR: 0, crouch: 0.2 }, 'in2'], // stamp
  [39.6, {}],
  [40.0, { crouch: 0.5, lean: 15, ...both('down'), palmR: DOWN, palmL: DOWN }, 'out5'], // drive down
  [41.2, {}],
  [42.0, { crouch: 0, lean: 0, ...both('relax'), palmR: [-1, 0, 0], palmL: [1, 0, 0] }, 'io'],
  [43.0, {}],
  [44.15, { yaw: FAL, hR: [0.36, -0.34, 0.14], hL: ml([0.36, -0.34, 0.14]), palmR: FWD, palmL: FWD }, 'io'], // face the LED, arms out
  [44.2, {}], // FREEZE
  // ---- the white-violet beam (right hand)
  [45.4, {}],
  [46.0, { hR: [0.26, 0.34, 0.22], palmR: FWD, head: [-8, 0] }, 'io'],
  [46.8, { hR: [-0.04, 0.3, 0.56] }, 'io'], // diagonal to the centre
  [50.4, { hR: [0.06, -0.1, 0.42], head: [0, 0] }, 'sio'], // follow the beam down
  // ---- the beams converge: the Z
  [50.6, {}],
  [51.3, { hR: [0.02, 0.06, 0.6], hL: [-0.3, 0.06, 0.55], palmR: FWD, palmL: FWD }, 'io'],
  [52.7, { hR: [0.15, 0.0, 0.5], hL: [-0.15, 0.0, 0.5], palmR: [-1, 0, 0.3], palmL: [1, 0, 0.3] }, 'sio'], // 30 cm apart
  [53.6, { ...both('chest'), palmR: [-1, 0, 0], palmL: [1, 0, 0] }, 'io'],
  [53.9, {}],
  [54.15, { hR: [0.64, 0.14, 0.06], hL: ml([0.64, 0.14, 0.06]), palmR: FWD, palmL: FWD }, 'out5'], // open sharply
  // ---- the Z advances: losing control
  [59.3, {}],
  [60.3, { ...both('chest') }, 'io'],
  [60.7, { liftL: 0.1, root: [-0.05, 0.12] }, 'out'],
  [61.0, { liftL: 0, root: [-0.1, 0.25] }, 'in2'],
  [61.7, { ...both('push'), palmR: FWD, palmL: FWD }, 'io'],
  [62.3, { lean: -12 }, 'io'],
  [62.8, { liftR: 0.1, root: [-0.12, 0.35] }, 'out'],
  [63.05, { liftR: 0, root: [-0.15, 0.45] }, 'in2'],
  [64.4, { ...both('relax'), lean: -4, palmR: [-1, 0, 0], palmL: [1, 0, 0] }, 'io'],
  // ===== the fortress (64.5 - 88.9) =====
  [64.6, {}],
  [65.6, { fR: [0.28, 0.02], fL: [-0.28, 0.02], crouch: 0.55, lean: 26, hR: [0.08, -0.62, 0.3], hL: [-0.08, -0.62, 0.3], palmR: DOWN, palmL: DOWN, yaw: FA }, 'io'],
  [66.1, { crouch: 0.72, hR: [0.1, -0.74, 0.36], hL: [-0.1, -0.74, 0.36] }, 'out5'], // green slams: SLAM
  [66.6, {}],
  [69.4, { crouch: 0.05, lean: 4, hR: [0.2, 0.08, 0.34], hL: [-0.2, 0.08, 0.34], palmR: FWD, palmL: FWD }, 'sio'], // LIFT the wall
  [69.6, { ...both('push'), lean: 10 }, 'out5'], // PUSH it into place
  [70.2, {}],
  [71.0, { hR: [0.18, 0.2, 0.55], hL: [-0.18, -0.12, 0.55] }, 'io'],
  [72.0, { hR: [0.18, -0.12, 0.55], hL: [-0.18, 0.2, 0.55] }, 'io'],
  [73.0, { hR: [0.18, 0.2, 0.55], hL: [-0.18, -0.12, 0.55] }, 'io'],
  [73.8, { ...both('push') }, 'io'],
  // rod binds: pull the belt tight, twice
  [74.1, {}],
  [74.6, { hR: [-0.15, 0.0, 0.5], hL: [-0.55, 0.0, 0.3], fistR: 1, fistL: 1 }, 'io'],
  [75.2, { ...both('chest'), lean: -10 }, 'out'],
  [75.7, { hR: [-0.15, 0.0, 0.5], hL: [-0.55, 0.0, 0.3], lean: 0 }, 'io'],
  [76.3, { ...both('chest'), lean: -10 }, 'out'],
  [76.9, { ...both('waist'), lean: 0 }, 'io'],
  // dome: the arch
  [77.2, { hR: [0.12, 0.6, 0.1], hL: [-0.12, 0.6, 0.1], fistR: 0, fistL: 0, palmR: [-1, 0, 0], palmL: [1, 0, 0], head: [-20, 0] }, 'io'],
  [78.6, { hR: [0.46, 0.5, 0.1], hL: [-0.46, 0.5, 0.1] }, 'sio'],
  [79.1, {}],
  [80.0, { hR: [0.2, -0.3, 0.15], hL: [-0.2, -0.3, 0.15], head: [0, 0], yaw: FAL, palmR: FWD, palmL: FWD }, 'sio'],
  // contact: hold it
  [80.5, { ...both('push'), crouch: 0.35, lean: 22 }, 'out5'],
  [81.0, {}],
  [81.3, { hL: [-0.12, -0.1, 0.2] }, 'out'], // repair the cracks
  [81.6, { hL: ml(R.push) }, 'out'],
  [81.9, { hR: [0.17, -0.15, 0.55] }, 'io'],
  [82.3, { ...both('push') }, 'out5'],
  [83.0, { hR: [0.15, -0.02, 0.4], hL: [-0.15, -0.02, 0.4], lean: 10 }, 'io'], // elbows give
  [83.25, { liftL: 0.1, root: [-0.2, 0.55] }, 'out'],
  [83.5, { liftL: 0, root: [-0.25, 0.65] }, 'in2'],
  [84.0, { ...both('push'), lean: 24 }, 'out5'],
  // collapse
  [84.9, {}],
  [85.2, { ...both('chest'), fistR: 1, fistL: 1, lean: -6 }, 'out5'], // snap back
  [85.45, { liftR: 0.1, root: [-0.25, 0.75] }, 'out'],
  [85.7, { liftR: 0, root: [-0.25, 0.85] }, 'in2'],
  [86.2, { hR: [0.4, 0.0, 0.4], hL: [-0.4, 0.0, 0.4] }, 'io'], // the rod: pull...
  [86.5, { ...both('chest'), lean: -10 }, 'out'],
  [86.75, { ...both('relax'), fistR: 0, fistL: 0, lean: 0 }, 'in'], // ...release, arms drop
  [87.3, { hR: [0.3, 0.5, 0.1], hL: [-0.3, 0.5, 0.1], palmR: [-1, 0, 0], palmL: [1, 0, 0] }, 'io'], // the dome
  [88.6, { crouch: 0.62, lean: 34, head: [30, 0], ...both('down'), root: [-0.25, 0.85] }, 'sio'], // ...collapses
  // ---- the Z takes over: rise from the defeated position
  [88.9, { crouch: 0.62, lean: 34, head: [30, 0], ...both('down'), palmR: [-1, 0, 0], palmL: [1, 0, 0], root: [-0.25, 0.85] }, 'hold'],
  [89.4, {}],
  [91.0, { crouch: 0, lean: 0, head: [-6, 0], ...both('relax') }, 'sio'],
  [91.35, { liftL: 0.08, root: [-0.27, 0.92] }, 'out'],
  [91.6, { liftL: 0, root: [-0.3, 1.0] }, 'in2'],
  [95.3, {}],
  [95.6, { liftR: 0.08, root: [-0.32, 1.07] }, 'out'],
  [95.85, { liftR: 0, root: [-0.35, 1.15], head: [-12, 0] }, 'in2'], // the last step back, together
  // ---- final Z formation
  [100.0, {}],
  [101.2, { hR: R.diagUp, hL: [-0.18, -0.36, 0.04], palmR: FWD }, 'sio'],
  [101.6, {}],
  [102.4, { hL: [-0.12, -0.1, 0.36], palmL: FWD }, 'sio'],
  [104.0, {}],
  [105.0, { ...both('relax'), palmR: [-1, 0, 0], palmL: [1, 0, 0], head: [0, 0] }, 'io'],
  [105.2, {}],
  [106.4, { yaw: 0 }, 'io'], // face the audience for the wordmark
];

// ======================================================================= PERFORMER B (audience right)
const M = (k) => [k[0], mirror(k[1]), k[2]];
const FB = -FA;
const B = [
  [0, {}],
  // ---- opening: the invitation
  [1.6, {}],
  [3.4, { yaw: FB * 0.85, hL: [-0.15, -0.12, 0.3], palmL: UPV, head: [-4, 0] }, 'io'],
  [4.4, {}],
  [5.6, { palmL: [-0.7, 0.6, 0.3] }, 'sio'], // rotate the wrist outwards
  [6.0, {}],
  [7.8, { hL: [-0.22, 0.0, 0.6], palmL: [0, 0.7, 0.6] }, 'sio'], // invite something to emerge
  [8.2, {}],
  [9.0, { hR: [0.25, -0.08, 0.34], palmR: UPV }, 'sio'],
  [9.8, { hL: [-0.38, -0.08, 0.34], hR: [0.38, -0.08, 0.34] }, 'io'], // hands apart, chest level
  // ---- green: B responds
  [12.4, { head: [0, -15] }, 'io'],
  [14.4, { hL: [0.3, -0.05, 0.36], palmL: FWD, head: [0, 10] }, 'sio'], // left hand across the body
  [15.0, {}],
  [15.7, { hR: [0.14, 0.02, 0.6], palmR: FWD }, 'io'],
  [16.3, {}],
  [16.6, { hR: [0.22, 0.06, 0.04] }, 'out'], // pull back to the shoulder
  [16.95, { liftR: 0.1, root: [0.13, 0] }, 'out'],
  [17.22, { liftR: 0, root: [0.26, 0] }, 'in2'], // small step to the right
  [17.7, { hR: [0.3, -0.2, 0.3], hL: ml([0.3, -0.2, 0.3]), palmL: FWD, head: [0, 0] }, 'io'],
  // ---- yellow: B leads, sharp but loose
  [18.0, {}],
  [18.35, { hR: [0.25, 0.02, 0.3], hL: [-0.2, -0.3, 0.2], root: [0, 0], yaw: FB }, 'io'],
  [18.6, { hR: [0.6, 0.03, 0.2], twist: 16 }, 'out5'],
  [19.0, { hR: [0.05, -0.02, 0.36], twist: 0 }, 'io'],
  [19.4, {}],
  [19.75, { hL: [-0.6, 0.03, 0.2], twist: -16 }, 'out5'],
  [20.1, { hL: [-0.05, -0.02, 0.36], twist: 0 }, 'io'],
  [20.75, {}],
  [20.95, { hR: [0.6, 0.03, 0.2], twist: 16 }, 'out5'],
  [21.15, { hR: [0.05, -0.02, 0.36], twist: 0 }, 'io'],
  [21.35, { hL: [-0.6, 0.03, 0.2], twist: -16 }, 'out5'],
  [21.55, { hL: [-0.05, -0.02, 0.36], twist: 0 }, 'io'],
  [22.2, {}],
  [22.55, { hR: [0.55, 0.32, 0.2], hL: ml([0.55, 0.32, 0.2]), palmR: FWD, palmL: FWD }, 'out'],
  [22.85, { palmR: [1, 0, 0.2], palmL: [-1, 0, 0.2] }, 'out'], // wrists out
  [23.7, { ...both('relax'), palmR: [-1, 0, 0], palmL: [1, 0, 0] }, 'io'], // controlled arc down
  // ---- rod: the mirror of A
  ...A.filter((k) => k[0] >= 24.3 && k[0] <= 30.5).map(M),
  // ---- round: B leads the inflation and the bounce
  [30.4, {}],
  [30.8, { hR: [0.04, -0.3, 0.24], hL: [-0.04, -0.3, 0.24], fistR: 0, fistL: 0, palmR: [-1, 0, 0], palmL: [1, 0, 0], crouch: 0 }, 'io'],
  [31.4, { hR: [0.34, -0.14, 0.36], hL: [-0.34, -0.14, 0.36] }, 'sio'], // the circle opens
  [31.65, { hR: [0.48, 0.02, 0.3], hL: [-0.48, 0.02, 0.3] }, 'out'], // inflates
  [31.85, { crouch: 0.36, hR: [0.46, -0.3, 0.3], hL: [-0.46, -0.3, 0.3] }, 'out'], // drop
  [32.15, { crouch: 0, hR: [0.46, 0.16, 0.3], hL: [-0.46, 0.16, 0.3] }, 'out'], // rebound
  [32.75, { crouch: 0.3, hR: [0.46, -0.26, 0.3], hL: [-0.46, -0.26, 0.3] }, 'io'],
  [33.1, { crouch: 0, hR: [0.46, 0.12, 0.3], hL: [-0.46, 0.12, 0.3] }, 'out'],
  [33.6, { ...both('chest'), palmR: FWD, palmL: FWD }, 'io'],
  // ---- all four
  [34.0, { yaw: FB }, 'io'],
  [34.5, {}],
  [34.9, { hR: [-0.32, 0.0, 0.4] }, 'io'], // right arm sweeps across
  [35.5, {}],
  [36.1, { hL: [0.32, 0.0, 0.4], hR: [0.3, -0.2, 0.3] }, 'io'], // left arm sweeps across
  [36.7, {}],
  [37.3, { ...both('side') }, 'io'], // arms out to the sides
  [37.9, {}],
  [38.4, { hR: [0.04, -0.08, 0.3], hL: [-0.04, -0.08, 0.3] }, 'io'], // together at the chest
  [39.2, {}],
  [39.55, { hR: [0.6, 0.1, 0.16], hL: [-0.6, 0.1, 0.16] }, 'out5'], // open sharply
  [40.2, {}],
  [40.45, { liftR: 0.1, root: [0.15, 0] }, 'out'],
  [40.7, { liftR: 0, root: [0.3, 0] }, 'in2'], // step right
  [41.2, {}],
  [41.45, { liftL: 0.1, root: [0.15, 0] }, 'out'],
  [41.7, { liftL: 0, root: [0, 0], ...both('relax'), palmR: [-1, 0, 0], palmL: [1, 0, 0] }, 'in2'],
  // ---- freeze, beams, converge, Z: the mirror of A (left hand follows the blue beam)
  ...A.filter((k) => k[0] >= 43.0 && k[0] <= 59.3).map(M),
  // ---- the Z advances: right hand in, left hand in, step back, palms, lean, lower
  [60.0, { hR: R.chest }, 'io'],
  [60.4, { hL: ml(R.chest) }, 'io'],
  [60.7, { liftR: 0.1, root: [0.05, 0.12] }, 'out'],
  [61.0, { liftR: 0, root: [0.1, 0.25] }, 'in2'],
  [61.7, { ...both('push'), palmR: FWD, palmL: FWD }, 'io'],
  [62.3, { lean: -12 }, 'io'],
  [64.4, { ...both('relax'), lean: -4, palmR: [-1, 0, 0], palmL: [1, 0, 0] }, 'io'],
  // ---- fortress: mirror of A, but B draws yellow's network (70 - 74)
  ...A.filter((k) => k[0] >= 64.6 && k[0] <= 69.6).map(M),
  [70.2, {}],
  [70.7, { hR: [-0.3, 0.02, 0.42], twist: -14 }, 'io'], // SWEEP right arm
  [71.3, { hL: [0.3, 0.02, 0.42], hR: [0.5, -0.1, 0.3], twist: 14 }, 'io'], // SWEEP left arm
  [71.9, { hR: [-0.3, 0.06, 0.42], twist: -14 }, 'io'],
  [72.5, { hL: [0.3, 0.06, 0.42], hR: [0.5, -0.1, 0.3], twist: 14 }, 'io'],
  [73.2, { hR: [0.05, 0.0, 0.42], hL: [-0.05, 0.0, 0.42], twist: 0 }, 'io'],
  [73.9, { hR: [0.55, 0.35, 0.2], hL: [-0.55, 0.35, 0.2] }, 'out'], // top pass: open diagonally
  ...A.filter((k) => k[0] >= 74.1 && k[0] < 88.9).map(M),
  // ---- the Z takes over / final formation: the mirror of A
  ...A.filter((k) => k[0] >= 88.9).map(M),
];

function build(keys) {
  keys = keys.slice().sort((a, b) => a[0] - b[0]);
  const state = JSON.parse(JSON.stringify(NEUTRAL));
  const tracks = Object.fromEntries(Object.keys(NEUTRAL).map((k) => [k, []]));
  for (const [t, d, e] of keys) {
    Object.assign(state, JSON.parse(JSON.stringify(d)));
    for (const k of Object.keys(NEUTRAL)) tracks[k].push([t, state[k], e]);
  }
  const T = Object.fromEntries(Object.entries(tracks).map(([k, v]) => [k, new Track(v)]));
  return (t) => Object.fromEntries(Object.entries(T).map(([k, tr]) => [k, tr.at(t)]));
}

export { A as KEYS_A, B as KEYS_B, mirror, R as POS, ml, both, build, FA, FAL };
export const poseA = build(A);
export const poseB = build(B);

// on-screen captions for the previz: [film time, section, A, B]
export const CAPTIONS = [
  [0, 'OPENING — THE WORLD COMES ALIVE', 'Feet shoulder-width, arms relaxed', 'Upright, facing the audience'],
  [1.6, 'OPENING — FIRST LIGHT', 'Right hand to chest, palm to the LED', 'Left hand rises, palm up'],
  [4.4, 'OPENING — THE CORRIDOR LIGHTS', 'Slow PUSH: right arm extends', 'Wrist rotates out · invite it to emerge'],
  [9.6, 'OPENING — GREEN APPEARS', 'Step forward · fist · PULL to chest', 'Open the other hand · hold apart'],
  [11.5, 'GREEN — COMPRESS', 'Knees bend · fists at the waist · hold', 'Watch green · left hand sweeps across'],
  [16.3, 'GREEN — LAUNCH & LANDING', 'Fists THRUST · back · STAMP + push down', 'Right hand out · back · side step'],
  [18.1, 'YELLOW — FAST & UNPREDICTABLE', 'Turn to B · arm out · SWEEP · step back', 'LEADS: right · centre · left · centre ×2'],
  [22.3, 'YELLOW — THE LEAP', '—', 'Both arms diagonal · wrists out · arc down'],
  [23.2, 'ROD — STRETCH', 'Face audience · arms left · stretch apart', 'Face audience · arms right · stretch apart'],
  [29.7, 'ROD — RECOIL', 'PULL to the chest · knees bend', 'PULL to the chest · knees bend'],
  [30.4, 'ROUND — INFLATE & BOUNCE', 'Hands to the floor · push down on landing', 'LEADS: circle opens · drop · rebound ×2'],
  [34.0, 'ALL FOUR — CHAOS', 'PUSH · SWEEP · PULL · PUSH · STAMP · SLAM', 'SWEEP · SWEEP · SPLIT · close · open · step'],
  [43.0, 'GATHER', 'Turn to the LED · arms slightly out', 'Turn to the LED · arms slightly out'],
  [44.2, 'FREEZE', 'Absolute stillness', 'Absolute stillness'],
  [45.4, 'TWO BEAMS', 'White-violet: right hand up · follow it down', 'Electric blue: left hand up · follow it down'],
  [50.6, 'THE BEAMS CONVERGE', 'Arms in · 30 cm apart · wrists in · to chest', 'Mirror of A'],
  [53.9, 'THE Z', 'SPLIT: arms open sharply · hold', 'SPLIT: arms open sharply · hold'],
  [59.3, 'THE Z ADVANCES — LOSING CONTROL', 'Arms in · step back · palms out · lean back', 'Right, left in · step back · palms · lean'],
  [88.9, 'THE Z TAKES OVER', 'Rise slowly · look at the Z · step back', 'Rise slowly · look at the Z · step back'],
  [95.3, 'THE Z TAKES OVER', 'One final step back, together · stop', 'One final step back, together · stop'],
  [100.0, 'FINAL Z FORMATION', 'Right arm diagonal up · left palm to the Z', 'Left arm diagonal up · right palm to the Z'],
  [104.0, 'BRAND REVEAL', 'Lower the hands · face the audience · hold', 'Lower the hands · face the audience · hold'],
];
