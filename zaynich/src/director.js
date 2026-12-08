// The director: the whole screenplay as a pure function of t. One corridor, one camera.
// Returns the complete state of the world for time t.
import * as THREE from 'three';
import { T, clamp, smooth, lin, lerp, EASE, noise1, bump, ring } from './anim.js';
import { EXPR, mixExpr } from './chars/common.js';
import { FRAMES, DEPTH } from './stage.js';
import { beamHead, BEAM, BEAM_T_COLLIDE } from './beampath.js';
import { frontPoint, FORT } from './fortress.js';
import { ZD } from './zmark.js';

export const DURATION = 110;

// ---------------------------------------------------------------- master timeline (seconds)
export const TM = {
  pin: 1.6, lineGo: 2.8, lineEnd: 5.6, wallsGo: 5.2, wallsEnd: 8.6,
  greenIn: 8.7, greenLook: 9.3, greenCrouch: 11.9, greenCharge: 12.6, greenLeap: 16.3, greenLand: 17.22,
  yellowIn: 18.3, yellowLand: 22.95,
  rodIn: 23.2, rodStop: 26.4, rodStretch: 26.9, rodArc: 28.3, rodRecoil: 29.8, rodUp: 31.2,
  roundIn: 31.0, roundHit: 31.8, roundLand: 33.35,
  play: 34.5, gather: 43.0, freeze: 44.2,
  dimDown: 44.3, points: 45.4, oval: 46.0, launch: 46.8,
  // collision = launch + BEAM_T_COLLIDE
  zRot0: 56.0, zRot1: 59.2, react: 59.3, zAdv0: 61.0, retreat: 61.0, defend: 64.5,
  slam: 66.1, rise0: 66.6, riseC: 68.4, riseS: 69.4, brace: 69.6,
  net0: 70.0, net1: 74.0, bind0: 74.0, bind1: 77.2, dome0: 77.0, dome1: 78.6, hold: 79.0,
  contact: 80.5, crack1: 81.0, crack2: 81.5, collapse: 84.5,
  exposed: 89.0, zAdv2: 91.2, retreat2: 91.0, zNear: 97.0, dim0: 97.0, dim1: 100.2,
  calm0: 99.6, zFinal0: 100.0, zFinal1: 104.0, word: 102.6, combo: 103.7, tag: 104.8, end: 110,
};
TM.collide = TM.launch + BEAM_T_COLLIDE;

// ---------------------------------------------------------------- helpers
const V = (x, y, z) => [x, y, z];
function exprTrack(keys) {
  // keys: [t, name, fade]
  return (t) => {
    let i = 0;
    while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
    if (t < keys[0][0]) return { ...EXPR[keys[0][1]] };
    const cur = keys[i];
    const prev = i > 0 ? keys[i - 1] : cur;
    const u = clamp((t - cur[0]) / (cur[2] || 0.28));
    return mixExpr(EXPR[prev[1]], EXPR[cur[1]], EASE.sio(u));
  };
}
// procedural time stops while the world is frozen, then resumes continuously
const freezeT = (t) => {
  const a = TM.freeze, b = TM.launch + 1.2;
  return t <= a ? t : t < b ? a : t - (b - a);
};

