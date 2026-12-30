// User preferences, persisted to localStorage. Kept separate from the game
// store so changing a setting never touches game state or undo history.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { quietWrites } from './quietWrites';
import { lookAvailable, lookAuto, seasonYear } from '../content/season';
import { localDateKey } from '../content/dailies';
import type { HintTechniques } from '../engine/hintOrders';
import type { CornerStyle } from '../content/pencilLayout';

export type MarkLayer = 'center' | 'corner';

/** a look the app is shown in: what the page's data-theme says and the
 *  colours of src/ui/styles.css are keyed by. Christmas and Winter night
 *  can be chosen from 1 November to 31 December only
 *  (src/content/season.ts; seasonTheme, below) */
export type Theme = 'charcoal' | 'dark' | 'light' | 'rose' | 'forest' | 'christmas' | 'night';

/** what the player chooses in Settings: one of the looks, or 'device',
 *  which shows Daylight while the device is set to light and Dark while it
 *  is set to dark, and changes the moment the device does (src/ui/theme.ts) */
export type ThemeChoice = Theme | 'device';

export const seasonalTheme = (choice: ThemeChoice) => choice === 'christmas' || choice === 'night';

/** the device asks for a light look. A device that says nothing either way
 *  gets dark, the app's default */
export const DEVICE_LIGHT = '(prefers-color-scheme: light)';

const deviceQuery = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(DEVICE_LIGHT) : null;

/** the device is set to light, now */
export const deviceIsLight = () => deviceQuery()?.matches ?? false;

/** call back whenever the device turns light or dark; returns the unsubscribe */
export function onDeviceScheme(fn: () => void): () => void {
  const q = deviceQuery();
  if (!q) return () => {};
  if (q.addEventListener) {
    q.addEventListener('change', fn);
    return () => q.removeEventListener('change', fn);
  }
  // Safari before 14 has only the older listener (as RatingGauge.tsx)
  q.addListener(fn);
  return () => q.removeListener(fn);
}

/** the look a choice shows, with the device light or not */
export const shownTheme = (choice: ThemeChoice, deviceLight: boolean): Theme =>
  choice === 'device' ? (deviceLight ? 'light' : 'dark') : choice;

/** what the settings hold of the theme: the choice, and what the season's rules read and keep */
export interface ThemeState {
  theme: ThemeChoice;
  /** the player has chosen a theme: in Settings or with the top bar's button, ever (or held a theme of their own before this was kept: the migration below) */
  themePicked: boolean;
  /** the theme the Christmas look took the place of, which comes back when the season ends; null while the look is not on */
  themeBefore: ThemeChoice | null;
  /** the season (its year) in which the Christmas look last went on by itself, so it does so once a season */
  themeAutoYear: number | null;
  /** the season (its year) the Christmas look on now belongs to: it goes when that season is over, even for a player who next comes back in a later one; null while the look is not on */
  themeSeason: number | null;
}

/**
 * The player chooses a theme (Settings, or the top bar's button): it is
 * theirs from now on, never changed by the season but for the Christmas
 * look going at its end. Choosing Christmas keeps the theme it replaces,
 * to give it back on 1 January; choosing any other drops that.
 */
export function pickedTheme(s: ThemeState, theme: ThemeChoice, today = localDateKey()): ThemeState {
  return {
    theme,
    themePicked: true,
    themeBefore: !seasonalTheme(theme) ? null : seasonalTheme(s.theme) ? s.themeBefore : s.theme,
    themeAutoYear: s.themeAutoYear,
    themeSeason: seasonalTheme(theme) ? seasonYear(today) : null
  };
}

/**
 * The season's rules for the theme on a day (the player's local date,
 * src/content/season.ts), or null when they change nothing:
 * - outside the season (1 January to 31 October), or in a later season
 *   than the one the look went on in (a player who did not come back
 *   between 1 January and 31 October), a player on the Christmas look gets
 *   back the theme they had before it (the default, dark, when none was
 *   kept), and outside the season the look cannot be chosen;
 * - from 1 December a player who never picked a theme gets the look by
 *   itself, once a season: anyone can switch it off, which is a pick, and
 *   a player who picked any theme keeps it.
 */
