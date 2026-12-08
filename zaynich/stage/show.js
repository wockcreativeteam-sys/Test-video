// The full stage show around the anamorphic film, in SHOW time (seconds):
//   0 - 20     PRE-SHOW · IGNITION: the performers walk on in the dark; a heartbeat; first light
//   20 - 63.5  ACT 1 · THE INVISIBLE ENEMY: they dance-fight glowing bacteria on the LED; the
//              bacteria evolve, survive their strikes and overwhelm them
//   63.5 - 90  ACT 2 · TWO FORCES: a violet light (A) and a blue light (B) in their hands paint the
//              LED; they meet, rise, and send the two lights into one point: the film begins
//   90 - 200   THE FILM (film time = show - 90), choreography from choreo.js
//   200 - 232  FINALE: full unison dance on the brand lockup, final hit at 228
// A dance groove layer (bounce, weight shift, torso, head, arm swing) runs on top of every key,
// scaled by an energy envelope, so the performers never stand still unless the story says so.
import { Track, smooth, clamp } from '../src/anim.js';
import { KEYS_A, KEYS_B, mirror, POS as R, ml, FA, FAL } from './choreo.js';
import { NEUTRAL } from './performer.js';
import { CAPTIONS as FILM_CAPTIONS } from './choreo.js';

export const FILM0 = 90, FILM1 = 200, END = 232;
export const BPM1 = 110, T1 = 20.0; // act 1 beat grid
export const BPMF = 120, TF = 200.0; // finale beat grid
const b1 = (n) => T1 + (n * 60) / BPM1;
const bf = (n) => TF + (n * 60) / BPMF;
const FWD = [0, 0, 1], DOWN = [0, -1, 0], UPV = [0, 1, 0];
const RELAX = { hR: R.relax, hL: ml(R.relax), palmR: [-1, 0, 0], palmL: [1, 0, 0], fistR: 0, fistL: 0 };
const B2 = (r, extra = {}) => ({ hR: r, hL: ml(r), ...extra });

// walk: one step per `dt`, root from a to b, alternating feet
function walk(t0, n, dt, a, b, first = 'R', extra = {}) {
  const k = [[t0, {}]];
  for (let i = 1; i <= n; i++) {
    const u = i / n;
    const ft = (i % 2 === 1) === (first === 'R') ? 'R' : 'L';
    const r = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const rm = [a[0] + (b[0] - a[0]) * (u - 0.5 / n), a[1] + (b[1] - a[1]) * (u - 0.5 / n)];
    k.push([t0 + (i - 0.5) * dt, { ['lift' + ft]: 0.13, root: rm }, 'out']);
    k.push([t0 + i * dt, { ['lift' + ft]: 0, root: r, ...(i === n ? extra : {}) }, 'in2']);
  }
  return k;
}
// big arm circles (both arms, outward), `revs` revolutions from t0, quarter = q seconds
function circles(t0, revs, q, side = 'both') {
  const P = [[0.2, 0.62, 0.15], [0.66, 0.1, 0.15], [0.25, -0.56, 0.18], [-0.12, 0.04, 0.38]];
  const k = [];
  for (let i = 1; i <= revs * 4; i++) {
    const p = P[i % 4];
    const d = side === 'R' ? { hR: p } : side === 'L' ? { hL: ml(p) } : { hR: p, hL: ml(p) };
    k.push([t0 + i * q, d, 'lin']);
  }
  return k;
}