// ================================================================ GREEN
const G = {
  pos: T([
    [0, V(0, 0, -52)], [12.6, V(0, 0, -52)],
    [13.3, V(0, 0, -49.6), 'in2'], [16.3, V(-0.35, 0, -3.4), 'lin'],
    [16.8, V(-1.3, 1.15, 1.0), 'out2'], [17.22, V(-1.7, 0, 0.34), 'in2'], [17.5, V(-1.72, 0, 0.36), 'out'],
    // interaction
    [34.5, V(-1.72, 0, 0.36)], [34.95, V(-1.85, 0, 0.34)], [35.7, V(1.95, 0, -0.15), 'in2'], [35.98, V(2.3, 0, -0.2), 'out'],
    [36.7, V(2.2, 0, -0.15)], [37.05, V(0.35, 0, -0.1)], [37.25, V(0.3, 0, -0.35)], [37.9, V(0.3, 0, -1.75), 'io'],
    [39.2, V(0.3, 0, -1.75)], [39.55, V(-0.2, 0, -0.6)], [39.95, V(-0.5, 0, 0.32), 'out'], [40.6, V(-0.8, 0, -0.25)],
    [41.2, V(-0.6, 0, -0.2)], [41.55, V(0.6, 0, 0.32), 'out'], [42.2, V(-0.2, 0, 0.0)],
    [43.0, V(-0.3, 0, 0.0)], [43.9, V(-1.05, 0, 0.34), 'out'],
    // beams: frozen; reaction to the Z
    [59.3, V(-1.05, 0, 0.34)], [59.9, V(-1.15, 0, 0.38), 'out'],
    [61.0, V(-1.15, 0, 0.38)], [63.6, V(-2.75, 0, 0.15)],
    // defence
    [64.6, V(-2.75, 0, 0.15)], [65.4, V(0, 0, -1.0)], [66.8, V(0, 0, -1.0)], [67.6, V(0, 0, -0.85)],
    [69.6, V(0, 0, -0.85)], [70.1, V(0, 0, -1.42)],
    // collapse
    [TM.collapse + 2.25, V(0, 0, -1.42)], [TM.collapse + 2.7, V(0.15, 0, -0.75), 'out'], [TM.collapse + 3.6, V(0.2, 0, -0.65)],
    // retreat into the distance (left side)
    [91.0, V(0.2, 0, -0.65)], [92.0, V(-1.2, 0, -0.9)], [93.2, V(-2.95, 0, -2.2)], [97.5, V(-3.0, 0, -30)],
  ]),
  y: T([[0, 0]]),
  yaw: T([
    [0, 0], [34.5, 0], [34.9, 0.6], [35.7, 0.9], [36.2, 0], [36.9, -0.7], [37.2, -2.6], [37.9, -2.9], [38.4, -0.3],
    [39.3, -0.2], [40.6, 0.3], [41.2, 0.4], [42.2, -0.2], [43.9, 0.1],
    [47.6, 0.1], [48.6, -0.35], [54.3, -0.35], [54.9, 1.85], [59.2, 1.85], [59.5, 0.15],
    [61.2, 0.2], [63.6, 0.3], [64.6, 0.3], [65.4, 0], [91.0, 0], [92.0, 0.4], [93.2, 0.1], [97.5, 0],
  ]),
  pitch: T([
    [8.6, 0.32], [10.5, 0.32], [11.2, 0], [11.8, 0.05], [12.5, 0.4], [13.3, 0.45], [16.3, 0.4], [16.6, 0.15], [17.22, 0.38], [17.45, -0.14], [17.9, 0.03],
    [34.5, 0.03], [34.9, 0.35], [35.7, 0.42], [36.0, -0.1], [36.4, 0.03], [37.2, 0.5], [37.9, 0.45], [38.3, 0.03],
    [39.6, 0.3], [40.0, 0.05], [41.3, 0.35], [41.7, 0.0], [43.9, 0.12],
    [59.3, 0.1], [59.7, -0.16], [60.4, -0.05],
    [64.6, 0], [65.4, 0.2], [65.9, 0.55], [66.1, 0.78], [66.4, 0.6], [67.2, 0.05], [69.6, 0], [70.1, -0.12],
    [TM.collapse + 1.6, -0.12], [TM.collapse + 2.0, -0.25], [TM.collapse + 2.4, -0.7], [TM.collapse + 2.75, -0.25], [TM.collapse + 3.4, 0.3],
    [91.0, 0.3], [91.6, 0.0], [97.5, 0],
  ]),
  sq: T([
    [0, 1], [11.8, 1], [12.5, 0.76], [12.75, 1.12, 'out'], [13.2, 1], [16.3, 1], [16.45, 0.84], [16.65, 1.15], [17.2, 1.04], [17.32, 0.68, 'out'], [17.6, 1.07], [17.85, 0.97], [18.1, 1],
    [34.5, 1], [34.9, 0.82], [35.15, 1.06], [35.98, 0.74, 'out'], [36.3, 1.04], [36.6, 1],
    [37.2, 0.86], [37.9, 0.9], [38.3, 1], [39.55, 0.85], [39.95, 1.08], [40.3, 1], [41.25, 0.85], [41.6, 1.08], [42.0, 1],
    [59.3, 1], [59.5, 1.07], [59.9, 0.95], [60.3, 1],
    [65.4, 1], [65.95, 0.72], [66.1, 0.58, 'out'], [66.5, 0.9], [67.2, 1], [70.1, 0.96],
    [81.5, 0.96], [82.5, 0.88], [TM.collapse + 1.6, 0.86], [TM.collapse + 2.0, 0.8], [TM.collapse + 2.4, 1.05], [TM.collapse + 2.75, 0.7, 'out'], [TM.collapse + 3.2, 0.82],
    [91.0, 0.82], [91.6, 1], [97, 1],
  ]),
  armL: T([
    [0, [0.1, 0.3]], [11.8, [0.1, 0.3]], [12.5, [0.95, 0.25]], [13.3, [0.6, 0.35]], [16.3, [0.6, 0.35]], [16.7, [-0.4, 1.05]], [17.3, [-0.25, 0.9]], [18.5, [-0.1, 0.7]], [20, [0.05, 0.45]],
    [34.5, [0.05, 0.45]], [34.9, [0.9, 0.3]], [36.0, [-0.3, 0.9]], [36.5, [0.0, 0.5]], [39.6, [0.7, 0.3]], [39.95, [-0.6, 0.8]], [40.5, [0.1, 0.4]], [41.3, [0.7, 0.3]], [41.6, [-0.6, 0.8]], [42.3, [0.1, 0.5]], [43.9, [-0.35, 0.85]],
    [59.3, [-0.35, 0.85]], [59.6, [-0.9, 0.5]], [60.4, [-0.4, 0.4]], [64.6, [0.1, 0.4]],
    [65.4, [0.1, 0.4]], [65.95, [-2.5, 0.35]], [66.1, [-1.3, 0.25], 'in'], [66.6, [-0.6, 0.4]], [67.4, [0.1, 0.4]],
    [69.6, [0.1, 0.4]], [70.1, [0.95, 0.55]], [81.5, [0.95, 0.55]], [82.0, [1.15, 0.7]],
    [TM.collapse + 2.25, [1.15, 0.7]], [TM.collapse + 2.5, [-0.8, 1.2]], [TM.collapse + 3.2, [0.2, 0.1]],
    [91.0, [0.2, 0.1]], [91.6, [0.1, 0.35]],
  ]),
  look: T([
    [0, [0, -0.1]], [9.3, [0, 0]], [9.55, [-0.95, 0]], [9.95, [-0.95, 0]], [10.25, [0.95, 0]], [10.6, [0.95, 0]], [10.9, [0, 0.05]],
    [34.5, [0, 0]], [34.8, [0.9, 0]], [35.7, [0.4, 0]], [36.6, [0, 0]], [37.0, [-0.6, 0.1]],
    [43.9, [0, 0]], [47.6, [0, 0]], [48.4, [-0.9, 0.6]], [51.5, [-0.6, 0.5]], [53.0, [0.3, 0.4]],
    [54.5, [0.3, 0.2]], [59.3, [0.3, 0.2]], [59.5, [0, 0]], [61.0, [0.5, 0.25]], [63.6, [0.7, 0.3]],
    [64.6, [0.3, -0.5]], [66.4, [0, -0.7]], [67.4, [0, 0.4]], [70.1, [0.2, 0.55]], [80.5, [0.2, 0.6]],
    [TM.collapse + 3.2, [0, -0.6]], [89.5, [0, -0.5]], [90.2, [0.25, 0.4]], [92, [0.5, 0.3]], [97, [0.4, 0.2]],
  ]),
  expr: exprTrack([
    [0, 'neutral'], [10.9, 'confident', 0.4], [12.2, 'aggressive'], [16.55, 'roar'], [17.7, 'aggressive', 0.5],
    [34.6, 'roar'], [36.2, 'aggressive'], [37.1, 'strain'], [38.0, 'confident'], [39.6, 'roar'], [40.2, 'aggressive'], [41.3, 'roar'], [41.9, 'confident'], [43.6, 'aggressive'],
    [48.4, 'curious', 0.8], [52.5, 'alarmed', 0.5], [54.3, 'shocked', 0.2], [56.0, 'alarmed', 0.6],
    [59.35, 'shocked', 0.15], [61.0, 'scared', 0.5], [64.6, 'aggressive', 0.4], [66.0, 'roar', 0.1], [67.0, 'aggressive'],
    [70.1, 'strain', 0.4], [72.0, 'aggressive', 0.6], [80.5, 'alarmed', 0.2], [81.4, 'strain', 0.3],
    [TM.collapse + 2.35, 'shocked', 0.1], [TM.collapse + 3.2, 'defeated', 0.8], [90.2, 'scared', 0.6], [92.0, 'worried'],
  ]),
  vis: T([[8.55, 0], [8.95, 1, 'out'], [97.5, 1], [99.4, 0]]),
};

