// Stage previz: the ZAYNICH film on a wide LED wall in a dark ballroom, two performers in front of
// it performing the choreography (choreo.js) in sync with the film, seen from the audience.
// HUMANITY WINS (epic.js): the LED shows its rendered content (frames in out/zaynich/epic_led/).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Performer } from './performer.js';
import { showA, showB, END, glowAt, SECTIONS, T } from './epic.js';
import { rng, smooth, Track } from '../src/anim.js';

const W = 1920, H = 1080, FPS = 24, FILM_FPS = 24;
const SAMPLE = END;
const dip = () => 1;

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('out');
canvas.width = W;
canvas.height = H;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// ---- venue (metres). Stage floor 0.9 m high; LED 13.2 x 4.3 m at the back of the stage.
const SF = 0.9, LW = 13.2, LH = (LW * 720) / 2208, PZ = 2.1, PX = 4.5;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020104);
scene.fog = new THREE.FogExp2(0x07040e, 0.018);
const MAIN_H = H; // the whole frame is the audience's view
const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 200);
camera.position.set(0, 1.95, 12.6);
camera.lookAt(0, 2.75, 0);
const fx = { canvas: Object.assign(document.createElement('canvas'), { width: 1472, height: 480 }) };
const fxg = fx.canvas.getContext('2d');
const ledTex = new THREE.CanvasTexture(fx.canvas);
ledTex.colorSpace = THREE.SRGBColorSpace;
ledTex.minFilter = THREE.LinearFilter;
ledTex.generateMipmaps = false;
const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false });
const led = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), ledMat);
led.position.set(0, SF + LH / 2, 0);
scene.add(led);
// LED cabinet edge
const cab = new THREE.Mesh(new THREE.BoxGeometry(LW + 0.12, LH + 0.12, 0.25), new THREE.MeshStandardMaterial({ color: 0x050407, roughness: 0.6 }));
cab.position.set(0, SF + LH / 2, -0.14);
scene.add(cab);
// its reflection in the glossy stage floor (seen through the semi-transparent floor)
const ledRefMat = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false, color: new THREE.Color(0.2, 0.2, 0.2) });
const ledRef = new THREE.Mesh(new THREE.PlaneGeometry(LW, LH), ledRefMat);
ledRef.scale.y = -1;
ledRef.position.set(0, SF - LH / 2, 0);
scene.add(ledRef);
// stage floor + front
const floor = new THREE.Mesh(new THREE.PlaneGeometry(17, 6.2), new THREE.MeshStandardMaterial({ color: 0x060509, roughness: 0.35, metalness: 0.0, transparent: true, opacity: 0.9 }));
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, SF, 2.95);
floor.receiveShadow = true;
scene.add(floor);
const front = new THREE.Mesh(new THREE.PlaneGeometry(17, SF), new THREE.MeshStandardMaterial({ color: 0x030205, roughness: 0.9 }));
front.position.set(0, SF / 2, 6.05);
scene.add(front);
// a thin warm edge strip on the stage lip (stage marking, not show lighting)
const lip = new THREE.Mesh(new THREE.BoxGeometry(17, 0.015, 0.015), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.18, 0.4) }));
lip.position.set(0, SF, 6.05);
scene.add(lip);
// room: dark floor, back wall, drapes catching a little of the LED's light
const room = new THREE.MeshStandardMaterial({ color: 0x0b0910, roughness: 0.95 });
const hall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), room);
hall.rotation.x = -Math.PI / 2;
hall.position.set(0, 0, 10);
scene.add(hall);
const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), room);
back.position.set(0, 7, -0.6);
scene.add(back);
const drapeGeo = new THREE.PlaneGeometry(30, 3.5, 60, 1);
{
  const p = drapeGeo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2.2) * 0.25);
  drapeGeo.computeVertexNormals();
}
const drape = new THREE.Mesh(drapeGeo, new THREE.MeshStandardMaterial({ color: 0x1a1426, roughness: 0.85, side: THREE.DoubleSide }));
drape.position.set(0, SF + LH + 2.3, 1.2);
drape.rotation.x = 0.35;
scene.add(drape);
// haze in front of the LED: a soft glow that takes the screen's colour
const hazeTex = (() => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 128);
  return new THREE.CanvasTexture(c);
})();
const hazeMat = new THREE.MeshBasicMaterial({ map: hazeTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(0.1, 0.06, 0.2) });
const haze = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), hazeMat);
haze.position.set(0, SF + 0.2, 0.8);
scene.add(haze);

