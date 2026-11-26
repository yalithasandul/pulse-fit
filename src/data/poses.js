/* Keyframed exercise animations for the 3D trainer.

   Angles are in degrees. Conventions:
   - pitch: whole body tips forward (+90 = lying face down, -90 = lying on the back)
   - roll:  whole body tips to its right side (side plank)
   - yaw:   which way the trainer faces the camera (90 = side view)
   - spine: + bends forward, - arches back. twist: rotates the upper body.
   - shoulders/hips: [flex, abduct]. flex + = forward/up (180 = arm overhead), abduct + = out to the side
   - elbows/knees: + = bend
   - x / lift: sideways shift and jump height in metres
   The body is automatically kept on the floor, so poses only describe joint angles.
   - c: support points that must BOTH rest on the floor (e.g. 'hands-knees'). The body is
     tilted automatically until they do, so a pose can never hang in the air. */

/* Support-point pairs: [axis, group A, group B]. Points are named markers on the body. */
export const CONTACTS = {
  'hands-feet': ['pitch', ['lhand', 'rhand'], ['ltoe', 'rtoe']],
  'hands-knees': ['pitch', ['lhand', 'rhand'], ['lknee', 'rknee']],
  'elbows-feet': ['pitch', ['lelbow', 'relbow'], ['ltoe', 'rtoe']],
  'back-feet': ['pitch', ['upperback', 'headback'], ['lheel', 'rheel']], // shoulders + head down, heels down
  'side': ['roll', ['relbow'], ['lheel', 'rheel']],
  'kneel-l': ['pitch', ['lheel'], ['rknee']],
  'lunge-l': ['pitch', ['lheel'], ['rtoe']],
  'feet-wide': ['roll', ['lheel', 'ltoe'], ['rheel', 'rtoe']],
  'lunge-r': ['pitch', ['rheel'], ['ltoe']],
};
const SWAP_C = { 'lunge-l': 'lunge-r', 'lunge-r': 'lunge-l' };

const B = { ls: [0, 8], rs: [0, 8], le: 12, re: 12, lh: [0, 3], rh: [0, 3], lk: 4, rk: 4 };

/* swap left and right (and flip sideways values) */
function mirror(p) {
  const o = { ...p };
  [['ls', 'rs'], ['le', 're'], ['lh', 'rh'], ['lk', 'rk']].forEach(([a, b]) => { o[a] = p[b]; o[b] = p[a]; });
  ['x', 'roll', 'twist'].forEach((k) => { if (p[k] !== undefined) o[k] = -p[k]; });
  if (p.c) o.c = SWAP_C[p.c] || p.c;
  return o;
}
const anim = (yaw, dur, frames) => ({ yaw, dur, frames: frames.map((f) => ({ ...B, ...f })) });

/* ---------- reusable positions ---------- */
const PUSH_UP = { c: 'hands-feet', pitch: 65, ls: [65, 10], rs: [65, 10], le: 0, re: 0, neck: -12, lk: 0, rk: 0, lh: [0, 4], rh: [0, 4] };
const PUSH_DOWN = { ...PUSH_UP, pitch: 80, ls: [25, 32], rs: [25, 32], le: 80, re: 80 };
const QUAD = { c: 'hands-knees', pitch: 85, ls: [100, 8], rs: [100, 8], le: 0, re: 0, lh: [72, 6], rh: [72, 6], lk: 90, rk: 90, neck: -10 };
const SUPINE = { pitch: -90, ls: [0, 14], rs: [0, 14], le: 0, re: 0, lh: [0, 3], rh: [0, 3], lk: 0, rk: 0 };
const HANDS_HEAD = { ls: [150, 48], rs: [150, 48], le: 125, re: 125 };
const SQUAT_LOW = { lh: [105, 12], rh: [105, 12], lk: 112, rk: 112, spine: 38, neck: -18, ls: [122, 8], rs: [122, 8], le: 0, re: 0 };

