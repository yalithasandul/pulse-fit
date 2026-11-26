import { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useAccMats, OnHead, HeadAcc, FaceAcc, NeckAcc, BackAcc, WaistAcc, WristAcc } from './Accessories';
import { animations, samplePose, CONTACTS } from '../../data/poses';
import { headGeometry, hairGeometry, ponytailGeometry, curtainGeometry, torsoGeometry, headPoint, FACES, hairExtra, mannequinGeometry, helmetStripes } from './anatomy';
import { stylHead, hairGeometry as styHair, hairExtras, facePoint, headXYZ, HEADS } from './stylized';
import { helmetNeon } from '../../data/cosmetics';
import { accessories } from '../../data/cosmetics';

/* ================= Geometry helpers =================
   Every body part is a smooth lathe (a profile spun round an axis) with rounded caps,
   so limbs taper and bulge like real muscles instead of being sticks or tubes. */

const SEG = 20;

/* Limb hanging down from y=0 to y=-len. r1 top radius, r2 bottom radius, bulge = muscle belly. */
function limb(len, r1, r2, bulge = 0, peak = 0.4) {
  const pts = [];
  for (let i = 0; i <= 4; i++) { // bottom cap
    const a = -Math.PI / 2 + (i / 4) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.max(r2 * Math.cos(a), 0.0001), -len + r2 * Math.sin(a)));
  }
  for (let i = 1; i < 9; i++) { // body
    const t = 1 - i / 9; // 1 = top
    const u = 1 - t; // 0 at top, 1 at bottom
    const r = r2 + (r1 - r2) * t + bulge * Math.sin(Math.PI * Math.min(u / (2 * peak), 0.5 + (u - peak) / (2 * (1 - peak))));
    pts.push(new THREE.Vector2(r, -len * (1 - t)));
  }
  for (let i = 0; i <= 4; i++) { // top cap
    const a = (i / 4) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.max(r1 * Math.cos(a), 0.0001), r1 * Math.sin(a)));
  }
  return new THREE.LatheGeometry(pts, SEG);
}

/* Profile from a list of [y, radius] pairs, closed at both ends. */
function profile(list) {
  const pts = [new THREE.Vector2(0.0001, list[0][0])];
  // smooth with Catmull-Rom so the silhouette has no corners
  const curve = new THREE.SplineCurve(list.map(([y, r]) => new THREE.Vector2(r, y)));
  curve.getPoints(40).forEach((p) => pts.push(new THREE.Vector2(Math.max(p.x, 0.0001), p.y)));
  pts.push(new THREE.Vector2(0.0001, list[list.length - 1][0]));
  return new THREE.LatheGeometry(pts, SEG + 8);
}

const BODY = {
  male: {
    scale: 1, shoulderX: 0.185, hipX: 0.09, torsoScale: [1.1, 1, 0.66],
    pelvis: [[-0.13, 0.02], [-0.11, 0.11], [-0.05, 0.15], [0.03, 0.148], [0.1, 0.138]],
    chest: [[-0.02, 0.137], [0.08, 0.13], [0.2, 0.145], [0.3, 0.163], [0.38, 0.165], [0.44, 0.15], [0.48, 0.1], [0.5, 0.05]],
    arm: [0.29, 0.054, 0.042, 0.01], fore: [0.25, 0.045, 0.031, 0.009], thigh: [0.44, 0.088, 0.056, 0.01], shin: [0.42, 0.056, 0.035, 0.014],
    sleeve: true, hair: 'short', bust: false,
  },
  female: {
    scale: 0.96, shoulderX: 0.165, hipX: 0.095, torsoScale: [1.02, 1, 0.64],
    pelvis: [[-0.13, 0.02], [-0.11, 0.12], [-0.05, 0.165], [0.03, 0.158], [0.1, 0.128]],
    chest: [[-0.02, 0.127], [0.08, 0.118], [0.18, 0.125], [0.28, 0.145], [0.36, 0.148], [0.43, 0.135], [0.47, 0.09], [0.49, 0.045]],
    arm: [0.28, 0.047, 0.037, 0.006], fore: [0.24, 0.039, 0.028, 0.006], thigh: [0.44, 0.092, 0.054, 0.008], shin: [0.41, 0.053, 0.033, 0.012],
    sleeve: false, bust: true,
  },
};

