// Game dialogs: new game, import/export,
// generation progress and victory — plus useNewGame, the hook that ties the
// puzzle pools, the generation worker and the game store together.
import { useAppStatus } from '../state/appStatus';
import { controlArt } from './controlArt';
import React, { useState, useEffect, useLayoutEffect, useRef, useMemo } from 'react';
import {
  useGame,
  ratingHiddenNow,
  whichToKeep,
  whereLeft,
  nameAmong,
  workIn,
  takeLoadTurn,
  whileChosen,
  chosenSettled,
  openUnderNotice,
  solvePath,
  encodePosition,
  dailyResultOf,
  keptResultOf,
  countedOf,
  countedWhen,
  contractGrid,
  hasManualMarks,
  markSlip,
  stepMatchesSolution,
  useRatingHidden,
  type ContractAsker,
  type GameInfo,
  type Keep,
  type KeepAsk,
  type SetAside
} from '../state/gameStore';
import { findAllSteps, SCAN_TECHS } from '../engine/humanSolver';
import { Step } from '../engine/steps';
import { Level, LevelPick, LEVELS, PICKS, pickLevel, BEGINNER_MAX_SCORE, NIGHTMARE_MIN_SCORE, Tech, TECHS, ALL_TECHS, hintOrder } from '../engine/ratings';
import { stepsOrder } from '../engine/hintOrders';
import { hodokuTechs } from '../engine/published';
import { requestPuzzle, takePoolEntry, levelKey, techKey, poolSize, filePoolEntries, dropPooled, practisable, GenerationHandle } from '../state/pools';
import type { PoolEntry } from '../engine/worker';
import { useStats, gameSummary, dailyStreak, timedOf } from '../state/stats';
import { untimedWhy } from '../state/timing';
import { practiceSeeds } from '../content/practicePuzzles';
import { seedPuzzles, SEEDED_LEVELS } from '../content/seeds';
import { cruxIndex } from '../engine/generator';
import { useT, translator, msg, rich, Translator, langRoot } from '../content/i18n';
import { points } from '../content/points';
import { shareUrl, techsWorthNaming, clockOf } from '../content/share';
import { SOURCE_NAMES, refusalText, unreadText, readRefusalText } from '../content/importWords';
import { previewOf } from '../content/importRead';
import { readImportText, useImportRating, countRatingCheck } from './importRating';
import { PreviewBoard } from './ImportPreview';
import { openAppLink, lockedLine, linkLock, doorLocked } from './links';
import { useToday } from './useToday';
import { asksAfter, showTestersNote, testerSigns, TestersNote } from './testersNote';
import { dailyNumber, dailyClosed, PUBLIC_FROM } from '../content/dailies';
import { dailyLine, doorLine, fieldLine } from '../content/dailyLine';
import { resultShare } from '../content/resultShare';
import { adventNo } from '../content/advent';
import { useDailyStats, keepsHelp, SubmitOutcome } from '../state/dailyStats';
import { play } from '../state/play';
import { sendText, copyText, canShareText, readClipboard, sendFile, saveFile, secondHalf } from './send';
import { ShareImage, Said, readChoice, keepFooter, canSharePicture } from './ShareImage';
import { svgToPng } from './boardPng';
import { dialSvg, gaugeSvg, gaugeFileName, GAUGE_SCALE, SITE } from './gaugeImage';
import type { PictureCell } from '../content/boardImage';
import { walkFrames } from '../engine/hintFrames';
import type { Sent, Press } from './send';
import { useTelemetry } from '../state/telemetry';
import type { ChosenHow, ShareKind } from '../state/telemetry';
import { OUR_RATING_URL, PRIVACY_URL } from '../content/staticRoutes';
import { WHY } from '../content/why';
import { useLearnLocale } from './useLearnLocale';
import type { LearnLocale } from '../content/learnLocale';
import { BAND_LEADS, BAND_NOTES, rangeOf, TABLE_ORDER } from '../content/rating';
import { calendarOffer, doorOpen } from '../content/season';
import { DailyDrawing, AdventMotif, AdventDoor } from './TodayArt';
import { BRAND } from './brand';
import { LogoPuzzles } from './LogoPuzzles';
import { numberedLogoPuzzle } from '../content/logoPuzzles';
import { takeLogoPuzzle } from '../state/logoPuzzles';
import { AimSection } from './AimForRating';
import { StretchRating } from './AimEffort';
import { useNewSearch, type BeginSearch } from './AimFind';
import { useSettings } from '../state/settings';
import { useShownRating, useShowsOwnRating } from '../state/playerRating';
import { useOwnRating } from '../state/ownRating';
import { solvesOf, useProgress, useStopped } from '../state/history';
import { freshCredit, unmetLast, useOffersRating, useRatingHistory, useShowsYourRating, useYourRating } from '../state/ratingHistory';
import { TOLD_FROM } from '../personalRating/number';
import { openYou } from '../state/you';
import { ownRatingText } from './ownRatingText';
import { TitleIcon, titleNames } from './titles';
import { RatingOffer, YourRatingHere } from './YourRating';
import { Givens, OwnRatingCard, OtherRatings } from './OwnRating';
import { headingHyphens, heldDots, nameIfBroken, softHyphens } from '../content/softHyphens';
import { headingWords } from './headingWords';
import { Fireworks } from './Fireworks';
import { useMedia } from './useMedia';
import type { Lang } from '../state/settings';

/** what is being generated: a puzzle of a level or a narrower pick, or a technique's practice puzzle */
type GenRequest = { kind: 'level'; level: LevelPick } | { kind: 'tech'; tech: Tech };

interface GenState {
  label: GenRequest;
  attempts: number;
  cancel: () => void;
  /** the level asked for is not to be told (Surprise me): the dialog names none */
  secret: boolean;
}

/** the pool a request is served from: the same for every player, whether they use uniqueness or not */
const poolKeyOf = (req: GenRequest) => (req.kind === 'level' ? levelKey(req.level) : techKey(req.tech));

/** keep the pool of a band or technique stocked, in the background and rated in full */
function topUp(req: GenRequest) {
  if (poolSize(poolKeyOf(req)) >= 2) return;
  requestPuzzle(req).promise.then((entry) => entry && filePoolEntries([entry]));
}

/**
 * Stock the seeded bands' pools from seed isomorphs while the app is idle,
 * so even the first Nightmare starts at once. Called once after start-up.
 */
export async function warmSeededPools() {
  for (const level of SEEDED_LEVELS) {
    const req = { kind: 'level' as const, level };
    if (poolSize(poolKeyOf(req)) > 0) continue;
    const seeds = unmetLast(await seedPuzzles(level));
    requestPuzzle({ ...req, seeds }).promise.then((entry) => entry && filePoolEntries([entry]));
  }
}

type FoundPuzzle = Pick<PoolEntry, 'puzzle' | 'score' | 'level' | 'generation'>;

/**
 * A practice puzzle is on the board: another practice takes its place, as
 * Next puzzle always did, and the one slot is left alone. Practices come
 * one after another, and a kept game is not to be pushed out by one.
 */
const practising = () => {
  const { info, custom } = useGame.getState();
  return !custom && !!info?.practiceTech;
};

/**
 * An S puzzle or a rating search result starts like any ordinary game: a
 * game under way goes aside first, and where one of two has to go the
 * player is asked which (whichToKeep), before anything opens. The puzzle
 * the board holds already, or one kept aside, goes on where it was left,
 * never as a second copy, as the daily does; one the board has solved
 * before starts again in its place, as Restart starts it. `found` may be a
 * draw still to be made (Random S), so an answer of Cancel deals none.
 * `chosen` runs once it is settled that a game opens (the menu closes).
 * `how` is how its puzzle was chosen, for the counts (gameStore.ts,
 * GameInfo.chosen); a game that goes on where it was left keeps its own.
 * False when none did.
 */
export async function startFound(found: FoundPuzzle | (() => FoundPuzzle), chosen?: () => void, how: ChosenHow = 'other'): Promise<boolean> {
  // (a search's hit that comes while the player is asked about another game: that one is the newer wish)
  if (!play.acts() || useGame.getState().keepAsk) return false;
  takeLoadTurn();
  const same = (entry: FoundPuzzle, info: GameInfo) =>
    info.puzzle === entry.puzzle && !info.practiceTech && !info.fromPosition && !info.dailyKey && !info.adventDoor;
  const kept = (entry: FoundPuzzle) => (info: GameInfo, won: boolean) => same(entry, info) && !won;
  const onBoard = (entry: FoundPuzzle) => {
    const { custom, info } = useGame.getState();
    return !custom && !!info && same(entry, info);
  };
  const fixed = typeof found === 'function' ? null : found;
  const question = fixed && onBoard(fixed) ? undefined : whichToKeep(fixed ? kept(fixed) : undefined);
  const keep = question ? await question : undefined;
  if (keep === null || !play.acts()) return false;
  chosen?.();
  const entry = typeof found === 'function' ? found() : found;
  const g = useGame.getState();
  const go = () => g.startGame(entry.puzzle, entry.score, entry.level, null, undefined, entry.generation, how);
  if (onBoard(entry)) {
    if (g.solved) go();
  } else if (g.resumeSetAside(kept(entry), keep)) useGame.setState({ notice: whereLeft() });
  else g.openOver(() => (go(), true), keep);
  return true;
}

/**
 * A Learn page's worked example, started as practice of its technique: over
 * a practice it takes its place; over any other game it opens as every game
 * chosen in the app does (startFound).
 */
export async function startExample(puzzle: string, rating: { score: number; level: Level }, tech: Tech, chosen?: () => void): Promise<boolean> {
  const swap = practising();
  const question = swap ? undefined : whichToKeep();
  const keep = question ? await question : undefined;
  if (keep === null || !play.acts()) return false;
  chosen?.();
  const g = useGame.getState();
  const go = () => g.startGame(puzzle, rating.score, rating.level, tech);
  if (swap) go();
  else g.openOver(() => (go(), true), keep);
  return true;
}

/** how a game of New's is started (useNewGame, start) */
interface StartHow {
  link?: boolean;
  secret?: boolean;
  auto?: boolean;
  /** the player chose no level: the app did (an entry given up with no game behind it) */
  unasked?: boolean;
  chosen?: () => void;
}

/** how the puzzle of a game of New's was chosen, for the counts (gameStore.ts, GameInfo.chosen); practice has no word, as its kind says it */
function chosenHow(req: GenRequest, { secret, auto, unasked }: StartHow): ChosenHow | undefined {
  if (req.kind === 'tech') return undefined;
  if (auto || unasked) return 'other';
  if (secret) return 'surprise';
  return req.level === 'Beginner' ? 'beginner' : req.level === 'Nightmare' ? 'nightmare' : 'level';
}

export function useNewGame() {
  const startGame = useGame((s) => s.startGame);
  const [genState, setGenState] = useState<GenState | null>(null);

  /**
   * Starts a game of a level or a technique's practice. The game under way
   * goes aside first, at the moment the new one lands (openOver), unless
   * one practice follows another, which takes its place (practising). When
   * the board and the slot each hold a game with real work in it, the
   * player is asked which to keep (whichToKeep), first of all: before a
   * puzzle leaves its pool or one is made, so Cancel changes nothing, and
   * nobody waits for a puzzle only to be asked. `chosen` runs once that is
   * settled (the dialog the press was in closes). With `link` (a Learn
   * page's Practice link, opened from outside) nothing is asked, as for any
   * link (src/ui/links.ts). With `secret` (Surprise me) the game keeps
   * its difficulty hidden by a mark of its own (gameStore.ts,
   * GameInfo.secret), and nothing said on the way names the level. With
   * `auto` the app opens it by itself, for a board with nothing on it: any
   * game the player asks for meanwhile comes first (whileChosen), and the
   * puzzle made is filed for the next time. It is made without a word:
   * no dialog over what the player is reading or typing, and no line when
   * none could be made (the start-up then takes one that is ready).
   */
  const start = (req: GenRequest, how: StartHow = {}): Promise<boolean> => (how.auto ? begin(req, how) : whileChosen(begin(req, how)));

  const begin = async (req: GenRequest, how: StartHow): Promise<boolean> => {
    const { link = false, secret = false, auto = false, chosen } = how;
    if (!play.acts()) return false;
    const key = poolKeyOf(req);
    // named in the player's language where it is shown (GeneratingDialog)
    const label: GenRequest = req;
    const swap = req.kind === 'tech' && !link && practising();
    const ask = () => (link || auto || swap ? undefined : whichToKeep());
    const question = ask();
    const answer = question ? await question : undefined;
    if (answer === null || !play.acts()) return false;
    chosen?.();
    // the newest wish: the day's list still on its way for a daily asked for before opens nothing over this one
    if (!auto) takeLoadTurn();
    const open = ({ puzzle, score, level, generation }: PoolEntry, keep: Keep | undefined) => {
      const go = () => {
        startGame(puzzle, score, level, req.kind === 'tech' ? req.tech : null, undefined, generation, chosenHow(req, how));
        if (secret) useGame.getState().keepSecret();
      };
      if (swap) go();
      else if (auto) openUnderNotice(go);
      else useGame.getState().openOver(() => (go(), true), keep);
    };
    // a pooled puzzle filed before the practice ceiling existed may be above it
    const pooled = takePoolEntry(key, (e) => req.kind !== 'tech' || practisable(e, req.tech));
    if (pooled) {
      open(pooled, answer);
      topUp(req);
      return true;
    }
    // the player is waiting. The hardest bands and the rarest techniques
    // come from puzzles saved at build time, each served through a random
    // isomorphism, so they start at once and never repeat; the rest is
    // generated, with the rating capped at what was asked for. A game that
    // starts meanwhile (the daily tapped in the welcome while the first
    // visit's own game is still being made, a link) wins: what arrives
    // after it is dropped, never put over it. So is what arrives once the
    // play has gone to another page (the player switched tabs meanwhile):
    // a view opens nothing, as it writes nothing (src/state/play.ts). And
    // so is what arrives while the player is asked which game to keep for
    // another one they chose since
    const { info: asked, customBackup, setAside } = useGame.getState();
    let cancelled = false;
    const make = async () => {
      // Cancel works from the moment the dialog shows, also while the
      // saved puzzles are still being fetched
      let cancel = () => {};
      const stopped = new Promise<null>((done) => {
        cancel = () => {
          cancelled = true;
          done(null);
        };
      });
      let handle: GenerationHandle | undefined;
      const dialog = { label, attempts: 0, secret, cancel: () => (cancel(), handle?.cancel()) };
      // the dialog only once the wait is noticeable: a seed answers in milliseconds
      const show = auto ? undefined : setTimeout(() => setGenState(dialog), 250);
      try {
        const seeds = await Promise.race([req.kind === 'level' ? seedPuzzles(req.level) : practiceSeeds(req.tech), stopped]);
        if (cancelled) return null;
        const made = requestPuzzle(
          { ...req, seeds: seeds ? (req.kind === 'level' ? unmetLast(seeds) : seeds) : undefined },
          { urgent: true, onProgress: auto ? undefined : (attempts) => setGenState((g) => (g ? { ...g, attempts } : g)) }
        );
        handle = made.handle;
        return await made.promise;
      } finally {
        clearTimeout(show);
      }
    };
    const entry = await make();
    if (auto) await chosenSettled();
    else setGenState(null);
    // Two puzzles being typed in both have null info: swapped, the slot
    // holds different cells, and the one begun anew has a backup of its own
    // (as in links.ts, fromInside).
    const now = useGame.getState();
    if (now.info !== asked || now.customBackup?.cells !== customBackup?.cells || now.setAside?.cells !== setAside?.cells || !play.acts() || now.keepAsk || (auto && now.custom)) {
      if (auto && entry) filePoolEntries([entry]);
      return false;
    }
    if (entry) {
      // the board played on while the puzzle was made may hold real work
      // by now: then it is asked here, and Cancel files the puzzle for the
      // next time
      const late = answer ? undefined : ask();
      const keep = late ? await late : answer;
      if (keep === null || !play.acts()) {
        filePoolEntries([entry]);
        return false;
      }
      open(entry, keep);
      topUp(req);
      return true;
    }
    // nothing found (the attempts ran out, or the worker died): say so,
    // unless the player cancelled
    if (!cancelled && !auto) {
      const t = translator();
      useGame.setState({
        notice:
          req.kind === 'tech'
            ? t('No {name} practice could be found this time. Please try again', { name: t.tech(req.tech) })
            : secret
              ? t('No puzzle could be found this time. Please try again')
              : t('No {level} puzzle could be found this time. Please try again', { level: t.level(req.level) })
      });
    }
    return false;
  };

  const cancel = () => genState?.cancel();
  return { start, genState, cancel };
}

// The Learn section's words for a band, in the chosen language
// (useLearnLocale.ts) or, until that arrives, in English from the content
// modules: the guide itself stays in its own chunk.

/** For a narrower pick, explain the level the player will see on the board. */
const levelDescription = (loc: LearnLocale | undefined, level: LevelPick, t: Translator) => {
  const note = (loc?.bandNotes ?? BAND_NOTES)[level];
  const parent = pickLevel(level);
  if (parent !== level) return t('Shown as {level} · {note}', { level: t.level(parent), note });
  return t('{lead}: {note}', { lead: (loc?.bandLeads ?? BAND_LEADS)[level], note });
};

/** the scores a row of the menu covers; a pick's row is drawn under its level, so it says its own range alone: "up to 400" */
const rowRange = (pick: LevelPick, t: Translator) => {
  const upTo = (n: number) => t('up to {n}', { n });
  const above = (n: number) => t('above {n}', { n });
  if (pick === 'Beginner') return upTo(BEGINNER_MAX_SCORE);
  if (pick === 'Nightmare') return above(NIGHTMARE_MIN_SCORE);
  return rangeOf(pick, t.level, upTo, above, t('no limit||the scores of Extreme'));
};

/**
 * The way into the Import dialog, said by whoever opens it (App.tsx,
 * openImport), where it is more than opening it: `paste`, New game's Paste
 * tile, whose press reads the clipboard into the dialog's box as the
 * dialog's own Paste does. A photo, a file and the camera never cross:
 * the doors are one component (OwnDoors), which reads them where it
 * stands, in the menu and in the dialog alike. The menu row's Import says
 * none.
 */
