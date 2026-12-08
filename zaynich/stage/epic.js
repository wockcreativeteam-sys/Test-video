// HUMANITY WINS: the grand version of the show. One clock (show time, s) for the LED world
// (zaynich/epic/), the performers (stage previz) and the score (zaynich/audio/epic.py).
//
//   0 - 12     THE PULSE: darkness, one heartbeat. The two performers walk on from opposite wings.
//   12 - 40    THE WORLD WITHIN: the LED ignites into a cathedral of light (a life, from inside).
//              The performers move with it: slow, vast, reverent.
//   40 - 50    THE DARKNESS: a heartbeat skips. A black crystalline mass grows in the depth and
//              shards burst out of the screen over the audience.
//   50 - 70    THE STAND: each performer strikes with everything; every wave of light shatters on
//              the mass. A and B alternate, two seconds apart.
//   70 - 86    THE FALL: the mass spills out of the screen; they are driven down. The heartbeat
//              slows. Flatline. Blackout and silence (86 - 90).
//   90 - 104   TWO FORCES: one heartbeat. They rise, find each other and cross the stage; a violet
//              and a blue light in their hands. At 100 their hands meet: the lights fuse.
//   104 - 118  ZAYNICH RISES: from their joined hands the Z rises, taller than the screen.
//              118: THE SHATTER: one movement from both, and the whole mass explodes into light.
//   122 - 132  THE HEARTBEAT RETURNS: the world re-ignites, brighter than before. A full dance.
//   132 - 142  HUMANITY: the view pulls out to the Earth; lights wake across the planet; the Z
//              rises over the horizon like a sun. FOR EVERY LIFE. FOR ALL OF HUMANITY.
//   142 - 162  ZAYNICH: the Z turns and lands; the wordmark; hold; fade.
import * as THREE from 'three';
import { Track } from '../src/anim.js';
import { mirror, POS as R, ml } from './choreo.js';
import { NEUTRAL, Performer } from './performer.js';
import { walk, circles } from './show.js';

export const END = 162;
export const T = {
  ignite: 12, dark: 40, burst: 48, fight: 50, fall: 70, floor: 80, flat: 84, black: 86, pulse2: 90,
  touch: 100, zrise: 104, zfull: 112, shatter: 118, reborn: 122, earth: 132, brand: 142, word: 146.5, end: END,
};
export const HEART = [0.6, 1.6, 2.6, 3.6, 4.6, 5.6, 6.6, 7.6, 8.6, 9.6, 10.6, 11.6]; // the opening pulse (60 BPM)

const FWD = [0, 0, 1], DOWN = [0, -1, 0], UPV = [0, 1, 0];
const H = (r, extra = {}) => ({ hR: r, hL: ml(r), ...extra });
const YL = 150; // facing the LED, turned to its centre
const STANCE = { ...H([0.18, 0.02, 0.3]), fistR: 1, fistL: 1, crouch: 0.45, lean: 8, palmR: [-1, 0, 0], palmL: [1, 0, 0], twist: 0, side: 0 };