// ================================================================ YELLOW
const yLane = (u) => frontPoint(u, 0, 0.36 + 1.6 * Math.exp(-Math.pow((u - 0.5) / 0.11, 2)));
const NET_PASSES = [
  // [t0, t1, uFrom, uTo, curves revealed]
  [70.0, 70.8, 0.04, 0.96, [0, 3]],
  [70.85, 71.6, 0.96, 0.04, [1, 4]],
  [71.65, 72.4, 0.04, 0.96, [2, 6]],
  [72.45, 73.1, 0.96, 0.04, [5]],
];
const TOP_PASS = [73.35, 74.05, 0.04, 0.96, [7]];
const Y = {
  pos: T([
    [0, V(2.8, 0, -48)], [18.3, V(2.8, 0, -48)],
    [19.3, V(0.5, 0, -30), 'out2'], [20.15, V(3.2, 0, -17), 'io'], [21.0, V(1.0, 0, -6.5), 'io'],
    [21.55, V(-1.45, 0, -1.6), 'io'], [22.15, V(0.9, 0, -0.9), 'io'], [22.55, V(2.75, 1.0, 1.0), 'out2'], [22.95, V(2.35, 0, 0.2), 'in2'],
    // interaction
    [34.9, V(2.35, 0, 0.2)], [35.15, V(0.6, 0, -1.4), 'out'], [35.45, V(-1.6, 0, -1.75), 'out'],
    [38.9, V(-1.6, 0, -1.75)], [39.15, V(-0.3, 0, -0.25), 'out'], [39.45, V(1.4, 0, -0.6), 'out'],
    [39.85, V(2.6, 0, -0.8), 'out'], [40.45, V(0.9, 0, -1.4), 'out'], [41.05, V(-2.2, 0, -1.0), 'out'], [41.65, V(-0.4, 0, -1.6), 'out'],
    [42.25, V(2.4, 0, -0.7), 'out'], [42.8, V(1.0, 0, -0.9), 'out'], [43.35, V(1.45, 0, -0.15), 'out'],
    // reaction to the Z: behind green
    [59.4, V(1.45, 0, -0.15)], [60.0, V(-0.4, 0, -0.35), 'out'],
    [61.0, V(-0.4, 0, -0.35)], [62.0, V(1.5, 0, -0.1)], [63.6, V(2.75, 0, -0.35)],
    [69.3, V(2.75, 0, -0.35)], [69.95, [yLane(0.04).x, 0, yLane(0.04).z], 'io'],
    // 70-74.3 procedural (network runs)
    [74.35, V(3.3, 0, -3.05)], [80.5, V(3.3, 0, -3.05)],
    // collapse: tries to reconnect, then is forced back
    [81.9, V(3.3, 0, -3.05)], [82.5, V(1.6, 0, -1.55)], [83.1, V(2.2, 0, -1.75)], [83.6, V(1.3, 0, -1.5)],
    [TM.collapse + 1.0, V(1.6, 0, -1.6)], [TM.collapse + 1.3, V(0.9, 0, -1.45)], [TM.collapse + 2.2, V(1.1, 0, -1.5)], [TM.collapse + 2.7, V(1.9, 0, -1.0), 'out'], [TM.collapse + 3.3, V(1.95, 0, -1.9)],
    // retreat (right side, hesitant)
    [91.2, V(1.95, 0, -1.9)], [91.8, V(2.6, 0, -2.6)], [92.3, V(2.7, 0, -2.9)], [93.0, V(3.0, 0, -5.5)], [93.5, V(3.0, 0, -6.0)], [94.3, V(3.0, 0, -11)], [94.8, V(3.05, 0, -11.6)], [97.5, V(3.1, 0, -30)],
  ]),
  yawT: T([
    [0, 0], [59.4, 0], [59.6, -0.6], [60.0, -0.2],
    [54.3, 0], [54.9, -1.9], [59.2, -1.9], [59.45, 0],
    [91.2, 0], [92.3, -0.5], [92.6, 0.6], [93.5, 0.6], [93.8, -0.6], [94.8, 0.5], [95.5, -0.4], [97.5, 0],
  ]),
  pitch: T([[0, 0], [22.45, 0.25], [22.95, -0.05], [23.3, 0]]),
  sq: T([[0, 1], [22.3, 0.85], [22.5, 1.12], [22.95, 0.78, 'out'], [23.25, 1.04], [23.5, 1], [59.4, 1], [59.6, 0.92], [60.2, 0.95], [64, 1],
    [TM.collapse + 2.6, 1], [TM.collapse + 2.75, 0.86], [TM.collapse + 3.1, 1]]),
  armL: T([[0, [0.05, 0.25]], [22.4, [-0.6, 1.0]], [23.2, [0.05, 0.3]], [43.3, [-0.5, 0.9]], [59.4, [-0.5, 0.9]], [59.8, [-1.2, 0.25]], [61, [-0.4, 0.2]], [64, [0.05, 0.25]],
    [81.9, [0.05, 0.25]], [82.2, [-0.9, 0.6]], [TM.collapse + 2.4, [-0.9, 0.6]], [TM.collapse + 2.8, [0.1, 0.15]]]),
  look: T([[0, [0, 0]], [21.6, [-0.6, 0]], [22.4, [0, 0]], [23.6, [-0.7, -0.2]], [25, [0, 0]],
    [43.4, [0, 0]], [48.0, [0, 0]], [48.8, [0.9, 0.55]], [51.5, [0.6, 0.5]], [53.0, [-0.3, 0.4]], [54.5, [-0.3, 0.3]], [59.4, [-0.3, 0.3]], [59.6, [0, 0]],
    [61.0, [-0.6, 0.25]], [64.6, [-0.7, 0.2]], [69.3, [-0.8, 0]], [74.3, [-0.7, 0.3]], [80.5, [-0.7, 0.4]],
    [TM.collapse + 3.3, [-0.5, 0.2]], [90.5, [-0.6, 0.3]], [92.2, [0.9, 0]], [92.5, [-0.9, 0.2]], [93.6, [0.9, 0.1]], [94.0, [-0.8, 0.2]], [95, [0, 0.2]]]),
  expr: exprTrack([
    [0, 'curious'], [19.2, 'happy', 0.4], [21.2, 'cheeky', 0.3], [23.3, 'happy', 0.5],
    [35.0, 'alarmed', 0.1], [35.6, 'cheeky', 0.4], [39.1, 'happy', 0.3], [43.3, 'cheeky', 0.3],
    [48.8, 'curious', 0.6], [52.6, 'alarmed', 0.5], [54.3, 'shocked', 0.2], [56.0, 'scared', 0.8],
    [59.45, 'shocked', 0.15], [60.4, 'scared', 0.5], [64.8, 'worried', 0.6], [69.9, 'aggressive', 0.4], [74.4, 'confident', 0.4],
    [80.5, 'alarmed', 0.3], [82.0, 'strain', 0.3], [TM.collapse + 2.2, 'scared', 0.2], [TM.collapse + 3.5, 'worried', 0.8], [91.5, 'scared', 0.5],
  ]),
  tuck: T([[0, 0], [59.5, 0], [59.8, 1], [62.5, 0.55], [69.3, 0.1], [TM.collapse + 2.2, 0.1], [TM.collapse + 2.8, 0.7], [97, 0.6]]),
  vis: T([[18.25, 0], [18.6, 1, 'out'], [97.5, 1], [99.4, 0]]),
};

// ================================================================ ROD
const R = {
  pos: T([
    [0, V(-2.9, 0, -30)], [23.2, V(-2.9, 0, -30)], [26.4, V(-0.3, 0, -6.0), 'sio'],
    [30.4, V(-0.3, 0, -6.0)], [31.2, V(-0.5, 0, -3.6), 'io'],
    [35.3, V(-0.5, 0, -3.6)], [36.0, V(0.3, 0, -0.9), 'out'],
    [38.4, V(0.3, 0, -0.9)], [38.9, V(-0.9, 0, -2.2), 'io'],
    [43.0, V(-0.9, 0, -2.2)], [43.9, V(0.15, 0, -1.65), 'io'],
    [59.4, V(0.15, 0, -1.65)], [60.2, V(-0.3, 0, -1.2), 'out'],
    [61.0, V(-0.3, 0, -1.2)], [63.6, V(-1.6, 0, -1.25)],
    [69.4, V(-1.6, 0, -1.25)], [70.2, V(-2.6, 0, -1.6)], [70.9, V(-4.0, 0, -2.9)], [71.6, V(-4.0, 0, -4.6)], [73.4, V(-0.2, 0, -3.3)],
  ]),
  // shape channels (pivot space): length, direction angle (0 = horizontal), centre y, bend (z), arch (y), radius
  L: T([
    [0, 1.25], [26.9, 1.25], [28.3, 7.0, 'io'], [29.8, 7.0], [30.35, 1.25, 'out5'], [31.2, 1.25], [31.9, 1.12],
    [35.3, 1.12], [36.0, 1.3], [36.5, 3.6, 'out'], [38.4, 3.6], [38.9, 1.12, 'out5'],
    [39.7, 1.12], [40.1, 3.2, 'out'], [40.4, 1.12, 'out5'], [40.9, 1.12], [41.3, 3.0, 'out'], [41.6, 1.12, 'out5'],
    [42.0, 1.12], [42.4, 2.6, 'out'], [42.7, 1.12, 'out5'], [43.2, 1.12], [43.9, 3.4, 'out'],
    [48.3, 3.4], [49.2, 2.0], [59.3, 2.0], [59.45, 0.6, 'out'], [59.9, 1.12, 'back'],
  ]),
  phi: T([
    [0, 0], [31.2, 0], [31.9, Math.PI / 2], [35.3, Math.PI / 2], [35.8, 0],
    [38.4, 0], [38.9, Math.PI / 2], [39.5, Math.PI / 2], [39.7, 0], [40.6, 0], [40.9, 0.6], [41.6, 0.6], [41.8, Math.PI / 2],
    [43.2, Math.PI / 2], [43.6, 0.12], [59.3, 0.12], [59.6, Math.PI / 2],
  ]),
  bend: T([[0, 0], [28.3, 0], [29.0, 2.0, 'io'], [29.8, 2.0], [30.35, 0, 'out5'], [43.6, 0], [43.9, -0.5]]),
  arch: T([[0, 0], [37.0, 0], [37.3, 1.65, 'out'], [37.85, 1.65], [38.0, 0, 'in'], [38.15, 0.12], [38.3, 0]]),
  rad: T([[0, 0.335], [59.3, 0.335], [59.45, 0.43], [59.9, 0.335]]),
  roll: T([[0, 0], [26.5, 0], [26.75, 0.18], [27.2, 0.0]]),
  look: T([[0, [0.5, 0]], [26.4, [0.6, 0.1]], [27.0, [0, 0]], [30.4, [0, 0]], [31.2, [0.6, 0]], [32.4, [0.6, -0.3]], [33.6, [0.6, -0.2]], [34.4, [0, 0]],
    [48.3, [0, 0]], [48.9, [-0.2, 0.6]], [53.0, [0, 0.4]], [59.4, [0, 0.4]], [59.6, [0, 0]], [61, [0.5, 0.3]], [64, [0.5, 0.2]]]),
  expr: exprTrack([
    [0, 'neutral'], [26.6, 'curious', 0.4], [27.3, 'confident', 0.5], [29.9, 'happy', 0.2], [31.5, 'curious', 0.5],
    [36.4, 'confident', 0.3], [37.2, 'strain', 0.2], [38.2, 'happy', 0.3], [40.0, 'confident', 0.3], [43.5, 'cheeky', 0.4],
    [48.8, 'worried', 0.8], [52.6, 'alarmed', 0.5], [54.3, 'shocked', 0.2], [56.0, 'worried', 0.8],
    [59.4, 'shocked', 0.1], [60.4, 'scared', 0.5], [65.0, 'worried', 0.5], [74.2, 'aggressive', 0.4], [75.7, 'strain', 0.3],
    [80.5, 'alarmed', 0.3], [82.0, 'strain', 0.3], [TM.collapse + 1.2, 'shocked', 0.15], [TM.collapse + 2.4, 'worried', 0.6], [91, 'scared', 0.5],
  ]),
  vis: T([[23.15, 0], [23.5, 1, 'out'], [97.5, 1], [99.4, 0]]),
};