// audience: rows of seated silhouettes
{
  const R = rng(77);
  const mat = new THREE.MeshStandardMaterial({ color: 0x08070b, roughness: 0.8 });
  const headG = new THREE.SphereGeometry(0.105, 14, 10);
  const shG = new THREE.CapsuleGeometry(0.17, 0.22, 4, 10);
  for (let row = 0; row < 3; row++) {
    const z = 11.0 - row * 1.1;
    for (let i = 0; i < 16; i++) {
      const x = -7.5 + i * 1.0 + (R() - 0.5) * 0.4 + (row % 2) * 0.5;
      if (Math.abs(x) < 0.5 && row === 0) continue;
      const h = 1.17 + (R() - 0.5) * 0.12;
      const hd = new THREE.Mesh(headG, mat);
      hd.position.set(x, h, z);
      hd.scale.set(1, 1.15, 1);
      const sh = new THREE.Mesh(shG, mat);
      sh.rotation.z = Math.PI / 2;
      sh.scale.set(1, 1, 0.6);
      sh.position.set(x, h - 0.27, z + 0.02);
      scene.add(hd, sh);
    }
  }
}

// ---- light: the LED's own spill (three zones), a soft front wash, nothing else
const spill = [-PX, 0, PX].map((x) => {
  const l = new THREE.PointLight(0xffffff, 0, 0, 2);
  l.position.set(x, SF + 2.0, 0.5);
  scene.add(l);
  return l;
});
const wash = new THREE.SpotLight(0xffeedd, 650, 0, 0.42, 0.7, 2);
wash.position.set(0, 9, 11);
wash.target.position.set(0, SF + 1, PZ);
wash.castShadow = true;
wash.shadow.mapSize.set(2048, 2048);
wash.shadow.bias = -0.0004;
scene.add(wash, wash.target);
const hemi = new THREE.HemisphereLight(0x302848, 0x050308, 0.25);
scene.add(hemi);

// ---- moving heads on the overhead truss (beams in haze; no lasers). They wake for the rise and the rebirth.
const truss = new THREE.Mesh(new THREE.BoxGeometry(16, 0.3, 0.3), new THREE.MeshStandardMaterial({ color: 0x0a0a0e, roughness: 0.5, metalness: 0.6 }));
truss.position.set(0, SF + LH + 3.1, 3.2);
scene.add(truss);
const beamTex = (() => {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)');
  gr.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  gr.addColorStop(1, 'rgba(255,255,255,0.0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 256);
  const h = g.createLinearGradient(0, 0, 64, 0);
  h.addColorStop(0, 'rgba(0,0,0,1)');
  h.addColorStop(0.5, 'rgba(0,0,0,0)');
  h.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = h;
  g.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
})();
const HEADS = [-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6].map((x, i) => {
  const g = new THREE.Group();
  g.position.set(x, SF + LH + 2.9, 3.2);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.34, 12), new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.4 }));
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  lens.rotation.x = Math.PI / 2;
  lens.position.y = -0.18;
  const LEN = 12;
  const coneG = new THREE.ConeGeometry(1.0, LEN, 32, 1, true);
  coneG.translate(0, -LEN / 2, 0);
  const mat = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const cone = new THREE.Mesh(coneG, mat);
  const aim = new THREE.Group();
  aim.add(cone, lens);
  g.add(body, aim);
  const spot = new THREE.SpotLight(0xffffff, 0, 30, 0.16, 0.5, 1.6);
  spot.position.copy(g.position);
  scene.add(g, spot, spot.target);
  return { g, aim, cone, mat, lens, spot, x, i };
});
const HEADS_ON = new Track([[0, 0], [T.touch - 0.5, 0], [T.touch, 0.35, 'out'], [T.zrise, 0.25], [T.zfull, 0.7, 'sio'], [T.shatter - 0.4, 0.95], [T.shatter - 0.35, 0],
  [T.shatter, 0], [T.shatter + 0.05, 1.0], [T.reborn, 0.75, 'sio'], [T.earth, 0.8], [T.earth + 2, 1.0], [T.brand, 0.9], [T.word, 0.25, 'sio'], [T.word + 0.2, 1.0], [END - 6, 0.6, 'sio'], [END - 1, 0]]);
