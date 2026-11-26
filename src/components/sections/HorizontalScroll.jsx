import { useEffect, useRef } from 'react';
import './HorizontalScroll.css';

/* Pinned section: scrolling vertically moves the track horizontally. */
export default function HorizontalScroll({ title, children }) {
  const wrap = useRef();
  const track = useRef();

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const w = wrap.current, t = track.current;
      if (!w || !t) return;
      const dist = Math.max(t.scrollWidth - window.innerWidth, 0);
      w.style.height = `${dist + window.innerHeight}px`;
      const rect = w.getBoundingClientRect();
      const p = Math.min(Math.max(-rect.top / Math.max(dist, 1), 0), 1);
      t.style.transform = `translate3d(${-p * dist}px,0,0)`;
      w.style.setProperty('--progress', p.toFixed(4));
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    const ro = new ResizeObserver(req);
    ro.observe(track.current);
    return () => {
      window.removeEventListener('scroll', req);
      window.removeEventListener('resize', req);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="hscroll" ref={wrap}>
      <div className="hscroll__sticky">
        <div className="hscroll__head container">
          <h2 className="section-title">{title}</h2>
          <div className="hscroll__bar"><span /></div>
        </div>
        <div className="hscroll__track" ref={track}>{children}</div>
      </div>
    </section>
  );
}