const LUNGE = { c: 'lunge-l', lh: [88, 4], lk: 96, rh: [-22, 4], rk: 98, ls: [-10, 22], rs: [-10, 22], le: 40, re: 40 };
const STEP_UP = { lh: [8, 4], lk: 10, rh: [-12, 4], rk: 75, ls: [-5, 14], rs: [-5, 14], le: 25, re: 25 };
const HIGH_KNEE = { lh: [90, 3], lk: 95, rh: [-6, 3], rk: 18, ls: [-35, 8], le: 85, rs: [55, 8], re: 85, lift: 0.05 };
const BUTT_KICK = { lh: [8, 3], lk: 125, rh: [0, 3], rk: 8, ls: [-30, 8], le: 85, rs: [45, 8], re: 85, lift: 0.04 };
const CLIMB = { ...PUSH_UP, neck: -5, lh: [128, 4], lk: 125 };
const SKATE = { x: 0.32, roll: -6, lh: [28, 4], lk: 40, rh: [-28, -16], rk: 65, spine: 28, ls: [-25, 12], le: 30, rs: [70, 28], re: 30 };
const DEAD_BUG = { ...SUPINE, ls: [90, 10], rs: [90, 10], lh: [90, 5], rh: [90, 5], lk: 90, rk: 90 };
const BICYCLE = { ...SUPINE, ...HANDS_HEAD, spine: 26, neck: 12, lh: [95, 5], lk: 95, rh: [25, 5], rk: 10, twist: 24 };
const WGS = { lh: [95, 8], lk: 100, rh: [-35, 5], rk: 12, spine: 64, neck: -15, ls: [62, 10], rs: [62, 10], le: 0, re: 0 };
const HIP_FLEX = { c: 'kneel-l', lh: [90, 4], lk: 90, rh: [-8, 4], rk: 82, ls: [-15, 35], rs: [-15, 35], le: 105, re: 105 };
const SIDE_LUNGE = { c: 'feet-wide', lh: [70, 30], lk: 95, rh: [0, 38], rk: 0, spine: 32, neck: -14, ls: [70, 10], rs: [70, 10], le: 40, re: 40 };
const PIKE = { c: 'hands-feet', pitch: 125, lh: [95, 4], rh: [95, 4], lk: 0, rk: 0, ls: [172, 12], rs: [172, 12], le: 0, re: 0, neck: -10 };
const BIRD = { ...QUAD, ls: [172, 8], le: 0, rh: [-5, 4], rk: 0, neck: -16 };
const RUSSIAN = { pitch: -48, lh: [85, 10], rh: [85, 10], lk: 85, rk: 85, ls: [55, 10], rs: [55, 10], le: 95, re: 95, twist: 38, spine: 12, neck: 10 };
const BEAR = { ...QUAD, c: 'hands-feet', lk: 95, rk: 95, lh: [80, 6], rh: [80, 6] };
const SIDE_PLANK = { c: 'side', roll: 76, rs: [0, 82], re: 90, ls: [0, 100], le: 4, lh: [0, 0], rh: [0, 0], lk: 0, rk: 0 };

