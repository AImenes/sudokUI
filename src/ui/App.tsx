// App shell: top bar (brand, difficulty/score, timer, quick toggles), the
// board + side panel layout, global keyboard handling, dialog routing,
// toast display and the first-visit bootstrap game.
import { controlArt } from './controlArt';
import React, { Suspense, useEffect, useLayoutEffect, useState, useRef } from 'react';
import { landing, lifted, type Landing } from './emptySpace';
import { useGame, practiceProgress, foundNotice, rateImport, stillAsked, Proof, listLayer, useResting, useRatingHidden, ratingHiddenNow, countedOf, noRoom, whileChosen, chosenSettled, openUnderNotice, PAUSED_KEYS } from '../state/gameStore';
import { play, usePlay, markActed } from '../state/play';
import { cellName, PEERS } from '../engine/board';
import { useSettings, applySeason, nextPreset } from '../state/settings';
import { takeLogoPuzzle } from '../state/logoPuzzles';
import { numberedLogoPuzzle } from '../content/logoPuzzles';
import { lookAvailable, calendarOpen } from '../content/season';
import { useShownTheme, applyTheme, tellDoorLook } from './theme';
import { useToday } from './useToday';
import { useAppStatus } from '../state/appStatus';
import { useT, translator, rich, langRoot, useTablesReady } from '../content/i18n';
import type { Translator } from '../content/i18n';
import { Grid } from './Grid';
import { SetTracker } from './SetTracker';
import { Poodle } from './Poodle';
import { Controls } from './Controls';
import { EyeIcon, pauseIcon } from './buttonHelp';
import { placeToast } from './toastPlace';
import { useKeysGive } from './keysGive';
import { HintPanel, ChainPanel, ChainCount, EndChain } from './HintPanel';
import { RatingGauge, useRatingFit } from './RatingGauge';
import { DeveloperButton, DeveloperDialog, useDeveloperRating } from './DeveloperTools';
import { useShownRating, useShowsOwnRating } from '../state/playerRating';
import { useOwnRating } from '../state/ownRating';
import { useKeptHelp } from '../state/ratingHistory';
import { ownRatingText } from './ownRatingText';
import { nameTab } from './tabTitle';
import { HodokuMark } from './HodokuMark';
import {
  useNewGame,
  warmSeededPools,
  NewGameDialog,
  PuzzleRatingsDialog,
  startFound,
  startExample,
  KeepGameDialog,
  ImportDialog,
  type ImportWay,
  ShareDialog,
  GeneratingDialog,
  VictoryDialog,
  SolutionPathDialog,
  ScanDialog,
  ContractDialog
} from './Dialogs';
import { readClipboard } from './send';
import { useConfirmationPress } from './useConfirmationPress';
import { SettingsDialog, InfoDialog, WhyDialog } from './SettingsInfo';
import { ReportDialog } from './ReportDialog';
import type { ReportKind } from './report';
import type { Step } from '../engine/steps';
import { buildable } from '../engine/chainTrainer';
import { PracticeDialog, type PracticePosition } from './Practice';
import { Modal } from './Dialogs';
import type { LearnTarget } from './Learn';
import { partOrStandIn } from './lazyPart';
import { useAppearance } from './Appearance';
import { BuildLinks } from './BuildLinks';
import { LangNews } from './LangNews';

type GuideProps = React.ComponentProps<typeof import('./Learn').LearnDialog>;

/** the guide's file could not be fetched: the dialog closes, and the
 *  update bar says so and offers the reload, over the game as it was */
function GuideUnavailable({ onClose }: GuideProps) {
  useEffect(() => {
    useAppStatus.getState().setUpdateReady('chunk');
    onClose();
  }, [onClose]);
  return null;
}

// the guide is a third of the app's code and prose: fetched the first time
// it opens (and precached for offline), never as part of loading the game
const LearnDialog = React.lazy(
  partOrStandIn<React.ComponentType<GuideProps>>(() => import('./Learn').then((m) => m?.LearnDialog), GuideUnavailable)
);
import { PRACTICE_TECHS, Tech } from '../engine/ratings';
import { useStats } from '../state/stats';
import { techFromParam } from '../content/slugs';
import { sharePath, readAppLink } from '../content/share';
import type { AppLink } from '../content/share';
import { dailyPath, pastDailyOn, dayName } from '../content/dailies';
import { playDaily, playDoor, startTodaysDoor, openAppLink, backToKept, holds, backTo, traversed, leaveAddress, markStarted, markEntry, wasHere, entryState } from './links';
import type { LinkOpened } from './links';
import { adventPath } from '../content/advent';
import { AdventDialog } from './Advent';
import { closeYou, openYou, useYou } from '../state/you';
import { TitleIcon } from './titles';
import { YouOpen } from './You';
import { useYouChip } from './youChip';
import { useDailyStats, keepsHelp } from '../state/dailyStats';
import { useTelemetry } from '../state/telemetry';
import { BRAND } from './brand';
import { shortcutKey, shiftHeld, followKeyFocus } from './shortcutKeys';

/** a no-break space: the &nbsp; after the rating's word in the top bar */
const NBSP = String.fromCharCode(160);

/** #learn=<technique key or slug> | intuition | glossary | rating | term:<glossary term> */
function parseLearnParam(param: string): LearnTarget {
  if (param === 'glossary') return { tab: 'glossary' };
  if (param === 'intuition') return { tab: 'intuition' };
  if (param === 'rating') return { tab: 'rating' };
  if (param.startsWith('term:')) return { tab: 'glossary', term: param.slice(5) };
  return { tab: 'techniques', tech: techFromParam(param) };
}

/** why a wrong digit is wrong, in a line (docs/technique-stats.md) */
function proofText(p: Proof, t: Translator): string {
  const cell = cellName(p.cell);
  const { wrong, right } = p;
  if (p.conflict !== null) return t('{cell} cannot be {wrong}: {other} already holds it.', { cell, wrong, other: cellName(p.conflict) });
  if (!p.tech) return t('{cell} should be {right}, not {wrong}. The proof is beyond a quick search.', { cell, right, wrong });
  // the easier steps played before the proof itself
  const n = p.steps.length - 1;
  const last = p.steps[p.steps.length - 1];
  // the drawn line shows the way to the contradiction, but the board may
  // need singles off it as well, so no count of moves is claimed
  if (p.trail) return t('{cell} cannot be {wrong}: place it and the singles it forces break the board.', { cell, wrong });
  const vars = { cell, right, wrong, tech: t.tech(p.tech), n };
  if (p.places)
    return t(
      n < 1
        ? '{cell} is {right}, not {wrong}: a {tech} places it.'
        : n === 1
          ? '{cell} is {right}, not {wrong}: a {tech} places it after {n} easier step.'
          : '{cell} is {right}, not {wrong}: a {tech} places it after {n} easier steps.',
      vars
    );
  // the digit may go by a placement in a peer rather than by a removal
  const peer = last.placements.find((q) => q.digit === p.wrong && PEERS[p.cell].includes(q.cell));
  return peer
    ? t(
        n < 1
          ? '{cell} cannot be {wrong}: a {tech} puts the {wrong} in {peer}.'
          : n === 1
            ? '{cell} cannot be {wrong}: a {tech} puts the {wrong} in {peer} after {n} easier step.'
            : '{cell} cannot be {wrong}: a {tech} puts the {wrong} in {peer} after {n} easier steps.',
        { ...vars, peer: cellName(peer.cell) }
      )
    : t(
        n < 1
          ? '{cell} cannot be {wrong}: a {tech} removes it.'
          : n === 1
            ? '{cell} cannot be {wrong}: a {tech} removes it after {n} easier step.'
            : '{cell} cannot be {wrong}: a {tech} removes it after {n} easier steps.',
        vars
      );
}

/** a new version waiting, or a file that could not load (offline in a
 *  first visit, or a deploy took it): the player decides when to reload;
 *  the game is saved either way. Where the browser refused the last save,
 *  a reload would lose moves: a new version then waits until the game is
 *  saved again (and what a win brought to the records, which the win
 *  screen says a closed page would lose), and a file that could not load
 *  is told of with that in mind, Later first. Only a question that needs
 *  an answer stands here: the first visit's "You can open sudokUI offline", which needs
 *  none, is said by the toast (App, `offlineUp`), which lets every touch
 *  through to the keys under it. Until 1.2.1 it stood here, and a tap on
 *  a number key under it was lost */
function UpdateBar() {
  const updateReady = useAppStatus((s) => s.updateReady);
  const reason = useAppStatus((s) => s.reason);
  const reload = useAppStatus((s) => s.reload);
  const dismiss = useAppStatus((s) => s.dismiss);
  const unsaved = useAppStatus((s) => !!s.boardSave);
  const progressUnsaved = useAppStatus((s) => s.statsUnsaved || s.ratingUnsaved);
  const up = updateReady && (reason === 'chunk' || !(unsaved || progressUnsaved));
  const t = useT();
  // the bar and the toast share the foot of the screen: while the bar is
  // up, the toast stands above it (styles.css, --update-bar-h), so a line
  // saying which game went is never under it
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = bar.current;
    const root = document.documentElement.style;
    if (!up || !el) return void root.removeProperty('--update-bar-h');
    const measure = () => root.setProperty('--update-bar-h', `${el.offsetHeight}px`);
    measure();
    const seen = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    seen?.observe(el);
    return () => {
      seen?.disconnect();
      root.removeProperty('--update-bar-h');
    };
  }, [up]);
  if (!up) return null;
  return (
    <div className="update-bar" role="status" ref={bar}>
      <span>
        {t(
          reason === 'chunk'
            ? unsaved
              ? 'A part of sudokUI could not load, and this game could not be saved. Reloading may lose your moves.'
              : progressUnsaved
                ? 'Some progress could not be saved. Save a copy in You before closing this page.'
                : 'A part of sudokUI could not load. Reload to continue; your game is saved.'
            : 'A new version of sudokUI is ready. Reload when it suits you; your game is saved.'
        )}
      </span>
      <button className={unsaved || progressUnsaved ? 'ghost' : undefined} onClick={reload}>
        {t('Reload')}
      </button>
      <button className={unsaved || progressUnsaved ? undefined : 'ghost'} onClick={dismiss}>
        {t('Later')}
      </button>
    </div>
  );
}

/**
 * The address of the game on the board, as the address bar shows it: a
 * published daily's day, any other game's share address in the app's
 * language, without the band and the score while the rating is hidden and
 * the game is on; a puzzle being typed in, which has no address yet, the
 * home page. Null with no game.
 */
function boardAddress(): string | null {
  const g = useGame.getState();
  const { lang } = useSettings.getState();
  if (g.custom) return langRoot(lang);
  const info = g.info;
  if (!info?.puzzle) return null;
  // (hidden by the setting, or by the game's own mark: Surprise me)
  const rated = !(ratingHiddenNow() && !g.won);
  if (info.adventYear && info.adventDoor) return adventPath(lang, info.adventYear, info.adventDoor);
  return info.dailyNo && info.dailyKey
    ? dailyPath(lang, info.dailyKey)
    : sharePath({ lang, puzzle: info.puzzle, level: rated ? info.level : undefined, score: rated ? info.score : undefined });
}

/**
 * A link opened in this tab by its hash (a hash change, or one put into
 * the address bar while this page was a view): opened as at start-up, a
 * game under way set aside, and then the hash leaves the address, which
 * goes to the board's game, so a reload, or Back then Forward, never opens
 * it again over the game it opened. So it does when the link opened nothing
 * in the end (`dropped`): the player chose another game while it waited, or,
 * by Back or Forward (`from`), one of their two games would have gone for it.
 * Says whether a game opened
 */
async function openHashLink(link: AppLink, from: 'tab' | 'history'): Promise<boolean> {
  const did = await openAppLink(link, from);
  const { opened, elsewhere } = did;
  sayRefused(link, did);
  if (elsewhere || !play.acts()) return opened;
  hashDone();
  return opened;
}

/** a hash link acted on leaves the address: the game on the board has its own */
function hashDone(): void {
  try {
    window.history.replaceState(entryState(), '', boardAddress() ?? window.location.pathname + window.location.search);
  } catch {
    /* an origin that allows no path of its own: the hash stays */
  }
}

