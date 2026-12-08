// THE STORY: the stage show, version 3 (show time, seconds)
//   0 - 20     PRE-SHOW: walk-on, heartbeat, first light, the V hit
//   20 - 24    THE BUGS ARRIVE: the corridor opens on the LED, the bugs march out of it
//   24 - 46    THE FIGHT (110 BPM): every punch, kick and slam meets a bug flying out of the screen
//   46 - 62    THE FALL: they start losing; a giant bug throws them down
//   62 - 74    THE CALL: on their knees, they raise their arms to a higher power
//   74         THUNDER: lightning strikes their hands
//   74 - 82    RENEWED: they rise glowing; the bugs are scared
//   82 - 90    ZAYNICH: the Z charges out of the corridor and swipes the whole screen; the bugs
//              shrink and hide in the corners
//   90 - 102   THE KILL: standing in front of the Z, every arm thrust fires the Z's laser through
//              their hands into a bug
//   102 - 118  THE DANCE: the victory routine in front of the Z (120 BPM)
//   118 - 126  CENTRE STAGE: they step aside and present the Z; it fills the screen
//   125.5-140  the film's brand reveal (film 97.1 - 110): ZAYNICH, Zidebactam + Cefepime
// The bugs on the LED fly to the projected position of the striking hand at the hit time, so each
// hit visibly connects from the audience. A dance groove runs on top of every key.
import { Track } from '../src/anim.js';
import { mirror, POS as R, ml } from './choreo.js';
import { NEUTRAL } from './performer.js';
import { PRE_A, PRE_B, walk, circles, CAPTIONS as SHOW_CAPTIONS } from './show.js';

export const END = 140, FILM_IN = 125.5, FILM_T0 = 97.1;
export const filmTimeAt = (S) => (S >= FILM_IN - 0.05 ? Math.min(109.95, FILM_T0 + (S - FILM_IN)) : null);
const BT = 60 / 110;
export const fb = (n) => 20 + n * BT; // fight beats
export const cb = (n) => 90 + n * 0.5; // kill / dance beats (120 BPM)
const FWD = [0, 0, 1], DOWN = [0, -1, 0], UPV = [0, 1, 0];
const YF = 150; // facing the screen, turned to its centre

