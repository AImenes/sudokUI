// What every button does, in one line each: the first section of the help
// (the ⓘ in the top bar, SettingsInfo.tsx), and, for the assists, the
// question asked before the first one (Controls.tsx). A touch screen has no
// hover, so a tooltip alone explains nothing there.
import React from 'react';
import { msg, Translator } from '../content/i18n';

/**
 * The buttons, in the order the screen has them. The name is also what
 * the store and the keyboard ask for (askAssist('Hint')), so it stays
 * English here and is translated where it is shown.
 */
export const BUTTONS: { name: string; icon: string; text: string; assist?: true }[] = [
  // what the dot under a number key's digit means (styles.css,
  // .num-btn.all-placed): a phone has no hover to tell it, and a mark that
  // only counts could otherwise be taken for Check's verdict
  { name: msg('Number keys'), icon: '•', text: msg('A dot under a key’s digit: all nine of that digit are on the board. It counts them, and does not check that they are right.') },
  { name: msg('Undo'), icon: '↩', text: msg('Takes back your last action.') },
  { name: msg('Redo'), icon: '↪', text: msg('Brings back what Undo took away.') },
  { name: msg('Erase'), icon: '⌫', text: msg('Clears the selected cells: the digit first, then pencil marks (with auto candidates on, the struck candidates come back instead), then colours.') },
  { name: msg('Swap'), icon: '⇄', text: msg('Moves corner marks to the centre and centre marks to the corner, in the selected cells or the whole board. Held in Corner or Centre mode, it gathers those marks into that mode’s layer instead; Shift+S gathers in any mode, into the layer Fill uses. Notation only.') },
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
