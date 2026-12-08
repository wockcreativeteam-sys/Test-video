// The LED boundary as a physical object: a thick, glossy, extruded frame around the corridor mouth,
// lit inside the same 3D space and seen by the same locked camera. It is the depth reference that
// makes the illusion work: its inner faces recede in perspective, its bottom bar is a ledge the
// characters stand on (and cast shadows onto), and anything that comes out of the corridor visibly
// covers it. Violet on the left, electric blue on the right (the two currents of the Z).
import * as THREE from 'three';
import { HW, CH } from './stage.js';

export const FRAME = { B: 0.2, ZF: 0.42, ZB: -0.06 }; // bar width, front face z, back z

const vert = /* glsl */ `
  varying vec3 vW; varying vec3 vN;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const frag = /* glsl */ `
  uniform float uLevel, uGlow, uTime, uSweep;
  uniform vec3 uGlowC;
  varying vec3 vW; varying vec3 vN;
  const float HW = ${HW.toFixed(4)}, CH = ${CH.toFixed(4)}, B = ${FRAME.B.toFixed(3)}, ZF = ${FRAME.ZF.toFixed(3)};
  void main() {
    vec3 n = normalize(vN);
    vec3 v = normalize(cameraPosition - vW);
    // colour: violet -> blue across the frame, a touch lighter at the top
    float u = smoothstep(-HW - B, HW + B, vW.x);
    vec3 cA = vec3(0.26, 0.05, 0.95), cB = vec3(0.02, 0.20, 1.00);
    vec3 base = mix(cA, cB, u);
    base = mix(base, vec3(0.4, 0.4, 1.0), 0.06 * smoothstep(0.0, CH, vW.y));
    // face shading: front bright, inner faces deeper, ledge top catches the key light, outside dark
    float front = smoothstep(0.6, 0.95, n.z);
    float up = smoothstep(0.6, 0.95, n.y);
    float inward = smoothstep(0.6, 0.95, -n.x * sign(vW.x)) * step(abs(vW.x), HW + 0.02)
                 + smoothstep(0.6, 0.95, -n.y) * step(vW.y, CH + 0.02) * step(CH * 0.5, vW.y)
                 + smoothstep(0.6, 0.95, n.y) * step(vW.y, 0.02);
    float sh = 0.14 + 0.5 * front + 0.32 * up + 0.08 * clamp(inward, 0.0, 1.0);
    vec3 c = base * sh;
    // distance from the inner (mouth) edge and from the outer edge, on the front face
    float dIn = max(max(abs(vW.x) - HW, vW.y - CH), -vW.y);
    float dOut = max(max(abs(vW.x) - HW - B, vW.y - CH - B), -vW.y - B);
    float lipIn = exp(-pow(dIn / 0.018, 2.0)) * front;
    float lipOut = exp(-pow(dOut / 0.02, 2.0)) * front;
    // edge where the front meets the inner faces: a bright chamfer line
    float chamfer = exp(-pow((vW.z - ZF) / 0.03, 2.0)) * (1.0 - front);
    c += mix(base, vec3(0.8, 0.75, 1.0), 0.5) * (lipIn * 0.7 + lipOut * 0.3 + chamfer * 0.45);
    // glossy highlight sweeping across the front, and a fresnel sheen
    float sw = exp(-pow((vW.x + vW.y * 0.6 - uSweep) * 0.9, 2.0)) * front;
    c += mix(base, vec3(0.85, 0.8, 1.0), 0.6) * sw * 0.45;
    float fr = pow(1.0 - abs(dot(n, v)), 3.0);
    c += base * fr * 0.25;
    c *= uLevel;
    // light from what is in front of it (the Z, the burst, the slam)
    c += uGlowC * uGlow * 0.5 * (0.2 + 0.6 * front + 0.5 * up);
    gl_FragColor = vec4(c, 1.0);
  }`;

export class LEDFrame {
  constructor(scene) {
    const { B, ZF, ZB } = FRAME;
    const sh = new THREE.Shape();
    sh.moveTo(-HW - B, -B);
    sh.lineTo(HW + B, -B);
    sh.lineTo(HW + B, CH + B);
    sh.lineTo(-HW - B, CH + B);
    sh.lineTo(-HW - B, -B);
    const hole = new THREE.Path();
    hole.moveTo(-HW, 0);
    hole.lineTo(-HW, CH);
    hole.lineTo(HW, CH);
    hole.lineTo(HW, 0);
    hole.lineTo(-HW, 0);
    sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: ZF - ZB, bevelEnabled: false, curveSegments: 1 });
    geo.translate(0, 0, ZB);
    this.U = {
      uLevel: { value: 0 }, uGlow: { value: 0 }, uTime: { value: 0 }, uSweep: { value: -20 },
      uGlowC: { value: new THREE.Color(0.45, 0.3, 1.0) },
    };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: vert, fragmentShader: frag });
    this.mesh = new THREE.Mesh(geo, this.mat);
    scene.add(this.mesh);
  }
  // level: ignition / overall brightness; glow: light spilling onto it from objects in front
  apply(level, glow, t, sweep) {
    this.U.uLevel.value = level;
    this.U.uGlow.value = glow;
    this.U.uTime.value = t;
    this.U.uSweep.value = sweep;
  }
}
