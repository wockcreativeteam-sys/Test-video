// Trajectories of the two energy streams (shared by the renderer and the director's lighting).
// tau = seconds since launch. Left (white-violet) and right (electric blue) travel separate halves
// of the corridor, curve smoothly towards the axis, orbit a shared centre in opposite directions
// (crossing at top and bottom), tighten, accelerate, and collide.
import * as THREE from 'three';
import { clamp } from './anim.js';

export const BEAM = {
  src: { y: 1.42, z: -50, dx: 0.42 },
  C: new THREE.Vector3(0, 1.5, -9.0), // collision point (where the Z appears)
  r0: 1.35,
  TA: 4.6, // approach
  TO: 2.5, // orbit until collision
};
const curves = {};
function approach(side) {
  if (curves[side]) return curves[side];
  const s = side;
  const C = BEAM.C;
  const pts = [
    [s * BEAM.src.dx, BEAM.src.y, BEAM.src.z],
    [s * 1.25, 1.42, -40],
    [s * 1.85, 1.38, -28],
    [s * 2.0, 1.4, -19],
    [s * 1.75, 1.46, -13.5], // middle of the corridor: begins to curve in
    [s * 1.45, 1.5, -10.6],
    [s * BEAM.r0 + C.x, C.y + 0.02, C.z - 0.15],
  ].map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  curves[side] = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  return curves[side];
}
const tilt = 0.42; // the orbit plane leans back so the circles read in depth
export function beamHead(side, tau, out = new THREE.Vector3()) {
  const C = BEAM.C;
  if (tau <= 0) return out.set(side * BEAM.src.dx, BEAM.src.y, BEAM.src.z);
  if (tau < BEAM.TA) {
    const u = tau / BEAM.TA;
    const e = u * u * (1.6 - 0.6 * u); // gathers speed
    return approach(side).getPointAt(clamp(e));
  }
  const q = clamp((tau - BEAM.TA) / BEAM.TO);
  const phi = Math.PI * 2 * (1.05 * q + 1.25 * q * q); // tighter + faster
  const r = BEAM.r0 * Math.pow(1 - q, 1.25);
  // left starts at angle pi going counter-clockwise, right at 0 going clockwise
  const a = side < 0 ? Math.PI + phi : -phi;
  const x = Math.cos(a) * r, y = Math.sin(a) * r;
  return out.set(C.x + x, C.y + y * Math.cos(tilt), C.z - 0.15 * (1 - q) + y * Math.sin(tilt));
}
export const BEAM_T_COLLIDE = BEAM.TA + BEAM.TO;
