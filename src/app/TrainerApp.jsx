import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/ui/Logo';
import ThemeToggle from '../components/ui/ThemeToggle';
import ErrorBoundary from '../components/ui/ErrorBoundary';
import Player from './Player';
import Builder from './Builder';
import TrainerStage from './TrainerStage';
import { ExerciseList, ExerciseDetail, FavButton } from './Exercises';
import Locker, { Wallet } from './Locker';
import BodyCalc from './BodyCalc';
import { DEFAULT_BODY, caloriesBurned } from '../data/body';
import {
  useStore, stats, updateSettings, deleteEntry, clearAll, allWorkouts, accentFor, resumable, clearSession,
} from './store';
import { workouts, categories, minutes, exercises } from '../data/workouts';
import { useTheme } from '../context/ThemeContext';
import {
  categoryIcon, IconHome, IconList, IconUser, IconFlame, IconTrash, IconPlay, IconBody, IconPlus, IconEdit, IconGem,
} from '../components/ui/Icons';
import './app.css';

const tabs = [
  ['/app', 'Today', IconHome],
  ['/app/workouts', 'Workouts', IconList],
  ['/app/exercises', 'Exercises', IconBody],
  ['/app/locker', 'Locker', IconGem],
  ['/app/settings', 'Profile', IconUser],
];

export default function TrainerApp() {
  const { pathname } = useLocation();
  const playing = pathname.startsWith('/app/play/');
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  if (playing) {
    return (
      <ErrorBoundary fallback={<Oops />}>
        <Routes><Route path="play/:id" element={<Player />} /></Routes>
      </ErrorBoundary>
    );
  }

  return (
    <div className="app">
      <aside className="app__side">
        <Link to="/" className="app__logo" aria-label="PulseFit website"><Logo /></Link>
        <nav className="app__tabs" aria-label="App">
          {tabs.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/app'} className={({ isActive }) => `app__tab ${isActive ? 'is-active' : ''}`}>
              <Icon /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <Wallet />
        <div className="app__side-foot"><ThemeToggle /><Link to="/" className="muted">← Website</Link></div>
      </aside>
      <header className="app__bar">
        <Link to="/" aria-label="PulseFit website"><Logo /></Link>
        <div className="app__bar-right"><Wallet /><ThemeToggle /></div>
      </header>
      <main className="app__main" key={pathname}>
        <ErrorBoundary fallback={<Oops />}>
          <Routes>
            <Route index element={<Today />} />
            <Route path="workouts" element={<AppWorkouts />} />
            <Route path="exercises" element={<ExerciseList />} />
            <Route path="exercises/:id" element={<ExerciseDetail />} />
            <Route path="builder" element={<Builder />} />
            <Route path="builder/:id" element={<Builder />} />
            <Route path="history" element={<History />} />
            <Route path="settings" element={<Settings />} />
            <Route path="locker" element={<Locker />} />
            <Route path="body" element={<BodyCalc />} />
            <Route path="*" element={<Today />} />
          </Routes>
        </ErrorBoundary>
      </main>
    </div>
  );
}

function Oops() {
  return <div className="app-empty"><h2>Something went wrong.</h2><a className="btn" href="#/app">Back to the app</a></div>;
}

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

function suggestion(history) {
  const last = history[0]?.category;
  const order = ['Strength', 'Cardio', 'Core', 'Mobility'];
  const nextCat = last && order.includes(last) ? order[(order.indexOf(last) + 1) % order.length] : 'Strength';
  return workouts.find((w) => w.category === nextCat && w.level === 'Beginner') || workouts[0];
}

function WorkoutRow({ w, i = 0, edit = false }) {
  const I = categoryIcon[w.category] || categoryIcon.Custom;
  const navigate = useNavigate();
  return (
    <Link to={`/app/play/${w.id}`} className="row" style={{ '--c': accentFor(w), '--d': `${Math.min(i, 10) * 0.04}s` }}>
      <span className="quick__icon"><I /></span>
      <span className="row__main"><b>{w.name}</b><small>{minutes(w)} min · {w.level === 'Custom' ? `${w.blocks.length} exercises` : w.level}</small></span>
      {edit && (
        <button type="button" className="icon-btn icon-btn--sm" aria-label={`Edit ${w.name}`}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigate(`/app/builder/${w.id}`); }}>
          <IconEdit />
        </button>
      )}
      <FavButton kind="wo" id={w.id} label={w.name} />
    </Link>
  );
}

