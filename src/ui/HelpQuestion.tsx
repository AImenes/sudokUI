// The question mark beside a setting's name: it opens and closes the words that explain it.
import React from 'react';

export function HelpQuestion({ label, expanded, controls, onClick }: {
  label: string; expanded: boolean; controls: string; onClick: () => void;
}) {
  return (
    <button type="button" className="hint-order-help" aria-label={label}
      aria-expanded={expanded} aria-controls={controls} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1.1-1.5 2.3M12 16.5v.1" />
      </svg>
    </button>
  );
}
