// Written for sudokUI in December 2026. It holds nothing of Sudoku Explainer's
// code. Part of sudokUI, under the GNU General Public License, version 3: see
// LICENSE. No warranty.
//
// The time budget of the Explainer-compatible rater. Sudoku Explainer has
// none: its nested chains can take close to a minute on one puzzle, more on a
// phone, and the app must be able to give up. The budget never changes what a
// rule finds, only whether it finishes.
//
// A phone that is locked freezes the page. The time it was away is no work
// done, so it is not taken from the budget.

/** a gap between two looks at the time that no work explains: the slowest seen on a busy machine was 0.3 seconds */
const AWAY_MS = 2000;

/** thrown by Clock.check; rateExplainer catches it */
export class OutOfTime extends Error {}

export class Clock {
  private calls = 0;
  private end: number;
  private looked = performance.now();

  constructor(budgetMs = Infinity) {
    this.end = this.looked + budgetMs;
  }

  /**
   * Throws OutOfTime once the budget is spent. To be called often from
   * anything slow (each start of a chain, say): it looks at the time only at
   * every 64th call.
   */
  check(): void {
    if ((++this.calls & 63) === 0) this.checkNow();
  }

  checkNow(): void {
    const now = performance.now();
    if (now - this.looked > AWAY_MS) this.end += now - this.looked;
    this.looked = now;
    if (now > this.end) throw new OutOfTime('time budget spent');
  }
}
