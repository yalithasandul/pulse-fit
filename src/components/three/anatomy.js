import * as THREE from 'three';

/* Sculpted body parts. Each part is ONE continuous mesh: a dense sphere or lathe whose
   vertices are pushed in and out by smooth bumps (gaussians), so features like the nose,
   cheekbones or chest grow out of the surface instead of being separate shapes stuck on. */

const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

/* ================= Head =================
   Proportions follow the classical / golden-ratio canon, in unit-sphere units
   (y = 1 crown, y = -1 chin, x = +-1 sides):
   - eyes at the vertical middle of the head; face in equal thirds
     (hairline 0.71 / brow 0.14 / nose base -0.43 / chin -1)
   - mouth splits nose-base-to-chin at 1 : 1.618  ->  y = -0.65
   - face = 5 eye widths -> eyes at x = +-0.4; nose base as wide as the eye gap
   The "anime" style keeps the canon but uses a sharper V-jaw, larger lower-set eyes,
   a tiny nose and a small mouth. */
export const FACES = {
  real: { eyeX: 0.4, eyeY: 0, brow: 0.14, noseBase: -0.43, mouth: -0.65, earY: -0.145, eyeSize: 1 },
  anime: { eyeX: 0.4, eyeY: -0.08, brow: 0.12, noseBase: -0.4, mouth: -0.62, earY: -0.15, eyeSize: 1.65 },
};
export const FACE = FACES.real;

const HEAD = {
  real: {
    male: { sx: 0.077, sy: 0.121, sz: 0.1, jaw: 0.14, chin: 0.05, brow: 0.045, nose: 1, lips: 0.03, cheek: 0.05, socket: 0.05 },
    female: { sx: 0.073, sy: 0.116, sz: 0.096, jaw: 0.2, chin: 0.03, brow: 0.025, nose: 0.8, lips: 0.045, cheek: 0.05, socket: 0.05 },
  },
  anime: {
    male: { sx: 0.079, sy: 0.122, sz: 0.098, jaw: 0.5, chin: 0.045, brow: 0.015, nose: 0.35, lips: 0.008, cheek: 0.0, socket: 0.025, vjaw: 1 },
    female: { sx: 0.076, sy: 0.118, sz: 0.095, jaw: 0.58, chin: 0.03, brow: 0.01, nose: 0.25, lips: 0.012, cheek: 0.0, socket: 0.025, vjaw: 1 },
  },
};
const params = (gender, face) => (HEAD[face] || HEAD.real)[gender] || HEAD.real.female;

function headRelief(x, y, z, h, F) {
  const front = smooth(0.25, 0.85, z);
  const ax = Math.abs(x);
  let d = 0;
  d += h.nose * 0.07 * gauss(x, 0.07) * gauss(y - (F.brow + F.noseBase) / 2, 0.17) * front;
  d += h.nose * 0.1 * gauss(x, 0.09) * gauss(y - (F.noseBase + 0.06), 0.07) * front;
  d += h.nose * 0.035 * gauss(ax - 0.13, 0.055) * gauss(y - F.noseBase, 0.05) * front;
  d += h.brow * gauss(y - F.brow, 0.06) * gauss(x, 0.45) * front;
  d -= h.socket * gauss(ax - F.eyeX, 0.12) * gauss(y - F.eyeY, 0.08 * F.eyeSize) * front;
  d += h.cheek * gauss(ax - 0.52, 0.16) * gauss(y + 0.22, 0.15) * smooth(0, 0.6, z);
  d += h.lips * gauss(x, 0.2) * gauss(y - F.mouth, 0.06) * front;
  d -= 0.016 * gauss(x, 0.18) * gauss(y - F.mouth, 0.011) * front;
  d += h.chin * gauss(x, 0.22) * gauss(y + 0.88, 0.1) * front;
  return d;
}

