import { Link } from 'react-router-dom';
import Logo from '../ui/Logo';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div>
          <Logo />
          <p className="muted footer__note">
            Guided home workouts with a coach-style timer. Your data stays on your device.
          </p>
        </div>
        <nav className="footer__links" aria-label="Footer">
          <Link to="/workouts">Workouts</Link>
          <Link to="/pricing">Pricing</Link>
          <Link to="/app">Open app</Link>
        </nav>
      </div>
      <div className="container footer__base">
        <span>© {new Date().getFullYear()} PulseFit</span>
        <span>Not medical advice. Check with a doctor before starting a new exercise programme.</span>
      </div>
    </footer>
  );
}
