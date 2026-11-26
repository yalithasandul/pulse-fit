import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import ErrorBoundary from '../components/ui/ErrorBoundary';
import { hasWebGL } from '../utils/webgl';
import { useStore } from './store';
import { itemById } from '../data/cosmetics';
import { IconMobility } from '../components/ui/Icons';

const TrainerView = lazy(() => import('../components/three/Trainer'));

/* The 3D trainer demonstrating an exercise. Loads on demand, pauses when off-screen,
   and falls back to a simple placeholder if 3D is unavailable — it can never crash the page. */
export default function TrainerStage({ exercise, paused = false, className = '', trainer, hint = true, mood = 'calm', zoom = false }) {
  const { settings } = useStore();
  // ?try=gender:male,face:anime,hair:spiky,acc:acc-cap,mood:happy overrides the look (preview/testing only)
  const [test] = useState(() => {
    const m = /[?&]try=([^&]+)/.exec(window.location.hash);
    return m ? Object.fromEntries(decodeURIComponent(m[1]).split(',').map((kv) => kv.split(':'))) : null;
  });
  let t = trainer || settings.trainer;
  if (test) {
    const g = test.gender || t.gender;
    const acc = { ...t.acc };
    (test.acc || '').split('+').filter(Boolean).forEach((id) => { const it = itemById[id]; if (it?.slot) acc[it.slot] = id; });
    t = { ...t, gender: g, hair: test.hair || t.hair, hairSeed: test.seed ? +test.seed : t.hairSeed, helmet: test.helmet || t.helmet, acc, hairColor: test.hc ? '#' + test.hc : t.hairColor, outfit: test.outfit ? '#' + test.outfit : t.outfit, skin: test.skin ? '#' + test.skin : t.skin, helmetColors: test.neon ? { ...t.helmetColors, [test.helmet || t.helmet]: '#' + test.neon } : t.helmetColors };
    if (test.mood) mood = test.mood;
  }
  // ?duo=gender:male,helmet:racer,acc:acc-horns+acc-cape adds a training partner (marketing shots)
  const [look2] = useState(() => {
    const m = /[?&]duo=([^&]+)/.exec(window.location.hash);
    if (!m) return null;
    const d = Object.fromEntries(decodeURIComponent(m[1]).split(',').map((kv) => kv.split(':')));
    const acc = {};
    (d.acc || '').split('+').filter(Boolean).forEach((id) => { const it = itemById[id]; if (it?.slot) acc[it.slot] = id; });
    const colors = {};
    (d.ac || '').split('+').filter(Boolean).forEach((x, i) => { const id = Object.values(acc)[i]; if (id) colors[id] = '#' + x; });
    return { ...t, gender: d.gender || 'male', helmet: d.helmet || 'racer', acc, accColors: colors, outfit: d.outfit ? '#' + d.outfit : '#22c7ff', skin: d.skin ? '#' + d.skin : t.skin, helmetColors: d.neon ? { [d.helmet || 'racer']: '#' + d.neon } : {} };
  });
  const [webgl] = useState(hasWebGL);
  const [visible, setVisible] = useState(true);
  // ?pose=1.2 in the URL freezes the animation at that second (handy for checking poses)
  const [closeup] = useState(() => /[?&]closeup=(\w+)/.exec(window.location.hash)?.[1]);
  const [freeze] = useState(() => {
    const m = /[?&]pose=([\d.]+)/.exec(window.location.hash);
    return m ? parseFloat(m[1]) : undefined;
  });
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const fallback = <div className="tstage__fallback"><IconMobility /></div>;
  return (
    <div ref={ref} className={`tstage ${className}`} {...(zoom ? { 'data-lenis-prevent': '', onContextMenu: (e) => e.preventDefault() } : {})}>
      {webgl ? (
        <ErrorBoundary fallback={fallback}>
          <Suspense fallback={<div className="tstage__loading" />}>
            <TrainerView exercise={exercise} paused={paused} active={visible} freeze={freeze} closeup={closeup} look={t} look2={look2} mood={mood} zoom={zoom} />
          </Suspense>
        </ErrorBoundary>
      ) : fallback}
      {hint && webgl && <span className="tstage__hint">{zoom ? 'Drag: rotate · Scroll/pinch: zoom · Right-drag / two fingers: move' : 'Drag to rotate'}</span>}
    </div>
  );
}