// ===================================================================== PRE-SHOW + ACT 1 + ACT 2 (A)
const A0 = [
  [0, { ...NEUTRAL, root: [-3.4, 0.5], yaw: 90, head: [8, 0] }],
  ...walk(1.0, 6, 0.85, [-3.4, 0.5], [0, 0], 'R'),
  [6.9, { yaw: 0, head: [24, 0] }, 'io'], // turn to the house, head down
  // the heartbeat: four pulses into the chest
  ...[7.5, 8.44, 9.38, 10.32].flatMap((t) => [
    [t - 0.06, {}],
    [t + 0.08, { hR: [0.14, -0.2, 0.18], hL: ml([0.14, -0.2, 0.18]), crouch: 0.08, fistR: 1, fistL: 1 }, 'out5'],
    [t + 0.45, { hR: [0.2, -0.44, 0.08], hL: ml([0.2, -0.44, 0.08]), crouch: 0, fistR: 0, fistL: 0 }, 'io'],
  ]),
  [11.0, {}],
  [12.6, { head: [-12, 0], hR: R.overhead, hL: ml(R.overhead), palmR: [-1, 0, 0], palmL: [1, 0, 0] }, 'sio'], // LIFT: first light
  ...circles(12.6, 2, 0.5),
  [17.2, { hL: [-0.64, 0.12, 0.18], hR: [0.22, -0.4, 0.06], palmL: FWD, head: [0, -35] }, 'out'], // point at the partner
  [18.3, { yaw: FA, hR: [-0.04, 0.26, 0.6], hL: ml(R.relax), palmR: FWD, head: [-6, 0] }, 'io'], // point at the screen
  [19.2, { crouch: 0.3, ...B2(R.chest), fistR: 1, fistL: 1 }, 'io'], // gather
  [19.6, { crouch: 0, ...B2(R.diagUp), fistR: 0, fistL: 0, palmR: FWD, palmL: FWD }, 'out5'], // V: hit

  // ===== ACT 1: the invisible enemy (110 BPM) =====
  // phrase 1: unison groove (counts 0 - 8)
  [b1(0), { yaw: FA * 0.5, crouch: 0.22, ...B2(R.chest), fistR: 1, fistL: 1 }, 'out5'],
  [b1(1), { hR: R.push, hL: R.waist.map((v, i) => (i ? v : -v)), fistR: 0, palmR: FWD, twist: -12 }, 'out5'],
  [b1(2), { hL: ml(R.push), hR: R.waist, fistL: 0, fistR: 1, palmL: FWD, twist: 12 }, 'out5'],
  [b1(3), { root: [0.35, -0.12], crouch: 0.42, lean: 16, ...B2(R.push), fistR: 0, fistL: 0, palmR: FWD, palmL: FWD, twist: 0 }, 'out5'], // lunge PUSH (burst)
  [b1(4), { root: [0, 0], crouch: 0.12, lean: 0, ...B2(R.chest) }, 'io'],
  [b1(5), { crouch: 0.46, lean: 20, hR: [-0.3, -0.5, 0.35], hL: [-0.6, -0.4, 0.2], twist: -22 }, 'io'], // low SWEEP
  [b1(6), { crouch: 0.1, lean: 0, hR: [0.6, 0.22, 0.2], hL: [0.3, 0.26, 0.35], twist: 22 }, 'io'],
  [b1(7), { ...B2(R.side), twist: 0 }, 'out5'], // SPLIT
  // phrase 2: travel in towards centre with arm waves, canon pushes (A on 13, 15)
  [b1(8), { ...B2(R.chest), fistR: 1, fistL: 1, yaw: 90 }, 'out5'],
  ...walk(b1(8.5), 4, 60 / BPM1, [0, 0], [2.5, 0.25], 'R'),
  [b1(9.5), { hR: [0.4, 0.45, 0.2], hL: ml([0.3, -0.2, 0.2]), fistR: 0, fistL: 0 }, 'io'],
  [b1(10.5), { hL: ml([0.4, 0.45, 0.2]), hR: [0.3, -0.2, 0.2] }, 'io'],
  [b1(11.5), { hR: [0.4, 0.45, 0.2], hL: ml([0.3, -0.2, 0.2]) }, 'io'],
  [b1(12.5), { yaw: FA, ...B2(R.chest), palmR: FWD, palmL: FWD }, 'io'],
  [b1(13), { ...B2(R.push), crouch: 0.3, lean: 12 }, 'out5'], // PUSH (burst)
  [b1(14), { ...B2(R.chest), crouch: 0.05, lean: 0 }, 'io'],
  [b1(15), { hR: [0.05, 0.3, 0.6], hL: ml([0.05, 0.3, 0.6]), crouch: 0.25, lean: 14 }, 'out5'], // high PUSH (burst)
  [b1(16), { ...B2(R.chest), crouch: 0, lean: 0 }, 'io'],
  // phrase 3: SPLIT, LIFT, face the partner, SLAM (shockwave)
  [b1(17), { ...B2(R.side) }, 'out5'],
  [b1(18), {}],
  [b1(19.5), { ...B2(R.overhead), head: [-15, 0] }, 'io'],
  [b1(20.5), { yaw: 90, head: [0, 0], ...B2([0.15, 0.05, 0.55]) }, 'io'],
  [b1(21), { ...B2([0.15, 0.1, 0.62]), lean: 10 }, 'out5'],
  [b1(22), {}],
  [b1(23), { yaw: FA, crouch: 0.3, ...B2(R.overhead) }, 'io'],
  [b1(24), { crouch: 0.72, lean: 28, ...B2([0.12, -0.74, 0.38]), palmR: DOWN, palmL: DOWN }, 'out5'], // SLAM: the shockwave
  // phrase 4: they come back stronger: pushes fail, pushed back
  [b1(25), { crouch: 0.15, lean: 0, ...B2(R.chest), palmR: FWD, palmL: FWD }, 'io'],
  [b1(26.5), {}],
  [b1(27), { ...B2(R.push), crouch: 0.3, lean: 15 }, 'out5'], // PUSH (fails)
  [b1(28), { ...B2([0.15, 0.05, 0.3]), lean: -16, root: [2.25, 0.45], crouch: 0.15 }, 'out'], // knocked back
  [b1(29), { ...B2(R.push), lean: 15, crouch: 0.3 }, 'out5'], // PUSH (fails)
  [b1(30), { ...B2([0.15, 0.05, 0.3]), lean: -16, root: [2.0, 0.65] }, 'out'],
  [b1(31), { hR: [-0.12, 0.22, 0.3], hL: [0.1, 0.28, 0.32], palmR: FWD, palmL: FWD, lean: -8, head: [12, 0] }, 'out5'], // shield
  // phrase 5: back towards the mark, still fighting
  ...walk(b1(32), 4, 60 / BPM1, [2.0, 0.65], [0.6, 0.4], 'L'),
  [b1(33), { hR: [-0.3, 0.0, 0.42], twist: -18, head: [0, 0], lean: 0 }, 'io'],
  [b1(34), { hL: [0.3, 0.0, 0.42], hR: [0.45, -0.1, 0.3], twist: 18 }, 'io'],
  [b1(35), { hR: [-0.3, 0.0, 0.42], hL: ml([0.45, -0.1, 0.3]), twist: -18 }, 'io'],
  [b1(36), { ...B2(R.chest), twist: 0 }, 'io'],
  [b1(37), { ...B2(R.push), crouch: 0.32, lean: 16 }, 'out5'], // PUSH (fails)
  [b1(38), { ...B2([0.15, 0.05, 0.3]), lean: -18, root: [0.3, 0.6], crouch: 0.15 }, 'out'],
  [b1(39), { hR: [-0.12, 0.22, 0.3], hL: [0.1, 0.28, 0.32], lean: -8, head: [12, 0] }, 'out5'], // shield
  // phrase 6: the heavy, resisted push; given ground
  [b1(40), { ...B2(R.push), crouch: 0.42, lean: 26, head: [0, 0] }, 'out'],
  [b1(43.5), { ...B2([0.15, 0.02, 0.48]), crouch: 0.5, lean: 18 }, 'sio'], // straining
  [b1(44), { root: [0.2, 0.85], lean: -10, ...B2([0.15, 0.05, 0.3]), crouch: 0.3 }, 'out'],
  [b1(45), { ...B2(R.push), lean: 20, crouch: 0.4 }, 'out5'],
  [b1(46), { ...B2([0.14, -0.02, 0.36]), lean: 8 }, 'io'],
  [b1(47), { root: [0.1, 1.0], lean: -12 }, 'out'],
  [b1(48), { crouch: 0.75, lean: 22, ...B2([0.14, -0.55, 0.3]), head: [20, 0] }, 'out'], // down
  // phrase 7: low, shielding; one last attempt
  [b1(50), { hR: [-0.1, 0.12, 0.3], hL: [0.1, 0.18, 0.3], head: [10, 0] }, 'io'],
  [b1(52), { crouch: 0.42, lean: 8 }, 'sio'],
  [b1(54), { ...B2(R.push), crouch: 0.48, lean: 20, head: [0, 0] }, 'out5'], // fails
  [b1(55), { crouch: 0.82, lean: 30, ...B2([0.15, -0.5, 0.2]), head: [24, 0] }, 'out'],
  // phrase 8: overwhelmed
  [b1(60), {}],
  [b1(66), { ...B2([0.25, 0.3, 0.35]), lean: 10, head: [-14, 0], palmR: UPV, palmL: UPV }, 'sio'], // reaching up
  [b1(70), { ...B2([0.15, -0.6, 0.25]), lean: 44, crouch: 0.9, head: [32, 0], palmR: DOWN, palmL: DOWN }, 'sio'], // collapse
  [63.5, {}],

  // ===== ACT 2: two forces =====
  [66.0, {}],
  [67.0, { hR: [0.12, -0.25, 0.36], palmR: UPV, head: [16, 0] }, 'sio'], // the violet light, in the palm
  [67.4, {}],
  [70.4, { crouch: 0, lean: 0, hR: [0.15, 0.15, 0.42], hL: ml(R.relax), palmL: [1, 0, 0], head: [-6, 0], yaw: 90 }, 'sio'],
  ...walk(70.6, 6, 1.2, [0.6, 1.0], [3.2, 0.5], 'R'),
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => [70.6 + (i + 1) * 0.6, { hR: [[0.48, 0.32, 0.3], [0.1, 0.0, 0.48], [-0.22, 0.34, 0.36], [0.1, 0.0, 0.48]][i % 4] }, 'sio']), // figure-eight
  [78.4, { hR: [0.06, 0.12, 0.58], head: [0, 0] }, 'io'], // reach towards the partner
  [79.6, {}],
  [80.4, { yaw: 160, hR: [0.12, 0.62, 0.2], head: [-24, 0] }, 'sio'], // raise the light
  [80.9, {}],
  ...walk(81.0, 4, 0.6, [3.2, 0.5], [0, 0.0], 'L'),
  [83.4, { yaw: FA, hR: [-0.04, 0.24, 0.6], head: [-6, 0] }, 'io'], // the light pointed at the centre
  // THE COUNTDOWN: one hit on every number
  [83.85, { hL: ml([0.15, -0.2, 0.2]), fistL: 1, crouch: 0.1 }, 'io'],
  [84.0, { hL: ml(R.diagUp), fistL: 0, palmL: FWD, crouch: 0 }, 'out5'], // 5: left arm punches up
  [84.6, {}],
  [85.05, { hL: ml(R.chest), fistL: 1 }, 'io'],
  [85.2, { hL: ml(R.push), fistL: 0, palmL: FWD, lean: 10, crouch: 0.2 }, 'out5'], // 4: PUSH
  [85.8, {}],
  [86.2, { hL: ml(R.overhead), hR: [0.15, 0.45, 0.35], lean: 0, crouch: 0.05 }, 'io'],
  [86.4, { hL: ml([0.12, -0.72, 0.36]), hR: [0.12, -0.55, 0.45], palmL: DOWN, crouch: 0.6, lean: 24 }, 'out5'], // 3: SLAM
  [87.0, {}],
  [87.6, { ...B2(R.chest), fistL: 1, crouch: 0.32, lean: 6, palmL: [1, 0, 0] }, 'out5'], // 2: gather
  [88.2, {}],
  [88.8, { ...B2(R.diagUp), fistL: 0, crouch: 0, lean: -4, palmR: FWD, palmL: FWD, head: [-12, 0] }, 'out5'], // 1: V, the lights leave
  [89.5, {}],
  [89.95, { ...RELAX, yaw: 0, head: [0, 0], crouch: 0, lean: 0 }, 'sio'], // ready for the film
];