// ---------------------------------------------------------------- fight vocabulary (A's frame)
const GUARD = { hR: [0.1, 0.12, 0.28], hL: [-0.13, 0.1, 0.22], fistR: 1, fistL: 1, crouch: 0.28, lean: 6, twist: 0, head: [0, 0], palmR: [-1, 0, 0], palmL: [1, 0, 0], fR: [0.17, 0], fL: [-0.17, 0], liftR: 0, liftL: 0, jump: 0 };
const MOVES = {
  jab: { prep: { hR: [0.12, 0.1, 0.18], twist: 8 }, hit: { hR: [0.03, 0.12, 0.64], twist: -20, lean: 14 }, hand: 'R' },
  cross: { prep: { hL: [-0.12, 0.1, 0.16], twist: -10 }, hit: { hL: [-0.03, 0.12, 0.64], twist: 24, lean: 14 }, hand: 'L' },
  hook: { prep: { hR: [0.35, 0.15, 0.15], twist: 15 }, hit: { hR: [-0.18, 0.14, 0.45], twist: -42, lean: 8 }, hand: 'R' },
  upper: { prep: { crouch: 0.6, hR: [0.12, -0.3, 0.25], lean: 14 }, hit: { hR: [0.04, 0.58, 0.36], crouch: 0.02, lean: -8, twist: -15 }, hand: 'R' },
  kick: { prep: { liftR: 0.3, fR: [0.12, 0.15], crouch: 0.1, lean: -6 }, hit: { liftR: 0.66, fR: [0.06, 0.55], lean: -16, crouch: 0.02, hR: [0.25, 0.18, 0.05], hL: [-0.22, 0.2, 0.18] }, hand: 'F' },
  slam: { prep: { hR: [0.2, 0.55, 0.12], hL: [-0.2, 0.55, 0.12], crouch: 0.1, lean: -6, fistR: 1, fistL: 1 }, hit: { hR: [0.12, -0.74, 0.4], hL: [-0.12, -0.74, 0.4], crouch: 0.78, lean: 30 }, hand: 'R' },
  elbow: { prep: { hL: [-0.3, 0.1, 0.3], twist: -10 }, hit: { hL: [0.05, 0.05, 0.12], twist: 35, lean: 6 }, hand: 'L' },
  push: { prep: { hR: [0.15, -0.05, 0.2], hL: [-0.15, -0.05, 0.2], fistR: 0, fistL: 0, crouch: 0.3 }, hit: { hR: [0.16, 0.08, 0.62], hL: [-0.16, 0.08, 0.62], palmR: FWD, palmL: FWD, lean: 18, crouch: 0.42 }, hand: 'R' },
  block: { prep: {}, hit: { hR: [0.04, 0.32, 0.3], hL: [-0.04, 0.36, 0.3], lean: -12, head: [14, 0] }, hand: 'R' },
};
// one strike: wind-up, hit on t, recover (or be knocked back when `lose`), stepping into it
function strike(t, move, { lose = false, step = [0.16, -0.18], at = [0, 0], big = false } = {}) {
  const M = MOVES[move];
  const fwd = [at[0] + step[0], at[1] + step[1]];
  const k = [
    [t - 0.24, { ...M.prep, root: at }, 'io'],
    [t, { ...M.hit, root: fwd }, 'out5'],
  ];
  if (!lose) {
    k.push([t + 0.12, {}]);
    k.push([t + 0.42, { ...GUARD, root: at }, 'io']);
  } else {
    const back = [at[0] - step[0] * (big ? 4 : 2), at[1] - step[1] * (big ? 4 : 2.5)];
    k.push([t + 0.06, {}]);
    k.push([t + 0.34, { hR: [0.38, 0.32, -0.02], hL: [-0.38, 0.36, 0.0], fistR: 0, fistL: 0, lean: -24, crouch: 0.2, head: [-22, 0], root: back, liftR: 0, fR: [0.17, 0], twist: 0 }, 'out']);
    k.push([t + 0.8, { ...GUARD, root: back }, 'io']);
  }
  return { keys: k, hand: M.hand };
}
// shuffle steps on the spot between strikes (a boxer's bounce with real footwork)
function shuffle(t0, t1, at, amp = 0.12) {
  const k = [];
  let i = 0;
  for (let t = t0 + BT; t < t1 - 0.3; t += BT, i++) {
    const s = i % 2 ? 1 : -1;
    k.push([t - BT * 0.5, { root: [at[0] + s * amp, at[1]], ['lift' + (s > 0 ? 'R' : 'L')]: 0.08 }, 'out']);
    k.push([t, { liftR: 0, liftL: 0 }, 'in2']);
  }
  return k;
}

// ---------------------------------------------------------------- the attacks (who, beat, move)
// B answers A a half beat later most of the time: constant action across the stage.
const W1 = [[8, 'jab'], [9, 'cross'], [10.5, 'hook'], [12, 'kick'], [13.5, 'upper'], [15, 'jab'], [16, 'cross'], [17.5, 'kick'], [19, 'slam'], [21, 'jab'], [22, 'cross'], [23.5, 'elbow']];
const W1B = [[8.5, 'cross'], [10, 'jab'], [11, 'kick'], [12.5, 'hook'], [14.5, 'jab'], [15.5, 'cross'], [17, 'upper'], [18, 'kick'], [19, 'slam'], [21.5, 'kick'], [22.5, 'jab'], [24, 'hook']];
// wave 2: more of them, and bigger: the first losses
const W2 = [[26, 'jab'], [27, 'cross'], [28, 'block', 1], [29.5, 'kick'], [31, 'hook'], [32, 'upper', 1], [34, 'jab'], [35, 'cross', 1], [36.5, 'slam'], [38, 'block', 1], [39, 'jab', 1], [40.5, 'kick', 1, 1]];
const W2B = [[26.5, 'kick'], [27.5, 'jab'], [28.5, 'cross', 1], [30, 'hook'], [31.5, 'jab'], [33, 'kick', 1], [34.5, 'cross'], [35.5, 'upper', 1], [36.5, 'slam'], [38.5, 'block', 1], [39.5, 'cross', 1], [41, 'jab', 1, 1]];
export const ATTACKS = [];
function fightKeys(list, who, wave, startAt) {
  const keys = [];
  let at = startAt;
  let prev = null;
  for (const [n, move, lose, big] of list) {
    const t = fb(n);
    if (prev !== null && t - prev > 1.1) keys.push(...shuffle(prev + 0.5, t - 0.25, at));
    // drift across the stage between strikes (towards centre and back)
    at = [startAt[0] + 0.9 * Math.sin(n * 0.45), startAt[1] + 0.25 * Math.cos(n * 0.6)];
    const s = strike(t, move, { lose: !!lose, big: !!big, at });
    keys.push(...s.keys);
    ATTACKS.push({ t, who, move, hand: s.hand, lose: !!lose, big: !!big, wave, kind: Math.floor(n * 2) % 4 });
    prev = t;
  }
  return keys;
}

