import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { buildSteps, exercises, exerciseMeta, variant, swapFor, LEVEL_NAME } from '../data/workouts';
import { logWorkout, useStore, allWorkouts, accentFor, saveSession, clearSession, getState, addLog, grantRewards, updateSettings, setTweak, resetTweak } from './store';
import { Diamond, ChestModal, ChestIcon } from './Locker';
import { DEFAULT_BODY, caloriesBurned } from '../data/body';
import { useTheme } from '../context/ThemeContext';
import TrainerStage from './TrainerStage';

import { IconPlay, IconPause, IconSkip, IconBack, IconClose, IconCheck } from '../components/ui/Icons';

const CameraCoach = lazy(() => import('./CameraCoach'));

const READY_SECS = 5;
const R = 120;
const CIRC = 2 * Math.PI * R;

/* ---------- audio cues (generated with WebAudio, no files) ---------- */
let ctx;
function beep(freq = 880, ms = 120) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + ms / 1000 + 0.02);
  } catch { /* audio not available */ }
}
function say(text) {
  try {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.05;
    speechSynthesis.speak(u);
  } catch { /* ignore */ }
}

function useWakeLock(active) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock;
    let cancelled = false;
    const get = () => navigator.wakeLock.request('screen').then((l) => { if (cancelled) l.release(); else lock = l; }).catch(() => {});
    get();
    const onVis = () => document.visibilityState === 'visible' && get();
    document.addEventListener('visibilitychange', onVis);
    return () => { cancelled = true; lock?.release().catch(() => {}); document.removeEventListener('visibilitychange', onVis); };
  }, [active]);
}

export default function Player() {
  const { id } = useParams();
  const { custom, tweaks } = useStore();
  const base = allWorkouts(custom).find((w) => w.id === id);
  const workout = base && tweaks[id] ? { ...base, blocks: tweaks[id], tweaked: true } : base;
  if (!workout) {
    return (
      <div className="app-empty">
        <h2>Workout not found</h2>
        <Link to="/app/workouts" className="btn">Choose a workout</Link>
      </div>
    );
  }
  return <Session workout={workout} />;
}

