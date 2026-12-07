// The defence the characters build — and lose. Built and destroyed in visible stages:
//   floor outline + shockwave -> centre section rises, then the two side sections, interlocking
//   -> yellow's glowing reinforcement network -> (rod binding and dome are the characters themselves)
//   -> cracks from the Z's contact point -> sections break away (one flies through the screen
//   plane) -> network breaks into particles -> collapse from the centre outwards -> debris settles.
// Debris is simulated once, deterministically, at load.
import * as THREE from 'three';
import { rng, clamp, smooth, EASE, noise1 } from './anim.js';
import { fuzzMat } from './chars/common.js';
import { glowTex } from './zmark.js';

export const FORT = {
  P: [[-3.85, -4.0], [-1.35, -2.45], [1.35, -2.45], [3.85, -4.0]],
  hC: 1.78, hS: 1.5, depth: 0.42,
  contact: new THREE.Vector3(0, 1.2, -2.7),
};
const segs = [];
{
  let L = 0;
  for (let i = 0; i < 3; i++) {
    const a = FORT.P[i], b = FORT.P[i + 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    segs.push({ a, b, l, L0: L, d, n: [-d[1], d[0]] });
    L += l;
  }
  FORT.L = L;
}
// point on the fortress's front surface. u in [0,1] from the left end to the right end.
export function frontPoint(u, y, off = 0.0, out = new THREE.Vector3()) {
  const s = clamp(u) * FORT.L;
  let g = segs[2];
  for (const sg of segs) if (s <= sg.L0 + sg.l) { g = sg; break; }
  const k = (s - g.L0) / g.l;
  const x = g.a[0] + (g.b[0] - g.a[0]) * k, z = g.a[1] + (g.b[1] - g.a[1]) * k;
  const o = FORT.depth / 2 + off;
  return out.set(x + g.n[0] * o, y, z + g.n[1] * o);
}
export function topAt(u) {
  const s = clamp(u) * FORT.L;
  return s > segs[0].l && s < segs[0].l + segs[1].l ? FORT.hC : FORT.hS;
}

const SIM_DT = 1 / 240, SAMPLE = 1 / 48, SIM_T = 7.5;

function simulate(p0, q0, v0, w0, rBottom, R) {
  const p = p0.clone(), v = v0.clone(), w = w0.clone(), q = q0.clone();
  const out = [];
  const dq = new THREE.Quaternion(), axis = new THREE.Vector3();
  let acc = 0;
  out.push([p.clone(), q.clone()]);
  for (let t = 0; t < SIM_T; t += SIM_DT) {
    v.y -= 9.8 * SIM_DT;
    p.addScaledVector(v, SIM_DT);
    const wl = w.length();
    if (wl > 1e-5) {
      axis.copy(w).divideScalar(wl);
      dq.setFromAxisAngle(axis, wl * SIM_DT);
      q.premultiply(dq);
    }
    if (p.z < 0.15 && p.y < rBottom && v.y < 0) {
      p.y = rBottom;
      v.y *= -0.28;
      v.x *= 0.62;
      v.z *= 0.62;
      w.multiplyScalar(0.55);
      if (Math.abs(v.y) < 0.4) {
        v.y = 0;
        w.multiplyScalar(0.7);
      }
    }
    if (Math.abs(p.x) > 4.0 && p.z < 0 && Math.sign(v.x) === Math.sign(p.x)) v.x *= -0.35;
    if (p.y <= rBottom + 1e-3 && v.y === 0) {
      v.multiplyScalar(Math.pow(0.02, SIM_DT));
      w.multiplyScalar(Math.pow(0.02, SIM_DT));
    }
    acc += SIM_DT;
    if (acc >= SAMPLE - 1e-9) {
      acc -= SAMPLE;
      out.push([p.clone(), q.clone()]);
    }
  }
  void R;
  return out;
}
function sampleAt(S, t, P, Q) {
  const f = clamp(t / SAMPLE, 0, S.length - 1.001);
  const i = Math.floor(f), u = f - i;
  P.copy(S[i][0]).lerp(S[i + 1][0], u);
  Q.copy(S[i][1]).slerp(S[i + 1][1], u);
}

const glowLineMat = (color, k) =>
  new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(color) }, uI: { value: 0 }, uRev: { value: 0 }, uDir: { value: 1 }, uBreak: { value: 0 }, uSeed: { value: 0 }, uK: { value: k } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `uniform vec3 uC; uniform float uI,uRev,uDir,uBreak,uSeed,uK; varying vec2 vUv;
      float h(float x){ return fract(sin(x*91.3+uSeed*17.1)*43758.5453); }
      void main(){ float s = uDir > 0.0 ? vUv.x : 1.0 - vUv.x; if (s > uRev) discard;
        float seg = floor(vUv.x * 46.0); if (h(seg) < uBreak) discard;
        float head = smoothstep(uRev - 0.04, uRev, s) * step(uRev, 0.999);
        gl_FragColor = vec4(uC * uI * uK * (1.0 + head * 3.0), 1.0); }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });

export class Fortress {
  constructor(parent) {
    this.group = new THREE.Group();
    parent.add(this.group);
    const R = rng(9001);
    this.mat = fuzzMat('#1d2a20', { seed: 61, rough: 0.5, sheen: 0.5, sheenColor: '#5f8a4a', bump: 5, clearcoat: 0.3, tex: { scale: 14, pits: 0.8 } });
    this.mat.emissive = new THREE.Color('#5a3cff');
    this.mat.emissiveIntensity = 0;
    const spikeMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#2b3d26'), roughness: 0.4, clearcoat: 0.6, sheen: 0.4, sheenColor: new THREE.Color('#9fd07a') });
    this.slabs = [];
    // sections: 0 left, 1 centre, 2 right
    for (let si = 0; si < 3; si++) {
      const g = segs[si];
      const h = si === 1 ? FORT.hC : FORT.hS;
      const yaw = Math.atan2(-g.d[1], g.d[0]);
      const mid = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2];
      const secQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
      // columns
      let x = -g.l / 2 - 0.04;
      let col = 0;
      while (x < g.l / 2) {
        const w = Math.min(0.38 + R() * 0.32, g.l / 2 + 0.06 - x);
        if (w < 0.12) break;
        const top = h * (0.86 + R() * 0.2);
        const sh = new THREE.Shape();
        const j = () => (R() - 0.5) * 0.06;
        sh.moveTo(-w / 2 + j(), -0.08);
        sh.lineTo(w / 2 + j(), -0.08);
        sh.lineTo(w / 2 + j() * 1.5, top * (0.45 + R() * 0.2));
        sh.lineTo(w / 2 + 0.02 + j(), top * (0.85 + R() * 0.1));
        // jagged crown
        const teeth = 2 + Math.floor(R() * 2);
        for (let k = teeth; k >= 0; k--) {
          const tx = -w / 2 + (w * k) / teeth;
          sh.lineTo(tx + j(), top + (k % 2 ? 0.12 + R() * 0.16 : -0.04 + R() * 0.05));
        }
        sh.lineTo(-w / 2 - 0.02 + j(), top * (0.55 + R() * 0.2));
        const depth = FORT.depth * (0.8 + R() * 0.35);
        const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 1, curveSegments: 1 });
        geo.translate(0, -top / 2, -depth / 2);
        const m = new THREE.Mesh(geo, this.mat);
        // spikes on the front face
        const ns = 2 + Math.floor(R() * 4);
        for (let k = 0; k < ns; k++) {
          const len = 0.18 + R() * 0.3;
          const c = new THREE.Mesh(new THREE.ConeGeometry(0.035 + R() * 0.035, len, 6), spikeMat);
          const sy = 0.2 + R() * (top - 0.35);
          c.position.set((R() - 0.5) * w * 0.7, sy - top / 2, depth / 2 + len * 0.35);
          c.rotation.x = Math.PI / 2 - 0.35 - R() * 0.4;
          c.rotation.z = (R() - 0.5) * 0.8;
          m.add(c);
        }
        const cx = x + w / 2;
        const local = new THREE.Vector3(cx, 0, (R() - 0.5) * 0.12);
        const home = new THREE.Vector3(mid[0], 0, mid[1]).add(local.clone().applyQuaternion(secQ));
        home.y = top / 2;
        const hq = secQ.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 0.06, (R() - 0.5) * 0.12, (R() - 0.5) * 0.07)));
        this.group.add(m);
        this.slabs.push({ m, si, home, hq, h: top, w, depth, delay: R() * 0.25, col, cx, outward: si === 0 ? -1 : si === 2 ? 1 : Math.sign(cx) });
        x += w * (0.9 + R() * 0.06);
        col++;
      }
      // horizontal interlocking braces across the section's front
      for (const by of [0.55, 1.15]) {
        if (si !== 1 && by > 1.0) continue;
        const bw = g.l * (0.55 + R() * 0.3);
        const geo = new THREE.BoxGeometry(bw, 0.16 + R() * 0.06, 0.18, 4, 1, 1);
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (R() - 0.5) * 0.05);
        geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, this.mat);
        const cx = (R() - 0.5) * (g.l - bw) * 0.8;
        const local = new THREE.Vector3(cx, by, FORT.depth * 0.5 + 0.06);
        const home = new THREE.Vector3(mid[0], 0, mid[1]).add(local.clone().applyQuaternion(secQ));
        home.y = by;
        const hq = secQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (R() - 0.5) * 0.12));
        this.group.add(m);
        this.slabs.push({ m, si, home, hq, h: by + 0.1, w: bw, depth: 0.18, delay: 0.55 + R() * 0.15, brace: true, cx, outward: si === 0 ? -1 : si === 2 ? 1 : Math.sign(cx) || 1 });
      }
    }
    // break schedule + debris simulation (from the assembled pose)
    const C = FORT.contact;
    let hero = null;
    for (const s of this.slabs) if (s.si === 1 && !s.brace && Math.abs(s.cx) < 0.5 && (!hero || s.h > hero.h)) hero = s;
    this.hero = hero;
    const second = this.slabs.filter((s) => s.si === 1 && s !== hero && !s.brace && Math.abs(s.cx) < 1.0);
    for (const s of this.slabs) {
      const centre = s.home.clone();
      centre.y = s.home.y;
      const away = centre.clone().sub(C);
      away.y = 0;
      away.normalize();
      const dist = Math.abs(s.home.x);
      if (s === hero) {
        s.tb = 0;
        s.v = new THREE.Vector3(-0.9, 2.6, 4.9);
        s.av = new THREE.Vector3(1.6, 0.9, -0.7);
      } else if (second.includes(s)) {
        s.tb = 0.95 + R() * 0.25;
        s.v = away.clone().multiplyScalar(1.6 + R()).add(new THREE.Vector3(0, 1.2 + R(), 2.4 + R() * 1.5));
        s.av = new THREE.Vector3((R() - 0.5) * 4, (R() - 0.5) * 3, (R() - 0.5) * 4);
      } else {
        s.tb = 2.15 + dist * 0.16 + R() * 0.25 + (s.brace ? -0.1 : 0);
        s.v = away.clone().multiplyScalar(1.0 + R() * 1.6).add(new THREE.Vector3(0, 0.6 + R() * 1.6, 1.3 + R() * 2.4));
        if (R() < 0.22) s.v.z += 2.5; // a few pieces come right at the audience
        s.av = new THREE.Vector3((R() - 0.5) * 5, (R() - 0.5) * 4, (R() - 0.5) * 5);
      }
      const p0 = s.home.clone();
      s.sim = simulate(p0, s.hq, s.v, s.av, Math.min(s.depth, s.w) * 0.35, R);
    }
    // shards
    const NS = 170;
    this.shardMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 0), this.mat, NS);
    this.group.add(this.shardMesh);
    this.shards = [];
    for (let i = 0; i < NS; i++) {
      const u = R();
      const y = R() * topAt(u);
      const p0 = frontPoint(u, y, -0.1);
      const t0 = Math.abs(u - 0.5) < 0.18 ? R() * 1.2 : 2.0 + Math.abs(u - 0.5) * 0.8 + R() * 0.5;
      const away = p0.clone().sub(C);
      away.y = 0;
      away.normalize();
      const v = away.multiplyScalar(1 + R() * 3).add(new THREE.Vector3(0, 0.5 + R() * 3, 1 + R() * 3.5));
      const w = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(14);
      const size = 0.04 + R() * R() * 0.16;
      this.shards.push({ t0, sim: simulate(p0, new THREE.Quaternion(), v, w, size * 0.5, R), size, life: 1.8 + R() * 2.4 });
    }
    // particles (debris dissolving, network breaking)
    this.P = [];
    const NP = 900;
    for (let i = 0; i < NP; i++) {
      const yel = i < 380;
      const u = R();
      const y = yel ? 0.2 + R() * 1.4 : R() * 1.5;
      const p0 = frontPoint(u, y, yel ? 0.08 : 0);
      const t0 = yel ? 1.0 + Math.abs(u - 0.5) * 1.6 + R() * 1.0 : 2.0 + R() * 3.5;
      const v = new THREE.Vector3((R() - 0.5) * 1.2, (R() - 0.3) * 1.2, R() * 1.6);
      this.P.push({ p0, t0, v, life: 0.8 + R() * 1.4, yel });
    }
    this.pPos = new Float32Array(NP * 3);
    this.pCol = new Float32Array(NP * 3);
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    pg.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3));
    this.pg = pg;
    this.points = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.05, map: glowTex(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.group.add(this.points);

    // floor outline (where the floor separates) + shockwave ring
    this.outlineMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#b890ff'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const og = new THREE.Group();
    for (const sg of segs) {
      for (const side of [-1, 1]) {
        const o = (FORT.depth / 2 + 0.12) * side;
        const a = new THREE.Vector3(sg.a[0] + sg.n[0] * o, 0.006, sg.a[1] + sg.n[1] * o);
        const b = new THREE.Vector3(sg.b[0] + sg.n[0] * o, 0.006, sg.b[1] + sg.n[1] * o);
        const len = a.distanceTo(b);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.03), this.outlineMat);
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = Math.atan2(-(b.z - a.z), b.x - a.x);
        m.position.copy(a).add(b).multiplyScalar(0.5);
        og.add(m);
      }
    }
    for (const P of [FORT.P[0], FORT.P[3]]) {
      const sg = P === FORT.P[0] ? segs[0] : segs[2];
      const m = new THREE.Mesh(new THREE.PlaneGeometry(FORT.depth + 0.24, 0.03), this.outlineMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = Math.atan2(-sg.n[1], sg.n[0]);
      m.position.set(P[0], 0.006, P[1]);
      og.add(m);
    }
    this.outline = og;
    this.group.add(og);
    this.shockMat = new THREE.ShaderMaterial({
      uniforms: { uR: { value: 0 }, uA: { value: 0 } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `uniform float uR,uA; varying vec2 vP; void main(){ float d = length(vP); float r = exp(-pow((d-uR)*5.0,2.0)) + 0.35*exp(-pow((d-uR*0.8)*3.0,2.0));
        gl_FragColor = vec4(vec3(0.75,0.55,1.0)*r*uA*2.5, 1.0);} `,
      blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
      clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)],
    });
    this.shock = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), this.shockMat);
    this.shock.rotation.x = -Math.PI / 2;
    this.shock.position.y = 0.01;
    this.group.add(this.shock);

    // reinforcement network (yellow) on the front surface
    this.net = [];
    const curves = [
      [0.32, 0.2, 2.0, 0.0], [0.7, 0.28, 3.0, 1.3], [1.05, 0.3, 2.5, 2.6], [0.5, 0.35, 4.0, 4.0],
      [1.3, 0.22, 3.5, 0.7], [0.85, 0.4, 1.5, 5.1], [0.2, 0.15, 5.0, 3.3],
    ];
    curves.forEach(([y0, A, f, ph], i) => this.net.push(this.netCurve((u) => y0 + A * Math.sin(u * Math.PI * f + ph), i)));
    this.net.push(this.netCurve((u) => topAt(u) - 0.12 + 0.03 * Math.sin(u * 40), 7));
    // cracks on the front (section-local polylines mapped through frontPoint)
    this.cracks = [];
    const crack = (pts, seed) => {
      const path = new THREE.CurvePath();
      const v = pts.map(([u, y]) => frontPoint(u, y, 0.1));
      for (let i = 0; i < v.length - 1; i++) path.add(new THREE.LineCurve3(v[i], v[i + 1]));
      const m = new THREE.Mesh(new THREE.TubeGeometry(path, pts.length * 10, 0.022, 4, false), glowLineMat('#a58cff', 5.0));
      m.material.uniforms.uSeed.value = seed;
      this.group.add(m);
      this.cracks.push(m);
    };
    const zig = (u0, y0, u1, y1, n, amp, seed) => {
      const Rr = rng(seed);
      const o = [];
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        o.push([u0 + (u1 - u0) * k + (i && i < n ? (Rr() - 0.5) * amp * 0.25 : 0), y0 + (y1 - y0) * k + (i && i < n ? (Rr() - 0.5) * amp : 0)]);
      }
      return o;
    };
    crack(zig(0.5, 1.2, 0.38, 0.12, 9, 0.18, 1), 1); // first: diagonal, down-left
    crack(zig(0.5, 1.2, 0.63, 1.72, 7, 0.16, 2), 2); // second: up-right
    crack(zig(0.47, 0.75, 0.3, 1.35, 6, 0.14, 3), 3);
    crack(zig(0.55, 0.62, 0.72, 0.15, 7, 0.16, 4), 4);
    crack(zig(0.36, 0.45, 0.16, 0.9, 8, 0.2, 5), 5); // spreads across the angular side sections
    crack(zig(0.66, 1.3, 0.86, 0.6, 8, 0.2, 6), 6);
    this._P = new THREE.Vector3();
    this._Q = new THREE.Quaternion();
    this._m4 = new THREE.Matrix4();
    this._s = new THREE.Vector3();
  }

  // sound cues: when each slab breaks away, and when debris strikes the floor (absolute times)
  impacts(t0) {
    const out = { breaks: [], hits: [] };
    for (const s of this.slabs) {
      out.breaks.push([+(t0 + s.tb).toFixed(3), +s.home.x.toFixed(2), s === this.hero ? 1 : 0, +(s.h * s.w).toFixed(2)]);
      for (let i = 2; i < s.sim.length; i++) {
        const a = s.sim[i - 2][0], b = s.sim[i - 1][0], c = s.sim[i][0];
        const v0 = b.y - a.y, v1 = c.y - b.y;
        if (v0 < -0.01 && v1 >= -0.002 && b.z < 0.2) out.hits.push([+(t0 + s.tb + (i - 1) * SAMPLE).toFixed(3), +b.x.toFixed(2), +Math.min(1, -v0 * 12).toFixed(2), +(s.h * s.w).toFixed(2)]);
      }
    }
    for (const sh of this.shards) {
      for (let i = 2; i < sh.sim.length && (i - 1) * SAMPLE < sh.life; i++) {
        const a = sh.sim[i - 2][0], b = sh.sim[i - 1][0], c = sh.sim[i][0];
        if (b.y - a.y < -0.01 && c.y - b.y >= -0.002 && b.z < 0.2) out.hits.push([+(t0 + sh.t0 + (i - 1) * SAMPLE).toFixed(3), +b.x.toFixed(2), +Math.min(1, -(b.y - a.y) * 12).toFixed(2), +(sh.size * 0.3).toFixed(3)]);
      }
    }
    out.hits.sort((x, y) => x[0] - y[0]);
    return out;
  }

  netCurve(fy, i) {
    const pts = [];
    const N = 90;
    for (let k = 0; k <= N; k++) {
      const u = 0.02 + (k / N) * 0.96;
      const y = clamp(fy(u), 0.12, topAt(u) - 0.08);
      pts.push(frontPoint(u, y, 0.07));
    }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.012, 4, false), glowLineMat('#ffd23a', 2.6));
    m.material.uniforms.uSeed.value = i * 3.7;
    m.material.uniforms.uDir.value = i % 2 ? -1 : 1;
    this.group.add(m);
    return m;
  }

  apply(F, t) {
    this.group.visible = F.vis > 0;
    if (!this.group.visible) return;
    const P = this._P, Q = this._Q;
    const cT = F.collapseT ?? -1;
    for (const s of this.slabs) {
      const m = s.m;
      if (cT >= s.tb) {
        sampleAt(s.sim, cT - s.tb, P, Q);
        m.position.copy(P);
        m.quaternion.copy(Q);
        // pieces that leave through the screen plane or settle and dissolve
        const age = cT - s.tb;
        let sc = 1;
        if (s !== this.hero && age > 2.4) sc = 1 - smooth(2.4, 4.6 + (s.delay || 0) * 4, age) * (F.dissolve ?? 1);
        if (s === this.hero && P.z > 3.1) sc = 0;
        m.scale.setScalar(Math.max(sc, 0.0001));
        m.visible = sc > 0.002;
        continue;
      }
      m.visible = true;
      m.scale.setScalar(1);
      const rise = F.rise[s.si];
      const r = clamp((rise - s.delay * 0.6) / (1 - s.delay * 0.6));
      const e = EASE.out(r);
      m.position.copy(s.home);
      m.position.y += s.brace ? -(s.home.y + 0.3) * (1 - EASE.back(r)) : -(s.h + 0.25) * (1 - e) + Math.sin(r * Math.PI) * 0.03;
      // interlock: side pieces slide the last few centimetres inwards
      const lock = 1 - smooth(0.8, 1, rise);
      m.position.x += s.outward * lock * 0.14 * (s.si === 1 ? 0.3 : 1);
      m.quaternion.copy(s.hq);
      // strain: vibration, strongest at the centre
      const vib = (F.vib || 0) * (s.si === 1 ? 1 : 0.45);
      if (vib > 0) {
        m.position.x += noise1(t * 38 + s.cx * 7, 3) * 0.022 * vib;
        m.position.y += noise1(t * 41 + s.cx * 5, 9) * 0.012 * vib;
        m.position.z += noise1(t * 35 + s.cx * 3, 5) * 0.018 * vib;
      }
      m.visible = r > 0.001;
    }
    this.mat.emissiveIntensity = (F.glow || 0) * 0.06;
    // shards
    let n = 0;
    for (const sh of this.shards) {
      const age = cT - sh.t0;
      if (cT < 0 || age < 0 || age > sh.life) {
        this._m4.makeScale(0, 0, 0);
      } else {
        sampleAt(sh.sim, age, P, Q);
        const k = sh.size * (1 - smooth(sh.life * 0.6, sh.life, age));
        this._s.set(k, k * 0.7, k * 1.2);
        this._m4.compose(P, Q, this._s);
      }
      this.shardMesh.setMatrixAt(n++, this._m4);
    }
    this.shardMesh.instanceMatrix.needsUpdate = true;
    // particles
    for (let i = 0; i < this.P.length; i++) {
      const p = this.P[i];
      const age = cT - p.t0;
      let f = 0;
      if (cT >= 0 && age > 0 && age < p.life) {
        f = Math.sin((age / p.life) * Math.PI);
        this.pPos[i * 3] = p.p0.x + p.v.x * age;
        this.pPos[i * 3 + 1] = p.p0.y + p.v.y * age - 0.5 * age * age;
        this.pPos[i * 3 + 2] = p.p0.z + p.v.z * age;
      }
      const c = p.yel ? [1.0, 0.82, 0.25] : [0.55, 0.45, 1.0];
      this.pCol[i * 3] = c[0] * f * 2;
      this.pCol[i * 3 + 1] = c[1] * f * 2;
      this.pCol[i * 3 + 2] = c[2] * f * 2;
    }
    this.pg.attributes.position.needsUpdate = true;
    this.pg.attributes.color.needsUpdate = true;
    // outline + shock
    this.outlineMat.opacity = 1;
    this.outlineMat.color.setRGB(0.75, 0.55, 1.0).multiplyScalar((F.outline || 0) * 3);
    this.outline.visible = (F.outline || 0) > 0.002;
    this.shock.visible = (F.shockA || 0) > 0.002;
    this.shockMat.uniforms.uR.value = F.shockR || 0;
    this.shockMat.uniforms.uA.value = F.shockA || 0;
    // network
    const netOn = cT < 0.9;
    this.net.forEach((m, i) => {
      const u = m.material.uniforms;
      u.uRev.value = F.net[i] || 0;
      const fl = F.netFlicker ? 0.55 + 0.45 * Math.sin(t * 47 + i * 2.1) * Math.sin(t * 13 + i) : 1;
      u.uI.value = netOn && u.uRev.value > 0 ? fl : 0;
      u.uBreak.value = F.netBreak || 0;
      m.visible = u.uI.value > 0;
    });
    // cracks
    this.cracks.forEach((m, i) => {
      const u = m.material.uniforms;
      u.uRev.value = (F.cracks && F.cracks[i]) || 0;
      u.uI.value = cT < 0 ? 1 + 0.4 * Math.sin(t * 31 + i) : 0;
      m.visible = u.uRev.value > 0 && cT < 0.2;
    });
  }
}
