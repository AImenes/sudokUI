// The rating of a puzzle pasted into the Import dialog (Dialogs.tsx,
// ImportDialog). A player made a video solving in another app, pasting
// each puzzle into Import only to read its rating, which until then meant
// loading it over the game on the board. Now, as soon as the text in the
// box is a puzzle, read the way Load puzzle reads it, the level and the
// HoDoKu rating the game would show once loaded are worked out (the top
// bar's level and figure, the same for every player), and nothing else:
// no technique, no step, no candidate,
// nothing of the solution ("let's not spoil the hardest needed technique",
// the owner). The worker sends back the figures alone (worker.ts,
// previewRating). Nothing of it shows until the player asks: a quiet
// "Reveal rating" beside Load, once the puzzle is one Load would take, and
// from then until the dialog closes the rating of each puzzle pasted shows
// at once, on the right of Load's row (the owner: "the main thing is for
// the user to get the rating", and it must never outweigh the import).
//
// Nothing is loaded or kept: the game on the board stays as it is, and
// the rating is worked out on the device, by the rating worker,
// once the box has been still for a moment, so typing and pasting never
// wait for it, and a press of Reveal shows it at once. The rating belongs
// to the puzzle the text would open, not to the text: an edit that leaves
// the same puzzle (a space, a line break) keeps it, and an answer for any
// other puzzle is dropped. What Load would refuse has none, and Load still
// says why, under the box (but a HoDoKu library string that has every cell
// placed rightly, which Load does not open, shows the rating of its
// givens); so does a daily's or a door's own address,
// which names a day rather than a puzzle (its puzzle and its published
// rating come with the day's list, which may have to be fetched, and a
// day still to come shows nothing). With the difficulty hidden while
// playing (Settings), the board shows no rating after Load, so Import
// offers none either.
//
// A rating shown is counted, as the owner decided once the line was built:
// one line that a rating was checked, with the level shown, sent while
// online (src/state/telemetry.ts, rated), once per puzzle while the page
// is open (countRatingCheck), never the puzzle or its score. The dialog
// counts it once the figure shows after Reveal (Dialogs.tsx,
// ImportDialog): a rating worked out but not revealed counts nothing, nor
// does "Rating…", nor a puzzle Load refuses, which has none.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame, keptGame, shownRating, useRatingHidden } from '../state/gameStore';
import type { ShownRating } from '../state/gameStore';
import { rateOff } from '../state/rateOff';
import type { Previewed } from '../engine/worker';
import { readImportText, targetOf } from '../content/importRead';
import type { ImportTarget } from '../content/importRead';
import { linkLock } from './links';
import { useTelemetry } from '../state/telemetry';
import type { Level } from '../engine/ratings';

export { readImportText } from '../content/importRead';
export type { ImportText, ImportTarget } from '../content/importRead';

/**
 * The puzzle Load would open for the text, or null when it would open
 * none: unread, refused by its site, a daily or a door whose day has not
 * come or whose calendar has closed (linkLock), or a daily's or a door's
 * address without a position, which names a day (as a position with nothing
 * put on it yet does: readAppLink). Any other position shared on a day's
 * address (the Share dialog writes /daily/<date>#s=…) opens as a
 * game of its own givens, as on any other address; if those cannot be
 * played, Load opens the day's puzzle, which shows nothing here. Read as
 * the rating page reads it (src/content/importRead.ts), the lock aside.
 */
export function importTarget(text: string, host: string): ImportTarget | null {
  const read = readImportText(text, host);
  if (read.kind === 'app' && linkLock(read.link)) return null;
  return targetOf(read);
}

/** the line's figure: the rating the top bar would show once the puzzle is loaded (shownRating) */
export interface PreviewFigure {
  shown: ShownRating;
}

/** what the preview needs to know once the box has been still: the puzzle, and its figure where it is known without the worker */
export interface PreviewAsk {
  puzzle: string;
  /**
   * The figure, known already: a game the page holds, which Load brings
   * back with its own rating. Null: the worker works it out.
   */
  known: PreviewFigure | null;
  /** the figure, from the worker's answer */
  settle: (answer: Previewed) => PreviewFigure;
  /** what Load opens where it refuses this puzzle (ImportTarget.fallback) */
  fallback: PreviewAsk | null;
}

/** the store as previewAsk reads it */
type GameView = Parameters<typeof keptGame>[0];

export function previewAsk(target: ImportTarget, game: GameView): PreviewAsk {
  const { puzzle } = target;
  const fallback = target.fallback ? previewAsk(target.fallback, game) : null;
  const kept = target.resumes ? keptGame(game, puzzle) : null;
  // a game Load brings back shows its own figure, which an older build or a
  // published daily may have given it; a new game holds the figure Load
  // works out (validatePuzzleOff), which the worker works out here, the one
  // answer kept for both (rateOff.ts): a Load pressed while this is asked
  // waits on the same request, and one pressed after takes its answer
  if (kept) return { puzzle, known: { shown: shownRating(kept) }, settle: () => ({ shown: shownRating(kept) }), fallback };
  return { puzzle, known: null, settle: (a) => ({ shown: shownRating(a) }), fallback };
}

/**
 * Where the rating of the text in the box stands: none (no puzzle, one
 * Load refuses, or a worker that could not answer); not yet, the box
 * still settling or the worker asked (`asked`: busy, but a word that would
 * show for two frames is noise); being worked out, slowly enough to say
 * so; or the figure, with the puzzle it is the figure of: the one Load
 * opens, which for a position whose givens Load refuses is the puzzle
 * under it (PreviewAsk.fallback), and which the count of a rating shown
 * goes by (countRatingCheck).
 */