const _d = new THREE.Vector3(), _up = new THREE.Vector3(0, -1, 0), _q = new THREE.Quaternion();
function movingHeads(t, posA, posB) {
  const on = HEADS_ON.at(t);
  const rb = t >= T.reborn && t < T.word;
  for (const h of HEADS) {
    let tx, ty, tz, col;
    if (t < T.shatter) {
      // the rise: everything converges on the two forces, then lifts towards the Z
      const P = h.x < 0 ? posA : h.x > 0 ? posB : posA.clone().lerp(posB, 0.5);
      const lift = smooth(T.zrise, T.shatter, t);
      tx = P.x * (1 - lift * 0.7);
      ty = SF + 0.1 + lift * 3.2;
      tz = P.z - lift * 1.5;
      col = new THREE.Color().setHSL(0.72 - 0.08 * lift, 0.8 - 0.6 * lift, 0.7);
    } else if (rb) {
      // the rebirth at 120 BPM: fans sweeping on the beat, alternating
      const ph = (t - T.reborn) * Math.PI * (h.i % 2 ? 1 : -1) * 0.5;
      tx = h.x * 0.4 + Math.sin(ph) * 5;
      ty = SF;
      tz = 4 + Math.cos(ph * 0.5) * 3;
      if (t > T.earth) { // the Earth: straight up into the haze, a cathedral of light
        const u = smooth(T.earth, T.earth + 2, t);
        tx = tx * (1 - u) + h.x * 1.6 * u;
        ty = ty * (1 - u) + 20 * u;
        tz = tz * (1 - u) + (-4) * u;
      }
      col = new THREE.Color().setHSL([0.75, 0.6, 0.0, 0.58, 0.0, 0.6, 0.75][h.i], h.i % 2 ? 0.7 : 0.1, 0.75);
    } else {
      // the shatter and the brand: blinding white, out to the audience, then up
      const u = t >= T.word ? 1 : 0;
      tx = h.x * (1.8 + 0.4 * u);
      ty = u ? 22 : SF + 0.2;
      tz = u ? -3 : 9;
      col = new THREE.Color(1, 0.97, 1);
    }
    _d.set(tx, ty, tz).sub(h.g.position).normalize();
    _q.setFromUnitVectors(_up, _d);
    h.aim.quaternion.copy(_q);
    const pulse = rb ? 0.75 + 0.25 * Math.exp(-((t - T.reborn) % 0.5) * 6) : 1;
    h.mat.opacity = 0.15 * on * pulse;
    h.mat.color.copy(col);
    h.lens.material.color.copy(col).multiplyScalar(on > 0.02 ? 1.5 * on : 0.05);
    h.spot.color.copy(col);
    h.spot.intensity = 120 * on * pulse;
    h.spot.target.position.set(tx, ty, tz);
    h.cone.visible = on > 0.005;
  }
}

// ---- performers on their marks (A audience-left, B audience-right)
const pA = new Performer(scene, { x: -PX, y: SF, z: PZ, trim: '#c9a2ff' });
const pB = new Performer(scene, { x: PX, y: SF, z: PZ, trim: '#2f9dff' });
// the power after the thunder: a glow around each performer (their arm trims flare too)
const auras = [['#b48cff', -PX], ['#3aa0ff', PX]].map(([col]) => {
  const l = new THREE.PointLight(new THREE.Color(col), 0, 5, 2);
  scene.add(l);
  return l;
});
// marks on the floor (spike tape)
for (const x of [-PX, PX]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.03), new THREE.MeshBasicMaterial({ color: 0x2a2440 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, SF + 0.002, PZ + 0.25);
  scene.add(m);
}

