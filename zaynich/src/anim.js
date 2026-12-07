// Keyframe tracks, easing, deterministic noise. Everything in the film is a pure function of t.

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (a, b, x) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export const lin = (a, b, x) => clamp((x - a) / (b - a));
export const pulse = (t, t0, a, h, d) => (t < t0 ? 0 : t < t0 + a ? (t - t0) / a : Math.exp(-(t - t0 - a) / d) * 1) * h;

export const EASE = {
  lin: (u) => u,
  io: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  sio: (u) => -(Math.cos(Math.PI * u) - 1) / 2,
  in: (u) => u * u * u,
  in2: (u) => u * u,
  out: (u) => 1 - Math.pow(1 - u, 3),
  out2: (u) => 1 - (1 - u) * (1 - u),
  out5: (u) => 1 - Math.pow(1 - u, 5),
  back: (u) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  },
  backin: (u) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return c3 * u * u * u - c1 * u * u;
  },
  elastic: (u) => (u === 0 || u === 1 ? u : Math.pow(2, -10 * u) * Math.sin((u * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  hold: (u) => (u < 1 ? 0 : 1),
  step: (u) => (u < 1 ? 0 : 1),
};

// keys: [[t, value, ease?], ...]   value: number | number[]
// The ease on key i+1 shapes the segment that ends at key i+1.
export class Track {
  constructor(keys) {
    this.k = keys.slice().sort((a, b) => a[0] - b[0]);
  }
  at(t) {
    const k = this.k;
    if (t <= k[0][0]) return k[0][1];
    const n = k.length;
    if (t >= k[n - 1][0]) return k[n - 1][1];
    let i = 0;
    while (i < n - 2 && t >= k[i + 1][0]) i++;
    const a = k[i], b = k[i + 1];
    const u = (t - a[0]) / (b[0] - a[0] || 1);
    const e = (EASE[b[2] || 'io'] || EASE.io)(clamp(u));
    if (typeof a[1] === 'number') return a[1] + (b[1] - a[1]) * e;
    const out = new Array(a[1].length);
    for (let j = 0; j < out.length; j++) out[j] = a[1][j] + (b[1][j] - a[1][j]) * e;
    return out;
  }
}
export const T = (keys) => new Track(keys);

// deterministic PRNG
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash1(i, s) {
  let h = (i * 374761393 + s * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// smooth 1D value noise in [-1,1]
export function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return (hash1(i, seed) * (1 - u) + hash1(i + 1, seed) * u) * 2 - 1;
}
function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
  let r = 0;
  for (let c = 0; c < 8; c++) {
    const dx = c & 1, dy = (c >> 1) & 1, dz = (c >> 2) & 1;
    const w = (dx ? ux : 1 - ux) * (dy ? uy : 1 - uy) * (dz ? uz : 1 - uz);
    r += w * hash3(ix + dx, iy + dy, iz + dz);
  }
  return r * 2 - 1;
}
export function fbm3(x, y, z, oct = 3) {
  let a = 0.5, f = 1, s = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise3(x * f, y * f, z * f);
    f *= 2.03;
    a *= 0.5;
  }
  return s;
}

// damped oscillation sum for impacts: list of [time, amplitude]
export function ring(t, impacts, freq = 9, decay = 0.35) {
  let s = 0;
  for (const [t0, a] of impacts) {
    const d = t - t0;
    if (d < 0 || d > decay * 8) continue;
    s += a * Math.exp(-d / decay) * Math.sin(d * freq * Math.PI * 2);
  }
  return s;
}
// envelope sum for impacts (decaying, positive)
export function bump(t, impacts, decay = 0.25) {
  let s = 0;
  for (const [t0, a] of impacts) {
    const d = t - t0;
    if (d < 0 || d > decay * 8) continue;
    s += a * Math.exp(-d / decay);
  }
  return s;
}
