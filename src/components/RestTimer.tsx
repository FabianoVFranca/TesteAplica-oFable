import { useEffect, useRef, useState } from 'react';
import { beep } from '../audio';

interface Props {
  seconds: number;
  onClose: () => void;
}

export default function RestTimer({ seconds, onClose }: Props) {
  const [remaining, setRemaining] = useState(seconds);
  const doneRef = useRef(false);

  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      const left = Math.max(0, seconds - elapsed);
      setRemaining(left);
      if (left === 0 && !doneRef.current) {
        doneRef.current = true;
        beep();
        if ('vibrate' in navigator) navigator.vibrate?.([200, 100, 200]);
      }
    }, 250);
    return () => clearInterval(id);
  }, [seconds]);

  const done = remaining === 0;
  const mm = Math.floor(remaining / 60)
    .toString()
    .padStart(2, '0');
  const ss = (remaining % 60).toString().padStart(2, '0');

  return (
    <div className="timer-overlay" onClick={onClose}>
      <div className="muted">Descanso</div>
      <div className={`timer-count${done ? ' done' : ''}`}>
        {done ? 'Vai!' : `${mm}:${ss}`}
      </div>
      <div className="row" style={{ width: '80%' }} onClick={(e) => e.stopPropagation()}>
        <button
          className="btn-ghost"
          onClick={() => setRemaining((r) => r + 15)}
          disabled={done}
        >
          +15s
        </button>
        <button className="btn-primary" onClick={onClose}>
          {done ? 'Continuar' : 'Pular'}
        </button>
      </div>
    </div>
  );
}
