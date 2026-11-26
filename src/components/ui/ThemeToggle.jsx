import { useTheme } from '../../context/ThemeContext';
import './ThemeToggle.css';

/* Sun ↔ moon morphing switch. */
export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';
  return (
    <button
      type="button"
      className={`theme-toggle ${isLight ? 'is-light' : ''}`}
      onClick={toggleTheme}
      aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
      title={isLight ? 'Dark theme' : 'Light theme'}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <mask id="tt-moon">
          <rect width="24" height="24" fill="#fff" />
          <circle className="tt-bite" cx="17" cy="7" r="7" fill="#000" />
        </mask>
        <circle className="tt-core" cx="12" cy="12" r="6" mask="url(#tt-moon)" />
        <g className="tt-rays">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="12" y1="1.5" x2="12" y2="3.5" transform={`rotate(${a} 12 12)`} />
          ))}
        </g>
      </svg>
    </button>
  );
}