export function seasonTheme(s: ThemeState, today: string): Partial<ThemeState> | null {
  const year = seasonYear(today);
  const inSeason = lookAvailable(today);
  // the look's own season is over: outside the season, or a later one (an
  // unknown season, kept by no deployed build, counts as this one). A kept
  // Christmas, which no choice writes, would only bring the look back
  const over = seasonalTheme(s.theme) && (!inSeason || (s.themeSeason != null && s.themeSeason !== year));
  const back: Partial<ThemeState> | null = over
    ? { theme: s.themeBefore && !seasonalTheme(s.themeBefore) ? s.themeBefore : 'dark', themeBefore: null, themeSeason: null }
    : !inSeason && (s.themeBefore !== null || s.themeSeason != null)
      ? { themeBefore: null, themeSeason: null }
      : null;
  if (!inSeason) return back;
  const now = back ? { ...s, ...back } : s;
  // December: on by itself, once a season, for a player who never picked
  if (lookAuto(today) && !now.themePicked && !seasonalTheme(now.theme) && now.themeAutoYear !== year) {
    return { ...(back ?? {}), theme: 'christmas', themeBefore: now.theme, themeAutoYear: year, themeSeason: year };
  }
  return back;
}

/** Four system stacks and four local families, all available offline. */
export type Font = 'classic' | 'rounded' | 'serif' | 'mono' | 'hand' | 'dm' | 'bitter' | 'kalam' | 'thin';
export type AppFont = 'classic' | 'dm';
export type Mark = 'adaptive' | 'charcoal' | 'ivory' | 'graph' | 'terminal' | 'press' | 'draft' | 'winter';
export type ButtonStyle = 'regular' | 'smooth';

export interface Appearance {
  font: Font;
  appFont: AppFont;
  mark: Mark;
  buttonStyle: ButtonStyle;
}

type Profile = Appearance & { theme: ThemeChoice };

export const CHARCOAL: Profile = {
  theme: 'charcoal', buttonStyle: 'smooth', font: 'dm', appFont: 'dm', mark: 'adaptive'
};

// Settings, the quick switch in the header and its accessible label all
// follow this one order. A preset is a shortcut, never a separate mode.
export const PRESETS = {
  Charcoal: CHARCOAL,
  Original: { theme: 'dark', mark: 'adaptive', font: 'classic', appFont: 'classic', buttonStyle: 'regular' },
  Paper: { theme: 'light', mark: 'adaptive', font: 'bitter', appFont: 'dm', buttonStyle: 'smooth' },
  Petal: { theme: 'rose', mark: 'adaptive', font: 'rounded', appFont: 'dm', buttonStyle: 'smooth' },
  Terminal: { theme: 'forest', mark: 'terminal', font: 'mono', appFont: 'classic', buttonStyle: 'smooth' },
  'Christmas Eve': { theme: 'christmas', mark: 'winter', font: 'hand', appFont: 'dm', buttonStyle: 'smooth' },
  'Winter Night': { theme: 'night', mark: 'adaptive', font: 'dm', appFont: 'dm', buttonStyle: 'smooth' }
} as const satisfies Record<string, Profile>;

type BuiltIn = keyof typeof PRESETS;
export type PresetName = BuiltIn | 'Custom';
const builtIns = Object.keys(PRESETS) as BuiltIn[];
const fields = ['theme', 'mark', 'font', 'appFont', 'buttonStyle'] as const;

export function presetName(s: Profile): PresetName {
  return builtIns.find(name => fields.every(key => PRESETS[name][key] === s[key])) ?? 'Custom';
}

function profile({ theme, mark, font, appFont, buttonStyle }: Profile): Profile {
  return { theme, mark, font, appFont, buttonStyle };
}

