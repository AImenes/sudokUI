import { useRef, type MouseEvent } from 'react';
import { secondHalf, type Press } from './send';

/** Expanding a question can scroll its destructive button under the
 * opening finger. A double press there is still one request. Keyboard
 * and assistive activation have detail zero and focus starts on Cancel. */
export function useConfirmationPress() {
  const opening = useRef<Press & { x: number; y: number } | null>(null);
  return {
    remember(e: MouseEvent) {
      opening.current = e.detail ? { x: e.clientX, y: e.clientY, at: e.timeStamp, count: e.detail } : null;
    },
    repeated(e: MouseEvent) {
      const start = opening.current;
      return !!start && e.detail !== 0 && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 24 && secondHalf(start, e);
    }
  };
}
