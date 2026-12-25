import React from 'react';

/** The Split S, as identity/mark.svg has it: drawn here, so that a contrast theme of the system's can colour it. */
export const SplitS = () => (
  <svg className="split-s" viewBox="16 16 68 68" aria-hidden="true" focusable="false">
    <path d="M60 16H36C9 16 9 58 36 58H39L55 42H36C29 42 29 32 36 32H60Z" />
    <path transform="rotate(180 50 50)" d="M60 16H36C9 16 9 58 36 58H39L55 42H36C29 42 29 32 36 32H60Z" />
    <rect x="68" y="16" width="16" height="16" rx="4" />
    <rect x="16" y="68" width="16" height="16" rx="4" />
  </svg>
);
