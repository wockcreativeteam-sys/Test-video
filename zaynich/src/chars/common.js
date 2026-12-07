// Shared character kit: fuzzy materials, the face rig, limbs, spikes, droplets.
import * as THREE from 'three';
import { fbm3, rng, clamp, lerp } from '../anim.js';

// ---------- textures ----------
const texCache = {};
export function noiseTex(seed, { scale = 18, pits = 0.6, w = 512, h = 256 } = {}) {
  const key = seed + ':' + scale + ':' + pits;
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const img = g.createImageData(w, h);
  const R = rng(seed);
  const ox = R() * 100, oy = R() * 100;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      // wrap horizontally: sample on a cylinder
      const a = (i / w) * Math.PI * 2;
      const x = Math.cos(a) * scale / 6.28, z = Math.sin(a) * scale / 6.28;
      const y = (j / h) * scale * 0.5;
      let v = fbm3(x + ox, y + oy, z, 4) * 0.5 + 0.5;
      // pitted cells
      const p = fbm3(x * 2.7 + 11, y * 2.7, z * 2.7 + 5, 2);
      v -= pits * Math.max(0, p - 0.12) * 1.6;
      const b = clamp(v) * 255;
      const k = (j * w + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = b;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  texCache[key] = t;
  return t;
}

export function fuzzMat(color, o = {}) {
  const bump = noiseTex(o.seed || 1, o.tex || {});
  const m = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: o.rough ?? 0.78,
    metalness: 0,
    sheen: o.sheen ?? 1,
    sheenRoughness: o.sheenRough ?? 0.42,
    sheenColor: new THREE.Color(o.sheenColor || '#ffffff'),
    bumpMap: bump,
    bumpScale: o.bump ?? 2.0,
    roughnessMap: o.roughMap ? bump : null,
    clearcoat: o.clearcoat ?? 0,
    clearcoatRoughness: o.clearcoatRough ?? 0.35,
    envMapIntensity: o.env ?? 0.6,
  });
  if (o.repeat) {
    m.bumpMap = bump.clone();
    m.bumpMap.repeat.set(o.repeat[0], o.repeat[1]);
    m.bumpMap.needsUpdate = true;
  }
  return m;
}

