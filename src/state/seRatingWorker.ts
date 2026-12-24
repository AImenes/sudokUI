// The worker the SE rating is worked out in (src/explainer/), a file of its
// own so that it runs only when somebody looks (seRating.ts), and no page
// carries it. It is the one file that may import that module.
//
// Most puzzles take a few milliseconds. The hardest known take most of a
// minute, so the work is stopped after a while and says how far it had come.
import { rateExplainer } from '../explainer/rate';
import type { OutOfTime, RatingRequest } from './ratingRequests';

/** the hardest step's rating, or the least it can be when the work was stopped; null where its rules find no way through */
export type SeRatingAnswer = { rating: number; atLeast: boolean } | null;

/** how long the work goes on before it says "at least" */
export const SE_BUDGET_MS = 6_000;

/** what the program gives a puzzle its rules cannot solve */
const NO_WAY = 20;
/** what its easiest step is worth: the last open cell of a house */
const EASIEST = 1;

/** the figure alone: the path behind it names steps, and those are hints */
export function seRating(puzzle: string, budgetMs = SE_BUDGET_MS): SeRatingAnswer | OutOfTime {
  const found = rateExplainer(puzzle, { budgetMs });
  // (a full grid has no step, and so no number)
  if (!found || found.er >= NO_WAY || !found.er) return null;
  // stopped while it was looking for the easiest kind of step: that says nothing yet
  if (found.atLeast && found.er <= EASIEST) return 'out of time';
  return { rating: found.er, atLeast: found.atLeast };
}

// (a test may import this file where there is no worker)
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = ({ data }: MessageEvent<RatingRequest>) => {
    self.postMessage(seRating(data) satisfies SeRatingAnswer | OutOfTime);
  };
}
