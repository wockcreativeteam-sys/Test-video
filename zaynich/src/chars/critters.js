// The four characters. Proportions, colours and features follow the original film's designs:
// green spiky ellipsoid (wet, long spikes), tall fuzzy yellow rod with a tail of flagella,
// dark-pink pitted rod, pale-pink round blob with short spikes.
import * as THREE from 'three';
import { Face, EXPR, fuzzMat, lumpy, limb, Spikes, spikePoint, droplets, blinkAt } from './common.js';
import { rng, clamp } from '../anim.js';

export function defaultState() {
  return {
    x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, sq: 1, sx: 1,
    legPhase: 0, legAmp: 0, tuckLegs: 0,
    armL: [0, 0.25], armR: [0, 0.25],
    E: { ...EXPR.neutral }, look: [0, 0], blink: 0,
    vis: 1, spikeAmp: 0, extra: {},
  };
}

class Critter {
  constructor(o) {
    this.o = o;
    this.root = new THREE.Group();
    this.pivot = new THREE.Group();
    this.pivot.position.y = o.hipY;
    this.root.add(this.pivot);
    this.legs = [];
    this.arms = [];
    this.seed = o.seed || 1;
  }
  addLegs(mat, r, len, footR, spread, foot = [1.1, 0.6, 1.45]) {
    for (const s of [-1, 1]) {
      const l = limb(mat, r, len, footR, foot);
      l.position.set(s * spread, len + r * 0.55 + footR * 0.6, 0);
      l.userData.top = len + r * 0.55 + footR * 0.6;
      this.root.add(l);
      this.legs.push({ s, l });
    }
  }
  addArms(mat, r, len, handR, x, y, z = 0) {
    for (const s of [-1, 1]) {
      const a = limb(mat, r, len, handR);
      a.position.set(s * x, y, z);
      this.pivot.add(a);
      this.arms.push({ s, a });
    }
  }
  applyBase(S, t) {
    this.root.visible = S.vis > 0.001;
    this.root.position.set(S.x, S.y, S.z);
    this.root.rotation.set(0, S.yaw, 0);
    this.pivot.rotation.set(S.pitch, 0, S.roll, 'YXZ');
    const sq = S.sq;
    this.pivot.scale.set(S.sx / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    for (const { s, l } of this.legs) {
      const sw = Math.sin(S.legPhase + (s > 0 ? Math.PI : 0)) * S.legAmp;
      l.rotation.x = sw - S.tuckLegs * 0.5;
      l.rotation.z = s * (0.08 + S.tuckLegs * 0.25);
      // squash shortens the legs a little so the feet stay planted
      l.scale.y = clamp(0.75 + 0.25 * sq, 0.6, 1.2);
    }
    for (const { s, a } of this.arms) {
      const v = s < 0 ? S.armL : S.armR;
      a.rotation.set(v[0], 0, s * v[1]);
      a.visible = !S.noLimbs;
    }
    for (const { l } of this.legs) l.visible = !S.noLimbs;
    if (this.face) this.face.update(S.E, S.look, Math.max(S.blink, blinkAt(t, this.seed)));
  }
}

// ---------------- GREEN ----------------
export class Green extends Critter {
  constructor() {
    super({ hipY: 0.34, seed: 11 });
    const mat = fuzzMat('#4f8f1e', { seed: 3, sheenColor: '#b6f06a', rough: 0.48, clearcoat: 0.35, bump: 3.0, tex: { scale: 22, pits: 0.35 }, sheen: 0.5, env: 0.35 });
    const A = [0.86, 0.62, 0.66];
    const g = new THREE.SphereGeometry(1, 72, 54);
    lumpy(g, 0.06, 2.2, 3.3);
    g.scale(A[0], A[1], A[2]);
    g.computeVertexNormals();
    const body = new THREE.Mesh(g, mat);
    const cy = 0.6;
    body.position.y = cy;
    this.pivot.add(body);
    // face
    const surf = (x, y) => A[2] * Math.sqrt(Math.max(0.02, 1 - (x / A[0]) ** 2 - (y / A[1]) ** 2));
    const browMat = fuzzMat('#3e6420', { seed: 5, rough: 0.6, sheen: 0.4 });
    this.face = new Face({ surf, eyeR: 0.118, eyeX: 0.165, eyeY: 0.1, iris: '#5a3b1c', mouthY: -0.17, mouthW: 0.27, lidMat: mat, browMat, browL: 0.15, mouthScale: 1.1 });
    this.face.group.position.y = cy;
    this.pivot.add(this.face.group);
    // spikes
    const R = rng(77);
    const pts = [];
    while (pts.length < 92) {
      const n = new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1);
      if (n.lengthSq() > 1 || n.lengthSq() < 0.05) continue;
      n.normalize();
      if (n.z > 0.45 && Math.abs(n.x) < 0.62 && n.y < 0.62 && n.y > -0.75) continue; // keep the face clear
      if (n.y < -0.55) continue;
      const p = new THREE.Vector3(n.x * A[0], n.y * A[1] + cy, n.z * A[2]).multiplyScalar(0.97);
      p.y += 0.03 * cy;
      const nn = new THREE.Vector3(n.x / A[0], n.y / A[1], n.z / A[2]).normalize();
      pts.push(spikePoint(p, nn, 0.16 + R() * 0.38, R));
    }
    const sm = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.3, envMapIntensity: 0.3 });
    this.spikes = new Spikes(pts, sm, { c0: '#3f7a1a', c1: '#c6ea8a', base: 0.024, tip: 0.003, curve: 0.1 });
    this.pivot.add(this.spikes.mesh);
    // wet droplets
    const dp = [];
    for (let i = 0; i < 16; i++) {
      const n = new THREE.Vector3(R() * 1.6 - 0.8, R() * 1.4 - 0.5, 0.5 + R() * 0.5).normalize();
      dp.push([new THREE.Vector3(n.x * A[0] * 1.005, n.y * A[1] + cy, n.z * A[2] * 1.005), 0.6 + R() * 0.8]);
    }
    droplets(this.pivot, dp, 0.022);
    this.addArms(mat, 0.045, 0.3, 0.075, 0.76, cy - 0.14, 0.05);
    this.addLegs(mat, 0.075, 0.2, 0.105, 0.3);
    this.radius = 0.9;
    this.height = 1.6;
  }
  apply(S, t) {
    this.applyBase(S, t);
    this.spikes.update(t, S.spikeAmp, S.extra.spikeLen ?? 1);
  }
}

