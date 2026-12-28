// The help's first part (the ⓘ in the top bar, SettingsInfo.tsx): the game
// screen's controls drawn as they look, in the screen's own order, each
// with its name and one short line, and the rest of what there is to say
// about it a tap away. A touch screen has no hover, so a tooltip alone
// explains nothing there. The assists' lines are also the question asked
// before the first one (Controls.tsx).
import { controlArt } from './controlArt';
import React from 'react';
import { msg, Translator } from '../content/i18n';
import { softHyphens, nameIfBroken } from '../content/softHyphens';
import { headingWords, nameIfHeadingBroken } from './headingWords';
import { useGame, useRatingHidden, type EntryMode } from '../state/gameStore';
import { useSettings } from '../state/settings';
import { useShownRating, useShowsOwnRating } from '../state/playerRating';
import { useOwnRating } from '../state/ownRating';
import { ownRatingText } from './ownRatingText';
import { HodokuMark } from './HodokuMark';
import { useMedia } from './useMedia';
import { TitleIcon } from './titles';
import { useYouChip } from './youChip';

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

/** the entry modes, in the row's order, each with its key (Controls.tsx draws the row from this) */
export const MODES: { id: EntryMode; label: string; key: string }[] = [
  { id: 'digit', label: msg('Digit'), key: 'Z' },
  { id: 'corner', label: msg('Corner'), key: 'X' },
  { id: 'center', label: msg('Centre'), key: 'C' },
  { id: 'color', label: msg('Colour'), key: 'V' }
];

/** what the help says of each mode, in one line */
const MODE_LINES: Record<EntryMode, string> = {
  digit: msg('Places big numbers in the selected cells.'),
  corner: msg('Pencil marks, each digit at its fixed spot in the cell.'),
  center: msg('Pencil marks, listed in the middle of the cell.'),
  color: msg('Paints cells from a nine-colour palette.')
};

/** one control of the legend: what it is called, one short line, and the rest of what there is to say, a sentence each */
export interface HelpEntry {
  name: string;
  line: string;
  more?: string[];
}

/**
 * The number keys, the edit row and the Assist box, in the order the
 * screen has them. The name is also what the store and the keyboard ask
 * for (askAssist('Hint')), so it stays English here and is translated
 * where it is shown. `word` is the word on the button where it is shorter
 * than the name.
 */
export const BUTTONS: (HelpEntry & { icon: React.ReactNode; word?: string; assist?: true })[] = [
  // what the dot under a number key's digit means (styles.css,
  // .num-btn.all-placed): a phone has no hover to tell it, and a mark that
  // only counts could otherwise be taken for Check's verdict
  {
    name: msg('Number keys'),
    icon: '•',
    line: msg('A dot under a key’s digit: all nine of that digit are on the board.'),
    more: [msg('It counts them, and does not check that they are right.'), msg('In Digit mode, hold a number key for a moment to enter it as a corner mark.')]
  },
  { name: msg('Undo'), icon: '↩', line: msg('Takes back your last action.') },
  { name: msg('Redo'), icon: '↪', line: msg('Brings back what Undo took away.') },
  {
    name: msg('Erase'),
    icon: '⌫',
    line: msg('Clears the selected cells.'),
    more: [msg('The digit first, then pencil marks (with auto candidates on, the struck candidates come back instead), then colours.')]
  },
  {
    name: msg('Swap'),
    icon: <SwapIcon />,
    line: msg('Moves corner marks to the centre and centre marks to the corner.'),
    more: [
      msg('In the selected cells or the whole board.'),
      msg('Held in Corner or Centre mode, it gathers those marks into that mode’s layer instead; Shift+S gathers in any mode, into the layer Fill uses.'),
      msg('Notation only.')
    ]
  },
  {
    name: msg('Hide marks'),
    word: msg('Hide||the button that hides the marks'),
    icon: <EyeIcon />,
    line: msg('Hides every pencil mark and candidate on the board, and erases nothing.'),
    more: [
      msg('Press it again and they are back.'),
      msg('Writing or erasing a mark, Fill, switching Auto on, Swap or opening Chain shows them again, and a hint still shows the digits it points at.')
    ]
  },
  { name: msg('Check'), icon: '✓', line: msg('Marks wrong digits, and pencil marks that have lost the true digit.'), assist: true },
  { name: msg('Hint'), icon: '💡', line: msg('Names the technique for the next step.'), more: [msg('It shows the step itself only if you ask.')], assist: true },
  { name: msg('Scan'), icon: '🔎', line: msg('Shows one example of each technique found in this position.'), assist: true },
  { name: msg('Steps'), icon: '≡', line: msg('Lists every step of one complete solution.'), more: [msg('You can jump to any of them.')], assist: true },
  {
    name: msg('Chain'),
    icon: '⛓',
    line: msg('You build a chain on the board, candidate by candidate.'),
    more: [msg('The engine checks each link and says what the chain proves.')],
    assist: true
  },
  { name: msg('Auto candidates'), icon: '⌗', line: msg('Works out the candidates of every cell and keeps them up to date as you play.'), assist: true },
  { name: msg('Fill once'), icon: '✎', line: msg('Writes every candidate into the empty cells as pencil marks, once.'), assist: true }
];

