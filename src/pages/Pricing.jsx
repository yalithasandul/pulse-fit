import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';

const plans = [
  {
    name: 'Free', monthly: 0, yearly: 0, cta: 'Start free',
    perks: ['All 9 workouts · 41 exercises', 'A 3D trainer that demonstrates every move', 'Workout calendar & history', 'Made for your phone'],
  },
  {
    name: 'Pro', monthly: 6, yearly: 48, cta: 'Try Pro', hot: true,
    perks: ['Everything in Free', 'Custom workout builder', 'Multi-week programmes', 'Detailed monthly reports', 'Sync across devices'],
  },
  {
    name: 'Team', monthly: 15, yearly: 120, cta: 'Contact us',
    perks: ['Everything in Pro', 'Up to 10 members', 'Shared programmes', 'Coach dashboard'],
  },
];

const faqs = [
  ['Do I need equipment?', 'No. Every workout uses bodyweight only. A chair, a towel and a wall are the most you will need.'],
  ['Do I need an account?', 'Not on the Free plan. Your workouts and history are saved in your browser on this device.'],
  ['Can I use it on my phone?', 'Yes. PulseFit is designed for phones first. Open it in your browser and add it to your home screen.'],
  ['Is this medical advice?', 'No. If you have a health condition or injury, check with a doctor or physiotherapist before starting.'],
];

export default function Pricing() {
  const [yearly, setYearly] = useState(false);
  return (
    <>
      <PageHeader eyebrow="Pricing" title="Simple plans.">
        Start free and stay free as long as you like. Upgrade when you want more.
      </PageHeader>
      <section className="section container" style={{ paddingTop: '1rem' }}>
        <div className="billing" role="tablist" aria-label="Billing period">
          <button role="tab" aria-selected={!yearly} className={!yearly ? 'is-active' : ''} onClick={() => setYearly(false)}>Monthly</button>
          <button role="tab" aria-selected={yearly} className={yearly ? 'is-active' : ''} onClick={() => setYearly(true)}>Yearly · save 33%</button>
        </div>
        <div className="plans">
          {plans.map((p, i) => (
            <div key={p.name} className={`plan reveal ${p.hot ? 'is-hot' : ''}`} style={{ '--d': `${i * 0.08}s` }}>
              {p.hot && <span className="plan__tag">Most popular</span>}
              <h3>{p.name}</h3>
              <div className="plan__price">
                <b key={String(yearly)} className="swap-num">${yearly ? p.yearly : p.monthly}</b>
                <span className="muted">{p.monthly === 0 ? 'forever' : yearly ? '/ year' : '/ month'}</span>
              </div>
              <ul>{p.perks.map((x) => <li key={x}>{x}</li>)}</ul>
              <Link to="/app" className={`btn ${p.hot ? '' : 'btn--ghost'} btn--block`}>{p.cta}</Link>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: '0.85rem', marginTop: '1rem' }}>
          Pro and Team features are coming soon. Prices are in US dollars.
        </p>
      </section>

      <section className="section container" style={{ paddingTop: 0 }}>
        <h2 className="section-title reveal">Questions</h2>
        <div className="faq">
          {faqs.map(([q, a]) => (
            <details key={q} className="reveal"><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>
    </>
  );
}
