// The rating a game shows is the puzzle's, the same for every player (the
// owner's decision of 18 December 2026, docs/hodoku-comparison-2026-12.md):
// the uniqueness setting changes the hints and the credit of a move, not
// the figure. Until that day a player without uniqueness was shown a figure
// worked out without it (docs/architecture.md).
import { useGame, shownRating } from './gameStore';
import type { ShownRating } from './gameStore';
import { useSettings } from './settings';

/** the rating the current game shows; null without a game */
export function useShownRating(): ShownRating | null {
  const info = useGame((s) => s.info);
  return info ? shownRating(info) : null;
}

/**
 * the player has chosen sudokUI's own rating (Settings, Playing, Rating) for
 * the number beside the level, in the tab and on the win screen. The rating
 * above stays HoDoKu's all the same: the level, records, links and pictures
 * read it, and none of them may change with a preference
 */
export const useShowsOwnRating = (): boolean => useSettings((s) => s.ratingShown === 'sudokui');
