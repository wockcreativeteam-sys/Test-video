// The two streams: a hot core, a coloured halo, a cloud of particles that spiral (opposite senses),
// the two source lights at the vanishing point, and the collision burst.
import * as THREE from 'three';
import { beamHead, BEAM, BEAM_T_COLLIDE } from './beampath.js';
import { glowTex } from './zmark.js';
import { rng } from './anim.js';

export const BEAM_COL = { L: new THREE.Color('#e2ccff'), R: new THREE.Color('#2e9bff') };
const K = 46, DT = 0.022;

const tubeMat = (color, k, fres) =>
  new THREE.ShaderMaterial({
    uniforms: { uC: { value: color.clone() }, uI: { value: 1 }, uK: { value: k }, uF: { value: fres } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv=uv; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uC; uniform float uI,uK,uF; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float a = pow(clamp(vUv.x, 0.0, 1.0), 1.6); float d = abs(dot(normalize(vN), vV)); if (d != d) d = 0.5;
        vec3 c = uC * uI * uK * a * pow(clamp(d, 0.0, 1.0), uF);
        if (c.r != c.r || c.g != c.g || c.b != c.b) discard;
        gl_FragColor = vec4(c, 1.0); }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });

class Stream {
  constructor(parent, side, color) {
    this.side = side;
    this.color = color;
    this.core = new THREE.Mesh(new THREE.BufferGeometry(), tubeMat(new THREE.Color(1, 1, 1).lerp(color, 0.25), 7, 0.6));
    this.halo = new THREE.Mesh(new THREE.BufferGeometry(), tubeMat(color, 2.2, 2.2));
    parent.add(this.core, this.halo);
    const sm = (c, s) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
      sp.scale.set(s, s, 1);
      parent.add(sp);
      return sp;
    };
    this.head = sm(color.clone().multiplyScalar(4), 0.7);
    this.headCore = sm(new THREE.Color(6, 6, 6), 0.22);
    this.src = sm(color.clone().multiplyScalar(5), 0.4);
    this.srcCore = sm(new THREE.Color(8, 8, 8), 0.15);
    // particles
    const N = 260;
    const R = rng(side < 0 ? 101 : 202);
    this.P = [];
    for (let i = 0; i < N; i++) this.P.push({ k: R(), sp: 0.5 + R() * 0.8, a: R() * 6.28, w: (2 + R() * 4) * (side < 0 ? 1 : -1), r: 0.04 + R() * 0.16, b: 0.4 + R() * 0.8 });
    this.pos = new Float32Array(N * 3);
    this.col = new Float32Array(N * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.pg = g;
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.06, map: glowTex(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    parent.add(this.points);
    this.trail = [];
    for (let i = 0; i <= K; i++) this.trail.push(new THREE.Vector3());
  }
  apply(B, t) {
    const s = this.side;
    const on = B.vis > 0.001;
    // source point -> narrow vertical oval
    const sv = B.src;
    this.src.visible = this.srcCore.visible = sv > 0.001;
    const sx = s * BEAM.src.dx, sy = BEAM.src.y, sz = BEAM.src.z;
    this.src.position.set(sx, sy, sz);
    this.srcCore.position.set(sx, sy, sz);
    const ov = B.oval;
    this.src.scale.set(0.55 * sv + ov * 0.25, (0.55 + ov * 1.6) * sv, 1);
    this.srcCore.scale.set(0.16 * sv, (0.16 + ov * 0.6) * sv, 1);
    this.src.material.opacity = sv;
    this.srcCore.material.opacity = sv;
    const tau = B.tau;
    const vis = on && tau > 0 && tau < BEAM_T_COLLIDE + 0.02;
    this.core.visible = this.halo.visible = this.points.visible = this.head.visible = this.headCore.visible = vis;
    if (!vis) return;
    // trail = where the head has been
    for (let i = 0; i <= K; i++) beamHead(s, Math.max(0, tau - (K - i) * DT), this.trail[i]);
    // spiral the trail's particles; tube along the trail
    const curve = new THREE.CatmullRomCurve3(this.trail);
    const gc = new THREE.TubeGeometry(curve, K * 2, 0.022, 6, false);
    const gh = new THREE.TubeGeometry(curve, K * 2, 0.1, 10, false);
    this.core.geometry.dispose();
    this.halo.geometry.dispose();
    this.core.geometry = gc;
    this.halo.geometry = gh;
    this.core.material.uniforms.uI.value = B.vis;
    this.halo.material.uniforms.uI.value = B.vis;
    const h = this.trail[K];
    this.head.position.copy(h);
    this.headCore.position.copy(h);
    this.head.material.opacity = B.vis;
    this.headCore.material.opacity = B.vis;
    const tan = new THREE.Vector3(), n1 = new THREE.Vector3(), n2 = new THREE.Vector3(), p = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const spiral = B.spiral || 0;
    for (let i = 0; i < this.P.length; i++) {
      const P = this.P[i];
      const k = ((P.k - tau * P.sp * 0.45) % 1 + 1) % 1; // 1 = head, 0 = tail
      curve.getPointAt(k, p);
      curve.getTangentAt(k, tan);
      n1.crossVectors(tan, up).normalize();
      if (n1.lengthSq() < 0.1) n1.set(1, 0, 0);
      n2.crossVectors(tan, n1).normalize();
      const ang = P.a + tau * P.w * (1 + spiral * 2.5) + k * 6 * (s < 0 ? 1 : -1) * spiral;
      const rr = P.r * (0.35 + (1 - k) * 1.1) * (1 - spiral * 0.3);
      p.addScaledVector(n1, Math.cos(ang) * rr).addScaledVector(n2, Math.sin(ang) * rr);
      this.pos[i * 3] = p.x;
      this.pos[i * 3 + 1] = p.y;
      this.pos[i * 3 + 2] = p.z;
      const f = Math.pow(k, 0.8) * P.b * B.vis * 2.2;
      this.col[i * 3] = this.color.r * f + 0.2 * f;
      this.col[i * 3 + 1] = this.color.g * f + 0.2 * f;
      this.col[i * 3 + 2] = this.color.b * f + 0.2 * f;
    }
    this.pg.attributes.position.needsUpdate = true;
    this.pg.attributes.color.needsUpdate = true;
  }
}

export class Beams {
  constructor(parent) {
    this.L = new Stream(parent, -1, BEAM_COL.L);
    this.R = new Stream(parent, 1, BEAM_COL.R);
    const sm = (c) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
      parent.add(sp);
      return sp;
    };
    this.burstW = sm(new THREE.Color(9, 9, 10));
    this.burstV = sm(new THREE.Color('#9a6bff').multiplyScalar(5));
    this.burstB = sm(new THREE.Color('#2e9bff').multiplyScalar(5));
    for (const b of [this.burstW, this.burstV, this.burstB]) b.position.copy(BEAM.C);
  }
  apply(B, t) {
    this.L.apply(B, t);
    this.R.apply(B, t);
    const k = B.burst || 0; // 0..1 envelope
    const g = B.burstGrow || 0;
    const show = k > 0.001;
    this.burstW.visible = this.burstV.visible = this.burstB.visible = show;
    if (!show) return;
    this.burstW.scale.set(1 + g * 7, 1 + g * 7, 1);
    this.burstW.material.opacity = k;
    this.burstV.scale.set(2 + g * 16, 1.5 + g * 9, 1);
    this.burstV.position.x = BEAM.C.x - 0.3 * g;
    this.burstV.material.opacity = k * 0.9;
    this.burstB.scale.set(2 + g * 14, 1.5 + g * 10, 1);
    this.burstB.position.x = BEAM.C.x + 0.3 * g;
    this.burstB.material.opacity = k * 0.9;
  }
}
