// What every button does, in one line each: the first section of the help
// (the ⓘ in the top bar, SettingsInfo.tsx), and, for the assists, the
// question asked before the first one (Controls.tsx). A touch screen has no
// hover, so a tooltip alone explains nothing there.
import React from 'react';
import { msg, Translator } from '../content/i18n';

/**
 * Swap's icon, on its button and in the list: a cell with marks in its
 * corners and a cell with marks in its middle, and the arrows between
 * them, since "⇄" alone told nobody what is swapped. Drawn in the text's
 * colour; in a button too narrow for it, it shrinks with the button.
 */
export function SwapIcon() {
  return (
    <svg className="swap-icon" viewBox="0 0 38 14" width="38" height="14" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <rect x="0.75" y="0.75" width="12.5" height="12.5" rx="2.5" />
        <rect x="24.75" y="0.75" width="12.5" height="12.5" rx="2.5" />
        <path d="M16 4.6h6M20.2 2.8l1.8 1.8-1.8 1.8M22 9.4h-6M17.8 7.6l-1.8 1.8 1.8 1.8" strokeWidth="1.2" />
      </g>
      <g fill="currentColor">
        <circle cx="4" cy="4" r="1.3" />
        <circle cx="10" cy="4" r="1.3" />
        <circle cx="4" cy="10" r="1.3" />
        <circle cx="28" cy="7" r="1.3" />
        <circle cx="31" cy="7" r="1.3" />
        <circle cx="34" cy="7" r="1.3" />
      </g>
    </svg>
  );
}

/**
 * Gather's icon, on Swap's button while it is held where the row shows its
 * icons alone (a 320 px screen zoomed to 200%: "→ Corner" is twice the
 * button's width there): the arrow, and the cell the marks go into, drawn
 * as Swap's icon draws it, with marks in its corners or in its middle
 */
export function GatherIcon({ into }: { into: 'corner' | 'center' }) {
  return (
    <svg className="gather-icon" data-into={into} viewBox="0 0 24 14" width="24" height="14" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 7h7M5.8 4.6l2.4 2.4-2.4 2.4" strokeWidth="1.3" />
        <rect x="10.75" y="0.75" width="12.5" height="12.5" rx="2.5" />
      </g>
      <g fill="currentColor">
        {into === 'corner' ? (
          <>
            <circle cx="14" cy="4" r="1.3" />
            <circle cx="20" cy="4" r="1.3" />
            <circle cx="14" cy="10" r="1.3" />
          </>
        ) : (
          <>
            <circle cx="14" cy="7" r="1.3" />
            <circle cx="17" cy="7" r="1.3" />
            <circle cx="20" cy="7" r="1.3" />
          </>
        )}
      </g>
    </svg>
  );
}

/**
 * Hide marks' icon, on its button, in the list and by the "Marks hidden"
 * label under the board: an eye, struck through while the marks are hidden
 */
export function EyeIcon({ off = false }: { off?: boolean }) {
  return (
    <svg className="eye-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1.4 8C2.9 5.2 5.2 3.7 8 3.7s5.1 1.5 6.6 4.3c-1.5 2.8-3.8 4.3-6.6 4.3S2.9 10.8 1.4 8z" />
        <circle cx="8" cy="8" r="2" />
        {off && <path d="M2.6 13.4L13.4 2.6" />}
      </g>
    </svg>
  );
}

/**
 * The buttons, in the order the screen has them. The name is also what
 * the store and the keyboard ask for (askAssist('Hint')), so it stays
 * English here and is translated where it is shown.
 */
export const BUTTONS: { name: string; icon: React.ReactNode; text: string; assist?: true }[] = [
  // what the dot under a number key's digit means (styles.css,
  // .num-btn.all-placed): a phone has no hover to tell it, and a mark that
  // only counts could otherwise be taken for Check's verdict
  { name: msg('Number keys'), icon: '•', text: msg('A dot under a key’s digit: all nine of that digit are on the board. It counts them, and does not check that they are right.') },
  { name: msg('Undo'), icon: '↩', text: msg('Takes back your last action.') },
  { name: msg('Redo'), icon: '↪', text: msg('Brings back what Undo took away.') },
  { name: msg('Erase'), icon: '⌫', text: msg('Clears the selected cells: the digit first, then pencil marks (with auto candidates on, the struck candidates come back instead), then colours.') },
  { name: msg('Swap'), icon: <SwapIcon />, text: msg('Moves corner marks to the centre and centre marks to the corner, in the selected cells or the whole board. Held in Corner or Centre mode, it gathers those marks into that mode’s layer instead; Shift+S gathers in any mode, into the layer Fill uses. Notation only.') },
  {
    name: msg('Hide marks'),
    icon: <EyeIcon />,
    text: msg('Hides every pencil mark and candidate on the board, and erases nothing: press it again and they are back. Writing or erasing a mark, Fill, switching Auto on, Swap or opening Chain shows them again, and a hint still shows the digits it points at.')
  },
  { name: msg('Hint'), icon: '💡', text: msg('Names the technique for the next step. It shows the step itself only if you ask.'), assist: true },
  { name: msg('Check'), icon: '✓', text: msg('Marks wrong digits, and pencil marks that have lost the true digit.'), assist: true },
  { name: msg('Steps'), icon: '≡', text: msg('Lists every step of one complete solution. You can jump to any of them.'), assist: true },
  { name: msg('Scan'), icon: '🔎', text: msg('Lists every technique that works in this exact position, not only the easiest.'), assist: true },
  { name: msg('Chain'), icon: '⛓', text: msg('You build a chain on the board, candidate by candidate; the engine checks each link and says what the chain proves.'), assist: true },
  { name: msg('Auto candidates'), icon: '⌗', text: msg('Works out the candidates of every cell and keeps them up to date as you play.'), assist: true },
  { name: msg('Fill candidates'), icon: '✎', text: msg('Writes every candidate into the empty cells as pencil marks, once.'), assist: true }
];

/** what a button does, by its name */
export const textOf = (name: string) => BUTTONS.find((b) => b.name === name)!.text;

/** the list: each button's icon and name, whether it counts as help, and what it does */
export function ButtonHelp({ t }: { t: Translator }) {
  return (
    <dl className="learn-points button-help">
      {BUTTONS.map((b) => (
        <React.Fragment key={b.name}>
          <dt>
            <span className="button-help-icon" aria-hidden="true">
              {b.icon}
            </span>
            {t(b.name)}
            {b.assist && <span className="zone-note">{t('counts as help')}</span>}
          </dt>
          <dd>{t(b.text)}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}
