import { useRef } from 'react';

/* A horizontally scrollable strip: drag with mouse, swipe on touch, or use shift+wheel. */
export default function DragStrip({ children, className = '' }) {
  const ref = useRef();
  const s = useRef({ down: false, x: 0, left: 0, moved: false });

  const onDown = (e) => {
    if (e.pointerType !== 'mouse') return; // touch uses native momentum scrolling
    Object.assign(s.current, { down: true, x: e.clientX, left: ref.current.scrollLeft, moved: false });
  };
  const onMove = (e) => {
    if (!s.current.down) return;
    const dx = e.clientX - s.current.x;
    if (Math.abs(dx) > 4) s.current.moved = true;
    ref.current.scrollLeft = s.current.left - dx;
  };
  const end = () => (s.current.down = false);
  const onClickCapture = (e) => {
    if (s.current.moved) { e.preventDefault(); e.stopPropagation(); s.current.moved = false; }
  };

  return (
    <div
      ref={ref}
      className={`dragstrip ${className}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={end}
      onPointerLeave={end}
      onClickCapture={onClickCapture}
    >
      {children}
    </div>
  );
}
