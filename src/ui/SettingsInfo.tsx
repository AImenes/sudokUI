// Settings dialog (gear) and help dialog (ⓘ): user preferences, and the
// help: the controls drawn as they look (buttonHelp.tsx), then the modes,
// the candidate model, hints, touch, the keyboard and the rest, a part to
// a row that opens (docs/help.md).
import React from 'react';
import { flushSync } from 'react-dom';
import { useSettings, MarkLayer, Font, seasonalTheme } from '../state/settings';
import type { HintTechniques } from '../engine/hintOrders';
import { CORNER_STYLES, type CornerStyle } from '../content/pencilLayout';
import { eraseHistory } from '../state/eraseHistory';
import { useGame } from '../state/gameStore';
import { useShowsOwnRating } from '../state/playerRating';
import { LANGS, useT, langRoot, msg, rich, type Translator } from '../content/i18n';
import { Modal } from './Dialogs';
import { HomeScreenHelp } from './HomeScreenHelp';
import { SettingsFrame, type Section } from './SettingsFrame';
import { Presets, Preview, MarkChoice, ButtonChoice, HeaderSample } from './Appearance';
import { ButtonHelp, Chevron, useUntilFound } from './buttonHelp';
import type { LearnTarget } from './Learn';
import { BandTable } from './BandTable';
import { RATING_SUMMARY } from '../content/rating';
import { useLearnLocale } from './useLearnLocale';
import { PRIVACY_URL } from '../content/staticRoutes';
import { WHY, WHY_URL } from '../content/why';
import { YOUTUBERS, CREATORS, DEVELOPER_CHANNEL, CONTACT, creatorLine, mailto, nameParts } from '../content/youtubers';
import { PALETTE, colourName, renderMarks } from './Grid';
import { useToday } from './useToday';
import { tellDoorLook } from './theme';
import { lookAvailable } from '../content/season';
import { softHyphens, nameIfBroken } from '../content/softHyphens';
import { headingWords, nameIfHeadingBroken } from './headingWords';
import { useTabRow } from './tabRow';

// The rating summary in the chosen language. English is at hand; a
// translation comes from the guide's own locale file (useLearnLocale.ts),
// so the guide's machinery (src/content/learnLocale.ts) stays out of the
// main chunk. Until it arrives, or if it cannot be fetched, the summary
// reads in English.
function useRatingSummary(): string {
  return useLearnLocale()?.rating.summary ?? RATING_SUMMARY;
}

