/* Exercise library. Instructions are standard coaching cues for common
   bodyweight movements. Timings are sensible beginner/intermediate defaults. */

export const categories = {
  Strength: { accent: '#ff5a36', word: 'LIFT', model: 'dumbbell' },
  Cardio: { accent: '#ff2e88', word: 'MOVE', model: 'rope' },
  Core: { accent: '#9be22d', word: 'CORE', model: 'ball' },
  Mobility: { accent: '#22c7ff', word: 'FLOW', model: 'kettlebell' },
  Custom: { accent: '#b18cff', word: 'MINE', model: 'dumbbell', hidden: true },
};

export const exercises = {
  squat: { name: 'Bodyweight squat', cue: 'Feet shoulder-width, sit hips back and down, knees track over toes, chest up.' },
  pushup: { name: 'Push-up', cue: 'Hands under shoulders, body in one straight line, lower chest to just above the floor.' },
  kneePushup: { name: 'Knee push-up', cue: 'Knees down, hips in line with shoulders, lower chest between hands.' },
  lunge: { name: 'Reverse lunge', cue: 'Step back, lower until both knees bend about 90°, push through the front heel.' },
  glute: { name: 'Glute bridge', cue: 'Lie on your back, feet flat, squeeze glutes to lift hips into a straight line.' },
  superman: { name: 'Superman', cue: 'Lie face down, arms overhead. Lift arms, chest and legs a few centimetres, squeeze, lower slowly.' },
  dip: { name: 'Chair dip', cue: 'Hands on a stable chair edge, lower until elbows reach 90°, press back up.' },
  wallsit: { name: 'Wall sit', cue: 'Back flat on the wall, thighs parallel to the floor, hold steady.' },
  jacks: { name: 'Jumping jacks', cue: 'Jump feet out while raising arms overhead, land softly, repeat.' },
  highknees: { name: 'High knees', cue: 'Run on the spot driving knees to hip height, stay on the balls of your feet.' },
  climbers: { name: 'Mountain climbers', cue: 'From a high plank, drive knees to chest one at a time, hips low.' },
  burpee: { name: 'Burpee', cue: 'Squat, hands down, jump feet back to plank, jump feet in, jump up.' },
  skater: { name: 'Skater hops', cue: 'Leap side to side, landing on one foot, swing arms for balance.' },
  butt: { name: 'Butt kicks', cue: 'Jog on the spot, heels kick up toward your glutes.' },
  plank: { name: 'Forearm plank', cue: 'Elbows under shoulders, brace your stomach, body in one line, breathe.' },
  sideplank: { name: 'Side plank', cue: 'Elbow under shoulder, stack feet, lift hips high. Switch sides halfway.' },
  deadbug: { name: 'Dead bug', cue: 'On your back, lower opposite arm and leg slowly, keep lower back pressed down.' },
  crunch: { name: 'Crunch', cue: 'Knees bent, curl shoulders off the floor using your abs, not your neck.' },
  bicycle: { name: 'Bicycle crunch', cue: 'Bring elbow toward opposite knee while extending the other leg.' },
  legraise: { name: 'Lying leg raise', cue: 'Legs straight, lift to vertical and lower slowly without arching your back.' },
  catcow: { name: 'Cat–cow', cue: 'On hands and knees, round your spine up, then let it dip, moving with your breath.' },
  worldgreatest: { name: 'Lunge with twist', cue: 'Deep lunge, hand down inside the front foot, rotate the other arm to the sky.' },
  hipflexor: { name: 'Hip flexor stretch', cue: 'Half-kneel, tuck the pelvis, shift forward gently. Switch sides halfway.' },
  hamstring: { name: 'Hamstring stretch', cue: 'Sit tall, one leg straight, hinge forward from the hips. Switch halfway.' },
  childpose: { name: "Child's pose", cue: 'Knees wide, sit back on heels, arms long in front, breathe slowly.' },
  thoracic: { name: 'Thread the needle', cue: 'On hands and knees, slide one arm under the body and rotate. Switch halfway.' },
  shoulder: { name: 'Arm circles', cue: 'Arms straight out, make slow controlled circles, then reverse direction.' },

  sumo: { name: 'Sumo squat', cue: 'Feet wide, toes turned out, sit straight down keeping knees pushed out over the toes.' },
  jumpsquat: { name: 'Jump squat', cue: 'Squat down, then jump straight up. Land softly and sink straight into the next squat.' },
  calf: { name: 'Calf raise', cue: 'Stand tall, rise onto the balls of your feet, pause at the top, lower slowly.' },
  sidelunge: { name: 'Side lunge', cue: 'Step wide, bend one knee and sit the hips back, other leg straight. Alternate sides.' },
  widepush: { name: 'Wide push-up', cue: 'Hands wider than shoulders, body straight, lower your chest between the hands.' },
  pike: { name: 'Pike push-up', cue: 'Hips high in an upside-down V, bend the elbows to bring your head toward the floor.' },
  birddog: { name: 'Bird dog', cue: 'On hands and knees, reach one arm forward and the opposite leg back, hold, switch.' },
  flutter: { name: 'Flutter kicks', cue: 'On your back, legs straight and low, kick them up and down in small quick moves.' },
  russian: { name: 'Russian twist', cue: 'Sit leaning back with knees bent, rotate your chest side to side, keep the back long.' },
  cobra: { name: 'Cobra stretch', cue: 'Lie face down, hands under shoulders, gently press the chest up keeping hips down.' },
  kickback: { name: 'Donkey kick', cue: 'On hands and knees, keep the knee bent and push one foot up toward the ceiling.' },
  plankjack: { name: 'Plank jacks', cue: 'From a high plank, jump the feet wide and back together, keeping hips level.' },
  toetouch: { name: 'Standing toe reach', cue: 'Stand tall, soft knees, hinge forward and reach down toward your toes. Breathe.' },
  bear: { name: 'Bear hold', cue: 'On hands and toes with knees bent, lift the knees 3 cm off the floor and hold still.' },
};