/* Month calendar: every day you finished a workout is marked. */
function WorkoutCalendar({ history }) {
  const [off, setOff] = useState(0); // months back from now
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() - off, 1);
  const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // Monday first
  const byDay = {};
  history.forEach((h) => {
    const d = new Date(h.at);
    if (d.getFullYear() === first.getFullYear() && d.getMonth() === first.getMonth()) {
      const k = d.getDate();
      byDay[k] = byDay[k] || { n: 0, mins: 0 };
      byDay[k].n++; byDay[k].mins += h.secs / 60;
    }
  });
  const active = Object.keys(byDay).length;
  const isToday = (d) => off === 0 && d === now.getDate();
  return (
    <section className="panel cal">
      <div className="cal__head">
        <button className="icon-btn" onClick={() => setOff(off + 1)} aria-label="Previous month">‹</button>
        <h3>{first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3>
        <button className="icon-btn" onClick={() => setOff(off - 1)} disabled={off === 0} aria-label="Next month">›</button>
      </div>
      <div className="cal__grid" role="grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => <span key={'h' + i} className="cal__dow">{l}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={'e' + i} />)}
        {Array.from({ length: daysIn }, (_, i) => {
          const d = i + 1;
          const x = byDay[d];
          const future = off === 0 && d > now.getDate();
          return (
            <span key={d} className={`cal__day ${x ? 'is-done' : ''} ${isToday(d) ? 'is-today' : ''} ${future ? 'is-future' : ''}`}
              title={x ? `${x.n} workout${x.n > 1 ? 's' : ''} · ${Math.round(x.mins)} min` : undefined}>
              {d}
            </span>
          );
        })}
      </div>
      <p className="muted cal__foot">{active} active day{active === 1 ? '' : 's'} this month</p>
    </section>
  );
}