// B: the mirror of A, with its own entrance, the blue light and canon accents
const Bm = A0.map((k) => [k[0], mirror(k[1]), k[2]]);
const B0 = Bm.filter((k) => !(k[0] > 66.5 && k[0] < 67.6)).concat([
  [66.8, {}],
  [67.6, { hL: [-0.12, -0.25, 0.36], palmL: UPV, head: [16, 0] }, 'sio'], // the blue light
]);
// B's canon: its pushes land a count later in phrase 2
for (const k of B0) if (Math.abs(k[0] - b1(13)) < 1e-6 || Math.abs(k[0] - b1(15)) < 1e-6) k[0] += 60 / BPM1;

// ===================================================================== FINALE (A)
const AF = [
  [FILM1, {}],
  ...[1, 3, 5, 7].flatMap((n) => [
    [bf(n) - 0.12, { ...B2([0.25, -0.08, 0.3]) }, 'io'],
    [bf(n), { ...B2([0.03, -0.06, 0.32]), palmR: [-1, 0, 0], palmL: [1, 0, 0] }, 'out5'], // claps on 2 and 4
  ]),
  [bf(4), { root: [-0.35, 1.15] }, 'io'],
  [bf(6), { root: [-0.6, 1.0] }, 'io'],
  // the drop
  [bf(8), { ...B2(R.side), crouch: 0.3, palmR: FWD, palmL: FWD }, 'out5'],
  [bf(9), { ...B2(R.diagUp), crouch: 0 }, 'out5'],
  [bf(10), { hR: R.push, hL: [-0.2, -0.36, -0.02], fistR: 1, fistL: 1, twist: -12 }, 'out5'],
  [bf(11), { hL: ml(R.push), hR: R.waist, twist: 12 }, 'out5'],
  [bf(12), { root: [-0.2, 0.9], ...B2(R.push), fistR: 0, fistL: 0, crouch: 0.4, lean: 16, twist: 0 }, 'out5'],
  [bf(13), { root: [-0.6, 1.0], ...B2(R.chest), crouch: 0.1, lean: 0 }, 'io'],
  [bf(14), { crouch: 0.66, lean: 26, ...B2([0.12, -0.72, 0.36]), palmR: DOWN, palmL: DOWN }, 'out5'], // SLAM
  [bf(15), { crouch: 0, lean: 0, ...B2(R.side), palmR: FWD, palmL: FWD }, 'out'],
  // travel towards centre, arms waving overhead
  ...walk(bf(16), 4, 0.5, [-0.6, 1.0], [1.1, 0.8], 'R'),
  [bf(17), { ...B2([0.3, 0.55, 0.15]), side: 10 }, 'io'],
  [bf(18), { side: -10, hR: [0.1, 0.6, 0.15], hL: ml([0.5, 0.45, 0.15]) }, 'io'],
  [bf(19), { side: 10, hR: [0.5, 0.45, 0.15], hL: ml([0.1, 0.6, 0.15]) }, 'io'],
  [bf(20), { side: 0, ...B2(R.chest), fistR: 1, fistL: 1 }, 'io'],
  // canon punches, then circles
  [bf(21), { hR: R.push, fistR: 1, twist: -10 }, 'out5'],
  [bf(22), { hR: R.waist, hL: ml(R.push), twist: 10 }, 'out5'],
  [bf(23), { ...B2(R.push), twist: 0 }, 'out5'],
  [bf(24), { ...B2(R.chest), fistR: 0, fistL: 0 }, 'io'],
  ...circles(bf(24), 2, 0.5),
  [bf(32), { ...B2(R.diagUp), palmR: FWD, palmL: FWD }, 'out5'],
  // low level, then rise
  [bf(33), { crouch: 0.55, lean: 22, hR: [-0.3, -0.5, 0.35], hL: [-0.6, -0.4, 0.2], twist: -22 }, 'io'],
  [bf(35), { hR: [0.6, -0.45, 0.2], hL: [0.3, -0.5, 0.35], twist: 22 }, 'io'],
  [bf(37), { crouch: 0, lean: 0, ...B2(R.overhead), twist: 0, head: [-14, 0] }, 'sio'], // LIFT
  [bf(39), { ...B2(R.side), head: [0, 0] }, 'out5'],
  // back out to frame the logo
  ...walk(bf(40), 4, 0.5, [1.1, 0.8], [0.9, 1.1], 'L'),
  [bf(41), { hR: R.push, twist: -8 }, 'out5'],
  [bf(42), { hR: R.chest, hL: ml(R.push), twist: 8 }, 'out5'],
  [bf(43), { ...B2(R.push), twist: 0 }, 'out5'],
  [bf(44), { ...B2(R.chest) }, 'io'],
  [bf(45), { ...B2(R.side) }, 'out5'],
  [bf(46), { ...B2(R.chest) }, 'io'],
  [bf(47), { ...B2(R.side) }, 'out5'],
  // the build and the final hit
  [bf(48), { ...B2([0.3, -0.35, 0.2]), crouch: 0.2 }, 'io'],
  [bf(55), { ...B2([0.18, -0.2, 0.22]), crouch: 0.42, lean: 12, head: [12, 0], fistR: 1, fistL: 1 }, 'sio'], // gathering
  [bf(56), { hR: R.diagUp, hL: [-0.3, -0.36, 0.1], crouch: 0, lean: -4, head: [-10, 0], fistR: 0, fistL: 0, palmR: FWD, palmL: FWD, yaw: -12 }, 'out5'], // FINAL HIT
  [END, {}],
];
const BF = AF.map((k) => [k[0], mirror(k[1]), k[2]]);
// canon in the finale: B's first punch lands one count later
for (const k of BF) if (Math.abs(k[0] - bf(21)) < 1e-6) k[0] = bf(21.5);

