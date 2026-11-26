import * as THREE from 'three';

/* Stylised head + hair. A clean, rounded game-style head (soft jaw, simple features)
   and a hair system where every haircut is a set of parameters, so styles work for
   any gender and a random "seed" gives each haircut its own natural variation. */

const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ---------------- head shape ---------------- */
export const HEADS = {
  female: { hx: 0.086, hy: 0.11, hz: 0.096, jaw: 0.42 },
  male: { hx: 0.09, hy: 0.112, hz: 0.098, jaw: 0.3 },
};
export function headXYZ(x, y, z, h, lift = 1) {
  const len = Math.hypot(x, y, z) || 1;
  x /= len; y /= len; z /= len;
  const low = Math.max(0, -y);
  let X = x * h.hx * (1 - h.jaw * low * low);
  const Y = y * h.hy * (y < 0 ? 1.04 : 1);
  let Z = z * h.hz * (z < 0 ? 1.05 : 1) * (1 - 0.12 * low * low * (z > 0 ? 1 : 0));
  // soft, full cheeks
  if (z > 0) X *= 1 + 0.05 * gauss(y + 0.3, 0.22);
  return new THREE.Vector3(X * lift, Y * lift, Z * lift);
}

export function stylHead(gender, skinHex) {
  const h = HEADS[gender] || HEADS.female;
  const g = new THREE.SphereGeometry(1, 40, 30);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const skin = new THREE.Color(skinHex);
  const blush = skin.clone().lerp(new THREE.Color('#ff8f8f'), 0.22);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const p = headXYZ(x, y, z, h);
    pos.setXYZ(i, p.x, p.y, p.z);
    const w = gauss(Math.abs(x) - 0.5, 0.13) * gauss(y + 0.32, 0.1) * smooth(0.3, 0.7, z);
    c.copy(skin).lerp(blush, Math.min(w * 1.2, 0.8));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

/* Where to put a feature on the front of the face (x, y in unit-sphere terms). */
export function facePoint(gender, x, y, out = 0.002) {
  const h = HEADS[gender] || HEADS.female;
  const z = Math.sqrt(Math.max(0.0001, 1 - x * x - y * y));
  const p = headXYZ(x, y, z, h);
  return p.add(p.clone().normalize().multiplyScalar(out));
}

/* ---------------- hairstyles ----------------
   front/side/back: hairline heights (y) at the forehead, temples and nape
   top/sides/back: hair thickness (fraction of head radius) on each region
   fringe: how far hair falls over the forehead; part: parting position
   extras: ponytail, bun, manbun, long (length of hair down the back) */
export const HAIR_STYLES = {
  bald: { none: true },
  buzz: { front: 0.66, side: 0.12, back: -0.5, top: 0.012, sides: 0.008, back_: 0.008 },
  crew: { front: 0.64, side: 0.12, back: -0.5, top: 0.06, sides: 0.016, back_: 0.016, fringe: 0.05 },
  frenchCrop: { front: 0.6, side: 0.12, back: -0.5, top: 0.08, sides: 0.01, back_: 0.012, fringe: 0.3, texture: 0.02 },
  fade: { front: 0.64, side: 0.18, back: -0.45, top: 0.1, sides: 0.004, back_: 0.006, texture: 0.012 },
  slickBack: { front: 0.66, side: 0.1, back: -0.55, top: 0.09, sides: 0.04, back_: 0.05, slick: 1 },
  twoBlock: { front: 0.6, side: 0.2, back: -0.4, top: 0.13, sides: 0.004, back_: 0.006, fringe: 0.42, overhang: 1, texture: 0.012 },
  middlePart: { front: 0.6, side: 0.0, back: -0.55, top: 0.12, sides: 0.07, back_: 0.06, fringe: 0.38, part: 0, curtain: 1 },
  sidePart: { front: 0.64, side: 0.08, back: -0.5, top: 0.1, sides: 0.03, back_: 0.03, part: 0.35, sweep: 1 },
  longStraight: { front: 0.64, side: -0.45, back: -0.75, top: 0.07, sides: 0.08, back_: 0.08, part: 0, long: 0.34 },
  ponytail: { front: 0.7, side: 0.08, back: -0.6, top: 0.05, sides: 0.03, back_: 0.04, slick: 0.6, ponytail: 1 },
  manBun: { front: 0.68, side: 0.1, back: -0.6, top: 0.05, sides: 0.03, back_: 0.04, slick: 0.8, bun: 1 },
  comma: { front: 0.6, side: 0.18, back: -0.45, top: 0.12, sides: 0.006, back_: 0.01, fringe: 0.4, comma: 1, texture: 0.01 },
  wolfCut: { front: 0.58, side: -0.2, back: -0.8, top: 0.14, sides: 0.09, back_: 0.1, fringe: 0.35, texture: 0.05, long: 0.12 },
  shoulder: { front: 0.64, side: -0.45, back: -0.7, top: 0.08, sides: 0.09, back_: 0.09, part: 0.3, long: 0.18 },
  curlyTop: { front: 0.6, side: 0.18, back: -0.45, top: 0.16, sides: 0.008, back_: 0.012, curls: 0.05, fringe: 0.2 },
  afro: { front: 0.56, side: -0.15, back: -0.6, top: 0.7, sides: 0.6, back_: 0.62, curls: 0.06 },
  messy: { front: 0.6, side: 0.05, back: -0.55, top: 0.13, sides: 0.06, back_: 0.07, fringe: 0.3, texture: 0.07 },
  spiky: { front: 0.62, side: 0.12, back: -0.5, top: 0.06, sides: 0.02, back_: 0.03, spikes: 0.32 },
  mohawk: { front: 0.62, side: 0.2, back: -0.5, top: 0.02, sides: 0.004, back_: 0.006, mohawk: 0.35 },
  cornrows: { front: 0.66, side: 0.12, back: -0.55, top: 0.03, sides: 0.025, back_: 0.03, rows: 0.025, ponytail: 0.7 },
};

export function hairGeometry(gender, style, seed, hairHex, skinHex) {
  const st = HAIR_STYLES[style] || HAIR_STYLES.crew;
  if (st.none) return null;
  const h = HEADS[gender] || HEADS.female;
  const r = rng(seed || 1);
  const vol = 0.85 + r() * 0.3; // volume
  const side = r() < 0.5 ? -1 : 1; // parting / sweep side
  const fringeShift = (r() - 0.5) * 0.16;
  const phase = r() * 20;
  const lineJit = (r() - 0.5) * 0.06;
  const g = new THREE.SphereGeometry(1, 48, 36);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const hair = new THREE.Color(hairHex);
  const skin = new THREE.Color(skinHex);
  const c = new THREE.Color();
  const partX = st.part !== undefined ? st.part * side : null;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const ax = Math.abs(x);
    // hairline
    let line = z > 0
      ? st.side + (st.front + lineJit - st.side) * smooth(0.15, 0.7, z)
      : st.side + (st.back - st.side) * smooth(0, -0.8, z);
    if (st.fringe) line -= (st.fringe + fringeShift * st.fringe) * gauss(x - (st.comma ? side * 0.12 : 0), 0.42) * smooth(0.4, 0.92, z);
    if (st.curtain && z > 0.5) line += 0.25 * gauss(x, 0.08); // centre parting shows the forehead
    const inside = smooth(line - 0.02, line + 0.16, y);
    // thickness per region
    const wTop = smooth(0.05, 0.6, y);
    const wBack = (1 - wTop) * smooth(0.1, -0.6, z);
    const wSide = Math.max(0, 1 - wTop - wBack);
    let t = (st.top * wTop + st.sides * wSide + st.back_ * wBack) * vol;
    if (st.texture) t += st.texture * (0.5 + 0.5 * Math.sin(17 * x + phase) * Math.sin(15 * y + phase * 0.7) * Math.sin(13 * z)) * wTop;
    if (st.curls) t += st.curls * (0.6 + Math.sin(22 * x + phase) * Math.sin(22 * y) * Math.sin(22 * z + phase)) * (wTop + 0.6 * wSide + 0.6 * wBack);
    if (st.spikes) {
      const th = Math.atan2(x, z), ph = Math.acos(Math.max(-1, Math.min(1, y)));
      t += st.spikes * Math.pow(Math.abs(Math.sin(5 * th + 1.3 * ph + phase) * Math.sin(4.5 * ph + th)), 5) * smooth(-0.2, 0.5, y);
    }
    if (st.mohawk) t += st.mohawk * smooth(0.2, 0.08, ax) * smooth(-0.3, 0.3, y) * (0.85 + 0.15 * Math.sin(30 * z + phase));
    if (st.rows) t += st.rows * Math.max(0, Math.cos(x * 30)) * wTop;
    if (st.overhang) t += 0.03 * smooth(0.2, 0.0, y) * smooth(-0.1, 0.4, y + 0.2) * (1 - wBack); // two-block: top hangs over the short sides
    if (st.slick) t *= 1 - 0.25 * st.slick * smooth(0.6, 1, z);
    if (st.sweep) t += 0.03 * smooth(0.5, 0.95, z) * smooth(0.2, 0.7, y) * (0.5 + 0.5 * side * x);
    if (partX !== null) t -= 0.03 * gauss(x - partX, 0.035) * smooth(0, 0.6, y) * (z > -0.2 ? 1 : 0); // parting groove
    const rr = 0.985 + (1.0 + t - 0.985) * Math.sqrt(inside) - 0.04 * (1 - smooth(line - 0.05, line, y));
    const p = headXYZ(x, y, z, h, rr);
    pos.setXYZ(i, p.x, p.y, p.z);
    // colour: very short regions look like stubble (hair mixed with skin), plus subtle strand variation
    const shortness = smooth(0.02, 0.004, t);
    const strand = 0.88 + 0.24 * (0.5 + 0.5 * Math.sin(40 * x + 35 * y + phase));
    c.copy(hair).multiplyScalar(strand).lerp(skin, shortness * 0.55);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

/* Extra pieces some styles need, placed relative to the head. */
export function hairExtras(gender, style, seed) {
  const st = HAIR_STYLES[style] || {};
  const h = HEADS[gender] || HEADS.female;
  const r = rng((seed || 1) + 7);
  const out = [];
  if (st.ponytail) out.push({ kind: 'pony', pos: headXYZ(0, 0.2, -1, h, 1.06), rot: [0.45 + r() * 0.2, 0, (r() - 0.5) * 0.2], scale: st.ponytail });
  if (st.bun) out.push({ kind: 'bun', pos: headXYZ(0, 0.85, -0.5, h, 1.12), scale: 0.9 + r() * 0.25 });
  if (st.long) out.push({ kind: 'long', pos: headXYZ(0, -0.05, -1, h, 0.98), length: st.long * (0.9 + r() * 0.25) });
  return out;
}

export const styleList = Object.keys(HAIR_STYLES);
