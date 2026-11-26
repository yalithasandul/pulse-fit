import { useEffect, useRef, useState } from 'react';
import { loadDetectors, createCounter, createGestureFilter, BONES } from './cameraCoach';

/* Small camera window: shows you with a skeleton overlay, counts reps for the current
   exercise and turns hand gestures into commands. Everything runs on the device. */
export default function CameraCoach({ exerciseId, stepKey, counting, onReps, onCommand, onClose }) {
  const video = useRef(null);
  const canvas = useRef(null);
  const [status, setStatus] = useState('loading'); // loading | ready | denied | error
  const [view, setView] = useState({ reps: 0, holdS: 0, cue: '', type: 'rep' });
  const [toast, setToast] = useState('');
  const counter = useRef(null);
  const cb = useRef({ onReps, onCommand, counting });
  cb.current = { onReps, onCommand, counting };

  // a fresh counter for every exercise block (= one set)
  useEffect(() => {
    counter.current = exerciseId ? createCounter(exerciseId) : null;
    setView({ reps: 0, holdS: 0, cue: '', type: counter.current?.rule.type || 'rep' });
  }, [exerciseId, stepKey]);

  useEffect(() => {
    let stream, raf, stopped = false, det, frame = 0;
    const gestureFilter = createGestureFilter();
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
      } catch {
        if (!stopped) setStatus('denied');
        return;
      }
      if (stopped) { stream.getTracks().forEach((t) => t.stop()); return; }
      video.current.srcObject = stream;
      await video.current.play().catch(() => {});
      try { det = await loadDetectors(); } catch { if (!stopped) setStatus('error'); return; }
      if (stopped) return;
      setStatus('ready');
      let lastTs = 0;
      const loop = () => {
        if (stopped) return;
        raf = requestAnimationFrame(loop);
        const v = video.current;
        const now = performance.now();
        if (!v || v.readyState < 2 || now - lastTs < 66) return; // ~15 detections per second
        lastTs = now;
        frame++;
        try {
          if (frame % 2 === 0) {
            const res = det.pose.detectForVideo(v, now);
            const lm = res.landmarks?.[0];
            draw(lm);
            if (counter.current && cb.current.counting) {
              const st = counter.current.update(lm, now);
              setView((old) => {
                const holdS = Math.floor(st.holdMs / 1000);
                if (old.reps !== st.reps) cb.current.onReps?.(st.reps, holdS);
                else if (holdS !== old.holdS) cb.current.onReps?.(st.reps, holdS);
                return old.reps === st.reps && old.holdS === holdS && old.cue === st.cue ? old : { ...old, reps: st.reps, holdS, cue: st.cue };
              });
            }
          } else {
            const g = det.gesture.recognizeForVideo(v, now);
            const top = g.gestures?.[0]?.[0];
            const cmd = top && gestureFilter(top.categoryName, top.score, now);
            if (cmd) {
              cb.current.onCommand?.(cmd);
              setToast({ next: '👍 Next', pause: '✋ Pause / resume', prev: '👎 Back' }[cmd]);
              setTimeout(() => setToast(''), 1200);
            }
          }
        } catch { /* a dropped frame is fine */ }
      };
      loop();
    })();

    function draw(lm) {
      const c = canvas.current;
      const v = video.current;
      if (!c || !v) return;
      c.width = v.videoWidth || 640;
      c.height = v.videoHeight || 480;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, c.width, c.height);
      if (!lm) return;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#9be22d';
      for (const [a, b] of BONES) {
        if ((lm[a].visibility ?? 1) < 0.4 || (lm[b].visibility ?? 1) < 0.4) continue;
        ctx.beginPath();
        ctx.moveTo(lm[a].x * c.width, lm[a].y * c.height);
        ctx.lineTo(lm[b].x * c.width, lm[b].y * c.height);
        ctx.stroke();
      }
    }

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="camcoach">
      <div className="camcoach__view">
        <video ref={video} playsInline muted />
        <canvas ref={canvas} />
        {status === 'loading' && <div className="camcoach__msg">Starting camera coach…<small>First time downloads ~13 MB</small></div>}
        {status === 'denied' && <div className="camcoach__msg">Camera blocked<small>Allow camera access in your browser to use the coach.</small></div>}
        {status === 'error' && <div className="camcoach__msg">Couldn’t load the coach<small>Check your internet connection and try again.</small></div>}
        {toast && <div className="camcoach__toast">{toast}</div>}
        <button className="camcoach__close" onClick={onClose} aria-label="Turn camera coach off">✕</button>
      </div>
      {status === 'ready' && (
        <div className="camcoach__stats">
          {view.type === 'hold'
            ? <><b>{view.holdS}s</b><small>in position</small></>
            : <><b>{view.reps}</b><small>reps this set</small></>}
          {view.cue && <span className="camcoach__cue">{view.cue}</span>}
        </div>
      )}
      <p className="camcoach__help">👍 next · ✋ pause · 👎 back</p>
    </div>
  );
}