// rod binding (world space)
const BIND = (() => {
  const y1 = 0.62, y2 = 1.3;
  const pts = [];
  const N = 70;
  // lower band, left -> right, wrapping around both ends
  pts.push(frontPoint(0.0, y1, -0.55));
  pts.push(frontPoint(0.0, y1, -0.05));
  for (let i = 0; i <= N; i++) pts.push(frontPoint(0.005 + (i / N) * 0.99, y1, 0.12));
  const lowerEnd = pts.length;
  pts.push(frontPoint(1.0, y1, -0.05));
  pts.push(frontPoint(1.0, y1 + 0.2, -0.5));
  pts.push(frontPoint(1.0, y2 - 0.15, -0.45));
  pts.push(frontPoint(1.0, y2, -0.05));
  for (let i = 0; i <= N; i++) pts.push(frontPoint(0.995 - (i / N) * 0.99, y2, 0.12));
  pts.push(frontPoint(0.0, y2, -0.05));
  pts.push(frontPoint(0.0, y2, -0.55));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const L = cum[cum.length - 1];
  const sLower = (cum[lowerEnd] + pts[lowerEnd].distanceTo(pts[lowerEnd - 1])) / L;
  // face: on the lower band, just left of green
  let fi = 0;
  for (let i = 0; i < lowerEnd; i++) if (Math.abs(pts[i].x + 1.5) < Math.abs(pts[fi].x + 1.5)) fi = i;
  const sFace = cum[fi] / L;
  const at = (s) => {
    const d = clamp(s) * L;
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const k = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return pts[i - 1].clone().lerp(pts[i], k);
  };
  const behind = (s, len) => {
    // straight line behind the wall centre, sampled in step with the band
    const x = (s - 0.5) * len;
    return new THREE.Vector3(x, y1, -3.05);
  };
  return { pts, L, at, sLower, sFace, behind };
})();
function resample(s0, s1, n) {
  const o = [];
  for (let i = 0; i < n; i++) o.push(BIND.at(lerp(s0, s1, i / (n - 1))));
  return o;
}

// ================================================================ ROUND
const O = {
  pos: T([
    [0, V(0, 3.6, -40)], [31.0, V(0, 3.6, -40)], [31.8, V(0, 0, -40), 'in2'],
    [32.1, V(0, 0, -40)], [32.7, V(1.5, 2.3, -20), 'out2'], [33.35, V(2.9, 0, -1.6), 'in2'],
    // bounce over the rod, land between the others
    [38.0, V(2.9, 0, -1.6)], [38.45, V(1.2, 2.2, -1.3), 'out2'], [38.9, V(-0.6, 0, -1.15), 'in2'],
    [40.0, V(-0.6, 0, -1.15)], [40.35, V(0.6, 1.7, -1.6), 'out2'], [40.7, V(1.8, 0, -2.0), 'in2'],
    [41.0, V(1.8, 0, -2.0)], [41.75, V(0.8, 0, -0.45), 'io'],
    [41.9, V(0.8, 0, -0.45)], [42.25, V(1.7, 1.9, -1.0), 'out2'], [42.6, V(2.6, 0, -1.6), 'in2'],
    [43.2, V(2.6, 0, -1.6)], [43.65, V(2.55, 1.25, -0.4), 'out2'], [44.2, V(2.5, 0.6, 0.35), 'in2'],
    [48.6, V(2.5, 0.6, 0.35)], [49.4, V(2.5, 0, 0.35), 'io'],
    [59.4, V(2.5, 0, 0.35)], [60.2, V(1.0, 0, -1.0), 'out'],
    [61.0, V(1.0, 0, -1.0)], [63.6, V(1.6, 0, -1.9)],
    // over the wall (bounce) and wait behind it
    [69.55, V(1.6, 0, -1.9)], [70.05, V(0.9, 2.9, -2.6), 'out2'], [70.5, V(0.5, 0, -3.25), 'in2'], [76.6, V(0, 0, -2.95)],
    [TM.dome0, V(0, 0, -2.95)], [TM.dome1, V(0, 0.656, -2.95)],
    [TM.collapse + 1.3, V(0, 0.656, -2.95)], [TM.collapse + 2.4, V(0, 0, -2.95)], [TM.collapse + 3.4, V(0.9, 0, -1.5), 'out'],
    [91.0, V(0.9, 0, -1.5)], [91.6, V(1.3, 0, -2.3)], [97.5, V(1.7, 0, -44)],
  ]),
  sq: T([
    [0, 1], [31.6, 1.12], [31.8, 0.58, 'out'], [31.98, 1.18, 'out'], [32.2, 0.95], [32.4, 1.08], [33.2, 1.05], [33.35, 0.62, 'out'], [33.55, 1.12], [33.75, 0.95], [33.95, 1],
    [38.0, 1], [38.05, 0.8], [38.2, 1.15], [38.85, 1.08], [38.9, 0.6, 'out'], [39.1, 1.1], [39.3, 1],
    [40.0, 0.78], [40.12, 1.25], [40.65, 1.15], [40.7, 0.52, 'out'], [40.9, 1.08], [41.0, 1],
    [41.9, 0.75], [42.0, 1.28], [42.55, 1.15], [42.6, 0.52, 'out'], [42.8, 1.1], [43.0, 1],
    [43.2, 0.8], [43.3, 1.15], [44.2, 1.1],
    [48.6, 1.1], [49.4, 0.84], [59.4, 0.84], [59.6, 0.7], [61.0, 0.78], [63.6, 0.8], [64.6, 0.92],
    [69.5, 0.75], [69.6, 1.2], [70.45, 1.1], [70.5, 0.6, 'out'], [70.7, 1.0],
    [TM.collapse + 2.4, 1.0], [TM.collapse + 3.4, 0.72], [91.0, 0.72], [91.6, 0.85],
  ]),
  sx: T([[0, 1], [31.8, 1.22], [32.0, 1], [33.35, 1.18], [33.6, 1], [48.6, 1], [49.4, 0.9], [59.4, 0.9], [59.6, 0.82], [64.6, 0.92], [69.5, 1], [TM.collapse + 3.4, 0.85], [91.6, 0.85]]),
  pitch: T([
    [0, 0], [41.0, 0], [41.75, Math.PI * 2, 'io'], [41.76, 0],
    [61.0, 0], [63.6, -Math.PI * 2, 'io'], [63.61, 0],
    [TM.collapse + 2.4, 0], [TM.collapse + 3.4, Math.PI * 2, 'out'], [TM.collapse + 3.41, 0],
    [91.6, 0], [97.5, -Math.PI * 10], ]),
  roll: T([[0, 0], [33.6, 0], [33.9, 0.2], [34.5, 0.2], [34.8, 0]]),
  inflate: T([[0, [1, 1, 1]], [TM.dome0, [1, 1, 1]], [TM.dome1, [3.6, 1.05, 0.82], 'io'], [82.4, [3.6, 1.05, 0.82]], [83.2, [3.65, 0.94, 0.82]],
    [TM.collapse + 1.3, [3.65, 0.94, 0.82]], [TM.collapse + 2.2, [2.6, 0.7, 0.8], 'in'], [TM.collapse + 2.6, [1, 1, 1], 'out']]),
  sag: T([[0, 0], [TM.collapse + 1.3, 0], [TM.collapse + 2.0, 0.55, 'in'], [TM.collapse + 2.5, 0]]),
  faceLift: T([[0, 0], [TM.dome0, 0], [TM.dome1, 0.7], [TM.collapse + 1.8, 0.7], [TM.collapse + 2.6, 0]]),
  look: T([[0, [0, 0]], [33.6, [-0.8, -0.5]], [34.6, [-0.6, -0.4]], [35.5, [-0.4, 0]],
    [44.2, [-0.6, -0.3]], [48.6, [-0.6, -0.3]], [49.4, [0, 0.4]], [54.5, [-0.4, 0.3]], [59.4, [-0.4, 0.3]], [59.6, [0, 0]],
    [61, [-0.4, 0.2]], [64.6, [-0.6, 0.2]], [TM.dome1, [0, 0.3]], [80.5, [0, 0.4]], [TM.collapse + 3.4, [-0.5, 0.3]], [92, [0, 0.2]]]),
  expr: exprTrack([
    [0, 'happy'], [31.7, 'shocked', 0.1], [32.0, 'happy', 0.2], [33.5, 'cheeky', 0.3],
    [38.2, 'happy', 0.2], [39.0, 'cheeky', 0.3], [40.1, 'happy', 0.2], [42.0, 'happy', 0.2], [43.4, 'cheeky', 0.3],
    [49.2, 'worried', 0.8], [52.6, 'alarmed', 0.5], [54.3, 'shocked', 0.2], [56.0, 'worried', 0.8],
    [59.4, 'shocked', 0.1], [60.4, 'scared', 0.5], [64.8, 'worried', 0.5], [70.0, 'happy', 0.2], [70.7, 'confident', 0.4],
    [TM.dome0, 'strain', 0.6], [TM.dome1, 'aggressive', 0.5], [80.5, 'alarmed', 0.3], [82.4, 'strain', 0.3],
    [TM.collapse + 1.4, 'scared', 0.3], [TM.collapse + 3.4, 'defeated', 0.8], [91, 'scared', 0.5],
  ]),
  vis: T([[30.95, 0], [31.0, 1], [97.5, 1], [99.4, 0]]),
};