// A custom seasonal combination must not replace the one the player
// can use all year. Neither profile contains the game or other switches.
function remember(s: Profile): Partial<Settings> {
  if (presetName(s) !== 'Custom') return {};
  if (seasonalTheme(s.theme) || s.mark === 'winter') return { winterCustom: profile(s) };
  return { customAppearance: profile(s), winterCustom: null };
}

export function availablePresets(s: Settings, winter: boolean): [PresetName, Profile][] {
  const available: [PresetName, Profile][] = builtIns
    .filter(name => winter || !seasonalTheme(PRESETS[name].theme))
    .map(name => [name, PRESETS[name]]);
  const personal = (winter && s.winterCustom) || s.customAppearance;
  if (personal && presetName(personal) === 'Custom') available.push(['Custom', personal]);
  return available;
}

export function nextPreset(s: Settings, winter: boolean): PresetName {
  const list = availablePresets(s, winter);
  const current = presetName(s);
  const index = list.findIndex(([name]) => name === current);
  return list[(index + 1) % list.length][0];
}

/** the app's language: the interface, the hints and every other sentence the
 *  engine writes, and the Learn section (docs/translations.md) */
export type Lang = 'en' | 'nb' | 'es' | 'de' | 'fr';

/** the language a BCP 47 tag names, when it is one we have: nb for any Norwegian, de-CH is de */
export function langOfTag(tag: string): Lang | null {
  const primary = tag.toLowerCase().split(/[-_]/)[0];
  if (primary === 'nb' || primary === 'nn' || primary === 'no') return 'nb';
  if (primary === 'en' || primary === 'es' || primary === 'de' || primary === 'fr') return primary;
  return null;
}

/** the device's language, when it is one we have */
export function deviceLang(): Lang {
  return langOfTag(typeof navigator !== 'undefined' ? navigator.language : 'en') ?? 'en';
}

