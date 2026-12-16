// A heading's words as the app shows them: with soft hyphens where a long
// word may break on a zoomed phone, and each such word in a box of its own,
// so it breaks only where it is wider than the heading's line, at a
// syllable, with a hyphen (src/content/softHyphens.ts, headingPieces; the
// box is .lw in styles.css). For the eyes only: what names the heading for
// a screen reader (a dialog's aria-label, a button's) keeps the plain
// words (nameIfHeadingBroken).
import React from 'react';
import { headingPieces, headingHyphens, LONG_WORD } from '../content/softHyphens';

export function headingWords(text: string): React.ReactNode {
  const pieces = headingPieces(text);
  if (!pieces.some((p) => p.long)) return text;
  return pieces.map((p, k) =>
    p.long ? (
      <span key={k} className={LONG_WORD}>
        {p.text}
      </span>
    ) : (
      p.text
    )
  );
}

/** a control's name for screen readers when its heading words get soft hyphens: the plain words; none when they get none */
export const nameIfHeadingBroken = (text: string): string | undefined => (headingHyphens(text) === text ? undefined : text);