function Today() {
  const { history, settings, session, favs, custom } = useStore();
  const s = stats(history);
  const pick = suggestion(history);
  const resume = resumable(session);
  const { setAccent } = useTheme();
  useEffect(() => setAccent(accentFor(pick)), [pick, setAccent]);
  const goal = settings.weeklyGoal;
  const pct = Math.min(s.weekCount / goal, 1);
  const maxMins = Math.max(...s.week.map((d) => d.mins), 10);
  const Icon = categoryIcon[pick.category];
  const favWorkouts = allWorkouts(custom).filter((w) => favs.wo.includes(w.id));
  const bodyKg = { ...DEFAULT_BODY, ...settings.body }.kg;
  const weekStart = new Date(); weekStart.setHours(0, 0, 0, 0); weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const kcalWeek = Math.round(history.filter((h) => new Date(h.at) >= weekStart).reduce((t, h) => t + caloriesBurned(h.category, bodyKg, h.secs), 0));

  return (
    <div className="screen">
      <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="screen__title">{greeting()}{settings.name ? `, ${settings.name}` : ''}.</h1>

      {resume && (
        <div className="resume">
          <div className="resume__bar" style={{ '--p': resume.index / Math.max(resume.total, 1) }} />
          <div className="resume__body">
            <span className="eyebrow">Unfinished workout</span>
            <b>{resume.name}</b>
            <small className="muted">{Math.round((resume.index / Math.max(resume.total, 1)) * 100)}% done</small>
          </div>
          <button className="icon-btn icon-btn--sm" aria-label="Discard unfinished workout" onClick={clearSession}><IconTrash /></button>
          <Link to={`/app/play/${resume.workoutId}?resume=1`} className="btn btn--sm">Resume</Link>
        </div>
      )}

      <Link to={`/app/play/${pick.id}`} className="hero-card" style={{ '--c': accentFor(pick) }}>
        <div className="hero-card__icon"><Icon /></div>
        <div className="hero-card__body">
          <span className="eyebrow">{history.length ? "Today's pick" : 'Start here'}</span>
          <h2>{pick.name}</h2>
          <p>{minutes(pick)} min · {pick.level} · {pick.category}</p>
        </div>
        <span className="hero-card__play"><IconPlay /></span>
      </Link>

      <WorkoutCalendar history={history} />

      <div className="tiles">
        <div className="tile tile--goal">
          <div className="goal-ring" style={{ '--p': pct }}>
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="42" className="goal-ring__track" />
              <circle cx="50" cy="50" r="42" className="goal-ring__bar" pathLength="1" />
            </svg>
            <b>{s.weekCount}<small>/{goal}</small></b>
          </div>
          <div><h3>Weekly goal</h3><p className="muted">{s.weekCount >= goal ? 'Goal reached. Brilliant!' : `${goal - s.weekCount} to go this week`}</p></div>
        </div>
        <div className="tile"><b className="tile__num">{s.weekMins}</b><span className="muted">minutes this week</span></div>
        <Link to="/app/body" className="tile tile--link"><b className="tile__num">{kcalWeek}</b><span className="muted">kcal burned this week →</span></Link>
      </div>

      <section className="panel">
        <h3>This week</h3>
        <div className="bars" role="img" aria-label="Minutes trained per day this week">
          {s.week.map((d, i) => (
            <div key={i} className={`bars__col ${d.today ? 'is-today' : ''}`}>
              <span className="bars__val">{d.mins || ''}</span>
              <span className="bars__bar" style={{ '--h': d.mins / maxMins }} />
              <span className="bars__label">{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      {favWorkouts.length > 0 && (
        <section className="panel">
          <h3>Your favourites</h3>
          <div className="rows">{favWorkouts.map((w, i) => <WorkoutRow key={w.id} w={w} i={i} />)}</div>
        </section>
      )}

      <section className="panel">
        <div className="panel__head"><h3>Quick start</h3><Link to="/app/workouts" className="link">All workouts →</Link></div>
        <div className="quick">
          {workouts.filter((w) => w.level === 'Beginner').slice(0, 4).map((w) => {
            const I = categoryIcon[w.category];
            return (
              <Link key={w.id} to={`/app/play/${w.id}`} className="quick__item" style={{ '--c': accentFor(w) }}>
                <span className="quick__icon"><I /></span>
                <span><b>{w.name}</b><small>{minutes(w)} min</small></span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function AppWorkouts() {
  const { custom, favs } = useStore();
  const [cat, setCat] = useState('All');
  const all = allWorkouts(custom);
  let list = cat === 'All' ? all : cat === 'Favourites' ? all.filter((w) => favs.wo.includes(w.id)) : all.filter((w) => w.category === cat);
  list = [...list].sort((a, b) => favs.wo.includes(b.id) - favs.wo.includes(a.id));
  const cats = ['All', 'Favourites', 'Custom', ...Object.keys(categories).filter((c) => !categories[c].hidden)];

  return (
    <div className="screen">
      <div className="panel__head"><h1 className="screen__title">Workouts</h1><Link to="/app/builder" className="btn btn--sm"><IconPlus /> Create</Link></div>
      <div className="filters filters--scroll">
        {cats.map((c) => (
          <button key={c} className={`chip chip--btn ${cat === c ? 'is-active' : ''}`} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <div className="rows" key={cat}>
        {list.length === 0 && (
          <div className="app-empty app-empty--inline">
            {cat === 'Custom'
              ? <><p className="muted">Build your own workout from any of the {Object.keys(exercises).length} exercises.</p><Link to="/app/builder" className="btn">Create a workout</Link></>
              : <p className="muted">Tap the star on a workout to add it to your favourites.</p>}
          </div>
        )}
        {list.map((w, i) => <WorkoutRow key={w.id} w={w} i={i} edit={w.category === 'Custom'} />)}
      </div>
    </div>
  );
}

function History() {
  const { history } = useStore();
  const s = stats(history);
  const groups = {};
  history.forEach((h) => {
    const k = new Date(h.at).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    (groups[k] = groups[k] || []).push(h);
  });
  return (
    <div className="screen">
      <h1 className="screen__title">History</h1>
      <div className="tiles tiles--3">
        <div className="tile"><b className="tile__num">{s.total}</b><span className="muted">workouts</span></div>
        <div className="tile"><b className="tile__num">{s.totalMins}</b><span className="muted">minutes</span></div>
        <div className="tile"><b className="tile__num">{new Set(history.map((h) => new Date(h.at).toDateString())).size}</b><span className="muted">active days</span></div>
      </div>
      {history.length === 0 ? (
        <div className="app-empty app-empty--inline">
          <h2>No workouts yet</h2>
          <p className="muted">Finish your first session and it will show up here.</p>
          <Link to="/app/workouts" className="btn">Pick a workout</Link>
        </div>
      ) : (
        Object.entries(groups).map(([day, items]) => (
          <section key={day} className="hist">
            <h4>{day}</h4>
            {items.map((h) => {
              const I = categoryIcon[h.category] || IconList;
              return (
                <div key={h.at} className="row row--static" style={{ '--c': categories[h.category]?.accent }}>
                  <span className="quick__icon"><I /></span>
                  <span className="row__main">
                    <b>{h.name}</b>
                    <small>{new Date(h.at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })} · {Math.max(1, Math.round(h.secs / 60))} min{h.completed ? '' : ' · partial'}</small>
                  </span>
                  <button className="icon-btn" aria-label={`Delete ${h.name}`} onClick={() => deleteEntry(h.at)}><IconTrash /></button>
                </div>
              );
            })}
          </section>
        ))
      )}
    </div>
  );
}


function Settings() {
  const { settings, history } = useStore();
  const [sure, setSure] = useState(false);
  return (
    <div className="screen">
      <h1 className="screen__title">Profile</h1>

      <Link to="/app/locker" className="panel locker-link">
        <TrainerStage exercise="idle" mood="happy" className="tstage--mini" hint={false} />
        <span><b>Your trainer</b><small className="muted">Change hair, face style, outfit and accessories in the Locker</small></span>
        <span className="link">Open →</span>
      </Link>
      <Link to="/app/body" className="panel locker-link">
        <span><b>Body & calories</b><small className="muted">Height, weight (kg or lbs), BMI and daily calorie needs</small></span>
        <span className="link">Open →</span>
      </Link>
      <Link to="/app/history" className="panel locker-link">
        <span><b>Workout history</b><small className="muted">Every session you have finished</small></span>
        <span className="link">View →</span>
      </Link>

      <section className="panel form-list">
        <label className="field">
          <span>Your first name</span>
          <input value={settings.name} maxLength={24} placeholder="Optional" onChange={(e) => updateSettings({ name: e.target.value })} />
        </label>
        <div className="field">
          <span>Weekly goal</span>
          <div className="stepper">
            <button aria-label="Fewer" onClick={() => updateSettings({ weeklyGoal: Math.max(1, settings.weeklyGoal - 1) })}>−</button>
            <b>{settings.weeklyGoal} <small>per week</small></b>
            <button aria-label="More" onClick={() => updateSettings({ weeklyGoal: Math.min(14, settings.weeklyGoal + 1) })}>+</button>
          </div>
        </div>
        <Toggle label="Sound cues" hint="Beeps for the last 3 seconds of each step" on={settings.sound} set={(v) => updateSettings({ sound: v })} />
        <Toggle label="Voice coach" hint="Reads out each exercise name" on={settings.voice} set={(v) => updateSettings({ voice: v })} />
      </section>

      <section className="panel">
        <h3>Your data</h3>
        <p className="muted">
          Everything — history, favourites, reps & notes, custom workouts and your trainer — is saved only in this browser on this device.
          {' '}{history.length} workout{history.length === 1 ? '' : 's'} logged.
        </p>
        {!sure ? (
          <button className="btn btn--ghost" onClick={() => setSure(true)}>Clear history & notes</button>
        ) : (
          <div className="confirm-row">
            <button className="btn btn--danger" onClick={() => { clearAll(); setSure(false); }}>Yes, delete</button>
            <button className="btn btn--ghost" onClick={() => setSure(false)}>Cancel</button>
          </div>
        )}
      </section>
    </div>
  );
}

function Toggle({ label, hint, on, set }) {
  return (
    <button type="button" className="toggle-row" role="switch" aria-checked={on} onClick={() => set(!on)}>
      <span><b>{label}</b><small>{hint}</small></span>
      <span className={`switch ${on ? 'is-on' : ''}`}><span /></span>
    </button>
  );
}
