import { Link } from 'react-router-dom';
import { accentOf, minutes } from '../../data/workouts';
import { categoryIcon } from './Icons';
import { useTheme } from '../../context/ThemeContext';

// ids that have a picture of the trainer doing the key move (public/images/workouts)
const PICS = new Set(['full-body-strength', 'upper-power', 'leg-day', 'hiit-15', 'cardio-starter', 'core-blast', 'abs-advanced', 'morning-flow', 'desk-reset']);

export default function WorkoutCard({ workout, index = 0 }) {
  const Icon = categoryIcon[workout.category];
  const { setAccent } = useTheme();
  const c = accentOf(workout);
  return (
    <Link
      to={`/app/play/${workout.id}`}
      className="wcard reveal"
      style={{ '--c': c, '--d': `${Math.min(index, 6) * 0.06}s` }}
      onPointerEnter={() => setAccent(c)}
      onFocus={() => setAccent(c)}
    >
      {PICS.has(workout.id) ? (
        <div className="wcard__pic">
          <img src={`./images/workouts/${workout.id}.webp`} alt={`3D trainer demonstrating ${workout.name}`} width="480" height="364" loading="lazy" decoding="async" />
          <div className="wcard__icon"><Icon /></div>
        </div>
      ) : <div className="wcard__icon"><Icon /></div>}
      <h3>{workout.name}</h3>
      <p>{workout.desc}</p>
      <div className="wcard__meta">
        <span className="chip">{minutes(workout)} min</span>
        <span className="chip">{workout.level}</span>
        <span className="chip chip--ghost">{workout.category}</span>
      </div>
      <div className="wcard__go">Start workout <span>→</span></div>
    </Link>
  );
}
