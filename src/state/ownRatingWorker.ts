// The worker sudokUI's own rating is worked out in (src/sudokuiRating/). A
// file of its own, so that it holds nothing but the engine and runs only
// when somebody asks for the rating (ownRating.ts). (The app's offline copy
// holds the file, so a rating can be chosen without a connection.)
import { report, type Report } from '../sudokuiRating';
import type { RatingRequest } from './ratingRequests';

export type OwnRatingAnswer = Report;

// (a test may import this file where there is no worker)
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = ({ data }: MessageEvent<RatingRequest>) => {
    self.postMessage(report(data) satisfies OwnRatingAnswer);
  };
}