export type ImportWay = 'paste';

// The icons of "Your own puzzle", drawn in the text's colour, in the
// family of the edit row's (buttonHelp.tsx, SwapIcon): a cell with a
// digit and the cursor after it, a clipboard holding a row of digits, a
// picture, a camera.
const ownIcon = (children: React.ReactNode) => (
  <svg className="own-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </g>
  </svg>
);
const TypeIcon = () =>
  ownIcon(
    <>
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M8.6 10l2.4-1.8v7.6M8.6 15.8h4.8M16 8v8" />
    </>
  );
const PasteIcon = () =>
  ownIcon(
    <>
      <path d="M9 5H7.5A2.5 2.5 0 0 0 5 7.5v11A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5v-11A2.5 2.5 0 0 0 16.5 5H15" />
      <rect x="9" y="3" width="6" height="4" rx="1.5" />
      <g fill="currentColor" stroke="none">
        <circle cx="8.8" cy="12" r="1.2" />
        <circle cx="12" cy="12" r="1.2" />
        <circle cx="15.2" cy="12" r="1.2" />
        <circle cx="8.8" cy="16.3" r="1.2" />
        <circle cx="12" cy="16.3" r="1.2" />
      </g>
    </>
  );
const PhotoIcon = () =>
  ownIcon(
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="3.5" />
      <path d="M3.6 16.2l4.6-4.4 3.6 3.4 2.5-2.3 6.1 5.4" />
      <circle cx="15.8" cy="9" r="1.4" fill="currentColor" stroke="none" />
    </>
  );
const CameraIcon = () =>
  ownIcon(
    <>
      <path d="M4.5 7.5h2.6l1.5-2.5h6.8l1.5 2.5h2.6a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2z" />
      <circle cx="12" cy="13.3" r="3.6" />
    </>
  );

/**
 * The New game menu (the owner, December 2026: "The New menu is not so
 * pretty now. Just a random list. Can this get a natural facelift that is
 * easier to read?"), in parts under small headings, read from top to
 * bottom:
 *
 * - Today: the game kept aside, when there is one, then the daily and a second
 *   card. The S collection sits beside the daily except in November and
 *   December, when Advent takes its place and the collection moves below
 *   the levels (src/content/season.ts, calendarOffer).
 * - Pick a level: HoDoKu's five levels in one list, Beginner and
 *   Nightmare, sudokUI's own ranges, under the levels they lie in, every
 *   row tagged with whose it is; Surprise me in the heading's row, whose
 *   game keeps its level secret (gameStore.ts, GameInfo.secret); and under
 *   the list two quiet lines, on the nested rows and on that button.
 * - Aim for a rating: the chosen puzzle rating, with a level filter on
 *   HoDoKu's scale. A personal challenge near the top uses sudokUI.
 * - Your own puzzle: typed in, pasted (the Import dialog, whose box takes
 *   the clipboard's text on that press), or read from a photo, a file or
 *   the camera where the tile stands (OwnDoors, the doors the Import
 *   dialog has too); a tile is its icon and its name.
 *
 * The boxes say little (the owner, on the first screenshots: "you dont
 * need all the text in the boxes either"): what each leaves unsaid is
 * told where the player meets it next, and the whole is drawn by one
 * hand (docs/new-game.md, "One hand").
 */
