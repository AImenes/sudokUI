import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useT } from '../content/i18n';
import { useGame } from '../state/gameStore';
import { M, SIZE } from './boardLayout';

// A reading aid shared only by the explanation and its SVG overlay. It
// never selects a square, plays an armed digit or enters the saved game.
const Locator = createContext<{ cell: number | null; locate: (cell: number) => void } | null>(null);

export function HintLocator({ children }: { children: React.ReactNode }) {
  const [cell, setCell] = useState<number | null>(null);
  useEffect(() => {
    if (cell === null) return;
    const clear = () => setCell(null);
    const timer = window.setTimeout(clear, 3500);
    const unsubscribe = useGame.subscribe((s, last) => {
      if (s.hint !== last.hint || s.hintStage !== last.hintStage || s.walkIndex !== last.walkIndex ||
          s.chain !== last.chain || s.info !== last.info || s.paused || s.away) clear();
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [cell]);
  return (
    <Locator.Provider value={{ cell, locate: (next) => setCell(cell === next ? null : next) }}>
      {children}
    </Locator.Provider>
  );
}

/** Keep punctuation and shared hint text intact, including adjacent r1c7/r6c7.
 * A group like r1c78 is not a reference to just r1c7. */
export function HintText({ children }: { children: string }) {
  const t = useT();
  const locator = useContext(Locator);
  if (!locator) return <>{children}</>;
  const { cell, locate } = locator;
  return <>{children.split(/(\br[1-9]c[1-9]\b)/g).map((part, i) => {
    if (i % 2 === 0) return part;
    const at = (Number(part[1]) - 1) * 9 + Number(part[3]) - 1;
    const label = t('Highlight {cell} on the board', { cell: part });
    return (
      <button key={i} className="hint-cell" type="button" title={label}
        aria-pressed={cell === at} onClick={() => locate(at)}>{part}</button>
    );
  })}</>;
}

export function HintOutline() {
  const cell = useContext(Locator)?.cell ?? null;
  const ref = useRef<SVGRectElement>(null);
  useEffect(() => {
    const rect = ref.current;
    if (!rect) return;
    // On a short phone a long explanation can leave the named row off
    // screen. Move only far enough to show that row, keeping focus in the text.
    rect.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [cell]);
  if (cell === null) return null;
  const x = M + (cell % 9) * SIZE + 4;
  const y = M + Math.floor(cell / 9) * SIZE + 4;
  return (
    <g key={cell} className="hint-outline" aria-hidden="true" pointerEvents="none" fill="none">
      <rect x={x} y={y} width={SIZE - 8} height={SIZE - 8} rx={9} stroke="var(--cell-bg)" strokeWidth={7} />
      <rect ref={ref} x={x} y={y} width={SIZE - 8} height={SIZE - 8} rx={9} stroke="var(--accent-text)" strokeWidth={4.5} />
    </g>
  );
}