// ---------------------------------------------------------------- PERFORMER A
const A = [
  ...PRE_A.filter((k) => k[0] < 19.95),
  // the bugs arrive: turn to them, fight stance, bounce
  [20.6, { ...GUARD, yaw: YF, root: [0.3, 0.2], crouch: 0.35, palmR: [-1, 0, 0], palmL: [1, 0, 0] }, 'io'],
  ...shuffle(20.6, fb(7.6), [0.3, 0.2], 0.18),
  ...fightKeys(W1, 'A', 1, [0.6, 0.2]),
  ...fightKeys(W2, 'A', 2, [0.8, 0.35]),
  // THE GIANT: they PUSH against it together, are driven back and thrown down
  [fb(42.5), { ...GUARD, root: [1.4, 0.0], crouch: 0.35 }, 'io'],
  [fb(43.5), { ...MOVES.push.hit, root: [1.6, -0.1] }, 'out5'],
  [fb(45.5), { hR: [0.15, 0.04, 0.5], hL: [-0.15, 0.04, 0.5], crouch: 0.55, lean: 24, root: [1.45, 0.05] }, 'sio'], // straining
  [fb(46.5), { root: [1.1, 0.35], lean: 10, crouch: 0.5 }, 'io'], // driven back
  [fb(47.5), { root: [0.8, 0.6], lean: 26, crouch: 0.6, hR: [0.15, 0.0, 0.45], hL: [-0.15, 0.0, 0.45] }, 'io'],
  [fb(48), { hR: [0.4, 0.42, -0.05], hL: [-0.4, 0.45, 0.0], fistR: 0, fistL: 0, palmR: [-1, 0, 0], palmL: [1, 0, 0], lean: -30, crouch: 0.15, head: [-30, 0], root: [0.6, 0.8], jump: 0.18 }, 'out'], // THROWN
  [fb(48.7), { jump: 0, root: [0.5, 1.0], crouch: 1.05, lean: 34, hR: [0.25, -0.8, 0.4], hL: [-0.25, -0.8, 0.45], head: [25, 0], liftL: 0, fL: [-0.17, -0.35] }, 'in2'], // down on one knee, hands on the floor
  // try again
  [fb(51), { crouch: 0.85, lean: 22, head: [0, 0], hR: [0.2, -0.4, 0.35] }, 'sio'],
  [fb(53), { ...GUARD, crouch: 0.4, root: [0.8, 0.9], fL: [-0.17, 0], yaw: YF }, 'io'],
  ...strike(fb(55), 'jab', { lose: true, big: true, at: [0.9, 0.85] }).keys,
  [fb(57), { hR: [0.4, 0.42, -0.05], hL: [-0.4, 0.45, 0.0], fistR: 0, fistL: 0, lean: -34, head: [-30, 0], root: [0.9, 1.2], jump: 0.15 }, 'out'], // thrown again
  [fb(57.8), { jump: 0, crouch: 1.15, lean: 52, hR: [0.25, -0.88, 0.32], hL: [-0.25, -0.88, 0.32], head: [32, 0], fL: [-0.17, -0.35], root: [1.0, 1.3] }, 'in2'], // floored
  [61.0, {}],
  // THE CALL: up onto the knees, arms rise to the sky
  [63.5, { crouch: 1.0, lean: 8, head: [10, 0], hR: [0.25, -0.3, 0.3], hL: [-0.25, -0.3, 0.3], yaw: 20, palmR: UPV, palmL: UPV }, 'sio'],
  [68.5, { lean: -6, head: [-30, 0], hR: [0.26, 0.62, 0.18], hL: [-0.26, 0.62, 0.18], palmR: FWD, palmL: FWD }, 'sio'],
  [72.0, { hR: [0.2, 0.68, 0.12], hL: [-0.2, 0.68, 0.12], lean: -10, head: [-38, 0] }, 'sio'],
  [73.9, {}],
  // THUNDER: the strike hits their hands
  [74.05, { lean: -22, head: [-45, 0], hR: [0.3, 0.7, 0.0], hL: [-0.3, 0.7, 0.0], crouch: 0.95 }, 'out5'],
  [74.6, { lean: 4, head: [6, 0], hR: [0.3, -0.2, 0.2], hL: [-0.3, -0.2, 0.2], fistR: 1, fistL: 1, crouch: 1.0 }, 'io'],
  // RENEWED: they rise with the power, step forward, power stance
  [77.0, { crouch: 0.0, lean: 0, head: [-6, 0], fL: [-0.17, 0], hR: [0.3, -0.3, 0.12], hL: [-0.3, -0.3, 0.12], yaw: YF }, 'sio'],
  [77.8, { root: [1.0, 1.1], liftR: 0.15 }, 'out'],
  [78.2, { root: [0.3, 0.8], liftR: 0, crouch: 0.2 }, 'in2'], // stomp
  [78.9, { root: [0.45, 0.65], liftL: 0.15, crouch: 0 }, 'out'],
  [79.3, { root: [0.6, 0.5], liftL: 0, crouch: 0.25 }, 'in2'], // stomp
  [80.0, { hR: [0.6, 0.06, 0.1], hL: [-0.6, 0.06, 0.1], crouch: 0.45, fistR: 1, fistL: 1, head: [0, 0] }, 'out5'], // POWER STANCE
  [81.6, {}],
  // ZAYNICH arrives: they turn to watch it come, then SWEEP with the swipe
  [82.6, { crouch: 0.2, hR: [0.12, -0.1, 0.3], hL: [-0.12, -0.1, 0.3], fistR: 0, fistL: 0 }, 'io'],
  [86.2, { hR: [-0.35, 0.35, 0.35], twist: 30, crouch: 0.3 }, 'io'],
  [86.9, { hR: [0.7, 0.3, 0.1], twist: -40, crouch: 0.45, lean: 10 }, 'out5'], // the SWEEP rides the Z
  [87.6, {}],
  // run to the Z: stand in front of it, face the house
  ...walk(88.0, 5, 0.42, [0.6, 0.5], [2.9, 0.35], 'R'),
  [88.2, { yaw: 90, twist: 0, lean: 0 }, 'io'],
  [90.3, { yaw: 0, ...GUARD, crouch: 0.3, root: [2.9, 0.35] }, 'io'],
];
// THE KILL: A takes the left corners with the right arm. hit = the arm thrust: the laser fires
export const KILLS = [
  [cb(4), 'A', 0], [cb(6), 'B', 3], [cb(8), 'A', 1], [cb(10), 'B', 4], [cb(12), 'A', 2], [cb(12), 'B', 5],
  [cb(14.5), 'A', 6], [cb(15.5), 'B', 9], [cb(16.5), 'A', 7], [cb(17.5), 'B', 10], [cb(18.5), 'A', 8], [cb(19.5), 'B', 11],
];
export const T_ALLCLEAR = cb(22);
// target slots in LED px: 0-2 top-left, 3-5 top-right, 6-8 bottom-left, 9-11 bottom-right
export const CORNERS = [
  [150, 120], [320, 80], [110, 270], [2058, 120], [1888, 80], [2098, 270],
  [150, 610], [330, 650], [100, 470], [2058, 610], [1878, 650], [2108, 470],
];
function killKeys(who) {
  const k = [];
  for (const [t, w, slot] of KILLS) {
    if (w !== who) continue;
    const bWho = who === 'B' ? slot - 3 : slot; // B's slots in A's frame (mirrored)
    const low = bWho >= 6;
    const reach = low ? [0.62, -0.32, 0.25] : [0.6, 0.42, 0.18];
    k.push([t - 0.3, { hR: [0.1, -0.05, 0.18], fistR: 1, crouch: 0.35, twist: 15, side: 0, root: [2.9, 0.35] }, 'io']);
    k.push([t, { hR: reach, fistR: 0, palmR: FWD, crouch: low ? 0.5 : 0.15, twist: -20, side: low ? 10 : -10, root: [2.7, 0.35], head: [low ? 10 : -14, 30] }, 'out5']);
    k.push([t + 0.3, {}]);
  }
  return k;
}
const AK = [
  ...killKeys('A'),
  [cb(20.5), { hR: [0.12, -0.1, 0.25], hL: [-0.12, -0.1, 0.25], fistR: 1, fistL: 1, crouch: 0.5, twist: 0, side: 0, head: [0, 0], root: [2.9, 0.35] }, 'io'],
  [cb(22), { hR: [0.42, 0.5, 0.15], hL: [-0.42, 0.5, 0.15], fistR: 0, fistL: 0, palmR: FWD, palmL: FWD, crouch: 0, jump: 0.25 }, 'out5'], // ALL CLEAR: V, a jump
  [cb(22.6), { jump: 0, crouch: 0.3 }, 'in2'],
];
// THE DANCE in front of the Z (120 BPM from 102)
const db_ = (n) => 102 + n * 0.5;
const H = (r, extra = {}) => ({ hR: r, hL: ml(r), ...extra });
const AD = [
  [db_(1), { ...H([0.2, 0.1, 0.3]), crouch: 0.1, jump: 0 }, 'io'],
  [db_(2), { ...H(R.push), fistR: 1, fistL: 1, lean: 12, root: [2.9, 0.6], crouch: 0.35 }, 'out5'],
  [db_(3), { ...H(R.chest), lean: 0, root: [2.9, 0.35], crouch: 0.1 }, 'io'],
  [db_(4), { hR: R.diagUp, hL: ml(R.waist), fistR: 0, fistL: 1, palmR: FWD, side: -12 }, 'out5'],
  [db_(5), { hL: ml(R.diagUp), hR: R.waist, fistL: 0, fistR: 1, palmL: FWD, side: 12 }, 'out5'],
  [db_(6), { ...H(R.chest), side: 0, crouch: 0.55, fistR: 1, fistL: 1 }, 'io'],
  [db_(6.6), { ...H(R.overhead), jump: 0.35, crouch: 0, fistR: 0, fistL: 0, palmR: FWD, palmL: FWD }, 'out2'], // JUMP
  [db_(7.2), { ...H([0.12, -0.72, 0.38]), jump: 0, crouch: 0.75, lean: 28, palmR: DOWN, palmL: DOWN }, 'in2'], // SLAM landing
  [db_(8.5), { ...H(R.side), crouch: 0.05, lean: 0, palmR: FWD, palmL: FWD }, 'out'],
  ...circles(db_(8.5), 1, 0.5),
  [db_(13), { ...H(R.diagUp) }, 'out5'],
  ...walk(db_(13.5), 4, 0.5, [2.9, 0.35], [2.2, 0.9], 'R'),
  [db_(14), { hR: R.push, hL: ml(R.chest), fistR: 1, fistL: 1, twist: -14 }, 'out5'],
  [db_(15), { hL: ml(R.push), hR: R.chest, twist: 14 }, 'out5'],
  [db_(16), { hR: R.push, hL: ml(R.chest), twist: -14 }, 'out5'],
  [db_(17), { hL: ml(R.push), hR: R.chest, twist: 14 }, 'out5'],
  [db_(18), { ...H(R.side), twist: 0, fistR: 0, fistL: 0 }, 'out5'],
  [db_(19), { crouch: 0.6, lean: 24, hR: [-0.3, -0.5, 0.35], hL: [-0.6, -0.4, 0.2], twist: -26 }, 'io'], // floor sweep
  [db_(20), { hR: [0.6, -0.45, 0.2], hL: [0.3, -0.5, 0.35], twist: 26 }, 'io'],
  [db_(21), { crouch: 0, lean: 0, ...H(R.overhead), twist: 0, head: [-14, 0] }, 'sio'], // LIFT
  [db_(22), { ...H(R.chest), crouch: 0.55, fistR: 1, fistL: 1, head: [0, 0] }, 'io'],
  [db_(22.6), { ...H(R.diagUp), jump: 0.38, crouch: 0, fistR: 0, fistL: 0 }, 'out2'],
  [db_(23.2), { jump: 0, crouch: 0.4, ...H(R.push), lean: 14 }, 'in2'],
  [db_(24), { ...H(R.side), lean: 0, crouch: 0.1 }, 'out5'],
  [db_(25), { ...H(R.diagUp) }, 'out5'],
  [db_(26), { ...H(R.side) }, 'out5'],
  [db_(27), { ...H(R.overhead), head: [-12, 0] }, 'out5'],
  [db_(28), { ...H(R.chest), head: [0, 0] }, 'io'],
  [db_(29), { ...H(R.side), crouch: 0.3 }, 'out5'],
  [db_(30), { ...H(R.diagUp), crouch: 0 }, 'out5'],
  [db_(31), {}],
  // CENTRE STAGE: walk aside, turn to the Z, present it, and kneel
  [118.0, { yaw: 100, ...H([0.15, -0.3, 0.25]), fistR: 0, fistL: 0 }, 'io'],
  ...walk(118.3, 6, 0.55, [2.2, 0.9], [0.4, 0.7], 'L'),
  [121.8, { yaw: 120, hR: [0.2, 0.1, 0.55], hL: [-0.2, 0.05, 0.4], palmR: UPV, palmL: UPV, crouch: 0.1 }, 'sio'], // present it
  [123.3, { crouch: 1.0, lean: 8, fL: [-0.17, -0.35], hR: [0.25, 0.2, 0.55], hL: [-0.3, 0.1, 0.4], head: [-14, 0] }, 'sio'], // kneel, arms to the Z
  [127.5, {}],
  [129.5, { crouch: 0, lean: 0, fL: [-0.17, 0], yaw: 30, hR: [0.2, -0.3, 0.25], hL: [-0.2, -0.3, 0.25], palmR: [-1, 0, 0], palmL: [1, 0, 0], head: [0, 0] }, 'sio'],
  [131.0, { yaw: 0, hR: R.diagUp, hL: [-0.2, -0.36, 0.1], palmR: FWD, palmL: [1, 0, 0] }, 'out5'], // the word: final pose
  [END, {}],
];

