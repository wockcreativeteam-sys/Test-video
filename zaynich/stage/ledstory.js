// The LED for THE STORY (story.js): the anamorphic corridor (a frame of the film) as the world,
// cartoon bugs in the film characters' designs that fight the performers, the thunder, the Z's
// arrival and full-screen swipe, the laser kills through the performers' hands, the dance and the
// hand-over to the film's brand reveal. Design space 2208 x 720 LED px; a pure function of time.
import { clamp, smooth, rng, noise1 } from '../src/anim.js';
import {
  ATTACKS, KILLS, CORNERS, TEXTS, T_ALLCLEAR, T_ARRIVE, T_GIANT, T_THROW, T_THROW2, T_CALL, T_THUNDER,
  T_SCARED, T_Z, T_SWIPE, T_ZSET, T_DANCE, T_PRESENT, T_FILL, FILM_IN, fb,
} from './story.js';

const DW = 2208, DH = 720;
const VP = [DW / 2, 360]; // the corridor's vanishing point
const VIOLET = [190, 150, 255], BLUE = [70, 170, 255], WHITE = [255, 255, 255], RED = [255, 60, 60];
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a)})`;
const mixc = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const env = (t, a, b, fi = 0.4, fo = 0.4) => smooth(a, a + fi, t) * (1 - smooth(b - fo, b, t));
const lerp2 = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
// the film's four characters, as bugs: body colours
const KIND = [
  { body: [70, 200, 70], dark: [20, 90, 30], spikes: true }, // green, spiky
  { body: [255, 214, 70], dark: [170, 120, 20], capsule: true }, // yellow capsule
  { body: [235, 60, 80], dark: [120, 20, 40], rod: true }, // red rod
  { body: [250, 180, 170], dark: [170, 100, 100] }, // pink round
];

// ---- the crowd in the corridor (deterministic)
const CROWD = (() => {
  const R = rng(515), out = [];
  for (let i = 0; i < 26; i++) {
    out.push({
      kind: i % 4, depth: 0.2 + R() * 0.5, lane: (R() - 0.5) * 1.8, ph: R() * 10,
      born: i < 12 ? T_ARRIVE + R() * 2 : fb(25) + (i - 12) * 0.5, corner: i < 12 ? i : -1,
    });
  }
  return out;
})();
// screen position of a point in the corridor: lane -1..1 across, depth 0 (front) .. 1 (far)
function corridor(lane, depth, lift = 0) {
  const k = 1 - depth * 0.82; // perspective scale
  return [VP[0] + lane * 620 * k, VP[1] + (230 - lift) * k, k];
}

export class LEDStory {
  constructor(w = 1472, h = 480) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    this.g = this.canvas.getContext('2d');
    this.k = w / DW;
  }

  draw(S, film, backdrop, hands) {
    const g = this.g;
    g.setTransform(this.k, 0, 0, this.k, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = '#000';
    g.fillRect(0, 0, DW, DH);
    this.hands = hands;
    if (S < 20) this.preshow(S, hands);
    else if (S < FILM_IN + 0.6) this.story(S, backdrop, hands);
    if (S >= FILM_IN - 0.05 && film) {
      g.globalAlpha = smooth(FILM_IN - 0.05, FILM_IN + 0.6, S);
      g.drawImage(film, 0, 0, DW, DH);
      g.globalAlpha = 1;
      this.trails(S, hands, 0.5 * (1 - smooth(FILM_IN, FILM_IN + 3, S)));
    }
    this.texts(S);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ---------------------------------------------------------------- helpers
  glow(x, y, r, c, a) {
    if (a <= 0.003 || r <= 0) return;
    const g = this.g;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(WHITE, a));
    gr.addColorStop(0.2, rgba(c, a * 0.85));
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
  burst(x, y, u, c, n = 14, len = 300, seed = 1) {
    if (u <= 0 || u >= 1) return;
    const g = this.g, R = rng(seed);
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const an = (i / n) * Math.PI * 2 + R() * 0.4, l = len * (0.5 + R() * 0.5);
      const r0 = l * Math.pow(u, 0.6) * 0.3, r1 = l * Math.pow(u, 0.5);
      g.strokeStyle = rgba(mixc(c, WHITE, 0.4), (1 - u) * 0.9);
      g.lineWidth = 3 + 6 * (1 - u);
      g.beginPath();
      g.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0);
      g.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1);
      g.stroke();
    }
    // debris blobs
    for (let i = 0; i < n; i++) {
      const an = R() * Math.PI * 2, sp = len * (0.4 + R() * 0.8);
      const px = x + Math.cos(an) * sp * u, py = y + Math.sin(an) * sp * u + 300 * u * u;
      g.fillStyle = rgba(c, (1 - u) * 0.9);
      g.beginPath();
      g.arc(px, py, 10 * (1 - u) + 3, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
  text3D(str, x, y, size, c, a, { depth = 12, track = 8, pop = 1 } = {}) {
    if (a <= 0.003) return;
    const g = this.g;
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if ('letterSpacing' in g) g.letterSpacing = `${track}px`;
    g.font = `600 ${size}px "Inter Display"`;
    const tw = g.measureText(str).width;
    g.fillStyle = `rgba(0,0,0,${0.5 * a})`;
    g.filter = 'blur(30px)';
    g.fillRect(x - tw / 2 - 30, y - size * 0.6, tw + 60, size * 1.2);
    g.filter = 'none';
    for (let i = depth; i >= 0; i--) {
      const k = (i / depth) * 0.14 * pop;
      const px = x + (VP[0] - x) * k, py = y + (VP[1] - y) * k, s = size * (1 - k);
      g.font = `600 ${s}px "Inter Display"`;
      g.fillStyle = i === 0 ? rgba(mixc(c, WHITE, 0.55), a) : rgba(mixc([20, 6, 60], c, 0.2 + 0.4 * (1 - i / depth)), a);
      g.fillText(str, px, py);
    }
    g.globalCompositeOperation = 'lighter';
    g.shadowColor = rgba(c, a * 0.9);
    g.shadowBlur = size * 0.35;
    g.font = `600 ${size}px "Inter Display"`;
    g.fillStyle = rgba(c, a * 0.3);
    g.fillText(str, x, y);
    g.restore();
  }
  // a cartoon bug. mood: 0 angry, 1 laughing, 2 scared. look: [dx,dy] direction of the eyes
  bug(x, y, r, kind, mood, t, ph, { look = [0, 0], spin = 0, tint = null, alpha = 1, squash = 0 } = {}) {
    if (r < 2 || alpha <= 0.01) return;
    const g = this.g, K = KIND[kind];
    const body = tint ? mixc(K.body, tint[0], tint[1]) : K.body;
    const shake = mood === 2 ? Math.sin(t * 60 + ph) * r * 0.05 : 0;
    g.save();
    g.globalAlpha = alpha;
    g.translate(x + shake, y + (mood === 1 ? -Math.abs(Math.sin(t * 9 + ph)) * r * 0.25 : 0));
    g.rotate(spin + 0.08 * Math.sin(t * 3 + ph));
    g.scale(1 + squash, 1 - squash);
    const w = K.rod ? r * 0.55 : K.capsule ? r * 0.7 : r, h = K.rod ? r * 1.35 : K.capsule ? r * 1.15 : r;
    // spikes (green) / fuzz (yellow)
    if (K.spikes || K.capsule) {
      g.strokeStyle = rgba(K.spikes ? [150, 255, 150] : [255, 240, 160], 0.9);
      g.lineWidth = Math.max(1.5, r * 0.04);
      const n = K.spikes ? 34 : 50;
      for (let i = 0; i < n; i++) {
        const an = (i / n) * Math.PI * 2;
        const ex = Math.cos(an) * w, ey = Math.sin(an) * h;
        const l = (K.spikes ? 0.35 : 0.12) * r * (0.8 + 0.4 * Math.sin(i * 7.3));
        g.beginPath();
        g.moveTo(ex * 0.95, ey * 0.95);
        g.lineTo(ex + Math.cos(an) * l, ey + Math.sin(an) * l);
        g.stroke();
      }
    }
    const gr = g.createRadialGradient(-w * 0.35, -h * 0.4, r * 0.05, 0, 0, Math.max(w, h) * 1.1);
    gr.addColorStop(0, rgba(mixc(body, WHITE, 0.55), 1));
    gr.addColorStop(0.45, rgba(body, 1));
    gr.addColorStop(1, rgba(K.dark, 1));
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    g.fill();
    // rim light from the corridor
    g.strokeStyle = rgba(VIOLET, 0.5);
    g.lineWidth = r * 0.05;
    g.beginPath();
    g.ellipse(0, 0, w * 0.98, h * 0.98, 0, Math.PI * 1.1, Math.PI * 1.9);
    g.stroke();
    // face
    const ey = -h * 0.18, ex = w * 0.32, er = r * (mood === 2 ? 0.27 : 0.21);
    for (const s of [-1, 1]) {
      g.fillStyle = '#fff';
      g.beginPath();
      g.ellipse(s * ex, ey, er, er * 1.15, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#120a14';
      g.beginPath();
      g.arc(s * ex + look[0] * er * 0.45, ey + look[1] * er * 0.45, er * (mood === 2 ? 0.32 : 0.5), 0, Math.PI * 2);
      g.fill();
      // brows: angry (down to the middle) / scared (up)
      g.strokeStyle = rgba(K.dark, 1);
      g.lineWidth = r * 0.08;
      g.lineCap = 'round';
      g.beginPath();
      const by = ey - er * 1.35;
      if (mood === 2) {
        g.moveTo(s * (ex - er), by + er * 0.1);
        g.lineTo(s * (ex + er * 0.8), by - er * 0.5);
      } else {
        g.moveTo(s * (ex + er), by - er * 0.3);
        g.lineTo(s * (ex - er * 0.9), by + er * 0.35);
      }
      g.stroke();
    }
    // mouth
    g.fillStyle = '#2a0610';
    g.beginPath();
    const my = h * 0.32;
    if (mood === 1) {
      g.ellipse(0, my, w * 0.38, r * 0.2 * (0.6 + 0.4 * Math.abs(Math.sin(t * 18 + ph))), 0, 0, Math.PI);
      g.fill();
    } else if (mood === 2) {
      g.ellipse(0, my, r * 0.11, r * 0.16, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      g.moveTo(-w * 0.35, my);
      for (let i = 0; i <= 6; i++) g.lineTo(-w * 0.35 + (i / 6) * w * 0.7, my + (i % 2 ? -r * 0.08 : r * 0.06));
      g.lineTo(w * 0.35, my + r * 0.1);
      g.lineTo(-w * 0.35, my + r * 0.1);
      g.fill();
    }
    g.restore();
  }
  // the Z: an extruded, glassy violet-to-blue letter. s = height (px); rot = turn about the vertical axis
  zed(x, y, s, rot = 0, a = 1, glow = 1) {
    if (a <= 0.01 || s < 2) return;
    const g = this.g;
    const P = [[-0.4, -0.5], [0.4, -0.5], [0.4, -0.3], [-0.1, 0.3], [0.4, 0.3], [0.4, 0.5], [-0.4, 0.5], [-0.4, 0.3], [0.1, -0.3], [-0.4, -0.3]];
    const cx = Math.cos(rot);
    const path = (ox, oy, sc) => {
      g.beginPath();
      P.forEach(([px, py], i) => {
        const X = ox + px * s * sc * cx, Y = oy + py * s * sc;
        if (i) g.lineTo(X, Y);
        else g.moveTo(X, Y);
      });
      g.closePath();
    };
    g.save();
    g.globalAlpha = a;
    // glow behind
    g.globalCompositeOperation = 'lighter';
    this.glow(x, y, s * 0.9, mixc(VIOLET, BLUE, 0.5), 0.45 * glow);
    g.globalCompositeOperation = 'source-over';
    // extrusion towards the vanishing point
    const depth = 14;
    for (let i = depth; i >= 1; i--) {
      const k = (i / depth) * 0.1;
      path(x + (VP[0] - x) * k, y + (VP[1] - y) * k, 1 - k);
      g.fillStyle = rgba(mixc([30, 10, 80], [80, 60, 200], 1 - i / depth), 1);
      g.fill();
    }
    path(x, y, 1);
    const gr = g.createLinearGradient(x - s * 0.4, y - s * 0.5, x + s * 0.4, y + s * 0.5);
    gr.addColorStop(0, rgba([215, 190, 255], 1));
    gr.addColorStop(0.5, rgba([150, 130, 255], 1));
    gr.addColorStop(1, rgba([70, 170, 255], 1));
    g.fillStyle = gr;
    g.fill();
    // glassy bands
    g.save();
    g.clip();
    g.globalCompositeOperation = 'lighter';
    for (let i = -3; i <= 3; i++) {
      const bx = x + i * s * 0.22 + ((Date.now ? 0 : 0));
      const bg = g.createLinearGradient(bx - s * 0.06, 0, bx + s * 0.06, 0);
      bg.addColorStop(0, 'rgba(255,255,255,0)');
      bg.addColorStop(0.5, `rgba(255,255,255,${0.35 * glow})`);
      bg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = bg;
      g.fillRect(bx - s * 0.06, y - s * 0.6, s * 0.12, s * 1.2);
    }
    g.restore();
    g.strokeStyle = rgba([230, 240, 255], 0.9);
    g.lineWidth = Math.max(2, s * 0.012);
    g.shadowColor = rgba(BLUE, 1);
    g.shadowBlur = s * 0.08 * glow;
    path(x, y, 1);
    g.stroke();
    g.restore();
  }
  trails(S, hands, a, len = 0.5) {
    if (a <= 0.01) return;
    const g = this.g;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (const [who, c] of [['A', VIOLET], ['B', BLUE]]) {
      for (const h of ['R', 'L']) {
        const n = Math.round(len * 24);
        let prev = null;
        for (let i = 0; i <= n; i++) {
          const p = hands(Math.round((S - (i / n) * len) * 48) / 48)[who][h];
          if (prev) {
            const u = 1 - i / n;
            g.strokeStyle = rgba(mixc(c, WHITE, u * 0.5), a * u);
            g.lineWidth = 16 * (0.25 + 0.75 * u);
            g.beginPath();
            g.moveTo(prev[0], prev[1]);
            g.lineTo(p[0], p[1]);
            g.stroke();
          }
          prev = p;
        }
      }
    }
    g.restore();
  }

  // ---------------------------------------------------------------- pre-show (as before, compact)
  preshow(S, hands) {
    const g = this.g;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const yH = DH * 0.55;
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
    }
    const tr = env(S, 12.4, 20.4, 0.4, 0.6);
    if (tr > 0) this.trails(S, hands, tr, 1.1);
    const zz = env(S, 17.0, 18.4, 0.15, 0.25);
    if (zz > 0) {
      const pa = hands(S).A.L, pb = hands(S).B.R, R = rng(Math.floor(S * 12));
      g.strokeStyle = rgba(mixc(VIOLET, WHITE, 0.4), zz);
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(pa[0], pa[1]);
      for (let i = 1; i < 14; i++) {
        const u = i / 14;
        g.lineTo(pa[0] + (pb[0] - pa[0]) * u, pa[1] + (pb[1] - pa[1]) * u + (R() - 0.5) * 90);
      }
      g.lineTo(pb[0], pb[1]);
      g.stroke();
    }
    const gat = env(S, 18.3, 19.7, 0.9, 0.1);
    if (gat > 0) this.glow(DW / 2, DH / 2, 60 + 200 * gat, VIOLET, gat);
    const d = S - 19.6;
    if (d > 0) {
      this.burst(DW / 2, DH / 2, d / 1.2, VIOLET, 30, 1400, 3);
      g.fillStyle = rgba(mixc(VIOLET, WHITE, 0.6), Math.max(0, 0.7 - d * 2));
      g.fillRect(0, 0, DW, DH);
    }
    g.restore();
  }

  // ---------------------------------------------------------------- the story
  story(S, backdrop, hands) {
    const g = this.g;
    // the world: the corridor opens (from the V's flash), darkens for the call, dims under the Z
    const lit = smooth(19.7, 20.6, S) * (1 - 0.55 * smooth(T_CALL, T_CALL + 4, S) * (1 - smooth(T_THUNDER, T_THUNDER + 0.3, S))) * (1 - 0.45 * smooth(T_SWIPE, T_SWIPE + 1, S));
    if (backdrop) {
      g.globalAlpha = lit;
      g.drawImage(backdrop, 0, 0, DW, DH);
      g.globalAlpha = 1;
    }
    // losing: a red tint; the call: a storm
    const red = smooth(fb(36), fb(48), S) * (1 - smooth(T_CALL, T_CALL + 3, S));
    if (red > 0) {
      g.fillStyle = rgba([170, 10, 30], red * 0.35);
      g.fillRect(0, 0, DW, DH);
    }
    const storm = env(S, T_CALL, T_THUNDER + 1.5, 2.5, 1.2);
    if (storm > 0) this.storm(S, storm);
    // the Z's light floods the corridor after the swipe
    const zl = smooth(T_SWIPE, T_SWIPE + 1.2, S);
    if (zl > 0) {
      const gr = g.createRadialGradient(DW / 2, DH / 2, 50, DW / 2, DH / 2, DW * 0.6);
      gr.addColorStop(0, rgba([90, 70, 220], zl * 0.45));
      gr.addColorStop(1, rgba([20, 10, 60], zl * 0.25));
      g.fillStyle = gr;
      g.fillRect(0, 0, DW, DH);
    }
    this.crowd(S);
    this.giant(S);
    this.attacks(S, hands);
    this.thunder(S, hands);
    this.theZ(S, hands);
    this.kills(S, hands);
    // their hands carry the power after the thunder
    const pw = smooth(T_THUNDER, T_THUNDER + 0.2, S) * (1 - smooth(FILM_IN, FILM_IN + 2, S));
    if (pw > 0) this.trails(S, hands, pw * 0.85, 0.45);
    // during the fight their hands glow faintly too
    const fg = env(S, 20.4, fb(48), 0.6, 0.6) * 0.5;
    if (fg > 0) this.trails(S, hands, fg, 0.3);
  }

  storm(S, a) {
    const g = this.g, R = rng(808);
    g.save();
    // clouds rolling across the top
    for (let i = 0; i < 40; i++) {
      const x = ((R() * DW * 1.4 + (S - T_CALL) * (20 + R() * 40)) % (DW * 1.4)) - DW * 0.2;
      const y = R() * 260, r = 120 + R() * 220;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, rgba([30, 22, 50], a * 0.85));
      gr.addColorStop(1, rgba([10, 6, 20], 0));
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    // light inside the clouds, flickering, building
    g.globalCompositeOperation = 'lighter';
    for (const [t, x] of [[66.2, 500], [68.4, 1600], [70.0, 900], [71.5, 1400], [72.6, 700], [73.3, 1200]]) {
      const d = S - t;
      if (d > 0 && d < 0.45) this.glow(x, 120, 520, [200, 190, 255], (1 - d / 0.45) * 0.7 * (0.5 + 0.5 * Math.sin(d * 70)));
    }
    const build = smooth(70, T_THUNDER, S) * (1 - smooth(T_THUNDER, T_THUNDER + 0.2, S));
    this.glow(DW / 2, 40, 900, [210, 200, 255], build * 0.6);
    g.restore();
  }

  crowd(S) {
    const swipeU = smooth(T_SWIPE + 0.1, T_SWIPE + 1.6, S); // run to the corners
    for (const b of CROWD) {
      if (S < b.born) continue;
      // marching out of the depth on arrival
      let depth = b.depth + (1 - smooth(b.born, b.born + 3, S)) * 0.6;
      let lane = b.lane;
      // closing in as they win, laughing at the fall
      const close = smooth(fb(40), fb(50), S) * (1 - smooth(T_THUNDER, T_SCARED + 2, S));
      depth -= close * 0.25;
      // scared: back away into the depth after the thunder
      const back = smooth(T_THUNDER + 0.3, T_SCARED + 3, S);
      depth += back * 0.25;
      depth = clamp(depth, 0.05, 1.05);
      let [x, y, k] = corridor(lane + 0.1 * noise1(S * 0.5 + b.ph, 2), depth, 40 * Math.abs(Math.sin(S * 4 + b.ph)));
      let r = 105 * k;
      let mood = 0;
      if (S > fb(36) && S < T_CALL) mood = 1; // laughing at them
      if (S >= T_THUNDER) mood = 2;
      let look = [0, 0.3];
      if (S > T_CALL && S < T_THUNDER + 0.5) look = [0, -1]; // looking up at the sky
      let alpha = smooth(b.born, b.born + 0.6, S);
      // the swipe: corner bugs shrink and scuttle into their corner; the rest are wiped out
      if (S > T_SWIPE) {
        if (b.corner >= 0) {
          const c = CORNERS[b.corner];
          const u = easeOut(swipeU);
          [x, y] = lerp2([x, y], c, u);
          r = r * (1 - u) + 48 * u;
          // killed by the laser
          const kill = KILLS.find((q) => q[2] === b.corner);
          const kt = Math.min(kill ? kill[0] : 1e9, T_ALLCLEAR);
          if (S > kt) alpha = 0;
        } else {
          const u = smooth(T_SWIPE, T_SWIPE + 0.9, S);
          const sweepX = this.swipeX(S);
          if (sweepX > x) alpha *= 0;
          r *= 1 - u * 0.3;
        }
      }
      this.bug(x, y, r, b.kind, mood, S, b.ph, { look, alpha });
    }
  }

  swipeX(S) {
    // the blade crosses the screen left to right
    const u = clamp((S - (T_SWIPE + 0.15)) / 0.8);
    return -200 + u * (DW + 400);
  }

  giant(S) {
    const t0 = T_GIANT - 1.2;
    if (S < t0 || S > T_SCARED + 4) return;
    const rise = easeOut((S - t0) / 1.4);
    const push = smooth(T_GIANT + 1.2, T_THROW, S);
    const flee = smooth(T_THUNDER + 0.3, T_SCARED + 3.5, S);
    const x = DW / 2, y = DH * 0.58 + (1 - rise) * 500 - push * 20 + flee * -150;
    const r = (200 + push * 80 + smooth(T_THROW2 - 1, T_THROW2, S) * 30) * (1 - flee * 0.8);
    let mood = S > T_THROW - 0.2 ? 1 : 0;
    if (S > T_THUNDER) mood = 2;
    const look = S > T_CALL && S < T_THUNDER ? [0, -1] : [0, 0.4];
    const roar = Math.max(0, 1 - Math.abs(S - T_THROW) / 0.4) + Math.max(0, 1 - Math.abs(S - T_THROW2) / 0.4);
    this.bug(x, y, r, 0, mood, S, 1.3, { look, squash: roar * 0.08, alpha: 1 - smooth(T_SCARED + 3, T_SCARED + 4, S) });
    for (const t of [T_THROW, T_THROW2]) {
      const d = S - t;
      if (d > 0 && d < 1) {
        this.ring(x, y, r + d * 900, 18 * (1 - d), [120, 255, 120], 1 - d);
        this.g.fillStyle = rgba(RED, 0.35 * (1 - d / 0.4));
        if (d < 0.4) this.g.fillRect(0, 0, DW, DH);
      }
    }
  }

  attacks(S, hands) {
    for (const [i, a] of ATTACKS.entries()) {
      const fly = a.wave === 2 ? 0.9 : 1.1;
      const t0 = a.t - fly;
      if (S < t0 || S > a.t + 1.4) continue;
      const hand = a.hand === 'F' ? 'C' : a.who === 'B' ? (a.hand === 'R' ? 'L' : 'R') : a.hand;
      const H = hands(a.t)[a.who];
      let hit = hand === 'C' ? [H.C[0], H.C[1] + 150] : H[hand];
      if (a.move === 'block') hit = [(H.R[0] + H.L[0]) / 2, (H.R[1] + H.L[1]) / 2 - 20];
      if (a.move === 'slam') hit = [H.C[0], H.C[1] + 200];
      const start = corridor((a.who === 'A' ? -0.4 : 0.4) + ((i * 0.37) % 0.4) - 0.2, 0.9, 120);
      const r0 = a.big ? 150 : a.wave === 2 ? 110 : 95;
      const kind = a.kind;
      if (S <= a.t) {
        const u = clamp((S - t0) / fly);
        const e = u * u; // accelerating at the performer
        const p = lerp2(start, hit, e);
        p[1] -= Math.sin(u * Math.PI) * 120;
        this.bug(p[0], p[1], r0 * (0.25 + 0.75 * e), kind, 0, S, i, { look: [Math.sign(hit[0] - start[0]) * 0.5, 0.5], spin: Math.sin(u * 6) * 0.3 });
      } else {
        const d = S - a.t;
        if (!a.lose) {
          // knocked away, spinning, into the depth
          const dir = a.who === 'A' ? 1 : -1;
          const p = [hit[0] + dir * d * 900, hit[1] - d * 700 + d * d * 500];
          const sc = Math.max(0, 1 - d * 0.9);
          this.bug(p[0], p[1], r0 * sc, kind, 2, S, i, { spin: d * 14 * dir, squash: Math.max(0, 0.3 - d) });
          this.burst(hit[0], hit[1], d / 0.7, a.who === 'A' ? VIOLET : BLUE, 12, 260, i);
          this.ring(hit[0], hit[1], 20 + d * 400, 8 * (1 - d), WHITE, 1 - d / 0.7);
        } else {
          // it wins: it slams through, flashes red, bounces back and laughs
          const p = [hit[0] + Math.sin(d * 20) * 10 * (1 - d), hit[1] - Math.abs(Math.sin(d * 8)) * 60 * (1 - d)];
          const a2 = 1 - smooth(0.9, 1.4, d);
          this.bug(p[0], p[1], r0 * (1 + 0.15 * Math.exp(-d * 6)), kind, 1, S, i, { alpha: a2, tint: [RED, Math.exp(-d * 4) * 0.6] });
          if (d < 0.35) {
            this.g.fillStyle = rgba(RED, 0.22 * (1 - d / 0.35));
            this.g.fillRect(0, 0, DW, DH);
            this.ring(hit[0], hit[1], 30 + d * 500, 12, RED, 1 - d / 0.35);
          }
        }
      }
    }
  }

  thunder(S, hands) {
    const d = S - T_THUNDER;
    if (d < -0.05 || d > 1.6) return;
    const g = this.g;
    // white-out, then shock rings from both of them
    g.fillStyle = rgba([235, 230, 255], Math.max(0, 0.5 - d * 1.4));
    g.fillRect(0, 0, DW, DH);
    // the bolts: from the top of the wall into each raised hand, flickering
    const on = d < 0.55 ? (Math.sin(d * 55) > -0.3 ? 1 : 0.25) * (1 - d / 0.55) : 0;
    if (on > 0) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      const H = hands(T_THUNDER + 0.02);
      for (const [p, seed] of [[H.A.R, 1], [H.A.L, 2], [H.B.R, 3], [H.B.L, 4]]) {
        const R = rng(seed * 100 + Math.floor(d * 20));
        const top = [p[0] + (R() - 0.5) * 400, -20];
        for (const [w, c, al] of [[30, VIOLET, 0.35], [12, [210, 200, 255], 0.8], [4, WHITE, 1]]) {
          const R2 = rng(seed * 100 + Math.floor(d * 20));
          g.strokeStyle = rgba(c, al * on);
          g.lineWidth = w;
          g.lineJoin = 'round';
          g.beginPath();
          g.moveTo(top[0], top[1]);
          const n = 12;
          for (let i = 1; i < n; i++) {
            const u = i / n;
            g.lineTo(top[0] + (p[0] - top[0]) * u + (R2() - 0.5) * 120 * Math.sin(u * Math.PI), top[1] + (p[1] - top[1]) * u);
          }
          g.lineTo(p[0], p[1]);
          g.stroke();
        }
        this.glow(p[0], p[1], 220, [210, 200, 255], on);
      }
      g.restore();
    }
    const H = hands(T_THUNDER);
    for (const C of [H.A.C, H.B.C]) {
      this.ring(C[0], C[1], d * 1400, 16 * (1 - d / 1.6), WHITE, 1 - d / 1.6);
      this.ring(C[0], C[1], d * 1000, 8, VIOLET, 1 - d / 1.6);
    }
  }

  theZ(S, hands) {
    if (S < T_Z) return;
    const g = this.g;
    // the charge out of the corridor: small at the vanishing point, growing, turning
    let x = DW / 2, y = VP[1], s, rot = 0, glow = 1;
    if (S < T_SWIPE) {
      const u = (S - T_Z) / (T_SWIPE - T_Z);
      s = 30 + 470 * Math.pow(u, 2.2);
      rot = (1 - u) * Math.PI * 4;
      y = VP[1] - 10 * u;
    } else if (S < T_ZSET) {
      // THE SWIPE: the Z flies across the whole wall as a blade of light
      const sx = this.swipeX(S);
      const u = smooth(T_SWIPE + 0.95, T_ZSET, S);
      x = sx * (1 - u) + (DW / 2) * u;
      s = 500 + 120 * (1 - Math.abs(clamp((S - T_SWIPE) / 1.0) - 0.5) * 2);
      rot = (1 - u) * 0.6;
      // the blade
      if (S < T_SWIPE + 1.1) {
        const bx = sx;
        const gr = g.createLinearGradient(bx - 700, 0, bx + 60, 0);
        gr.addColorStop(0, 'rgba(120,100,255,0)');
        gr.addColorStop(0.8, 'rgba(160,150,255,0.55)');
        gr.addColorStop(1, 'rgba(255,255,255,0.95)');
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = gr;
        g.fillRect(bx - 700, 0, 760, DH);
        g.restore();
      }
    } else if (S < T_PRESENT + 3) {
      // in command: centre, breathing on the beat
      const beat = S > 90 ? ((S - 90) * 2) % 1 : 0;
      s = 560 * (1 + 0.025 * Math.exp(-beat * 6) * smooth(T_DANCE - 0.5, T_DANCE, S));
      glow = 1 + 0.4 * Math.exp(-beat * 5);
    } else {
      // centre stage: it grows to fill the wall (matching the film's frame), then the film takes over
      const u = smooth(T_PRESENT + 3, FILM_IN, S);
      s = 560 + u * 420;
      y = VP[1] + 30 * u;
    }
    // rays behind it while they dance
    const rays = env(S, T_DANCE - 0.3, T_PRESENT + 1, 0.6, 1.0);
    if (rays > 0) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 24; i++) {
        const an = (i / 24) * Math.PI * 2 + S * 0.25;
        const gr = g.createLinearGradient(x, y, x + Math.cos(an) * 1300, y + Math.sin(an) * 1300);
        gr.addColorStop(0, rgba(i % 2 ? VIOLET : BLUE, 0.35 * rays));
        gr.addColorStop(1, rgba(BLUE, 0));
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(an - 0.05) * 1300, y + Math.sin(an - 0.05) * 1300);
        g.lineTo(x + Math.cos(an + 0.05) * 1300, y + Math.sin(an + 0.05) * 1300);
        g.fill();
      }
      g.restore();
    }
    this.zed(x, y, s, rot, 1, glow);
    // the arrival flash
    const d = S - T_SWIPE;
    if (d > 0 && d < 0.3) {
      g.fillStyle = rgba(WHITE, 0.6 * (1 - d / 0.3));
      g.fillRect(0, 0, DW, DH);
    }
    this.zPos = [x, y, s];
  }

  kills(S, hands) {
    if (S < KILLS[0][0] - 0.1 || S > T_ALLCLEAR + 2) return;
    const g = this.g;
    const core = [DW / 2, VP[1] - 20];
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const [t, who, slot] of KILLS) {
      const d = S - t;
      if (d < 0 || d > 1.2) continue;
      const c = who === 'A' ? VIOLET : BLUE;
      const H = hands(t)[who][who === 'A' ? 'R' : 'L'];
      const target = CORNERS[slot];
      const beam = d < 0.38 ? 1 - d / 0.38 : 0;
      if (beam > 0) {
        for (const [w, cc, al] of [[34, c, 0.3], [14, mixc(c, WHITE, 0.4), 0.8], [5, WHITE, 1]]) {
          g.strokeStyle = rgba(cc, al * beam);
          g.lineWidth = w * (0.6 + 0.4 * beam);
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(core[0], core[1]);
          g.lineTo(H[0], H[1]);
          g.lineTo(target[0], target[1]);
          g.stroke();
        }
        this.glow(H[0], H[1], 130, c, beam);
        this.glow(core[0], core[1], 220, c, beam);
      }
      // the bug goes
      this.burst(target[0], target[1], d / 1.0, KIND[CROWD[slot].kind].body, 18, 380, slot + 7);
      this.ring(target[0], target[1], 20 + d * 500, 10 * (1 - d), WHITE, 1 - d);
    }
    // ALL CLEAR: the Z fires everywhere at once
    const d = S - T_ALLCLEAR;
    if (d > 0 && d < 1.6) {
      for (let i = 0; i < 16; i++) {
        const an = (i / 16) * Math.PI * 2;
        g.strokeStyle = rgba(i % 2 ? VIOLET : BLUE, (1 - d / 0.6));
        g.lineWidth = 12;
        g.beginPath();
        g.moveTo(core[0], core[1]);
        g.lineTo(core[0] + Math.cos(an) * 1600, core[1] + Math.sin(an) * 1600);
        g.stroke();
      }
      this.ring(core[0], core[1], d * 1800, 20 * (1 - d / 1.6), WHITE, 1 - d / 1.6);
      g.fillStyle = rgba(WHITE, Math.max(0, 0.6 - d * 1.5));
      g.fillRect(0, 0, DW, DH);
    }
    g.restore();
  }

  texts(S) {
    for (const [t0, t1, str, size, col] of TEXTS) {
      const a = env(S, t0, t1, 0.35, 0.45);
      if (a <= 0) continue;
      const c = [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)];
      this.text3D(str, DW / 2, 150, size * 2.1, c, a, { pop: 1 + 0.3 * (1 - smooth(t0, t0 + 0.4, S)) });
    }
  }
}