// lumpy displaced sphere (in place)
export function lumpy(geo, amp, freq, seed = 0) {
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const d = fbm3(n.x * freq + seed, n.y * freq, n.z * freq, 3) * amp;
    v.addScaledVector(n, d);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// ---------- expressions ----------
export const EXPR = {
  neutral: { lid: 1, lidTilt: 0, browY: 0, browAng: 0, browAsym: 0, mC: 0.15, mO: 0, mA: 0, teeth: 0, mW: 1 },
  aggressive: { lid: 0.72, lidTilt: 0.38, browY: -0.025, browAng: 0.5, browAsym: 0, mC: 0.55, mO: 0.32, mA: 0, teeth: 1, mW: 1.2 },
  confident: { lid: 0.8, lidTilt: 0.25, browY: -0.01, browAng: 0.3, browAsym: 0.15, mC: 0.65, mO: 0.08, mA: 0.15, teeth: 0.5, mW: 1.05 },
  roar: { lid: 0.85, lidTilt: 0.45, browY: -0.03, browAng: 0.6, browAsym: 0, mC: -0.1, mO: 1.0, mA: 0, teeth: 1, mW: 1.25 },
  worried: { lid: 1.12, lidTilt: -0.3, browY: 0.035, browAng: -0.5, browAsym: 0, mC: -0.55, mO: 0.35, mA: 0, teeth: 0.3, mW: 0.95 },
  scared: { lid: 1.3, lidTilt: -0.15, browY: 0.06, browAng: -0.4, browAsym: 0, mC: -0.45, mO: 0.75, mA: 0, teeth: 0.45, mW: 0.9 },
  shocked: { lid: 1.38, lidTilt: 0, browY: 0.075, browAng: -0.15, browAsym: 0, mC: 0, mO: 0.95, mA: 0, teeth: 0, mW: 0.62 },
  cheeky: { lid: 0.78, lidTilt: 0.25, browY: 0, browAng: 0.38, browAsym: 0.6, mC: 0.75, mO: 0.18, mA: 0.4, teeth: 0.7, mW: 1.1 },
  strain: { lid: 0.42, lidTilt: 0.32, browY: -0.02, browAng: 0.55, browAsym: 0, mC: -0.15, mO: 0.22, mA: 0, teeth: 1, mW: 1.25 },
  curious: { lid: 1.06, lidTilt: 0, browY: 0.03, browAng: -0.05, browAsym: 0.4, mC: 0.1, mO: 0.12, mA: 0.1, teeth: 0, mW: 0.85 },
  happy: { lid: 0.95, lidTilt: 0, browY: 0.02, browAng: -0.05, browAsym: 0, mC: 0.85, mO: 0.35, mA: 0, teeth: 0.6, mW: 1.15 },
  defeated: { lid: 0.62, lidTilt: -0.35, browY: -0.01, browAng: -0.4, browAsym: 0, mC: -0.6, mO: 0.08, mA: 0, teeth: 0, mW: 0.85 },
  alarmed: { lid: 1.25, lidTilt: -0.1, browY: 0.05, browAng: -0.25, browAsym: 0, mC: -0.3, mO: 0.5, mA: 0, teeth: 0.3, mW: 0.85 },
};
export function mixExpr(a, b, u) {
  const o = {};
  for (const k in a) o[k] = lerp(a[k], b[k], u);
  return o;
}

// ---------- face ----------
// surf(x, y) returns the body's surface z (local to face anchor) at that offset.
export class Face {
  constructor(o) {
    this.o = o;
    this.group = new THREE.Group();
    const R = o.eyeR;
    const white = new THREE.MeshPhysicalMaterial({ color: 0xf6f2ee, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 });
    const irisM = new THREE.MeshStandardMaterial({ color: new THREE.Color(o.iris || '#6b4a2a'), roughness: 0.3 });
    const pupilM = new THREE.MeshBasicMaterial({ color: 0x050303 });
    const hiM = new THREE.MeshBasicMaterial({ color: 0xffffff });
    hiM.color.multiplyScalar(1.6);
    this.eyes = [];
    for (const s of [-1, 1]) {
      const socket = new THREE.Group();
      const ex = s * o.eyeX, ey = o.eyeY;
      socket.position.set(ex, ey, o.surf(ex, ey) - R * (o.eyeSink ?? 0.35));
      const ball = new THREE.Group();
      const w = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 20), white);
      ball.add(w);
      const ir = new THREE.Mesh(new THREE.SphereGeometry(R * 1.003, 24, 12, 0, Math.PI * 2, 0, 0.62), irisM);
      ir.rotation.x = Math.PI / 2;
      ball.add(ir);
      const pu = new THREE.Mesh(new THREE.SphereGeometry(R * 1.006, 20, 8, 0, Math.PI * 2, 0, 0.3), pupilM);
      pu.rotation.x = Math.PI / 2;
      ball.add(pu);
      socket.add(ball);
      const hi = new THREE.Mesh(new THREE.CircleGeometry(R * 0.13, 12), hiM);
      hi.position.set(-R * 0.3, R * 0.33, R * 0.97);
      socket.add(hi);
      const hi2 = new THREE.Mesh(new THREE.CircleGeometry(R * 0.06, 10), hiM);
      hi2.position.set(R * 0.22, -R * 0.1, R * 1.0);
      socket.add(hi2);
      // upper lid: hemisphere shell in body colour
      const lidPivot = new THREE.Group();
      const lid = new THREE.Mesh(new THREE.SphereGeometry(R * 1.08, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), o.lidMat);
      lidPivot.add(lid);
      socket.add(lidPivot);
      // lower lid (subtle)
      const lowPivot = new THREE.Group();
      const low = new THREE.Mesh(new THREE.SphereGeometry(R * 1.06, 28, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), o.lidMat);
      lowPivot.add(low);
      socket.add(lowPivot);
      this.group.add(socket);
      this.eyes.push({ s, socket, ball, lidPivot, lowPivot, ex, ey });
    }
    // brows
    const browM = o.browMat;
    this.brows = [];
    for (const s of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(o.browT || 0.028, o.browL || R * 1.3, 4, 10), browM);
      b.rotation.z = Math.PI / 2;
      const piv = new THREE.Group();
      piv.add(b);
      this.group.add(piv);
      this.brows.push({ s, piv });
    }
    // mouth (rebuilt per frame)
    this.mouthM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#2a0609'), side: THREE.DoubleSide });
    this.teethM = new THREE.MeshStandardMaterial({ color: 0xf3eee4, roughness: 0.35, side: THREE.DoubleSide });
    this.lipM = o.lipMat || this.mouthM;
    this.mouth = new THREE.Mesh(new THREE.BufferGeometry(), this.mouthM);
    this.teeth = new THREE.Mesh(new THREE.BufferGeometry(), this.teethM);
    this.group.add(this.mouth, this.teeth);
  }

  update(E, look, blink) {
    const o = this.o, R = o.eyeR;
    const lidOpen = E.lid * (1 - blink);
    for (const e of this.eyes) {
      e.socket.position.set(e.ex, e.ey, o.surf(e.ex, e.ey) - R * (o.eyeSink ?? 0.35));
      e.ball.rotation.y = clamp(look[0], -1, 1) * 0.55;
      e.ball.rotation.x = -clamp(look[1], -1, 1) * 0.42;
      // lid: angle 1.5 = closed (covers front), -1.35 = wide open
      const a = lerp(1.62, -0.95, clamp(lidOpen / 1.0, 0, 1.45) / 1.0);
      e.lidPivot.rotation.x = Math.max(a, -1.5);
      e.lidPivot.rotation.z = -e.s * E.lidTilt * 0.55 - e.s * E.browAsym * 0.12;
      e.lowPivot.rotation.x = -0.38 * clamp(1 - lidOpen) + (E.lid > 1.1 ? 0.22 : 0);
    }
    for (const b of this.brows) {
      const s = b.s;
      const bx = s * o.eyeX, by = o.eyeY + R * 1.32 + E.browY + s * E.browAsym * 0.04;
      b.piv.position.set(bx, by, o.surf(bx, by) + 0.01);
      b.piv.rotation.z = -s * E.browAng * 0.6 + s * E.browAsym * 0.25;
      b.piv.rotation.y = -s * 0.25;
    }
    this.buildMouth(E);
  }

  buildMouth(E) {
    const o = this.o;
    const w = o.mouthW * E.mW;
    const N = 22;
    const up = [], lo = [];
    const curve = E.mC * 0.07 * (o.mouthScale || 1);
    const open = E.mO * 0.17 * (o.mouthScale || 1);
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * 2 - 1;
      const x = s * w / 2;
      const yc = curve * (s * s - 0.35) + E.mA * 0.035 * s;
      const prof = Math.pow(Math.max(0, 1 - s * s), 0.6);
      const th = 0.007 + 0.006 * (1 - s * s);
      up.push([x, yc + open * 0.22 * prof + th]);
      lo.push([x, yc - open * 0.78 * prof - th]);
    }
    const shape = new THREE.Shape();
    shape.moveTo(up[0][0], up[0][1]);
    for (let i = 1; i <= N; i++) shape.lineTo(up[i][0], up[i][1]);
    for (let i = N; i >= 0; i--) shape.lineTo(lo[i][0], lo[i][1]);
    const g = new THREE.ShapeGeometry(shape, 1);
    this.conform(g, 0.004);
    this.mouth.geometry.dispose();
    this.mouth.geometry = g;
    // teeth: upper band
    const tH = E.teeth * open * 0.45;
    if (tH > 0.004) {
      const ts = new THREE.Shape();
      const a = 2, b = N - 2;
      ts.moveTo(up[a][0], up[a][1] - 0.004);
      for (let i = a + 1; i <= b; i++) ts.lineTo(up[i][0], up[i][1] - 0.004);
      for (let i = b; i >= a; i--) ts.lineTo(up[i][0], Math.max(lo[i][1] + 0.01, up[i][1] - tH - 0.004));
      const tg = new THREE.ShapeGeometry(ts, 1);
      this.conform(tg, 0.007);
      this.teeth.geometry.dispose();
      this.teeth.geometry = tg;
      this.teeth.visible = true;
    } else this.teeth.visible = false;
  }

  conform(g, dz) {
    const o = this.o;
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i) + o.mouthY;
      p.setXYZ(i, x, y, o.surf(x, y) + dz);
    }
    p.needsUpdate = true;
  }
}

