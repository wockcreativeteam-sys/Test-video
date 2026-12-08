// Stage previz: the ZAYNICH film on a wide LED wall in a dark ballroom, two performers in front of
// it performing the choreography (choreo.js) in sync with the film, seen from the audience.
// The LED shows the rendered film itself (frames extracted to out/zaynich/stage_led/).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Performer } from './performer.js';
import { showA, showB, CAPTIONS, FILM0, FILM1, END, T_LIGHT_A, T_LIGHT_B } from './show.js';
import { LEDFX } from './ledfx.js';
import { rng, smooth } from '../src/anim.js';

const W = 1920, H = 1080, FPS = 24, FILM_FPS = 24;
const SAMPLE = END;
const dip = () => 1;
const filmTime = (s) => Math.min(110, Math.max(0, s - FILM0));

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
const MAIN_H = 810, STRIP = H - MAIN_H, INW = 480; // layout: audience view on top, cue strip below
const camera = new THREE.PerspectiveCamera(30, W / MAIN_H, 0.1, 200);
camera.position.set(0, 1.95, 12.6);
camera.lookAt(0, 2.45, 0);
// close-ups for the strip: each performer full length, the LED behind
const close = ['A', 'B'].map((n) => {
  const x = n === 'A' ? -4.5 : 4.5;
  const c = new THREE.PerspectiveCamera(24, INW / STRIP, 0.1, 100);
  c.position.set(x, 1.85, 2.1 + 5.6);
  c.lookAt(x, 0.9 + 1.0, 2.1);
  return c;
});

const fx = new LEDFX(1472, 480);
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

// ---- performers on their marks (A audience-left, B audience-right)
const pA = new Performer(scene, { x: -PX, y: SF, z: PZ, trim: '#c9a2ff' });
const pB = new Performer(scene, { x: PX, y: SF, z: PZ, trim: '#2f9dff' });
// act 2: a handheld light orb in A's right hand and B's left hand (a prop, not show lighting)
const orbs = [['A', 'R', '#b48cff', T_LIGHT_A], ['B', 'L', '#3aa0ff', T_LIGHT_B]].map(([who, h, col, t0]) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(4), toneMapped: false }));
  const l = new THREE.PointLight(new THREE.Color(col), 0, 6, 2);
  scene.add(m, l);
  return { who, h, m, l, t0 };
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
  let c = CAPTIONS[0];
  for (const k of CAPTIONS) if (ft >= k[0]) c = k;
  cg.textBaseline = 'alphabetic';
  // header
  cg.font = '600 20px "Inter Display"';
  cg.fillStyle = 'rgba(220,210,255,0.85)';
  if ('letterSpacing' in cg) cg.letterSpacing = '4px';
  cg.fillText('ZAYNICH LAUNCH  ·  STAGE PREVIZ  ·  TWO PERFORMERS', 48, 56);
  cg.font = '400 18px "Inter Display"';
  cg.fillStyle = 'rgba(200,190,235,0.7)';
  cg.fillText(ft >= FILM0 && ft < FILM1 ? `SHOW ${fmt(ft)} · FILM ${fmt(ft - FILM0)}` : `SHOW ${fmt(ft)}`, W - (ft >= FILM0 && ft < FILM1 ? 430 : 210), 56);
  if ('letterSpacing' in cg) cg.letterSpacing = '0px';
  // the cue strip
  const y0 = MAIN_H;
  cg.fillStyle = '#050409';
  cg.fillRect(INW, y0, W - 2 * INW, STRIP);
  cg.fillStyle = 'rgba(160,140,220,0.25)';
  cg.fillRect(0, y0, W, 1);
  cg.fillRect(INW, y0, 1, STRIP);
  cg.fillRect(W - INW - 1, y0, 1, STRIP);
  cg.textAlign = 'center';
  cg.font = '600 27px "Inter Display"';
  if ('letterSpacing' in cg) cg.letterSpacing = '3px';
  cg.fillStyle = '#f2ecff';
  cg.fillText(c[1], W / 2, y0 + 62);
  if ('letterSpacing' in cg) cg.letterSpacing = '0px';
  cg.font = '600 19px "Inter Display"';
  cg.fillStyle = '#d6c2ff';
  cg.fillText('PERFORMER A  ·  audience left', W / 2, y0 + 118);
  cg.font = '400 25px "Inter Display"';
  cg.fillStyle = '#ece2ff';
  cg.fillText(c[2], W / 2, y0 + 150);
  cg.font = '600 19px "Inter Display"';
  cg.fillStyle = '#9fd0ff';
  cg.fillText('PERFORMER B  ·  audience right', W / 2, y0 + 202);
  cg.font = '400 25px "Inter Display"';
  cg.fillStyle = '#e2f0ff';
  cg.fillText(c[3], W / 2, y0 + 234);
  // inset labels
  cg.font = '600 20px "Inter Display"';
  cg.textAlign = 'left';
  cg.fillStyle = '#d6c2ff';
  cg.fillText('A', 16, y0 + 32);
  cg.textAlign = 'right';
  cg.fillStyle = '#9fd0ff';
  cg.fillText('B', W - 16, y0 + 32);
  cg.textAlign = 'left';
  // performer tags at their feet in the wide view
  for (const [P, n, col] of [[pA, 'A', '#d6c2ff'], [pB, 'B', '#9fd0ff']]) {
    const p = P.base.clone().add(new THREE.Vector3(0, 0, 0.5)).project(camera);
    const x = (p.x * 0.5 + 0.5) * W, y = (-p.y * 0.5 + 0.5) * MAIN_H;
    cg.font = '600 18px "Inter Display"';
    cg.fillStyle = col;
    cg.textAlign = 'center';
    cg.fillText(n, x, y + 30);
    cg.textAlign = 'left';
  }
  capTex.needsUpdate = true;
}