function Toggle({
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
        {hint && <small>{softHyphens(hint)}</small>}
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

/** the corner marks each choice's drawing shows: a few, a 5 among them, which 3×3 puts in the middle */
const SAMPLE_CORNERS = (1 << 0) | (1 << 2) | (1 << 4) | (1 << 7);

function MarkSample({ style, center = false }: { style: CornerStyle; center?: boolean }) {
  const marks = center ? { corner: 0, center: SAMPLE_CORNERS } : { corner: SAMPLE_CORNERS, center: 0 };
  return (
    <svg viewBox="-2 -2 104 104" className="corner-sample" aria-hidden="true">
      <rect x={0} y={0} width={100} height={100} rx={6} fill="var(--cell-bg)" />
      {renderMarks(marks, 0, 0, undefined, 0, false, false, false, style)}
    </svg>
  );
}

/**
 * "Corner marks": where corner marks stand, a choice of three (the owner,
 * 19 December 2026), each a small cell drawn by the board's own hand
 * (renderMarks) with the corner marks 1, 3, 5 and 8 alone, where the three
 * differ: 3×3 puts the 5 in the middle, Corners first the four corners,
 * Two rows 1 3 5 along the top and 8 below. The options are equal, a
 * button each with the theme's pattern (aria-pressed), the chosen one
 * marked by a heavier edge in the text's ink, never by its size
 * (docs/settings.md)
 */
function CornerChoice() {
  const t = useT();
  const style = useSettings((s) => s.cornerStyle);
  const set = useSettings((s) => s.set);
  const names: Record<CornerStyle, string> = { grid: t('3×3'), cornersFirst: t('Corners first'), twoRows: t('Two rows') };
  return (
    <div className="setting-row stack corner-row" role="group" aria-label={t('Corner marks')}>
      <div className="setting-text">
        <span>{t('Corner marks')}</span>
        <small>
          {t('Corners first and Two rows keep corner marks out of the middle, and in place when centre marks come and go')}
        </small>
      </div>
      <div className="corner-choice">
        {CORNER_STYLES.map((value) => (
          <button key={value} className={style === value ? 'active' : ''} aria-pressed={style === value} onClick={() => set({ cornerStyle: value })}>
            <MarkSample style={value} />
            <span>{names[value]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * One part of Settings: a card with its heading and its rows (the owner,
 * December 2026: the settings sorted into parts, each read as one at a
 * glance). The card is a group named by its heading, for a screen reader
 * as for the eye. tests/settingsGroups.test.ts holds the parts, their order
 * and each one's rows.
 */
function Group({ title, children }: { section: Section; title: string; children: React.ReactNode }) {
  const id = React.useId();
  // the card is named by its heading, and the heading by its plain words
  // where its long word (Hervorhebungen, Confidentialité) may break at a
  // syllable on a zoomed phone
  return (
    <div className="setting-card" role="group" aria-labelledby={id}>
      <h4 className="setting-group" id={id} aria-label={nameIfHeadingBroken(title)}>
        {headingWords(title)}
      </h4>
      {children}
    </div>
  );
}

// Family names are the same in every language. Both controls share DM Sans.
const DM_SANS = 'DM Sans';

function HelpQuestion({ label, expanded, controls, onClick }: {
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

function EraseHistory() {
  const t = useT();
  const [help, setHelp] = React.useState(false);
  const [ask, setAsk] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const box = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const cancel = React.useRef<HTMLButtonElement>(null);
  const prompt = t('Erase play history');
  React.useLayoutEffect(() => {
    if (ask) cancel.current?.focus({ preventScroll: true });
    if (ask || help) box.current?.scrollIntoView({ block: 'nearest' });
  }, [ask, help]);
  return (
    <div ref={box} className="erase-history">
      <div className="erase-title">
        <button ref={trigger} className="erase-open" type="button" aria-expanded={ask} aria-controls="erase-confirm"
          onClick={() => { setAsk(!ask); setFailed(false); }}>{prompt}</button>
        <HelpQuestion label={t('What does erasing play history remove?')} expanded={help}
          controls="erase-note" onClick={() => setHelp(!help)} />
      </div>
      <p id="erase-note" hidden={!help}>{t('Your games and personal records live in this browser. Erasing them keeps your settings, privacy choices and offline access. Other devices are unaffected.')}</p>
      {(help || ask) && <p id="erase-server">{t('Daily and Advent times already sent and anonymous counts stay on the server.')}</p>}
      <div id="erase-confirm" hidden={!ask}>
        <strong>{t('Erase play history in this browser?')}</strong>
        <p id="erase-loss">{t('This permanently removes current and saved games, practice records, streaks, S puzzle progress, best times and unsent results. The app will reopen with a fresh puzzle.')}</p>
        {failed && <p role="alert">{t('Could not erase history. Check that this tab can play and use browser storage.')}</p>}
        <div className="erase-buttons">
          <button type="button" ref={cancel} onClick={() => { setAsk(false); trigger.current?.focus(); }}>{t('Cancel')}</button>
          <button className="erase-accept" type="button" aria-describedby="erase-loss erase-server"
            onClick={() => { if (!eraseHistory()) setFailed(true); }}>{t('Erase history')}</button>
        </div>
      </div>
    </div>
  );
}

export function SettingsDialog({ onClose, onWhy, onFeedback }: {
  onClose: () => void;
  onWhy: () => void;
  onFeedback: () => void;
}) {
  const s = useSettings();
  // the Christmas look can be chosen in its season, and is shown while it is the theme
  const christmas = lookAvailable(useToday()) || seasonalTheme(s.theme);
  // the switch for a door's look: in the look's season, and while a door is
  // on the board after it (a door game under way in January)
  const door = useGame((g) => !!g.info?.adventDoor);
  // the game on the board keeps its difficulty secret by its own mark (Surprise me: gameStore.ts, GameInfo.secret)
  const secret = useGame((g) => !!g.info?.secret);
  const revealRating = useGame((g) => g.revealRating);
  const t = useT();
  // the Christmas choice gone with the focus on it (midnight on 31
  // December, the dialog open): the focus goes to the theme now chosen,
  // inside the dialog, not to the page behind it
  const [showHintOrder, setShowHintOrder] = React.useState(false);
  const [showRatings, setShowRatings] = React.useState(false);
  const ownNumber = useShowsOwnRating();
  const [advanced, setAdvanced] = React.useState(false);
  const choices = React.useRef<HTMLDivElement>(null);
  const hadChristmas = React.useRef(christmas);
  React.useLayoutEffect(() => {
    const lost = hadChristmas.current && !christmas;
    hadChristmas.current = christmas;
    const row = choices.current;
    if (!lost || !row) return;
    const now = document.activeElement;
    if (now && now !== document.body) return;
    (row.querySelector<HTMLButtonElement>('button[aria-pressed="true"]') ?? row.querySelector<HTMLButtonElement>('button'))?.focus();
  }, [christmas]);

  return (
    <SettingsFrame onClose={onClose} links={
      <nav className="project-links" aria-label="sudokUI">
        <a href={`${langRoot(t.lang)}learn/`} target="_blank" rel="noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" /></svg>
          {t('Guides and tools')}
        </a>
        <a href={`${langRoot(t.lang)}${WHY_URL.slice(1)}`} onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          onWhy();
        }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-3v-.3" /></svg>
          {WHY[t.lang].name}
        </a>
        <button onClick={onFeedback}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14q2 0 2 2v10q0 2-2 2h-8l-6 4v-4q-2 0-2-2V6q0-2 2-2ZM8 9h8m-8 4h5" /></svg>
          {t('Send feedback')}
        </button>
        <a href={`${langRoot(t.lang)}${PRIVACY_URL.slice(1)}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM9 12l2 2 4-5" /></svg>
          {t('Privacy')}
        </a>
        <a href={`https://${REPO}/issues`} target="_blank" rel="noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5H5q-2 0-2 2v12q0 2 2 2h12q2 0 2-2v-5M13 3h8v8m0-8L10 14" /></svg>
          {t('GitHub Issues (public)')}
        </a>
        <a href={`https://${REPO}`} target="_blank" rel="noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.5 7.1 1-5.1 5 .9 7-6-3.3-6 3.3.9-7-5.1-5 7.1-1Z" /></svg>
          {t('Star on GitHub')}
        </a>
      </nav>
    }>
      <Group section="appearance" title={t('Appearance')}>
        <Presets winter={christmas} />
        <h5 className="pref-subhead">{t('Customize')}</h5>
        <div className="setting-row stack theme-row" role="group" aria-label={t('Theme')}>
          <div className="setting-text">
            <span>{t('Theme')}</span>
          </div>
          <div className={christmas ? 'pref-grid theme-choice in-season' : 'pref-grid theme-choice'} ref={choices}>
            {(
              [
                ['charcoal', t('Charcoal')],
                ['dark', t('Dark')],
                ['light', t('Daylight')],
                ['rose', t('Rosé')],
                ['forest', t('Forest')],
                // the season's look, only in its season (src/content/season.ts)
                ...(christmas ? ([['christmas', t('Christmas')], ['night', t('Winter night')]] as const) : []),
                // the device's light or dark, followed live (src/ui/theme.ts)
                ['device', t('Match device')]
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                className={s.theme === value ? 'active' : ''}
                aria-pressed={s.theme === value}
                onClick={() => {
                  s.set({ theme: value });
                  // on a door in the Christmas look the choice shows nothing: the toast says why
                  tellDoorLook();
                }}
              >
                {value !== 'device' && <Preview theme={value} />}
                <span>{label}</span>
              </button>
            ))}
          </div>
          <details className="theme-help">
            <summary>{t('About themes')}</summary>
            <small>
              {t(
                'Rosé and Forest keep candidate and hint colours unchanged, so nothing about solving reads differently'
              )}
            </small>
            <small>
              {t('“Match device” shows Daylight while your device is in light mode, and Dark while it is in dark mode')}
            </small>
            {christmas && (
              <small>
                {t('Christmas and Winter night are available from 1 November to 31 December. Your previous theme returns on 1 January.')}
              </small>
            )}
          </details>
        </div>
        <ButtonChoice />
        <div className="setting-row stack choice-row" role="group" aria-label={t('Board typeface')}>
          <div className="setting-text">
            <span>{t('Board typeface')}</span>
            <small>{t('For the digits and pencil marks on the board')}</small>
          </div>
          <div className="font-options board-faces">
            {(
              [
                ['classic', t('Classic')],
                ['rounded', t('Rounded')],
                ['serif', t('Serif')],
                ['mono', t('Mono')],
                ['hand', t('Hand')],
                ['dm', DM_SANS],
                ['bitter', 'Bitter'],
                ['kalam', 'Kalam'],
                ['thin', t('Thin||light strokes on board digits')]
              ] as [Font, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                aria-pressed={s.font === value}
                onClick={() => s.set({ font: value })}
              >
                <span aria-hidden="true" data-type={value} style={{ fontFamily: `var(--font-${value})` }}>1478</span>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="setting-row stack choice-row" role="group" aria-label={t('App typeface')}>
          <div className="setting-text">
            <span>{t('App typeface')}</span>
            <small>{t('For menus, hints and explanations')}</small>
          </div>
          <div className="font-options">
            {(['classic', 'dm'] as const).map((value) => (
              <button
                key={value}
                aria-pressed={s.appFont === value}
                onClick={() => s.set({ appFont: value })}
                style={{ fontFamily: `var(--font-${value})` }}
              >
                {value === 'classic' ? t('Classic') : DM_SANS}
              </button>
            ))}
          </div>
        </div>
        <MarkChoice winter={christmas} />
        <h5 className="pref-subhead">{t('Personal touches')}</h5>
        {(christmas || door) && (
          <Toggle
            label={t('Doors wear the Christmas look')}
            hint={t('Advent doors use Christmas unless you choose Winter night. Turn this off to use any theme.')}
            value={s.doorChristmas}
            onChange={(v) => s.set({ doorChristmas: v })}
          />
        )}
        <Toggle
          label={t('Nutella the poodle')}
          hint={t('A small companion below the board')}
          value={s.showPoodle}
          onChange={(v) => s.set({ showPoodle: v })}
        />
        <Toggle
          label={t('Celebrate a solved puzzle')}
          hint={t('Fireworks build with difficulty, from one gold burst to a finale on Extreme. Turn this off for a quiet finish.')}
          value={s.celebrate}
          onChange={(v) => s.set({ celebrate: v })}
        />
      </Group>
      <Group section="playing" title={t('Playing')}>
        <HeaderSample hidden={s.hideRating || secret} />
        <Toggle
          label={t('Show timer')}
          value={s.showTimer}
          onChange={(v) => s.set({ showTimer: v })}
        />
        {/* whose number stands beside the level: the owner's choice of 24
            December 2026, HoDoKu's by default and sudokUI's own a preview
            (docs/sudokui-rating-app.md). The gauge is HoDoKu's dial, so its
            switch waits, as it was, while the other number is shown */}
        <div className="setting-row stack choice-row" role="group" aria-label={t('Rating||the setting: whose number is shown')}>
          <div className="setting-text hint-order-heading">
            <span>{softHyphens(t('Rating||the setting: whose number is shown'))}</span>
            <HelpQuestion label={t('About the two ratings')} expanded={showRatings}
              controls="rating-choice-note" onClick={() => setShowRatings(!showRatings)} />
          </div>
          <div className="segmented choices">
            {(['hodoku', 'sudokui'] as const).map((choice) => (
              <button
                key={choice}
                className={ownNumber === (choice === 'sudokui') ? 'active' : ''}
                aria-pressed={ownNumber === (choice === 'sudokui')}
                onClick={() => s.set({ ratingShown: choice })}
              >
                {choice === 'hodoku' ? 'HoDoKu' : t('sudokUI (preview)')}
              </button>
            ))}
          </div>
          <div id="rating-choice-note" className="hint-engine-note" hidden={!showRatings}>
            <dl>
              <dt>HoDoKu</dt>
              <dd>{t('Adds up a price for every step of a solution. The levels come from this rating.')}</dd>
              <dt>sudokUI</dt>
              <dd>
                {t(
                  'Estimates how much work a puzzle is for a person. 500 points more means about twice the work. Twice the work is not twice the time. A preview: it has not been tested on new players yet.'
                )}
              </dd>
            </dl>
            <p>{t('The choice changes the number beside the level, in the browser tab, in Import and when you win. Levels, records, links and pictures stay HoDoKu’s.')}</p>
            <p>{t('With sudokUI chosen, a tap on the number shows the SE rating and HoDoKu’s too.')}</p>
          </div>
        </div>
        <Toggle
          label={t('Show rating gauge')}
          hint={ownNumber ? t('It shows HoDoKu’s rating, so it rests while the sudokUI rating is shown') : t('Appears after the rating when there is room')}
          disabled={ownNumber}
          value={s.showGauge}
          onChange={(v) => s.set({ showGauge: v })}
        />
        <Toggle
          label={t('Hide difficulty while playing')}
          hint={t(
            "No level and no rating until you solve the puzzle. '{surprise}' in {newGame} hides them for that one game: switch this off to see them",
            { surprise: t('Surprise me'), newGame: t('New game') }
          )}
          // on for a game whose level Surprise me keeps secret too: off
          // then shows that game's level and rating and leaves the
          // player's own setting off, as it was
          value={s.hideRating || secret}
          onChange={(v) => {
            s.set({ hideRating: v });
            if (!v) revealRating();
          }}
        />
        <Toggle
          label={t('Scroll by swiping over the board')}
          hint={t(
            'On a phone, a swipe up or down over the board scrolls the page and a sideways or resting drag selects. Off, every drag on the board selects, and you scroll from below or beside the board'
          )}
          value={s.scrollOverBoard}
          onChange={(v) => s.set({ scrollOverBoard: v })}
        />
        <Toggle
          label={t('Track two sets of cells')}
          hint={t('Compare the digits in two coloured groups. This does not count as help.')}
          value={s.setTracker}
          onChange={(v) => s.set({ setTracker: v })}
        />
        {s.setTracker && (
          <div className="setting-row set-colours">
            <div className="setting-text">
              <span>{t('The two colours')}</span>
              <small>{t('Paint the sets with these in Colour mode: keys {a} and {b}', { a: s.setColors[0] + 1, b: s.setColors[1] + 1 })}</small>
            </div>
            {([0, 1] as const).map((side) => (
              <div key={side} className="swatch-row" role="radiogroup" aria-label={side === 0 ? t('First set') : t('Second set')}>
                {PALETTE.map((colour, k) => (
                  <button
                    key={k}
                    role="radio"
                    aria-checked={s.setColors[side] === k}
                    aria-label={colourName(t, k)}
                    className={`swatch${s.setColors[side] === k ? ' on' : ''}`}
                    style={{ background: colour }}
                    onClick={() => {
                      const next: [number, number] = [...s.setColors];
                      // the other set's colour: the two swap
                      if (next[1 - side] === k) next[1 - side] = next[side];
                      next[side] = k;
                      s.set({ setColors: next });
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
        <details className="theme-help tracker-help">
          <summary>{t('How the set tracker works')}</summary>
          <small>{softHyphens(t(
            'Paint two groups of cells in two colours (Colour mode), and a line under the board counts the cells and the placed digits in each, says which digits placed in one the other still needs, and tells you whether they must hold the same digits, proved by counting rows, columns and boxes the way Phistomefel’s ring is proved. Only placed digits count, not corner or centre marks. A cell in both colours counts in neither and shows no colour, so four rows against four columns needs no cleanup. It reads only your own board, never the solution, so it does not count as help'
          ))}</small>
        </details>
      </Group>
      <Group section="highlights" title={t('Highlights')}>
        <Toggle
          label={t('Highlight row, column and box')}
          hint={t('Shows which cells share a row, column or box with the selected cell')}
          value={s.highlightPeers}
          onChange={(v) => s.set({ highlightPeers: v })}
        />
        <Toggle
          label={t('Highlight matching digits')}
          hint={t(
            'Tint every cell holding the selected digit, and light up its pencil marks wherever you have written them'
          )}
          value={s.highlightSameDigit}
          onChange={(v) => s.set({ highlightSameDigit: v })}
        />
        {/* part of the highlight of matching digits, and of a long press on a
            digit, which lights its pencil marks with that setting off too
            (Grid.tsx trackDigits): never disabled */}
        <Toggle
          sub
          label={t('Frame highlighted pencil marks')}
          hint={t('Draw a thin box around the lit-up candidates too, since colour and bold alone are easy to miss. A long press on a digit on the board lights them up and frames them, even with matching digits off')}
          value={s.frameHighlights}
          onChange={(v) => s.set({ frameHighlights: v })}
        />
        <Toggle
          label={t('Highlight cells with two candidates')}
          hint={t(
            'Draws a dashed ring in every cell whose pencil marks leave exactly two possibilities, in the two digits’ colours, so cells holding the same pair match from across the board: where wings, chains and remote pairs begin. With auto candidates, or marks you have declared complete, it reads every mark; otherwise it reads your centre marks alone, as each cell’s candidates, and leaves corner marks as notes (Snyder style). A view of your own marks, never a look at the solution, so it does not count as help'
          )}
          value={s.highlightBivalue}
          onChange={(v) => useGame.getState().setBivalueHighlight(v)}
        />
        <Toggle
          label={t('Tint digits by value')}
          hint={t(
            'Each digit from 1 to 9 gets a slight colour of its own on the board, which makes patterns easier to see'
          )}
          value={s.digitTints}
          onChange={(v) => s.set({ digitTints: v })}
        />
        {s.digitTints && (
          <label className="setting-row setting-slider">
            <div className="setting-text">
              <span>{t('Tint strength')}</span>
              <small>{t('From a hint of colour to a clearly coloured digit')}</small>
            </div>
            <input
              type="range"
              min={10}
              max={80}
              step={5}
              value={s.tintStrength}
              onChange={(e) => s.set({ tintStrength: Number(e.target.value) })}
              aria-valuetext={t('{n} percent', { n: s.tintStrength })}
            />
            <output>{s.tintStrength}%</output>
          </label>
        )}
        <Toggle
          label={t('Show conflicts')}
          hint={t(
            'Show a digit in red while it repeats within its row, column or box. A rule check on the board alone, never a look at the solution, so it does not count as help'
          )}
          value={s.showConflicts}
          onChange={(v) => s.set({ showConflicts: v })}
        />
      </Group>
      <Group section="pencil" title={t('Pencil marks')}>
        {/* where corner marks stand (src/content/pencilLayout.ts CornerStyle), on the board and in its picture */}
        <CornerChoice />
        {/* one rule for where the app writes a list of candidates (listLayer,
            gameStore.ts): the layer of Corner or Centre mode, else this one */}
        <div className="setting-row stack corner-row" role="group" aria-label={t('Candidates go in')}>
          <div className="setting-text">
            <span>{t('Candidates go in')}</span>
            <small>
              {t(
                'In Digit or Colour mode, Fill once, turning Auto off and Shift+S use this position. Corner and Centre modes use their own.'
              )}
            </small>
          </div>
          <div className="layer-choice">
            {(['center', 'corner'] as MarkLayer[]).map((layer) => (
              <button
                key={layer}
                className={s.materializeLayer === layer ? 'active' : ''}
                aria-pressed={s.materializeLayer === layer}
                onClick={() => s.set({ materializeLayer: layer })}
              >
                <MarkSample style={s.cornerStyle} center={layer === 'center'} />
                <span>{t(layer === 'center' ? 'Centre' : 'Corner')}</span>
              </button>
            ))}
          </div>
        </div>
        <Toggle
          label={t('Keep candidates when Auto is switched off')}
          hint={t('The candidates Auto was showing stay on the board as your own pencil marks')}
          value={s.autoOffMaterialize}
          onChange={(v) => s.set({ autoOffMaterialize: v })}
        />
      </Group>
      {/* the engine behind hints and Steps, and what counts as help
          (docs/hodoku-rater.md, 3.76; the owner's decisions of 19 December
          2026): the techniques they take and the uniqueness setting, side
          by side, which work together; the rating is HoDoKu's either way */}
      <Group section="hints" title={t('Engine and Hints')}>
        <div className="setting-row stack choice-row" role="group" aria-label={t('Hints and Steps use')}>
          <div className="setting-text hint-order-heading">
            <span>{t('Hints and Steps use')}</span>
            <HelpQuestion label={t('How these choices affect hints')} expanded={showHintOrder}
              controls="hint-order-note" onClick={() => setShowHintOrder(!showHintOrder)} />
          </div>
          <div className="segmented choices">
            {(['hodoku', 'all'] as HintTechniques[]).map((choice) => (
              <button
                key={choice}
                className={s.hintTechniques === choice ? 'active' : ''}
                aria-pressed={s.hintTechniques === choice}
                onClick={() => s.set({ hintTechniques: choice })}
              >
                {t(choice === 'hodoku' ? "HoDoKu's techniques first" : "All of sudokUI's techniques")}
              </button>
            ))}
          </div>
          <div id="hint-order-note" className="hint-engine-note" hidden={!showHintOrder}>
            <dl>
              <dt>{t("HoDoKu's techniques first")}</dt>
              <dd>{t('Try the techniques used for the rating first. Only use other techniques if none of those work.')}</dd>
              <dt>{t("All of sudokUI's techniques")}</dt>
              <dd>{t('Consider every technique from the start. An earlier move can change the rest of the solution.')}</dd>
            </dl>
            <p>{t('Either way, Steps can take a different path from the one HoDoKu used for the rating. Its crux, the step worth the most points, can change too.')}</p>
            <p>{t('This choice leaves the rating, Practice and Scan unchanged.')}</p>
          </div>
        </div>
        <Toggle
          label={t('Use uniqueness in hints')}
          hint={t(
            "Unique rectangles and their kin assume the puzzle has exactly one solution. Off, hints, Steps and Scan find another way, as many solvers prefer; the rating stays the puzzle's own, the same for everyone"
          )}
          value={s.useUniqueness}
          onChange={(v) => s.set({ useUniqueness: v })}
        />
        <Toggle
          label={t('Ask before the first assist')}
          hint={t('Says what the button does, and protects an unassisted solve from a stray tap')}
          value={s.confirmAssist}
          onChange={(v) => s.set({ confirmAssist: v })}
        />
      </Group>
      <Group section="practice" title={t('Practice||a part of Settings')}>
        <Toggle
          label={t('Jump to the technique')}
          hint={t(
            'Practice puzzles skip the steps the standard solver plays first, uniqueness included, and start where the chosen technique applies; off = play from the very beginning'
          )}
          value={s.practiceFastForward}
          onChange={(v) => s.set({ practiceFastForward: v })}
        />
      </Group>
      {/* what leaves the device, and what does not: the daily's times
          (src/state/dailyStats.ts), sent when the player taps Send on the
          win screen, or, once this is on, by themselves after each
          unassisted daily (gameStore.ts, recordDaily), off until the player
          turns it on; and the plays counted (src/state/telemetry.ts): off,
          nothing is kept on the device. The privacy page says what is sent
          either way. The owner's call of 19 December 2026: the daily's own
          part of Settings goes, its one row comes here */}
      <Group section="data" title={t('Data and Privacy')}>
        <Toggle
          label={t('Send my daily times automatically')}
          hint={t(
            'Automatically send your time when you solve the daily without help. When off, you choose whether to send it after each solve'
          )}
          value={s.autoSendDaily}
          onChange={(v) => s.set({ autoSendDaily: v })}
        />
        <Toggle
          label={t('Help count plays, including offline ones')}
          hint={t(
            'Anonymous totals, no ID, never your address. On, the app keeps plays made offline on this device and sends them when it is back online; off, nothing is kept'
          )}
          value={s.countPlays && !s.dontCount}
          disabled={s.dontCount}
          onChange={(v) => s.set({ countPlays: v })}
        />
        <Toggle
          label={t('Leave this device out of the counts')}
          hint={t(
            'Nothing is sent from this browser to count plays or shares, online or offline: for the developer’s and testers’ own devices, or if you would rather not be counted. An app added to a home screen may keep its own settings. Daily times are not counted plays: they go as you choose above'
          )}
          value={s.dontCount}
          onChange={(v) => s.set(v ? { dontCount: true, countPlays: false } : { dontCount: false })}
        />
        <EraseHistory />
        <p className="dialog-note">
          <a href={`${t.lang === 'en' ? '' : `/${t.lang}`}${PRIVACY_URL}`} target="_blank" rel="noreferrer">
            {t('What is sent, exactly')}
          </a>
        </p>
        <details className="pref-marks dev-tools" onToggle={e => setAdvanced(e.currentTarget.open)}>
          <summary>{t('Advanced')}</summary>
          {advanced && (
            <>
              <Toggle
                label={t('Developer mode')}
                hint={t('Show a button for local puzzle details and measure generation time.')}
                value={s.developerMode}
                onChange={v => s.set({ developerMode: v })}
              />
              {s.developerMode && (
                <Toggle
                  sub
                  label={t('Show path cost')}
                  hint={t('Path cost adds up sudokUI’s own points for each step of its solution, from the original givens. HoDoKu’s rating is the app’s default.')}
                  value={s.showDevRating}
                  onChange={v => s.set({ showDevRating: v })}
                />
              )}
            </>
          )}
        </details>
      </Group>
    </SettingsFrame>
  );
}

// keys and what they do; both columns are translated where the table is
// shown, and a key that is only key names (Space, Ctrl/Cmd + A) has no
// translation, so it stays as it is in every language
const SHORTCUTS: [string, string][] = [
  ['1–9', msg('Enter digit / mark / colour, depending on the mode')],
  [
    msg('1–9 with nothing selected'),
    msg(
      'Arm the digit: every cell and pencil mark of it lights up, and a tap on a cell enters it. While a digit is armed the number keys choose it: the same digit again puts it down, whatever is selected, and another arms that one. Escape puts it down too'
    )
  ],
  [msg('Hold Shift'), msg('Corner-mark mode while held')],
  [msg('Hold Ctrl or Alt'), msg('Centre-mark mode while held')],
  [msg('Hold Shift + Ctrl/Alt'), msg('Colour mode while held')],
  ['Space', msg('Cycle through the modes')],
  ['Z / X / C / V', msg('Switch mode: Digit / Corner / Centre / Colour')],
  [msg('Arrow keys'), msg('Move the selection (Shift extends it)')],
  [msg('Click + drag'), msg('Select multiple cells')],
  [msg('Touch: drag'), msg('Select a run of cells (with Scroll by swiping over the board on, in Settings, a vertical swipe on a phone scrolls the page: rest a moment first to drag in any direction)')],
  [msg('Touch: hold a number'), msg('In Digit mode, enter it as a corner mark in the selected cells (not while a digit is armed)')],
  [msg('Alt + drag'), msg('Select a rectangle, from the first cell to the one under the pointer (Option on a Mac)')],
  [msg('Ctrl/Cmd + click'), msg('Add a cell to the selection, or remove one that is already selected')],
  [msg('Ctrl/Cmd + drag'), msg('Add cells to the selection')],
  ['M', msg('Multi-select on or off: a tap adds or removes a cell, a drag paints')],
  ['B', msg('Highlight cells with two candidates on or off')],
  ['E', msg('Hide every pencil mark and candidate, or show them again (nothing is erased)')],
  [msg('Double-click / long-press a digit'), msg('Select every cell with that digit')],
  ['Backspace / Delete', msg('Erase the active layer: hold Shift for corner marks, Ctrl for centre, both for colours')],
  ['W', msg('Wipe the selected cells completely')],
  ['Ctrl/Cmd + A', msg('Select every cell (Erase and W then act board-wide)')],
  ['Ctrl/Cmd + Z · Y', msg('Undo · Redo')],
  ['H', msg('Hint: names the technique; again shows it on the board; again applies it')],
  ['L', msg('Learn: every technique explained, glossary, HoDoKu rating')],
  ['S', msg('Swap corner ↔ centre marks (selection, or the whole board)')],
  [
    'Shift + S',
    msg('Gather the marks (selection, or the whole board) into one layer: in Corner or Centre mode that mode’s, else the one set in Settings')
  ],
  ['N', msg('Next practice puzzle (in practice mode)')],
  ['P', msg('Pause')],
  [msg('D or Escape'), msg('Clear the selection (D works in fullscreen, where Escape leaves fullscreen)')]
];

const REPO = 'github.com/AImenes/sudokUI';

type WhyTab = 'why' | 'youtubers';

/**
 * Why sudokUI? (src/content/why.ts): what the app is for and promises, the
 * same copy the static page /why/ shows. Opened from Settings and the win
 * screen, never on its own. Its second tab, YouTubers
 * (src/content/youtubers.ts), is the page /why/youtubers/: the tabs are
 * Learn's, the static pages have the same two
 */
export function WhyDialog({ onClose, onFeedback }: { onClose: () => void; onFeedback?: () => void }) {
  const t = useT();
  const c = WHY[t.lang];
  const y = YOUTUBERS[t.lang];
  const [tab, setTab] = React.useState<WhyTab>('why');
  // a tab opens at its top (the dialog is the scroller)
  const body = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const scroller = body.current?.closest('.modal');
    if (scroller) scroller.scrollTop = 0;
  }, [tab]);
  const nodes = {
    privacy: (
      <a href={`${t.lang === 'en' ? '' : `/${t.lang}`}${PRIVACY_URL}`} target="_blank" rel="noreferrer">
        {c.privacyLink}
      </a>
    ),
    feedback: onFeedback ? (
      <button className="learn-link" onClick={onFeedback}>
        {c.feedbackLink}
      </button>
    ) : (
      c.feedbackLink
    )
  };
  const tabs: { key: WhyTab; label: string }[] = [
    { key: 'why', label: c.name },
    { key: 'youtubers', label: y.name }
  ];
  const tabRow = useTabRow(['why', 'youtubers'] as const, tab, setTab);
  return (
    // keepTop: the YouTubers tab is far shorter than the first, and a dialog
    // centred afresh at each change would move the tabs from under the
    // pointer, a second click where the first tab was landing on the
    // backdrop and closing it
    <Modal title={c.name} onClose={onClose} className="why-dialog" keepTop>
      <div ref={body} className="why-body">
        <div className="segmented why-tabs" aria-label={c.name} {...tabRow.row}>
          {tabs.map(({ key, label }) => (
            <button key={key} {...tabRow.tab(key)} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </div>
        <div {...tabRow.panel}>
        {tab === 'why' ? (
          <>
            <p className="dialog-note">{c.lead}</p>
            {c.sections.map((sec) => (
              <React.Fragment key={sec.heading}>
                <h4 className="setting-group">{sec.heading}</h4>
                {sec.paragraphs.map((para) => (
                  <p key={para} className="dialog-note">
                    {rich(para, nodes)}
                  </p>
                ))}
              </React.Fragment>
            ))}
          </>
        ) : (
          <>
            <h4 className="setting-group">{y.heading}</h4>
            <p className="dialog-note">{y.lead}</p>
            <ul className="creators">
              {CREATORS.map((creator) => (
                <li key={creator.channel}>
                  {/* the channel itself, a plain link: nothing of YouTube's is loaded here */}
                  <a className="creator-name" href={creator.channel} target="_blank" rel="noreferrer">
                    {nameParts(creator.name).map((part, i) => (
                      <React.Fragment key={i}>
                        {i > 0 && <wbr />}
                        {part}
                      </React.Fragment>
                    ))}
                  </a>
                  {creator.first && <span className="creator-first">{y.first}</span>}
                  <span className="creator-about">{creator.about[t.lang]}</span>
                  <span className="creator-line">{creatorLine(creator, t.lang)}</span>
                </li>
              ))}
            </ul>
            <h4 className="setting-group">{y.developerHeading}</h4>
            <p className="dialog-note">
              {rich(y.developerTour, {
                channel: (
                  <a href={DEVELOPER_CHANNEL.channel} target="_blank" rel="noreferrer">
                    {DEVELOPER_CHANNEL.name}
                  </a>
                )
              })}
            </p>
            <h4 className="setting-group">{y.inviteHeading}</h4>
            <p className="dialog-note">
              {rich(y.invite, {
                mail: (
                  <a href={mailto(t.lang)}>
                    {CONTACT.split('@')[0]}@<wbr />
                    {CONTACT.split('@')[1]}
                  </a>
                )
              })}
            </p>
            <p className="dialog-note">{y.leave}</p>
          </>
        )}
        </div>
      </div>
    </Modal>
  );
}

/**
 * The eight parts of the help under the legend, in their order: the small
 * icon, the heading and the line on what is inside. The chips under the
 * dialog's title name them too, and go to them.
 */
const PARTS = [
  { id: 'basics', icon: 'M3 3H21V21H3ZM9 3V21M15 3V21M3 9H21M3 15H21', title: msg('The basics'), teaser: msg('The one rule, and where every word is explained.') },
  { id: 'modes', icon: 'M4 15L16.5 2.5L21.5 7.5L9 20L3 21ZM13.5 5.5L18.5 10.5', title: msg('Entry modes'), teaser: msg('Big digits, two kinds of pencil marks, and colours.') },
  { id: 'candidates', icon: 'M4 3H20V21H4ZM8 8H9M15 8H16M8 16H9M15 16H16', title: msg('Candidates'), teaser: msg('Filling in, updating, swapping and checking pencil marks.') },
  { id: 'rating', icon: 'M3 19V16a9 9 0 1 1 18 0V19ZM12 16l4-6M6.5 12l1 1M12 8V9', title: msg('HoDoKu rating'), teaser: msg('How a puzzle gets its number, and the levels.') },
  { id: 'hints', icon: 'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4', title: msg('Hints & practice'), teaser: msg('What a hint shows, and what counts as help.') },
  { id: 'touch', icon: 'M8 12V5a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v3a2 2 0 0 1 4 0v4l-2 5H9l-5-7a2 2 0 0 1 3-2l1 1Z', title: msg('Touch'), teaser: msg('Tap, drag and hold: selecting and writing with a finger.') },
  { id: 'keyboard', icon: 'M2 5H22V19H2ZM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8', title: msg('Keyboard'), teaser: msg('Every key and what it does, in one table.') },
  { id: 'offline', icon: 'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5', title: msg('Offline and install'), teaser: msg('Play without a connection, install the app, send feedback.') }
] as const;
type PartId = (typeof PARTS)[number]['id'];

function HelpSymbol({ path }: { path: string }) {
  return (
    <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}

/** what the dialog hands each of its parts: which are open, how one opens and closes, and where its heading's button is kept */
interface Parts {
  t: Translator;
  open: readonly PartId[];
  toggle: (id: PartId, open: boolean) => void;
  buttons: React.MutableRefObject<Partial<Record<PartId, HTMLButtonElement | null>>>;
}

/**
 * One part of the help under the legend: a row with its heading, a small
 * icon and a line on what is inside, closed until it is asked for. The
 * heading stays a heading and holds the button, whose target is the whole
 * row: a tap, Enter or Space opens the part, and several may be open at
 * once. Closed, the browser's find-in-page still reads it where the
 * browser can (buttonHelp.tsx, useUntilFound).
 */
function Part({ id: part, parts, children }: { id: PartId; parts: Parts; children: React.ReactNode }) {
  const { icon, title, teaser } = PARTS.find((p) => p.id === part)!;
  const { t, toggle, buttons } = parts;
  const open = parts.open.includes(part);
  const body = useUntilFound<HTMLDivElement>(open, () => toggle(part, true));
  const id = React.useId();
  return (
    <section className={`help-part${open ? ' open' : ''}`}>
      <div className="help-part-row">
        <span className="help-part-icon" aria-hidden="true">
          <HelpSymbol path={icon} />
        </span>
        <h4 className="help-part-title">
          <button
            ref={(el) => void (buttons.current[part] = el)}
            aria-expanded={open}
            aria-controls={id}
            aria-describedby={`${id}-about`}
            aria-label={nameIfHeadingBroken(t(title))}
            onClick={() => toggle(part, !open)}
          >
            {headingWords(t(title))}
          </button>
        </h4>
        <p className="help-part-teaser" id={`${id}-about`}>
          {softHyphens(t(teaser))}
        </p>
        <Chevron />
      </div>
      <div className="help-part-body" id={id} ref={body} hidden={!open}>
        <div className="help-part-text">{children}</div>
      </div>
    </section>
  );
}

/** how far under the dialog's top edge a part stands when a chip has brought it there, in px */
const PART_AT_TOP = 8;

/**
 * The sentences of a text that comes whole (the rating's summary, from the
 * guide's own file), each a point of its own. No lookbehind: Safari before
 * 16.4 refuses the pattern, and the help would not open there (the build
 * still serves those, vite.config.ts; tests/oldBrowsers.test.ts).
 */
export const sentences = (text: string): string[] => text.replace(/([.!?])\s+(?=[\p{Lu}¿¡«])/gu, '$1\n').split('\n');

export function InfoDialog({
  onClose,
  onLearn,
  onFeedback
}: {
  onClose: () => void;
  /** jump to the Learn dialog (techniques, glossary, rating) */
  onLearn: (target: LearnTarget) => void;
  /** open the report dialog (src/ui/ReportDialog.tsx) */
  onFeedback?: () => void;
}) {
  const t = useT();
  const ratingSummary = useRatingSummary();
  const [open, setOpen] = React.useState<readonly PartId[]>([]);
  const buttons = React.useRef<Partial<Record<PartId, HTMLButtonElement | null>>>({});
  const toggle = React.useCallback((id: PartId, to: boolean) => setOpen((was) => (to ? (was.includes(id) ? was : [...was, id]) : was.filter((p) => p !== id))), []);
  const parts: Parts = { t, open, toggle, buttons };
  // a chip under the title: its part opens, comes to the top of the dialog
  // (as near it as the dialog scrolls), and its heading's button has the
  // focus, so a keyboard and a screen reader go on from there
  const goTo = (id: PartId) => {
    flushSync(() => toggle(id, true));
    const button = buttons.current[id];
    const part = button?.closest<HTMLElement>('.help-part');
    const dialog = part?.closest<HTMLElement>('.modal');
    if (!button || !part || !dialog) return;
    dialog.scrollTop += part.getBoundingClientRect().top - dialog.getBoundingClientRect().top - PART_AT_TOP;
    button.focus({ preventScroll: true });
  };
  return (
    <Modal title={t('How to play sudokUI')} onClose={onClose} icon="ⓘ" className="info-dialog">
      {/* where the explanations are: the eight parts stand under some
          thirty controls, several screens down on a phone, so each has a
          chip here that goes to it */}
      <nav className="help-chips" aria-label={t('The parts of this page')}>
        {PARTS.map((p) => (
          <button key={p.id} className="help-chip" aria-label={nameIfBroken(t(p.title))} onClick={() => goTo(p.id)}>
            <span className="help-chip-icon" aria-hidden="true">
              <HelpSymbol path={p.icon} />
            </span>
            {softHyphens(t(p.title))}
          </button>
        ))}
      </nav>

      {/* the controls first, drawn as they look: the one help there is (the
          "?" that stood in the edit row and in the Assist box's head showed
          a list of them) */}
      <h4 className="setting-group">{t('What the buttons do')}</h4>
      <ButtonHelp t={t} />

      {/* the rest, a part to a row, closed until asked for: what was a wall
          of paragraphs is a point to a sentence, every fact of it kept */}
      <div className="help-parts">
        <Part id="basics" parts={parts}>
          <ul className="help-points">
            <li>{t('Fill the grid so that every row, every column and every 3×3 box holds the digits 1 to 9 once each.')}</li>
            <li>{t('Select a cell, then type or tap a digit.')}</li>
            <li>{t('Pencil marks, also called candidates, are small notes of the digits a cell could still hold.')}</li>
            <li>
              {rich(t('New to a word or a technique? {techniques} and the {glossary} live under Learn → Theory, below the board.'), {
                techniques: (
                  <button className="learn-link" onClick={() => onLearn({ tab: 'techniques' })}>
                    {t('Every technique explained||the link in the help')}
                  </button>
                ),
                glossary: (
                  <button className="learn-link" onClick={() => onLearn({ tab: 'glossary' })}>
                    {t('glossary||the link in the help')}
                  </button>
                )
              })}
            </li>
          </ul>
        </Part>

        <Part id="modes" parts={parts}>
          <ul className="help-points">
            <li>
              {rich(
                t('{digit} places big numbers: the digit goes into every selected cell you can write in, but if two of those share a row, column or box, nothing goes in.'),
                { digit: <strong>{t('Digit')}</strong> }
              )}
            </li>
            <li>{rich(t('{corner} and {centre} are two places to write pencil marks.'), { corner: <strong>{t('Corner')}</strong>, centre: <strong>{t('Centre')}</strong> })}</li>
            <li>
              {rich(
                t(
                  "Corner marks sit at each digit's fixed spot in a 3×3 layout, and move round the edge in a cell that also has centre marks; under “{corners}” in Settings they can stand in the corners first, or in two rows, in every cell."
                ),
                { corners: t('Corner marks') }
              )}
            </li>
            <li>{t('Centre marks are listed in the middle of the cell.')}</li>
            <li>{t('Use either or both; what they mean is yours to decide.')}</li>
            <li>{rich(t('{colour} paints cells from a nine-colour palette (a cell can hold several colours).'), { colour: <strong>{t('Colour')}</strong> })}</li>
          </ul>
        </Part>

        <Part id="candidates" parts={parts}>
          <ul className="help-points">
            <li>
              {rich(
                t(
                  '{fill} writes every candidate into the empty cells, or only the empty cells selected: in Corner or Centre mode into that mode’s marks, in Digit or Colour mode into the layer set in Settings (Candidates go in).'
                ),
                { fill: <em>{t('Fill once')}</em> }
              )}
            </li>
            <li>
              {rich(
                t(
                  "{auto} computes and maintains candidates for you; when you turn it on, the eliminations in your candidate lists are kept (your centre marks, and corner marks in a cell without centre marks once your marks are declared complete; it asks, if you have not said), and pencil input strikes candidates through while it's active."
                ),
                { auto: <em>{t('Auto||the Auto candidates button, in the help')}</em> }
              )}
            </li>
            <li>{t('Turning it off can hand the state back as marks, in the layer Fill uses (see Settings); otherwise its strikes go with it.')}</li>
            <li>{t('New games start with Auto off, so switching it on is a per-game choice and the daily is a fair race.')}</li>
            <li>{t('A practice puzzle that jumps straight to its technique is the exception: it starts with Auto on.')}</li>
            <li>
              {rich(
                t(
                  '{swap} exchanges corner and centre layers, in the selected cells or the whole board; held in Corner or Centre mode, or with Shift+S, it gathers those marks into the layer Fill uses instead, leaving a cell with marks in both as it is.'
                ),
                { swap: <em>{t('Swap')}</em> }
              )}
            </li>
            <li>{t('Taking off a digit you placed gives back the pencil marks it took from its cell and from the cells it sees.')}</li>
            <li>{rich(t('{check} flags wrong digits and candidate lists that lost the true digit.'), { check: <em>{t('Check')}</em> })}</li>
          </ul>
        </Part>

        <Part id="rating" parts={parts}>
          <ul className="help-points">
            {sentences(ratingSummary).map((s) => (
              <li key={s}>{softHyphens(s)}</li>
            ))}
            <li>
              <button className="learn-link" aria-label={nameIfBroken(t('How the HoDoKu rating works, in full'))} onClick={() => onLearn({ tab: 'rating' })}>
                {softHyphens(t('How the HoDoKu rating works, in full'))}
              </button>
            </li>
          </ul>
          <BandTable />
        </Part>

        <Part id="hints" parts={parts}>
          <ul className="help-points">
            <li>{rich(t('{hint} first names the next technique, then shows and explains it on the board, then applies it if you want.'), { hint: <em>{t('Hint')}</em> })}</li>
            <li>
              {rich(
                t(
                  '{steps} shows one solution path, and {scan} shows one example of each technique it finds in your current position.'
                ),
                { steps: <em>{t('Steps')}</em>, scan: <em>{t('Scan')}</em> }
              )}
            </li>
            <li>
              {rich(
                t(
                  'By default, {practice} opens a puzzle where you can use the chosen technique right away. To play from the beginning, turn off “Jump to the technique” in Settings. Press N for the next puzzle.'
                ),
                { practice: <em>{t('Practice')}</em> }
              )}
            </li>
            {/* what "found" takes: the technique, once, by any instance of
                it; that each further find is counted; and what is no find,
                a move an easier technique explains or a hint made
                (gameStore.ts, practised and newFind) */}
            <li>
              {rich(
                t(
                  'In a practice puzzle, {found} means a move of your own needed the technique. One is enough, and any example of it on the board counts; each further one is counted beside the mark (×2, ×3). A move an easier technique explains does not count, nor does a move a hint made.'
                ),
                { found: <em>✓ {t('found||the technique being practised')}</em> }
              )}
            </li>
            <li>
              {rich(
                t('An {unassisted} means finishing without anything from the Assist box: no hint, check, steps, scan, chain, auto candidates or fill.'),
                { unassisted: <strong>{t('unassisted solve||in the help')}</strong> }
              )}
            </li>
            <li>{t('Hints name cells by row and column: r2c3 is row 2, column 3, counted from the top left.')}</li>
          </ul>
          <p className="help-lead">
            <strong>{t('Hints follow your own play.')}</strong>
          </p>
          <ul className="help-points">
            <li>
              {t(
                'A missing pencil mark can mean "eliminated" or just "not written yet", and only you know which, so the first time Hint or Scan meets your manual marks it asks once, and remembers for the rest of the puzzle.'
              )}
            </li>
            <li>
              {t(
                'Check and Auto ask too, when your corner marks would change what they do, and so does Position as text in the Share dialog, since the tools it goes into read every list as complete.'
              )}
            </li>
            <li>
              {rich(t('Say your marks are your {remaining} and hints continue from exactly where you are.'), {
                remaining: <em>{t('remaining candidates||the answer, in the help')}</em>
              })}
            </li>
            <li>
              {rich(
                t(
                  'Corner or centre makes no difference, since those are positions, not meanings (Snyder notation is a {method}: partial corner marks, which is the other answer).'
                ),
                { method: <em>{t('method||Snyder notation is a method, in the help')}</em> }
              )}
            </li>
            <li>{t('A whole-board Fill answers the question automatically, and so does switching Auto off with its candidates kept as your marks.')}</li>
            <li>
              {t(
                'Before showing a hint, sudokUI checks its placements and eliminations against the solution.'
              )}
            </li>
          </ul>
        </Part>

        <Part id="touch" parts={parts}>
          <ul className="help-points">
            <li>{t('Tap to select, and use the on-screen mode and number buttons.')}</li>
            <li>{t('To select several cells, drag across them.')}</li>
            <li>
              {t(
                'The page scrolls from beside the board; or turn on Scroll by swiping over the board in Settings, and on a phone a quick swipe up or down over the board scrolls it instead (rest your finger on the first cell for a moment, then drag in any direction).'
              )}
            </li>
            <li>
              {t(
                'Or turn on Multi: then a tap adds a cell or takes it out, a drag paints cells in or out whichever way it goes, and the page scrolls from beside the board.'
              )}
            </li>
            <li>{t('In Digit mode, hold a number key for a moment to enter it as a corner mark.')}</li>
            <li>{t('In Corner or Centre mode, hold Swap to gather the marks (selected cells, or the whole board) into that layer.')}</li>
            <li>{t('Tap the selected cell again, or any empty space outside the board, to clear the selection.')}</li>
            <li>{t('With Multi on, its switch shows how many cells are selected, and the ✕ under the number clears them all.')}</li>
            <li>{t('Long-press a digit on the board to highlight all of its cells.')}</li>
          </ul>
        </Part>

        <Part id="keyboard" parts={parts}>
          <table className="shortcut-table">
            <tbody>
              {SHORTCUTS.map(([keys, what]) => (
                <tr key={keys}>
                  <td>
                    <kbd>{t(keys)}</kbd>
                  </td>
                  <td>{t(what)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Part>

        <Part id="offline" parts={parts}>
          <HomeScreenHelp />
          <ul className="help-points">
            <li>{t('Everything works offline once the app has loaded.')}</li>
            <li>
              {rich(t('sudokUI is open source at {link}. Found a problem, or have an idea? {feedback}, or open an issue there.'), {
                link: (
                  <a href={`https://${REPO}`} target="_blank" rel="noreferrer">
                    {REPO}
                  </a>
                ),
                feedback: (
                  <button className="link-button" onClick={onFeedback}>
                    {t('Send feedback')}
                  </button>
                )
              })}
            </li>
          </ul>
        </Part>
      </div>

      <p className="dialog-note version-note">
        sudokUI v{__APP_VERSION__} ·{' '}
        {/* every change, newest first: the releases page stopped at v1.0.0
            while the app kept moving (the version names the commit since) */}
        <a
          href="https://github.com/AImenes/sudokUI/commits/main/"
          target="_blank"
          rel="noreferrer"
        >
          {t("what's new")}
        </a>
      </p>
    </Modal>
  );
}
