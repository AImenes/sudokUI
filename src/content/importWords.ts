// Why Load puzzle refuses what was pasted, in the words the Import dialog
// says it (src/ui/Dialogs.tsx, ImportDialog) and the rating page repeats
// (src/ratePage/ratePage.ts): text that reads as no puzzle, another site's
// link that gives none, a position link whose entries and marks cannot be
// read, and a puzzle that cannot be played (src/engine/validity.ts finds
// why; the store says it as it opens one, src/state/gameStore.ts,
// validatePuzzle). Each takes the translator it is given: the app's
// (src/content/i18n.ts) or the rating page's, made from the same tables.
// Kept apart from React and the store, so the page can say them without
// the app.
import type { LinkRefusal, LinkSource, VariantMark } from './importLinks';
import type { PuzzleFault } from '../engine/validity';
import type { PositionRefusal } from '../state/positionCode';
import { looksLikeGrid } from './textGrid';

/** a translator, as these words need one: the English key in, the words in the reader's language out, placeholders filled */
export type Words = (text: string, vars?: Record<string, string | number>) => string;

/** marks a key to be translated where it is shown (as src/content/i18n.ts, msg, which this module does without, to stay apart from React) */
const msg = (text: string) => text;

/** the sites a link can come from, as the notice names them (src/content/importLinks.ts) */
export const SOURCE_NAMES: Record<LinkSource, string> = {
  sudokupad: 'SudokuPad',
  fpuzzles: 'f-puzzles',
  sudokuexchange: 'Sudoku Exchange',
  sudokucoach: 'sudoku.coach',
  sudokui: msg('a sudokUI link')
};

/** what a variant puzzle carries, as the refusal lists it */
export const VARIANT_LABELS: Record<VariantMark, string> = {
  diagonals: msg('diagonals'),
  antiknight: msg('an anti-knight rule'),
  antiking: msg('an anti-king rule'),
  disjointgroups: msg('disjoint groups'),
  nonconsecutive: msg('a non-consecutive rule'),
  extraregions: msg('extra regions'),
  irregularregions: msg('irregular regions'),
  windoku: msg('windoku regions'),
  parity: msg('odd and even cells'),
  thermometers: msg('thermometers'),
  palindromes: msg('palindromes'),
  renban: msg('renban lines'),
  whispers: msg('whisper lines'),
  betweenlines: msg('between lines'),
  regionsumlines: msg('region sum lines'),
  entropiclines: msg('entropic lines'),
  lines: msg('lines'),
  killercages: msg('killer cages'),
  cages: msg('cages'),
  littlekillers: msg('little killer sums'),
  sandwiches: msg('sandwich sums'),
  xsums: msg('X-sums'),
  skyscrapers: msg('skyscrapers'),
  kropki: msg('kropki dots'),
  xv: msg('XV pairs'),
  clones: msg('clones'),
  arrows: msg('arrows'),
  quadruples: msg('quadruples'),
  minmax: msg('minimum and maximum cells'),
  cosmetics: msg('text and shapes'),
  shapes: msg('shapes on the grid'),
  negative: msg('negative constraints'),
  fog: msg('fog of war'),
  other: msg('other rules')
};

/** why a link gave no puzzle, in words */
export function refusalText(r: LinkRefusal, t: Words): string {
  const site = t(SOURCE_NAMES[r.source]);
  switch (r.reason) {
    case 'short-id':
      return r.source === 'sudokupad'
        ? t(
            'This SudokuPad link is a short id that only SudokuPad can look up. Use a link that carries the puzzle itself, sudokupad.app/scl… or sudokupad.app/fpuzzles…, or paste the puzzle as a string.'
          )
        : t('This {site} link is a short id that only the site can look up. Use a link that carries the puzzle itself, or paste the puzzle as a string.', { site });
    case 'variant':
      return t('This is a variant puzzle ({list}); sudokUI plays classic sudoku only.', {
        list: r.found.slice(0, 4).map((mark) => t(VARIANT_LABELS[mark])).join(', ')
      });
    case 'size':
      return t('This puzzle is not 9×9; sudokUI plays classic 9×9 sudoku only.');
    case 'unreadable':
      return t('The puzzle in this {site} link could not be read.', { site });
    case 'no-puzzle':
      return t('This {site} link carries no puzzle.', { site });
  }
}

/** why Load reads no puzzle in the text: a grid drawn in rows that does not read as one, or anything else */
export function unreadText(text: string, t: Words): string {
  return looksLikeGrid(text)
    ? t('The pencil-mark grid could not be read: it needs 9 rows of 9 cells, each a digit or its candidates.')
    : t('A puzzle needs exactly 81 characters (digits and dots), a sudokUI link, or a link from SudokuPad, f-puzzles, Sudoku Exchange or sudoku.coach.');
}

/** why a position link's entries and marks could not be loaded (src/ui/links.ts, openAppLink) */
export function positionRefusalText(r: PositionRefusal, t: Words): string {
  return r === 'cut'
    ? t('This link looks cut off, so the entries and marks it shared could not be loaded')
    : t('The entries and marks this link shared could not be read');
}

/** why a puzzle cannot be played, in words (src/engine/validity.ts finds it) */
export function faultReason(t: Words, f: PuzzleFault): string {
  switch (f.fault) {
    case 'few':
      return t(
        f.givens === 1
          ? 'Only {n} given. A puzzle needs at least 17 to have a unique solution.'
          : 'Only {n} givens. A puzzle needs at least 17 to have a unique solution.',
        { n: f.givens }
      );
    case 'clash':
      return t('Conflicting givens: two {digit}s share a row, column or box.', { digit: f.digit });
    case 'unreadable':
      return t('That is not a valid puzzle.');
    case 'none':
      return t('The puzzle has no solution.');
    case 'several':
      return t('The puzzle has more than one solution.');
  }
}

/** a puzzle with one solution that the solver could not rate */
export const unratedText = (t: Words): string => t('The puzzle could not be rated.');