export const animations = {
  idle: anim(20, 3.2, [{}, { spine: -2, ls: [0, 10], rs: [0, 10] }]),

  squat: anim(55, 2.6, [{}, SQUAT_LOW]),
  pushup: anim(90, 2.2, [PUSH_UP, PUSH_DOWN]),
  kneePushup: anim(90, 2.2, [
    { ...PUSH_UP, c: 'hands-knees', pitch: 50, ls: [62, 10], rs: [62, 10], lk: 125, rk: 125 },
    { ...PUSH_DOWN, c: 'hands-knees', pitch: 74, lk: 115, rk: 115 },
  ]),
  // the stepping foot lifts on the way back and forward, so it never slides along the floor
  lunge: anim(90, 5.6, [{}, STEP_UP, LUNGE, STEP_UP, {}, mirror(STEP_UP), mirror(LUNGE), mirror(STEP_UP)]),
  glute: anim(90, 2.6, [
    { ...SUPINE, c: 'back-feet', lh: [50, 8], rh: [50, 8], lk: 100, rk: 100 },
    { ...SUPINE, c: 'back-feet', pitch: -118, lh: [4, 8], rh: [4, 8], lk: 100, rk: 100 },
  ]),
  superman: anim(90, 3, [
    { pitch: 90, ls: [175, 15], rs: [175, 15], le: 0, re: 0, lh: [0, 5], rh: [0, 5], lk: 0, rk: 0 },
    { pitch: 90, spine: -14, neck: -8, ls: [195, 15], rs: [195, 15], le: 0, re: 0, lh: [-16, 5], rh: [-16, 5], lk: 0, rk: 0 },
  ]),
  // hands stay on a bench 45 cm high, feet on the floor
  dip: { ...anim(90, 2.4, [
    { lh: [68, 5], rh: [68, 5], lk: 8, rk: 8, ls: [-22, 12], rs: [-22, 12], le: 0, re: 0 },
    { lh: [82, 5], rh: [82, 5], lk: 4, rk: 4, ls: [-62, 12], rs: [-62, 12], le: 85, re: 85 },
  ]), anchor: 0.45, prop: 'bench' },
  wallsit: { prop: 'wall', ...anim(90, 3, [
    { lh: [90, 8], rh: [90, 8], lk: 90, rk: 90, spine: -4, ls: [0, 12], rs: [0, 12] },
    { lh: [90, 8], rh: [90, 8], lk: 90, rk: 90, spine: -2, ls: [0, 14], rs: [0, 14] },
  ]) },
  jacks: anim(0, 1.0, [{}, { ls: [0, 165], rs: [0, 165], le: 6, re: 6, lh: [0, 15], rh: [0, 15], lift: 0.09 }]),
  highknees: anim(30, 0.7, [HIGH_KNEE, mirror(HIGH_KNEE)]),
  climbers: anim(90, 0.9, [CLIMB, mirror(CLIMB)]),
  burpee: anim(65, 3.6, [
    {},
    SQUAT_LOW,
    { ...SQUAT_LOW, spine: 70, ls: [72, 8], rs: [72, 8] },
    PUSH_UP,
    { ...SQUAT_LOW, spine: 70, ls: [72, 8], rs: [72, 8] },
    { ls: [175, 15], rs: [175, 15], le: 0, re: 0, lift: 0.28 },
  ]),
  skater: anim(25, 1.6, [SKATE, { lift: 0.14, spine: 15 }, mirror(SKATE), { lift: 0.14, spine: 15 }]),
  butt: anim(25, 0.6, [BUTT_KICK, mirror(BUTT_KICK)]),
  plank: anim(90, 3, [
    { c: 'elbows-feet', pitch: 78, ls: [78, 8], rs: [78, 8], le: 90, re: 90, neck: -6, lk: 0, rk: 0 },
    { c: 'elbows-feet', pitch: 78, spine: 2, ls: [78, 8], rs: [78, 8], le: 90, re: 90, neck: -6, lk: 0, rk: 0 },
  ]),
  sideplank: anim(0, 3, [SIDE_PLANK, { ...SIDE_PLANK, roll: 68 }]),
  deadbug: anim(90, 4, [DEAD_BUG, { ...DEAD_BUG, ls: [170, 10], rh: [18, 5], rk: 4 }, DEAD_BUG, mirror({ ...DEAD_BUG, ls: [170, 10], rh: [18, 5], rk: 4 })]),
  crunch: anim(90, 2.4, [
    { ...SUPINE, ...HANDS_HEAD, lh: [50, 8], rh: [50, 8], lk: 100, rk: 100 },
    { ...SUPINE, ...HANDS_HEAD, lh: [50, 8], rh: [50, 8], lk: 100, rk: 100, spine: 32, neck: 14 },
  ]),
  bicycle: anim(70, 1.6, [BICYCLE, mirror(BICYCLE)]),
  legraise: anim(90, 3, [{ ...SUPINE, lh: [5, 3], rh: [5, 3] }, { ...SUPINE, lh: [85, 3], rh: [85, 3] }]),
  catcow: anim(90, 4, [{ ...QUAD, spine: 22, neck: 25 }, { ...QUAD, spine: -16, neck: -28 }]),
  worldgreatest: anim(70, 4.5, [WGS, { ...WGS, twist: 70, ls: [0, 95], le: 0, neck: -25 }]),
  hipflexor: anim(90, 4, [HIP_FLEX, { ...HIP_FLEX, rh: [-22, 4], rk: 70, lh: [100, 4], lk: 78, spine: -6 }]),
  hamstring: anim(90, 4, [
    { lh: [90, 8], rh: [90, 8], lk: 0, rk: 0, ls: [60, 10], rs: [60, 10], le: 10, re: 10 },
    { pitch: 35, lh: [125, 8], rh: [125, 8], lk: 0, rk: 0, spine: 12, neck: 5, ls: [75, 10], rs: [75, 10], le: 5, re: 5 },
  ]),
  childpose: anim(90, 4, [
    { c: 'hands-knees', pitch: 95, lh: [160, 12], rh: [160, 12], lk: 170, rk: 170, ls: [175, 15], rs: [175, 15], le: 0, re: 0 },
    { c: 'hands-knees', pitch: 95, spine: -4, lh: [160, 12], rh: [160, 12], lk: 170, rk: 170, ls: [178, 15], rs: [178, 15], le: 0, re: 0 },
  ]),
  thoracic: anim(60, 4, [
    { ...QUAD, twist: 35, spine: 10, rs: [72, -55], re: 0 },
    { ...QUAD, twist: -40, rs: [40, 120], re: 0 },
  ]),
  sumo: anim(20, 2.6, [
    { lh: [0, 24], rh: [0, 24], ls: [45, 12], rs: [45, 12], le: 95, re: 95 },
    { lh: [92, 38], rh: [92, 38], lk: 100, rk: 100, spine: 18, neck: -12, ls: [55, 12], rs: [55, 12], le: 95, re: 95 },
  ]),
  jumpsquat: anim(45, 1.6, [SQUAT_LOW, { ls: [-20, 15], rs: [-20, 15], le: 10, re: 10, lift: 0.22 }]),
  calf: anim(90, 1.6, [{ ls: [0, 10], rs: [0, 10] }, { ls: [0, 10], rs: [0, 10], toe: 35 }]),
  sidelunge: anim(0, 3.6, [{ lh: [0, 22], rh: [0, 22] }, SIDE_LUNGE, { lh: [0, 22], rh: [0, 22] }, mirror(SIDE_LUNGE)]),
  widepush: anim(60, 2.2, [{ ...PUSH_UP, ls: [65, 32], rs: [65, 32] }, { ...PUSH_DOWN, ls: [30, 60], rs: [30, 60], le: 85, re: 85 }]),
  pike: anim(90, 2.4, [PIKE, { ...PIKE, ls: [150, 12], rs: [150, 12], le: 85, re: 85, neck: 5 }]),
  birddog: anim(90, 4, [QUAD, BIRD, QUAD, mirror(BIRD)]),
  flutter: anim(90, 0.8, [{ ...SUPINE, lh: [28, 4], rh: [10, 4] }, { ...SUPINE, lh: [10, 4], rh: [28, 4] }]),
  russian: anim(60, 1.8, [RUSSIAN, { ...RUSSIAN, twist: -38 }]),
  cobra: anim(90, 4, [
    { pitch: 90, lh: [0, 5], rh: [0, 5], lk: 0, rk: 0, ls: [25, 18], rs: [25, 18], le: 100, re: 100, neck: -5 },
    { pitch: 90, spine: -38, neck: -18, lh: [0, 5], rh: [0, 5], lk: 0, rk: 0, ls: [30, 18], rs: [30, 18], le: 35, re: 35 },
  ]),
  kickback: anim(90, 1.8, [QUAD, { ...QUAD, lh: [-25, 4], lk: 90 }, QUAD, { ...QUAD, rh: [-25, 4], rk: 90 }]),
  plankjack: anim(55, 0.9, [PUSH_UP, { ...PUSH_UP, lh: [0, 22], rh: [0, 22] }]),
  toetouch: anim(90, 3.6, [{}, { spine: 70, lh: [32, 3], rh: [32, 3], lk: 8, rk: 8, ls: [100, 6], rs: [100, 6], le: 0, re: 0, neck: 10 }]),
  bear: anim(90, 3, [BEAR, { ...BEAR, spine: 3, neck: -14 }]),
  shoulder: anim(0, 1.6, [
    { ls: [18, 90], rs: [18, 90], le: 0, re: 0 },
    { ls: [0, 102], rs: [0, 102], le: 0, re: 0 },
    { ls: [-18, 90], rs: [-18, 90], le: 0, re: 0 },
    { ls: [0, 78], rs: [0, 78], le: 0, re: 0 },
  ]),
};