const geoCache = new Map();
const g = (k, make) => { if (!geoCache.has(k)) geoCache.set(k, make()); return geoCache.get(k); };
const sphere = g('sphere', () => new THREE.SphereGeometry(1, 20, 14));
const ponyGeo = g('pony', ponytailGeometry);
const shoeGeo = g('shoe', () => new THREE.CapsuleGeometry(0.046, 0.16, 4, 12));
const soleGeo = g('sole', () => new THREE.CapsuleGeometry(0.05, 0.17, 2, 12));
const curtainGeo = g('curtain', curtainGeometry);
// wrap-around visor: a band across the front of the helmet
const visorGeo = g('visor', () => new THREE.SphereGeometry(1, 64, 24, Math.PI / 2 - 1.25, 2.5, 1.05, 0.85));
// racing stripe over the top, front to back
const stripeGeo = g('stripe', () => new THREE.SphereGeometry(1, 6, 40, Math.PI / 2 - 0.13, 0.26, 0, 1.05));
const facetBall = g('facetBall', () => new THREE.SphereGeometry(1, 8, 6));
const lidGeo = g('lid', () => new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2));
const fingerGeo = g('finger', () => new THREE.CapsuleGeometry(1, 1, 2, 6));
const ringGeo = g('ring', () => new THREE.TorusGeometry(1, 0.05, 6, 40));
const thinRing = g('thinRing', () => new THREE.TorusGeometry(1, 0.12, 10, 32));
const bandGeo = g('band', () => new THREE.CylinderGeometry(1, 1, 1, 24, 1, true));
const boxGeo = g('box', () => new THREE.BoxGeometry(1, 1, 1));
const domeGeo = g('dome', () => new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2));
const discGeo = g('disc', () => new THREE.CylinderGeometry(1, 1, 1, 40));
const arcGeo = g('arc', () => new THREE.TorusGeometry(1, 0.11, 12, 40, Math.PI));
const neckGeo = { male: limb(0.12, 0.056, 0.078, 0.0), female: limb(0.12, 0.048, 0.066, 0.0) };

function useMats(skin, outfit, hairColor) {
  return useMemo(() => ({
    skin: new THREE.MeshStandardMaterial({ color: skin, roughness: 0.58, metalness: 0 }),
    face: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 }),
    iris: new THREE.MeshStandardMaterial({ color: '#3b2a1e', roughness: 0.25 }),
    shirt: new THREE.MeshStandardMaterial({ color: outfit, roughness: 0.75 }),
    shorts: new THREE.MeshStandardMaterial({ color: '#1c222c', roughness: 0.8 }),
    shoe: new THREE.MeshStandardMaterial({ color: '#f1f3f6', roughness: 0.5 }),
    sole: new THREE.MeshStandardMaterial({ color: outfit, roughness: 0.6 }),
    hair: new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.7, metalness: 0.05 }),
    gold: new THREE.MeshStandardMaterial({ color: '#d4a640', roughness: 0.25, metalness: 0.9 }),
    lens: new THREE.MeshStandardMaterial({ color: '#0b0e14', roughness: 0.05, metalness: 0.6 }),
    frame: new THREE.MeshStandardMaterial({ color: '#15181e', roughness: 0.35 }),
    gear: new THREE.MeshStandardMaterial({ color: outfit, roughness: 0.55 }),
    highlight: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    dark: new THREE.MeshStandardMaterial({ color: '#0d0907', roughness: 0.2 }),
    white: new THREE.MeshStandardMaterial({ color: '#f4f1ec', roughness: 0.25 }),
    prop: new THREE.MeshStandardMaterial({ color: '#5b6573', roughness: 0.7 }),
    wall: new THREE.MeshStandardMaterial({ color: '#8b95a3', roughness: 0.9, transparent: true, opacity: 0.55 }),
  }), [skin, outfit, hairColor]);
}

/* ================= The trainer ================= */
const d2r = THREE.MathUtils.degToRad;
const box = new THREE.Box3();
const gbox = new THREE.Box3();
const center = new THREE.Vector3();
const size = new THREE.Vector3();
const dir = new THREE.Vector3();
const va = new THREE.Vector3();
const vb = new THREE.Vector3();
const vc = new THREE.Vector3();

const MOODS = {
  effort: { smile: 0, effort: 0.85, lid: -0.12 },
  happy: { smile: 0.9, effort: 0, lid: -0.2 },
  calm: { smile: 0.3, effort: 0, lid: -0.32 },
};
const accSlot = (look, slot) => accessories.find((a) => a.id === look.acc?.[slot])?.id || null;

