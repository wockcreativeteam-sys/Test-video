// Everything the LED wall shows across the whole show, drawn in LED pixels (2208 x 720 design
// space, scaled to the canvas). Pre-show and acts 1-2 are pure graphics tied to the performers'
// hands; during the film the anamorphic film plays and a beat layer sits on top of it (EQ towers in
// the black margins outside the 3D frame, shock rings on the sync hits, extruded 3D story words);
// the finale plays the end card with rings, trails and the final hit.
// A pure function of show time: hands(t) gives the performers' projected hand/body positions.
import { clamp, smooth, rng, noise1 } from '../src/anim.js';
import { FILM0, FILM1, END, BURSTS, TEXTS, T_EVOLVE, T_LIGHT_A, T_LIGHT_B, b1, bf, T_FINAL_HIT, COUNT, FILM_WORDS, FILM_HITS } from './show.js';

const DW = 2208, DH = 720;
const WIN = { x0: 318, x1: 1890, y0: 86, y1: 634 };
const VP = [DW / 2, DH * 0.47]; // vanishing point of the corridor
const VIOLET = [190, 150, 255], BLUE = [70, 170, 255], WHITE = [255, 255, 255];
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a)})`;
const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const env = (t, a, b, fi = 0.4, fo = 0.4) => smooth(a, a + fi, t) * (1 - smooth(b - fo, b, t));

// ---- bacteria for act 1 (deterministic)
const BAC = (() => {
  const R = rng(4242), out = [];
  for (let i = 0; i < 150; i++) {
    const kind = R() < 0.55 ? 'rod' : 'coc';
    const born = i < 46 ? 20 + R() * 2.2 : T_EVOLVE + 0.6 + ((i - 46) / 104) * 24 + R() * 1.5;
    out.push({
      kind, born, x0: 60 + R() * (DW - 120), y0: 50 + R() * (DH - 100),
      vx: (R() - 0.5) * 40, vy: (R() - 0.5) * 22, rot: R() * Math.PI, vr: (R() - 0.5) * 0.8,
      s: 0.75 + R() * 0.6, ph: R() * 10,
      col: kind === 'rod' ? mixc([255, 190, 60], [255, 140, 40], R()) : mixc([90, 230, 120], [160, 240, 80], R()),
    });
  }
  return out;
})();
function bacPos(b, t) {
  const d = t - 20;
  let x = b.x0 + b.vx * d + 26 * noise1(t * 0.4 + b.ph, 3);
  let y = b.y0 + b.vy * d + 18 * noise1(t * 0.37 + b.ph, 7);
  // the swarm closes in during the last phrase
  const k = smooth(52, 62, t) * 0.55;
  x = ((x % DW) + DW) % DW;
  y = 30 + ((((y - 30) % (DH - 60)) + (DH - 60)) % (DH - 60));
  x += (DW / 2 - x) * k * 0.4;
  y += (DH * 0.45 - y) * k * 0.25;
  return [x, y];
}

export class LEDFX {
  constructor(w = 1472, h = 480) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    this.g = this.canvas.getContext('2d');
    this.k = w / DW;
    this.burstPos = null;
    // a static microscope field for act 1
    const f = document.createElement('canvas');
    f.width = DW;
    f.height = DH;
    const g = f.getContext('2d');
    g.fillStyle = '#0d0410';
    g.fillRect(0, 0, DW, DH);
    const R = rng(99);
    for (let i = 0; i < 90; i++) {
      const x = R() * DW, y = R() * DH, r = 40 + R() * 160;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${90 + R() * 60},${10 + R() * 20},${60 + R() * 50},0.22)`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.strokeStyle = 'rgba(200,90,160,0.07)';
    g.lineWidth = 2;
    for (let i = 0; i < 60; i++) {
      g.beginPath();
      g.arc(R() * DW, R() * DH, 20 + R() * 90, 0, Math.PI * 2);
      g.stroke();
    }
    this.field = f;
  }

  // burst positions: the pushing hand at the burst time (resolved once)
  resolveBursts(hands) {
    if (this.burstPos) return;
    this.burstPos = BURSTS.map((b) => {
      const H = hands(b.t)[b.who];
      const hand = b.who === 'A' ? H.R : H.L;
      // the strike lands on the screen beyond the hand, towards the centre
      return [hand[0] + (DW / 2 - hand[0]) * 0.25, hand[1] - 40];
    });
    // bacteria killed by a working strike (or the shockwave) and when they come back
    for (const b of BAC) {
      b.dead = [];
      BURSTS.forEach((u, i) => {
        if (!u.ok || u.fin || u.t < b.born || u.t > T_EVOLVE) return;
        const p = bacPos(b, u.t), q = this.burstPos[i];
        const rad = u.big ? 4000 : 300;
        const dist = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (dist < rad) b.dead.push([u.t + (u.big ? dist / 2600 : dist / 1400), u.big ? T_EVOLVE + Math.random() * 0 + (b.ph % 1) * 0.8 : u.t + 2.6]);
      });
    }
  }

  draw(S, film, endCard, hands) {
    const g = this.g;
    g.setTransform(this.k, 0, 0, this.k, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = '#000';
    g.fillRect(0, 0, DW, DH);
    this.resolveBursts(hands);
    if (S < FILM0) {
      if (S < 20) this.preshow(S, hands);
      else if (S < 63.5) this.act1(S, hands);
      else this.act2(S, hands);
      this.countdown(S);
    } else if (S < FILM1) {
      if (film) g.drawImage(film, 0, 0, DW, DH);
      this.filmLayer(S - FILM0);
    } else this.finale(S, endCard, hands);
    this.texts(S);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ---------------------------------------------------------------- helpers
  glow(x, y, r, c, a) {
    const g = this.g;
    if (a <= 0.003 || r <= 0) return;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(WHITE, a));
    gr.addColorStop(0.18, rgba(c, a * 0.85));
    gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  ring(x, y, r, w, c, a) {
    if (a <= 0.003 || r <= 0) return;
    const g = this.g;
    g.strokeStyle = rgba(c, a);
    g.lineWidth = w;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.stroke();
  }
  // light trails behind the hands: who 'A'|'B', hand 'R'|'L'
  trail(S, hands, who, hand, len, c, w, a, t0 = -1e9) {
    const g = this.g, n = Math.max(2, Math.round(len * 24));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const tp = S - (i / n) * len;
      if (tp < t0) break;
      pts.push(hands(Math.round(tp * 48) / 48)[who][hand]);
    }
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let i = 1; i < pts.length; i++) {
      const u = 1 - i / n;
      g.strokeStyle = rgba(mixc(c, WHITE, u * 0.5), a * u);
      g.lineWidth = w * (0.25 + 0.75 * u);
      g.beginPath();
      g.moveTo(pts[i - 1][0], pts[i - 1][1]);
      g.lineTo(pts[i][0], pts[i][1]);
      g.stroke();
    }
    if (pts.length) this.glow(pts[0][0], pts[0][1], w * 4, c, a * 0.8);
  }
  // 3D extruded words: depth copies shrink towards the corridor's vanishing point
  text3D(str, x, y, size, c, a, { depth = 14, weight = 600, track = 6, pop = 1 } = {}) {
    if (a <= 0.003) return;
    const g = this.g;
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if ('letterSpacing' in g) g.letterSpacing = `${track}px`;
    g.font = `${weight} ${size}px "Inter Display"`;
    const tw = g.measureText(str).width;
    const bk = g.createRadialGradient(x, y, 0, x, y, tw * 0.6);
    bk.addColorStop(0, `rgba(0,0,0,${0.55 * a})`);
    bk.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.translate(x, y);
    g.scale(1, (size * 1.6) / (tw * 1.2));
    g.translate(-x, -y);
    g.fillStyle = bk;
    g.fillRect(x - tw * 0.6, y - tw * 0.6, tw * 1.2, tw * 1.2);
    g.restore();
    for (let i = depth; i >= 0; i--) {
      const k = (i / depth) * 0.16 * pop;
      const px = x + (VP[0] - x) * k, py = y + (VP[1] - y) * k, s = size * (1 - k);
      g.font = `${weight} ${s}px "Inter Display"`;
      const dark = i === 0 ? 1 : 0.18 + 0.4 * (1 - i / depth);
      g.fillStyle = i === 0 ? rgba(mixc(c, WHITE, 0.55), a) : rgba(mixc([20, 6, 60], c, dark), a);
      g.fillText(str, px, py);
    }
    g.globalCompositeOperation = 'lighter';
    g.shadowColor = rgba(c, a * 0.9);
    g.shadowBlur = size * 0.35;
    g.font = `${weight} ${size}px "Inter Display"`;
    g.fillStyle = rgba(c, a * 0.35);
    g.fillText(str, x, y);
    g.restore();
  }
  starburst(x, y, u, c, n = 28, len = 1400) {
    if (u <= 0 || u >= 1) return;
    const g = this.g, R = rng(7);
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const an = (i / n) * Math.PI * 2 + R() * 0.2, l = len * (0.5 + R() * 0.5);
      const r0 = l * Math.pow(u, 0.6) * 0.2, r1 = l * Math.pow(u, 0.5);
      g.strokeStyle = rgba(mixc(c, WHITE, 0.4), (1 - u) * 0.9);
      g.lineWidth = 3 + 5 * (1 - u);
      g.beginPath();
      g.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0);
      g.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1);
      g.stroke();
    }
    g.restore();
  }
  // LED-segment EQ towers in the black margins either side of the 3D frame
  eq(t, level, beat, cA = VIOLET, cB = BLUE) {
    if (level <= 0.01) return;
    const g = this.g;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const cols = 6, cw = 30, gap = 10, seg = 14, sgap = 6;
    for (const side of [0, 1]) {
      const c = side ? cB : cA;
      for (let i = 0; i < cols; i++) {
        const x = side ? WIN.x1 + 60 + i * (cw + gap) : WIN.x0 - 60 - cw - i * (cw + gap);
        const hit = Math.exp(-((beat % 1 + 1) % 1) * 4.5);
        const h = clamp(level * (0.25 + 0.55 * hit * (0.6 + 0.4 * Math.abs(noise1(Math.floor(beat) * 1.7 + i * 3.1 + side * 11, 5))) + 0.2 * Math.abs(noise1(t * 3 + i, 2)))) ;
        const n = Math.round(h * 34);
        for (let s = 0; s < n; s++) {
          const y = DH - 50 - s * (seg + sgap);
          const top = s / 34;
          g.fillStyle = rgba(mixc(c, WHITE, top > 0.8 ? 0.6 : top * 0.3), 0.35 + 0.55 * (s === n - 1 ? 1 : 0.6));
          g.fillRect(x, y - seg, cw, seg);
        }
      }
    }
    g.restore();
  }
  // a flash of the whole margin + a bright edge around the frame on a hit
  frameHit(a, c) {
    if (a <= 0.01) return;
    const g = this.g;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = rgba(c, a);
    g.lineWidth = 10;
    g.shadowColor = rgba(c, a);
    g.shadowBlur = 40;
    g.strokeRect(WIN.x0 - 64, WIN.y0 - 64, WIN.x1 - WIN.x0 + 128, WIN.y1 - WIN.y0 + 128);
    g.fillStyle = rgba(c, a * 0.22);
    g.fillRect(0, 0, WIN.x0 - 50, DH);
    g.fillRect(WIN.x1 + 50, 0, DW - WIN.x1 - 50, DH);
    g.restore();
  }

  // ---------------------------------------------------------------- pre-show
  preshow(S, hands) {
    const g = this.g;
    g.save();
    g.globalCompositeOperation = 'lighter';
    // a dim horizon while they walk on
    const hz = env(S, 0.5, 11.5, 2, 1.5) * 0.5;
    const yH = DH * 0.55;
    if (hz > 0) {
      const gr = g.createLinearGradient(0, 0, DW, 0);
      gr.addColorStop(0, rgba(VIOLET, 0));
      gr.addColorStop(0.5, rgba(VIOLET, hz));
      gr.addColorStop(1, rgba(BLUE, 0));
      g.fillStyle = gr;
      g.fillRect(0, yH - 1.5, DW, 3);
    }
    // the heartbeat: an ECG line with four beats
    const BEATS = [7.5, 8.44, 9.38, 10.32];
    const on = env(S, 7.0, 12.8, 0.4, 0.4);
    if (on > 0) {
      g.lineWidth = 5;
      g.strokeStyle = rgba(mixc(VIOLET, WHITE, 0.3), on);
      g.shadowColor = rgba(VIOLET, on);
      g.shadowBlur = 24;
      g.beginPath();
      const head = clamp((S - 7.0) / 4.0) * DW;
      for (let x = 0; x <= head; x += 6) {
        const tb = 7.0 + (x / DW) * 4.0;
        let y = 0;
        for (const b of BEATS) {
          const d = (tb - b) * 14;
          y += -170 * Math.exp(-d * d * 6) * Math.sin(d * 6) + 50 * Math.exp(-(d - 0.6) * (d - 0.6) * 4);
        }
        if (x === 0) g.moveTo(x, yH + y);
        else g.lineTo(x, yH + y);
      }
      g.stroke();
      g.shadowBlur = 0;
      for (const b of BEATS) {
        const d = S - b;
        if (d > 0 && d < 1) this.ring(DW / 2, yH, 40 + d * 700, 6 * (1 - d), VIOLET, (1 - d) * 0.8);
      }
    }
    // first light: the hands paint circles
    const tr = env(S, 12.4, 20.4, 0.4, 0.6);
    if (tr > 0) {
      for (const h of ['R', 'L']) {
        this.trail(S, hands, 'A', h, 1.1, VIOLET, 16, tr, 12.4);
        this.trail(S, hands, 'B', h, 1.1, BLUE, 16, tr, 12.4);
      }
      // rings from their bodies on each quarter
      for (const who of ['A', 'B']) {
        const C = hands(S)[who].C;
        for (let q = 0; q < 8; q++) {
          const d = S - (12.6 + q * 0.5);
          if (d > 0 && d < 1.6) this.ring(C[0], C[1], 30 + d * 320, 5, who === 'A' ? VIOLET : BLUE, (1 - d / 1.6) * 0.7 * tr);
        }
      }
    }
    // the call: a lightning line between A's left hand and B's right hand
    const zz = env(S, 17.0, 18.4, 0.15, 0.25);
    if (zz > 0) {
      const pa = hands(S).A.L, pb = hands(S).B.R, R = rng(Math.floor(S * 12));
      g.strokeStyle = rgba(mixc(VIOLET, WHITE, 0.4), zz);
      g.lineWidth = 6;
      g.shadowColor = rgba(VIOLET, zz);
      g.shadowBlur = 30;
      g.beginPath();
      g.moveTo(pa[0], pa[1]);
      for (let i = 1; i < 14; i++) {
        const u = i / 14;
        g.lineTo(pa[0] + (pb[0] - pa[0]) * u, pa[1] + (pb[1] - pa[1]) * u + (R() - 0.5) * 90);
      }
      g.lineTo(pb[0], pb[1]);
      g.stroke();
      g.shadowBlur = 0;
    }
    // pointing at the screen: the light gathers at the centre, then the V hit
    const gat = env(S, 18.3, 19.7, 0.9, 0.1);
    if (gat > 0) this.glow(DW / 2, DH / 2, 60 + 200 * gat, VIOLET, gat);
    const d = S - 19.6;
    if (d > 0) {
      this.starburst(DW / 2, DH / 2, d / 1.2, VIOLET, 36, 1600);
      this.ring(DW / 2, DH / 2, d * 1800, 14, WHITE, (1 - d / 0.8) * 0.9);
      g.fillStyle = rgba(mixc(VIOLET, WHITE, 0.6), Math.max(0, 0.7 - d * 2));
      g.fillRect(0, 0, DW, DH);
    }
    g.restore();
  }

  // ---------------------------------------------------------------- act 1: the invisible enemy
  act1(S, hands) {
    const g = this.g;
    const fieldA = smooth(19.9, 21.0, S) * (1 - smooth(63.2, 63.5, S));
    g.globalAlpha = fieldA;
    const pan = (S - 20) * 6;
    g.drawImage(this.field, -pan % DW, 0, DW, DH);
    g.drawImage(this.field, (-pan % DW) + DW, 0, DW, DH);
    g.globalAlpha = 1;
    // the field reddens as resistance wins
    const red = smooth(T_EVOLVE, 63.0, S);
    g.fillStyle = rgba([150, 10, 30], red * 0.35 * fieldA);
    g.fillRect(0, 0, DW, DH);
    const beat = (S - 20) * 110 / 60;
    const beatHit = Math.exp(-(((beat % 1) + 1) % 1) * 5);
    // bacteria
    g.save();
    const evolved = smooth(T_EVOLVE - 0.2, T_EVOLVE + 1.2, S);
    for (const b of BAC) {
      if (S < b.born) continue;
      let a = smooth(b.born, b.born + 0.8, S) * fieldA;
      let pop = 0;
      for (const [d0, d1] of b.dead) {
        if (S >= d0 && S < d1) a *= Math.max(0, 1 - (S - d0) / 0.2);
        if (S >= d0 && S < d0 + 0.5) pop = 1 - (S - d0) / 0.5;
        if (S >= d1 && S < d1 + 0.6) a *= (S - d1) / 0.6;
      }
      const [x, y] = bacPos(b, S);
      if (pop > 0) this.ring(x, y, 20 + (1 - pop) * 70, 4, b.col, pop * 0.8);
      if (a <= 0.01) continue;
      const s = b.s * (1 + 0.08 * beatHit) * (1 + 0.25 * evolved);
      const c = mixc(b.col, [255, 70, 70], evolved * 0.35);
      g.save();
      g.translate(x, y);
      g.rotate(b.rot + b.vr * S);
      g.shadowColor = rgba(c, a);
      g.shadowBlur = 8;
      g.fillStyle = rgba(mixc(c, [40, 10, 30], 0.25), a * 0.85);
      if (b.kind === 'rod') {
        const L = 46 * s, Rr = 13 * s;
        g.beginPath();
        g.moveTo(-L / 2, -Rr);
        g.lineTo(L / 2, -Rr);
        g.arc(L / 2, 0, Rr, -Math.PI / 2, Math.PI / 2);
        g.lineTo(-L / 2, Rr);
        g.arc(-L / 2, 0, Rr, Math.PI / 2, (3 * Math.PI) / 2);
        g.fill();
        // flagella
        g.strokeStyle = rgba(c, a * 0.5);
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(-L / 2 - Rr, 0);
        for (let k = 1; k <= 8; k++) g.lineTo(-L / 2 - Rr - k * 6 * s, Math.sin(S * 9 + k + b.ph) * 6 * s);
        g.stroke();
      } else {
        for (const [ox, oy] of [[0, 0], [22, 6], [10, -18]]) {
          g.beginPath();
          g.arc(ox * s, oy * s, 13 * s, 0, Math.PI * 2);
          g.fill();
        }
      }
      // the armour they grow once evolved
      if (evolved > 0) {
        g.shadowBlur = 0;
        g.strokeStyle = rgba([255, 90, 90], a * evolved * (0.5 + 0.4 * beatHit));
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(b.kind === 'rod' ? 0 : 10 * s, b.kind === 'rod' ? 0 : -3 * s, (b.kind === 'rod' ? 44 : 36) * s, (b.kind === 'rod' ? 24 : 32) * s, 0, 0, Math.PI * 2);
        g.stroke();
      }
      g.restore();
    }
    g.globalCompositeOperation = 'lighter';
    // the strikes
    BURSTS.forEach((u, i) => {
      if (u.fin) return;
      const d = S - u.t;
      if (d < -0.05 || d > 1.4) return;
      const [x, y] = this.burstPos[i];
      if (u.big) {
        this.ring(DW / 2, DH * 0.62, d * 2600, 26 * (1 - d / 1.4), WHITE, 1 - d / 1.4);
        this.ring(DW / 2, DH * 0.62, d * 2000, 12, VIOLET, 1 - d / 1.4);
        g.fillStyle = rgba(mixc(VIOLET, WHITE, 0.5), Math.max(0, 0.6 - d * 1.5));
        g.fillRect(0, 0, DW, DH);
        return;
      }
      const c = u.who === 'A' ? VIOLET : BLUE;
      if (u.ok) {
        this.glow(x, y, 160 * (1 - d / 1.4) + 20, c, 1 - d / 0.6);
        this.ring(x, y, 30 + d * 420, 10 * (1 - d / 1.4), c, 1 - d / 1.4);
        this.starburst(x, y, d / 0.9, c, 16, 340);
      } else {
        // it fails: the ring hits the armour, turns red and collapses back
        const r = d < 0.35 ? 30 + d * 600 : 240 - (d - 0.35) * 200;
        const cc = mixc(c, [255, 60, 60], smooth(0.25, 0.45, d));
        this.glow(x, y, 120 * (1 - d / 1.4), cc, 0.8 * (1 - d / 0.8));
        this.ring(x, y, Math.max(5, r), 9, cc, 1 - d / 1.4);
        if (d > 0.3 && d < 0.8) {
          g.fillStyle = rgba([255, 40, 40], 0.2 * (1 - (d - 0.3) / 0.5));
          g.fillRect(0, 0, DW, DH);
        }
      }
    });
    // their hands glow while they fight
    const hv = env(S, 20, 61.5, 0.5, 2);
    for (const h of ['R', 'L']) {
      this.trail(S, hands, 'A', h, 0.45, VIOLET, 12, hv * 0.9, 20);
      this.trail(S, hands, 'B', h, 0.45, BLUE, 12, hv * 0.9, 20);
    }
    // overwhelmed: a red pulse, then black
    const over = smooth(59, 63.3, S) * (1 - smooth(63.3, 63.5, S));
    if (over > 0) {
      const p = 0.5 + 0.5 * Math.sin((S - 59) * Math.PI * 2 * (1 + (S - 59) * 0.6));
      g.fillStyle = rgba([200, 20, 30], over * (0.25 + 0.25 * p));
      g.fillRect(0, 0, DW, DH);
    }
    g.restore();
  }

  // ---------------------------------------------------------------- act 2: two forces
  act2(S, hands) {
    const g = this.g;
    g.save();
    g.globalCompositeOperation = 'lighter';
    // dust in the dark
    const R = rng(31), dust = smooth(65.5, 70, S) * (1 - smooth(88.5, 90, S));
    for (let i = 0; i < 160; i++) {
      const x = (R() * DW + S * (R() - 0.5) * 30 + DW) % DW, y = R() * DH, a = dust * (0.15 + 0.35 * R()) * (0.6 + 0.4 * Math.sin(S * 2 + i));
      g.fillStyle = rgba(i % 2 ? VIOLET : BLUE, a);
      g.fillRect(x, y, 3, 3);
    }
    const leave = 88.8; // the lights leave their hands on "1"
    const lights = [['A', 'R', VIOLET, T_LIGHT_A], ['B', 'L', BLUE, T_LIGHT_B]];
    for (const [who, h, c, t0] of lights) {
      const on = smooth(t0, t0 + 1.2, S);
      if (on <= 0) continue;
      if (S < leave) {
        this.trail(S, hands, who, h, 2.0, c, 18, on, t0);
        const p = hands(S)[who][h];
        this.glow(p[0], p[1], 90 + 30 * Math.sin(S * 5), c, on);
      } else {
        const p = hands(leave)[who][h];
        const u = smooth(leave, 89.6, S);
        const x = p[0] + (DW / 2 - p[0]) * u, y = p[1] + (DH / 2 - p[1]) * u;
        this.glow(x, y, 110 * (1 - u * 0.4), c, 1);
      }
    }
    // the two become one point, which fades into the film's first frame
    const m = smooth(89.4, 89.7, S) * (1 - smooth(89.75, 90.0, S));
    if (m > 0) {
      this.glow(DW / 2, DH / 2, 260, mixc(VIOLET, BLUE, 0.5), m);
      this.ring(DW / 2, DH / 2, 40 + (S - 89.4) * 1500, 8, WHITE, m * 0.8);
    }
    g.restore();
  }

  // the countdown before the film: 5 4 3 2 1, extruded out of the wall, one hit each
  countdown(S) {
    for (const [t, n] of COUNT) {
      const d = S - t;
      if (d < 0 || d > 1.2) continue;
      const pop = 1 + 0.25 * Math.exp(-d * 9);
      const a = smooth(0, 0.06, d) * (1 - smooth(0.9, 1.18, d));
      const c = n % 2 ? VIOLET : BLUE;
      this.ring(DW / 2, DH / 2, 120 + d * 1100, 12 * (1 - d), c, (1 - d) * 0.8);
      this.text3D(String(n), DW / 2, DH / 2 + 10, 420 * pop, c, a, { depth: 22, weight: 600, track: 0, pop: 1.6 });
      if (d < 0.12) {
        this.g.fillStyle = rgba(c, 0.35 * (1 - d / 0.12));
        this.g.fillRect(0, 0, DW, DH);
      }
    }
  }

  // ---------------------------------------------------------------- over the film
  filmLayer(ft) {
    const g = this.g;
    // the groove the dancers ride: 120 BPM from green's charge, again in the fortress
    const lvl = (ft < 12.6 ? 0 : ft < 34.5 ? 0.55 : ft < 44.18 ? 1.0 : ft < 45.4 ? 0 : ft < 64.5 ? 0.25 + 0.45 * smooth(50, 53.9, ft) : ft < 84.5 ? 0.85 : ft < 89 ? 1 - smooth(85, 89, ft) * 0.9 : ft < 100 ? 0.25 : 0.45 * (1 - smooth(106, 110, ft)));
    const beat = ft < 64.5 ? (ft - 12.6) * 2 : (ft - 64.5) * 2;
    this.eq(ft, lvl, beat);
    // the sync hits: shock rings in the margins + the frame edge flashes
    for (const [t, c, big] of FILM_HITS) {
      const d = ft - t;
      if (d < 0 || d > 1.2) continue;
      const cc = c === 'v' ? VIOLET : c === 'b' ? BLUE : c === 'r' ? [255, 80, 80] : WHITE;
      this.frameHit((1 - d / 0.7) * (big ? 1 : 0.6), cc);
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (const x of [WIN.x0 / 2 - 20, DW - (DW - WIN.x1) / 2 + 20]) {
        this.ring(x, DH / 2, 20 + d * (big ? 700 : 380), 8 * (1 - d / 1.2), cc, 1 - d / 1.2);
        this.starburst(x, DH / 2, d / 0.8, cc, 12, big ? 500 : 260);
      }
      g.restore();
    }
    // the beams' colours run up the margins
    const bm = env(ft, 45.4, 54.2, 0.5, 0.3);
    if (bm > 0) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (const [x, c] of [[WIN.x0 / 2 - 20, VIOLET], [DW - (DW - WIN.x1) / 2 + 20, BLUE]]) {
        for (let i = 0; i < 10; i++) {
          const y = DH - (((ft - 45.4) * 260 + i * 80) % (DH + 80));
          this.glow(x, y, 30, c, bm * 0.7);
        }
      }
      g.restore();
    }
  }

  // ---------------------------------------------------------------- finale
  finale(S, endCard, hands) {
    const g = this.g;
    const fadeOut = 1 - smooth(230.4, 232, S);
    if (endCard) {
      g.globalAlpha = fadeOut * (0.75 + 0.25 * smooth(T_FINAL_HIT, T_FINAL_HIT + 0.2, S));
      g.drawImage(endCard, 0, 0, DW, DH);
      g.globalAlpha = 1;
    }
    const beat = (S - 200) * 2;
    const hit = Math.exp(-(((beat % 1) + 1) % 1) * 5);
    const lvl = (S < bf(8) ? 0.4 : S < bf(48) ? 1 : S < T_FINAL_HIT ? 0.6 + 0.4 * smooth(bf(48), T_FINAL_HIT, S) : 0.5) * fadeOut;
    this.eq(S, lvl, beat);
    g.save();
    g.globalCompositeOperation = 'lighter';
    // rings behind each performer, on the beat
    for (const who of ['A', 'B']) {
      const C = hands(S)[who].C, c = who === 'A' ? VIOLET : BLUE;
      for (let k = 0; k < 3; k++) {
        const d = ((beat % 1) + 1) % 1 + k;
        this.ring(C[0], C[1], 60 + d * 140, 6, c, (1 - d / 3) * 0.55 * lvl);
      }
      this.glow(C[0], C[1], 220, c, 0.25 * lvl * (0.6 + 0.4 * hit));
      for (const h of ['R', 'L']) this.trail(S, hands, who, h, 0.6, c, 13, 0.9 * fadeOut, 200);
    }
    // strikes
    BURSTS.forEach((u, i) => {
      if (!u.fin) return;
      const d = S - u.t;
      if (d < 0 || d > 1) return;
      const H = hands(u.t)[u.who][u.who === 'A' ? 'R' : 'L'];
      const c = u.who === 'A' ? VIOLET : BLUE;
      this.ring(H[0], H[1], 30 + d * 500, 10 * (1 - d), c, 1 - d);
      this.starburst(H[0], H[1], d / 0.8, c, 16, 400);
    });
    // the final hit
    const d = S - T_FINAL_HIT;
    if (d > 0) {
      this.starburst(DW / 2, DH * 0.42, d / 1.6, WHITE, 40, 1800);
      this.ring(DW / 2, DH * 0.42, d * 2200, 16, WHITE, (1 - d / 1.0));
      g.fillStyle = rgba(mixc(VIOLET, WHITE, 0.7), Math.max(0, 0.85 - d * 1.6));
      g.fillRect(0, 0, DW, DH);
    }
    g.restore();
  }

  texts(S) {
    for (const [t0, t1, str, size, col] of TEXTS) {
      const a = env(S, t0, t1, 0.35, 0.45);
      if (a <= 0) continue;
      const c = [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)];
      const y = TEXTS.some((k) => k !== null && k[0] < t0 && k[1] > t0 && k[2] !== str) ? 250 : 170;
      this.text3D(str, DW / 2, y, size * 2.1, c, a, { depth: 10, track: size > 30 ? 10 : 4, pop: 1 + 0.3 * (1 - smooth(t0, t0 + 0.4, S)) });
    }
    for (const [t0, t1, str, size, c, y] of FILM_WORDS) {
      const ft = S - FILM0;
      const a = env(ft, t0, t1, 0.12, 0.35);
      if (a <= 0) continue;
      const pop = 1 + 0.35 * Math.exp(-(ft - t0) * 7);
      this.text3D(str, DW / 2, y, size * pop, c, a, { depth: 18, track: 14, pop: 1.3 });
    }
  }
}
void END; void b1; void T_EVOLVE;
