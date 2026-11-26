import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import WorkoutCard from '../components/ui/WorkoutCard';
import { workouts, categories } from '../data/workouts';
import { useTheme } from '../context/ThemeContext';

export default function Workouts() {
  const [cat, setCat] = useState('All');
  const { setAccent } = useTheme();
  const list = cat === 'All' ? workouts : workouts.filter((w) => w.category === cat);

  const pick = (c) => {
    setCat(c);
    setAccent(c === 'All' ? '#9be22d' : categories[c].accent);
  };

  return (
    <>
      <PageHeader eyebrow="Workout library" title="Find your workout.">
        Every session is bodyweight only and works in a living room. Tap any card to start it right away.
      </PageHeader>
      <section className="section container" style={{ paddingTop: '1rem' }}>
        <div className="filters" role="tablist">
          {['All', ...Object.keys(categories).filter((c) => !categories[c].hidden)].map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} className={`chip chip--btn ${cat === c ? 'is-active' : ''}`} onClick={() => pick(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="grid" key={cat}>
          {list.map((w, i) => <WorkoutCard key={w.id} workout={w} index={i} />)}
        </div>
      </section>
    </>
  );
}