/** a link to a puzzle the app cannot play: the toast says so, and why */
function sayRefused(link: AppLink, { refused, dropped }: LinkOpened): void {
  if (dropped || refused === undefined || !link.puzzle) return;
  const t = translator();
  useGame.setState({ notice: t('The shared puzzle could not be opened. {reason}', { reason: refused }).trim() });
}

/** a #p= link that lost some of its cells on the way (a chat app leaves out a link's last dots): it names no puzzle, and the toast says so, rather than another puzzle standing there without a word */
function sayCut(hash: string): boolean {
  const cells = new URLSearchParams(hash.replace(/^#/, '')).get('p');
  if (!cells) return false;
  sayRefused({ puzzle: { cells, share: false } }, { opened: false, refused: '' });
  return true;
}

/** a line as a sentence of its own: ended with a full stop, unless it ends with one (or a question mark, an exclamation mark, an ellipsis) already */
const ended = (line: string) => (/[.!?…]$/.test(line.trim()) ? line : `${line}.`);


/**
 * Another day's daily on the board (the last game, resumed when the app
 * opens, or an old daily's link): a quiet line beside the board that says
 * which day it is, with the way to today's, which opens it as the Daily
 * button does. Never for today's daily; put away, it stays away for this
 * game (src/content/dailies.ts, pastDailyOn). Plain text in the page, so a
 * screen reader reads it where it stands; no dialog, nothing over the board.
 */
function PastDailyNote({ onToday }: { onToday: () => void }) {
  const info = useGame((s) => s.info);
  const custom = useGame((s) => s.custom);
  // the kept game's note stands in its place: two notes would push the
  // digit keys off a small phone's screen (New still has the daily)
  const kept = useGame((s) => !!s.setAside && !s.setAside.hidden);
  const hide = useGame((s) => s.hidePastDaily);
  const lang = useSettings((s) => s.lang);
  const t = useT();
  const today = useToday();
  const day = custom || kept ? null : pastDailyOn(info, today);
  if (!day) return null;
  return (
    <div className="past-daily" role="note">
      <p>
        {t('The daily of {date}', { date: dayName(day, t.locale, today) })}
        <span aria-hidden="true"> · </span>
        {/* a real address, so a modified click opens today's in a new tab */}
        <a
          href={dailyPath(lang, today)}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            onToday();
          }}
        >
          {t('Today’s daily')}
          <span aria-hidden="true"> →</span>
        </a>
      </p>
      <button className="past-daily-close" onClick={(e) => (hide(), toBoard(e))} title={t('Hide this note')} aria-label={t('Hide this note')}>
        ✕
      </button>
    </div>
  );
}

/** pressed from the keyboard (a click with no pointer behind it), the focus goes on from the board as a note goes, not to the page; a tap leaves it be */
const toBoard = (e: React.MouseEvent) => {
  if (e.detail === 0) document.querySelector<SVGElement>('svg[role="application"]')?.focus();
};

/**
 * A game under way that another opened over, kept (gameStore.ts, openOver):
 * a quiet line beside the board, in the past-daily note's place and look,
 * whose Back to it swaps the two games, so neither is lost: the game it
 * leaves goes aside in turn, and the note then offers that one. It goes
 * when nothing is left to keep, or when it is put away; the game stays
 * kept, and New still offers it.
 */
function SetAsideNote() {
  const shown = useGame((s) => !!s.setAside && !s.setAside.hidden);
  const hide = useGame((s) => s.hideSetAside);
  const t = useT();
  if (!shown) return null;
  const back = (e: React.MouseEvent) => {
    backToKept();
    // pressed from the keyboard, the focus goes on from the board, since
    // the note may go with the swap; the toast says which game is back. A
    // tap leaves the focus alone, so no ring is drawn round the board
    toBoard(e);
  };
  return (
    <div className="past-daily set-aside" role="note">
      <p>
        {t('Your game in progress is kept.')}{' '}
        <button className="link-button" onClick={back}>
          {t('Back to it')}
        </button>
      </p>
      <button className="past-daily-close" onClick={(e) => (hide(), toBoard(e))} title={t('Hide this note')} aria-label={t('Hide this note')}>
        ✕
      </button>
    </div>
  );
}

/** Play here was pressed: the focus goes back into the app as the play comes (App) */
let pressedHere = false;

/**
 * This page does not hold the play (src/state/play.ts): another tab or
 * window of the app does, and the game carries on there. A cover over the
 * app, in the pause card's look, says so and offers Play here, which takes
 * the play as a page that starts does; the app behind it is inert. A
 * dialog of its own, with its name, the focus on its button. Never shown
 * to a page nobody sees, nor while the page is taking the play back as it
 * is shown again, so it does not flash up in front of the player.
 */
function PlayCover() {
  const view = usePlay((s) => (s.role === 'view' || s.role === 'waiting') && !s.hidden);
  const taking = usePlay((s) => s.taking);
  // a cover already up stays up while the page asks for the play (its
  // window got the focus, or Play here was pressed), so it does not blink
  // away under the player's click and come back when the answer is no
  const up = useRef(false);
  const shown = view && (!taking || up.current);
  up.current = shown;
  const t = useT();
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (shown) button.current?.focus({ preventScroll: true });
  }, [shown]);
  if (!shown) return null;
  // taken with nobody having played meanwhile (the game's save as this
  // page left it, or another clock on it), it goes on as it is; when
  // another page played on the game or opened another, it reloads into the
  // saves (src/main.tsx, inPlace); the focus back where it was (App)
  const here = () => {
    pressedHere = true;
    return play.here();
  };
  return (
    <div className="play-cover">
      <div className="play-card" role="dialog" aria-modal="true" aria-labelledby="play-cover-line">
        <p id="play-cover-line">{t('sudokUI is open in another tab or window, and your game carries on there.')}</p>
        <button ref={button} className="resume-btn" onClick={() => void here()}>
          {t('Play here')}
        </button>
      </div>
    </div>
  );
}

function Timer() {
  const elapsedMs = useGame((s) => s.elapsedMs);
  const paused = useGame((s) => s.paused);
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const secs = Math.floor(elapsedMs() / 1000);
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, '0');
  return (
    <span className={`timer ${paused ? 'paused' : ''}`} data-width={`${'0'.repeat(String(mm).length)}:00`}>
      <span>{mm}:{ss}</span>
    </span>
  );
}

/**
 * Where a practice puzzle stands, for its bar and the top bar's label:
 *
 * - `goal`: the technique is still to find, and can be.
 * - `hint`: a hint has played it for the player (the game's tally of
 *   hinted steps: src/state/stats.ts), and no find of their own has
 *   followed. Not a goal any more: once the prepared step is played most
 *   practices hold no other instance a credit would name (of 11 served
 *   X-Wing and X-Chain puzzles, 9 had none: review, 16 December 2026),
 *   so "find one yourself" asked for what the board could not give.
 * - `over`: the board is solved and the technique was never played.
 *   Nothing can be found on a solved board (gameStore.ts: no credit is
 *   asked on one), so the goal's words would ask for the impossible.
 *   While a move of the solve is still being credited the goal stands,
 *   as the win screen's line waits: that credit may be the find.
 * - `found`: a move of the player's own needed the technique.
 *
 * In every state but the goal the next thing to do is the next puzzle,
 * and Next puzzle is the bar's filled button.
 */
type PracticeStanding = 'goal' | 'hint' | 'over' | 'found';

function usePracticeStanding(tech: Tech | null | undefined): PracticeStanding {
  const found = useGame((s) => s.practiceFound);
  const solved = useGame((s) => s.solved);
  const hinted = useStats((s) => !!tech && (s.game.hinted[tech] ?? 0) > 0);
  // (asked only on a solved board with nothing found, the one place it
  // matters: the credits that come and go with every move redraw nothing)
  const creditsDue = useStats((s) => solved && !found && s.pending > 0);
  if (found) return 'found';
  if (hinted) return 'hint';
  return solved && !creditsDue ? 'over' : 'goal';
}

/** A prepared exercise already names its technique. Show the move on
 * request, without applying it. If the player has changed the position
 * and another step comes first, start with that step’s ordinary hint. */
function PracticeCoach({ ready, hidden }: { ready: boolean; hidden: boolean }) {
  const t = useT();
  const open = useGame(s => s.hintStage !== 'hidden');
  const show = () => {
    const g = useGame.getState();
    if (g.hintStage !== 'hidden') return g.dismissHint();
    if (!g.assisted && useSettings.getState().confirmAssist) return g.askAssist('Hint');
    g.requestHint();
    const next = useGame.getState();
    if (ready && next.hintStage === 'tech' && next.hint?.tech === next.info?.practiceTech) next.revealHint();
  };
  return (
    <button type="button" className={`practice-coach quiet${hidden ? ' gone' : ''}`} disabled={hidden} onClick={show} aria-expanded={open}>
      {open ? t('Close') : ready ? t('Show me||reveal the practice technique') : t('Hint for this move')}
    </button>
  );
}

function mixedLoop(tech?: Tech) {
  return tech === 'NICE_LOOP' || tech === 'GROUPED_NICE_LOOP';
}

function usePracticeGoal(compact: boolean) {
  const t = useT();
  const step = useGame(s => s.practiceTarget);
  const jumped = useGame(s => !!s.info?.opening);
  if (compact || !step) return t('find any one||the goal of a practice puzzle');
  // Nice Loops may place or eliminate. The result of a future loop
  // needn't match the one the player sees first.
  if (!jumped && mixedLoop(step.tech))
    return t('Place one digit or remove one candidate');
  if (step.placements.length) return jumped ? t('Place one digit') : t('Play until you can place a digit with this technique');
  return !jumped ? t('Play until you can remove a candidate with this technique')
    : buildable(step) ? t('Remove one candidate or build the chain') : t('Remove one candidate');
}

function PracticeMarkHelp() {
  const t = useT();
  const needed = useGame(s => !s.autoCandidates && s.markContract !== 'exhaustive' &&
    (!!s.practiceTarget?.eliminations.length || (!s.info?.opening && mixedLoop(s.practiceTarget?.tech))));
  if (!needed) return null;
  return (
    <details className="practice-mark-help">
      <summary>{t('How do removals count?')}</summary>
      <p>{t('Open {assist}. Use “{auto}” or deselect all cells and use “{fill}”. Both count as help. Removing a note alone doesn’t count.',
        { assist: t('Assist'), auto: t('Auto candidates'), fill: t('Fill once') })}</p>
    </details>
  );
}

function PracticeProgress() {
  const t = useT();
  const cells = useGame(s => s.cells);
  const practiceFinds = useGame(s => s.practiceFinds);
  const autoCandidates = useGame(s => s.autoCandidates);
  const markContract = useGame(s => s.markContract);
  const solved = useGame(s => s.solved);
  const progress = React.useMemo(() => practiceProgress({ cells, practiceFinds, autoCandidates, markContract, solved }),
    [cells, practiceFinds, autoCandidates, markContract, solved]);
  if (!progress) return null;
  const { removed, total } = progress;
  const done = removed === total;
  return (
    <span className="practice-progress" data-complete={done || undefined}>
      {total <= 6 && <span className="practice-dots" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => <i key={i} className={i < removed ? 'filled' : ''} />)}
      </span>}
      {t('{n} of {total} removed', { n: removed, total })}
    </span>
  );
}

/**
 * A practice's state in words, after the technique's name: on its bar,
 * and beside the top bar's practice label where the board has the
 * controls beside it (`className`; styles.css). The goal until the
 * technique is found, then the mark, and beside it the number of finds
 * once there is more than one.
 *
 * - The goal says that one is enough and that any one on the board
 *   counts. Where there is no goal any more and nothing was found
 *   (usePracticeStanding), it says what happened instead: a hint played
 *   the technique, or the board was solved without it.
 * - The count ticks without a word: the first find has its notice, the
 *   rest only this. The number takes one short pulse when it changes
 *   (styles.css; none under prefers-reduced-motion), and none when the
 *   bar is first drawn with a count on it (a reload, a game brought
 *   back): the component is keyed by its puzzle.
 * - A screen reader reads the state in words ("found, 3 times"), from
 *   text of its own beside the drawn mark, and is told nothing when the
 *   count ticks: the bar is no live region. The first find is said by
 *   the toast, as every notice is.
 */
