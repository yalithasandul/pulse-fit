import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { exercises, duration } from '../data/workouts';
import { useStore, saveCustom, deleteCustom } from './store';
import { exCategory } from './Exercises';
import { IconBack, IconPlus, IconTrash, IconUp, IconDown, categoryIcon } from '../components/ui/Icons';
import { categories } from '../data/workouts';

/* Build or edit your own workout. Saved in localStorage. */
export default function Builder() {
  const { id } = useParams();
  const { custom } = useStore();
  const existing = custom.find((w) => w.id === id);
  const navigate = useNavigate();
  const [name, setName] = useState(existing?.name || '');
  const [rest, setRest] = useState(existing?.rest ?? 15);
  const [rounds, setRounds] = useState(existing?.rounds ?? 2);
  const [blocks, setBlocks] = useState(existing?.blocks || []);
  const [picking, setPicking] = useState(false);
  const [sure, setSure] = useState(false);

  if (id && !existing) return <div className="app-empty"><h2>Workout not found</h2><Link className="btn" to="/app/workouts">Back</Link></div>;

  const move = (i, d) => setBlocks((b) => {
    const n = [...b];
    const j = i + d;
    if (j < 0 || j >= n.length) return b;
    [n[i], n[j]] = [n[j], n[i]];
    return n;
  });
  const setSecs = (i, d) => setBlocks((b) => b.map((x, k) => (k === i ? [x[0], Math.min(Math.max(x[1] + d, 5), 300)] : x)));
  const total = blocks.length ? Math.round(duration({ blocks, rest, rounds }) / 60) : 0;
  const save = () => {
    const newId = saveCustom({ id: existing?.id, name, rest, rounds, blocks });
    navigate(`/app/play/${newId}`);
  };

  return (
    <div className="screen">
      <div className="detail-top">
        <Link to="/app/workouts" className="icon-btn" aria-label="Back"><IconBack /></Link>
        {existing && (!sure
          ? <button className="btn btn--ghost btn--sm" onClick={() => setSure(true)}><IconTrash /> Delete</button>
          : <button className="btn btn--danger btn--sm" onClick={() => { deleteCustom(existing.id); navigate('/app/workouts'); }}>Tap to confirm</button>)}
      </div>
      <h1 className="screen__title">{existing ? 'Edit workout' : 'New workout'}</h1>

      <section className="panel form-list">
        <label className="field">
          <span>Name</span>
          <input value={name} maxLength={40} placeholder="My workout" onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="field">
          <span>Rest between moves</span>
          <Stepper value={`${rest}s`} dec={() => setRest((r) => Math.max(r - 5, 0))} inc={() => setRest((r) => Math.min(r + 5, 120))} />
        </div>
        <div className="field">
          <span>Rounds</span>
          <Stepper value={rounds} dec={() => setRounds((r) => Math.max(r - 1, 1))} inc={() => setRounds((r) => Math.min(r + 1, 10))} />
        </div>
      </section>

      <section className="panel">
        <div className="panel__head"><h3>Exercises</h3>{total > 0 && <span className="chip">≈ {total} min</span>}</div>
        {blocks.length === 0 && <p className="muted small">Add at least one exercise.</p>}
        <ol className="blocks">
          {blocks.map(([eid, secs], i) => (
            <li key={i + eid} className="block">
              <div className="block__order">
                <button className="icon-btn icon-btn--sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><IconUp /></button>
                <button className="icon-btn icon-btn--sm" onClick={() => move(i, 1)} disabled={i === blocks.length - 1} aria-label="Move down"><IconDown /></button>
              </div>
              <span className="block__name">{exercises[eid]?.name}</span>
              <Stepper value={`${secs}s`} dec={() => setSecs(i, -5)} inc={() => setSecs(i, 5)} />
              <button className="icon-btn icon-btn--sm" onClick={() => setBlocks((b) => b.filter((_, k) => k !== i))} aria-label="Remove"><IconTrash /></button>
            </li>
          ))}
        </ol>
        <button className="btn btn--ghost btn--block" onClick={() => setPicking(true)}><IconPlus /> Add exercise</button>
      </section>

      <button className="btn btn--block btn--big" disabled={!blocks.length} onClick={save}>Save & start</button>

      {picking && (
        <div className="sheet-backdrop" onClick={() => setPicking(false)}>
          <div className="sheet sheet--tall" role="dialog" aria-modal="true" aria-label="Add exercise" onClick={(e) => e.stopPropagation()}>
            <h3>Add exercise</h3>
            <div className="rows rows--scroll">
              {Object.entries(exercises).map(([eid, ex]) => {
                const I = categoryIcon[exCategory[eid]];
                return (
                  <button key={eid} className="row row--btn" style={{ '--c': categories[exCategory[eid]].accent }}
                    onClick={() => { setBlocks((b) => [...b, [eid, 40]]); setPicking(false); }}>
                    <span className="quick__icon"><I /></span>
                    <span className="row__main"><b>{ex.name}</b><small>{exCategory[eid]}</small></span>
                    <IconPlus className="row__plus" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Stepper({ value, dec, inc }) {
  return (
    <div className="stepper">
      <button type="button" aria-label="Less" onClick={dec}>−</button>
      <b>{value}</b>
      <button type="button" aria-label="More" onClick={inc}>+</button>
    </div>
  );
}