const A_ALL = [...A, ...AK, ...AD];
// B: a different set of attacks in the fight, otherwise the mirror of A
const B_FIGHT = fightKeys(W1B, 'B', 1, [0.6, 0.2]).concat(fightKeys(W2B, 'B', 2, [0.8, 0.35]));
const inFight = (t) => t > fb(7.6) && t < fb(42.4);
const B_ALL = [
  ...PRE_B.filter((k) => k[0] < 19.95),
  ...A.filter((k) => k[0] >= 19.95 && !inFight(k[0])).map((k) => [k[0], mirror(k[1]), k[2]]),
  ...B_FIGHT.map((k) => [k[0], mirror(k[1]), k[2]]),
  ...killKeys('B').map((k) => [k[0], mirror(k[1]), k[2]]),
  ...AK.filter((k) => k[0] > cb(20)).map((k) => [k[0], mirror(k[1]), k[2]]),
  ...AD.map((k) => [k[0], mirror(k[1]), k[2]]),
];
// the shuffle inside fightKeys() for A also ran for A only; keep A's own fight
const A_FIGHT_ONLY = A_ALL;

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
const baseA = build(A_FIGHT_ONLY);
const baseB = build(B_ALL);

// ---------------------------------------------------------------- groove + glow
const ENERGY = new Track([
  [0, 0.25], [6.8, 0.25], [7.2, 0.05], [11.0, 0.1], [17.0, 0.3], [19.9, 0.2],
  [20.4, 0.8], [24.0, 1.0], [fb(40), 0.8], [fb(42.4), 0.3], [fb(47.8), 0.0], [62, 0.0], [74, 0.0], [77, 0.15], [80, 0.45],
  [88, 0.4], [90.3, 0.5], [cb(20), 0.5], [102, 1.0], [117.5, 1.0], [118.3, 0.3], [123, 0.05], [129, 0.1], [131, 0.0], [END, 0.0],
].map((k) => [k[0], k[1], 'sio']));
function beatAt(t) {
  if (t < 20) return (t - 7.5) * 64 / 60;
  if (t < 88) return (t - 20) / BT;
  return (t - 90) * 2;
}
function groove(P, t, e, ph) {
  if (e <= 1e-4) return P;
  const b = beatAt(t) + ph;
  const bounce = 0.5 + 0.5 * Math.cos(2 * Math.PI * b);
  const sway = Math.sin(Math.PI * b);
  const o = { ...P };
  o.crouch = P.crouch + e * 0.11 * bounce;
  o.side = P.side + e * 5 * sway;
  o.twist = P.twist + e * 9 * Math.sin(Math.PI * b * 0.5 + ph);
  o.lean = P.lean + e * 3 * bounce;
  o.head = [P.head[0] + e * 7 * Math.cos(2 * Math.PI * b - 0.6), P.head[1] + e * 6 * Math.sin(Math.PI * b * 0.5)];
  o.root = [P.root[0] + e * 0.05 * sway, P.root[1]];
  const ar = e * 0.05;
  o.hR = [P.hR[0] + ar * 0.4 * sway, P.hR[1] + ar * Math.cos(2 * Math.PI * b + 0.7), P.hR[2] + ar * 0.5 * Math.sin(2 * Math.PI * b)];
  o.hL = [P.hL[0] + ar * 0.4 * sway, P.hL[1] + ar * Math.cos(2 * Math.PI * b + 0.9), P.hL[2] + ar * 0.5 * Math.sin(2 * Math.PI * b + 0.3)];
  o.liftR = P.liftR + Math.max(0, -sway) * e * 0.03;
  o.liftL = P.liftL + Math.max(0, sway) * e * 0.03;
  return o;
}
export const showA = (t) => groove(baseA(t), t, ENERGY.at(t), 0);
export const showB = (t) => groove(baseB(t), t, ENERGY.at(t), 0.03);
// the power in their arms after the thunder (arm trim brightness, 0..1)
const GLOW = new Track([[0, 0], [73.95, 0], [74.05, 1, 'out5'], [75.2, 0.55, 'out'], [80, 0.9], [90, 0.7], [102, 0.6], [118, 0.5], [125, 0.2], [END, 0.2]]);
export const glowAt = (t) => GLOW.at(t);

