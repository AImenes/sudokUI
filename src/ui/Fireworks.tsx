import { useEffect, useRef } from 'react';
import { paletteOf, startShow } from './celebrate';

/** One finite show behind the result. A hidden tab doesn't owe the player
 *  the rest of a celebration when they return. Replay starts a new one. */
export function Fireworks({ smooth }: { smooth: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || document.hidden) return;
    const show = startShow(canvas, paletteOf(document.documentElement.dataset.theme, smooth), Math.random, smooth);
    let buzzing = false;
    try {
      if (show.running() && typeof navigator.vibrate === 'function') {
        buzzing = navigator.vibrate(smooth ? 35 : [40, 70, 40, 70, 90]);
      }
    } catch {
      // Vibration is optional.
    }
    const stop = () => {
      show.stop();
      if (buzzing) {
        buzzing = false;
        try { navigator.vibrate(0); } catch { /* unavailable in some browsers */ }
      }
    };
    const onVisibility = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      stop();
    };
  }, [smooth]);
  return <canvas ref={ref} className="fireworks" aria-hidden="true" />;
}
