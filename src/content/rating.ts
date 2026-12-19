// How the difficulty rating works, in words. One source for the in-app
// Learn dialog and the static /learn/rating/ page. The rating is HoDoKu's,
// from the rater in src/rater/ (src/engine/published.ts; docs/hodoku-rater.md):
// every claim here mirrors it and the tables in engine/ratings.ts. The
// owner, 19 December 2026: say that the rating is HoDoKu's, that it does not
// always match sudokUI's own steps, and that sudokUI's own rating will come.
import { LEVELS, LEVEL_MAX_SCORE, Level, LevelPick, BEGINNER_MAX_SCORE, NIGHTMARE_MIN_SCORE } from '../engine/ratings';

export const RATING_SUMMARY =
  'The rating is HoDoKu’s own, worked out by a faithful copy of HoDoKu’s solver. At every step it takes the easiest technique that makes progress, in HoDoKu’s order, and adds that technique’s score. The total is the HoDoKu rating, the number HoDoKu itself gives; your hints may take another way.';

export const RATING_POINTS: { title: string; text: string }[] = [
  {
    title: 'Easiest technique first',
    text: 'Techniques are tried in HoDoKu’s fixed order, from singles up to forcing nets, and the first one that works is applied. The rating therefore measures a path built from the easiest steps available, not the cleverest one.'
  },
  {
    title: 'HoDoKu’s own number',
    text: 'The rating comes from a copy of the solver in HoDoKu 2.2, the reference sudoku analyser, ported step by step and left as it is: the same techniques, the same order and the same scores. A Naked Single costs 4, an X-Wing 140, a Forcing Net 700. Checked against HoDoKu itself on 12,472 puzzles, it gives the same level, score and solve path for every one, and no change to sudokUI’s own solver moves it.'
  },
  {
    title: 'Not the path of your hints',
    text: 'By default, hints and Steps take HoDoKu’s techniques first, and turn only where those find nothing to the techniques sudokUI’s own solver knows and HoDoKu does not, such as WXYZ-Wing, Chute Remote Pair and 3D Medusa. In Settings they can use all of sudokUI’s techniques instead, as practice and Scan always do. Where a technique applies in several places, a hint may also pick another one than HoDoKu would, so the steps you see do not always add up to the rating. With uniqueness off in Settings, your hints avoid the uniqueness techniques; the rating stays HoDoKu’s, the same for every player.'
  },
  {
    title: 'A rating of our own, later',
    text: 'sudokUI will get a rating of its own, worked out from how long players take to solve its puzzles, with HoDoKu’s score as one of its inputs. Until then the HoDoKu rating is the standard, one you can check in HoDoKu itself.'
  },
  {
    title: 'HoDoKu’s five levels',
    text: 'The level is set the way HoDoKu sets it. It starts at the level of the hardest technique on the solve path, then rises one level at a time while the total is above the level’s limit: 800 for Easy, 1000 for Medium, 1600 for Hard and 1800 for Unfair. Extreme has no limit. A solve path with an X-Wing makes a puzzle at least Hard, and a total over 1800 makes it Extreme.'
  },
  {
    title: 'Beginner and Nightmare',
    text: 'New game also offers two narrower picks: Beginner, the Easy puzzles scoring 400 or less, and Nightmare, the Extreme puzzles scoring over 3000. They choose which puzzles you get; the level a puzzle shows is still one of the five.'
  },
  {
    title: 'Rate any puzzle',
    text: 'Import an 81-character puzzle or type one in by hand. sudokUI first verifies that it has exactly one solution, then rates it before you play.'
  }
];

/** what each level and pick asks of the player, in plain words */
export const BAND_LEADS: Record<LevelPick, string> = {
  Beginner: 'A gentle start',
  Easy: 'Relaxed',
  Medium: 'Pencil marks help',
  Hard: 'One trick or several',
  Unfair: 'Expert',
  Extreme: 'Expert and long',
  Nightmare: 'The hardest there is'
};

/** what each level and pick feels like: the techniques a puzzle of it leans on */
export const BAND_NOTES: Record<LevelPick, string> = {
  Beginner: 'full houses and easy singles',
  Easy: 'singles only',
  Medium: 'locked candidates and subsets',
  Hard: 'fish, wings, kites and unique rectangles',
  Unfair: 'chains, ALS and finned fish',
  Extreme: 'long chains, colouring and nets',
  Nightmare: 'forcing nets and Exocets'
};

/**
 * The scores a level or pick covers, in words, as HoDoKu's limits have
 * them: "up to 800", and for Extreme "no limit" (any score above 1800 is
 * Extreme, but so is a lower one that needs an Extreme technique). A pick
 * says its level first: "Easy, up to 400", "Extreme, above 3000".
 */
export function rangeOf(
  pick: LevelPick,
  levelOf: (l: Level) => string,
  upTo: (n: number) => string,
  above: (n: number) => string,
  noLimit: string
): string {
  if (pick === 'Beginner') return `${levelOf('Easy')}, ${upTo(BEGINNER_MAX_SCORE)}`;
  if (pick === 'Nightmare') return `${levelOf('Extreme')}, ${above(NIGHTMARE_MIN_SCORE)}`;
  return LEVELS.indexOf(pick) === LEVELS.length - 1 ? noLimit : upTo(LEVEL_MAX_SCORE[pick]);
}

/** the levels and picks in a table: each pick right under the level it lies in */
export const TABLE_ORDER: LevelPick[] = LEVELS.flatMap((l): LevelPick[] =>
  l === 'Easy' ? ['Easy', 'Beginner'] : l === 'Extreme' ? ['Extreme', 'Nightmare'] : [l]
);