export function NewGameDialog({
  onClose,
  onStart,
  onSurprise,
  onCustom,
  onDaily,
  today,
  onAdvent,
  onKept,
  onImport,
  onFound,
  secret
}: {
  onClose: () => void;
  onStart: (level: LevelPick) => void;
  /** Surprise me: a game of this pick, its level kept secret */
  onSurprise: (level: LevelPick) => void;
  onCustom: () => void;
  onDaily: () => void;
  /** the player's local day (useToday): what the calendar offers on it, and which drawings the two buttons wear */
  today: string;
  onAdvent: () => void;
  /** a game under way kept aside (src/ui/links.ts): offered back here too, so it is reachable when its note is put away */
  onKept?: () => void;
  /** the Import dialog, by a way in */
  onImport: (via: ImportWay) => void;
  /** an S puzzle, or the draw of one, or a rating search's result (startFound), and which of them it is, for the counts: whether a game opened */
  onFound: (found: FoundPuzzle | (() => FoundPuzzle), how: ChosenHow) => Promise<boolean>;
  /** the game on the board keeps its level secret by Surprise me's mark, and the player's own setting does not hide it: the menu says how to see it */
  secret?: boolean;
}) {
  const t = useT();
  const loc = useLearnLocale();
  const offer = calendarOffer(today);
  const id = React.useId();
  const beginSearch = useNewSearch();
  // HoDoKu removes a hit from the pool when it is found. The sudokUI
  // search leaves it there until the player has agreed to start it.
  const playHoDoKu = (entry: PoolEntry) => void onFound(entry, 'aim').then((opened) => opened || filePoolEntries([entry]));
  const playEffort = (entry: PoolEntry, challenge?: string) => void onFound(entry, challenge ? 'challenge' : 'aim').then((opened) => {
    if (!opened) return;
    dropPooled(entry.puzzle);
    // A low HoDoKu total can still mean a demanding sudokUI challenge.
    // Confirm the matching score without changing the board preference,
    // and where HoDoKu's level looks too easy for one, say why.
    const g = useGame.getState();
    if (challenge && !ownNumber && !ratingHiddenNow() && !g.notice && g.info?.puzzle === entry.puzzle) {
      const looksEasy = entry.level === 'Easy' || entry.level === 'Medium';
      useGame.setState({
        notice: heldDots(
          t(
            looksEasy
              ? 'Challenge · sudokUI {rating}. HoDoKu counts differently, so its level can look easy.'
              : 'Challenge · sudokUI {rating}',
            { rating: challenge }
          )
        )
      });
    }
  });

  const adventTitle = t('Advent calendar');
  // Prefer the compound boundary over a final two-letter fragment.
  const adventHeading = adventTitle === 'Adventskalender' ? 'Advents\u00adkalender' : headingHyphens(adventTitle);
  const adventLine = offer !== 'open'
    ? t('Its doors open on 1 December')
    : today.slice(5) > '12-24'
      ? t('All 24 doors are open until 31 December')
      : t('A door a day until Christmas Eve');
  const logos = (
    <LogoPuzzles
      card={!offer}
      onPlay={(level, number) => {
        if (!play.acts()) return;
        // a draw passes over the boards the player has already: on the
        // board, kept aside, or behind a puzzle being typed in
        const { info, customBackup, setAside } = useGame.getState();
        const held = [info, customBackup?.info, setAside?.info, setAside?.customBackup?.info].map((i) => i?.puzzle);
        void onFound(number ? numberedLogoPuzzle(level, number) : () => takeLogoPuzzle(level, ...held), 'logo');
      }}
    />
  );

  // Keep the level choices and their origins. A HoDoKu cutoff beside
  // each name looks like a promise about the score in the playing header.
  const ownNumber = useShowsOwnRating();
  const row = (level: LevelPick, nested = false) => (
    <button className={`level-row${nested ? ' nested' : ''}`} data-level={level} onClick={() => onStart(level)}>
      <span className="level-dot" aria-hidden="true" />
      <span className="level-name">
        <strong>{t.level(level)}</strong>
        {/* whose the level is: one of HoDoKu's five, or a range of sudokUI's
            own inside the level above it. One shape, told apart by the word;
            a screen reader is told what the word means there */}
        <span className="level-tag" data-by={nested ? 'sudokUI' : 'HoDoKu'}>
          <span aria-hidden="true">{nested ? BRAND.join('') : 'HoDoKu'}</span>
          <span className="tag-said">{nested ? t('sudokUI’s own range') : t('HoDoKu’s level')}</span>
        </span>
      </span>
      {!ownNumber && <span className="level-range">{rowRange(level, t)}</span>}
      <span className="level-line">{ownNumber && level === 'Extreme' ? t('Forcing chains, forcing nets or a long solution') : heldDots(levelDescription(loc, level, t))}</span>
    </button>
  );
  // what Surprise me does, in one short line; how to see the level after
  // all is told where the secret is met: the menu the hidden level in the
  // top bar opens says it first of all (`secret`), and so do Settings and
  // the help
  const surpriseLine = t('{surprise}: any level, kept secret', { surprise: t('Surprise me') });

  return (
    <Modal title={t('New game')} onClose={onClose} icon="▦" className="new-dialog">
      {secret && (
        <p className="new-note new-secret">
          {softHyphens(
            t('This game’s level is secret. Switch off "{setting}" in {settings} to see it', {
              setting: t('Hide difficulty while playing'),
              settings: t('Settings')
            })
          )}
        </p>
      )}
      <section className="new-section" aria-labelledby={`${id}today`}>
        <h4 className="new-heading" id={`${id}today`}>
          {t('Today||the heading over the daily puzzle and the advent calendar')}
        </h4>
        {onKept && (
          <button className="new-kept" onClick={onKept}>
            <strong>{t('Back to your game in progress')}</strong>
            <span>{t('Kept as you left it when another game opened over it')}</span>
          </button>
        )}
        <div className="today-cards">
          <button className="today-card daily" onClick={onDaily}>
            <DailyDrawing date={today} locale={t.locale} />
            <span className="today-text">
              <strong>{t('Daily puzzle')}</strong>
              <span>{t('The same board for everyone today')}</span>
            </span>
          </button>
          {offer ? (
            <button className="today-card advent" onClick={onAdvent} aria-label={`${adventTitle} ${adventLine}`}>
              <AdventMotif date={today} />
              <AdventDoor date={today} locale={t.locale} />
              <span className="today-text">
                <strong>{adventHeading}</strong>
                <span>{adventLine}</span>
              </span>
            </button>
          ) : logos}
        </div>
        <StretchRating begin={beginSearch} onPlay={playEffort} />
      </section>

      <section className="new-section" aria-labelledby={`${id}level`}>
        <div className="new-heading-row">
          <h4 className="new-heading" id={`${id}level`}>
            {t('Pick a level')}
          </h4>
          {/* (the button is a finger high; the pill drawn in it, its face, is as high as the heading's row) */}
          <button className="surprise-btn" aria-describedby={`${id}surprise`} onClick={() => onSurprise(PICKS[Math.floor(Math.random() * PICKS.length)])}>
            <span className="surprise-face">
              <span className="surprise-die" aria-hidden="true">
                🎲
              </span>
              {t('Surprise me')}
            </span>
          </button>
        </div>
        <p className="new-note level-scale">
          {softHyphens(ownNumber ? t('HoDoKu sets the level. The sudokUI score varies by puzzle.') : t('All ranges use HoDoKu points.'))}
        </p>
        <ul className="level-rows">
          {LEVELS.map((level) => {
            const own = TABLE_ORDER.filter((p) => p !== level && pickLevel(p) === level);
            return (
              <li key={level} className={own.length > 0 ? 'has-own' : undefined}>
                {row(level)}
                {own.length > 0 && (
                  <ul>
                    {own.map((p) => (
                      <li key={p}>{row(p, true)}</li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        {/* the part's foot, two quiet lines: whose the two nested rows are,
            and what the button in the heading does (the line is also what a
            screen reader is told of that button) */}
        <div className="new-foot">
          <p className="new-note">
            {t('{beginner} and {nightmare} are sudokUI’s own ranges inside HoDoKu’s {easy} and {extreme}', {
              beginner: t.level('Beginner'),
              nightmare: t.level('Nightmare'),
              easy: t.level('Easy'),
              extreme: t.level('Extreme')
            })}
          </p>
          <p className="new-note" id={`${id}surprise`}>
            {surpriseLine}
          </p>
        </div>
      </section>

      {offer && logos}

      <AimSection begin={beginSearch} onPlay={ownNumber ? playEffort : playHoDoKu} />

      <section className="new-section" aria-labelledby={`${id}own`}>
        <h4 className="new-heading" id={`${id}own`}>
          {t('Your own puzzle')}
        </h4>
        <OwnDoors onType={onCustom} onPaste={() => onImport('paste')} onDone={onClose} begin={beginSearch} />
        <p className="new-note">
          {t('sudokUI checks that your puzzle has exactly one solution and rates it before you play. A photo must show a printed puzzle')}
        </p>
      </section>
    </Modal>
  );
}

/** Enter or Space on a focused row does what a click does */
const onActivate = (action: () => void) => (e: React.KeyboardEvent) => {
  if (e.target !== e.currentTarget) return; // a nested button handles its own keys
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    action();
  }
};

/** a run of consecutive Easy-level steps, collapsed to one row */
type PathRow = { kind: 'single'; index: number; step: Step } | { kind: 'group'; index: number; steps: Step[] };

/**
 * The solution path: every solver step from the puzzle's start, with runs of
 * singles collapsed and the crux marked: the single most expensive step (generator.ts,
 * cruxIndex; none on a path of singles alone). Clicking
 * a row sets the board to the position just before that step (and flags the
 * game as assisted — opening this dialog already does, but not on a solved
 * board, whose solve is recorded as it was played, so its note says nothing
 * of help there).
 */
export function SolutionPathDialog({ onClose }: { onClose: () => void }) {
  const info = useGame((s) => s.info);
  // a board whose solve is recorded (won, or undone since) is studied:
  // its solve stays as it was played
  const studying = useGame((s) => s.won || s.solved);
  const jumpToStep = useGame((s) => s.jumpToStep);
  const viewSolution = useGame((s) => s.viewSolution);
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const t = useT();
  // the path follows the player's choices, as hints do: HoDoKu's techniques
  // first or all of sudokUI's, with uniqueness or without (stepsOrder; the
  // same order as jumpToStep, so a row lands on the position it lists)
  const useUniqueness = useSettings((s) => s.useUniqueness);
  const hintTechniques = useSettings((s) => s.hintTechniques);
  const practice = !!info?.practiceTech;

  useEffect(() => {
    if (!info) return;
    // seeing the path (even its shape) is assistance, and during play it
    // hands over the solution: the time no longer counts (timing.ts). The
    // control panel warned before opening it (Controls.tsx)
    viewSolution();
    // defer the (possibly slow) rating so the dialog paints first
    const timer = setTimeout(() => setSteps(solvePath(info.puzzle, stepsOrder(hintTechniques, useUniqueness, practice))), 30);
    return () => clearTimeout(timer);
  }, [info?.puzzle, useUniqueness, hintTechniques, practice]);

  if (!info) return null;

  const rows: PathRow[] = [];
  if (steps) {
    const isSingle = (s: Step) => TECHS[s.tech].category === 'Singles';
    for (let i = 0; i < steps.length; i++) {
      if (isSingle(steps[i])) {
        const run: Step[] = [];
        const start = i;
        while (i < steps.length && isSingle(steps[i])) run.push(steps[i++]);
        i--;
        if (run.length >= 3 && !expanded.has(start)) {
          rows.push({ kind: 'group', index: start, steps: run });
          continue;
        }
        run.forEach((s, k) => rows.push({ kind: 'single', index: start + k, step: s }));
      } else {
        rows.push({ kind: 'single', index: i, step: steps[i] });
      }
    }
  }
  // the crux: the step whose technique scores highest, as the note says;
  // none where the path needed nothing but singles
  const crux = steps ? cruxIndex(steps) : -1;

  const jump = (k: number) => {
    jumpToStep(k);
    onClose();
  };

  return (
    <Modal title={t('Solution path')} onClose={onClose}>
      <p className="dialog-note">
        {practice || hintTechniques === 'all' ? t('This path uses sudokUI’s search order.') : t('HoDoKu’s techniques come first.')}
        {' '}{t('Select a step to see the board just before it. The most expensive step is highlighted.')}
        {' '}{t('These step values describe the techniques. They do not add up to the sudokUI rating. HoDoKu scores its own solution.')}
        {!studying && <> {t('This solve is now untimed. Its time is kept out of records and challenges.')}</>}
      </p>
      {!steps ? (
        <div className="spinner" />
      ) : (
        <div className="path-list">
          {rows.map((row) =>
            row.kind === 'group' ? (
              // the whole group row expands; the step-range button jumps
              <div
                key={row.index}
                className="path-row path-group"
                role="button"
                tabIndex={0}
                title={t('Expand these steps')}
                onClick={() => setExpanded(new Set([...expanded, row.index]))}
                onKeyDown={onActivate(() => setExpanded(new Set([...expanded, row.index])))}
              >
                <button
                  className="path-jump"
                  onClick={(e) => {
                    e.stopPropagation();
                    jump(row.index);
                  }}
                >
                  {row.index + 1}–{row.index + row.steps.length}
                </button>
                <span className="path-label">{t('{n} singles ▸', { n: row.steps.length })}</span>
                <span className="path-score">
                  +{points(row.steps.reduce((a, s) => a + TECHS[s.tech].score, 0))}
                </span>
              </div>
            ) : (
              // the whole step row jumps to the position before the step
              <div
                key={row.index}
                className={`path-row ${row.index === crux ? 'path-crux' : ''}`}
                role="button"
                tabIndex={0}
                title={row.step.description}
                onClick={() => jump(row.index)}
                onKeyDown={onActivate(() => jump(row.index))}
              >
                <span className="path-jump">{row.index + 1}</span>
                <span className="path-label">
                  {t.tech(row.step.tech)}
                  {row.index === crux && <span className="crux-badge">{t('crux')}</span>}
                </span>
                <span className="path-score">+{points(TECHS[row.step.tech].score)}</span>
              </div>
            )
          )}
        </div>
      )}
    </Modal>
  );
}

/**
 * Scan: every technique that fires in the CURRENT position, easiest first —
 * not just the one the solve path would take. For players who are
 * better at spotting, say, uniqueness patterns than wings: pick the step you
 * want and it is shown as a full hint on the board.
 */
/**
 * The two possible meanings of manual pencil marks — the one question the
 * engine cannot answer itself. Shared by the Hint flow (as a dialog) and
 * Scan (inline); the answer holds for the rest of the game.
 */
/**
 * The two answers, each in the words of what asked, since each says what
 * that will then do: hints (and Scan, and the ring) reason from the marks or
 * from every possibility; Check reads the corner marks as lists too, or
 * only the centre marks (gameStore.ts, check); auto candidates keep the
 * eliminations of corner lists too, or of the centre marks alone
 * (candidateList); Position as text writes the marks as each cell's list,
 * or every candidate still open (textGrid.ts candidateLists).
 */
export function ContractChoices({ onAnswer, asked = 'hint' }: { onAnswer: (c: 'exhaustive' | 'open') => void; asked?: ContractAsker }) {
  const t = useT();
  return (
    <div className="level-list">
      <button className="level-btn" onClick={() => onAnswer('exhaustive')}>
        <strong>{t('They are my remaining candidates')}</strong>
        <span>
          {asked === 'check'
            ? t('You filled candidates and have been eliminating: a missing digit in a marked cell means you ruled it out. Check reads the corner and centre marks of a cell together as its list, and flags a list that has lost the true digit.')
            : asked === 'auto'
              ? t('You filled candidates and have been eliminating: a missing digit in a marked cell means you ruled it out. Auto candidates keep those eliminations: a cell’s centre marks, or its corner marks when it has no centre marks.')
              : asked === 'text'
                ? t('You filled candidates and have been eliminating: a missing digit in a marked cell means you ruled it out. The text lists a marked cell’s corner and centre marks together as its candidates, and every candidate still open in a cell you have not marked.')
                : t('You filled candidates and have been eliminating: a missing digit in a marked cell means you ruled it out. Hints continue from exactly where you are. (Corner or centre makes no difference.)')}
        </span>
      </button>
      <button className="level-btn" onClick={() => onAnswer('open')}>
        <strong>{t('They are partial notes')}</strong>
        <span>
          {asked === 'check'
            ? t('Snyder-style or still filling: Check passes over your corner marks, and reads only your centre marks as a cell’s list.')
            : asked === 'auto'
              ? t('Snyder-style or still filling: corner marks are notes, so Auto candidates keep only the eliminations in your centre marks.')
              : asked === 'text'
                ? t('Snyder-style or still filling: a missing digit means nothing yet. The text lists every candidate still open in each empty cell instead, and leaves your marks out.')
                : t('Snyder-style or still filling: a missing digit means nothing yet. Hints reason from every remaining possibility instead.')}
        </span>
      </button>
    </div>
  );
}

/** Asked at most once per game: the first time Hint, the ring around
 *  cells with two candidates (B), or Position as text in the Share dialog
 *  (which shows it over itself) meets manual marks; Check and auto
 *  candidates switched on, the first time the answer changes what they do. */
export function ContractDialog({
  onAnswer,
  onClose,
  asked = 'hint'
}: {
  onAnswer: (c: 'exhaustive' | 'open') => void;
  onClose: () => void;
  /** what asked: a hint, Check, auto candidates, the ring, or Position as text */
  asked?: ContractAsker;
}) {
  const t = useT();
  return (
    <Modal
      title={
        asked === 'highlight'
          ? t('How should the board read your pencil marks?')
          : asked === 'check'
            ? t('How should Check read your pencil marks?')
            : asked === 'auto'
              ? t('How should Auto candidates read your corner marks?')
              : asked === 'text'
                ? t('How should Position as text read your pencil marks?')
                : t('How should hints read your pencil marks?')
      }
      onClose={onClose}
    >
      <p className="dialog-note">
        {asked === 'auto'
          ? t('A missing pencil mark can mean "eliminated" or just "not written yet", and only you know which. Your answer is remembered for the rest of this puzzle.')
          : t('A missing pencil mark can mean "eliminated" or just "not written yet", and only you know which. Your answer is remembered for the rest of this puzzle (a whole-board Fill, or Auto switched off with its candidates kept as your marks, answers it automatically).')}
      </p>
      <ContractChoices onAnswer={onAnswer} asked={asked} />
    </Modal>
  );
}

/**
 * `typed` holds the search while the dialog is away behind the pause card
 * (App.tsx), so it comes back as it was left. It starts with the technique
 * the guide asked for, if any.
 */
export function ScanDialog({ onClose, lookFor, typed }: { onClose: () => void; lookFor?: Tech; typed?: { current: string | null } }) {
  const cells = useGame((s) => s.cells);
  const auto = useGame((s) => s.autoCandidates);
  const solution = useGame((s) => s.info?.solution);
  const contract = useGame((s) => s.markContract);
  const setMarkContract = useGame((s) => s.setMarkContract);
  const markAssisted = useGame((s) => s.markAssisted);
  const scanned = useGame((s) => s.scanned);
  // a solved board: looking is no help with its solve, recorded already
  const won = useGame((s) => s.won);
  const showStep = useGame((s) => s.showStep);
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [slip, setSlip] = useState(false);
  const t = useT();
  // "is there a Jellyfish here?": one technique by name, with a plain no
  const [query, setQuery] = useState(typed?.current ?? (lookFor ? t.tech(lookFor) : ''));
  useEffect(() => {
    if (typed) typed.current = query;
  }, [typed, query]);
  const q = query.trim().toLowerCase();
  // a technique answers to its name in the player's language and in English
  const names = (tech: Tech) => [TECHS[tech].name.toLowerCase(), t.tech(tech).toLowerCase()];
  const useUniqueness = useSettings((s) => s.useUniqueness);
  const enabled = (tech: Tech) => useUniqueness || TECHS[tech].category !== 'Uniqueness';
  const matching = SCAN_TECHS.filter((tech) => enabled(tech) && names(tech).some((n) => n.includes(q)));
  // A guide entry may have no separate finder, or be disabled in Settings.
  // Only suggest a missing elimination when the search actually ran.
  const exact = ALL_TECHS.find((tech) => names(tech).includes(q));
  const unavailable = exact && !SCAN_TECHS.includes(exact)
    ? t('The guide covers {name}. Scan does not search for it separately.', { name: t.tech(exact) })
    : exact && !enabled(exact)
      ? t('{name} is a uniqueness technique, and uniqueness is off in Settings.', { name: t.tech(exact) })
      : null;
  const missing = exact && steps && !steps.some((st) => st.tech === exact)
    ? unavailable ?? t('No {name} fires in this position with your candidates.', { name: t.tech(exact) })
    : null;
  const shown = steps?.filter((st) => !q || names(st.tech).some((n) => n.includes(q))) ?? null;

  // manual marks with no declared meaning: ask before scanning
  const needsContract = !auto && contract === 'unknown' && hasManualMarks(cells);

  useEffect(() => {
    if (needsContract) return; // the choices below re-trigger this effect
    markAssisted();
    // A pause between opening Scan and this effect can decline the mark.
    // Never reveal a step of a live game before its help is recorded.
    const game = useGame.getState();
    if (!game.won && !game.assisted) return;
    // defer the finder sweep so the dialog paints first
    const timer = setTimeout(() => {
      // under the exhaustive contract a mark that lost its true digit means
      // the scan would reason from a corrupted position — say so instead
      if (solution && !auto && contract === 'exhaustive' && markSlip(cells, solution) >= 0) {
        setSlip(true);
        setSteps([]);
        scanned('slip');
        return;
      }
      // scan from the declared candidates; a step the marks faked (one that
      // would contradict the solution) is silently dropped, never listed
      const all = findAllSteps(contractGrid(cells, auto, contract), hintOrder(useUniqueness)).filter(
        (st) => !solution || stepMatchesSolution(st, solution)
      );
      setSteps(all);
      // the one Hint would name here, by the player's own order of techniques
      const { hintTechniques } = useSettings.getState();
      const hinted = stepsOrder(hintTechniques, useUniqueness, !!useGame.getState().info?.practiceTech).find((tech) => all.some((st) => st.tech === tech));
      scanned(all.find((st) => st.tech === hinted) ?? all[0]);
    }, 30);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsContract, contract, useUniqueness]);

  return (
    <Modal title={t("What's in this position?")} onClose={onClose}>
      {needsContract ? (
        <>
          <p className="dialog-note">
            {t('A missing pencil mark can mean "eliminated" or just "not written yet", and only you know which. Your answer is remembered for the rest of this puzzle.')}
          </p>
          <ContractChoices onAnswer={setMarkContract} />
        </>
      ) : (
        <>
          <p className="dialog-note">
            {won
              ? t('One example per technique found with your current candidates. Choose one to see it on the board.')
              : t('One example per technique found with your current candidates. Choose one to see it on the board. Counts as assistance.')}
          </p>
          <input
            className="learn-search scan-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Looking for one technique? Jellyfish, X-Wing…')}
            aria-label={t('Technique to look for')}
          />
          {!steps || !shown ? (
            <div className="spinner" />
          ) : slip ? (
            <p className="dialog-note">
              {t('A pencil mark somewhere dropped a digit that belongs in the solution. Run Check to find it before scanning.')}
            </p>
          ) : steps.length === 0 ? (
            <p className="dialog-note">
              {won
                ? t('The board is solved: nothing is left to find.')
                : t("Nothing fires here. You may need a technique beyond the catalogue's reach from this position, or a candidate is off (run Check).")}
            </p>
          ) : (
            <>
              {missing && (
                <p className="dialog-note">
                  {missing}{' '}
                  {shown.length > 0
                    ? t('Related techniques that do:')
                    : !unavailable && t('The pattern may still be there without removing anything, which is why the solver passes it by.')}
                </p>
              )}
              {shown.length === 0 && !missing && (
                <p className="dialog-note">
                  {matching.length === 0
                    ? t('No technique in Scan matches “{q}”.', { q: query.trim() })
                    : t(
                        matching.length === 1
                          ? 'None of the {n} techniques matching “{q}” fires here.||one technique matches'
                          : 'None of the {n} techniques matching “{q}” fires here.',
                        { n: matching.length, q: query.trim() }
                      )}
                </p>
              )}
              {shown.length > 0 && (
                <p className="dialog-note">
                  {t('These step values describe the techniques. They do not add up to the sudokUI rating. HoDoKu scores its own solution.')}
                </p>
              )}
              {shown.length > 0 && (
            <div className="path-list">
              {shown.map((step, i) => (
                <div
                  key={i}
                  className="path-row"
                  role="button"
                  tabIndex={0}
                  title={step.description}
                  onClick={() => {
                    showStep(step);
                    onClose();
                  }}
                  onKeyDown={onActivate(() => {
                    showStep(step);
                    onClose();
                  })}
                >
                  <span className="path-jump">+{points(TECHS[step.tech].score)}</span>
                  <span className="path-label">{t.tech(step.tech)}</span>
                  <span className="path-score">
                    {step.placements.length > 0 &&
                      t(step.placements.length === 1 ? '{n} placed||one digit' : '{n} placed', { n: step.placements.length })}
                    {step.placements.length > 0 && step.eliminations.length > 0 && ' · '}
                    {step.eliminations.length > 0 &&
                      t(step.eliminations.length === 1 ? '{n} removed||one candidate' : '{n} removed', {
                        n: step.eliminations.length
                      })}
                  </span>
                </div>
              ))}
            </div>
              )}
            </>
          )}
        </>
      )}
    </Modal>
  );
}

/** what the scan reads, and what becomes of it: said over the camera's picture (OwnDoors) */
const SCAN_NOTE = msg(
  "Printed puzzles: a newspaper, a book, a screen. Fill the frame with the grid; a tilt, a turn or a mirror image is read anyway. The digits land on the board with the scanner's doubts in red, for you to check before playing."
);

/**
 * Scanning a photo of a printed puzzle (src/scan): a file (the phone
 * offers the camera or the library) or a live camera frame. The digits
 * land on the custom-entry board for checking; `onDone` closes the dialog.
 * The reading, its busy state and its errors are one thing, worn by the
 * two tiles of "Your own puzzle", in New game and in the Import dialog
 * (OwnDoors).
 */
function useScan(onDone: () => void, begin?: BeginSearch) {
  const loadScan = useGame((s) => s.loadScan);
  const [busy, setBusy] = useState(false);
  const [scanError, setScanError] = useState('');
  const [camera, setCamera] = useState<MediaStream | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const t = useT();
  const canCamera = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
  // A camera and its snapshots share one lifetime. Permission and a
  // photo read may both finish after the dialog or the choice is gone.
  const session = useRef<AbortController>();
  useLayoutEffect(() => () => session.current?.abort(), []);
  const cancel = () => {
    session.current?.abort();
    setBusy(false);
    setCamera(null);
  };
  const start = () => {
    begin?.(cancel);
    session.current?.abort();
    setCamera(null);
    session.current = new AbortController();
    return session.current.signal;
  };
  useEffect(() => {
    if (camera && video.current) video.current.srcObject = camera;
  }, [camera]);
  const scan = async (source: Blob | HTMLVideoElement, signal: AbortSignal) => {
    const latest = takeLoadTurn();
    const wanted = () => !signal.aborted && latest() && play.acts();
    setBusy(true);
    setScanError('');
    try {
      const mod = await import('../scan/scanner').catch(() => undefined);
      if (!wanted()) return;
      if (!mod) {
        return setScanError(
          t(
            useAppStatus.getState().boardSave
              ? 'A part of sudokUI could not load, and this game could not be saved. Reloading may lose your moves.'
              : 'The photo reader could not be loaded. Reload to continue; your game is saved.'
          )
        );
      }
      const blob = source instanceof Blob ? source : await mod.captureFrame(source);
      if (!wanted()) return;
      const r = await mod.scanImage(blob);
      if (!wanted()) return;
      const found = r.digits.filter(Boolean).length;
      if (found < 17) {
        const read = r.foundGrid
          ? t(found === 1 ? 'Only {n} digit could be read.' : 'Only {n} digits could be read.', { n: found })
          : t(
              found === 1
                ? 'Only {n} digit could be read, and no grid was found.'
                : 'Only {n} digits could be read, and no grid was found.',
              { n: found }
            );
        setScanError(`${read} ${t('Printed puzzles only; fill the frame with the grid, in good light, and try again.')}`);
        return;
      }
      cancel();
      loadScan(r.digits, r.doubts, r.preview);
      onDone();
    } catch (e) {
      if (wanted()) setScanError(e instanceof Error ? e.message : t('The photo could not be read.'));
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  };
  const openCamera = async () => {
    const signal = start();
    const latest = takeLoadTurn();
    setScanError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1600 }, height: { ideal: 1200 } }
      });
      const stop = () => stream.getTracks().forEach((track) => track.stop());
      if (signal.aborted || !latest() || !play.acts()) return stop();
      signal.addEventListener('abort', stop, { once: true });
      setCamera(stream);
    } catch {
      if (!signal.aborted && latest()) setScanError(t('The camera could not be opened. Take a photo with the camera app and choose the file instead.'));
    }
  };
  const snap = () => {
    if (video.current && session.current) void scan(video.current, session.current.signal);
  };
  /** a file chosen: read it; the box is emptied, so the same file chosen again is read again */
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) void scan(f, start());
  };
  /**
   * The camera's picture with Snap and Cancel under it, while the camera
   * is open: a row from edge to edge of the picture, drawn as the Share
   * dialog draws its acts (styles.css, .scan-acts), Snap the filled one,
   * the camera's one act while it is open, and Cancel the quiet one.
   */
  const cameraView = camera && (
    <div className="scan-camera">
      <video ref={video} autoPlay playsInline muted />
      <div className="scan-acts">
        <button type="button" className="aim-find" onClick={snap} disabled={busy}>
          {busy ? t('Reading…') : t('Snap')}
        </button>
        <button type="button" className="aim-find quiet" onClick={cancel}>
          {t('Cancel')}
        </button>
      </div>
    </div>
  );
  return { busy, scanError, camera, canCamera, openCamera, onFile, cameraView };
}

/**
 * The doors of "Your own puzzle", one component for the New game menu and
 * the Import dialog, so the two draw and answer them alike: Type it in,
 * Paste, Photo or file and, where the browser has a camera to ask for,
 * Camera, each tile an icon and a name. A photo, a file and the camera
 * are read where the tiles stand (useScan): the camera's picture, with
 * what the scan reads said over it and Snap and Cancel under it, or why a
 * photo could not be read, comes under the tiles and is brought into view,
 * so a tile's press is never answered out of sight, and again as the
 * picture takes its size once the camera delivers. What Type it in and
 * Paste do is the dialog's own to say.
 */
function OwnDoors({
  typeLast = false,
  onType,
  onPaste,
  onDone,
  begin
}: {
  /** Type it in stands last, not first: in the Import dialog, whose own way is Paste */
  typeLast?: boolean;
  onType: () => void;
  onPaste: () => void;
  /** a photo was read and its digits are on the board to check: the dialog closes */
  onDone: () => void;
  begin?: BeginSearch;
}) {
  const t = useT();
  const scan = useScan(onDone, begin);
  const file = useRef<HTMLInputElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = answer.current;
    if (!el || !(scan.camera || scan.scanError)) return;
    const show = () => el.scrollIntoView?.({ block: 'nearest' });
    show();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(show);
    watch.observe(el);
    return () => watch.disconnect();
  }, [scan.camera, scan.scanError]);
  const type = (
    <button className="own-tile" onClick={onType}>
      <TypeIcon />
      <strong>{t('Type it in')}</strong>
    </button>
  );
  return (
    <>
      <div className="own-tiles" data-tiles={scan.canCamera ? 4 : 3}>
        {!typeLast && type}
        <button className="own-tile" onClick={onPaste}>
          <PasteIcon />
          <strong>{t('Paste')}</strong>
        </button>
        <button className="own-tile" onClick={() => { begin?.(); file.current?.click(); }} disabled={scan.busy} aria-busy={scan.busy || undefined}>
          <PhotoIcon />
          <strong>{scan.busy ? t('Reading…') : t('Photo or file')}</strong>
        </button>
        {scan.canCamera && (
          <button className="own-tile" onClick={() => void scan.openCamera()} disabled={scan.busy || !!scan.camera}>
            <CameraIcon />
            <strong>{t('Camera')}</strong>
          </button>
        )}
        {typeLast && type}
      </div>
      <input ref={file} type="file" accept="image/*" hidden onChange={scan.onFile} />
      <div ref={answer} className="own-answer">
        {scan.camera && (
          <>
            <p className="dialog-note">{t(SCAN_NOTE)}</p>
            {scan.cameraView}
          </>
        )}
        {scan.scanError && <p className="dialog-error">{scan.scanError}</p>}
      </div>
    </>
  );
}