// ---------------- YELLOW ----------------
const FLAG_N = 18, FLAG_SEG = 22;
export class Yellow extends Critter {
  constructor() {
    super({ hipY: 0.2, seed: 23 });
    const mat = fuzzMat('#e7b12a', { seed: 9, sheenColor: '#fff3b0', rough: 0.9, sheen: 1, sheenRough: 0.32, bump: 2.2, tex: { scale: 30, pits: 0.15 } });
    this.mat = mat;
    const r = 0.31, L = 0.98;
    const g = new THREE.CapsuleGeometry(r, L, 16, 40);
    lumpy(g, 0.012, 3, 9);
    const body = new THREE.Mesh(g, mat);
    const cy = r + L / 2;
    body.position.y = cy;
    this.pivot.add(body);
    // fuzz halo
    const R = rng(91);
    const hp = [], hc = [];
    const c0 = new THREE.Color('#f3cf62'), c1 = new THREE.Color('#fff4c4');
    for (let i = 0; i < 2600; i++) {
      const a = R() * Math.PI * 2;
      let y = (R() * 2 - 1) * (L / 2 + r * 0.9);
      let n, p;
      if (Math.abs(y) < L / 2) {
        n = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
        p = n.clone().multiplyScalar(r).setY(y);
      } else {
        const sy = Math.sign(y);
        const v = new THREE.Vector3(Math.cos(a) * R(), 0, Math.sin(a) * R());
        v.y = sy * Math.sqrt(Math.max(0, 1 - v.lengthSq()));
        n = v.normalize();
        p = n.clone().multiplyScalar(r).setY(n.y * r + sy * L / 2);
      }
      if (n.z > 0.55 && p.y > 0.05 && p.y < 0.65 && Math.abs(p.x) < 0.22) continue;
      const len = 0.025 + R() * 0.05;
      const d = n.clone().add(new THREE.Vector3(R() - 0.5, R() * 0.6 - 0.1, R() - 0.5).multiplyScalar(0.9)).normalize();
      hp.push(p.x, p.y + cy, p.z, p.x + d.x * len, p.y + cy + d.y * len, p.z + d.z * len);
      hc.push(c0.r, c0.g, c0.b, c1.r, c1.g, c1.b);
    }
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3));
    hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3));
    this.fuzz = new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55 }));
    this.pivot.add(this.fuzz);
    const surf = (x) => Math.sqrt(Math.max(0.01, r * r - x * x)) * 1.0;
    const browMat = fuzzMat('#c48a14', { seed: 12, rough: 0.9 });
    this.face = new Face({ surf, eyeR: 0.092, eyeX: 0.118, eyeY: 0.36, iris: '#4e3216', mouthY: 0.15, mouthW: 0.17, lidMat: mat, browMat, browL: 0.12, browT: 0.022, eyeSink: 0.3 });
    this.face.group.position.y = cy;
    this.pivot.add(this.face.group);
    this.addArms(mat, 0.042, 0.2, 0.06, 0.31, cy - 0.12, 0.02);
    this.addLegs(mat, 0.062, 0.1, 0.085, 0.14);
    // flagella
    this.flagMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#efe2bf'), roughness: 0.55, emissive: new THREE.Color('#ffd84a'), emissiveIntensity: 0 });
    this.flag = [];
    for (let i = 0; i < FLAG_N; i++) {
      const a = Math.PI + (R() - 0.5) * 2.6; // around the back
      const anchor = new THREE.Vector3(Math.sin(a) * r * 0.85, cy - L / 2 - r * 0.25 + R() * 0.25, Math.cos(a) * r * 0.85);
      const spread = new THREE.Vector3(Math.sin(a) * (0.35 + R() * 0.5), -0.9, Math.cos(a) * 0.4 - 0.35);
      const mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.flagMat);
      this.root.add(mesh);
      this.flag.push({ anchor, spread, len: 0.85 + R() * 0.45, ph: R() * 6.28, mesh, w: 0.008 + R() * 0.006 });
    }
    this.cy = cy;
    this.radius = 0.45;
    this.height = 1.85;
  }
  // hist(dt) -> [x,y,z] world position dt seconds ago
  apply(S, t, hist) {
    this.applyBase(S, t);
    const tuck = S.extra.tuck || 0;
    const energy = S.extra.flagGlow || 0;
    this.flagMat.emissiveIntensity = energy * 2.5;
    const now = [S.x, S.y, S.z];
    const cosY = Math.cos(S.yaw), sinY = Math.sin(S.yaw);
    const pts = [];
    for (let i = 0; i < this.flag.length; i++) {
      const f = this.flag[i];
      pts.length = 0;
      const A = f.anchor;
      // anchor into root space (root carries the yaw)
      for (let k = 0; k <= FLAG_SEG; k++) {
        const s = k / FLAG_SEG;
        const L = f.len * (1 - tuck * 0.55) * s;
        let x = A.x + f.spread.x * L * (1 - tuck * 0.7);
        let y = A.y + this.o.hipY + f.spread.y * L * 0.55;
        let z = A.z + f.spread.z * L * (1 - tuck * 0.5);
        // trailing: where the body was a moment ago (world -> root local)
        const lag = s * 0.32;
        const p = hist(lag);
        let dx = (p[0] - now[0]) * Math.pow(s, 0.85) * 0.95, dy = (p[1] - now[1]) * s * 0.8, dz = (p[2] - now[2]) * Math.pow(s, 0.85) * 0.95;
        const m = Math.hypot(dx, dz), cap = f.len * s * 1.25;
        if (m > cap) {
          dx *= cap / m;
          dz *= cap / m;
        }
        // inverse yaw
        const lx = dx * cosY - dz * sinY, lz = dx * sinY + dz * cosY;
        x += lx;
        z += lz;
        y += dy;
        // wave
        const wv = Math.sin(t * (7 + energy * 6) - s * 9 + f.ph) * 0.045 * s * (1 - tuck * 0.6);
        x += wv * Math.cos(f.ph);
        z += wv * Math.sin(f.ph);
        // lie on the floor (root space: floor at -S.y)
        y = Math.max(y, -S.y + 0.012 + i * 0.0006);
        pts.push(new THREE.Vector3(x, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const g = new THREE.TubeGeometry(curve, FLAG_SEG * 2, f.w, 4, false);
      f.mesh.geometry.dispose();
      f.mesh.geometry = g;
    }
  }
}

// ---------------- ROD (dark pink) ----------------
export class Rod extends Critter {
  constructor() {
    super({ hipY: 0.38, seed: 37 });
    this.r = 0.335;
    const mat = fuzzMat('#c23a5c', { seed: 21, sheenColor: '#ff9cbc', rough: 0.72, sheen: 0.8, bump: 4.0, tex: { scale: 26, pits: 0.9 }, repeat: [3, 1] });
    this.mat = mat;
    this.body = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    this.capA = new THREE.Mesh(new THREE.SphereGeometry(this.r, 32, 24), mat);
    this.capB = new THREE.Mesh(new THREE.SphereGeometry(this.r, 32, 24), mat);
    this.pivot.add(this.body, this.capA, this.capB);
    const browMat = fuzzMat('#8e2240', { seed: 22, rough: 0.8 });
    this.faceR = this.r;
    this.face = new Face({
      surf: (x, y) => this.surf(x, y), eyeR: 0.1, eyeX: 0.125, eyeY: 0.06, iris: '#7a2a1c', mouthY: -0.15, mouthW: 0.17,
      lidMat: mat, browMat, browL: 0.13, browT: 0.024, eyeSink: 0.32,
    });
    this.vert = 1;
    this.pivot.add(this.face.group);
    this.addArms(mat, 0.058, 0.36, 0.08, this.r + 0.01, 0.5, 0);
    this.addLegs(mat, 0.075, 0.12, 0.1, 0.15);
    this.radius = 0.45;
    this.height = 1.9;
  }
  surf(x, y) {
    const r = this.faceR;
    const v = this.vert;
    return Math.sqrt(Math.max(0.005, r * r - x * x * v - y * y * (1 - v))) ;
  }
  // S.extra.path: array of [x,y,z] in pivot space; S.extra.rad; S.extra.faceU; S.extra.vert
  apply(S, t) {
    const path = S.extra.path;
    const rad = S.extra.rad ?? this.r;
    this.vert = S.extra.vert ?? 1;
    this.faceR = rad;
    const pts = path.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]);
    if (len < 0.02) pts[pts.length - 1].y += 0.02;
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const g = new THREE.TubeGeometry(curve, Math.max(24, Math.min(220, Math.round(len * 22))), rad, 22, false);
    this.body.geometry.dispose();
    this.body.geometry = g;
    this.mat.bumpMap.repeat.set(Math.max(1, len * 2.2), 1);
    this.capA.position.copy(pts[0]);
    this.capB.position.copy(pts[pts.length - 1]);
    this.capA.scale.setScalar(rad / this.r);
    this.capB.scale.setScalar(rad / this.r);
    const fp = curve.getPointAt(S.extra.faceU ?? 0.5);
    const off = S.extra.faceOff || [0, 0, 0];
    this.face.group.position.set(fp.x + off[0], fp.y + off[1], fp.z + off[2]);
    this.face.group.rotation.y = S.extra.faceYaw || 0;
    // limbs follow the body's centre
    const mid = curve.getPointAt(0.5);
    const armY = S.extra.armY ?? 0.5;
    for (const { s, a } of this.arms) a.position.set(mid.x + s * (rad + 0.01) * (this.vert * 1 + (1 - this.vert) * 0.6), armY, mid.z);
    for (const { s, l } of this.legs) l.position.set(mid.x + s * 0.15, l.userData.top, mid.z);
    this.applyBase(S, t);
  }
}
export const ROD_IDLE = (h = 1.12) => [[0, 0.16, 0], [0, 0.16 + h / 2, 0], [0, 0.16 + h, 0]];

