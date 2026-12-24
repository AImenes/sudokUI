// The worker sudokUI's own rating is worked out in (src/sudokuiRating/). A
// file of its own, so that it holds nothing but the engine and is loaded
// only when somebody asks for the rating (ownRating.ts).
import { report, type Report } from '../sudokuiRating';

/** the givens of a puzzle: 81 characters, a dot for an open cell */
export type OwnRatingRequest = string;
export type OwnRatingAnswer = Report;

// (a test may import this file where there is no worker)
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = ({ data }: MessageEvent<OwnRatingRequest>) => {
    self.postMessage(report(data) satisfies OwnRatingAnswer);
  };
}