/** the kinds of text the box reads, as its chips name them */
const FORMATS = [msg('81 characters'), msg('Pencil-mark grid'), msg('sudokUI link'), msg('Another site’s link')];

/**
 * The Import dialog, drawn by the New game menu's hand (docs/import.md;
 * the owner, December 2026: "make these two menus prettier and more
 * logical"), read from top to bottom:
 *
 * - the doors the menu's "Your own puzzle" has, the same component
 *   (OwnDoors): Paste reads the clipboard into the box on the press
 *   (send.ts, readClipboard) and, where the browser hands nothing over,
 *   puts the caret in the box, what it holds selected, and one line says
 *   to paste there: the empty box's own, or the place under a box that
 *   holds text; Photo or file and Camera read a printed puzzle where
 *   they stand; Type it in opens the empty board to type on.
 * - Text or link: the box, typed or pasted into by hand as ever, and under
 *   it one place of one height that says what the box holds. Empty: the
 *   kinds of text it reads, four chips and a line. A text that reads: the
 *   board it gives, drawn small (ImportPreview.tsx), and beside it the
 *   rating's quiet Reveal and then its line (RatingStack). A text that
 *   does not read: why, in Load's own words, quiet until Load is pressed.
 * - Load puzzle, the dialog's one filled button, which never moves: what
 *   comes and goes does so in that one place over it. Load's refusal
 *   stands there too, beside the board when the text read as one, and is
 *   said afresh for each press refused; so does the line of a Paste that
 *   got nothing, in the quiet ink. Either stands in the rating's place
 *   until the box changes.
 *
 * On a phone zoomed far in (under 320 px) Load stands right under the
 * box and the place under Load, where it may take the room it needs.
 */
export function ImportDialog({
  onClose,
  onCustom,
  pasted,
  backLabel
}: {
  onClose: () => void;
  backLabel?: string;
  /** Type it in: the empty board to type a puzzle on, as the New game menu's tile opens it */
  onCustom?: () => void;
  /** the clipboard's text, being read by the press that opened the dialog (ImportWay `paste`, New game's Paste tile); none for the menu row's Import */
  pasted?: Promise<string | null>;
}) {
  // Learn offers only the local preview. No Load, scan or grid entry can
  // replace a running game from this route.
  const checker = !onCustom;
  const importPuzzle = useGame((s) => s.importPuzzle);
  const importText = useGame((s) => s.importText);
  const id = React.useId();
  const box = useRef<HTMLTextAreaElement>(null);
  const loadButton = useRef<HTMLButtonElement>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  // Paste got nothing from the clipboard: the dialog says to paste in the
  // box, until the box changes: the empty box in its own words (its
  // placeholder), and where the box holds text, which hides those, the
  // place under it. Counted, so each press that got nothing says it afresh
  const [pasteHere, setPasteHere] = useState(0);
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);
  /**
   * Paste: the clipboard's text into the box, in place of what it held,
   * the focus left on the button that was pressed. Where the browser
   * hands none over (send.ts, readClipboard), the caret goes into the
   * box, what the box holds selected, so a paste by hand replaces what
   * the button would have replaced, and one line says to paste there:
   * the box's own while it is empty, the place under it where it holds
   * text. Nothing is sent: the text is read on the device, as a paste by
   * hand is.
   */
  const paste = (clip: Promise<string | null>) => {
    void clip.then((got) => {
      if (!open.current) return;
      if (got === null) {
        setPasteHere((n) => n + 1);
        setError('');
        box.current?.focus();
        box.current?.select();
        return;
      }
      setPasteHere(0);
      if (checker) setRevealed(false);
      setText(got);
      setError('');
    });
  };
  useEffect(() => {
    if (pasted) paste(pasted);
    // (the press that opened the dialog: read once, for this opening)
  }, [pasted]);
  // Load's presses it refused, counted: pressed again with the same
  // refusal, the refusal is brought into view and said again (below)
  const [refusals, setRefusals] = useState(0);
  /** Load's press refused, for this reason ('' where another dialog says why) */
  const refuse = (reason: string) => {
    setError(reason);
    if (reason) setRefusals((n) => n + 1);
  };
  const t = useT();
  // what the text in the box gives, read as Load reads it, as it changes
  // (reading is cheap: no solving, no rating): a board to draw, a day's
  // address, or why it reads as no puzzle. A daily or a door whose day has
  // not come, or a door of a closed calendar this page does not hold,
  // opens nothing (links.ts, linkLock): the line that says when it does
  // stands where the board would
  const read = useMemo(() => (text.trim() ? previewOf(text, window.location.host) : null), [text]);
  const lock = read && read.kind !== 'refused' && read.link ? linkLock(read.link) : null;
  const board = read?.kind === 'board' && !lock ? read : null;
  const day = read?.kind === 'day' && !lock;
  const unread = lock ?? (read?.kind === 'refused' ? readRefusalText(read.why, t) : '');
  // the level and rating the puzzle in the box would show once loaded,
  // worked out as soon as it is pasted, so Reveal shows it at once, and
  // shown only once asked for (importRating.ts)
  const rating = useImportRating(text);
  const ratingHidden = useRatingHidden();
  const ownNumber = useShowsOwnRating();
  // "Reveal rating" pressed: the rating shows, for this puzzle and for each
  // one pasted after it, until the dialog closes
  const [revealed, setRevealed] = useState(false);
  // where focus goes once Reveal is pressed and the button gives way, and
  // whether a key pressed it (RatingStack)
  const focusWish = useRef<FocusWish>('none');
  const revealedByKey = useRef(false);
  // the press on Reveal, as the browser took it: a click on the stack that
  // comes in its place is judged against it (RatingStack, secondHalf)
  const revealPress = useRef<Press>({ at: -Infinity, count: 0 });
  // why the text is no puzzle, or Load's refusal, where the preview stands
  const refusal = useRef<HTMLParagraphElement>(null);
  // Paste got nothing and the box holds text, which hides the box's own
  // line: the place says it, quietly, where Load's refusal would stand
  const pasteLine = pasteHere > 0 && text ? t('Nothing came from the clipboard. Paste in the box') : '';
  // what the place says in the rating's place: Load's refusal, or that line
  const said = error || pasteLine;
  // a refusal that lies outside what the dialog shows (a short screen: a
  // phone held sideways, a zoomed one) is brought into view, so pressing
  // Load is never answered out of sight: the dialog scrolls just enough to
  // show it, keeping Load in view; where it shows already, which is
  // everywhere else, nothing moves. So is the same refusal again, for each
  // press, though its words have not changed: the player may have
  // scrolled the dialog since
  useLayoutEffect(() => {
    const el = refusal.current;
    const modal = el?.closest<HTMLElement>('.modal');
    const button = loadButton.current;
    if (!said || !el || !modal || !button) return;
    const m = modal.getBoundingClientRect();
    const top = Math.max(m.top + modal.clientTop, 0);
    const bottom = Math.min(m.top + modal.clientTop + modal.clientHeight, window.innerHeight);
    const r = el.getBoundingClientRect();
    const l = button.getBoundingClientRect();
    if (r.bottom > bottom + 0.5) {
      // under what shows (a zoomed phone, where it stands under Load): up to it, Load still in view
      const by = Math.min(r.bottom + REFUSAL_CLEAR - bottom, Math.min(r.top, l.top) - top);
      if (by > 0) modal.scrollTop += by;
    } else if (r.top < top - 0.5) {
      // over what shows (it stands over Load): down to it, Load still in view
      const by = Math.min(top - r.top + REFUSAL_CLEAR, bottom - l.bottom);
      if (by > 0) modal.scrollTop -= by;
    }
  }, [said, refusals, pasteHere]);
  // the figure, for a puzzle Load would take: none in the place of Load's refusal, or of the line that says to paste by hand
  const ready = !said && !ratingHidden ? rating : null;
  const figure = ready?.state === 'rated' ? ready.figure.shown : null;
  const ratedLine = figure && t('{level} · HoDoKu {score}', { level: t.level(figure.level), score: figure.score });
  // a rating shown is counted, once per puzzle while the page is open, with
  // the level shown and nothing of the puzzle (importRating.ts): the puzzle
  // the figure is of, which Load opens; a rating worked out and never
  // revealed counts nothing
  const shownLevel = !checker && revealed && figure ? figure.level : undefined;
  const ratedPuzzle = ready?.state === 'rated' ? ready.puzzle : '';
  useEffect(() => {
    if (shownLevel) countRatingCheck(ratedPuzzle, shownLevel);
  }, [ratedPuzzle, shownLevel]);
  // what a screen reader hears once the rating shows: the figure, once per
  // puzzle, from a region that stays in place (the stack comes and goes)
  const spoken = revealed && ratedLine ? ratedLine : '';
  // sudokUI's own number after HoDoKu's, for a player who has chosen it (Settings, Rating)
  const own = useOwnRating(ownNumber && spoken ? ratedPuzzle : undefined);
  const ownText = own && ownRatingText(own, t);

  // Load rates its puzzle in the worker (gameStore.ts, validatePuzzleOff),
  // which for the hardest takes a second or two: meanwhile the button is
  // busy and a second press does nothing, and the page goes on painting
  // and taking touches. A new text in the box (typed or pasted) or the
  // dialog closing drops the press: what it would have opened, or said,
  // never comes. The worker's answer is kept for the puzzle all the same
  // (rateOff.ts), so Load of it again opens at once
  const [loading, setLoading] = useState(false);
  // Fast imports need no interim message. For a longer wait, keep the
  // action still and name what is happening beside the preview board.
  const [showLoading, setShowLoading] = useState(false);
  useEffect(() => {
    if (!loading) {
      setShowLoading(false);
      return;
    }
    const timer = window.setTimeout(() => setShowLoading(true), 200);
    return () => window.clearTimeout(timer);
  }, [loading]);
  const loadAsked = useRef(0);
  const loadPending = useRef(0);
  const textNow = useRef(text);
  textNow.current = text;
  useEffect(() => {
    loadAsked.current++;
    setLoading(false);
  }, [text]);

  const doImport = async () => {
    if (checker) return;
    if (!text.trim()) {
      box.current?.focus();
      return;
    }
    if (loadPending.current && loadPending.current === loadAsked.current) return;
    const mine = ++loadAsked.current;
    const asked = text;
    const still = () => open.current && mine === loadAsked.current && textNow.current === asked;
    loadPending.current = mine;
    setLoading(true);
    try {
      // (from the press on, so a first visit's own game does not open under it and take its place)
      await whileChosen(load(still), still);
    } finally {
      if (loadPending.current === mine) loadPending.current = 0;
      if (open.current && mine === loadAsked.current) setLoading(false);
    }
  };

  const load = async (still: () => boolean) => {
    const read = readImportText(text, window.location.host);
    // a position drawn as text (src/content/textGrid.ts): a pencil-mark
    // grid, a HoDoKu library string, or the 81 characters with their
    // candidates; its candidates come along as centre marks
    if (read.kind === 'grid') {
      const reason = await importText(read.position, still);
      if (reason === undefined || !still()) return;
      if (reason) refuse(reason);
      else onClose();
      return;
    }
    // an address of the app's own (sudokui.app, or this copy's host)
    // opens as it does when the link is opened (src/ui/links.ts): a
    // position with its entries and marks, a challenger's time, a day's
    // daily; its dialog says why one cannot be opened
    if (read.kind === 'app') {
      const { opened, refused, dropped } = await openAppLink(read.link, 'import', still);
      if (dropped) return;
      // (a day's daily, which nothing rates, waits only on the day's list, and is dropped as a rated puzzle is)
      if (opened) {
        if (open.current) onClose();
      } else if (still()) refuse(refused ?? '');
      return;
    }
    // a link from SudokuPad, f-puzzles, Sudoku Exchange or sudoku.coach, or
    // the bare 81 characters (src/content/importLinks.ts)
    const link = read.link;
    if (!link) {
      refuse(unreadText(text, t));
      return;
    }
    if (!link.ok) {
      refuse(refusalText(link, t));
      return;
    }
    const reason = await importPuzzle(link.puzzle, link.source && t(SOURCE_NAMES[link.source]), still);
    if (reason === undefined || !still()) return;
    if (reason) refuse(reason);
    else onClose();
  };

  // beside the board: nothing until the box holds a puzzle Load would
  // take; then a quiet Reveal rating; once pressed, the rating, the link
  // that saves the gauge's picture and its sudokui.app tick, for each
  // puzzle pasted until the dialog closes (RatingStack)
  const side = !board || !ready ? null : !revealed ? (
    checker && ready.state === 'rating' ? <span className="import-figure">{t('Rating…')}</span> : ready.state === 'rated' && (
      <button
        type="button"
        className="import-reveal"
        onClick={(e) => {
          focusWish.current = 'wanted';
          revealPress.current = { at: e.nativeEvent.timeStamp, count: e.detail };
          // a key's press makes a click of no clicks (Enter, Space)
          revealedByKey.current = e.detail === 0;
          setRevealed(true);
        }}
      >
        {checker ? t('Check difficulty') : t('Reveal rating')}
      </button>
    )
  ) : ready.state === 'none' ? null : (
    <RatingStack
      preview={ratedPuzzle}
      busy={ready.state === 'rating'}
      figure={figure && ratedLine ? { level: figure.level, score: figure.score, line: ratedLine } : null}
      also={ownNumber ? (ownText ? t('sudokUI {score}', { score: ownText.short }) : '') : undefined}
      focusWish={focusWish}
      byKey={revealedByKey}
      revealPress={revealPress}
    />
  );
  // the words in the preview's place: Load's refusal, or, before Load is
  // pressed, why the text reads as no puzzle; and, while the box is empty
  // and nothing was refused, what it reads
  const words = said || unread || (checker && board && ready?.state === 'none' ? t('The puzzle could not be rated.') : '');
  const formats = !read && !said;
  const waiting = loading && showLoading && board && !words && !side && !day;

  return (
    <Modal title={checker ? t('Check difficulty') : t('Import a puzzle')} onClose={onClose}
      icon={checker ? undefined : '⇅'} className={checker ? 'import-dialog learn-checker' : 'import-dialog'} keepTop>
      {onCustom && (
        <div className="new-section">
          <OwnDoors typeLast onType={onCustom} onPaste={() => paste(readClipboard())} onDone={onClose} />
        </div>
      )}
      <section className="new-section import-text" aria-labelledby={`${id}text`}>
        <h4 className="new-heading" id={`${id}text`}>
          <label htmlFor={`${id}box`}>{t('Text or link')}</label>
          {checker && <button type="button" className="learn-link" onClick={() => paste(readClipboard())}>{t('Paste')}</button>}
        </h4>
        <textarea
          id={`${id}box`}
          ref={box}
          rows={3}
          value={text}
          onChange={(e) => {
            if (checker) setRevealed(false);
            setText(e.target.value);
            setError('');
            setPasteHere(0);
          }}
          placeholder={pasteHere > 0 ? t('Nothing came from the clipboard. Paste here')
            : ratingHidden || checker ? t('Paste a puzzle or link')
            : t('Paste a puzzle to check its difficulty, save a PNG or play.')}
          aria-describedby={formats ? `${id}reads` : undefined}
        />
        {/* the one place over Load: what the box reads, the board the text
            gives with its rating beside it, or why there is none. It keeps
            its height whatever it holds, so Load never moves; its words
            come afresh for each press refused, so the same refusal again
            is said again */}
        <div className="import-read" data-shows={board ? 'board' : formats ? 'formats' : 'words'}>
          {board && <PreviewBoard cells={board.cells} label={t('The board this text gives')} />}
          <div className="import-side">
            {formats && (
              <div className="import-formats" id={`${id}reads`}>
                <ul className="import-chips">
                  {FORMATS.map((name) => (
                    <li key={name}>{t(name)}</li>
                  ))}
                </ul>
                <p className="new-note">{t('Dots or zeros for empty cells. A grid comes with its candidates')}</p>
              </div>
            )}
            {day && <p className="new-note import-day">{checker ? t('Paste the puzzle itself to check its difficulty.') : t('This link names a day’s puzzle, which shows once it is loaded')}</p>}
            {side}
            <span className="import-wait" role="status">
              {waiting && <span>{t('Loading…')}</span>}
            </span>
            <p ref={refusal} className={error ? 'import-refusal dialog-error' : 'import-refusal'} aria-live="polite">
              {words && <span key={error ? refusals : pasteLine ? `paste${pasteHere}` : 'read'}>{words}</span>}
            </p>
          </div>
        </div>
        {!ratingHidden && (
          <span className="sr-only import-spoken" aria-live="polite" aria-busy={(revealed && ready?.state === 'rating') || undefined}>
            {spoken}
            {ownText && own?.state !== 'waiting' && <span>, {t('sudokUI {score}', { score: ownText.words })}</span>}
          </span>
        )}
        {checker ? (
          <button type="button" className="aim-find import-load" onClick={onClose}>{backLabel ?? t('Back to Learn')}</button>
        ) : (
          <button
            ref={loadButton}
            type="button"
            className={`aim-find import-load${loading ? ' busy' : ''}${waiting ? ' with-status' : ''}`}
            aria-busy={loading || undefined}
            aria-disabled={!text.trim() || undefined}
            onClick={() => void doImport()}
          >
            {t('Load puzzle')}
          </button>
        )}
      </section>
    </Modal>
  );
}

// Both pictures in Learn share the same tick, including when storage
// is unavailable. Standalone Import owns it for the life of that dialog.
type FooterChoice = [boolean, (value: boolean) => void];
const LearnChecker = React.createContext<{ footer: FooterChoice; check: () => void } | null>(null);

function useRatingFooter(): FooterChoice {
  const shared = React.useContext(LearnChecker)?.footer;
  const [site, setSite] = useState(() => shared?.[0] ?? readChoice().footer);
  return shared ?? [site, (on) => {
    setSite(on);
    keepFooter(on);
  }];
}

