// "Aim for a rating" (New game, docs/new-game.md): the player names a
// rating, and a level or none, and a search finds a puzzle of it. Here,
// what an aim is, kept apart from the interface so the generator's worker
// and the puzzle pools judge a puzzle by the same rule.

/** the ratings an aim is set in: tens */
export const AIM_STEP = 10;

/**
 * Where the aim's scale ends. Its end means "this or above": the rare
 * ratings past it (Extreme alone has them, about one of its puzzles in
 * six) are asked for together.
 */
export const AIM_TOP = 4000;
