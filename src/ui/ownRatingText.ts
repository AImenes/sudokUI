// How sudokUI's own rating is written (docs/sudokui-rating-app.md, section 1):
// the short form for the top bar, the tab and the win line, and the words a
// screen reader hears. Apart from React, so the tests can read it.
//
// During play nothing above 3000 is told but that it is 3000 or more: the
// few puzzles up there have hardly any human times behind them. The figure
// itself is given on request, in the card (OwnRating.tsx).
import type { Parts } from '../sudokuiRating';
import { ESTIMATE_FROM, SHOWN_UP_TO } from '../sudokuiRating/parameters';
import type { OwnRating } from '../state/ownRating';
import type { Translator } from '../content/i18n';
import { points } from '../content/points';

export { ESTIMATE_FROM, SHOWN_UP_TO };

export interface OwnRatingText {
  /** for the eye, in little room: 1730, ~1990, 3000+, … or — */
  short: string;
  /** the same for the ear, without signs that are read badly or not at all */
  words: string;
  /** there is a number in it */
  number: boolean;
}

export function ownRatingText(rating: OwnRating | undefined, t: Translator): OwnRatingText {
  if (!rating || rating.state === 'waiting') return { short: '…', words: t('being worked out'), number: false };
  // an attempt that failed says nothing of the puzzle, and a puzzle beyond
  // the rating has no number: neither borrows HoDoKu's (the card says which)
  if (rating.state === 'failed' || rating.report.answer.status !== 'rated') return { short: '—', words: t('no number'), number: false };
  const { rating: n, estimate } = rating.report.answer;
  if (n >= SHOWN_UP_TO) return { short: `${points(SHOWN_UP_TO)}+`, words: t('{n} or more', { n: points(SHOWN_UP_TO) }), number: true };
  if (estimate) return { short: `~${points(n)}`, words: t('about {n}', { n: points(n) }), number: true };
  return { short: points(n), words: points(n), number: true };
}

/** the shares of a puzzle's work in whole percent, which always make 100 */
export function workShares(parts: Parts): { digits: number; simple: number; hard: number } {
  const work = [parts.digits, parts.simple, parts.hard];
  const total = work.reduce((a, b) => a + b, 0);
  const exact = work.map((part) => (100 * part) / total);
  const whole = exact.map(Math.floor);
  // what rounding down left over goes to the parts that lost the most by it
  const byLoss = [0, 1, 2].sort((a, b) => exact[b] - whole[b] - (exact[a] - whole[a]) || a - b);
  for (let left = 100 - whole.reduce((a, b) => a + b, 0), i = 0; left > 0; left--, i++) whole[byLoss[i]]++;
  const [digits, simple, hard] = whole;
  return { digits, simple, hard };
}
