// The master corridor: one fixed architecture. Only its illumination changes.
import * as THREE from 'three';
import { CW, HW, CH, DEPTH, FRAMES } from './stage.js';

const NF = FRAMES.length;
export const NEON = new THREE.Color('#a774ff');
const NL = 4; // moving lights affecting the architecture (beams, Z)

const common = /* glsl */ `
  uniform float uFZ[${NF}];
  uniform float uFI[${NF}];
  uniform vec3 uLP[${NL}];
  uniform vec3 uLC[${NL}];
  uniform float uDim;
  uniform float uAmb;
  varying vec3 vW;
  vec3 frameGlow(vec3 p, float k) {
    float g = 0.0;
    for (int i = 0; i < ${NF}; i++) g += uFI[i] * exp(-abs(p.z - uFZ[i]) * k);
    return vec3(0.55, 0.36, 1.0) * g;
  }
  vec3 movers(vec3 p, vec3 n) {
    vec3 c = vec3(0.0);
    for (int i = 0; i < ${NL}; i++) {
      vec3 d = uLP[i] - p;
      float r2 = dot(d, d);
      float f = max(dot(normalize(d), n), 0.0) * 0.7 + 0.3;
      c += uLC[i] * f / (1.0 + r2 * 0.35);
    }
    return c;
  }
  float gridLine(float v, float period, float w) {
    float x = abs(fract(v / period) - 0.5) * period;
    float fw = fwidth(v) + 1e-4;
    return 1.0 - smoothstep(w, w + fw * 1.5, x);
  }
`;
const vert = /* glsl */ `
  varying vec3 vW;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

function uniforms() {
  return {
    uFZ: { value: FRAMES.slice() },
    uFI: { value: FRAMES.map(() => 0) },
    uLP: { value: Array.from({ length: NL }, () => new THREE.Vector3(0, -100, 0)) },
    uLC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
    uDim: { value: 1 },
    uAmb: { value: 0 },
  };
}

export class Corridor {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    const U = uniforms();
    this.U = U;

    // side walls (normal facing inwards)
    const wallMat = new THREE.ShaderMaterial({
      uniforms: { ...U, uSide: { value: 1 } },
      vertexShader: vert,
      fragmentShader: common + /* glsl */ `
        void main() {
          vec3 p = vW;
          vec3 n = vec3(-sign(p.x), 0.0, 0.0);
          vec3 base = vec3(0.020, 0.013, 0.040);
          float h = p.y / ${CH.toFixed(3)};
          vec3 fg = frameGlow(p, 0.75);
          vec3 c = base * (0.6 + 0.6 * h) + fg * 0.022 * (0.55 + 0.45 * smoothstep(0.0, 0.5, h));
          // glass panel seams + horizontal rails
          float seams = max(gridLine(p.z + 0.4, 1.75, 0.012), gridLine(p.y, 1.0, 0.01) * 0.6);
          c += seams * (0.004 + 0.022 * length(fg)) * vec3(0.6, 0.45, 1.0);
          // faint vertical sheen near each panel
          float sheen = pow(1.0 - abs(fract((p.z + 0.4) / 1.75) - 0.5) * 2.0, 6.0);
          c += sheen * 0.018 * fg;
          c += movers(p, n) * 0.18;
          c += uAmb * vec3(0.03, 0.02, 0.06);
          gl_FragColor = vec4(c * uDim, 1.0);
        }`,
      side: THREE.DoubleSide,
    });
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(DEPTH, CH, 1, 1);
      const m = new THREE.Mesh(g, wallMat);
      m.rotation.y = s * Math.PI / 2;
      m.position.set(s * HW, CH / 2, -DEPTH / 2);
      this.group.add(m);
    }
    // ceiling
    const ceilMat = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: vert,
      fragmentShader: common + /* glsl */ `
        void main() {
          vec3 p = vW;
          vec3 fg = frameGlow(p, 0.9);
          vec3 c = vec3(0.008, 0.005, 0.016) + fg * 0.012;
          float seams = max(gridLine(p.z + 0.4, 1.75, 0.012), gridLine(p.x, 1.43, 0.01));
          c += seams * (0.002 + 0.01 * length(fg)) * vec3(0.6, 0.45, 1.0);
          c += movers(p, vec3(0.0, -1.0, 0.0)) * 0.12;
          gl_FragColor = vec4(c * uDim, 1.0);
        }`,
      side: THREE.DoubleSide,
    });
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(CW, DEPTH), ceilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, CH, -DEPTH / 2);
    this.group.add(ceil);
    // back wall
    const back = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), ceilMat);
    back.position.set(0, CH / 2, -DEPTH);
    this.group.add(back);

    // floor: glossy, semi-transparent over the mirrored world (reflections)
    this.floorU = {
      ...U,
      uRevHead: { value: -DEPTH },
      uLineGlow: { value: 0 },
      uRipples: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -100, 0)) },
    };
    const floorMat = new THREE.ShaderMaterial({
      uniforms: this.floorU,
      vertexShader: vert,
      fragmentShader: common + /* glsl */ `
        uniform float uRevHead;
        uniform float uLineGlow;
        uniform vec4 uRipples[6]; // x, z, radius, strength
        void main() {
          vec3 p = vW;
          float vis = smoothstep(uRevHead + 2.5, uRevHead - 3.0, p.z);
          vec3 fg = frameGlow(p, 0.6);
          vec3 c = vec3(0.012, 0.008, 0.022);
          c += fg * 0.014 * (0.5 + 0.5 * smoothstep(${HW.toFixed(3)} - 1.2, ${HW.toFixed(3)}, abs(p.x)));
          // tiles
          float tiles = max(gridLine(p.z + 0.4, 1.75, 0.008), gridLine(p.x + 0.715, 1.43, 0.008));
          c += tiles * (0.002 + 0.008 * length(fg)) * vec3(0.6, 0.45, 1.0);
          // the travelling line's spill
          float spill = exp(-abs(p.x) * 1.4) * vis * uLineGlow;
          c += spill * vec3(0.20, 0.10, 0.45) * 0.35;
          c += movers(p, vec3(0.0, 1.0, 0.0)) * 0.22;
          // impact ripples: bright thin rings
          float rip = 0.0;
          for (int i = 0; i < 6; i++) {
            vec4 r = uRipples[i];
            float d = length(p.xz - r.xy);
            rip += r.w * exp(-pow((d - r.z) * 7.0, 2.0));
          }
          c += rip * vec3(0.45, 0.30, 0.95) * 0.5;
          c *= vis;
          // reflectivity: more mirror-like at grazing angles
          vec3 v = normalize(cameraPosition - p);
          float fres = pow(1.0 - max(v.y, 0.0), 3.0);
          float refl = (0.30 + 0.38 * fres) * vis;
          gl_FragColor = vec4(c * uDim, 1.0 - refl);
        }`,
      transparent: true,
      depthWrite: true,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(CW, DEPTH), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -DEPTH / 2);
    floor.renderOrder = 10;
    this.group.add(floor);

    // ---- neon ----
    this.frameMats = [];
    this.frameReflMats = [];
    const bar = (len, axis, th) => {
      const g = new THREE.BoxGeometry(axis === 'x' ? len : th, axis === 'y' ? len : th, axis === 'z' ? len : th);
      return g;
    };
    const mk = (mat, geo, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      return m;
    };
    FRAMES.forEach((z, i) => {
      const th = i === 0 ? 0.045 : 0.035;
      const mat = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: true });
      const rmat = new THREE.MeshBasicMaterial({ color: 0x000000 });
      this.frameMats.push(mat);
      this.frameReflMats.push(rmat);
      const inset = 0.02;
      const parts = [
        [bar(CH, 'y', th), -HW + inset, CH / 2, z],
        [bar(CH, 'y', th), HW - inset, CH / 2, z],
        [bar(CW, 'x', th), 0, CH - inset, z],
      ];
      if (i === 0) parts.push([bar(CW, 'x', th), 0, inset, z]);
      for (const [g, x, y, zz] of parts) {
        this.group.add(mk(mat, g, x, y, zz));
        const r = mk(rmat, g, x, -y, zz);
        this.group.add(r);
      }
    });
    // floor + ceiling edge rails along the corridor (the long perspective lines)
    this.railMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    this.railReflMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const railLen = 2.8;
    for (const s of [-1, 1]) {
      // floor diagonals converging towards the centre (from the reference)
      const a = new THREE.Vector3(s * (HW - 0.06), 0.004, -0.05), b = new THREE.Vector3(s * 1.05, 0.004, -11.5);
      const len = a.distanceTo(b);
      const g = new THREE.BoxGeometry(0.03, 0.006, len);
      const m = new THREE.Mesh(g, this.railMat);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.lookAt(b);
      this.group.add(m);
    }
    void railLen;
    // the centre line (travels in from the vanishing point at the start)
    this.lineMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    this.line = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 1), this.lineMat);
    this.line.position.set(0, 0.003, 0);
    this.group.add(this.line);
    this.lineFar = -DEPTH + 7;
  }

  // illumination state for this frame
  set(s) {
    const U = this.U;
    for (let i = 0; i < FRAMES.length; i++) {
      const I = s.frameI[i];
      U.uFI.value[i] = I;
      this.frameMats[i].color.copy(NEON).multiplyScalar(I * 1.9);
      this.frameReflMats[i].color.copy(NEON).multiplyScalar(I * 0.6);
    }
    this.railMat.color.copy(NEON).multiplyScalar(s.railI * 1.9);
    U.uDim.value = s.dim;
    U.uAmb.value = s.amb || 0;
    for (let i = 0; i < 4; i++) {
      const L = s.lights[i];
      if (L) {
        U.uLP.value[i].set(L.p[0], L.p[1], L.p[2]);
        U.uLC.value[i].set(L.c[0] * L.i, L.c[1] * L.i, L.c[2] * L.i);
      } else U.uLC.value[i].set(0, 0, 0);
    }
    this.floorU.uRevHead.value = s.revHead;
    this.floorU.uLineGlow.value = s.lineGlow;
    const rip = this.floorU.uRipples.value;
    for (let i = 0; i < 6; i++) {
      const r = s.ripples && s.ripples[i];
      if (r) rip[i].set(r[0], r[1], r[2], r[3]);
      else rip[i].set(0, 0, -100, 0);
    }
    // centre line from far end to its head
    const head = Math.min(s.lineHead, 0);
    const len = Math.max(0.001, head - this.lineFar);
    this.line.scale.z = len;
    this.line.position.z = this.lineFar + len / 2;
    this.line.visible = s.lineHead > this.lineFar + 0.01;
    this.lineMat.color.setRGB(0.8, 0.7, 1.0).multiplyScalar(s.lineI);
  }
}
