import { Link } from 'react-router-dom';
import Hero from '../components/sections/Hero';
import HorizontalScroll from '../components/sections/HorizontalScroll';
import DragStrip from '../components/ui/DragStrip';
import WorkoutCard from '../components/ui/WorkoutCard';
import { workouts } from '../data/workouts';
import { IconTimer, IconChart, IconFlame, IconPhone, IconLock, IconSound } from '../components/ui/Icons';

const features = [
  [IconTimer, 'Coach-style timer', 'Big countdown ring, work and rest phases, and a “get ready” lead-in before every move.'],
  [IconSound, 'Sound & voice cues', 'Beeps for the last three seconds and optional spoken exercise names, so you never need to look.'],
  [IconChart, 'Progress you can see', 'Streaks, weekly minutes and a full history of every finished workout.'],
  [IconFlame, 'Weekly goal', 'Pick how many sessions a week you want and watch the ring fill up.'],
  [IconPhone, 'Made for your phone', 'Install it to your home screen. Big tap targets and a layout built for one hand.'],
  [IconLock, 'Private by design', 'No account needed. Your history is stored only on your device.'],
];

const steps = [
  ['step1', 'Pick a workout', 'Strength, cardio, core or mobility. Each one shows its length and level up front.'],
  ['step2', 'Follow your 3D trainer', 'Your trainer demonstrates every move while the timer counts you through it.'],
  ['step3', 'Earn diamonds & chests', 'Finished workouts pay out diamonds, chests and a free daily accessory.'],
  ['step4', 'Track your progress', 'Streaks, weekly minutes, calories burned and your BMI, all on your phone.'],
];

export default function Home() {
  return (
    <>
      <Hero />

      <section className="section container">
        <div className="split">
          <h2 className="section-title reveal">No gym. No guesswork.<br /><em>Just press start.</em></h2>
          <p className="lead reveal" style={{ '--d': '0.1s' }}>
            PulseFit guides you through short, structured bodyweight sessions with a timer that tells you exactly
            what to do and when to rest. Nine ready-made workouts, from 5-minute stretches to full strength circuits.
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container strip-head">
          <h2 className="section-title reveal">Popular workouts</h2>
          <span className="hint reveal">Drag / swipe →</span>
        </div>
        <DragStrip className="container-pad">
          {workouts.map((w, i) => (
            <div className="strip-item" key={w.id}><WorkoutCard workout={w} index={i} /></div>
          ))}
        </DragStrip>
      </section>

      <HorizontalScroll title="How it works">
        {steps.map(([img, title, text], i) => (
          <article className="step-card" key={title}>
            <div className="step-card__art">
              <div className="phone">
                <img src={`./images/how/${img}.webp`} alt={`PulseFit app: ${title}`} width="400" height="720" loading="lazy" decoding="async" />
              </div>
            </div>
            <span className="step-card__num">{String(i + 1).padStart(2, '0')}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </HorizontalScroll>

      <section className="section container">
        <p className="eyebrow reveal">Features</p>
        <h2 className="section-title reveal">Everything a trainer does.<br /><em>In your pocket.</em></h2>
        <div className="features">
          {features.map(([Icon, title, text], i) => (
            <div className="feature reveal" key={title} style={{ '--d': `${i * 0.06}s` }}>
              <div className="feature__icon"><Icon /></div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section container">
        <div className="cta-band reveal">
          <span className="cta-band__ring" aria-hidden="true" />
          <div>
            <h2>Your first workout<br />takes 10 minutes.</h2>
            <p>Free to start. No sign-up, no card.</p>
          </div>
          <Link to="/app" className="btn">Open the app</Link>
        </div>
      </section>
    </>
  );
}
