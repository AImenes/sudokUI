// sudokUI's own rating of the puzzles on screen (docs/sudokui-rating-app.md,
// section 2): worked out from the givens in a worker of its own, when
// something on screen wants it, and forgotten with the page
// (ratingRequests.ts).
import { VERSION } from '../sudokuiRating/parameters';
import { useAppStatus } from './appStatus';
import { ratingRequests, retryAsked, retryOnline, useRating, type Rating, type RatingWorker } from './ratingRequests';
import type { OwnRatingAnswer } from './ownRatingWorker';

export type OwnRating = Rating<OwnRatingAnswer>;

/** how long a puzzle may take. The hardest rated ones known take a third of a second on a server, and one beyond the rating about four times that; a slow phone is given room for some fifteen times the worst */
export const OWN_RATING_MS = 20_000;

export const ownRatings = (makeWorker: () => RatingWorker<OwnRatingAnswer>, limit = OWN_RATING_MS, kept?: number) =>
  ratingRequests(makeWorker, VERSION, limit, kept);

/** the ratings every part of the app shares */
export const ownRatingRequests = ownRatings(
  () => new Worker(new URL('./ownRatingWorker.ts', import.meta.url), { type: 'module' }) as unknown as RatingWorker<OwnRatingAnswer>
);
retryOnline(ownRatingRequests);

/** Try again, pressed; the update bar offers the reload where only that helps (appStatus.ts) */
export const retryOwnRating = (puzzle: string) => retryAsked(ownRatingRequests, puzzle, () => useAppStatus.getState().setUpdateReady('chunk'));

/** undefined asks for nothing: pass it while the rating is not shown, or must not be told */
export const useOwnRating = (puzzle: string | undefined): OwnRating | undefined => useRating(ownRatingRequests, puzzle);
