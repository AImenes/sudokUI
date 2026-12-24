// HoDoKu's mark: a hand-drawn H before a number that is HoDoKu's, where there
// is no room for the words "HoDoKu rating". It stands where the Split S
// stands before sudokUI's own number (OwnMark.tsx; styles.css, .own-mark).
// Drawn here from scratch, after the brush lettering of HoDoKu's own logo.
// For the eye alone: the name is in the words around it.
import React from 'react';

export const HodokuMark = () => (
  <svg className="hodoku-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M7 3.3C6.9 9 5.3 13.6 5.5 18.5c.1 1.9 1.4 2.9 3 2.5M17 1.9c-1 6-1.9 11-1.5 15.6.2 2.2 1.3 3.9 3.2 4.6M2 14.3c6.2-.4 13.4-1.5 20-3.5" />
  </svg>
);