// a big, slow strike: wind-up over 0.8 s, the hit, the wave fails: knocked back
function strike(t, kind, at) {
  const back = [at[0] - 0.35, at[1] + 0.3];
  const W = {
    push: [{ ...H([0.15, -0.05, 0.15]), crouch: 0.55, lean: -6, fistR: 0, fistL: 0, palmR: FWD, palmL: FWD }, { ...H([0.16, 0.1, 0.64]), crouch: 0.5, lean: 24, root: [at[0] + 0.3, at[1] - 0.25] }],
    slam: [{ ...H([0.22, 0.6, 0.1]), crouch: 0.05, lean: -10, fistR: 1, fistL: 1 }, { ...H([0.12, -0.74, 0.42]), crouch: 0.85, lean: 32, root: [at[0] + 0.2, at[1] - 0.15] }],
    sweep: [{ hR: [-0.45, 0.35, 0.35], hL: [-0.6, 0.2, 0.1], twist: 40, crouch: 0.3, fistR: 0, fistL: 0 }, { hR: [0.75, 0.28, 0.15], hL: [0.45, 0.2, 0.35], twist: -45, crouch: 0.55, lean: 14, root: [at[0] + 0.25, at[1] - 0.2] }],
    jump: [{ ...H([0.15, -0.5, 0.1]), crouch: 0.7, lean: 14, fistR: 1, fistL: 1 }, { ...H([0.2, 0.62, 0.15]), crouch: 0, jump: 0.42, lean: -6, root: [at[0] + 0.2, at[1] - 0.2] }],
  }[kind];
  const k = [
    [t - 0.85, { ...W[0], root: at }, 'sio'],
    [t, W[1], kind === 'jump' ? 'out2' : 'out5'],
  ];
  if (kind === 'jump') k.push([t + 0.35, { ...H([0.12, -0.74, 0.42]), jump: 0, crouch: 0.85, lean: 30 }, 'in2']);
  k.push([t + 0.55, {}]);
  k.push([t + 0.95, { ...H([0.4, 0.35, -0.02]), fistR: 0, fistL: 0, palmR: [-1, 0, 0], palmL: [1, 0, 0], lean: -24, crouch: 0.3, head: [-20, 0], root: back, twist: 0, jump: 0 }, 'out']);
  k.push([t + 1.7, { ...STANCE, head: [0, 0], root: back }, 'io']);
  return k;
}
export const STRIKES_A = [[50.5, 'push'], [54.5, 'slam'], [58.5, 'sweep'], [62.5, 'push'], [66.0, 'jump']];
export const STRIKE_GAP = 2.0; // B strikes two seconds after A