/** A tap on the playing bar asks about this grid. Keep the comparison
 * separate from the long reference in Learn. Reuse its checker, with
 * the same return focus, footer preference and privacy safeguards. */
export function PuzzleRatingsDialog({ onClose, onGuide }: { onClose: () => void; onGuide: () => void }) {
  const t = useT();
  const puzzle = useGame((s) => s.info?.puzzle);
  const shown = useShownRating();
  const title = t('This puzzle');
  if (!puzzle || !shown) return null;
  const header = (
    <>
      <Givens puzzle={puzzle} />
      <div className="puzzle-source">
        <h3>{headingWords(title)}</h3>
        <span>{t.level(shown.level)} · {t('{n} givens', { n: puzzle.replace(/[^1-9]/g, '').length })}</span>
      </div>
      <button className="close-btn" onClick={onClose} aria-label={t('Close dialog')}>✕</button>
    </>
  );
  return (
    <LearnModal title={title} header={header} onClose={onClose} backLabel={t('Back to this puzzle')} className="puzzle-ratings" keepTop>
      <CurrentRating onGuide={onGuide} />
      <YourRatingHere />
    </LearnModal>
  );
}

/** No clipboard access or recorded rating check for the current grid. */
export function CurrentRating({ onGuide }: { onGuide?: () => void } = {}) {
  const compare = !!onGuide;
  const shown = useShownRating();
  const own = useShowsOwnRating();
  const puzzle = useGame((s) => s.info?.puzzle);
  const hidden = useRatingHidden();
  // solved, the top bar tells what was hidden, and its button opens this
  const won = useGame((s) => s.won);
  const custom = useGame((s) => s.custom);
  const t = useT();
  const focusWish = useRef<FocusWish>('none');
  const byKey = useRef(false);
  const revealPress = useRef<Press>({ at: -Infinity, count: 0 });
  const check = React.useContext(LearnChecker)?.check;
  if (custom || !shown || (hidden && !won)) return null;
  const { level, score } = shown;
  const line = t('{level} · HoDoKu {score}', { level: t.level(level), score });
  return (
    <section className="current-rating" aria-label={t('Current puzzle')}>
      {!compare && <span className="learn-label">{t('Current puzzle')}</span>}
      {puzzle && (own || compare) && (
        <React.Fragment key={puzzle}>
          <OwnRatingCard puzzle={puzzle} won={won} compare={compare ? { own, score } : undefined} />
          {!compare && <OtherRatings puzzle={puzzle} hodoku={line} />}
        </React.Fragment>
      )}
      {onGuide && (
        <div className="learn-acts learn-between rating-reading">
          <button type="button" className="learn-act" onClick={onGuide}>{softHyphens(t('Rating guide'))}</button>
          <a className="learn-act" href={`${langRoot(t.lang)}${OUR_RATING_URL.slice(1)}`} target="_blank" rel="noopener">
            {softHyphens(t('How the sudokUI rating works'))}
          </a>
        </div>
      )}
      {!own && (
        <>
          {!compare && <span className="sr-only">{line}</span>}
          <RatingStack busy={false} figure={{ level, score, line }}
            focusWish={focusWish} byKey={byKey} revealPress={revealPress} />
        </>
      )}
      {/* (while the difficulty is hidden no other puzzle is rated either) */}
      {check && !hidden && (
        <button className="learn-check" type="button" onClick={(e) => { e.currentTarget.focus({ preventScroll: true }); check(); }}>
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M3 18v-2a9 9 0 1 1 18 0v2M12 16l4-6M6.5 12l1 1M12 8v1" />
            <circle cx="12" cy="16" r="1" />
          </svg>
          {softHyphens(t('Check another puzzle'))}
        </button>
      )}
    </section>
  );
}

/** where focus goes once Reveal rating is pressed: nowhere asked; to the link, or to the stack until the link is made; on the stack, waiting for it */
type FocusWish = 'none' | 'wanted' | 'onStack';

/** how much of the dialog, in px, is left past a refusal it scrolls into view (ImportDialog) */
const REFUSAL_CLEAR = 12;

/**
 * The Import dialog's rating, once "Reveal rating" is pressed, in the
 * button's place beside the board the text gives, small and muted so Load
 * leads (the owner: it "must not outweigh the import"): the level and the
 * figure the board would show once the puzzle is loaded, as the top bar
 * says them; under
 * it, a link that hands on the rating gauge as a picture, for a video's
 * thumbnail (a player made a video with sudokUI only to read each
 * puzzle's rating; src/ui/gaugeImage.ts), and beside the link, or under it
 * where it does not fit, a tick for the picture's sudokui.app line: the
 * board picture's footer tick, one remembered switch for both pictures
 * (ShareImage.tsx, readChoice, keepFooter). The picture shows exactly the
 * level and the figure shown, and the
 * site's line unless the tick is off; unticking it makes the picture
 * again at once. It goes the way the board's picture goes (ShareImage.tsx):
 * the PNG is made on the device as soon as the figure shows, so a tap
 * hands it on before anything is awaited; on a phone or a tablet whose
 * share sheet takes files, the sheet (whose Save Image puts it in an
 * iPhone's Photos, where a thumbnail editor looks; a sheet that refuses
 * saves it as a file), elsewhere a file saved, offline too. Counted as a
 * share of kind gauge, by the way it went and the level only (countShare).
 * Where the browser cannot make the picture there is no link and no tick.
 *
 * For another puzzle pasted, the stack keeps its shape while its rating
 * is worked out ("Rating…" once that is slow), so nothing jumps, and fills
 * in place. The figure is spoken from the dialog's region that stays put
 * (ImportDialog, spoken), so the words here are for the eye.
 *
 * The stack comes where the button was, the link or the tick's words
 * often right under the finger or the pointer, and focus goes to the
 * link: so for a moment after Reveal (SETTLE_MS, by the time the browser
 * took each press) the second half of a double click or a double tap, or
 * a second Enter, does nothing there, nor does the rest of a double click
 * the player's system counts as one; a held key never sends the picture;
 * nor does a press while "✓ Saved" shows or the sheet is open. Focus goes
 * there without scrolling the dialog, so nothing moves under the finger,
 * and is brought into view only for a key's press.
 */
function RatingStack({
  preview,
  busy,
  figure,
  also,
  focusWish,
  byKey,
  revealPress
}: {
  /** Identifies the preview even when the next puzzle has the same score. */
  preview?: string;
  /** the rating is being worked out, slowly enough to say so */
  busy: boolean;
  /** the figure shown and its words; null while it is worked out */
  figure: { level: Level; score: number; line: string } | null;
  /** another rating of the same puzzle, on a line of its own under the figure ('' keeps its room): never on the picture */
  also?: string;
  focusWish: React.MutableRefObject<FocusWish>;
  /** Reveal was pressed by a key: the focus it moves is brought into view */
  byKey: React.MutableRefObject<boolean>;
  /** the press on Reveal, as the browser took it */
  revealPress: React.MutableRefObject<Press>;
}) {
  const [site, onSite] = useRatingFooter();
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const link = useRef<HTMLButtonElement>(null);
  const row = useRef<HTMLSpanElement>(null);
  const tick = useRef<HTMLInputElement>(null);
  // the link has the focus Reveal gave it, and the player has not moved it since
  const placed = useRef(false);
  // the share sheet is open: another press waits for it
  const sending = useRef(false);
  const level = figure?.level;
  const score = figure?.score;
  const line = figure?.line;
  /** the figure the picture is of, written out: the picture made for another is not this one's */
  const figureKey = figure ? `${level} ${score} ${line}` : '';
  const [made, setMade] = useState<{ key: string; site: boolean; file: File } | null>(null);
  const [broken, setBroken] = useState('');
  // "✓ Saved", in the room the words had, wide and tall: the shorter words
  // would otherwise let the tick hop up beside them, or a line up, and
  // back under the pointer
  const [done, setDone] = useState<{ width: number; height: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  // another figure, or the tick turned: another picture, made now
  useEffect(() => {
    if (!figureKey || level === undefined || score === undefined || line === undefined) return;
    let live = true;
    svgToPng(gaugeSvg({ level, score, line, site }), GAUGE_SCALE)
      .then((png) => live && setMade({ key: figureKey, site, file: new File([png], gaugeFileName(level, score), { type: 'image/png' }) }))
      .catch(() => live && setBroken(figureKey));
    return () => {
      live = false;
    };
  }, [figureKey, level, score, line, site]);
  // another figure, or the tick turned: another picture, and the link says what it does again
  useEffect(() => {
    clearTimeout(timer.current);
    setDone(null);
  }, [figureKey, site]);
  // named for the way it will go before the picture is made, so the room it keeps is its own
  const sheet = useMemo(canSharePicture, []);
  const fileOf = made && made.key === figureKey ? made : null;
  const failed = !!figureKey && broken === figureKey && !fileOf;
  // the link and the tick show once a picture has been made, and stay for
  // another figure while its picture is made (in another language, say),
  // the link doing nothing until then; while a rating is worked out they
  // keep their room, unseen
  const rowShown = !!made && !!figure;
  // focus moved without scrolling the dialog: a finger's Reveal leaves
  // Load where it was; a key's brings the focus into view
  const put = (el: HTMLElement) => {
    el.focus({ preventScroll: true });
    if (byKey.current) el.scrollIntoView({ block: 'nearest' });
  };
  // focus, once Reveal is pressed, goes where the button was: to the link
  // once it is made, to the stack until then, and never to the page; and
  // never taken back from wherever the player has gone since
  useEffect(() => {
    const wish = focusWish.current;
    if (wish === 'none' || !box.current) return;
    const here = document.activeElement;
    if (wish === 'onStack' && here !== box.current) {
      focusWish.current = 'none';
      return;
    }
    if (fileOf && rowShown && link.current) {
      put(link.current);
      placed.current = true;
      focusWish.current = 'none';
    } else if (wish === 'wanted') {
      put(box.current);
      focusWish.current = failed ? 'none' : 'onStack';
    }
  });
  // the link or the tick about to be hidden while it has the focus (the
  // figure worked out again, for a setting changed in another window):
  // the focus waits on the stack, not on the page, and comes back to the
  // link once it shows again
  useLayoutEffect(() => {
    const here = document.activeElement;
    if (rowShown || !box.current || !row.current || !(here instanceof Node) || !row.current.contains(here)) return;
    box.current.focus({ preventScroll: true });
    placed.current = false;
    focusWish.current = 'onStack';
  });
  const after = (outcome: Sent) => {
    if (!figure) return;
    countShare(outcome, 'gauge', figure.level);
    if (outcome !== 'saved') return;
    const room = link.current?.getBoundingClientRect();
    setDone({ width: room?.width ?? 0, height: room?.height ?? 0 });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(null), 2000);
  };
  // every click on the stack, before the link or the tick has it: the
  // second half of a double press on Reveal does nothing (secondHalf). A
  // pointer's press counts wherever it lands: on the link, on the tick, or
  // on the tick's words, whose click the browser hands on to the tick as
  // one of its own, counted as the press was or, in some browsers (an
  // older Chrome among them), uncounted, as a key's click is; cancelled
  // here, it is never handed on. A key's click on the link counts while the focus is
  // still where Reveal put it (a second Enter); on the tick, which only a
  // Tab of the player's own reaches, it is a press meant
  const judge = (e: React.MouseEvent) => {
    const control = e.target === link.current || e.target === tick.current;
    const key = e.detail === 0 && control && !(e.target === link.current && placed.current);
    if (secondHalf(revealPress.current, { timeStamp: e.nativeEvent.timeStamp, detail: e.detail }, key)) e.preventDefault();
  };
  // straight from the tap: the file is made, so nothing is awaited before
  // the sheet opens or the download starts; in the moment the picture is
  // made again for the tick, a tap waits for it
  const send = (e: React.MouseEvent) => {
    // the second half of a double press on Reveal (judge)
    if (e.nativeEvent.defaultPrevented) return;
    if (done || sending.current || !fileOf || fileOf.site !== site) return;
    if (!sheet) return after(saveFile(fileOf.file));
    sending.current = true;
    void sendFile(fileOf.file).then((outcome) => {
      sending.current = false;
      after(outcome);
    });
  };
  // a held Enter or Space repeats: the picture goes once, for a press
  const once = (e: React.KeyboardEvent) => {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
  };
  const ready = !!fileOf && fileOf.site === site;
  const words = done ? `✓ ${t('Saved')}` : sheet ? t('Share rating as PNG') : t('Save rating as PNG');
  return (
    <div className={also === undefined ? 'import-stack' : 'import-stack with-also'} ref={box} tabIndex={-1} onClickCapture={judge}>
      {/* The same instrument as the public checker. Only fixed paths and
          numbers from the local rater enter the SVG, never the paste. */}
      {preview && figure && (
        <div className="rated-gauge" key={preview} aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: dialSvg(figure.level, figure.score) }} />
      )}
      {/* the figure, for the eye: the dialog's region speaks it (ImportDialog, spoken) */}
      <span className="import-figure" aria-hidden="true">
        {figure ? (
          figure.line
        ) : busy ? (
          // its long word may break at a syllable on a zoomed phone (softHyphens.ts); for the eye alone, as the figure is
          softHyphens(t('Rating…'))
        ) : (
          ' '
        )}
      </span>
      {also !== undefined && (
        <span className="import-also" aria-hidden="true">
          {also}
        </span>
      )}
      {!failed && (
        // until a picture is made, the link and the tick keep their room, unseen
        <span ref={row} className={rowShown ? 'import-save-row' : 'import-save-row waiting'} aria-hidden={rowShown ? undefined : true}>
          <button
            ref={link}
            type="button"
            className="import-save"
            onClick={send}
            onKeyDown={once}
            onBlur={() => (placed.current = false)}
            tabIndex={rowShown ? undefined : -1}
            aria-disabled={(rowShown && !ready) || undefined}
            style={done ? { minWidth: done.width, minHeight: done.height } : undefined}
          >
            {words}
          </button>
          <label className="import-site">
            <input
              ref={tick}
              type="checkbox"
              checked={site}
              onChange={(e) => {
                // the second half of a double press on Reveal turns nothing
                // (judge): React's change comes from that cancelled click
                if (!e.nativeEvent.defaultPrevented) onSite(e.target.checked);
              }}
              aria-label={t('Put sudokui.app on the picture')}
              tabIndex={rowShown ? undefined : -1}
            />
            <span>{SITE}</span>
          </label>
        </span>
      )}
    </div>
  );
}

/**
 * The techniques a share link names when the sender asks for them
 * (src/content/share.ts), from HoDoKu's own path, the one the rating beside
 * them comes from (the owner's rule, 19 December 2026). The rater takes up
 * to a second over the hardest bands, so they are worked out once the box
 * is ticked and the dialog has settled rather than on the click, and on
 * the click only when they have not arrived yet. No puzzle, no rating: the
 * dialog passes none while the box is off.
 */
function useShareTechs(puzzle: string | undefined): () => Tech[] {
  const [ready, setReady] = useState<{ puzzle: string; techs: Tech[] } | null>(null);
  // the puzzle's own techniques, by HoDoKu's path, whatever the player's hint setting
  const compute = (p: string) => techsWorthNaming(hodokuTechs(p));
  useEffect(() => {
    if (!puzzle) return;
    const id = setTimeout(() => setReady({ puzzle, techs: compute(puzzle) }), 1200);
    return () => clearTimeout(id);
  }, [puzzle]);
  return () => (!puzzle ? [] : ready?.puzzle === puzzle ? ready.techs : compute(puzzle));
}

/**
 * A link or a picture that went to someone, through the share sheet, a
 * copy or a saved file, counts as a share: its kind, the way and the band,
 * never what it said or showed (src/state/telemetry.ts). A closed sheet or
 * a failed copy is not one, and nor is a board whose band is not known.
 */
function countShare(outcome: Sent, what: ShareKind, band: Level | undefined, door?: number): void {
  const via = outcome === 'shared' ? 'sheet' : outcome === 'copied' ? 'copy' : outcome === 'saved' ? 'save' : null;
  if (band && via) useTelemetry.getState().shared(what, via, band, door);
}

/** what the Share dialog shares: the puzzle from its start, or the board as it stands */
type ShareWhat = 'puzzle' | 'position';
/** how it goes: as a link, as text or as a picture */
type ShareHow = 'link' | 'text' | 'picture';

// The icons of the Share dialog's ways, in the family of "Your own
// puzzle"'s (ownIcon): two links of a chain, lines of text, and the
// picture the Photo tile has; and a flag for a result.
const LinkIcon = () =>
  ownIcon(
    <>
      <path d="M10.6 13.4a3.6 3.6 0 0 0 5.1 0l3.2-3.2a3.6 3.6 0 0 0-5.1-5.1l-1.3 1.3" />
      <path d="M13.4 10.6a3.6 3.6 0 0 0-5.1 0l-3.2 3.2a3.6 3.6 0 0 0 5.1 5.1l1.3-1.3" />
    </>
  );
const TextIcon = () => ownIcon(<path d="M4.5 6.5h15M4.5 12h15M4.5 17.5h9" />);
const FlagIcon = () => ownIcon(<path d="M6 21V4M6 5h11.5l-2.6 3.6 2.6 3.6H6" />);

/** the ways, in the order of their tiles */
const WAYS: { how: ShareHow; name: string; icon: () => React.ReactElement }[] = [
  { how: 'link', name: msg('Link'), icon: LinkIcon },
  { how: 'text', name: msg('Text'), icon: TextIcon },
  { how: 'picture', name: msg('Picture'), icon: PhotoIcon }
];