// ---- captions (2D canvas drawn over the frame)
const cap = document.createElement('canvas');
cap.width = W;
cap.height = H;
const cg = cap.getContext('2d');
const capTex = new THREE.CanvasTexture(cap);
capTex.colorSpace = THREE.SRGBColorSpace;
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
ortho.position.z = 1;
const hud = new THREE.Scene();
const capMat = new THREE.MeshBasicMaterial({ map: capTex, transparent: true, depthTest: false, toneMapped: false });
hud.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), capMat));
const fadeMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, depthTest: false });
const fadeQ = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fadeMat);
fadeQ.renderOrder = 10;
hud.add(fadeQ);

const fmt = (t) => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
};
const proj_unused = (v) => {
  const p = v.clone().project(camera);
  return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H];
};
function drawCaptions(ft) {
  cg.clearRect(0, 0, W, H);
  let c = SECTIONS[0];
  for (const k of SECTIONS) if (ft >= k[0]) c = k;
  const ca = smooth(c[0], c[0] + 0.8, ft);
  // letterbox bars, the previz label and the section title (kept small; the show is the picture)
  cg.fillStyle = '#000';
  cg.fillRect(0, 0, W, 54);
  cg.fillRect(0, H - 54, W, 54);
  cg.textBaseline = 'middle';
  if ('letterSpacing' in cg) cg.letterSpacing = '5px';
  cg.font = '600 15px "Inter Display"';
  cg.fillStyle = 'rgba(200,188,240,0.7)';
  cg.textAlign = 'left';
  cg.fillText('ZAYNICH LAUNCH  ·  HUMANITY WINS  ·  STAGE PREVIZ', 44, 28);
  cg.textAlign = 'right';
  cg.fillText(fmt(ft), W - 44, 28);
  cg.textAlign = 'left';
  cg.font = '600 17px "Inter Display"';
  cg.fillStyle = `rgba(240,232,255,${0.85 * ca})`;
  cg.fillText(c[1], 44, H - 27);
  cg.textAlign = 'right';
  cg.font = '400 15px "Inter Display"';
  cg.fillStyle = 'rgba(200,188,240,0.6)';
  cg.fillText('A  audience left     B  audience right', W - 44, H - 27);
  cg.textAlign = 'left';
  if ('letterSpacing' in cg) cg.letterSpacing = '0px';
  capTex.needsUpdate = true;
}

// ---- post
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, MAIN_H, { type: THREE.HalfFloatType, samples: 4 }));
composer.setPixelRatio(1);
composer.setSize(W, MAIN_H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, MAIN_H), 0.6, 0.6, 0.74);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const hudPass = {
  enabled: true, needsSwap: false, clear: false, renderToScreen: true,
  setSize() {}, dispose() {},
  render(r) {
    r.setRenderTarget(null);
    r.autoClear = false;
    r.render(hud, ortho);
    r.autoClear = true;
  },
};