function headScale(x, y, z, h) {
  const low = Math.max(0, -y);
  // V-jaw: the lower face narrows steadily toward a pointed chin
  const taper = h.vjaw ? h.jaw * Math.pow(low, 1.3) : h.jaw * low * low;
  const sx = h.sx * (1 - taper) * (z < 0 ? 1.02 : 1);
  let sy = h.sy;
  let sz = h.sz * (1 - 0.12 * low * low);
  if (z < 0) sz *= 1.08 + 0.05 * Math.max(0, y);
  if (y > 0.3) sy *= 1 + 0.04 * (y - 0.3);
  return [sx, sy, sz];
}

/* Expressions move vertices (and the painted lips/brows with them).
   smile: mouth corners up and out, cheeks lift.  effort: brows pull down and in, lips press. */
function expression(x, y, z, F, smile, effort) {
  const ax = Math.abs(x);
  const s = Math.sign(x) || 1;
  const front = smooth(0.3, 0.85, z);
  const corner = gauss(ax - 0.22, 0.1) * gauss(y - F.mouth, 0.1) * front;
  const cheek = gauss(ax - 0.42, 0.13) * gauss(y + 0.3, 0.12) * front;
  const innerBrow = gauss(ax - 0.18, 0.12) * gauss(y - F.brow - 0.04, 0.09) * front;
  const lips = gauss(x, 0.22) * gauss(y - F.mouth, 0.07) * front;
  return [
    s * 0.06 * smile * corner - s * 0.03 * effort * innerBrow,
    0.13 * smile * corner + 0.05 * smile * cheek - 0.09 * effort * innerBrow - 0.05 * effort * corner,
    0.035 * smile * cheek - 0.02 * effort * lips + 0.02 * effort * innerBrow,
  ];
}

function surface(x, y, z, h, F, smile = 0, effort = 0, lift = 0) {
  const len = Math.hypot(x, y, z);
  x /= len; y /= len; z /= len;
  const [ex, ey, ez] = expression(x, y, z, F, smile, effort);
  const [sx, sy, sz] = headScale(x, y, z, h);
  const r = 1 + headRelief(x, y, z, h, F) + lift;
  return [(x * r + ex) * sx, (y * r + ey) * sy, (z * r + ez) * sz];
}

/* Point on the head surface in a given direction (used to seat eyes and ears exactly). */
export function headPoint(gender, x, y, z, lift = 0, face = 'real') {
  const F = FACES[face] || FACES.real;
  return new THREE.Vector3(...surface(x, y, z, params(gender, face), F, 0, 0, lift));
}

export function headGeometry(gender, skinHex, face = 'real', seg = [96, 72]) {
  const h = params(gender, face);
  const F = FACES[face] || FACES.real;
  const g = new THREE.SphereGeometry(1, seg[0], seg[1]);
  const pos = g.attributes.position;
  const n = pos.count;
  const colors = new Float32Array(n * 3);
  const smileD = new Float32Array(n * 3);
  const effortD = new Float32Array(n * 3);
  const skin = new THREE.Color(skinHex);
  const lip = skin.clone().lerp(new THREE.Color(gender === 'female' ? '#b4505a' : '#9a5a50'), gender === 'female' ? 0.45 : 0.25);
  const brow = new THREE.Color('#2b1d14');
  const mouthDark = new THREE.Color('#4a2322');
  const blush = skin.clone().lerp(new THREE.Color('#e07a7a'), 0.18);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const b = surface(x, y, z, h, F);
    const sm = surface(x, y, z, h, F, 1, 0);
    const ef = surface(x, y, z, h, F, 0, 1);
    pos.setXYZ(i, b[0], b[1], b[2]);
    smileD.set([sm[0] - b[0], sm[1] - b[1], sm[2] - b[2]], i * 3);
    effortD.set([ef[0] - b[0], ef[1] - b[1], ef[2] - b[2]], i * 3);
    const front = smooth(0.3, 0.8, z);
    const ax = Math.abs(x);
    const anime = face === 'anime';
    const lipW = gauss(x, anime ? 0.12 : 0.19) * gauss(y - F.mouth, anime ? 0.02 : 0.04) * front;
    const browW = gauss(ax - F.eyeX, 0.13) * gauss(y - F.brow - 0.02 - (F.eyeSize - 1) * 0.05 + Math.pow(ax - F.eyeX, 2) * 0.5, gender === 'female' ? 0.016 : 0.024) * front;
    const cheekW = gauss(ax - 0.45, 0.12) * gauss(y + 0.3, 0.1) * front * (anime ? 1 : 0.4);
    const mouthW = gauss(x, anime ? 0.13 : 0.2) * gauss(y - F.mouth, 0.009) * front;
    c.copy(skin).lerp(blush, Math.min(cheekW, 1)).lerp(lip, Math.min(lipW * 1.4, 1)).lerp(brow, Math.min(browW * 1.8, 0.95)).lerp(mouthDark, Math.min(mouthW * 1.2, 0.85));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.morphAttributes.position = [new THREE.BufferAttribute(smileD, 3), new THREE.BufferAttribute(effortD, 3)];
  g.morphTargetsRelative = true;
  g.computeVertexNormals();
  return g;
}