/**
 * The Share dialog, drawn by the New game menu's hand (docs/share.md; the
 * owner, December 2026: "make these two menus prettier and more logical"),
 * two steps on one page, read from top to bottom:
 *
 * - What: a two-way switch, The puzzle (a fresh copy from the start) or My
 *   position (the board as it stands), with one short line for the one
 *   chosen. A board that is solved, or was until an Undo, has no position
 *   to share (it is the solution): My position is there and cannot be
 *   chosen, and the line says why.
 * - How: three tiles, Link, Text and Picture, and under them what belongs
 *   to the one chosen and only that: with Link, "Include techniques" (where
 *   the link can name techniques); with Text, what kind of text it is and,
 *   where the player's marks are partial notes, that the text leaves them
 *   out; with Picture, its preview and its ticks (ShareImage.tsx). Then
 *   the buttons: where the device has a share sheet that takes it
 *   (send.ts, canShareText; for the picture, canSharePicture), Share, the
 *   one filled button, and beside it Copy link, Copy text or Save image;
 *   elsewhere Copy link or Copy text alone, and for the picture Copy image
 *   and Save image.
 *
 * Over both, where a daily or a door was solved on this device, its result
 * line in one tile. A button says "✓ Copied" in its own place for a
 * moment, and is no wider or higher for it (ShareImage.tsx, Said). The
 * dialog keeps its top where it opened, so the switch and the tiles hold
 * still as what stands under them changes.
 *
 * Opened from the hint panel (`withHint`), it shares the hint: it opens on
 * My position and Picture, and the picture draws the hint as the board
 * does, at the walk's frame shown or in full, and names no technique.
 *
 * A link or a picture that goes counts as a share, by kind and way only
 * (countShare); text counts nothing, copied or handed to the sheet.
 */
export function ShareDialog({ onClose, withHint = false }: { onClose: () => void; withHint?: boolean }) {
  const cells = useGame((s) => s.cells);
  const autoCandidates = useGame((s) => s.autoCandidates);
  const markContract = useGame((s) => s.markContract);
  const info = useGame((s) => s.info);
  // the mark question the position's text raised, shown over this dialog
  const asking = useGame((s) => s.contractPrompt && s.contractFor === 'text');
  const answerContract = useGame((s) => s.answerContract);
  const dismissContractPrompt = useGame((s) => s.dismissContractPrompt);
  // a board that is solved, or was until an Undo, is the solution: its
  // position is not shared
  const solvedBoard = useGame((s) => s.won || s.solved);
  const won = useGame((s) => s.won);
  const hideDifficulty = useRatingHidden() && !won;
  const played = useDailyStats((s) => s.played);
  const dailyStats = useDailyStats((s) => s.stats);
  const submitted = useDailyStats((s) => s.submitted);
  // the button that says "✓ Copied", for a moment
  const [said, setSaid] = useState<'' | 'share' | 'copy' | 'result'>('');
  const saidTimer = useRef<ReturnType<typeof setTimeout>>();
  const tell = (button: 'share' | 'copy' | 'result') => {
    setSaid(button);
    clearTimeout(saidTimer.current);
    saidTimer.current = setTimeout(() => setSaid(''), 2000);
  };
  useEffect(() => () => clearTimeout(saidTimer.current), []);
  // whether the link names techniques on HoDoKu’s path. Off every time
  // the dialog opens and never remembered: the names tell the recipient
  // what to look for, which the app otherwise never does unasked, so the
  // sender ticks the box for this link on purpose (docs/online-goals.md)
  const [nameTechs, setNameTechs] = useState(false);
  const t = useT();
  const id = React.useId();
  const shareTechs = useShareTechs(nameTechs ? info?.puzzle : undefined);
  // the hint as the board shows it when the dialog opens: its step, and the
  // walk's frame shown, or none for the full view
  const [hint] = useState(() => {
    const s = useGame.getState();
    if (!withHint || !s.hint || (s.hintStage !== 'full' && s.hintStage !== 'walk')) return null;
    const frames = s.hintStage === 'walk' ? walkFrames(s.hint) : [];
    return { step: s.hint, frame: frames.length ? frames[Math.min(s.walkIndex, frames.length - 1)] : null };
  });
  // the two choices. A hint is drawn on the board as it stands, in a
  // picture: its dialog opens there
  const [what, setWhat] = useState<ShareWhat>(hint ? 'position' : 'puzzle');
  const [chosenHow, setHow] = useState<ShareHow>(hint ? 'picture' : 'link');

  const currentAsString = () =>
    cells.map((c) => (c.given ? String(c.value) : '.')).join('');

  // the game this board is, when it is the one in play (a puzzle pasted
  // with zeros for its empty cells is the same puzzle)
  const known = info?.puzzle.replace(/0/g, '.') === currentAsString() ? info : null;
  // a published daily's address is its day (src/content/dailies.ts), and
  // what its preview says is published with it, so a daily's link carries
  // no hints and names no techniques whatever the box says
  const daily = known?.dailyNo && known.dailyKey ? { no: known.dailyNo, date: known.dailyKey } : undefined;
  // a door of the advent calendar's address is its year and door, the same way
  const counted = countedOf(known);
  const door = counted?.door;
  // A friend receiving the link need not hold this game. The sender can
  // finish a saved door in January, when nobody else can open it afresh.
  const today = useToday();
  const lock = door ? doorLocked(door.year, door.door, today, false) : null;
  const advent = door && counted ? { ...door, date: counted.date, open: !lock } : undefined;
  const how = lock && chosenHow === 'link' ? 'text' : chosenHow;

  // the share address of this puzzle (src/content/share.ts): the path
  // carries the puzzle, so the link previews when pasted into a chat, and
  // the query what the preview says about it (the band, the score and,
  // when the box is ticked, the techniques its path needs). On this
  // origin, so a link copied from the dev server opens there. The puzzle
  // string doubles as the seed: anyone opening this link plays the exact
  // same game
  const shareLink = () =>
    shareUrl(
      {
        lang: t.lang,
        puzzle: currentAsString(),
        level: hideDifficulty ? undefined : known?.level,
        score: hideDifficulty ? undefined : known?.score,
        techs: known && nameTechs ? shareTechs() : undefined,
        daily,
        advent
      },
      window.location.origin
    );
  // the position link additionally carries every entry, pencil mark,
  // exclusion and colour in its fragment — the recipient continues exactly
  // where you are, and the preview still describes the puzzle
  const positionLink = () => `${shareLink()}#s=${encodePosition(cells, autoCandidates)}`;

  const canPosition = !(known && solvedBoard);
  // what is shared: the position only where the board has one to share
  const position = what === 'position' && canPosition;

  // the picture of the board: as it stands, its colours as the board
  // shows them (with the set tracker on, a cell in both sets' colours shows
  // neither; src/ui/Grid.tsx), or the puzzle from its start, its givens
  // alone, which is all a solved board has to show: as it stands it is the
  // solution
  const setTracker = useSettings((s) => s.setTracker);
  const [setA, setB] = useSettings((s) => s.setColors);
  const pictureCells = React.useMemo(
    (): readonly PictureCell[] =>
      position
        ? cells.map((c) => (setTracker && c.colors.includes(setA) && c.colors.includes(setB) ? { ...c, colors: c.colors.filter((k) => k !== setA && k !== setB) } : c))
        : cells.map((c) => ({ given: c.given, value: c.given ? c.value : 0, corner: 0, center: 0, excluded: 0, colors: [] })),
    [cells, position, setTracker, setA, setB]
  );
  // the line under it names the site and, for a game it knows, the level
  // and HoDoKu's rating: by its name, since sudokUI has a rating of its own
  // too, and what is shared is HoDoKu's whatever the player has chosen to
  // see. The name and the number are held together by a no-break space so a
  // narrow dialog never parts them (the preview beside its tick and the PNG
  // alike)
  const footer = !known || hideDifficulty
    ? 'sudokui.app'
    : daily
      ? t('sudokui.app · Daily #{no} · {level} · HoDoKu {score}', { no: daily.no, level: t.level(known.level), score: known.score })
      : door
        ? t('sudokui.app · Advent door {door} · {level} · HoDoKu {score}', { door: door.door, level: t.level(known.level), score: known.score })
        : t('sudokui.app · {level} · HoDoKu {score}', { level: t.level(known.level), score: known.score });
  // the hint is drawn on the board it was given on, never on the puzzle from its start
  const drawn = position ? hint : null;

  // a daily solved on this device, its share line again after the win
  // screen has closed: the one on the board, else today's, from the solve
  // as kept (src/state/dailyStats.ts)
  const todayNo = dailyNumber(today);
  // the door on the board, solved on this device, offers its own line in the daily's place
  const doorNo = door ? adventNo(door.year, door.door) : null;
  const resultNo = doorNo && played[doorNo] ? doorNo : known?.dailyNo && played[known.dailyNo] ? known.dailyNo : todayNo && played[todayNo] ? todayNo : null;
  const resultDoor = resultNo !== null && resultNo === doorNo ? advent : undefined;
  // the day's count changes as others play: the line says it only from
  // the day's numbers asked for now, as the win screen asks for them
  // (nothing about the player in that request), and not from older ones
  const [freshNo, setFreshNo] = useState<number | null>(null);
  useEffect(() => {
    if (!resultNo) return;
    void useDailyStats
      .getState()
      .fetchStats(resultNo)
      .then((s) => s && setFreshNo(resultNo));
  }, [resultNo]);
  // the result's line goes to a person: a phone's share sheet, else the
  // clipboard (send.ts, sendText), and the tile says Copied only when it was
  const shareDailyResult = () => {
    if (!resultNo) return;
    const result = played[resultNo];
    const stats = freshNo === resultNo ? dailyStats[resultNo] : undefined;
    const line = resultDoor ? doorLine(t, resultDoor, result, stats, submitted[resultNo]) : dailyLine(t, resultNo, result, stats, submitted[resultNo]);
    void sendText(line).then((outcome) => {
      // a door's line is a door's share, with its door
      if (resultDoor) countShare(outcome, 'door', result.level, resultDoor.door);
      else countShare(outcome, 'daily', result.level);
      if (outcome === 'copied') tell('result');
    });
  };

  // where this device's share sheet takes a link, and a text: Share stands
  // first there, and Copy beside it
  const sheet = useMemo(() => ({ link: canShareText('url'), text: canShareText('text') }), []);
  // a text on its way: through the sheet, which falls back on the
  // clipboard where it refuses, or to the clipboard. The button says
  // Copied only when it was; text counts nothing either way
  const sendWords = (text: string, via: 'share' | 'copy') =>
    void (via === 'share' ? sendText(text) : copyText(text)).then((outcome) => outcome === 'copied' && tell(via));
  // which button asked for the position's text when the mark question had
  // to be asked first: the answer's tap sends it that way
  const wish = useRef<'share' | 'copy'>('copy');
  // the board as a pencil-mark grid (src/content/textGrid.ts), the text a
  // forum post or a solver on the desk reads, and HoDoKu and SudokuWiki
  // read as complete lists: each cell's list as the solver reads it. Marks
  // whose meaning was never declared ask the mark question first (the
  // store's positionText raises it), and its answer, a tap of its own,
  // sends the text; marks that are notes are left out, and a line says so
  const sendPosition = (via: 'share' | 'copy') => {
    wish.current = via;
    const text = useGame.getState().positionText();
    if (text !== null) sendWords(text, via);
  };
  const answerText = (contract: 'exhaustive' | 'open') => {
    answerContract(contract);
    sendPosition(wish.current);
  };
  // Share and Copy, for the link or the text chosen, straight from the tap:
  // the sheet opens only while the browser still counts it. A link that
  // goes counts as a share of its kind, by the way it went
  const send = (via: 'share' | 'copy') => {
    if (how === 'text') {
      if (position) sendPosition(via);
      else sendWords(currentAsString(), via);
      return;
    }
    const link = position ? positionLink() : shareLink();
    void (via === 'share' ? sendText(link, 'url') : copyText(link)).then((outcome) => {
      countShare(outcome, position ? 'position' : 'puzzle', known?.level, door?.door);
      if (outcome === 'copied') tell(via);
    });
  };
  // the text written with every candidate still open in place of marks
  // that are notes: said under the Text tile, as soon as it is known
  const notesLeftOut = position && !autoCandidates && markContract === 'open' && hasManualMarks(cells);
  // the question goes with the dialog, should it close another way
  useEffect(
    () => () => {
      const s = useGame.getState();
      if (s.contractPrompt && s.contractFor === 'text') s.dismissContractPrompt();
    },
    []
  );
  // another choice: no button still says what became of the last one's press
  const choose = (next: { what?: ShareWhat; how?: ShareHow }) => {
    if (next.what) setWhat(next.what);
    if (next.how) setHow(next.how);
    setSaid('');
  };

  const copiedWords = `✓ ${t('Copied')}`;
  return (
    <>
      {/* while the question is up, Escape closes the question alone */}
      <Modal title={hint ? t('Share this hint') : t('Share this puzzle')} onClose={asking ? () => {} : onClose} icon="🔗" className="share-dialog" keepTop>
        {resultNo && (
          <button type="button" className="own-tile share-result" onClick={shareDailyResult}>
            <FlagIcon />
            <strong>
              <Said
                words={resultDoor ? t('Your result in door {door}', { door: resultDoor.door }) : t('Your result in Daily #{no}', { no: resultNo })}
                told={copiedWords}
                done={said === 'result'}
              />
            </strong>
          </button>
        )}
        <section className="new-section" aria-labelledby={`${id}what`}>
          <h4 className="new-heading" id={`${id}what`}>
            {t('What||the Share dialog’s first choice')}
          </h4>
          <div className="share-what" role="radiogroup" aria-labelledby={`${id}what`} aria-describedby={`${id}line`}>
            <label className="share-half">
              <input type="radio" name={`${id}what`} data-what="puzzle" checked={!position} onChange={() => choose({ what: 'puzzle' })} />
              <span className="share-half-face">{t('The puzzle')}</span>
            </label>
            <label className="share-half">
              <input type="radio" name={`${id}what`} data-what="position" checked={position} disabled={!canPosition} onChange={() => choose({ what: 'position' })} />
              <span className="share-half-face">{t('My position')}</span>
            </label>
          </div>
          {/* Reserve the tallest description so changing the selection never moves the controls. */}
          <p className="new-note share-line" id={`${id}line`}>
            <span className={position ? 'unseen' : undefined}>
              {canPosition
                ? t('A fresh copy, from the start')
                : t('A fresh copy, from the start. A solved board has no position to share: it would give the solution away')}
            </span>
            {canPosition && (
              <>
                <span className={position && how === 'link' ? undefined : 'unseen'}>
                  {t('Anyone with the link sees your entries, marks, colours, excluded candidates and Auto candidates setting.')}
                </span>
                <span className={position && how !== 'link' ? undefined : 'unseen'}>{t('As it stands: your entries, marks and colours')}</span>
              </>
            )}
          </p>
        </section>
        <section className="new-section" aria-labelledby={`${id}how`}>
          <h4 className="new-heading" id={`${id}how`}>
            {t('How||the Share dialog’s second choice')}
          </h4>
          <div className="share-ways" role="radiogroup" aria-labelledby={`${id}how`}>
            {WAYS.map(({ how: way, name, icon: Icon }) => (
              <label key={way} className="share-way">
                <input type="radio" name={`${id}how`} data-how={way} disabled={way === 'link' && !!lock} checked={how === way} onChange={() => choose({ how: way })} />
                <span className="own-tile">
                  <Icon />
                  <strong>{t(name)}</strong>
                </span>
              </label>
            ))}
          </div>
          {lock && <p className="new-note" role="status">{lock}</p>}
          {/* what belongs to the way chosen, and only that */}
          <div className="share-own" data-way={how}>
            {how === 'link' && known && !daily && !door && (
              <label className="tick-row share-needs">
                <input type="checkbox" checked={nameTechs} onChange={(e) => setNameTechs(e.target.checked)} />
                <span className="setting-text">
                  <span>{t('Include techniques')}</span>
                  <small>{t('The preview may reveal techniques from HoDoKu’s solution. This can spoil the puzzle for the recipient.')}</small>
                </span>
              </label>
            )}
            {how === 'text' && (
              <div className="new-foot">
                <p className="new-note">
                  {position
                    ? rich(t('{name}: a pencil-mark grid, the text solvers paste on the forums'), { name: <strong>{t('Position as text')}</strong> })
                    : rich(t('{name}: 81 characters, a dot for each empty cell'), { name: <strong>{t('Puzzle string')}</strong> })}
                </p>
                {notesLeftOut && (
                  <p className="new-note" role="status">
                    {t('You said your pencil marks are partial notes, so the text leaves them out and lists every candidate still open in each empty cell.')}
                  </p>
                )}
              </div>
            )}
            {how === 'picture' && drawn && (
              <p className="new-note">{t('A picture of your board with the hint drawn as you see it, without the step numbers on its arrows or the name of the technique.')}</p>
            )}
          </div>
          <ShareImage
            cells={pictureCells}
            autoCandidates={position && autoCandidates}
            step={drawn?.step}
            frame={drawn?.frame}
            footer={footer}
            name={drawn ? 'sudokui-hint.png' : 'sudokui-board.png'}
            shown={how === 'picture'}
            onSent={(outcome) => countShare(outcome, 'image', known?.level, door?.door)}
          />
          {how !== 'picture' && (
            <div className="share-acts">
              {sheet[how] && (
                <button type="button" className="aim-find" onClick={() => send('share')}>
                  <Said words={t('Share')} told={copiedWords} done={said === 'share'} />
                </button>
              )}
              <button type="button" className={sheet[how] ? 'aim-find quiet' : 'aim-find'} onClick={() => send('copy')}>
                <Said words={how === 'link' ? t('Copy link') : t('Copy text')} told={copiedWords} done={said === 'copy'} />
              </button>
            </div>
          )}
        </section>
      </Modal>
      {asking && <ContractDialog asked="text" onAnswer={answerText} onClose={dismissContractPrompt} />}
    </>
  );
}

/**
 * Which game to keep: a game chosen in the app would open over one under
 * way while another waits in the one slot, and both hold real work
 * (gameStore.ts, whichToKeep). Nothing has opened yet and nothing goes until
 * the player has said which stays; Cancel, the ✕, Escape and a click beside
 * the dialog leave both games, and the dialog under this one, as they were.
 * Each game is named as the notes name it (a hidden level or rating is told
 * nowhere here either), with where it is and how long it was played, which
 * tells two of one name apart.
 */
