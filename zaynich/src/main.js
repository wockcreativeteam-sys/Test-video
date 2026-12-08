// Runtime: one locked camera, one corridor. Builds the world, applies the director's state for
// time t, composites, and exposes a deterministic capture API for the offline renderer.
//
// Compositing order for every frame (HDR, then bloom + ACES):
//   1. black + the painted LED bezel
//   2. inside the corridor mouth only (scissor): the mirrored foreground (floor reflections),
//      then the corridor architecture with its glossy floor blended over them
//   3. the whole canvas: the foreground (characters, Z, beams, fortress, debris) — anything
//      that comes forward of the mouth is drawn over the bezel, crossing the screen plane
//   4. overlays (flash, fades, end-card type)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { W, H, FPS, WIN, BEZEL, FOV, CAM_Y, CAM_D, DEPTH, CH } from './stage.js';
import { Corridor } from './corridor.js';
import { Green, Yellow, Rod, Round } from './chars/critters.js';
import { shadowTexture } from './chars/common.js';
import { ZMark, glowTex } from './zmark.js';
import { Beams } from './beams.js';
import { Fortress } from './fortress.js';
import { Overlay } from './overlay.js';
import { LEDFrame } from './ledframe.js';
import { direct, DURATION, history, TM, FOOTFALLS } from './director.js';

const params = new URLSearchParams(location.search);
const HIDE = (params.get('hide') || '').split(',').filter(Boolean);
const canvas = document.getElementById('out');
canvas.width = W;
canvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.autoClear = false;
renderer.localClippingEnabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// ---- the master camera: never moves ----
const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 200);
camera.position.set(0, CAM_Y, CAM_D);
camera.lookAt(0, CAM_Y, 0);
camera.updateMatrixWorld();
Object.freeze(camera.position);

// ---- scenes ----
const bg = new THREE.Scene();
const fg = new THREE.Scene();
const fgRoot = new THREE.Group();
fg.add(fgRoot);
const ortho = new THREE.OrthographicCamera(0, W, 0, -H, -10, 10);
const under = new THREE.Scene();
const over = new THREE.Scene();

// environment for reflections: a dark violet room with neon strips
function makeEnv() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x05030a);
  const strip = (w, h, x, y, z, ry, c, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    s.add(m);
  };
  for (let k = -3; k <= 3; k++) {
    strip(0.08, 6, -6, 0, k * 3, Math.PI / 2, '#b48cff', 3);
    strip(0.08, 6, 6, 0, k * 3, Math.PI / 2, '#b48cff', 3);
  }
  strip(12, 0.1, 0, 4, -6, 0, '#c9a6ff', 4);
  strip(12, 0.1, 0, 4, 6, 0, '#c9a6ff', 3);
  strip(6, 3, 0, 6, 0, 0, '#3b2a66', 1); // soft top
  const top = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#6a58a8').multiplyScalar(1.2), side: THREE.DoubleSide }));
  top.rotation.x = Math.PI / 2;
  top.position.y = 7;
  s.add(top);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.02);
  pm.dispose();
  return rt.texture;
}
fg.environment = makeEnv();
fg.fog = new THREE.FogExp2(0x0a0616, 0.0115);
fg.environmentIntensity = 0.7;

// lights live inside fgRoot so the mirrored pass reflects them too
const hemi = new THREE.HemisphereLight(0x9c8ccc, 0x140c22, 0.9);
fgRoot.add(hemi);
const key = new THREE.DirectionalLight(0xfff6f0, 1.9);
key.position.set(0.8, 5, 7);
fgRoot.add(key);
const rimL = new THREE.DirectionalLight(0xa47aff, 2.6);
rimL.position.set(-5, 3.5, -6);
fgRoot.add(rimL);
const rimR = new THREE.DirectionalLight(0xa47aff, 2.6);
rimR.position.set(5, 3.5, -6);
fgRoot.add(rimR);
const fill = new THREE.DirectionalLight(0x6c5cff, 0.5);
fill.position.set(0, -1, 5);
fgRoot.add(fill);
const movers = [0, 1, 2, 3].map(() => {
  const l = new THREE.PointLight(0xffffff, 0, 0, 1.6);
  fgRoot.add(l);
  return l;
});

