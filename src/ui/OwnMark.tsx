// The Split S before a number that is sudokUI's own, where there is no room
// for the words "sudokUI rating" (styles.css, .own-mark). For the eye alone:
// the name is in the words around it.
import React from 'react';
import { BRAND } from './brand';

export const OwnMark = () => (
  <span className="brand-mark own-mark" aria-hidden="true">
    {BRAND[1]}
  </span>
);
