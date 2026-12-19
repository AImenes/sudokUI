import { useEffect, useRef } from 'react';
import type { Level } from '../engine/ratings';
import { paletteOf, startShow } from './celebrate';

/** One finite show behind the result. A hidden tab doesn't owe the player
 *  the rest of a celebration when they return. Replay starts a new one. */
export function Fireworks({ smooth, level }: { smooth: boolean; level: Level }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || document.hidden) return;
    const show = startShow(canvas, paletteOf(document.documentElement.dataset.theme, smooth), Math.random, smooth, level);
    let buzzing = false;
    try {
      if (show.running() && typeof navigator.vibrate === 'function') {
        buzzing = navigator.vibrate(smooth || level === 'Easy' ? 35 : [40, 70, 40, 70, 90]);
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
  }, [smooth, level]);
  return <canvas ref={ref} className="fireworks" data-level={level} aria-hidden="true" />;
}