/* ---------- sampling ---------- */
const KEYS = ['pitch', 'roll', 'x', 'lift', 'spine', 'twist', 'neck', 'le', 're', 'lk', 'rk', 'toe'];
const PAIRS = ['ls', 'rs', 'lh', 'rh'];
const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);

/* Returns a flat pose { key: value } at time t (seconds), looping smoothly. */
export function samplePose(a, t) {
  const n = a.frames.length;
  const seg = a.dur / n;
  const u = ((t % a.dur) + a.dur) % a.dur;
  const i = Math.floor(u / seg) % n;
  const f = ease((u - i * seg) / seg);
  const A = a.frames[i];
  const Bf = a.frames[(i + 1) % n];
  const out = { yaw: a.yaw, anchor: a.anchor, prop: a.prop, c: f < 0.5 ? (A.c || Bf.c) : (Bf.c || A.c) };
  out.cw = A.c && Bf.c ? 1 : A.c ? 1 - f : Bf.c ? f : 0; // fades in/out when moving to or from the floor
  for (const k of KEYS) out[k] = (A[k] ?? 0) + ((Bf[k] ?? 0) - (A[k] ?? 0)) * f;
  for (const k of PAIRS) {
    out[k + '0'] = A[k][0] + (Bf[k][0] - A[k][0]) * f;
    out[k + '1'] = A[k][1] + (Bf[k][1] - A[k][1]) * f;
  }
  return out;
}