// ===================================================================== merge + groove
const shift = (keys, dt, lo = -1e9, hi = 1e9) => keys.filter((k) => k[0] >= lo && k[0] <= hi).map((k) => [k[0] + dt, k[1], k[2]]);
function buildShow(pre, film, fin) {
  const keys = [...pre, ...shift(film, FILM0), ...fin].sort((a, b) => a[0] - b[0]);
  const state = JSON.parse(JSON.stringify(NEUTRAL));
  const tracks = Object.fromEntries(Object.keys(NEUTRAL).map((k) => [k, []]));
  for (const [t, d, e] of keys) {
    Object.assign(state, JSON.parse(JSON.stringify(d)));
    for (const k of Object.keys(NEUTRAL)) tracks[k].push([t, state[k], e]);
  }
  const T = Object.fromEntries(Object.entries(tracks).map(([k, v]) => [k, new Track(v)]));
  return (t) => Object.fromEntries(Object.entries(T).map(([k, tr]) => [k, tr.at(t)]));
}
const filmFix = (keys) => keys.filter((k) => k[0] > 0.0); // the film's [0,{}] would reset nothing; drop it
const baseA = buildShow(A0, filmFix(KEYS_A), AF);
const baseB = buildShow(B0, filmFix(KEYS_B), BF);