/** the menu row: New, Learn, Import, Share and Restart, with the icons App.tsx gives them */
export const MENU: (HelpEntry & { icon: string })[] = [
  { name: msg('New'), icon: '▦', line: msg('Another puzzle: the daily one, or a level you choose.'), more: [msg('The level at the top of the screen opens it too.'), msg('There, "Aim for a rating" finds a puzzle of the level and the rating you set.')] },
  { name: msg('Learn'), icon: '🎓', line: msg('Practice and the theory of every technique.') },
  { name: msg('Import'), icon: '⇅', line: msg('Loads a puzzle from pasted text or a link.') },
  {
    name: msg('Share'),
    icon: '🔗',
    line: msg('This puzzle as a link, as text or as a picture.'),
    more: [msg('From the start, or exactly as it stands, for a second opinion or a race from the same spot.'), msg('The picture is for a post or a chat.')]
  },
  { name: msg('Restart'), icon: '↺', line: msg('Resets this puzzle and the timer.') }
];

/** all that the help says of a button, by its name: its line and the rest, as one text (the question before the first assist) */
export function textOf(t: Translator, name: string): string {
  const b = BUTTONS.find((x) => x.name === name)!;
  return [b.line, ...(b.more ?? [])].map((s) => t(s)).join(' ');
}

/** the top bar's pause button: what a press does, to rest or to go on (App.tsx wears it, the help draws it) */
export const pauseIcon = (paused: boolean, won: boolean): string => (paused && !won ? '⏵' : '⏸');

/**
 * A closed part of the help that the browser's find-in-page can still
 * read: hidden "until found" where the browser knows that (Chromium, and
 * the others as they come to it), plainly hidden elsewhere. Found, it
 * opens. React writes `hidden` as a yes or no, so the value is set here.
 */
export function useUntilFound<E extends HTMLElement>(open: boolean, onFound: () => void) {
  const ref = React.useRef<E>(null);
  // (an effect, not a layout effect: hidden either way, nothing is seen to change)
  React.useEffect(() => {
    if (!open) ref.current?.setAttribute('hidden', 'until-found');
  }, [open]);
  const found = React.useRef(onFound);
  found.current = onFound;
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const opened = () => found.current();
    el.addEventListener('beforematch', opened);
    return () => el.removeEventListener('beforematch', opened);
  }, []);
  return ref;
}