/* Muscle group and difficulty (1 easy, 2 medium, 3 hard) for every exercise. Used to make a
   move easier or harder, and to swap it for a different move that trains the same thing. */
export const exerciseMeta = {
  kneePushup: ['push', 1], pushup: ['push', 2], widepush: ['push', 2], dip: ['push', 2], pike: ['push', 3],
  calf: ['legs', 1], squat: ['legs', 1], sumo: ['legs', 1], lunge: ['legs', 2], sidelunge: ['legs', 2], wallsit: ['legs', 2], jumpsquat: ['legs', 3],
  glute: ['glutes', 1], kickback: ['glutes', 1], superman: ['glutes', 2],
  jacks: ['cardio', 1], butt: ['cardio', 1], highknees: ['cardio', 2], plankjack: ['cardio', 2], skater: ['cardio', 2], climbers: ['cardio', 2], burpee: ['cardio', 3],
  deadbug: ['core', 1], crunch: ['core', 1], bear: ['core', 1], birddog: ['core', 1], plank: ['core', 2], flutter: ['core', 2], bicycle: ['core', 2],
  russian: ['core', 2], sideplank: ['core', 3], legraise: ['core', 3],
  shoulder: ['mobility', 1], catcow: ['mobility', 1], childpose: ['mobility', 1], toetouch: ['mobility', 1], cobra: ['mobility', 1],
  hamstring: ['mobility', 2], hipflexor: ['mobility', 2], thoracic: ['mobility', 2], worldgreatest: ['mobility', 3],
};
export const LEVEL_NAME = ['', 'Easy', 'Medium', 'Hard'];
const sameGroup = (id) => Object.keys(exerciseMeta).filter((x) => x !== id && exerciseMeta[x][0] === exerciseMeta[id]?.[0]);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
/* closest move in the same group that is one step easier (-1) or harder (+1) */
export function variant(id, dir) {
  const lv = exerciseMeta[id]?.[1] ?? 2;
  for (let d = 1; d <= 2; d++) {
    const opts = sameGroup(id).filter((x) => exerciseMeta[x][1] === lv + dir * d);
    if (opts.length) return pick(opts);
  }
  return null;
}
/* a different move for the same muscles, similar difficulty */
export function swapFor(id, avoid = []) {
  const lv = exerciseMeta[id]?.[1] ?? 2;
  const g = sameGroup(id).filter((x) => !avoid.includes(x));
  const near = g.filter((x) => Math.abs(exerciseMeta[x][1] - lv) <= 1);
  return pick(near.length ? near : g.length ? g : [id]);
}

