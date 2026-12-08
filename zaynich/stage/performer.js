// A performer for the stage previz: a simple mannequin driven by a high-level pose (hand and foot
// targets, crouch, lean, twist, facing) solved with two-bone IK. Built to read as a silhouette
// against the LED, with a thin light trim on the arms so gestures read in the dark passages too.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const D2R = Math.PI / 180;

// dimensions (m)
const PELVIS_H = 0.98, CHEST = 0.48, SHOULDER = 0.19, HEAD = 0.25, HIP = 0.1;
const UPPER = 0.29, FORE = 0.27, THIGH = 0.45, SHIN = 0.45, ANKLE = 0.07;

export const NEUTRAL = {
  yaw: 0, root: [0, 0], crouch: 0, lean: 0, twist: 0, side: 0, head: [0, 0],
  hR: [0.21, -0.56, 0.03], hL: [-0.21, -0.56, 0.03],
  palmR: [-1, 0, 0], palmL: [1, 0, 0], fistR: 0, fistL: 0,
  fR: [0.17, 0], fL: [-0.17, 0], liftR: 0, liftL: 0, jump: 0,
};

function ik(A, T, l1, l2, pole, outMid, outEnd) {
  const d = new THREE.Vector3().subVectors(T, A);
  let len = d.length();
  const n = d.clone().normalize();
  len = Math.min(Math.max(len, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-3);
  const a = (l1 * l1 - l2 * l2 + len * len) / (2 * len);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const p = pole.clone().addScaledVector(n, -n.dot(pole));
  if (p.lengthSq() < 1e-6) p.set(0, -1, 0);
  p.normalize();
  outMid.copy(A).addScaledVector(n, a).addScaledVector(p, h);
  outEnd.copy(A).addScaledVector(n, len);
}

export class Performer {
  constructor(scene, { x, y = 0, z, trim }) {
    this.base = new THREE.Vector3(x, y, z);
    this.group = new THREE.Group();
    scene.add(this.group);
    const cloth = new THREE.MeshStandardMaterial({ color: new THREE.Color('#1b1922'), roughness: 0.75, metalness: 0.05 });
    const skin = new THREE.MeshStandardMaterial({ color: new THREE.Color('#2a2226'), roughness: 0.6 });
    this.trimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(trim).multiplyScalar(2.2), toneMapped: false });
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 14, 1);
    const sph = new THREE.SphereGeometry(1, 18, 12);
    const mk = (geo, mat) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      this.group.add(m);
      return m;
    };
    this.limbs = {};
    const L = (k, r, mat = cloth) => (this.limbs[k] = { m: mk(cyl, mat), r });
    for (const s of ['R', 'L']) {
      L('upper' + s, 0.052);
      L('fore' + s, 0.044);
      L('thigh' + s, 0.075);
      L('shin' + s, 0.058);
      L('trimU' + s, 0.009, this.trimMat);
      L('trimF' + s, 0.009, this.trimMat);
    }
    this.joints = {};
    const J = (k, r, mat = cloth) => {
      const m = mk(sph, mat);
      m.scale.setScalar(r);
      this.joints[k] = m;
    };
    for (const s of ['R', 'L']) {
      J('sh' + s, 0.06);
      J('el' + s, 0.046);
      J('kn' + s, 0.065);
      J('hip' + s, 0.08);
    }
    // torso, pelvis, neck, head
    this.torso = mk(new THREE.CapsuleGeometry(0.15, 0.3, 6, 16), cloth);
    this.torso.scale.set(1.2, 1, 0.72);
    this.pelvis = mk(new THREE.CapsuleGeometry(0.13, 0.08, 6, 14), cloth);
    this.pelvis.scale.set(1.25, 1, 0.8);
    this.neck = mk(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 10), skin);
    this.head = mk(new THREE.SphereGeometry(0.105, 22, 16), skin);
    this.head.scale.set(0.92, 1.12, 1);
    // hands: open palm (box + finger block) or fist (sphere)
    this.hands = {};
    this.feet = {};
    for (const s of ['R', 'L']) {
      const g = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.024, 0.1), skin);
      palm.position.z = 0.05;
      const fing = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.085), skin);
      fing.position.z = 0.135;
      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), skin);
      fist.position.z = 0.045;
      for (const m of [palm, fing, fist]) m.castShadow = true;
      g.add(palm, fing, fist);
      this.group.add(g);
      this.hands[s] = { g, palm, fing, fist };
      const foot = mk(new THREE.BoxGeometry(0.1, 0.07, 0.26), cloth);
      this.feet[s] = foot;
    }
  }

  seg(k, a, b) {
    const { m, r } = this.limbs[k];
    const d = new THREE.Vector3().subVectors(b, a);
    const len = d.length();
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    m.scale.set(r, len, r);
  }

  apply(P) {
    const root = this.base.clone().add(new THREE.Vector3(P.root[0], P.jump || 0, P.root[1]));
    // body frames: canonical facing +z, performer's right = -x
    const qYaw = new THREE.Quaternion().setFromAxisAngle(UP, P.yaw * D2R);
    const qT = qYaw.clone()
      .multiply(new THREE.Quaternion().setFromAxisAngle(UP, -P.twist * D2R))
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), P.lean * D2R))
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -P.side * D2R));
    const B = (q, rx, u, f) => new THREE.Vector3(-rx, u, f).applyQuaternion(q);
    const pelvis = root.clone().add(new THREE.Vector3(0, PELVIS_H - P.crouch * 0.34, 0));
    const chest = pelvis.clone().add(B(qT, 0, CHEST, 0));
    // torso / pelvis meshes
    this.torso.position.copy(pelvis).add(B(qT, 0, CHEST * 0.55, 0));
    this.torso.quaternion.copy(qT);
    const qP = qYaw.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP, -P.twist * 0.3 * D2R));
    this.pelvis.position.copy(pelvis);
    this.pelvis.quaternion.copy(qP).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2));
    // head
    const neckB = chest.clone().add(B(qT, 0, 0.04, 0));
    const qH = qT.clone()
      .multiply(new THREE.Quaternion().setFromAxisAngle(UP, -P.head[1] * D2R))
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), P.head[0] * D2R));
    this.neck.position.copy(neckB).add(B(qT, 0, 0.06, 0));
    this.neck.quaternion.copy(qT);
    this.head.position.copy(neckB).add(B(qH, 0, HEAD - 0.06, 0.015));
    this.head.quaternion.copy(qH);
    // arms
    for (const s of ['R', 'L']) {
      const sg = s === 'R' ? 1 : -1;
      const sh = chest.clone().add(B(qT, sg * SHOULDER, -0.02, 0));
      const h = P['h' + s];
      const T = chest.clone().add(B(qT, h[0], h[1], h[2]));
      const pole = B(qT, sg * 0.45, -0.75, -0.5);
      const el = new THREE.Vector3(), wr = new THREE.Vector3();
      ik(sh, T, UPPER, FORE, pole, el, wr);
      this.joints['sh' + s].position.copy(sh);
      this.joints['el' + s].position.copy(el);
      this.seg('upper' + s, sh, el);
      this.seg('fore' + s, el, wr);
      // trim along the outside of the arm
      const off = B(qT, sg * 0.05, 0.0, 0.0);
      this.seg('trimU' + s, sh.clone().add(off), el.clone().add(off));
      this.seg('trimF' + s, el.clone().add(off), wr.clone().add(off));
      // hand frame: z along the forearm, y = palm normal (projected)
      const fz = new THREE.Vector3().subVectors(wr, el).normalize();
      const pa = P['palm' + s];
      const pn = B(qT, pa[0], pa[1], pa[2]).normalize();
      pn.addScaledVector(fz, -pn.dot(fz));
      if (pn.lengthSq() < 1e-5) pn.set(0, 1, 0);
      pn.normalize();
      const fx = new THREE.Vector3().crossVectors(pn, fz).normalize();
      const H = this.hands[s];
      H.g.position.copy(wr);
      H.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fx, pn.clone().negate(), fz));
      const fist = P['fist' + s];
      H.fist.visible = fist > 0.5;
      H.palm.visible = H.fing.visible = fist <= 0.5;
      H.fing.rotation.x = -fist * 1.6;
    }
    // legs
    for (const s of ['R', 'L']) {
      const sg = s === 'R' ? 1 : -1;
      const hip = pelvis.clone().add(B(qP, sg * HIP, -0.05, 0));
      const f = P['f' + s];
      const lift = P['lift' + s];
      const ankle = root.clone().add(B(qYaw, f[0], ANKLE + lift, f[1] + lift * 0.25));
      const pole = B(qYaw, sg * 0.15, 0.2, 1);
      const kn = new THREE.Vector3(), an = new THREE.Vector3();
      ik(hip, ankle, THIGH, SHIN, pole, kn, an);
      this.joints['hip' + s].position.copy(hip);
      this.joints['kn' + s].position.copy(kn);
      this.seg('thigh' + s, hip, kn);
      this.seg('shin' + s, kn, an);
      const ft = this.feet[s];
      ft.position.copy(an).add(B(qYaw, 0, -0.035, 0.06));
      ft.quaternion.copy(qYaw).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -lift * 1.5));
    }
  }
}
