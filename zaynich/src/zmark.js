// The Z: a physical, bevelled, extruded object. Its front carries two distinct currents — white-violet
// and electric blue — that follow the letter's stroke; light runs along its edges and sheds particles.
import * as THREE from 'three';
import { rng } from './anim.js';

export const ZW = 2.2, ZH = 2.7, ZS = 0.56, ZD = 0.62; // width, height, stroke, depth
const DX = ZS * 1.42; // horizontal width of the diagonal band

function outline() {
  const w = ZW / 2, h = ZH / 2;
  return [
    [-w, h], [w, h], [w, h - ZS], [-w + DX, -h + ZS], [w, -h + ZS], [w, -h], [-w, -h], [-w, -h + ZS], [w - DX, h - ZS], [-w, h - ZS],
  ];
}

const capFrag = /* glsl */ `
  uniform float uTime, uSpeed, uI, uCalm;
  uniform vec3 uA, uB;
  varying vec2 vP;
  varying vec3 vN;
  varying vec3 vV;
  const float W = ${(ZW / 2).toFixed(4)}, H = ${(ZH / 2).toFixed(4)}, S = ${ZS.toFixed(4)}, DXX = ${DX.toFixed(4)};
  // nearest point on the stroke's centre line -> (arc param, signed lateral)
  void seg(vec2 p, vec2 a, vec2 b, float s0, inout float best, inout float sOut, inout float lat) {
    vec2 ab = b - a;
    float L = length(ab);
    float u = clamp(dot(p - a, ab) / (L * L), 0.0, 1.0);
    vec2 q = a + ab * u;
    float d = length(p - q);
    if (d < best) {
      best = d;
      sOut = s0 + u * L;
      vec2 n = vec2(-ab.y, ab.x) / L;
      lat = dot(p - q, n);
    }
  }
  void main() {
    float yT = H - S * 0.5, yB = -H + S * 0.5;
    vec2 A = vec2(-W, yT), B = vec2(W - DXX * 0.5, yT), C = vec2(-W + DXX * 0.5, yB), D = vec2(W, yB);
    float best = 1e9, s = 0.0, lat = 0.0;
    float L1 = length(B - A), L2 = length(C - B);
    seg(vP, A, B, 0.0, best, s, lat);
    seg(vP, B, C, L1, best, s, lat);
    seg(vP, C, D, L1 + L2, best, s, lat);
    float hw = S * 0.5;
    float l = clamp(lat / hw, -1.0, 1.0);
    float ph = uTime * uSpeed;
    // two currents: violet on one side of the stroke, blue on the other
    float f1 = pow(0.5 + 0.5 * sin(s * 7.0 - ph * 5.0 + sin(s * 2.3 + ph) * 0.8), mix(5.0, 2.0, uCalm));
    float f2 = pow(0.5 + 0.5 * sin(s * 6.0 - ph * 6.2 + 1.7 + cos(s * 1.7 - ph * 0.7) * 0.9), mix(5.0, 2.0, uCalm));
    float sideA = smoothstep(0.35, -0.55, l);
    float sideB = smoothstep(-0.35, 0.55, l);
    vec3 c = uA * (0.28 + 1.5 * f1) * sideA + uB * (0.28 + 1.5 * f2) * sideB;
    // bright seam where the currents meet + rim
    c += vec3(0.95, 0.9, 1.0) * exp(-l * l * 60.0) * (0.5 + 0.5 * f1 * f2) * 0.9;
    c += mix(uA, uB, 0.5 + 0.5 * l) * pow(abs(l), 10.0) * 0.8;
    // glossy front: a little fresnel sheen
    float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0);
    c += vec3(0.6, 0.55, 1.0) * fr * 0.25;
    gl_FragColor = vec4(c * uI, 1.0);
  }
`;
const capVert = /* glsl */ `
  varying vec2 vP;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vP = position.xy;
    vN = normalMatrix * normal;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vV = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

function glowSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.5)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
export const GLOW = { tex: null };
export function glowTex() {
  if (!GLOW.tex) GLOW.tex = glowSprite();
  return GLOW.tex;
}

export class ZMark {
  constructor(parent) {
    this.group = new THREE.Group();
    parent.add(this.group);
    const pts = outline();
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: ZD, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.045, bevelSegments: 4, curveSegments: 1 });
    geo.translate(0, 0, -ZD / 2);
    this.U = {
      uTime: { value: 0 }, uSpeed: { value: 1 }, uI: { value: 1 }, uCalm: { value: 0 },
      uA: { value: new THREE.Color('#c9a2ff') }, uB: { value: new THREE.Color('#2f9dff') },
    };
    const cap = new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: capVert, fragmentShader: capFrag });
    this.side = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#2a1f4a'), metalness: 0.75, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.6, emissive: new THREE.Color('#3a2a8a'), emissiveIntensity: 0.25 });
    this.mesh = new THREE.Mesh(geo, [cap, this.side]);
    this.group.add(this.mesh);

    // edge light: tubes around the front and back outlines, colour flowing along them
    const ring = [...pts, pts[0]];
    const mkEdge = (z, k) => {
      const path = new THREE.CurvePath();
      for (let i = 0; i < ring.length - 1; i++) {
        path.add(new THREE.LineCurve3(new THREE.Vector3(ring[i][0], ring[i][1], z), new THREE.Vector3(ring[i + 1][0], ring[i + 1][1], z)));
      }
      const g = new THREE.TubeGeometry(path, 400, 0.016, 5, true);
      const m = new THREE.ShaderMaterial({
        uniforms: { ...this.U, uK: { value: k } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} `,
        fragmentShader: `uniform float uTime,uSpeed,uI,uK; uniform vec3 uA,uB; varying vec2 vUv;
          void main(){ float s = vUv.x; float w = 0.5+0.5*sin(s*6.2831*3.0 - uTime*uSpeed*2.5);
            vec3 c = mix(uA, uB, w) * (1.2 + 2.2*pow(w,4.0));
            gl_FragColor = vec4(c*uI*uK, 1.0);} `,
      });
      const e = new THREE.Mesh(g, m);
      this.group.add(e);
      return e;
    };
    mkEdge(ZD / 2 + 0.062, 1.3);
    mkEdge(-ZD / 2 - 0.062, 0.6);
    // perimeter sampler for particles
    this.per = [];
    let L = 0;
    for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i], b = ring[i + 1];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      this.per.push({ a, b, l, L0: L });
      L += l;
    }
    this.perL = L;
    const N = 420;
    const R = rng(4242);
    this.parts = [];
    for (let i = 0; i < N; i++) this.parts.push({ u: R(), sp: 0.04 + R() * 0.09, life: 0.6 + R() * 1.2, ph: R(), z: (R() < 0.7 ? 1 : -1) * (ZD / 2 + 0.06), dir: new THREE.Vector3(R() - 0.5, R() - 0.5, R() * 0.8).normalize(), c: R() });
    this.pGeo = new THREE.BufferGeometry();
    this.pPos = new Float32Array(N * 3);
    this.pCol = new Float32Array(N * 3);
    this.pGeo.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    this.pGeo.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3));
    this.pMat = new THREE.PointsMaterial({ size: 0.05, map: glowTex(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
    this.points = new THREE.Points(this.pGeo, this.pMat);
    this.group.add(this.points);
    // halo behind the letter
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color('#6a4cff'), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    this.halo.scale.set(4.5, 4.5, 1);
    this.halo.position.z = -0.6;
    this.group.add(this.halo);
  }
  perPoint(u) {
    const s = (((u % 1) + 1) % 1) * this.perL;
    for (const p of this.per) {
      if (s <= p.L0 + p.l) {
        const k = (s - p.L0) / p.l;
        return [p.a[0] + (p.b[0] - p.a[0]) * k, p.a[1] + (p.b[1] - p.a[1]) * k];
      }
    }
    return this.per[0].a;
  }
  apply(Z, t) {
    this.group.visible = Z.vis > 0.001;
    if (!this.group.visible) return;
    this.group.position.set(Z.p[0], Z.p[1], Z.p[2]);
    this.group.rotation.set(0, Z.rotY, 0);
    this.group.scale.setScalar(Z.scale ?? 1);
    this.U.uTime.value = Z.flowT ?? t;
    this.U.uSpeed.value = 1;
    this.U.uI.value = Z.intensity * Z.vis;
    this.U.uCalm.value = Z.calm || 0;
    this.side.emissiveIntensity = 0.25 * Z.intensity;
    this.halo.material.opacity = 0.35 * Z.vis * (Z.halo ?? 1);
    // particles stream along the edges and drift off
    const ft = Z.flowT ?? t;
    const a = new THREE.Color('#d6b8ff'), b = new THREE.Color('#3aa8ff');
    const amt = Z.particles ?? 1;
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i];
      const age = ((ft / p.life + p.ph) % 1 + 1) % 1;
      const u = p.u + ft * p.sp * (Z.calm ? 1 - Z.calm * 0.6 : 1);
      const [x, y] = this.perPoint(u);
      const drift = age * age * (0.55 - (Z.calm || 0) * 0.45);
      this.pPos[i * 3] = x + p.dir.x * drift;
      this.pPos[i * 3 + 1] = y + p.dir.y * drift;
      this.pPos[i * 3 + 2] = p.z + Math.sign(p.z) * p.dir.z * drift;
      const fade = Math.sin(age * Math.PI) * amt * Z.vis * 1.6;
      const c = p.c < 0.5 ? a : b;
      this.pCol[i * 3] = c.r * fade;
      this.pCol[i * 3 + 1] = c.g * fade;
      this.pCol[i * 3 + 2] = c.b * fade;
    }
    this.pGeo.attributes.position.needsUpdate = true;
    this.pGeo.attributes.color.needsUpdate = true;
  }
}