function PracticeState({ standing, finds, className = 'practice-state' }: { standing: PracticeStanding; finds: number; className?: string }) {
  const t = useT();
  const found = standing === 'found';
  const goal = usePracticeGoal(className === 'practice-top');
  // Auto accepts either pencil mode. Give one concrete path on screen.
  // With manual lists the layer depends on where the player wrote the mark.
  const showInput = useGame(s => s.autoCandidates && !!s.info?.opening &&
    !!s.practiceTarget?.eliminations.length && !buildable(s.practiceTarget));
  const input = className === 'practice-state' && showInput ? t('Cell → {corner} → digit', { corner: t('Corner') }) : '';
  const reserved = input ? goal + '\n' + input : goal;
  // a game found before its finds were kept shows the mark alone
  const n = Math.max(1, finds);
  // the count the bar was first drawn with, which takes no pulse; none
  // once the game starts over (Restart), where every count is a new one
  const drawn = useRef(found ? n : 0);
  if (!found) drawn.current = 0;
  if (!found)
    return (
      <span className={className} data-goal={standing === 'goal' && !input ? undefined : reserved}>
        <span>{standing === 'hint'
          ? t('a hint played it||a practice puzzle whose technique a hint has played')
          : standing === 'over'
            ? t('not found||a practice puzzle solved without its technique')
            : <>{goal}{input && <small className="practice-input">{input}</small>}</>}</span>
      </span>
    );
  return (
    <span className={className} data-goal={reserved}>
      <span className="practice-outcome">
        <span className="practice-found" aria-hidden="true">
          {t('found||the technique being practised')}
          {n > 1 && (
            <span key={n} className={`practice-count${n !== drawn.current ? ' tick' : ''}`}>
              {' '}
              ×{n}
            </span>
          )}
        </span>
        <span className="sr-only">{n > 1 ? t('found, {n} times||the technique being practised', { n }) : t('found||the technique being practised')}</span>
        {className === 'practice-state' && <PracticeProgress />}
      </span>
    </span>
  );
}

/**
 * In Restart?, of a daily or a door that was helped before it was solved:
 * it keeps that help (gameStore.ts, keepHelp), so a restart brings no time
 * that can go into everyone's. Said here, before the player plays it
 * through for one.
 */
function RestartKeepsHelp() {
  const info = useGame((s) => s.info);
  const counted = countedOf(info);
  const helped = useDailyStats((s) => !!counted && keepsHelp(s, counted.no));
  // and for the player's own rating it stays with any puzzle (src/state/ratingHistory.ts)
  const kept = useKeptHelp(info);
  const t = useT();
  return (
    <>
      {helped && (
        <p className="dialog-note">
          {counted?.door
            ? t('You have used help on this door. It keeps that help after a restart, so its time stays out of everyone’s times.')
            : t('You have used help on this daily. It keeps that help after a restart, so its time stays out of everyone’s times.')}
        </p>
      )}
      {kept && <p className="dialog-note">{t('For your rating, the help you had stays with this puzzle.')}</p>}
    </>
  );
}