// ---------------- ROUND (pale pink) ----------------
export class Round extends Critter {
  constructor() {
    super({ hipY: 0.15, seed: 53 });
    const mat = fuzzMat('#e5a092', { seed: 31, sheenColor: '#ffe0d6', rough: 0.8, sheen: 0.9, bump: 3.2, tex: { scale: 24, pits: 0.7 } });
    this.mat = mat;
    const g = new THREE.SphereGeometry(1, 72, 54);
    lumpy(g, 0.05, 2.0, 7.7);
    this.base = g.attributes.position.array.slice();
    this.geo = g;
    this.body = new THREE.Mesh(g, mat);
    this.pivot.add(this.body);
    this.R0 = 0.76;
    this.radii = [this.R0, this.R0 * 1.02, this.R0 * 0.96];
    this.cy = this.R0 * 1.02;
    this.faceDy = 0;
    this.faceDz = 0;
    const browMat = fuzzMat('#c2786a', { seed: 33, rough: 0.8 });
    this.face = new Face({
      surf: (x, y) => this.surf(x, y), eyeR: 0.1, eyeX: 0.2, eyeY: 0.1, iris: '#5f86b8', mouthY: -0.16, mouthW: 0.3,
      lidMat: mat, browMat, browL: 0.15, browT: 0.026, mouthScale: 1.1,
    });
    this.pivot.add(this.face.group);
    const R = rng(55);
    const pts = [];
    while (pts.length < 46) {
      const n = new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1);
      if (n.lengthSq() > 1 || n.lengthSq() < 0.05) continue;
      n.normalize();
      if (n.z > 0.35 && n.y < 0.55 && n.y > -0.6) continue;
      if (n.y < -0.4) continue;
      pts.push({ ...spikePoint(new THREE.Vector3(), n.clone(), 0.07 + R() * 0.07, R), dir: n });
    }
    const sm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
    this.spikes = new Spikes(pts, sm, { c0: '#d78c7e', c1: '#ffe6dc', base: 0.014, tip: 0.002, curve: 0.02 });
    this.pivot.add(this.spikes.mesh);
    // sweat beads
    this.dropGroup = new THREE.Group();
    const dp = [];
    for (let i = 0; i < 7; i++) {
      const n = new THREE.Vector3(0.35 + R() * 0.5, 0.1 + R() * 0.55, 0.55 + R() * 0.3).normalize();
      if (i % 2) n.x *= -1;
      dp.push([n.multiplyScalar(this.R0 * 1.01), 0.7 + R() * 0.7]);
    }
    droplets(this.dropGroup, dp, 0.022);
    this.dropGroup.position.y = this.cy;
    this.pivot.add(this.dropGroup);
    this.addArms(mat, 0.068, 0.22, 0.085, 0.7, 0.62, 0.05);
    this.addLegs(mat, 0.085, 0.07, 0.11, 0.3);
    this.radius = 0.85;
    this.height = 1.7;
  }
  surf(x, y) {
    const [a, b, c] = this.radii;
    const fy = y + this.faceDy;
    return c * Math.sqrt(Math.max(0.02, 1 - (x / a) ** 2 - (fy / b) ** 2)) - this.faceDz;
  }
  // extra: radii [a,b,c] multipliers, sag, faceLift
  apply(S, t) {
    const ex = S.extra;
    const m = ex.inflate || [1, 1, 1];
    const a = this.R0 * m[0], b = this.R0 * 1.02 * m[1], c = this.R0 * 0.96 * m[2];
    this.radii = [a, b, c];
    const sag = ex.sag || 0;
    const p = this.geo.attributes.position;
    const B = this.base;
    for (let i = 0; i < p.count; i++) {
      const x = B[i * 3], y = B[i * 3 + 1], z = B[i * 3 + 2];
      let yy = y * b;
      // sag: the top centre drops, the sides hold
      if (sag > 0 && y > 0) yy -= sag * b * y * (1 - x * x) * 0.9;
      // flatten the underside when squashed against the floor (handled by pivot scale) ; keep base
      p.setXYZ(i, x * a, yy + b, z * c);
    }
    p.needsUpdate = true;
    this.geo.computeVertexNormals();
    this.cy = b;
    // face rides the front surface, near the upper centre for a dome
    const fl = ex.faceLift ?? 0;
    this.faceDy = 0; this.faceDz = 0;
    const fy = b + fl * b;
    this.faceDy = fl * b;
    this.face.group.position.set(0, fy, 0);
    this.dropGroup.position.y = b;
    this.dropGroup.scale.set(m[0], m[1], m[2]);
    this.dropGroup.visible = (ex.sweat ?? 1) > 0.5;
    for (const s of this.spikes.pts) s.p.set(s.dir.x * a * 0.98, s.dir.y * b * 0.98 + b, s.dir.z * c * 0.98);
    this.spikes.update(t, S.spikeAmp, 1);
    // arms ride the sides
    for (const { s, a: arm } of this.arms) arm.position.set(s * a * 0.92, b * 0.8, 0.05);
    this.applyBase(S, t);
  }
}
