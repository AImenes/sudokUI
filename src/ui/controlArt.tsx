import React from 'react';
import { useSettings, type ButtonStyle } from '../state/settings';

// Each text fallback identifies one drawing in Regular and one mask in
// Smoothened. Help and the live keys share the same pair. Swap, Gather and
// Hide have their own stateful drawings in buttonHelp.tsx.
const signs: Record<string, [string, React.ReactNode]> = {
  '⏸': ['pause', <>
    <rect x="5" y="3" width="5" height="18" rx="1.5" fill="var(--ink-gold)" />
    <rect x="14" y="3" width="5" height="18" rx="1.5" fill="var(--ink-gold)" />
  </>],
  '⏵': ['resume', <>
    <path d="M6 3L21 12L6 21Z" fill="var(--ink-gold)" />
  </>],
  '🎨': ['presets', <>
    <path d="M21.8 10.5C21.8 5.5 17.3 2 12 2a10 10 0 0 0 0 20c3 0 3.5-2.2 2.5-4.1-.8-1.5.1-3.4 2-3.4h1.7c2 0 3.6-1.5 3.6-4Z" stroke="var(--ink-steel)" />
    <circle cx="6.5" cy="12.5" r="2" fill="var(--ink-sky)" />
    <circle cx="9.2" cy="7.5" r="2" fill="var(--ink-pink)" />
    <circle cx="15.1" cy="7.2" r="2" fill="var(--ink-gold)" />
  </>],
  '☀️': ['sun', <>
    <circle cx="12" cy="12" r="5.4" fill="var(--ink-gold)" />
    <path d="M12 1v2.2m0 17.6V23M1 12h2.2m17.6 0H23M4 4l1.8 1.8m12.4 12.4L20 20M4 20l1.8-1.8M18.2 5.8L20 4" stroke="var(--ink-gold)" />
  </>],
  'ⓘ': ['help', <>
    <circle cx="12" cy="12" r="10" fill="var(--ink-sky)" />
    <path d="M12 11v6m0-10v.1" strokeWidth="2.6" stroke="var(--ink-cut)" />
  </>],
  '⚙': ['settings', <>
    <g fill="var(--ink-steel)">
    <path d="M9 1.5H15L16 5L19.5 4.5L22.5 9.5L20 12L22.5 14.5L19.5 19.5L16 19L15 22.5H9L8 19L4.5 19.5L1.5 14.5L4 12L1.5 9.5L4.5 4.5L8 5Z" />
    </g>
    <circle cx="12" cy="12" r="4.3" fill="var(--ink-cut)" />
  </>],
  '▦': ['new', <>
    <rect x="2" y="3" width="17" height="17" rx="2.5" stroke="var(--ink-sky)" />
    <path d="M8 3V20M13.5 13V20M3 9H9M3 14H19" strokeWidth="1.5" stroke="var(--ink-sky)" />
    <circle cx="17.5" cy="7" r="6.8" fill="var(--ink-leaf)" />
    <path d="M17.5 3.7V10.3M14.2 7H20.8" stroke="var(--ink-cut)" />
  </>],
  '🎓': ['learn', <>
    <path d="M4 10V17L12 21L20 17V10Z" fill="var(--ink-sky)" />
    <path d="M.3 8L12 2L23.7 8L12 14Z" fill="var(--ink-violet)" />
    <path d="M21 9V17" stroke="var(--ink-gold)" />
  </>],
  '⇅': ['import', <>
    <path d="M3 14V20H21V14" stroke="var(--ink-steel)" />
    <path d="M12 2V14M7 9L12 14L17 9" stroke="var(--ink-leaf)" strokeWidth="2.6" />
  </>],
  '🔗': ['share', <>
    <path d="M9.5 14.5L14.5 9.5M8 8L9.6 6.4A5 5 0 1 1 17.6 14.4L16.3 15.7" stroke="var(--ink-sky)" strokeWidth="2.6" />
    <path d="M16 16L14.4 17.6A5 5 0 1 1 6.4 9.6L7.7 8.3" stroke="var(--ink-mint)" strokeWidth="2.6" />
  </>],
  '↺': ['restart', <>
    <path d="M3.5 10A8.8 8.8 0 1 1 4.4 17" stroke="var(--ink-gold)" strokeWidth="2.7" />
    <path d="M1.5 3L2.5 12L11 10Z" fill="var(--ink-gold)" />
  </>],
  '↩': ['undo', <>
    <path d="M8 4L3 9L8 14M3 9H15A6 6 0 0 1 15 21H9" stroke="var(--ink-sky)" />
  </>],
  '↪': ['redo', <>
    <path d="M16 4L21 9L16 14M21 9H9A6 6 0 0 0 9 21H15" stroke="var(--ink-sky)" />
  </>],
  '⌫': ['erase', <>
    <path d="M2 12L7 5H20Q22 5 22 7V17Q22 19 20 19H7Z" fill="var(--ink-pink)" />
    <path d="M11 9L17 15M17 9L11 15" stroke="var(--ink-cut)" />
  </>],
  '✓': ['check', <>
    <path d="M3.5 12L9 17.5L20.5 6" stroke="var(--ink-leaf)" strokeWidth="3" />
  </>],
  '💡': ['hint', <>
    <path d="M9 17C9 13 5 13 5 9a7 7 0 0 1 14 0c0 4-4 5-4 8Z" fill="var(--ink-gold)" />
    <path d="M10 20H14" stroke="var(--ink-steel)" strokeWidth="2.8" />
  </>],
  '🔎': ['scan', <>
    <path d="M14 14L21 21" stroke="var(--ink-steel)" strokeWidth="3.5" />
    <circle cx="10" cy="10" r="7" stroke="var(--ink-sky)" />
    <circle cx="10" cy="10" r="6" fill="var(--ink-sky)" opacity=".22" />
  </>],
  '≡': ['steps', <>
    <path d="M8 5H21M8 12H21M8 19H21" stroke="var(--ink-steel)" />
    <path d="M3 5h.3M3 12h.3M3 19h.3" stroke="var(--ink-sky)" strokeWidth="3.2" />
  </>],
  '⛓': ['chain', <>
    <path d="M5 17L12 7L19 17" stroke="var(--ink-steel)" />
    <circle cx="5" cy="17" r="3.7" fill="var(--ink-sky)" />
    <circle cx="12" cy="7" r="3.7" fill="var(--ink-violet)" />
    <circle cx="19" cy="17" r="3.7" fill="var(--ink-mint)" />
  </>],
  '⌗': ['auto', <>
    <path d="M9 3L6 21M18 3L15 21M3 8H22M2 16H21" stroke="var(--ink-mint)" />
  </>],
  '✎': ['fill', <>
    <path d="M4 15L16.5 2.5L21.5 7.5L9 20L3 21Z" fill="var(--ink-gold)" />
    <path d="M12 7L17.5 12.5" stroke="var(--ink-cut)" />
    <path d="M3 21L4 17L7 20Z" fill="var(--ink-steel)" />
  </>],
};

function Painted({ art, preview }: { art: React.ReactNode; preview?: ButtonStyle }) {
  const style = useSettings((s) => preview ?? s.buttonStyle);
  if (style !== 'regular') return null;
  return (
    <svg className="painted" viewBox="0 0 24 24" width="19" height="19" fill="none"
      aria-hidden="true" focusable="false" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.1">
      {art}
    </svg>
  );
}

/** Props for the icon holder. Preserve the symbol for forced colours. */
export function controlArt(symbol: React.ReactNode, preview?: ButtonStyle) {
  const pair = typeof symbol === 'string' ? signs[symbol] : undefined;
  if (!pair) return { children: symbol };
  return {
    'data-sign': pair[0],
    children: <>{symbol}<Painted art={pair[1]} preview={preview} /></>
  };
}