interface Settings extends ThemeState, Appearance {
  /** the app's language */
  lang: Lang;
  /**
   * the one-time note that sudokUI now speaks German and French has been
   * answered (src/ui/LangNews.tsx): whatever the answer, it never comes again
   */
  langNewsSeen: boolean;
  /** the theme chosen: dark, daylight, rosé, forest, Christmas in its
   *  season, or the device's light or dark (shownTheme gives the look) */
  theme: ThemeChoice;
  showGauge: boolean;
  /** the dotted line under the number beside the level, which says that it
   *  can be tapped. Off (the owner, 30 December 2026: a cleaner bar), the
   *  number opens the three ratings as before */
  scoreLine: boolean;
  /**
   * whose number stands beside the level, in the tab and on the win screen
   * (the owner, 24 December 2026): HoDoKu's, the default, or sudokUI's own,
   * a preview (src/state/ownRating.ts, docs/sudokui-rating-app.md).
   * New also uses this scale to find a puzzle. Levels, hints, records
   * and the calculation of personal progress are independent of it.
   */
  ratingShown: 'hodoku' | 'sudokui';
  /**
   * A player can track progress on sudokUI's scale while displaying
   * either number. The original HoDoKu view stays quiet until requested.
   */
  personalRating: boolean;
  personalAlongside?: boolean;
  /**
   * the win screen has offered the title and the rating to a player with
   * HoDoKu's score on the board (the owner, 28 December 2026: once, after
   * ten puzzles). Whatever the answer, it never comes again
   */
  personalOffered: boolean;
  /**
   * You, Show my progress (docs/you.md): titles, records, streaks and
   * everything else that compares with earlier play. Off, it is hidden
   * everywhere, and results are still kept on the device
   */
  showProgress: boolean;
  /** You, Show my title in the top bar: a way to You beside the timer, where there is room for it */
  titleInBar: boolean;
  /** Local diagnostics. The path cost also needs its own opt-in. */
  developerMode: boolean;
  /** "Show path cost". The key keeps the name it was stored under, so a tester's choice stands. */
  showDevRating: boolean;
  /** The non-seasonal choices to restore after applying a seasonal preset. */
  beforeWinter: Appearance | null;
  customAppearance: Profile | null;
  winterCustom: Profile | null;
  /** tint the row/column/box of a single selected cell */
  highlightPeers: boolean;
  /** tint all cells holding the same digit as the selection */
  highlightSameDigit: boolean;
  /** show an entered digit in red while it repeats within its row, column
   *  or box: a rule check, not a solution lookup, so it never counts as help */
  showConflicts: boolean;
  showTimer: boolean;
  /** fireworks and confetti on the win screen (src/ui/Fireworks.tsx); off, the win screen opens still and plain */
  celebrate: boolean;
  /** a door of the advent calendar is played in the Christmas look, whatever
   *  theme is chosen (src/ui/theme.ts, useShownTheme); off, a door shows the
   *  player's own look, for one who needs a light one */
  doorChristmas: boolean;
  /** when auto candidates are switched off, write the current candidate
   *  state into pencil marks so play continues seamlessly */
  autoOffMaterialize: boolean;
  /** which mark layer receives those candidates. Centre is the convention
   *  for exhaustive candidate lists; corner puts them in the digit-bound
   *  3×3 layout that hint highlights align with */
  materializeLayer: MarkLayer;
  /** practice mode jumps straight to the position where the chosen
   *  technique is the next step; off = play the puzzle from the start */
  practiceFastForward: boolean;
  /** the one-time "keep your candidates?" prompt on first auto-off has been
   *  answered */
  autoOffPromptDone: boolean;
  /** hide the difficulty badge and rating while playing (revealed on solve) —
   *  knowing a puzzle is rated 1200 tells you to expect advanced techniques */
  hideRating: boolean;
  /** show Nutella, the resident poodle, beneath the board */
  showPoodle: boolean;
  /** draw a thin frame around highlighted candidates (the held digit's
   *  pencil occurrences) — bold + colour alone can be hard to spot */
  frameHighlights: boolean;
  /** "Corner marks": where the player's corner marks stand, one choice
   *  of three for every cell with corner marks (src/content/pencilLayout.ts
   *  CornerStyle): 3×3, each digit at its place on the 3×3 grid when the
   *  cell holds no centre marks (the default, the owner's own); Corners
   *  first, the corners in digit order, then the middle of the top and of
   *  the bottom, with or without centre marks; Two rows, 1 2 3 4 5 along
   *  the top and 6 7 8 9 along the bottom, with or without centre marks.
   *  The board and the picture a player shares of it both draw by it. It
   *  took the place of "Corner marks keep their place" (keepCorners) on
   *  19 December 2026: a player who had that on gets Two rows, anyone else
   *  3×3 (the migration below) */
  cornerStyle: CornerStyle;
  /** "Hide marks" (the eye in the edit row, or E): every pencil mark and
   *  candidate is out of sight, the player's corner and centre marks and
   *  the auto candidates, and nothing is erased; off again, they are back.
   *  Only the drawing follows it (src/ui/Grid.tsx, and the picture a
   *  player shares, src/content/boardImage.ts): hints, Check, Scan and the
   *  rest read the marks as ever, and a hint still draws the digits it
   *  marks. Writing marks turns it off (gameStore.ts, showMarks). Kept
   *  here, on the device, so it holds across a reload; never sent */
  hideMarks: boolean;
  /** ring every unsolved cell whose marks leave exactly two candidates:
   *  where wings, chains and remote pairs begin, what a stuck player scans
   *  for. A view of the player's own marks (or of the auto candidates),
   *  never of the solution, so it never counts as help; under marks not
   *  declared complete it reads the centre marks alone (src/state/bivalue.ts) */
  highlightBivalue: boolean;
  /** two palette colours are two sets of cells, and a line under the board
   *  counts them, says what each still needs and whether they must hold the
   *  same digits (src/engine/sets.ts, src/ui/SetTracker.tsx). A view of the
   *  player's own board, never of the solution, so it never counts as help */
  setTracker: boolean;
  /** the palette indices of the two sets (0..8; key n paints index n - 1) */
  setColors: [number, number];
  /** a vertical swipe over the board on a phone scrolls the page (the
   *  board reads each touch, src/ui/touchIntent.ts); off, every move on the
   *  board selects, as on a tablet, and the page scrolls from beside it */
  scrollOverBoard: boolean;
  /** Old versions used the same absent storage key for an open choice and
   * no choice. Keep that open default for returning players. */
  fitAssist: boolean;
  /** the first assist in a clean game asks first: it says what the button
   *  does (touch screens have no hover) and guards against a stray tap */
  confirmAssist: boolean;
  /** hints, Steps, Scan, the why-not proofs and the credit of a move may use
   *  the uniqueness family (unique rectangles, BUG+1 and their kin). Off,
   *  they find another way, as many solvers prefer: uniqueness leans on the
   *  puzzle having exactly one solution. The rating is HoDoKu's either way */
  useUniqueness: boolean;
  /** the techniques hints and Steps take (src/engine/ratings.ts, stepsOrder;
   *  docs/hodoku-rater.md, 3.76): 'hodoku', HoDoKu's techniques first, as
   *  HoDoKu's rating counts them, with sudokUI's own only where those find
   *  nothing, so the steps shown are the rating's own kind; 'all', every
   *  technique of sudokUI's engine. Practice, Scan, the why-not proofs and
   *  the credit of a move use the full engine either way, and the rating is
   *  HoDoKu's either way. Works together with useUniqueness */
  hintTechniques: HintTechniques;
  /** give each digit 1 to 9 a slight colour of its own on the board */
  digitTints: boolean;
  /** how much of the digit's own hue is mixed in, in percent */
  tintStrength: number;
  /** count this device's plays, offline ones included (src/state/telemetry.ts):
   *  the queue it keeps and the day it began exist only while this is on */
  countPlays: boolean;
  /** the win screen has pointed at that switch, once */
  countPlaysAsked: boolean;
  /** this device sends no counted lines at all (src/state/telemetry.ts): for
   *  the owner's and testers' devices, and for anyone who would rather not
   *  be counted. Kept at the player's request, like every setting */
  dontCount: boolean;
  /** a daily's time goes in by itself after every unassisted solve, as if
   *  the player had tapped "Send my time and compare" (gameStore.ts,
   *  recordDaily). Off until the player turns it on: offered on the win
   *  screen once a time has been sent, and here in Settings */
  autoSendDaily: boolean;

