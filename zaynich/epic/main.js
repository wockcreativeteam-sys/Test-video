// HUMANITY WINS: the LED content (2208 x 720), a 3D world seen through the anamorphic LED frame
// from the audience's sweet spot. Same locked camera, frame and Z as the film; everything else is new:
//   the cathedral of light (a life from inside), the dark crystalline mass, the performers' waves
//   of light, the two forces, the Z rising taller than the screen, the shatter, the Earth waking.
// Objects behind the screen plane are seen through the frame only; objects in front of it cross the
// frame and fill the black around it. A pure function of show time (zaynich/stage/epic.js).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { W, H, WIN, FOV, CAM_Y, CAM_D, HW, CH, FOCAL } from '../src/stage.js';
import { ZMark, glowTex } from '../src/zmark.js';
import { LEDFrame } from '../src/ledframe.js';
import { clamp, smooth, rng, noise1, Track } from '../src/anim.js';
import { END, T, HEART, STRIKES_A, strikesB, handsLED, WORDS } from '../stage/epic.js';

const FPS = 24;
const canvas = document.getElementById('out');
canvas.width = W;
canvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.autoClear = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 400);
camera.position.set(0, CAM_Y, CAM_D);
camera.lookAt(0, CAM_Y, 0);
camera.updateMatrixWorld();

const world = new THREE.Scene();
const frameScene = new THREE.Scene();
const ledFrame = new LEDFrame(frameScene);
// environment for the Z's metal and the shards' obsidian
{
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x06040c);
  const strip = (w, h, x, y, z, ry, c, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    s.add(m);
  };
  for (let k = -3; k <= 3; k++) {
    strip(0.08, 6, -6, 0, k * 3, Math.PI / 2, '#b48cff', 3);
    strip(0.08, 6, 6, 0, k * 3, Math.PI / 2, '#7ab8ff', 3);
  }
  strip(12, 0.1, 0, 4, -6, 0, '#c9a6ff', 4);
  strip(8, 4, 0, 7, 0, 0, '#3b2a66', 1);
  const pm = new THREE.PMREMGenerator(renderer);
  world.environment = pm.fromScene(s, 0.02).texture;
  pm.dispose();
}
world.environmentIntensity = 0.8;
const hemi = new THREE.HemisphereLight(0x8a7ab8, 0x0a0612, 0.25);
const key = new THREE.DirectionalLight(0xfff0f0, 1.2);
key.position.set(1, 5, 6);
const redLight = new THREE.PointLight(0xff3020, 0, 0, 1.2);
const zLight = new THREE.PointLight(0xb8a0ff, 0, 0, 1.0);
const redL2 = [0, 1, 2].map(() => new THREE.PointLight(0xff2a10, 0, 0, 1.3));
world.add(hemi, key, redLight, zLight, ...redL2);