export function KeepGameDialog({ ask, onAnswer }: { ask: KeepAsk; onAnswer: (keep: Keep | null) => void }) {
  const t = useT();
  const custom = useGame((s) => s.custom);
  const both = [ask.board, ask.slot];
  const facts = (g: SetAside, where: string) => {
    const { seconds } = workIn(g);
    const typed = g.custom ? g.cells.filter((c) => c.value).length : 0;
    return [
      where,
      typed > 0 && t(typed === 1 ? '{n} digit typed in' : '{n} digits typed in', { n: typed }),
      // (a puzzle being typed in has the playing time of the game behind it)
      (!g.custom || seconds > 0) && t('{time} played', { time: clockOf(seconds) })
    ]
      .filter(Boolean)
      .join(' · ');
  };
  // the second half of a double click or a double tap on a level lands here,
  // as the question comes up under the pointer: it answers nothing, since an
  // answer lets a game go (send.ts, secondHalf). Nor does it cancel, where
  // it lands on Cancel, the ✕ or beside the dialog: the question would be
  // gone before it was seen, and the level look dead. Escape brings no
  // click, and always cancels
  const opened = useRef<Press>({ at: performance.now(), count: 1 });
  const press = (keep: Keep | null) => (e?: React.MouseEvent) => {
    if (e && secondHalf(opened.current, { timeStamp: e.nativeEvent.timeStamp, detail: e.detail }, e.detail === 0)) return;
    onAnswer(keep);
  };
  const choice = (keep: Keep, g: SetAside, where: string) => (
    <button className="level-btn" onClick={press(keep)}>
      <strong>{t('Keep {game}', { game: nameAmong(g, both) })}</strong>
      <span>{facts(g, where)}</span>
    </button>
  );
  return (
    <Modal title={t('Which game do you want to keep?')} className="keep-dialog" onClose={press(null)}>
      <p className="dialog-note">
        {t('Only one game can wait while you play another. The one you do not keep is lost.')}
      </p>
      <div className="level-list">
        {choice('board', ask.board, custom && !ask.board.custom ? t('Behind the puzzle you are typing in') : t('On the board now'))}
        {choice('slot', ask.slot, t('Set aside earlier'))}
      </div>
      <p className="dialog-note">{t('{cancel} leaves both as they are.', { cancel: t('Cancel') })}</p>
      <div className="hint-actions">
        <button className="ghost" onClick={press(null)}>
          {t('Cancel')}
        </button>
      </div>
    </Modal>
  );
}

export function GeneratingDialog({
  label,
  attempts,
  onCancel,
  secret = false
}: {
  label: GenRequest;
  attempts: number;
  onCancel: () => void;
  /** the level is not to be told (Surprise me) */
  secret?: boolean;
}) {
  const t = useT();
  const heading =
    label.kind === 'tech'
      ? t('Generating {name} practice', { name: t.tech(label.tech) })
      : secret
        ? t('Generating a surprise puzzle')
        : t('Generating {level} puzzle', { level: t.level(label.level) });
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-label={heading}>
        <h3>{heading}…</h3>
        <div className="spinner" />
        <p className="dialog-note">
          {attempts > 0
            ? t(attempts === 1 ? '{n} puzzles examined||one puzzle' : '{n} puzzles examined', { n: t.num(attempts) })
            : t('Searching for a matching puzzle')}
        </p>
        <div className="hint-actions">
          <button className="ghost" onClick={onCancel}>{t('Cancel')}</button>
        </div>
      </div>
    </div>
  );
}

/**
 * The ordinal of a count of solves in a language: 3rd; Norwegian and
 * German 3.; Spanish 3.ª, the sentence counting partidas (feminine, so one
 * form for every number); French 1re, 3e, counting parties (feminine too)
 */
const ordinal = (n: number, lang: Lang) => {
  if (lang === 'nb' || lang === 'de') return `${n}.`;
  if (lang === 'es') return `${n}.ª`;
  if (lang === 'fr') return n === 1 ? '1re' : `${n}e`;
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
};
const clock = (ms: number) => {
  const secs = Math.floor(ms / 1000);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
};

export function VictoryDialog({
  onNewGame,
  onDaily,
  onClose,
  onAnother,
  onRecord,
  onSettings,
  onWhy
}: {
  onNewGame: () => void;
  /** open today's daily (src/ui/links.ts, startDaily): offered after any other game won, until today's is solved on this device */
  onDaily?: () => void;
  onClose: () => void;
  /** open Why sudokUI?: a quiet link under the buttons, never more */
  onWhy?: () => void;
  /** start a fresh practice puzzle for the same technique */
  onAnother?: () => void;
  /** open Learn's practice list at the player's record */
  onRecord?: () => void;
  /** open Settings, where the plays-counting switch is */
  onSettings?: () => void;
}) {
  const info = useGame((s) => s.info);
  const assisted = useGame((s) => s.assisted);
  const boardSave = useAppStatus((s) => s.boardSave);
  const progressUnsaved = useAppStatus((s) => s.statsUnsaved || s.ratingUnsaved);
  // the solution handed over during play: the solve's own, as recorded
  // (gameStore.ts, winClock), whatever was studied since
  const untimed = useGame((s) => s.untimed);
  const elapsedMs = useGame((s) => s.elapsedMs);
  // fireworks and confetti, unless Settings switched them off (settings.ts, celebrate)
  const smooth = useSettings((s) => s.buttonStyle === 'smooth');
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const celebrate = useSettings((s) => s.celebrate) && !reduced;
  const [replay, setReplay] = useState(0);
  const [more, setMore] = useState(false);
  const moreId = React.useId();
  const practiceFound = useGame((s) => s.practiceFound);
  const game = useStats((s) => s.game);
  // moves of the solve still being credited in the worker (stats.ts)
  const creditsDue = useStats((s) => s.pending > 0);
  // the player's record, of every device it was brought in from, where they want to see it (You, Show my progress)
  const { bands, dailyDays } = useProgress();
  const shows = useSettings((s) => s.showProgress);
  // the rating as the player saw it: their own without uniqueness when they do not use it
  const shown = useShownRating();
  const own = useOwnRating(useShowsOwnRating() ? info?.puzzle : undefined);
  /** the dialog opened before sudokUI's own number was known: hidden until now, say */
  const waited = useRef(own?.state === 'waiting');
  const [copied, setCopied] = useState(false);
  const t = useT();
  const ownText = own && ownRatingText(own, t);
  // what this solve came to for the player's own rating, where they keep one
  const history = useRatingHistory();
  const keeps = useShowsYourRating();
  const you = useYourRating();
  const came = keeps && info ? freshCredit(history, info.puzzle) : null;
  const cameLine =
    came === 'none'
      ? assisted
        ? t('It does not count for your rating, because of the help it had.')
        : t('You had help with this puzzle earlier, so it does not count for your rating.')
      : came === 'again'
      ? t('You have finished this puzzle before, as it is or turned round, so it does not count for your rating again.')
      : came === 'begun'
      ? t('This game started with entries or pencil marks already in place, so it does not count toward your rating.')
      : came === 'beyond'
      ? t('This puzzle is beyond the sudokUI rating, so it does not count for your rating.')
      : came &&
        t(
          came.alone
            ? 'It counts as {n} for your rating.'
            : assisted
            ? 'With the help you had, it counts as {n} for your rating.'
            : // the help was another time: the line above says this solve had none
              'You had help with this puzzle earlier, so it counts as {n} for your rating.',
          { n: points(came.credit) }
        ) +
        (came.first !== null
          ? ` ${t('Your rating is here: about {n}.', { n: points(came.first) })}`
          : // until the first number: how far there is to it
          you?.number === null && !you.waiting
          ? ` ${t('So far: {n} of {total}.', { n: you.finished, total: TOLD_FROM })}`
          : '');
  // the title this puzzle reached, if it did: one line, for the highest of them
  const reached = came && typeof came === 'object' ? came.title : null;
  const titleLine =
    reached !== null &&
    came &&
    typeof came === 'object' &&
    // (a tester can have one from the first rule, before there was a number)
    (came.first === null || history.title !== null ? t('New title: {title}', { title: titleNames(t)[reached] }) : t('Your first title: {title}', { title: titleNames(t)[reached] }));
  /** known as the dialog opened: read out with it, else said when it comes */
  const cameFirst = useRef(!!cameLine);
  const titleFirst = useRef(!!titleLine);
  // the player's local date, kept current: a day still to come opens Send at its midnight
  const today = useToday();
  // a published daily's global statistics (src/state/dailyStats.ts):
  // fetched when the screen opens; the player's own time goes in only
  // when the player asks, and only from an unassisted solve. A door of the
  // advent calendar has its own, the same way, under its own number
  const counted = countedOf(info);
  const door = counted?.door;
  const dailyNo = counted?.no;
  const stats = useDailyStats((s) => (dailyNo ? s.stats[dailyNo] : undefined));
  const submittedSecs = useDailyStats((s) => (dailyNo ? s.submitted[dailyNo] : undefined));
  // on its way, or waiting for the connection, whether the button or the
  // switch sent it (gameStore.ts, recordDaily)
  const inFlight = useDailyStats((s) => (dailyNo ? !!s.inFlight[dailyNo] : false));
  const waiting = useDailyStats((s) => (dailyNo ? !!s.pending[dailyNo] : false));
  const autoSend = useSettings((s) => s.autoSendDaily);
  // the day's solve as the device keeps it: the first, so for a daily
  // solved again it may be another than this (gameStore.ts, recordDaily)
  const kept = useDailyStats((s) => (dailyNo ? s.played[dailyNo] : undefined));
  // whether this game's solve is that one (recordDaily)
  const dailyKept = useGame((s) => s.dailyKept);
  // help was used on the day before it was solved here: it keeps it, and
  // nothing of it goes in (gameStore.ts, keepHelp)
  const helped = useDailyStats((s) => (dailyNo ? keepsHelp(s, dailyNo) : false));
  // today's daily, one tap from a win (the owner's asking of 25 November
  // 2026): after any other game but a practice one, while today's has not
  // been solved on this device
  const todayNo = dailyNumber(today);
  const todaySolved = useDailyStats((s) => (todayNo ? !!s.played[todayNo] : true)) || dailyDays.includes(today);
  // solved elsewhere before, says a copy brought in: no time goes in from here
  const stopped = useStopped(dailyNo);
  const [sent, setSent] = useState<SubmitOutcome | 'sending' | null>(null);
  const [statsFailed, setStatsFailed] = useState(false);
  useEffect(() => {
    if (!dailyNo) return;
    setStatsFailed(false);
    void useDailyStats
      .getState()
      .fetchStats(dailyNo)
      .then((s) => {
        if (!s) setStatsFailed(true);
      });
  }, [dailyNo]);
  // the plays counted (src/state/telemetry.ts): one line, the first time
  // only, pointing at the switch in Settings and at what is sent
  const countPlays = useSettings((s) => s.countPlays);
  const [askCount] = useState(
    () => !useSettings.getState().countPlays && !useSettings.getState().countPlaysAsked && !useSettings.getState().dontCount
  );
  useEffect(() => {
    if (askCount) useSettings.getState().set({ countPlaysAsked: true });
  }, [askCount]);
  // Android's call for testers: after the fifth finished puzzle, and now and then
  const asksTesters = !askCount && !info?.practiceTech && asksAfter(solvesOf(bands).solved) && showTestersNote(testerSigns());
  // the title and the rating, offered once to a player with HoDoKu's score on the board. It
  // waits for a win with nothing else to ask and everything saved (it says that they are kept on
  // this device), and once there it stays until this screen closes
  const offers = useOffersRating();
  const offered = useRef(false);
  if (offers && !askCount && !asksTesters && !info?.practiceTech && !boardSave && !progressUnsaved) offered.current = true;
  // a dialog as every other: focus in, Tab kept inside, Escape as Admire
  // the grid (the backdrop takes no tap, so a stray one cannot close it)
  const { ref, onTab } = useDialog(onClose);
  const summaryId = React.useId();
  if (!info || !shown) return null;
  const secs = Math.floor(elapsedMs() / 1000);
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, '0');
  // with sudokUI's own number where the player has chosen it (Settings, Rating); the level is HoDoKu's either way
  const resultLine = (time?: string) =>
    ownText
      ? t('{level} · sudokUI rating {score} · {time}', { level: t.level(shown.level), score: time ? ownText.words : ownText.short, ...(time && { time }) })
      : t('{level} · HoDoKu rating {score} · {time}', { level: t.level(shown.level), score: shown.score, ...(time && { time }) });
  // a number still being worked out is left out of what is read as the dialog opens, and said when it comes (below)
  const ownDue = own?.state === 'waiting';
  const summaryLine = ownDue ? `${t.level(shown.level)} · ${mm}:${ss}` : resultLine(`${mm}:${ss}`);
  // whether this time counts (src/state/timing.ts): not for a practice
  // game or one opened part-way through, which compare with nothing, nor
  // for a solve the solution was handed over for. Every one is a finish
  const why = untimedWhy(info, untimed);
  const timedSolve = why === null;
  // what the player did, technique by technique (docs/technique-stats.md),
  // once every move of the solve is credited: the line is then the
  // solve's whole tally, the same on every win screen of that solve
  const summary = creditsDue ? '' : gameSummary(game);
  const band = info.practiceTech || !shows ? null : bands[shown.level];
  // the timed record alone (stats.ts): a best kept before it, which may be
  // a walkthrough's, is never beaten or matched here
  const timedBand = timedOf(band ?? undefined);
  const newBest = timedSolve && timedBand.solves > 1 && timedBand.bestMs === elapsedMs();
  const streak = info.dailyKey && shows ? dailyStreak(dailyDays) : 0;
  const practiceName = info.practiceTech ? t.tech(info.practiceTech) : '';
  // found, hinted or passed by. While a move of the solve is still being
  // credited the line waits, as the summary does: the credit may be the
  // one that names the technique (gameStore.ts, practised), and the line
  // must not say it was passed by and then take that back. The number of
  // finds is the bar's alone (App.tsx): the tally under this line counts
  // moves by their credit, and a count of instances over it would read
  // as a contradiction ("12 times" over "16 × Naked Single")
  const practiceLine = info.practiceTech
    ? practiceFound
      ? `🎯 ${t('You found the {name} yourself', { name: practiceName })}`
      : creditsDue
        ? null
        : game.hinted[info.practiceTech]
          ? t('The {name} came from a hint. Next time, look for it first', { name: practiceName })
          : t('You solved it without playing the {name}. Next time, look for it first', { name: practiceName })
    : null;

  // a game opened from a challenge link (?vs=, src/content/share.ts): how
  // this time stands against the challenger's, to the second. A time that
  // does not count settles nothing
  const challengeVars = info.challenge ? { theirs: clockOf(info.challenge), time: `${mm}:${ss}` } : null;
  const challengeBeaten = timedSolve && !!info.challenge && secs < info.challenge;
  const challengeLine = !challengeVars
    ? null
    : !timedSolve
      ? t('Challenge not counted: {theirs} to beat, and this solve is untimed', challengeVars)
      : challengeBeaten
      ? `🏆 ${t('Challenge beaten: {theirs} to beat, you took {time}', challengeVars)}`
      : secs === info.challenge
        ? t('Challenge tied: {theirs} to beat, you took {time}', challengeVars)
        : t('Challenge missed: {theirs} to beat, you took {time}', challengeVars);

  // this time once it is in among the day's: the screen says so, and
  // nothing of where it stands, at any count (the times stay on the
  // server, worker/daily.ts; the day's count and, from ten, its coarse
  // typical time are the line above)
  const timeIn = submittedSecs !== undefined && !!stats;
  // the server takes a time for a day up to a week on; after that the day
  // is closed and the win screen does not offer what would be refused (a
  // door: on its day and up to a week late, until 31 December). A copy of
  // a day still to come (tomorrow's daily kept from before the lock, a
  // clock gone back) offers nothing either, and says when it can go; the
  // screen follows the date while open (useToday)
  const when = counted ? countedWhen(counted, today) : 'open';
  const closed = when !== 'open';
  // a daily solved before on this device: that solve stays the day's
  // result, so this one is not offered for everyone's times; the first
  // one's is, if it was unassisted and never went in (keptResultOf). This
  // solve undone and solved again is still the day's own; a save from
  // before the game said so tells it by its time
  const before = kept && !(dailyKept ?? (kept.seconds === secs && kept.assisted === assisted)) ? kept : null;
  const keptResult = before && counted && !closed && !helped && !stopped && submittedSecs === undefined ? keptResultOf(counted.no, before, info.solution) : null;

  // the player's time for the daily, sent when asked (src/state/dailyStats.ts):
  // the same result the switch sends by itself (gameStore.ts, dailyResultOf),
  // or for a daily solved again the first solve's
  const sendDaily = async () => {
    const result = before ? keptResult : dailyResultOf(useGame.getState());
    if (!result) return;
    setSent('sending');
    setSent(await useDailyStats.getState().submit(result));
  };

  const sendTimeButton = (
    <button className="daily-send" onClick={sendDaily}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 19v-5h3v5zM10.5 19V5h3v14zM17 19V9h3v10z" />
      </svg>
      {t('Send my time')}
    </button>
  );

  // same-puzzle challenge (src/content/resultShare.ts): the share address
  // of this grid, which previews in a chat and names the band and the
  // score, with this time as the one to beat and the help said in words.
  // Never the techniques: a challenge is about the time, and their names
  // would tell the challenged what to look for (the Share dialog names
  // them only when asked). A daily's or a door's text is the spoiler-free
  // line of docs/online-goals.md (dailyLine), from the result the device
  // keeps (for a daily solved again, the first solve). A time that does
  // not count (timing.ts) shares the puzzle alone: the button says Share
  // puzzle
  const keptOrThis = kept ?? (counted ? { date: counted.date, level: info.level, score: info.score, seconds: secs, assisted, ...(untimed ? { untimed: true } : {}) } : undefined);
  // A door can stay playable long after its last day for sending a time.
  const canChallenge = !door || doorOpen(door.year, door.door, today);
  const share = resultShare(t, {
    info,
    secs,
    assisted,
    untimed,
    kept: keptOrThis,
    door: door && counted ? { ...door, date: counted.date, open: canChallenge } : undefined,
    stats,
    submitted: submittedSecs
  });
  const shareResult = () => {
    const text = share.text;
    // to a friend: a phone's share sheet, else the clipboard (src/ui/send.ts)
    void sendText(text).then((outcome) => {
      // a door's line is a door's share, with its door
      if (door && counted) countShare(outcome, 'door', info.level, door.door);
      else countShare(outcome, info.dailyNo ? 'daily' : share.puzzleOnly ? 'puzzle' : 'challenge', info.level);
      if (outcome !== 'copied') return;
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="modal-backdrop solved-backdrop">
      {celebrate && <Fireworks key={replay} smooth={smooth} level={shown.level} />}
      {celebrate && !smooth && (shown.level === 'Unfair' || shown.level === 'Extreme') && (
        <div className="confetti" key={`paper-${replay}`} aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <i key={i} style={{ '--n': i } as React.CSSProperties} />
          ))}
        </div>
      )}
      <div
        ref={ref}
        tabIndex={-1}
        className={celebrate ? 'modal victory party' : 'modal victory'}
        role="dialog"
        aria-modal="true"
        aria-label={t('Puzzle solved')}
        aria-describedby={[summaryId, cameFirst.current && `${summaryId}you`, titleFirst.current && `${summaryId}title`].filter(Boolean).join(' ')}
        onKeyDown={onTab}
      >
        <button className="close-btn" type="button" onClick={onClose} aria-label={t('Close dialog')}>✕</button>
        {smooth && (
          <svg className="solved-seal" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="21" stroke="currentColor" strokeWidth="1.5" fill="none" />
            <path d="M21 32l8 8 15-17" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path fill="currentColor" d="M12 3Q13 11 21 12 13 13 12 21 11 13 3 12 11 11 12 3ZM51 41Q52 48 59 49 52 50 51 57 50 50 43 49 50 48 51 41Z" />
          </svg>
        )}
        <h3>{t('Solved!')}{celebrate && !smooth && ' 🎉'}</h3>
        <p className="solve-result" data-untimed={why || undefined}>
          {rich(softHyphens(heldDots(resultLine())), {
            time: <strong>{mm}:{ss}</strong>
          })}
        </p>
        {/* what a screen reader says as the dialog opens: the same line,
            with the word whole rather than with its soft hyphens */}
        <span id={summaryId} hidden>
          {summaryLine}
        </span>
        {/* what comes after that, each in a place of its own, so that neither is said twice */}
        {ownText && (
          <span className="sr-only" role="status">
            {waited.current && !ownDue && t('sudokUI {score}', { score: ownText.words })}
          </span>
        )}
        {keeps && (
          <>
            <span className="sr-only" role="status">
              {!cameFirst.current && cameLine && (own ? cameLine : `${t('Your sudokUI rating')} · ${cameLine}`)}
            </span>
            <span className="sr-only" role="status">
              {!titleFirst.current && titleLine}
            </span>
          </>
        )}
        <p className={assisted || why === 'partWay' ? 'solve-assisted' : 'solve-clean'}>
          {/* a restart is suggested for a puzzle of the player's own alone: a
              daily and a door keep their help (gameStore.ts, keepHelp), as
              the lines on everyone's times below say */}
          {why === 'solution'
            ? // the finish reason: the solution was handed over during play
              counted
              ? t('Untimed: the solution was shown during play, so this time is kept out of records and challenges')
              : t('Untimed: the solution was shown during play, so this time is kept out of records and challenges. Restart the puzzle for a timed run')
            : why === 'partWay'
            ? t('You started partway through this puzzle. Your finish counts, but the time stays out of records and challenges.')
            : assisted
            ? info.practiceTech && useSettings.getState().practiceFastForward
              ? t("Solved with assistance: a practice puzzle that jumps to its technique counts as help. For an unassisted run, switch off '{setting}' in Settings", {
                  setting: t('Jump to the technique')
                })
              : counted
              ? t('Solved with assistance')
              : came && typeof came === 'object'
              ? t('Solved with assistance. Only your first finish counts for your rating.')
              : t('Solved with assistance. Restart the puzzle for an unassisted run')
            : info.opening && !info.practiceTech
            ? t('Solved with imported pencil marks.')
            : t('Unassisted solve: no help, every mark your own')}
        </p>
        {boardSave && <p className="solve-assisted" role="status">{t('Could not save this game. Closing or reloading may lose your moves.')}</p>}
        {progressUnsaved && <p className="solve-assisted" role="status">{t('Some progress could not be saved. Save a copy in You before closing this page.')}</p>}
        {cameLine && <p className="solve-record" id={`${summaryId}you`}>{!own && <strong>{t('Your sudokUI rating')} · </strong>}{cameLine}</p>}
        {titleLine && reached !== null && (
          <button type="button" className={celebrate ? 'new-title party' : 'new-title'} aria-label={nameIfBroken(titleLine)} onClick={() => openYou('rating')}>
            <TitleIcon title={reached} />
            <span>{softHyphens(titleLine)}</span>
          </button>
        )}
        {titleLine && <span id={`${summaryId}title`} hidden>{titleLine}</span>}
        {offered.current && <RatingOffer told={!!titleLine} />}
        {practiceLine && <p className={practiceFound ? 'solve-clean' : 'solve-assisted'}>{practiceLine}</p>}
        {challengeLine && <p className={challengeBeaten ? 'solve-clean' : 'solve-assisted'}>{challengeLine}</p>}
        {(summary || creditsDue) && (
          <details className="solve-details">
            <summary>{t('Solve details')}</summary>
            {summary ? (
              <p className="solve-summary" title={t('Every move of your own is credited with the easiest technique that justifies it')}>
                {summary}
              </p>
            ) : <span role="status">{t('Loading…')}</span>}
          </details>
        )}
        {band && band.solves > 1 && (
          <p className="solve-record">
            {newBest
              ? t('Your {nth} {level} solve, a new best', { nth: ordinal(band.solves, t.lang), level: t.level(shown.level) })
              : timedSolve && timedBand.solves > 1
                ? t('Your {nth} {level} solve; best {time}', {
                    nth: ordinal(band.solves, t.lang),
                    level: t.level(shown.level),
                    time: clock(timedBand.bestMs)
                  })
                : // no timed best to stand against: the finish alone
                  t('Your {nth} {level} solve', { nth: ordinal(band.solves, t.lang), level: t.level(shown.level) })}
          </p>
        )}
        {streak > 1 && <p className="solve-record">🔥 {t('Daily streak: {n} days', { n: streak })}</p>}
        {counted && (
          <div className="daily-stats">
            <p className="solve-record">
              {stats
                ? (fieldLine(t, stats) ??
                  (door
                    ? t('Nobody has sent in a time for this door yet')
                    : t('Nobody has sent in a time for this daily yet')))
                : statsFailed
                  ? t('Global times are unavailable right now')
                  : t('Fetching everyone’s times…')}
            </p>
            {timeIn ? (
              <>
                {/* a daily solved again: the results hold the time sent first */}
                {submittedSecs !== undefined && submittedSecs !== secs && (
                  <p className="dialog-note">{t('The time in the results is the first one you sent, {time}.', { time: clockOf(submittedSecs) })}</p>
                )}
                <p className="solve-clean">🌍 {t('Your time is in')}</p>
                {stats && stats.count < PUBLIC_FROM && (
                  <p className="dialog-note">{t('A typical time appears after ten submissions and updates every ten more. Individual times stay private')}</p>
                )}
                {/* one tap of consent, then automatic: off until the player
                    turns it on, here or in Settings (src/state/settings.ts);
                    the dailies' alone: a door's time goes only by Send */}
                {!door && (
                <label className="setting-row daily-auto">
                  <span className="setting-text">
                    <span>{t('Send my daily times automatically')}</span>
                    <small>{t('After each unassisted daily, your time goes in by itself, as if you had tapped Send. You can turn it off here or in Settings')}</small>
                  </span>
                  <button
                    role="switch"
                    aria-checked={autoSend}
                    className={`switch ${autoSend ? 'on' : ''}`}
                    onClick={() => useSettings.getState().set({ autoSendDaily: !autoSend })}
                  >
                    <span className="knob" />
                  </button>
                </label>
                )}
              </>
            ) : sent === 'sending' || inFlight ? (
              <p className="solve-assisted">{t('Sending your time…')}</p>
            ) : sent === 'offline' || sent === 'unavailable' || waiting ? (
              <p className="solve-assisted">{t('Your time goes in the next time you open the app online')}</p>
            ) : sent === 'refused' ? (
              <p className="solve-assisted">{t('Your time was not accepted')}</p>
            ) : keptResult && before ? (
              <>
                <p className="solve-assisted">
                  {door
                    ? t('You solved this door before, in {time}. That time is the one that goes in.', { time: clockOf(before.seconds) })
                    : t('You solved this daily before, in {time}. That time is the one that goes in.', { time: clockOf(before.seconds) })}
                </p>
                {sendTimeButton}
              </>
            ) : before?.assisted ? (
              // the first solve had help, and so has every replay of it, one
              // without any of its own too: this says why
              <p className="solve-assisted">
                {door
                  ? t('You solved this door before with help, in {time}. A door keeps the help used on it, so that solve stays your result.', { time: clockOf(before.seconds) })
                  : t('You solved this daily before with help, in {time}. A daily keeps the help used on it, so that solve stays your result.', { time: clockOf(before.seconds) })}
              </p>
            ) : before ? (
              <p className="solve-assisted">
                {door
                  ? t('You solved this door before, in {time}. That solve stays your result.', { time: clockOf(before.seconds) })
                  : t('You solved this daily before, in {time}. That solve stays your result.', { time: clockOf(before.seconds) })}
              </p>
            ) : assisted || helped ? (
              // before the day's own window: open or closed, the help is why
              // (helped alone: solved in a tab still on a build from before
              // help was kept, over a restart that cleared it there)
              <p className="solve-assisted">
                {door
                  ? t('A door keeps the help used on it, so this time stays out of everyone’s times. Your calendar still marks it as solved')
                  : shows
                  ? t('A daily keeps the help used on it, so this time stays out of everyone’s times. Your solve still counts for the day and your streak')
                  : t('A daily keeps the help used on it, so this time stays out of everyone’s times. Your solve still counts for the day')}
              </p>
            ) : when === 'closed' ? (
              <p className="solve-assisted">{door ? t('This door is closed for new times') : t('This daily is closed for new times')}</p>
            ) : when === 'soon' && counted ? (
              <p className="solve-assisted">{t('{opens}. Its time can be sent then.', { opens: lockedLine(counted.date, today, door?.door) })}</p>
            ) : stopped ? (
              <p className="solve-assisted">
                {door
                  ? t('This door was already solved in the copy you brought in, so this time stays out of everyone’s times.')
                  : t('This daily was already solved in the copy you brought in, so this time stays out of everyone’s times.')}
              </p>
            ) : sendTimeButton}
          </div>
        )}
        <div className="hint-actions win-main">
          <button className="ghost" onClick={onClose}>{t('Admire the grid')}</button>
          {info.practiceTech && onAnother
            ? <button onClick={onAnother}>{t('Another {name}', { name: practiceName })}</button>
            : <button onClick={onNewGame}>{t('New game')}</button>}
        </div>
        <div className="win-more">
          <button onClick={shareResult}>{copied ? t('Copied') : !canChallenge ? t('Share') : share.puzzleOnly ? t('Share puzzle') : t('Challenge a friend')}</button>
          <button className="win-toggle" aria-expanded={more} aria-controls={moreId} onClick={() => setMore(!more)}>
            {t('More options')}
          </button>
        </div>
        <div className="win-more win-options" id={moreId} hidden={!more}>
          {info.practiceTech && onAnother && <button onClick={onNewGame}>{t('New game')}</button>}
          {onDaily && !info.practiceTech && info.dailyKey !== today && !todaySolved && (
            <button onClick={onDaily}>{t('Today’s daily')}</button>
          )}
          {onRecord && shows && <button onClick={onRecord}>{t('Your record')}</button>}
          {celebrate && <button onClick={() => setReplay(n => n + 1)}>{t('Replay fireworks')}</button>}
          {onWhy && <button onClick={onWhy}>{WHY[t.lang].name}</button>}
        </div>
        {askCount && !countPlays && (
          <p className="dialog-note count-note">
            {rich(
              t('Plays are counted without identifying anyone, online only. To count yours offline too, turn on “{setting}” in {settings}.'),
              {
                setting: t('Help count plays, including offline ones'),
                settings: onSettings ? (
                  <button type="button" onClick={onSettings}>
                    {t('Settings')}
                  </button>
                ) : (
                  t('Settings')
                )
              }
            )}{' '}
            <a href={`${t.lang === 'en' ? '' : `/${t.lang}`}${PRIVACY_URL}`} target="_blank" rel="noreferrer">
              {t('What is sent')}
            </a>
          </p>
        )}
        {/* last, under everything the win has to say (testersNote.tsx) */}
        {asksTesters && !titleLine && <TestersNote win />}
      </div>
    </div>
  );
}