/* Each block: [exerciseId, workSeconds]. Rest is per workout. */
export const workouts = [
  {
    id: 'full-body-strength', name: 'Full Body Strength', category: 'Strength', level: 'Beginner',
    desc: 'Squat, push, hinge and pull with no equipment — the foundation for everything else.',
    rest: 20, rounds: 2,
    blocks: [['squat', 40], ['kneePushup', 30], ['glute', 40], ['superman', 40], ['lunge', 40], ['plank', 30]],
  },
  {
    id: 'upper-power', name: 'Upper Body Push', category: 'Strength', level: 'Intermediate',
    desc: 'Chest, shoulders and triceps using push-ups and chair dips.',
    rest: 25, rounds: 3,
    blocks: [['pushup', 40], ['dip', 35], ['shoulder', 30], ['kneePushup', 35]],
  },
  {
    id: 'leg-day', name: 'Legs & Glutes', category: 'Strength', level: 'Intermediate',
    desc: 'Lunges, squats, bridges and a wall-sit finisher for strong legs.',
    rest: 20, rounds: 3,
    blocks: [['squat', 45], ['lunge', 45], ['glute', 40], ['wallsit', 40]],
  },
  {
    id: 'hiit-15', name: 'HIIT Burner', category: 'Cardio', level: 'Intermediate',
    desc: 'Short, hard intervals to lift your heart rate fast. Low-impact swaps welcome.',
    rest: 15, rounds: 3,
    blocks: [['jacks', 35], ['climbers', 30], ['skater', 30], ['burpee', 25]],
  },
  {
    id: 'cardio-starter', name: 'Cardio Starter', category: 'Cardio', level: 'Beginner',
    desc: 'Gentle, steady intervals to build stamina without burpees.',
    rest: 20, rounds: 2,
    blocks: [['jacks', 30], ['highknees', 30], ['butt', 30], ['skater', 30], ['jacks', 30]],
  },
  {
    id: 'core-blast', name: 'Core Builder', category: 'Core', level: 'Beginner',
    desc: 'Planks, dead bugs and crunches for a stable, strong midsection.',
    rest: 15, rounds: 2,
    blocks: [['plank', 30], ['deadbug', 40], ['crunch', 35], ['sideplank', 40], ['bicycle', 35]],
  },
  {
    id: 'abs-advanced', name: 'Abs Challenge', category: 'Core', level: 'Advanced',
    desc: 'Longer holds and leg raises for experienced trainees.',
    rest: 15, rounds: 3,
    blocks: [['legraise', 40], ['bicycle', 45], ['plank', 60], ['climbers', 30]],
  },
  {
    id: 'morning-flow', name: 'Morning Mobility', category: 'Mobility', level: 'Beginner',
    desc: 'Wake up stiff joints: spine, hips and shoulders in ten easy minutes.',
    rest: 10, rounds: 1,
    blocks: [['catcow', 60], ['shoulder', 45], ['worldgreatest', 60], ['thoracic', 60], ['hipflexor', 60], ['childpose', 60]],
  },
  {
    id: 'desk-reset', name: 'Desk Reset Stretch', category: 'Mobility', level: 'Beginner',
    desc: 'Undo hours of sitting: open hips, hamstrings and upper back.',
    rest: 10, rounds: 1,
    blocks: [['hipflexor', 60], ['hamstring', 60], ['thoracic', 60], ['catcow', 45], ['childpose', 60]],
  },
];

/* Total seconds including rests between every block (no rest after the last). */
export function duration(w) {
  const work = w.blocks.reduce((s, [, t]) => s + t, 0) * w.rounds;
  const steps = w.blocks.length * w.rounds;
  return work + w.rest * (steps - 1);
}
export const minutes = (w) => Math.round(duration(w) / 60);

/* Flatten a workout into a play-list of work and rest steps. */
export function buildSteps(w) {
  const steps = [];
  for (let r = 0; r < w.rounds; r++) {
    w.blocks.forEach(([id, secs], i) => {
      steps.push({ type: 'work', id, secs, round: r + 1, ...exercises[id] });
      const last = r === w.rounds - 1 && i === w.blocks.length - 1;
      if (!last && w.rest > 0) steps.push({ type: 'rest', secs: w.rest, round: r + 1, name: 'Rest' });
    });
  }
  return steps;
}

export const accentOf = (w) => categories[w.category].accent;

/* Hero carousel: one featured item per category. */
export const featured = Object.entries(categories).filter(([, c]) => !c.hidden).map(([cat, c]) => {
  const w = workouts.find((x) => x.category === cat);
  return { ...w, accent: c.accent, word: c.word, model: c.model };
});
