import React, { useEffect, useState } from 'react';
import { useT } from '../content/i18n';

/** The real range control puts its thumb and Nutella at the same fraction
 * of the board width. Drag, tap anywhere in her row or use the arrow keys.
 * Hiding the row during pause keeps her place and avoids repeating the tip. */
export function Poodle({ paused }: { paused: boolean }) {
  const t = useT();
  const [position, setPosition] = useState(100);
  const [tip, setTip] = useState(true);

  useEffect(() => {
    if (!tip || paused) return;
    const timeout = window.setTimeout(() => setTip(false), 3500);
    return () => window.clearTimeout(timeout);
  }, [tip, paused]);

  return (
    <div className="poodle-wrap" hidden={paused}>
      <input
        type="range"
        min={0}
        max={100}
        value={position}
        aria-label={t('Nutella the poodle')}
        onChange={e => {
          setTip(false);
          setPosition(e.currentTarget.valueAsNumber);
        }}
        onPointerDown={() => setTip(false)}
      />
      <img
        className="poodle"
        src="/poodle.png"
        alt=""
        width="88"
        height="88"
        draggable={false}
        style={{ left: `${position}%`, transform: `translateX(-${position}%)` }}
      />
      {tip && <span className="poodle-tip" aria-hidden="true">{t('drag me')} 🐾</span>}
    </div>
  );
}