export default function App() {
  const info = useGame((s) => s.info);
  // the player's local date, for what the season allows (src/content/season.ts):
  // the Christmas look and the advent calendar
  const today = useToday();
  const won = useGame((s) => s.won);
  // the rating the top bar shows: the puzzle's, the same for every player (src/state/playerRating.ts)
  const rating = useShownRating();
  const ownNumber = useShowsOwnRating();
  const paused = useGame((s) => s.paused);
  const resting = useResting();
  const togglePause = useGame((s) => s.togglePause);
  const numberKey = useGame((s) => s.numberKey);
  const erase = useGame((s) => s.erase);
  const wipe = useGame((s) => s.wipe);
  const notice = useGame((s) => s.notice);
  const noticeId = useGame((s) => s.noticeId);
  const letGo = useGame((s) => s.letGo);
  const away = useGame((s) => s.away);
  const clearNotice = useGame((s) => s.clearNotice);
  const undo = useGame((s) => s.undo);
  const redo = useGame((s) => s.redo);
  const setMode = useGame((s) => s.setMode);
  const setTempMode = useGame((s) => s.setTempMode);
  const mode = useGame((s) => s.mode);
  const errors = useGame((s) => s.errors);
  const revertIndex = useGame((s) => s.revertIndex);
  const revertToValid = useGame((s) => s.revertToValid);
  const dismissRevert = useGame((s) => s.dismissRevert);
  const proofs = useGame((s) => s.proofs);
  const showProof = useGame((s) => s.showProof);
  const practiceFinds = useGame((s) => s.practiceFinds.length);
  const practiceStanding = usePracticeStanding(info?.practiceTech);
  const chain = useGame((s) => s.chain);
  const scanPreview = useGame((s) => s.scanPreview);
  const scanDoubts = useGame((s) => s.scanDoubts);
  const practiceTarget = useGame((s) => s.practiceTarget);
  const chainTarget = info?.opening && practiceTarget?.eliminations.length && buildable(practiceTarget) ? practiceTarget : null;
  const coachingChain = useGame(s => !!s.chainGoal) && !!chainTarget && !!chain;
  const joinedHint = useGame(s => !!s.info?.practiceTech && s.hint?.tech === s.info.practiceTech && s.hintStage !== 'hidden' && !s.chain);
  const startChain = useGame((s) => s.startChain);
  const requestHint = useGame((s) => s.requestHint);
  const selection = useGame((s) => s.selection);
  // Only the selection created by the last arrow move has a keyboard
  // cursor. A pointer gesture or a new board supplies its own selection.
  const [keySelection, setKeySelection] = useState<number[] | null>(null);
  const select = useGame((s) => s.select);
  const custom = useGame((s) => s.custom);
  const kept = useGame((s) => !!s.setAside);
  const keepAsk = useGame((s) => s.keepAsk);
  const answerKeep = useGame((s) => s.answerKeep);
  const contractPrompt = useGame((s) => s.contractPrompt);
  const pendingAssist = useGame((s) => s.pendingAssist);
  const contractFor = useGame((s) => s.contractFor);
  const answerContract = useGame((s) => s.answerContract);
  const dismissContractPrompt = useGame((s) => s.dismissContractPrompt);
  const convertMarks = useGame((s) => s.convertMarks);
  const startCustomEntry = useGame((s) => s.startCustomEntry);
  const cancelCustomEntry = useGame((s) => s.cancelCustomEntry);
  const finishCustomEntry = useGame((s) => s.finishCustomEntry);
  const customCells = useGame((s) => s.custom ? s.cells : null);
  const givenCount = customCells?.filter((c) => c.value > 0).length ?? 0;
  const settings = useSettings();
  const { showGauge, showTimer, showPoodle, hideMarks, lang } = settings;
  // the difficulty is hidden by the setting, or for this game by its own mark (Surprise me: gameStore.ts, ratingHidden)
  const hideRating = useRatingHidden();
  const devInfo = settings.developerMode && !hideRating && !custom ? info : null;
  const devRating = useDeveloperRating(devInfo && settings.showDevRating ? devInfo.puzzle : undefined);
  // the player's own setting, apart from a game's own mark (Surprise me)
  const ownHideRating = useSettings((s) => s.hideRating);
  const t = useT();
  // sudokUI's own number in the place of HoDoKu's, where the player has
  // chosen it. Nothing is worked out while it is not shown, nor while the
  // difficulty is kept from the player
  const own = useOwnRating(ownNumber && !custom && (!hideRating || won) ? info?.puzzle : undefined);
  const ownText = own && ownRatingText(own, t);
  const { start, genState, cancel } = useNewGame();
  // this page holds the play, or plays alone (src/state/play.ts): only then
  // does it act on the game; otherwise it is a view behind the cover
  const playing = usePlay((s) => s.role === 'player' || s.role === 'solo');
  // the page has been in view since it loaded, and the language's tables
  // are in: the start-up (below) waits for both
  const seen = usePlay((s) => s.seen);
  const tables = useTablesReady();
  // the start-up has run (below): the address bar follows the board from then
  const [booted, setBooted] = useState(false);
  // the focus in the app as it was before this page became a view goes
  // back there when the page holds the play again without a reload (Play
  // here, or taken back as the page is shown), so a dialog left open keeps
  // it and Tab stays inside, not on the board behind it or on the page
  // itself; with that element gone, the top open dialog, then the board
  const focusWas = useRef<Element | null>(null);
  const wasView = useRef(false);
  useEffect(() => {
    const onFocus = (e: FocusEvent) => {
      if (play.acts() && e.target instanceof Element) focusWas.current = e.target;
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, []);
  useEffect(() => {
    if (!playing) {
      if (usePlay.getState().role === 'view') wasView.current = true;
      return;
    }
    if (!wasView.current) return;
    wasView.current = false;
    const asked = pressedHere;
    pressedHere = false;
    const now = document.activeElement;
    if (now && now !== document.body && now.isConnected) return;
    const was = focusWas.current;
    if (!was && !asked) return;
    const open = document.querySelectorAll<HTMLElement>('.modal[role="dialog"]');
    const top = open[open.length - 1];
    const to = was?.isConnected && (!top || top.contains(was)) ? was : top ?? document.querySelector<SVGElement>('svg[role="application"]');
    (to as HTMLElement | null)?.focus?.({ preventScroll: true });
  }, [playing]);
  // the hardest bands start from seeds: stock their pools while idle, so
  // even the first Nightmare on this device starts at once
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => warmSeededPools(), 4000);
    return () => clearTimeout(t);
  }, [playing]);

  const restartPress = useConfirmationPress();
  const [dialog, setDialog] = useState<
    // Learn's two parts: the practice list ('practice') and the guide ('learn')
    'none' | 'new' | 'advent' | 'practice' | 'io' | 'share' | 'shareHint' | 'settings' | 'developer' | 'info' | 'why' | 'restart' | 'steps' | 'scan' | 'learn' | 'ratings'
  >('none');
  // A settings change in another tab can disable a panel that is open here.
  useEffect(() => {
    if (dialog === 'developer' && !devInfo) setDialog('none');
  }, [dialog, devInfo]);
  const closeDialog = () => setDialog('none');
  const canCompare = !!info && !custom && (!hideRating || won);
  useEffect(() => {
    if (dialog === 'ratings' && !canCompare) setDialog('none');
  }, [dialog, canCompare]);
  // the Import dialog, opened by a way in (Dialogs.tsx, ImportWay): New's
  // Paste tile says `paste`, and the clipboard is read here, on that very
  // press, since a browser hands it over only while it still counts the
  // tap (send.ts, readClipboard); the menu row's Import button says none.
  // The one door into Import
  const [importPasted, setImportPasted] = useState<Promise<string | null> | undefined>(undefined);
  const openImport = (via?: ImportWay) => {
    setImportPasted(via === 'paste' ? readClipboard() : undefined);
    setDialog('io');
  };
  // Type it in, from New game or from Import: the empty board to type a
  // puzzle on. A puzzle being typed in already goes on where it was
  // (Restart empties that board, and asks first)
  const typeItIn = () => {
    setDialog('none');
    const s = useGame.getState();
    if (s.custom && s.cells.some((c) => c.value)) return;
    setCustomError(null);
    startCustomEntry();
  };
  const [learnTarget, setLearnTarget] = useState<LearnTarget>({ tab: 'techniques' });
  // the dialog open now, for a press whose puzzle is rated in the worker
  // (a Learn example): it opens only while its dialog is still open
  const dialogNow = useRef(dialog);
  dialogNow.current = dialog;
  // the latest Learn example asked for: a press before it is no longer wanted
  const exampleAsked = useRef(0);
  // Check & play while the typed puzzle is rated: its button busy, a second press nothing
  const [checking, setChecking] = useState(false);
  const checkingNow = useRef(false);
  // how far the practice list was scrolled when the player left it for
  // Theory (a technique's name, or the Theory tab), kept for the visit:
  // Theory's Practice tab opens the list there again, so someone reading
  // up on the harder techniques does not scroll back past fifty rows. The
  // menu's Learn opens it at the top, as always
  const practicePosition = useRef<PracticePosition>();
  const [practiceBack, setPracticeBack] = useState<PracticePosition>();
  const openLearn = (target: LearnTarget = { tab: 'techniques' }) => {
    setLearnTarget(target);
    setDialog('learn');
  };
  // a technique the guide asked Scan to look for on the board
  const [scanFor, setScanFor] = useState<Tech | null>(null);
  // what its search held as the pause card came over it
  const scanTyped = useRef<string | null>(null);
  // Scan and Steps belong to the game they were opened on. Scan waits behind the pause
  // card while that game rests. Should another game take the board there
  // (Back to it, Today's daily, a link), Scan goes: it would open on that
  // game and count as help on it, which nobody asked for. Settled while
  // drawing, as both record help in their own effects. Told by what
  // makes it that game: `info` is a new object when only a note on it is
  // put away, and a friend's position is another game than the same puzzle
  const onBoard = info ? [info.puzzle, info.practiceTech, info.dailyNo, info.adventYear, info.adventDoor, info.fromPosition, info.opening].join('/') : '';
  const [assistGame, setAssistGame] = useState(onBoard);
  if (assistGame !== onBoard) {
    setAssistGame(onBoard);
    setScanFor(null);
    if (dialog === 'scan' || dialog === 'steps') setDialog('none');
  }
  const scanFromGuide = (tech: Tech) => {
    const g = useGame.getState();
    setScanFor(tech);
    // Ask the same question as the Scan button. Its answer opens Scan
    // through Controls, with the technique still selected. While the game
    // rests, both wait behind its pause card
    if (!g.assisted && !g.won && useSettings.getState().confirmAssist) {
      setDialog('none');
      g.askAssist('Scan');
    } else setDialog('scan');
  };
  const scanAsked = useRef(false);
  useEffect(() => {
    const answered = scanAsked.current && pendingAssist !== 'Scan';
    scanAsked.current = pendingAssist === 'Scan';
    if (!scanFor || pendingAssist === 'Scan' || dialog === 'scan') return;
    // the technique must not filter the next ordinary Scan; and a question
    // cancelled goes back to the card it was asked from
    setScanFor(null);
    if (answered && dialog === 'none') openLearn({ tab: 'techniques', tech: scanFor });
  }, [pendingAssist, dialog, scanFor]);
  useEffect(() => {
    if (dialog !== 'scan') scanTyped.current = null;
  }, [dialog]);
  useEffect(() => {
    if (dialog !== 'learn' && dialog !== 'practice') {
      practicePosition.current = undefined;
    }
  }, [dialog]);
  // the player's own progress, over all of these (You.tsx); another game on
  // the board (a link, a daily kept on top) closes it
  const youAt = useYou((s) => s.at);
  useLayoutEffect(closeYou, [onBoard]);
  const restart = useGame((s) => s.restart);
  const [victoryDismissed, setVictoryDismissed] = useState(false);
  // A refusal belongs to the cells checked. Replacing a digit can
  // correct the problem without changing the number of givens.
  const [customError, setCustomError] = useState<{ cells: typeof customCells; reason: string } | null>(null);
  // the report dialog, with the hint it is about when it came from "Looks wrong?"
  const [report, setReport] = useState<{ kind: ReportKind; hint?: Step } | null>(null);
  // a first visit opens straight on the board, an easy puzzle and no
  // dialog over it: the playing says what the app is (the owner's call,
  // 2 November 2026); what it stands for is under ⓘ and after a win.
  // From 1 to 24 December it opens on today's door of the advent
  // calendar instead, whose toast says everyone gets the same board (the
  // owner's asking of 25 November 2026; links.ts, startTodaysDoor).
  // The day's daily (playDaily) and the app's own links (openAppLink)
  // open through src/ui/links.ts, which never loses a game under way

  // the season's rules for the theme (src/state/settings.ts, applySeason):
  // the Christmas look on by itself in December for a player who never
  // picked a theme, and gone on 1 January; asked before the first paint,
  // and again when the day changes with the page open
  useLayoutEffect(() => applySeason(today), [today]);
  const christmas = lookAvailable(today);
  const next = nextPreset(settings, christmas);
  const switchPreset = t('Switch to {preset}', {
    preset: next === 'Custom' ? t('Custom||a combination of appearance settings') : next
  });

  // before the first paint, so the app never shows a frame in the wrong look;
  // under Match device the look follows the device while the app is open
  const shown = useShownTheme();
  useLayoutEffect(() => applyTheme(shown), [shown]);

  useAppearance(christmas, shown);

  // With no game saved, a new player's first: from 1 to 24 December today's
  // door of the advent calendar, with its toast (links.ts, startTodaysDoor),
  // when the address named nothing (`home`); otherwise, and on any other day,
  // an easy puzzle. Both give way to whatever the player asks for before they
  // are there (gameStore.ts, whileChosen), and come under what was said when
  // that failed. Only a plain visit (`plain`) draws an Easy S; a refused
  // link, a lesson and every later New game keep their normal generator. But
  // an S is always at hand, so where none could be made one opens all the
  // same: the board is never left empty.
  const [firstDue, setFirstDue] = useState(false);
  const firstComing = useRef<Promise<void> | null>(null);
  const firstGame = (home = false, plain = home && !window.location.hash): Promise<void> => {
    if (firstComing.current) return firstComing.current;
    const open = async () => {
      const empty = () => {
        const now = useGame.getState();
        // (a link whose day's list came once the play had gone opened nothing: a view starts nothing either)
        return !now.info && !now.custom && play.acts();
      };
      const slow = setTimeout(setFirstDue, 750, true);
      try {
        if (!empty() || (home && (await startTodaysDoor()))) return;
        await chosenSettled();
        if (!empty()) return;
        if (!plain) await start({ kind: 'level', level: 'Easy' }, { auto: true });
        await chosenSettled();
        if (!empty()) return;
        // Easy S28 is an outlier for a first game (1660 vs 730–1340).
        // Leave it in the deck for the next draw and in the numbered collection.
        const { puzzle, score, level } = takeLogoPuzzle('Easy', numberedLogoPuzzle('Easy', 28).puzzle);
        openUnderNotice(() => useGame.getState().startGame(puzzle, score, level, null, undefined, undefined, 'other'));
      } finally {
        clearTimeout(slow);
        setFirstDue(false);
      }
    };
    return (firstComing.current = open().finally(() => (firstComing.current = null)));
  };

  // boot: a link of the app's own opens first (src/ui/links.ts): #s=
  // carries a full position (entries, marks, colours), /p/<puzzle> and #p=
  // just the puzzle, /daily/<date> and #daily a day's daily, and a share
  // path may carry a challenger's time (src/content/share.ts). A game under
  // way is put aside, never lost, and the note beside the board offers it
  // back. Otherwise a saved game resumes (or a puzzle being typed in, which
  // has no address of its own), otherwise start an easy one. The /learn/
  // pages deep-link in with #practice=<technique> (start practising it) and
  // #learn=<topic> (open the guide there). It runs once the page holds the
  // play, with the saves read as they are then (src/main.tsx): a link opened
  // in a new tab puts the game under way aside as one opened in the same
  // tab does. A page that came up hidden (a link opened in a background
  // tab) waits until it is first shown, as a view behind the page that
  // plays or holding the play itself (no page held it), so what its link
  // does, a game let go by the one slot among it, is told in a toast the
  // player sees; and it waits for the language's tables, so that toast is
  // in the language a /nb/ or /es/ link chose. StrictMode-guarded.
  useEffect(() => {
    if (!playing || !seen || !tables || (window as any).__sudokuiBooted) return;
    (window as any).__sudokuiBooted = true;
    markActed();
    // (this entry has started: Back or Forward to it follows their rule)
    markStarted();
    setBooted(true);
    const params = new URLSearchParams(window.location.hash.slice(1));
    const learn = params.get('learn');
    if (learn) openLearn(parseLearnParam(learn));
    // reached by Back or Forward (another page of the app in this tab left
    // for this one, or this one came back from the back-forward cache) on
    // an entry the app had started on (traversed: a restored or reopened
    // tab that never started there opens its link as a link does): as in
    // the tab (popstate, below), only a game this page holds comes back,
    // and none is let go; an address that names no game held here opens
    // nothing over the board, and the address goes back to the board's
    // game. (With no game saved at all, the address opens.)
    const saved = useGame.getState();
    const backForward = traversed() && !!(saved.info || saved.custom);
    const practice = techFromParam(params.get('practice') ?? '');
    if (practice && PRACTICE_TECHS.includes(practice) && !backForward) {
      // a Learn page's Practice link: from a page, the game under way
      // cannot be seen, so it goes aside as for any link, and nothing is asked
      // (cancelled, or none could be made: a new player still gets a first game)
      void start({ kind: 'tech', tech: practice }, { link: true }).then((opened) => {
        if (!opened) void firstGame();
      });
      return;
    }
    const link = readAppLink(window.location);
    if (backForward) {
      // (a hash link still on its way when the page was reloaded waits again,
      // while there is room for it: as in the tab, below)
      const waiting = readAppLink({ pathname: '/', search: '', hash: window.location.hash });
      if (waiting && !holds(waiting) && !noRoom()) return void openHashLink(waiting, 'history').then(() => firstGame());
      if (link && holds(link)) backTo(link);
      return void firstGame();
    }
    if (!link) {
      const cut = sayCut(window.location.hash);
      return void firstGame(!cut, !learn && !window.location.hash);
    }
    void openAppLink(link, 'boot').then((did) => {
      if (did.opened) return;
      // a share page promised a puzzle the app cannot play: say so, then
      // go on as with no link. What any other link's refusal said stays as
      // well: a daily or a door whose day has not come, a door of a
      // calendar that has closed, a list that could not be loaded
      // (src/ui/links.ts). The first game of a new player, which starts in
      // its place, comes under the line that says why (openUnderNotice)
      sayRefused(link, did);
      // (dropped: another address, or a game the player asked for, came first. Should nothing come of that either, there is still a first game)
      void firstGame();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, seen, tables]);

  // the win screen put away stays away for that solve, an Undo and the
  // same digit again included (the same solve, recordWin); a new game, the
  // same puzzle by Restart or the solved daily chosen again among them,
  // shows its own
  const solved = useGame((s) => s.solved);
  useEffect(() => {
    if (!solved) setVictoryDismissed(false);
  }, [solved, info?.puzzle]);

  // a link put into the address bar while this page was a view: opened
  // once it holds the play again without a reload (src/main.tsx)
  const heldLink = useRef<{ link: AppLink; from: 'tab' | 'history' } | null>(null);
  const lostPlay = useRef(false);
  useEffect(() => {
    if (!booted) return;
    if (!playing) return void (lostPlay.current = true);
    const held = heldLink.current;
    heldLink.current = null;
    if (held?.from === 'history' && noRoom()) returnTo(held.link);
    else if (held) void openHashLink(held.link, held.from).then(() => firstGame());
    // the play went before the first game was there, and no other page opened
    // one (the start-up's own link, still on its way, comes before it)
    else if (lostPlay.current) void firstGame(!readAppLink(window.location));
    lostPlay.current = false;
  }, [playing, booted]);

  // Back and Forward (popstate) to an address: a game this page holds comes
  // back, as a link to it brings it, but never by letting one go (backTo).
  // An address that names no game held here opens nothing over the board:
  // the address goes back to the board's game
  const returnTo = (link: AppLink | null) => {
    // a dialog asked about the game it swaps away (Restart?, Steps, Share)
    // goes with that game, as the store's questions do
    const was = useGame.getState().info;
    if (link && holds(link) && backTo(link) && useGame.getState().info !== was) {
      setDialog('none');
      setReport(null);
    }
    // whichever game stands there now, the address is its own: the one Back
    // led to may still hold a link's hash after another game's path
    const back = boardAddress();
    // no game at all, as the link left was to open the first: the address
    // Back leads to opens, as at start-up
    if (!back) return void (link && openHashLink(link, 'history'));
    try {
      window.history.replaceState(entryState(), '', back);
    } catch {
      /* an origin that allows no path of its own: the address stays */
    }
  };

  // a link opened in this tab (its hash changed): opened as at start-up,
  // a game under way put aside. The path is the address bar's own, the
  // puzzle on the board, so only the hash is read: the one the change went
  // to, as the event names it. The address bar may no longer show it when
  // the event comes: a game that has just opened writes its own address
  // (below), and when that lands between the change and its event the hash
  // is gone from the bar, though the link was followed all the same.
  // Back and Forward (popstate) bring back a game this page holds, as a link
  // to it does (returnTo): the game set aside by a link in this tab swaps
  // back, so the board is again the game the address bar names. An address
  // that names no game held here (one let go, one never played on and
  // replaced) opens nothing. A hash link opens as any link does, unless a
  // game would go for it, now or once its puzzle or the day's list is there
  useEffect(() => {
    // the hash addresses popstates have followed already, oldest first: the
    // hashchange of each, where one comes, is the same press. More than one
    // may wait, as two changes made at once bring both their popstates first
    let followed: string[] = [];
    // a view's popstate does nothing, and its hashchange follows: how the page came to it
    let cameBack = false;
    const onHash = (e: HashChangeEvent) => {
      const done = followed.indexOf(e.newURL);
      if (done >= 0) return void (followed = followed.slice(done + 1));
      followHash(e.newURL ? new URL(e.newURL).hash : window.location.hash, cameBack);
      cameBack = false;
    };
    const followHash = (hash: string, back: boolean) => {
      const from = back ? 'history' : 'tab';
      const link = readAppLink({ pathname: '/', search: '', hash });
      // a view acts on nothing (src/state/play.ts): a link put into its
      // address bar waits for the play (below), or for the reload that
      // takes it, which keeps the hash (src/main.tsx)
      if (!play.acts()) return void (heldLink.current = link && { link, from });
      markEntry(back);
      if (!link) {
        if (sayCut(hash)) hashDone();
        return;
      }
      // a dialog asked about the game the link puts aside (Restart?, Steps,
      // Share) goes with that game, as it does on Back and Forward below. A
      // link that opened nothing closes nothing: the player may be typing in
      // Import by then, over a game they chose meanwhile
      const was = useGame.getState().info;
      void openHashLink(link, from).then((opened) => {
        if (opened && useGame.getState().info !== was) {
          setDialog('none');
          setReport(null);
        }
      });
    };
    const onPop = (e: PopStateEvent) => {
      const back = wasHere(e);
      if (!play.acts()) {
        followed = [];
        cameBack = back;
        // the link of the entry left goes with it (the hashchange that comes
        // where this one has a link of its own brings that one)
        heldLink.current = null;
        if (back) markEntry(true);
        return;
      }
      // a hash link: followed here, as no hashchange comes when the entry
      // left has another path (the board's own address, written since). One
      // that Back or Forward leads to, left before it opened, lets no game
      // go: with one on the board and another kept, it brings back the kept
      // one if it names that, and else opens nothing (below)
      const hashLink = readAppLink({ pathname: '/', search: '', hash: window.location.hash });
      if (hashLink) {
        followed.push(window.location.href);
        if (!back || !noRoom()) return followHash(window.location.hash, back);
      }
      // Back left the link before its puzzle or day's list arrived. Even
      // when the board stays put, the old request must no longer open. What
      // the player chose in the app (New, Import) is not the link's: it goes on.
      leaveAddress();
      // (such a link's path names the game it was followed from, and that is not where the press leads)
      returnTo(!hashLink ? readAppLink(window.location) : holds(hashLink) ? hashLink : null);
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  // keep the address bar shareable: it always points at the current
  // puzzle, at the address that previews when pasted into a chat, in the
  // app's language (the Worker and the service worker both answer it with
  // the app, src/content/home.ts). The band and the score stay out of it
  // while the rating is hidden and the game is on (the share dialog still
  // puts them in a link made for someone else), and so does a challenger's
  // time: the player's own copy of the link should not carry it. The
  // tab's title, which a share page sets to its puzzle, goes back to the
  // app's own, so it never names a puzzle that has left the board. A
  // puzzle being typed in has no address yet: the bar shows the home page,
  // so a reload keeps the entry (the boot, above) rather than reopening the
  // game that was on the board before it.
  useEffect(() => {
    // (not before the start-up has read the address: a page that came up
    // hidden as a view keeps the link it was opened with; and not while
    // this page is a view, which carries the home address, src/main.tsx,
    // until the play comes back)
    if (!booted || !playing) return;
    // Keep the static search title in the HTML and name an open tab
    // with the same information as the visible header.
    const told = !custom && rating && (!hideRating || won);
    nameTab(told && !ownNumber ? `sudokUI | ${rating.score}` : told && ownText?.number ? `sudokUI | ${ownText.short}` : 'sudokUI');
    if (custom) {
      try {
        window.history.replaceState(entryState(), '', langRoot(lang));
      } catch {
        // an origin that allows no path of its own (a file:// build): at
        // least the old puzzle's hash goes, so a reload does not reopen it
        window.history.replaceState(entryState(), '', window.location.pathname);
      }
      return;
    }
    if (!info?.puzzle) return;
    try {
      // a published daily's address is its day (src/content/dailies.ts)
      window.history.replaceState(entryState(), '', boardAddress()!);
    } catch {
      // an origin that allows no path of its own (a file:// build): the
      // hash link still names the puzzle, and the app still reads it
      window.history.replaceState(entryState(), '', `#p=${info.puzzle}`);
    }
  }, [booted, playing, custom, info?.puzzle, info?.level, info?.score, info?.dailyNo, info?.dailyKey, info?.adventYear, info?.adventDoor, lang, hideRating, rating?.score, ownNumber, ownText?.short, won]);

  // a daily result that could not be sent goes on the next open, and when
  // the connection comes back (src/state/dailyStats.ts): from the page that
  // plays, which alone writes what came of it
  useEffect(() => {
    if (!playing) return;
    const flush = () => void useDailyStats.getState().flushPending();
    flush();
    window.addEventListener('online', flush);
    return () => window.removeEventListener('online', flush);
  }, [playing]);

  // the clock counts only while the board can be seen: it stops when the
  // page is hidden or left (another app, the screen off, a reload, the
  // update bar's among them) and is saved as it stood, so a page the
  // system closes in the background comes back at that time. A game under
  // way pauses, so the player comes back to the pause card; one not yet
  // played on runs on when shown again (gameStore.ts, setAway). A view's
  // clock stands still too, as if hidden: the game carries on elsewhere
  useEffect(() => {
    const setAway = useGame.getState().setAway;
    const onVisibility = () => setAway(document.visibilityState === 'hidden' || !play.acts());
    const onHide = () => setAway(true);
    const onShow = () => {
      if (document.visibilityState !== 'hidden') onVisibility();
    };
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onHide);
    window.addEventListener('pageshow', onShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('pageshow', onShow);
    };
  }, [playing]);

  // the plays counted (src/state/telemetry.ts): what waits goes on the
  // open, when the app is hidden or left, and when the connection comes
  // back; from the page that plays (a view has none of its own)
  useEffect(() => {
    if (!playing) return;
    const flush = () => void useTelemetry.getState().flush();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    flush();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    window.addEventListener('online', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('online', flush);
    };
  }, [playing]);

  // On a short screen Next puzzle can be pressed well below row one.
  // Reveal the new grid without moving the page on a find or a redraw.
  const layout = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (info?.practiceTech && layout.current) layout.current.scrollTop = 0;
  }, [info?.practiceTech, info?.puzzle]);

  // toasts fade a few seconds after they can be seen: one that came while
  // the page was hidden waits until it is shown. Each notice is timed from
  // when it came (noticeId), the same words said again too
  // A last-step jump can be followed by a win before its Undo tip
  // expires. Retire that board feedback as the result takes focus.
  // Keep any message about a saved game that was let go.
  useLayoutEffect(() => {
    if (won && !useGame.getState().letGo && useGame.getState().notice) clearNotice();
  }, [won, clearNotice]);
  const gameToast = [notice, letGo].filter(Boolean).join(' ');
  useEffect(() => {
    if (!gameToast || away) return;
    // long notices stay long enough to be read
    const id = setTimeout(clearNotice, Math.max(3500, gameToast.length * 70));
    return () => clearTimeout(id);
  }, [gameToast, noticeId, away, clearNotice]);

  // a first visit's "You can open sudokUI offline" (the service worker's, main.tsx)
  // is said once by the toast, as any notice is: it lets every touch through
  // and stands clear of the keys. Play comes first: it waits while a notice
  // of the game is up (in December the door's, which a first visit opens
  // with), a dialog is open, a new version asks for a reload, or the page is
  // hidden, and a notice or dialog that comes while it is up takes its place
  // and it comes back after, as the update bar's line did. Said for its
  // time, it is done
  const dialogUp =
    !!youAt || (dialog !== 'none' && (dialog !== 'advent' || calendarOpen(today))) || !!genState || (won && !victoryDismissed) || (!!(contractPrompt || pendingAssist) && !resting) || !!keepAsk;
  // the board still empty after a wait anyone can notice (firstGame): said
  // for as long as it lasts, where nothing else is said or open
  const loadingUp = firstDue && !info && !custom && !gameToast && !away && !dialogUp;
  const boardSave = useAppStatus((s) => s.boardSave);
  const saveWarning = t('Could not save this game. Closing or reloading may lose your moves.');
  const warningUp = boardSave === 'failed' && !gameToast && !away && !dialogUp && !loadingUp;
  useEffect(() => {
    if (!warningUp) return;
    const id = setTimeout(() => {
      if (useAppStatus.getState().boardSave === 'failed') useAppStatus.setState({ boardSave: 'warned' });
    }, Math.max(6000, saveWarning.length * 70));
    return () => clearTimeout(id);
  }, [warningUp, saveWarning]);
  const offlineUp = useAppStatus((s) => s.offlineReady && !s.updateReady) && !warningUp && !gameToast && !away && !dialogUp && !loadingUp;
  const offlineLine = t('You can open sudokUI offline.');
  const toast = gameToast || (loadingUp ? t('Loading…') : warningUp ? saveWarning : offlineUp ? offlineLine : '');
  useEffect(() => {
    if (!offlineUp) return;
    const id = setTimeout(useAppStatus.getState().offlineSaid, Math.max(3500, offlineLine.length * 70));
    return () => clearTimeout(id);
  }, [offlineUp, offlineLine]);

  // a toast never hides a number key the player can see: on a short phone
  // the keys stand at the foot of the screen, where the toast does, and
  // the notice of a press that put nothing in says to hold one of them.
  // Nor the Multi switch while Multi is on, which says how many cells are
  // selected and holds the ✕ that clears them: Multi's own notice stood
  // over it on a 320 x 568 phone. It moves above them (toastPlace.ts),
  // before it is first drawn and again as the page scrolls or the window
  // changes while it is up
  const toastBox = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = toastBox.current;
    if (!box) return;
    box.style.bottom = '';
    box.removeAttribute('data-inline');
    if (!toast || away) return;
    // If the player can see the check, announce the find once without
    // covering the controls. Keep other notices and the trainer's feedback.
    const find = !letGo && practiceStanding === 'found' && info?.practiceTech && toast === foundNotice(info.practiceTech);
    const place = () => {
      const visible = find && Array.from(document.querySelectorAll('.practice-found')).some((mark) => {
        const r = mark.getBoundingClientRect();
        return r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight;
      });
      box.toggleAttribute('data-inline', !!visible);
      if (!visible) placeToast(box, document.querySelectorAll<HTMLElement>('.numpad .num-btn, .multi-switch.on'));
    };
    place();
    let frame = 0;
    const later = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          place();
        });
    };
    window.addEventListener('scroll', later, { capture: true, passive: true });
    window.addEventListener('resize', later);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', later, { capture: true });
      window.removeEventListener('resize', later);
    };
  }, [toast, noticeId, away, letGo, practiceStanding, info?.practiceTech]);

  // hold-modifier temporary modes: Shift = corner, Ctrl/Alt = centre,
  // Shift together with Ctrl/Alt = colour; release returns to the base mode
  useEffect(() => {
    const applyModifiers = (e: KeyboardEvent) => {
      if (e.metaKey) return void setTempMode(null); // leave Cmd shortcuts alone
      const other = e.ctrlKey || e.altKey;
      setTempMode(
        e.shiftKey && other ? 'color' : e.shiftKey ? 'corner' : other ? 'center' : null
      );
    };
    const onUp = (e: KeyboardEvent) => applyModifiers(e);
    const onBlur = () => setTempMode(null);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [setTempMode]);

  /** the top bar's rating group: how much of the rating it has room for (RatingGauge.tsx) */
  const metaRef = useRef<HTMLDivElement>(null);
  // (a practice's state stands in the bar too, and is longer or shorter as it changes)
  const chip = useYouChip();
  useRatingFit(metaRef, [!!info, rating?.level, rating?.score, ownText?.short, info?.practiceTech, practiceStanding, practiceFinds, hideRating, showGauge, won, lang, !!devInfo, chip?.name, chip?.number]);

  /** where a pointer landed on the page's empty space, until it lifts (emptySpace.ts) */
  const pageTap = useRef<Landing | null>(null);
  // beside the board, the keys give a little height where that lines the
  // Assist box up with the board's foot (keysGive.ts)
  const sideMain = useRef<HTMLDivElement>(null);
  useKeysGive(sideMain);

  // how focus last arrived, for Space (shortcutKeys.ts): followed from
  // the start, not anew whenever the handler below is replaced
  const keyFocus = useRef<ReturnType<typeof followKeyFocus> | null>(null);
  useEffect(() => {
    const follow = followKeyFocus();
    keyFocus.current = follow;
    return () => {
      follow.stop();
      keyFocus.current = null;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // a view acts on nothing: the cover's own button is the browser's (src/state/play.ts)
      if (!play.acts()) return;
      // which game to keep is asked: no key opens another meanwhile, N among them
      if (useGame.getState().keepAsk) return;
      // the shortcut a key names: a letter by its character, the rest by
      // its place (shortcutKeys.ts)
      const k = shortcutKey(e);
      // Only the win screen takes N for the next practice. Any other
      // dialog, including one over the win screen, blocks the board's keys.
      if (document.querySelector(k === 'KeyN' ? '.modal-backdrop:not(.solved-backdrop)' : '.modal-backdrop')) return;
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      // Space presses a button the player reached with Tab, as anywhere
      // else; on the board, the page or a button the mouse pressed (focus
      // given back to it by Escape too) it cycles the mode
      if (e.code === 'Space' && keyFocus.current?.spaceIsControls(e)) return;
      if (!e.metaKey) {
        const other = e.ctrlKey || e.altKey;
        const shift = shiftHeld(e);
        setTempMode(
          shift && other ? 'color' : shift ? 'corner' : other ? 'center' : null
        );
      }
      const mod = e.metaKey || e.ctrlKey;
      // a key held down repeats (the OS sends keydowns with repeat set).
      // Digits, Swap, Space, the mode keys, H, B, E, M, P and N each act once
      // per press, or a held digit would put itself in and take itself out
      // again: only moving, erasing and undo/redo repeat. The repeats the
      // first press kept from the page (scrolling, typing) are kept too
      const repeatable =
        e.code.startsWith('Arrow') || e.code === 'Backspace' || e.code === 'Delete' || (mod && (k === 'KeyZ' || k === 'KeyY'));
      // Enter on a focused button clicks it on every keydown, so its repeats
      // are kept from the page too: one press of a number key, one entry
      if (e.repeat && !repeatable) {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter' || /^(Digit|Numpad)[1-9]$/.test(e.code)) e.preventDefault();
        return;
      }
      // paused, the pause card covers the board: keys act on nothing behind
      // it (no Undo, no hint, no mode, the chain trainer stays open). Only P
      // resumes, and Tab, Enter and Space on a focused button stay the
      // browser's. A key meant for the board says why it does nothing
      const now = useGame.getState();
      if (now.paused && !now.won && k !== 'KeyP') {
        const forBoard =
          /^(Digit|Numpad)[0-9]$/.test(e.code) ||
          e.code.startsWith('Arrow') ||
          e.code === 'Backspace' ||
          e.code === 'Delete' ||
          (k.startsWith('Key') && !e.altKey && (!mod || k === 'KeyZ' || k === 'KeyY')) ||
          e.code === 'Space';
        if (forBoard) {
          e.preventDefault();
          useGame.setState({ notice: translator()(PAUSED_KEYS) });
        }
        return;
      }
      // walking a hint: the arrow keys step through its frames, Escape
      // returns to the whole drawing
      const walking = useGame.getState().hintStage === 'walk';
      if (walking && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
        e.preventDefault();
        useGame.getState().walkHint(e.code === 'ArrowRight' ? 1 : -1);
        return;
      }
      if (walking && e.code === 'Escape') {
        useGame.getState().revealHint();
        return;
      }
      if (mod && k === 'KeyZ' && !e.shiftKey) return void (e.preventDefault(), undo());
      if (mod && (k === 'KeyY' || (k === 'KeyZ' && e.shiftKey)))
        return void (e.preventDefault(), redo());
      if (mod && k === 'KeyA')
        return void (e.preventDefault(), select(Array.from({ length: 81 }, (_, i) => i), false));
      // any other letter with Ctrl, Cmd or Alt is the browser's or the system's
      // (Ctrl+H, Cmd+W, Alt+D...): it never wipes, pauses or hints
      if ((mod || e.altKey) && k.startsWith('Key')) return;
      if (e.code.startsWith('Digit') || e.code.startsWith('Numpad')) {
        const d = Number(e.code.replace('Digit', '').replace('Numpad', ''));
        if (d >= 1 && d <= 9) {
          e.preventDefault();
          // the chain trainer open: the digit is the selected cell's
          // candidate, as a tap on it would be, and never goes on the board
          if (useGame.getState().chain) return void useGame.getState().chainKey(d);
          // held modifiers already routed via the temporary mode; while a
          // digit is armed the key chooses the armed digit instead, as the
          // number keys on screen do. A key held down makes no corner
          // mark, so a press that enters nothing says how one is made here
          numberKey(d, 'keyboard');
          return;
        }
      }
      switch (k) {
        case 'Backspace':
        case 'Delete':
          if (useGame.getState().chain) {
            e.preventDefault();
            useGame.getState().chainUndo();
            break;
          }
          e.preventDefault();
          // held modifiers route through the temporary mode, so
          // Shift+Backspace erases corner marks, Ctrl+Backspace centre
          // marks, both together colours — full wipe lives on W
          erase();
          break;
        case 'KeyW':
          wipe();
          break;
        case 'KeyD':
          // deselect — the Escape alternative for fullscreen browsers,
          // where Escape exits fullscreen instead
          select([], false);
          break;
        case 'KeyN': {
          const tech = useGame.getState().info?.practiceTech;
          if (tech) start({ kind: 'tech', tech });
          break;
        }
        case 'Space': {
          e.preventDefault();
          const order = ['digit', 'corner', 'center', 'color'] as const;
          setMode(order[(order.indexOf(useGame.getState().mode) + 1) % order.length]);
          break;
        }
        // Ctrl/Cmd with C, X and V copy, cut and paste: the mode stays
        case 'KeyZ':
          if (mod || e.altKey) break;
          setMode('digit');
          break;
        case 'KeyX':
          if (mod || e.altKey) break;
          setMode('corner');
          break;
        case 'KeyC':
          if (mod || e.altKey) break;
          setMode('center');
          break;
        case 'KeyV':
          if (mod || e.altKey) break;
          setMode('color');
          break;
        case 'KeyH': {
          // H walks the hint: ask, then reveal, then apply; the first
          // assist of a clean game asks the same question the button does
          const g = useGame.getState();
          if (!g.info || g.chain) break;
          if (g.hintStage === 'tech') g.revealHint();
          else if (g.hintStage === 'full' || g.hintStage === 'walk') g.applyHint();
          // (a solved board has no hint to give, and no question to ask)
          else if (g.assisted || g.won || !useSettings.getState().confirmAssist) requestHint();
          else g.askAssist('Hint');
          break;
        }
        case 'KeyS': {
          // Ctrl/Cmd+S is the browser's
          if (mod || e.altKey) break;
          // Shift+S gathers the marks (selection or board) into the layer
          // of the mode chosen (Shift itself makes the mode Corner while
          // held, so the base mode decides); S swaps corner and centre marks
          if (e.shiftKey) {
            const g = useGame.getState();
            g.gatherMarks(listLayer(g.mode));
          } else convertMarks();
          break;
        }
        case 'KeyP': {
          // from the pause card's own button, the focus goes back to the
          // board as the card goes, not to the page
          const inCard = !!(document.activeElement as Element | null)?.closest?.('.pause-card');
          togglePause();
          if (inCard) document.querySelector<SVGElement>('svg[role="application"]')?.focus();
          break;
        }
        case 'KeyL':
          openLearn();
          break;
        case 'KeyB': {
          // the ring around cells with two candidates, on or off
          if (mod || e.altKey) break;
          useGame.getState().setBivalueHighlight(!useSettings.getState().highlightBivalue);
          break;
        }
        case 'KeyE': {
          // the eye: every pencil mark and candidate out of sight, or back (Ctrl+E is the browser's)
          if (mod || e.altKey) break;
          useGame.getState().toggleHideMarks();
          break;
        }
        case 'KeyM': {
          // Cmd+M minimises the window, Ctrl+M is the browser's: not ours
          if (mod || e.altKey) break;
          const g = useGame.getState();
          g.setMultiSelect(!g.multiSelect);
          break;
        }
        case 'Escape': {
          const g = useGame.getState();
          if (g.chain) g.endChain();
          else {
            // the way out of multi-select, as of a selection
            if (g.multiSelect) g.setMultiSelect(false);
            select([], false);
          }
          break;
        }
        case 'ArrowUp':
        case 'ArrowDown':
        case 'ArrowLeft':
        case 'ArrowRight': {
          e.preventDefault();
          // A held arrow may repeat before React has painted the last move.
          const selected = useGame.getState().selection;
          const cur = selected.length ? selected[selected.length - 1] : 40;
          let r = Math.floor(cur / 9);
          let c = cur % 9;
          if (e.code === 'ArrowUp') r = (r + 8) % 9;
          if (e.code === 'ArrowDown') r = (r + 1) % 9;
          if (e.code === 'ArrowLeft') c = (c + 8) % 9;
          if (e.code === 'ArrowRight') c = (c + 1) % 9;
          const next = r * 9 + c;
          // Keep the cursor last even on a revisit. A set union alone
          // leaves it stuck at the last *new* cell.
          const extend = e.shiftKey || e.metaKey || e.ctrlKey;
          const moved = extend ? [...selected.filter(cell => cell !== next), next] : [next];
          select(moved, false);
          setKeySelection(moved);
          break;
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [numberKey, erase, wipe, undo, redo, setMode, requestHint, select, togglePause, convertMarks, start]);

  return (
    <>
      {/* a page that does not hold the play is a view: inert behind the cover */}
      <div
        className="app"
        inert={playing ? undefined : ''}
        // touch has no Escape key: a tap on the page's empty space clears
        // the selection, and puts down an armed digit with it. Any empty
        // space, since a phone has next to no margin round the board: the
        // blank of the top bar, between and around the controls, the
        // margins; never a control, the board, a dialog or a notice
        // (emptySpace.ts). A tap, not any touch: a scroll that starts
        // there (on a tablet, or in multi-select, where the board keeps
        // its own touches) ends in a pointercancel, never here, and
        // leaves the selection as it was. Not behind the pause card,
        // where the controls rest and a press on one lands on the page
        onPointerDown={(e) => {
          pageTap.current = landing(e);
        }}
        onPointerUp={(e) => {
          const down = pageTap.current;
          pageTap.current = null;
          if (!lifted(down, e) || resting) return;
          const g = useGame.getState();
          if (g.selection.length > 0 || g.armedDigit !== null) select([], false);
        }}
        onPointerCancel={() => {
          pageTap.current = null;
        }}
      >
        <header className="topbar">
          <div className="brand">
            {/* the Split S is decorative: a screen reader
                hears the name once, "sudokUI", as on the static pages */}
            <span className="brand-mark" aria-hidden="true">{BRAND[1]}</span>
            <h1>
              {BRAND[0]}<span className="brand-ui">{BRAND[1]}</span>
            </h1>
          </div>
          {info && (
            <div className="game-meta" ref={metaRef}>
              {/* the level's badge, and the 🎲 of a hidden level, open New
                  game: on a phone New is under the board, a scroll away, and
                  the level is where a player looks to change it. The badge
                  keeps its look; the button around it has a finger's room
                  (styles.css, .level-chip) and says what a press does */}
              {hideRating && !won ? (
                <button
                  className="level-chip hidden-rating"
                  onClick={() => setDialog('new')}
                  title={t('Difficulty hidden: opens {newGame}', { newGame: t('New game') })}
                  aria-label={t('Difficulty hidden: opens {newGame}', { newGame: t('New game') })}
                >
                  <span className="level-badge level-hidden">🎲 {t('hidden||the difficulty, until the puzzle is solved')}</span>
                </button>
              ) : rating && (
                <>
                  {/* (the title names the level in full where a narrow phone shortens it) */}
                  <button
                    className="level-chip"
                    onClick={() => setDialog('new')}
                    title={t('{level}: opens {newGame}', { level: t.level(rating.level), newGame: t('New game') })}
                    aria-label={t('{level}: opens {newGame}', { level: t.level(rating.level), newGame: t('New game') })}
                  >
                    <span className={`level-badge level-${rating.level.toLowerCase()}`}>{t.level(rating.level)}</span>
                  </button>
                  <button
                    className="score-btn"
                    onClick={() => setDialog('ratings')}
                    aria-haspopup="dialog"
                    title={t('Compare and switch puzzle ratings')}
                    aria-label={
                      ownText
                        ? t('sudokUI rating: {score}. Compare and switch puzzle ratings', { score: ownText.words })
                        : t('HoDoKu rating {score}. Compare and switch puzzle ratings', { score: rating.score })
                    }
                  >
                    <span className="rating-word">
                      {ownText ? t("sudokUI rating||the puzzle's number, before it") : t("HoDoKu rating||the puzzle's score, before the number")}
                      {NBSP}
                    </span>
                    {/* where the bar has no room for the words, HoDoKu's number
                        carries its H. Ours stands plain: the bar begins with our logo */}
                    {!ownText && <HodokuMark />}
                    <strong>{ownText ? ownText.short : rating.score}</strong> <span className="mini-i" aria-hidden="true" />
                  </button>
                  {/* the gauge is HoDoKu's dial, so it does not stand beside another number */}
                  {showGauge && !ownText && <RatingGauge level={rating.level} score={rating.score} puzzle={info.puzzle} />}
                </>
              )}
              {info.practiceTech && (
                <span className="practice-badge">{t('Practice: {tech}', { tech: t.tech(info.practiceTech) })}</span>
              )}
              {/* and its state after the label, where the controls stand
                  beside the board (styles.css, .practice-top): there the
                  practice bar is at the column's foot, under the fold of
                  a short window and whenever a hint leads the column, and
                  this bar is the one place always in sight */}
              {info.practiceTech && !custom && <PracticeState key={info.puzzle} standing={practiceStanding} finds={practiceFinds} className="practice-top" />}
            </div>
          )}
          {devInfo && (
            <DeveloperButton rating={devRating} compare={settings.showDevRating} onOpen={() => setDialog('developer')} />
          )}
          <div className="topbar-right">
            {/* A shortcut to You. Keep the badge while there is room (RatingGauge.tsx, useRatingFit) */}
            {chip && (
              <button className="you-chip" onClick={() => openYou()} title={chip.label} aria-label={chip.label}>
                <TitleIcon title={chip.title} />
                <span>{chip.name}</span>
                {chip.number && <strong>{chip.number}</strong>}
              </button>
            )}
            {showTimer && <Timer />}
            {/* a solved game's clock has stopped for good: nothing to pause or resume */}
            <button
              className="icon-btn"
              onClick={togglePause}
              disabled={won}
              {...controlArt(pauseIcon(paused, won))}
              title={t('Pause (P)')}
              aria-label={t(paused && !won ? 'Resume game' : 'Pause game')}
            />
            <button
              className="icon-btn theme-btn"
              {...controlArt('🎨')}
              onClick={() => {
                settings.choosePreset(next, today);
                tellDoorLook();
              }}
              title={switchPreset}
              aria-label={switchPreset}
            />
            <button
              className="icon-btn"
              onClick={() => setDialog('info')}
              {...controlArt('ⓘ')}
              title={t('How to play, modes & shortcuts')}
              aria-label={t('How to play, modes and shortcuts')}
            />
            <button
              className="icon-btn gear"
              onClick={() => setDialog('settings')}
              {...controlArt('⚙')}
              title={t('Settings')}
              aria-label={t('Settings')}
            />
          </div>
        </header>

        <main
          ref={layout}
          className="layout"
          onTouchEnd={(e) => {
            // Pointerup can solve the board before the browser synthesizes
            // its click. That click can land on a brand new result button
            // (including Share). Cancel only the finishing touch, whether
            // a digit key or a cell with a digit armed. The result dialog
            // sits outside main, so its own first tap works immediately.
            if (e.cancelable && useGame.getState().won && e.target instanceof Element && e.target.closest('.num-btn, svg.board')) {
              e.preventDefault();
            }
          }}
        >
          <div className="board-col">
            <Grid cursor={selection === keySelection && selection.length > 1 ? selection[selection.length - 1] : undefined} />
            <SetTracker />
            {/* "Hide marks" is on: said under the board, so a board without
                a mark is never a puzzle to the player. It takes no room
                (styles.css): nothing moves as it comes and goes. Not on a
                solved board, which has no marks, or behind the pause card */}
            {hideMarks && !won && !paused && (
              <p className="marks-hidden">
                <EyeIcon off />
                {t('Marks hidden')}
              </p>
            )}
            {/* while paused, Nutella moves onto the pause card instead */}
            {showPoodle && <Poodle paused={paused && !won} />}
          </div>
          {/* behind the pause card the controls rest: dimmed, and inert, so
              Tab and a screen reader reach only the notes and the menu row
              beside it (useResting) */}
          <aside className={`side${resting ? ' paused' : ''}`}>
            <SetAsideNote />
            <PastDailyNote onToday={() => void playDaily()} />
            {/* the menu row and the controls: beside the board, a block
                that reaches down to the board's foot (styles.css,
                .side-main); in one column no box at all */}
            <div className="side-main" ref={sideMain}>
              <div className="menu-row">
                <button onClick={() => setDialog('new')}>
                  <span className="menu-icon" {...controlArt('▦')} />{t('New')}
                </button>
                <button
                  className={info?.practiceTech ? 'active' : ''}
                  onClick={() => {
                    setPracticeBack(undefined);
                    setDialog('practice');
                  }}
                  title={t('Practice and the theory of every technique')}
                >
                  <span className="menu-icon" {...controlArt('🎓')} />{t('Learn')}
                </button>
                <button onClick={() => openImport()}>
                  <span className="menu-icon" {...controlArt('⇅')} />{t('Import')}
                </button>
                {/* a puzzle being typed in has no link yet: the tap says so */}
                <button
                  aria-disabled={custom || undefined}
                  onClick={() =>
                    custom
                      ? useGame.setState({ notice: t('A puzzle being typed in has no link yet. Press {button} first', { button: t('Check & play') }) })
                      : setDialog('share')
                  }
                >
                  <span className="menu-icon" {...controlArt('🔗')} />{t('Share')}
                </button>
                <button onClick={(e) => { restartPress.remember(e); setDialog('restart'); }} title={custom ? t('Clear the board') : t('Reset this puzzle and the timer')}>
                  <span className="menu-icon" {...controlArt('↺')} />{t('Restart')}
                </button>
              </div>
              <Controls
                onShowSteps={info && !custom ? () => setDialog('steps') : undefined}
                onScan={info && !custom ? () => setDialog('scan') : undefined}
              />
            </div>
            {/* a practice puzzle's bar: what there is to do, and whether it
                is done, in sight at every moment (docs/technique-stats.md,
                "The practice bar"). Before the find the goal, in words no
                one reads as "find them all" or "find the one we chose";
                at the find the mark, and Next puzzle filled: the next
                thing to do (until then it is a skip, and quiet); each
                further find counted beside the mark. Where there is no
                goal any more and no find (a hint played the technique,
                the board is solved without it: usePracticeStanding) it
                says so, and Next puzzle is filled there too. The
                technique's name is a button in all but its box: words in
                the line, so a long name runs on after "Practicing" and
                wraps as text does, from the left (a <button> is a box of
                its own: it took a line to itself and stood centred in
                it). A bar whose technique
                can be built in the chain trainer keeps Build it
                yourself's place when that button goes (found, or the
                trainer open), so Next puzzle keeps its own and the bar
                its height, also where the two stand one over the other */}
            {info?.practiceTech && !custom && (
              <div className={`practice-bar${chainTarget ? ' two-rows' : ''}`}
                data-scratch={!info.opening || undefined} inert={resting ? '' : undefined}>
                <span className="practice-label">
                  {rich(t('Practicing {tech}'), {
                    tech: (
                      <span
                        role="button"
                        tabIndex={0}
                        className="learn-link practice-tech"
                        onClick={() => openLearn({ tab: 'techniques', tech: info.practiceTech! })}
                        onKeyDown={(e) => {
                          // a button's own keys: Enter, and Space where the keyboard
                          // brought the focus here (after a click Space stays the
                          // board's mode key: shortcutKeys.ts)
                          if (e.key !== 'Enter' && !(e.code === 'Space' && keyFocus.current?.spaceIsControls(e.nativeEvent))) return;
                          e.preventDefault();
                          if (!e.repeat) openLearn({ tab: 'techniques', tech: info.practiceTech! });
                        }}
                        title={t('What is {name}? Open the technique guide', { name: t.tech(info.practiceTech) })}
                        aria-haspopup="dialog"
                      >
                        <strong>{t.tech(info.practiceTech)}</strong>
                      </span>
                    )
                  })}
                </span>
                <PracticeState key={info.puzzle} standing={practiceStanding} finds={practiceFinds} />
                <PracticeCoach ready={!!info.opening && !!practiceTarget} hidden={practiceStanding !== 'goal' || !!chain} />
                {coachingChain && <ChainCount n={chain.nodes.length} />}
                <div className="practice-actions">
                  {coachingChain ? <EndChain /> : chainTarget && (
                    <button
                      className={practiceStanding !== 'goal' || chain ? 'quiet gone' : 'quiet'}
                      disabled={practiceStanding !== 'goal' || !!chain}
                      aria-label={t('Build it yourself')}
                      onClick={() => startChain(chainTarget.eliminations)}
                      title={t("Open the chain trainer with this technique's removal as the goal")}
                    >
                      <span className="practice-build">{t('Build it yourself')}</span>
                      <span className="practice-build-short">{t('Build||build the chain')}</span>
                    </button>
                  )}
                  <button
                    className={practiceStanding === 'goal' ? 'quiet' : undefined}
                    aria-label={t('Next puzzle (N)')}
                    onClick={() => start({ kind: 'tech', tech: info.practiceTech! })}
                  >
                    <span className="practice-next">{t('Next puzzle (N)')}</span>
                    <span className="practice-next-short">{t('Next puzzle||another practice puzzle')}</span>
                  </button>
                </div>
                {practiceStanding === 'goal' && !chain && !joinedHint && <PracticeMarkHelp key={`marks-${info.puzzle}`} />}
              </div>
            )}
            {chain ? (
              <ChainPanel joined={coachingChain} />
            ) : (
              <HintPanel
                joined={joinedHint && practiceStanding === 'goal'}
                onLearn={(tech) => openLearn({ tab: 'techniques', tech })}
                onReport={(hint) => setReport({ kind: 'hint', hint })}
                onShare={() => setDialog('shareHint')}
              />
            )}
            {custom && (
              <div className="hint-panel" inert={resting ? '' : undefined}>
                <div className="hint-head">
                  <strong>{t('Custom puzzle')}</strong>
                </div>
                <div className="hint-body">
                  {scanPreview && (
                    <div className="scan-check">
                      <img src={scanPreview} alt={t('The scanned grid, as the scanner saw it')} />
                      <p>
                        {t(
                          scanDoubts.length > 0
                            ? "The photo, straightened. Compare it with the board; the red cells are the scanner's doubts: a digit it was unsure of, or ink it could not read."
                            : 'The photo, straightened. Compare it with the board.'
                        )}
                      </p>
                    </div>
                  )}
                  <p>
                    {t(
                      'Type the givens onto the board ({n} so far). When you are done, sudokUI verifies the puzzle has exactly one solution and rates it before play begins.',
                      { n: givenCount }
                    )}
                  </p>
                  {customError && customError.cells === customCells && <p className="dialog-error">{customError.reason}</p>}
                  <div className="hint-actions">
                    <button
                      className={checking ? 'busy' : undefined}
                      aria-busy={checking || undefined}
                      onClick={async () => {
                        if (checkingNow.current) return;
                        checkingNow.current = true;
                        setChecking(true);
                        try {
                          // rated in the worker; typing on, or Cancel, drops it (gameStore.ts)
                          const why = await finishCustomEntry();
                          if (why !== undefined) setCustomError(why ? { cells: customCells, reason: why } : null);
                        } finally {
                          checkingNow.current = false;
                          setChecking(false);
                        }
                      }}
                    >
                      ✓ {t('Check & play')}
                    </button>
                    <button
                      className="ghost"
                      onClick={() => {
                        setCustomError(null);
                        cancelCustomEntry();
                        // the game from before the entry comes back, a reload
                        // or not; with none (a save from before the backup was
                        // kept), a fresh easy one
                        if (!useGame.getState().info) start({ kind: 'level', level: 'Easy' }, { unasked: true });
                      }}
                    >
                      {t('Cancel')}
                    </button>
                  </div>
                </div>
              </div>
            )}
            {errors.length > 0 && (revertIndex !== null || proofs.length > 0) && (
              <div className="hint-panel" role="region" aria-label={t('Mistakes found')} inert={resting ? '' : undefined}>
                <div className="hint-head">
                  <strong>{t('Mistakes found')}</strong>
                </div>
                <div className="hint-body">
                  {proofs.length > 0 && (
                    <ul className="proof-list">
                      {proofs.map((p, k) => (
                        <li key={p.cell}>
                          <span>{proofText(p, t)}</span>
                          {(p.conflict !== null || p.steps.length > 0) && (
                            <button className="ghost" onClick={() => {
                              // A proof has its own drawing and Apply action. A conflict
                              // only posts a notice, so it can leave the chain intact.
                              if (chain && p.conflict === null) useGame.getState().endChain();
                              showProof(k);
                            }}>
                              {t('Show me')}
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {revertIndex !== null && (
                    <p>
                      {t(
                        'Jump back to the last position where everything was correct? Your later entries are removed. Undo brings them back.'
                      )}
                    </p>
                  )}
                  <div className="hint-actions">
                    {revertIndex !== null && <button onClick={revertToValid}>↩ {t('Back to correct')}</button>}
                    <button className="ghost" onClick={dismissRevert}>
                      {t('Keep looking')}
                    </button>
                  </div>
                </div>
              </div>
            )}
            {boardSave === 'warned' && <p className="dialog-note">{saveWarning}</p>}
            <footer className="app-footer" inert={resting ? '' : undefined}>
              <BuildLinks />
              <span className="dedication">{t('for thth ♥')}</span>
            </footer>
          </aside>
        </main>

        {/* while You is open, whatever it was opened from stays as it is behind it: not to be seen, reached or read, and there again when You closes */}
        <div style={{ display: 'contents', visibility: youAt ? 'hidden' : undefined }} {...(youAt ? { inert: '' } : {})}>
        {dialog === 'ratings' && canCompare && (
          <PuzzleRatingsDialog onClose={closeDialog} onGuide={() => openLearn({ tab: 'rating' })} />
        )}
        {dialog === 'new' && (
          <NewGameDialog
            onClose={() => setDialog('none')}
            // each way in closes the menu once it is settled that a game
            // opens: the question which of two to keep, when it is asked,
            // stands over the menu, and Cancel leaves the player there
            onStart={(level) => void start({ kind: 'level', level }, { chosen: closeDialog })}
            // Surprise me: the game keeps its level secret by a mark of its own (gameStore.ts, GameInfo.secret)
            onSurprise={(level) => void start({ kind: 'level', level }, { secret: true, chosen: closeDialog })}
            onDaily={() => void playDaily(closeDialog)}
            // what the calendar offers on the day is the menu's to ask (src/content/season.ts, calendarOffer)
            today={today}
            // a game Surprise me picked, its level still secret and not by the player's own setting: the menu says how to see it
            secret={!!info?.secret && !won && !ownHideRating}
            onAdvent={() => setDialog('advent')}
            onImport={openImport}
            // An S puzzle or a rating search result starts an ordinary game.
            onFound={(found, how) => startFound(found, closeDialog, how)}
            onCustom={typeItIn}
            onKept={
              kept
                ? () => {
                    setDialog('none');
                    backToKept();
                  }
                : undefined
            }
          />
        )}
        {/* the calendar shows from 1 November to 31 December (src/content/season.ts), every door locked in November: from 1 January nothing of it does */}
        {dialog === 'advent' && calendarOpen(today) && (
          <AdventDialog
            today={today}
            onClose={() => setDialog('none')}
            onDoor={(year, door) => void playDoor(year, door, closeDialog)}
          />
        )}
        {dialog === 'practice' && (
          <PracticeDialog
            at={practiceBack}
            onClose={() => setDialog('none')}
            onLearn={(target, position) => {
              practicePosition.current = position;
              openLearn(target);
            }}
            onPractice={(tech) => void start({ kind: 'tech', tech }, { chosen: closeDialog })}
          />
        )}
        {dialog === 'learn' && (
          <Suspense fallback={null}>
            <LearnDialog
              target={learnTarget}
              onClose={() => setDialog('none')}
              onPractice={(tech) => void start({ kind: 'tech', tech }, { chosen: closeDialog })}
              hub={{
                onPractice: () => {
                  setPracticeBack(practicePosition.current);
                  setDialog('practice');
                }
              }}
              onScan={info && !custom && !chain ? scanFromGuide : undefined}
              onExample={(tech) => {
                // the example's own puzzle, started as practice of its technique:
                // with "Jump to the technique" on, that is the pictured position
                // (rated in the worker: a press since, or the dialog closed, drops it)
                const mine = ++exampleAsked.current;
                const asked = stillAsked(useGame.getState, () => mine === exampleAsked.current && dialogNow.current === 'learn');
                const open = async () => {
                  const EXAMPLES = await import('../content/examples').then((m) => m.EXAMPLES).catch(() => null);
                  const example = EXAMPLES?.[tech];
                  const rating = example && (await rateImport(example.puzzle));
                  if (!example || !rating || !asked()) return;
                  await startExample(example.puzzle, rating, tech, closeDialog);
                };
                void whileChosen(open(), asked);
              }}
            />
          </Suspense>
        )}
        {dialog === 'io' && <ImportDialog pasted={importPasted} onClose={() => setDialog('none')} onCustom={typeItIn} />}
        {(dialog === 'share' || dialog === 'shareHint') && <ShareDialog onClose={() => setDialog('none')} withHint={dialog === 'shareHint'} />}
        {dialog === 'steps' && <SolutionPathDialog onClose={() => setDialog('none')} />}
        {/* Scan can still be waiting for the meaning of pencil marks
            when the page goes away. It waits for play to resume too. */}
        {dialog === 'scan' && playing && !resting && (
          <ScanDialog
            lookFor={scanFor ?? undefined}
            typed={scanTyped}
            onClose={closeDialog}
          />
        )}
        {dialog === 'developer' && devInfo && (
          <DeveloperDialog info={devInfo} rating={devRating} compare={settings.showDevRating} onClose={() => setDialog('none')} />
        )}
        {dialog === 'settings' && (
          <SettingsDialog
            onClose={() => setDialog('none')}
            onWhy={() => setDialog('why')}
            onFeedback={() => {
              setDialog('none');
              setReport({ kind: 'problem' });
            }}
          />
        )}
        {dialog === 'info' && (
          <InfoDialog
            onClose={() => setDialog('none')}
            onLearn={openLearn}
            onFeedback={() => {
              setDialog('none');
              setReport({ kind: 'problem' });
            }}
          />
        )}
        {dialog === 'why' && (
          <WhyDialog
            onClose={() => setDialog('none')}
            onFeedback={() => {
              setDialog('none');
              setReport({ kind: 'problem' });
            }}
          />
        )}
        {report && <ReportDialog kind={report.kind} hint={report.hint} onClose={() => setReport(null)} />}
        {dialog === 'restart' && (
          <Modal icon="↺" className="restart-dialog" title={custom ? t('Clear the board?') : t('Restart puzzle?')} onClose={() => setDialog('none')}>
            <p className="dialog-note">
              {custom
                ? t('Every digit on the board is cleared.')
                : t(
                    info?.practiceTech
                      ? 'The board and timer reset to the beginning of the practice position. Your progress on this puzzle is lost.'
                      : 'The board and timer reset to the beginning. Your progress on this puzzle is lost.'
                  )}
            </p>
            {!custom && <RestartKeepsHelp />}
            <div className="hint-actions">
              <button
                onClick={(e) => {
                  if (restartPress.repeated(e)) return;
                  setDialog('none');
                  // (the guide's question of the attempt that ends here goes with it, below)
                  setScanFor(null);
                  // the dialog has said that a helped daily keeps its help: the notices need not (gameStore.ts, withHelp)
                  const counted = custom ? null : countedOf(info);
                  if (counted) useDailyStats.getState().tellHelp(counted.no);
                  restart();
                }}
              >
                {custom ? t('Clear||the board, while a puzzle is typed in') : t('Restart')}
              </button>
              <button className="ghost" onClick={() => setDialog('none')}>
                {custom ? t('Keep typing') : t('Keep playing')}
              </button>
            </div>
          </Modal>
        )}
        {genState && (
          <GeneratingDialog label={genState.label} attempts={genState.attempts} onCancel={cancel} secret={genState.secret} />
        )}
        {won && !victoryDismissed && (
          <VictoryDialog
            onNewGame={() => {
              setVictoryDismissed(true);
              setDialog('new');
            }}
            onDaily={() => {
              setVictoryDismissed(true);
              void playDaily();
            }}
            onAnother={
              info?.practiceTech
                ? () => {
                    setVictoryDismissed(true);
                    start({ kind: 'tech', tech: info.practiceTech! });
                  }
                : undefined
            }
            onClose={() => setVictoryDismissed(true)}
            onSettings={() => {
              setVictoryDismissed(true);
              setDialog('settings');
            }}
            // (You opens over it, and closing You comes back to it)
            onRecord={() => openYou('records')}
            onWhy={() => {
              setVictoryDismissed(true);
              setDialog('why');
            }}
          />
        )}
        </div>
        <YouOpen />
        {/* last among the dialogs, so it paints above the one that raised it
            (the Settings dialog's toggle asks it too); Position as text's is
            the Share dialog's own, whose answer copies the text. Behind the
            pause card it waits, as the other questions do, and comes back
            when the game resumes: the hint the player asked for still goes on */}
        {contractPrompt && contractFor !== 'text' && !resting && (
          <ContractDialog onAnswer={answerContract} onClose={dismissContractPrompt} asked={contractFor} />
        )}
        {/* which of two games to keep, before a third opens over them: over
            the dialog the third was chosen in, which stays until then.
            Behind the pause card too, where New is still in reach */}
        {keepAsk && <KeepGameDialog ask={keepAsk} onAnswer={answerKeep} />}
        {/* once, for a player whose device speaks German or French and who plays in another language (src/ui/LangNews.tsx) */}
        <LangNews blocked={!!youAt || dialog !== 'none' || !!genState || (won && !victoryDismissed) || !!contractPrompt || !!keepAsk} />
        <UpdateBar />
        {/* one live region, always there, so a screen reader hears each
            notice as its words come in; empty while the page is hidden, so
            what came then is said when it is shown. Its words are drawn
            anew with each notice (keyed by noticeId), so the same words
            said again (Back to it pressed twice) are heard again */}
        <div ref={toastBox} className={toast && !away ? 'toast' : 'toast-idle'} data-offline={offlineUp || undefined} role="status" aria-live="polite">
          {toast && !away && (
            <React.Fragment key={gameToast ? noticeId : 'offline'}>
              {/* a notice and the let-go line are two sentences, each
                  ended, so a screen reader reads them as two */}
              {gameToast ? (notice && letGo ? ended(notice) : notice) : toast}
              {notice && letGo ? ' ' : null}
              {letGo && <span className={notice ? 'toast-line' : undefined}>{notice ? ended(letGo) : letGo}</span>}
            </React.Fragment>
          )}
        </div>
      </div>
      <PlayCover />
    </>
  );
}