// energy of the dance layer (0 = absolutely still), and the beat it rides
const ENERGY = new Track([
  [0, 0.25], [6.8, 0.25], [7.2, 0.05], [11.0, 0.1], [17.0, 0.3], [19.9, 0.2],
  [20.0, 1.0], [T1 + 32 * 60 / BPM1, 0.9], [b1(40), 0.55], [b1(48), 0.3], [b1(60), 0.15], [63.3, 0.0, 'lin'],
  [66.0, 0.0], [70.4, 0.3], [83.0, 0.35], [84.0, 0.55], [89.0, 0.4], [89.9, 0.12],
  [FILM0 + 11.5, 0.15], [FILM0 + 12.6, 0.45], [FILM0 + 34.4, 0.5], [FILM0 + 34.5, 1.0], [FILM0 + 44.0, 1.0],
  [FILM0 + 44.19, 0.0, 'lin'], [FILM0 + 45.4, 0.0], [FILM0 + 46.0, 0.12], [FILM0 + 59.0, 0.15], [FILM0 + 64.5, 0.35],
  [FILM0 + 66.0, 0.6], [FILM0 + 80.3, 0.6], [FILM0 + 80.5, 0.3], [FILM0 + 88.9, 0.08], [FILM0 + 100, 0.1], [FILM0 + 106, 0.25],
  [FILM1, 0.6], [bf(8), 1.0], [bf(48), 0.8], [bf(55.8), 0.2], [bf(56), 0.0, 'lin'], [END, 0.0],
].map((k) => [k[0], k[1], k[2] || 'sio']));
function beatAt(t) {
  if (t < T1) return (t - 7.5) * 64 / 60; // the heartbeat
  if (t < FILM0) return (t - T1) * BPM1 / 60;
  if (t < FILM1) return (t - FILM0 - 12.6) * 2; // the film's own 120 BPM groove
  return (t - TF) * 2;
}
function groove(P, t, e, ph) {
  if (e <= 1e-4) return P;
  const b = beatAt(t) + ph;
  const bounce = 0.5 + 0.5 * Math.cos(2 * Math.PI * b); // down on the beat
  const sway = Math.sin(Math.PI * b); // weight shift every two beats
  const o = { ...P };
  o.crouch = P.crouch + e * 0.09 * bounce;
  o.side = P.side + e * 5 * sway;
  o.twist = P.twist + e * 9 * Math.sin(Math.PI * b * 0.5 + ph);
  o.lean = P.lean + e * 3 * bounce;
  o.head = [P.head[0] + e * 6 * Math.cos(2 * Math.PI * b - 0.6), P.head[1] + e * 6 * Math.sin(Math.PI * b * 0.5)];
  o.root = [P.root[0] + e * 0.045 * sway, P.root[1]];
  const ar = e * 0.05;
  o.hR = [P.hR[0] + ar * 0.4 * sway, P.hR[1] + ar * Math.cos(2 * Math.PI * b + 0.7), P.hR[2] + ar * 0.5 * Math.sin(2 * Math.PI * b)];
  o.hL = [P.hL[0] + ar * 0.4 * sway, P.hL[1] + ar * Math.cos(2 * Math.PI * b + 0.9), P.hL[2] + ar * 0.5 * Math.sin(2 * Math.PI * b + 0.3)];
  // weight shift lifts the unweighted heel a little
  o.liftR = P.liftR + Math.max(0, -sway) * e * 0.025;
  o.liftL = P.liftL + Math.max(0, sway) * e * 0.025;
  return o;
}
export const showA = (t) => groove(baseA(t), t, ENERGY.at(t), 0);
export const showB = (t) => groove(baseB(t), t, ENERGY.at(t), 0.03);