// ---- world ----
const corridor = new Corridor(bg);
const chars = { green: new Green(), yellow: new Yellow(), rod: new Rod(), round: new Round() };
for (const c of Object.values(chars)) fgRoot.add(c.root);
const shadows = {};
for (const k of Object.keys(chars)) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.8 }));
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = -1;
  m.material.depthTest = true;
  fg.add(m); // not mirrored; continues past the mouth onto the bezel ledge
  shadows[k] = m;
}
const zmark = new ZMark(fgRoot);
const beams = new Beams(fgRoot);
const fortress = new Fortress(fgRoot);
const overlay = new Overlay(under, over, { W, H, WIN, BEZEL });
// the LED boundary: a physical frame in the same space, drawn before the foreground so that
// whatever comes out of the corridor covers it
const frameScene = new THREE.Scene();
const ledFrame = new LEDFrame(frameScene);
// the pinpoint at the vanishing point and the head of the travelling line
const glowSprite = (c, s) => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  sp.scale.set(s, s, 1);
  sp.renderOrder = 20;
  bg.add(sp);
  return sp;
};
const pin = glowSprite(new THREE.Color('#b48cff').multiplyScalar(4), 1.6);
const pinCore = glowSprite(new THREE.Color(5, 4.6, 6), 0.45);
pin.position.set(0, 0.12, -DEPTH + 7);
pinCore.position.copy(pin.position);
const head = glowSprite(new THREE.Color('#c9a6ff').multiplyScalar(4), 0.9);

