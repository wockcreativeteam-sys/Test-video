// 2D layers in canvas pixels: the painted LED bezel (under everything that crosses the screen
// plane), and the flash / fade / end-card type on top.
import * as THREE from 'three';

function quad(x, y, w, h, mat) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x + w / 2, -(y + h / 2), 0);
  return m;
}

function textCanvas(lines, w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.clearRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  for (const L of lines) {
    g.font = L.font;
    if ('letterSpacing' in g) g.letterSpacing = L.track + 'px';
    if (L.grad) {
      const gr = g.createLinearGradient(w / 2 - L.gw, 0, w / 2 + L.gw, 0);
      L.grad.forEach(([o, c]) => gr.addColorStop(o, c));
      g.fillStyle = gr;
    } else g.fillStyle = L.color;
    if (L.shadow) {
      g.shadowColor = L.shadow;
      g.shadowBlur = L.blur;
    }
    g.fillText(L.text, w / 2 + (L.track || 0) / 2, L.y);
    g.shadowBlur = 0;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return t;
}

export class Overlay {
  constructor(under, over, { W, H, WIN, BEZEL }) {
    this.W = W;
    this.H = H;
    this.WIN = WIN;
    // bezel: a dark frame with a faint inner lip
    const sh = new THREE.Shape();
    const B = BEZEL;
    sh.moveTo(WIN.x0 - B, -(WIN.y0 - B));
    sh.lineTo(WIN.x1 + B, -(WIN.y0 - B));
    sh.lineTo(WIN.x1 + B, -(WIN.y1 + B));
    sh.lineTo(WIN.x0 - B, -(WIN.y1 + B));
    const hole = new THREE.Path();
    hole.moveTo(WIN.x0, -WIN.y0);
    hole.lineTo(WIN.x0, -WIN.y1);
    hole.lineTo(WIN.x1, -WIN.y1);
    hole.lineTo(WIN.x1, -WIN.y0);
    sh.holes.push(hole);
    this.bezelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#1d1c22') });
    under.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), this.bezelMat));
    const lipM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#2b2a31') });
    const lw = 2;
    under.add(quad(WIN.x0 - B, WIN.y0 - B, WIN.x1 - WIN.x0 + 2 * B, lw, lipM));
    under.add(quad(WIN.x0 - B, WIN.y1 + B - lw, WIN.x1 - WIN.x0 + 2 * B, lw, lipM));
    under.add(quad(WIN.x0 - B, WIN.y0 - B, lw, WIN.y1 - WIN.y0 + 2 * B, lipM));
    under.add(quad(WIN.x1 + B - lw, WIN.y0 - B, lw, WIN.y1 - WIN.y0 + 2 * B, lipM));

    // flash (additive) and fade (black)
    this.flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false });
    over.add(quad(WIN.x0 - 6, WIN.y0 - 6, WIN.x1 - WIN.x0 + 12, WIN.y1 - WIN.y0 + 12, this.flashMat));
    this.fadeMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false });
    const fq = quad(0, 0, W, H, this.fadeMat);
    fq.renderOrder = 100;
    over.add(fq);
    this.over = over;
    this.ready = this.buildType();
  }

  async buildType() {
    await document.fonts.ready;
    const faces = ['600 80px "Inter Display"', '300 30px "Inter Display"', '400 20px "Inter Display"', '500 20px "Inter Display"'];
    await Promise.all(faces.map((f) => document.fonts.load(f, 'ZAYNICH')));
    const mk = (lines, w, h, cx, cy) => {
      const t = textCanvas(lines, w, h);
      const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthTest: false, toneMapped: false });
      const q = quad(cx - w / 2, cy - h / 2, w, h, m);
      q.renderOrder = 50;
      this.over.add(q);
      return { m, q, cy };
    };
    const cx = this.W / 2;
    this.word = mk([{ text: 'ZAYNICH', font: '600 74px "Inter Display"', track: 26, y: 92, grad: [[0, '#d9c6ff'], [0.5, '#ffffff'], [1, '#a9d8ff']], gw: 260, shadow: 'rgba(170,130,255,0.55)', blur: 22 }], 900, 130, cx, 0);
    this.combo = mk([{ text: 'Zidebactam + Cefepime', font: '300 33px "Inter Display"', track: 3, y: 42, color: '#ece6ff' }], 900, 60, cx, 0);
    this.tag = mk([{ text: 'A NEW CHAPTER IN ANTIBIOTIC INNOVATION.', font: '500 20px "Inter Display"', track: 7, y: 32, color: '#b9a9e6' }], 1100, 48, cx, 0);
  }

  // light spilling onto the physical frame from objects right in front of it
  bezelGlow(k) {
    this.bezelMat.color.setRGB(0.0123 + 0.05 * k, 0.0116 + 0.03 * k, 0.016 + 0.11 * k);
  }

  apply(o, t) {
    this.flashMat.opacity = o.flash || 0;
    if (o.flashColor) this.flashMat.color.setRGB(o.flashColor[0], o.flashColor[1], o.flashColor[2]);
    this.fadeMat.opacity = o.fade || 0;
    if (!this.word) return;
    const place = (e, a, y, rise) => {
      e.m.opacity = a;
      e.q.visible = a > 0.001;
      e.q.position.y = -(y + (1 - a) * rise);
    };
    place(this.word, o.word || 0, o.wordY ?? 520, 10);
    place(this.combo, o.combo || 0, o.comboY ?? 572, 8);
    place(this.tag, o.tag || 0, o.tagY ?? 608, 6);
    const tr = o.wordTrack ?? 1;
    this.word.q.scale.x = tr;
  }
}
