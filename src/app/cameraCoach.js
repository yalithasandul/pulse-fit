/* Camera coach logic: on-device pose tracking (rep counting) and hand-gesture commands,
   using Google's MediaPipe Tasks. The library and models are only downloaded the first
   time the camera is switched on; video never leaves the device. */

const VERSION = '0.10.14';
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`;
const POSE_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const GESTURE_MODEL = 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';

let loading = null;
/* Loads both detectors once and shares them. */
export function loadDetectors() {
  if (!loading) {
    loading = (async () => {
      const vision = await import('@mediapipe/tasks-vision');
      const files = await vision.FilesetResolver.forVisionTasks(WASM);
      const make = (delegate) => Promise.all([
        vision.PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: POSE_MODEL, delegate }, runningMode: 'VIDEO', numPoses: 1,
        }),
        vision.GestureRecognizer.createFromOptions(files, {
          baseOptions: { modelAssetPath: GESTURE_MODEL, delegate }, runningMode: 'VIDEO', numHands: 1,
        }),
      ]);
      let pose, gesture;
      try { [pose, gesture] = await make('GPU'); } catch { [pose, gesture] = await make('CPU'); }
      return { pose, gesture };
    })();
    loading.catch(() => { loading = null; }); // allow a retry after a failure
  }
  return loading;
}

/* ---------- body landmarks ---------- */
const L = { sh: [11, 12], el: [13, 14], wr: [15, 16], hip: [23, 24], kn: [25, 26], an: [27, 28] };
function angle(a, b, c) {
  const v1x = a.x - b.x, v1y = a.y - b.y, v2x = c.x - b.x, v2y = c.y - b.y;
  const d = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
  return d ? (Math.acos(Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / d))) * 180) / Math.PI : 180;
}
/* use whichever side the camera sees better */
function side(lm) {
  const vis = (i) => lm[i]?.visibility ?? 0;
  const left = vis(11) + vis(13) + vis(23) + vis(25) + vis(27);
  const right = vis(12) + vis(14) + vis(24) + vis(26) + vis(28);
  return left >= right ? 0 : 1;
}
const P = (lm, part, s) => lm[L[part][s]];

/* How each exercise is measured.
   rep:  a signal that goes below `low` then back above `high` = one rep
   alt:  alternating left/right movement, each side counts
   hold: time spent in position */
const RULES = {
  squat: { type: 'rep', joints: 'knee', low: 110, high: 155 },
  lunge: { type: 'rep', joints: 'knee', low: 110, high: 155 },
  burpee: { type: 'rep', joints: 'knee', low: 100, high: 155 },
  pushup: { type: 'rep', joints: 'elbow', low: 100, high: 150 },
  kneePushup: { type: 'rep', joints: 'elbow', low: 100, high: 150 },
  dip: { type: 'rep', joints: 'elbow', low: 105, high: 150 },
  glute: { type: 'rep', joints: 'hipOpen', low: 140, high: 160, invert: true },
  crunch: { type: 'rep', joints: 'hip', low: 110, high: 125 },
  legraise: { type: 'rep', joints: 'hip', low: 120, high: 155 },
  superman: { type: 'rep', joints: 'hipOpen', low: 168, high: 176, invert: true },
  jacks: { type: 'rep', joints: 'jacks' },
  highknees: { type: 'alt', joints: 'kneeLift' },
  climbers: { type: 'alt', joints: 'kneeLift' },
  butt: { type: 'alt', joints: 'heel' },
  skater: { type: 'alt', joints: 'kneeLift' },
  bicycle: { type: 'alt', joints: 'kneeLift' },
  deadbug: { type: 'alt', joints: 'kneeLift' },
  sumo: { type: 'rep', joints: 'knee', low: 115, high: 155 },
  jumpsquat: { type: 'rep', joints: 'knee', low: 110, high: 155 },
  sidelunge: { type: 'rep', joints: 'knee', low: 115, high: 155 },
  widepush: { type: 'rep', joints: 'elbow', low: 100, high: 150 },
  pike: { type: 'rep', joints: 'elbow', low: 105, high: 150 },
  plankjack: { type: 'rep', joints: 'jacks' },
  flutter: { type: 'alt', joints: 'kneeLift' },
  shoulder: { type: 'hold' },
  plank: { type: 'hold' }, sideplank: { type: 'hold' }, wallsit: { type: 'hold' },
  catcow: { type: 'hold' }, worldgreatest: { type: 'hold' }, hipflexor: { type: 'hold' },
  hamstring: { type: 'hold' }, childpose: { type: 'hold' }, thoracic: { type: 'hold' },
};
export const ruleFor = (id) => RULES[id] || { type: 'hold' };

function signal(lm, joints, s) {
  switch (joints) {
    case 'knee': return angle(P(lm, 'hip', s), P(lm, 'kn', s), P(lm, 'an', s));
    case 'elbow': return angle(P(lm, 'sh', s), P(lm, 'el', s), P(lm, 'wr', s));
    case 'hip': case 'hipOpen': return angle(P(lm, 'sh', s), P(lm, 'hip', s), P(lm, 'kn', s));
    default: return 0;
  }
}

/* Rep counter with hysteresis so jitter never double-counts. */
export function createCounter(id) {
  const rule = ruleFor(id);
  const st = { reps: 0, phase: 'up', holdMs: 0, lastT: 0, lastSide: null, cue: '' };
  return {
    rule,
    update(lm, t) {
      const dt = st.lastT ? Math.min(t - st.lastT, 200) : 0;
      st.lastT = t;
      if (!lm) { st.cue = 'Step back so your whole body is in view'; return st; }
      const key = [11, 12, 23, 24, 25, 26];
      const seen = key.filter((i) => (lm[i]?.visibility ?? 0) > 0.5).length;
      if (seen < 4) { st.cue = 'Step back so your whole body is in view'; return st; }
      st.cue = '';
      const s = side(lm);
      if (rule.type === 'hold') {
        st.holdMs += dt;
        return st;
      }
      if (rule.joints === 'jacks') {
        const wristsUp = lm[15].y < lm[11].y && lm[16].y < lm[12].y;
        const feetApart = Math.abs(lm[27].x - lm[28].x) > Math.abs(lm[23].x - lm[24].x) * 1.6;
        if (st.phase === 'up' && wristsUp && feetApart) st.phase = 'down';
        else if (st.phase === 'down' && !wristsUp && !feetApart) { st.phase = 'up'; st.reps++; }
        return st;
      }
      if (rule.type === 'alt') {
        // a knee (or heel) rises clearly above its resting line
        const lift = (k) => (rule.joints === 'heel'
          ? lm[L.an[k]].y < lm[L.kn[k]].y + 0.02
          : lm[L.kn[k]].y < lm[L.hip[k]].y + Math.abs(lm[L.hip[k]].y - lm[L.kn[k]].y) * 0.25 + 0.03);
        const up = lift(0) ? 0 : lift(1) ? 1 : null;
        if (up !== null && up !== st.lastSide) { st.reps++; st.lastSide = up; }
        if (up === null && st.lastSide !== null && st.phase !== 'rest') st.phase = 'rest';
        return st;
      }
      const v = signal(lm, rule.joints, s);
      const low = rule.invert ? v > rule.high : v < rule.low;
      const high = rule.invert ? v < rule.low : v > rule.high;
      if (st.phase === 'up' && low) st.phase = 'down';
      else if (st.phase === 'down' && high) { st.phase = 'up'; st.reps++; }
      return st;
    },
  };
}

/* Gesture -> command, only after the same gesture is seen several frames in a row. */
const COMMANDS = { Thumb_Up: 'next', Open_Palm: 'pause', Thumb_Down: 'prev' };
export function createGestureFilter() {
  let last = null, count = 0, cooldownUntil = 0;
  return (name, score, t) => {
    if (t < cooldownUntil || !COMMANDS[name] || score < 0.6) { if (!COMMANDS[name]) { last = null; count = 0; } return null; }
    count = name === last ? count + 1 : 1;
    last = name;
    if (count >= 4) { count = 0; cooldownUntil = t + 1800; return COMMANDS[name]; }
    return null;
  };
}

/* Skeleton lines for drawing. */
export const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