// ---------- limbs ----------
export function limb(mat, r, len, endR, footScale) {
  const pivot = new THREE.Group();
  const seg = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat);
  seg.position.y = -len / 2;
  pivot.add(seg);
  const end = new THREE.Mesh(new THREE.SphereGeometry(endR, 18, 14), mat);
  end.position.y = -len - r * 0.2;
  if (footScale) {
    end.scale.set(footScale[0], footScale[1], footScale[2]);
    end.position.z = endR * 0.45;
    end.position.y = -len - r * 0.55;
  } else {
    // little thumb
    const th = new THREE.Mesh(new THREE.SphereGeometry(endR * 0.45, 10, 8), mat);
    th.position.set(endR * 0.5, endR * 0.35, endR * 0.45);
    end.add(th);
  }
  pivot.add(end);
  pivot.userData = { seg, end };
  return pivot;
}

// instanced spikes on a surface; vibrate with an impulse signal
export class Spikes {
  constructor(points, mat, o = {}) {
    const g = new THREE.CylinderGeometry(o.tip ?? 0.004, o.base ?? 0.026, 1, 6, 4, false);
    g.translate(0, 0.5, 0);
    // gentle curve + colour gradient (base -> tip)
    const p = g.attributes.position;
    const col = [];
    const c0 = new THREE.Color(o.c0 || '#3d6a22'), c1 = new THREE.Color(o.c1 || '#c9e59a');
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      p.setX(i, p.getX(i) + y * y * (o.curve ?? 0.08));
      const c = c0.clone().lerp(c1, Math.pow(y, 1.4));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    this.mesh = new THREE.InstancedMesh(g, mat, points.length);
    this.pts = points; // {p: Vector3, n: Vector3, len, ph}
    this.m4 = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.up = new THREE.Vector3(0, 1, 0);
    this.d = new THREE.Vector3();
    this.s = new THREE.Vector3();
    this.update(0, 0);
  }
  update(t, amp, lenScale = 1) {
    const R = this.pts;
    for (let i = 0; i < R.length; i++) {
      const s = R[i];
      const w = amp * s.k + 0.025;
      this.d.copy(s.n)
        .addScaledVector(s.t1, Math.sin(t * s.f + s.ph) * w)
        .addScaledVector(s.t2, Math.cos(t * s.f * 1.3 + s.ph * 2) * w)
        .normalize();
      this.q.setFromUnitVectors(this.up, this.d);
      this.q.multiply(new THREE.Quaternion().setFromAxisAngle(this.up, s.roll));
      this.s.set(1, s.len * lenScale, 1);
      this.m4.compose(s.p, this.q, this.s);
      this.mesh.setMatrixAt(i, this.m4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
export function spikePoint(p, n, len, R) {
  const t1 = new THREE.Vector3().crossVectors(n, Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
  const t2 = new THREE.Vector3().crossVectors(n, t1).normalize();
  return { p, n, len, t1, t2, ph: R() * 6.28, f: 10 + R() * 8, k: 0.5 + R() * 0.8, roll: R() * 6.28 };
}

export function droplets(parent, pts, r) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.55, envMapIntensity: 2.0 });
  for (const [p, s] of pts) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(r * s, 12, 10), m);
    d.position.copy(p);
    d.scale.set(1, 1.25, 0.6);
    parent.add(d);
  }
}

// deterministic blinking
export function blinkAt(t, seed) {
  const R = rng(seed);
  let tt = 0.6 + R() * 2;
  while (tt < t + 1) {
    const d = t - tt;
    if (d >= 0 && d < 0.16) return Math.sin((d / 0.16) * Math.PI);
    tt += 2.2 + R() * 3.2;
  }
  return 0;
}

// blob contact shadow texture
let shadowTex = null;
export function shadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0.85)');
  gr.addColorStop(0.5, 'rgba(0,0,0,0.45)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}