// ---------------------------------------------------------------- LED events
export const T_ARRIVE = 20.0, T_GIANT = fb(42.5), T_THROW = fb(48), T_THROW2 = fb(57), T_CALL = 62.0, T_THUNDER = 74.0;
export const T_SCARED = 76.0, T_Z = 82.0, T_SWIPE = 86.5, T_ZSET = 88.6, T_DANCE = 102, T_PRESENT = 118.0, T_FILL = 122.5;
export const TEXTS = [
  [20.6, 23.8, 'THEY ARE EVERYWHERE.', 40, '#ffd9b0'],
  [fb(42.4), fb(47.5), 'THEY ARE GETTING STRONGER.', 36, '#ffb3a6'],
  [58.6, 61.8, 'NOTHING WORKS ANYMORE…', 34, '#ffc8bd'],
  [64.5, 69.5, 'WHEN NOTHING ELSE WORKS,', 34, '#e8dcff'],
  [69.5, 73.6, 'CALL FOR A HIGHER POWER.', 40, '#ffffff'],
];

// ---------------------------------------------------------------- captions
export const CAPTIONS = [
  ...SHOW_CAPTIONS.filter((c) => c[0] < 20),
  [20.0, 'THE BUGS ARRIVE', 'Turn to the screen · fight stance · bounce', 'Same'],
  [fb(7.6), 'THE FIGHT — WAVE 1', 'Jab · cross · hook · kick · uppercut… every strike hits a bug', 'Answers A a half beat later: cross · jab · kick · hook…'],
  [fb(25.5), 'THE FIGHT — WAVE 2', 'Still hitting · then blocked, knocked back (red flashes)', 'Same: the bugs start winning'],
  [fb(42.4), 'THE GIANT', 'PUSH against it · driven back · THROWN · down on one knee', 'Same, together'],
  [fb(50.5), 'THE FALL', 'Get up · one last jab · thrown again · floored', 'Same'],
  [62.0, 'THE CALL', 'Up onto the knees · arms rise to the sky', 'Same, together'],
  [73.8, 'THUNDER', 'The lightning hits the hands · jolt', 'Same'],
  [74.6, 'RENEWED', 'Rise with the power · stomp · stomp · POWER STANCE', 'Same'],
  [82.0, 'ZAYNICH ARRIVES', 'Watch it come · big SWEEP with the swipe', 'Same, mirrored'],
  [87.8, 'TO THE Z', 'Run to the front of the Z · face the house', 'Same'],
  [cb(3.4), 'THE KILL', 'Right arm thrust to a left corner: the Z fires through you', 'Left arm thrust to a right corner'],
  [cb(20.4), 'ALL CLEAR', 'Gather · V + jump', 'Same'],
  [102.0, 'THE DANCE', 'Victory routine in front of the Z: punch · V · jump-slam · circles…', 'Mirror of A'],
  [118.0, 'CENTRE STAGE', 'Walk aside · present the Z · kneel', 'Same'],
  [FILM_IN, 'ZAYNICH', 'Rise · right arm high on the word · hold', 'Rise · left arm high on the word · hold'],
].sort((a, b) => a[0] - b[0]);
