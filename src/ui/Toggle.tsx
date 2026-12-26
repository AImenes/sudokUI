// A switch with its name and what it does, as Settings and You draw it.
import React from 'react';
import { nameIfBroken, softHyphens, switchHyphens } from '../content/softHyphens';

export function Toggle({
  label,
  hint,
  value,
  onChange,
  disabled = false,
  sub = false
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  /** a part of the setting above it, drawn indented under it */
  sub?: boolean;
}) {
  // a long word may break at its syllables on a narrow phone; the switch is
  // still named by the plain words, as the label around it would name it
  const broken = !!nameIfBroken(label) || (!!hint && !!nameIfBroken(hint));
  return (
    <label className={['setting-row', sub && 'sub', disabled && 'disabled'].filter(Boolean).join(' ')}>
      <div className="setting-text">
        <span>{softHyphens(label)}</span>
        {hint && <small>{switchHyphens(hint)}</small>}
      </div>
      <button
        role="switch"
        aria-label={broken ? [label, hint].filter(Boolean).join(' ') : undefined}
        aria-checked={value}
        disabled={disabled}
        className={`switch ${value ? 'on' : ''}`}
        onClick={() => onChange(!value)}
      >
        <span className="knob" />
      </button>
    </label>
  );
}
