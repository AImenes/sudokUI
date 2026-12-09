// The rating under the Import dialog's box (Dialogs.tsx, ImportDialog). A
// player made a video solving in another app, pasting each puzzle into
// Import only to read its rating, which until then meant loading it over
// the game on the board. Now, as soon as the text in the box is a puzzle,
// read the way Load puzzle reads it, one quiet line says the level and the
// HoDoKu rating the game would show once loaded (the top bar's level and
// figure, for the player's uniqueness setting), and nothing else: no
// technique, no step, no candidate, nothing of the solution ("let's not
// spoil the hardest needed technique", the owner). The worker sends back
// the figure alone (worker.ts, previewRating).
//
// Nothing is loaded, kept or sent: the game on the board stays as it is,
// and the rating is worked out on the device, by the background worker,
// once the box has been still for a moment, so typing and pasting never
// wait for it. An answer for text the box no longer holds is dropped.
// What Load would refuse shows nothing here, and Load still says why; so
// does a daily's or a door's address, which names a day rather than a
// puzzle (its puzzle and its published rating come with the day's list,
// which may have to be fetched, and a day still to come shows nothing).
// With the difficulty hidden while playing (Settings), the board shows no
// rating after Load, so the line shows none either.
import { useEffect, useRef, useState } from 'react';
import { useGame, keptGame, shownRating, readPosition } from '../state/gameStore';
import type { PlainRating } from '../state/gameStore';
import { useSettings } from '../state/settings';
import { previewOff } from '../state/pools';
import { parsePencilGrid, givensOf } from '../content/textGrid';
import type { TextPosition } from '../content/textGrid';
import { puzzleFromLink, findUrl } from '../content/importLinks';
import type { LinkResult } from '../content/importLinks';
import { readAppLink, isAppAddress } from '../content/share';
import type { AppLink } from '../content/share';
import type { Level } from '../engine/ratings';

/**
 * What the text in the Import box is, read in the order Load puzzle reads
 * it (ImportDialog's doImport): a position drawn as text (a pencil-mark
 * grid, a HoDoKu library string, or the 81 characters with their
 * candidates); an address of the app's own (sudokui.app, or `host`, this
 * copy's); else whatever src/content/importLinks.ts makes of it, a link
 * from another site or the bare 81 characters, null when nothing.
 */
export type ImportText =
  | { kind: 'grid'; position: TextPosition }
  | { kind: 'app'; link: AppLink }
  | { kind: 'link'; link: LinkResult | null };

export function readImportText(text: string, host: string): ImportText {
  const position = parsePencilGrid(text);
  if (position) return { kind: 'grid', position };
  const url = findUrl(text.trim());
  const own = url && isAppAddress(url, host) && readAppLink(url);
  if (own) return { kind: 'app', link: own };
  return { kind: 'link', link: puzzleFromLink(text) };
}

/**
 * The puzzle Load puzzle would open for the text, dots for its empty
 * cells, and whether Load may bring back a game of it the page holds
 * instead of opening it afresh (keptGame): a position drawn as text, or a
 * position link (#s=), always opens a new game (importText, loadPosition);
 * a puzzle's string or link brings back the game kept of it. Null when the
 * text is no puzzle Load would open: unread, refused by its site, or a
 * daily's or a door's address.
 */
export function importTarget(text: string, host: string): { puzzle: string; resumes: boolean } | null {
  const read = readImportText(text, host);
  if (read.kind === 'grid') return { puzzle: givensOf(read.position), resumes: false };
  if (read.kind === 'link') return read.link?.ok ? { puzzle: read.link.puzzle, resumes: true } : null;
  const link = read.link;
  if (link.daily || link.advent) return null;
  // a position link opens its own givens; one that cannot be read leaves the puzzle in its address (openAppLink)
  const position = link.position ? readPosition(link.position) : null;
  if (position && !('refused' in position)) return { puzzle: position.cells.map((c) => (c.given ? String(c.value) : '.')).join(''), resumes: false };
  return link.puzzle ? { puzzle: link.puzzle.cells, resumes: true } : null;
}

/** what the preview needs to know once the box has been still: the puzzle, and the rating where it is known without the worker */
export interface PreviewAsk {
  puzzle: string;
  /**
   * The rating the game would show, known already: a game the page holds,
   * which Load brings back with its own rating, or one worked out without
   * uniqueness this session (shownRating). Null: the worker works it out.
   */
  known: PlainRating | null;
  /** the player does not use uniqueness, so the board shows the rating without it */
  noUniqueness: boolean;
}