// ---- LED frames
const sampleC = document.createElement('canvas');
sampleC.width = 6;
sampleC.height = 2;
const sg = sampleC.getContext('2d', { willReadFrequently: true });
const zone = [new THREE.Color(), new THREE.Color(), new THREE.Color()];
let loadedIdx = -1, filmBmp = null;
async function frameBitmap(i) {
  const r = await fetch(`../../out/zaynich/epic_led/f${String(i).padStart(5, '0')}.jpg`);
  if (!r.ok) return null;
  return createImageBitmap(await r.blob());
}
// performers' hands and body, projected from the audience seat onto the LED (LED design px)
const hcache = new Map();
const cam = camera.position;
function toLED(p) {
  const k = cam.z / (cam.z - p.z);
  const x = cam.x + (p.x - cam.x) * k, y = cam.y + (p.y - cam.y) * k;
  return [((x + LW / 2) / LW) * 2208, (1 - (y - SF) / LH) * 720];
}
function hands(t) {
  const key = Math.round(t * 48);
  if (hcache.has(key)) return hcache.get(key);
  const out = {};
  for (const [P, n, fn] of [[pA, 'A', showA], [pB, 'B', showB]]) {
    const q = fn(key / 48);
    P.apply(q);
    const c = P.base.clone().add(new THREE.Vector3(q.root[0], 1.35 - q.crouch * 0.34, q.root[1]));
    out[n] = { R: toLED(P.hands.R.g.position), L: toLED(P.hands.L.g.position), C: toLED(c) };
  }
  if (hcache.size > 4000) hcache.clear();
  hcache.set(key, out);
  return out;
}
async function setLED(S) {
  const i = Math.max(0, Math.min(Math.round(S * FILM_FPS), Math.round(END * FILM_FPS) - 1));
  if (i !== loadedIdx) {
    const b = await frameBitmap(i);
    if (b) {
      if (filmBmp && filmBmp.close) filmBmp.close();
      filmBmp = b;
      loadedIdx = i;
    }
  }
  if (filmBmp) fxg.drawImage(filmBmp, 0, 0, 1472, 480);
  ledTex.needsUpdate = true;
  // the screen's light, by zone
  sg.drawImage(fx.canvas, 0, 0, 6, 2);
  const d = sg.getImageData(0, 0, 6, 2).data;
  for (let z = 0; z < 3; z++) {
    let r0 = 0, g0 = 0, b0 = 0;
    for (const [x, y] of [[z * 2, 0], [z * 2 + 1, 0], [z * 2, 1], [z * 2 + 1, 1]]) {
      const o = (y * 6 + x) * 4;
      r0 += d[o];
      g0 += d[o + 1];
      b0 += d[o + 2];
    }
    zone[z].setRGB(r0 / 1020, g0 / 1020, b0 / 1020, THREE.SRGBColorSpace);
  }
}

function apply(s) {
  const ft = s;
  pA.apply(showA(s));
  pB.apply(showB(s));
  const gl_ = glowAt(s);
  for (const [P, l, tr] of [[pA, auras[0], '#c9a2ff'], [pB, auras[1], '#2f9dff']]) {
    P.trimMat.color.set(tr).multiplyScalar(2.2 + 5 * gl_);
    l.position.copy(P.hands.R.g.position).lerp(P.hands.L.g.position, 0.5);
    l.intensity = 8 * gl_;
  }
  const avg = new THREE.Color(0, 0, 0).add(zone[0]).add(zone[1]).add(zone[2]).multiplyScalar(1 / 3);
  spill.forEach((l, i) => {
    l.color.copy(zone[i]).multiplyScalar(1 / Math.max(0.05, Math.max(zone[i].r, zone[i].g, zone[i].b)));
    l.intensity = 34 * (0.2126 * zone[i].r + 0.7152 * zone[i].g + 0.0722 * zone[i].b) + 0.2;
  });
  hazeMat.color.copy(avg).multiplyScalar(0.8);
  movingHeads(s, pA.base.clone().add(new THREE.Vector3(showA(s).root[0], 0, showA(s).root[1])), pB.base.clone().add(new THREE.Vector3(showB(s).root[0], 0, showB(s).root[1])));
  drawCaptions(ft);
  fadeMat.opacity = 1 - dip(s);
}

async function renderAt(s) {
  await setLED(s);
  apply(s);
  renderer.setViewport(0, 0, W, H);
  renderer.setScissorTest(false);
  renderer.setRenderTarget(null);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  composer.render();
  renderer.setViewport(0, 0, W, H);
  hudPass.render(renderer);
}

const fontsReady = (async () => {
  await document.fonts.ready;
  await Promise.all(['600 20px "Inter Display"', '400 20px "Inter Display"'].map((f) => document.fonts.load(f, 'A')));
})();

const gl = renderer.getContext();
const px = new Uint8Array(W * H * 4);
window.__film = {
  fps: FPS,
  frames: Math.round(SAMPLE * FPS),
  W, H,
  ready: fontsReady,
  async still(t) {
    await renderAt(t);
  },
  async capture(i0, i1, url) {
    for (let i = i0; i < i1; i++) {
      await renderAt(i / FPS);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      await fetch(url + '?i=' + i, { method: 'POST', body: px });
    }
  },
};
if (!params.has('render')) {
  let start = performance.now();
  const loop = async () => {
    const s = ((performance.now() - start) / 1000) % SAMPLE;
    await renderAt(s);
    requestAnimationFrame(loop);
  };
  loop();
}
