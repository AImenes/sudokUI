import { useId, useLayoutEffect, useRef, useState } from 'react';
import { FIRST_PUZZLE } from '../content/firstPuzzle';
import { LOGO_COUNT } from '../content/logoPuzzles';
import { useT } from '../content/i18n';
import { LEVELS, type Level } from '../engine/ratings';

function PuzzleMark() {
  return (
    <svg className="logo-puzzle-mark" aria-hidden="true" viewBox="0 0 45 45" width="42" height="42" fill="currentColor">
      {[...FIRST_PUZZLE.puzzle].map((d, i) => d !== '.' && (
        <rect key={i} x={5 * (i % 9) + 0.5} y={5 * Math.floor(i / 9) + 0.5} width="4" height="4" rx="1" />
      ))}
    </svg>
  );
}

function Chevron() {
  return (
    <svg className="logo-chevron" aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none">
      <path d="m8 5 5 5-5 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
    </svg>
  );
}

export function LogoPuzzles({ onPlay }: { onPlay: (level: Level) => void }) {
  const t = useT();
  const id = useId();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open || !box.current) return;
    const dialog = box.current.closest('.modal');
    const short = dialog && box.current.offsetHeight > dialog.clientHeight;
    box.current.scrollIntoView({ block: short ? 'start' : 'nearest' });
  }, [open]);

  return (
    <section className="new-section" aria-labelledby={id}>
      <div className="logo-puzzles" ref={box}>
        <h4 aria-labelledby={id}>
          <button className="logo-toggle" aria-labelledby={id} aria-describedby={`${id}count`}
            aria-expanded={open} aria-controls={`${id}levels`} onClick={() => setOpen(!open)}>
            <PuzzleMark />
            <span>
              <strong id={id}>{t('sudokUI puzzles')}</strong>
              <small id={`${id}count`}>{t('Five levels · {n} puzzles each', { n: LOGO_COUNT })}</small>
            </span>
            <Chevron />
          </button>
        </h4>
        <div id={`${id}levels`} hidden={!open}>
          {open && LEVELS.map((level) => (
            <button key={level} className="logo-level" data-level={level} onClick={() => onPlay(level)}>
              <span className="level-dot" aria-hidden="true" />
              <span>{t.level(level)}</span>
              <Chevron />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