// ---- post
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, MAIN_H, { type: THREE.HalfFloatType, samples: 4 }));
composer.setPixelRatio(1);
composer.setSize(W, MAIN_H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, MAIN_H), 0.5, 0.55, 0.78);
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
let loadedIdx = -1, filmBmp = null, endCard = null;
async function frameBitmap(i) {
  const r = await fetch(`../../out/zaynich/stage_led/f${String(i).padStart(5, '0')}.jpg`);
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
  if (S >= FILM0 && S < FILM1) {
    const i = Math.max(0, Math.min(Math.round((S - FILM0) * FILM_FPS), Math.round(110 * FILM_FPS) - 1));
    if (i !== loadedIdx) {
      const b = await frameBitmap(i);
      if (b) {
        if (filmBmp && filmBmp.close) filmBmp.close();
        filmBmp = b;
        loadedIdx = i;
      }
    }
  } else if (S >= FILM1 && !endCard) endCard = await frameBitmap(Math.round(106 * FILM_FPS));
  fx.draw(S, filmBmp, endCard, hands);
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
  for (const o of orbs) {
    const on = smooth(o.t0, o.t0 + 1.0, s) * (1 - smooth(88.75, 88.9, s));
    const P = o.who === 'A' ? pA : pB;
    o.m.position.copy(P.hands[o.h].g.position);
    o.m.visible = on > 0.01;
    o.m.scale.setScalar(0.3 + 0.7 * on);
    o.l.position.copy(o.m.position);
    o.l.intensity = 6 * on;
  }
  const avg = new THREE.Color().add(zone[0]).add(zone[1]).add(zone[2]).multiplyScalar(1 / 3);
  spill.forEach((l, i) => {
    l.color.copy(zone[i]).multiplyScalar(1 / Math.max(0.05, Math.max(zone[i].r, zone[i].g, zone[i].b)));
    l.intensity = 34 * (0.2126 * zone[i].r + 0.7152 * zone[i].g + 0.0722 * zone[i].b) + 0.2;
  });
  hazeMat.color.copy(avg).multiplyScalar(0.55);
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
  renderer.setViewport(0, STRIP, W, MAIN_H);
  composer.render();
  // close-ups
  renderer.setRenderTarget(null);
  renderer.autoClear = false;
  renderer.setScissorTest(true);
  close.forEach((c, i) => {
    const x = i === 0 ? 0 : W - INW;
    renderer.setViewport(x, 0, INW, STRIP);
    renderer.setScissor(x, 0, INW, STRIP);
    renderer.clear();
    renderer.render(scene, c);
  });
  renderer.setScissorTest(false);
  renderer.autoClear = true;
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