// ---- compositing ----
const floorKeep = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.0);
const mirrorKeep = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.0);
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
    r.render(under, ortho);
    // corridor window
    rt.scissor.set(WIN.x0, H - WIN.y1, WIN.x1 - WIN.x0, WIN.y1 - WIN.y0);
    rt.scissorTest = true;
    r.setRenderTarget(rt);
    r.clearDepth();
    fgRoot.scale.y = -1;
    fgRoot.updateMatrixWorld(true);
    r.clippingPlanes = clipCeil ? [mirrorKeep, ceilKeepM] : [mirrorKeep];
    r.render(fg, camera);
    fgRoot.scale.y = 1;
    fgRoot.updateMatrixWorld(true);
    r.clippingPlanes = [];
    r.render(bg, camera);
    // full canvas
    rt.scissorTest = false;
    r.setRenderTarget(rt);
    r.clearDepth();
    r.render(frameScene, camera);
    r.clippingPlanes = clipCeil ? [floorKeep, ceilKeep] : [floorKeep];
    r.render(fg, camera);
    r.clippingPlanes = [];
    r.clearDepth();
    r.render(over, ortho);
  }
}
const rtMain = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: +(params.get('msaa') || 4) });
const composer = new EffectComposer(renderer, rtMain);
composer.setPixelRatio(1);
composer.setSize(W, H);
composer.addPass(new StagePass());
// sanitise: a single non-finite pixel would otherwise smear through the bloom chain
composer.addPass(new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      if (!(c.r == c.r) || !(c.g == c.g) || !(c.b == c.b) || c.r > 6e4 || c.g > 6e4 || c.b > 6e4) c = vec4(0.0, 0.0, 0.0, 1.0);
      gl_FragColor = vec4(min(c.rgb, vec3(60.0)), 1.0); }`,
}));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.6, 0.45, 1.0);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---- apply a frame ----
function apply(t) {
  const F = direct(t);
  corridor.set(F.corridor);
  for (const k of Object.keys(chars)) {
    const S = F.chars[k];
    const c = chars[k];
    const tf = S.tf ?? t;
    if (k === 'yellow') c.apply(S, tf, (dt) => history('yellow', tf - dt));
    else c.apply(S, tf);
    const sh = shadows[k];
    sh.visible = S.vis > 0.01 && S.z < 1.2;
    const lift = Math.max(0, S.y);
    const sz = (c.radius * 2.3 + lift * 0.6) * (S.shadowScale || 1) * Math.max(S.sx || 1, 1);
    sh.scale.set(sz, sz * 0.75, 1);
    sh.position.set(S.x, 0.004, S.z);
    sh.material.opacity = 0.85 * Math.exp(-lift * 1.3) * S.vis * (F.corridor.dim * 0.7 + 0.3);
  }
  zmark.apply(F.z, t);
  beams.apply(F.beams, t);
  fortress.apply(F.fortress, t);
  overlay.apply(F.overlay, t);
  {
    const lv = Math.min(1, F.corridor.frameI[0]) * (F.frameLevel ?? 1);
    const sw = t < 8.2 ? -20 : ((t - 8.2) % 13) * 7 - 9;
    ledFrame.apply(lv, F.bezelGlow || 0, t, sw);
  }
  const L = F.lights;
  hemi.intensity = L.hemi;
  key.intensity = L.key;
  rimL.intensity = rimR.intensity = L.rim;
  fill.intensity = L.fill;
  fg.environmentIntensity = L.env;
  for (let i = 0; i < 4; i++) {
    const m = F.movers[i];
    if (m) {
      movers[i].position.set(m.p[0], m.p[1], m.p[2]);
      movers[i].color.setRGB(m.c[0], m.c[1], m.c[2]);
      movers[i].intensity = m.i * (m.fg ?? 6);
    } else movers[i].intensity = 0;
  }
  bloom.strength = F.bloom ?? 0.6;
  if (HIDE.length) {
    const M = { btube: [beams.L.core, beams.L.halo, beams.R.core, beams.R.halo], bpts: [beams.L.points, beams.R.points], bhead: [beams.L.head, beams.R.head, beams.L.headCore, beams.R.headCore], beams: [beams.L.core, beams.L.halo, beams.L.points, beams.R.core, beams.R.halo, beams.R.points, beams.L.head, beams.R.head], z: [zmark.group], fort: [fortress.group], green: [chars.green.root], yellow: [chars.yellow.root], rod: [chars.rod.root], round: [chars.round.root], bloom: [] };
    for (const h of HIDE) for (const o of M[h] || []) o.visible = false;
    if (HIDE.includes('bloom')) bloom.strength = 0;
  }
  pin.material.opacity = F.pin.a;
  pinCore.material.opacity = F.pin.a;
  pin.visible = pinCore.visible = F.pin.a > 0.002;
  head.visible = F.pin.head !== null;
  if (head.visible) head.position.set(0, 0.05, Math.min(F.pin.head, -0.2));
  clipCeil = !!F.clipCeil;
}
let clipCeil = false;
const ceilKeep = new THREE.Plane(new THREE.Vector3(0, -1, 0), CH);
const ceilKeepM = new THREE.Plane(new THREE.Vector3(0, 1, 0), CH);

export function renderFrame(i) {
  apply(i / FPS);
  composer.render();
}
export function renderTime(t) {
  apply(t);
  composer.render();
}

// ---- API for the offline renderer ----
const gl = renderer.getContext();
const px = new Uint8Array(W * H * 4);
window.__film = {
  fps: FPS,
  frames: Math.round(DURATION * FPS),
  ready: overlay.ready,
  still(t) {
    renderTime(t);
  },
  async capture(i0, i1, url) {
    for (let i = i0; i < i1; i++) {
      renderFrame(i);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      await fetch(url + '?i=' + i, { method: 'POST', body: px });
    }
  },
  cues() {
    return { FPS, DURATION, TM, falls: FOOTFALLS(), debris: fortress.impacts(TM.collapse) };
  },
  profile(t) {
    const a = performance.now();
    renderTime(t);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return { ms: performance.now() - a };
  },
};

// ---- preview player ----
if (!params.has('render')) {
  const ui = document.getElementById('ui');
  ui.style.display = 'flex';
  const scrub = document.getElementById('scrub');
  const tc = document.getElementById('tc');
  const play = document.getElementById('play');
  const audio = document.getElementById('score');
  scrub.max = DURATION;
  let playing = false, t0 = 0, start = 0;
  const show = (t) => {
    renderTime(t);
    tc.textContent = t.toFixed(2) + 's';
  };
  scrub.oninput = () => {
    playing = false;
    audio.pause();
    show(+scrub.value);
  };
  play.onclick = () => {
    playing = !playing;
    if (playing) {
      t0 = +scrub.value;
      start = performance.now();
      audio.currentTime = t0;
      audio.play().catch(() => {});
      const loop = () => {
        if (!playing) return;
        const t = t0 + (performance.now() - start) / 1000;
        if (t >= DURATION) {
          playing = false;
          return;
        }
        scrub.value = t;
        show(t);
        requestAnimationFrame(loop);
      };
      loop();
    } else audio.pause();
  };
  show(+(params.get('t') || 0));
}