function Session({ workout }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { settings } = useStore();
  const { setAccent } = useTheme();
  const steps = useMemo(() => buildSteps(workout), [workout]);
  const accent = accentFor(workout);

  // resume from a saved point when opened with ?resume=1
  const saved = useMemo(() => {
    const s = getState().session;
    return params.get('resume') && s && s.workoutId === workout.id && s.index < steps.length ? s : null;
  }, [params, workout.id, steps.length]);

  const [phase, setPhase] = useState(saved ? 'run' : 'intro'); // intro | ready | run | done
  const [index, setIndex] = useState(saved?.index ?? 0);
  const [left, setLeft] = useState(saved?.left ?? READY_SECS);
  const [paused, setPaused] = useState(!!saved);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const worked = useRef(saved?.worked ?? 0);
  const logged = useRef(false);
  const [rewards, setRewards] = useState(null);

  useEffect(() => setAccent(accent), [accent, setAccent]);
  useWakeLock((phase === 'ready' || phase === 'run') && !paused);

  const step = steps[index];
  const total = phase === 'ready' ? READY_SECS : step?.secs || 1;
  const next = steps.slice(index + 1).find((s) => s.type === 'work');
  const workSteps = steps.filter((s) => s.type === 'work').length;
  const workDone = steps.slice(0, index).filter((s) => s.type === 'work').length;

  const cue = useCallback((s, i) => {
    if (!s || !settings.voice) return;
    say(s.type === 'rest' ? `Rest. Next: ${steps[i + 1]?.name || ''}` : s.name);
  }, [settings.voice, steps]);

  const finish = useCallback(() => {
    setPhase('done');
    clearSession();
    if (settings.sound) { beep(660, 150); setTimeout(() => beep(990, 260), 180); }
    if (settings.voice) say('Workout complete. Great job!');
    if (!logged.current) {
      logged.current = true;
      logWorkout({ workoutId: workout.id, name: workout.name, category: workout.category, secs: Math.round(worked.current), completed: true });
      setRewards(grantRewards(worked.current / 60));
    }
  }, [settings.sound, settings.voice, workout]);

  const goTo = useCallback((i) => {
    if (i >= steps.length) return finish();
    const j = Math.max(i, 0);
    setIndex(j);
    setLeft(steps[j].secs);
    cue(steps[j], j);
  }, [steps, finish, cue]);

  // accurate clock based on real elapsed time
  useEffect(() => {
    if ((phase !== 'ready' && phase !== 'run') || paused) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 1); // a sleeping tab never jumps ahead
      last = now;
      if (phase === 'run' && steps[index]?.type === 'work') worked.current += dt;
      setLeft((l) => Math.max(l - dt, 0));
    }, 100);
    return () => clearInterval(id);
  }, [phase, paused, index, steps]);

  // save progress every couple of seconds so the workout can be resumed later
  useEffect(() => {
    if (phase !== 'run') return;
    const id = setInterval(() => {
      saveSession({ workoutId: workout.id, name: workout.name, index, left: Math.ceil(leftRef.current), worked: worked.current, total: steps.length });
    }, 2000);
    return () => clearInterval(id);
  }, [phase, index, workout, steps.length]);
  const leftRef = useRef(left);
  leftRef.current = left;

  const lastWhole = useRef(null);
  useEffect(() => {
    const whole = Math.ceil(left);
    if (whole !== lastWhole.current) {
      lastWhole.current = whole;
      if (settings.sound && !paused && whole > 0 && whole <= 3 && (phase === 'ready' || phase === 'run')) beep(whole === 1 ? 990 : 740, 110);
    }
    if (left > 0) return;
    if (phase === 'ready') { setPhase('run'); goTo(0); }
    else if (phase === 'run') goTo(index + 1);
  }, [left, phase, index, goTo, settings.sound, paused]);

  const start = () => {
    beep(1, 1); // unlock audio on iOS with a user gesture
    setPhase('ready');
    setLeft(READY_SECS);
    if (settings.voice) say(`Get ready. First: ${steps[0].name}`);
  };

  const quit = (save) => {
    if (save && !logged.current && worked.current >= 60) {
      logged.current = true;
      logWorkout({ workoutId: workout.id, name: workout.name, category: workout.category, secs: Math.round(worked.current), completed: false });
      clearSession();
    } else if (!save) clearSession();
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    navigate('/app');
  };

  useEffect(() => () => { try { window.speechSynthesis?.cancel(); } catch { /* ignore */ } }, []);

  /* ---------- camera coach: reps per set + gesture commands ---------- */
  const camOn = !!settings.cameraCoach;
  const sets = useRef({}); // step index -> { id, reps, holdS }
  const recordReps = (reps, holdS) => {
    const s = steps[index];
    if (s?.type === 'work') sets.current[index] = { id: s.id, reps, holdS };
  };
  const onCommand = (cmd) => {
    if (cmd === 'pause') { if (phase === 'run') setPaused((p) => !p); return; }
    if (cmd === 'next') {
      if (phase === 'intro') start();
      else if (phase === 'ready') setLeft(0);
      else if (phase === 'run') { setPaused(false); goTo(index + 1); }
      return;
    }
    if (cmd === 'prev' && phase === 'run') goTo(index - 1);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (phase !== 'run' || e.target.closest?.('input, textarea')) return;
      if (e.code === 'Space') { e.preventDefault(); setPaused((p) => !p); }
      if (e.key === 'ArrowRight') goTo(index + 1);
      if (e.key === 'ArrowLeft') goTo(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, index, goTo]);

  const isRest = phase === 'run' && step?.type === 'rest';
  const progress = Math.min(1 - left / total, 1);
  // which exercise the trainer shows: current one, or the next one during rest / get ready
  const demoId = phase === 'ready' || phase === 'intro' ? steps[0].id : isRest ? next?.id || 'idle' : step.id;

  if (phase === 'done') return <Done workout={workout} accent={accent} minutes={Math.max(1, Math.round(worked.current / 60))} workSteps={workSteps} rewards={rewards} sets={sets.current} />;

  return (
    <div className={`player ${isRest ? 'is-rest' : ''} ${paused ? 'is-paused' : ''}`} style={{ '--c': accent }}>
      <header className="player__top">
        <button className="icon-btn" onClick={() => (phase === 'intro' ? navigate(-1) : (setPaused(true), setConfirmQuit(true)))} aria-label="Close workout">
          <IconClose />
        </button>
        <div className="player__progress" aria-label={`${workDone} of ${workSteps} exercises done`}>
          {Array.from({ length: workSteps }, (_, i) => (
            <span key={i} className={i < workDone ? 'is-done' : i === workDone && phase === 'run' ? 'is-now' : ''} />
          ))}
        </div>
        <span className="player__count">{Math.min(workDone + 1, workSteps)}/{workSteps}</span>
        <button className={`icon-btn cam-toggle ${camOn ? 'is-on' : ''}`} onClick={() => updateSettings({ cameraCoach: !camOn })}
          aria-pressed={camOn} aria-label={camOn ? 'Turn camera coach off' : 'Turn camera coach on'} title="Camera coach: counts reps, hand gestures">
          📷
        </button>
      </header>

      {camOn && (
        <Suspense fallback={null}>
          <CameraCoach
            exerciseId={phase === 'run' && !isRest ? step.id : null}
            stepKey={index}
            counting={phase === 'run' && !isRest && !paused}
            onReps={recordReps}
            onCommand={onCommand}
            onClose={() => updateSettings({ cameraCoach: false })}
          />
        </Suspense>
      )}

      {phase === 'intro' ? (
        <div className="intro">
          <TrainerStage exercise={demoId} className="tstage--intro" mood="happy" />
          <p className="eyebrow">{workout.category} · {workout.level}</p>
          <h1>{workout.name}</h1>
          <p className="muted">{workout.desc}</p>
          <Customise workout={workout} />
          <p className="muted intro__note">
            {workout.rounds > 1 ? `${workout.rounds} rounds · ` : ''}{workout.rest}s rest between moves · tap an exercise to see it demonstrated
          </p>
          <button className="btn btn--block btn--big" onClick={start}><IconPlay /> Start</button>
        </div>
      ) : (
        <div className="stage-play">
          <TrainerStage exercise={demoId} paused={paused} className="tstage--play" hint={false} mood={phase === 'run' && !isRest ? 'effort' : 'calm'} />
          <p className="eyebrow stage-play__label">
            {phase === 'ready' ? 'Get ready' : isRest ? 'Rest · up next' : `Round ${step.round} of ${workout.rounds}`}
          </p>
          <h1 className="stage-play__name" key={phase + index}>
            {phase === 'ready' ? steps[0].name : isRest ? next?.name || 'Last one done' : step.name}
          </h1>

          <div className="play-row">
            <div className="ring">
              <svg viewBox="0 0 280 280" aria-hidden="true">
                <circle className="ring__track" cx="140" cy="140" r={R} />
                <circle className="ring__bar" cx="140" cy="140" r={R} strokeDasharray={CIRC} strokeDashoffset={CIRC * progress} />
              </svg>
              <div className="ring__time" aria-live="polite">
                <b>{Math.ceil(left)}</b>
                <span>{paused ? 'paused' : isRest ? 'rest' : 'sec'}</span>
              </div>
            </div>
            <p className="stage-play__cue">
              {phase === 'ready' ? steps[0].cue : isRest ? next?.cue || 'Nearly there!' : step.cue}
            </p>
          </div>

          <div className="controls">
            <button className="icon-btn icon-btn--lg" onClick={() => goTo(index - 1)} disabled={phase !== 'run' || index === 0} aria-label="Previous step"><IconBack /></button>
            <button className="play-btn" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Resume' : 'Pause'}>
              {paused ? <IconPlay /> : <IconPause />}
            </button>
            <button className="icon-btn icon-btn--lg" onClick={() => (phase === 'ready' ? setLeft(0) : goTo(index + 1))} aria-label="Skip"><IconSkip /></button>
          </div>
        </div>
      )}

      {confirmQuit && (
        <div className="sheet-backdrop" onClick={() => setConfirmQuit(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="End workout" onClick={(e) => e.stopPropagation()}>
            <h3>Leave this workout?</h3>
            <p className="muted">Your place is saved — you can resume it from the Today screen within 24 hours.</p>
            <button className="btn btn--block" onClick={() => { setConfirmQuit(false); setPaused(false); }}>Keep going</button>
            <button className="btn btn--ghost btn--block" onClick={() => {
              saveSession({ workoutId: workout.id, name: workout.name, index, left: Math.ceil(left), worked: worked.current, total: steps.length });
              navigate('/app');
            }}>Pause & resume later</button>
            {worked.current >= 60 && <button className="btn btn--ghost btn--block" onClick={() => quit(true)}>End & save as partial</button>}
            <button className="btn btn--ghost btn--block" onClick={() => quit(false)}>End without saving</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* Finish screen with optional reps & notes per exercise. */
function Done({ workout, accent, minutes, workSteps, rewards, sets = {} }) {
  const [opening, setOpening] = useState(false);
  const { settings } = useStore();
  const kcal = Math.round(caloriesBurned(workout.category, { ...DEFAULT_BODY, ...settings.body }.kg, minutes * 60));
  const ids = [...new Set(workout.blocks.map(([id]) => id))];
  // reps counted by the camera, summed per exercise across its sets
  const camSets = Object.values(sets).filter((x) => x.reps > 0 || x.holdS > 0);
  const camTotals = {};
  camSets.forEach((x) => { camTotals[x.id] = (camTotals[x.id] || 0) + x.reps; });
  const [vals, setVals] = useState(() => Object.fromEntries(Object.entries(camTotals).filter(([, r]) => r > 0).map(([id, r]) => [id, { reps: String(r) }])));
  const [savedLogs, setSavedLogs] = useState(false);
  const save = () => {
    ids.forEach((id) => vals[id] && addLog(id, vals[id]));
    setSavedLogs(true);
  };
  const setVal = (id, k, v) => setVals((s) => ({ ...s, [id]: { ...s[id], [k]: v } }));

  return (
    <div className="player player--done" style={{ '--c': accent }}>
      <div className="done">
        <div className="done__badge"><IconCheck /></div>
        <p className="eyebrow">Workout complete</p>
        <h1>{workout.name}</h1>
        <div className="done__stats">
          <div><b>{minutes}</b><span>active min</span></div>
          <div><b>{kcal}</b><span>kcal burned</span></div>
          <div><b>{workout.rounds}</b><span>{workout.rounds === 1 ? 'round' : 'rounds'}</span></div>
        </div>

        <TrainerStage exercise="idle" mood="happy" className="tstage--done" hint={false} />
        {rewards && (
          <section className="rewards">
            <div className="reward reward--gems"><Diamond /><b>+{rewards.diamonds}</b><small>diamonds</small></div>
            <button className="reward reward--chest" onClick={() => setOpening(true)}>
              <ChestIcon /><b>+1 chest</b><small>Tap to open</small>
            </button>
            {rewards.gift && <div className="reward reward--gift"><span>🎁</span><b>{rewards.gift.name}</b><small>Today's free accessory!</small></div>}
            {rewards.giftDiamonds && <div className="reward reward--gift"><span>🎁</span><b>+{rewards.giftDiamonds}</b><small>Daily bonus diamonds</small></div>}
          </section>
        )}
        {opening && <ChestModal onClose={() => setOpening(false)} />}

        {camSets.length > 0 && (
          <section className="panel camsets">
            <h3>📷 Tracked by the camera</h3>
            <ul>
              {camSets.map((x, i) => (
                <li key={i}><span>Set {i + 1} · {exercises[x.id]?.name}</span><b>{x.reps > 0 ? `${x.reps} reps` : `${x.holdS}s held`}</b></li>
              ))}
            </ul>
          </section>
        )}

        <section className="done__log">
          <h3>Log your reps <small>(optional)</small></h3>
          {savedLogs ? (
            <p className="done__saved"><IconCheck /> Saved to your exercise notes.</p>
          ) : (
            <>
              {ids.map((id) => (
                <div className="logrow" key={id}>
                  <span>{exercises[id]?.name}</span>
                  <input inputMode="numeric" pattern="[0-9]*" placeholder="Reps" aria-label={`Reps for ${exercises[id]?.name}`}
                    value={vals[id]?.reps || ''} onChange={(e) => setVal(id, 'reps', e.target.value.replace(/\D/g, '').slice(0, 4))} />
                  <input placeholder="Note" aria-label={`Note for ${exercises[id]?.name}`} maxLength={280}
                    value={vals[id]?.note || ''} onChange={(e) => setVal(id, 'note', e.target.value)} />
                </div>
              ))}
              <button className="btn btn--ghost btn--block" onClick={save} disabled={!Object.values(vals).some((v) => v?.reps || v?.note?.trim())}>Save reps & notes</button>
            </>
          )}
        </section>

        <Link to="/app" className="btn btn--block">Back to today</Link>
      </div>
    </div>
  );
}

/* Make each move easier or harder, swap it for a different move for the same muscles,
   or change its time. Changes are saved for this workout until reset. */
function Customise({ workout }) {
  const blocks = workout.blocks;
  const save = (next) => setTweak(workout.id, next);
  const change = (i, fn) => save(blocks.map((b, j) => (j === i ? fn(b) : b)));
  const used = blocks.map(([id]) => id);
  const shuffleAll = () => save(blocks.map(([id, secs]) => [swapFor(id, used), secs]));
  return (
    <div className="custom">
      <div className="custom__bar">
        <b>Exercises</b>
        <span>
          <button className="btn btn--ghost btn--sm" onClick={shuffleAll} title="Swap every move for a different one">🔀 New mix</button>
          {workout.tweaked && <button className="btn btn--ghost btn--sm" onClick={() => resetTweak(workout.id)}>↺ Reset</button>}
        </span>
      </div>
      <ol className="intro__list custom__list">
        {blocks.map(([eid, secs], i) => {
          const lv = exerciseMeta[eid]?.[1] || 2;
          const easier = variant(eid, -1) !== null;
          const harder = variant(eid, 1) !== null;
          return (
            <li key={i} className="cx">
              <div className="cx__top">
                <Link to={`/app/exercises/${eid}`}>{exercises[eid]?.name}</Link>
                <span className={`lvl lvl--${lv}`} title="Difficulty">{LEVEL_NAME[lv]}</span>
              </div>
              <div className="cx__tools">
                <button className="cx__btn" disabled={!easier} onClick={() => change(i, ([id, t]) => [variant(id, -1) || id, t])} aria-label={`Easier than ${exercises[eid]?.name}`}>⬇ Easier</button>
                <button className="cx__btn" disabled={!harder} onClick={() => change(i, ([id, t]) => [variant(id, 1) || id, t])} aria-label={`Harder than ${exercises[eid]?.name}`}>⬆ Harder</button>
                <button className="cx__btn" onClick={() => change(i, ([id, t]) => [swapFor(id, used), t])} aria-label={`Swap ${exercises[eid]?.name} for another move`}>🔀</button>
                <span className="cx__time">
                  <button className="cx__btn" disabled={secs <= 15} onClick={() => change(i, ([id, t]) => [id, Math.max(15, t - 5)])} aria-label="5 seconds shorter">−</button>
                  <b>{secs}s</b>
                  <button className="cx__btn" disabled={secs >= 120} onClick={() => change(i, ([id, t]) => [id, Math.min(120, t + 5)])} aria-label="5 seconds longer">+</button>
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
