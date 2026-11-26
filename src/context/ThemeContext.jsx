import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const ThemeContext = createContext({ setAccent: () => {}, theme: 'dark', toggleTheme: () => {} });
const STORAGE_KEY = 'pf-theme';

function mixHex(hex, target, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s) => Math.round(((n >> s) & 255) + (target - ((n >> s) & 255)) * amt);
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}

function initialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* storage blocked */ }
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

/* Accent follows the selected product. Two variants are published so each theme
   can pick a readable one: --accent-soft (on dark) and --accent-deep (on light). */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // follow the OS setting until the user picks one explicitly
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: light)');
    if (!mq) return;
    const onChange = (e) => {
      try { if (localStorage.getItem(STORAGE_KEY)) return; } catch { /* ignore */ }
      setTheme(e.matches ? 'light' : 'dark');
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    root.classList.add('theme-anim');
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
      return next;
    });
    setTimeout(() => root.classList.remove('theme-anim'), 600);
  }, []);

  const setAccent = useCallback((hex) => {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
    const root = document.documentElement.style;
    root.setProperty('--accent', hex);
    root.setProperty('--accent-soft', mixHex(hex, 255, 0.35));
    root.setProperty('--accent-deep', mixHex(hex, 0, 0.25));
  }, []);

  const value = useMemo(() => ({ setAccent, theme, toggleTheme }), [setAccent, theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