// ---------------------------------------------------------------- PERFORMER A (audience left)
const A = [
  [0, { ...NEUTRAL, root: [-4.6, 0.7], yaw: 90, head: [10, 0] }],
  ...walk(2.0, 8, 1.0, [-4.6, 0.7], [0, 0], 'R'),
  [10.6, { yaw: YL, head: [18, 0] }, 'sio'],
  // THE WORLD WITHIN: the LIFT as it ignites (four slow counts)
  [12.0, {}],
  [16.0, { ...H(R.overhead), palmR: UPV, palmL: UPV, head: [-22, 0] }, 'sio'],
  [20.0, { ...H([0.7, 0.2, 0.15]), palmR: FWD, palmL: FWD, head: [-8, 0], lean: -6 }, 'sio'], // embrace it
  [23.5, { yaw: 20, ...H([0.3, -0.35, 0.5]), palmR: UPV, palmL: UPV, lean: 4, head: [8, 0] }, 'sio'], // turn, offer
  ...walk(24.2, 2, 0.9, [0, 0], [0.4, 0.5], 'R'),
  [27.6, { ...H(R.diagUp), palmR: FWD, palmL: FWD, head: [-18, 0], lean: -4 }, 'sio'], // look at this world
  [30.0, { yaw: YL, ...H([0.15, 0.0, 0.3]), lean: 0, head: [0, 0] }, 'sio'],
  [31.5, { ...H([0.15, 0.05, 0.6]), lean: 10, crouch: 0.2 }, 'sio'], // conduct the stream
  [33.0, { hR: [-0.45, 0.25, 0.4], hL: ml(R.relax), twist: 30, lean: 4, crouch: 0.1 }, 'sio'], // the slow SWEEP
  [35.0, { hL: [-0.7, 0.3, 0.15], hR: [0.7, 0.3, 0.15], twist: -10 }, 'sio'],
  [37.0, { ...H(R.overhead), twist: 0, head: [-20, 0] }, 'sio'],
  [39.4, { ...H([0.1, -0.12, 0.2]), head: [10, 0], crouch: 0.15 }, 'sio'], // gather, calm
  // THE DARKNESS
  [40.0, { head: [-14, 0], lean: -6 }, 'out5'], // the heartbeat skips: head snaps up
  [42.0, {}],
  ...walk(43.0, 2, 1.2, [0.4, 0.5], [0.1, 0.8], 'L'),
  [45.6, { ...H([0.15, 0.25, 0.3]), lean: -8, crouch: 0.25, head: [6, 0] }, 'sio'], // guard
  [47.9, {}],
  [48.25, { ...H([0.05, 0.4, 0.25]), lean: -28, crouch: 0.35, head: [24, 0], root: [-0.2, 1.1], palmR: FWD, palmL: FWD }, 'out5'], // the burst: shield
  [49.5, { ...STANCE, head: [0, 0], root: [0.0, 0.9] }, 'io'],
  // THE STAND
  ...STRIKES_A.flatMap(([t, k], i) => strike(t, k, [0.15 + i * 0.05, 0.85 - i * 0.05])),
  // THE FALL
  [70.5, { ...H([0.4, 0.35, -0.02]), lean: -24, root: [-0.3, 1.1], crouch: 0.35, head: [-18, 0] }, 'out'],
  [72.0, { ...STANCE, root: [-0.5, 1.2] }, 'io'],
  [73.5, { crouch: 1.0, lean: 24, ...H([0.25, -0.6, 0.35]), fL: [-0.17, -0.35], fistR: 0, fistL: 0, head: [20, 0] }, 'out'], // down on one knee
  [75.2, { crouch: 0.6, lean: 10, ...H([0.15, 0.2, 0.35]), head: [-4, 0] }, 'sio'], // tries to rise
  [76.6, { crouch: 1.05, lean: 30, ...H([0.3, -0.7, 0.3]), head: [24, 0] }, 'out'], // pushed down
  [78.2, { hR: [0.2, 0.35, 0.45], palmR: FWD, head: [-10, 0], lean: 14 }, 'sio'], // one hand against the dark
  [80.0, { crouch: 1.2, lean: 60, ...H([0.28, -0.9, 0.25]), head: [35, 0], palmR: DOWN, palmL: DOWN }, 'sio'], // gone
  [90.0, {}],
  // TWO FORCES
  [90.6, { head: [20, 0] }, 'sio'],
  [93.0, { crouch: 1.0, lean: 10, head: [0, 0], yaw: 100, ...H([0.2, -0.3, 0.3]) }, 'sio'], // up onto the knees, towards B
  [94.4, { hR: [0.1, 0.05, 0.55], palmR: [0, 0, 1], fistR: 0 }, 'sio'], // reach for B
  [95.0, { crouch: 0.35, lean: 12, fL: [-0.17, 0] }, 'sio'],
  ...walk(95.2, 4, 1.05, [-0.5, 1.2], [4.0, 0.6], 'R', { yaw: 90 }),
  [99.4, { hR: [0.08, 0.08, 0.5], crouch: 0.15, lean: 6, head: [0, 0] }, 'sio'],
  [100.0, { hR: [0.04, 0.1, 0.46] }, 'out5'], // TOUCH
  [102.0, {}],
  [103.8, { crouch: 0.95, lean: 6, fL: [-0.17, -0.35], hR: [0.04, -0.05, 0.44], head: [12, 0] }, 'sio'], // kneel together, hands joined
  // ZAYNICH RISES: rise as it rises, joined hands to the sky
  [108.0, { crouch: 0.5, lean: 0, hR: [0.06, 0.3, 0.4], head: [-10, 0] }, 'sio'],
  [111.6, { crouch: 0.0, fL: [-0.17, 0], hR: [0.08, 0.66, 0.24], hL: [-0.2, -0.4, 0.05], head: [-30, 0] }, 'sio'],
  [112.6, {}],
  [113.4, { yaw: YL, hR: [0.2, 0.3, 0.5], hL: [-0.2, 0.3, 0.5], palmR: FWD, palmL: FWD, root: [3.6, 0.7], head: [-10, 0] }, 'sio'], // step apart, reach to it
  [114.4, {}],
  [117.75, { ...H([0.12, -0.12, 0.2]), fistR: 1, fistL: 1, crouch: 0.65, lean: 16, head: [18, 0] }, 'sio'], // gather everything
  [118.0, { ...H([0.62, 0.38, 0.1]), fistR: 0, fistL: 0, palmR: FWD, palmL: FWD, crouch: 0, lean: -8, head: [-20, 0], jump: 0.32 }, 'out5'], // THE SHATTER
  [118.45, { jump: 0, crouch: 0.2 }, 'in2'],
  [121.4, { crouch: 0, head: [-6, 0] }, 'sio'],
  // THE HEARTBEAT RETURNS: the full dance (unison)
  [122.2, { yaw: 0, ...H(R.side), lean: 0 }, 'io'],
  [123.0, { hR: [-0.3, 0.45, 0.35], hL: ml([0.6, 0.45, 0.2]), side: -14, crouch: 0.2 }, 'io'],
  [123.8, { hR: [0.6, 0.45, 0.2], hL: ml([-0.3, 0.45, 0.35]), side: 14 }, 'io'],
  ...walk(124.0, 2, 0.5, [3.6, 0.7], [3.3, 1.2], 'R'),
  [125.0, { ...H(R.chest), crouch: 0.6, side: 0, fistR: 1, fistL: 1 }, 'io'],
  [125.5, { ...H(R.diagUp), jump: 0.45, crouch: 0, fistR: 0, fistL: 0 }, 'out2'], // LEAP
  [126.1, { jump: 0, crouch: 0.7, lean: 24, hR: [-0.3, -0.5, 0.35], hL: [-0.6, -0.4, 0.2], twist: -24 }, 'in2'],
  [127.0, { hR: [0.6, -0.45, 0.2], hL: [0.3, -0.5, 0.35], twist: 24 }, 'io'],
  [128.2, { crouch: 0, lean: 0, ...H(R.overhead), twist: 0, head: [-16, 0] }, 'sio'], // LIFT
  ...circles(128.2, 1, 0.5),
  [130.6, { ...H(R.side), head: [0, 0] }, 'out5'], // SPLIT
  [131.4, { ...H(R.diagUp), palmR: FWD, palmL: FWD }, 'out5'],
  // HUMANITY: present the world, kneel, rise, hand on the heart
  [133.2, { yaw: YL, ...H([0.62, 0.05, 0.3]), palmR: UPV, palmL: UPV, head: [-10, 0] }, 'sio'],
  [135.6, { crouch: 0.95, lean: 4, fL: [-0.17, -0.35] }, 'sio'],
  [137.6, { yaw: 30, crouch: 0, fL: [-0.17, 0], ...H(R.diagUp), palmR: FWD, palmL: FWD, head: [-24, 0] }, 'sio'], // FOR ALL OF HUMANITY
  [140.4, { hR: [-0.04, 0.0, 0.15], hL: [0.1, -0.05, 0.15], palmR: [0, 0, -1], palmL: [0, 0, -1], head: [6, 0] }, 'sio'], // hands on the heart
  // ZAYNICH: aside, frame it
  [142.0, { yaw: 90 }, 'io'],
  ...walk(142.2, 4, 0.6, [3.3, 1.2], [2.0, 0.9], 'L'),
  [145.2, { yaw: 0, ...H([0.2, -0.3, 0.2]), palmR: [-1, 0, 0], palmL: [1, 0, 0], head: [0, 0] }, 'sio'],
  [146.5, { hR: R.diagUp, hL: [-0.04, 0.0, 0.15], palmR: FWD, palmL: [0, 0, -1], head: [-8, 0] }, 'out5'], // the final pose
  [END, {}],
];
// B: the mirror of A, but its strikes land two seconds after A's
const inStand = (t) => t >= 49.6 && t < 69.9;
const B = [
  ...A.filter((k) => !inStand(k[0])).map((k) => [k[0], mirror(k[1]), k[2]]),
  ...STRIKES_A.flatMap(([t, k], i) => strike(t + STRIKE_GAP, k, [0.15 + i * 0.05, 0.85 - i * 0.05])).filter((k) => k[0] < 69.9).map((k) => [k[0], mirror(k[1]), k[2]]),
];