  choosePreset: (name: PresetName, today?: string) => void;
  /** a theme in the change is the player's pick (pickedTheme) */
  set: (p: Partial<Omit<Settings, 'choosePreset' | 'set'>>) => void;
}

// Switching between the two scenes keeps the same return point.
// A manual adjustment made in a scene follows the player out of it.
function leaveWinter(s: Settings, theme: ThemeChoice): Partial<Settings> {
  if (!s.beforeWinter || seasonalTheme(theme)) return {};
  return { ...s.beforeWinter, beforeWinter: null };
}

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      lang: deviceLang(),
      langNewsSeen: false,
      // Charcoal for a new player. Match device is beside
      // it in Settings. Every theme stored before Match device came is
      // still a choice, so a returning player keeps theirs with no migration.
      // In December a player who never picked one gets the Christmas look
      // (seasonTheme)
      ...CHARCOAL,
      themePicked: false,
      themeBefore: null,
      themeAutoYear: null,
      themeSeason: null,
      showGauge: false,
      scoreLine: true,
      ratingShown: 'hodoku',
      personalRating: true,
      personalOffered: false,
      showProgress: true,
      titleInBar: true,
      developerMode: false,
      showDevRating: false,
      beforeWinter: null,
      customAppearance: null,
      winterCustom: null,
      highlightPeers: true,
      highlightSameDigit: true,
      showConflicts: true,
      showTimer: true,
      celebrate: true,
      doorChristmas: true,
      autoOffMaterialize: true,
      materializeLayer: 'center',
      practiceFastForward: true,
      autoOffPromptDone: false,
      hideRating: false,
      showPoodle: false,
      frameHighlights: true,
      cornerStyle: 'grid',
      hideMarks: false,
      highlightBivalue: false,
      setTracker: false,
      // blue and orange: keys 6 and 2 in Colour mode
      setColors: [5, 1],
      // off: the board takes every touch, which plays better on a phone or a
      // tablet; the page scrolls from beside it (the owner's call, 2 November 2026)
      scrollOverBoard: false,
      fitAssist: true,
      confirmAssist: true,
      useUniqueness: true,
      // HoDoKu's techniques first: the default path belongs to the rating's
      // own system (the owner's rule, 19 December 2026)
      hintTechniques: 'hodoku',
      digitTints: false,
      tintStrength: 50,
      countPlays: false,
      countPlaysAsked: false,
      dontCount: false,
      autoSendDaily: false,
      choosePreset: (name, today = localDateKey()) => set(s => {
        const preset = availablePresets(s, lookAvailable(today)).find(([n]) => n === name)?.[1];
        if (!preset) return s;
        const { font, mark, appFont, buttonStyle } = s;
        const beforeWinter = seasonalTheme(preset.theme) ? s.beforeWinter ?? { font, mark, appFont, buttonStyle } : null;
        return { ...preset, beforeWinter, ...pickedTheme(s, preset.theme, today) };
      }),
      set: p => set(s => {
        if (!fields.some(key => p[key] !== undefined)) return p;
        const change = p.theme === undefined ? p : { ...leaveWinter(s, p.theme), ...p, ...pickedTheme(s, p.theme) };
        const updated = { ...s, ...change };
        if (updated.beforeWinter) {
          const before = { ...updated.beforeWinter };
          if (p.font) before.font = p.font;
          if (p.appFont) before.appFont = p.appFont;
          if (p.buttonStyle) before.buttonStyle = p.buttonStyle;
          if (p.mark && p.mark !== 'winter') before.mark = p.mark;
          return { ...change, beforeWinter: before, ...remember(updated) };
        }
        return { ...change, ...remember(updated) };
      })
    }),
    {
      name: 'sudokui-settings-v1',
      // (some are written in the middle of a move, or as the win screen is drawn)
      storage: createJSONStorage(() => quietWrites(localStorage)),
      // No old preference? Use the new identity. For an existing player
      // fill only missing keys with the familiar settings from 1.x.
      merge: (stored, current) => {
        if (!stored) return current;
        const prior = stored as Partial<Settings>;
        const merged: Settings = {
          ...current, theme: 'dark', font: 'classic', appFont: 'classic',
          buttonStyle: 'regular', fitAssist: false, ...prior,
          // Since 2.2.3 (28 December 2026) to look at sudokUI's score and go back
          // to HoDoKu's no longer turns the personal rating on (choosePuzzleRating).
          // Who had sudokUI's score on the board before had their rating with it,
          // and keeps it whichever they show. Told by personalOffered, which 2.2.2
          // never wrote and every write since does, and not by a new version (below)
          ...(prior.personalOffered === undefined && prior.ratingShown === 'sudokui' && prior.personalRating !== false ? { personalAlongside: true } : {})
        };
        // A returning player's existing mix is their first Custom slot.
        if (prior.customAppearance === undefined) {
          const theme = !merged.themePicked && merged.theme === 'christmas' ? merged.themeBefore ?? 'dark' : merged.theme;
          return { ...merged, ...remember({ ...merged, theme }) };
        }
        return merged;
      },
      // version 1 (2 November 2026): scrolling over the board went off by
      // default. Every player kept it on only because it was the default,
      // so it goes off once for all of them; anyone who had turned it off
      // keeps it off, and anyone may turn it on again in Settings.
      // Version 2 (12 November 2026): whether the player ever picked a
      // theme is kept (themePicked), so December's Christmas look goes on
      // by itself only for a player who never did. Before it was kept, a
      // theme other than the default (dark) can only have been picked, so
      // it counts as one; a stored dark cannot be told from the default,
      // and counts as none (that player can switch the look off, a pick).
      // A flag already there (written by this build, then by an older one)
      // stays as it is.
      // Version 3 (19 December 2026): "Corner marks keep their place"
      // (keepCorners) became the choice of three, "Corner marks"
      // (cornerStyle): on, Two rows, its own drawing now for every cell;
      // off or never stored, 3×3, the board as it was. A choice already
      // there stays as it is.
      // NO NEW VERSION without a thought for the tab still open on the old
      // one: every open window writes this save and takes the others' writes
      // (the listener at the end of this file), and persist writes what it
      // has migrated back, down as well as up. Two windows of two versions
      // would so write to each other without end. A step that can be told by
      // a key the old version never wrote belongs in merge, above
      version: 3,
      migrate: (stored, version) => {
        let state = (stored ?? {}) as Partial<Settings>;
        if (version < 1) state = { ...state, scrollOverBoard: false };
        if (version < 2 && state.themePicked === undefined) state = { ...state, themePicked: !!state.theme && state.theme !== 'dark' };
        if (version < 3) {
          const { keepCorners, ...rest } = state as Partial<Settings> & { keepCorners?: unknown };
          state = { ...rest, cornerStyle: rest.cornerStyle ?? (keepCorners === true ? 'twoRows' : 'grid') };
        }
        return state as Settings;
      }
    }
  )
);