function Human({ look, mood = 'calm', exercise = 'idle', paused = false, controls, freeze, closeup, userZoom, partner }) {
  const { camera, size: view } = useThree();
  const gender = look.gender === 'male' ? 'male' : 'female';
  const { skin, outfit } = look;
  const face = look.face === 'anime' ? 'anime' : 'real';
  const style = look.hair?.[gender] || (gender === 'male' ? 'short' : 'pony');
  const F = FACES[face];
  const b = BODY[gender];
  const m = useMats(skin, outfit, look.hairColor || '#2b1d14');
  const acc = Object.fromEntries(['head', 'face', 'neck', 'back', 'waist', 'wrist'].map((k) => [k, accSlot(look, k)]));
  const am = useAccMats(look);
  const extra = hairExtra(style);
  const fr = gender === 'male' ? 1.1 : 1; // finger thickness
  const geos = useMemo(() => ({
    pelvis: torsoGeometry(b.pelvis, { sx: b.torsoScale[0], sz: b.torsoScale[2], glutes: b.bust ? -0.035 : -0.025 }),
    chest: torsoGeometry(b.chest, { sx: b.torsoScale[0], sz: b.torsoScale[2], bust: b.bust, pecs: !b.bust }),
    eyes: [-1, 1].map((x) => ({
      ball: headPoint(gender, x * F.eyeX, F.eyeY, 0.92, -0.07, face),
      iris: headPoint(gender, x * F.eyeX, F.eyeY, 0.92, 0.075 + (F.eyeSize - 1) * 0.04, face),
    })),
    ears: [-1, 1].map((x) => headPoint(gender, x, F.earY, -0.08, -0.06, face)),
    pony: headPoint(gender, 0, 0.25, -1, 0.04, face),
    bun: headPoint(gender, 0, 0.75, -0.55, 0.14, face),
    curtain: headPoint(gender, 0, -0.05, -1, -0.02, face),
    brow: headPoint(gender, 0, 0.5, 0.86, 0.06, face),
    arm: limb(...b.arm), fore: limb(...b.fore), thigh: limb(...b.thigh, 0.35), shin: limb(...b.shin, 0.3),
    sleeve: limb(0.13, b.arm[1] + 0.012, b.arm[1] + 0.004),
    shortLeg: limb(0.2, b.thigh[1] + 0.008, b.thigh[1] - 0.008),
  }), [b, gender, face]);
  const sty = useMemo(() => {
    const hc = look.hairColor || '#3b2518';
    return {
      head: stylHead(gender, skin),
      hair: styHair(gender, look.hair || 'crew', look.hairSeed || 1, hc, skin),
      extras: hairExtras(gender, look.hair || 'crew', look.hairSeed || 1),
      hairMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }),
      hairSolid: new THREE.MeshStandardMaterial({ color: hc, roughness: 0.62 }),
      browMat: new THREE.MeshStandardMaterial({ color: new THREE.Color(hc).multiplyScalar(0.8), roughness: 0.7 }),
      mouthMat: new THREE.MeshStandardMaterial({ color: '#6b2f2f', roughness: 0.5 }),
      eyes: [-1, 1].map((x) => facePoint(gender, x * 0.34, -0.06, -0.001)),
      brows: [-1, 1].map((x) => facePoint(gender, x * 0.35, 0.2, 0.002)),
      nose: facePoint(gender, 0, -0.3, -0.004),
      mouth: facePoint(gender, 0, -0.55, 0.0),
      ears: [-1, 1].map((x) => headXYZ(x, -0.12, -0.08, HEADS[gender], 0.97)),
    };
  }, [gender, skin, look.hair, look.hairSeed, look.hairColor]);
  const helm = useMemo(() => {
    const kind = look.helmet || 'classic';
    const shellColor = { classic: '#eef1f5', racer: '#232a35', glow: '#14181f', chrome: '#e3e8ef' }[kind] || '#eef1f5';
    const neon = look.helmetColors?.[kind] || helmetNeon.defaults[kind] || '#22c7ff';
    return {
      geo: mannequinGeometry(shellColor, false),
      stripes: kind === 'face' ? [] : helmetStripes(kind),
      neon: kind === 'glow' || kind === 'racer'
        ? new THREE.MeshBasicMaterial({ color: neon, toneMapped: false })
        : new THREE.MeshStandardMaterial({ color: neon, emissive: neon, emissiveIntensity: 0.6, roughness: 0.3 }),
      shell: new THREE.MeshPhysicalMaterial({
        vertexColors: true, roughness: kind === 'chrome' ? 0.22 : 0.38, metalness: kind === 'chrome' ? 0.55 : 0.05, sheen: kind === 'chrome' ? 1 : 0, sheenColor: '#ffffff',
        clearcoat: kind === 'classic' ? 0.3 : 1, clearcoatRoughness: 0.2,
      }),
    };
  }, [look.helmet, look.helmetColors]);
  const expr = useRef({ smile: 0.3, effort: 0, lid: -0.3, blink: 0, nextBlink: 2 });

  const J = useRef({});
  const ref = (k) => (el) => { J.current[k] = el; };
  const pose = useRef(null);
  const time = useRef(0);
  const yawNow = useRef(null);
  // camera framing: the union of every pose seen in this exercise, so the camera settles once and stays still
  const fit = useRef({ ex: null, box: new THREE.Box3() });
  // foot locking: a foot on the floor stays exactly where it landed; the body moves instead
  const plant = useRef({ ex: null, off: new THREE.Vector3(), l: null, r: null, home: {} });

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const j = J.current;
    if (!j.root) return;
    if (freeze != null) time.current = freeze; // fixed moment (used for previews/tests)
    else if (!paused) time.current += dt;
    const target = samplePose(animations[exercise] || animations.idle, time.current);
    // blend smoothly from wherever the body is toward the target pose (also blends between exercises)
    if (!pose.current) pose.current = { ...target };
    const k = freeze != null ? 1 : 1 - Math.exp(-10 * dt);
    for (const key in target) if (typeof target[key] === 'number') pose.current[key] += (target[key] - pose.current[key]) * k;
    const p = pose.current;

    // facial expression and blinking
    const e = expr.current;
    const want = MOODS[mood] || MOODS.calm;
    const ke = 1 - Math.exp(-4 * dt);
    e.smile += (want.smile - e.smile) * ke;
    e.effort += (want.effort - e.effort) * ke;
    e.lid += (want.lid + (face === 'anime' ? -0.25 : 0) - e.lid) * ke;
    e.nextBlink -= dt;
    if (e.nextBlink <= 0) { e.blink = 0.16; e.nextBlink = 2.2 + Math.random() * 3.5; }
    e.blink = Math.max(0, e.blink - dt);
    const blinkAmt = e.blink > 0 ? Math.sin((1 - e.blink / 0.16) * Math.PI) : 0;
    if (j.face) {
      if (!j.face.morphTargetInfluences || j.face.morphTargetInfluences.length !== 2) j.face.updateMorphTargets();
      j.face.morphTargetInfluences[0] = e.smile;
      j.face.morphTargetInfluences[1] = e.effort;
    }
    const lidRot = e.lid + (Math.PI / 2 - 0.05 - e.lid) * blinkAmt;
    for (let i = 0; i < 2; i++) {
      const eye = j['eye' + i];
      if (eye) eye.scale.y = 0.0145 * (1 - 0.9 * blinkAmt) * (1 - 0.25 * e.smile);
      const brow = j['brow' + i];
      if (brow) brow.rotation.z = Math.PI / 2 + (i ? 1 : -1) * (0.28 * e.effort - 0.12 * e.smile);
    }
    if (j.mouth) { j.mouth.scale.y = 0.003 + 0.011 * e.smile; j.mouth.scale.x = 0.013 + 0.006 * e.smile; }
    if (j.lid0) j.lid0.rotation.x = lidRot;
    if (j.lid1) j.lid1.rotation.x = lidRot;

    // yaw blends on its own, slower, so view changes feel like a camera move
    yawNow.current = yawNow.current ?? target.yaw;
    yawNow.current += (target.yaw - yawNow.current) * (freeze != null ? 1 : 1 - Math.exp(-4 * dt));

    j.root.rotation.set(d2r(p.pitch), d2r(-yawNow.current), d2r(p.roll), 'YXZ');
    j.spine.rotation.set(d2r(p.spine * 0.6), d2r(p.twist * 0.6), 0);
    j.chest.rotation.set(d2r(p.spine * 0.4), d2r(p.twist * 0.4), 0);
    j.neck.rotation.set(d2r(p.neck), 0, 0);
    j.ls.rotation.set(d2r(-p.ls0), 0, d2r(p.ls1), 'ZXY');
    j.rs.rotation.set(d2r(-p.rs0), 0, d2r(-p.rs1), 'ZXY');
    j.le.rotation.set(d2r(-p.le), 0, 0);
    j.re.rotation.set(d2r(-p.re), 0, 0);
    j.lh.rotation.set(d2r(-p.lh0), 0, d2r(p.lh1), 'ZXY');
    j.rh.rotation.set(d2r(-p.rh0), 0, d2r(-p.rh1), 'ZXY');
    j.lk.rotation.set(d2r(p.lk), 0, 0);
    j.rk.rotation.set(d2r(p.rk), 0, 0);
    // feet stay flat on the floor when standing; neutral when lying down
    const lying = Math.abs(p.pitch) > 45 || Math.abs(p.roll) > 45;
    const ank = (h, kn) => (lying ? 0 : THREE.MathUtils.clamp(h - kn - p.pitch, -50, 60)) + (p.toe || 0); // toe: rise onto the balls of the feet
    j.la.rotation.set(d2r(ank(p.lh0, p.lk)), 0, 0);
    j.ra.rotation.set(d2r(ank(p.rh0, p.rk)), 0, 0);

    // lying on the back: back gear (wings, katana, cape...) folds away so it never props the body up or pokes through the floor
    const onBack = p.pitch < -25 || Math.abs(p.roll) > 50;
    j.backacc.scale.setScalar(onBack ? 0.0001 : 1);
    j.waistacc.scale.setScalar(onBack && acc.waist === 'acc-tail' ? 0.0001 : 1); // a tail would prop the hips up

    // keep the lowest point of the body exactly on the floor
    const pl = plant.current;
    if (pl.ex !== exercise) { pl.ex = exercise; pl.off.set(0, 0, 0); pl.l = null; pl.r = null; pl.home = {}; }
    j.root.position.set(p.x + pl.off.x, 1, pl.off.z);
    j.root.updateWorldMatrix(true, true);
    // support points: tilt the body until both groups (e.g. hands and knees) rest on the floor together
    const con = target.c && CONTACTS[target.c];
    if (con && target.cw > 0.01) {
      const [axis, A, Bp] = con;
      const lowest = (names) => { let y = Infinity; for (const n of names) { j[n].getWorldPosition(va); y = Math.min(y, va.y); } return y; };
      const base = axis === 'pitch' ? p.pitch : p.roll;
      const apply = (deg) => {
        if (axis === 'pitch') j.root.rotation.set(d2r(deg), d2r(-yawNow.current), d2r(p.roll), 'YXZ');
        else j.root.rotation.set(d2r(p.pitch), d2r(-yawNow.current), d2r(deg), 'YXZ');
        j.root.updateWorldMatrix(true, true);
        return lowest(A) - lowest(Bp);
      };
      let lo = base - 45, hi = base + 45;
      let flo = apply(lo), fhi = apply(hi);
      let solved = base;
      if (Math.sign(flo) !== Math.sign(fhi)) {
        for (let i = 0; i < 14; i++) {
          const mid = (lo + hi) / 2, fm = apply(mid);
          if (Math.sign(fm) === Math.sign(flo)) { lo = mid; flo = fm; } else { hi = mid; }
        }
        solved = (lo + hi) / 2;
      }
      apply(base + (solved - base) * target.cw);
    }
    box.setFromObject(j.root, true);
    if (fit.current.ex !== exercise) { fit.current.ex = exercise; fit.current.box.makeEmpty(); }
    if (Number.isFinite(box.min.y) && Number.isFinite(box.max.x)) {
      fit.current.box.union(gbox.copy(box).translate(vb.set(0, -box.min.y, 0)));
      // a training partner beside this body: frame both
      if (partner) fit.current.box.union(gbox.translate(vb.set(partner[0], 0, partner[1])));
    }
    j.root.position.y = 1 - box.min.y / b.scale + Math.max(p.lift, 0);

    // pin planted feet: if a foot was on the floor last frame and still is, cancel any sliding
    if (freeze == null) {
      j.root.updateWorldMatrix(true, true);
      const groundY = j.root.parent.getWorldPosition(vc).y; // floor height under this trainer
      const foot = (s) => {
        j[s + 'heel'].getWorldPosition(va); j[s + 'toe'].getWorldPosition(vb);
        const y = Math.min(va.y, vb.y);
        return { x: (va.x + vb.x) / 2, z: (va.z + vb.z) / 2, down: y - groundY < (pl[s] ? 0.1 : 0.07) }; // hysteresis: no flicker
      };
      const now = { l: foot('l'), r: foot('r') };
      let dx = 0, dz = 0, n = 0;
      for (const s of ['l', 'r']) {
        if (now[s].down && pl[s]) { dx += pl[s].x - now[s].x; dz += pl[s].z - now[s].z; n++; }
      }
      if (n) {
        dx /= n; dz /= n;
        j.root.position.x += dx / b.scale; j.root.position.z += dz / b.scale;
        pl.off.x += dx / b.scale; pl.off.z += dz / b.scale;
      }
      // each planted leg then bends itself (hip flex + spread) so its foot lands exactly on its pinned spot
      const footY = (s) => { j[s + 'heel'].getWorldPosition(va); j[s + 'toe'].getWorldPosition(vb); return Math.min(va.y, vb.y); };
      const yBefore = { l: footY('l'), r: footY('r') };
      let liftSum = 0, liftN = 0;
      for (const s of ['l', 'r']) {
        const lock = pl[s];
        if (!lock || !now[s].down) continue;
        const hip = j[s + 'h'];
        const sg = s === 'l' ? 1 : -1;
        const F0 = p[s + 'h0'], A0 = p[s + 'h1'];
        const setLeg = (F, A) => {
          hip.rotation.set(d2r(-F), 0, d2r(sg * A), 'ZXY');
          j[s + 'a'].rotation.set(d2r(ank(F, p[s + 'k'])), 0, 0);
          hip.updateWorldMatrix(false, true);
        };
        const err = () => {
          j[s + 'heel'].getWorldPosition(va); j[s + 'toe'].getWorldPosition(vb);
          return [lock.x - (va.x + vb.x) / 2, lock.z - (va.z + vb.z) / 2];
        };
        let F = F0, A = A0;
        for (let it = 0; it < 4; it++) {
          setLeg(F, A);
          const e = err();
          if (Math.hypot(e[0], e[1]) < 0.001) break;
          setLeg(F + 1, A); const ef = err();
          setLeg(F, A + 1); const ea = err();
          const a11 = ef[0] - e[0], a21 = ef[1] - e[1], a12 = ea[0] - e[0], a22 = ea[1] - e[1];
          const det = a11 * a22 - a12 * a21;
          if (Math.abs(det) < 1e-9) break;
          const x = (-e[0] * a22 + e[1] * a12) / det; // degrees of hip flex
          const y = (-a11 * e[1] + a21 * e[0]) / det; // degrees of hip spread
          F = THREE.MathUtils.clamp(F + THREE.MathUtils.clamp(x, -10, 10), F0 - 30, F0 + 30);
          A = THREE.MathUtils.clamp(A + THREE.MathUtils.clamp(y, -10, 10), A0 - 30, A0 + 30);
        }
        setLeg(F, A);
        liftSum += footY(s) - yBefore[s]; liftN++;
      }
      // keep the soles on the floor after the legs adjusted
      if (liftN) { j.root.position.y -= liftSum / liftN / b.scale; j.root.updateWorldMatrix(false, true); }
      for (const s of ['l', 'r']) {
        if (!now[s].down) { pl[s] = null; continue; }
        // a foot's home is where it stands with the leg straight under the body
        if (pl[s] && !pl.home[s] && Math.abs(p[s + 'h0']) < 15 && p[s + 'k'] < 20) pl.home[s] = pl[s];
        if (pl[s] && n) continue; // still planted: keep the pin
        // just landed: back near its starting spot? snap to it exactly, so steps never drift
        const land = { x: now[s].x + dx, z: now[s].z + dz };
        const h = pl.home[s];
        const o = s === 'l' ? 'r' : 'l';
        const ho = pl.home[o];
        // stepping back in beside the planted foot: land at the usual stance width next to it
        const beside = h && ho && pl[o] ? { x: pl[o].x + h.x - ho.x, z: pl[o].z + h.z - ho.z } : null;
        if (h && Math.hypot(h.x - land.x, h.z - land.z) < 0.3) pl[s] = h; // back home: exactly its original spot
        else if (beside && Math.hypot(beside.x - land.x, beside.z - land.z) < 0.25) pl[s] = beside;
        else pl[s] = land;
      }
      // with no foot on the floor (jumps), drift gently back to centre so the body never wanders off
      if (!now.l.down && !now.r.down) pl.off.multiplyScalar(0.97);
    }

    // props: a bench under the hands (dips) and a wall behind the back (wall sit)
    j.root.updateWorldMatrix(true, true);
    j.back.getWorldPosition(va);
    j.mid.getWorldPosition(vb);
    vc.copy(va).sub(vb).setY(0).normalize(); // direction the back faces
    if (target.anchor) {
      j.lhand.getWorldPosition(va);
      j.rhand.getWorldPosition(vb);
      const handY = (va.y + vb.y) / 2;
      j.root.position.y += (target.anchor - handY) / b.scale;
      va.add(vb).multiplyScalar(0.5);
      j.bench.position.set(va.x + vc.x * 0.14, target.anchor / 2, va.z + vc.z * 0.14);
      j.bench.rotation.y = Math.atan2(vc.x, vc.z);
    }
    if (target.prop === 'wall') {
      j.back.getWorldPosition(va);
      j.wall.position.set(va.x + vc.x * 0.03, 0.9, va.z + vc.z * 0.03);
      j.wall.rotation.y = Math.atan2(vc.x, vc.z);
    }
    j.bench.visible = target.prop === 'bench';
    j.wall.visible = target.prop === 'wall';

    // camera looks at the middle of the body, smoothly
    if (closeup && controls?.current) {
      // close-up camera (used to inspect the face / chest)
      (closeup === 'head' ? j.head : closeup === 'hand' ? j.lhand : j.mid).getWorldPosition(va);
      if (closeup === 'chest' || closeup === 'side') va.y += 0.08;
      controls.current.target.copy(va);
      const ang = Math.atan2(-vc.x, -vc.z) + (closeup === 'side' ? 1.1 : 0.35);
      const cd = closeup === 'hand' ? 0.32 : 0.62;
      camera.position.set(va.x + Math.sin(ang) * cd, va.y + 0.05, va.z + Math.cos(ang) * cd);
      controls.current.update();
    } else if (controls?.current) {
      const fb = fit.current.box.isEmpty() ? box : fit.current.box;
      fb.getCenter(center);
      const tgt = controls.current.target;
      if (!userZoom?.current) {
        tgt.x += (center.x - tgt.x) * k * 0.5;
        tgt.y += (center.y - fb.min.y + 0.02 - tgt.y) * k * 0.5;
        tgt.z += (center.z - tgt.z) * k * 0.5;
      } else {
        // user is panning/zooming: keep the focus point on (or just around) the body
        const before = va.copy(tgt);
        tgt.x = THREE.MathUtils.clamp(tgt.x, box.min.x - 0.3, box.max.x + 0.3);
        tgt.y = THREE.MathUtils.clamp(tgt.y, box.min.y, box.max.y + 0.1);
        tgt.z = THREE.MathUtils.clamp(tgt.z, box.min.z - 0.3, box.max.z + 0.3);
        camera.position.add(vb.copy(tgt).sub(before)); // move the camera with the clamped focus point
      }
      // zoom so the whole body fits, whether standing or lying down
      fb.getSize(size);
      const fov = THREE.MathUtils.degToRad(camera.fov);
      const fitH = (size.y * 1.2 + 0.25) / (2 * Math.tan(fov / 2));
      const fitW = (Math.max(size.x, size.z) * 1.15 + 0.3) / (2 * Math.tan(fov / 2) * (view.width / view.height));
      const want = THREE.MathUtils.clamp(Math.max(fitH, fitW), 2.2, 7);
      dir.copy(camera.position).sub(tgt);
      const cur = dir.length();
      // once the user zooms with wheel/pinch, keep their distance instead of auto-fitting
      if (!userZoom?.current) dir.setLength(cur + (want - cur) * (freeze != null ? 1 : 1 - Math.exp(-3 * dt)));
      camera.position.copy(tgt).add(dir);
      controls.current.update();
    }
  });

  const arm = (s) => (
    <>
      <group ref={ref(s + 's')} position={[(s === 'l' ? 1 : -1) * b.shoulderX, 0.4, 0]}>
        <mesh geometry={sphere} material={b.sleeve ? m.shirt : m.skin} position={[0, -0.03, 0]} scale={[b.arm[1] * 1.12, b.arm[1] * 1.7, b.arm[1] * 1.1]} />
        <mesh geometry={geos.arm} material={m.skin} />
        {b.sleeve && <mesh geometry={geos.sleeve} material={m.shirt} />}
        <group ref={ref(s + 'e')} position={[0, -b.arm[0], 0]}>
          <group ref={ref(s + 'elbow')} position={[0, 0, -b.fore[1]]} />
          <mesh geometry={geos.fore} material={m.skin} />
          <group ref={ref(s + 'hand')} position={[0, -b.fore[0] - 0.05, 0]} />
          {hand(s)}
          {acc.wrist && (
            <group position={[0, -b.fore[0] + 0.035, 0]}>
              <WristAcc id={acc.wrist} mat={am[acc.wrist]} fore={b.fore} left={s === 'l'} />
            </group>
          )}
        </group>
      </group>
    </>
  );
  /* palm, four two-jointed fingers and a thumb, relaxed and slightly curled toward the body */
  const hand = (s) => {
    const sg = s === 'l' ? 1 : -1;
    const wy = -b.fore[0];
    const fingers = [[0.022, 0.031], [0.0075, 0.035], [-0.0075, 0.033], [-0.022, 0.026]];
    return (
      <group position={[0, wy - 0.008, 0]}>
        <mesh geometry={sphere} material={m.skin} position={[0, -0.038, 0]} scale={[0.016 * fr, 0.047, 0.037 * fr]} />
        {fingers.map(([z, len], i) => (
          <group key={i} position={[-sg * 0.003, -0.078, z * fr]} rotation={[0, 0, -sg * 0.22]}>
            <mesh geometry={fingerGeo} material={m.skin} position={[0, -len / 2, 0]} scale={[0.0074 * fr, len / 2, 0.0074 * fr]} />
            <group position={[0, -len, 0]} rotation={[0, 0, -sg * 0.45]}>
              <mesh geometry={fingerGeo} material={m.skin} position={[0, -0.011, 0]} scale={[0.0068 * fr, 0.0105, 0.0068 * fr]} />
            </group>
          </group>
        ))}
        <group position={[-sg * 0.01, -0.028, 0.03 * fr]} rotation={[0.55, 0, -sg * 0.35]}>
          <mesh geometry={fingerGeo} material={m.skin} position={[0, -0.017, 0]} scale={[0.0088 * fr, 0.016, 0.0088 * fr]} />
          <group position={[0, -0.034, 0]} rotation={[0.2, 0, -sg * 0.3]}>
            <mesh geometry={fingerGeo} material={m.skin} position={[0, -0.01, 0]} scale={[0.0078 * fr, 0.01, 0.0078 * fr]} />
          </group>
        </group>
      </group>
    );
  };
  const leg = (s) => (
    <>
      <group ref={ref(s + 'h')} position={[(s === 'l' ? 1 : -1) * b.hipX, -0.04, 0]}>
        <mesh geometry={geos.thigh} material={m.skin} />
        <mesh geometry={geos.shortLeg} material={m.shorts} />
        <group ref={ref(s + 'k')} position={[0, -b.thigh[0], 0]}>
          <group ref={ref(s + 'knee')} position={[0, 0, b.shin[1]]} />
          <mesh geometry={geos.shin} material={m.skin} />
          <group ref={ref(s + 'a')} position={[0, -b.shin[0], 0]}>
            <group ref={ref(s + 'toe')} position={[0, -0.07, 0.17]} />
            <group ref={ref(s + 'heel')} position={[0, -0.08, -0.04]} />
            <mesh geometry={shoeGeo} material={m.shoe} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.035, 0.05]} scale={[1, 1, 0.85]} />
            <mesh geometry={soleGeo} material={m.sole} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.06, 0.05]} scale={[1.02, 1, 0.3]} />
          </group>
        </group>
      </group>
    </>
  );

  return (
    <>
    <mesh ref={ref('bench')} visible={false} material={m.prop}>
      <boxGeometry args={[0.5, 0.45, 0.42]} />
    </mesh>
    <mesh ref={ref('wall')} visible={false} material={m.wall}>
      <boxGeometry args={[1.5, 1.8, 0.05]} />
    </mesh>
    <group scale={b.scale}>
      <group ref={ref('root')} position={[0, 1, 0]}>
        {/* pelvis / shorts */}
        <mesh geometry={geos.pelvis} material={m.shorts} />
        <group ref={ref('waistacc')}>{acc.waist && <WaistAcc id={acc.waist} mat={am[acc.waist]} sx={b.torsoScale[0]} />}</group>
        <group ref={ref('spine')} position={[0, 0.1, 0]}>
          <group ref={ref('chest')}>
            <mesh geometry={geos.chest} material={m.shirt} />
            <group ref={ref('back')} position={[0, 0.2, -0.115]} />
            <group ref={ref('upperback')} position={[0, 0.42, -0.1]} />
            <group ref={ref('mid')} position={[0, 0.2, 0]} />
            {/* neck & head: one sculpted surface each */}
            <mesh geometry={neckGeo[gender] || neckGeo.female} material={m.skin} position={[0, 0.555, -0.008]} rotation={[0.12, 0, 0]} />
            {acc.neck && <NeckAcc id={acc.neck} mat={am[acc.neck]} />}
            <group ref={ref('backacc')}>{acc.back && <BackAcc id={acc.back} mat={am[acc.back]} />}</group>
            <group ref={ref('neck')} position={[0, 0.45, 0]}>
              <group ref={ref('head')} position={[0, 0.15, 0.012]}>
                <group ref={ref('headback')} position={[0, 0.02, -0.11]} />
                {false ? (
                  <>
                    {/* stylised clean face: rounded head, simple expressive features */}
                    <mesh geometry={sty.head} material={m.face} />
                    {sty.eyes.map((p, i) => (
                      <group key={i} position={p}>
                        <mesh ref={ref('eye' + i)} geometry={sphere} material={m.dark} scale={[0.0105, 0.0145, 0.006]} />
                        <mesh geometry={sphere} material={m.highlight} position={[0.0032, 0.0045, 0.005]} scale={0.0026} />
                        {gender === 'female' && <mesh geometry={boxGeo} material={m.dark} position={[(i ? 1 : -1) * 0.009, 0.012, 0.002]} rotation={[0, 0, (i ? -1 : 1) * 0.5]} scale={[0.008, 0.0022, 0.002]} />}
                      </group>
                    ))}
                    {sty.brows.map((p, i) => (
                      <mesh key={'b' + i} ref={ref('brow' + i)} geometry={fingerGeo} material={sty.browMat} position={p} rotation={[0, 0, Math.PI / 2]} scale={[gender === 'male' ? 0.0042 : 0.003, 0.012, 0.003]} />
                    ))}
                    <mesh geometry={sphere} material={m.face} position={sty.nose} scale={[0.0085, 0.009, 0.008]} />
                    <mesh ref={ref('mouth')} geometry={arcGeo} material={sty.mouthMat} position={sty.mouth} rotation={[0, 0, Math.PI]} scale={[0.016, 0.012, 0.03]} />
                    {sty.ears.map((p, i) => (
                      <mesh key={'e' + i} geometry={sphere} material={m.face} position={p} scale={[0.008, 0.024, 0.016]} rotation={[0.1, i ? -0.3 : 0.3, 0]} />
                    ))}
                    {sty.hair && <mesh geometry={sty.hair} material={sty.hairMat} />}
                    {sty.extras.map((e, i) => (
                      e.kind === 'pony' ? <mesh key={'x' + i} geometry={ponyGeo} material={sty.hairSolid} position={e.pos} rotation={e.rot} scale={e.scale} />
                        : e.kind === 'bun' ? <mesh key={'x' + i} geometry={sphere} material={sty.hairSolid} position={e.pos} scale={0.038 * e.scale} />
                          : <mesh key={'x' + i} geometry={curtainGeo} material={sty.hairSolid} position={e.pos} rotation={[0.1, 0, 0]} scale={[1.6, e.length / 0.3, 0.55]} />
                    ))}
                  </>
                ) : (<>
                {/* helmet in the head-mannequin form: cranium ball, flat side plane, jaw block */}
                <mesh geometry={helm.geo} material={helm.shell} position={[0, 0.026, 0]} />
                {[-1, 1].map((x) => (
                  <mesh key={x} geometry={ringGeo} material={helm.neon} position={[x * 0.0895, 0.03, -0.012]} rotation={[0, Math.PI / 2, 0]} scale={[0.046, 0.05, 0.06]} />
                ))}
                {helm.stripes.map((geo, i) => <mesh key={'s' + i} geometry={geo} material={helm.neon} position={[0, 0.026, 0]} />)}
                {acc.head && <HeadAcc id={acc.head} mat={am[acc.head]} />}
                {acc.face && <FaceAcc id={acc.face} mat={am[acc.face]} />}
                {acc.neck && <OnHead id={acc.neck} mat={am[acc.neck]} />}
                </>)}
              </group>
            </group>
            {arm('l')}
            {arm('r')}
          </group>
        </group>
        {leg('l')}
        {leg('r')}
      </group>
    </group>
    </>
  );
}