/* ================= Hair =================
   Every style is the skull surface pushed outward above a hairline; below the line
   it tucks just inside the head so the edge follows the skull smoothly. */
const HAIR = {
  short: { front: 0.69, side: 0.22, back: -0.45, thick: 1.035 },
  buzz: { front: 0.7, side: 0.2, back: -0.45, thick: 1.012 },
  quiff: { front: 0.69, side: 0.22, back: -0.45, thick: 1.03, quiff: 0.16 },
  curly: { front: 0.66, side: 0.2, back: -0.45, thick: 1.09, curls: 0.03 },
  spiky: { front: 0.66, side: 0.2, back: -0.5, thick: 1.06, spikes: 0.32, bangs: 0.3 },
  pony: { front: 0.71, side: 0.1, back: -0.6, thick: 1.06, extra: 'pony' },
  bun: { front: 0.71, side: 0.1, back: -0.6, thick: 1.06, extra: 'bun' },
  bob: { front: 0.71, side: -0.55, back: -0.7, thick: 1.09, flare: 0.07 },
  long: { front: 0.71, side: -0.55, back: -0.75, thick: 1.08, flare: 0.03, extra: 'curtain' },
  animeLong: { front: 0.71, side: -0.6, back: -0.8, thick: 1.09, flare: 0.04, bangs: 0.4, extra: 'curtain', spikes: 0.08 },
};
export const hairExtra = (style) => HAIR[style]?.extra || null;

export function hairGeometry(gender, style, face = 'real') {
  const st = HAIR[style] || HAIR[gender === 'male' ? 'short' : 'pony'];
  const h = params(gender, face);
  const g = new THREE.SphereGeometry(1, 96, 72);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const [sx, sy, sz] = headScale(x, y, z, h);
    let line = z > 0
      ? st.side + (st.front - st.side) * smooth(0.15, 0.7, z)
      : st.side + (st.back - st.side) * smooth(0, -0.8, z);
    line -= 0.04 * Math.abs(x) * smooth(0.3, 0.9, z);
    if (st.bangs) line -= st.bangs * gauss(x, 0.38) * smooth(0.4, 0.9, z); // fringe over the forehead
    const inside = smooth(line - 0.02, line + 0.22, y);
    let thick = st.thick + 0.02 * Math.max(0, y);
    if (st.quiff) thick += st.quiff * smooth(0.3, 0.95, z) * smooth(0.35, 0.85, y);
    if (st.curls) thick += st.curls * (Math.sin(14 * x) * Math.sin(14 * y) * Math.sin(14 * z) + 0.6) * smooth(0, 0.5, y);
    if (st.spikes) {
      const th = Math.atan2(x, z);
      const ph = Math.acos(Math.max(-1, Math.min(1, y)));
      const spike = Math.pow(Math.abs(Math.sin(5 * th + 1.3 * ph) * Math.sin(4.5 * ph + th)), 5);
      thick += st.spikes * spike * smooth(-0.3, 0.5, y) * (z > 0.5 && y < 0.6 ? 0.6 : 1);
    }
    if (st.flare) thick += st.flare * smooth(0.1, -0.5, y);
    const r = 0.985 + (thick - 0.985) * Math.sqrt(inside) - 0.05 * (1 - smooth(line - 0.06, line, y));
    pos.setXYZ(i, x * sx * r, y * sy * r, z * sz * r);
  }
  g.computeVertexNormals();
  return g;
}