// ================================================================ Z
const ZP = T([
  [0, V(0, 1.5, -9.0)], [TM.zAdv0, V(0, 1.5, -9.0)], [TM.defend, V(0, 1.5, -6.2), 'sio'], [79.0, V(0, 1.5, -4.7), 'lin'], [TM.contact, V(0, 1.5, -3.92), 'out'],
  [TM.collapse + 1.0, V(0, 1.5, -3.92)], [TM.collapse + 2.6, V(0, 1.5, -3.55), 'io'],
  [TM.zAdv2, V(0, 1.5, -3.55)], [TM.zNear, V(0, 1.45, 1.35), 'sio'],
  [TM.zFinal0, V(0, 1.45, 1.35)], [TM.zFinal1, V(0, 1.95, -2.0), 'io'],
]);
const ZROT = T([
  [0, 0], [TM.zRot0, 0], [TM.zRot1, Math.PI * 2, 'sio'], [TM.zFinal0, Math.PI * 2], [TM.zFinal1, Math.PI * 4, 'sio'],
]);
// energy flow time: speed 1, slowing to 0.3 over the calm-down
function flowTime(t) {
  const a = TM.calm0, b = TM.calm0 + 2.5, k = 0.3;
  if (t < a) return t;
  if (t < b) {
    const u = (t - a) / (b - a);
    return a + (b - a) * (u - (1 - k) * u * u / 2);
  }
  return a + (b - a) * (1 - (1 - k) / 2) + (t - b) * k;
}

// ================================================================ cached trajectories (gait, footfalls, history)
const HZ = 96;
const NS = Math.ceil(DURATION * HZ) + 2;
const CACHE = {};
function rawPos(k, t) {
  if (k === 'yellow') {
    // network runs: along the wall's front, then the top edge
    for (const [t0, t1, u0, u1] of NET_PASSES) {
      if (t >= t0 && t <= t1) {
        const u = lerp(u0, u1, EASE.sio((t - t0) / (t1 - t0)));
        const p = yLane(u);
        return [p.x, Math.abs(Math.sin(((t - t0) / (t1 - t0)) * Math.PI * 5)) * 0.08, p.z];
      }
    }
    for (let i = 0; i < NET_PASSES.length - 1; i++) {
      const a = NET_PASSES[i], b = NET_PASSES[i + 1];
      if (t > a[1] && t < b[0]) { const p = yLane(a[3]); return [p.x, 0, p.z]; }
    }
    const [t0, t1, u0, u1] = TOP_PASS;
    const last = NET_PASSES[NET_PASSES.length - 1];
    if (t > last[1] && t < t0) {
      // jump onto the top of the wall
      const u = clamp((t - last[1]) / (t0 - last[1]));
      const a = yLane(last[3]), b = frontPoint(u0, 0, -0.2);
      return [lerp(a.x, b.x, u), Math.sin(u * Math.PI) * 0.6 + EASE.out(u) * (FORT.hS + 0.15), lerp(a.z, b.z, u)];
    }
    if (t >= t0 && t <= t1) {
      const u = lerp(u0, u1, EASE.sio((t - t0) / (t1 - t0)));
      const p = frontPoint(u, 0, -0.2);
      const top = (u > 0.31 && u < 0.69 ? FORT.hC : FORT.hS) + 0.15;
      return [p.x, top, p.z];
    }
    if (t > t1 && t < 74.35) {
      const u = clamp((t - t1) / (74.35 - t1));
      const a = frontPoint(u1, 0, -0.2);
      return [lerp(a.x, 3.3, u), (FORT.hS + 0.15) * (1 - EASE.in(u)) + Math.sin(u * Math.PI) * 0.35, lerp(a.z, -3.05, u)];
    }
  }
  const P = { green: G, yellow: Y, rod: R, round: O }[k].pos.at(t);
  return P;
}
function buildCache() {
  for (const k of ['green', 'yellow', 'rod', 'round']) {
    const x = new Float32Array(NS), y = new Float32Array(NS), z = new Float32Array(NS), ph = new Float32Array(NS), sp = new Float32Array(NS);
    const falls = [];
    let phase = 0;
    const stride = { green: 1.25, yellow: 0.8, rod: 0.9, round: 1.4 }[k];
    for (let i = 0; i < NS; i++) {
      const t = i / HZ;
      const p = rawPos(k, t);
      x[i] = p[0];
      y[i] = p[1];
      z[i] = p[2];
      if (i > 0) {
        const v = Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]) * HZ;
        sp[i] = v;
        if (y[i] < 0.04 && v > 0.12) {
          const f = Math.min(v / stride, k === 'green' ? 4.2 : 5.5);
          const before = Math.floor(phase / Math.PI);
          phase += f * Math.PI * 2 / HZ;
          if (Math.floor(phase / Math.PI) !== before) falls.push([t, x[i], z[i], Math.min(1, v / 6)]);
        }
      }
      ph[i] = phase;
    }
    CACHE[k] = { x, y, z, ph, sp, falls };
  }
}
buildCache();
function cacheAt(k, t) {
  const c = CACHE[k];
  const f = clamp(t * HZ, 0, NS - 1.001);
  const i = Math.floor(f), u = f - i;
  return {
    x: lerp(c.x[i], c.x[i + 1], u), y: lerp(c.y[i], c.y[i + 1], u), z: lerp(c.z[i], c.z[i + 1], u),
    ph: lerp(c.ph[i], c.ph[i + 1], u), sp: lerp(c.sp[i], c.sp[i + 1], u),
  };
}
export function history(k, t) {
  const c = cacheAt(k, Math.max(0, t));
  return [c.x, c.y, c.z];
}
// velocity (smoothed) for lean / yaw
function vel(k, t, w = 0.12) {
  const a = cacheAt(k, t - w), b = cacheAt(k, t + w);
  return [(b.x - a.x) / (2 * w), (b.y - a.y) / (2 * w), (b.z - a.z) / (2 * w)];
}
export const FOOTFALLS = () => Object.fromEntries(Object.entries(CACHE).map(([k, c]) => [k, c.falls]));