function build(keys) {
  keys = keys.slice().sort((a, b) => a[0] - b[0]);
  const state = JSON.parse(JSON.stringify(NEUTRAL));
  const tracks = Object.fromEntries(Object.keys(NEUTRAL).map((k) => [k, []]));
  for (const [t, d, e] of keys) {
    Object.assign(state, JSON.parse(JSON.stringify(d)));
    for (const k of Object.keys(NEUTRAL)) tracks[k].push([t, state[k], e]);
  }
  const TT = Object.fromEntries(Object.entries(tracks).map(([k, v]) => [k, new Track(v)]));
  return (t) => Object.fromEntries(Object.entries(TT).map(([k, tr]) => [k, tr.at(t)]));
}
const baseA = build(A), baseB = build(B);

// breathing and weight: slow and large in the reverent passages, rhythmic in the dances
const ENERGY = new Track([
  [0, 0.1], [12, 0.15], [39.8, 0.15], [40, 0], [49.5, 0.3], [69.5, 0.3], [70, 0.1], [79.5, 0], [92, 0], [95, 0.05], [104, 0.05],
  [117.5, 0], [121.8, 0], [122.2, 0.9], [131.6, 0.9], [132.4, 0.12], [146, 0.05], [END, 0.05],
].map((k) => [k[0], k[1], 'sio']));
function beatAt(t) {
  if (t < 122) return t * (70 / 60);
  return (t - 122) * 2;
}
function groove(P, t, e, ph) {
  if (e <= 1e-4) return P;
  const b = beatAt(t) + ph;
  const bounce = 0.5 + 0.5 * Math.cos(2 * Math.PI * b);
  const sway = Math.sin(Math.PI * b);
  const o = { ...P };
  o.crouch = P.crouch + e * 0.1 * bounce;
  o.side = P.side + e * 5 * sway;
  o.twist = P.twist + e * 8 * Math.sin(Math.PI * b * 0.5 + ph);
  o.head = [P.head[0] + e * 6 * Math.cos(2 * Math.PI * b - 0.6), P.head[1]];
  o.root = [P.root[0] + e * 0.04 * sway, P.root[1]];
  const ar = e * 0.04;
  o.hR = [P.hR[0], P.hR[1] + ar * Math.cos(2 * Math.PI * b + 0.7), P.hR[2]];
  o.hL = [P.hL[0], P.hL[1] + ar * Math.cos(2 * Math.PI * b + 0.9), P.hL[2]];
  return o;
}
// a slow breath under everything (chest and arms), so nobody is ever frozen except on purpose
function breath(P, t, ph) {
  const still = (t > 40 && t < 40.6) || (t > 86 && t < 90.4) || (t > 117.6 && t < 118.1);
  if (still) return P;
  const s = Math.sin((t / 4.2) * Math.PI * 2 + ph);
  return { ...P, lean: P.lean + 1.2 * s, hR: [P.hR[0], P.hR[1] + 0.012 * s, P.hR[2]], hL: [P.hL[0], P.hL[1] + 0.012 * s, P.hL[2]] };
}
export const showA = (t) => breath(groove(baseA(t), t, ENERGY.at(t), 0), t, 0);
export const showB = (t) => breath(groove(baseB(t), t, ENERGY.at(t), 0.03), t, 1.3);
// arm trims: dim in the dark, glowing in their hands at the two forces, full after the shatter
const GLOW = new Track([[0, 0.15], [12, 0.3], [40, 0.3], [80, 0.05], [90, 0.0], [92, 0.4], [100, 1.0, 'out5'], [104, 0.7], [118, 1.2, 'out5'], [121, 0.8], [END, 0.6]]);
export const glowAt = (t) => GLOW.at(t);
export const strikesB = STRIKES_A.map(([t, k]) => [t + STRIKE_GAP, k]);