/** what Tab can land on inside a dialog */
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';

/**
 * What makes a dialog a dialog, for Modal and the win screen: Escape closes
 * it (capture phase, so the app's own Escape handling, clearing the
 * selection, doesn't also fire), and only the top one: a question raised
 * over Settings closes alone (every open dialog listens on the window, so
 * each asks whether it is the last one on the page, the one painted on
 * top); focus moves into it when it opens, so a screen reader says what
 * opened, and goes back where it was when it closes, or to the board when
 * that is gone; and Tab stays inside, past the last control wrapping to the
 * first, so nothing behind it can be reached or opened. Returns the
 * dialog's ref and its keydown handler.
 */
function useDialog(onClose: () => void, onEscape?: () => boolean) {
  const ref = React.useRef<HTMLDivElement>(null);
  // before the dialog is painted: one that waited for its code (Learn, the first time) was seen a moment before it heard Escape
  React.useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // a page that does not hold the play is a view: nothing behind its cover acts (src/state/play.ts)
      if (e.code === 'Escape' && play.acts()) {
        e.stopPropagation();
        const open = document.querySelectorAll('.modal[role="dialog"]');
        if (open[open.length - 1] !== ref.current) return;
        if (!onEscape?.()) onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, onEscape]);

  React.useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    return () => {
      // (a dialog that opened with nothing focused, the win screen after a
      // reload among them, found the page itself: the board is the place)
      // An opener that has gone meanwhile, or is out of sight since the
      // window or the phone was turned, leaves the dialog it stood in
      const behind = Array.from(document.querySelectorAll<HTMLElement>('.modal[role="dialog"]')).pop();
      for (const back of [opener === document.body ? null : opener, behind, document.querySelector<SVGElement>('svg.board')]) {
        back?.focus?.({ preventScroll: true });
        if (back && document.activeElement === back) break;
      }
    };
  }, []);
  const onTab = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !ref.current) return;
    const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (el) => !el.hasAttribute('disabled') && el.offsetParent !== null
    );
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === ref.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };
  return { ref, onTab };
}

/** Keep the rating explanation mounted behind the checker so scrolling
 * and keyboard focus survive the round trip. */
export function LearnModal({ backLabel, ...props }: React.ComponentProps<typeof Modal> & { backLabel?: string }) {
  const footer = useRatingFooter();
  const hidden = useRatingHidden();
  const [checking, setChecking] = useState(false);
  const open = checking && !hidden;
  return (
    <LearnChecker.Provider value={{ footer, check: () => setChecking(true) }}>
      <Modal {...props} suspended={open} />
      {open && <ImportDialog backLabel={backLabel} onClose={() => setChecking(false)} />}
    </LearnChecker.Provider>
  );
}

export function Modal({
  title,
  header,
  suspended,
  icon,
  children,
  onClose,
  onEscape,
  wide = false,
  className,
  keepTop = false
}: {
  title: string;
  header?: React.ReactNode;
  suspended?: boolean;
  icon?: string;
  children: React.ReactNode;
  /** the ✕ and a press beside the dialog hand on their click; Escape has none */
  onClose: (e?: React.MouseEvent) => void;
  /** return true when Escape was handled inside the dialog */
  onEscape?: () => boolean;
  /** reading-width dialog for long-form content (the Learn dialog) */
  wide?: boolean;
  /** a class of the dialog's own, for rules that are its alone (the Import dialog on a zoomed phone) */
  className?: string;
  /**
   * The dialog opens centred, as every dialog does, and then keeps its top
   * where it opened, growing downwards: what it shows may grow while the
   * player's pointer is on it (the Import dialog's rating, under Load; the
   * Share dialog's picture, under its tiles), and a centred dialog would
   * move all of it up by half that. A window that changes size centres it
   * afresh.
   */
  keepTop?: boolean;
}) {
  const t = useT();
  const { ref, onTab } = useDialog(onClose, onEscape);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!keepTop || !el) return;
    const place = () => {
      el.style.alignSelf = el.style.marginTop = el.style.maxHeight = '';
      // a dialog whose views are not one height says, for this one measurement, how high its highest is (the Share dialog's picture: styles.css, .placing), and is placed where that one would be centred
      el.classList.add('placing');
      const top = el.getBoundingClientRect().top;
      el.classList.remove('placing');
      el.style.alignSelf = 'start';
      el.style.marginTop = `${top}px`;
      // room to grow down to 16 px from the window's edge (or as near it as its top is), and never more than a dialog's most, 80% of the window unless the dialog's own rules say otherwise (--modal-most)
      el.style.maxHeight = `min(var(--modal-most, 80vh), calc(100% - ${top + Math.min(top, 16)}px))`;
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [keepTop, ref]);

  return (
    <div className="modal-backdrop" inert={suspended ? '' : undefined} style={suspended ? { visibility: 'hidden' } : undefined} onClick={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        className={['modal', wide && 'wide', className].filter(Boolean).join(' ')}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onTab}
      >
        <div className="modal-head">
          {/* the title's long word may break at a syllable on a zoomed phone; the dialog is named by its plain words (aria-label, above) */}
          {header ?? <>
            {icon && <span className="dialog-symbol" aria-hidden="true" {...controlArt(icon)} />}
            <h3>{headingWords(title)}</h3>
            <button className="close-btn" onClick={onClose} aria-label={t('Close dialog')}>✕</button>
          </>}
        </div>
        {children}
      </div>
    </div>
  );
}
