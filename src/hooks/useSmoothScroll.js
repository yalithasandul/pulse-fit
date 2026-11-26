import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';

let lenis = null;
export const getLenis = () => lenis;

/* Buttery wheel/trackpad scrolling. Native touch scrolling is kept on phones. */
export default function useSmoothScroll() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try {
      // vertical gestures scroll the page; sideways trackpad swipes are left to horizontal strips
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true, orientation: 'vertical', gestureOrientation: 'vertical' });
    } catch {
      lenis = null;
      return;
    }
    let raf;
    const loop = (t) => {
      lenis?.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  useEffect(() => {
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, [pathname]);
}