// ================================================================ assembling the frame
const NEON_ORDER = FRAMES.map((z, i) => i); // 0 = mouth .. 8 = far end
function frameIntensity(t) {
  const out = [];
  for (let i = 0; i < FRAMES.length; i++) {
    // opening: faint outline, then lit from the far end towards the foreground
    const order = FRAMES.length - 1 - i;
    const tOn = TM.wallsGo + order * 0.4;
    let I = 0.035 + (i === 0 ? 0.03 : 0);
    const on = smooth(tOn, tOn + 0.35, t);
    const flick = t > tOn && t < tOn + 0.35 ? 0.55 + 0.45 * Math.sign(Math.sin(t * 90 + i * 3)) : 1;
    I = lerp(I, 1, on) * (on > 0 && on < 1 ? flick : 1);
    // beams: violet drops low
    I *= lerp(1, 0.22, smooth(TM.dimDown, TM.dimDown + 1.0, t)) ;
    // after the Z appears the corridor returns, a little lower
    I *= t > TM.collide ? lerp(1, 0.75 / 0.22, smooth(TM.collide + 0.3, TM.collide + 2.5, t)) : 1;
    // end: dims from the far end towards the foreground
    const dOrder = FRAMES.length - 1 - i;
    const dOff = TM.dim0 + dOrder * 0.32;
    I *= lerp(1, 0.06, smooth(dOff, dOff + 1.2, t));
    void NEON_ORDER;
    out.push(I);
  }
  return out;
}

function gaitState(k, S, t, opts = {}) {
  const c = cacheAt(k, t);
  S.x = c.x; S.y = c.y; S.z = c.z;
  const run = clamp(c.sp / (opts.full || 4));
  S.legPhase = c.ph;
  S.legAmp = c.y < 0.04 ? Math.min(0.75, c.sp * 0.22) : 0;
  S.tuckLegs = clamp(c.y * 2.5);
  // bob
  if (c.y < 0.04) S.y += Math.abs(Math.sin(c.ph)) * 0.06 * run;
  return { c, run };
}