/* ================= Canvas ================= */
/* where a second trainer stands so the two never overlap: beside, or staggered behind when side-on */
function partnerOffset(exercise) {
  const yaw = THREE.MathUtils.degToRad(animations[exercise]?.yaw ?? 20);
  return [0.75 * Math.cos(yaw) + 0.55 * Math.sin(yaw), -1.0 * Math.sin(yaw)];
}

export default function TrainerView({ exercise, paused, look, look2, mood, interactive = true, active = true, freeze, closeup, zoom = false }) {
  const off = look2 ? partnerOffset(exercise) : null;
  const outfit = look.outfit;
  const controls = useRef();
  const userZoom = useRef(false);
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={active ? "always" : "never"}
      shadows={false}
      camera={{ position: [0, 1.15, 4.1], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'default' }}
    >
      <hemisphereLight args={['#ffffff', '#445066', 1.1]} />
      <directionalLight position={[3, 5, 4]} intensity={2.1} />
      <directionalLight position={[-4, 2.5, -3]} intensity={0.9} color="#a8c4ff" />
      <directionalLight position={[0, 1, 5]} intensity={0.4} />
      <Human look={look} mood={mood} exercise={exercise} paused={paused} controls={controls} freeze={freeze} closeup={closeup} userZoom={userZoom} partner={off} />
      {look2 && <group position={[off[0], 0, off[1]]}><Human look={look2} mood={mood} exercise={exercise} paused={paused} freeze={freeze} /></group>}
      <ContactShadows position={[0, 0, 0]} opacity={0.55} scale={5} blur={2.4} far={2} resolution={128} frames={Infinity} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
        <circleGeometry args={[1.4, 64]} />
        <meshBasicMaterial color={outfit} transparent opacity={0.05} depthWrite={false} />
      </mesh>
      <OrbitControls
        ref={controls}
        enabled={interactive}
        enablePan={zoom}
        zoomToCursor={zoom}
        screenSpacePanning
        panSpeed={0.8}
        enableZoom={zoom}
        zoomSpeed={0.6}
        minDistance={1.15}
        maxDistance={6}
        onStart={() => { if (zoom) userZoom.current = true; }}
        minPolarAngle={Math.PI * 0.22}
        maxPolarAngle={Math.PI * 0.52}
        target={[0, 0.85, 0]}
      />
    </Canvas>
  );
}