/** the arrow of a row that opens: down while closed, up while open (styles.css) */
export function Chevron() {
  return (
    <svg className="help-chevron" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** one control drawn with its words; `copy` is the control as the screen draws it, for the eye only */
interface Drawn extends HelpEntry {
  copy: React.ReactNode;
  /** beside the name: "counts as help" */
  note?: string;
}

/**
 * One entry of the legend: the control as it looks (a copy that cannot be
 * pressed and that assistive technology does not see: it gets the name),
 * its name and one short line. Where there is more to say, or the line is
 * longer than the two lines a closed entry shows (a narrow phone, a long
 * language), the name is a button and the whole entry its target: a tap,
 * Enter or Space opens the rest.
 */
function Entry({ id: key, entry, clipped, bar, t }: { id: string; entry: Drawn; clipped: boolean; bar: boolean; t: Translator }) {
  const [open, setOpen] = React.useState(false);
  const more = entry.more ?? [];
  const opens = more.length > 0 || clipped || open;
  const rest = useUntilFound<HTMLDivElement>(open, () => setOpen(true));
  const id = React.useId();
  const name = t(entry.name);
  return (
    <div className={`legend-entry${opens ? ' opens' : ''}${open ? ' open' : ''}`} data-entry={key}>
      <dt>
        {/* a copy of the top bar's wears the bar's own inks where a look gives the bar its own (styles.css, .bar-copy) */}
        <span className={`key-copy${bar ? ' bar-copy' : ''}`} aria-hidden="true">
          {entry.copy}
        </span>
        {opens ? (
          <button className="legend-name" aria-expanded={open} aria-controls={id} aria-label={nameIfBroken(name)} onClick={() => setOpen(!open)}>
            {softHyphens(name)}
          </button>
        ) : (
          <span className="legend-name">{softHyphens(name)}</span>
        )}
        {entry.note && <span className="zone-note">{entry.note}</span>}
        {opens && <Chevron />}
      </dt>
      <dd id={id}>
        <p className="legend-line">{softHyphens(t(entry.line))}</p>
        {more.length > 0 && (
          <div className="legend-more" ref={rest} hidden={!open}>
            {more.map((s) => (
              <p key={s}>{softHyphens(t(s))}</p>
            ))}
          </div>
        )}
      </dd>
    </div>
  );
}

/** one stretch of the screen: a card with its caption, which says where the controls sit, and their entries */
function LegendGroup({ caption, note, children }: { caption: string; note?: string; children: React.ReactNode }) {
  const id = React.useId();
  // named by its caption; where the caption's long word carries soft hyphens for a zoomed phone ("Skrivemoduser"), by its plain words
  const plain = nameIfHeadingBroken(caption);
  return (
    <div className="legend-group" role="group" {...(plain ? { 'aria-label': plain } : { 'aria-labelledby': id })}>
      <h5 className="legend-caption" id={id}>
        {headingWords(caption)}
      </h5>
      {note && <p className="legend-note">{note}</p>}
      <dl className="button-help">{children}</dl>
    </div>
  );
}

/**
 * A button's word in its small copy. A label that is one long word
 * ("Autokandidater", "Autocandidatos": the real button is half a row wide,
 * the copy a fifth) may go on to a second line after "Auto", where it
 * would otherwise be cut wherever the copy's edge fell
 */
const wordOf = (word: string): React.ReactNode =>
  /^Auto\p{Ll}{8,}$/u.test(word) ? (
    <>
      Auto
      <wbr />
      {word.slice(4)}
    </>
  ) : (
    word
  );

/** a button of the edit row, the Assist box or the menu row, drawn: its icon over its word */
const keyCopy = (kind: 'edit' | 'assist' | 'menu', icon: React.ReactNode, word: string, variant?: string) => (
  <span className={`copy-btn ${kind}${variant ? ' ' + variant : ''}`}>
    <span className={kind === 'edit' ? 'edit-icon' : kind === 'assist' ? 'btn-icon' : 'menu-icon'} {...controlArt(icon)} />
    <span>{wordOf(word)}</span>
  </span>
);

/** the layouts the stylesheet draws (styles.css): one column with the menu row last, the top bar without its theme button, a touch screen's Multi switch */
const ONE_COLUMN = '(max-width: 860px)';
const NO_THEME_BUTTON = '(max-width: 560px)';
const TOUCH = '(any-pointer: coarse)';

/**
 * The legend: the game screen's controls in the screen's own order from
 * top to bottom, under small captions that say where they sit, so a
 * button is found by its place. It follows the screen it is opened over:
 * the menu row is the last row in one column and the first beside the
 * board, the theme button and the Multi switch are listed where the
 * screen has them, the level is not told while it is hidden, the mode in
 * use is the filled one, and over a paused game the pause button shows the
 * sign to go on.
 */
export function ButtonHelp({ t }: { t: Translator }) {
  const oneColumn = useMedia(ONE_COLUMN);
  const themeButton = !useMedia(NO_THEME_BUTTON);
  const touch = useMedia(TOUCH);
  const mode = useGame((s) => s.mode);
  const won = useGame((s) => s.won);
  const paused = useGame((s) => s.paused);
  const rating = useShownRating();
  const hideRating = useRatingHidden();
  const puzzle = useGame((s) => s.info?.puzzle);
  const showTimer = useSettings((s) => s.showTimer);
  // the clock as it stood when the help opened
  const [clock] = React.useState(() => {
    const secs = Math.floor(useGame.getState().elapsedMs() / 1000);
    return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  });
  const hidden = hideRating && !won;
  // the words follow the setting, also while there is no number to show
  const ownNumber = useShowsOwnRating();
  const own = useOwnRating(ownNumber && !hidden ? puzzle : undefined);
  const chip = useYouChip();

  const top: Drawn[] = [
    // no game, no level in the bar
    ...(hidden || rating
      ? [
          {
            name: msg('Level and rating'),
            copy: (
              <span className="copy-meta">
                {hidden || !rating ? (
                  <span className="level-badge level-hidden">🎲 {t('hidden||the difficulty, until the puzzle is solved')}</span>
                ) : (
                  <>
                    <span className={`level-badge level-${rating.level.toLowerCase()}`}>{t.level(rating.level)}</span>
                    <span className="score-btn">
                      {!own && <HodokuMark />}
                      <strong>{own ? ownRatingText(own, t).short : rating.score}</strong> <span className="mini-i" aria-hidden="true" />
                    </span>
                  </>
                )}
              </span>
            ),
            line: ownNumber ? msg('How hard the puzzle is: its level and its sudokUI rating, a preview. Higher is harder.') : msg('How hard the puzzle is: its level and its HoDoKu rating. Higher is harder.'),
            // the badge is a button that opens New game (App.tsx, .level-chip), hidden or told
            more: [
              msg('Tap the level to open New game.'),
              hidden ? msg('Difficulty is hidden until you solve the puzzle. Change this in Settings') : msg('Tap the number to compare sudokUI, HoDoKu and SE for this puzzle. Choose which score to show on the board.')
            ]
          }
        ]
      : []),
    // A narrow header shows just the badge.
    ...(chip
      ? [
          {
            name: msg('You||the page with your own progress'),
            // (without the title's name: the help's column of pictures has no room for it)
            copy: (
              <span className="you-chip">
                <TitleIcon title={chip.title} />
                {!oneColumn && chip.number && <strong>{chip.number}</strong>}
              </span>
            ),
            line: oneColumn || !chip.number ? msg('Your title badge opens your progress, records and backups.') : msg('Your title and your rating. Opens your records, your progress and backups.'),
            more: [msg('It steps aside when the bar is short of room. Settings has the same page, under You.')]
          }
        ]
      : []),
    {
      name: showTimer ? msg('Timer and pause') : msg('Pause'),
      copy: (
        <>
          {showTimer && <span className="timer">{clock}</span>}
          <span className="icon-btn" {...controlArt(pauseIcon(paused, won))} />
        </>
      ),
      line: msg('Pause stops the clock and covers the board.'),
      more: [msg('Press it again, or P, to go on.')]
    },
    ...(themeButton
      ? [
          {
            name: msg('Presets'),
            copy: <span className="icon-btn" {...controlArt('🎨')} />,
            line: msg('Cycle through appearance presets, including your saved custom settings.')
          }
        ]
      : []),
    { name: msg('How to play'), copy: <span className="icon-btn" {...controlArt('ⓘ')} />, line: msg('Opens this page.') },
    { name: msg('Settings'), copy: <span className="icon-btn gear" {...controlArt('⚙')} />, line: msg('Language, look, highlights, pencil marks and more.') }
  ];

  const modes: Drawn[] = [
    ...MODES.map((m) => ({
      name: m.label,
      copy: (
        <span className={`mode-btn${mode === m.id ? ' active' : ''}`}>
          {t(m.label)}
          <span className="key-hint">{m.key}</span>
        </span>
      ),
      line: MODE_LINES[m.id]
    })),
    ...(touch
      ? [
          {
            name: msg('Multi'),
            copy: (
              <span className="copy-multi">
                <span className="multi-word">{t('Multi')}</span>
                <span className="multi-foot">
                  <span className="multi-track">
                    <span className="multi-knob" />
                  </span>
                  <span className="key-hint">M</span>
                </span>
              </span>
            ),
            line: msg('A tap adds a cell or takes it out, a drag paints cells in or out.'),
            more: [msg('With Multi on, its switch shows how many cells are selected, and the ✕ under the number clears them all.')]
          }
        ]
      : [])
  ];

  const [keys, ...rest] = BUTTONS;
  const drawn = (b: (typeof BUTTONS)[number]): Drawn => ({
    ...b,
    copy: keyCopy(
      b.assist ? 'assist' : 'edit', b.icon, t(b.word ?? b.name),
      b.name === 'Fill once' ? 'fill-once' : b.name === 'Auto candidates' ? 'auto-candidates' : undefined
    ),
    note: b.assist ? t('counts as help') : undefined
  });
  const menu = {
    id: 'menu',
    caption: oneColumn ? msg('The last row, under the Assist box') : msg('The first row beside the board'),
    entries: MENU.map((m): Drawn => ({
      ...m,
      // (New game names the scale it aims on while sudokUI's number is shown: AimForRating.tsx)
      ...(ownNumber && m.name === 'New' ? { more: [m.more![0], msg('In New, the dial finds a puzzle near the sudokUI rating you choose.')] } : {}),
      copy: keyCopy('menu', m.icon, t(m.name))
    }))
  };
  const groups: { id: string; caption: string; note?: string; entries: Drawn[] }[] = [
    { id: 'top', caption: msg('At the top of the screen'), entries: top },
    ...(oneColumn ? [] : [menu]),
    { id: 'modes', caption: msg('Entry modes, over the number keys'), entries: modes },
    {
      id: 'keys',
      caption: msg('Number keys'),
      entries: [
        {
          ...keys,
          // a key as it is, and one whose nine are all on the board
          copy: (
            <>
              <span className="num-btn">4</span>
              <span className="num-btn all-placed">5</span>
            </>
          )
        }
      ]
    },
    { id: 'edit', caption: msg('Under the number keys'), entries: rest.filter((b) => !b.assist).map(drawn) },
    { id: 'assist', caption: msg('The Assist box'), note: t('everything in this box counts as help'), entries: rest.filter((b) => b.assist).map(drawn) },
    ...(oneColumn ? [menu] : [])
  ];

  // which lines are longer than the two a closed entry shows: those open
  // on a tap too, so nothing is cut off for good. Measured, since it
  // depends on the width, the language and the typeface
  const root = React.useRef<HTMLDivElement>(null);
  const [clipped, setClipped] = React.useState<string[]>([]);
  React.useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () =>
      setClipped((was) => {
        const now = Array.from(el.querySelectorAll<HTMLElement>('.legend-entry'))
          .filter((e) => {
            const line = e.querySelector<HTMLElement>('.legend-line');
            // an open entry shows its line whole: it stays as it was told
            return e.classList.contains('open') ? was.includes(e.dataset.entry!) : !!line && line.scrollHeight > line.clientHeight + 1;
          })
          .map((e) => e.dataset.entry!);
        return now.join('|') === was.join('|') ? was : now;
      });
    measure();
    const seen = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    seen?.observe(el);
    let live = true;
    document.fonts?.ready.then(() => live && measure());
    return () => {
      live = false;
      seen?.disconnect();
    };
  }, [t.lang]);

  return (
    <div className="legend" ref={root}>
      {groups.map((g) => (
        <LegendGroup key={g.id} caption={t(g.caption)} note={g.note}>
          {g.entries.map((e) => (
            <Entry key={e.name} id={`${g.id}:${e.name}`} entry={e} clipped={clipped.includes(`${g.id}:${e.name}`)} bar={g.id === 'top'} t={t} />
          ))}
        </LegendGroup>
      ))}
    </div>
  );
}