// ---------------------------------------------------------------- where the hands are, on the LED
// The venue (as in the stage previz): LED 13.2 m wide at z = 0, its bottom 0.9 m above the hall
// floor; the performers' marks 4.5 m either side of centre, 2.1 m in front; the audience's eye at
// (0, 1.95, 12.6). LED pixels are 2208 x 720.
export const VENUE = { SF: 0.9, LW: 13.2, LH: (13.2 * 720) / 2208, PX: 4.5, PZ: 2.1, EYE: [0, 1.95, 12.6] };
let _rig = null;
function rig() {
  if (_rig) return _rig;
  const s = new THREE.Scene();
  _rig = {
    A: new Performer(s, { x: -VENUE.PX, y: VENUE.SF, z: VENUE.PZ, trim: '#c9a2ff' }),
    B: new Performer(s, { x: VENUE.PX, y: VENUE.SF, z: VENUE.PZ, trim: '#2f9dff' }),
    cache: new Map(),
  };
  return _rig;
}
export function toLED(p) {
  const [ex, ey, ez] = VENUE.EYE;
  const k = ez / (ez - p.z);
  const x = ex + (p.x - ex) * k, y = ey + (p.y - ey) * k;
  return [((x + VENUE.LW / 2) / VENUE.LW) * 2208, (1 - (y - VENUE.SF) / VENUE.LH) * 720];
}
// {A: {R, L, C}, B: {...}} in LED pixels at show time t
export function handsLED(t) {
  const r = rig();
  const key = Math.round(t * 48);
  if (r.cache.has(key)) return r.cache.get(key);
  const out = {};
  for (const [n, fn] of [['A', showA], ['B', showB]]) {
    const q = fn(key / 48);
    const P = r[n];
    P.apply(q);
    const c = P.base.clone().add(new THREE.Vector3(q.root[0], 1.35 - q.crouch * 0.34 + (q.jump || 0), q.root[1]));
    out[n] = { R: toLED(P.hands.R.g.position), L: toLED(P.hands.L.g.position), C: toLED(c) };
  }
  if (r.cache.size > 6000) r.cache.clear();
  r.cache.set(key, out);
  return out;
}

// ---------------------------------------------------------------- the story's words
export const WORDS = [
  [17.0, 23.5, 'EVERY LIFE IS A UNIVERSE.'],
  [43.5, 47.6, 'THEN CAME AN ENEMY'],
  [50.6, 56.5, 'THAT LEARNED TO SURVIVE OUR MEDICINES.'],
  [92.5, 97.5, 'BUT HUMANITY NEVER STOPS SEARCHING.'],
  [100.4, 103.8, 'TWO FORCES. ONE ANSWER.'],
  [133.0, 136.8, 'FOR EVERY LIFE.'],
  [137.4, 141.6, 'FOR ALL OF HUMANITY.'],
];
// cue sheet titles (for the previz and the cue sheet)
export const SECTIONS = [
  [0, 'THE PULSE'], [12, 'THE WORLD WITHIN'], [40, 'THE DARKNESS'], [50, 'THE STAND'], [70, 'THE FALL'],
  [90, 'TWO FORCES'], [104, 'ZAYNICH RISES'], [118, 'THE SHATTER'], [122, 'THE HEARTBEAT RETURNS'], [132, 'HUMANITY'], [142, 'ZAYNICH'],
];