// ===================================================================== LED story events
// bursts: performer push moments (hand position resolved at render); ok = the strike works
export const BURSTS = [
  ...[3, 13, 15, 21, 24].map((n) => ({ t: b1(n), who: 'A', ok: true, big: n === 24 })),
  ...[3, 14, 16, 21, 24].map((n) => ({ t: b1(n), who: 'B', ok: true, big: n === 24 })),
  ...[27, 29, 37, 45, 54].map((n) => ({ t: b1(n), who: 'A', ok: false })),
  ...[27, 29, 37, 45, 54].map((n) => ({ t: b1(n), who: 'B', ok: false })),
  ...[12, 23].map((n) => ({ t: bf(n), who: 'A', ok: true, fin: true })),
  ...[12, 23].map((n) => ({ t: bf(n), who: 'B', ok: true, fin: true })),
];
export const T_EVOLVE = b1(24) + 1.2; // the bacteria come back, stronger
export const TEXTS = [
  // [t0, t1, text, size, colour]
  [21.6, 25.6, 'EVERY DAY, IN EVERY ICU,', 34, '#ffd9b0'],
  [25.6, 30.6, 'A SILENT WAR IS FOUGHT.', 34, '#ffd9b0'],
  [33.6, 38.6, 'BUT BACTERIA EVOLVE.', 40, '#ff8a7a'],
  [44.0, 50.2, 'SOME HAVE LEARNED TO SURVIVE OUR STRONGEST MEDICINES.', 30, '#ffb3a6'],
  [52.0, 57.6, 'ANTIMICROBIAL RESISTANCE', 44, '#ff6a5a'],
  [53.0, 57.6, 'one of the top global public health threats', 24, '#ffc8bd'],
  [59.0, 63.2, 'WHEN THE LAST LINES OF DEFENCE BEGIN TO FAIL…', 30, '#ffd0c8'],
  [78.6, 80.6, 'TWO FORCES.', 40, '#e8dcff'],
  [80.8, 83.6, 'ONE ANSWER.', 40, '#dceeff'],
];
export const T_LIGHT_A = 66.0, T_LIGHT_B = 66.8;
export const COUNT = [[84.0, 5], [85.2, 4], [86.4, 3], [87.6, 2], [88.8, 1]];
// hits over the film (film time): [t, colour v|b|w|r, big]: the dancers' accents
export const FILM_HITS = [
  [16.3, 'v'], [17.22, 'v', 1], [22.95, 'b'], [29.8, 'w', 1], [31.8, 'v', 1],
  [34.6, 'v'], [35.7, 'b'], [36.8, 'v'], [38.0, 'b'], [39.15, 'v'], [40.0, 'w', 1],
  [44.2, 'w', 1], [46.8, 'w'], [53.9, 'w', 1], [61.0, 'r'],
  [66.1, 'v', 1], [68.4, 'v'], [69.6, 'b'], [74.6, 'v'], [75.8, 'b'], [78.6, 'w'],
  [80.5, 'r', 1], [81.0, 'r'], [81.5, 'r'], [85.2, 'r', 1], [86.75, 'r'],
  [91.35, 'w'], [102.6, 'w', 1],
];
// 3D words over the film (film time): [t0, t1, text, px, colour, y]
export const FILM_WORDS = [
  [12.6, 14.4, 'THEY ADAPT', 120, [140, 255, 150], 150],
  [34.5, 36.4, 'THEY MULTIPLY', 110, [255, 210, 90], 150],
  [44.2, 45.3, 'STOP.', 230, [255, 255, 255], 360],
  [53.9, 55.8, 'TWO FORCES. ONE ANSWER.', 84, [220, 205, 255], 140],
  [64.5, 66.0, 'THEY BUILD A FORTRESS', 96, [150, 255, 160], 150],
  [80.5, 82.0, 'CONTACT', 150, [255, 130, 130], 150],
  [85.2, 87.4, 'BREAKTHROUGH', 140, [255, 255, 255], 150],
];
export const T_FINAL_HIT = bf(56);
export { b1, bf };