export type RatingLine = { state: 'none' } | { state: 'asked' } | { state: 'rating' } | { state: 'rated'; figure: PreviewFigure; puzzle: string };

const NONE: RatingLine = { state: 'none' };
const ASKED: RatingLine = { state: 'asked' };
const RATING: RatingLine = { state: 'rating' };
const rated = (figure: PreviewFigure, puzzle: string): RatingLine => ({ state: 'rated', figure, puzzle });

/** how long the box must be still before its puzzle is rated, in ms */
export const PREVIEW_WAIT = 300;
/** how long the worker may take before the line says it is rating, in ms: most puzzles take tens, the hardest bands about a second */
export const RATING_SAY = 200;

export interface RatingPreview {
  /** the box now opens this puzzle (a key for it, '' for none): what was read for any other no longer counts */
  read: (key: string) => void;
  /** the dialog is closing: nothing more is shown */
  stop: () => void;
}

/**
 * The preview's timing, apart from React and the worker so it can be
 * tested. Each key read (the puzzle the box would open, written out; ''
 * when none) is `asked` at once, then waits until the box has been still
 * for `wait` ms, then asks what is known of it (`ask`, on the main thread,
 * cheap) and, where its figure is not known, the worker (`rate`), saying
 * it is rating only once `say` ms have gone without an answer. The same
 * key read again (an edit that leaves the same puzzle) changes nothing.
 * Every line shown names the key it belongs to, and an answer that comes
 * back after another key was read, or after `stop`, is dropped. A puzzle
 * the worker refuses has none, or is rated as what Load opens instead
 * (PreviewAsk.fallback). A worker that could not answer (none, or it died)
 * is asked once more; after that there is none.
 */
export function ratingPreview({
  ask,
  rate,
  show,
  wait = PREVIEW_WAIT,
  say = RATING_SAY
}: {
  ask: (key: string) => PreviewAsk | null;
  rate: (puzzle: string) => Promise<Previewed | null | undefined>;
  show: (key: string, line: RatingLine) => void;
  wait?: number;
  say?: number;
}): RatingPreview {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let saying: ReturnType<typeof setTimeout> | undefined;
  // the number of the latest key read: an answer for any other is stale
  let latest = 0;
  let last: string | null = null;
  const quiet = () => {
    clearTimeout(timer);
    clearTimeout(saying);
  };
  return {
    read: (key) => {
      if (key === last) return;
      last = key;
      const n = ++latest;
      quiet();
      show(key, key ? ASKED : NONE);
      if (!key) return;
      timer = setTimeout(() => {
        const first = ask(key);
        if (!first) {
          show(key, NONE);
          return;
        }
        const done = (line: RatingLine) => {
          if (n !== latest) return;
          clearTimeout(saying);
          show(key, line);
        };
        const settle = (what: PreviewAsk) => {
          if (what.known) {
            done(rated(what.known, what.puzzle));
            return;
          }
          const answer = (again: boolean) => (a: Previewed | null | undefined) => {
            if (n !== latest) return;
            if (a === undefined && again) void rate(what.puzzle).then(answer(false));
            else if (a === null && what.fallback) settle(what.fallback);
            else done(a ? rated(what.settle(a), what.puzzle) : NONE);
          };
          void rate(what.puzzle).then(answer(true));
        };
        if (!first.known) {
          saying = setTimeout(() => {
            if (n === latest) show(key, RATING);
          }, say);
        }
        settle(first);
      }, wait);
    },
    stop: () => {
      latest++;
      last = null;
      quiet();
    }
  };
}

/** the puzzles whose rating this page has counted: in memory only, so a reload counts afresh, and nothing is kept on the device */
const counted = new Set<string>();

/**
 * A rating shown for a puzzle, counted: one `rated` line with the level
 * shown, the first time this page shows a rating for the puzzle (its
 * givens, as Load would open it: the puzzle the line is the figure of,
 * RatingLine), and only once one was sent: offline, or
 * from a device left out of the counts, nothing goes and nothing is kept,
 * so the same puzzle checked again online may count then. Whether a line
 * went.
 */
export function countRatingCheck(puzzle: string, level: Level): boolean {
  if (!puzzle || counted.has(puzzle)) return false;
  if (!useTelemetry.getState().rated(level)) return false;
  counted.add(puzzle);
  return true;
}

/**
 * The rating of the text in the box, as the dialog renders it: the one
 * read for the puzzle the text opens, for the player's setting, never one
 * left from an earlier puzzle, and none while the difficulty is hidden.
 */
export function useImportRating(text: string): RatingLine {
  // (by the setting, or by the mark of the game on the board: gameStore.ts, ratingHidden)
  const hidden = useRatingHidden();
  // reading the text is cheap (no rating, no solving): done as it changes
  const key = useMemo(() => {
    const target = hidden ? null : importTarget(text, window.location.host);
    return target ? JSON.stringify(target) : '';
  }, [text, hidden]);
  const [line, setLine] = useState<{ key: string; line: RatingLine }>({ key: '', line: NONE });
  const preview = useRef<RatingPreview | null>(null);
  useEffect(() => {
    if (hidden) return;
    const p = ratingPreview({
      ask: (k) => previewAsk(JSON.parse(k) as ImportTarget, useGame.getState()),
      rate: rateOff,
      show: (k, l) => setLine({ key: k, line: l })
    });
    preview.current = p;
    return () => {
      p.stop();
      preview.current = null;
    };
  }, [hidden]);
  useEffect(() => {
    preview.current?.read(key);
  }, [key, hidden]);
  if (hidden) return NONE;
  if (line.key === key) return line.line;
  // a puzzle the preview has yet to read: not yet, never an earlier one's, and never a blank frame before it is read
  return key ? ASKED : NONE;
}