/* Tapered ponytail hanging from the back of the head. */
export function ponytailGeometry() {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const r = 0.034 * Math.sin(Math.PI * Math.min(t * 1.6, 1) * 0.5 + 0.35) * (1 - t * 0.75);
    pts.push(new THREE.Vector2(Math.max(r, 0.002), -t * 0.2));
  }
  pts.reverse();
  return new THREE.LatheGeometry(pts, 32);
}

/* Long hair falling down the back: a wide, flattened, tapering sheet. */
export function curtainGeometry() {
  const pts = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const r = 0.06 * (1 - 0.35 * t) * Math.sin(Math.PI * Math.min(t * 6, 1) * 0.5) + 0.002;
    pts.push(new THREE.Vector2(r, -t * 0.3));
  }
  pts.reverse();
  return new THREE.LatheGeometry(pts, 40);
}

/* ================= Torso ================= */
/* Lathe from [y, radius] pairs, then sculpted: elliptical cross-section, shoulders,
   chest (bust or pecs), shoulder blades and glutes — all in one surface. */
export function torsoGeometry(list, { sx, sz, bust = false, pecs = false, glutes = 0 }) {
  const curve = new THREE.SplineCurve(list.map(([y, r]) => new THREE.Vector2(r, y)));
  const pts = [new THREE.Vector2(0.0001, list[0][0])];
  curve.getPoints(40).forEach((p) => pts.push(new THREE.Vector2(Math.max(p.x, 0.0001), p.y)));
  pts.push(new THREE.Vector2(0.0001, list[list.length - 1][0]));
  const g = new THREE.LatheGeometry(pts, 48);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * sx;
    const y = pos.getY(i);
    let z = pos.getZ(i) * sz;
    const ax = Math.abs(x);
    const front = smooth(-0.01, 0.06, z);
    if (bust) {
      // two soft, connected curves that sit slightly low and wide, blending into the ribcage
      const s = Math.sign(x) || 1;
      const w = gauss(ax - 0.068, 0.046) * gauss(y - 0.3, y < 0.3 ? 0.052 : 0.04);
      z += 0.05 * w * front;
      x += s * 0.008 * w * front;
      // soft cleavage valley so the two sides read as separate but joined
      z -= 0.008 * gauss(x, 0.014) * gauss(y - 0.31, 0.04) * front;
    }
    if (pecs) z += 0.016 * gauss(ax - 0.07, 0.06) * gauss(y - 0.35, 0.045) * front;
    // shoulder blades and upper back
    z -= 0.01 * gauss(ax - 0.08, 0.05) * gauss(y - 0.33, 0.06) * smooth(0.01, -0.06, z) * -1;
    // glutes
    if (glutes) z -= glutes * gauss(ax - 0.07, 0.06) * gauss(y + 0.06, 0.06) * smooth(0.01, -0.06, z);
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

/* ================= Helmet (head-mannequin form) =================
   A smooth ball for the cranium with flattened side planes, and a jaw block that
   extends down at the front and narrows toward the chin; the back tucks in at the nape.
   stripe = white band over the top (racer). */
export function mannequinGeometry(shellHex, stripe = false) {
  const g = new THREE.SphereGeometry(1, 48, 36);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const shell = new THREE.Color(shellHex);
  const white = new THREE.Color('#f4f6f8');
  const c = new THREE.Color();
  const k = Math.tanh(1.7);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const front = smooth(-0.35, 0.6, z);
    const low = Math.max(0, -y);
    // flat side planes
    let X = Math.sign(x) * 0.09 * Math.tanh(Math.abs(x) * 1.7) / k;
    let Y = y * 0.105;
    let Z = z * 0.112;
    // jaw block: the lower front reaches down and narrows toward the chin
    Y *= 1 + 0.6 * front * (y < 0 ? 1 : 0);
    X *= 1 - 0.3 * low * front;
    Z *= 1 - 0.12 * low * front;
    // nape: the lower back tucks in and up
    if (y < 0 && z < 0) { Z *= 1 - 0.35 * low * smooth(0, -0.8, z); Y *= 1 - 0.25 * smooth(0, -0.8, z); }
    pos.setXYZ(i, X, Y, Z);
    const sw = stripe ? smooth(0.1, 0.06, Math.abs(x)) * smooth(-0.6, -0.2, z < 0 ? y : y + 0.4) : 0;
    c.copy(shell).lerp(white, sw);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

/* ================= Sculpted face (Loomis / planar-head method) =================
   Starts from the head-mannequin form (cranium ball, flat side planes, jaw block) at real
   human size (~23 cm tall, 1/7.5 of body height), then sculpts the features onto the
   front with smooth bumps. Measurements in metres before the final scale:
   top 0.105, chin -0.168; hairline 0.072, brow -0.008, nose base -0.088, chin -0.168
   (equal thirds); eyes at the head's midpoint -0.031; mouth a third of the way from
   nose to chin -0.115; face five eye-widths across (eyes at +-0.034, nose as wide as the gap). */
const S = 0.85; // mannequin -> real head size
const L = { brow: -0.008, eye: -0.031, eyeX: 0.034, nose: -0.088, mouth: -0.115, chin: -0.168 };

function faceRelief(X, Y) {
  const ax = Math.abs(X);
  let d = 0;
  d += 0.006 * gauss(Y - L.brow - 0.004, 0.007) * gauss(X, 0.05); // brow ridge
  d -= 0.009 * gauss(ax - L.eyeX, 0.015) * gauss(Y - L.eye, 0.011); // eye sockets
  d += 0.004 * gauss(ax - 0.045, 0.014) * gauss(Y + 0.055, 0.012); // cheekbones
  // nose: a wedge growing from the bridge to the tip, with nostril wings at the base
  const t = smooth(L.brow, L.nose + 0.006, Y) ;
  const along = Y < L.brow && Y > L.nose - 0.004 ? 1 - (Y - L.nose) / (L.brow - L.nose) : 0;
  d += (0.004 + 0.016 * Math.max(0, along)) * gauss(X, 0.007 + 0.005 * Math.max(0, along)) * smooth(L.brow + 0.01, L.brow - 0.005, Y) * smooth(L.nose - 0.012, L.nose, Y) + 0 * t;
  d += 0.006 * gauss(ax - 0.014, 0.006) * gauss(Y - L.nose - 0.003, 0.006); // nostril wings
  d += 0.006 * gauss(X, 0.03) * gauss(Y - L.mouth, 0.02); // muzzle / mouth barrel
  d += 0.0028 * gauss(X, 0.018) * gauss(Y - L.mouth - 0.006, 0.004); // upper lip
  d += 0.0035 * gauss(X, 0.016) * gauss(Y - L.mouth + 0.007, 0.005); // lower lip
  d -= 0.0018 * gauss(X, 0.02) * gauss(Y - L.mouth, 0.0015); // mouth line
  d += 0.006 * gauss(X, 0.016) * gauss(Y - L.chin - 0.016, 0.011); // chin
  return d;
}

export function sculptedHead(skinHex, gender = 'female') {
  const g = new THREE.SphereGeometry(1, 64, 48);
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const skin = new THREE.Color(skinHex);
  const lip = skin.clone().lerp(new THREE.Color(gender === 'female' ? '#b4505a' : '#9a5a50'), gender === 'female' ? 0.4 : 0.22);
  const brow = skin.clone().lerp(new THREE.Color('#2b1d14'), 0.85);
  const c = new THREE.Color();
  const k = Math.tanh(1.7);
  const jawW = gender === 'male' ? 0.24 : 0.32; // softer, narrower jaw for female
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const front = smooth(-0.35, 0.6, z);
    const low = Math.max(0, -y);
    let X = Math.sign(x) * 0.09 * Math.tanh(Math.abs(x) * 1.7) / k;
    let Y = y * 0.105;
    let Z = z * 0.112;
    Y *= 1 + 0.6 * front * (y < 0 ? 1 : 0);
    X *= 1 - jawW * low * front;
    Z *= 1 - 0.12 * low * front;
    if (y < 0 && z < 0) { Z *= 1 - 0.35 * low * smooth(0, -0.8, z); Y *= 1 - 0.25 * smooth(0, -0.8, z); }
    const fm = smooth(0.25, 0.75, z);
    Z += faceRelief(X, Y) * fm;
    pos.setXYZ(i, X * S, Y * S, Z * S);
    const lipW = gauss(X, 0.016) * gauss(Y - L.mouth, 0.006) * fm;
    const browW = gauss(Math.abs(X) - L.eyeX, 0.012) * gauss(Y - L.brow + Math.pow(Math.abs(X) - L.eyeX, 2) * 6, gender === 'female' ? 0.0018 : 0.0026) * fm;
    c.copy(skin).lerp(lip, Math.min(lipW * 1.3, 1)).lerp(brow, Math.min(browW * 1.6, 0.9));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  // seat the eyes in the sockets and the ears on the side planes
  const surfaceZ = (tx, ty) => {
    let best = Infinity, bz = 0;
    for (let i = 0; i < pos.count; i++) {
      const pz = pos.getZ(i);
      if (pz <= 0) continue;
      const d = (pos.getX(i) - tx) ** 2 + (pos.getY(i) - ty) ** 2;
      if (d < best) { best = d; bz = pz; }
    }
    return bz;
  };
  const eyes = [-1, 1].map((sx) => new THREE.Vector3(sx * L.eyeX * S, L.eye * S, surfaceZ(sx * L.eyeX * S, L.eye * S) - 0.0055));
  const ears = [-1, 1].map((sx) => new THREE.Vector3(sx * 0.087 * S, ((L.brow + L.nose) / 2) * S, -0.018 * S));
  return { geo: g, eyes, ears };
}

/* Same transform as mannequinGeometry, for a single direction (used to lay neon stripes on the shell). */
export function mannequinPoint(x, y, z, lift = 1) {
  const len = Math.hypot(x, y, z);
  x /= len; y /= len; z /= len;
  const k = Math.tanh(1.7);
  const front = smooth(-0.35, 0.6, z);
  const low = Math.max(0, -y);
  let X = Math.sign(x) * 0.09 * Math.tanh(Math.abs(x) * 1.7) / k;
  let Y = y * 0.105;
  let Z = z * 0.112;
  Y *= 1 + 0.6 * front * (y < 0 ? 1 : 0);
  X *= 1 - 0.3 * low * front;
  Z *= 1 - 0.12 * low * front;
  if (y < 0 && z < 0) { Z *= 1 - 0.35 * low * smooth(0, -0.8, z); Y *= 1 - 0.25 * smooth(0, -0.8, z); }
  return new THREE.Vector3(X * lift, Y * lift, Z * lift);
}

/* Neon stripe layouts per helmet, as tubes that hug the shell. */
export function helmetStripes(kind) {
  const tube = (pts, closed = false, r = 0.0022) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), closed ? 64 : 40, r, 5, closed);
  const overTop = (xo) => {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = -0.12 + (i / 40) * (Math.PI + 0.35);
      pts.push(mannequinPoint(xo, Math.sin(t), Math.cos(t), 1.012));
    }
    return pts;
  };
  const band = (yb) => {
    const pts = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push(mannequinPoint(Math.sin(a), yb, Math.cos(a), 1.012));
    }
    return pts;
  };
  switch (kind) {
    case 'racer': return [tube(overTop(-0.14), false, 0.0028), tube(overTop(0.14), false, 0.0028)];
    case 'glow': return [tube(band(-0.08), true, 0.0032), tube(overTop(0)), tube(band(0.42), true, 0.0018)];
    case 'chrome': return [tube(overTop(0), false, 0.0026), tube(band(-0.08), true, 0.0024)];
    default: return [tube(overTop(0), false, 0.0026)];
  }
}
