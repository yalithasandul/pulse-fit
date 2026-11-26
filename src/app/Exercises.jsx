import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { exercises, workouts, categories, exerciseMeta } from '../data/workouts';
import { exerciseInfo } from '../data/exerciseInfo';
import { useStore, toggleFav, addLog, deleteLog, bestReps } from './store';
import TrainerStage from './TrainerStage';
import { IconStar, IconTrash, IconBack, categoryIcon } from '../components/ui/Icons';

/* category of an exercise = the first built-in workout type that uses it */
export const exCategory = Object.fromEntries(
  Object.keys(exercises).map((id) => [id, { push: 'Strength', legs: 'Strength', glutes: 'Strength', cardio: 'Cardio', core: 'Core', mobility: 'Mobility' }[exerciseMeta[id]?.[0]] || workouts.find((w) => w.blocks.some(([b]) => b === id))?.category || 'Mobility'])
);
const fmt = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

export function FavButton({ kind, id, label }) {
  const { favs } = useStore();
  const on = favs[kind].includes(id);
  return (
    <button
      type="button"
      className={`fav ${on ? 'is-on' : ''}`}
      aria-pressed={on}
      aria-label={on ? `Remove ${label} from favourites` : `Add ${label} to favourites`}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFav(kind, id); }}
    >
      <IconStar filled={on} />
    </button>
  );
}

export function ExerciseList() {
  const { favs, logs } = useStore();
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    let ids = Object.keys(exercises);
    if (cat === 'Favourites') ids = ids.filter((id) => favs.ex.includes(id));
    else if (cat !== 'All') ids = ids.filter((id) => exCategory[id] === cat);
    if (q.trim()) ids = ids.filter((id) => exercises[id].name.toLowerCase().includes(q.trim().toLowerCase()));
    // favourites first
    return ids.sort((a, b) => favs.ex.includes(b) - favs.ex.includes(a));
  }, [cat, q, favs.ex]);

  return (
    <div className="screen">
      <h1 className="screen__title">Exercises</h1>
      <input className="search" type="search" placeholder="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search exercises" />
      <div className="filters filters--scroll">
        {['All', 'Favourites', 'Strength', 'Cardio', 'Core', 'Mobility'].map((c) => (
          <button key={c} className={`chip chip--btn ${cat === c ? 'is-active' : ''}`} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <div className="rows" key={cat}>
        {list.length === 0 && (
          <div className="app-empty app-empty--inline">
            <p className="muted">{cat === 'Favourites' ? 'Tap the star on any exercise to save it here.' : 'No exercises match.'}</p>
          </div>
        )}
        {list.map((id, i) => {
          const c = exCategory[id];
          const I = categoryIcon[c];
          const best = bestReps(logs, id);
          return (
            <Link key={id} to={`/app/exercises/${id}`} className="row" style={{ '--c': categories[c].accent, '--d': `${Math.min(i, 10) * 0.03}s` }}>
              <span className="quick__icon"><I /></span>
              <span className="row__main">
                <b>{exercises[id].name}</b>
                <small>{exerciseInfo[id]?.muscles}{best ? ` · best ${best} reps` : ''}</small>
              </span>
              <FavButton kind="ex" id={id} label={exercises[id].name} />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function ExerciseDetail() {
  const { id } = useParams();
  const ex = exercises[id];
  const { logs } = useStore();
  const [reps, setReps] = useState('');
  const [note, setNote] = useState('');
  if (!ex) return <div className="app-empty"><h2>Exercise not found</h2><Link className="btn" to="/app/exercises">All exercises</Link></div>;

  const c = exCategory[id];
  const info = exerciseInfo[id] || {};
  const mine = logs[id] || [];
  const best = bestReps(logs, id);
  const usedIn = workouts.filter((w) => w.blocks.some(([b]) => b === id));
  const submit = (e) => {
    e.preventDefault();
    addLog(id, { reps, note });
    setReps('');
    setNote('');
  };

  return (
    <div className="screen" style={{ '--c': categories[c].accent }}>
      <div className="detail-top">
        <Link to="/app/exercises" className="icon-btn" aria-label="Back to exercises"><IconBack /></Link>
        <FavButton kind="ex" id={id} label={ex.name} />
      </div>
      <TrainerStage exercise={id} className="tstage--detail" mood={c === 'Mobility' ? 'calm' : 'effort'} />
      <p className="eyebrow">{c}</p>
      <h1 className="screen__title">{ex.name}</h1>

      <section className="panel how">
        <h3>How to do it</h3>
        <p>{ex.cue}</p>
        <dl>
          <div><dt>Works</dt><dd>{info.muscles}</dd></div>
          <div><dt>Avoid</dt><dd>{info.avoid}</dd></div>
        </dl>
      </section>

      <section className="panel">
        <div className="panel__head"><h3>Your log</h3>{best > 0 && <span className="chip">Best: {best} reps</span>}</div>
        <form className="logform" onSubmit={submit}>
          <input inputMode="numeric" pattern="[0-9]*" placeholder="Reps" value={reps} aria-label="Reps"
            onChange={(e) => setReps(e.target.value.replace(/\D/g, '').slice(0, 4))} />
          <input placeholder="Note (e.g. felt easy)" maxLength={280} value={note} aria-label="Note" onChange={(e) => setNote(e.target.value)} />
          <button className="btn btn--sm" disabled={!reps && !note.trim()}>Save</button>
        </form>
        {mine.length === 0 ? (
          <p className="muted small">No entries yet. Log reps here or after a workout.</p>
        ) : (
          <ul className="loglist">
            {mine.map((l) => (
              <li key={l.at}>
                <span className="loglist__date">{fmt(l.at)}</span>
                <span className="loglist__main">{l.reps ? <b>{l.reps} reps</b> : null}{l.note && <span>{l.note}</span>}</span>
                <button className="icon-btn icon-btn--sm" aria-label="Delete entry" onClick={() => deleteLog(id, l.at)}><IconTrash /></button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {usedIn.length > 0 && (
        <section className="panel">
          <h3>Featured in</h3>
          <div className="rows">
            {usedIn.map((w) => (
              <Link key={w.id} to={`/app/play/${w.id}`} className="row row--compact" style={{ '--c': categories[w.category].accent }}>
                <span className="row__main"><b>{w.name}</b><small>{w.level}</small></span>
                <span className="link">Start →</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