// ===================================================================== captions for the previz strip
export const CAPTIONS = [
  [0, 'PRE-SHOW — THE WALK-ON', 'Walk on from stage left, in the dark', 'Walk on from stage right, in the dark'],
  [6.9, 'PRE-SHOW — THE HEARTBEAT', 'Face the house · four heartbeat pulses into the chest', 'Same, in unison'],
  [11.0, 'PRE-SHOW — FIRST LIGHT', 'LIFT · two big arm circles: the light follows', 'LIFT · two big arm circles: the light follows'],
  [17.0, 'PRE-SHOW — THE CALL', 'Point to B · point to the screen · gather · V', 'Point to A · point to the screen · gather · V'],
  [20.0, 'ACT 1 — THE INVISIBLE ENEMY', 'Punch · punch · lunge PUSH (burst) · sweep · SPLIT', 'Unison'],
  [b1(8), 'ACT 1 — INTO THE FIELD', 'Travel in · arm waves · PUSH on 13 & 15', 'Travel in · arm waves · PUSH on 14 & 16 (canon)'],
  [b1(16), 'ACT 1 — THE SHOCKWAVE', 'SPLIT · LIFT · face B · PUSH · SLAM', 'SPLIT · LIFT · face A · PUSH · SLAM'],
  [b1(25), 'ACT 1 — THEY EVOLVE', 'PUSH fails · knocked back ×2 · shield', 'PUSH fails · knocked back ×2 · shield'],
  [b1(32), 'ACT 1 — LOSING GROUND', 'Retreat fighting · SWEEP ×3 · PUSH fails · shield', 'Same, mirrored'],
  [b1(40), 'ACT 1 — RESISTANCE', 'The long resisted PUSH · given ground · down', 'Same, mirrored'],
  [b1(55), 'ACT 1 — OVERWHELMED', 'Low · reach up · collapse', 'Low · reach up · collapse'],
  [63.5, 'ACT 2 — DARKNESS', 'Still', 'Still'],
  [66.0, 'ACT 2 — TWO FORCES', 'The violet light in the right palm · rise', 'The blue light in the left palm · rise'],
  [70.6, 'ACT 2 — TWO FORCES', 'Walk to centre painting figure-eights', 'Walk to centre painting figure-eights'],
  [78.4, 'ACT 2 — ONE ANSWER', 'Reach to B · raise the light · back to the mark', 'Reach to A · raise the light · back to the mark'],
  [83.8, 'THE COUNTDOWN  5 · 4 · 3 · 2 · 1', '5 punch up · 4 PUSH · 3 SLAM · 2 gather · 1 V (the lights fly in)', 'Mirror of A, every number a hit'],
  ...FILM_CAPTIONS.map((c) => [c[0] + FILM0, 'FILM · ' + c[1], c[2], c[3]]),
  [FILM0 + 64.5, 'FILM · FORTRESS — THE WALL RISES', 'Feet wide · SLAM with green · LIFT the wall · PUSH', 'Mirror of A'],
  [FILM0 + 70.0, 'FILM · FORTRESS — REINFORCE', 'Palms on the wall: up/down, reverse', 'LEADS: SWEEP R · L · R · L · open at the top pass'],
  [FILM0 + 74.1, 'FILM · FORTRESS — BIND & DOME', 'PULL the belt ×2 · the arch overhead', 'PULL the belt ×2 · the arch overhead'],
  [FILM0 + 80.5, 'FILM · FORTRESS — CONTACT', 'PUSH hard · repair the cracks · give ground', 'PUSH hard · repair the cracks · give ground'],
  [FILM0 + 84.9, 'FILM · FORTRESS — COLLAPSE', 'Snap back · rod slips · dome falls · down', 'Snap back · rod slips · dome falls · down'],
  ...FILM_CAPTIONS.filter((c) => c[0] >= 88.9).map((c) => [c[0] + FILM0, 'FILM · ' + c[1], c[2], c[3]]),
  [FILM1, 'FINALE — THE CLAP', 'Claps on 2 & 4 · step in', 'Claps on 2 & 4 · step in'],
  [bf(8), 'FINALE — THE DROP', 'SPLIT · V · punch · punch · lunge PUSH · SLAM', 'Unison (punches in canon)'],
  [bf(16), 'FINALE — TOGETHER', 'Travel in · waves · punches · arm circles', 'Mirror of A'],
  [bf(33), 'FINALE — LOW, THEN LIFT', 'Floor sweeps · LIFT · SPLIT · back out', 'Mirror of A'],
  [bf(48), 'FINALE — THE FINAL HIT', 'Gather · right arm high on the hit · hold', 'Gather · left arm high on the hit · hold'],
].sort((a, b) => a[0] - b[0]);
void smooth; void clamp; void FAL;
export { A0 as PRE_A, B0 as PRE_B, walk, circles };
