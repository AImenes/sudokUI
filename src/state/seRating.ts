// The SE rating of the puzzle in the rating card, for those who know that
// scale (docs/se-rating.md): shown beside sudokUI's own rating, only when
// the player has chosen it, and worked out only while the card is open
// (ratingRequests.ts).
import { useAppStatus } from './appStatus';
import { ratingRequests, retryAsked, retryOnline, useRating, type Rating, type RatingWorker } from './ratingRequests';
import type { SeRatingAnswer } from './seRatingWorker';

export type SeRating = Rating<SeRatingAnswer>;

/** the worker stops itself well before this (SE_BUDGET_MS); this is for one that never starts */
export const SE_RATING_MS = 20_000;

const shared = ratingRequests<SeRatingAnswer>(
  () => new Worker(new URL('./seRatingWorker.ts', import.meta.url), { type: 'module' }) as unknown as RatingWorker<SeRatingAnswer>,
  'SE 1.2.1',
  SE_RATING_MS
);
retryOnline(shared);

/** Try again, pressed; the update bar offers the reload where only that helps (appStatus.ts) */
export const retrySeRating = (puzzle: string) => retryAsked(shared, puzzle, () => useAppStatus.getState().setUpdateReady('chunk'));

/** undefined asks for nothing: pass it while the rating is not shown, or must not be told */
export const useSeRating = (puzzle: string | undefined): SeRating | undefined => useRating(shared, puzzle);