const _v = new THREE.Vector3();
export function direct(t) {
  const F = { chars: {}, movers: [] };
  const tf = freezeT(t); // procedural time (stops while the world is frozen)
  const frozen = t > TM.freeze && t < TM.launch + 1.2;
  const falls = FOOTFALLS();

  // ------------------------------------------------ corridor light
  const lineHead = lerp(-DEPTH + 7, 3, EASE.in2(lin(TM.lineGo, TM.lineEnd, t)));
  const neonLevel = frameIntensity(t);
  const rip = [];
  for (const k of ['green', 'yellow', 'rod', 'round']) {
    for (const f of falls[k]) {
      const d = t - f[0];
      if (d > 0 && d < 0.7 && rip.length < 4) rip.push([f[1], f[2], 0.15 + d * 1.1, (1 - d / 0.7) * 0.6 * f[3]]);
    }
  }
  // impacts with bigger ripples
  const bigHits = [[TM.greenLand, -1.7, 0.62, 1.4], [TM.roundHit, 0, -40, 1.2], [TM.roundLand, 2.9, -1.6, 1], [TM.slam, 0, -1.6, 2.5], [TM.yellowLand, 2.35, 0.2, 0.8]];
  for (const [t0, x, z, a] of bigHits) {
    const d = t - t0;
    if (d > 0 && d < 1.2) rip.unshift([x, z, 0.2 + d * 3.2, (1 - d / 1.2) * a]);
  }
  F.corridor = {
    frameI: neonLevel,
    railI: smooth(TM.wallsEnd - 0.6, TM.wallsEnd, t) * neonLevel[2],
    dim: lerp(1, 0.25, smooth(TM.dim0 + 0.5, TM.dim1 + 1, t)),
    amb: smooth(TM.wallsGo, TM.wallsEnd, t),
    revHead: t < TM.lineGo ? -DEPTH : lineHead,
    lineHead: t < TM.lineGo ? -DEPTH : lineHead,
    lineI: (t < TM.lineGo ? 0 : 1.6) * lerp(1, 0.35, smooth(TM.wallsEnd, TM.wallsEnd + 2, t)) * lerp(1, 0.25, smooth(TM.dimDown, TM.dimDown + 1, t)) * lerp(1, 0.1, smooth(TM.dim0, TM.dim1, t)),
    lineGlow: (t < TM.lineGo ? 0 : 1) * lerp(1, 0.3, smooth(TM.wallsEnd, TM.wallsEnd + 2, t)),
    ripples: rip.slice(0, 6),
    lights: [],
  };

  // ------------------------------------------------ characters
  // GREEN
  {
    const S = base();
    const { c, run } = gaitState('green', S, t, { full: 6 });
    S.yaw = G.yaw.at(t);
    S.pitch = G.pitch.at(t);
    S.sq = G.sq.at(t) * (1 + Math.sin(tf * 2.1) * 0.012 * (1 - run));
    const arm = G.armL.at(t);
    const swing = Math.sin(c.ph) * 0.7 * run;
    S.armL = [arm[0] + swing, arm[1]];
    S.armR = [arm[0] - swing, arm[1]];
    S.look = G.look.at(t);
    S.E = G.expr(t);
    S.vis = G.vis.at(t);
    const hits = [[TM.greenLand + 0.08, 2.4], [35.98, 1.6], [TM.slam, 2.8], [TM.collapse + 2.75, 2.2], [39.95, 1.2], [41.55, 1.2]];
    const ff = falls.green.filter((f) => f[0] > t - 1.5 && f[0] <= t).map((f) => [f[0], 0.5 * f[3] + 0.15]);
    S.spikeAmp = frozen ? 0 : bump(tf, hits.concat(ff), 0.32) * 0.5 + (t > 81.5 && t < TM.collapse + 2.3 ? 0.25 : 0);
    S.extra = { spikeLen: t > TM.collapse + 2.4 && t < 91 ? 0.82 : 1 };
    S.tf = tf;
    // green pops in at the vanishing point
    if (t < TM.greenIn + 0.4) S.sq *= 0.85 + 0.15 * EASE.back(lin(TM.greenIn - 0.1, TM.greenIn + 0.4, t));
    F.chars.green = S;
  }
  // YELLOW
  {
    const S = base();
    const { c } = gaitState('yellow', S, t, { full: 5 });
    const v = vel('yellow', t, 0.08);
    const hv = Math.hypot(v[0], v[2]);
    // head leads; body tilts into the direction of travel
    const travelYaw = hv > 0.4 ? clamp(Math.atan2(v[0], Math.max(v[2], -hv)) * 0.35, -0.7, 0.7) : 0;
    S.yaw = Y.yawT.at(t) + travelYaw * clamp(hv / 3);
    S.roll = clamp(-v[0] * 0.035, -0.32, 0.32);
    S.pitch = Y.pitch.at(t) + clamp(-v[2] * 0.02, -0.15, 0.25);
    S.sq = Y.sq.at(t) * (1 + Math.sin(tf * 2.6 + 1) * 0.01);
    const arm = Y.armL.at(t);
    const sw = Math.sin(c.ph) * 0.5 * clamp(hv / 3);
    S.armL = [arm[0] + sw, arm[1]];
    S.armR = [arm[0] - sw, arm[1]];
    S.look = Y.look.at(t);
    S.E = Y.expr(t);
    S.vis = Y.vis.at(t);
    const netPass = (t > NET_PASSES[0][0] - 0.1 && t < TOP_PASS[1] + 0.3) || (t > 82.0 && t < TM.collapse + 1.4);
    S.extra = {
      tuck: Y.tuck.at(t),
      flagGlow: netPass ? 1 : t > 74.3 && t < TM.collapse + 1.6 ? 0.55 + 0.25 * Math.sin(t * 9) : 0,
    };
    if (frozen) {
      S.roll = 0.3; // caught mid-dart
      S.yaw = -0.25;
    }
    S.tf = t > TM.freeze && t < 48.0 ? TM.freeze : t >= 48.0 && t < TM.launch + 1.2 ? TM.freeze + (t - 48.0) * 0.25 : t;
    F.chars.yellow = S;
  }
  // ROD
  {
    const S = base();
    const rodMode = t >= 73.9 && t < TM.collapse + 1.85 ? 'bind' : 'free';
    S.vis = R.vis.at(t);
    S.look = R.look.at(t);
    S.E = R.expr(t);
    S.tf = tf;
    if (rodMode === 'free') {
      let { c } = gaitState('rod', S, t, { full: 3 });
      // after the binding snaps: on the floor where its face was
      if (t >= TM.collapse + 1.85) {
        const fp = BIND.at(BIND.sFace);
        const tt = t - (TM.collapse + 1.85);
        const back = T([[0, [fp.x, fp.z]], [1.2, [fp.x - 0.15, fp.z + 0.35]], [91 - TM.collapse - 1.85, [fp.x - 0.15, fp.z + 0.35]], [92.5 - TM.collapse - 1.85, [-1.9, -2.6]], [97.5 - TM.collapse - 1.85, [-1.9, -34]]]).at(tt);
        S.x = back[0];
        S.z = back[1];
        S.y = Math.max(0, (0.62 - 0.38 - 0.18) * (1 - EASE.in2(clamp(tt / 0.35))));
        const v = Math.hypot(back[0] - fp.x, back[1] - fp.z);
        S.legPhase = v * 9;
        S.legAmp = tt > 0.4 ? 0.35 : 0;
        c = { ph: S.legPhase };
      }
      const L = t >= TM.collapse + 1.85 ? 1.0 : R.L.at(t);
      const phi = t >= TM.collapse + 1.85 ? 0 : R.phi.at(t);
      const vert = Math.pow(Math.sin(phi), 2);
      const cy = lerp(0.18, 0.16 + L / 2, vert);
      const bend = R.bend.at(t), arch = R.arch.at(t);
      const dx = Math.cos(phi), dy = Math.sin(phi);
      const path = [];
      const N = 9;
      for (let i = 0; i < N; i++) {
        const s = (i / (N - 1)) * 2 - 1;
        const w = 1 - s * s;
        path.push([dx * s * L / 2, cy + dy * s * L / 2 + arch * w, bend * w]);
      }
      S.extra = { path, rad: R.rad.at(t), vert, faceU: 0.5 + 0.27 * vert, armY: cy, faceYaw: 0 };
      S.roll = R.roll.at(t);
      S.armL = [Math.sin(c.ph) * 0.3, 0.3];
      S.armR = [-Math.sin(c.ph) * 0.3, 0.3];
      S.sq = 1;
    } else {
      // binding: root at the origin, path in pivot space (world - hip)
      S.x = 0; S.y = 0; S.z = 0;
      const hip = 0.38;
      const ct = t - TM.collapse;
      let pts;
      const N = 64;
      if (t < 74.9) {
        // elongates behind the wall
        const len = lerp(1.2, 7.4, EASE.io(lin(74.0, 74.9, t)));
        pts = [];
        for (let i = 0; i < N; i++) pts.push(BIND.behind(i / (N - 1), len));
      } else if (t < 75.7) {
        // ends wrap round the outside and through the gaps, onto the front
        const u = EASE.io(lin(74.9, 75.7, t));
        const tgt = resample(0, BIND.sLower, N);
        pts = tgt.map((p, i) => BIND.behind(i / (N - 1), 7.4).lerp(p, u));
      } else {
        let s0 = 0, s1 = lerp(BIND.sLower, 1, EASE.io(lin(76.3, 77.2, t)));
        // slipping: one end recoils, then the other
        if (ct > 1.2) s0 = lerp(0, BIND.sFace - 0.02, EASE.out5(lin(1.2, 1.38, ct)));
        if (ct > 1.5) s1 = lerp(s1, BIND.sFace + 0.02, EASE.out5(lin(1.5, 1.68, ct)));
        pts = resample(s0, s1, N);
        S.extra = { faceU: clamp((BIND.sFace - s0) / Math.max(1e-3, s1 - s0)) };
      }
      const faceU = S.extra.faceU ?? 0.5 - (BIND.sFace > 0 ? 0 : 0);
      const tight = lerp(0.335, 0.24, smooth(75.7, 76.1, t)) - 0.04 * smooth(82.2, 82.8, t) + 0.1 * smooth(TM.collapse + 1.5, TM.collapse + 1.8, t);
      const faceAt = t < 75.7 ? 0.5 : faceU;
      S.extra = { path: pts.map((p) => [p.x, p.y - hip, p.z]), rad: Math.min(0.335, tight), vert: 0, faceU: faceAt, faceOff: [0, 0, 0.0], armY: 0.62 - hip };
      S.noLimbs = true;
    }
    F.chars.rod = S;
  }
  // ROUND
  {
    const S = base();
    gaitState('round', S, t, { full: 4 });
    S.legAmp *= 0.6;
    S.sq = O.sq.at(t);
    S.sx = O.sx.at(t);
    S.pitch = O.pitch.at(t);
    S.roll = O.roll.at(t);
    S.look = O.look.at(t);
    S.E = O.expr(t);
    S.vis = O.vis.at(t);
    S.armL = [-0.3 + Math.sin(tf * 3) * 0.1, 0.55];
    S.armR = [-0.3 - Math.sin(tf * 3) * 0.1, 0.55];
    const domeOn = t > TM.dome0 - 0.1 && t < TM.collapse + 2.6;
    S.extra = { inflate: O.inflate.at(t), sag: O.sag.at(t), faceLift: O.faceLift.at(t), sweat: t > 59 ? 1 : 0 };
    S.noLimbs = domeOn && t > TM.dome0 + 0.5;
    const hits = [[TM.roundHit, 1.6], [TM.roundLand, 1.4], [38.9, 1], [40.7, 1], [42.6, 1], [70.5, 1]];
    S.spikeAmp = frozen ? 0 : bump(tf, hits, 0.25) * 0.6;
    S.tf = tf;
    S.shadowScale = domeOn ? 1.6 : 1;
    F.chars.round = S;
    F.clipCeil = t > TM.roundIn - 0.1 && t < TM.roundIn + 1.5;
  }

  // ------------------------------------------------ beams
  const tau = t - TM.launch;
  const bVis = t > TM.points && t < TM.collide + 0.1 ? 1 : 0;
  const burstK = t > TM.collide ? Math.exp(-(t - TM.collide) / 0.35) * smooth(TM.collide - 0.02, TM.collide + 0.06, t) : 0;
  F.beams = {
    vis: bVis,
    src: t < TM.points ? 0 : smooth(TM.points, TM.points + 0.5, t) * (1 - smooth(TM.launch + 0.6, TM.launch + 1.6, t) * 0.75) * (t > TM.collide ? 0 : 1),
    oval: smooth(TM.oval, TM.oval + 0.8, t),
    tau,
    spiral: smooth(BEAM.TA - 0.6, BEAM.TA + 0.6, tau),
    burst: burstK,
    burstGrow: clamp((t - TM.collide) / 0.9),
  };
  const lights = [];
  if (bVis && tau > -0.2) {
    const pl = beamHead(-1, tau, new THREE.Vector3()), pr = beamHead(1, tau, new THREE.Vector3());
    const k = smooth(TM.launch - 0.3, TM.launch + 0.5, t);
    lights.push({ p: [pl.x, pl.y, pl.z], c: [0.85, 0.75, 1.0], i: 3.2 * k, fg: 3 });
    lights.push({ p: [pr.x, pr.y, pr.z], c: [0.2, 0.55, 1.0], i: 3.2 * k, fg: 3 });
  } else if (t > TM.points && t < TM.launch) {
    const k = smooth(TM.points, TM.points + 0.5, t);
    lights.push({ p: [-0.4, 1.42, -50], c: [0.85, 0.75, 1.0], i: 3 * k, fg: 2 });
    lights.push({ p: [0.4, 1.42, -50], c: [0.2, 0.55, 1.0], i: 3 * k, fg: 2 });
  }

  // ------------------------------------------------ Z
  const zp = ZP.at(t);
  const zVis = t > TM.collide + 0.04 ? 1 : 0;
  const calm = smooth(TM.calm0, TM.calm0 + 2.5, t);
  F.z = {
    vis: zVis,
    p: zp,
    rotY: ZROT.at(t),
    intensity: lerp(2.6, 1.0, smooth(TM.collide, TM.collide + 1.6, t)) * (1 + 0.15 * smooth(TM.dim0, TM.dim1, t)),
    flowT: flowTime(t),
    calm,
    particles: lerp(1, 0.55, calm),
    halo: 1,
  };
  if (zVis) {
    const zi = lerp(3.2, 1.6, smooth(TM.collide, TM.collide + 1.5, t)) * (t > TM.dim0 ? lerp(1, 1.3, smooth(TM.dim0, TM.dim1, t)) : 1);
    lights.push({ p: [zp[0], zp[1], zp[2] + ZD / 2 + 0.7], c: [0.55, 0.5, 1.0], i: zi, fg: 3.2 });
  }
  if (burstK > 0.01) lights.push({ p: [BEAM.C.x, BEAM.C.y, BEAM.C.z + 0.5], c: [1, 0.9, 1], i: burstK * 14, fg: 2 });
  // green's slam lights the floor
  const slamK = t > TM.slam ? Math.exp(-(t - TM.slam) / 0.3) : 0;
  if (slamK > 0.02 && lights.length < 4) lights.push({ p: [0, 0.3, -1.6], c: [0.7, 0.5, 1.0], i: slamK * 5, fg: 2 });
  F.corridor.lights = lights.slice(0, 4);
  F.movers = lights.slice(0, 4);

  // ------------------------------------------------ fortress
  const ct = t >= TM.collapse ? t - TM.collapse : -1;
  const net = [];
  for (let i = 0; i < 8; i++) net.push(0);
  for (const [t0, t1, u0, u1, cs] of [...NET_PASSES, TOP_PASS]) {
    const k = EASE.sio(lin(t0, t1, t));
    for (const c of cs) net[c] = Math.max(net[c], t > t0 ? (u1 > u0 ? lin(u0, u1, lerp(u0, u1, k)) : lin(u0, u1, lerp(u0, u1, k))) : 0);
  }
  const cracks = [
    smooth(TM.crack1, TM.crack1 + 0.9, t), smooth(TM.crack2, TM.crack2 + 0.8, t),
    smooth(82.0, 82.9, t), smooth(82.3, 83.2, t), smooth(83.0, 83.9, t), smooth(83.2, 84.1, t),
  ];
  F.fortress = {
    vis: t > TM.slam - 0.2 && t < TM.zFinal0 ? 1 : 0,
    rise: [lin(68.0, 69.5, t), lin(TM.rise0, TM.riseC, t), lin(68.2, 69.7, t)],
    outline: smooth(TM.slam + 0.15, TM.slam + 0.45, t) * (1 - smooth(69.4, 70.2, t)),
    shockR: (t - TM.slam) * 5.5,
    shockA: t > TM.slam ? Math.exp(-(t - TM.slam) / 0.45) : 0,
    net,
    netFlicker: t > 82.6,
    netBreak: ct > 0 ? smooth(0.9, 2.1, ct) : t > 83.2 ? 0.08 : 0,
    cracks,
    vib: smooth(81.2, 82.2, t) * 0.6 + smooth(82.8, 84.4, t) * 0.8,
    glow: smooth(81.0, 84.4, t) * 0.8,
    collapseT: ct,
    dissolve: 1,
  };

  // ------------------------------------------------ global light + overlay
  const vl = Math.max(0.2, neonLevel[2]) * (t < TM.wallsEnd ? smooth(TM.wallsGo, TM.wallsEnd, t) : 1);
  const endDim = lerp(1, 0.15, smooth(TM.dim0, TM.dim1, t));
  F.lights = {
    hemi: 0.55 * vl * endDim + 0.05,
    key: 2.6 * vl * endDim,
    rim: 2.2 * vl * endDim + 0.1,
    fill: 0.35 * vl * endDim,
    env: 0.45 * vl * endDim + 0.1,
  };
  // pinpoint + travelling line glows
  F.pin = {
    a: smooth(TM.pin, TM.pin + 0.9, t) * (1 - smooth(TM.lineGo + 0.5, TM.lineEnd, t) * 0.75) * (1 - smooth(TM.dimDown, TM.dimDown + 1, t)),
    head: t > TM.lineGo && t < TM.lineEnd + 0.3 ? lineHead : null,
  };
  const flash = t > TM.collide - 0.05 ? Math.exp(-Math.max(0, t - TM.collide - 0.06) / 0.28) * smooth(TM.collide - 0.05, TM.collide + 0.06, t) : 0;
  F.overlay = {
    flash: flash * 0.92 + slamK * 0.08,
    flashColor: [0.85, 0.8, 1.0],
    fade: Math.max(1 - smooth(0.0, 0.6, t), smooth(TM.end - 1.2, TM.end - 0.05, t)),
    word: smooth(TM.word, TM.word + 1.3, t),
    combo: smooth(TM.combo, TM.combo + 1.1, t),
    tag: smooth(TM.tag, TM.tag + 1.1, t),
    wordY: 526, comboY: 582, tagY: 616,
    wordTrack: lerp(1.035, 1, EASE.out(lin(TM.word, TM.word + 2.6, t))),
  };
  F.bloom = 0.62 + burstK * 0.5;
  F.bezelGlow = zVis ? smooth(-2.5, 1.2, zp[2]) * (t < TM.zFinal0 ? 1 : 1 - 0.7 * smooth(TM.zFinal0, TM.zFinal1, t)) * 0.8 : 0;
  F.bezelGlow += burstK * 0.25 + slamK * 0.2;
  return F;
}

function base() {
  return {
    x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sq: 1, sx: 1,
    legPhase: 0, legAmp: 0, tuckLegs: 0, armL: [0, 0.3], armR: [0, 0.3],
    E: { ...EXPR.neutral }, look: [0, 0], blink: 0, vis: 1, spikeAmp: 0, extra: {},
  };
}
void ring; void noise1; void _v;