// ---------------------------------------------------------------- the cathedral of light
const ARCH_Z = [];
for (let z = -0.8; z > -72; z -= 1.2 + Math.abs(z) * 0.055) ARCH_Z.push(z);
const AW = 7.6, AH = 6.4;
const archMat = (i) => new THREE.ShaderMaterial({
  clipping: true,
  uniforms: { uC: { value: new THREE.Color() }, uI: { value: 0 }, uT: { value: 0 } },
  vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform vec3 uC; uniform float uI, uT; varying vec2 vUv; varying vec3 vW;
    void main(){
      float pulse = 0.75 + 0.25 * sin(vUv.x * 40.0 - uT * 3.0 + ${(i * 1.7).toFixed(2)});
      float fog = exp(-abs(vW.z) * 0.03);
      gl_FragColor = vec4(uC * uI * pulse * fog, 1.0); }`,
});
const arches = ARCH_Z.map((z, i) => {
  const pts = [];
  for (let k = 0; k <= 48; k++) {
    const a = Math.PI * (k / 48);
    pts.push(new THREE.Vector3(-Math.cos(a) * AW, Math.sin(a) * AH * (1 - 0.12 * Math.sin(a * 2)), 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const m = archMat(i);
  const a = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.055, 6, false), m);
  const b = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.02, 4, false), m);
  a.position.z = z;
  b.position.z = z - 0.45;
  b.scale.setScalar(0.94);
  world.add(a, b);
  return { z, m, a, b };
});
const archVis = () => arches.forEach((x) => { x.a.visible = x.b.visible = x.vis; });
// the ribs that run the length of the vault
const ribs = new THREE.Group();
{
  const pos = [];
  for (let r = 1; r < 12; r++) {
    const a = Math.PI * (r / 12);
    const x = -Math.cos(a) * AW, y = Math.sin(a) * AH * (1 - 0.12 * Math.sin(a * 2));
    pos.push(x, y, 0, x, y, -72);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  ribs.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(0.35, 0.2, 0.6), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending })));
  world.add(ribs);
}
// a floor that carries the arches' light (a glossy black floor, the light in it computed)
const floorU = { uZ: { value: ARCH_Z.slice(0, 32) }, uI: { value: new Array(32).fill(0) }, uC: { value: new Array(32).fill(0).map(() => new THREE.Color()) }, uRed: { value: 0 }, uFront: { value: -100 } };
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 80), new THREE.ShaderMaterial({
  clipping: true,
  uniforms: floorU,
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform float uZ[32]; uniform float uI[32]; uniform vec3 uC[32]; uniform float uRed, uFront; varying vec3 vW;
    void main(){
      vec3 c = vec3(0.0);
      for (int i = 0; i < 32; i++) {
        float d = abs(vW.z - uZ[i]);
        float x = abs(vW.x) / 7.6;
        c += uC[i] * uI[i] * (exp(-d * 2.2) * 0.12 + exp(-d * 0.5) * 0.012) * (0.4 + 0.6 * smoothstep(0.6, 1.0, x));
      }
      // the mass's red heat on the floor near its front
      c += vec3(0.9, 0.12, 0.05) * uRed * exp(-abs(vW.z - uFront) * 0.5) * 0.25;
      float fog = exp(-abs(vW.z) * 0.03);
      gl_FragColor = vec4(c * fog, 1.0); }`,
}));
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, 0, -36);
world.add(floor);
// the life inside it: cells streaming towards us
const NC = 4200;
const cellG = new THREE.BufferGeometry();
const cellP = new Float32Array(NC * 3), cellC = new Float32Array(NC * 3);
cellG.setAttribute('position', new THREE.BufferAttribute(cellP, 3));
cellG.setAttribute('color', new THREE.BufferAttribute(cellC, 3));
const cells = new THREE.Points(cellG, new THREE.PointsMaterial({ size: 0.09, map: glowTex(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
world.add(cells);
const CELL = (() => {
  const R = rng(11), o = [];
  for (let i = 0; i < NC; i++) o.push({ a: R() * Math.PI, r: Math.sqrt(R()) * 0.92, z0: R() * 74, sp: 1.2 + R() * 3.5, ph: R() * 10, c: R(), big: R() < 0.06 });
  return o;
})();

// ---------------------------------------------------------------- the darkness
const NS = 1600;
const shardGeo = new THREE.OctahedronGeometry(1, 0);
const shardMat = new THREE.MeshStandardMaterial({ color: 0x040306, emissive: new THREE.Color(0x1a0201), metalness: 1.0, roughness: 0.16, envMapIntensity: 0.18, transparent: true });
const edgeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.25, 0.08), wireframe: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
const shards = new THREE.InstancedMesh(shardGeo, shardMat, NS);
const edges = new THREE.InstancedMesh(shardGeo, edgeMat, NS);
shards.frustumCulled = edges.frustumCulled = false;
world.add(shards, edges);
const SH = (() => {
  const R = rng(66), o = [];
  for (let i = 0; i < NS; i++) {
    o.push({
      rx: R() * 2 - 1, ry: R(), d: Math.pow(R(), 0.8), s: 0.14 + Math.pow(R(), 2.0) * 1.0, ph: R() * 10,
      ax: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), spin: 0.2 + R() * 0.8, stretch: 1.8 + R() * 2.2,
      burst: i < 70, bx: (R() < 0.5 ? -1 : 1) * (2.2 + R() * 4), by: -0.8 + R() * 4.2, bt: 47.3 + R() * 0.7,
      sv: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5),
    });
  }
  return o;
})();
const FRONT = new Track([[0, -90], [41, -90], [48, -30, 'out'], [70, -6, 'sio'], [80, 1.6, 'io'], [104, 1.6], [114, -0.5, 'sio'], [118, -0.5]]);
const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
function placeShards(t) {
  const front = FRONT.at(t);
  const shat = t - T.shatter;
  const tremble = smooth(104, 117, t) * (shat < 0 ? 1 : 0);
  for (let i = 0; i < NS; i++) {
    const s = SH[i];
    let x = s.rx * HW * 1.45 + 0.4 * noise1(t * 0.3 + s.ph, 4);
    let y = 0.05 + s.ry * CH * 1.3 + 0.3 * noise1(t * 0.25 + s.ph, 9);
    let z = front - s.d * 58;
    // the spill: in front of the screen they spread wide and cover everything
    if (z > -1) {
      const k = smooth(-1, 1.6, z);
      x *= 1 + 1.4 * k;
      y = CAM_Y + (y - CAM_Y) * (1 + 0.9 * k);
      // keep the centre (the performers' light) readable: push them out to the edges
      const cx = Math.abs(x) < 2.2 ? Math.sign(x || 1) * (2.2 + (2.2 - Math.abs(x)) * 0.6) : x;
      x = x + (cx - x) * k;
    }
    let size = s.s * smooth(-80, -66, z) * (0.8 + 0.4 * smooth(-30, 0, z)) * (1 - 0.6 * smooth(-1, 1.6, z));
    if (s.burst && t > s.bt - 0.8 && t < s.bt + 1.2) {
      // the first burst: out of the depth, over the frame, past the audience
      const u = clamp((t - (s.bt - 0.8)) / 1.4);
      const e = u * u * u;
      x = s.rx * 0.6 + (s.bx - s.rx * 0.6) * e;
      y = CAM_Y + (s.by - CAM_Y) * e;
      z = -32 + 38 * e;
      size = 0.25 + s.s * 0.45;
    } else if (s.burst && t >= s.bt + 1.2 && t < 70) size = 0;
    q.setFromAxisAngle(s.ax, t * s.spin + s.ph);
    if (tremble > 0) {
      x += tremble * 0.04 * Math.sin(t * 40 + s.ph * 7);
      y += tremble * 0.04 * Math.sin(t * 37 + s.ph * 5);
    }
    if (shat > 0) {
      // THE SHATTER: blown apart from the Z's light, towards the audience and out to every side
      v3.set(x, y - CAM_Y, z + 2).normalize();
      const sp = 7 + 9 * ((s.ph * 13) % 1);
      const e = 1 - Math.exp(-shat * 1.8);
      x += (v3.x * sp + s.sv.x * 3) * e;
      y += (v3.y * sp + s.sv.y * 3) * e;
      z += (Math.abs(v3.z) * 4 + 3) * e;
      q.setFromAxisAngle(s.ax, t * s.spin + s.ph + shat * 9);
      size *= Math.max(0, 1 - shat / 2.4);
    }
    if (t >= T.reborn + 1) size = 0;
    sc.set(size, size * s.stretch, size);
    mtx.compose(v3.set(x, y, z), q, sc);
    shards.setMatrixAt(i, mtx);
    edges.setMatrixAt(i, mtx);
  }
  shards.instanceMatrix.needsUpdate = edges.instanceMatrix.needsUpdate = true;
  const lit = t > 41 && t < T.reborn + 1;
  shards.visible = edges.visible = lit;
  // the edges glow molten red; at the shatter they burn white-violet and go out
  const hot = shat > 0 ? Math.max(0, 1 - shat / 2.2) : 1;
  edgeMat.color.setRGB(1.6, 0.25, 0.08).lerp(new THREE.Color(2.2, 1.6, 3.0), smooth(0, 0.25, shat));
  edgeMat.opacity = 0.4 * hot * (0.75 + 0.25 * Math.sin(t * 3.1));
  shardMat.opacity = shat > 0 ? Math.max(0, 1 - shat / 1.6) : 1;
  redLight.position.set(0, 3.2, front + 1.0);
  redLight.intensity = lit ? 25 * (shat > 0 ? Math.max(0, 1 - shat) : 1) : 0;
  redL2.forEach((l, i) => { l.position.set((i - 1) * 3.2, 0.8 + (i % 2) * 1.6, front - 4 - i * 3); l.intensity = redLight.intensity * 0.8; });
  return front;
}

// ---------------------------------------------------------------- light: waves, hands, Z, rays
const ledToWorld = (p, z = 0.3) => {
  const d = CAM_D - z;
  return new THREE.Vector3(((p[0] - W / 2) * d) / FOCAL, CAM_Y - ((p[1] - H / 2) * d) / FOCAL, z);
};
const sprite = (col, s) => {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(col), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false }));
  m.scale.set(s, s, 1);
  world.add(m);
  return m;
};
const VIOLET = new THREE.Color('#b48cff'), BLUE = new THREE.Color('#3aa0ff');
const STRIKES = [...STRIKES_A.map(([t]) => ({ t, who: 'A' })), ...strikesB.map(([t]) => ({ t, who: 'B' }))];
for (const s of STRIKES) {
  s.ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 64), new THREE.MeshBasicMaterial({ color: (s.who === 'A' ? VIOLET : BLUE).clone().multiplyScalar(4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.core = sprite(s.who === 'A' ? '#c9a6ff' : '#6ab8ff', 1.2);
  s.hit = sprite('#ff5a30', 3);
  world.add(s.ring);
  const n = 60, R = rng(Math.round(s.t * 10));
  s.sp = Array.from({ length: n }, () => new THREE.Vector3(R() - 0.5, R() - 0.5, (R() - 0.2) * 0.6).normalize().multiplyScalar(1 + R() * 2.5));
  s.spG = new THREE.BufferGeometry();
  s.spP = new Float32Array(n * 3);
  s.spG.setAttribute('position', new THREE.BufferAttribute(s.spP, 3));
  s.spark = new THREE.Points(s.spG, new THREE.PointsMaterial({ size: 0.09, map: glowTex(), color: (s.who === 'A' ? VIOLET : BLUE).clone().multiplyScalar(3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  world.add(s.spark);
}
function waves(t) {
  let redFlash = 0;
  for (const s of STRIKES) {
    const d = t - s.t;
    const on = d > -0.05 && d < 2.2;
    s.ring.visible = s.core.visible = s.hit.visible = s.spark.visible = on;
    if (!on) continue;
    if (!s.o) {
      const H_ = handsLED(s.t)[s.who];
      const hp = s.who === 'A' ? [(H_.R[0] + H_.L[0]) / 2, (H_.R[1] + H_.L[1]) / 2] : [(H_.R[0] + H_.L[0]) / 2, (H_.R[1] + H_.L[1]) / 2];
      s.o = ledToWorld(hp, 0.4);
      s.target = new THREE.Vector3(s.o.x * 0.25, 1.4 + (s.o.y - 1.4) * 0.3, FRONT.at(s.t + 0.75) + 0.6);
    }
    const TRAV = 0.75;
    const u = clamp(d / TRAV);
    const p = s.o.clone().lerp(s.target, u * u * (3 - 2 * u));
    s.ring.position.copy(p);
    s.ring.scale.setScalar(0.6 + 2.4 * u);
    s.ring.material.opacity = d < TRAV ? 1 : 0;
    s.core.position.copy(p);
    s.core.material.opacity = d < TRAV ? 1 : 0;
    s.core.scale.setScalar(1.4 + 2.5 * u);
    // it breaks on the mass
    const hd = d - TRAV;
    s.hit.position.copy(s.target);
    s.hit.material.opacity = hd > 0 ? Math.max(0, 1 - hd / 0.9) : 0;
    s.hit.scale.setScalar(2 + hd * 6);
    for (let i = 0; i < s.sp.length; i++) {
      const k = hd > 0 ? (1 - Math.exp(-hd * 2.5)) * 1.6 : 0;
      s.spP[i * 3] = s.target.x + s.sp[i].x * k;
      s.spP[i * 3 + 1] = s.target.y + s.sp[i].y * k - hd * hd * 0.6;
      s.spP[i * 3 + 2] = s.target.z + s.sp[i].z * k;
    }
    s.spG.attributes.position.needsUpdate = true;
    s.spark.material.opacity = hd > 0 ? Math.max(0, 1 - hd / 1.4) : 0;
    if (hd > 0 && hd < 0.25) redFlash = Math.max(redFlash, 1 - hd / 0.25);
  }
  return redFlash;
}
// the two forces: lights in their hands, and their trails
const handA = sprite('#c9a6ff', 0.6), handB = sprite('#6ab8ff', 0.6), fused = sprite('#ffffff', 1);
const NTR = 28;
const trailG = new THREE.BufferGeometry();
const trailP = new Float32Array(NTR * 2 * 3), trailC = new Float32Array(NTR * 2 * 3);
trailG.setAttribute('position', new THREE.BufferAttribute(trailP, 3));
trailG.setAttribute('color', new THREE.BufferAttribute(trailC, 3));
const trails = new THREE.Points(trailG, new THREE.PointsMaterial({ size: 0.12, map: glowTex(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
world.add(trails);
function forces(t) {
  const on = smooth(92, 95, t) * (1 - smooth(104.5, 107, t));
  const merge = smooth(99.6, 100.05, t);
  handA.visible = handB.visible = trails.visible = on > 0.001;
  fused.visible = t > 99.5 && t < 112;
  if (!handA.visible && !fused.visible) return;
  const Hs = handsLED(t);
  const pa = ledToWorld(Hs.A.R, 0.4), pb = ledToWorld(Hs.B.L, 0.4);
  handA.position.copy(pa);
  handB.position.copy(pb);
  const s = (0.5 + 0.9 * on) * (1 - merge * 0.5) * (1 + 0.12 * Math.sin(t * 6));
  handA.scale.set(s, s, 1);
  handB.scale.set(s, s, 1);
  handA.material.opacity = handB.material.opacity = on;
  for (let i = 0; i < NTR; i++) {
    const tp = t - (i + 1) * 0.07;
    const Hp = handsLED(tp);
    const a = ledToWorld(Hp.A.R, 0.4), b = ledToWorld(Hp.B.L, 0.4);
    const f = on * (1 - i / NTR) * 0.8;
    trailP.set([a.x, a.y, a.z], i * 6);
    trailP.set([b.x, b.y, b.z], i * 6 + 3);
    trailC.set([VIOLET.r * f, VIOLET.g * f, VIOLET.b * f], i * 6);
    trailC.set([BLUE.r * f, BLUE.g * f, BLUE.b * f], i * 6 + 3);
  }
  trailG.attributes.position.needsUpdate = trailG.attributes.color.needsUpdate = true;
  // the touch: one white light, then it becomes the Z's source
  const mid = pa.clone().lerp(pb, 0.5);
  fused.position.copy(mid);
  const fl = Math.exp(-Math.max(0, t - 100) * 2.5);
  const fs = merge * (1.2 + 4.5 * fl + 1.5 * smooth(104, 111, t));
  fused.scale.set(fs, fs, 1);
  fused.material.opacity = merge * (1 - smooth(110, 112, t));
}
// the Z
const zmark = new ZMark(world);
const zTrack = {
  y: new Track([[0, -4], [T.zrise, -4], [T.zfull, CAM_Y, 'out'], [T.reborn, CAM_Y], [T.reborn + 4, 1.6, 'sio'], [T.earth, 1.6], [T.earth + 5, 2.95, 'sio'], [T.brand, 2.95], [T.word - 0.5, 2.12, 'io'], [END, 2.12]]),
  z: new Track([[0, 0.7], [T.reborn, 0.7], [T.reborn + 4, -3, 'sio'], [T.earth, -3], [T.earth + 5, -16, 'sio'], [T.brand, -16], [T.word - 0.5, 0.25, 'io'], [END, 0.25]]),
  s: new Track([[0, 1.55], [T.reborn, 1.55], [T.reborn + 4, 1.05, 'sio'], [T.earth, 1.05], [T.earth + 5, 2.1, 'sio'], [T.brand, 2.1], [T.word - 0.5, 0.55, 'io'], [END, 0.55]]),
  r: new Track([[0, -0.9], [T.zrise, -0.9], [T.zfull, 0, 'out'], [T.brand, 0], [T.word - 0.5, Math.PI * 2, 'io'], [END, Math.PI * 2]]),
};
function theZ(t) {
  const vis = smooth(T.zrise, T.zrise + 0.8, t) * (1 - smooth(END - 2.5, END, t));
  const flash = Math.exp(-Math.max(0, t - T.shatter) * 2) * (t > T.shatter ? 2 : 0);
  zmark.apply({
    vis, p: [0, zTrack.y.at(t), zTrack.z.at(t)], rotY: zTrack.r.at(t), scale: zTrack.s.at(t),
    intensity: 1 + 0.6 * smooth(T.zfull - 2, T.shatter, t) + flash + 0.3 * Math.sin(t * 2.2) * smooth(104, 106, t),
    halo: 1.8, particles: 1.6, calm: smooth(T.brand, T.word, t) * 0.6,
  }, t);
  zLight.position.set(0, zTrack.y.at(t), zTrack.z.at(t) + 1.5);
  zLight.intensity = vis * (25 + 60 * flash);
  return vis;
}
// god rays from behind the Z
const rayTex = (() => {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 256, 0, 0);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 16, 256);
  const gx = g.createLinearGradient(0, 0, 16, 0);
  g.globalCompositeOperation = 'destination-in';
  gx.addColorStop(0, 'rgba(0,0,0,0)');
  gx.addColorStop(0.5, 'rgba(0,0,0,1)');
  gx.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gx;
  g.fillRect(0, 0, 16, 256);
  return new THREE.CanvasTexture(c);
})();
const rays = new THREE.Group();
const RAYN = 22;
for (let i = 0; i < RAYN; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5 + (i % 3) * 0.3, 16), new THREE.MeshBasicMaterial({ map: rayTex, color: new THREE.Color(i % 2 ? '#b48cff' : '#5aa8ff'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.geometry.translate(0, 8, 0);
  rays.add(m);
}
world.add(rays);
function godRays(t) {
  const a = smooth(T.zrise + 1, T.zfull, t) * (1 - smooth(T.reborn + 2, T.reborn + 5, t)) + smooth(T.earth + 2, T.earth + 6, t) * (1 - smooth(T.word + 2, T.word + 6, t)) * 0.9;
  rays.visible = a > 0.01;
  if (!rays.visible) return;
  rays.position.set(0, zTrack.y.at(t), zTrack.z.at(t) - 1.2);
  rays.scale.setScalar(zTrack.s.at(t) * (1 + 0.5 * Math.exp(-Math.max(0, t - T.shatter) * 1.5) * (t > T.shatter ? 1 : 0)));
  rays.children.forEach((m, i) => {
    m.rotation.z = (i / RAYN) * Math.PI * 2 + t * 0.08 * (i % 2 ? 1 : -1);
    m.material.opacity = a * (0.18 + 0.12 * Math.sin(t * 1.3 + i * 2.1));
  });
}
// the shatter's light: a burst of points
const NB = 2600;
const burstG = new THREE.BufferGeometry();
const burstP = new Float32Array(NB * 3), burstC = new Float32Array(NB * 3);
burstG.setAttribute('position', new THREE.BufferAttribute(burstP, 3));
burstG.setAttribute('color', new THREE.BufferAttribute(burstC, 3));
const burst = new THREE.Points(burstG, new THREE.PointsMaterial({ size: 0.07, map: glowTex(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
world.add(burst);
const BV = (() => {
  const R = rng(5), o = [];
  for (let i = 0; i < NB; i++) o.push({ v: new THREE.Vector3(R() - 0.5, R() - 0.5, R() * 0.9).normalize().multiplyScalar(2 + R() * 9), c: R() < 0.33 ? VIOLET : R() < 0.5 ? BLUE : new THREE.Color('#ffd9a0') });
  return o;
})();
function shatterBurst(t) {
  const d = t - T.shatter;
  burst.visible = d > 0 && d < 4;
  if (!burst.visible) return;
  const e = 1 - Math.exp(-d * 1.6);
  for (let i = 0; i < NB; i++) {
    const b = BV[i];
    burstP[i * 3] = b.v.x * e;
    burstP[i * 3 + 1] = CAM_Y + b.v.y * e - d * d * 0.15;
    burstP[i * 3 + 2] = 0.6 + b.v.z * e * 0.5;
    const f = Math.max(0, 1 - d / 4) * 2;
    burstC[i * 3] = b.c.r * f;
    burstC[i * 3 + 1] = b.c.g * f;
    burstC[i * 3 + 2] = b.c.b * f;
  }
  burstG.attributes.position.needsUpdate = burstG.attributes.color.needsUpdate = true;
}
// the opening pulse
const heart = sprite('#ff8aa0', 1);
heart.position.set(0, CAM_Y, -40);

// ---------------------------------------------------------------- the Earth
const ER = 18;
const earthU = { uSpread: { value: 0 }, uT: { value: 0 }, uI: { value: 0 } };
const earth = new THREE.Mesh(new THREE.SphereGeometry(ER, 128, 96), new THREE.ShaderMaterial({
  clipping: true,
  uniforms: earthU,
  vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec3 vW; void main(){ vN = normalize(normalMatrix*normal); vP = normalize(position); vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform float uSpread, uT, uI; varying vec3 vN; varying vec3 vP; varying vec3 vW;
    float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
    float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*n3(p); p*=2.03; a*=0.5; } return s; }
    void main(){
      vec3 p = vP;
      float land = smoothstep(0.50, 0.54, fbm(p * 2.2 + 3.0));
      vec3 ocean = vec3(0.01, 0.015, 0.05), ground = vec3(0.04, 0.03, 0.07);
      vec3 c = mix(ocean, ground, land);
      // the lights of humanity, waking outward from one point
      float wake = smoothstep(uSpread, uSpread - 0.35, acos(clamp(dot(p, normalize(vec3(0.15, 0.85, 0.5))), -1.0, 1.0)));
      float city = pow(n3(p * 90.0), 6.0) * 6.0 + pow(n3(p * 30.0 + 7.0), 4.0) * 1.5;
      c += vec3(1.0, 0.72, 0.4) * city * land * wake * 1.6;
      // atmosphere at the rim
      float rim = pow(1.0 - abs(dot(normalize(vN), vec3(0.0, 0.0, 1.0))), 3.0);
      c += mix(vec3(0.35, 0.25, 1.0), vec3(0.3, 0.6, 1.0), vP.x * 0.5 + 0.5) * rim * 1.6;
      gl_FragColor = vec4(c * uI, 1.0); }`,
}));
world.add(earth);
const stars = (() => {
  const R = rng(9), n = 1800, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = R() * Math.PI * 2, ph = Math.acos(R() * 1.2 - 0.2), r = 90;
    p.set([Math.cos(th) * Math.sin(ph) * r, Math.cos(ph) * r * 0.6 + 10, -Math.abs(Math.sin(th) * Math.sin(ph) * r) - 20], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.35, color: new THREE.Color(0.9, 0.9, 1.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  world.add(m);
  return m;
})();
const horizonGlow = sprite('#8f7aff', 40);

// ---------------------------------------------------------------- 2D: words, flashes, fades
const ov = document.createElement('canvas');
ov.width = W;
ov.height = H;
const og = ov.getContext('2d');
const ovTex = new THREE.CanvasTexture(ov);
ovTex.colorSpace = THREE.SRGBColorSpace;
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
ortho.position.z = 1;
const overlay = new THREE.Scene();
overlay.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: ovTex, transparent: true, depthTest: false, toneMapped: false })));
function spaced(text, x, y, font, track, fill, blur = 0, glowCol = null) {
  og.font = font;
  if ('letterSpacing' in og) og.letterSpacing = `${track}px`;
  og.textAlign = 'center';
  og.textBaseline = 'middle';
  if (glowCol) {
    og.shadowColor = glowCol;
    og.shadowBlur = blur;
  }
  og.fillStyle = fill;
  og.fillText(text, x + track / 2, y);
  og.shadowBlur = 0;
  if ('letterSpacing' in og) og.letterSpacing = '0px';
}
function drawOverlay(t, redFlash) {
  og.clearRect(0, 0, W, H);
  // the story's words: wide, light, quiet
  for (const [a, b, text] of WORDS) {
    const al = smooth(a, a + 0.9, t) * (1 - smooth(b - 0.9, b, t));
    if (al <= 0) continue;
    const rise = (1 - smooth(a, a + 1.2, t)) * 10;
    spaced(text, W / 2, (a > 130 ? 128 : 150) + rise, '300 58px "Inter Display"', 20, `rgba(255,250,255,${al})`, 30, `rgba(190,160,255,${0.8 * al})`);
  }
  // the brand
  const w = smooth(T.word, T.word + 1.4, t) * (1 - smooth(END - 2.5, END, t));
  if (w > 0) {
    const sh = og.createLinearGradient(0, 470, 0, 650);
    sh.addColorStop(0, 'rgba(4,2,12,0)');
    sh.addColorStop(0.45, `rgba(4,2,12,${0.72 * w})`);
    sh.addColorStop(1, `rgba(4,2,12,${0.8 * w})`);
    og.fillStyle = sh;
    og.fillRect(WIN.x0, 470, WIN.x1 - WIN.x0, WIN.y1 - 470);
    const gr = og.createLinearGradient(W / 2 - 300, 0, W / 2 + 300, 0);
    gr.addColorStop(0, `rgba(217,198,255,${w})`);
    gr.addColorStop(0.5, `rgba(255,255,255,${w})`);
    gr.addColorStop(1, `rgba(169,216,255,${w})`);
    spaced('ZAYNICH', W / 2, 548, '600 78px "Inter Display"', 28, gr, 26, `rgba(170,130,255,${0.6 * w})`);
    const c = smooth(T.word + 1.4, T.word + 2.6, t) * (1 - smooth(END - 2.5, END, t));
    spaced('Zidebactam + Cefepime', W / 2, 598, '300 34px "Inter Display"', 3, `rgba(236,230,255,${c})`);
    const g2 = smooth(T.word + 2.8, T.word + 4.0, t) * (1 - smooth(END - 2.5, END, t));
    spaced('A NEW CHAPTER IN ANTIBIOTIC INNOVATION.', W / 2, 630, '500 20px "Inter Display"', 7, `rgba(185,169,230,${g2})`);
  }
  // red vignette while the darkness wins
  const red = smooth(44, 60, t) * (1 - smooth(84, 86, t)) * 0.8;
  if (red > 0) {
    const g = og.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.6);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(80,0,8,${red})`);
    og.fillStyle = g;
    og.fillRect(0, 0, W, H);
  }
  // flashes: the strikes failing (red), the touch, the shatter (white)
  const fl = Math.max(redFlash * 0.25, 0);
  if (fl > 0) {
    og.fillStyle = `rgba(255,60,30,${fl})`;
    og.fillRect(0, 0, W, H);
  }
  const wf = Math.max(t > 100 ? Math.exp(-(t - 100) * 4) * 0.55 : 0, t > T.shatter ? Math.exp(-(t - T.shatter) * 2.2) * 0.9 : 0, t > 48.1 && t < 49 ? (1 - (t - 48.1) / 0.9) * 0.14 : 0);
  if (wf > 0.003) {
    og.fillStyle = `rgba(245,240,255,${wf})`;
    og.fillRect(WIN.x0, WIN.y0, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0);
    og.fillStyle = `rgba(245,240,255,${wf * 0.35})`;
    og.fillRect(0, 0, W, H);
  }
  // darkness: the fall closes to black; the end fades
  const blk = Math.max(smooth(83, 86, t) * (1 - smooth(89.9, 90.4, t)) * 0.97, smooth(END - 2, END, t));
  if (blk > 0) {
    og.fillStyle = `rgba(0,0,0,${blk})`;
    og.fillRect(0, 0, W, H);
  }
  ovTex.needsUpdate = true;
}

// ---------------------------------------------------------------- the world, per frame
const archCol = (z, t, mode) => {
  const u = clamp(-z / 60);
  if (mode === 'life') return new THREE.Color().setRGB(1.0, 0.7, 0.45).lerp(new THREE.Color(0.95, 0.42, 0.85), smooth(0.0, 0.18, u)).lerp(new THREE.Color(0.62, 0.38, 1.0), smooth(0.18, 0.45, u)).lerp(new THREE.Color(0.25, 0.55, 1.0), smooth(0.45, 1, u));
  return new THREE.Color(1.0, 0.18, 0.06);
};
function cathedral(t, front) {
  const beat = t >= T.reborn ? (t - T.reborn) * (72 / 60) : t * (60 / 60);
  const pulseK = t >= T.reborn ? 0.25 : 0.08;
  const hb = Math.exp(-((beat % 1) + 1) % 1 * 6);
  const fadeEarth = 1 - smooth(T.earth, T.earth + 3.5, t);
  arches.forEach((a, i) => {
    const z = a.z;
    // ignition: the far arches first, rushing towards us
    const ign = smooth(T.ignite + 3.5 * (1 - (-z) / 70), T.ignite + 3.5 * (1 - (-z) / 70) + 0.5, t);
    let I = ign * 1.1;
    let col = archCol(z, t, 'life');
    // the darkness eats them: behind its front they die; at the front they burn red
    if (t > 41 && t < T.reborn) {
      const dz = z - front;
      if (dz < 0) I *= 0.03;
      const hot = Math.exp(-Math.abs(dz) * 0.6);
      col = col.lerp(new THREE.Color(1, 0.15, 0.05), Math.min(1, hot * 1.2 + (dz < 0 ? 1 : 0)));
      I += hot * 0.9 * (dz < 4 ? 1 : 0);
      I *= 1 - smooth(78, 84, t);
    }
    if (t >= T.reborn) {
      const re = smooth(T.reborn + 2.6 * (-z / 70), T.reborn + 2.6 * (-z / 70) + 0.4, t);
      I = re * (1.5 + pulseK * hb * 3);
      col = archCol(z, t, 'life');
    } else if (t < 41) I *= 1 + pulseK * hb;
    if (t > T.black && t < T.reborn) I = 0;
    I *= fadeEarth;
    a.vis = I > 0.002;
    a.m.uniforms.uC.value.copy(col);
    a.m.uniforms.uI.value = I;
    a.m.uniforms.uT.value = t;
    if (i < 32) {
      floorU.uI.value[i] = I;
      floorU.uC.value[i].copy(col);
    }
  });
  ribs.children[0].material.opacity = 0.35 * smooth(T.ignite + 2, T.ignite + 5, t) * (1 - smooth(70, 80, t) * (t < T.reborn ? 1 : 0)) * fadeEarth;
  archVis();
  floorU.uRed.value = t > 41 && t < T.shatter ? 1 : 0;
  floorU.uFront.value = front;
  floor.visible = fadeEarth > 0.01;
  ribs.visible = floor.visible;
  // the cells
  const cv = (smooth(T.ignite + 1, T.ignite + 4, t) * (1 - smooth(70, 80, t)) + smooth(T.reborn, T.reborn + 2, t)) * fadeEarth;
  cells.visible = cv > 0.01;
  if (cells.visible) {
    const warm = new THREE.Color(1.0, 0.65, 0.45), vio = new THREE.Color(0.7, 0.45, 1.0), blu = new THREE.Color(0.35, 0.6, 1.0);
    for (let i = 0; i < NC; i++) {
      const c = CELL[i];
      const z = -(((c.z0 - t * c.sp) % 74 + 74) % 74) + 1.5;
      const x = -Math.cos(c.a) * AW * c.r * 0.9, y = Math.sin(c.a) * AH * c.r * 0.8 + 0.3 * Math.sin(t + c.ph);
      cellP[i * 3] = x;
      cellP[i * 3 + 1] = y;
      cellP[i * 3 + 2] = z;
      let f = cv * (c.big ? 2.2 : 0.9) * (z > 1.0 ? Math.max(0, 1 - (z - 1)) : 1);
      if (t > 41 && t < T.reborn && z < front) f = 0;
      const col = c.c < 0.45 ? warm : c.c < 0.8 ? vio : blu;
      cellC[i * 3] = col.r * f;
      cellC[i * 3 + 1] = col.g * f;
      cellC[i * 3 + 2] = col.b * f;
    }
    cellG.attributes.position.needsUpdate = cellG.attributes.color.needsUpdate = true;
  }
  // the opening heartbeat: one point of light in the depth
  let hv = 0;
  for (const h of HEART) hv = Math.max(hv, t > h ? Math.exp(-(t - h) * 3) : 0);
  const p2 = t > T.pulse2 + 0.5 ? Math.exp(-(t - T.pulse2 - 0.5) * 2.5) * 0.7 : 0;
  heart.visible = t < T.ignite + 1 || (t > T.pulse2 && t < 93);
  heart.material.opacity = (t < T.ignite + 1 ? 0.25 + 0.75 * hv : p2) * (1 - smooth(T.ignite, T.ignite + 1, t) * (t < T.pulse2 ? 1 : 0));
  heart.scale.setScalar(4 + 6 * hv + 8 * p2);
}
function earthAndSky(t) {
  const e = smooth(T.earth - 0.5, T.earth + 4.5, t);
  earth.visible = stars.visible = horizonGlow.visible = e > 0.001;
  if (!earth.visible) return;
  earth.position.set(0, -ER - 8 + 8 * e, -24);
  earth.rotation.y = t * 0.02;
  earthU.uI.value = e * (1 - smooth(END - 2.5, END, t)) * (1 - 0.8 * smooth(T.brand, T.word, t));
  earthU.uSpread.value = 3.5 * smooth(T.earth + 2, T.earth + 9.5, t);
  stars.material.opacity = e * 0.8 * (1 - smooth(END - 2.5, END, t));
  horizonGlow.position.set(0, earth.position.y + ER - 1, -26);
  horizonGlow.material.opacity = e * 0.35;
}

function apply(t) {
  const front = placeShards(t);
  cathedral(t, front);
  const redFlash = waves(t);
  forces(t);
  theZ(t);
  godRays(t);
  shatterBurst(t);
  earthAndSky(t);
  // the LED frame: dark at first, ignites with the world, burns red with the darkness, then light
  const lv = smooth(10, 12.5, t) * (1 - 0.6 * smooth(78, 84, t) * (1 - smooth(T.pulse2, T.touch, t))) * (1 - 0.95 * smooth(84, 86, t) * (1 - smooth(91, 100, t)));
  ledFrame.U.uGlowC.value.setRGB(1.0, 0.25, 0.1).lerp(new THREE.Color(0.55, 0.4, 1.0), t > T.touch ? 1 : t < 41 ? 1 : 0);
  const glow = t > 41 && t < T.touch ? 0.6 * smooth(44, 60, t) : t >= T.touch ? 0.4 + 0.8 * Math.exp(-Math.max(0, t - T.shatter) * 1.5) * (t > T.shatter ? 1 : 0) : 0.2 * smooth(12, 16, t);
  ledFrame.apply(lv * (1 - smooth(END - 2.5, END, t)), glow, t, t < 12 ? -20 : ((t - 12) % 11) * 7 - 9);
  drawOverlay(t, redFlash);
}

// ---------------------------------------------------------------- compositing
const BEHIND = () => [...arches.flatMap((x) => [x.a, x.b]), floor, ribs, earth, stars, horizonGlow, heart, ...STRIKES.map((x) => x.hit)];
const keepFront = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.0);
const keepBack = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.0);
class StagePass extends Pass {
  constructor() {
    super();
    this.needsSwap = false;
  }
  render(r, writeBuffer, readBuffer) {
    const rt = readBuffer;
    rt.scissorTest = false;
    r.setRenderTarget(rt);
    r.setClearColor(0x000000, 1);
    r.clear(true, true, true);
    rt.scissor.set(WIN.x0, H - WIN.y1, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0);
    rt.scissorTest = true;
    r.setRenderTarget(rt);
    r.clippingPlanes = [keepBack];
    r.render(world, camera);
    r.clippingPlanes = [];
    rt.scissorTest = false;
    r.setRenderTarget(rt);
    r.clearDepth();
    r.render(frameScene, camera);
    for (const o of BEHIND()) o.userData.v = o.visible, (o.visible = false);
    r.clippingPlanes = [keepFront];
    r.render(world, camera);
    for (const o of BEHIND()) o.visible = o.userData.v;
    r.clippingPlanes = [];
  }
}
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.setPixelRatio(1);
composer.setSize(W, H);
composer.addPass(new StagePass());
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.75, 0.5, 0.82));
composer.addPass(new OutputPass());
const ovPass = {
  enabled: true, needsSwap: false, clear: false, renderToScreen: true, setSize() {}, dispose() {},
};
function renderTime(t) {
  apply(t);
  renderer.setRenderTarget(null);
  renderer.clear();
  composer.render();
  renderer.setRenderTarget(null);
  renderer.render(overlay, ortho);
}
void ovPass;

const fontsReady = (async () => {
  await document.fonts.ready;
  await Promise.all(['300 46px "Inter Display"', '600 78px "Inter Display"', '500 20px "Inter Display"'].map((f) => document.fonts.load(f, 'ZAYNICH')));
})();
const gl = renderer.getContext();
const px = new Uint8Array(W * H * 4);
window.__film = {
  fps: FPS,
  frames: Math.round(END * FPS),
  ready: fontsReady,
  still(t) {
    renderTime(t);
  },
  async capture(i0, i1, url) {
    for (let i = i0; i < i1; i++) {
      renderTime(i / FPS);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      await fetch(url + '?i=' + i, { method: 'POST', body: px });
    }
  },
};
if (!new URLSearchParams(location.search).has('render')) {
  const t0 = performance.now();
  const loop = () => {
    renderTime(((performance.now() - t0) / 1000) % END);
    requestAnimationFrame(loop);
  };
  loop();
}
