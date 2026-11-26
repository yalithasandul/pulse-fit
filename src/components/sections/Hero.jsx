import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ErrorBoundary from '../ui/ErrorBoundary';
import { featured, minutes } from '../../data/workouts';
import { categoryIcon } from '../ui/Icons';
import { useTheme } from '../../context/ThemeContext';
import { hasWebGL } from '../../utils/webgl';
import './Hero.css';

const HeroScene = lazy(() => import('../three/HeroScene'));
const n = featured.length;
const AUTOPLAY_MS = 5500;
const SENS = 0.005;
const STEP = (Math.PI * 2) / n;

export default function Hero() {
  const [active, setActive] = useState(0);
  const [tick, setTick] = useState(0);
  const [held, setHeld] = useState(false);
  const [running, setRunning] = useState(true);
  const [webgl] = useState(hasWebGL);
  const [canvasKey, setCanvasKey] = useState(0);
  const [lost, setLost] = useState(0);
  const dragRef = useRef({ target: 0, dragging: false, moved: false });
  const stageRef = useRef(null);
  const { setAccent } = useTheme();
  const item = featured[active];

  useEffect(() => setAccent(item.accent), [item, setAccent]);

  const go = useCallback((i) => { setActive(((i % n) + n) % n); setTick((t) => t + 1); }, []);

  // pause the 3D scene and autoplay when off-screen or the tab is hidden
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let onScreen = true;
    const sync = () => setRunning(onScreen && document.visibilityState === 'visible');
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); });
    io.observe(el);
    document.addEventListener('visibilitychange', sync);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', sync); };
  }, []);

  useEffect(() => {
    if (held || !running) return;
    const id = setTimeout(() => setActive((a) => (a + 1) % n), AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [active, tick, held, running]);

  const onLost = useCallback(() => { setLost((c) => c + 1); setTimeout(() => setCanvasKey((k) => k + 1), 250); }, []);

  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    setHeld(true);
    const d = dragRef.current;
    Object.assign(d, { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastT: performance.now(), startTarget: d.target, velocity: 0, dragging: true, moved: false, captured: false });
  };
  const onMove = (e) => {
    const d = dragRef.current;
    if (!d.dragging || e.pointerId !== d.pointerId) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) return onUp(e);
    const dx = e.clientX - d.startX;
    // on touch, a mostly-vertical swipe is a page scroll: let it go
    if (!d.moved && e.pointerType !== 'mouse' && Math.abs(e.clientY - d.startY) > Math.abs(dx) && Math.abs(e.clientY - d.startY) > 8) {
      d.dragging = false; setHeld(false); return;
    }
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); d.captured = true; } catch { /* ignore */ }
    }
    const now = performance.now();
    d.velocity = d.velocity * 0.7 + ((e.clientX - d.lastX) / Math.max(now - d.lastT, 1)) * 0.3;
    d.lastX = e.clientX;
    d.lastT = now;
    if (d.moved) d.target = d.startTarget + dx * SENS;
  };
  const onUp = (e) => {
    const d = dragRef.current;
    if (!d.dragging) return;
    d.dragging = false;
    setHeld(false);
    if (d.captured) { try { e.currentTarget.releasePointerCapture(d.pointerId); } catch { /* ignore */ } }
    if (performance.now() - d.lastT > 90) d.velocity = 0;
    if (d.moved) {
      const fling = Math.max(Math.min(d.velocity * 220 * SENS, STEP * 2), -STEP * 2);
      d.target = Math.round((d.target + fling) / STEP) * STEP;
      go(Math.round(-d.target / STEP));
    } else setTick((t) => t + 1);
    setTimeout(() => (d.moved = false), 0);
  };
  const onKey = (e) => {
    if (e.key === 'ArrowRight') go(active + 1);
    if (e.key === 'ArrowLeft') go(active - 1);
  };

  const Icon = categoryIcon[item.category];
  const fallback = <div className="hero__fallback"><Icon /></div>;

  return (
    <section className="hero" aria-label="Featured workouts">
      <div className="hero__bg" aria-hidden="true">
        <span className="blob b1" />
        <span className="blob b2" />
        <span key={item.word} className="hero__word">{item.word}</span>
      </div>

      <div className="hero__copy container">
        <p className="eyebrow">Your pocket personal trainer</p>
        <h1 className="hero__title">
          Train smarter.<br /><em key={item.id} className="swap">{item.category}</em> today.
        </h1>
        <p key={item.id + 'd'} className="hero__desc swap">
          <b>{item.name}</b> — {item.desc}
        </p>
        <div className="hero__meta">
          <span className="chip swap" key={item.id + 'm'}>{minutes(item)} min</span>
          <span className="chip swap" key={item.id + 'l'}>{item.level}</span>
          <span className="chip chip--ghost swap" key={item.id + 'e'}>No equipment</span>
        </div>
        <div className="hero__cta">
          <Link to={`/app/play/${item.id}`} className="btn">Start free workout</Link>
          <Link to="/workouts" className="btn btn--ghost">Browse workouts</Link>
        </div>
      </div>

      <div
        className="hero__stage"
        ref={stageRef}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        aria-roledescription="carousel"
        aria-label="Drag, tap or use the arrow keys to browse workout types"
      >
        {webgl && lost < 3 ? (
          <ErrorBoundary key={canvasKey} fallback={fallback}>
            <Suspense fallback={fallback}>
              <HeroScene items={featured} active={active} onSelect={go} dragRef={dragRef} running={running} onContextLost={onLost} />
            </Suspense>
          </ErrorBoundary>
        ) : fallback}
      </div>

      <div className="hero__controls container">
        <button className="arrow" onClick={() => go(active - 1)} aria-label="Previous">←</button>
        <div className="dots" role="tablist">
          {featured.map((p, i) => (
            <button key={p.id} role="tab" aria-selected={i === active} aria-label={p.category}
              className={`dot ${i === active ? 'is-active' : ''}`} onClick={() => go(i)}>
              <span>{p.category}</span>
            </button>
          ))}
        </div>
        <button className="arrow" onClick={() => go(active + 1)} aria-label="Next">→</button>
      </div>
    </section>
  );
}