/** the store as previewAsk reads it */
type GameView = Parameters<typeof keptGame>[0] & { plainRatings: Record<string, PlainRating> };

export function previewAsk(text: string, host: string, game: GameView, useUniqueness: boolean): PreviewAsk | null {
  const target = importTarget(text, host);
  if (!target) return null;
  const { puzzle } = target;
  // a game Load brings back shows its own figure; a new game, the worker's,
  // or for a player without uniqueness one this session has worked out
  const kept = target.resumes ? keptGame(game, puzzle) : null;
  let known: PlainRating | null = null;
  if (kept) {
    const shown = shownRating(kept, useUniqueness, game.plainRatings);
    if (!shown.pending) known = { score: shown.score, level: shown.level };
  } else if (!useUniqueness) known = game.plainRatings[puzzle] ?? null;
  return { puzzle, known, noUniqueness: !useUniqueness };
}

/** what the line under the box says: nothing, that the rating is being worked out, or the level and the rating */
export type RatingLine = { state: 'none' } | { state: 'rating' } | { state: 'rated'; level: Level; score: number };

const NONE: RatingLine = { state: 'none' };
const RATING: RatingLine = { state: 'rating' };
const rated = ({ level, score }: PlainRating): RatingLine => ({ state: 'rated', level, score });

/** how long the box must be still before its text is read, in ms */
export const PREVIEW_WAIT = 300;

export interface RatingPreview {
  /** the box holds this text now: what was read before it no longer counts */
  read: (text: string) => void;
  /** the dialog is closing: nothing more is shown */
  stop: () => void;
}

/**
 * The preview's timing, apart from React and the worker so it can be
 * tested: each text read waits until the box has been still for `wait`
 * ms, then asks what it would open (`ask`, on the main thread, cheap) and,
 * where the rating is not known, the worker (`rate`). Every line shown
 * names the text it belongs to, and an answer that comes back after the
 * box has changed, or after `stop`, is dropped. A worker that could not
 * answer (none, or it died) is asked once more, as playerRating.ts asks;
 * after that the line stays empty.
 */
export function ratingPreview({
  ask,
  rate,
  show,
  wait = PREVIEW_WAIT
}: {
  ask: (text: string) => PreviewAsk | null;
  rate: (puzzle: string, noUniqueness: boolean) => Promise<PlainRating | null | undefined>;
  show: (text: string, line: RatingLine) => void;
  wait?: number;
}): RatingPreview {
  let timer: ReturnType<typeof setTimeout> | undefined;
  // the number of the latest text read: an answer for any other is stale
  let latest = 0;
  return {
    read: (text) => {
      const n = ++latest;
      clearTimeout(timer);
      show(text, NONE);
      timer = setTimeout(() => {
        const what = ask(text);
        if (!what) return;
        if (what.known) {
          show(text, rated(what.known));
          return;
        }
        show(text, RATING);
        const answer = (again: boolean) => (rating: PlainRating | null | undefined) => {
          if (n !== latest) return;
          if (rating === undefined && again) void rate(what.puzzle, what.noUniqueness).then(answer(false));
          else show(text, rating ? rated(rating) : NONE);
        };
        void rate(what.puzzle, what.noUniqueness).then(answer(true));
      }, wait);
    },
    stop: () => {
      latest++;
      clearTimeout(timer);
    }
  };
}

/**
 * The line for the text in the box, as the dialog renders it: the line
 * read for this very text, never one left from an earlier text, and none
 * while the difficulty is hidden.
 */
export function useImportRating(text: string): RatingLine {
  const hidden = useSettings((s) => s.hideRating);
  const useUniqueness = useSettings((s) => s.useUniqueness);
  const [line, setLine] = useState<{ text: string; line: RatingLine }>({ text, line: NONE });
  const preview = useRef<RatingPreview | null>(null);
  useEffect(() => {
    if (hidden) return;
    const p = ratingPreview({
      ask: (t) => previewAsk(t, window.location.host, useGame.getState(), useUniqueness),
      rate: previewOff,
      show: (t, l) => setLine({ text: t, line: l })
    });
    preview.current = p;
    return () => {
      p.stop();
      preview.current = null;
    };
  }, [hidden, useUniqueness]);
  useEffect(() => {
    preview.current?.read(text);
  }, [text, hidden, useUniqueness]);
  return !hidden && line.text === text ? line.line : NONE;
}
