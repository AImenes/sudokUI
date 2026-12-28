// The ratings behind the private page's comparison (worker/adminRatings.ts):
// what worker/calendarRatings.json holds, worked out from the published
// puzzles alone. scripts/rating-insights.ts writes it, and
// tests/adminRatings.test.ts holds the file to it.
//
// The SE rating is of a frozen port, so it has one list. sudokUI's own can
// come in new versions, and each keeps its list: once an engine is replaced
// it is gone from the repository, and its scores could not be made again to
// compare the two on the same times.
import { answer, VERSION } from '../src/sudokuiRating';
import { rateExplainer } from '../src/explainer/rate';
import { adventNo } from '../src/content/advent';
import { dailyNumber } from '../src/content/dailies';
import type { RatingBook } from '../worker/adminRatings';

/** a published puzzle, by its calendar number (worker/daily.ts) */
export interface CalendarPuzzle { no: number; date: string; puzzle: string }

/** every daily and every door, each number once */
export function calendarPuzzles(daily: { date: string; puzzle: string }[], doors: { date: string; door: number; puzzle: string }[]): CalendarPuzzle[] {
  const all = [
    ...daily.map(({ date, puzzle }) => ({ no: dailyNumber(date) ?? 0, date, puzzle })),
    ...doors.map(({ date, door, puzzle }) => ({ no: adventNo(Number(date.slice(0, 4)), door), date, puzzle }))
  ];
  const seen = new Set<number>();
  for (const { no } of all) {
    if (!no || seen.has(no)) throw new Error('Invalid calendar number ' + no);
    seen.add(no);
  }
  return all;
}

/** sudokUI's own rating, null for a puzzle this version has no number for */
export function ownRating(puzzle: string) {
  const result = answer(puzzle);
  return result.status === 'rated' ? { score: result.rating, estimate: result.estimate } : { score: null, estimate: false };
}

/** the SE rating (ER), null where Explainer's rules do not solve the puzzle. No time limit, so never an "at least" */
export function seRating(puzzle: string): number | null {
  const result = rateExplainer(puzzle);
  return result && !result.atLeast && result.er < 20 ? result.er : null;
}

/**
 * The file's new content, given what it held and the day it is made.
 *
 * A version met for the first time is frozen that day, and is taken to have
 * seen the players' times: set sawTimes to false by hand, and only when
 * none of them was used to tune it (docs/sudokui-rating-next.md, section 8).
 * The versions before it keep their scores. A puzzle whose day has come
 * never changes, so a new score for one under the same version means the
 * engine was changed without a new VERSION, and that is refused.
 */
export function ratingBook(old: RatingBook | null, puzzles: CalendarPuzzle[], today: string): RatingBook {
  const before = old?.versions[VERSION];
  const scores: Record<string, number | null> = {};
  const estimates: number[] = [];
  const se: Record<string, number | null> = {};
  for (const { no, date, puzzle } of puzzles) {
    const own = ownRating(puzzle);
    if (before && no in before.scores && before.scores[no] !== own.score && date <= today) {
      throw new Error(`Puzzle ${no} was ${before.scores[no]} in version ${VERSION} and is ${own.score} now. A changed engine needs a new VERSION`);
    }
    scores[no] = own.score;
    if (own.estimate) estimates.push(no);
    se[no] = seRating(puzzle);
  }
  // a door replaced before its day has other ratings now, and an earlier
  // version's score was of the puzzle that went. In the run that meets a new
  // version only SE can tell, and it ties often: change the calendar in a
  // run of its own, before the engine
  const same = (no: string) => no in se && old!.se[no] === se[no] && (!before || before.scores[no] === scores[no]);
  const versions: RatingBook['versions'] = {};
  for (const [version, v] of Object.entries(old?.versions ?? {})) {
    if (version === VERSION) continue;
    versions[version] = {
      ...v,
      scores: Object.fromEntries(Object.entries(v.scores).filter(([no]) => same(no))),
      estimates: v.estimates.filter(no => same(String(no)))
    };
  }
  versions[VERSION] = { frozen: before?.frozen ?? today, sawTimes: before?.sawTimes ?? true, scores, estimates };
  return { now: VERSION, versions, se };
}