/**
 * Preserve 2.2.1 visibility on first load. Once a player chooses to show
 * their progress with either score, changing the puzzle scale keeps it.
 * An explicit opt-out always wins, including when returning to sudokUI.
 */
export const showsYourRating = (s: Pick<Settings, 'ratingShown' | 'personalRating' | 'showProgress' | 'personalAlongside'>): boolean =>
  s.showProgress && s.personalRating && (s.ratingShown === 'sudokui' || s.personalAlongside === true);

/**
 * The board, Settings and You share this exact preference. To look at the
 * other score and back turns nothing on: the personal rating stays beside
 * HoDoKu's score once a puzzle has been finished with sudokUI's (ratingHistory.ts,
 * noteSolved), once the player has turned it on, or has said yes to it on the win screen.
 */
export function choosePuzzleRating(choice: Settings['ratingShown']) {
  const s = useSettings.getState();
  if (s.ratingShown !== choice) s.set({ ratingShown: choice });
}

/**
 * The season's rules applied to the stored theme on the player's local
 * date (seasonTheme): the app asks as it starts, before its first paint,
 * and again whenever its day changes with the page open (src/ui/App.tsx,
 * useToday), so a page left open across midnight into December or into
 * January follows. A page that does not hold the play writes its settings
 * too (they are not the play's saves); every page reaches the same answer.
 */
export function applySeason(today = localDateKey()) {
  const s = useSettings.getState();
  const change = seasonTheme(s, today);
  if (change) useSettings.setState({ ...leaveWinter(s, change.theme ?? s.theme), ...change });
  const current = useSettings.getState();
  if (!lookAvailable(today) && (current.mark === 'winter' || current.winterCustom)) {
    // A star selected by itself is seasonal too.
    useSettings.setState({ mark: current.mark === 'winter' ? 'adaptive' : current.mark, winterCustom: null });
  }
}

// A setting changed in another tab, or in the installed app's window, is
// taken here too, so a switch such as leaving the device out of the counts
// holds in every open window at once, and this window's next write of its
// settings does not put the old value back
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'sudokui-settings-v1') void useSettings.persist.rehydrate();
  });
}
